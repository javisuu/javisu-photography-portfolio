"use client";

// The atlas's viewer on mobile (spec 027): Javi's «Atlas A · Hoja inferior»
// (docs/referencias/movil/Atlas-A.dc.html). Atlas.tsx mounts it instead of
// AtlasViewer when useModoAtlas() says so; desktop and the iPad in landscape
// keep AtlasViewer, untouched. Declarative, like AtlasViewer: Atlas.tsx owns
// which photo shows and flies the globe; this only renders.
//
// - `hoja` (portrait): fixed to the bottom, full width, HOJA_ALTO of the
//   visible height (the frame: 472 of 844, its top at 44 %), so at least a
//   third of the screen stays globe (CA5).
// - `hoja-h` (phone landscape, Javi's answer 4): fixed to the right, full
//   height, HOJA_H_ANCHO of the width; its header leaves room for the menu's
//   `+` (src/components/movil/MenuMovil.tsx, CAJA_MENU).
// - Handle, `Close` and the counter; the photo whole (never cropped, as in
//   AtlasViewer: natural ratio inside the free box); title, place and the
//   album link; the strip of 36 px thumbnails, the current one outlined.
//   No ‹ › (Javi's answer 2: the photo is swiped). Coordinates (exact
//   photos only, CLAUDE.md `place`) and the camera line, in one small line
//   under the place, only if they fit without shrinking the photo (CA15).
// - The OpenStreetMap credit (ODbL, required) rides on the sheet's outer
//   edge while it is open, over the globe, as in the frame.
// - Motion (globals.css, `.atlas-hoja`): in 380 ms, out in 260 ms before
//   onClose; a fade under reduced motion. Gestures: swipe the photo
//   sideways to change photo (40 px); drag the sheet down (portrait) or
//   right from anywhere but the photo (landscape) a quarter of its size, or
//   flick it, to close. The axis locks after 10 px; the strip keeps its
//   native scroll.

import Image from "next/image";
import EnlaceLocal from "@/i18n/EnlaceLocal";
import { useEnIdioma, useT } from "@/i18n/hooks";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import type { AtlasMark } from "@/motion/Atlas";
import { toDMS } from "@/components/AtlasViewer";

/** Share of the visible height the portrait sheet takes (Atlas.tsx centres
 *  the globe in what is left above it). */
export const HOJA_ALTO = 0.56;
/** Share of the width the landscape sheet takes; the globe keeps the rest. */
export const HOJA_H_ANCHO = 0.5;

const MINIATURA_ALTO = 36;
const MINIATURA_HUECO = 6;
const LUGAR_HUECO = 16; // between places, as AtlasViewer's wider gap
const META_ALTO = 18; // the small line: 16 px line box + 2 px above

// Gestures (spec 027, T7). The sheet is a sibling of the globe's container,
// not its child, so none of these pointers reach the globe's handlers.
const BLOQUEO_PX = 10; // direction lock: the axis is decided after 10 px
const UMBRAL_FOTO_PX = 40; // a horizontal swipe on the photo changes photo
const UMBRAL_CIERRE = 0.25; // dragging a quarter of the sheet closes it…
const CIERRE_RAPIDO_PX_MS = 0.5; // …or a flick faster than this (and > 40 px)
const SALIDA_MS = 260;
const VUELTA_MS = 200;
const ENTRADA_FOTO_PX = 24; // the new photo comes in from this far aside

const pad2 = (n: number) => String(n).padStart(2, "0");
const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Gesto = { id: number; x0: number; y0: number; t0: number; zona: "foto" | "hoja"; eje: "x" | "y" | null };

export default function AtlasHoja({
  modo,
  marks,
  index,
  onIndex,
  onClose,
  credito,
}: {
  modo: "hoja" | "hoja-h";
  marks: AtlasMark[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  credito: ReactNode;
}) {
  const tr = useT();
  const enIdioma = useEnIdioma();
  const mark = marks[index];
  const many = marks.length > 1;
  const horizontal = modo === "hoja-h";
  const tiraRef = useRef<HTMLDivElement>(null);
  const cajaFotoRef = useRef<HTMLDivElement>(null);
  const hojaRef = useRef<HTMLElement>(null);
  const gestoRef = useRef<Gesto | null>(null);
  const cerrandoRef = useRef(false);
  // Which side the photo was left towards (1: to the next, -1: back); 0
  // until the first change, so the photo doesn't animate as the sheet opens.
  const [sentido, setSentido] = useState(0);

  // Keep the current thumbnail centred in the strip, as AtlasViewer does.
  const centradaRef = useRef(false);
  useEffect(() => {
    const tira = tiraRef.current;
    const actual = tira?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!tira || !actual) return;
    const left = actual.offsetLeft - (tira.clientWidth - actual.offsetWidth) / 2;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    tira.scrollTo({ left, behavior: reduce || !centradaRef.current ? "auto" : "smooth" });
    centradaRef.current = true;
  }, [index]);

  function irA(i: number, s: number) {
    setSentido(s);
    onIndex(i);
  }
  const siguiente = () => irA((index + 1) % marks.length, 1);
  const anterior = () => irA((index - 1 + marks.length) % marks.length, -1);

  // The way out: the sheet leaves the way it came (or fades, reduced
  // motion), from wherever a drag left it, and only then closes.
  function cerrar() {
    const hoja = hojaRef.current;
    if (cerrandoRef.current) return;
    cerrandoRef.current = true;
    if (!hoja) return onClose();
    const fuera = horizontal ? "translateX(100%)" : "translateY(100%)";
    const salida = reducido()
      ? hoja.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SALIDA_MS / 2, easing: "ease-in", fill: "forwards" })
      : hoja.animate([{ transform: hoja.style.transform || "none" }, { transform: fuera }], {
          duration: SALIDA_MS,
          easing: "cubic-bezier(0.4, 0, 1, 1)",
          fill: "forwards",
        });
    salida.finished.then(onClose, onClose);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") cerrar();
      else if (many && e.key === "ArrowRight") siguiente();
      else if (many && e.key === "ArrowLeft") anterior();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // How far a drag pulls the sheet towards closing, or null if this drag
  // doesn't close: down anywhere but the strip (portrait); right from the
  // handle, header or text, never the photo, which changes photo (landscape).
  function tiron(g: Gesto, dx: number, dy: number): number | null {
    if (!horizontal && g.eje === "y") return Math.max(0, dy);
    if (horizontal && g.eje === "x" && g.zona === "hoja") return Math.max(0, dx);
    return null;
  }

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (cerrandoRef.current || gestoRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t.closest(".atlas-strip")) return; // the strip keeps its own scroll
    const zona = t.closest("[data-atlas-viewer-photo]") ? "foto" : "hoja";
    gestoRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), zona, eje: null };
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const g = gestoRef.current;
    const hoja = hojaRef.current;
    if (!g || g.id !== e.pointerId || !hoja) return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    if (!g.eje) {
      if (Math.hypot(dx, dy) < BLOQUEO_PX) return;
      g.eje = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      hoja.setPointerCapture(e.pointerId);
    }
    const d = tiron(g, dx, dy);
    if (d !== null) hoja.style.transform = horizontal ? `translateX(${d}px)` : `translateY(${d}px)`;
  }

  function soltar(e: PointerEvent<HTMLElement>, cancelado: boolean) {
    const g = gestoRef.current;
    const hoja = hojaRef.current;
    if (!g || g.id !== e.pointerId) return;
    gestoRef.current = null;
    if (!g.eje || !hoja) return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    const d = tiron(g, dx, dy);
    if (d !== null) {
      const tam = horizontal ? hoja.offsetWidth : hoja.offsetHeight;
      const rapido = d > UMBRAL_FOTO_PX && d / Math.max(1, performance.now() - g.t0) > CIERRE_RAPIDO_PX_MS;
      if (!cancelado && (d > tam * UMBRAL_CIERRE || rapido)) return cerrar();
      // Not far enough: back into place.
      const desde = hoja.style.transform;
      hoja.style.transform = "";
      if (desde && !reducido()) hoja.animate([{ transform: desde }, { transform: "none" }], { duration: VUELTA_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      return;
    }
    if (!cancelado && many && g.zona === "foto" && g.eje === "x" && Math.abs(dx) >= UMBRAL_FOTO_PX) {
      if (dx < 0) siguiente();
      else anterior();
    }
  }

  // CA15: the coordinates/camera line only shows if the photo, limited by
  // the box's width, leaves META_ALTO free below it — so showing it never
  // shrinks the photo. Measured from the box as it would be WITHOUT the
  // line (its height plus the line's, while the line is showing).
  const [conMeta, setConMeta] = useState(false);
  const conMetaRef = useRef(conMeta);
  useLayoutEffect(() => {
    conMetaRef.current = conMeta;
  }, [conMeta]);
  useLayoutEffect(() => {
    const caja = cajaFotoRef.current;
    if (!caja || !mark) return;
    const medir = () => {
      const w = caja.clientWidth;
      const hSin = caja.clientHeight + (conMetaRef.current ? META_ALTO : 0);
      const altoFoto = Math.min(hSin, (w * mark.height) / mark.width);
      setConMeta(altoFoto + META_ALTO <= hSin);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(caja);
    return () => ro.disconnect();
  }, [mark]);

  if (!mark) return null;

  const meta = [
    mark.precision === "exact" ? `${toDMS(mark.lat, "N", "S")} ${toDMS(mark.lng, "E", "W")}` : null,
    `${mark.capture.focalLength} — ${mark.capture.aperture} — ${mark.capture.iso}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      ref={hojaRef}
      data-atlas-viewer
      data-atlas-hoja={horizontal ? "h" : "v"}
      aria-label={tr("ariaVisor")}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => soltar(e, false)}
      onPointerCancel={(e) => soltar(e, true)}
      className={
        horizontal
          ? "atlas-hoja fixed right-0 top-0 z-30 flex h-dvh touch-none flex-col border-l border-[#E4E4E4] bg-[#FAFAFA] pl-6"
          : "atlas-hoja fixed inset-x-0 bottom-0 z-30 flex touch-none flex-col border-t border-[#E4E4E4] bg-[#FAFAFA]"
      }
      style={horizontal ? { width: `${HOJA_H_ANCHO * 100}vw` } : { height: `${HOJA_ALTO * 100}dvh` }}
    >
      {/* The credit, outside the sheet's box: just above it (portrait) or
          just left of its bottom (landscape), over the globe. */}
      <span
        data-atlas-osm
        className={`pointer-events-auto absolute whitespace-nowrap text-[11px] leading-4 text-[#A8A8A8] ${
          horizontal ? "bottom-3 right-full mr-4" : "-top-6 right-4"
        }`}
      >
        {credito}
      </span>

      <span
        data-atlas-hoja-asa
        aria-hidden
        className={
          horizontal
            ? "absolute left-2 top-1/2 h-9 w-1 -translate-y-1/2 rounded-sm bg-[#CCCCCC]"
            : "absolute left-1/2 top-2 h-1 w-9 -translate-x-1/2 rounded-sm bg-[#CCCCCC]"
        }
      />

      {/* Header: Close (a 44 px target) and the counter. In landscape the
          right end leaves the menu's `+` its box (9 + 44 + 34 px). */}
      <div className={`flex shrink-0 items-center justify-between ${horizontal ? "pr-[87px] pt-2" : "pl-[9px] pr-4 pt-4"}`}>
        <button
          type="button"
          data-atlas-hoja-cerrar
          onClick={cerrar}
          className="flex min-h-11 items-center px-[7px] text-[12px] uppercase tracking-[0.18em] text-[#666] hover:text-[#111]"
        >
          {tr("cerrar")}
        </button>
        <span data-atlas-hoja-contador className="text-[14px] tabular-nums text-[#666]">
          {many ? `${pad2(index + 1)} / ${pad2(marks.length)}` : ""}
        </span>
      </div>

      <div ref={cajaFotoRef} className={`min-h-0 flex-1 ${horizontal ? "mt-1 pr-4" : "mt-2 px-4"}`}>
        <div
          key={mark.src}
          data-atlas-viewer-photo
          data-src={mark.src}
          className={`flex h-full w-full items-center justify-center ${sentido ? "atlas-hoja-foto" : ""}`}
          style={{ "--atlas-dx": `${sentido * ENTRADA_FOTO_PX}px` } as CSSProperties}
        >
          <Image
            draggable={false}
            src={mark.src}
            alt={enIdioma(mark.title)}
            width={mark.width}
            height={mark.height}
            sizes={horizontal ? `${Math.round(HOJA_H_ANCHO * 100)}vw` : "100vw"}
            style={{ width: "auto", height: "auto", maxWidth: "100%", maxHeight: "100%" }}
          />
        </div>
      </div>

      <div className={`flex shrink-0 items-end justify-between gap-4 ${horizontal ? "mt-2 pr-4" : "mt-2.5 px-4"}`}>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-serif text-[20px] italic leading-6 text-[#111111]">{enIdioma(mark.title)}</span>
          <span className="text-[12px] uppercase tracking-[0.18em] text-[#666]">
            {mark.city} · {enIdioma(mark.country)}
          </span>
          {conMeta && (
            <span data-atlas-hoja-meta className="mt-0.5 truncate text-[11px] leading-4 text-[#A8A8A8]">
              {meta}
            </span>
          )}
        </div>
        <EnlaceLocal
          data-atlas-hoja-album
          href={`/album/${mark.album}#photo-${mark.albumPhotoIndex}`}
          className="flex min-h-11 shrink-0 items-center text-[12px] uppercase tracking-[0.18em] text-[#666] hover:text-[#111]"
        >
          {mark.albumTitle} →
        </EnlaceLocal>
      </div>

      {many && (
        <div
          ref={tiraRef}
          className={`atlas-strip flex shrink-0 items-center overflow-x-auto [touch-action:pan-x] ${
            horizontal ? "mb-3 mt-2 py-1 pr-4" : "mb-6 mt-3 px-4 py-1"
          }`}
        >
          {marks.map((m, i) => (
            <button
              key={m.src}
              type="button"
              data-atlas-viewer-thumb
              onClick={() => irA(i, Math.sign(i - index))}
              aria-label={enIdioma(m.title)}
              aria-current={i === index ? "true" : undefined}
              className="block shrink-0"
              style={{
                marginLeft: i === 0 ? 0 : m.stop !== marks[i - 1].stop ? LUGAR_HUECO : MINIATURA_HUECO,
                width: (MINIATURA_ALTO * m.width) / m.height,
                height: MINIATURA_ALTO,
                outline: i === index ? "1px solid #111111" : undefined,
                outlineOffset: i === index ? 2 : undefined,
              }}
            >
              <Image
                src={m.src}
                alt=""
                width={m.width}
                height={m.height}
                sizes={`${Math.ceil((MINIATURA_ALTO * m.width) / m.height)}px`}
                className="block h-full w-full"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
