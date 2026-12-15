"use client";

// Spec 024: which carousel /albums mounts. On the mobile path (useEsMovil,
// read once at load) the vertical strip; on the server, during hydration
// (null) and off mobile, the desktop carousel, the same tree as before this
// spec, so desktop never unmounts or remounts anything. Its root carries
// `movil:invisible`, so a phone never sees it in the instant before
// hydration hands over to the strip.
//
// Spec 029: a tablet in landscape (useTabletaH, live) gets the desktop
// carousel instead, scaled whole to fit the visible height; turning it to
// portrait hands over to the strip and back, live, with the same album
// open: the slug lives here, since this component stays mounted while the
// two carousels swap and goes away when /albums does (so nothing changes for
// a phone coming back from an album).

import { useEffect, useState, type ComponentProps } from "react";
import { useEsMovil, useTabletaH } from "@/lib/movil";
import AlbumsCarousel from "./AlbumsCarousel";
import TiraAlbumesMovil from "./TiraAlbumesMovil";

// The desktop height the carousel's composition is laid out for (header,
// 500 px slide, info block and counter all fit at 900).
const ALTO_REFERENCIA = 900;

type Caja = { k: number; ancho: number; alto: number };

function medirCaja(): Caja {
  const alto = window.visualViewport?.height ?? window.innerHeight;
  const ancho = window.innerWidth;
  const k = Math.min(1, alto / ALTO_REFERENCIA);
  return { k, ancho: ancho / k, alto: alto / k };
}

/** The desktop carousel at desktop size (ancho × alto logical px), drawn at
 * k so it fills the visible screen: k = min(1, visible height / 900), so its
 * proportions are desktop's. It only mounts on the client (useTabletaH is
 * null on the server and during hydration). Visible-height changes (Safari's
 * bars, rotating) re-measure. */
function CarruselEscalado(props: ComponentProps<typeof AlbumsCarousel>) {
  const [caja, setCaja] = useState(medirCaja);
  useEffect(() => {
    const recalc = () => setCaja(medirCaja());
    window.addEventListener("resize", recalc);
    window.visualViewport?.addEventListener("resize", recalc);
    return () => {
      window.removeEventListener("resize", recalc);
      window.visualViewport?.removeEventListener("resize", recalc);
    };
  }, []);
  return (
    <div
      data-carrusel-escalado={caja.k.toFixed(4)}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: caja.ancho,
        height: caja.alto,
        transform: `scale(${caja.k})`,
        transformOrigin: "0 0",
      }}
    >
      <AlbumsCarousel {...props} escala={caja.k} />
    </div>
  );
}

export default function CarruselAlbumes({ albums }: ComponentProps<typeof AlbumsCarousel>) {
  const esMovil = useEsMovil();
  const tabletaH = useTabletaH();
  const [abierto, setAbierto] = useState<string | null>(null);
  if (tabletaH) return <CarruselEscalado albums={albums} slugInicial={abierto} alCambiarAlbum={setAbierto} />;
  if (esMovil) return <TiraAlbumesMovil albums={albums} slugInicial={abierto} alCambiarAlbum={setAbierto} />;
  return <AlbumsCarousel albums={albums} />;
}
