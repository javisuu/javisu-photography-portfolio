"use client";

import { useEffect, useRef, useState } from "react";
import { publicarAlbum } from "@/components/movil/estadoAlbum";
import { useT } from "@/i18n/hooks";

// Tracks which photo row is nearest the viewport's vertical center via
// IntersectionObserver (rows are marked with data-photo-index by the album
// page) and exposes it as a plain "NN / total" counter with prev/next
// chevrons — no per-digit animation yet, that's the rolling-digit motion
// pass (see CLAUDE.md build order). Deliberately native scrollIntoView
// rather than Lenis/GSAP: this page has no smooth-scroll wiring yet
// (that's the separate "tube-roll scroll elsewhere on the site" item).
export default function AlbumPhotoNav({ total }: { total: number }) {
  const tr = useT();
  const [current, setCurrent] = useState(0);
  // Persists each row's latest known intersecting state across callback
  // batches. A single IntersectionObserver callback only reports rows
  // whose ratio just crossed a threshold, not every row currently
  // intersecting — during a fast scroll several rows can cross a
  // threshold in the same batch while an already-intersecting row (the
  // one actually nearest center) reports nothing this time, so picking
  // the closest from `entries` alone was occasionally picking the wrong
  // row. Tracking full state here and recomputing "closest" over all of
  // it, every batch, fixes that regardless of scroll speed.
  const intersectingRef = useRef(new Map<Element, boolean>());

  useEffect(() => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-photo-index]"));
    if (rows.length === 0) return;

    const intersecting = intersectingRef.current;
    intersecting.clear();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          intersecting.set(entry.target, entry.isIntersecting);
        }

        const centerY = window.innerHeight / 2;
        let closest: HTMLElement | null = null;
        let closestDistance = Infinity;
        for (const [target, isIntersecting] of intersecting) {
          if (!isIntersecting) continue;
          const rect = target.getBoundingClientRect();
          const distance = Math.abs(rect.top + rect.height / 2 - centerY);
          if (distance < closestDistance) {
            closestDistance = distance;
            closest = target as HTMLElement;
          }
        }
        // If nothing is currently intersecting (every row scrolled past
        // between checks), keep the last known value rather than glitch.
        if (closest) setCurrent(Number(closest.dataset.photoIndex));
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] }
    );
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [total]);

  function goTo(index: number) {
    const wrapped = ((index % total) + total) % total;
    const target = document.querySelector<HTMLElement>(`[data-photo-index="${wrapped}"]`);
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
  }

  // Spec 020: the mobile album bar (BarraMovil, in the root layout) shows
  // this same counter and arrows; on mobile this component is
  // `display: none` but still mounted, and publishes its state for the bar.
  useEffect(() => {
    publicarAlbum({ actual: current, total, irA: goTo });
    // goTo only closes over `total`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, total]);
  useEffect(() => () => publicarAlbum(null), []);

  // Deep-link support for the atlas: clicking a mark there navigates to
  // /album/[slug]#photo-N, and this is what actually lands on that photo.
  // Waits for the window 'load' event (same reasoning as the Lenis-resize
  // fix elsewhere on this page: row heights depend on decoded images, so
  // scrolling before they've all loaded can land on a position that then
  // shifts under it). Runs once — a hash that's already been consumed
  // shouldn't re-trigger a scroll on later re-renders.
  useEffect(() => {
    const match = window.location.hash.match(/^#photo-(\d+)$/);
    if (!match) return;
    const index = Number(match[1]);
    if (document.readyState === "complete") {
      goTo(index);
      return;
    }
    const onLoad = () => goTo(index);
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-4 text-[#666] md:right-8 md:flex movil:hidden">
      <button type="button" aria-label={tr("ariaFotoAnterior")} onClick={() => goTo(current - 1)} className="cursor-pointer hover:text-[#111]">
        <svg width="14" height="9" viewBox="0 0 14 9" fill="none" aria-hidden>
          <path d="M1 8L7 1L13 8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <span className="text-[14px] tabular-nums">
        {String(current + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
      <button type="button" aria-label={tr("ariaFotoSiguiente")} onClick={() => goTo(current + 1)} className="cursor-pointer hover:text-[#111]">
        <svg width="14" height="9" viewBox="0 0 14 9" fill="none" aria-hidden>
          <path d="M1 1L7 8L13 1" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </div>
  );
}
