import type { Metadata } from "next";
import { par } from "@/i18n";
import EnlaceLocal from "@/i18n/EnlaceLocal";
import { comoIdioma, metadatosDe } from "@/i18n/metadatos";
import Texto from "@/i18n/Texto";

// Spec 026: the description below has no approved Spanish yet (textos.md
// doesn't list it), so it stays in English in both — PENDIENTE de Javi.
export async function generateMetadata({ params }: PageProps<"/[lang]/credits">): Promise<Metadata> {
  const idioma = comoIdioma((await params).lang);
  return metadatosDe(idioma, "/credits", "tituloCredits", "Colophon for the SUQUIA photography portfolio.");
}

const GITHUB_URL = "https://github.com/javisuu/javisu-photography-portfolio";

// A footnote, not a page — five lines, no heading shouting "Credits".
export default function CreditsPage() {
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

      <div className="mx-auto flex max-w-md flex-col gap-6 px-6 pb-24 pt-28 text-[14px] text-[#666] md:px-0 md:pt-40">
        <p><Texto {...par("creditsAutoria")} /></p>
        <p><Texto {...par("creditsTipografia")} /></p>
        <p><Texto {...par("creditsHecho")} /></p>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#111]"
        >
          <Texto {...par("creditsRepositorio")} />
        </a>
        {/* Spec 026: this line is not in textos.md, so it has no approved
            Spanish yet and stays in English in both — PENDIENTE de Javi. */}
        <p className="text-[#888]">
          All photographs © 2026 Javier Suárez Suquía. All rights reserved. Not
          to be reproduced without permission.
        </p>
      </div>
    </main>
  );
}
