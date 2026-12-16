// Seccion `atlas-movil` del diagnostico (spec 027): el atlas en movil,
// segun el lienzo «Atlas A · Hoja inferior» (docs/referencias/movil/,
// `Atlas.dc.html` y `Atlas-A.dc.html`) y las decisiones de Javi del
// 2026-12-09 (specs/027-atlas-movil/spec.md).
//
// Solo en modo dispositivo. Fuera de movil (desde la spec 029 ningun perfil de --dispositivo) comprueba
// solo su parte de CA1: el visor lateral de siempre y `RESET VIEW`.
//
// Lee la maqueta por atributos `data-*` que no cambian nada visible:
// data-atlas-viewer (la hoja o el visor), -photo, -thumb, -prev, -next;
// data-atlas-hoja-cerrar, -contador, -meta; data-atlas-tour. Donde la
// maqueta de hoy no los tiene todavia, cae en el visor de escritorio, para
// que la seccion corra tambien sobre el codigo de antes (T1: en rojo).
//
// Los gestos son toques reales por CDP (scripts/lib/dispositivo.mjs): solo
// en Chromium; en WebKit, NO MEDIBLE.

import { MOVIL, MOVIL_H } from "./navegacion.mjs";
import { touchSwipe } from "./dispositivo.mjs";
import { texto } from "./rutasIdioma.mjs";

const ESPERA_ATLAS = 4000;
const ESPERA_HOJA = 1500; // entrada (380 ms) y vuelo del globo (900 ms)
const ESPERA_GESTO = 900;
const MARGEN_PIN = 24;
const TOL = 1;
const r1 = (x) => (x == null || Number.isNaN(x) ? "—" : Math.round(x * 10) / 10);

async function abrir(browser, CTX, BASE, extra = {}) {
  const ctx = await browser.newContext({ ...CTX, ...extra });
  const p = await ctx.newPage();
  await p.goto(BASE + "/atlas", { waitUntil: "load", timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(ESPERA_ATLAS);
  return { ctx, p };
}

const modoDe = (p) =>
  p.evaluate(([m, mh]) => (matchMedia(mh).matches ? "hoja-h" : matchMedia(m).matches ? "hoja" : "escritorio"), [MOVIL, MOVIL_H]);

/** La hoja (o el visor), su caja, y la del canvas. */
const estado = (p) =>
  p.evaluate(() => {
    const caja = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return b.width < 0.5 || b.height < 0.5 ? null : { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
    const canvas = main?.querySelector("canvas");
    const v = document.querySelector("[data-atlas-viewer]");
    const contador = v && (v.querySelector("[data-atlas-hoja-contador]") ?? v.querySelector(".tabular-nums"));
    return {
      vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio,
      canvas: caja(canvas), buffer: canvas ? [canvas.width, canvas.height] : null,
      hoja: caja(v), contador: contador ? parseInt(contador.textContent, 10) || null : null,
      scrollY, docAlto: document.documentElement.scrollHeight,
    };
  });

/** Abre la hoja con `VIEW ALL PHOTOGRAPHS` (el recorrido, foto 1). */
/** Cierra la hoja (su `Close`) o, fuera de movil, el visor lateral (su
    boton con aria-label, el primero). Con un if, no con `??`: `click()`
    devuelve undefined, y la segunda mitad pulsaba una miniatura de la hoja,
    que la volvia a abrir. */
const cerrarVisor = (p) =>
  p.evaluate(() => {
    const cerrar = document.querySelector("[data-atlas-hoja-cerrar]") ?? document.querySelector("[data-atlas-viewer] button[aria-label]");
    cerrar?.click();
  });

async function abrirRecorrido(p) {
  await p.evaluate(() => document.querySelector("[data-atlas-tour]")?.click());
  await p.waitForTimeout(ESPERA_HOJA);
}

/** Cajas de texto visibles que se cruzan, y las que se salen del viewport.
    Lo tapado por la hoja (opaca, encima) no cuenta; el `+` del menu, si. */
const solapes = (p, extra) =>
  p.evaluate(({ reset }) => {
    const hoja = document.querySelector("[data-atlas-viewer]");
    const hb = hoja?.getBoundingClientRect();
    const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
    const vis = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const conTexto = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && /\p{L}|\d/u.test(n.data));
    const dentro = (b, c) => c && b.left >= c.left - 1 && b.right <= c.right + 1 && b.top >= c.top - 1 && b.bottom <= c.bottom + 1;
    const els = [];
    for (const e of [...(main?.querySelectorAll("h1,p,span,a,button") ?? []), ...(hoja ? hoja.querySelectorAll("span,a,button,p") : [])]) {
      if (!conTexto(e) || !vis(e)) continue;
      // La caja del texto, no la del elemento: un <h1> de bloque ocupa todo
      // el ancho aunque su palabra quede lejos del `+`.
      const r = document.createRange();
      r.selectNodeContents(e);
      const b = r.getBoundingClientRect();
      if (b.width < 1 || b.height < 1) continue;
      if (hoja && !hoja.contains(e) && dentro(b, hb)) continue; // tapado por la hoja
      // Tapado a medias: la hoja corta el texto (el subtitulo en horizontal).
      const corta = hoja && !hoja.contains(e) && Math.min(b.right, hb.right) - Math.max(b.left, hb.left) > 1 && Math.min(b.bottom, hb.bottom) - Math.max(b.top, hb.top) > 1;
      els.push({ e, b, n: e.textContent.trim().slice(0, 24), corta });
    }
    const menu = document.querySelector("[data-menu-movil]");
    if (menu && vis(menu)) els.push({ e: menu, b: menu.getBoundingClientRect(), n: "+" });
    const unicos = els.filter((x, i) => els.findIndex((y) => y.e === x.e) === i);
    const cruces = [];
    for (let i = 0; i < unicos.length; i++)
      for (let j = i + 1; j < unicos.length; j++) {
        const a = unicos[i], c = unicos[j];
        if (a.e.contains(c.e) || c.e.contains(a.e)) continue;
        const w = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left);
        const h = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top);
        if (w > 1 && h > 1) cruces.push(`${a.n} × ${c.n}`);
      }
    const fuera = unicos.filter((x) => x.b.left < -1 || x.b.top < -1 || x.b.right > innerWidth + 1 || x.b.bottom > innerHeight + 1).map((x) => x.n);
    const resetVisible = [...document.querySelectorAll("main button")].some((b) => reset.includes(b.textContent.trim()) && vis(b) && b.getBoundingClientRect().width > 0);
    for (const x of unicos) if (x.corta) cruces.push(`${x.n} cortado por la hoja`);
    return { n: unicos.length, cruces, fuera, resetVisible };
  }, extra);

export async function seccionAtlasMovil({ browser, BASE, CTX, log, rule, addInv, motor }) {
  rule("atlas-movil");
  const reset = [texto("en", "atlasRestablecer"), texto("es", "atlasRestablecer")];
  const { ctx, p } = await abrir(browser, CTX, BASE);
  const modo = await modoDe(p);
  log(`  modo: ${modo}`);

  // ---------- fuera de movil: el visor lateral de siempre (CA1) ----------
  if (modo === "escritorio") {
    const sol = await solapes(p, { reset });
    await abrirRecorrido(p);
    const e = await estado(p);
    const lateral = e.hoja && Math.abs(e.hoja.t) <= TOL && Math.abs(e.hoja.h - e.vh) <= TOL && Math.abs(e.hoja.r - e.vw) <= TOL && e.hoja.w < e.vw;
    addInv("/atlas", "atlas-movil · CA1 fuera de movil: visor lateral a todo el alto, a la derecha", !!lateral, e.hoja ? `caja ${[e.hoja.l, e.hoja.t, e.hoja.w, e.hoja.h].map(r1).join(",")} en ${e.vw}x${e.vh}` : "sin visor");
    addInv("/atlas", "atlas-movil · CA1 fuera de movil: RESET VIEW sigue", sol.resetVisible, "");
    await ctx.close();
    return;
  }

  // ---------- reposo ----------
  const reposo = await estado(p);
  const cssom = await p.evaluate(() => {
    const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
    const hallados = [];
    const recorrer = (reglas, medias) => {
      for (const r of reglas) {
        if (r.cssRules && !r.selectorText) {
          const cond = r.conditionText ?? r.media?.mediaText;
          recorrer(r.cssRules, cond && r.constructor.name === "CSSMediaRule" ? [...medias, cond] : medias);
        } else if (r.selectorText && /dvh/.test(r.style?.height ?? "")) {
          let aplica = false;
          try { aplica = main.matches(r.selectorText); } catch { /* selector invalido para matches */ }
          if (aplica && medias.every((m) => matchMedia(m).matches)) hallados.push(`${r.selectorText} { height: ${r.style.height} }`);
        }
      }
    };
    for (const s of document.styleSheets) { try { recorrer(s.cssRules, []); } catch { /* hoja ajena */ } }
    const h1 = main.querySelector("h1");
    const sub = h1?.nextElementSibling;
    return { reglas: hallados, subBottom: sub ? sub.getBoundingClientRect().bottom : null };
  });
  log(`  reposo: viewport ${reposo.vw}x${reposo.vh} · documento ${reposo.docAlto} · canvas ${reposo.canvas ? [reposo.canvas.l, reposo.canvas.t, reposo.canvas.w, reposo.canvas.h].map(r1).join(",") : "—"} · buffer ${reposo.buffer?.join("x")} · dpr ${reposo.dpr}`);
  addInv("/atlas", "atlas-movil · CA2 sin scroll de pagina", reposo.docAlto <= reposo.vh, `documento ${reposo.docAlto} en ${reposo.vh}`);
  addInv("/atlas", "atlas-movil · CA2 el <main> mide 100dvh (regla en el CSSOM)", cssom.reglas.length > 0, cssom.reglas[0] ?? "ninguna regla de alto con dvh aplica al <main>");
  {
    const c = reposo.canvas;
    const ok = c && Math.abs(c.l) <= TOL && Math.abs(c.w - reposo.vw) <= TOL && Math.abs(c.b - reposo.vh) <= TOL && cssom.subBottom != null && c.t <= cssom.subBottom + 24;
    addInv("/atlas", "atlas-movil · CA3 el globo llena la pantalla bajo el subtitulo", !!ok, c ? `canvas x ${r1(c.l)}–${r1(c.r)}, y ${r1(c.t)}–${r1(c.b)} · subtitulo hasta ${r1(cssom.subBottom)}` : "sin canvas");
  }
  {
    const c = reposo.canvas;
    const k = Math.min(reposo.dpr, 2);
    const ok = c && reposo.buffer && Math.abs(reposo.buffer[0] - Math.round(c.w * k)) <= TOL && Math.abs(reposo.buffer[1] - Math.round(c.h * k)) <= TOL;
    addInv("/atlas", "atlas-movil · CA10 buffer del canvas = caja x min(dpr, 2)", !!ok, c ? `buffer ${reposo.buffer.join("x")}, esperado ${Math.round(c.w * k)}x${Math.round(c.h * k)}` : "sin canvas");
  }
  {
    const s = await solapes(p, { reset });
    addInv("/atlas", "atlas-movil · CA4 reposo: ningun texto se pisa ni sale", s.cruces.length === 0 && s.fuera.length === 0, `${s.n} cajas${s.cruces.length ? ` · se pisan: ${s.cruces.slice(0, 4).join("; ")}` : ""}${s.fuera.length ? ` · fuera: ${s.fuera.join(", ")}` : ""}`);
    addInv("/atlas", "atlas-movil · CA4 sin RESET VIEW en movil", !s.resetVisible, s.resetVisible ? "visible" : "");
  }

  // ---------- la hoja ----------
  await abrirRecorrido(p);
  const abierta = await estado(p);
  const h = abierta.hoja;
  if (modo === "hoja") {
    const ok = h && Math.abs(h.l) <= TOL && Math.abs(h.r - abierta.vw) <= TOL && Math.abs(h.b - abierta.vh) <= TOL && h.t >= abierta.vh * 0.4 - TOL && h.t <= abierta.vh * 0.5 + TOL && h.t >= abierta.vh / 3;
    addInv("/atlas", "atlas-movil · CA5 hoja a todo el ancho, abajo, borde entre el 40 y el 50 % del alto", !!ok, h ? `caja ${[h.l, h.t, h.w, h.h].map(r1).join(",")} · borde al ${r1((h.t / abierta.vh) * 100)} %` : "sin hoja");
  } else {
    const ok = h && Math.abs(h.r - abierta.vw) <= TOL && Math.abs(h.t) <= TOL && Math.abs(h.b - abierta.vh) <= TOL && h.w <= abierta.vw * 0.5 + TOL;
    addInv("/atlas", "atlas-movil · CA14 hoja a la derecha, a todo el alto, como mucho la mitad del ancho", !!ok, h ? `caja ${[h.l, h.t, h.w, h.h].map(r1).join(",")} en ${abierta.vw}x${abierta.vh}` : "sin hoja");
  }

  // CA6: el pin de la foto actual, en la franja visible del globo, en 3 fotos.
  {
    const malos = [];
    for (let i = 0; i < 3; i++) {
      if (i > 0) {
        await p.evaluate((i) => document.querySelectorAll("[data-atlas-viewer-thumb]")[i]?.click(), i);
        await p.waitForTimeout(ESPERA_HOJA);
      }
      const r = await p.evaluate(() => {
        const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
        const c = main.querySelector("canvas").getBoundingClientRect();
        const v = document.querySelector("[data-atlas-viewer]")?.getBoundingClientRect();
        const pin = window.__atlas?.pin();
        return pin && v ? { x: c.left + pin.x, y: c.top + pin.y, hoja: { l: v.left, t: v.top } } : null;
      });
      if (!r) { malos.push(`foto ${i + 1}: sin pin`); continue; }
      const limX = modo === "hoja-h" ? r.hoja.l : abierta.vw;
      const limY = modo === "hoja" ? r.hoja.t : abierta.vh;
      if (!(r.x >= MARGEN_PIN && r.x <= limX - MARGEN_PIN && r.y >= MARGEN_PIN && r.y <= limY - MARGEN_PIN)) malos.push(`foto ${i + 1}: pin en ${r1(r.x)},${r1(r.y)} (franja hasta ${r1(limX)},${r1(limY)})`);
    }
    addInv("/atlas", "atlas-movil · CA6 el pin de la foto, a la vista sobre la hoja (3 fotos)", malos.length === 0, malos.join("; "));
  }

  // CA7: la foto entera y la tira de miniaturas.
  {
    const r = await p.evaluate(() => {
      const v = document.querySelector("[data-atlas-viewer]");
      const img = v?.querySelector("[data-atlas-viewer-photo] img");
      const b = img?.getBoundingClientRect(), hb = v?.getBoundingClientRect();
      const thumbs = [...(v?.querySelectorAll("[data-atlas-viewer-thumb]") ?? [])];
      const tira = thumbs[0]?.parentElement;
      const altos = thumbs.filter((t) => t.getAttribute("aria-current") !== "true").slice(0, 6).map((t) => t.getBoundingClientRect().height);
      return {
        foto: img && img.naturalWidth ? { desv: Math.abs(b.width / b.height / (img.naturalWidth / img.naturalHeight) - 1), dentro: b.left >= hb.left - 1 && b.right <= hb.right + 1 && b.top >= hb.top - 1 && b.bottom <= hb.bottom + 1, caja: [b.width, b.height] } : null,
        tira: tira ? { altos, desplaza: tira.scrollWidth > tira.clientWidth, barra: getComputedStyle(tira).scrollbarWidth, hueco: tira.offsetHeight - tira.clientHeight } : null,
      };
    });
    addInv("/atlas", "atlas-movil · CA7 la foto entera, sin deformar y dentro de la hoja", !!r.foto && r.foto.desv < 0.01 && r.foto.dentro, r.foto ? `desviacion ${r1(r.foto.desv * 100)} % · ${r.foto.dentro ? "dentro" : "se sale"} · ${r.foto.caja.map(r1).join("x")}` : "sin foto cargada");
    const t = r.tira;
    addInv("/atlas", "atlas-movil · CA7 tira de miniaturas de 36 px, horizontal, sin barra", !!t && t.altos.length > 0 && t.altos.every((a) => Math.abs(a - 36) <= TOL) && t.desplaza && (t.barra === "none" || t.hueco === 0), t ? `altos ${[...new Set(t.altos.map(r1))].join("/")} · ${t.desplaza ? "se desplaza" : "no se desplaza"} · scrollbar-width ${t.barra}, hueco ${t.hueco}` : "sin tira");
  }

  // CA15: sin flechas; la linea de coordenadas y camara no achica la foto.
  {
    const r = await p.evaluate(async () => {
      const v = document.querySelector("[data-atlas-viewer]");
      const flechas = [...(v?.querySelectorAll("[data-atlas-viewer-prev],[data-atlas-viewer-next]") ?? [])].filter((e) => e.getClientRects().length).length;
      const meta = v?.querySelector("[data-atlas-hoja-meta]");
      const img = v?.querySelector("[data-atlas-viewer-photo] img");
      if (!meta || !img) return { flechas, meta: false };
      const fs = parseFloat(getComputedStyle(meta).fontSize);
      const con = img.getBoundingClientRect();
      const padre = meta.parentNode, sig = meta.nextSibling;
      meta.remove();
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const sin = img.getBoundingClientRect();
      padre.insertBefore(meta, sig);
      return { flechas, meta: true, fs, con: [con.width, con.height], sin: [sin.width, sin.height] };
    });
    addInv("/atlas", "atlas-movil · CA15 sin flechas en la hoja", r.flechas === 0, `${r.flechas} visibles`);
    if (r.meta) {
      const igual = Math.abs(r.con[0] - r.sin[0]) <= TOL && Math.abs(r.con[1] - r.sin[1]) <= TOL;
      addInv("/atlas", "atlas-movil · CA15 coordenadas y camara a 11-12 px, sin achicar la foto", igual && r.fs >= 11 && r.fs <= 12, `${r1(r.fs)} px · foto ${r.con.map(r1).join("x")} con la linea, ${r.sin.map(r1).join("x")} sin ella`);
    } else log("  CA15: sin linea de coordenadas y camara en esta foto (solo sale si cabe)");
  }

  // CA4 con la hoja abierta.
  {
    const s = await solapes(p, { reset });
    addInv("/atlas", "atlas-movil · CA4 hoja abierta: ningun texto se pisa ni sale", s.cruces.length === 0 && s.fuera.length === 0, `${s.n} cajas${s.cruces.length ? ` · se pisan: ${s.cruces.slice(0, 4).join("; ")}` : ""}${s.fuera.length ? ` · fuera: ${s.fuera.join(", ")}` : ""}`);
  }

  // CA9: la entrada de la hoja, leida de sus animaciones (CSS o WAAPI).
  const animacionesAlAbrir = async (pg) => {
    await pg.evaluate(() => {
      window.__animHoja = null;
      const obs = new MutationObserver(() => {
        const v = document.querySelector("[data-atlas-viewer]");
        if (!v || window.__animHoja) return;
        window.__animHoja = v.getAnimations({ subtree: false }).map((a) => {
          const kf = a.effect?.getKeyframes?.() ?? [];
          return { dur: a.effect?.getTiming?.().duration, transform: kf.some((k) => k.transform && k.transform !== "none"), opacity: kf.some((k) => k.opacity !== undefined) };
        });
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true });
      document.querySelector("[data-atlas-tour]")?.click();
    });
    await pg.waitForTimeout(ESPERA_HOJA);
    return pg.evaluate(() => window.__animHoja ?? []);
  };
  {
    await cerrarVisor(p);
    await p.waitForTimeout(ESPERA_GESTO);
    const anims = await animacionesAlAbrir(p);
    const entrada = anims.find((a) => a.transform);
    addInv("/atlas", "atlas-movil · CA9 la hoja entra con transform en 380 ms ± 50", !!entrada && Math.abs(entrada.dur - 380) <= 50, anims.length ? anims.map((a) => `${a.dur} ms${a.transform ? " transform" : ""}${a.opacity ? " opacidad" : ""}`).join("; ") : "sin animacion");
  }

  // CA8: gestos (Chromium).
  if (motor !== "chromium") {
    addInv("/atlas", "atlas-movil · CA8 gestos de la hoja", null, "NO MEDIBLE en WebKit (sin toques CDP)");
  } else {
    const cdp = await ctx.newCDPSession(p);
    const centroFoto = () => p.evaluate(() => { const b = document.querySelector("[data-atlas-viewer] [data-atlas-viewer-photo] img")?.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; });
    const notas = [];
    let ok = true;
    const antes = (await estado(p)).contador;
    const c = await centroFoto();
    if (c && antes) {
      await touchSwipe(cdp, { x: c.x + 80, y: c.y }, { x: c.x - 80, y: c.y });
      await p.waitForTimeout(ESPERA_GESTO);
      const sig = (await estado(p)).contador;
      await touchSwipe(cdp, { x: c.x - 80, y: c.y }, { x: c.x + 80, y: c.y });
      await p.waitForTimeout(ESPERA_GESTO);
      const vuelta = (await estado(p)).contador;
      notas.push(`deslizar: ${antes} -> ${sig} -> ${vuelta}`);
      if (sig !== antes + 1 || vuelta !== antes) ok = false;
    } else { notas.push("sin foto o sin contador"); ok = false; }
    // Arrastrar la hoja para cerrarla: hacia abajo (vertical) o a la derecha (horizontal).
    const hb = (await estado(p)).hoja;
    if (hb) {
      const desde = modo === "hoja" ? { x: hb.l + hb.w / 2, y: hb.t + 10 } : { x: hb.l + 10, y: hb.t + hb.h / 2 };
      const hasta = modo === "hoja" ? { x: desde.x, y: desde.y + hb.h * 0.6 } : { x: desde.x + hb.w * 0.6, y: desde.y };
      await touchSwipe(cdp, desde, hasta);
      await p.waitForTimeout(ESPERA_GESTO);
      const cerrada = !(await estado(p)).hoja;
      notas.push(`arrastrar la hoja ${modo === "hoja" ? "abajo" : "a la derecha"}: ${cerrada ? "se cierra" : "sigue abierta"}`);
      if (!cerrada) ok = false;
    }
    // Close.
    await abrirRecorrido(p);
    await cerrarVisor(p);
    await p.waitForTimeout(ESPERA_GESTO);
    const cerradaClose = !(await estado(p)).hoja;
    notas.push(`Close: ${cerradaClose ? "cierra" : "no cierra"}`);
    if (!cerradaClose) ok = false;
    // Sin hoja: arrastrar el globo lo gira y la pagina no se mueve.
    const e0 = await p.evaluate(() => window.__atlas?.state());
    const cv = (await estado(p)).canvas;
    if (cv && e0) {
      await touchSwipe(cdp, { x: cv.l + cv.w * 0.7, y: cv.t + cv.h / 2 }, { x: cv.l + cv.w * 0.3, y: cv.t + cv.h / 2 });
      await p.waitForTimeout(ESPERA_GESTO);
      const e1 = await p.evaluate(() => window.__atlas?.state());
      const sy = (await estado(p)).scrollY;
      const gira = Math.abs(e1.lambda0 - e0.lambda0) > 0.01;
      notas.push(`globo: ${gira ? "gira" : "no gira"}, scrollY ${sy}`);
      if (!gira || sy !== 0) ok = false;
    }
    addInv("/atlas", "atlas-movil · CA8 gestos: deslizar la foto, arrastrar y Close cierran, el globo gira", ok, notas.join(" · "));
  }
  await ctx.close();

  // CA9 con reduced motion: fundido, sin transform.
  {
    const { ctx: c2, p: p2 } = await abrir(browser, CTX, BASE, { reducedMotion: "reduce" });
    const anims = await animacionesAlAbrir(p2);
    const conTransform = anims.some((a) => a.transform);
    addInv("/atlas", "atlas-movil · CA9 reduced motion: la hoja entra sin transform", !conTransform, anims.length ? anims.map((a) => `${a.dur} ms${a.transform ? " transform" : ""}${a.opacity ? " opacidad" : ""}`).join("; ") : "sin animacion");
    await c2.close();
  }
}
