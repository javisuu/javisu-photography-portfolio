// Seccion `carrusel-movil` del diagnostico (spec 024): /albums en movil, la
// tira vertical de «Albumes A» (docs/referencias/movil/Albums-A.dc.html) con
// la fisica del carrusel de escritorio girada.
//
// Solo en modo dispositivo. Si el perfil no es movil (iPad en horizontal),
// comprueba solo CA4: que alli sigue el carrusel de escritorio.
//
// Las medidas del lienzo son a 390 px de ancho y se escalan por la unidad de
// la tira, u (window.__tira.estado.u: ancho / 390 en vertical); la tipografia
// no. En horizontal (movil-h) las medidas de CA5 y CA6 llegan con la enmienda
// de T5: hasta entonces se mide CA7.
//
// Lee la tira por atributos `data-*` que no cambian nada visible:
// data-tira, data-tira-lamina=<slug>, data-tira-abierta, data-tira-panel,
// data-tira-info, data-tira-titulo, data-tira-lugar, data-tira-contador; y la
// sonda de solo lectura window.__tira.

import { MOVIL, MOVIL_H } from "./navegacion.mjs";

const LIENZO = 390;
const ABIERTA = 268, BANDA = 56, HUECO = 6, MARGEN = 16;
const ESPERA = 3000;
const ESPERA_CAMBIO = 1500;
const RECORTE_SAFARI = 80;
const TOL = 1, TOL_IMG = 0.5, TOL_FS = 0.5;
const r1 = (x) => (x == null || Number.isNaN(x) ? "—" : Math.round(x * 10) / 10);
const cerca = (a, b, t = TOL) => a != null && b != null && Math.abs(a - b) <= t;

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
        caja: caja(f), img: caja(img), ratio: (+img.getAttribute("width")) / (+img.getAttribute("height")),
        panel: sp ? { color: sp.backgroundColor, opacidad: parseFloat(sp.opacity), grano: /grano/.test(sp.backgroundImage) } : null,
      };
    }) : [];
    // La caja que recorta la tira: el padre de la fila.
    const fila = tira?.querySelector("[data-tira-lamina]")?.parentElement;
    const suquia = main && [...main.querySelectorAll('a[href="/"]')].find(vis);
    const barra = [...document.querySelectorAll("[data-barra-movil]")].find(vis);
    const de = document.documentElement;
    return {
      vw: innerWidth, vh: innerHeight, vvh: visualViewport?.height ?? innerHeight,
      tira: !!tira, escritorio: [...document.querySelectorAll("[data-carousel-slide]")].filter(vis).map((s) => caja(s).h),
      estado: window.__tira?.estado ?? null,
      recorte: caja(fila?.parentElement), laminas,
      suquia: caja(suquia), barra: caja(barra),
      info: caja(tira?.querySelector("[data-tira-info]")),
      titulo: texto(tira?.querySelector("[data-tira-titulo]")),
      lugar: texto(tira?.querySelector("[data-tira-lugar]")),
      contador: texto(tira?.querySelector("[data-tira-contador]")),
      scroll: { sh: de.scrollHeight, ch: de.clientHeight, sw: de.scrollWidth, cw: de.clientWidth },
    };
  });
}

const corta = (a, b) => !!a && !!b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
const dentro = (a, r) => ({ l: Math.max(a.l, r.l), r: Math.min(a.r, r.r), t: Math.max(a.t, r.t), b: Math.min(a.b, r.b) });
const visibles = (m) => m.laminas.filter((l) => m.recorte && corta(l.caja, m.recorte)).sort((a, b) => a.caja.t - b.caja.t);

// CA5 en una medida: la abierta y las bandas visibles.
function ca5(m, u) {
  const errores = [];
  const ab = m.laminas.find((l) => l.abierta);
  if (!ab) return [`sin lamina abierta`];
  const zona = m.suquia && m.info ? (m.suquia.b + m.info.t) / 2 : null;
  const ancho = (l) => ABIERTA * u * l.ratio;
  const c = ab.caja;
  if (!cerca(c.h, ABIERTA * u)) errores.push(`${ab.slug} abierta alto ${r1(c.h)} (${r1(ABIERTA * u)})`);
  if (!cerca(c.w, ancho(ab))) errores.push(`${ab.slug} abierta ancho ${r1(c.w)} (${r1(ancho(ab))})`);
  if (!cerca((c.t + c.b) / 2, zona)) errores.push(`${ab.slug} centro y ${r1((c.t + c.b) / 2)} (zona ${r1(zona)})`);
  const desvio = Math.abs(ab.img.w / ab.img.h - ab.ratio) / ab.ratio;
  if (desvio >= 0.01 || !cerca(ab.img.w, c.w, TOL_IMG) || !cerca(ab.img.h, c.h, TOL_IMG)) errores.push(`${ab.slug} abierta recortada (img ${r1(ab.img.w)}x${r1(ab.img.h)}, desvio ${r1(desvio * 100)} %)`);
  const vs = visibles(m);
  for (const l of vs) {
    const lc = l.caja;
    if (!cerca((lc.l + lc.r) / 2, m.vw / 2)) errores.push(`${l.slug} no centrada a lo ancho (${r1(lc.l)}..${r1(lc.r)})`);
    if (!cerca(lc.w, ancho(l))) errores.push(`${l.slug} ancho ${r1(lc.w)} (${r1(ancho(l))})`);
    if (l.ratio > 1 && !cerca(lc.l, MARGEN * u)) errores.push(`${l.slug} margen ${r1(lc.l)} (${r1(MARGEN * u)})`);
    if (!cerca(l.img.h, ABIERTA * u, TOL_IMG) || !cerca(l.img.w, ancho(l), TOL_IMG)) errores.push(`${l.slug} img ${r1(l.img.w)}x${r1(l.img.h)}`);
    if (l.abierta) continue;
    if (!cerca(lc.h, BANDA * u)) errores.push(`${l.slug} banda alto ${r1(lc.h)} (${r1(BANDA * u)})`);
    if (!l.panel || l.panel.color !== "rgb(17, 17, 17)" || !cerca(l.panel.opacidad, 0.9, 0.01) || !l.panel.grano) errores.push(`${l.slug} velo ${JSON.stringify(l.panel)}`);
  }
  for (let i = 1; i < vs.length; i++) {
    const hueco = vs[i].caja.t - vs[i - 1].caja.b;
    if (!cerca(hueco, HUECO * u)) errores.push(`hueco ${vs[i - 1].slug}->${vs[i].slug} ${r1(hueco)} (${r1(HUECO * u)})`);
  }
  return errores;
}

// CA6 en una medida: tipografia del bloque y que nada lo cruce.
function ca6(m) {
  const errores = [];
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
    if (corta(x.caja, m.suquia)) errores.push(`${nombre} cruza ← Suquia`);
  }
  return errores;
}

// CA7: todo cabe y la pagina no tiene scroll nativo.
function ca7(m) {
  const errores = [];
  const ab = m.laminas.find((l) => l.abierta);
  if (!m.barra || m.barra.b > m.vvh + 0.5) errores.push(`barra ${r1(m.barra?.b)} > ${r1(m.vvh)}`);
  if (!m.info || !m.barra || m.info.b > m.barra.t + 0.5) errores.push(`bloque ${r1(m.info?.b)} bajo la barra ${r1(m.barra?.t)}`);
  if (!ab || !m.recorte || ab.caja.t < m.recorte.t - 0.5 || ab.caja.b > m.recorte.b + 0.5) errores.push(`abierta ${r1(ab?.caja.t)}..${r1(ab?.caja.b)} fuera de la zona ${r1(m.recorte?.t)}..${r1(m.recorte?.b)}`);
  if (m.suquia && m.recorte && m.recorte.t < m.suquia.b - 0.5) errores.push(`zona sobre ← Suquia`);
  const s = m.scroll;
  if (s.sh !== s.ch || s.sw !== s.cw) errores.push(`scroll ${s.sh}/${s.ch} x ${s.sw}/${s.cw}`);
  return errores;
}

export async function seccionCarruselMovil({ browser, BASE, CTX, log, rule, addInv }) {
  rule("carrusel-movil");
  const { ctx, p } = await abrir(browser, CTX, BASE);
  const [movil, horizontal] = await p.evaluate(([q, qh]) => [matchMedia(q).matches, matchMedia(qh).matches], [MOVIL, MOVIL_H]).catch(() => [false, false]);
  const m0 = await medir(p).catch(() => null);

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
  log(`  perfil movil${horizontal ? " horizontal" : " vertical"} · ${m0.vw}x${m0.vh} · u ${r1(u)} (lienzo ${r1(m0.vw / LIENZO)}) · zona ${r1(m0.suquia?.b)}..${r1(m0.info?.t)}`);

  // Las cuatro, cambiando con ArrowDown: cada portada abierta una vez.
  const medidas = [m0];
  for (let i = 1; i < 4; i++) {
    await p.keyboard.press("ArrowDown");
    await p.waitForTimeout(ESPERA_CAMBIO);
    medidas.push(await medir(p));
  }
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
    addInv("/albums", "carrusel-movil · CA5 tira en reposo (abierta 268u centrada, bandas 56u, huecos 6u, velo)", !e5.length, e5.slice(0, 6).join("; "));
    const e6 = medidas.flatMap(ca6);
    const cajas = medidas.map((m) => m.info);
    const fijo = cajas.every((c) => c && c.t === cajas[0].t && c.b === cajas[0].b && c.l === cajas[0].l && c.r === cajas[0].r);
    if (!fijo) e6.push(`el bloque se mueve: ${cajas.map((c) => `${r1(c?.t)}..${r1(c?.b)}`).join(" / ")}`);
    addInv("/albums", "carrusel-movil · CA6 bloque de informacion fijo, tipografia y sin cruces", !e6.length, e6.slice(0, 6).join("; "));
  }
  addInv("/albums", "carrusel-movil · CA7 cabe en el viewport, sin scroll nativo", !ca7(m0).length, ca7(m0).join("; "));

  // CA7 con el alto recortado como la barra de Safari (M10).
  const vp = CTX.viewport;
  if (vp) {
    const recortado = await abrir(browser, CTX, BASE, { viewport: { width: vp.width, height: vp.height - RECORTE_SAFARI } });
    const mr = await medir(recortado.p).catch(() => null);
    await recortado.ctx.close();
    const er = mr ? ca7(mr) : ["sin medida"];
    log(`  alto ${vp.height - RECORTE_SAFARI} px · zona ${r1(mr?.recorte?.t)}..${r1(mr?.recorte?.b)} · bloque ${r1(mr?.info?.t)}..${r1(mr?.info?.b)} · barra ${r1(mr?.barra?.t)}`);
    addInv("/albums", `carrusel-movil · CA7 con ${RECORTE_SAFARI} px menos de alto`, !er.length, er.join("; "));
    if (!horizontal && mr) {
      const e = ca5(mr, mr.estado?.u ?? u);
      addInv("/albums", `carrusel-movil · CA5 con ${RECORTE_SAFARI} px menos de alto`, !e.length, e.slice(0, 6).join("; "));
    }
  }
}
