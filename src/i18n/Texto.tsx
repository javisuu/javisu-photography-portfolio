"use client";

// Spec 026: a visible text in both languages. Renders the current page's
// (from the pathname), as a bare text node — no wrapper element, so the
// layout is exactly what the plain string rendered before. Both strings
// travel to the client, so a change of language only swaps letters (T3
// adds the scramble).

import type { Bilingue } from "@/data/photos";
import { useIdioma } from "./hooks";

export default function Texto({ en, es }: Bilingue) {
  return <>{useIdioma() === "es" ? es : en}</>;
}
