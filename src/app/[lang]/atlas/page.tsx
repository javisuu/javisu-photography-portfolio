import type { Metadata } from "next";
import { mapaBilingue, par, t } from "@/i18n";
import EnlaceLocal from "@/i18n/EnlaceLocal";
import { comoIdioma, metadatosDe } from "@/i18n/metadatos";
import Texto from "@/i18n/Texto";
import { getOrderedAlbums, getPhotosByAlbum } from "@/data/photos";
import { atlasTour } from "@/lib/atlasTour";
import Atlas, { type AtlasMark } from "@/motion/Atlas";

export async function generateMetadata({ params }: PageProps<"/[lang]/atlas">): Promise<Metadata> {
  const idioma = comoIdioma((await params).lang);
  return metadatosDe(idioma, "/atlas", "tituloAtlas", t(idioma, "descripcionAtlas"));
}

export default function AtlasPage() {
  // Only photos with coordinates are plottable — everything else is
  // simply omitted, no placeholder marks (per the atlas spec). Built in
  // album order, then put in TOUR order (src/lib/atlasTour.ts): the order
  // the viewer steps through the whole archive in, place by place, which
  // the globe's grouping keeps too (spec 016, amendment 3).
  const inAlbumOrder = getOrderedAlbums().flatMap((album) =>
    getPhotosByAlbum(album.slug)
      .map((p, albumPhotoIndex) => ({ p, albumPhotoIndex }))
      .filter(({ p }) => p.place.lat !== null && p.place.lng !== null)
      .map(({ p, albumPhotoIndex }) => ({
        src: p.src,
        width: p.width,
        height: p.height,
        title: p.title,
        album: p.album,
        albumTitle: album.title,
        albumPhotoIndex,
        order: p.order,
        capture: p.capture,
        city: p.place.city,
        country: p.place.country,
        lat: p.place.lat as number,
        lng: p.place.lng as number,
        precision: p.place.precision,
      }))
  );
  const marks: AtlasMark[] = atlasTour(inAlbumOrder);

  // Counts computed from the data, never hardcoded.
  const countryCount = new Set(marks.map((m) => m.country.en)).size;
  const cityCount = new Set(marks.map((m) => m.city)).size;
  // Spec 026: the subtitle in both languages (textos.md: «N fotografías —
  // N ciudades — N países», singular with 1).
  const subtitulo = mapaBilingue(par("atlasFotos"), (_, idioma) => {
    const n = (k1: Parameters<typeof t>[1], kN: Parameters<typeof t>[1], c: number) =>
      `${c} ${t(idioma, c === 1 ? k1 : kN)}`;
    return `${n("atlasFoto", "atlasFotos", marks.length)} — ${n("atlasCiudad", "atlasCiudades", cityCount)} — ${n("atlasPais", "atlasPaises", countryCount)}`;
  });

  return (
    // Spec 027: on mobile the page is the visible height (100dvh: on iOS
    // Safari 100vh counts the area under its bars, so the atlas scrolled),
    // with the frame's title block (Atlas.dc.html: 44/48 px, 16 px from the
    // edges; the subtitle stays a tracked label, Javi's answer 1).
    <main className="flex h-screen flex-col overflow-hidden movil:h-dvh">
      <div className="absolute inset-x-0 top-0 z-20 p-6 md:p-10 movil:hidden">
        <EnlaceLocal
          href="/"
          className="text-[13px] uppercase tracking-[0.18em] text-[#666] hover:text-[#111]"
        >
          <Texto {...par("volverSuquia")} />
        </EnlaceLocal>
      </div>

      <div className="shrink-0 px-6 pb-6 pt-28 md:px-16 md:pt-40 movil:px-4 movil:pb-4 movil:pt-4 movil-h:px-[47px] movil-h:pb-2 movil-h:pt-3">
        <h1 className="text-[length:clamp(40px,8vw,72px)] font-medium leading-none text-[#111] movil:text-[44px] movil:leading-[48px] movil-h:text-[32px] movil-h:leading-[36px]">
          <Texto {...par("atlasTitulo")} />
        </h1>
        {/* Spec 027 (T8): the landscape sheet covers the right half, where
            this line runs on; while it is open the line hides (visibility,
            so nothing moves and the globe doesn't jump). */}
        <p className="mt-4 text-[13px] uppercase tracking-[0.18em] text-[#666] movil:mt-1.5 [body:has([data-atlas-hoja=h])_&]:invisible">
          <Texto {...subtitulo} />
        </p>
      </div>

      <div className="min-h-0 flex-1">
        <Atlas marks={marks} />
      </div>
    </main>
  );
}
