import type { Metadata } from "next";
import { EB_Garamond } from "next/font/google";
import "./globals.css";
import LandingComposition from "@/motion/LandingComposition";
import GLDiagPanel from "@/components/GLDiagPanel";
import MenuMovil from "@/components/movil/MenuMovil";
import BarraMovil from "@/components/movil/BarraMovil";
import PanelMovil from "@/components/movil/PanelMovil";
import AlbumTransitionLayer from "@/motion/albumTransition/AlbumTransitionLayer";
import { getFeaturedPhotos, photos } from "@/data/photos";
import LangHtml, { SCRIPT_LANG } from "@/i18n/LangHtml";
import { IdiomaCabecera } from "@/components/IdiomaControl";

const ebGaramond = EB_Garamond({
  variable: "--font-eb-garamond",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SUQUIA — Javier Suquia Photography",
  description: "Photography portfolio of Javier Suquia.",
  // Opt out of AI training/indexing for crawlers that honour these
  // directives (see also app/robots.ts and LICENSE). Plain indexing by
  // search engines stays allowed.
  robots: "noai, noimageai",
  // Stops mobile Safari from auto-linking things that look like phone
  // numbers/dates (e.g. the "01", "02"... photo numbers) into blue,
  // underlined tel:/date links.
  formatDetection: {
    telephone: false,
    date: false,
    address: false,
    email: false,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Rendered here rather than from app/page.tsx so it mounts once for the
  // whole app session and never unmounts on navigation — its GL scene
  // (WebGL context, decoded/uploaded textures) and Lenis instance would
  // otherwise be torn down and rebuilt every time the user leaves "/" and
  // comes back. It stays hidden (display: none) on every other route; see
  // its own `active` handling for how that's driven. app/page.tsx renders
  // nothing itself — this is the landing's real, persistent home.
  const landingPhotos = getFeaturedPhotos();

  return (
    // Spec 026, amendment 1: the root doesn't know the language (structure
    // B), so the server sends lang="en" and SCRIPT_LANG sets "es" under /es
    // before first paint. suppressHydrationWarning covers that one attribute.
    <html
      lang="en"
      className={`${ebGaramond.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_LANG }} />
      </head>
      <body className="min-h-full flex flex-col">
        <LangHtml />
        {/* Spec 025: the mobile landing uses every photo of the archive. */}
        <LandingComposition photos={landingPhotos} fotosMovil={photos} />
        {children}
        {/* Spec 026 (T3): the desktop EN | ES on every route but the
            landing (which has it in its own header, after ATLAS). */}
        <IdiomaCabecera />
        {/* Spec 019: the carousel→album flight. Persistent for the same
            reason as the landing: it has to outlive the route change. */}
        <AlbumTransitionLayer />
        {/* Spec 020: mobile bottom bar, only the album bar since spec 025;
            `display: none` outside `movil:`. */}
        <BarraMovil />
        {/* Spec 025: the mobile menu icon, top right on every route. */}
        <MenuMovil />
        {/* Spec 020: the panel SUQUIA opens on mobile; above the bar and
            the transition layer (z-[60]). */}
        <PanelMovil />
        {/* Spec 018: renders nothing unless the first load had ?diag. */}
        <GLDiagPanel />
      </body>
    </html>
  );
}
