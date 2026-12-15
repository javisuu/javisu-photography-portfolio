"use client";

// Spec 024: /albums under `movil:`, Javi's «Albumes A» vertical strip. It is
// the desktop carousel's model (src/motion/AlbumsCarousel.tsx) with the axes
// swapped (Javi's answer 4, 2026-11-28: «the same mechanism but vertical»):
// the same momentum, commit at half a step, springs, trail and grain panel,
// laid out top to bottom. The physics loop below is a copy of the desktop
// one (AlbumsCarousel.tsx, the rAF effect), rotated; the desktop one is not
// generalised to two axes so that it stays byte-for-byte as it was (CA2).
//
// Geometry, in the unit u = innerWidth / 390 (Javi's 390 px frame).
// Spec 028 (Javi, 2026-12-10, «el carrusel ocupa mucho espacio y es como muy
// negro»), which replaces spec 024's amendment 2 (full screen):
// - the open slide is H = 292.5u tall (every cover is 4:3 or 3:4, so a
//   landscape one is exactly 390u wide; a portrait one 219.4u, centred);
// - a band is S = 28u tall and 358u wide (16u from each edge), the gap 20u,
//   so one step is 48u;
// - the info block (title, place, counter) is a 74u strip right under the
//   open photo and moves with it: the open slide's footprint is H + 74u;
// - every band carries its album's name and number on the left;
// - at rest, the open slide plus its info block is centred in the screen;
// - THE TAPER (amendment 1, Javi 2026-12-11: «las silvers más pegadas a
//   las fotos tengan la anchura que tienen ahora pero las que hay detrás
//   tengan menos», no cylinder): computeFrame still lays the strip out flat
//   (the physics is untouched); each slide's centre then goes through
//   `taperPos`, flat up to the first band's centre at rest, beyond it every
//   step shrinking by TAPER_R, and its band (never the photo's opening
//   part, never its label) thins by the same factor. A band that doesn't
//   fit between the limits under the menu and above the bottom is never
//   cut: it fades out just before reaching them («las que quepan»,
//   answer 2).
//
// Only mounted on the mobile path (CarruselAlbumes.tsx), never on the server,
// so it may read `window` from its first render.

import Image from "next/image";
import EnlaceLocal from "@/i18n/EnlaceLocal";
import Texto from "@/i18n/Texto";
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Album, Photo } from "@/data/photos";
import { MOVIL_H_QUERY } from "@/lib/movil";
import { GRAIN_TEXTURE, PANEL_OPACITY } from "./carouselGeometry";
import {
  clamp,
  FAST_OPENNESS,
  FAST_OPENNESS_SPEED,
  FRICTION,
  MAX_DT_MS,
  mod,
  OPEN_SPEED,
  REFERENCE_FRAME_MS,
  SLOW_SPEED,
  SNAP_RELEASE_PX,
  SNAP_RESUME_PX,
  SNAP_SETTLE_PX,
  springStep,
  stepDistanceFactor,
  TRAIL_DECAY,
  TRAIL_FULL_SPEED,
  TRAIL_MAX_PX,
} from "./carouselPhysics";
import type { FirstPhoto } from "./albumTransition/store";

type AlbumWithCover = Omit<Album, "cover"> & { cover: Photo; firstPhoto: FirstPhoto };

// In units of u.
const OPEN_U = 292.5;
// The info block under the open photo: 74u, then the gap.
const INFO_U = 74;
const BAND_U = 28;
const GAP_U = 20;
const STEP_U = BAND_U + GAP_U;
// Side margin of the info block's text, and the bands' inset from each edge.
const SIDE_U = 16;
// Each band's name: from the band's left edge, and to its number.
const LABEL_LEFT_U = 12;
const LABEL_GAP_U = 12;
// Each step away beyond the first band keeps this much of the one before.
const TAPER_R = 0.7;
// The room kept clear above the strip for the menu icon (44 px at 9 px
// from the edge) and below it, in px.
const CLEAR_PX = 60;
const HIDDEN_BELOW_PX = 0.5;
const FIT_FADE_PX = 12;
// A band's name fades out as its band thins from this factor to the next.
const LABEL_FADE_FROM = 0.6;
const LABEL_FADE_TO = 0.4;
// Where the title starts under the photo (Javi's frame: glyphs ~18u down).
const INFO_TOP_U = 12;
// The desktop step (S + GAP in carouselGeometry.ts): every desktop constant
// in px per reference frame is scaled by STEP / DESKTOP_STEP, so the same
// gesture in proportion gives the same physics (plan, section 3).
const DESKTOP_STEP = 142;

const DRIFT_TARGET_PX_AT_MAX_DISTANCE = 14; // desktop px, scaled like the rest
const DRIFT_MAX_DISTANCE = 3;
const OPEN_EPSILON_PX = 0.5;
// Input. The wheel's is desktop's (AlbumsCarousel.tsx), scaled by k in the
// loop like every other desktop px. The drag's is not: desktop's 0.7 moves
// the strip ~8x as far as the pointer (0.7 * FRICTION / (1 - FRICTION)),
// which on a phone spins a dozen albums per swipe. This gain makes the
// velocity, at a steady drag, equal the finger's speed, so the strip follows
// the finger 1:1 while it's down; release keeps that velocity as momentum,
// with desktop's friction, commit and snap (T2, tuned with Javi if needed).
const WHEEL_SENSITIVITY = 0.045;
const DRAG_SENSITIVITY = (1 - FRICTION) / FRICTION;
const CLICK_DRAG_TOLERANCE_PX = 5;
// Reduced motion (plan, n_aa): no spring; the new open slide and the info
// block fade in over this.
const REDUCED_FADE_MS = 200;

type Geo = {
  // px per u
  u: number;
  vw: number;
  // The strip zone: its top within the root, and its height.
  zoneTop: number;
  zoneH: number;
};

function unitFor(): number {
  // Phone landscape: provisional until T5 (spec 024, answer 3), the same
  // strip scaled to the height of Javi's frame.
  if (window.matchMedia(MOVIL_H_QUERY).matches) return window.innerHeight / 844;
  return window.innerWidth / 390;
}

function firstGeo(): Geo {
  // The whole screen (amendment 2); measured again before the first paint.
  return { u: unitFor(), vw: window.innerWidth, zoneTop: 0, zoneH: window.innerHeight };
}

// The open slide's height, in u: OPEN_U, unless the screen is too short for
// the first band on each side to fit whole within the limits (iPad mini,
// Javi's answer 2026-12-12: «2», the open photo smaller); then just short
// enough that it does.
function openUFor(zoneH: number, u: number) {
  const fits = 2 * ((zoneH / 2 - CLEAR_PX - FIT_FADE_PX) / u - GAP_U - BAND_U) - INFO_U;
  return clamp(fits, BAND_U, OPEN_U);
}
function naturalWidth(cover: Pick<Photo, "width" | "height">, u: number, openU: number) {
  return openU * u * (cover.width / cover.height);
}

// The taper, in px: the strip's middle, where it starts (the first band's
// centre at rest, beyond the open slide's footprint), the step, -ln r, and
// the limits a band must stay within.
type Taper = { centre: number; start: number; step: number; ln: number; top: number; bottom: number };
function taperFor(zoneH: number, u: number): Taper {
  const start = ((openUFor(zoneH, u) + INFO_U) / 2 + GAP_U + BAND_U / 2) * u;
  return { centre: zoneH / 2, start, step: STEP_U * u, ln: -Math.log(TAPER_R), top: CLEAR_PX, bottom: zoneH - CLEAR_PX };
}
// How much a band keeps at a distance a from the middle (1 up to the start),
// and where it is seen: the integral of that, so it never jumps.
function taperScale(a: number, t: Taper) {
  return a <= t.start ? 1 : Math.exp((-t.ln * (a - t.start)) / t.step);
}
function taperPos(a: number, t: Taper) {
  return a <= t.start ? a : t.start + (t.step * (1 - taperScale(a, t))) / t.ln;
}
// A slide's photo frame, flat (from computeFrame, before the strip's offset)
// to what is seen: its top, its visible height (the band thinned, the
// opening part as it is), the taper factor and how much of it fits.
function projectFrame(f: { y: number; height: number }, offset: number, t: Taper) {
  const c = f.y - offset + f.height / 2;
  const d = c - t.centre;
  const a = Math.abs(d);
  const s = taperScale(a, t);
  const bandPx = t.step * (BAND_U / STEP_U);
  const height = Math.max(0, f.height - bandPx + bandPx * s);
  const seenC = t.centre + Math.sign(d) * taperPos(a, t);
  const y = seenC - height / 2;
  // Room left between its far edge and the limit: it fades out over the
  // last FIT_FADE_PX, so no band ever crosses a limit, not even faded.
  const room = Math.min(t.bottom - (y + height), y - t.top);
  const fit = height > 0 ? clamp(room / FIT_FADE_PX, 0, 1) : 0;
  return { y, height, s, fit };
}

function slotsPerSide(zoneH: number, u: number) {
  const t = taperFor(zoneH, u);
  // Steps beyond the start until a band falls past the limit (or is all but
  // gone, if the taper's end fits on screen).
  const room = (zoneH / 2 - CLEAR_PX - t.start) / t.step;
  const need = room * t.ln;
  const cap = Math.log(0.05) / Math.log(TAPER_R);
  const n = room <= 0 ? 0 : need >= 1 ? cap : Math.min(cap, -Math.log(1 - need) / t.ln);
  return Math.ceil(t.start / t.step + n) + 2;
}
function labelFade(s: number) {
  return clamp((s - LABEL_FADE_TO) / (LABEL_FADE_FROM - LABEL_FADE_TO), 0, 1);
}

// `height`: the photo frame's visible height; `y`: the top of the slide's
// footprint, which is the photo plus, as it opens, the info block's room.
type SlideFrame = { height: number; y: number; open: number };

// computeFrame of AlbumsCarousel.tsx, in y: every slide's centre is a
// function of the strip position and of how open each slide is, so a
// commit moves nothing. Every slide is OPEN_U tall when open, whatever its
// cover, so the extra height of a slide is the same for all of them.
function computeFrame(
  activeIdx: number,
  openness: Map<number, number>,
  lo: number,
  hi: number,
  zoneH: number,
  u: number
): Map<number, SlideFrame> {
  const band = BAND_U * u;
  const step = STEP_U * u;
  const openU = openUFor(zoneH, u);
  const extraOf = (absIndex: number) => ((openU + INFO_U) * u - band) * (openness.get(absIndex) ?? 0);
  let extraAbove = 0;
  let extraBelow = 0;
  for (const [absIndex] of openness) {
    if (absIndex < lo) extraAbove += extraOf(absIndex);
    else if (absIndex > hi) extraBelow += extraOf(absIndex);
  }
  const extras = new Array<number>(hi - lo + 1);
  for (let k = 0; k < extras.length; k++) {
    extras[k] = extraOf(lo + k);
    extraBelow += extras[k];
  }
  const result = new Map<number, SlideFrame>();
  for (let k = 0; k < extras.length; k++) {
    extraBelow -= extras[k];
    const centre = zoneH / 2 + (lo + k - activeIdx) * step + (extraAbove - extraBelow) / 2;
    const open = openness.get(lo + k) ?? 0;
    const height = band + (openU * u - band) * open;
    result.set(lo + k, { height, y: centre - (band + extras[k]) / 2, open });
    extraAbove += extras[k];
  }
  return result;
}

function driftPxFor(absIndex: number, activeIdx: number, frameHeight: number, u: number, openU: number) {
  const distance = clamp(absIndex - activeIdx, -DRIFT_MAX_DISTANCE, DRIFT_MAX_DISTANCE);
  const target = DRIFT_TARGET_PX_AT_MAX_DISTANCE * ((STEP_U * u) / DESKTOP_STEP);
  const raw = (distance / DRIFT_MAX_DISTANCE) * target;
  const maxSafe = Math.max(0, (openU * u - frameHeight) / 2);
  return clamp(raw, -maxSafe, maxSafe);
}

// The counter-scale of carouselGeometry.ts, in y: the frame is laid out at
// the open height and shown at `height` by scaleY from its top edge; its
// child carries the inverse, pinned to one edge, so the image paints at its
// real size, clipped to `height`. Forward (up the strip, the next album
// arriving from below) pins the bottom edge, backward the top.
//
// Amendment 1 (Javi, 2026-12-01): every band is as wide as the widest cover
// open (bandW, the landscape ones), so a portrait cover's band shows its
// photo scaled up to that width, and the frame narrows to the photo's own
// width as it opens, on the same spring as the height: its visible width
// follows its openness. The photo keeps its ratio at every frame (a uniform
// scale s = visible width / laid-out width); the counter-scale undoes only
// the frame's vertical squash, keeping s. Landscape covers have s = 1, so
// for them nothing changes.
function bandWidthFor(albums: AlbumWithCover[], u: number, vw: number, openU: number) {
  const widest = Math.max(...albums.map((a) => naturalWidth(a.cover, u, openU)));
  // 16u from each edge (spec 028): a landscape cover widens to 390u open.
  return Math.min(widest, vw - 2 * SIDE_U * u);
}
// From the openness, not the visible height: the taper thins a band, and
// that must not narrow it.
function visibleWidthFor(width: number, bandW: number, open: number) {
  return bandW + (width - bandW) * clamp(open, 0, 1);
}
// A slide's height is clamped at 0.01 px, so the counter-scale never
// divides by 0.
function frameTransformFor(cx: number, y: number, width: number, visW: number, height: number, openH: number) {
  return `translate(${cx - visW / 2}px, ${y}px) scale(${visW / width}, ${Math.max(height, 0.01) / openH})`;
}
function counterScaleFor(width: number, visW: number, height: number, openH: number) {
  return `scaleY(${((visW / width) * openH) / Math.max(height, 0.01)})`;
}
function pinnedOriginFor(travelDir: number) {
  return travelDir > 0 ? "0 100%" : "0 0";
}
function driftTransformFor(driftPx: number) {
  return `translateY(${driftPx}px)`;
}

type WrittenStyle = Partial<Record<"transform" | "counterScale" | "pinnedOrigin" | "drift" | "panel" | "visibility" | "opacity", string>>;

function writeIfChanged(
  el: HTMLElement,
  property: "transform" | "transformOrigin" | "opacity" | "visibility",
  value: string,
  written: WrittenStyle,
  key: keyof WrittenStyle = property as keyof WrittenStyle
) {
  if (written[key] === value) return;
  el.style[property] = value;
  written[key] = value;
}

type SlideProps = {
  absIndex: number;
  album: AlbumWithCover;
  isActive: boolean;
  priority: boolean;
  u: number;
  openU: number;
  vw: number;
  bandW: number;
  // First-paint geometry only; from then on the physics loop owns it.
  // `y`/`height`/`fit`: as seen through the taper; `open`: its openness.
  initial: { height: number; y: number; fit: number; open: number; dir: number; drift: number; onScreen: boolean };
  frameRefs: React.RefObject<Map<number, HTMLDivElement>>;
  counterRefs: React.RefObject<Map<number, HTMLDivElement>>;
  imageRefs: React.RefObject<Map<number, HTMLImageElement>>;
  panelRefs: React.RefObject<Map<number, HTMLDivElement>>;
  writtenRef: React.RefObject<Map<number, WrittenStyle>>;
};

function sameSlide(a: SlideProps, b: SlideProps) {
  return (
    a.absIndex === b.absIndex &&
    a.album === b.album &&
    a.isActive === b.isActive &&
    a.priority === b.priority &&
    a.u === b.u &&
    a.openU === b.openU &&
    a.vw === b.vw &&
    a.bandW === b.bandW
  );
}

const Lamina = memo(function Lamina({
  absIndex,
  album,
  isActive,
  priority,
  u,
  openU,
  vw,
  bandW,
  initial: initialProp,
  frameRefs,
  counterRefs,
  imageRefs,
  panelRefs,
  writtenRef,
}: SlideProps) {
  const [initial] = useState(initialProp);
  const openH = openU * u;
  const width = naturalWidth(album.cover, u, openU);
  const visW = visibleWidthFor(width, bandW, initial.open);
  return (
    <div
      ref={(el) => {
        writtenRef.current.delete(absIndex);
        if (el) frameRefs.current.set(absIndex, el);
        else frameRefs.current.delete(absIndex);
      }}
      data-tira-lamina={album.slug}
      data-tira-indice={absIndex}
      data-tira-abierta={isActive ? "" : undefined}
      className="absolute isolate block select-none overflow-hidden"
      style={{
        top: 0,
        left: 0,
        width,
        height: openH,
        maxWidth: "none",
        transformOrigin: "0 0",
        transform: frameTransformFor(vw / 2, initial.y, width, visW, initial.height, openH),
        visibility: initial.height > HIDDEN_BELOW_PX && initial.fit > 0 ? undefined : "hidden",
        opacity: initial.fit < 1 ? initial.fit.toFixed(3) : undefined,
      }}
    >
      <div
        ref={(el) => {
          if (el) counterRefs.current.set(absIndex, el);
          else counterRefs.current.delete(absIndex);
        }}
        className="absolute inset-0"
        style={{ transformOrigin: pinnedOriginFor(initial.dir), transform: counterScaleFor(width, visW, initial.height, openH) }}
      >
        <Image
          ref={(el) => {
            if (el) imageRefs.current.set(absIndex, el);
            else imageRefs.current.delete(absIndex);
          }}
          src={album.cover.src}
          alt={album.title}
          width={album.cover.width}
          height={album.cover.height}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height: openH,
            maxWidth: "none",
            objectFit: "cover",
            transform: driftTransformFor(initial.drift),
          }}
          sizes={`${Math.ceil(Math.max(width, bandW))}px`}
          draggable={false}
          priority={priority}
          loading={priority ? undefined : initial.onScreen ? "eager" : "lazy"}
        />
        {/* Grain panel, as on desktop, in Javi's frame's #111111. */}
        <div
          ref={(el) => {
            if (el) panelRefs.current.set(absIndex, el);
            else panelRefs.current.delete(absIndex);
          }}
          data-tira-panel=""
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: "#111111",
            backgroundImage: `url(${GRAIN_TEXTURE})`,
            opacity: isActive ? 0 : PANEL_OPACITY,
          }}
        />
      </div>
      {isActive && (
        // A pointer tap navigates from the strip's onPointerUp (the strip
        // captures the pointer, as on desktop); the link's own click only
        // serves the keyboard (detail 0).
        <EnlaceLocal
          href={`/album/${album.slug}`}
          className="absolute inset-0 block select-none"
          draggable={false}
          onClick={(e) => {
            if (e.detail !== 0) e.preventDefault();
          }}
        />
      )}
    </div>
  );
}, sameSlide);

export default function TiraAlbumesMovil({
  albums,
  slugInicial,
  alCambiarAlbum,
}: {
  albums: AlbumWithCover[];
  /** Spec 029: the album open in the other carousel when a tablet turns to
   * portrait (see CarruselAlbumes); null or absent opens on 0, as before. */
  slugInicial?: string | null;
  alCambiarAlbum?: (slug: string) => void;
}) {
  const [geo, setGeo] = useState<Geo>(firstGeo);
  const geoRef = useRef(geo);
  const [initialActiveIndex] = useState(() => {
    const i = slugInicial ? albums.findIndex((a) => a.slug === slugInicial) : -1;
    return i < 0 ? 0 : i;
  });
  const [activeIdx, setActiveIdx] = useState(initialActiveIndex);
  useEffect(() => {
    alCambiarAlbum?.(albums[mod(activeIdx, albums.length)].slug);
  }, [activeIdx, albums, alCambiarAlbum]);
  const [directionSnapshot, setDirectionSnapshot] = useState(1);

  const offsetPxRef = useRef(0);
  const velocityRef = useRef(0);
  const isFastRef = useRef(false);
  const wasFastRef = useRef(false);
  const snapIdxRef = useRef<number | null>(null);
  const snapDirRef = useRef(1);
  const snapVelocityRef = useRef(0);
  const snapFreeRef = useRef(0);
  const snapFreeMinRef = useRef(0);
  const activeIdxRef = useRef(activeIdx);
  const travelDirRef = useRef(1);
  const lastFrameTimeRef = useRef<number | null>(null);
  // Wheel input since the last frame, in desktop px of velocity (scaled by
  // k in the loop).
  const pendingInputRef = useRef(0);
  const pendingKeyStepsRef = useRef(0);
  const isDraggingRef = useRef(false);
  // Set when a finger lifts: the strip then snaps to an album once it's slow
  // (CA8: it rests centred after every touch, not wherever friction stops it).
  const releasedRef = useRef(false);
  const dragStartYRef = useRef(0);
  const dragCurrentYRef = useRef(0);
  const dragLastYRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const pendingNavHrefRef = useRef<string | null>(null);
  const reducedRef = useRef(false);
  const router = useRouter();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const infoRef = useRef<HTMLDivElement | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);
  const frameRefs = useRef(new Map<number, HTMLDivElement>());
  const counterRefs = useRef(new Map<number, HTMLDivElement>());
  const imageRefs = useRef(new Map<number, HTMLImageElement>());
  const panelRefs = useRef(new Map<number, HTMLDivElement>());
  const writtenRef = useRef(new Map<number, WrittenStyle>());
  const labelRefs = useRef(new Map<number, HTMLDivElement>());
  const opennessRef = useRef(new Map<number, number>());
  const opennessVelocityRef = useRef(new Map<number, number>());
  const imageAnchorDirRef = useRef(new Map<number, number>());
  const driftRef = useRef(new Map<number, number>());

  const sps = slotsPerSide(geo.zoneH, geo.u);
  const lo = activeIdx - sps;
  const hi = activeIdx + sps;
  const initialFrame = computeFrame(activeIdx, new Map([[activeIdx, 1]]), lo, hi, geo.zoneH, geo.u);
  const initialTaper = taperFor(geo.zoneH, geo.u);
  const activeAlbum = albums[mod(activeIdx, albums.length)];

  // The strip zone: the whole root, i.e. the whole screen (amendment 2).
  // Measured again on every resize, including the visual viewport's
  // (Safari's bars, M10).
  const measure = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const zoneTop = 0;
    const zoneH = root.getBoundingClientRect().height;
    const next: Geo = { u: unitFor(), vw: window.innerWidth, zoneTop, zoneH };
    const prev = geoRef.current;
    if (prev.u === next.u && prev.vw === next.vw && prev.zoneTop === next.zoneTop && prev.zoneH === next.zoneH) return;
    geoRef.current = next;
    setGeo(next);
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure, geo.u]);

  useEffect(() => {
    const vv = window.visualViewport;
    window.addEventListener("resize", measure);
    vv?.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      vv?.removeEventListener("resize", measure);
    };
  }, [measure]);

  // The physics loop: AlbumsCarousel.tsx's, in y, with every px-per-frame
  // constant scaled by k = STEP / DESKTOP_STEP. See the desktop file for the
  // comments on each step; only what differs is commented here.
  useEffect(() => {
    let rafId: number;

    function tick(now: number) {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(now - (lastFrameTimeRef.current ?? now), MAX_DT_MS);
      lastFrameTimeRef.current = now;
      const { u, vw, zoneH } = geoRef.current;
      const step = STEP_U * u;
      const band = BAND_U * u;
      const openU = openUFor(zoneH, u);
      const openH = openU * u;
      const k = step / DESKTOP_STEP;
      const openSpeed = OPEN_SPEED * k;
      const slowSpeed = SLOW_SPEED * k;

      // 1. Velocity.
      const frames = dt / REFERENCE_FRAME_MS;
      let input = pendingInputRef.current * k;
      pendingInputRef.current = 0;
      let dragInput = 0;
      if (isDraggingRef.current) {
        // Dragging up (negative dy) goes forward, to the album below.
        dragInput = -(dragCurrentYRef.current - dragLastYRef.current) * DRAG_SENSITIVITY;
        input += dragInput;
        dragLastYRef.current = dragCurrentYRef.current;
      }
      const reduced = reducedRef.current;
      const keySteps = pendingKeyStepsRef.current;
      pendingKeyStepsRef.current = 0;
      if (keySteps !== 0) {
        const dir = Math.sign(keySteps);
        if (snapIdxRef.current === null) {
          snapVelocityRef.current = (velocityRef.current * 1000) / REFERENCE_FRAME_MS;
          snapFreeRef.current = Math.max(0, velocityRef.current * dir);
          snapFreeMinRef.current = snapFreeRef.current;
        }
        snapIdxRef.current = (snapIdxRef.current ?? activeIdxRef.current) + keySteps;
        snapDirRef.current = dir;
        wasFastRef.current = false;
      }
      if (snapIdxRef.current !== null) {
        const dir = snapDirRef.current;
        snapFreeRef.current = (snapFreeRef.current + input * dir) * FRICTION ** frames;
        snapFreeMinRef.current = Math.min(snapFreeMinRef.current, snapFreeRef.current);
        if (dragInput !== 0 || input * dir < 0 || snapFreeRef.current > snapFreeMinRef.current + SNAP_RESUME_PX * k) {
          velocityRef.current = (snapVelocityRef.current * REFERENCE_FRAME_MS) / 1000;
          snapIdxRef.current = null;
        } else {
          input = 0;
        }
      }
      if (snapIdxRef.current === null) {
        velocityRef.current += input;
        velocityRef.current *= FRICTION ** frames;
        const speed = Math.abs(velocityRef.current);
        if (speed > openSpeed) {
          isFastRef.current = true;
          wasFastRef.current = true;
        } else if (speed < slowSpeed) isFastRef.current = false;
        if (!isFastRef.current && wasFastRef.current && !isDraggingRef.current) {
          const dir = Math.sign(velocityRef.current) || travelDirRef.current;
          const stopPx = offsetPxRef.current + (velocityRef.current * FRICTION) / (1 - FRICTION);
          const steps = clamp(Math.round((stopPx * dir) / step), 0, 1);
          snapIdxRef.current = activeIdxRef.current + dir * steps;
          snapDirRef.current = dir;
          snapVelocityRef.current = (velocityRef.current * 1000) / REFERENCE_FRAME_MS;
          snapFreeRef.current = velocityRef.current * dir;
          snapFreeMinRef.current = snapFreeRef.current;
          wasFastRef.current = false;
        }
        // After a touch, a slow strip also snaps, by the same rule: to the
        // album friction would stop nearest, at most one step on.
        if (snapIdxRef.current !== null) releasedRef.current = false;
        else if (releasedRef.current && !isDraggingRef.current && !isFastRef.current) {
          const dir = Math.sign(velocityRef.current) || Math.sign(offsetPxRef.current) || travelDirRef.current;
          const stopPx = offsetPxRef.current + (velocityRef.current * FRICTION) / (1 - FRICTION);
          const steps = clamp(Math.round((stopPx * dir) / step), 0, 1);
          snapIdxRef.current = activeIdxRef.current + dir * steps;
          snapDirRef.current = dir;
          snapVelocityRef.current = (velocityRef.current * 1000) / REFERENCE_FRAME_MS;
          snapFreeRef.current = Math.max(0, velocityRef.current * dir);
          snapFreeMinRef.current = snapFreeRef.current;
          releasedRef.current = false;
        }
      }

      // 2. Position.
      if (snapIdxRef.current !== null) {
        const snapTarget = (snapIdxRef.current - activeIdxRef.current) * step;
        let [offset, snapVelocity] = springStep(offsetPxRef.current, snapVelocityRef.current, snapTarget, dt);
        // Reduced motion: no spring, the strip lands at once.
        if (reduced || (Math.abs(offset - snapTarget) < SNAP_SETTLE_PX && Math.abs(snapVelocity) < 0.1)) {
          offset = snapTarget;
          snapVelocity = 0;
        }
        offsetPxRef.current = offset;
        snapVelocityRef.current = snapVelocity;
        velocityRef.current = (snapVelocity * REFERENCE_FRAME_MS) / 1000;
      } else {
        offsetPxRef.current += velocityRef.current * stepDistanceFactor(frames);
      }

      // 3. Commit at half a step.
      const prevActiveIdx = activeIdxRef.current;
      while (Math.abs(offsetPxRef.current) > step / 2) {
        const dir = Math.sign(offsetPxRef.current);
        travelDirRef.current = dir;
        activeIdxRef.current += dir;
        offsetPxRef.current -= dir * step;
      }
      if (
        snapIdxRef.current === activeIdxRef.current &&
        offsetPxRef.current === 0 &&
        snapVelocityRef.current === 0 &&
        Math.abs(snapFreeRef.current) < SNAP_RELEASE_PX * k
      ) {
        snapIdxRef.current = null;
      }
      if (activeIdxRef.current !== prevActiveIdx) {
        setActiveIdx(activeIdxRef.current);
        setDirectionSnapshot(travelDirRef.current);
        imageAnchorDirRef.current.set(prevActiveIdx, travelDirRef.current);
        imageAnchorDirRef.current.set(activeIdxRef.current, travelDirRef.current);
        if (reduced) {
          const fade = { duration: REDUCED_FADE_MS, easing: "linear" };
          frameRefs.current.get(activeIdxRef.current)?.animate({ opacity: [0, 1] }, fade);
          infoRef.current?.animate({ opacity: [0, 1] }, fade);
        }
      }

      // 4. Openness targets. Every slide has the same extra height when
      // open, so the trail's extra px map to openness over that.
      const spsNow = slotsPerSide(zoneH, u);
      const frameLo = activeIdxRef.current - spsNow;
      const frameHi = activeIdxRef.current + spsNow;
      const speedNow = Math.abs(velocityRef.current);
      // Reduced motion: no trail and no speed-driven fold.
      const trailSpeed = reduced ? 0 : clamp((speedNow - slowSpeed) / (TRAIL_FULL_SPEED * k - slowSpeed), 0, 1);
      const openFade = clamp((FAST_OPENNESS_SPEED * k - speedNow) / (FAST_OPENNESS_SPEED * k - slowSpeed), 0, 1);
      const activeTarget = reduced ? 1 : FAST_OPENNESS + (1 - FAST_OPENNESS) * openFade;
      for (let absIndex = frameLo; absIndex <= frameHi; absIndex++) {
        let target = absIndex === activeIdxRef.current ? activeTarget : 0;
        const behind = (activeIdxRef.current - absIndex) * travelDirRef.current;
        if (behind >= 1 && trailSpeed > 0) {
          const extraPx = TRAIL_MAX_PX * k * trailSpeed * TRAIL_DECAY ** (behind - 1);
          target = Math.min(1, extraPx / (openH - band));
        }
        const current = opennessRef.current.get(absIndex) ?? 0;
        const currentVelocity = opennessVelocityRef.current.get(absIndex) ?? 0;
        if (current !== target || currentVelocity !== 0) {
          // Reduced motion: the openness jumps (no spring).
          let [next, nextVelocity] = reduced ? [target, 0] : springStep(current, currentVelocity, target, dt);
          if (next < 0 || next > 1) {
            next = clamp(next, 0, 1);
            nextVelocity = 0;
          }
          if (Math.abs(next - target) < 1e-5 && Math.abs(nextVelocity) < 1e-3) {
            next = target;
            nextVelocity = 0;
          }
          opennessRef.current.set(absIndex, next);
          opennessVelocityRef.current.set(absIndex, nextVelocity);
        }
        if (!imageAnchorDirRef.current.has(absIndex)) {
          imageAnchorDirRef.current.set(absIndex, travelDirRef.current);
        }
      }
      for (const key of opennessRef.current.keys()) {
        const settled = opennessRef.current.get(key) === 0 && (opennessVelocityRef.current.get(key) ?? 0) === 0;
        if ((key < frameLo - 2 || key > frameHi + 2) && settled) {
          opennessRef.current.delete(key);
          opennessVelocityRef.current.delete(key);
        }
      }
      for (const key of imageAnchorDirRef.current.keys()) {
        if (key < frameLo - 2 || key > frameHi + 2) imageAnchorDirRef.current.delete(key);
      }
      for (const key of driftRef.current.keys()) {
        if (key < frameLo - 2 || key > frameHi + 2) driftRef.current.delete(key);
      }

      // 5. Write. Spec 028: the row no longer carries -offsetPx; every
      // slide is written where the taper shows it (projectFrame folds the
      // offset in), since the taper is a function of the screen position.
      const travelDir = travelDirRef.current;
      const offset = offsetPxRef.current;
      const taper = taperFor(zoneH, u);
      const bandW = bandWidthFor(albums, u, vw, openU);
      const frame = computeFrame(activeIdxRef.current, opennessRef.current, frameLo, frameHi, zoneH, u);
      // The info block hangs under the active slide's photo as seen, and
      // fades with how open it is; slides paint over it while it is short
      // of room (it sits before them in the DOM).
      const activeFrame = frame.get(activeIdxRef.current);
      const infoEl = infoRef.current;
      if (infoEl && activeFrame) {
        const seen = projectFrame(activeFrame, offset, taper);
        const infoTransform = `translateY(${seen.y + seen.height}px)`;
        if (infoEl.style.transform !== infoTransform) infoEl.style.transform = infoTransform;
        const infoOpacity = (activeFrame.open ** 2).toFixed(3);
        if (infoEl.style.opacity !== infoOpacity) infoEl.style.opacity = infoOpacity;
      }
      frame.forEach((flatFrame, absIndex) => {
        const { open } = flatFrame;
        const { y, height, s, fit } = projectFrame(flatFrame, offset, taper);
        const shown = height > HIDDEN_BELOW_PX && fit > 0;
        // Each band's name and number, centred on its band, never squashed:
        // it fades as the band thins, and as it opens (the open slide's
        // title is in the info block).
        const labelEl = labelRefs.current.get(absIndex);
        if (labelEl) {
          const labelTransform = `translateY(${y + height / 2 - band / 2}px)`;
          if (labelEl.style.transform !== labelTransform) labelEl.style.transform = labelTransform;
          const labelOpacity = (shown ? fit * labelFade(s) * clamp(1 - 3 * open, 0, 1) : 0).toFixed(3);
          if (labelEl.style.opacity !== labelOpacity) labelEl.style.opacity = labelOpacity;
        }
        let written = writtenRef.current.get(absIndex);
        if (!written) {
          written = {};
          writtenRef.current.set(absIndex, written);
        }
        const width = naturalWidth(albums[mod(absIndex, albums.length)].cover, u, openU);
        const frameEl = frameRefs.current.get(absIndex);
        const visW = visibleWidthFor(width, bandW, open);
        if (frameEl) {
          writeIfChanged(frameEl, "transform", frameTransformFor(vw / 2, y, width, visW, height, openH), written);
          writeIfChanged(frameEl, "visibility", shown ? "visible" : "hidden", written);
          writeIfChanged(frameEl, "opacity", fit < 1 ? fit.toFixed(3) : "", written);
        }
        const counterEl = counterRefs.current.get(absIndex);
        if (counterEl) {
          writeIfChanged(counterEl, "transform", counterScaleFor(width, visW, height, openH), written, "counterScale");
          const anchorDir = imageAnchorDirRef.current.get(absIndex) ?? travelDir;
          writeIfChanged(counterEl, "transformOrigin", pinnedOriginFor(anchorDir), written, "pinnedOrigin");
        }
        const imageEl = imageRefs.current.get(absIndex);
        if (imageEl) {
          const targetHeight = absIndex === activeIdxRef.current ? openH : band;
          // The drift follows the flat frame: the taper is a view.
          const folding =
            Math.abs(absIndex - activeIdxRef.current) <= 1 && Math.abs(flatFrame.height - targetHeight) > OPEN_EPSILON_PX;
          if (folding || !driftRef.current.has(absIndex)) {
            driftRef.current.set(absIndex, driftPxFor(absIndex, activeIdxRef.current, flatFrame.height, u, openU));
          }
          writeIfChanged(imageEl, "transform", driftTransformFor(driftRef.current.get(absIndex)!), written, "drift");
        }
        const panelEl = panelRefs.current.get(absIndex);
        if (panelEl) {
          const openness = opennessRef.current.get(absIndex) ?? 0;
          writeIfChanged(panelEl, "opacity", (PANEL_OPACITY * (1 - openness)).toFixed(3), written, "panel");
        }
      });
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [albums]);

  // Keyboard, as on desktop: a key snaps to the next album. The next album
  // is the one below, so ArrowDown goes forward.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowDown") pendingKeyStepsRef.current += 1;
      else if (e.key === "ArrowUp") pendingKeyStepsRef.current -= 1;
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedRef.current = mq.matches;
    const onChange = () => {
      reducedRef.current = mq.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Wheel, in y (deltaY only): a real { passive: false } listener, as on
  // desktop, so nothing scrolls under it.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      pendingInputRef.current += e.deltaY * WHEEL_SENSITIVITY;
    }
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, []);

  // Drag in y, as desktop's in x (AlbumsCarousel.tsx onPointerDown/Up): the
  // finger feeds velocity, releasing keeps it as momentum, and a press that
  // stays under the tolerance on the open slide is a tap on its link.
  function onPointerDown(e: React.PointerEvent) {
    dragStartYRef.current = e.clientY;
    dragCurrentYRef.current = e.clientY;
    dragLastYRef.current = e.clientY;
    dragDistanceRef.current = 0;
    isDraggingRef.current = true;
    releasedRef.current = false;
    pendingNavHrefRef.current = (e.target as HTMLElement).closest("a")?.getAttribute("href") ?? null;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!isDraggingRef.current) return;
    dragCurrentYRef.current = e.clientY;
    dragDistanceRef.current = Math.max(dragDistanceRef.current, Math.abs(e.clientY - dragStartYRef.current));
  }

  function onPointerUp() {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    releasedRef.current = true;
    if (pendingNavHrefRef.current && dragDistanceRef.current <= CLICK_DRAG_TOLERANCE_PX) {
      router.push(pendingNavHrefRef.current);
    }
    pendingNavHrefRef.current = null;
  }

  // A read-only probe for the diagnostic (scripts/lib/carruselMovil.mjs),
  // like window.__atlas (spec 016).
  useEffect(() => {
    const w = window as unknown as { __tira?: unknown };
    w.__tira = {
      get estado() {
        const zone = zoneRef.current?.getBoundingClientRect();
        const { u, zoneH } = geoRef.current;
        return {
          u,
          activo: activeIdxRef.current,
          slug: albums[mod(activeIdxRef.current, albums.length)].slug,
          offsetPx: offsetPxRef.current,
          velocidad: velocityRef.current,
          encajando: snapIdxRef.current !== null,
          apertura: Object.fromEntries(opennessRef.current),
          zona: zone ? { top: zone.top, bottom: zone.top + zoneH, height: zoneH } : null,
          // Spec 028, amendment 1: the taper, in px within the zone.
          estrechamiento: (() => {
            const t = taperFor(zoneH, u);
            return { centro: t.centre, inicio: t.start, paso: t.step, ratio: TAPER_R, limites: [t.top, t.bottom], abierta: openUFor(zoneH, u) };
          })(),
        };
      },
    };
    return () => {
      delete w.__tira;
    };
  }, [albums]);

  const { u, vw, zoneTop, zoneH } = geo;
  const openU = openUFor(zoneH, u);
  const activeInit = projectFrame(initialFrame.get(activeIdx)!, 0, initialTaper);
  const bandLeft = (vw - bandWidthFor(albums, u, vw, openU)) / 2;
  const slideIndices = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

  return (
    <div ref={rootRef} data-tira="" className="relative flex h-full w-full flex-col overflow-hidden">
      {/* touch-action: none, since the page has no native scroll (CA7). */}
      <div
        ref={zoneRef}
        className="relative min-h-0 flex-1"
        style={{ marginTop: zoneTop, touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="absolute inset-0 overflow-hidden">
          <div ref={rowRef} className="absolute inset-x-0 top-0" style={{ height: zoneH }}>
            {/* The info block: under the open photo, moving
                with it; only its text changes with the album. Before the
                slides in the DOM, so they paint over it. */}
            <div
              ref={infoRef}
              data-tira-info=""
              className="absolute left-0 top-0 flex w-full items-start justify-between"
              style={{
                height: INFO_U * u,
                paddingLeft: SIDE_U * u,
                paddingRight: SIDE_U * u,
                paddingTop: INFO_TOP_U * u,
                transform: `translateY(${activeInit.y + activeInit.height}px)`,
              }}
            >
              <div className="flex flex-col gap-[6px]">
                <p data-tira-titulo="" className="font-serif text-[30px] font-medium leading-[34px] text-[#111]">
                  {activeAlbum.title}
                </p>
                <p data-tira-lugar="" className="text-[12px] uppercase tracking-[0.18em] text-[#888]">
                  <Texto {...activeAlbum.location} /> — {activeAlbum.year}
                </p>
              </div>
              <span data-tira-contador="" className="pt-[10px] text-[14px] tabular-nums text-[#666]">
                {String(mod(activeIdx, albums.length) + 1).padStart(2, "0")} / {String(albums.length).padStart(2, "0")}
              </span>
            </div>
            {slideIndices.map((absIndex) => {
              const album = albums[mod(absIndex, albums.length)];
              const flatInit = initialFrame.get(absIndex)!;
              const init = projectFrame(flatInit, 0, initialTaper);
              return (
                <Lamina
                  key={absIndex}
                  absIndex={absIndex}
                  album={album}
                  isActive={absIndex === activeIdx}
                  priority={absIndex === initialActiveIndex}
                  u={u}
                  openU={openU}
                  bandW={bandWidthFor(albums, u, vw, openU)}
                  vw={vw}
                  initial={{
                    height: init.height,
                    y: init.y,
                    fit: init.fit,
                    open: flatInit.open,
                    dir: directionSnapshot,
                    drift: driftPxFor(absIndex, activeIdx, flatInit.height, u, openU),
                    onScreen: init.height > HIDDEN_BELOW_PX && init.fit > 0 && init.y + init.height > 0 && init.y < zoneH,
                  }}
                  frameRefs={frameRefs}
                  counterRefs={counterRefs}
                  imageRefs={imageRefs}
                  panelRefs={panelRefs}
                  writtenRef={writtenRef}
                />
              );
            })}
            {/* Each band's name and number, on the left (spec 028), after
                the slides so they paint on the bands. Placed by the loop. */}
            {slideIndices.map((absIndex) => {
              const album = albums[mod(absIndex, albums.length)];
              const flatInit = initialFrame.get(absIndex)!;
              const init = projectFrame(flatInit, 0, initialTaper);
              return (
                <div
                  key={`nombre-${absIndex}`}
                  ref={(el) => {
                    if (el) labelRefs.current.set(absIndex, el);
                    else labelRefs.current.delete(absIndex);
                  }}
                  data-tira-nombre={album.slug}
                  aria-hidden
                  className="pointer-events-none absolute left-0 top-0 flex w-full items-center justify-start"
                  style={{
                    height: BAND_U * u,
                    paddingLeft: bandLeft + LABEL_LEFT_U * u,
                    gap: LABEL_GAP_U * u,
                    transform: `translateY(${init.y + init.height / 2 - (BAND_U * u) / 2}px)`,
                    opacity:
                      init.height > HIDDEN_BELOW_PX && init.fit > 0
                        ? init.fit * labelFade(init.s) * clamp(1 - 3 * flatInit.open, 0, 1)
                        : 0,
                  }}
                >
                  <span className="text-[12px] font-medium uppercase tracking-[0.18em] text-white">{album.title}</span>
                  <span className="text-[12px] tabular-nums text-[#888]">{String(mod(absIndex, albums.length) + 1).padStart(2, "0")}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
