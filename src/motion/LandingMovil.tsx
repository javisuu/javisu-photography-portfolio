"use client";

import Image from "next/image";
import { memo, useEffect, useRef, useState, type RefObject } from "react";
import type { Photo } from "@/data/photos";
import { useEnIdioma } from "@/i18n/hooks";
import { useEsMovil } from "@/lib/movil";
import { modoComposicion, sizesFotoMovil, unidadMovilPx, type ComposicionMovil } from "./landingLayoutMovil";

// Spec 025: the landing's photos on mobile. Rendered by LandingComposition
// inside the landing's own <main>, a sibling of the desktop photo layer, in
// the same stacking context: the blended <h1> mixes with these photos
// exactly as it did with spec 021's. `hidden movil:block`, so off mobile it
// is `display: none` and its lazy <img>s never load.
//
// Same two-wrapper anatomy as the desktop photos: the outer one is the
// parallax's (LandingComposition's rAF loop), the inner one the entrance's.
// Both are written imperatively; the inner one of lap 0 starts at
// `opacity: 0` in the server HTML, like desktop copy 0, and the entrance
// reveals it.
//
// No root transform/opacity/filter/isolation: it must not break the
// wordmark's mix-blend-mode. `overflow: clip` (not hidden), as the desktop
// layer.
//
// Infinite (spec 025, T3; Javi's yes to the protected area, 2026-12-02): the
// composition is one LAP of height `alto`, and lap k is the same photos at
// `k·alto`. Laps are only ever APPENDED: when less than two screens are left
// below, the container grows by one lap, under what is on screen, so
// nothing visible moves and iOS keeps its momentum (never a jump back in
// scrollY, the plan's discarded alternative). Only the laps around the
// viewport are mounted (`actual - 1` to `actual + 1`): every photo is
// absolute in a container of fixed height, so unmounting a lap above
// changes neither the height nor scrollY. `overflow-anchor: none` keeps
// Chrome's scroll anchoring out of it as well.
//
// Recycled, not remounted: lap k lives in slot `k mod 3`, and photo i is the
// same photo in every lap, so when the window moves on, React only changes
// the `--y` of the slot's 31 nodes: no unmount, no new <img>, no decode
// (mounting a fresh lap cost a ~67 ms frame at cpu x4). The slots render in
// a fixed order, so no node moves in the DOM either.
//
// Refs: `exteriores[k·n + i]` is photo i of lap k (the parallax loop walks
// all of them); `interiores[i]` is lap 0 only (the entrance's).

/** Laps rendered by the server: the first one and the next, so the page is
 * already longer than a screen before hydration. */
const VUELTAS_INICIALES = 2;
/** Append a lap when less than this many screens are left below. */
const MARGEN_PANTALLAS = 2;

/** Whether a lap-0 photo can be on the first screen in some mode, from its
 * top in composition units: a tall phone in portrait shows ~217 u (844 /
 * 3.9), a phone in landscape ~52 u and the iPad mini in landscape ~83 u
 * (`unidadMovilPx`). With margin: a wrong guess only changes a priority. */
function primeraPantalla(y: number, yh: number, yt: number): boolean {
  return y < 230 || yh < 60 || yt < 95;
}

// memo: LandingComposition re-renders on every counter change; these props
// are stable (memoised composition, refs), so the up to 93 photos don't.
export default memo(function LandingMovil({
  fotos,
  composicion,
  composicionH,
  composicionT,
  exteriores,
  interiores,
  activo,
}: {
  fotos: Photo[];
  composicion: ComposicionMovil;
  /** Phone landscape's own composition (T4); CSS picks it under `movil-h:`. */
  composicionH: ComposicionMovil;
  /** Spec 029: the tablet in landscape's own; CSS picks it under `tableta-h:`. */
  composicionT: ComposicionMovil;
  exteriores: RefObject<(HTMLDivElement | null)[]>;
  interiores: RefObject<(HTMLDivElement | null)[]>;
  /** The landing is the current route (it stays mounted, hidden, on the rest). */
  activo: boolean;
}) {
  // Spec 026: the alts in the page's language.
  const enIdioma = useEnIdioma();
  // Spec 029: the photos load eagerly on a mobile load only. This layer is
  // mounted (display: none) on desktop too, where an eager <img> would still
  // download all 31; there, and on the server, they stay lazy as before.
  const esMovil = useEsMovil();
  const n = fotos.length;
  const { alto } = composicion;
  const altoH = composicionH.alto;
  const fondo = Math.max(alto, ...composicion.fotos.map((f) => f.y + f.h));
  const fondoH = Math.max(altoH, ...composicionH.fotos.map((f) => f.y + f.h));
  const altoT = composicionT.alto;
  const fondoT = Math.max(altoT, ...composicionT.fotos.map((f) => f.y + f.h));
  const raizRef = useRef<HTMLDivElement>(null);
  const [vueltas, setVueltas] = useState(VUELTAS_INICIALES);
  const [actual, setActual] = useState(0);
  // Once lap 0 has been unmounted and comes back, the entrance is long over:
  // it mounts visible, not at the server's opacity 0.
  const [revelada, setRevelada] = useState(false);
  // Spec 029 (Javi's yes, 2026-12-16): leaving the landing puts the laps back
  // at the start, while it is hidden. On the way back the page is at scrollY 0
  // (LandingComposition) and the entrance measures lap 0 in a layout effect,
  // before this layer's own scroll measure runs: with the laps of the last
  // visit still in place (lap 0 unmounted, or the slots at laps 3–5), the pile
  // was computed from the wrong rects and the photos flew in from above or
  // below the centre. Lap 0 also goes back to waiting for its entrance, as on
  // the first load; both entrance paths set every lap-0 photo's opacity.
  // Adjusted during render (React's pattern for state that follows a prop),
  // so the reset is committed in the same render that hides the landing.
  const [activoAntes, setActivoAntes] = useState(activo);
  if (activo !== activoAntes) {
    setActivoAntes(activo);
    if (!activo) {
      setActual(0);
      setRevelada(false);
    }
  }

  useEffect(() => {
    if (!activo || n === 0 || alto <= 0 || altoH <= 0 || altoT <= 0) return;
    let pendiente = 0;
    const medir = () => {
      pendiente = 0;
      const modo = modoComposicion();
      const raiz = raizRef.current;
      if (modo === "escritorio" || !raiz) return;
      const vuelta = (modo === "tableta" ? altoT : modo === "horizontal" ? altoH : alto) * unidadMovilPx(modo, window.innerWidth);
      const arriba = raiz.getBoundingClientRect().top + window.scrollY;
      const dentro = window.scrollY - arriba;
      const ahora = Math.max(0, Math.floor(dentro / vuelta));
      setActual(ahora);
      // Lap 0 is unmounted from lap 2 on (the window starts at `actual - 1`).
      if (ahora >= 2) setRevelada(true);
      // Enough laps for the bottom of the viewport plus the margin.
      const hasta = dentro + window.innerHeight * (1 + MARGEN_PANTALLAS);
      const necesarias = Math.max(VUELTAS_INICIALES, Math.ceil(hasta / vuelta));
      setVueltas((v) => Math.max(v, necesarias));
    };
    const alScroll = () => {
      if (!pendiente) pendiente = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", alScroll, { passive: true });
    window.addEventListener("resize", alScroll);
    return () => {
      window.removeEventListener("scroll", alScroll);
      window.removeEventListener("resize", alScroll);
      if (pendiente) cancelAnimationFrame(pendiente);
    };
  }, [activo, n, alto, altoH, altoT]);

  const desde = Math.max(0, Math.min(actual, vueltas - 1) - 1);
  const hastaVuelta = Math.min(vueltas - 1, actual + 1);
  const montadas: number[] = [];
  for (let k = desde; k <= hastaVuelta; k++) montadas.push(k);
  // Fixed DOM order: by slot.
  montadas.sort((a, b) => (a % 3) - (b % 3));

  return (
    <div
      ref={raizRef}
      className="landing-movil relative z-10 hidden w-screen movil:block"
      style={{
        ["--alto" as string]: String(+((vueltas - 1) * alto + fondo).toFixed(2)),
        ["--alto-h" as string]: String(+((vueltas - 1) * altoH + fondoH).toFixed(2)),
        ["--alto-t" as string]: String(+((vueltas - 1) * altoT + fondoT).toFixed(2)),
        overflowX: "clip",
        overflowY: "clip",
        overflowAnchor: "none",
      }}
    >
      {montadas.map((k) =>
        fotos.map((foto, i) => {
          const c = composicion.fotos[i];
          const ch = composicionH.fotos[i];
          const ct = composicionT.fotos[i];
          const plana = k * n + i;
          return (
            <div
              key={`${k % 3}-${foto.src}`}
              ref={(el) => {
                exteriores.current[plana] = el;
              }}
              data-vuelta={k}
              data-i={i}
              className="landing-movil-foto absolute"
              style={{
                ["--x" as string]: String(c.x),
                ["--y" as string]: String(+(k * alto + c.y).toFixed(2)),
                ["--w" as string]: String(c.w),
                ["--xh" as string]: String(ch.x),
                ["--yh" as string]: String(+(k * altoH + ch.y).toFixed(2)),
                ["--wh" as string]: String(ch.w),
                ["--xt" as string]: String(ct.x),
                ["--yt" as string]: String(+(k * altoT + ct.y).toFixed(2)),
                ["--wt" as string]: String(ct.w),
              }}
            >
              <div
                ref={
                  k === 0
                    ? (el) => {
                        interiores.current[i] = el;
                      }
                    : undefined
                }
                className="landing-photo-entrance"
                style={{ opacity: k === 0 && !revelada ? 0 : 1 }}
              >
                <Image
                  src={foto.src}
                  alt={enIdioma(foto.title)}
                  width={foto.width}
                  height={foto.height}
                  className="block h-auto w-full"
                  // The photo's own ratio, not the one the browser derives from
                  // the srcset candidate (density-corrected, rounded to whole px:
                  // 1.5 % off on a ~48 px wide portrait).
                  style={{ aspectRatio: `${foto.width} / ${foto.height}` }}
                  sizes={sizesFotoMovil(c.w, ch.w, ct.w)}
                  // Spec 029 (Javi's yes, 2026-12-16): eager, not next/image's
                  // lazy. Safari only starts a lazy image when it is nearly on
                  // screen, so a fast flick reached blank photo boxes (WebKit
                  // probe: up to 22 % of the screen blank, 0 % eager), and the
                  // third slot's fresh <img>s waited again for cached files.
                  // Every lap repeats the same 31 files, so this is 31 requests
                  // once. Only lap 0's photos that can be on the first screen
                  // keep the default priority (the entrance waits on them).
                  // Lazy until hydration (`esMovil` null), then eager.
                  loading={esMovil === true ? "eager" : "lazy"}
                  fetchPriority={esMovil === true && !(k === 0 && primeraPantalla(c.y, ch.y, ct.y)) ? "low" : undefined}
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
});
