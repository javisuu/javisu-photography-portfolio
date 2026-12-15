import { readFileSync } from "node:fs";
import { parseIdioma, texto } from "./rutasIdioma.mjs";

// Seccion `navegacion` del diagnostico (spec 020, rehecha por la 025): en
// movil no hay barra general; el icono del menu arriba a la derecha abre el
// panel en todas las rutas, la cruz lo cierra en el mismo sitio, y la barra
// del album solo aparece pasada su cabecera. Nada de eso existe fuera de
// movil. Corre con el contexto de la ejecucion (CTX): en escritorio
// o con --dispositivo. Movil es la misma condicion que la variante `movil:`
// de src/app/globals.css; si cambia alli, cambia aqui.
//
// Toques reales: page.touchscreen (CDP en chromium, nativo en webkit). El
// arrastre de 1000 px con el panel abierto necesita CDP: en webkit sale NO
// MEDIBLE. Las duraciones del panel se miden por frames en chromium; en
// webkit sin ventana el muestreo da 168-474 ms para la misma transicion
// (specs/020-navegacion-movil/tasks.md, T4), asi que alli se comprueba la
// duracion CSS declarada.
//
// WebKit (como iOS) reasigna un clic hasta ~15 px al boton mas cercano: los
// toques de CA6 van a >= 30 px de la banda de SUQUIA (tasks.md, T4).

// Las dos media queries viven en un solo sitio, src/lib/movil.ts (spec 021,
// T1). Se leen de alli como texto, y si globals.css no las contiene tal cual,
// el diagnostico se para: las variantes CSS y el camino JS irian por separado.
function leerQuery(nombre) {
  const ts = readFileSync(new URL("../../src/lib/movil.ts", import.meta.url), "utf8");
  const m = ts.match(new RegExp(`export const ${nombre} =\\s*"([^"]+)";`));
  if (!m) throw new Error(`navegacion.mjs: ${nombre} no esta en src/lib/movil.ts`);
  return m[1];
}
export const MOVIL = leerQuery("MOVIL_QUERY");
export const MOVIL_H = leerQuery("MOVIL_H_QUERY");
export const TABLETA_H = leerQuery("TABLETA_H_QUERY");
{
  const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  for (const q of [MOVIL, MOVIL_H, TABLETA_H]) {
    if (!css.includes(`@media ${q} {`)) throw new Error(`navegacion.mjs: globals.css no tiene @media ${q}`);
  }
}

const MARGEN_H = 47;
// Spec 025: destinos del panel (texto del enlace en mayusculas).
// Spec 026 (T4): las etiquetas del panel, del diccionario del idioma del run
// (--idioma), en mayusculas como las compara CA5.
const IDIOMA_RUN = parseIdioma(process.argv.slice(2));
const DESTINOS = {
  "/": "SUQUIA",
  "/about": texto(IDIOMA_RUN, "navAboutMe").toUpperCase(),
  "/albums": texto(IDIOMA_RUN, "navAlbums").toUpperCase(),
  "/atlas": texto(IDIOMA_RUN, "navAtlas").toUpperCase(),
  "/credits": texto(IDIOMA_RUN, "navCredits").toUpperCase(),
};
const APERTURA_MAX = 300, CIERRE_MAX = 260, REDUCIDA_MAX = 260;
const ESPERA_LANDING = 3500;

// En la pagina: barra, nav de escritorio, chrome del landing, atlas y carrusel.
function medirPagina() {
  const vis = (el) => {
    if (!el) return false;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const golpe = (el) => { const r = el.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h === el || el.contains(h); };
  const barras = [...document.querySelectorAll("[data-barra-movil]")].filter((n) => getComputedStyle(n).display !== "none");
  const barra = barras[0];
  const br = barra?.getBoundingClientRect();
  const enlaces = barra ? [...barra.querySelectorAll("a")].map((a) => ({ ...rect(a), txt: a.textContent.trim().toUpperCase(), hit: golpe(a), color: getComputedStyle(a).color })) : [];
  const links = [...document.querySelectorAll("a")];
  // Not the "← Albums" of the album's title block (frame Album-top): a way back, not the nav.
  const navEscritorio = links.filter((a) => !a.closest("[data-barra-movil]") && !a.closest("[data-panel-movil]") && !a.textContent.trim().startsWith("←") && /^(\/(en|es))?\/(about|albums|atlas)$/.test(a.getAttribute("href") ?? "") && vis(a)).length;
  const suquia = links.filter((a) => /^←\s*Suquia$/i.test(a.textContent.trim()) && vis(a)).length;
  const credits = links.find((a) => /^(\/(en|es))?\/credits$/.test(a.getAttribute("href") ?? "") && !a.closest("[data-barra-movil]") && !a.closest("[data-panel-movil]"));
  // Spec 025: two counters (desktop / mobile), only one shown: the visible one.
  const contador = [...document.querySelectorAll("span.tabular-nums")].find((s) => /^\d\d \/ \d\d$/.test(s.textContent.trim()) && vis(s));
  const osm = [...document.querySelectorAll("a, span")].find((n) => /OpenStreetMap/.test(n.textContent) && n.children.length === 0);
  const tour = document.querySelector("[data-atlas-tour]");
  // Spec 024: en movil, /albums es la tira vertical, con su propio bloque
  // de informacion (data-tira-*); fuera, el carrusel de escritorio.
  const tira = document.querySelector("[data-tira-info]");
  const titulo = tira ? tira.querySelector("[data-tira-titulo]") : document.querySelector("p.album-title");
  const desc = tira ? tira.querySelector("[data-tira-lugar]") : titulo ? titulo.parentElement.querySelector("p.uppercase") : null;
  const contCarrusel = tira ? tira.querySelector("[data-tira-contador]") : [...document.querySelectorAll("div.tabular-nums")].find((d) => getComputedStyle(d).position === "fixed");
  const panel = document.querySelector("[data-panel-movil]");
  const disparador = document.querySelector("[data-panel-disparador]");
  const menu = document.querySelector("[data-menu-movil]");
  const main = [...document.querySelectorAll("main")].find((n) => getComputedStyle(n).display !== "none" && n.getBoundingClientRect().height > 0);
  return {
    menu: menu && vis(menu) ? { ...rect(menu), hit: golpe(menu), expanded: menu.getAttribute("aria-expanded") } : null,
    menuDisplay: menu ? getComputedStyle(menu).display : null,
    pb: main ? parseFloat(getComputedStyle(main).paddingBottom) : null,
    vh: innerHeight, vw: innerWidth, barras: barras.length,
    barra: br ? { pos: getComputedStyle(barra).position, t: br.top, b: br.bottom, h: br.height, modo: barra.dataset.barraModo, enes: /\b(EN|ES)\b/.test(barra.textContent) } : null,
    enlaces, navEscritorio, suquia,
    credits: credits && vis(credits) ? { ...rect(credits), hit: golpe(credits) } : null,
    contador: contador && vis(contador) ? rect(contador) : null,
    osm: osm && vis(osm) ? rect(osm) : null,
    controles: tour && vis(tour.parentElement) ? rect(tour.parentElement) : null,
    tourHit: tour && vis(tour) ? golpe(tour) : null,
    titulo: titulo && vis(titulo) ? rect(titulo) : null,
    desc: desc && vis(desc) ? rect(desc) : null,
    contCarrusel: contCarrusel && vis(contCarrusel) ? rect(contCarrusel) : null,
    panelDisplay: panel ? getComputedStyle(panel).display : null,
    disparadorVisible: !!(disparador && getComputedStyle(disparador).display !== "none"),
    escritorioAlbum: [...document.querySelectorAll('button[aria-label="Next photo"], button[aria-label="Foto siguiente"]')].filter((b) => !b.closest("[data-barra-movil]")).some(vis),
  };
}

// En la pagina: el <h1> del blend, sus ancestros y el disparador.
function medirBlend() {
  const h1 = [...document.querySelectorAll("h1")].find((h) => getComputedStyle(h).mixBlendMode === "difference");
  const malos = [];
  for (let n = h1?.parentElement; n && n !== document.documentElement; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.transform !== "none" || cs.opacity !== "1" || cs.filter !== "none" || cs.perspective !== "none" || cs.isolation === "isolate" || (cs.willChange !== "auto" && cs.willChange !== "")) malos.push(`${n.tagName}.${String(n.className).slice(0, 30)}`);
  }
  const btn = document.querySelector("[data-panel-disparador]");
  const r = btn?.getBoundingClientRect();
  const cs = btn ? getComputedStyle(btn) : null;
  const mains = [...document.querySelectorAll("main")].filter((m) => getComputedStyle(m).display !== "none" && m.getBoundingClientRect().height > 0).length;
  return {
    malos, mains, hermano: !!(h1 && btn && !h1.contains(btn) && !btn.contains(h1)),
    btn: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, t: r.top, b: r.bottom, w: r.width, h: r.height, transform: cs.transform, opacity: cs.opacity } : null,
    expanded: btn?.getAttribute("aria-expanded") ?? null,
    opacidad: getComputedStyle(document.querySelector("[data-panel-movil]")).opacity,
    duracion: getComputedStyle(document.querySelector("[data-panel-movil]")).transitionDuration,
    scrollY: window.scrollY, vh: innerHeight, vw: innerWidth,
  };
}

// En la pagina: opacidad del panel y transform de sus enlaces cada frame.
function muestrearPanel(ms) {
  return new Promise((res) => {
    const panel = document.querySelector("[data-panel-movil]");
    const links = [...document.querySelectorAll("[data-panel-enlace]")];
    const t0 = performance.now();
    const out = [];
    const paso = () => {
      const t = performance.now() - t0;
      out.push({ t, o: parseFloat(getComputedStyle(panel).opacity), tr: links.map((a) => { const cs = getComputedStyle(a); return `${cs.translate}|${cs.transform}`; }).join(",") });
      if (t < ms) requestAnimationFrame(paso); else res(out);
    };
    requestAnimationFrame(paso);
  });
}

// En la pagina: barra del album y foto mas cerca del centro.
function medirAlbum() {
  const vis = (el) => { if (!el) return false; for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === "none" || cs.visibility === "hidden") return false; } const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
  const barra = [...document.querySelectorAll("[data-barra-movil]")].find((n) => getComputedStyle(n).display !== "none");
  let cerca = null, d = Infinity;
  for (const row of document.querySelectorAll("[data-photo-index]")) {
    const b = row.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight) continue;
    const dd = Math.abs(b.top + b.height / 2 - innerHeight / 2);
    if (dd < d) { d = dd; cerca = Number(row.dataset.photoIndex); }
  }
  const caja = (sel) => { const el = barra?.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, hit: h === el || el.contains(h), t: el.textContent.trim() }; };
  return {
    modo: barra?.dataset.barraModo ?? null,
    volver: caja("a"), ant: caja("[data-barra-anterior]"), sig: caja("[data-barra-siguiente]"), cont: caja("[data-barra-contador]"),
    cerca, total: document.querySelectorAll("[data-photo-index]").length,
    arriba: [...document.querySelectorAll("a")].filter((a) => /^←\s*(Albums|Álbumes)$/i.test(a.textContent.trim()) && !a.closest("[data-barra-movil]") && vis(a)).length,
    cabecera: document.querySelector("[data-album-cabecera]")?.getBoundingClientRect().bottom ?? null,
    path: (location.pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/"),
  };
}

const fmt = (r) => (r ? `${r.l.toFixed(0)},${r.t.toFixed(0)} ${r.w.toFixed(0)}x${r.h.toFixed(0)}` : "no visible");
const nn = (i, total) => `${String(i + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

export async function seccionNavegacion({ browser, BASE, CTX, log, rule, addInv, rutas, motor, noMedible }) {
  rule("navegacion");
  // next dev pinta su indicador (un "N" de 36 x 36 en un <nextjs-portal>)
  // abajo a la izquierda, encima de ABOUT ME (specs/020-navegacion-movil/
  // tasks.md, T6). Es herramienta de desarrollo, no el sitio: se oculta.
  const abrir = async (opts = {}) => {
    const ctx = await browser.newContext({ ...CTX, ...opts });
    await ctx.addInitScript(() => {
      const ocultar = () => { const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.documentElement.appendChild(st); };
      if (document.documentElement) ocultar(); else document.addEventListener("DOMContentLoaded", ocultar);
    });
    const p = await ctx.newPage();
    return { ctx, p };
  };
  const ir = async (p, ruta, espera = 600) => {
    await p.goto(BASE + ruta, { waitUntil: "load", timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(espera);
  };

  const { ctx, p } = await abrir();
  await ir(p, "/", 0);
  const [movil, horizontal] = await p.evaluate(([a, b]) => [matchMedia(a).matches, matchMedia(b).matches], [MOVIL, MOVIL_H]);
  log(`  ${CTX.viewport.width}x${CTX.viewport.height} · movil ${movil} · horizontal ${horizontal}`);

  // Fuera de movil: nada de lo nuevo existe, y el chrome de escritorio sigue.
  if (!movil) {
    for (const ruta of rutas) {
      await ir(p, ruta, ruta === "/" ? ESPERA_LANDING : 600);
      const m = await p.evaluate(medirPagina);
      addInv(ruta, "navegacion · fuera de movil: sin barra, panel, disparador ni menu", m.barras === 0 && m.panelDisplay === "none" && !m.disparadorVisible && m.menuDisplay === "none", `barras ${m.barras}, panel ${m.panelDisplay}, disparador ${m.disparadorVisible}, menu ${m.menuDisplay}`);
      if (ruta === "/") addInv(ruta, "navegacion · fuera de movil: nav de escritorio, contador y CREDITS", m.navEscritorio === 3 && !!m.contador && !!m.credits, `nav ${m.navEscritorio}, contador ${!!m.contador}, credits ${!!m.credits}`);
      else if (/^\/(about|albums|atlas|credits)$/.test(ruta)) addInv(ruta, "navegacion · fuera de movil: ← Suquia", m.suquia === 1, `${m.suquia}`);
    }
    await ctx.close();
    return;
  }

  // Spec 025, CA3 y CA5: en cada ruta, arriba del todo, sin barra ni hueco
  // para ella, y el icono del menu arriba a la derecha.
  for (const ruta of rutas) {
    await ir(p, ruta, ruta === "/" ? ESPERA_LANDING : ruta === "/atlas" ? 1500 : 600);
    const m = await p.evaluate(medirPagina);
    const enAlbum = ruta.startsWith("/album/");
    addInv(ruta, "navegacion · CA3 (025) sin barra con scrollY 0", m.barras === 0, `barras ${m.barras}`);
    // En el album la barra aparece pasada la cabecera: su hueco al final se queda.
    addInv(ruta, `navegacion · CA3 (025) ${enAlbum ? "hueco de la barra del album al final" : "sin hueco para la barra"}`, enAlbum ? m.pb >= 56.5 : m.pb === 0, `padding-bottom ${m.pb}`);
    addInv(ruta, "navegacion · CA3 sin nav de escritorio ni ← Suquia", m.navEscritorio === 0 && m.suquia === 0, `nav ${m.navEscritorio}, ← Suquia ${m.suquia}`);
    const mn = m.menu;
    const sitio = !!mn && mn.r <= m.vw + 0.5 && mn.t >= 0 && mn.t <= 12 && (horizontal ? m.vw - mn.r >= MARGEN_H - 12 - 0.5 : m.vw - mn.r <= 12);
    addInv(ruta, "navegacion · CA5 (025) icono del menu de 44 x 44 arriba a la derecha, sin tapar", !!mn && mn.w >= 43.5 && mn.h >= 43.5 && mn.hit && sitio && mn.expanded === "false", mn ? `${fmt(mn)} hit ${mn.hit}, expanded ${mn.expanded}` : "no visible");
    const dentro = (r) => !!r && r.t >= 0 && r.b <= m.vh + 0.5 && r.l >= 0 && r.r <= m.vw + 0.5;
    if (ruta === "/") addInv(ruta, "navegacion · CA3 (025) contador dentro del viewport", dentro(m.contador), fmt(m.contador));
    if (ruta === "/atlas") {
      addInv(ruta, "navegacion · CA3 (025) credito OSM dentro del viewport", dentro(m.osm), fmt(m.osm));
      addInv(ruta, "navegacion · CA3 (025) controles del atlas dentro y sin tapar", dentro(m.controles) && m.tourHit === true, `${fmt(m.controles)}, tour ${m.tourHit}`);
    }
    if (ruta === "/albums") addInv(ruta, "navegacion · CA3 (025) titulo, lugar y contador de la tira dentro del viewport", dentro(m.titulo) && dentro(m.desc) && dentro(m.contCarrusel), `titulo ${fmt(m.titulo)}, lugar ${fmt(m.desc)}, contador ${fmt(m.contCarrusel)}`);
    if (enAlbum) addInv(ruta, "navegacion · CA10 sin control del borde derecho", !m.escritorioAlbum, "visible");
  }

  // CA5 (025): desde el album a media pagina, el menu lleva a cada destino.
  const album = rutas.find((r) => r.startsWith("/album/"));
  const aMitad = () => p.evaluate(() => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) / 2)));
  const tocarMenu = async () => {
    const c = await p.evaluate(() => { const r = document.querySelector("[data-menu-movil]").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.touchscreen.tap(c.x, c.y);
    await p.waitForTimeout(450);
  };
  for (const [destino, texto] of Object.entries(DESTINOS)) {
    await ir(p, album);
    await aMitad();
    await p.waitForTimeout(300);
    await tocarMenu();
    const c = await p.evaluate((t) => {
      const a = [...document.querySelectorAll("[data-panel-movil] a")].find((x) => x.textContent.trim().toUpperCase() === t);
      if (!a) return null;
      const r = a.getBoundingClientRect();
      const h = document.elementFromPoint(r.left + 10, r.top + r.height / 2);
      return { x: r.left + 10, y: r.top + r.height / 2, hit: h === a || a.contains(h) };
    }, texto);
    if (c?.hit) {
      await p.touchscreen.tap(c.x, c.y);
      await p.waitForURL((u) => new URL(u).pathname === destino, { timeout: 10000 }).catch(() => {});
      await p.waitForTimeout(500);
    }
    const fin = await p.evaluate(() => ({ path: (location.pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/"), panel: document.querySelector("[data-panel-movil]")?.dataset.panelMovil }));
    addInv(album, `navegacion · CA5 (025) menu -> ${texto}`, !!c?.hit && fin.path === destino && fin.panel === "cerrado", `${c ? `hit ${c.hit}; ` : "sin enlace; "}acaba en ${fin.path}, panel ${fin.panel}`);
  }

  // CA5 (025): la cruz devuelve a la misma ruta y al mismo scrollY, y con el
  // panel abierto la pagina no se mueve.
  for (const ruta of rutas.filter((r) => r !== "/")) {
    await ir(p, ruta, ruta === "/atlas" ? 1500 : 600);
    await aMitad();
    await p.waitForTimeout(300);
    const y0 = await p.evaluate(() => window.scrollY);
    await tocarMenu();
    const ab = await p.evaluate(() => ({ exp: document.querySelector("[data-menu-movil]").getAttribute("aria-expanded"), panel: document.querySelector("[data-panel-movil]").dataset.panelMovil }));
    if (motor === "chromium") {
      const cdp = await ctx.newCDPSession(p);
      const x = CTX.viewport.width / 2, yA = CTX.viewport.height * 0.8, yB = CTX.viewport.height * 0.2;
      for (let k = 0; k < 2; k++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: yA }] });
        for (let j = 1; j <= 10; j++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: yA + ((yB - yA) * j) / 10 }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      }
      await cdp.detach();
      await p.waitForTimeout(500);
    }
    const y1 = await p.evaluate(() => window.scrollY);
    const cruz = await p.evaluate(() => {
      const b = document.querySelector("[data-panel-cerrar]").getBoundingClientRect();
      const m = document.querySelector("[data-menu-movil]").getBoundingClientRect();
      const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, mismoSitio: Math.abs(b.left - m.left) < 0.5 && Math.abs(b.top - m.top) < 0.5, hit: !!h?.closest("[data-panel-cerrar]") };
    });
    await p.touchscreen.tap(cruz.x, cruz.y);
    await p.waitForTimeout(450);
    const fin = await p.evaluate(() => ({ path: (location.pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/"), y: window.scrollY, exp: document.querySelector("[data-menu-movil]").getAttribute("aria-expanded"), panel: document.querySelector("[data-panel-movil]").dataset.panelMovil }));
    addInv(ruta, "navegacion · CA5 (025) el menu abre el panel", ab.exp === "true" && ab.panel === "abierto", `expanded ${ab.exp}, panel ${ab.panel}`);
    if (motor === "chromium") addInv(ruta, "navegacion · CA5 (025) con el panel abierto la pagina no se mueve", Math.abs(y1 - y0) <= 1, `scrollY ${y0} -> ${y1}`);
    addInv(ruta, "navegacion · CA5 (025) cruz de 44 x 44 en la caja del icono", cruz.w >= 43.5 && cruz.h >= 43.5 && cruz.mismoSitio && cruz.hit, JSON.stringify(cruz));
    addInv(ruta, "navegacion · CA5 (025) la cruz cierra y vuelve a la misma ruta y scrollY", fin.path === ruta && Math.abs(fin.y - y0) <= 1 && fin.exp === "false" && fin.panel === "cerrado", `${fin.path}, scrollY ${y0} -> ${fin.y}, expanded ${fin.exp}, panel ${fin.panel}`);
  }

  // CA10: barra del album, en carga directa.
  await ir(p, album, 1500);
  let a = await p.evaluate(medirAlbum);
  addInv(album, "navegacion · CA4 (025) arriba: sin barra y ← Albums en el bloque de titulo", a.modo === null && a.arriba === 1, `modo ${a.modo}, ← Albums ${a.arriba}`);
  await p.evaluate(() => { const c = document.querySelector("[data-album-cabecera]"); window.scrollTo(0, scrollY + c.getBoundingClientRect().bottom + innerHeight * 0.3); });
  await p.waitForTimeout(900);
  a = await p.evaluate(medirAlbum);
  const botones = [a.volver, a.ant, a.sig].every((x) => x && x.h >= 43.5 && x.hit) && a.ant.w >= 43.5 && a.sig.w >= 43.5 && /^←\s*(Albums|Álbumes)$/i.test(a.volver.t);
  addInv(album, "navegacion · CA10 tras el bloque: barra del album con ← ALBUMS y flechas de 44 px", a.modo === "album" && botones, `modo ${a.modo}, ${JSON.stringify([a.volver, a.ant, a.sig])}`);
  addInv(album, "navegacion · CA10 contador = foto en el centro", a.cerca !== null && a.cont?.t === nn(a.cerca, a.total), `${a.cont?.t} vs ${a.cerca !== null ? nn(a.cerca, a.total) : "—"}`);
  if (a.modo === "album" && a.sig) {
    const antes = a.cerca;
    await p.touchscreen.tap(a.sig.x, a.sig.y);
    await p.waitForTimeout(1600);
    a = await p.evaluate(medirAlbum);
    addInv(album, "navegacion · CA10 flecha siguiente lleva a la foto siguiente", a.cerca === (antes + 1) % a.total && a.cont?.t === nn(a.cerca, a.total), `${antes + 1} -> ${a.cerca + 1}, contador ${a.cont?.t}`);
  }
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(600);
  a = await p.evaluate(medirAlbum);
  addInv(album, "navegacion · CA4 (025) de vuelta arriba, sin barra", a.modo === null, `modo ${a.modo}`);
  await ctx.close();

  // CA5-CA8: el panel, sin y con reduced motion.
  for (const reduced of [false, true]) {
    const etq = reduced ? " (reduced motion)" : "";
    const { ctx: c2, p: q } = await abrir(reduced ? { reducedMotion: "reduce" } : {});
    await ir(q, "/", ESPERA_LANDING);
    let e = await q.evaluate(medirBlend);
    addInv("/", `navegacion · CA8 disparador hermano del <h1>, 80 px, sin transform ni opacity${etq}`, e.hermano && !!e.btn && Math.abs(e.btn.h - 80) <= 0.5 && e.btn.transform === "none" && e.btn.opacity === "1", JSON.stringify(e.btn));
    addInv("/", `navegacion · CA8 blend sin ancestros, panel cerrado${etq}`, e.malos.length === 0, e.malos.join(", "));
    const menuFuera = await q.evaluate(() => { const h1 = [...document.querySelectorAll("h1")].find((h) => getComputedStyle(h).mixBlendMode === "difference"); const m = document.querySelector("[data-menu-movil]"); return !!(h1 && m && !m.contains(h1) && !h1.contains(m)); });
    addInv("/", `navegacion · CA6 (025) el icono del menu no es ancestro del <h1>${etq}`, menuFuera, "lo es");
    // CA6: toques fuera de la banda.
    const fuera = await q.evaluate(() => {
      const btn = document.querySelector("[data-panel-disparador]").getBoundingClientRect();
      const f = [...document.querySelectorAll(".landing-photo, .landing-movil-foto")].map((x) => x.getBoundingClientRect())
        .find((r) => r.width > 40 && r.top > 0 && r.bottom < innerHeight - 100 && (r.bottom < btn.top - 30 || r.top > btn.bottom + 30));
      return [
        f ? { x: f.left + f.width / 2, y: f.top + Math.min(f.height / 2, 30), q: "una foto" } : null,
        { x: innerWidth / 2, y: Math.min(btn.bottom + 40, innerHeight - 90), q: "el centro bajo la banda" },
        { x: innerWidth / 2, y: Math.max(btn.top - 40, 30), q: "el centro sobre la banda" },
      ].filter(Boolean);
    });
    for (const t of fuera) {
      const antes = q.url();
      await q.touchscreen.tap(t.x, t.y);
      await q.waitForTimeout(400);
      const s = await q.evaluate(medirBlend);
      addInv("/", `navegacion · CA6 tocar ${t.q} no abre el panel${etq}`, s.expanded === "false" && s.opacidad === "0", `expanded ${s.expanded}, opacidad ${s.opacidad} en ${t.x.toFixed(0)},${t.y.toFixed(0)}`);
      if (s.expanded === "true") { await q.evaluate(() => document.querySelector("[data-panel-cerrar]").click()); await q.waitForTimeout(400); }
      if (q.url() !== antes) await ir(q, "/", ESPERA_LANDING);
    }
    // CA5: abrir.
    e = await q.evaluate(medirBlend);
    const y0 = e.scrollY;
    const mA = q.evaluate(muestrearPanel, 700);
    await q.touchscreen.tap(e.btn.x, e.btn.y);
    const ma = await mA;
    const iniA = ma.find((s) => s.o > 0.001), finA = ma.find((s) => s.o >= 0.999);
    const durA = iniA && finA ? finA.t - iniA.t : null;
    e = await q.evaluate(medirBlend);
    const topeA = reduced ? REDUCIDA_MAX : APERTURA_MAX;
    if (motor === "chromium") addInv("/", `navegacion · CA5 apertura <= ${topeA} ms${etq}`, durA !== null && durA <= topeA, `${durA?.toFixed(0)} ms`);
    else addInv("/", `navegacion · CA5 apertura declarada ${reduced ? "0.2s" : "0.24s"}${etq} (${motor}: el muestreo no vale)`, e.duracion.split(",").every((d) => d.trim() === (reduced ? "0.2s" : "0.24s")), e.duracion);
    addInv("/", `navegacion · CA5 aria-expanded true y un solo <main>${etq}`, e.expanded === "true" && e.mains === 1, `expanded ${e.expanded}, mains ${e.mains}`);
    addInv("/", `navegacion · CA8 blend sin ancestros, panel abierto${etq}`, e.malos.length === 0, e.malos.join(", "));
    const enl = await q.evaluate(() => [...document.querySelectorAll("[data-panel-enlace]")].map((x) => { const r = x.getBoundingClientRect(); const h = document.elementFromPoint(r.left + 10, r.top + r.height / 2); return { t: x.textContent, cy: r.top + r.height / 2, b: r.bottom, r: r.right, hit: h === x || x.contains(h) }; }));
    addInv("/", `navegacion · CA5 cuatro enlaces en la mitad inferior, sin tapar (SUQUIA, arriba, aparte)${etq}`, enl.length === 4 && enl.every((l) => l.cy >= e.vh / 2 && l.b <= e.vh && l.r <= e.vw && l.hit), JSON.stringify(enl.map((l) => [l.t, Math.round(l.cy), l.hit])));
    if (reduced) addInv("/", "navegacion · CA7 los enlaces no se mueven al abrir", new Set(ma.map((s) => s.tr)).size === 1, [...new Set(ma.map((s) => s.tr))].slice(0, 3).join(" / "));
    if (motor === "chromium") {
      const cdp = await c2.newCDPSession(q);
      const x = e.vw / 2, tramo = Math.floor(e.vh * 0.6);
      for (let total = 0; total < 1000;) {
        const d = Math.min(tramo, 1000 - total), yA = e.vh * 0.8, yB = yA - d;
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: yA }] });
        for (let k = 1; k <= 10; k++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: yA + ((yB - yA) * k) / 10 }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        total += d;
      }
      await cdp.detach();
      await q.waitForTimeout(600);
      const y1 = await q.evaluate(() => window.scrollY);
      addInv("/", `navegacion · CA5 arrastre de 1000 px con el panel abierto no mueve el landing${etq}`, Math.abs(y1 - y0) <= 1, `scrollY ${y0} -> ${y1}`);
    } else {
      log(`  NO MEDIBLE CA5 arrastre de 1000 px con el panel abierto${etq} · ${motor}: sin CDP para toques reales`);
      noMedible.push(`navegacion · CA5 arrastre${etq}`);
    }
    // CA5: cerrar.
    const cz = await q.evaluate(() => { const r = document.querySelector("[data-panel-cerrar]").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; });
    const mC = q.evaluate(muestrearPanel, 700);
    await q.touchscreen.tap(cz.x, cz.y);
    const mc = await mC;
    const iniC = mc.find((s) => s.o < 0.999), finC = mc.find((s) => s.o <= 0.001);
    const durC = iniC && finC ? finC.t - iniC.t : null;
    await q.waitForTimeout(200);
    e = await q.evaluate(medirBlend);
    if (motor === "chromium") addInv("/", `navegacion · CA5 la cruz cierra en <= ${CIERRE_MAX} ms${etq}`, cz.h >= 43.5 && durC !== null && durC <= CIERRE_MAX, `${durC?.toFixed(0)} ms, cruz ${cz.h} px`);
    else addInv("/", `navegacion · CA5 la cruz, cierre declarado 0.2s${etq} (${motor}: el muestreo no vale)`, cz.h >= 43.5 && e.duracion.split(",").every((d) => d.trim() === "0.2s"), `${e.duracion}, cruz ${cz.h} px`);
    addInv("/", `navegacion · CA5 tras cerrar, scrollY igual y aria-expanded false${etq}`, Math.abs(e.scrollY - y0) <= 1 && e.expanded === "false", `scrollY ${y0} -> ${e.scrollY}, expanded ${e.expanded}`);
    if (reduced) addInv("/", "navegacion · CA7 los enlaces no se mueven al cerrar", new Set(mc.map((s) => s.tr)).size === 1, "cambian");
    addInv("/", `navegacion · CA8 blend sin ancestros, panel cerrado de nuevo${etq}`, e.malos.length === 0, e.malos.join(", "));
    await c2.close();
  }
}
