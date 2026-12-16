// Seccion `carrusel-movil` del diagnostico (spec 024): /albums en movil, la
// tira vertical de «Albumes A» (docs/referencias/movil/Albums-A.dc.html) con
// la fisica del carrusel de escritorio girada.
//
// Solo en modo dispositivo. Si el perfil no es movil, comprueba solo CA4: que
// alli sigue el carrusel de escritorio. Desde la spec 029 la tableta en
// horizontal es movil pero lleva el carrusel de escritorio escalado: la mide
// scripts/lib/carruselTableta.mjs (CA3, CA7), y en los perfiles de tableta,
// en las dos orientaciones, tambien el giro (CA7b).
//
// Las medidas del lienzo son a 390 px de ancho y se escalan por la unidad de
// la tira, u (window.__tira.estado.u: ancho / 390 en vertical); la tipografia
// no. En horizontal (movil-h) las medidas de CA5 y CA6 llegan con la enmienda
// de T5: hasta entonces se mide CA7. Desde la spec 028 (2026-12-10), la tira
// va sobre blanco y sus bandas se estrechan al alejarse (enmienda 1, sin
// rueda): CA5 a CA7 miden esa geometria (CA3 a CA7 de la 028), con la
// formula del estrechamiento y los valores que da la sonda.
//
// Lee la tira por atributos `data-*` que no cambian nada visible:
// data-tira, data-tira-lamina=<slug>, data-tira-abierta, data-tira-panel,
// data-tira-info, data-tira-titulo, data-tira-lugar, data-tira-contador; y la
// sonda de solo lectura window.__tira.

import { MOVIL, MOVIL_H, TABLETA_H } from "./navegacion.mjs";
import { esTableta, seccionCarruselTableta, seccionGiroTableta } from "./carruselTableta.mjs";
import { touchSwipe } from "./dispositivo.mjs";

const LIENZO = 390;
// Spec 028 (imagen de Javi, 2026-12-10): abierta de 292,5u (390u con
// portada 4:3), bloque de 74u bajo ella; bandas de 28u a 16u de cada borde,
// huecos de 20u; nombre a 12u del borde izquierdo de la banda.
const ABIERTA = 292.5, BANDA = 28, HUECO = 20, INFO = 74, LADO = 16, NOMBRE = 12;
const ESPERA = 3000;
const ESPERA_CAMBIO = 1500;
const RECORTE_SAFARI = 80;
const TOL = 1, TOL_IMG = 0.5, TOL_FS = 0.5;
const r1 = (x) => (x == null || Number.isNaN(x) ? "—" : Math.round(x * 10) / 10);
const cerca = (a, b, t = TOL) => a != null && b != null && Math.abs(a - b) <= t;
// La abierta mide ABIERTA salvo que la pantalla no de para una banda entera
// de 28u a cada lado dentro de los limites (60 px bajo el borde, por el +,
// y 12 px de fundido): entonces, lo justo para que quepa (iPad mini,
// respuesta de Javi 2026-12-12). Calculado aqui, no leido de la sonda.
const LIMITE = 60, FUNDIDO_LIMITE = 12;
const abiertaU = (m) => {
  const u = m.estado?.u ?? 1;
  const zh = m.recorte ? m.recorte.b - m.recorte.t : m.vvh;
  return Math.min(ABIERTA, Math.max(BANDA, 2 * ((zh / 2 - LIMITE - FUNDIDO_LIMITE) / u - HUECO - BANDA) - INFO));
};

async function abrir(browser, CTX, BASE, extra = {}) {
  const ctx = await browser.newContext({ ...CTX, ...extra });
  const p = await ctx.newPage();
  await p.goto(BASE + "/albums", { waitUntil: "load", timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(ESPERA);
  return { ctx, p };
}

// Todo en coordenadas de viewport: la pagina no tiene scroll.
async function medir(p) {
  return p.evaluate(() => {
    const caja = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const vis = (e) => !!e && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden" && e.getBoundingClientRect().height > 0;
    const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
    const tira = main?.querySelector("[data-tira]");
    const texto = (e) => { if (!e) return null; const s = getComputedStyle(e); return { caja: caja(e), fs: parseFloat(s.fontSize), lh: s.lineHeight, peso: s.fontWeight, tt: s.textTransform, ls: parseFloat(s.letterSpacing), color: s.color, texto: e.textContent.trim().replace(/\s+/g, " ") }; };
    const laminas = tira ? [...tira.querySelectorAll("[data-tira-lamina]")].map((f) => {
      const img = f.querySelector("img");
      const panel = f.querySelector("[data-tira-panel]");
      const sp = panel && getComputedStyle(panel);
      return {
        slug: f.getAttribute("data-tira-lamina"), abierta: f.hasAttribute("data-tira-abierta"),
        // Spec 028: las que no caben, ocultas; las que cruzan el limite, a
        // medio fundir.
        oculta: getComputedStyle(f).visibility === "hidden",
        op: parseFloat(getComputedStyle(f).opacity),
        caja: caja(f), img: caja(img), ratio: (+img.getAttribute("width")) / (+img.getAttribute("height")),
        panel: sp ? { color: sp.backgroundColor, opacidad: parseFloat(sp.opacity), grano: /grano/.test(sp.backgroundImage) } : null,
      };
    }) : [];
    // La caja que recorta la tira: el padre de la fila.
    const fila = tira?.querySelector("[data-tira-lamina]")?.parentElement;
    // Spec 025: sin barra abajo ni `← Suquia` en movil; la tira va del icono
    // del menu al bloque de informacion.
    const suquia = [...document.querySelectorAll("[data-menu-movil]")].find(vis);
    const barra = [...document.querySelectorAll("[data-barra-movil]")].find(vis);
    const de = document.documentElement;
    return {
      vw: innerWidth, vh: innerHeight, vvh: visualViewport?.height ?? innerHeight,
      tira: !!tira, escritorio: [...document.querySelectorAll("[data-carousel-slide]")].filter(vis).map((s) => caja(s).h),
      estado: window.__tira?.estado ?? null,
      recorte: caja(fila?.parentElement), laminas,
      suquia: caja(suquia), barra: caja(barra),
      info: caja(tira?.querySelector("[data-tira-info]")),
      nombres: tira ? [...tira.querySelectorAll("[data-tira-nombre]")].map((n) => ({ slug: n.getAttribute("data-tira-nombre"), caja: caja(n), op: parseFloat(getComputedStyle(n).opacity), texto: n.textContent.trim().replace(/\s+/g, " "), spans: [...n.children].map((c) => ({ caja: caja(c), color: getComputedStyle(c).color, fs: parseFloat(getComputedStyle(c).fontSize), tt: getComputedStyle(c).textTransform })) })) : [],
      menuColor: (() => { const b = [...document.querySelectorAll("[data-menu-movil]")].find(vis); return b ? getComputedStyle(b).color : null; })(),
      titulo: texto(tira?.querySelector("[data-tira-titulo]")),
      lugar: texto(tira?.querySelector("[data-tira-lugar]")),
      contador: texto(tira?.querySelector("[data-tira-contador]")),
      scroll: { sh: de.scrollHeight, ch: de.clientHeight, sw: de.scrollWidth, cw: de.clientWidth },
    };
  });
}

const corta = (a, b) => !!a && !!b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
const dentro = (a, r) => ({ l: Math.max(a.l, r.l), r: Math.min(a.r, r.r), t: Math.max(a.t, r.t), b: Math.min(a.b, r.b) });
const visibles = (m) => m.laminas.filter((l) => !l.oculta && l.caja.h > 0.5 && m.recorte && corta(l.caja, m.recorte)).sort((a, b) => a.caja.t - b.caja.t);

// CA5 en una medida: la abierta y las bandas visibles.
function ca5(m, u) {
  const errores = [];
  const ab = m.laminas.find((l) => l.abierta);
  if (!ab) return [`sin lamina abierta`];
  // La abierta mas su bloque, centradas en la tira (la pantalla).
  const zona = m.recorte ? (m.recorte.t + m.recorte.b) / 2 : null;
  const A = abiertaU(m);
  const ancho = (l) => A * u * l.ratio;
  const c = ab.caja;
  if (!cerca(c.h, A * u)) errores.push(`${ab.slug} abierta alto ${r1(c.h)} (${r1(A * u)})`);
  if (!cerca(c.w, ancho(ab))) errores.push(`${ab.slug} abierta ancho ${r1(c.w)} (${r1(ancho(ab))})`);
  const centro = c.t + ((A + INFO) * u) / 2;
  if (!cerca(centro, zona)) errores.push(`${ab.slug} centro y de abierta + bloque ${r1(centro)} (pantalla ${r1(zona)})`);
  const desvio = Math.abs(ab.img.w / ab.img.h - ab.ratio) / ab.ratio;
  if (desvio >= 0.01 || !cerca(ab.img.w, c.w, TOL_IMG) || !cerca(ab.img.h, c.h, TOL_IMG)) errores.push(`${ab.slug} abierta recortada (img ${r1(ab.img.w)}x${r1(ab.img.h)}, desvio ${r1(desvio * 100)} %)`);
  // Enmienda 1 (Javi, 2026-12-01): todas las bandas tienen el ancho de la
  // portada mas ancha abierta (las apaisadas), con la foto escalada sin
  // deformar hasta ese ancho; abierta, cada lamina tiene el ancho natural de
  // su portada.
  // Spec 028: a 16u de cada borde.
  const anchoBanda = Math.min(Math.max(...m.laminas.map(ancho)), m.vw - 2 * LADO * u);
  const vs = visibles(m);
  // El estrechamiento (spec 028, enmienda 1): la banda k de cada lado
  // (k = 0 la pegada a la abierta) tiene BANDA·r^k de alto y su centro a
  // inicio + paso·(1 − r^k)/(−ln r) del centro; la primera, entera y donde
  // siempre. Ninguna que se vea, ni fundida, sale de los limites (bajo el +
  // y sobre el pie).
  const es = m.estado?.estrechamiento;
  const cy = es ? (m.estado.zona?.top ?? 0) + es.centro : null;
  if (!es) errores.push("sin estrechamiento en la sonda");
  else for (const lado of [-1, 1]) {
    const ln = -Math.log(es.ratio);
    const bandas = vs.filter((l) => !l.abierta && Math.sign((l.caja.t + l.caja.b) / 2 - cy) === lado)
      .sort((a, b) => Math.abs((a.caja.t + a.caja.b) / 2 - cy) - Math.abs((b.caja.t + b.caja.b) / 2 - cy));
    if (!bandas.length) errores.push(`sin bandas ${lado > 0 ? "abajo" : "arriba"}`);
    bandas.forEach((l, k) => {
      const h = BANDA * u * es.ratio ** k;
      const c = cy + lado * (es.inicio + (es.paso * (1 - es.ratio ** k)) / ln);
      if (!cerca(l.caja.t, c - h / 2) || !cerca(l.caja.b, c + h / 2)) errores.push(`${l.slug} banda ${lado > 0 ? "abajo" : "arriba"} ${k + 1}: ${r1(l.caja.t)}..${r1(l.caja.b)} (${r1(c - h / 2)}..${r1(c + h / 2)})`);
      const [lt, lb] = es.limites.map((x) => x + (m.estado.zona?.top ?? 0));
      if (l.op > 0 && (l.caja.t < lt - 0.5 || l.caja.b > lb + 0.5)) errores.push(`${l.slug} fuera de los limites ${r1(lt)}..${r1(lb)}: ${r1(l.caja.t)}..${r1(l.caja.b)}`);
    });
  }
  for (const l of vs) {
    const lc = l.caja;
    const w = l.abierta ? ancho(l) : anchoBanda;
    const s = w / ancho(l);
    if (!cerca((lc.l + lc.r) / 2, m.vw / 2)) errores.push(`${l.slug} no centrada a lo ancho (${r1(lc.l)}..${r1(lc.r)})`);
    if (!cerca(lc.w, w)) errores.push(`${l.slug} ancho ${r1(lc.w)} (${r1(w)})`);
    if ((!l.abierta || l.ratio > 1) && !cerca(lc.l, (m.vw - w) / 2)) errores.push(`${l.slug} margen ${r1(lc.l)} (${r1((m.vw - w) / 2)})`);
    if (!cerca(l.img.h, A * u * s, TOL_IMG) || !cerca(l.img.w, ancho(l) * s, TOL_IMG)) errores.push(`${l.slug} img ${r1(l.img.w)}x${r1(l.img.h)} (${r1(ancho(l) * s)}x${r1(A * u * s)})`);
    if (l.abierta) continue;
    if (!l.panel || l.panel.color !== "rgb(17, 17, 17)" || !cerca(l.panel.opacidad, 0.9, 0.01) || !l.panel.grano) errores.push(`${l.slug} velo ${JSON.stringify(l.panel)}`);
  }
  return errores;
}

// CA6 en una medida: tipografia del bloque y que nada lo cruce.
function ca6(m, u) {
  const errores = [];
  // El bloque cuelga de la abierta y mide 74u.
  const ab = m.laminas.find((l) => l.abierta);
  if (!ab || !m.info || !cerca(m.info.t, ab.caja.b) || !cerca(m.info.h, INFO * u)) errores.push(`bloque ${r1(m.info?.t)}..${r1(m.info?.b)} frente a la abierta, que acaba en ${r1(ab?.caja.b)} (alto ${r1(INFO * u)})`);
  // Cada banda visible lleva su nombre y su numero, dentro de ella, a la
  // izquierda (spec 028, CA5): el nombre a 12u de su borde, blanco; el
  // numero en #888888.
  // Enmienda 1: el nombre nunca se aplasta (su caja mide una banda entera)
  // y solo lo llevan, entero, las bandas enteras de al menos 0,6 de alto.
  for (const v of visibles(m).filter((l) => !l.abierta)) {
    const cy = (v.caja.t + v.caja.b) / 2;
    const n = m.nombres.find((x) => x.slug === v.slug && cerca((x.caja.t + x.caja.b) / 2, cy));
    if (n && !cerca(n.caja.h, BANDA * u)) errores.push(`${v.slug}: nombre aplastado (${r1(n.caja.h)} px, ${r1(BANDA * u)})`);
    if (v.op < 0.99 || v.caja.h < 0.6 * BANDA * u - 0.5) continue;
    if (!n || n.op < 0.99) { errores.push(`${v.slug}: sin nombre en la banda (${r1(cy)})`); continue; }
    const [nom, num] = n.spans;
    if (!nom || !num || nom.caja.r > v.caja.r + 0.5 || num.caja.r > v.caja.r + 0.5 || nom.caja.t < v.caja.t - 0.5 || nom.caja.b > v.caja.b + 0.5) errores.push(`${v.slug}: nombre fuera de la banda`);
    if (nom && (nom.color !== "rgb(255, 255, 255)" || nom.tt !== "uppercase" || !cerca(nom.fs, 12, TOL_FS))) errores.push(`${v.slug}: nombre ${nom.fs}px ${nom.tt} ${nom.color}`);
    if (nom && !cerca(nom.caja.l, v.caja.l + NOMBRE * u)) errores.push(`${v.slug}: nombre a ${r1(nom.caja.l - v.caja.l)} px del borde (${r1(NOMBRE * u)})`);
    if (num && (num.color !== "rgb(136, 136, 136)" || !(num.caja.l > nom.caja.r))) errores.push(`${v.slug}: numero ${num.color} en ${r1(num.caja.l)}`);
  }
  const { titulo: t, lugar: l, contador: c } = m;
  if (!t || !l || !c) return ["bloque de informacion incompleto"];
  if (!cerca(t.fs, 30, TOL_FS) || t.lh !== "34px" || t.peso !== "500") errores.push(`titulo ${t.fs}/${t.lh} ${t.peso}`);
  if (!cerca(l.fs, 12, TOL_FS) || l.tt !== "uppercase" || !cerca(l.ls, 12 * 0.18, 0.05) || l.color !== "rgb(136, 136, 136)") errores.push(`lugar ${l.fs}px ${l.tt} ${r1(l.ls)} ${l.color}`);
  const n = m.estado ? String(((m.estado.activo % 4) + 4) % 4 + 1).padStart(2, "0") : "??";
  if (!cerca(c.fs, 14, TOL_FS) || c.color !== "rgb(102, 102, 102)" || c.texto !== `${n} / 04`) errores.push(`contador ${c.fs}px ${c.color} «${c.texto}»`);
  const trozos = visibles(m).map((v) => ({ slug: v.slug, caja: dentro(v.caja, m.recorte) }));
  for (const [nombre, x] of [["titulo", t], ["lugar", l], ["contador", c]]) {
    for (const v of trozos) if (corta(x.caja, v.caja)) errores.push(`${nombre} cruza ${v.slug}`);
    if (corta(x.caja, m.barra)) errores.push(`${nombre} cruza la barra`);
  }
  return errores;
}

// CA7: todo cabe y la pagina no tiene scroll nativo.
function ca7(m) {
  const errores = [];
  const ab = m.laminas.find((l) => l.abierta);
  if (m.barra) errores.push(`barra visible en /albums`);
  if (!m.info || m.info.b > m.vvh + 0.5) errores.push(`bloque ${r1(m.info?.b)} bajo el viewport ${r1(m.vvh)}`);
  if (!ab || ab.caja.t < -0.5 || ab.caja.b > m.vvh + 0.5) errores.push(`abierta ${r1(ab?.caja.t)}..${r1(ab?.caja.b)} fuera del viewport`);
  // Spec 028 (CA4): la tira acaba dentro de la pantalla y por debajo del
  // + del menu: ninguna banda cortada por el borde.
  const vs = visibles(m);
  const cortada = vs.filter((v) => v.caja.t < -0.5 || v.caja.b > m.vvh + 0.5);
  if (!vs.length || cortada.length) errores.push(`bandas cortadas por el borde: ${cortada.map((v) => `${v.slug} ${r1(v.caja.t)}..${r1(v.caja.b)}`).join(", ")} (alto ${r1(m.vvh)})`);
  if (vs.length && m.suquia && vs[0].caja.t < m.suquia.b) errores.push(`la primera banda (${r1(vs[0].caja.t)}) sube hasta el + (${r1(m.suquia.b)})`);
  const s = m.scroll;
  if (s.sh !== s.ch || s.sw !== s.cw) errores.push(`scroll ${s.sh}/${s.ch} x ${s.sw}/${s.cw}`);
  return errores;
}

export async function seccionCarruselMovil({ browser, BASE, CTX, log, rule, addInv }) {
  rule("carrusel-movil");
  const { ctx, p } = await abrir(browser, CTX, BASE);
  const [movil, horizontal, tabletaH] = await p.evaluate((qs) => qs.map((q) => matchMedia(q).matches), [MOVIL, MOVIL_H, TABLETA_H]).catch(() => [false, false, false]);
  const m0 = await medir(p).catch(() => null);

  if (tabletaH) {
    await ctx.close();
    await seccionCarruselTableta({ browser, BASE, CTX, log, addInv });
    await seccionGiroTableta({ browser, BASE, CTX, log, addInv });
    return;
  }

  if (!movil) {
    await ctx.close();
    const alto = m0?.escritorio ?? [];
    log(`  no es movil: solo CA4 · tira ${m0?.tira} · laminas de escritorio ${alto.length}, alto ${[...new Set(alto.map(r1))].join("/")}`);
    addInv("/albums", "carrusel-movil · CA4 fuera de movil sigue el carrusel de escritorio", !!m0 && !m0.tira && alto.length > 0 && alto.every((h) => cerca(h, 500)), `tira ${m0?.tira}, laminas ${alto.length}`);
    return;
  }
  if (!m0?.tira || !m0.estado) {
    await ctx.close();
    addInv("/albums", "carrusel-movil · la tira esta montada", false, `tira ${m0?.tira}, __tira ${!!m0?.estado}`);
    return;
  }
  const u = m0.estado.u;
  log(`  perfil movil${horizontal ? " horizontal" : " vertical"} · ${m0.vw}x${m0.vh} · u ${r1(u)} (lienzo ${r1(m0.vw / LIENZO)}) · bloque ${r1(m0.info?.t)}..${r1(m0.info?.b)}`);

  // Las cuatro, cambiando con ArrowDown: cada portada abierta una vez.
  const medidas = [m0];
  for (let i = 1; i < 4; i++) {
    await p.keyboard.press("ArrowDown");
    await p.waitForTimeout(ESPERA_CAMBIO);
    medidas.push(await medir(p));
  }
  // Fuera de /albums el + sigue #111111.
  await p.goto(BASE + "/", { waitUntil: "load", timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(500);
  const menuFuera = await p.evaluate(() => { const b = [...document.querySelectorAll("[data-menu-movil]")].find((e) => e.getBoundingClientRect().height > 0); return b ? getComputedStyle(b).color : null; }).catch(() => null);
  addInv("/albums", "carrusel-movil · CA6 (028) el + del menu #111111 en /", menuFuera === "rgb(17, 17, 17)", `${menuFuera}`);
  await ctx.close();

  for (const m of medidas) {
    const ab = m.laminas.find((l) => l.abierta);
    const vs = visibles(m);
    log(`    ${m.estado?.slug} · abierta ${r1(ab?.caja.w)}x${r1(ab?.caja.h)} centro y ${r1(ab && (ab.caja.t + ab.caja.b) / 2)} · bandas ${vs.filter((v) => !v.abierta).map((v) => `${v.slug} ${r1(v.caja.w)}x${r1(v.caja.h)}`).join(", ")} · «${m.titulo?.texto}» «${m.contador?.texto}»`);
  }

  if (horizontal) {
    log("  horizontal: CA5 y CA6 esperan las medidas de T5");
  } else {
    const e5 = medidas.flatMap((m) => ca5(m, u));
    addInv("/albums", "carrusel-movil · CA3 (028) reposo (abierta 292,5u, bandas a 16u del borde, la primera de 28u y las demas estrechandose, velo)", !e5.length, e5.slice(0, 6).join("; "));
    const e6 = medidas.flatMap((m) => ca6(m, u));
    addInv("/albums", "carrusel-movil · CA5 (028) bloque bajo la abierta, tipografia, nombre y numero a la izquierda de cada banda", !e6.length, e6.slice(0, 6).join("; "));
  }
  addInv("/albums", "carrusel-movil · CA4 (028) ninguna banda cortada ni bajo el +, sin scroll nativo", !ca7(m0).length, ca7(m0).join("; "));
  addInv("/albums", "carrusel-movil · CA6 (028) el + del menu #111111 en /albums", m0.menuColor === "rgb(17, 17, 17)", `${m0.menuColor}`);

  // CA7 con el alto recortado como la barra de Safari (M10).
  const vp = CTX.viewport;
  if (vp) {
    const recortado = await abrir(browser, CTX, BASE, { viewport: { width: vp.width, height: vp.height - RECORTE_SAFARI } });
    const mr = await medir(recortado.p).catch(() => null);
    await recortado.ctx.close();
    const er = mr ? ca7(mr) : ["sin medida"];
    log(`  alto ${vp.height - RECORTE_SAFARI} px · zona ${r1(mr?.recorte?.t)}..${r1(mr?.recorte?.b)} · bloque ${r1(mr?.info?.t)}..${r1(mr?.info?.b)} · barra ${r1(mr?.barra?.t)}`);
    addInv("/albums", `carrusel-movil · CA4 con ${RECORTE_SAFARI} px menos de alto`, !er.length, er.join("; "));
    if (!horizontal && mr) {
      const e = ca5(mr, mr.estado?.u ?? u);
      addInv("/albums", `carrusel-movil · CA3 con ${RECORTE_SAFARI} px menos de alto`, !e.length, e.slice(0, 6).join("; "));
    }
  }

  await gestos({ browser, BASE, CTX, log, addInv });
  // Spec 029, CA7b: al final, para no dejar la tira esperando a mitad de las
  // medidas de tiempo.
  if (esTableta(CTX)) await seccionGiroTableta({ browser, BASE, CTX, log, addInv });
}

// ---------------------------------------------------------------------------
// T2: CA8, CA9 y CA10, con toques reales de CDP.

const PASO = BANDA + HUECO;
const ESPERA_REPOSO = 1500;
const ESPERA_RAPIDO = 3500;
const ASIENTO_MAX_MS = 1000;
const DESPLIEGUE = [450, 550];
const FUNDIDO = [170, 230];

// Graba un registro por frame, despues del bucle de la tira (que se
// registro antes): el indice activo, su desplazamiento, el centro, alto y
// opacidad de la lamina activa, la opacidad del bloque, y el tamaño de
// layout (offsetWidth x offsetHeight) de cada lamina montada.
async function grabar(p) {
  await p.evaluate(() => {
    window.__grab = [];
    window.__grabando = true;
    const f = (t) => {
      if (!window.__grabando) return;
      const e = window.__tira?.estado;
      if (e) {
        const el = document.querySelector(`[data-tira-indice="${e.activo}"]`);
        const b = el?.getBoundingClientRect();
        const info = document.querySelector("[data-tira-info]");
        window.__grab.push({
          t, activo: e.activo, off: e.offsetPx, encajando: e.encajando,
          c: b ? (b.top + b.bottom) / 2 : null, h: b?.height ?? null, w: b?.width ?? null,
          op: el ? parseFloat(getComputedStyle(el).opacity) : null,
          opInfo: info ? parseFloat(getComputedStyle(info).opacity) : null,
          lay: [...document.querySelectorAll("[data-tira-indice]")].map((l) => `${l.getAttribute("data-tira-lamina")}:${l.offsetWidth}x${l.offsetHeight}`),
          // Spec 028, CA7: cada lamina a la vista, con su centro, su alto
          // visible y su apertura.
          bandas: [...document.querySelectorAll("[data-tira-indice]")].map((l) => {
            const i = +l.getAttribute("data-tira-indice"), bb = l.getBoundingClientRect();
            return { i, c: (bb.top + bb.bottom) / 2, h: getComputedStyle(l).visibility === "hidden" ? 0 : bb.height, open: e.apertura?.[i] ?? 0 };
          }),
          centro: e.estrechamiento ? (e.zona?.top ?? 0) + e.estrechamiento.centro : null,
        });
      }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}

async function parar(p) {
  return p.evaluate(() => { window.__grabando = false; return window.__grab; });
}

const ahora = (p) => p.evaluate(() => performance.now());
const estado = (p) => p.evaluate(() => window.__tira?.estado ?? null).catch(() => null);

// Un deslizamiento de `px` (positivo, hacia arriba) a `vel` px por toque de
// 16 ms, centrado en la abierta. Devuelve el registro y el instante en que
// se levanta el dedo.
// Spec 028, CA11: los frames de cada deslizamiento, para contar los de mas
// de 50 ms (solo log; se compara con la linea base a mano).
const FRAME_LARGO_MS = 50;
const fluidez = { frames: 0, largos: 0, peor: 0 };
function contarFrames(reg) {
  for (let i = 1; i < reg.length; i++) {
    const dt = reg[i].t - reg[i - 1].t;
    fluidez.frames++;
    if (dt > FRAME_LARGO_MS) fluidez.largos++;
    fluidez.peor = Math.max(fluidez.peor, dt);
  }
}

async function deslizar(p, cdp, x, c0, px, vel, espera) {
  await grabar(p);
  const pasos = Math.max(2, Math.ceil(Math.abs(px) / vel));
  await touchSwipe(cdp, { x, y: c0 + px / 2 }, { x, y: c0 - px / 2 }, { steps: pasos, stepMs: 16 });
  const suelta = await ahora(p);
  await p.waitForTimeout(espera);
  const reg = await parar(p);
  contarFrames(reg);
  return { reg, suelta };
}

// CA8 de un deslizamiento lento: el cambio llega a medio paso, con la
// lamina nueva aun fuera del centro, y al soltar se asienta centrada.
function ca8Lento(reg, suelta, a0, c0, paso, sentido) {
  const errores = [];
  const fin = reg.at(-1);
  if (!fin || fin.activo !== a0 + sentido) errores.push(`activo ${a0} -> ${fin?.activo} (esperado ${a0 + sentido})`);
  const i = reg.findIndex((r) => r.activo !== a0);
  if (i < 0) return [...errores, "no hubo cambio"];
  const r = reg[i];
  const recorrido = (r.activo - a0) * paso + r.off;
  const previo = i > 0 ? (reg[i - 1].activo - a0) * paso + reg[i - 1].off : 0;
  if (Math.abs(previo) > paso / 2 + 0.01 || Math.abs(recorrido) < paso / 2 - 0.01) errores.push(`cambio con recorrido ${r1(previo)} -> ${r1(recorrido)} (medio paso ${r1(paso / 2)})`);
  if (Math.abs(r.c - c0) <= 1) errores.push(`la nueva ya estaba centrada al cambiar (${r1(r.c)})`);
  let ultimo = -1;
  reg.forEach((x, j) => { if (x.activo !== fin.activo || Math.abs(x.c - c0) > 1) ultimo = j; });
  const asiento = ultimo + 1 < reg.length ? reg[ultimo + 1].t - suelta : Infinity;
  if (!(asiento <= ASIENTO_MAX_MS)) errores.push(`asentada a ${r1(asiento)} ms de soltar (max ${ASIENTO_MAX_MS})`);
  return { errores, cambio: recorrido, centroCambio: r.c, asiento };
}

// Spec 028, CA7: en cada frame, las bandas cerradas de cada lado menguan al
// alejarse del centro; entre dos frames, ninguna cambia de alto mas de un
// cuarto de banda.
const rueda = { frames: 0, salto: 0, errores: [] };
function comprobarRueda(reg, u) {
  const tope = (BANDA * u) / 4;
  let previo = null;
  for (const r of reg) {
    if (!r.bandas || r.centro == null) continue;
    rueda.frames++;
    for (const lado of [-1, 1]) {
      const bs = r.bandas.filter((b) => b.open < 0.001 && b.h > 0.5 && Math.sign(b.c - r.centro) === lado)
        .sort((a, b) => Math.abs(a.c - r.centro) - Math.abs(b.c - r.centro));
      for (let k = 1; k < bs.length; k++) if (bs[k].h > bs[k - 1].h + 0.5) rueda.errores.push(`t ${r1(r.t)}: banda ${bs[k].i} (${r1(bs[k].h)}) mas alta que ${bs[k - 1].i} (${r1(bs[k - 1].h)}), mas cerca`);
    }
    if (previo) for (const b of r.bandas) {
      const a = previo.get(b.i);
      // Una que se oculta al salir de los limites ya llega fundida: solo
      // cuenta el cambio entre dos frames en que se ve.
      if (a == null || a === 0 || b.h === 0 || b.open > 0.001) continue;
      const d = Math.abs(b.h - a);
      rueda.salto = Math.max(rueda.salto, d);
      if (d > tope) rueda.errores.push(`t ${r1(r.t)}: banda ${b.i} salta ${r1(d)} px`);
    }
    previo = new Map(r.bandas.map((b) => [b.i, b.h]));
  }
}

async function gestos({ browser, BASE, CTX, log, addInv }) {
  rueda.frames = rueda.salto = 0;
  rueda.errores = [];
  const { ctx, p } = await abrir(browser, CTX, BASE);
  let cdp;
  try { cdp = await ctx.newCDPSession(p); } catch {
    await ctx.close();
    log("  NO MEDIBLE CA8 a CA10: sin CDP para toques reales en este motor");
    return;
  }
  const e0 = await estado(p);
  const m0 = await medir(p).catch(() => null);
  const ab0 = m0?.laminas.find((l) => l.abierta);
  if (!e0 || !ab0) {
    await ctx.close();
    addInv("/albums", "carrusel-movil · CA8 tira medible", false, "sin __tira o sin abierta");
    return;
  }
  const u = e0.u, paso = PASO * u, x = m0.vw / 2;
  const c0 = (ab0.caja.t + ab0.caja.b) / 2;
  const slugs = [e0.slug];

  // CA8: lento hacia arriba y hacia abajo (~1,5 px por toque).
  const e8 = [];
  for (const sentido of [1, -1]) {
    const a0 = (await estado(p)).activo;
    const { reg, suelta } = await deslizar(p, cdp, x, c0, sentido * 0.75 * paso, 1.5, ESPERA_REPOSO);
    const res = ca8Lento(reg, suelta, a0, c0, paso, sentido);
    comprobarRueda(reg, u);
    const errs = Array.isArray(res) ? res : res.errores;
    log(`  CA8 lento ${sentido > 0 ? "arriba" : "abajo"}: ${a0} -> ${reg.at(-1)?.activo} · cambio a ${r1(res.cambio)} px (medio paso ${r1(paso / 2)}), nueva a ${r1(res.centroCambio - c0)} px del centro · asentada a ${r1(res.asiento)} ms`);
    e8.push(...errs.map((x) => `${sentido > 0 ? "arriba" : "abajo"}: ${x}`));
  }
  // Rapido hacia arriba: encadena y encaja en uno.
  {
    const a0 = (await estado(p)).activo;
    const { reg } = await deslizar(p, cdp, x, c0, 2.5 * paso, 2.5 * paso / 6, ESPERA_RAPIDO);
    const fin = reg.at(-1);
    const e = await estado(p);
    log(`  CA8 rapido arriba: ${a0} -> ${fin?.activo} · centro final a ${r1(fin && fin.c - c0)} px · encajando ${e?.encajando}`);
    if (!fin || fin.activo - a0 < 2) e8.push(`rapido: ${a0} -> ${fin?.activo} (al menos 2)`);
    if (!fin || Math.abs(fin.c - c0) > 1 || e?.encajando || Math.abs(e?.offsetPx ?? 1) > 0.01) e8.push(`rapido: no encaja (centro ${r1(fin && fin.c - c0)}, offset ${r1(e?.offsetPx)})`);
  }
  addInv("/albums", "carrusel-movil · CA8 deslizar cambia a medio paso y se asienta centrada", !e8.length, e8.slice(0, 6).join("; "));
  {
    const e7 = rueda.errores.slice(0, 6);
    log(`  CA7 (028) estrechamiento en los deslizamientos lentos: ${rueda.frames} frames · mayor cambio de alto entre frames ${r1(rueda.salto)} px (max ${r1(BANDA * u / 4)})`);
    addInv("/albums", "carrusel-movil · CA7 (028) las bandas menguan al alejarse, sin saltos", !rueda.errores.length && rueda.frames > 0, e7.join("; ") || `${rueda.frames} frames`);
  }

  // CA9: solo transform y opacity; el despliegue con una flecha.
  {
    await grabar(p);
    const t0 = await p.evaluate(() => { const t = performance.now(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" })); return t; });
    await p.waitForTimeout(ESPERA_REPOSO);
    const reg = await parar(p);
    const alto = abiertaU(m0) * u;
    let ultimo = -1;
    // La tolerancia en u, como todo en la tira: el muelle es el mismo, y
    // 0,5 px fijos le piden mas tiempo cuanto mayor es la pantalla.
    const tol = 0.5 * u;
    reg.forEach((r, j) => { if (Math.abs(r.h - alto) > tol || Math.abs(r.c - c0) > tol) ultimo = j; });
    const despliegue = ultimo + 1 < reg.length ? reg[ultimo + 1].t - t0 : Infinity;
    const lay = layoutCambia(reg);
    log(`  CA9 despliegue con ArrowDown: en reposo a ${r1(despliegue)} ms · layout de laminas ${lay.length ? lay.join(", ") : "constante"}`);
    const e9 = [];
    if (!(despliegue >= DESPLIEGUE[0] && despliegue <= DESPLIEGUE[1])) e9.push(`despliegue ${r1(despliegue)} ms (${DESPLIEGUE.join("–")})`);
    if (lay.length) e9.push(`layout cambia: ${lay.slice(0, 3).join(", ")}`);
    addInv("/albums", "carrusel-movil · CA9 solo transform y opacity, despliegue 450–550 ms", !e9.length, e9.join("; "));
  }

  // Enmienda 1: una portada vertical pierde ancho poco a poco al abrirse,
  // de la banda (el ancho de las apaisadas) a su ancho natural, sin saltos.
  {
    const ratios = new Map(m0.laminas.map((l) => [l.slug, l.ratio]));
    const anchoBanda = Math.min(Math.max(...[...ratios.values()].map((r) => abiertaU(m0) * u * r)), m0.vw - 2 * LADO * u);
    const siguiente = () => p.evaluate(() => {
      const a = window.__tira.estado.activo;
      return document.querySelector(`[data-tira-indice="${a + 1}"]`)?.getAttribute("data-tira-lamina") ?? null;
    });
    for (let i = 0; i < 4 && !((ratios.get(await siguiente()) ?? 2) < 1); i++) {
      await p.keyboard.press("ArrowDown");
      await p.waitForTimeout(ESPERA_CAMBIO);
    }
    const slug = await siguiente();
    const anchoAbierta = abiertaU(m0) * u * (ratios.get(slug) ?? 0);
    await grabar(p);
    const t0 = await p.evaluate(() => { const t = performance.now(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" })); return t; });
    await p.waitForTimeout(ESPERA_REPOSO);
    const reg = (await parar(p)).filter((r) => r.t >= t0 && r.w != null);
    const tras = reg.filter((r) => r.activo === reg.at(-1)?.activo);
    const intermedios = tras.filter((r) => r.w < anchoBanda - 1 && r.w > anchoAbierta + 1).length;
    let salto = 0;
    for (let i = 1; i < tras.length; i++) salto = Math.max(salto, tras[i - 1].w - tras[i].w);
    const crece = tras.some((r, i) => i > 0 && r.w > tras[i - 1].w + 0.5);
    const fin = tras.at(-1)?.w;
    log(`  enmienda 1 · ${slug}: banda ${r1(anchoBanda)} -> abierta ${r1(anchoAbierta)} · ${intermedios} frames intermedios de ${tras.length} · mayor paso ${r1(salto)} px · final ${r1(fin)}`);
    const e = [];
    if (!(ratios.get(slug) < 1)) e.push(`no hay portada vertical (${slug})`);
    if (intermedios < 10) e.push(`${intermedios} frames intermedios (min 10)`);
    if (crece) e.push("el ancho vuelve a crecer");
    if (salto > (anchoBanda - anchoAbierta) / 4) e.push(`salto de ${r1(salto)} px`);
    if (!cerca(fin, anchoAbierta)) e.push(`final ${r1(fin)} (${r1(anchoAbierta)})`);
    addInv("/albums", "carrusel-movil · enmienda 1: la vertical pierde ancho poco a poco al abrirse", !e.length, e.join("; "));
  }

  // CA10: circular. Cuatro pasos lentos arriba vuelven al de partida, y
  // cuatro abajo tambien; sobre la primera asoma la banda de la cuarta.
  {
    // Vuelta a la primera para empezar en 01.
    const inicio = (await estado(p)).activo;
    for (let i = 0; i < ((inicio % 4) + 4) % 4; i++) {
      await p.keyboard.press("ArrowUp");
      await p.waitForTimeout(ESPERA_CAMBIO);
    }
    const a0 = (await estado(p)).activo;
    const s0 = (await estado(p)).slug;
    const vistos = [];
    for (const sentido of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        await deslizar(p, cdp, x, c0, sentido * 0.75 * paso, 1.5, ESPERA_REPOSO);
        const e = await estado(p);
        vistos.push(`${e.activo}:${e.slug}`);
        if (sentido > 0) slugs.push(e.slug);
      }
    }
    const e = await estado(p);
    const encima = await p.evaluate((a) => {
      const l = document.querySelector(`[data-tira-indice="${a - 1}"]`);
      const clip = l?.parentElement?.parentElement?.getBoundingClientRect();
      const b = l?.getBoundingClientRect();
      return l ? { slug: l.getAttribute("data-tira-lamina"), asoma: b.bottom > clip.top + 1 && b.top < clip.bottom } : null;
    }, e.activo);
    const cuarta = slugs[4 - 1];
    log(`  CA10 circular desde ${a0}:${s0} · ${vistos.join(" ")} · encima de ${e.slug}: ${encima?.slug} (asoma ${encima?.asoma}; la cuarta es ${cuarta})`);
    const e10 = [];
    if (vistos[3] !== `${a0 + 4}:${s0}`) e10.push(`4 arriba: ${vistos[3]} (esperado ${a0 + 4}:${s0})`);
    if (e.activo !== a0 || e.slug !== s0) e10.push(`4 abajo: ${e.activo}:${e.slug} (esperado ${a0}:${s0})`);
    if (!encima || encima.slug !== cuarta || !encima.asoma) e10.push(`encima de ${s0}: ${encima?.slug} asoma ${encima?.asoma} (esperado ${cuarta})`);
    addInv("/albums", "carrusel-movil · CA10 circular, 4 pasos vuelven al de partida", !e10.length, e10.join("; "));
  }
  await ctx.close();
  log(`  CA11 (028) deslizamientos: ${fluidez.frames} frames · > ${FRAME_LARGO_MS} ms: ${fluidez.largos} · peor ${r1(fluidez.peor)} ms`);
  fluidez.frames = fluidez.largos = fluidez.peor = 0;

  // CA9 con reduced motion: fundido de 200 ms, sin escala.
  {
    const r = await abrir(browser, CTX, BASE, { reducedMotion: "reduce" });
    await grabar(r.p);
    const t0 = await r.p.evaluate(() => { const t = performance.now(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" })); return t; });
    await r.p.waitForTimeout(ESPERA_REPOSO);
    const reg = await parar(r.p);
    const e1 = await estado(r.p);
    await r.ctx.close();
    const alto = abiertaU(m0) * u;
    const fundido = (k) => {
      const i = reg.findIndex((x) => x.t >= t0 && x[k] != null && x[k] < 0.999);
      if (i < 0) return null;
      const j = reg.findIndex((x, n) => n > i && x[k] >= 0.999);
      // Del primer frame ya en fundido (el del cambio, donde empieza la
      // animacion) al primero de nuevo opaco.
      return j < 0 ? Infinity : reg[j].t - reg[i].t;
    };
    const fl = fundido("op"), fi = fundido("opInfo");
    const tras = reg.filter((x) => x.t >= t0 && e1 && x.activo === e1.activo);
    const escala = tras.filter((x) => Math.abs(x.h - alto) > 1).length;
    log(`  CA9 reduced: ${e0.activo} -> ${e1?.activo} · fundido lamina ${r1(fl)} ms, bloque ${r1(fi)} ms · frames con la abierta a otro alto ${escala} de ${tras.length}`);
    const e9 = [];
    if (!e1 || e1.activo !== e0.activo + 1) e9.push(`no cambio (${e0.activo} -> ${e1?.activo})`);
    for (const [n, v] of [["lamina", fl], ["bloque", fi]]) if (!(v >= FUNDIDO[0] && v <= FUNDIDO[1])) e9.push(`fundido ${n} ${r1(v)} ms (${FUNDIDO.join("–")})`);
    if (escala) e9.push(`${escala} frames con escala`);
    addInv("/albums", "carrusel-movil · CA9 reduced motion: fundido de 200 ms sin escala", !e9.length, e9.join("; "));
  }
}

// Laminas cuyo tamaño de layout cambia durante el registro.
function layoutCambia(reg) {
  const porSlug = new Map();
  for (const r of reg) for (const s of r.lay) {
    const [slug, wh] = s.split(":");
    if (!porSlug.has(slug)) porSlug.set(slug, new Set());
    porSlug.get(slug).add(wh);
  }
  return [...porSlug].filter(([, v]) => v.size > 1).map(([k, v]) => `${k} ${[...v].join("/")}`);
}
