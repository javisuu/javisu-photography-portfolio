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
import { esMovilAlCargar } from "@/lib/movil";
import { observarCambio, scrambleCambio } from "@/motion/scrambleIdioma";
import { Fragment, useLayoutEffect } from "react";

const UN_ANO_S = 60 * 60 * 24 * 365;

/**
 * The first photo on screen before a change, to hold it still (CA6). The
 * browser's scroll anchoring does it whenever it anchors on a photo, and the
 * album texts are kept out of anchoring (AlbumTexts.tsx) so it does. But on
 * mobile a side text sits under its photo's caption inside the same row, and
 * with that photo and caption above the viewport the browser anchors on the
 * row itself: the text grows inside it and pushes the next photo (30 px on
 * an iPhone, /album/sol). So on mobile, after the commit and before paint,
 * the scroll moves by whatever that photo moved — 0 where anchoring already
 * held it. Desktop scrolls through Lenis and needs none of this.
 */
let fotoFija: { img: HTMLImageElement; top: number } | null = null;

function primeraFotoEnPantalla(): HTMLImageElement | null {
  const main = [...document.querySelectorAll("main")].find((m) => getComputedStyle(m).display !== "none");
  for (const img of main?.querySelectorAll("img") ?? []) {
    const r = img.getBoundingClientRect();
    if (r.height > 0 && r.top >= 0 && r.top < window.innerHeight) return img;
  }
  return null;
}

/** Runs in the commit of the new language, before paint: holds the photo,
 *  then scrambles whatever text is on screen after that. */
function alCambiar() {
  const f = fotoFija;
  fotoFija = null;
  if (f && f.img.isConnected) {
    const delta = f.img.getBoundingClientRect().top - f.top;
    if (Math.abs(delta) >= 0.5) window.scrollBy(0, delta);
  }
  scrambleCambio();
}

export function cambiarIdioma(nuevo: Idioma) {
  if (esMovilAlCargar()) {
    const img = primeraFotoEnPantalla();
    fotoFija = img ? { img, top: img.getBoundingClientRect().top } : null;
  }
  observarCambio();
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
  useLayoutEffect(alCambiar, [actual]);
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
 * ATLAS inside the landing's own fixed header. Absolute, like the
 * `← Suquia` of the other pages: it scrolls away with the page. On an
 * album page it stays fixed instead, over the photos (Javi, 2026-12-09:
 * «in album page should appear fixed during the page»); above the GL
 * canvas (z-0). Hidden on mobile (the panel has its own).
 */
export function IdiomaCabecera() {
  const ruta = useRutaSinIdioma();
  if (ruta === "/") return null;
  const fijo = ruta.startsWith("/album/");
  return (
    // The same box as the other pages' `← Suquia` header (p-6 md:p-10, the
    // 16 px line box around a 13 px inline label), mirrored to the right.
    <div className={`${fijo ? "fixed" : "absolute"} right-0 top-0 z-20 p-6 md:p-10 movil:hidden`}>
      <span className="text-[13px] tracking-[0.22em]">
        <IdiomaControl variante="cabecera" />
      </span>
    </div>
  );
}
