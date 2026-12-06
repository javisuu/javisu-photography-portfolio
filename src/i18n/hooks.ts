"use client";

// Spec 026: the language and the language-free path of the current page,
// read from the pathname (see ./index.ts for why not from params).

import { usePathname } from "next/navigation";
import type { Bilingue } from "@/data/photos";
import { idiomaDe, sinIdioma, t, type Idioma } from "@/i18n";
import type { Clave } from "@/i18n/en";

/** The current page's language, from the pathname. */
export function useIdioma(): Idioma {
  return idiomaDe(usePathname());
}

/** The current pathname without its language prefix. */
export function useRutaSinIdioma(): string {
  return sinIdioma(usePathname());
}

/** Picks a pair's string in the current language, for attributes (`alt`,
 *  `aria-label`) and anything else that can't be a `<Texto>`. */
export function useEnIdioma(): (b: Bilingue) => string {
  const idioma = useIdioma();
  return (b) => b[idioma];
}

/** The interface dictionary of the current language. */
export function useT(): (clave: Clave) => string {
  const idioma = useIdioma();
  return (clave) => t(idioma, clave);
}
