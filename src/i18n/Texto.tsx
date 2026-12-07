"use client";

// Spec 026: a visible text in both languages. Renders the current page's
// (from the pathname), as a bare text node — no wrapper element, so the
// layout is exactly what the plain string rendered before. Both strings
// travel to the client, so a change of language only swaps letters: since
// T3 they scramble from one to the other (src/motion/scrambleIdioma.ts).

import { useLayoutEffect, useRef } from "react";
import type { Bilingue } from "@/data/photos";
import { pedirScramble } from "@/motion/scrambleIdioma";
import { useIdioma } from "./hooks";

export default function Texto({ en, es }: Bilingue) {
  const idioma = useIdioma();
  const texto = idioma === "es" ? es : en;
  const previo = useRef(idioma);

  useLayoutEffect(() => {
    if (previo.current === idioma) return;
    previo.current = idioma;
    if (en !== es) pedirScramble(texto);
  }, [idioma, texto, en, es]);

  return <>{texto}</>;
}
