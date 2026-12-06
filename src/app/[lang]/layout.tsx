import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IDIOMAS, t } from "@/i18n";
import { comoIdioma } from "@/i18n/metadatos";

// Spec 026: every page lives under [lang] (en, es). English is served
// without a prefix through the rewrites in next.config.ts. This layout is
// NOT the root: the root (app/layout.tsx, with the persistent landing) stays
// outside [lang] so changing language never remounts it (structure B, T1).
export const dynamicParams = false;

export function generateStaticParams() {
  return IDIOMAS.map((lang) => ({ lang }));
}

// Spec 026 (CA2): the site title and description in the page's language.
// The root layout keeps the English ones as the fallback; pages with their
// own title (about, atlas, credits) override this.
export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const idioma = comoIdioma((await params).lang);
  const title = t(idioma, "tituloSitio");
  const description = t(idioma, "descripcionSitio");
  return { title, description, openGraph: { title, description, type: "website" } };
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!(IDIOMAS as readonly string[]).includes(lang)) notFound();
  return children;
}
