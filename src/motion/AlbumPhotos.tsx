"use client";

// Renders an album's vertical photo flow and mirrors it through the same
// GLSurface renderer as the landing, but tuned for restraint: the landing
// is spectacle, this is where the work is actually looked at. Layout,
// numbering, and per-photo info are untouched from the plain version —
// only the painting changes, exactly like the landing's own integration.

import Image from "next/image";
import { type CSSProperties, Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Interlude, Quote, SideNote } from "@/components/AlbumTexts";
import type { AlbumText, Photo } from "@/data/photos";
import { ALBUM_PHOTO_SIZES } from "./albumTransition/flight";
import { getState, subscribe } from "./albumTransition/store";
import GLSurface from "./GLSurface";
import { useLenis } from "./useLenis";
import { useEsMovil } from "@/lib/movil";
import { useEnIdioma } from "@/i18n/hooks";
import Texto from "@/i18n/Texto";

// Much gentler than the landing (bendDepth: 1, bendRadiusMultiplier: 1.2):
// larger radius, lower depth — worked out to be roughly a 10x weaker
// push at the same screen position (checked via the sagitta formula at
// y=400px on a 900px-tall viewport: landing pushes ~77 world px at full
// velocity, this pushes ~8). Weaker than that starts to fall below what
// a real fling can move on screen at all, which overshoots "barely
// perceptible" into "not there." Exposed here (not hardcoded in
// GLSurface) precisely so instances can differ like this.
const ALBUM_BEND_DEPTH = 0.25;
const ALBUM_BEND_RADIUS_MULTIPLIER = 3;

// Scroll (spec 015). Lenis's default lerp (0.1) left the page ~1000px
// behind a fast wheel and ~1s to catch up — read as a brake. A higher lerp
// tracks the wheel closely and still leaves enough per-frame velocity for
// GLSurface's bend. stopInertiaOnNavigate: clicking NEXT ALBUM mid-glide
// used to carry the old page's inertia into the new album (B10).
// Module-level: useLenis only reads options when it constructs Lenis.
const ALBUM_LENIS_OPTIONS = { lerp: 0.2, stopInertiaOnNavigate: true };

// Arrival (spec 013): GLSurface reports a context before it has any
// texture, and the <img> is hidden from that moment — so the first photo's
// slot used to read blank until its texture landed. Only photo 1 is on
// screen at arrival (measured up to 2560x1440), so its row starts at
// opacity 0 and appears at once when that one texture is uploaded — no
// fade: a fade only added its own length to an arrival that already reads
// late (spec 013, amendment 2); the carousel→album transition is what's
// meant to fix that. The opacity sits inline on the <img>'s own parent,
// which is exactly what GLSurface reads each frame
// (node.parentElement.style.opacity).
// Never wait longer than this: a photo that fails to load never fires
// GLSurface's load listener, so onTexturesReady would never come.
const ARRIVAL_MAX_WAIT_MS = 1500;

// Arrival by the carousel→album transition (spec 019) works differently,
// and only then — every other arrival keeps the spec 013 path above:
// - The whole flight is DOM: GLSurface mounts inactive (no frames, no
//   uploads) and Lenis is stopped until the flight lands ("asentado").
// - Photo 1's row is revealed by the flight layer at landing, not here.
// - After landing GL becomes active but its canvas stays at opacity 0 and
//   every <img> stays visible until the first TWO textures are uploaded;
//   then, in one render, the <img>s hide and the canvas shows. Canvas and
//   DOM are never both showing the same photo, and the slot is never empty.
// The mode is fixed at mount: readyNodeCount is a dependency of
// GLSurface's setup effect, and changing it later would rebuild the scene.
const TRANSITION_READY_NODES = 2;

// Alternating placement per the design spec's vertical top-down flow:
// centered / offset-left / offset-right, repeating every three photos.
function placementClass(index: number) {
  switch (index % 3) {
    case 1:
      return "items-start";
    case 2:
      return "items-end";
    default:
      return "items-center";
  }
}

// Spec 023: on mobile the photo width is set in CSS from the photo's
// aspect ratio (globals.css `.album-fila`), so the caption can take the same
// width and start at the photo's left edge in every row. Unused outside
// `movil:`.
const FILA_CLASES = ["album-fila-centro", "album-fila-izquierda", "album-fila-derecha"];
function filaClass(index: number) {
  return FILA_CLASES[index % 3];
}
function ratioVar(photo: Photo) {
  return { "--r": photo.width / photo.height } as CSSProperties;
}

export default function AlbumPhotos({
  photos,
  albumText,
}: {
  photos: Photo[];
  albumText?: AlbumText;
}) {
  const enIdioma = useEnIdioma();
  // Spec 023 (Javi, 2026-11-24: «quita el gl mejor»): on the mobile path the
  // album has neither GLSurface nor Lenis — plain <img>s, native scroll, like
  // the mobile landing (spec 021). `null` until hydration settles, so on a
  // desktop first load both mount one render later; a client navigation
  // (the carousel flight included) decides on the first render.
  const esMovil = useEsMovil();
  const conGL = esMovil === false;
  const lenisRef = useLenis(ALBUM_LENIS_OPTIONS, conGL);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const [glActive, setGlActive] = useState(false);
  const firstRowRef = useRef<HTMLDivElement>(null);
  const revealedRef = useRef(false);
  // Spec 019: fixed at mount (see TRANSITION_READY_NODES).
  const [byTransition] = useState(() => getState().arrival === "transicion");
  const phase = useSyncExternalStore(subscribe, () => getState().phase, () => "reposo" as const);
  const flying = byTransition && phase === "ida";
  const [texturesShown, setTexturesShown] = useState(false);

  // Stable on purpose: it reaches GLSurface (directly and through
  // handleAvailability), whose setup effect depends on its callbacks'
  // identity and would rebuild the whole scene if they changed.
  const reveal = useCallback(() => {
    if (revealedRef.current || !firstRowRef.current) return;
    revealedRef.current = true;
    firstRowRef.current.style.opacity = "1";
  }, []);
  // Spec 019: on a transition arrival the flight layer reveals photo 1, so
  // here texture-ready only swaps <img> for canvas — in one synchronous
  // render, so no frame shows both or neither.
  const onTexturesReady = useCallback(() => {
    if (!byTransition) return reveal();
    flushSync(() => setTexturesShown(true));
  }, [byTransition, reveal]);
  // No WebGL: the <img> stays visible, so there's nothing to wait for.
  const handleAvailability = useCallback(
    (available: boolean) => {
      setGlActive(available);
      if (!available && !byTransition) reveal();
    },
    [reveal, byTransition]
  );
  useEffect(() => {
    if (byTransition) return;
    const id = setTimeout(reveal, ARRIVAL_MAX_WAIT_MS);
    return () => clearTimeout(id);
  }, [reveal, byTransition]);

  // Spec 023: no texture to wait for on mobile, so photo 1 appears at once
  // when its <img> is decoded (still capped at ARRIVAL_MAX_WAIT_MS above).
  // onLoad covers a load after hydration; this covers one that finished
  // before it (from the cache), when onLoad has already gone by.
  const revealWhenDecoded = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      img.decode().then(reveal, reveal);
    },
    [reveal]
  );
  useEffect(() => {
    if (byTransition || esMovil !== true) return;
    const img = imgRefs.current[0];
    if (img?.complete && img.naturalWidth > 0) revealWhenDecoded(img);
  }, [byTransition, esMovil, revealWhenDecoded]);

  // Spec 019: no scrolling while the flight is in the air (Javi's answer 8).
  // The flight layer also blocks wheel/touch/keys; this keeps Lenis from
  // picking up anything that slips through.
  useEffect(() => {
    if (!byTransition) return;
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (flying) lenis.stop();
    else lenis.start();
  }, [byTransition, flying, lenisRef]);

  const hideImgs = glActive && (!byTransition || texturesShown);
  const canvasHidden = byTransition && !texturesShown;

  // Each row's <Image> is w-auto/h-auto, constrained only by max-h-[85vh]
  // — its rendered height depends on the browser resolving that against
  // the decoded image's real aspect ratio, which can land after Lenis's
  // own (debounced, ResizeObserver-driven) recalculation. If the page
  // grows after Lenis has already cached a shorter scroll limit, the
  // bottom of the page becomes unreachable until something tells Lenis
  // to recompute — this is that: force a recompute the instant each
  // photo actually finishes loading, rather than trust the debounce to
  // always win the race.
  function handleImageLoad(index: number) {
    lenisRef.current?.resize();
    if (index === 0 && esMovil === true && !byTransition) revealWhenDecoded(imgRefs.current[0]);
  }

  // Fonts (EB Garamond) can also reflow text below the fold after first
  // paint, for the same reason — cheap enough to just always resize once
  // fonts are ready.
  useEffect(() => {
    document.fonts?.ready.then(() => lenisRef.current?.resize());
  }, [lenisRef]);

  return (
    <>
      {/* Without JS the reveal never runs: show photo 1 anyway. */}
      <noscript>
        <style>{'[data-photo-index="0"]{opacity:1!important}'}</style>
      </noscript>
      {photos.map((photo, index) => {
        const image = (
          <Image
            ref={(el) => {
              imgRefs.current[index] = el;
            }}
            src={photo.src}
            alt={enIdioma(photo.title)}
            width={photo.width}
            height={photo.height}
            className="h-auto w-auto max-h-[85vh] max-w-full"
            // Shared with the flight layer (spec 019), which preloads photo
            // 1 at exactly this size so this <img> finds it in the cache.
            sizes={ALBUM_PHOTO_SIZES}
            // Photo 1 is the only one on screen at arrival: fetch it first.
            // Not `preload` (Next 16's replacement for `priority`): its
            // <link rel="preload"> held photo 1 back ~2 s under next dev
            // (spec 013, T4). On a transition arrival photo 2 too: GL
            // waits for both textures (spec 019), and a lazy photo 2 below
            // the fold would never load.
            loading={index === 0 || (byTransition && index < TRANSITION_READY_NODES) ? "eager" : "lazy"}
            fetchPriority={index === 0 ? "high" : undefined}
            onLoad={() => handleImageLoad(index)}
            // MANDATORY FALLBACK, same rule as the landing: only hidden
            // once GLSurface confirms a working WebGL context. If that
            // never fires, this stays visible and the page renders
            // exactly as the plain CSS album page always has.
            style={{ visibility: hideImgs ? "hidden" : "visible" }}
          />
        );
        // Place outranks technical data: number/title/place share one
        // baseline row, capture data drops to its own line below as
        // the footnote. Caption always shows "City, Country" alone —
        // never degree/minute/second coordinates, exact or otherwise;
        // that level of precision is an atlas-hover thing only (see
        // Place's precision field), not a caption thing.
        const caption = (
          // Mobile (spec 023, globals.css `.album-pie*`): the same markup in
          // three lines — number and title; place; camera — the `·` hidden
          // and lines 2-3 under the title. The camera is written twice, each
          // form hidden in the other mode: `a — b — c` in caps on desktop,
          // `a · b · c` as is on mobile.
          <div data-album-pie="" className="album-pie flex flex-col gap-1">
            <div className="album-pie-fila flex flex-wrap items-baseline gap-2">
              <span data-pie="numero" className="album-pie-numero text-[14px] tabular-nums text-[#BBBBBB]">
                {String(photo.order).padStart(2, "0")}
              </span>
              <span data-pie="titulo" className="album-pie-titulo font-serif text-[20px] italic text-[#111111]">
                <Texto {...photo.title} />
              </span>
              <span className="album-pie-punto text-[14px] text-[#666666]" aria-hidden>
                ·
              </span>
              <span data-pie="lugar" className="album-pie-lugar text-[14px] text-[#666666]">
                {photo.place.city}, <Texto {...photo.place.country} />
              </span>
            </div>
            <span data-pie="camara" className="album-camara-escritorio text-[12px] uppercase tracking-[0.14em] text-[#A8A8A8]">
              {photo.capture.focalLength} — {photo.capture.aperture} — {photo.capture.iso}
            </span>
            <span data-pie="camara" className="album-camara-movil hidden">
              {photo.capture.focalLength} · {photo.capture.aperture} · {photo.capture.iso}
            </span>
          </div>
        );
        const sideNote =
          albumText?.placement.kind === "beside" &&
          albumText.placement.photoOrder === photo.order
            ? albumText
            : undefined;
        const interlude =
          albumText?.placement.kind === "between" &&
          albumText.placement.afterPhotoOrder === photo.order
            ? albumText
            : undefined;
        // Offset-right rows put the text in the left column. A long side
        // note sits a fixed 96px off the photo; a quote alone instead takes
        // the whole free side as its column and centres in it, so it reads
        // in the middle of the white space rather than against the photo.
        const right = index % 3 === 2;
        const quoteOnly = !sideNote;
        const gridCols = quoteOnly
          ? `md:w-full ${right ? "md:grid-cols-[1fr_auto]" : "md:grid-cols-[auto_1fr]"}`
          : "md:grid-cols-[auto_auto] md:gap-x-24";
        const photoCol = right ? "md:col-start-2" : "md:col-start-1";
        const textCol = quoteOnly
          ? `${right ? "md:col-start-1" : "md:col-start-2"} md:justify-self-center md:self-center`
          : `${right ? "md:col-start-1 md:justify-self-end" : "md:col-start-2"} md:self-start`;

        return (
          <Fragment key={photo.src}>
            {sideNote || photo.quote ? (
              // Row with side text (spec 010): a two-column grid from md
              // up, the photo and its caption in one column, the text in
              // the other, row 1 only — so it aligns against the <img>
              // itself, not image-plus-caption. Below md it all stacks,
              // the text after the caption.
              // Mobile (spec 022, `movil:`, iPad mini in portrait included):
              // the grid is `contents`, so photo, caption and text become
              // flex items of the row and the photo is placed and sized
              // exactly as in a row without text. The text goes under the
              // caption, at the row's left edge even in offset rows, 48 px
              // below it (the row's 16 px gap + 32 px).
              <div
                data-photo-index={index}
                className={`album-fila ${filaClass(index)} flex flex-col px-6 py-16 md:px-16 ${placementClass(index)}`}
                style={ratioVar(photo)}
              >
                <div className={`grid gap-y-4 ${gridCols} movil:contents`}>
                  <div className={`album-celda-foto md:row-start-1 ${photoCol} movil:max-w-full`}>{image}</div>
                  <div className={`album-celda-pie md:row-start-2 ${photoCol}`}>{caption}</div>
                  <div className={`album-nota flex flex-col gap-10 [overflow-anchor:none] md:row-start-1 ${textCol} movil:self-start`}>
                    {sideNote && <SideNote body={sideNote.body} />}
                    {photo.quote && <Quote text={photo.quote.text} />}
                  </div>
                </div>
              </div>
            ) : (
              // Photo 1 never carries text (src/data/photos.ts), so its row
              // is always this branch, and the row is its <img>'s direct
              // parent — caption included, so both arrive together.
              <div
                ref={index === 0 ? firstRowRef : undefined}
                data-photo-index={index}
                className={`album-fila ${filaClass(index)} flex flex-col gap-4 px-6 py-16 md:px-16 ${placementClass(index)}`}
                style={index === 0 ? { opacity: 0, ...ratioVar(photo) } : ratioVar(photo)}
              >
                {image}
                {caption}
              </div>
            )}
            {interlude && <Interlude body={interlude.body} />}
          </Fragment>
        );
      })}

      {/* Spec 019: not mounted at all during the flight, not just
          inactive. GLSurface decodes every photo as soon as it loads
          (createImageBitmap(<img>), on the main thread) whatever `active`
          says, and its setup effect creates the context and compiles the
          shaders: mounted, both landed in the first frames of the rise
          (50-100 ms frames in 8 of 12 flights). Mounted at landing, they
          fall on a still scene. Measured 2026-11-15, see tasks.md. */}
      {!flying && conGL && <GLSurface
        nodes={imgRefs}
        lenisRef={lenisRef}
        bendDepth={ALBUM_BEND_DEPTH}
        bendRadiusMultiplier={ALBUM_BEND_RADIUS_MULTIPLIER}
        onAvailabilityChange={handleAvailability}
        diagName="album"
        readyNodeCount={byTransition ? TRANSITION_READY_NODES : 1}
        onTexturesReady={onTexturesReady}
        active={!flying}
        className={`pointer-events-none fixed inset-0 z-0${canvasHidden ? " opacity-0" : ""}`}
      />}
    </>
  );
}
