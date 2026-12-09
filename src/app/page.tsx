import type { Metadata } from "next";
import { t } from "@/i18n";
import { alternos } from "@/i18n/metadatos";

// The English landing, `/`, as its own route outside [lang] (spec 026, T8).
// Every other English page is served from app/[lang]/ through the rewrites
// in next.config.ts, and so was `/` (rewritten to /en) until T8. On Vercel
// that broke the client navigation to it: the RSC request for `/` came back
// as HTML and its segment prefetch as 404 (Vercel looks for the `/index`
// prerender, the rewrite only produced `/en`), so going back to the landing
// from any English page reloaded the whole document and remounted the
// persistent landing. A route of its own serves its RSC payload where Vercel
// looks for it. The root layout is the same for this page and for [lang],
// so the landing still never remounts (structure B).
//
// Same metadata as /en would get from the [lang] layout and page (CA2).
const title = t("en", "tituloSitio");
const description = t("en", "descripcionSitio");

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  alternates: alternos("en", "/"),
};

// The actual landing is rendered persistently from the root layout, not
// here — see layout.tsx's own comment for why. This route still needs a
// page.tsx to exist, it just renders nothing of its own.
export default function Home() {
  return null;
}
