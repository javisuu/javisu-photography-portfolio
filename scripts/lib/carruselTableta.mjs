// La tableta en horizontal en /albums (spec 029), llamada desde la seccion
// `carrusel-movil` (scripts/lib/carruselMovil.mjs). Alli /albums es el
// carrusel de escritorio dentro de una caja escalada por
// k = min(1, alto visible / 900) (src/motion/CarruselAlbumes.tsx), que se lee
// por su atributo `data-carrusel-escalado` (el valor de k).
//
// - CA3: la consulta. En el perfil en horizontal, MOVIL, MOVIL_H y TABLETA_H
//   ciertas; en contextos tactiles de 1367x1024 y de escritorio sin tactil a
//   1024x768, 1194x834 y 1366x768, falsas.
// - CA7: el carrusel escalado, al alto del perfil y con 70 px menos (las
//   barras de Safari, que la emulacion no tiene): k, sin la tira, sin scroll
//   de pagina, titulo, info y contador dentro, las proporciones verticales de
//   escritorio (1440x900) a ±1 %, la diapositiva abierta a 500·k, el + y sin
//   la cabecera de escritorio.
// - CA7b: girar. En vertical en la tira, dos albumes, girar (el viewport
//   cambia de lado, y con el la orientacion), el mismo album en el carrusel
//   escalado; uno mas, girar de vuelta, el mismo en la tira. Se mide en los
//   perfiles de tableta en las dos orientaciones.

import { CTX_ESCRITORIO, touchSwipe } from "./dispositivo.mjs";
import { MOVIL, MOVIL_H, TABLETA_H } from "./navegacion.mjs";

const ESPERA = 2500;
const ALTO_REF = 900;
const BARRAS = 70;
const r1 = (n) => (n == null ? n : Math.round(n * 10) / 10);

// Una tableta: tactil y, girada, en la clausula de tableta-h.
export function esTableta(CTX) {
  const { width: w, height: h } = CTX.viewport;
  return !!CTX.hasTouch && Math.min(w, h) >= 501 && Math.max(w, h) <= 1366;
}

// Lo que se mide de /albums, en cualquiera de los dos carruseles.
function leer() {
  const H = window.innerHeight;
  const W = window.innerWidth;
  const caja = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { t: b.top, b: b.bottom, l: b.left, r: b.right, h: b.height, w: b.width };
  };
  const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
  const slides = [...document.querySelectorAll("[data-carousel-slide]")]
    .map((el) => ({ el, c: caja(el) }))
    .filter((s) => s.c.r > 0 && s.c.l < W && s.c.w > 0)
    .sort((a, b) => b.c.w - a.c.w);
  const abierta = slides[0] ?? null;
  const titulo = main?.querySelector("p.album-title");
  const tira = window.__tira?.estado ?? null;
  let slug = tira?.slug ?? null;
  if (!tira && abierta) slug = /\/album\/([^/?#]+)/.exec(abierta.el.querySelector("a")?.getAttribute("href") ?? "")?.[1] ?? null;
  const esc = document.querySelector("[data-carrusel-escalado]");
  const se = document.scrollingElement;
  const mas = [...document.querySelectorAll("[data-menu-movil]")].map(caja).find((c) => c && c.h > 0) ?? null;
  const cabecera = [...document.querySelectorAll("header")].some((h) => h.getBoundingClientRect().height > 0 && getComputedStyle(h).display !== "none");
  return {
    W,
    H,
    k: esc ? Number(esc.getAttribute("data-carrusel-escalado")) : null,
    tira: !!tira,
    slug,
    scroll: { sh: se.scrollHeight, ch: se.clientHeight, sw: se.scrollWidth, cw: se.clientWidth },
    abierta: abierta?.c ?? null,
    titulo: caja(titulo),
    info: caja(titulo?.parentElement?.lastElementChild),
    contador: caja(main?.querySelector("div.tabular-nums")),
    mas,
    cabecera,
  };
}

const proporciones = (m) => ({
  diapositiva: m.abierta.t / m.H,
  alto: m.abierta.h / m.H,
  titulo: m.titulo.t / m.H,
  info: m.info.b / m.H,
  contador: m.contador.t / m.H,
});

async function abrirEn(browser, opts, BASE) {
  const ctx = await browser.newContext(opts);
  const p = await ctx.newPage();
  const errores = [];
  p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  p.on("pageerror", (e) => errores.push(e.message));
  await p.goto(BASE + "/albums", { waitUntil: "load", timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(ESPERA);
  return { ctx, p, errores };
}

const consultas = (p) =>
  p.evaluate(([a, b, c]) => [a, b, c].map((q) => matchMedia(q).matches), [MOVIL, MOVIL_H, TABLETA_H]).catch(() => null);

// CA3 y CA7, en un perfil de tableta en horizontal.
export async function seccionCarruselTableta({ browser, BASE, CTX, log, addInv }) {
  // CA3
  {
    const { ctx, p } = await abrirEn(browser, CTX, BASE);
    const q = await consultas(p);
    await ctx.close();
    addInv("/albums", "carrusel-movil · CA3 (029) tableta en horizontal: movil, movil-h y tableta-h", !!q && q.every(Boolean), JSON.stringify(q));
    const fuera = [
      { nombre: "tactil 1367x1024", opts: { ...CTX, viewport: { width: 1367, height: 1024 } } },
      ...[[1024, 768], [1194, 834], [1366, 768]].map(([width, height]) => ({ nombre: `escritorio ${width}x${height}`, opts: { ...CTX_ESCRITORIO, viewport: { width, height } } })),
    ];
    const mal = [];
    for (const f of fuera) {
      const c = await browser.newContext(f.opts);
      const pp = await c.newPage();
      await pp.goto(BASE + "/credits", { waitUntil: "load", timeout: 30000 }).catch(() => {});
      const r = await consultas(pp);
      await c.close();
      if (!r || r.some(Boolean)) mal.push(`${f.nombre} ${JSON.stringify(r)}`);
    }
    addInv("/albums", "carrusel-movil · CA3 (029) fuera de la tableta, las tres falsas", mal.length === 0, mal.join("; "));
  }

  // Referencia de escritorio.
  const e = await abrirEn(browser, { ...CTX_ESCRITORIO }, BASE);
  const mE = await e.p.evaluate(leer).catch(() => null);
  await e.ctx.close();
  const ref = mE?.abierta && mE.titulo && mE.info && mE.contador ? proporciones(mE) : null;
  if (!ref) {
    addInv("/albums", "carrusel-movil · CA7 (029) referencia de escritorio medible", false, JSON.stringify(mE));
    return;
  }

  // CA7, al alto del perfil y con las barras.
  for (const menos of [0, BARRAS]) {
    const viewport = { width: CTX.viewport.width, height: CTX.viewport.height - menos };
    const { ctx, p, errores } = await abrirEn(browser, { ...CTX, viewport }, BASE);
    const m = await p.evaluate(leer).catch(() => null);
    await ctx.close();
    const et = `CA7 (029) ${viewport.width}x${viewport.height}`;
    if (!m?.abierta || !m.titulo || !m.info || !m.contador) {
      addInv("/albums", `carrusel-movil · ${et} el carrusel escalado se puede medir`, false, JSON.stringify(m));
      continue;
    }
    const kEsp = Math.min(1, m.H / ALTO_REF);
    const p1 = proporciones(m);
    const peor = Math.max(...Object.keys(ref).map((key) => Math.abs(p1[key] - ref[key]) / ref[key]));
    log(`  tableta ${viewport.width}x${viewport.height} · k ${m.k} · abierta ${r1(m.abierta.t)}..${r1(m.abierta.b)} · info hasta ${r1(m.info.b)} · contador ${r1(m.contador.t)}..${r1(m.contador.b)} · proporciones, peor ${(peor * 100).toFixed(2)} %`);
    addInv("/albums", `carrusel-movil · ${et} carrusel escalado, k = alto / 900, sin la tira`, m.k !== null && Math.abs(m.k - kEsp) < 1e-3 && !m.tira, `k ${m.k} (esperado ${kEsp.toFixed(4)}), tira ${m.tira}`);
    addInv("/albums", `carrusel-movil · ${et} sin scroll de pagina`, m.scroll.sh === m.scroll.ch && m.scroll.sw === m.scroll.cw, JSON.stringify(m.scroll));
    addInv("/albums", `carrusel-movil · ${et} titulo, info y contador dentro`, m.titulo.t >= 0 && m.info.b <= m.H && m.contador.t > m.info.b && m.contador.b <= m.H, `titulo ${r1(m.titulo.t)}, info hasta ${r1(m.info.b)}, contador ${r1(m.contador.t)}..${r1(m.contador.b)} de ${m.H}`);
    addInv("/albums", `carrusel-movil · ${et} proporciones de escritorio a ±1 %`, peor <= 0.01, `peor ${(peor * 100).toFixed(2)} %`);
    addInv("/albums", `carrusel-movil · ${et} diapositiva abierta a 500·k`, Math.abs(m.abierta.h - 500 * m.k) < 1, `${r1(m.abierta.h)} px, k ${m.k}`);
    addInv("/albums", `carrusel-movil · ${et} el + arriba a la derecha, sin cabecera de escritorio`, !!m.mas && m.mas.t < 60 && m.mas.r > m.W - 80 && !m.cabecera, `+ ${JSON.stringify(m.mas)}, cabecera ${m.cabecera}`);
    addInv("/albums", `carrusel-movil · ${et} sin errores de consola`, errores.length === 0, errores.join(" | "));
  }
}

// CA7b: girar conserva el album abierto. Empieza en vertical, sea cual sea la
// orientacion del perfil.
export async function seccionGiroTableta({ browser, BASE, CTX, log, addInv }) {
  const corto = Math.min(CTX.viewport.width, CTX.viewport.height);
  const largo = Math.max(CTX.viewport.width, CTX.viewport.height);
  const { ctx, p, errores } = await abrirEn(browser, { ...CTX, viewport: { width: corto, height: largo } }, BASE);
  const cdp = await ctx.newCDPSession(p);
  const m = () => p.evaluate(leer).catch(() => null);
  let a = await m();
  const inicio = a?.slug;
  for (let i = 0; i < 2; i++) {
    const antes = (await m())?.slug;
    for (let t = 0; t < 4 && (await m())?.slug === antes; t++) {
      await touchSwipe(cdp, { x: corto / 2, y: largo * 0.6 }, { x: corto / 2, y: largo * 0.6 - 120 }, { steps: 20, stepMs: 25 });
      await p.waitForTimeout(1500);
    }
  }
  a = await m();
  const enVertical = a?.slug;
  await p.setViewportSize({ width: largo, height: corto });
  await p.waitForTimeout(2000);
  const h = await m();
  let enHorizontal = null;
  if (h?.abierta) {
    const y = h.abierta.t + h.abierta.h / 2;
    await touchSwipe(cdp, { x: largo * 0.6, y }, { x: largo * 0.6 - 150, y }, { steps: 30, stepMs: 25 });
    await p.waitForTimeout(2000);
    enHorizontal = (await m())?.slug;
  }
  await p.setViewportSize({ width: corto, height: largo });
  await p.waitForTimeout(2000);
  const v = await m();
  await ctx.close();
  const sinScroll = (x) => !!x && x.scroll.sh === x.scroll.ch && x.scroll.sw === x.scroll.cw;
  log(`  girar: vertical ${inicio} -> ${enVertical} · horizontal ${h?.slug} -> ${enHorizontal} · vertical ${v?.slug}`);
  addInv("/albums", "carrusel-movil · CA7b (029) a horizontal: carrusel escalado con el mismo album", !!h && !h.tira && h.k !== null && !!enVertical && enVertical !== inicio && h.slug === enVertical, `tira ${h?.tira}, k ${h?.k}, ${inicio} -> ${enVertical} -> ${h?.slug}`);
  addInv("/albums", "carrusel-movil · CA7b (029) a vertical: la tira con el mismo album", !!v && v.tira && v.k === null && !!enHorizontal && enHorizontal !== h?.slug && v.slug === enHorizontal, `tira ${v?.tira}, ${h?.slug} -> ${enHorizontal} -> ${v?.slug}`);
  addInv("/albums", "carrusel-movil · CA7b (029) sin scroll de pagina ni errores de consola", sinScroll(h) && sinScroll(v) && errores.length === 0, `scroll ${sinScroll(h)}/${sinScroll(v)}; ${errores.join(" | ")}`);
}
