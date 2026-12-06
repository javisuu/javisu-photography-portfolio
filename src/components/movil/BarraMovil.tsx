"use client";

import { useRutaSinIdioma, useT } from "@/i18n/hooks";
import { useEffect, useState, useSyncExternalStore } from "react";
import BackToAlbums from "@/motion/albumTransition/BackToAlbums";
import { estadoAlbum, suscribirAlbum } from "./estadoAlbum";

// Spec 020: the mobile bottom bar. Since spec 025 (Javi, 2026-12-02: «la
// barra de abajo la suprimiria») only its album mode is left: on every other
// route, and on an album above its title block, it renders nothing, and the
// menu icon (MenuMovil) is the navigation. It exists on desktop too, as
// `display: none`: everything visible hangs off the `movil:` variant
// (src/app/globals.css), so no desktop CSS changes.
//
// Mounted once from the root layout as a SIBLING of the landing — never an
// ancestor of its blended <h1> — and with no transform/opacity of its own.
// z-40: above the landing chrome (z-20/z-30), below the carousel→album
// transition layer (z-50), which covers everything during a flight.
//
// On /album/[slug], once the title block (`data-album-cabecera`) has
// scrolled out above the viewport, the bar becomes the album bar (frame
// Album-A, note n_at): `← ALBUMS` (the same BackToAlbums as the page's,
// so it returns through the transition) and prev/next + `NN / total`,
// which on mobile replace AlbumPhotoNav's right-edge control. Its state
// comes from AlbumPhotoNav through ./estadoAlbum.
//
// The EN · ES switch in the design waits for the language spec (spec 020,
// answer 1): not rendered at all.

const ETIQUETA = "flex min-h-[44px] items-center whitespace-nowrap px-[7px] text-[12px] uppercase tracking-[0.18em] movil-h:px-2";

/** True once the album page's title block is entirely above the viewport. */
function useCabeceraPasada(pathname: string): boolean {
  const [pasada, setPasada] = useState(false);
  useEffect(() => {
    if (!pathname.startsWith("/album/")) return;
    let observer: IntersectionObserver | null = null;
    let raf = 0;
    // The page's tree can commit a frame after the pathname changes.
    const enganchar = (intentos: number) => {
      const cabecera = document.querySelector("[data-album-cabecera]");
      if (!cabecera) {
        if (intentos > 0) raf = requestAnimationFrame(() => enganchar(intentos - 1));
        return;
      }
      observer = new IntersectionObserver(([e]) => {
        setPasada(!e.isIntersecting && e.boundingClientRect.bottom <= 0);
      });
      observer.observe(cabecera);
    };
    enganchar(30);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      setPasada(false);
    };
  }, [pathname]);
  return pasada;
}

export default function BarraMovil() {
  // Spec 026: compared without the language prefix.
  const pathname = useRutaSinIdioma();
  const tr = useT();
  const cabeceraPasada = useCabeceraPasada(pathname);
  const album = useSyncExternalStore(suscribirAlbum, estadoAlbum, () => null);
  const slug = pathname.startsWith("/album/") ? pathname.slice("/album/".length) : null;
  const modoAlbum = !!(slug && cabeceraPasada && album);
  if (!modoAlbum || !album || !slug) return null;

  return (
    <nav
      aria-label={tr("ariaAlbum")}
      data-barra-movil=""
      data-barra-modo="album"
      className={[
        "hidden",
        // Portrait: 78 px = a 44 px row + 34 px for the home indicator.
        "movil:fixed movil:inset-x-0 movil:bottom-0 movil:z-40 movil:flex movil:h-[78px] movil:items-center movil:bg-[#FAFAFA] movil:pb-[34px] movil:pl-[9px]",
        "movil:justify-between movil:pr-1",
        // Phone in landscape: 57 px = a 36 px row + 21 px of indicator, 47 px
        // safe margins (39 px padding + each link's 8 px).
        "movil-h:h-[57px] movil-h:px-[39px] movil-h:pb-[21px]",
      ].join(" ")}
    >
      <BackToAlbums slug={slug} className={`${ETIQUETA} text-[#666666]`} />
      <div className="flex items-center text-[#666666]">
        <button
          type="button"
          aria-label={tr("ariaFotoAnterior")}
          data-barra-anterior=""
          onClick={() => album.irA(album.actual - 1)}
          className="flex h-11 w-11 items-center justify-center"
        >
          <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden>
            <path d="M8 1 2 8l6 7" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>
        <span data-barra-contador="" className="text-[14px] tabular-nums">
          {String(album.actual + 1).padStart(2, "0")} / {String(album.total).padStart(2, "0")}
        </span>
        <button
          type="button"
          aria-label={tr("ariaFotoSiguiente")}
          data-barra-siguiente=""
          onClick={() => album.irA(album.actual + 1)}
          className="flex h-11 w-11 items-center justify-center"
        >
          <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden>
            <path d="m2 1 6 7-6 7" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>
      </div>
    </nav>
  );
}
