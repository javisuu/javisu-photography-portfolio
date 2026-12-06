import type { Metadata } from "next";
import { par } from "@/i18n";
import EnlaceLocal from "@/i18n/EnlaceLocal";
import { comoIdioma, metadatosDe } from "@/i18n/metadatos";
import Texto from "@/i18n/Texto";
// import Image from "next/image"; // for the optional portrait slot below

// Spec 026: the description below has no approved Spanish yet (textos.md
// doesn't list it), so it stays in English in both — PENDIENTE de Javi.
export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const idioma = comoIdioma((await params).lang);
  return metadatosDe(idioma, "/about", "tituloAbout", "About Javier Suquia, photographer.");
}

// Javi's bio (textos.md, approved 2026-12-04), in both languages.
const BIO = {
  en: "I'm Javi, a computer engineer with a growing passion for photography. A few months ago I got my first camera, which encouraged me to take photography more seriously. I still consider myself a beginner; on this site I try to show some of my best photographs within a very artistic layout.",
  es: "Soy Javi, ingeniero informático con una creciente pasión por la fotografía. Hace unos meses obtuve mi primera cámara, lo que me motivó para empezar con la fotografía de forma más profesional. Todavía me considero un principiante, en esta web trato de mostrar algunas de mis mejores fotografías junto con un layout muy artístico.",
};

// PLACEHOLDER — real email pending.
const EMAIL = "jsuquia26@gmail.com";

// PLACEHOLDER — Instagram handle pending.
const INSTAGRAM_HANDLE = "IN PROGRESS";
const INSTAGRAM_HREF = "#";

export default function AboutPage() {
  return (
    <main className="relative min-h-screen">
      <div className="absolute inset-x-0 top-0 z-20 p-6 md:p-10 movil:hidden">
        <EnlaceLocal
          href="/"
          className="text-[13px] uppercase tracking-[0.18em] text-[#666] hover:text-[#111]"
        >
          <Texto {...par("volverSuquia")} />
        </EnlaceLocal>
      </div>

      <div className="mx-auto flex max-w-xl flex-col gap-12 px-6 pb-24 pt-28 md:px-0 md:pt-40">
        <h1
          className="font-medium leading-none text-[#111]"
          style={{ fontSize: "clamp(40px, 8vw, 72px)" }}
        >
          <Texto {...par("aboutTitulo")} />
        </h1>

        {/* Optional portrait slot — uncomment and point at a real photo
            when one is ready. Explicit width/height, matching the rest of
            the site's no-layout-shift convention.
        <Image
          src="/photos/about/portrait.avif"
          alt="Javier Suquia"
          width={480}
          height={600}
          className="h-auto w-full max-w-xs"
        />
        */}

        <p className="font-serif text-[18px] italic leading-relaxed text-[#666]">
          <Texto {...BIO} />
        </p>

        {/* Each contact method is its own self-contained block (label +
            value) so the email link below can be swapped for a form later
            without touching this section's surroundings or the Instagram
            block next to it. */}
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <p className="text-[13px] uppercase tracking-[0.18em] text-[#888]">
              <Texto {...par("aboutContacto")} />
            </p>
            <a
              href={`mailto:${EMAIL}`}
              className="font-serif text-[18px] text-[#111] hover:text-[#666]"
            >
              {EMAIL}
            </a>
          </section>

          <section className="flex flex-col gap-3">
            <p className="text-[13px] uppercase tracking-[0.18em] text-[#888]">
              Instagram
            </p>
            <a
              href={INSTAGRAM_HREF}
              className="font-serif text-[18px] text-[#111] hover:text-[#666]"
            >
              {INSTAGRAM_HANDLE}
            </a>
          </section>
        </div>
      </div>
    </main>
  );
}
