// Spec 026 (T3): the scramble every text plays when the language changes.
// Same effect as the nav labels' hover (ScrambleText): each letter cycles
// through random letters and the word resolves left to right. One loop for
// every text on screen, ~600 ms in all.
//
// Which texts: every text node React changes in the commit that applies the
// new language, whoever renders it — <Texto>, a dictionary label (`t()`),
// the landing's descriptor, the atlas legend. A MutationObserver watches the
// document from the click (observarCambio, from cambiarIdioma) to that
// commit's layout effects (scrambleCambio, from IdiomaControl), so no label
// has to ask for it. Only the visible ones scramble; the rest just keep their
// new text. ScrambleText labels play their own and are left out
// (`data-scramble-propio`). The loop writes `node.data` only — no transform,
// opacity or filter on any element, so the blended <h1>'s ancestor chain is
// untouched.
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
let observador: MutationObserver | null = null;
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

function lanzar(nodos: Set<Text>) {
  cancelar();
  const nuevos: Trabajo[] = [];
  for (const nodo of nodos) {
    if (!nodo.isConnected || !nodo.data.trim() || nodo.parentElement?.closest("[data-scramble-propio]")) continue;
    if (!visible(nodo)) continue;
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
 * Starts watching the document's text, just before the language changes
 * (cambiarIdioma). React writes a changed text either into the same node
 * (characterData) or, for an element whose only child is the string, as a
 * new node (childList); both are taken.
 */
export function observarCambio() {
  if (typeof window === "undefined") return;
  observador?.disconnect();
  observador = new MutationObserver(() => {});
  observador.observe(document.body, { characterData: true, childList: true, subtree: true });
}

/**
 * In the layout effects of the commit that applied the new language, before
 * paint: stops watching and scrambles every visible text React changed.
 * Under `prefers-reduced-motion` the text just changes.
 */
export function scrambleCambio() {
  if (!observador) return;
  const registros = observador.takeRecords();
  observador.disconnect();
  observador = null;
  if (movimientoReducido()) return;
  const nodos = new Set<Text>();
  for (const r of registros) {
    if (r.type === "characterData" && r.target.nodeType === Node.TEXT_NODE) nodos.add(r.target as Text);
    for (const n of r.addedNodes) {
      if (n.nodeType === Node.TEXT_NODE) nodos.add(n as Text);
      else if (n.nodeType === Node.ELEMENT_NODE) {
        const andador = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
        for (let t = andador.nextNode(); t; t = andador.nextNode()) nodos.add(t as Text);
      }
    }
  }
  lanzar(nodos);
}
