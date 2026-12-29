// Seccion `landing-escritorio` del diagnostico (spec 030, descartada el
// 2026-12-18): de la spec solo queda lo que mide el landing de escritorio tal
// como es, a 1440x900 y a 1280x800.
// CA4: tres vueltas con la rueda: scrollY envuelve, y ninguna foto aparece
// en mitad de la pantalla de un frame al siguiente ni se mueve distinto que
// las demas (por src: la copia 1 repite la 0, asi que la envoltura no cuenta
// como salto si es invisible). Hoy falla por B19 (docs/ESTADO.md).
// CA9: frames > 50 ms durante esa rueda continua, con el --cpu del run.
//
// Solo en escritorio (sin --dispositivo).

import { applyCpu, frameRecorder, frameStats } from "./dispositivo.mjs";

const VIEWPORTS = [[1440, 900], [1280, 800]];
const VUELTAS = 3;
const PASO_RUEDA = 240;
const ESPERA_LANDING = 4500;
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

      // CA4 y CA9: tres vueltas seguidas con la rueda, midiendo cada frame.
      await p.mouse.move(W / 2, H / 2);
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
