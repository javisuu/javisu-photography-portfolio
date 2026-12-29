# Spec 031 · Recarga del landing de escritorio (B2)

- **Estado:** Implementada (2026-12-29; CA8, Javi en la preview: «perfecto, la he revisado y genial»; CA3 medido en produccion tras el merge, 2026-12-29: 8 de 8). Aprobada (Javi, 2026-12-23: «si»)
- **Fecha:** 2026-12-23
- **Requiere decision de Javi:** Si (motivo: scroll infinito — la entrada y el scroll del landing. Javi dijo sí a abrir la spec el 2026-12-19: «si»)

## Problema

Al recargar el landing de escritorio despues de haber bajado, el monton de la entrada no sale del centro: se forma arriba o no se forma. Javi lo grabo en la web de produccion (vídeo de 11,61 s, 1918×864, `/es`: hacia 9,2 s el monton se forma pegado al borde de arriba y luego las fotos bajan).

Medido el 2026-12-19 con una sonda de Playwright (frame a frame, tras pintar) contra `https://javisu-photography-portfolio.vercel.app/es`, a 1150×687 y dpr 1,25 (la ventana y el escalado de Javi, leidos en su Chrome): **8 de 8 recargas fallan**. El centro de la pantalla es y = 343.

| Navegador · scroll antes de recargar | scrollY durante la entrada | Que se ve |
|---|---|---|
| Chromium · 3000 | 192 | monton en y ≈ 155 (el vídeo de Javi) |
| Chromium · 3000 | 317 | monton en y ≈ 30 |
| Chromium · 1500 (×2) | 1218 | sin monton: fotos directamente en su sitio |
| Edge · 1500 / 3000 (×4) | 1524 / 801 | sin monton |

Contra `next start` local con el mismo codigo, **0 de ~38 recargas fallan** (Chromium, WebKit, Edge; dev y build; `/` y `/es`; 1440×900, 1918×864 y 1150×687 a dpr 1,25; CPU ×4 y ×6): el monton siempre sale centrado (centros 310–474 px). Evidencia SIN COPIAR todavia a `evidencia/` (Javi la copia): `C:\Users\jsuqu\AppData\Local\Temp\claude\s\848968932408\scratchpad\b2\2026-12-19_b2-recarga-produccion.txt`, `...\2026-12-19_b2-recarga-dpr125.txt` y los `2026-12-18_b2-recarga-*.txt` de la misma carpeta.

El codigo de `src/` es el mismo en produccion: `git diff --stat origin/main HEAD -- src/` sale vacio (`origin/main` = `1c22608`, 2026-12-17).

**Causa (medida en parte, el mecanismo exacto SIN VERIFICAR):** el landing pone el scroll a 0 en un layout effect al activarse (`src/motion/LandingComposition.tsx:384-386`) y mide el monton contra esa posicion. Ni `src/` ni Next 16.3.2 tocan `history.scrollRestoration` (`grep -rn scrollRestoration src/ node_modules/next/dist/client/` sin resultados), asi que el navegador restaura el scroll de la recarga por su cuenta. En local la restauracion llega antes de ese effect y el landing la deshace a tiempo; en produccion, con las fotos llegando por red, la medida muestra que el scroll vuelve a ser distinto de 0 durante la entrada (1524, 801, 1218, 192, 317), es decir, la restauracion llega despues.

Aparte, reproducible tambien en local: justo tras recargar se ve un frame con una foto de la copia 1 en la posicion antigua (foto 17 a scrollY 1589, Edge, en `2026-12-19_b2-recarga-dpr125.txt`). Tiene la misma causa.

## Objetivo

Al recargar el landing de escritorio, desde cualquier scroll, la entrada empieza con el scroll en 0 y el monton se forma en el centro de la pantalla, como dice el design spec (Motion inventory #6, `docs/design-spec-v2.md:121`), tambien en produccion.

Arreglo propuesto (SIN VERIFICAR): `history.scrollRestoration = "manual"` mientras el landing esta activo, para que el navegador no restaure el scroll en esa entrada del historial.

## Fuera de alcance

- El landing de movil y tableta (no usa Lenis ni la entrada de escritorio; su vuelta a la vuelta 0 ya la arreglo la spec 029).
- B19 (el salto de un frame al dar la vuelta el bucle infinito): otra causa, otra spec.
- La coreografia de la entrada (tiempos, participantes, monton): no cambia.
- La restauracion del scroll en las paginas de album, about, atlas y creditos: se queda como esta, y se mide que no cambia.

## Zonas afectadas

- [x] Landing (`src/motion/LandingComposition.tsx` y alrededores)
- [ ] Wordmark (`src/motion/DecipherWordmark.tsx`)
- [ ] Carrusel de albumes (`src/motion/AlbumsCarousel.tsx`)
- [ ] Pagina de album (`src/motion/AlbumPhotos.tsx`) — no se toca; se mide que su «atras» no cambia (CA4)
- [ ] Atlas (`src/app/atlas/`)
- [ ] Renderizador GL (`src/motion/GLSurface.tsx`)
- [ ] Datos (`src/data/photos.ts`)
- [ ] Solo documentacion

Tambien `scripts/` (una seccion nueva del diagnostico, CA2).

## Choca con el spec

Nada. El design spec ya pide que la entrada empiece con el monton en el centro (`docs/design-spec-v2.md:121`) y su changelog del 2026-09-27 cerro un bug parecido («on reload the photographs come from above», `docs/design-spec-v2.md:186`) con otra causa. No toca fotos, color, parallax de cursor ni `prefers-reduced-motion` (CA7 lo mide).

## Criterios de aceptacion

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs` | 0 fallos de invariantes; mismos resultados que la linea base de T0 (salvo los CA11 de tiempos reducidos ya conocidos) |
| CA2 | seccion nueva `recarga` del diagnostico (escritorio, 1440×900 y 1150×687 a dpr 1,25; Chromium y Edge): baja 1500 y 3000 px con la rueda, recarga 8 veces con la red ralentizada por CDP (`Network.emulateNetworkConditions`), muestrea cada frame tras pintar | en las 8: scrollY = 0 en todos los frames desde el primer frame con una foto participante visible; centro medio del monton a ±40 px del centro vertical de la pantalla; ninguna foto de la copia 1 visible antes de la entrada |
| CA3 | la misma sonda de CA2 contra la preview de Vercel de esta rama (`--url <preview>`) | 8 de 8 como en CA2 |
| CA4 | sonda de historial: en un album, bajar a 2000 px, ir a `/about` y volver con «atras»; y recargar en un album bajado | scrollY restaurado igual que en la linea base de T0 (±2 px), en los dos casos |
| CA5 | `node scripts/diagnostico.mjs --capturas-comparar <T0>` | geometria de escritorio a 0 px de la linea base de T0 en todas las rutas |
| CA6 | `node scripts/diagnostico.mjs --dispositivo <perfil>` en los siete perfiles de la spec 030 T0 | los mismos aprobados que en T0 por perfil |
| CA7 | CA2 con `prefers-reduced-motion: reduce` | scrollY = 0 tras recargar; las participantes aparecen en su sitio final, ninguna en el centro ni fuera de pantalla |
| CA8 | Javi recarga el landing bajado en produccion (o en la preview) en su Chrome | «ok» de Javi |

## Preguntas abiertas

- ¿Se reproduce en local con la red ralentizada por CDP? Si no, CA2 no puede probar el arreglo en local y la prueba de verdad es CA3 en la preview. Se decide en T0.
- `history.scrollRestoration` se guarda por entrada del historial (SIN VERIFICAR en Chrome/Edge/Safari actuales con el router de Next 16): si lo ponemos en `manual` en el landing, ¿afecta tambien a la recarga y al «atras» de las demas paginas? CA4 lo mide; si afecta, hay que volver a `auto` al salir del landing.
- La vuelta de un album al carrusel (`src/motion/albumTransition/AlbumTransitionLayer.tsx:49`, popstate en captura) lee `window.scrollY` (`src/motion/albumTransition/flight.ts:768`): no deberia verse afectada porque no pasa por el landing, pero entra en CA4.
- Evidencia: Javi copia `C:\Users\jsuqu\AppData\Local\Temp\claude\s\848968932408\scratchpad\b2\` (sondas, resultados y fotogramas del vídeo) a `evidencia/`.
