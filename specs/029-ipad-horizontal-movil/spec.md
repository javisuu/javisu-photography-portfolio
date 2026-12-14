# Spec 029 · El iPad en horizontal con el diseño movil

- **Estado:** Borrador
- **Fecha:** 2026-12-14
- **Requiere decision de Javi:** Si (motivo: GLSurface, porque el landing y el album dejarian de montarlo en un iPad en horizontal; scroll infinito, porque el landing pasaria del bucle de Lenis al infinito movil de la spec 025; y choca con el spec, ver abajo)

## Problema

Javi, en su iPad en horizontal (2026-12-12, confirmado en horizontal el 2026-12-13): «el problema del carrousel es que no ocupa todo el viewport vertical por lo que de primeras no se ve el nombre del album, tiene que estar todo ajustado para que no deje scrollear de manera vertical. La landing no es infinita y en rendimiento no va muy bien». Pregunta si adaptar su diseño al de movil.

Hoy un iPad en horizontal recibe el escritorio, a proposito:

- La variante `movil:` exige `orientation: portrait` en una tablet; en horizontal solo entra si el alto es de 500 px o menos, o sea un telefono (`src/app/globals.css:19-23`, `src/lib/movil.ts:13-16`). El diseño lo dice tambien: «never an iPad in landscape» (`CLAUDE.md`, «Mobile design lives behind the `movil:` CSS variant»; `docs/design-spec-v2.md` §6).
- **Carrusel:** `/albums` mide `h-screen` (`100vh`) en escritorio y `100dvh` solo bajo `movil:` (`src/app/[lang]/albums/page.tsx:36`). En Safari de iOS, `100vh` es el alto con las barras recogidas, mayor que lo visible: la pagina deja hacer scroll y el titulo del album abierto, abajo, queda fuera al llegar. La emulacion no lo ve, porque el perfil da el alto entero (`scripts/lib/dispositivo.mjs:7-8`; en el iPad Mini en horizontal, 768 = 768, `2026-12-14_029-t0-probe.txt` en el scratchpad). Es el mismo sintoma que M10 en vertical, que la spec 027 arreglo para el atlas con `dvh` (`docs/ESTADO.md`, M10).
- **Landing:** el bucle infinito es el modo `infinite` de Lenis (`src/motion/LandingComposition.tsx:375`), que envuelve la rueda pero no el scroll tactil nativo. Medido en emulacion (iPad Mini en horizontal, 1024x768, `next start`): tras 8 deslizamientos de 500 px, `scrollY` se queda en 2458, el maximo del documento (3226 − 768), y los 32 siguientes no lo mueven: el landing se acaba (`2026-12-14_029-t0-probe.txt`).
- **Rendimiento:** en horizontal el landing y el album pintan con `GLSurface`, que en movil se quito (spec 021 en el landing, 023 en el album) por coste y por iOS (M3, M9, M12 de `docs/ESTADO.md`). Sin medir en el iPad real.

## Objetivo

Un iPad (cualquier tablet tactil, sin raton) recibe el diseño movil tambien en horizontal: sin `GLSurface` ni Lenis, landing infinito de la spec 025, album y atlas moviles. **El carrusel no**: en horizontal se queda el carrusel horizontal de escritorio (Javi, 2026-12-14: «el carrusel si me gustaría que fuese el horizontal»), ajustado al alto visible: sin scroll vertical de pagina, con el nombre del album abierto a la vista al llegar, y que deslizar con el dedo cambie de album. El escritorio, incluida una ventana estrecha sin pantalla tactil, no cambia ni un pixel.

## Fuera de alcance

- El escritorio en cualquier tamaño, y un portatil con pantalla tactil cuyo puntero principal sea fino (raton o trackpad): `pointer: coarse` no le aplica.
- Los telefonos (vertical y horizontal) y la tablet en vertical: su diseño no cambia.
- La transicion carrusel→album en movil (spec 024, T3 y T4) y el telefono en horizontal del carrusel (024, T5).
- B16 (precargas 404 al cambiar de idioma) y M8 (deslizar en el carrusel de escritorio en un iPad de 834 px): este ultimo desaparece en el iPad si la tira lo sustituye, pero el carrusel de escritorio no se toca.
- Un diseño nuevo: se reutilizan los moviles existentes, con la unidad que decida Javi (pregunta 2).
- **El landing de escritorio parecido al movil** (mas fotos, mas pequeñas, conservando `GLSurface` y todo lo demas; Javi, 2026-12-14): va en su propia spec y rama, despues de esta.
- La tira vertical de `/albums` en el iPad en horizontal: descartada por Javi (2026-12-14). En vertical el iPad sigue con la tira.

## Zonas afectadas

- [x] Landing (`src/motion/LandingComposition.tsx`, `src/motion/LandingMovil.tsx`, `src/motion/landingLayoutMovil.ts`)
- [ ] Wordmark (`src/motion/DecipherWordmark.tsx`): no se toca; SUQUIA ya tiene tamaño movil
- [x] Carrusel de albumes: `src/motion/CarruselAlbumes.tsx` (en una tablet en horizontal monta `AlbumsCarousel`, no la tira) y el alto de `src/app/[lang]/albums/page.tsx:36`; `src/motion/AlbumsCarousel.tsx` solo si el alto visible o el gesto lo piden, y siempre bajo la consulta de tablet en horizontal, para que el escritorio no cambie (CA1, CA2)
- [x] Pagina de album (`src/motion/AlbumPhotos.tsx`)
- [x] Atlas (`src/app/[lang]/atlas/`, `src/components/AtlasHoja.tsx`, `useModoAtlas` en `src/lib/movil.ts`)
- [x] Renderizador GL (`src/motion/GLSurface.tsx`): no se edita, pero deja de montarse en un iPad en horizontal
- [ ] Datos (`src/data/photos.ts`)
- [x] La consulta movil: `src/app/globals.css:19-28` y `src/lib/movil.ts:13-16` (deben seguir identicas, `scripts/lib/navegacion.mjs` lo comprueba)
- [x] Diagnostico: `scripts/lib/*` que hoy asumen «iPad en horizontal = escritorio»

## Choca con el spec

Si. `docs/design-spec-v2.md` §6 y `CLAUDE.md` fijan la variante movil en «phones both ways and tablets in portrait, never a desktop window however narrow, never an iPad in landscape», y la spec 027 dejo el visor lateral del atlas para el iPad en horizontal a proposito (design spec §5). Esta spec lo cambia por la peticion de Javi del 2026-12-12; al cerrarla se reescriben esas frases. Las reglas duras de `CLAUDE.md` no chocan: las fotos siguen enteras y cabiendo en un alto (CA6), escala de grises, sin parallax de cursor, y `prefers-reduced-motion` se mide en cada seccion movil como hoy.

## Criterios de aceptacion

Perfiles: `--dispositivo ipad-mini --horizontal` (1024x768) e `ipad --horizontal` (1194x834), contra `next start` (`--url http://localhost:3102`), en `en` y `es`.

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs --capturas-comparar <base de T0>` (escritorio 1440x900) | Las capturas a 0 px frente a la base de T0, `currentSrc` igual, consola 0; las invariantes, las mismas que en T0 |
| CA2 | `node scripts/medir-carrusel.mjs --geometria … --comparar <base de T0>` | 0 px en las cinco posiciones del carrusel de escritorio |
| CA3 | En los dos perfiles de iPad en horizontal, `matchMedia(MOVIL_QUERY).matches` y `esMovilAlCargar()` | `true`; y en un contexto de escritorio con `hasTouch: false` a 1024x768 y 1194x834, `false` |
| CA4 | Diagnostico en los dos perfiles, seccion `landing-movil` | Verde; ningun `<canvas>` de `GLSurface` en `/` ni en `/album/america`; sin Lenis (`html.lenis` ausente) |
| CA5 | `landing-movil`, 40 arrastres de 450 px | `scrollY` sigue creciendo (al menos 3 vueltas), nunca mas de 3 × 31 fotos en el DOM, 0 frames > 50 ms a CPU x1 |
| CA6 | Seccion `album-movil` y «fotos enteras» en los cuatro albumes | Verde; toda foto entera, sin deformar (< 1 %) y con alto ≤ el del viewport |
| CA7 | `/albums` en los dos perfiles | Monta el carrusel horizontal (no `window.__tira`); `scrollHeight === clientHeight` y `scrollWidth === clientWidth`; el titulo del album abierto y su bloque de info dentro de `visualViewport.height`, tambien con el alto reducido en 70 px (las barras de Safari, que la emulacion no tiene) |
| CA8 | Gestos del diagnostico en `/albums`, los dos perfiles | «deslizar cambia de album» ok (hoy falla en `ipad --horizontal`, M8 de `docs/ESTADO.md`); 0 frames > 50 ms en el deslizamiento a CPU x1 |
| CA9 | Secciones `navegacion` y `atlas-movil` en los dos perfiles | Verdes: el `+` y el panel; el atlas a `100dvh` sin scroll de pagina, con la hoja que decida Javi (pregunta 4) |
| CA10 | Diagnostico en `iphone`, `iphone-max`, `ipad-mini`, `ipad` (vertical) e `iphone --horizontal` | Las mismas invariantes que en T0, sin fallos nuevos |
| CA11 | Javi en su iPad mini en horizontal, sobre la preview | Al llegar a `/albums` se ve el nombre del album sin hacer scroll y la pagina no se mueve en vertical; el landing no se acaba; «va fluido» |

## Preguntas abiertas

1. **Que cuenta como tablet.** Propuesta: toda pantalla con `pointer: coarse` en horizontal hasta 1366 px de ancho (el iPad Pro de 12,9"), ademas de lo que ya entra. ¿O solo hasta 1194 px (iPad Pro 11, iPad Air), dejando el de 12,9" en escritorio?
2. **La unidad en horizontal.** Los diseños moviles de vertical miden en `--u` = `100vw/390`: en un iPad en horizontal (1024 a 1194 px de ancho, 768 a 834 de alto) las fotos saldrian enormes y no cabrian en el alto. Opciones: (a) la unidad del vertical calculada sobre el lado corto, como si el iPad estuviera de pie, con el contenido centrado; (b) el diseño del telefono en horizontal (`movil-h:`, unidad de 1 px), escalado al alto del iPad. Recomiendo (a) para la tira y el album, que asi son identicos a como ya los ves en vertical. ¿Tienes un frame para esto en `docs/referencias/movil/`?
3. **El landing en horizontal.** El generador movil tiene dos juegos de posiciones: el vertical («A») y el del telefono en horizontal (`--xh/--yh/--wh`, `src/motion/landingLayoutMovil.ts`). ¿Cual usa el iPad en horizontal?
4. **El atlas.** La spec 027 dejo a proposito el visor lateral del escritorio para el iPad en horizontal. ¿Pasa a la hoja a la derecha (la del telefono en horizontal) o se queda el visor lateral?
5. **Girar el iPad.** Hoy el camino movil (sin GL ni Lenis) se decide una vez al cargar (`src/lib/movil.ts:1-6`); con esta spec el iPad es movil en las dos orientaciones, asi que girarlo ya no cambia de camino. Lo que si cambia en vivo es el CSS (vertical ↔ horizontal). Confirmar que no hace falta nada mas.
6. **El bloque de info del carrusel en un iPad real.** El fallo de alto solo se ve en Safari con sus barras; la emulacion da el alto entero. CA7 lo simula quitando 70 px, pero la prueba de verdad es CA11.
7. **El carrusel horizontal en el iPad:** ¿igual que en escritorio (diapositivas de 500 px de alto) y solo encajado en el alto visible, o mas pequeño si no cabe? Y la navegacion de `/albums`: con el resto del iPad en movil, ¿el `+` arriba a la derecha (como en las demas rutas) o la cabecera de escritorio? Propuesta: el `+`, para que sea igual en todo el iPad.
