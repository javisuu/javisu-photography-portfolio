"use client";

// Spec 026 (T3): the `EN | ES` control. The active language in #111111, the
// other in #A8A8A8 (Nav-B.dc.html:31); the grey one is the one to press.
//
// Changing language neither reloads nor navigates (plan, «solo cambian las
// letras»): history.replaceState puts the other language's URL, which Next
// syncs into usePathname, so every <Texto>, every EnlaceLocal and every
// useIdioma() follows; <Texto> scrambles the visible ones. Nothing unmounts:
// photos, GL context, scroll and the landing stay as they are (CA5). It
// also sets <html lang>, the document title and the `idioma` cookie, which
// src/proxy.ts reads on the next visit to `/`.
//
// Two placements:
// - `cabecera` (desktop): top right, after ATLAS on the landing, in the
//   nav line. IdiomaCabecera puts one in the same place on every other
//   route.
// - `panel` (mobile): in the open panel's bottom row, each language a
//   44 × 44 touch target (CA9).

import { COOKIE_IDIOMA, IDIOMAS, claveTitulo, rutaLocal, sinIdioma, t, type Idioma } from "@/i18n";
import { useIdioma, useRutaSinIdioma } from "@/i18n/hooks";
import { Fragment } from "react";

const UN_ANO_S = 60 * 60 * 24 * 365;

export function cambiarIdioma(nuevo: Idioma) {
  const ruta = sinIdioma(window.location.pathname);
  const url = rutaLocal(nuevo, ruta) + window.location.search + window.location.hash;
  // null, as in Next's docs: its patched replaceState keeps its own state.
  window.history.replaceState(null, "", url);
  document.documentElement.lang = nuevo;
  document.title = t(nuevo, claveTitulo(ruta));
  document.cookie = `${COOKIE_IDIOMA}=${nuevo}; path=/; max-age=${UN_ANO_S}; samesite=lax`;
}

export default function IdiomaControl({
  variante,
  tabIndex,
}: {
  variante: "cabecera" | "panel";
  tabIndex?: number;
}) {
  const actual = useIdioma();
  const panel = variante === "panel";
  return (
    // Inline on desktop, like the `← Suquia` links: the same line box, so
    // it sits on their baseline. A row on mobile, for the touch targets.
    <span data-idioma-control={variante} className={panel ? "flex items-center" : undefined}>
      {IDIOMAS.map((idioma, i) => (
        <Fragment key={idioma}>
          {i > 0 && (
            <span aria-hidden className={panel ? "text-[12px] text-[#A8A8A8]" : "text-[#A8A8A8]"}>
              |
            </span>
          )}
          <button
            type="button"
            lang={idioma}
            tabIndex={tabIndex}
            aria-current={idioma === actual ? "true" : undefined}
            data-idioma={idioma}
            onClick={() => {
              if (idioma !== actual) cambiarIdioma(idioma);
            }}
            className={[
              "uppercase",
              idioma === actual ? "cursor-default text-[#111111]" : "text-[#A8A8A8] hover:text-[#666]",
              panel
                ? // 44 × 44 each (CA9), the letters pushed against the
                  // separator so the pair reads as tight as the design's.
                  `flex min-h-11 min-w-11 items-center text-[12px] tracking-[0.18em] ${i > 0 ? "justify-start pl-1" : "justify-end pr-1"}`
                : i > 0
                  ? "pl-[0.5em]"
                  : "pr-[0.5em]",
            ].join(" ")}
          >
            {idioma}
          </button>
        </Fragment>
      ))}
    </span>
  );
}

/**
 * The desktop control on every route but the landing, where it sits after
 * ATLAS inside the landing's own fixed header. Absolute, not fixed, like
 * the `← Suquia` of the other pages: it scrolls away with the page instead
 * of floating over the photos. Hidden on mobile (the panel has its own).
 */
export function IdiomaCabecera() {
  if (useRutaSinIdioma() === "/") return null;
  return (
    // The same box as the other pages' `← Suquia` header (p-6 md:p-10, the
    // 16 px line box around a 13 px inline label), mirrored to the right.
    <div className="absolute right-0 top-0 z-20 p-6 md:p-10 movil:hidden">
      <span className="text-[13px] tracking-[0.22em]">
        <IdiomaControl variante="cabecera" />
      </span>
    </div>
  );
}
