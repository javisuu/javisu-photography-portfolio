// Seccion `landing-escritorio` del diagnostico (spec 030): el landing de
// escritorio con la composicion generada (rango D2) y las 31 fotos.
//
// CA3: a 1440x900 y a 1280x800, en 10 posiciones de una vuelta: de 7 a 10
// fotos a la vez; el ancho de cada una entre 13 y 18 vw por sqrt(r/1,5)
// (r, su proporcion; tope 38 vw), lo que da el generador; ninguna caja
// (foto + su numero) solapa otra, y entre dos cajas hay al menos 2 vw de
// aire, con el parallax aplicado; cada foto cabe a lo alto; con scrollY 0
// ninguna esta en la banda de la cabecera.
// CA4: tres vueltas con la rueda: scrollY envuelve, y ninguna foto aparece
// en mitad de la pantalla de un frame al siguiente ni salta mas de lo que
// mueve la rueda (por src: la copia 1 repite la 0, asi que la envoltura no
// cuenta como salto si es invisible).
// CA9: frames > 50 ms durante esa rueda continua, con el --cpu del run.
//
// Solo en escritorio (sin --dispositivo). Contra el landing de antes de la
// spec 030 sirve de linea base: CA3 falla (2-3 fotos a la vez, de hasta 31
// vw), CA4 y CA9 dan sus cifras.

import { applyCpu, frameRecorder, frameStats } from "./dispositivo.mjs";

const VIEWPORTS = [[1440, 900], [1280, 800]];
const RANGO = { min: 13, max: 18, techo: 38 }; // RANGO_ESCRITORIO, src/motion/landingLayoutEscritorio.ts
const AIRE_VW = 2; // AIRE_ESCRITORIO
const VISIBLES_MIN = 7, VISIBLES_MAX = 10;
const POSICIONES = 10;
const VUELTAS = 3;
const PASO_RUEDA = 240;
const ESPERA_LANDING = 4500;
const TOL_ANCHO_VW = 0.15;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r1 = (x) => (x == null ? "—" : Math.round(x * 10) / 10);
// next/image sirve /_next/image?url=%2Fphotos%2Fsol%2F03.jpg&w=...: el nombre corto, sol/03.
const corto = (src) => {
  const u = /[?&]url=([^&]+)/.exec(src);
  return (u ? decodeURIComponent(u[1]) : src).split("/").slice(-2).join("/").replace(/\.jpg$/, "");
};

// Las cajas de las fotos del landing de escritorio visibles en el viewport:
// la foto mas su numero, en px de viewport.
function medirCajas() {
  const vh = innerHeight, vw = innerWidth;
  const cajas = [];
  for (const wrap of document.querySelectorAll(".landing-photo")) {
    const img = wrap.querySelector("img");
    if (!img) continue;
    const r = img.getBoundingClientRect();
    if (!r.width || r.bottom <= 0 || r.top >= vh) continue;
    const num = wrap.querySelector(".landing-photo-entrance > span");
    const n = num ? num.getBoundingClientRect() : r;
    cajas.push({
      src: img.getAttribute("src") || img.currentSrc,
      ratio: (+img.getAttribute("width") || img.naturalWidth) / (+img.getAttribute("height") || img.naturalHeight),
      x: r.left, y: r.top, w: r.width, h: r.height,
      cx: Math.min(r.left, n.left), cy: r.top, cw: Math.max(r.right, n.right) - Math.min(r.left, n.left), ch: Math.max(r.bottom, n.bottom) - r.top,
    });
  }
  const cab = [...document.querySelectorAll("a")].filter((a) => /\/about$/.test(a.getAttribute("href") || "") && a.getBoundingClientRect().height > 0)
    .map((a) => a.getBoundingClientRect().bottom)[0] ?? null;
  return { vw, vh, scrollY, limite: document.documentElement.scrollHeight - document.documentElement.clientHeight, cajas, cabecera: cab };
}

function evaluarPosicion(m, malos) {
  const unVw = m.vw / 100;
  const n = m.cajas.length;
  malos.visibles.push(n);
  if (n < VISIBLES_MIN || n > VISIBLES_MAX) malos.fueraDeRango.push(`${Math.round(m.scrollY)}: ${n}`);
  for (const c of m.cajas) {
    const factor = Math.sqrt(c.ratio / 1.5);
    const lo = Math.min(RANGO.techo, RANGO.min * factor), hi = Math.min(RANGO.techo, RANGO.max * factor);
    const wv = c.w / unVw;
    if (wv < lo - TOL_ANCHO_VW || wv > hi + TOL_ANCHO_VW) malos.ancho.add(`${corto(c.src)} ${r1(wv)} vw (${r1(lo)}-${r1(hi)})`);
    if (c.h > m.vh + 0.5) malos.alto.add(`${corto(c.src)} ${r1(c.h)} px`);
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = m.cajas[i], b = m.cajas[j];
    const gx = Math.max(b.cx - (a.cx + a.cw), a.cx - (b.cx + b.cw));
    const gy = Math.max(b.cy - (a.cy + a.ch), a.cy - (b.cy + b.ch));
    const hueco = Math.max(gx, gy);
    malos.huecoMin = Math.min(malos.huecoMin, hueco);
    if (hueco < 0) malos.solapes.add(`${corto(a.src)} / ${corto(b.src)} (${r1(-hueco)} px)`);
    else if (hueco < AIRE_VW * unVw - 1) malos.aire.add(`${corto(a.src)} / ${corto(b.src)} ${r1(hueco)} px`);
  }
}

export async function seccionLandingEscritorio({ browser, BASE, log, rule, addInv, motor, cpu }) {
  rule("landing-escritorio");
  for (const [W, H] of VIEWPORTS) {
    const et = `${W}x${H}`;
    const ctx = await browser.newContext({ viewport: { width: W, height: H } });
    const p = await ctx.newPage();
    const errores = [];
    p.on("pageerror", (e) => errores.push(String(e)));
    try {
      await p.goto(BASE + "/", { waitUntil: "load", timeout: 120000 });
      await p.waitForTimeout(ESPERA_LANDING);
      const m0 = await p.evaluate(medirCajas);
      const vuelta = m0.limite;
      log(`  ${et}: vuelta ${r1(vuelta)} px (${r1(vuelta / H)} pantallas) · cabecera hasta ${r1(m0.cabecera)} px · fotos en el DOM ${await p.locator(".landing-photo").count()}`);

      // CA3, banda de la cabecera con scrollY 0.
      const enCabecera = m0.cajas.filter((c) => m0.cabecera != null && c.y < m0.cabecera);
      addInv("/", `landing-escritorio · CA3 ${et} con scrollY 0, ninguna foto en la banda de la cabecera`, m0.cabecera != null && enCabecera.length === 0,
        m0.cabecera == null ? "cabecera no encontrada" : `${enCabecera.length}: ${enCabecera.map((c) => `${corto(c.src)} y ${r1(c.y)}`).slice(0, 3).join(" | ")}`);

      // CA3 en 10 posiciones de la vuelta, con la rueda (Lenis manda en el scroll).
      const malos = { visibles: [], fueraDeRango: [], ancho: new Set(), alto: new Set(), solapes: new Set(), aire: new Set(), huecoMin: Infinity };
      await p.mouse.move(W / 2, H / 2);
      for (let k = 0; k < POSICIONES; k++) {
        if (k > 0) {
          let falta = vuelta / POSICIONES;
          while (falta > 0) { const d = Math.min(PASO_RUEDA, falta); await p.mouse.wheel(0, d); falta -= d; await wait(30); }
          // Quieto: Lenis llega y el parallax se asienta.
          let antes = -1;
          for (let t = 0; t < 40; t++) { await wait(100); const y = await p.evaluate(() => scrollY); if (Math.abs(y - antes) < 0.5) break; antes = y; }
        }
        evaluarPosicion(await p.evaluate(medirCajas), malos);
      }
      log(`  ${et}: fotos a la vez ${malos.visibles.join(", ")} · hueco minimo entre cajas ${r1(malos.huecoMin)} px (${r1(malos.huecoMin / (W / 100))} vw)`);
      addInv("/", `landing-escritorio · CA3 ${et} de ${VISIBLES_MIN} a ${VISIBLES_MAX} fotos a la vez en ${POSICIONES} posiciones`, malos.fueraDeRango.length === 0, malos.fueraDeRango.slice(0, 5).join(" | "));
      addInv("/", `landing-escritorio · CA3 ${et} cada foto de ${RANGO.min} a ${RANGO.max} vw por sqrt(r/1,5)`, malos.ancho.size === 0, `${malos.ancho.size}: ${[...malos.ancho].slice(0, 4).join(" | ")}`);
      addInv("/", `landing-escritorio · CA3 ${et} cada foto cabe a lo alto`, malos.alto.size === 0, [...malos.alto].slice(0, 4).join(" | "));
      addInv("/", `landing-escritorio · CA3 ${et} ninguna caja (foto + numero) solapa otra`, malos.solapes.size === 0, `${malos.solapes.size}: ${[...malos.solapes].slice(0, 4).join(" | ")}`);
      addInv("/", `landing-escritorio · CA3 ${et} al menos ${AIRE_VW} vw de aire entre cajas`, malos.aire.size === 0 && malos.solapes.size === 0, `${malos.aire.size}: ${[...malos.aire].slice(0, 4).join(" | ")}`);

      // CA4 y CA9: tres vueltas seguidas con la rueda, midiendo cada frame.
      const cpuOk = await applyCpu(ctx, p, { motor, cpu });
      await p.evaluate(frameRecorder);
      await p.evaluate(() => {
        window.__muestras = [];
        const leer = () => {
          const fotos = [];
          for (const img of document.querySelectorAll(".landing-photo img")) {
            const r = img.getBoundingClientRect();
            if (r.width && r.bottom > 0 && r.top < innerHeight) fotos.push([img.getAttribute("src"), r.top, r.bottom]);
          }
          window.__muestras.push({ y: scrollY, fotos });
        };
        // Se lee lo que se pinta: tras todos los rAF del frame (Lenis, el
        // parallax, GLSurface), no en un rAF que puede ir antes que ellos.
        const tick = () => {
          if (!window.__framesOn) return;
          setTimeout(leer, 0);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      const total = VUELTAS * vuelta + H;
      for (let hecho = 0; hecho < total; hecho += PASO_RUEDA) { await p.mouse.wheel(0, PASO_RUEDA); await wait(16); }
      await wait(1500);
      const { stamps, muestras } = await p.evaluate(() => { window.__framesOn = false; return { stamps: window.__frames, muestras: window.__muestras }; });
      const fps = frameStats(stamps);
      let envolturas = 0, recorrido = 0, saltos = [], apariciones = [];
      const margen = 0.12 * H;
      for (let i = 1; i < muestras.length; i++) {
        const a = muestras[i - 1], b = muestras[i];
        if (b.y < a.y - vuelta / 2) envolturas++;
        const prev = new Map(a.fotos.map(([s, t]) => [s, t]));
        const dys = [];
        for (const [s, t, bot] of b.fotos) {
          if (prev.has(s)) dys.push(t - prev.get(s));
          else if (t > margen && bot < H - margen) apariciones.push(`frame ${i}: ${corto(s)} en ${r1(t)}`);
        }
        if (dys.length) {
          dys.sort((x, y) => x - y);
          const med = dys[Math.floor(dys.length / 2)];
          recorrido += -med;
          const disp = dys[dys.length - 1] - dys[0];
          // Entre dos frames las fotos se mueven casi igual (el parallax las
          // separa unos px); un salto de la envoltura las moveria distinto.
          if (disp > 40 || Math.abs(med) > 2 * PASO_RUEDA) saltos.push(`frame ${i}: mediana ${r1(med)}, dispersion ${r1(disp)}`);
        }
      }
      log(`  ${et}: rueda ${VUELTAS} vueltas · recorrido visto ${r1(recorrido)} px (${r1(recorrido / vuelta)} vueltas) · envolturas ${envolturas} · frames ${JSON.stringify(fps)}${cpuOk ? ` · cpu x${cpu}` : ""}`);
      addInv("/", `landing-escritorio · CA4 ${et} tres vueltas con la rueda sin final: envuelve y recorre >= 3 vueltas`, envolturas >= VUELTAS - 1 && recorrido >= VUELTAS * vuelta - H, `envolturas ${envolturas}, recorrido ${r1(recorrido)} de ${r1(VUELTAS * vuelta)}`);
      addInv("/", `landing-escritorio · CA4 ${et} sin saltos: ninguna foto aparece en mitad de la pantalla ni se mueve distinto que las demas`, saltos.length === 0 && apariciones.length === 0, [...saltos, ...apariciones].slice(0, 4).join(" | "));
      log(`  ${et}: CA9 rueda continua${cpuOk ? ` (cpu x${cpu})` : ""}: frames > 50 ms ${fps?.long ?? "—"}, max ${fps?.max ?? "—"} ms (se compara con T0 a mano)`);
      addInv("/", `landing-escritorio · ${et} sin errores de pagina`, errores.length === 0, errores.slice(0, 2).join(" | "));
    } catch (e) {
      addInv("/", `landing-escritorio · ${et} medible`, false, String(e).slice(0, 200));
    } finally {
      await ctx.close();
    }
  }
}
