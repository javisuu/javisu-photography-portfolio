import { notFound } from "next/navigation";
import { IDIOMAS } from "@/i18n";

// Spec 026: every page lives under [lang] (en, es). English is served
// without a prefix through the rewrites in next.config.ts. This layout is
// NOT the root: the root (app/layout.tsx, with the persistent landing) stays
// outside [lang] so changing language never remounts it (structure B, T1).
export const dynamicParams = false;

export function generateStaticParams() {
  return IDIOMAS.map((lang) => ({ lang }));
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!(IDIOMAS as readonly string[]).includes(lang)) notFound();
  return children;
}
