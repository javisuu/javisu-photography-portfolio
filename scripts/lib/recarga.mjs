// Seccion `recarga` del diagnostico (spec 031, B2): que pasa al recargar el
// landing de escritorio despues de haber bajado, y que la restauracion del
// scroll del resto de paginas no cambia.
//
// CA2: baja con la rueda, recarga con la red ralentizada por CDP y muestrea
//   cada frame tras pintar (addInitScript, desde el principio del documento):
//   - una vez el scroll llega a 0, no vuelve a moverse (en produccion el
//     navegador lo restauraba despues del scrollTo(0, 0) del landing);
//   - el monton (las fotos que aparecen fundiendose, opacidad < 1) sale a
//     +-40 px del centro vertical de la pantalla, con al menos 1 foto: con la
//     maquina cargada una foto puede muestrearse ya opaca (T2: 1 de 24
//     recargas conto 1 sola, en y 337 con centro 343,5); el bug lo marca el
//     scroll, que en produccion volvia tras el 0;
//   - ninguna foto de la copia 1 se ve antes que el monton.
// CA7: lo mismo con prefers-reduced-motion: scroll 0 al final y cada foto
//   aparece ya en su sitio (su primer centro = su centro al final, +-4 px).
// CA4: en un album bajado, ir a otra pagina por un enlace y volver con
//   «atras», y recargar: el scrollY que queda (se compara con T0 a mano).
//
// Solo en escritorio (sin --dispositivo). En Chromium la red se ralentiza
// por CDP; en otros motores se mide sin ralentizar y se dice.
// --recarga-edge repite CA2 con Microsoft Edge (canal msedge de Playwright).

const VIEWPORTS = [
  { width: 1440, height: 900, dpr: 1 },
  { width: 1150, height: 687, dpr: 1.25 }, // la ventana y el escalado de Javi (2026-12-19)
];
const BAJADAS = [1500, 3000];
const REPETICIONES = 2;
const RED = { offline: false, latency: 150, downloadThroughput: (4 * 1024 * 1024) / 8, uploadThroughput: (1 * 1024 * 1024) / 8 };
const MUESTREO_MS = 3000;
const TOLERANCIA_MONTON = 40;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Corre en la pagina desde el primer instante del documento.
function instalarMuestreo(duracion) {
  window.__recarga = [];
  const t0 = performance.now();
  const leer = () => {
    const fotos = [];
    const todas = document.querySelectorAll(".landing-photo-entrance");
    todas.forEach((el, i) => {
      const op = parseFloat(getComputedStyle(el).opacity);
      const r = el.getBoundingClientRect();
      if (op > 0.01 && r.width && r.bottom > 0 && r.top < innerHeight) fotos.push([i, Math.round(r.top + r.height / 2), Math.round(op * 100) / 100]);
    });
    window.__recarga.push({ t: Math.round(performance.now() - t0), y: Math.round(scrollY), total: todas.length, fotos });
    if (performance.now() - t0 < duracion) requestAnimationFrame(() => setTimeout(leer, 0));
  };
  requestAnimationFrame(() => setTimeout(leer, 0));
}

async function bajar(p, vw, vh, px) {
  await p.mouse.move(vw / 2, vh / 2);
  for (let h = 0; h < px; h += 200) { await p.mouse.wheel(0, 200); await wait(40); }
  await wait(1500);
  return p.evaluate(() => scrollY);
}

// Una recarga: devuelve el analisis de los frames.
async function unaRecarga(browser, BASE, ruta, vp, px, { reducido = false, red = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr, reducedMotion: reducido ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  const errores = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  let conRed = false;
  try {
    if (red) {
      try {
        const cdp = await ctx.newCDPSession(p);
        await cdp.send("Network.enable");
        await cdp.send("Network.emulateNetworkConditions", RED);
        conRed = true;
      } catch { /* no es Chromium: sin ralentizar */ }
    }
    await ctx.addInitScript(instalarMuestreo, MUESTREO_MS);
    await p.goto(BASE + ruta, { waitUntil: "load", timeout: 120000 });
    await wait(4000);
    const antes = await bajar(p, vp.width, vp.height, px);
    await p.reload({ waitUntil: "commit", timeout: 120000 });
    await wait(MUESTREO_MS + 1500);
    const frames = await p.evaluate(() => window.__recarga ?? []);
    return { ...analizar(frames, vp.height), antes, conRed, errores };
  } finally {
    await ctx.close();
  }
}

function analizar(frames, vh) {
  const total = frames.at(-1)?.total ?? 0;
  const mitad = total / 2; // COPIES = 2: la primera mitad es la copia 0
  // Scroll: desde el primer frame en 0, ninguno distinto de 0.
  const i0 = frames.findIndex((f) => f.y === 0);
  const despues = i0 < 0 ? [] : frames.slice(i0).map((f) => f.y).filter((y) => y !== 0);
  const ys = [...new Set(frames.map((f) => f.y))];
  // Primera aparicion de cada foto.
  const primera = new Map();
  frames.forEach((f, k) => { for (const [i, cy, op] of f.fotos) if (!primera.has(i)) primera.set(i, { k, cy, op, y: f.y }); });
  const ultima = new Map();
  for (const [i, cy] of frames.at(-1)?.fotos ?? []) ultima.set(i, cy);
  const monton = [...primera].filter(([, v]) => v.op < 1);
  const centro = monton.length ? monton.reduce((s, [, v]) => s + v.cy, 0) / monton.length : null;
  const kMonton = monton.length ? Math.min(...monton.map(([, v]) => v.k)) : Infinity;
  const copia1Antes = [...primera].filter(([i, v]) => i >= mitad && v.k < kMonton).map(([i, v]) => `foto ${i} en y ${v.cy} (scrollY ${v.y})`);
  const fueraDeSitio = [...primera].filter(([i, v]) => ultima.has(i) && Math.abs(ultima.get(i) - v.cy) > 4).map(([i, v]) => `foto ${i}: ${v.cy} -> ${ultima.get(i)}`);
  return {
    frames: frames.length, ys, scrollFinal: frames.at(-1)?.y ?? null, scrollQuieto: i0 >= 0 && despues.length === 0,
    monton: monton.length, centro, desvio: centro == null ? null : Math.abs(centro - vh / 2), copia1Antes, fueraDeSitio,
  };
}

async function ca2(browser, BASE, log, addInv, etiqueta, { reducido = false } = {}) {
  for (const vp of VIEWPORTS) {
    const et = `${etiqueta} ${vp.width}x${vp.height}@${vp.dpr}`;
    let pasan = 0, n = 0, red = false;
    const fallos = [];
    for (const px of BAJADAS) {
      for (let k = 0; k < REPETICIONES; k++) {
        n++;
        try {
          const r = await unaRecarga(browser, BASE, "/", vp, px, { reducido });
          red ||= r.conRed;
          const ok = reducido
            ? r.scrollFinal === 0 && r.scrollQuieto && r.fueraDeSitio.length === 0 && r.errores.length === 0
            : r.scrollQuieto && r.monton >= 1 && r.desvio <= TOLERANCIA_MONTON && r.copia1Antes.length === 0 && r.errores.length === 0;
          log(`  bajando ${px} (scrollY ${r.antes}) · scrollY durante: ${r.ys.slice(0, 8).join(", ")} · monton ${r.monton}` +
            (r.centro == null ? "" : ` en y ${Math.round(r.centro)} (centro ${vp.height / 2})`) +
            (r.copia1Antes.length ? ` · copia 1 antes: ${r.copia1Antes.slice(0, 2).join("; ")}` : "") +
            (reducido && r.fueraDeSitio.length ? ` · fuera de sitio: ${r.fueraDeSitio.slice(0, 2).join("; ")}` : "") +
            (r.errores.length ? ` · error: ${r.errores[0].slice(0, 120)}` : "") + ` · ${ok ? "ok" : "FALLA"}`);
          if (ok) pasan++; else fallos.push(`bajando ${px}: scrollY ${r.ys.slice(0, 4).join(",")}, monton ${r.monton}${r.centro == null ? "" : ` en ${Math.round(r.centro)}`}`);
        } catch (e) {
          fallos.push(`bajando ${px}: no medible (${String(e).slice(0, 120)})`);
        }
      }
    }
    const nombre = reducido
      ? `recarga · CA7 ${et} movimiento reducido: scroll 0 y cada foto aparece en su sitio`
      : `recarga · CA2 ${et}${red ? " red lenta" : " SIN red lenta"}: scroll quieto en 0 y monton a +-${TOLERANCIA_MONTON} px del centro`;
    addInv("/", `${nombre} (${pasan}/${n})`, pasan === n, fallos.slice(0, 3).join(" | "));
  }
}

// CA4: lo que queda del scroll de un album al volver con «atras» y al recargar.
async function ca4(browser, BASE, log, addInv) {
  const vp = VIEWPORTS[0];
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const p = await ctx.newPage();
  try {
    await p.goto(BASE + "/albums", { waitUntil: "load", timeout: 120000 });
    const href = await p.evaluate(() => [...document.querySelectorAll("a[href*='/album/']")].map((a) => a.getAttribute("href"))[0]);
    if (!href) throw new Error("no hay enlace a un album en /albums");
    await p.goto(BASE + href, { waitUntil: "load", timeout: 120000 });
    await wait(2500);
    const antes = await bajar(p, vp.width, vp.height, 2000);
    // Navegacion de cliente (Next) a /about y vuelta con «atras».
    const hayEnlace = await p.evaluate(() => { const a = [...document.querySelectorAll("a")].find((x) => /\/about$/.test(x.getAttribute("href") || "")); if (a) a.click(); return !!a; });
    if (!hayEnlace) throw new Error("el album no tiene enlace a /about");
    await wait(2500);
    const enAbout = await p.evaluate(() => location.pathname);
    await p.goBack();
    await wait(2500);
    const trasAtras = await p.evaluate(() => scrollY);
    const antesRecarga = await bajar(p, vp.width, vp.height, 0);
    await p.reload({ waitUntil: "load", timeout: 120000 });
    await wait(3000);
    const trasRecarga = await p.evaluate(() => scrollY);
    log(`  album ${href}: bajado a ${antes} · fue a ${enAbout} · tras «atras» ${trasAtras} · antes de recargar ${antesRecarga} · tras recargar ${trasRecarga}`);
    addInv(href, "recarga · CA4 album: «atras» devuelve el scroll (+-2 px)", Math.abs(trasAtras - antes) <= 2, `bajado ${antes}, tras atras ${trasAtras}`);
    addInv(href, "recarga · CA4 album: recargar devuelve el scroll (+-2 px)", Math.abs(trasRecarga - antesRecarga) <= 2, `antes ${antesRecarga}, tras recargar ${trasRecarga}`);
  } catch (e) {
    addInv("/album", "recarga · CA4 medible", false, String(e).slice(0, 200));
  } finally {
    await ctx.close();
  }
}

export async function seccionRecarga({ browser, BASE, log, rule, addInv, motor, edge = false }) {
  rule("recarga");
  await ca2(browser, BASE, log, addInv, motor);
  if (edge) {
    const { chromium } = await import("playwright");
    let b = null;
    try { b = await chromium.launch({ channel: "msedge" }); } catch (e) { addInv("/", "recarga · CA2 Edge disponible", false, String(e).slice(0, 160)); }
    if (b) { try { await ca2(b, BASE, log, addInv, "msedge"); } finally { await b.close(); } }
  }
  await ca2(browser, BASE, log, addInv, motor, { reducido: true });
  await ca4(browser, BASE, log, addInv);
}
