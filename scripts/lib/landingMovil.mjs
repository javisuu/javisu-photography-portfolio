// Seccion `landing-movil` del diagnostico (spec 021, rehecha por la 025): el
// landing en movil. Composicion generada (fotos enteras dentro de los lados,
// como mucho el 40 % del ancho, al menos tres tamanos, de 8 a 14 a la vez,
// nunca tres seguidas en la misma columna), sin numero ni CREDITS, sin GL ni
// Lenis, scroll nativo, parallax 0,9-1,1, wordmark y descriptor a su tamaño
// movil. Desde la 025 el panel ya no se abre al llegar al final, y desde
// su T3 no hay final: vueltas anadidas por debajo, con ventana (CA9 a CA11).
//
// Solo en modo dispositivo, y solo si el perfil es movil (la misma media
// query que la variante `movil:`, MOVIL de ./navegacion.mjs).
//
// Arrastres: toques reales por CDP (solo chromium), sin inercia: el dedo se
// queda quieto antes de soltar, asi el scroll recorre exactamente lo que se
// arrastra (CA8) y cada paso deja la pagina en un sitio medible. En webkit no
// hay CDP: la geometria se mide con scrollTo y lo tactil sale NO MEDIBLE.

import { MOVIL, MOVIL_H, TABLETA_H } from "./navegacion.mjs";
import { applyCpu, frameRecorder, frameStats } from "./dispositivo.mjs";

const ESPERA_LANDING = 3500;
const MARGEN_H = 47;
// Spec 025, CA7 y CA8.
const ANCHO_MAX = 0.40;
const VISIBLES_MIN = 8, VISIBLES_MAX = 14;
const ALTO_MAX_H = 160; // CA13 (025): en horizontal, ninguna foto de mas de 160 px de alto
// Spec 029: la tableta en horizontal tiene su composicion (--wt) y el mismo
// tope en proporcion a su alto: 160 de los 390 px del telefono, el 41 %.
const ALTO_MAX_H_FRACCION = 160 / 390;
const PASO = 0.4; // fraccion del alto del viewport por arrastre
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r1 = (x) => (x == null ? "—" : Math.round(x * 10) / 10);

// Un dedo de (x, y0) a (x, y1), y quieto 160 ms antes de soltar: sin inercia.
async function arrastre(cdp, x, y0, y1, pasos = 14) {
  const pt = (y) => [{ x: Math.round(x), y: Math.round(y), id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(y0) });
  for (let i = 1; i <= pasos; i++) {
    await wait(16);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(y0 + (y1 - y0) * (i / pasos)) });
  }
  for (let i = 0; i < 10; i++) {
    await wait(16);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(y1) });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await wait(120);
}

// CA8 dentro de un solo toque: el navegador no empieza a desplazar hasta que
// el dedo pasa su umbral de arrastre (~15 px en Chromium emulado; T0 y T3
// dieron 14,6-15,8 px de diferencia con y sin Lenis). El dedo baja primero
// 30 px, se mide scrollY, y solo entonces se arrastran los N px que cuentan.
const UMBRAL_DEDO = 30;
async function arrastreMedido(cdp, p, x, y0, dy, pasos = 14) {
  const pt = (y) => [{ x: Math.round(x), y: Math.round(y), id: 1 }];
  const mover = async (y) => { await wait(16); await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(y) }); };
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(y0) });
  for (let i = 1; i <= 4; i++) await mover(y0 - (UMBRAL_DEDO * i) / 4);
  for (let i = 0; i < 4; i++) await mover(y0 - UMBRAL_DEDO);
  await wait(60);
  const antes = await p.evaluate(() => window.scrollY);
  const yA = y0 - UMBRAL_DEDO;
  for (let i = 1; i <= pasos; i++) await mover(yA - (dy * i) / pasos);
  for (let i = 0; i < 10; i++) await mover(yA - dy);
  await wait(60);
  const despues = await p.evaluate(() => window.scrollY);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await wait(120);
  return despues - antes;
}

// En la pagina: las fotos del landing, el wordmark, el descriptor, el panel.
export function medirLanding() {
  const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
  const fotos = [...(main?.querySelectorAll(".landing-movil-foto") ?? [])]
    .filter((el) => el.getBoundingClientRect().width > 0)
    .map((el) => {
      const img = el.querySelector("img");
      const b = (img ?? el).getBoundingClientRect();
      const nw = img?.naturalWidth || +img?.getAttribute("width") || 0;
      const nh = img?.naturalHeight || +img?.getAttribute("height") || 0;
      const src = (img?.currentSrc || img?.src || "").split("url=").pop().split("&")[0].split("%2F").slice(-2).join("/").slice(0, 40);
      return { k: `${el.dataset.vuelta}-${el.dataset.i}`, vuelta: +el.dataset.vuelta, i: +el.dataset.i, src, l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, nw, nh, oculta: img ? getComputedStyle(img).visibility === "hidden" : false, numero: /\d/.test(el.textContent), wu: +el.style.getPropertyValue("--w"), wuh: +el.style.getPropertyValue("--wh"), wut: +el.style.getPropertyValue("--wt") };
    });
  const lienzos = [...(main?.querySelectorAll("canvas") ?? [])].filter((c) => getComputedStyle(c).display !== "none" && c.getBoundingClientRect().width > 0).length;
  const h1 = [...document.querySelectorAll("h1")].find((h) => getComputedStyle(h).mixBlendMode === "difference");
  let texto = null;
  if (h1) {
    // La tinta del nombre, no la caja del texto: un Range sobre el <h1> mete
    // el pie "JAVIER SUAREZ SUQUIA" (absoluto, mas ancho) y el area de
    // contenido de la fuente (125 px para 78 px). Ancho: la caja inline-block
    // de las letras (la raiz de DecipherWordmark). Alto: measureText de las
    // letras desde su linea base, que da un span de 0x0 metido un instante.
    const raiz = h1.firstElementChild ?? h1;
    const rr = raiz.getBoundingClientRect();
    const cs = getComputedStyle(h1);
    const base = document.createElement("span");
    base.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    raiz.appendChild(base);
    const yBase = base.getBoundingClientRect().top;
    base.remove();
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ("fontKerning" in ctx) ctx.fontKerning = "none";
    const mt = ctx.measureText((raiz.textContent || "SUQUIA").trim().slice(0, 6));
    texto = { l: rr.left, r: rr.right, t: yBase - mt.actualBoundingBoxAscent, b: yBase + mt.actualBoundingBoxDescent, w: rr.width };
    texto.h = texto.b - texto.t;
  }
  const desc = [...document.querySelectorAll("p")].find((p) => /selected photographs|fotografías seleccionadas/i.test(p.textContent) && getComputedStyle(p).position === "fixed");
  const db = desc?.getBoundingClientRect();
  const disparador = document.querySelector("[data-panel-disparador]");
  const nodos = document.querySelectorAll(".landing-movil-foto").length;
  const credits = [...(main?.querySelectorAll('a[href$="/credits"]') ?? [])].filter((a) => a.getBoundingClientRect().width > 0 && getComputedStyle(a).visibility !== "hidden").length;
  return {
    credits, nodos, restante: document.documentElement.scrollHeight - scrollY - innerHeight,
    vw: innerWidth, vh: innerHeight, y: scrollY, fin: document.documentElement.scrollHeight - innerHeight,
    lenis: document.documentElement.classList.contains("lenis"),
    fotos, lienzos,
    h1: h1 ? { fs: parseFloat(getComputedStyle(h1).fontSize), texto } : null,
    desc: desc ? { fs: parseFloat(getComputedStyle(desc).fontSize), l: db.left, t: db.top, r: db.right, b: db.bottom, h: db.height } : null,
    panel: disparador?.getAttribute("aria-expanded") === "true",
  };
}

export async function seccionLandingMovil({ browser, BASE, CTX, log, rule, addInv, motor, cpu, noMedible }) {
  rule("landing-movil");
  const nuevo = async (opts = {}) => {
    const ctx = await browser.newContext({ ...CTX, ...opts });
    await ctx.addInitScript(() => {
      const ocultar = () => { const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.documentElement.appendChild(st); };
      if (document.documentElement) ocultar(); else document.addEventListener("DOMContentLoaded", ocultar);
    });
    const p = await ctx.newPage();
    const errores = [];
    p.on("pageerror", (e) => errores.push(e.message));
    p.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await p.goto(BASE + "/", { waitUntil: "load", timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(ESPERA_LANDING);
    const cdp = motor === "chromium" ? await ctx.newCDPSession(p) : null;
    return { ctx, p, cdp, errores };
  };

  const { ctx, p, cdp, errores } = await nuevo();
  const [movil, horizontal, tabletaH] = await p.evaluate(([a, b, c]) => [matchMedia(a).matches, matchMedia(b).matches, matchMedia(c).matches], [MOVIL, MOVIL_H, TABLETA_H]);
  log(`  ${CTX.viewport.width}x${CTX.viewport.height} · movil ${movil} · horizontal ${horizontal} · tableta-h ${tabletaH}`);
  const altoMaxH = tabletaH ? ALTO_MAX_H_FRACCION * CTX.viewport.height : ALTO_MAX_H;
  if (!movil) {
    log("  no es movil: seccion omitida");
    await ctx.close();
    return;
  }
  const telefono = !horizontal && CTX.viewport.width < 600;
  const tablet = !horizontal && !telefono;
  const cpuOk = cpu > 1 ? await applyCpu(ctx, p, { motor, cpu }) : false;

  // ---- reposo: GL, Lenis, wordmark, descriptor ----
  let m = await p.evaluate(medirLanding);
  log(`  reposo · fotos visibles ${m.fotos.length} · lienzos ${m.lienzos} · lenis ${m.lenis} · h1 ${m.h1?.fs} px · descriptor ${m.desc?.fs} px, alto ${r1(m.desc?.h)}`);
  addInv("/", "landing-movil · CA7 sin canvas GL ni <img> ocultas", m.lienzos === 0 && m.fotos.every((f) => !f.oculta), `lienzos ${m.lienzos}, ocultas ${m.fotos.filter((f) => f.oculta).length}`);
  addInv("/", "landing-movil · CA8 sin Lenis (html sin .lenis)", !m.lenis, `lenis ${m.lenis}`);
  // Enmienda 1: en vertical, 20vw (78 px a 390 de ancho), tambien en tablet.
  const fsEsperado = horizontal ? 96 : 0.2 * m.vw;
  if (fsEsperado) addInv("/", `landing-movil · CA11 wordmark a ${r1(fsEsperado)} px`, m.h1 && Math.abs(m.h1.fs - fsEsperado) <= 0.5, `${m.h1?.fs}`);
  if (!horizontal && m.h1?.texto) addInv("/", "landing-movil · CA11 wordmark con >= 40 px de margen a cada lado", m.h1.texto.l >= 40 && m.vw - m.h1.texto.r >= 40, `${r1(m.h1.texto.l)} / ${r1(m.vw - m.h1.texto.r)}`);
  if (m.desc) {
    const lineas = horizontal ? m.desc.h <= 17 : Math.abs(m.desc.h - 36) <= 1;
    const t = m.h1?.texto;
    const libre = !t || m.desc.t >= t.b - 0.5 || m.desc.b <= t.t + 0.5;
    addInv("/", `landing-movil · CA12 descriptor a 12 px en ${horizontal ? "una linea" : "dos lineas"}, sin cortar el nombre, dentro del viewport`, Math.abs(m.desc.fs - 12) <= 0.25 && lineas && libre && m.desc.b <= m.vh + 0.5, `${m.desc.fs} px, alto ${r1(m.desc.h)}, ${r1(m.desc.t)}-${r1(m.desc.b)} frente al nombre ${r1(t?.t)}-${r1(t?.b)}`);
  } else addInv("/", "landing-movil · CA12 descriptor", false, "no encontrado");
  // Spec 025, CA7: ni numero bajo las fotos ni CREDITS girado.
  addInv("/", "landing-movil · CA7 (025) sin numero bajo las fotos ni CREDITS", m.fotos.length > 0 && m.fotos.every((f) => !f.numero) && m.credits === 0, `fotos ${m.fotos.length}, con numero ${m.fotos.filter((f) => f.numero).length}, CREDITS ${m.credits}`);

  // ---- geometria por paso (CA3, CA4, CA5) y fluidez (CA14) ----
  const malos = { ancho: new Set(), fuera: new Set(), fraccion: new Set(), escala: new Set(), visibles: new Set(), columna: new Set(), altoH: new Set() };
  const fracciones = new Map();
  const unidad = horizontal ? (m.vw - 2 * MARGEN_H) / 100 : m.vw / 100;
  // `etiqueta`: solo en reposo y tras 1, 2 y 3 alturas se cuentan las fotos
  // a la vez (CA8); al final de la vuelta (T2, todavia finita) hay menos.
  const revisar = (m, etiqueta = null) => {
    const enVista = m.fotos.filter((f) => f.b > 0 && f.t < m.vh);
    if (etiqueta && (enVista.length < VISIBLES_MIN || enVista.length > VISIBLES_MAX)) malos.visibles.add(`${etiqueta}: ${enVista.length}`);
    for (const f of enVista) {
      if (f.h > m.vh + 0.5 || f.w > m.vw + 0.5) malos.ancho.add(`${f.src} ${Math.round(f.w)}x${Math.round(f.h)}`);
      const l0 = horizontal ? MARGEN_H : 0, r0 = horizontal ? m.vw - MARGEN_H : m.vw;
      if (f.l < l0 - 0.5 || f.r > r0 + 0.5) malos.fuera.add(`${f.src} ${r1(f.l)}..${r1(f.r)}`);
      fracciones.set(f.src, f.w / m.vw);
      if (!horizontal && f.w / m.vw > ANCHO_MAX + 0.005) malos.fraccion.add(`${f.src} ${(f.w / m.vw * 100).toFixed(1)} %`);
      // La misma fraccion del ancho en cualquier perfil: la del generador.
      // T4: en horizontal, la composicion propia (--wh); spec 029: la tableta, la suya (--wt).
      const wu = tabletaH ? f.wut : horizontal ? f.wuh : f.wu;
      if (Math.abs(f.w - wu * unidad) > Math.max(1, 0.01 * f.w)) malos.escala.add(`${f.src} ${r1(f.w)} frente a ${r1(wu * unidad)}`);
      if (horizontal && f.h > altoMaxH + 0.5) malos.altoH.add(`${f.src} ${r1(f.h)} px`);
    }
    // CA8: nunca tres fotos seguidas (en el orden de la composicion) con el mismo borde izquierdo.
    // T3: el DOM va por ranuras (vuelta mod 3), no por vueltas: se ordena.
    const enOrden = [...m.fotos].sort((a, b) => a.vuelta - b.vuelta || a.i - b.i);
    for (let i = 2; i < enOrden.length; i++) {
      const [a, b, c] = [enOrden[i - 2], enOrden[i - 1], enOrden[i]];
      if (Math.abs(a.l - b.l) <= 2 && Math.abs(b.l - c.l) <= 2) malos.columna.add(`${a.src}, ${b.src}, ${c.src}`);
    }
  };
  revisar(m, "reposo");
  revisar(m);

  // CA8 (025): en reposo y tras 1, 2 y 3 alturas.
  for (const k of [1, 2, 3]) {
    await p.evaluate((k) => scrollTo(0, k * innerHeight), k);
    await p.waitForTimeout(150);
    revisar(await p.evaluate(medirLanding), `${k} alturas`);
  }
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(150);
  m = await p.evaluate(medirLanding);

  if (!cdp) {
    // webkit: geometria con scrollTo; lo tactil no se puede medir.
    // Infinito (T3): tres pantallas de cada cuatro vueltas bastan; `fin` crece.
    for (let y = 0, j = 0; y <= m.fin && j < 60; y += m.vh * PASO, j++) {
      await p.evaluate((y) => scrollTo(0, y), y);
      await p.waitForTimeout(80);
      revisar(await p.evaluate(medirLanding));
    }
    for (const c of ["CA8 arrastre", "CA10 parallax", "CA14 fluidez"]) noMedible.push(`landing-movil · ${c} (${motor}: sin CDP)`);
  } else {
    const x = m.vw / 2;
    const dy = m.vh * PASO;
    const y0 = m.vh * 0.7, y1 = y0 - dy;
    await p.evaluate(frameRecorder);

    // CA8: un arrastre sin inercia mueve scrollY lo mismo que el dedo.
    const movido = await arrastreMedido(cdp, p, x, y0, dy);
    m = await p.evaluate(medirLanding);
    addInv("/", "landing-movil · CA8 arrastre de N px mueve scrollY N ± 2 px (pasado el umbral del dedo)", Math.abs(movido - dy) <= 2, `dedo ${r1(dy)}, scroll ${r1(movido)}`);
    revisar(m);

    // CA9 (025): 40 arrastres hacia abajo. scrollY sube siempre, nunca
    // queda menos de una pantalla por debajo, y cada vuelta repite la
    // primera: la foto i es la misma en todas. CA10: el DOM nunca pasa de
    // tres vueltas. CA11: ningun frame > 50 ms en todo el recorrido, que
    // incluye cada vuelta anadida y cada una montada y desmontada.
    const n = new Set(m.fotos.filter((f) => f.vuelta === 0).map((f) => f.i)).size;
    const dyLargo = Math.min(450, m.vh * 0.8);
    const yA = m.vh * 0.9;
    const porI = new Map();
    const orden = new Set();
    let panel = false, retrocesos = 0, restanteMin = Infinity, nodosMax = 0, vueltaMax = 0;
    let ultimo = m.y;
    const anotar = (m) => {
      restanteMin = Math.min(restanteMin, m.restante);
      nodosMax = Math.max(nodosMax, m.nodos);
      for (const f of m.fotos) {
        vueltaMax = Math.max(vueltaMax, f.vuelta);
        const s = porI.get(f.i);
        if (s === undefined) porI.set(f.i, f.src);
        else if (s && f.src && s !== f.src) orden.add(`#${f.i}: ${s} / ${f.src} (vuelta ${f.vuelta})`);
      }
    };
    anotar(m);
    // Frames solo durante cada arrastre: medirLanding corre en la pagina y,
    // a cpu x4, sus propios frames contaban como del sitio.
    const huecos = [];
    await p.evaluate(() => { window.__framesOn = false; });
    await p.waitForTimeout(100); // que el bucle de rAF anterior se pare antes de abrir otro
    for (let j = 0; j < 40; j++) {
      await p.evaluate(frameRecorder);
      await arrastre(cdp, x, yA, yA - dyLargo);
      const st = await p.evaluate(() => { window.__framesOn = false; return window.__frames; });
      for (let q = 1; q < st.length; q++) huecos.push(st[q] - st[q - 1]);
      m = await p.evaluate(medirLanding);
      if (m.panel) panel = true;
      revisar(m);
      anotar(m);
      if (m.y < ultimo - 0.5) retrocesos++;
      ultimo = m.y;
    }
    let t = 0;
    const fps = frameStats([0, ...huecos.map((h) => (t += h))]);
    log(`  40 arrastres de ${r1(dyLargo)} px: scrollY ${r1(m.y)} · vuelta ${vueltaMax} · restante min ${r1(restanteMin)} · nodos max ${nodosMax} (n ${n}) · frames ${JSON.stringify(fps)}${cpuOk ? ` · cpu x${cpu}` : ""}`);
    addInv("/", "landing-movil · (025) scrollY no retrocede y el panel no se abre al bajar", retrocesos === 0 && !panel, `retrocesos ${retrocesos}, panel ${panel}`);
    addInv("/", "landing-movil · CA9 (025) sin final: siempre al menos una pantalla por debajo, mas de dos vueltas", restanteMin >= m.vh - 0.5 && vueltaMax >= 2, `restante min ${r1(restanteMin)} (pantalla ${m.vh}), vuelta ${vueltaMax}`);
    addInv("/", "landing-movil · CA9 (025) cada vuelta en el mismo orden", orden.size === 0 && porI.size === n, `${orden.size} distintas: ${[...orden].slice(0, 3).join(" | ")}; indices ${porI.size} de ${n}`);
    addInv("/", "landing-movil · CA10 (025) como mucho tres vueltas en el DOM", n > 0 && nodosMax <= 3 * n, `${nodosMax} de ${3 * n}`);

    if (cpu > 1) {
      if (cpuOk) addInv("/", `landing-movil · CA11 (025) sin frames > 50 ms en 40 arrastres, con las vueltas anadidas (cpu x${cpu})`, fps && fps.long === 0, JSON.stringify(fps));
      else noMedible.push(`landing-movil · CA11 cpu x${cpu}`);
    }

    // CA10: parallax entre dos puntos a 200 px.
    const parallax = async (pg, c) => {
      await pg.evaluate(() => scrollTo(0, Math.round(innerHeight * 0.5)));
      await pg.waitForTimeout(200);
      const a = await pg.evaluate(medirLanding);
      await arrastre(c, x, y0, y0 - 200);
      await pg.waitForTimeout(100);
      const b = await pg.evaluate(medirLanding);
      const d = b.y - a.y;
      // Por clave (vuelta-indice): entre a y b puede montarse o desmontarse una vuelta.
      const enB = new Map(b.fotos.map((f) => [f.k, f]));
      const ratios = a.fotos.filter((f) => enB.has(f.k)).map((f) => (f.t - enB.get(f.k).t) / d).filter((v) => Number.isFinite(v));
      return { d, min: Math.min(...ratios), max: Math.max(...ratios) };
    };
    const pr = await parallax(p, cdp);
    addInv("/", "landing-movil · CA10 cada foto se mueve 0,9-1,1 veces el scroll", pr.min >= 0.9 && pr.max <= 1.1, `scroll ${r1(pr.d)}, de ${pr.min.toFixed(3)} a ${pr.max.toFixed(3)}`);
    const red = await nuevo({ reducedMotion: "reduce" });
    const rr = await parallax(red.p, red.cdp);
    addInv("/", "landing-movil · CA10 con reduced motion, todas 1,0 ± 0,01", rr.min >= 0.99 && rr.max <= 1.01, `scroll ${r1(rr.d)}, de ${rr.min.toFixed(3)} a ${rr.max.toFixed(3)}`);
    await red.ctx.close();
  }

  log(`  anchos (fraccion del viewport): ${[...fracciones].map(([s, f]) => `${s} ${(f * 100).toFixed(1)}`).join(" · ")}`);
  const tamanos = new Set([...fracciones.values()].map((f) => Math.round(f * 100)));
  addInv("/", "landing-movil · CA3 cada foto en pantalla cabe a lo alto y a lo ancho", malos.ancho.size === 0, [...malos.ancho].slice(0, 4).join(" | "));
  addInv("/", `landing-movil · CA8 (025) ninguna foto sale por los lados${horizontal ? ` (${MARGEN_H} px)` : ""}`, malos.fuera.size === 0, `${malos.fuera.size}: ${[...malos.fuera].slice(0, 4).join(" | ")}`);
  addInv("/", `landing-movil · CA8 (025) de ${VISIBLES_MIN} a ${VISIBLES_MAX} fotos a la vez`, malos.visibles.size === 0, [...malos.visibles].slice(0, 6).join(" | "));
  if (horizontal) addInv("/", `landing-movil · CA13 (025) en horizontal, ninguna foto de mas de ${Math.round(altoMaxH)} px de alto`, malos.altoH.size === 0, `${malos.altoH.size}: ${[...malos.altoH].slice(0, 4).join(" | ")}`);
  addInv("/", "landing-movil · CA8 (025) nunca tres seguidas en la misma columna", malos.columna.size === 0, [...malos.columna].slice(0, 3).join(" | "));
  if (!horizontal) addInv("/", `landing-movil · CA7 (025) ninguna foto por encima del 40 % del ancho, al menos tres tamanos${tablet ? " (tablet)" : ""}`, malos.fraccion.size === 0 && tamanos.size >= 3, `${malos.fraccion.size} anchas: ${[...malos.fraccion].slice(0, 4).join(" | ")}; tamanos ${tamanos.size}`);
  addInv("/", "landing-movil · CA7 (025) cada foto a la fraccion del ancho del generador (igual en cualquier perfil)", malos.escala.size === 0, [...malos.escala].slice(0, 4).join(" | "));

  // CA7: un iPad cargado en vertical que gira sigue sin canvas y sin errores.
  if (tablet) {
    await p.setViewportSize({ width: CTX.viewport.height, height: CTX.viewport.width });
    await p.waitForTimeout(1500);
    const g = await p.evaluate(medirLanding);
    addInv("/", "landing-movil · CA7 tras girar a horizontal, sin canvas y sin errores", g.lienzos === 0 && errores.length === 0, `lienzos ${g.lienzos}, errores ${errores.slice(0, 2).join(" | ")}`);
  }
  await ctx.close();
}
