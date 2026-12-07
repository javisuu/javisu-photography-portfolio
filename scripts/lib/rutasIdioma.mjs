// Spec 026 (T4): el diagnostico en los dos idiomas. Con `--idioma es` cada
// ruta se mide con el prefijo /es; sin flag, en ingles, como siempre.
//
// Las rutas del diagnostico se escriben sin prefijo ("/albums") y se comparan
// sin prefijo. Para no tocar cada `goto` de cada seccion, instalarIdioma()
// parchea `goto` y `waitForURL` del prototipo de Page: ponen el prefijo a toda
// URL de BASE que no lo lleve, y el predicado de `waitForURL` recibe la URL ya
// sin prefijo. Dentro de la pagina (`location.pathname`, `getAttribute("href")`)
// cada seccion quita el prefijo con la misma regex, PREFIJO_RE.
//
// Las etiquetas salen de los diccionarios del sitio (src/i18n/en.ts y es.ts):
// el script no puede importar TypeScript, asi que se leen como texto. Cada
// entrada es `clave: "valor",` en una linea.

import { readFileSync } from "node:fs";

export const IDIOMAS = ["en", "es"];

/** `--idioma es` | `--idioma en` (por defecto). Sale con 2 si es otro. */
export function parseIdioma(args) {
  if (!args.includes("--idioma")) return "en";
  const v = args[args.indexOf("--idioma") + 1] ?? "";
  if (!IDIOMAS.includes(v)) {
    console.log(`--idioma invalido: ${JSON.stringify(v)}. Valores: ${IDIOMAS.join(", ")}`);
    process.exit(2);
  }
  return v;
}

/** La regex del prefijo, tambien escrita literal dentro de cada page.evaluate. */
export const PREFIJO_RE = /^\/(en|es)(?=\/|$)/;

/** "/es/albums" -> "/albums", "/es" -> "/"; null sigue null. */
export function sinIdioma(ruta) {
  if (ruta == null) return ruta;
  const p = ruta.replace(PREFIJO_RE, "");
  return p === "" ? "/" : p;
}

/** Una ruta sin prefijo en un idioma: ("es", "/albums") -> "/es/albums". */
export function rutaEn(idioma, ruta) {
  const limpia = sinIdioma(ruta);
  if (idioma === "en") return limpia;
  return limpia === "/" ? `/${idioma}` : `/${idioma}${limpia}`;
}

function leerDiccionario(idioma) {
  const fuente = readFileSync(new URL(`../../src/i18n/${idioma}.ts`, import.meta.url), "utf8");
  const dic = {};
  for (const m of fuente.matchAll(/^\s*(\w+): "((?:[^"\\]|\\.)*)",?$/gm)) dic[m[1]] = JSON.parse(`"${m[2]}"`);
  return dic;
}

const DICCIONARIOS = { en: leerDiccionario("en"), es: leerDiccionario("es") };

/** Una etiqueta de la interfaz en un idioma, del diccionario del sitio. */
export function texto(idioma, clave) {
  const v = DICCIONARIOS[idioma][clave];
  if (v === undefined) throw new Error(`clave "${clave}" no esta en src/i18n/${idioma}.ts`);
  return v;
}

/** Las claves y valores de un idioma (para la seccion `idioma`). */
export function diccionario(idioma) {
  return DICCIONARIOS[idioma];
}

/**
 * Parchea Page.prototype una sola vez, a partir de una pagina cualquiera.
 * En ingles no hace nada. Todas las paginas de Playwright comparten prototipo,
 * tambien las de otro navegador lanzado con el mismo modulo.
 */
export function instalarIdioma(pagina, idioma, base) {
  if (idioma === "en") return;
  const proto = Object.getPrototypeOf(pagina);
  if (proto.__idioma) return;
  proto.__idioma = idioma;
  const local = (url) => {
    if (typeof url !== "string" || !url.startsWith(base)) return url;
    const u = new URL(url);
    if (PREFIJO_RE.test(u.pathname)) return url;
    u.pathname = rutaEn(idioma, u.pathname);
    return u.toString();
  };
  const goto = proto.goto;
  proto.goto = function (url, opts) {
    return goto.call(this, local(url), opts);
  };
  const waitForURL = proto.waitForURL;
  proto.waitForURL = function (url, opts) {
    if (typeof url === "function") {
      const pred = url;
      return waitForURL.call(this, (u) => {
        const v = new URL(u);
        v.pathname = sinIdioma(v.pathname);
        return pred(v);
      }, opts);
    }
    return waitForURL.call(this, local(url), opts);
  };
}
