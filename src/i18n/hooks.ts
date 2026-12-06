"use client";

// Spec 026: the language and the language-free path of the current page,
// read from the pathname (see ./index.ts for why not from params).

import { usePathname } from "next/navigation";
import { idiomaDe, sinIdioma, type Idioma } from "@/i18n";

/** The current page's language, from the pathname. */
export function useIdioma(): Idioma {
  return idiomaDe(usePathname());
}

/** The current pathname without its language prefix. */
export function useRutaSinIdioma(): string {
  return sinIdioma(usePathname());
}
