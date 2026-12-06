import type { Metadata } from "next";
import { alternos, comoIdioma } from "@/i18n/metadatos";

// Spec 026 (CA2): the site title from the [lang] layout, plus the alternates.
export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: alternos(comoIdioma((await params).lang), "/") };
}

// The actual landing is rendered persistently from the root layout, not
// here — see layout.tsx's own comment for why. This route still needs a
// page.tsx to exist (App Router requires one per routable segment), it
// just renders nothing of its own.
export default function Home() {
  return null;
}
