// Spec 026 (T3): the scramble every <Texto> plays when the language changes.
// Same effect as the nav labels' hover (ScrambleText): each letter cycles
// through random letters and the word resolves left to right. One loop for
// every text on screen, ~600 ms in all.
//
// <Texto> renders a bare text node (no wrapper, so the layout is exactly the
// plain string's), and React gives no ref to a text node. So the request is
// the FINAL string: React has already committed it when the layout effects
// run, and one walk over the document finds the text nodes that now hold it.
// Only the visible ones scramble; the rest just keep their new text. The
// loop writes `node.data` only — no transform, opacity or filter on any
// element, so the blended <h1>'s ancestor chain is untouched.
//
// Writing a React-owned text node is safe as long as it ends on the value
// React put there: React only writes a text node when its text prop
// changes, and then it overwrites whatever is in it.

const MAYUSCULAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MINUSCULAS = "abcdefghijklmnopqrstuvwxyz";
const DURACION_MS = 600;
/** Each letter's own random-cycle window. */
const VENTANA_MS = 140;
/** How often a still-cycling letter changes (ScrambleText's TICK_MS). */
const TICK_MS = 40;

type Trabajo = {
  nodo: Text;
  final: string;
  /** Per character: when it lands on its final letter (ms); -1 = never cycles. */
  llegada: number[];
  /** The last string this loop wrote, to tell it apart from a React write. */
  escrito: string;
};

let trabajos: Trabajo[] = [];
let pedidos = new Set<string>();
let programado = false;
let raf = 0;
let inicio = 0;
let ultimoTick = 0;

function esLetra(c: string): boolean {
  return c.toLowerCase() !== c.toUpperCase();
}

function letraAlAzar(como: string): string {
  const fuente = como === como.toUpperCase() ? MAYUSCULAS : MINUSCULAS;
  return fuente[Math.floor(Math.random() * fuente.length)];
}

function movimientoReducido(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function visible(nodo: Text): boolean {
  const padre = nodo.parentElement;
  if (!padre) return false;
  if (padre.checkVisibility && !padre.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
    return false;
  }
  const rango = document.createRange();
  rango.selectNodeContents(nodo);
  const alto = window.innerHeight;
  const ancho = window.innerWidth;
  for (const r of rango.getClientRects()) {
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < alto && r.right > 0 && r.left < ancho) {
      return true;
    }
  }
  return false;
}

/** Stops every running scramble. A node this loop last wrote goes back to
 *  its final text; one React has rewritten since is left alone. */
function cancelar() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  for (const tr of trabajos) {
    if (tr.nodo.data === tr.escrito) tr.nodo.data = tr.final;
  }
  trabajos = [];
}

function marco(ahora: number) {
  if (ahora - ultimoTick < TICK_MS) {
    raf = requestAnimationFrame(marco);
    return;
  }
  ultimoTick = ahora;
  const t = ahora - inicio;
  let quedan = false;
  for (const tr of trabajos) {
    // React rewrote it (another change of language): not ours any more.
    if (tr.nodo.data !== tr.escrito) continue;
    let s = "";
    for (let i = 0; i < tr.final.length; i++) {
      const c = tr.final[i];
      if (tr.llegada[i] < 0 || t >= tr.llegada[i]) {
        s += c;
      } else {
        s += letraAlAzar(c);
        quedan = true;
      }
    }
    tr.nodo.data = s;
    tr.escrito = s;
  }
  if (quedan) {
    raf = requestAnimationFrame(marco);
  } else {
    raf = 0;
    trabajos = [];
  }
}

function lanzar() {
  programado = false;
  const finales = pedidos;
  pedidos = new Set();
  cancelar();
  if (finales.size === 0) return;

  const nuevos: Trabajo[] = [];
  const andador = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const nodo = n as Text;
    if (!finales.has(nodo.data) || !visible(nodo)) continue;
    const final = nodo.data;
    const letras = [...final].reduce((k, c) => k + (esLetra(c) ? 1 : 0), 0);
    const paso = letras > 1 ? (DURACION_MS - VENTANA_MS) / (letras - 1) : 0;
    let rango = 0;
    const llegada: number[] = [];
    for (let i = 0; i < final.length; i++) {
      if (esLetra(final[i])) {
        llegada.push(rango * paso + VENTANA_MS);
        rango += 1;
      } else {
        llegada.push(-1);
      }
    }
    nuevos.push({ nodo, final, llegada, escrito: final });
  }
  if (nuevos.length === 0) return;
  trabajos = nuevos;
  inicio = performance.now();
  ultimoTick = 0;
  raf = requestAnimationFrame(marco);
}

/**
 * Asks for the scramble of every visible text node that now reads `final`.
 * Called from <Texto>'s layout effect after a change of language; every
 * request of one commit is gathered into a single walk and a single loop.
 * Under `prefers-reduced-motion` the text just changes.
 */
export function pedirScramble(final: string) {
  if (typeof window === "undefined" || movimientoReducido()) return;
  pedidos.add(final);
  if (programado) return;
  programado = true;
  queueMicrotask(lanzar);
}
