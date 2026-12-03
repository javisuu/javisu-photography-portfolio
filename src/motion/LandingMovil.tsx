"use client";

import Image from "next/image";
import type { RefObject } from "react";
import type { Photo } from "@/data/photos";
import { sizesFotoMovil, type ComposicionMovil } from "./landingLayoutMovil";

// Spec 025: the landing's photos on mobile. Rendered by LandingComposition
// inside the landing's own <main>, a sibling of the desktop photo layer, in
// the same stacking context: the blended <h1> mixes with these photos
// exactly as it did with spec 021's. `hidden movil:block`, so off mobile it
// is `display: none` and its lazy <img>s never load.
//
// Same two-wrapper anatomy as the desktop photos: the outer one is the
// parallax's (LandingComposition's rAF loop), the inner one the entrance's.
// Both are written imperatively; the inner one starts at `opacity: 0` in the
// server HTML, like desktop copy 0, and the entrance reveals it.
//
// No root transform/opacity/filter/isolation: it must not break the
// wordmark's mix-blend-mode. `overflow: clip` (not hidden), as the desktop
// layer.

export default function LandingMovil({
  fotos,
  composicion,
  exteriores,
  interiores,
}: {
  fotos: Photo[];
  composicion: ComposicionMovil;
  exteriores: RefObject<(HTMLDivElement | null)[]>;
  interiores: RefObject<(HTMLDivElement | null)[]>;
}) {
  const fondo = Math.max(composicion.alto, ...composicion.fotos.map((f) => f.y + f.h));
  return (
    <div
      className="landing-movil relative z-10 hidden w-screen movil:block"
      style={{ ["--alto" as string]: String(+fondo.toFixed(2)), overflowX: "clip", overflowY: "clip" }}
    >
      {fotos.map((foto, i) => {
        const c = composicion.fotos[i];
        return (
          <div
            key={foto.src}
            ref={(el) => {
              exteriores.current[i] = el;
            }}
            className="landing-movil-foto absolute"
            style={{ ["--x" as string]: String(c.x), ["--y" as string]: String(c.y), ["--w" as string]: String(c.w) }}
          >
            <div
              ref={(el) => {
                interiores.current[i] = el;
              }}
              className="landing-photo-entrance"
              style={{ opacity: 0 }}
            >
              <Image
                src={foto.src}
                alt={foto.title}
                width={foto.width}
                height={foto.height}
                className="block h-auto w-full"
                // The photo's own ratio, not the one the browser derives from
                // the srcset candidate (density-corrected, rounded to whole px:
                // 1.5 % off on a ~48 px wide portrait).
                style={{ aspectRatio: `${foto.width} / ${foto.height}` }}
                sizes={sizesFotoMovil(c.w)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
