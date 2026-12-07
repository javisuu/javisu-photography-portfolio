"use client";

import IdiomaControl from "@/components/IdiomaControl";
import EnlaceLocal from "@/i18n/EnlaceLocal";
import Texto from "@/i18n/Texto";
import { par } from "@/i18n";
import { useT } from "@/i18n/hooks";
import type { Clave } from "@/i18n/en";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { CAJA_MENU } from "./MenuMovil";
import { PANEL_ID, fijarPanel, panelAbierto, suscribirPanel } from "./panel";

// Spec 020: the full-screen mobile panel (design `docs/referencias/movil`,
// frame Nav-B, notes n_nb and n_h3). Opened from the menu icon on every
// route (MenuMovil, spec 025) and, on the landing, also by tapping SUQUIA
// (a sibling of the blended <h1>, in LandingComposition). Closed by the
// cross at the top right, in the icon's own box (spec 025: «arriba una cruz
// y te devuelve a la pagina en la que estabas»), or a link. SUQUIA at the
// top left links to the landing. Mounted once in the root layout and
// `display: none` outside the `movil:` variant.
//
// Motion: opacity only on the layer (240 ms in, 200 ms out) and opacity +
// translateY 12→0 on the links, 40 ms apart. Reduced motion: 200 ms fade
// both ways, links don't move (CA7).
//
// The landing under it must not scroll while it's open (CA5), without
// touching Lenis: Lenis ignores events that start inside a
// `data-lenis-prevent` node (node_modules/lenis/dist/lenis.mjs:609), and
// `touch-action: none` + `overscroll-behavior: contain` keep the browser's
// own touch panning from reaching the page. Nothing scrolls, so closing
// restores nothing and the landing is exactly where it was.



// Spec 026: each label is a dictionary key; the href stays without prefix
// and EnlaceLocal adds /es under Spanish.
const ENLACES: readonly { href: string; texto: Clave; color: string }[] = [
  { href: "/about", texto: "navAboutMe", color: "text-[#111111]" },
  { href: "/albums", texto: "navAlbums", color: "text-[#111111]" },
  { href: "/atlas", texto: "navAtlas", color: "text-[#111111]" },
  { href: "/credits", texto: "navCredits", color: "text-[#888888]" },
];

export default function PanelMovil() {
  const abierto = useSyncExternalStore(suscribirPanel, panelAbierto, () => false);
  const tr = useT();
  const primerEnlace = useRef<HTMLAnchorElement>(null);
  const capa = useRef<HTMLDivElement>(null);

  // Spec 021 (T3): with no Lenis on the mobile landing, a drag on the open
  // panel left Chromium's touch gesture open, and the next tap (on Close)
  // came out without a click (measured in emulation: pointerup and
  // touchend, no click; a second tap did close). Cancelling touchmove here
  // ends that gesture. Non-passive, so it can't be a JSX prop. The panel
  // never scrolls (touch-none), so nothing is lost.
  useEffect(() => {
    const el = capa.current;
    if (!el) return;
    const sinGesto = (e: TouchEvent) => e.preventDefault();
    el.addEventListener("touchmove", sinGesto, { passive: false });
    return () => el.removeEventListener("touchmove", sinGesto);
  }, []);

  // Focus moves into the panel on open and back to the trigger on close;
  // Escape closes it (a keyboard on a tablet).
  useEffect(() => {
    if (!abierto) return;
    primerEnlace.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [abierto]);

  return (
    <div
      ref={capa}
      id={PANEL_ID}
      role="dialog"
      aria-modal="true"
      aria-label={tr("ariaMenu")}
      aria-hidden={!abierto}
      data-panel-movil={abierto ? "abierto" : "cerrado"}
      data-lenis-prevent=""
      className={[
        "hidden movil:block",
        "fixed inset-0 z-[60] touch-none overscroll-contain bg-[#FAFAFA] text-[#111111]",
        // `visibility` transitions discretely but stays visible for the
        // whole fade whenever one end is visible, so the close fade plays
        // out before the layer stops taking taps.
        "transition-[opacity,visibility] ease-out motion-reduce:duration-200",
        abierto ? "visible opacity-100 duration-[240ms]" : "invisible pointer-events-none opacity-0 duration-200",
      ].join(" ")}
    >
      {/* Spec 025: the way back to the landing, in the cross's row. */}
      <EnlaceLocal
        href="/"
        tabIndex={abierto ? undefined : -1}
        onClick={cerrar}
        data-panel-inicio=""
        className="absolute left-4 top-[9px] flex h-11 items-center text-[22px] font-medium tracking-[0.14em] movil-h:left-[47px] movil-h:top-[6px]"
      >
        SUQUIA
      </EnlaceLocal>

      <button
        type="button"
        aria-label={tr("ariaCerrarMenu")}
        onClick={cerrar}
        tabIndex={abierto ? undefined : -1}
        data-panel-cerrar=""
        className={`absolute flex items-center justify-center ${CAJA_MENU}`}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <path d="M1 1l14 14M15 1 1 15" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      <nav
        aria-label={tr("ariaMenu")}
        className={[
          // Portrait: the four links end 108 px above the bottom (where the
          // Close row used to be, spec 020), centres in the lower half.
          "absolute inset-x-4 bottom-[108px] flex flex-col",
          // Phone landscape: four 64 px rows don't fit in 342 px; one row.
          "movil-h:inset-x-[47px] movil-h:bottom-[69px] movil-h:flex-row movil-h:gap-8",
        ].join(" ")}
      >
        {ENLACES.map(({ href, texto, color }, i) => (
          <EnlaceLocal
            key={href}
            ref={i === 0 ? primerEnlace : undefined}
            href={href}
            tabIndex={abierto ? undefined : -1}
            onClick={cerrar}
            data-panel-enlace=""
            className={[
              "flex h-16 items-center whitespace-nowrap text-[44px] font-medium leading-none",
              color,
              "transition-[opacity,translate] duration-[240ms] ease-out motion-reduce:translate-y-0 motion-reduce:transition-none",
              abierto ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
            ].join(" ")}
            style={{ transitionDelay: abierto ? `${i * 40}ms` : "0ms" }}
          >
            <Texto {...par(texto)} />
          </EnlaceLocal>
        ))}
      </nav>

      {/* Spec 026 (T3): the language control in the bottom row, as in the
          design (Nav-B.dc.html:29-31: the letters about 16 px from the left,
          like the links, centred in the 44 px above the home indicator's
          34). Phone landscape: on the 47 px safe margin, below the single
          row of links. */}
      <div className="absolute bottom-[34px] left-0 movil-h:bottom-[13px] movil-h:left-[28px]">
        <IdiomaControl variante="panel" tabIndex={abierto ? undefined : -1} />
      </div>
    </div>
  );
}

function cerrar() {
  fijarPanel(false);
  // Back to the menu icon, so keyboard and screen-reader focus isn't lost.
  document.querySelector<HTMLElement>("[data-menu-movil]")?.focus({ preventScroll: true });
}
