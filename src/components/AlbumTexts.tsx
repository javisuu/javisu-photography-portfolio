// Javi's own words alongside an album's photos (spec 010): a long text
// either beside a photo or between two, and short quotes beside a photo.
// Static text, grayscale only — no motion, so nothing to gate on
// prefers-reduced-motion. data-* attributes are what the diagnostic's
// `textos del album` section measures.
//
// Spec 026: each text comes in both languages and renders the page's, with
// `lang` set to it (CA4) — no per-text language any more.
//
// Every text box is `overflow-anchor: none` (spec 026, CA6). A text changes
// height with the language; if the browser picked one crossing the top of
// the viewport as its scroll anchor, it would keep the text's top still and
// push every photo below it (30 px on an iPad, /album/america). Without
// them, the anchor is a photo, and the photos stay where they were. It
// changes no layout or paint.

"use client";

import type { Bilingue } from "@/data/photos";
import { useIdioma } from "@/i18n/hooks";
import Texto from "@/i18n/Texto";

const SIGNATURE = "Javier Suárez Suquía";

function Signature() {
  return (
    <p className="mt-6 flex items-center gap-3 text-[12px] uppercase tracking-[0.18em] text-[#A8A8A8]">
      <span aria-hidden className="block h-px w-8 bg-[#BBBBBB]" />
      {SIGNATURE}
    </p>
  );
}

/** Long text in the free side of a photo's row, top-aligned with the photo.
 *  On mobile (spec 022) it goes under the caption, so no top offset. */
export function SideNote({ body }: { body: Bilingue }) {
  const lang = useIdioma();
  return (
    <div data-album-text data-text-kind="beside" lang={lang} className="max-w-[440px] [overflow-anchor:none] md:mt-20 movil:mt-0">
      <p className="font-serif text-[18px] leading-[1.65] text-[#666666]"><Texto {...body} /></p>
      <Signature />
    </div>
  );
}

/** Short line beside a photo, vertically centred on it, unsigned. On mobile
 *  (spec 022) it sits under the caption in the style of Javi's Album A
 *  canvas: 22/28 px, #111111, 300 px wide. */
export function Quote({ text }: { text: Bilingue }) {
  const lang = useIdioma();
  return (
    <div data-photo-quote lang={lang} className="max-w-[280px] [overflow-anchor:none] movil:max-w-[300px]">
      <span aria-hidden className="mb-4 block h-px w-6 bg-[#BBBBBB]" />
      <p className="font-serif text-[16px] italic leading-[1.5] text-[#888888] movil:text-[22px] movil:leading-[28px] movil:text-[#111111]"><Texto {...text} /></p>
    </div>
  );
}

/** Long text in its own row between two photos, large serif. Sizes follow
 *  the reference (rluijten.photography, `.heading.is-small`): 2.778vw type,
 *  ~10/12 of the width, 8.333vw above and below. */
export function Interlude({ body }: { body: Bilingue }) {
  const lang = useIdioma();
  return (
    <div className="px-6 py-[8.333vw] [overflow-anchor:none] md:px-16">
      <div data-album-text data-text-kind="between" lang={lang} className="mx-auto max-w-[83.333vw]">
        <p
          className="font-serif leading-[1.075] text-[#666666]"
          style={{ fontSize: "clamp(28px, 2.778vw, 48px)" }}
        >
          <Texto {...body} />
        </p>
        <Signature />
      </div>
    </div>
  );
}
