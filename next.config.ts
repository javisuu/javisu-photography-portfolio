import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prevent `next dev`/`next build` from appending vendor agent-guidance
  // blocks into CLAUDE.md — this repo's CLAUDE.md is hand-authored.
  agentRules: false,
  // Spec 026: English has no prefix. Every page lives under app/[lang]/, so
  // an unprefixed path is served from /en/... (afterFiles: after public/
  // files and static routes like robots.txt and /lab, before the dynamic
  // [lang] route). The exclusions are explicit anyway, so a static file
  // can't be caught by mistake.
  async rewrites() {
    return {
      beforeFiles: [],
      // `/` is not rewritten: it has its own page, app/page.tsx (T8).
      afterFiles: [
        {
          source:
            "/:ruta((?!en(?:/|$)|es(?:/|$)|_next/|photos/|atlas/local/|textures/|lab(?:/|$)|robots\.txt$|favicon\.ico$).*)",
          destination: "/en/:ruta",
        },
      ],
      fallback: [],
    };
  },
  // /en/... is never a public URL: English is the unprefixed one.
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:ruta*", destination: "/:ruta*", permanent: true },
    ];
  },
};

export default nextConfig;
