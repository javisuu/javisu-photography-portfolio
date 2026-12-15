// Spec 021: the mobile path in JS. The CSS variants `movil:` / `movil-h:`
// (src/app/globals.css) decide the mobile layout live; this decides the
// mobile BEHAVIOUR (no GLSurface, no Lenis, finite landing) once, at the first
// client read, and keeps it until reload (spec 021, Javi's answer 5), even if
// a tablet rotates out of the media query.
//
// These two strings must stay identical to the `@media` of `movil` and
// `movil-h` in globals.css; scripts/lib/navegacion.mjs reads them from this
// file and fails if globals.css doesn't contain them.

import { useSyncExternalStore } from "react";

export const MOVIL_QUERY =
  "(pointer: coarse) and (orientation: portrait) and (max-width: 1024px), (pointer: coarse) and (orientation: landscape) and (max-height: 500px), (pointer: coarse) and (orientation: landscape) and (min-height: 501px) and (max-width: 1366px)";
export const MOVIL_H_QUERY =
  "(pointer: coarse) and (orientation: landscape) and (max-height: 500px), (pointer: coarse) and (orientation: landscape) and (min-height: 501px) and (max-width: 1366px)";
/**
 * Spec 029: a touch tablet in landscape (both iPads, up to 1366 px). It is
 * inside both queries above (the phone-landscape design); this one marks only
 * what differs there: /albums is the desktop carousel. Same as `tableta-h:`.
 */
export const TABLETA_H_QUERY =
  "(pointer: coarse) and (orientation: landscape) and (min-height: 501px) and (max-width: 1366px)";

let cache: boolean | undefined;

/** Whether the page loaded on the mobile path. Fixed after the first call. */
export function esMovilAlCargar(): boolean {
  if (cache === undefined) {
    cache =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia(MOVIL_QUERY).matches;
  }
  return cache;
}

const sinSuscripcion = () => () => {};
const enServidor = () => null;

/**
 * `null` on the server and during hydration, then the value read at load.
 * Callers treat `null` as "not decided yet": render nothing path-specific.
 */
export function useEsMovil(): boolean | null {
  return useSyncExternalStore(sinSuscripcion, esMovilAlCargar, enServidor);
}

/**
 * Spec 027: the atlas's viewer, by the LIVE media queries — the same
 * strings as the CSS, so JS and layout always agree, even when a tablet
 * rotates (an iPad loaded in portrait and turned must get the side viewer
 * back, as its CSS does). `"hoja"`: the bottom sheet (`movil:`, portrait);
 * `"hoja-h"`: the sheet on the right (`movil-h:`, phone landscape);
 * `"escritorio"`: the side viewer of spec 016, also on the server.
 */
export type ModoAtlas = "escritorio" | "hoja" | "hoja-h";

function modoAtlasAhora(): ModoAtlas {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "escritorio";
  if (window.matchMedia(MOVIL_H_QUERY).matches) return "hoja-h";
  if (window.matchMedia(MOVIL_QUERY).matches) return "hoja";
  return "escritorio";
}

function suscribirModoAtlas(aviso: () => void) {
  const consultas = [window.matchMedia(MOVIL_QUERY), window.matchMedia(MOVIL_H_QUERY)];
  for (const c of consultas) c.addEventListener("change", aviso);
  return () => {
    for (const c of consultas) c.removeEventListener("change", aviso);
  };
}

export function useModoAtlas(): ModoAtlas {
  return useSyncExternalStore(suscribirModoAtlas, modoAtlasAhora, () => "escritorio");
}

/**
 * Spec 029: whether a touch tablet is in landscape right now, by the LIVE
 * query (it changes when the iPad rotates). `null` on the server and during
 * hydration, like `useEsMovil`.
 */
function tabletaHAhora(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(TABLETA_H_QUERY).matches;
}

function suscribirTabletaH(aviso: () => void) {
  const c = window.matchMedia(TABLETA_H_QUERY);
  c.addEventListener("change", aviso);
  return () => c.removeEventListener("change", aviso);
}

export function useTabletaH(): boolean | null {
  return useSyncExternalStore(suscribirTabletaH, tabletaHAhora, enServidor);
}
