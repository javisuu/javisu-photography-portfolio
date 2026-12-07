// Spec 026 (T3): the default language, on `/` only (Javi, 2026-12-04: «el
// del navegador en la primera visita, y después el que elija el
// visitante»).
//
// - With the `idioma` cookie (set by the EN | ES control, or by this proxy
//   on a first visit): `es` → redirect to /es; `en` → the page as is.
// - Without it (first visit): the browser's first language. `es…` → /es;
//   anything else stays in English. Either way the cookie is set, so the
//   browser decides once and the visitor's own choice wins afterwards.
//
// Only document requests: a client navigation (RSC fetch or prefetch) to `/`
// from a page already in English must not jump to Spanish. Next strips its
// own RSC headers before the proxy sees them (FLIGHT_HEADERS,
// node_modules/next/dist/server/web/adapter.js:159), so this reads the
// browser's `sec-fetch-dest`: `document` on a load, `empty` on a fetch.
// Without it (an old browser, curl) the request counts as a load. Every
// other URL carries its language in the path and is served as is.

import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_IDIOMA, type Idioma } from "@/i18n";

const UN_ANO_S = 60 * 60 * 24 * 365;

export function proxy(request: NextRequest) {
  const destino = request.headers.get("sec-fetch-dest");
  if (destino !== null && destino !== "document") {
    return NextResponse.next();
  }

  const cookie = request.cookies.get(COOKIE_IDIOMA)?.value;
  let idioma: Idioma;
  let primeraVisita = false;
  if (cookie === "en" || cookie === "es") {
    idioma = cookie;
  } else {
    const primero = (request.headers.get("accept-language") ?? "").split(",")[0].trim().toLowerCase();
    idioma = primero.startsWith("es") ? "es" : "en";
    primeraVisita = true;
  }

  const respuesta =
    idioma === "es" ? NextResponse.redirect(new URL("/es", request.url), 307) : NextResponse.next();
  if (primeraVisita) {
    respuesta.cookies.set(COOKIE_IDIOMA, idioma, { path: "/", maxAge: UN_ANO_S, sameSite: "lax" });
  }
  return respuesta;
}

export const config = { matcher: "/" };
