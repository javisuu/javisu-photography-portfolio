"use client";

import { useSyncExternalStore } from "react";
import { PANEL_ID, fijarPanel, panelAbierto, suscribirPanel } from "./panel";

// Spec 025: the mobile menu trigger, the only navigation once the bottom bar
// is gone (Javi, 2026-12-02: «una pantalla temporal y minimalista, incluso
// con un icono en vez de la palabra menu»). A fixed 44 x 44 px icon at the
// top right of every route; the panel (PanelMovil) puts its close cross in
// exactly the same box, so opening reads as the icon turning into the cross.
//
// Mounted once from the root layout, a SIBLING of the landing — never an
// ancestor of its blended <h1> — with no transform/opacity of its own.
// z-40, like the bar was: below the carousel→album transition layer (z-50)
// and the panel (z-[60]). `display: none` outside `movil:`.

/** Top-right box shared with the panel's cross (PanelMovil). Portrait: 9 px
 * from the edges. Phone landscape: the glyph's right edge on the 47 px safe
 * margin (box 35 px in + 12 px of the glyph's own inset). */
export const CAJA_MENU = "right-[9px] top-[9px] h-11 w-11 movil-h:right-[35px] movil-h:top-[6px]";

export default function MenuMovil() {
  const abierto = useSyncExternalStore(suscribirPanel, panelAbierto, () => false);
  return (
    <button
      type="button"
      aria-label="Menu"
      aria-controls={PANEL_ID}
      aria-expanded={abierto}
      data-menu-movil=""
      onClick={() => fijarPanel(true)}
      className={`hidden movil:fixed movil:z-40 movil:flex movil:items-center movil:justify-center ${CAJA_MENU} text-[#111111]`}
    >
      <svg width="20" height="8" viewBox="0 0 20 8" aria-hidden>
        <path d="M0 0.6h20M0 7.4h20" fill="none" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </button>
  );
}
