// Spec 026, CA2: each page's title, description and its two hreflang
// alternates, in the language of the URL. Server only.

import type { Metadata } from "next";
import { IDIOMAS, rutaLocal, t, type Idioma } from "@/i18n";
import type { Clave } from "./en";

/** The `[lang]` param as an Idioma (the layout already 404s on any other). */
export function comoIdioma(lang: string): Idioma {
  return (IDIOMAS as readonly string[]).includes(lang) ? (lang as Idioma) : "en";
}

/** canonical + hreflang `en`, `es` and `x-default` for a path without prefix. */
export function alternos(idioma: Idioma, ruta: string): Metadata["alternates"] {
  return {
    canonical: rutaLocal(idioma, ruta),
    languages: {
      en: rutaLocal("en", ruta),
      es: rutaLocal("es", ruta),
      "x-default": rutaLocal("en", ruta),
    },
  };
}

/** A page's metadata: its title key, an optional description and the path. */
export function metadatosDe(
  idioma: Idioma,
  ruta: string,
  titulo: Clave,
  descripcion: string = t(idioma, "descripcionSitio"),
): Metadata {
  const title = t(idioma, titulo);
  return {
    title,
    description: descripcion,
    alternates: alternos(idioma, ruta),
    openGraph: { title, description: descripcion, type: "website", locale: idioma === "es" ? "es_ES" : "en_US" },
  };
}
