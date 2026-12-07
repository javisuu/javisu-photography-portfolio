// Spec 026: the site's two languages. English has no prefix (every URL that
// existed before stays the same); Spanish lives under /es. The pages sit in
// app/[lang]/, but the root layout (and the persistent landing, the mobile
// menu, the bar and the transition layer it mounts) stays outside it
// (structure B, the T1 test: a root layout under [lang] remounted the
// landing on every change of language). So the root-level components can't
// read `lang` from params: they derive it from the pathname, here.
//
// A pathname can come in two shapes: the visible one (`/albums`, `/es/albums`)
// on the client, and the rewritten one (`/en/albums`) on the server. Every
// helper below accepts both.
//
// Pure helpers only, so a server component can import them too: the hooks
// that read the pathname live in ./hooks.ts.

export const IDIOMAS = ["en", "es"] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const IDIOMA_POR_DEFECTO: Idioma = "en";

import type { Bilingue } from "@/data/photos";
import { en, type Clave } from "./en";
import { es } from "./es";

const DICCIONARIOS = { en, es } as const;

/** One interface string in the given language. */
export function t(idioma: Idioma, clave: Clave): string {
  return DICCIONARIOS[idioma][clave];
}

/** One interface string in both languages, for `<Texto {...par(clave)} />`. */
export function par(clave: Clave): Bilingue {
  return { en: en[clave], es: es[clave] };
}

/** Fills `{name}` slots: `rellena("Album {n}", { n: "01" })`. */
export function rellena(plantilla: string, valores: Record<string, string | number>): string {
  return plantilla.replace(/\{(\w+)\}/g, (_, k: string) => String(valores[k] ?? ""));
}

/** Applies `f` to both languages of a pair. */
export function mapaBilingue(b: Bilingue, f: (s: string, idioma: Idioma) => string): Bilingue {
  return { en: f(b.en, "en"), es: f(b.es, "es") };
}

const PREFIJO = /^\/(en|es)(?=\/|$)/;

/** The language of a pathname: `es` under /es, `en` otherwise. */
export function idiomaDe(pathname: string | null | undefined): Idioma {
  const m = PREFIJO.exec(pathname ?? "");
  return m ? (m[1] as Idioma) : IDIOMA_POR_DEFECTO;
}

/** The pathname without its language prefix: `/es/albums` → `/albums`, `/es` → `/`. */
export function sinIdioma(pathname: string | null | undefined): string {
  const p = (pathname ?? "/").replace(PREFIJO, "");
  return p === "" ? "/" : p;
}

/** An internal path in a language: `rutaLocal("es", "/albums")` → `/es/albums`. */
export function rutaLocal(idioma: Idioma, ruta: string): string {
  const limpia = sinIdioma(ruta);
  if (idioma === IDIOMA_POR_DEFECTO) return limpia;
  return limpia === "/" ? `/${idioma}` : `/${idioma}${limpia}`;
}

/** Spec 026 (T3): the cookie that keeps the visitor's choice (one year). */
export const COOKIE_IDIOMA = "idioma";

/** The dictionary key of a route's document title, so a change of language
 *  can rewrite `document.title` without a navigation. Mirrors each page's
 *  `generateMetadata`: about, atlas and credits have their own title; every
 *  other route takes the site's, from the [lang] layout. */
export function claveTitulo(ruta: string): Clave {
  switch (sinIdioma(ruta)) {
    case "/about":
      return "tituloAbout";
    case "/atlas":
      return "tituloAtlas";
    case "/credits":
      return "tituloCredits";
    default:
      return "tituloSitio";
  }
}
