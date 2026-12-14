# Plan 029 · El iPad en horizontal con el diseño movil

- **Spec:** `spec.md` (aprobada el 2026-12-14; plan aprobado por Javi el mismo dia)

## Enfoque

Una tercera consulta, **tableta en horizontal**: `(pointer: coarse) and (orientation: landscape) and (min-height: 501px) and (max-width: 1366px)`. Se suma como clausula nueva a `MOVIL_QUERY` y a `MOVIL_H_QUERY` (`src/lib/movil.ts:13-16`) y a las variantes `movil` y `movil-h` de `src/app/globals.css:19-28`, que siguen identicas entre si (lo comprueba `scripts/lib/navegacion.mjs:31-32`). Con eso, todo lo que ya cuelga de `movil:`/`movil-h:` y de `useEsMovil` (sin `GLSurface` ni Lenis en el landing y el album, landing infinito con `--xh/--yh/--wh`, el `+`, la hoja del atlas a la derecha) le llega al iPad en horizontal sin tocar esos componentes. Fuera de la consulta no cambia ningun CSS efectivo, asi que el escritorio queda igual (CA1, CA2).

La excepcion es el carrusel. Una variante nueva `tableta-h:` (solo la clausula nueva) y su cadena `TABLETA_H_QUERY`, mas un hook en vivo `useTabletaH()` como `useModoAtlas` (`src/lib/movil.ts`). `CarruselAlbumes` monta `AlbumsCarousel` cuando `useTabletaH()` es cierto, la tira cuando `useEsMovil()` lo es y no hay tableta horizontal, y el de escritorio en lo demas; al girar, cambia de uno a otro. El album abierto pasa de uno al otro por un modulo pequeño (`src/motion/albumAbierto.ts`, una variable con el slug): cada carrusel lo escribe al cambiar de album y lo lee al montarse, por detras del `savedSlug` de la transicion, que manda si existe.

El carrusel de escritorio en la tableta se **escala entero** con un factor `k = min(1, altoVisible / 900)` (900 es el alto de referencia de escritorio, donde la composicion cabe): un envoltorio con `transform: scale(k)` desde el centro y un ancho de `100vw / k`, solo bajo `tableta-h:` (en escritorio `k` no existe y el arbol es el mismo). La fisica sigue en px de escritorio: el ancho que lee (`window.innerWidth`, `src/motion/AlbumsCarousel.tsx:463`) pasa a `innerWidth / k` y los arrastres se dividen por `k`. Asi las proporciones son las de escritorio a ± 1 % (CA7) sin tocar `carouselGeometry.ts`. `altoVisible` sale de `visualViewport.height` y se recalcula en `resize`. Se descarto reescalar `SLIDE_HEIGHT`, `S` y los huecos: toca la geometria que la spec 012 dejo medida al pixel.

El gesto (CA8, M8): en `ipad --horizontal` hoy deslizar no cambia de album. Primero se mide por que (T0); la hipotesis es `touchAction: "pan-y"` (`src/motion/AlbumsCarousel.tsx:906`) mas la distancia del gesto del harness. Si hay que cambiar `touch-action`, va bajo `tableta-h:`.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/lib/movil.ts` | modificar | La clausula de tableta en horizontal en `MOVIL_QUERY` y `MOVIL_H_QUERY`; `TABLETA_H_QUERY` y `useTabletaH()` en vivo |
| `src/app/globals.css` | modificar | La misma clausula en `movil` y `movil-h`; variante nueva `tableta-h` |
| `src/motion/CarruselAlbumes.tsx` | modificar | Elige por `useTabletaH()` y `useEsMovil()` |
| `src/motion/albumAbierto.ts` | crear | El slug del album abierto, compartido entre los dos carruseles |
| `src/motion/AlbumsCarousel.tsx` | modificar | Lee y escribe `albumAbierto`; bajo `tableta-h:`, visible pese a `movil:invisible`, el envoltorio escalado, el ancho logico y los arrastres divididos por `k`, el contador en su sitio |
| `src/motion/TiraAlbumesMovil.tsx` | modificar | Lee y escribe `albumAbierto` |
| `src/app/[lang]/albums/page.tsx` | revisar | Ya es `movil:h-[100dvh]` y oculta la cabecera bajo `movil:`; solo si T3 lo pide |
| `scripts/lib/*.mjs`, `scripts/diagnostico.mjs` | modificar | Las secciones que tratan `ipad --horizontal` como escritorio (el carrusel, la hoja del atlas, las capturas); CA3, CA7 y CA7b |
| `CLAUDE.md`, `docs/design-spec-v2.md` | modificar al cierre | «never an iPad in landscape» y el visor lateral del atlas en el iPad |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| El diseño del telefono en horizontal se hizo para 390 px de alto: en el iPad (768-834) las fotos del landing o del album quedan pequeñas o grandes | Alta | Medio | T0 lo mide; T2 enseña capturas a Javi antes de ajustar nada (es su «prueba») |
| Algo que hoy cuelga de `movil-h:` con medidas de telefono (SUQUIA a 96 px, la barra del album, la hoja del atlas) queda raro a 1024 px | Media | Medio | Capturas de las 6 rutas en T2, una a una |
| Un portatil tactil con `pointer: coarse` como principal entra en la consulta | Baja | Bajo | Es una tablet a efectos practicos; CA3 comprueba el escritorio sin tactil |
| Escalar con `transform` el carrusel deja los arrastres o el clic en la diapositiva desplazados | Media | Alto | `getBoundingClientRect` ya incluye la escala; los deltas se dividen por `k`; CA8 y un clic medido en T3 |
| Al girar, desmontar un carrusel y montar el otro da un salto o errores | Media | Medio | CA7b, con `next start` |
| La consulta en dos sitios se desincroniza | Baja | Alto | `navegacion.mjs` ya falla si `globals.css` no contiene las cadenas de `movil.ts` |

## Vuelta atras

- **Rama:** `feat/029-ipad-horizontal-movil`
- **Como se revierte:** `git revert` de los commits de la rama; o quitar la clausula de tableta de las dos consultas, que devuelve el iPad en horizontal al escritorio.
- **Que invariante avisaria de que esto ha roto algo:** las capturas de escritorio a 0 px (CA1) y la geometria del carrusel (CA2); `navegacion` si las consultas se separan; `landing-movil`, `album-movil` y `atlas-movil` en los perfiles de siempre (CA10).

## Verificacion

- **T0:** base de escritorio (`--capturas-guardar`), geometria del carrusel y todos los perfiles, incluidos `ipad-mini --horizontal` e `ipad --horizontal`, contra `next start`. Salidas `2026-12-14_029-t0-*.txt` en el scratchpad, para copiar a `evidencia/`.
- **Cada T:** su comprobacion en `tasks.md`.
- **Cierre:** CA1 a CA10 contra `next start` en `en` y `es`; CA11, Javi en el iPad mini sobre la preview.
