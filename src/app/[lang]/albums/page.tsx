import type { Metadata } from "next";
import { par } from "@/i18n";
import EnlaceLocal from "@/i18n/EnlaceLocal";
import { alternos, comoIdioma } from "@/i18n/metadatos";
import Texto from "@/i18n/Texto";
import { getOrderedAlbums, getPhotosByAlbum, photos } from "@/data/photos";
import CarruselAlbumes from "@/motion/CarruselAlbumes";

// Carousel opened only via the "Albums" nav link — not reached by scrolling
// the landing (see docs/design-spec-v2.md). The page must have zero native
// scroll on BOTH axes (scrollHeight===clientHeight, scrollWidth===
// clientWidth) — that's what makes the carousel read as infinite rather
// than a strip with a measurable end. h-screen + overflow-hidden covers
// the vertical axis; the header sits as an absolute overlay, not in flow,
// so it can never push the carousel down. w-full (not w-screen) avoids
// the classic 100vw-includes-scrollbar-gutter mismatch that would
// otherwise leave a few px of horizontal overflow.
// Spec 026 (CA2): the site title from the [lang] layout, plus the alternates.
export async function generateMetadata({ params }: PageProps<"/[lang]/albums">): Promise<Metadata> {
  return { alternates: alternos(comoIdioma((await params).lang), "/albums") };
}

export default function AlbumsPage() {
  const albums = getOrderedAlbums().map((album) => {
    // Spec 019: the carousel→album flight lands on photo 1, which is the
    // cover only in some albums (norte, ny), not in others (america, sol).
    const first = getPhotosByAlbum(album.slug)[0];
    return {
      ...album,
      cover: photos.find((p) => p.src === album.cover)!,
      firstPhoto: { src: first.src, width: first.width, height: first.height, title: first.title },
    };
  });

  return (
    <main className="relative h-screen w-full overflow-hidden movil:h-[100dvh]">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-6 md:p-10 movil:hidden">
        <EnlaceLocal
          href="/"
          className="pointer-events-auto text-[13px] uppercase tracking-[0.18em] text-[#666] hover:text-[#111]"
        >
          <Texto {...par("volverSuquia")} />
        </EnlaceLocal>
      </div>

      <CarruselAlbumes albums={albums} />
    </main>
  );
}
