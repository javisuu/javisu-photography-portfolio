// Spec 026 (T4): seccion `idioma` del diagnostico, CA2 a CA9. Mide el idioma
// del run (`--idioma`, ingles por defecto) y cambia al otro con el control
// `EN | ES`. CA10 es el diagnostico entero con y sin `--idioma es`.
//
// - CA2: `<html lang>` en el navegador, en la carga y tras una navegacion;
//   `<title>` y los tres `hreflang` en el HTML del servidor.
// - CA3: ningun texto visible del otro idioma. "Del otro idioma" es una
//   cadena de su diccionario (src/i18n/<otro>.ts) o de un par { en, es } de
//   src/data/photos.ts que no exista tambien en el propio.
// - CA4: cada texto de Javi (`[data-album-text]`, `[data-photo-quote]`) con el
//   `lang` de la pagina.
// - CA5: en `/`, el control no desmonta el landing: el mismo <main>, el mismo
//   <canvas> y ningun getContext nuevo, tambien tras el enlace siguiente;
//   SUQUIA a los 3,5 s.
// - CA6/CA7: en cada ruta, el control lleva a la misma ruta en el otro idioma,
//   con la misma foto en el mismo pixel, sin pedir imagenes y sin errores de
//   consola; despues, cada enlace interno visible esta en el otro idioma.
// - CA8/CA9: etiquetas de navegacion sin solapes, sin scroll horizontal, y el
//   control con su color, tamano, tracking y (en movil) 44 x 44.

import { readFileSync } from "node:fs";
import { diccionario, rutaEn, sinIdioma, texto } from "./rutasIdioma.mjs";

const ESPERA = 2500;
const ESPERA_LANDING = 4000;
/** Duracion del scramble (src/motion/scrambleIdioma.ts) y algo de margen. */
const TRAS_CAMBIO = 1000;

/** Los pares { en, es } de src/data/photos.ts, en una linea cada uno. */
function paresFotos() {
  const fuente = readFileSync(new URL("../../src/data/photos.ts", import.meta.url), "utf8");
  const pares = [];
  for (const m of fuente.matchAll(/\{ en: "((?:[^"\\]|\\.)*)", es: "((?:[^"\\]|\\.)*)" \}/g)) {
    pares.push({ en: JSON.parse(`"${m[1]}"`), es: JSON.parse(`"${m[2]}"`) });
  }
  return pares;
}

/** Las cadenas del otro idioma que no estan tambien en el propio. */
function cadenasAjenas(idioma) {
  const otro = idioma === "es" ? "en" : "es";
  const propias = new Set();
  const ajenas = new Set();
  for (const v of Object.values(diccionario(idioma))) propias.add(v.toLowerCase());
  for (const p of paresFotos()) propias.add(p[idioma].toLowerCase());
  const candidatas = [...Object.values(diccionario(otro)), ...paresFotos().map((p) => p[otro])];
  for (const v of candidatas) {
    // Plantillas ("Album {n} — {m} Photos") y cadenas sin letras no cuentan.
    if (v.includes("{") || !/\p{L}{2}/u.test(v)) continue;
    if (!propias.has(v.toLowerCase())) ajenas.add(v.toLowerCase());
  }
  return [...ajenas];
}

/** Textos visibles de la pagina: cada nodo de texto del <main> visible y de
 *  las capas del layout raiz (control, panel abierto), recortado. */
function textosVisibles() {
  const vis = (el) => {
    if (!el) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const out = [];
  const andador = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const t = n.data.trim();
    if (!t || n.parentElement?.closest("script, style, [aria-hidden='true']")) continue;
    if (vis(n.parentElement)) out.push(t);
  }
  // Atributos que lee un lector de pantalla.
  for (const el of document.querySelectorAll("[aria-label], img[alt]")) {
    if (!vis(el)) continue;
    const v = el.getAttribute("aria-label") ?? el.getAttribute("alt");
    if (v) out.push(v.trim());
  }
  return out;
}

function solapes(cajas) {
  const out = [];
  for (let i = 0; i < cajas.length; i++)
    for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i], b = cajas[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(`${a.t}/${b.t}`);
    }
  return out;
}

export async function seccionIdioma({ browser, BASE, CTX, log, rule, addInv, rutas, idioma }) {
  rule(`idioma (${idioma})`);
  const otro = idioma === "es" ? "en" : "es";
  const ajenas = cadenasAjenas(idioma);
  log(`  ${ajenas.length} cadenas del otro idioma (${otro}) que no deben verse`);
  const errores = [];

  async function abrir(ruta, opciones = {}) {
    const ctx = await browser.newContext({ ...CTX, ...opciones });
    // next dev pinta su indicador (<nextjs-portal>, abajo a la izquierda)
    // encima del EN del panel en movil: el toque no llega. Es herramienta de
    // desarrollo, no el sitio; se oculta, como en navegacion.mjs.
    await ctx.addInitScript(() => {
      const ocultar = () => { const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.documentElement.appendChild(st); };
      if (document.documentElement) ocultar(); else document.addEventListener("DOMContentLoaded", ocultar);
    });
    await ctx.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      window.__getContext = 0;
      HTMLCanvasElement.prototype.getContext = function (...a) {
        if (/webgl/.test(String(a[0]))) window.__getContext += 1;
        return orig.apply(this, a);
      };
    });
    const p = await ctx.newPage();
    p.on("console", (m) => {
      if (m.type() === "error") errores.push(`${sinIdioma(new URL(p.url()).pathname)} · ${m.text()}`);
    });
    p.on("pageerror", (e) => errores.push(`${sinIdioma(new URL(p.url()).pathname)} · ${e.message}`));
    await p.goto(BASE + ruta, { waitUntil: "load" }).catch(() => {});
    await p.waitForTimeout(ruta === "/" ? ESPERA_LANDING : ESPERA);
    return { ctx, p };
  }

  const esMovil = (p) =>
    p.evaluate(() => {
      const m = document.querySelector("[data-menu-movil]");
      return !!m && getComputedStyle(m).display !== "none";
    });

  /** Pulsa el control del otro idioma. En escritorio, por JS: fuera del
   *  landing el control es absolute y sube con la pagina, y un clic de
   *  Playwright haria scroll hasta el. En movil, por el panel. */
  async function pulsar(p, destino) {
    if (await esMovil(p)) {
      await p.click("[data-menu-movil]").catch(() => {});
      await p.waitForTimeout(450);
      await p.click(`[data-idioma-control=panel] [data-idioma=${destino}]`).catch(() => {});
      await p.waitForTimeout(TRAS_CAMBIO);
      await p.click("[data-panel-cerrar]").catch(() => {});
      await p.waitForTimeout(350);
      return;
    }
    await p.evaluate((d) => {
      const b = [...document.querySelectorAll(`[data-idioma-control=cabecera] [data-idioma=${d}]`)].find((e) => e.getClientRects().length);
      b?.click();
    }, destino);
    await p.waitForTimeout(TRAS_CAMBIO);
  }

  const enlacesAjenos = (p, en) =>
    p.evaluate((en) => {
      const bien = (h) => (en === "en" ? !/^\/(en|es)(\/|$)/.test(h) : h === `/${en}` || h.startsWith(`/${en}/`));
      return [...document.querySelectorAll("a[href^='/']")]
        .filter((a) => a.getClientRects().length && getComputedStyle(a).visibility !== "hidden")
        .map((a) => a.getAttribute("href"))
        .filter((h) => !bien(h));
    }, en);

  // ---------- CA2: HTML del servidor ----------
  for (const ruta of rutas) {
    const url = BASE + rutaEn(idioma, ruta);
    const html = await fetch(url, { headers: { cookie: `idioma=${idioma}` } })
      .then((r) => r.text())
      .catch(() => "");
    const titulo = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? null;
    const alt = (h) => new RegExp(`<link[^>]*hreflang="${h}"[^>]*href="([^"]*)"`, "i").exec(html)?.[1] ?? null;
    const altEn = alt("en"), altEs = alt("es"), altX = alt("x-default");
    const parOk = altEn?.endsWith(rutaEn("en", ruta)) && altEs?.endsWith(rutaEn("es", ruta)) && altX?.endsWith(rutaEn("en", ruta));
    addInv(ruta, `idioma · CA2 hreflang en, es y x-default a su par`, !!parOk, `en ${altEn}, es ${altEs}, x-default ${altX}`);
    // El titulo de la ruta en el idioma: about, atlas y credits tienen el
    // suyo; las demas, el del sitio (como claveTitulo, src/i18n/index.ts).
    const clave = { "/about": "tituloAbout", "/atlas": "tituloAtlas", "/credits": "tituloCredits" }[ruta] ?? "tituloSitio";
    const esperado = texto(idioma, clave);
    addInv(ruta, "idioma · CA2 <title> del servidor en el idioma", decodeEntidades(titulo) === esperado, `${titulo} (esperado ${esperado})`);
  }

  // ---------- CA2 (navegador), CA3, CA4 por ruta ----------
  for (const ruta of rutas) {
    const { ctx, p } = await abrir(ruta);
    const m = await p.evaluate(textosVisibles).catch(() => []);
    const lang = await p.evaluate(() => document.documentElement.lang).catch(() => null);
    addInv(ruta, "idioma · CA2 <html lang> en la carga", lang === idioma, `lang ${lang}`);
    const malos = [...new Set(m.filter((t) => {
      const l = t.toLowerCase();
      return ajenas.some((a) => l === a || (a.length >= 15 && l.includes(a)));
    }))];
    addInv(ruta, `idioma · CA3 ningun texto visible en ${otro}`, malos.length === 0, malos.length ? malos.slice(0, 6).map((x) => JSON.stringify(x.slice(0, 60))).join(", ") : `${m.length} textos`);
    if (ruta.startsWith("/album/")) {
      const textos = await p.evaluate(() => [...document.querySelectorAll("main [data-album-text], main [data-photo-quote]")]
        .filter((e) => e.getClientRects().length)
        .map((e) => e.getAttribute("lang"))).catch(() => []);
      addInv(ruta, "idioma · CA4 textos de Javi con el lang de la pagina", textos.every((l) => l === idioma), `${textos.length} textos, lang ${[...new Set(textos)].join(", ") || "—"}`);
    }
    await ctx.close();
  }

  // ---------- CA5: el landing no se desmonta ----------
  {
    const { ctx, p } = await abrir("/");
    const movil = await esMovil(p);
    await p.evaluate(() => {
      window.__main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
      window.__canvas = document.querySelector("canvas");
    });
    const gl0 = await p.evaluate(() => window.__getContext);
    await pulsar(p, otro);
    await p.waitForTimeout(3500 - TRAS_CAMBIO);
    const r = await p.evaluate(() => {
      const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
      const h = main?.querySelector("h1");
      let palabra = null;
      if (h) {
        const c = h.cloneNode(true);
        c.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
        palabra = c.textContent.trim();
      }
      return {
        ruta: location.pathname, lang: document.documentElement.lang, title: document.title, cookie: document.cookie,
        mismoMain: main === window.__main, mismoCanvas: document.querySelector("canvas") === window.__canvas,
        gl: window.__getContext, palabra,
      };
    });
    addInv("/", `idioma · CA5 el control lleva a ${rutaEn(otro, "/")} con lang, titulo y cookie`, r.ruta === rutaEn(otro, "/") && r.lang === otro && r.title === texto(otro, "tituloSitio") && r.cookie.includes(`idioma=${otro}`), `${r.ruta}, lang ${r.lang}, ${r.title}, ${r.cookie}`);
    addInv("/", "idioma · CA5 el mismo <main> y el mismo <canvas>, sin getContext nuevo", r.mismoMain && r.mismoCanvas && r.gl === gl0, `main ${r.mismoMain}, canvas ${r.mismoCanvas}, getContext ${gl0} -> ${r.gl}`);
    addInv("/", "idioma · CA5 el wordmark dice SUQUIA a los 3,5 s", r.palabra === "SUQUIA", `dice ${JSON.stringify(r.palabra)}`);
    // El enlace siguiente, ya en el otro idioma.
    const destino = rutaEn(otro, "/albums");
    if (movil) {
      await p.click("[data-menu-movil]").catch(() => {});
      await p.waitForTimeout(450);
      await p.click(`[data-panel-enlace][href='${destino}']`).catch(() => {});
    } else {
      await p.click(`main a[href='${destino}']`).catch(() => {});
    }
    await p.waitForURL((u) => sinIdioma(new URL(u).pathname) === "/albums", { timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const r2 = await p.evaluate(() => ({
      ruta: location.pathname, main: document.contains(window.__main), canvas: !window.__canvas || document.contains(window.__canvas), gl: window.__getContext,
      visibles: [...document.querySelectorAll("main")].filter((m) => getComputedStyle(m).display !== "none").length,
    }));
    addInv("/", `idioma · CA5 tras ir a ${destino}: el landing sigue montado, sin getContext nuevo, un <main> visible`, r2.ruta === destino && r2.main && r2.canvas && r2.gl === gl0 && r2.visibles === 1, `${r2.ruta}, main ${r2.main}, canvas ${r2.canvas}, getContext ${gl0} -> ${r2.gl}, ${r2.visibles} visibles`);
    await ctx.close();
  }

  // ---------- CA6 / CA7 por ruta ----------
  for (const ruta of rutas) {
    const { ctx, p } = await abrir(ruta);
    const movil = await esMovil(p);
    // En un album, a media pagina: rueda en escritorio (Lenis no ve un
    // scrollTo), scrollTo en movil (scroll nativo). En movil, con el primer
    // texto del album cruzando el borde de arriba 10 px: el texto cambia de
    // alto con el idioma, y es el caso en que el anclaje de scroll del
    // navegador movia la foto de debajo 30 px (T4).
    if (ruta.startsWith("/album/")) {
      if (movil) await p.evaluate(() => {
        const t = document.querySelector("main [data-album-text], main [data-photo-quote]");
        window.scrollTo(0, t ? t.getBoundingClientRect().top + window.scrollY + 10 : 2400);
      });
      else {
        await p.mouse.move(700, 450);
        for (let i = 0; i < 10; i++) { await p.mouse.wheel(0, 250); await p.waitForTimeout(50); }
      }
      await p.waitForTimeout(1500);
    }
    const foto = () => p.evaluate(() => {
      const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
      for (const img of main?.querySelectorAll("img") ?? []) {
        const r = img.getBoundingClientRect();
        if (r.height > 0 && r.top + r.height / 2 > 0 && r.top + r.height / 2 < innerHeight) return { src: img.getAttribute("src"), top: Math.round(r.top) };
      }
      return null;
    });
    const f0 = await foto();
    let imagenes = 0;
    p.on("request", (rq) => { if (rq.resourceType() === "image") imagenes += 1; });
    const e0 = errores.length;
    await pulsar(p, otro);
    const f1 = await foto();
    const fin = await p.evaluate(() => ({ ruta: location.pathname, lang: document.documentElement.lang, ancho: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    const ajenos = await enlacesAjenos(p, otro);
    const mismaFoto = (!f0 && !f1) || (f0 && f1 && f0.src === f1.src && Math.abs(f0.top - f1.top) <= 1);
    addInv(ruta, `idioma · CA6 el control lleva a ${rutaEn(otro, ruta)}, lang ${otro}`, fin.ruta === rutaEn(otro, ruta) && fin.lang === otro, `${fin.ruta}, lang ${fin.lang}`);
    addInv(ruta, "idioma · CA6 la misma foto en el mismo pixel (± 1 px)", !!mismaFoto, `${f0 ? `${f0.src.slice(-30)} ${f0.top}` : "—"} -> ${f1 ? `${f1.src.slice(-30)} ${f1.top}` : "—"}`);
    addInv(ruta, "idioma · CA6 sin imagenes nuevas ni errores de consola", imagenes === 0 && errores.length === e0, `${imagenes} imagenes, ${errores.length - e0} errores`);
    addInv(ruta, `idioma · CA7 los enlaces internos visibles en ${otro}`, ajenos.length === 0, ajenos.slice(0, 5).join(" ") || "todos");
    addInv(ruta, "idioma · CA8 sin scroll horizontal tras el cambio", fin.ancho === 0, `${fin.ancho} px`);
    await ctx.close();
  }

  // ---------- CA8 / CA9: etiquetas y control ----------
  {
    const { ctx, p } = await abrir("/");
    const movil = await esMovil(p);
    if (movil) {
      await p.click("[data-menu-movil]").catch(() => {});
      await p.waitForTimeout(600);
    }
    const m = await p.evaluate((movil) => {
      const sel = movil
        ? "[data-panel-enlace], [data-panel-cerrar], [data-panel-inicio], [data-idioma-control=panel] [data-idioma]"
        : "main nav a, main a[href$='/atlas'], main [data-idioma-control] [data-idioma]";
      const cajas = [...new Set(document.querySelectorAll(sel))]
        .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !e.closest("h1"))
        .map((e) => {
          const r = e.getBoundingClientRect();
          return { t: (e.textContent || e.getAttribute("aria-label") || "").trim(), x: r.x, y: r.y, w: r.width, h: r.height };
        })
        .filter((c) => c.w > 0 && c.h > 0);
      const botones = [...document.querySelectorAll(movil ? "[data-idioma-control=panel] [data-idioma]" : "main [data-idioma-control] [data-idioma]")].map((e) => {
        const r = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        return { idioma: e.dataset.idioma, w: r.width, h: r.height, color: cs.color, size: cs.fontSize, tracking: parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize), transform: cs.textTransform };
      });
      return { cajas, botones, ancho: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }, movil);
    const s = solapes(m.cajas);
    addInv("/", `idioma · CA8 etiquetas${movil ? " del panel" : " de la cabecera"} y control sin solapes`, s.length === 0 && m.cajas.length >= 4, s.join(", ") || `${m.cajas.length} cajas`);
    addInv("/", "idioma · CA8 sin scroll horizontal", m.ancho === 0, `${m.ancho} px`);
    addInv("/", "idioma · CA9 el control tiene EN y ES", m.botones.length === 2, `${m.botones.length} botones`);
    for (const b of m.botones) {
      const activo = b.idioma === idioma;
      addInv("/", `idioma · CA9 ${b.idioma.toUpperCase()} ${activo ? "activo #111111" : "inactivo #A8A8A8"}`, b.color === (activo ? "rgb(17, 17, 17)" : "rgb(168, 168, 168)"), b.color);
      addInv("/", `idioma · CA9 ${b.idioma.toUpperCase()} 12-13 px, mayusculas, tracking 0,18-0,22 em`, ["12px", "13px"].includes(b.size) && b.transform === "uppercase" && b.tracking >= 0.179 && b.tracking <= 0.221, `${b.size}, ${b.transform}, ${b.tracking.toFixed(3)} em`);
      if (movil) addInv("/", `idioma · CA9 ${b.idioma.toUpperCase()} zona tactil >= 44 x 44`, b.w >= 43.5 && b.h >= 43.5, `${b.w.toFixed(1)} x ${b.h.toFixed(1)}`);
    }
    await ctx.close();
  }

  // ---------- scramble de todo texto que cambia (Javi, 2026-12-07) ----------
  // Cada texto visible que React cambia al cambiar de idioma tiene que pasar
  // por el scramble: mas de una escritura en el mismo nodo. Faltaban el
  // descriptor del landing, `← Albums` y la leyenda del atlas, que no iban
  // por <Texto>. Las etiquetas de ScrambleText hacen el suyo y se excluyen.
  for (const ruta of rutas) {
    const { ctx, p } = await abrir(ruta);
    const movil = await esMovil(p);
    if (movil) { await p.click("[data-menu-movil]").catch(() => {}); await p.waitForTimeout(450); }
    await p.evaluate(() => {
      window.__esc = new Map();
      new MutationObserver((rs) => {
        for (const r of rs) {
          const ns = r.type === "characterData" ? [r.target] : [...r.addedNodes].filter((n) => n.nodeType === 3);
          for (const n of ns) window.__esc.set(n, (window.__esc.get(n) || 0) + 1);
        }
      }).observe(document.body, { characterData: true, childList: true, subtree: true });
    });
    await p.evaluate((d) => document.querySelector(`[data-idioma-control${d.movil ? "=panel" : ""}] [data-idioma=${d.otro}]`)?.click(), { movil, otro });
    await p.waitForTimeout(TRAS_CAMBIO);
    const r = await p.evaluate(() => {
      const vis = (n) => {
        const e = n.parentElement;
        if (!e || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
        const rg = document.createRange(); rg.selectNodeContents(n);
        return [...rg.getClientRects()].some((q) => q.width > 0 && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth);
      };
      const sin = []; let con = 0;
      for (const [n, k] of window.__esc) {
        if (!n.isConnected || !/\p{L}/u.test(n.data) || !vis(n) || n.parentElement.closest("[data-scramble-propio]")) continue;
        if (k > 1) con += 1; else sin.push(n.data.slice(0, 40));
      }
      return { sin, con };
    });
    addInv(ruta, "idioma · todo texto visible que cambia de idioma hace scramble", r.sin.length === 0 && r.con > 0, `${r.con} con scramble${r.sin.length ? ` · sin: ${r.sin.join(" | ")}` : ""}`);
    await ctx.close();
  }

  // ---------- vuelta al landing tras cambiar de idioma fuera (Javi) ----------
  // El landing sigue montado y oculto en /about; sus etiquetas cambian de
  // texto alli. ScrambleText media sus ranuras sin caja y volvian a 0 px:
  // las letras amontonadas al volver. Escritorio (en movil no hay esa nav).
  {
    const { ctx, p } = await abrir("/");
    if (!(await esMovil(p))) {
      const ranuras = () => p.evaluate(() => {
        const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
        const r = [...(main?.querySelectorAll("[data-scramble-propio] > span") ?? [])].filter((e) => e.textContent.trim());
        return { n: r.length, ceros: r.filter((e) => e.offsetWidth < 2).map((e) => e.textContent).join("") };
      });
      await p.evaluate(() => [...document.querySelectorAll("main a")].find((a) => /\/about$/.test(a.getAttribute("href")) && a.getClientRects().length)?.click());
      await p.waitForURL((u) => u.pathname === "/about", { timeout: 10000 }).catch(() => {});
      await p.waitForTimeout(ESPERA);
      await pulsar(p, otro);
      const inicio = otro === "es" ? "/es" : "/";
      await p.evaluate((h) => [...document.querySelectorAll(`a[href='${h}']`)].find((a) => a.getClientRects().length)?.click(), inicio);
      await p.waitForTimeout(ESPERA_LANDING);
      const r = await ranuras();
      addInv("/", `idioma · landing -> /about -> ${otro.toUpperCase()} -> landing: ninguna letra de la nav a 0 px`, r.n >= 10 && !r.ceros, `${r.n} letras${r.ceros ? `, a 0 px: ${r.ceros}` : ""}`);
    }
    await ctx.close();
  }

  // ---------- volver al landing sin recargar (T8) ----------
  // En Vercel, la peticion RSC de `/` (reescrita a /en) volvia como HTML y
  // el router hacia una carga completa: el landing persistente se desmontaba
  // al volver a el en ingles. En local no pasaba; se mide con --url. Se usa
  // el enlace visible al landing de /about (el `← Suquia` de escritorio).
  {
    const { ctx, p } = await abrir("/about");
    const inicio = idioma === "es" ? "/es" : "/";
    await p.evaluate(() => { window.__sinRecarga = 1; });
    const hay = await p.evaluate((h) => {
      const a = [...document.querySelectorAll(`a[href='${h}']`)].find((x) => x.getClientRects().length);
      a?.click();
      return !!a;
    }, inicio);
    if (hay) {
      await p.waitForTimeout(ESPERA_LANDING);
      const r = await p.evaluate(() => ({ ruta: location.pathname, sin: window.__sinRecarga === 1 }));
      addInv("/", "idioma · /about -> landing por su enlace: navegacion de cliente, sin recargar", r.ruta === inicio && r.sin, `llega a ${r.ruta}${r.sin ? "" : " · RECARGA COMPLETA"}`);
    }
    await ctx.close();
  }

  // ---------- reduced motion: el texto cambia de golpe ----------
  {
    const { ctx, p } = await abrir("/about", { reducedMotion: "reduce" });
    await p.evaluate(() => {
      window.__mut = 0;
      new MutationObserver((l) => { window.__mut += l.filter((x) => x.type === "characterData").length; })
        .observe(document, { subtree: true, characterData: true });
    });
    await pulsar(p, otro);
    const r = await p.evaluate(() => ({ mut: window.__mut, lang: document.documentElement.lang }));
    // React escribe cada texto una vez; el scramble anadiria uno por tick.
    addInv("/about", "idioma · reduced motion: cambio sin scramble", r.lang === otro && r.mut < 40, `lang ${r.lang}, ${r.mut} escrituras de texto`);
    await ctx.close();
  }

  addInv("idioma", "idioma · consola a 0 errores en toda la seccion", errores.length === 0, errores.slice(0, 4).join(" | "));
}

function decodeEntidades(s) {
  return s == null ? s : s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
