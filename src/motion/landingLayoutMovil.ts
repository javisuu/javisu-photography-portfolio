// Spec 025: the landing's mobile composition, generated instead of written
// by hand (spec 021's table). Javi, 2026-12-02: «las fotos no mantienen un
// orden tan preestablecido como Gregor, en principio no se recortan, su
// separacion puede ser mayor o menor asi como su tamaño (no tan grandes como
// lo estan ahora)». So: any number of photos, free placement, every photo
// whole inside the sides, variable sizes and gaps, partial overlap at most.
//
// Pure and deterministic (a fixed seed): the server and the client compute
// the same composition, so the server HTML already carries it and nothing
// jumps on hydration.
//
// Units: one `u` is 1/100 of the composition's width. CSS turns it into
// lengths (`.landing-movil` in globals.css): 1vw in portrait, so a tablet is
// the phone composition scaled; between the 47 px margins in phone landscape.
//
// The composition is one LAP of height `alto`: photo i sits at `y` within
// the lap, and the photos are placed as if the lap repeated above and below
// (spec 025, T3: the infinite landing stacks laps at k·alto).

import { MOVIL_H_QUERY, MOVIL_QUERY, TABLETA_H_QUERY } from "@/lib/movil";

export type FotoMovil = {
  /** Left edge, in u (0-100 across the width). */
  x: number;
  /** Top edge within the lap, in u. */
  y: number;
  /** Width, in u. */
  w: number;
  /** Height, in u (from the photo's own ratio: never cropped). */
  h: number;
  /** Parallax depth (spec 021: 0.3-0.5, i.e. 0.9-1.1x the scroll). */
  depth: number;
};

export type ComposicionMovil = { fotos: FotoMovil[]; alto: number };

/** The size range: Javi chose «A» (20-28 %) from captures, 2026-12-03 (spec 025 T2). `min`/`max`
 * are the widths in u of a 3:2 landscape photo; other ratios keep about the
 * same area. `clases` sizes between them (CA7: at least three). */
export type RangoMovil = { min: number; max: number; clases: number; hueco: [number, number] };

export const RANGO_MOVIL: RangoMovil = { min: 20, max: 28, clases: 4, hueco: [11, 20] };

/** Phone landscape (spec 025, T4): its own composition, same photo order and
 * seed. A landscape screen is only ~52 u tall (342 px over u = 6.56 px on an
 * iPhone 13), so portrait's sizes and gaps showed 4-5 photos at once: smaller
 * photos (at most ~130 px tall, CA13: <= 160) and gaps of 4-8 u keep CA8's
 * 8-14 on screen (simulated: 9-12 on iPhone 13 and iPhone Max). */
export const RANGO_MOVIL_H: RangoMovil = { min: 12, max: 17, clases: 4, hueco: [4, 8] };

/** Spec 029: a touch tablet in landscape gets the phone-landscape design, but
 * its screen is far less elongated (1.4 against 2.2): with the phone's range
 * it showed 13-14 small photos at once. Its own composition, sized so it
 * shows what the phone shows (about 9-10 at once, the largest photo about a
 * third of the height or less), not photos made big to fill the screen.
 * Javi chose «B» (15-21 u, gaps 6-11) over «C» (17-23) from captures on
 * both iPads, 2026-12-15 (spec 029, T2). */
export const RANGO_TABLETA_H: RangoMovil = { min: 15, max: 21, clases: 4, hueco: [6, 11] };

export const SEMILLA_MOVIL = 25;

/** Side margin, in u: photos stay whole inside the sides (CA8). */
const MARGEN = 4;
/** CA7: no photo wider than 40 % of the width. */
const ANCHO_MAX = 38;
/** Overlap allowed: at most a third of either photo. */
const SOLAPE_MAX = 1 / 3;
const CANDIDATOS = 24;

/** mulberry32: small, fast, good enough for a layout. */
function aleatorio(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The order of the photos in the lap: shuffled with the seed, and never two
 * of the same album in a row when it can be avoided. */
export function ordenMovil<T extends { album: string }>(fotos: T[], semilla = SEMILLA_MOVIL): T[] {
  const azar = aleatorio(semilla * 7919);
  const resto = [...fotos];
  for (let i = resto.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [resto[i], resto[j]] = [resto[j], resto[i]];
  }
  const fuera: T[] = [];
  while (resto.length) {
    const previo = fuera[fuera.length - 1]?.album;
    // The lap repeats: the last photo also shouldn't share the first's album.
    const primero = resto.length === 1 ? undefined : fuera[0]?.album;
    let k = resto.findIndex((f) => f.album !== previo && (resto.length > 1 || f.album !== primero));
    if (k < 0) k = 0;
    fuera.push(resto.splice(k, 1)[0]);
  }
  return fuera;
}

type Caja = { x: number; y: number; w: number; h: number };

function solape(a: Caja, b: Caja): number {
  const ax = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const ay = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return ax * ay;
}

/**
 * The composition for photos with these ratios (width / height), in order.
 * Each photo's top is the previous one's plus a variable gap; its size class
 * and depth are drawn from the seed; its x is the best of a set of random
 * candidates: no overlap over a third of either photo (also against the
 * previous and next laps), the least overlap, and away from the previous
 * photo's column.
 */
/** Spec 030: what the desktop landing needs on top of the mobile rules. The
 * defaults are mobile's, so the mobile compositions stay identical. */
export type OpcionesComposicion = {
  /** Largest share of either photo another may cover (mobile: a third). */
  solapeMax?: number;
  /** Minimum air between two photos' boxes, in u (mobile: none). */
  aire?: number;
  /** Extra height counted under each photo, in u: its number (mobile: none). */
  pie?: number;
  /** Random x candidates tried per photo (mobile: 24). */
  candidatos?: number;
};

export function componerLandingMovil(
  ratios: number[],
  semilla = SEMILLA_MOVIL,
  rango: RangoMovil = RANGO_MOVIL,
  opciones: OpcionesComposicion = {}
): ComposicionMovil {
  const solapeMax = opciones.solapeMax ?? SOLAPE_MAX;
  const aire = opciones.aire ?? 0;
  const pie = opciones.pie ?? 0;
  const candidatos = opciones.candidatos ?? CANDIDATOS;
  const azar = aleatorio(semilla);
  const n = ratios.length;
  if (n === 0) return { fotos: [], alto: 0 };

  // Sizes first, then the tops: the lap height has to be known before
  // placing anything, so the last photos can see the next lap's first ones.
  const paso = rango.clases > 1 ? (rango.max - rango.min) / (rango.clases - 1) : 0;
  let clasePrevia = -1;
  const medidas = ratios.map((r) => {
    let clase = Math.floor(azar() * rango.clases);
    if (clase === clasePrevia && rango.clases > 1) clase = (clase + 1 + Math.floor(azar() * (rango.clases - 1))) % rango.clases;
    clasePrevia = clase;
    const base = rango.min + clase * paso;
    // Same area as a 3:2 photo of width `base`, so portraits don't tower.
    const w = Math.min(ANCHO_MAX, base * Math.sqrt(r / 1.5));
    return { w: +w.toFixed(2), h: +(w / r).toFixed(2) };
  });
  const ys: number[] = [];
  let y = 0;
  for (let i = 0; i < n; i++) {
    ys.push(+y.toFixed(2));
    y += rango.hueco[0] + azar() * (rango.hueco[1] - rango.hueco[0]);
  }
  const alto = +y.toFixed(2);

  const fotos: FotoMovil[] = [];
  for (let i = 0; i < n; i++) {
    const { w, h } = medidas[i];
    const otras: Caja[] = [];
    for (const f of fotos) otras.push(f, { ...f, y: f.y + alto }, { ...f, y: f.y - alto });
    const previa = fotos[i - 1];
    const antes = fotos[i - 2];
    let mejor: { x: number; nota: number } | null = null;
    for (let k = 0; k < candidatos; k++) {
      const x = MARGEN + azar() * (100 - 2 * MARGEN - w);
      // Spec 030: the box this photo claims, its number and the air around
      // it included (all zero on mobile, so it is the photo itself there).
      const zona = { x: x - aire, y: ys[i] - aire, w: w + 2 * aire, h: h + pie + 2 * aire };
      let peor = 0;
      let total = 0;
      for (const o of otras) {
        const s = solape(zona, { ...o, h: o.h + pie });
        if (!s) continue;
        total += s;
        peor = Math.max(peor, s / (o.w * o.h), s / (w * h));
      }
      // Hard rule: never more than a third of either photo covered (on
      // desktop, never touching at all: spec 030).
      let nota = peor > solapeMax ? 1000 + peor : total / (w * h);
      // Away from the previous photo's column (CA8: never three in a row
      // on the same left edge), and a little from the one before it.
      if (previa) nota += Math.max(0, 1 - Math.abs(x + w / 2 - (previa.x + previa.w / 2)) / 30);
      if (antes && Math.abs(x - antes.x) < 3) nota += 0.5;
      if (!mejor || nota < mejor.nota) mejor = { x, nota };
    }
    fotos.push({ x: +mejor!.x.toFixed(2), y: ys[i], w, h, depth: +(0.3 + azar() * 0.2).toFixed(2) });
  }
  return { fotos, alto };
}

/** `sizes` for one photo: its width in phone landscape (`wh` u of the track
 * between the 47 px margins) and in portrait (`w` vw). The last entry only
 * matters off mobile, where these photos are `display: none` and never load. */
export function sizesFotoMovil(w: number, wh: number, wt: number): string {
  return `${TABLETA_H_QUERY} calc(${wt}vw - ${+(0.94 * wt).toFixed(2)}px), ${MOVIL_H_QUERY} calc(${wh}vw - ${+(0.94 * wh).toFixed(2)}px), ${w}vw`;
}

export const MARGEN_H_PX = 47;

export type ModoComposicion = "escritorio" | "vertical" | "horizontal" | "tableta";

/** Which composition the CSS is showing right now (live: the composition
 * belongs to the media query, spec 021 plan). */
export function modoComposicion(): ModoComposicion {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "escritorio";
  // Spec 029: the tablet in landscape is inside MOVIL_H_QUERY too; first.
  if (window.matchMedia(TABLETA_H_QUERY).matches) return "tableta";
  if (window.matchMedia(MOVIL_H_QUERY).matches) return "horizontal";
  if (window.matchMedia(MOVIL_QUERY).matches) return "vertical";
  return "escritorio";
}

/** One u in px, as globals.css computes it for `.landing-movil`. */
/** The tablet in landscape uses the phone-landscape unit (spec 029). */
export function unidadMovilPx(modo: "vertical" | "horizontal" | "tableta", vw: number): number {
  return modo === "vertical" ? vw / 100 : (vw - 2 * MARGEN_H_PX) / 100;
}
