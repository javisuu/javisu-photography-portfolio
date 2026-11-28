"use client";

// Spec 024: which carousel /albums mounts. On the mobile path (useEsMovil,
// read once at load) the vertical strip; on the server, during hydration
// (null) and off mobile, the desktop carousel, the same tree as before this
// spec, so desktop never unmounts or remounts anything. Its root carries
// `movil:invisible`, so a phone never sees it in the instant before
// hydration hands over to the strip.

import type { ComponentProps } from "react";
import { useEsMovil } from "@/lib/movil";
import AlbumsCarousel from "./AlbumsCarousel";
import TiraAlbumesMovil from "./TiraAlbumesMovil";

export default function CarruselAlbumes({ albums }: ComponentProps<typeof AlbumsCarousel>) {
  const esMovil = useEsMovil();
  if (esMovil) return <TiraAlbumesMovil albums={albums} />;
  return <AlbumsCarousel albums={albums} />;
}
