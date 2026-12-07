"use client";

// Spec 026: a visible text in both languages. Renders the current page's
// (from the pathname), as a bare text node — no wrapper element, so the
// layout is exactly what the plain string rendered before. Both strings
// travel to the client, so a change of language only swaps letters: since
// T3 they scramble from one to the other (src/motion/scrambleIdioma.ts,
// which catches every changed text node, this one included).

import type { Bilingue } from "@/data/photos";
import { useIdioma } from "./hooks";

export default function Texto({ en, es }: Bilingue) {
  const idioma = useIdioma();
  return <>{idioma === "es" ? es : en}</>;
}
