# Plan 030 · El landing de escritorio, mas parecido al movil

- **Spec:** `spec.md` (respuestas de Javi el 2026-12-17: las 31 fotos, D2, generada, sin contador, con numeros, entrada sin tope, una vuelta = las 31). Plan aprobado por Javi el 2026-12-18 («apruebo»), con las dos decisiones abiertas: solape 0 con aire minimo («si a la colision y superposicion de fotos»; se confirma con las capturas de T1) y fuera la regla de 2,4x por debajo de 900 px («si a lo de ventanas estrechas»). El «si» cubre el scroll infinito y `GLSurface` en lo que describe este plan.

## Enfoque

El landing de escritorio deja la tabla escrita a mano (`LANDING_LAYOUT`, `src/motion/LandingComposition.tsx:231-247`) y usa **el generador del movil**, `componerLandingMovil` (`src/motion/landingLayoutMovil.ts`), con un rango propio, `RANGO_ESCRITORIO` = D2 (13-18 u, cuatro tamaños, huecos de 6-10 u), la misma semilla (25) y el mismo orden (`ordenMovil`): las 31 fotos, en el orden del movil. 1 u = 1 vw. Lo demas del escritorio no cambia de mecanismo: `GLSurface` con su curvatura, Lenis infinito con dos copias, parallax, entrada en monton, SUQUIA y su blend.

Tres cosas del generador no valen tal cual en escritorio, y se añaden como **opciones** con valores por defecto iguales a los de hoy, para que el movil siga dando la misma composicion al decimal (T1 lo comprueba comparando el JSON antes y despues):

- **Solape:** el movil deja tapar hasta un tercio de otra foto; en la maqueta D2 dos fotos se tocan (26 y 28, un 3 %) y el hueco minimo es de 6 px (`030-rangos/solapes.mjs`). En escritorio cada foto lleva su numero debajo y hay parallax: solape 0 y un **aire** minimo entre cajas, contando el numero (marcador: 2 u = 29 px; la deriva del parallax entre vecinas, unos 20 px por pantalla con `PARALLAX_STRENGTH` 0,12, se mide en T3 y el aire se enseña a Javi en T1).
- **Cabecera:** la vuelta empieza 8 u mas abajo para que con `scrollY` 0 ninguna foto este en la banda de la navegacion (como en la maqueta).
- **Profundidad:** el generador da 0,3-0,5 (la escala del movil); el escritorio hoy usa 0-0,6. Se usa la del generador y se mide en T3 que ninguna pareja se toque al hacer scroll.

En `LandingComposition`: la posicion de cada foto pasa de `vw`/`vh` a `vw` en los dos ejes; la secuencia, de `SEQUENCE_HEIGHT_VH` (320 vh) a la altura de la vuelta en `vw` (3503 px a 1440 de ancho); el contenedor sigue midiendo una vuelta mas `100vh` (la condicion del bucle de Lenis, comentario de `COPIES`, `:63-83`); `participatesInEntrance` e `itemHeightVh` pasan a la nueva unidad. `src/app/layout.tsx:48` pasa todas las fotos (`photos`) en vez de `getFeaturedPhotos()`; `isFeatured` se queda en los datos (no se borra nada de `photos.ts`). El **contador** de escritorio (`:1196-1198`) y su `focalIndex` se quitan; el del movil (`:1200-1202`) se queda. El **numero** bajo cada foto se queda.

**Carga:** hoy las 15 copias 0 van con `priority`. Con 31, solo las de la vuelta 0 que pueden caer en la primera pantalla (las mismas que participan en la entrada, a 1440x900 y a 1280x800) llevan `priority`; las demas, lazy. Las copias 1, lazy como hoy.

**Ventanas de escritorio de menos de 900 px:** hoy cada foto se agranda 2,4 veces (`globals.css:87-88`, `actualWidthVw`). Con la composicion generada eso solapa las fotos. Se quita esa regla y por debajo de 900 px se ve la misma composicion a escala, como el movil vertical en una tableta (Javi, 2026-12-18).

Se descarto copiar el generador en un fichero de escritorio aparte: dos copias del mismo algoritmo se separarian con el tiempo.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/motion/landingLayoutMovil.ts` | modificar | Opciones `solapeMax`, `aire` y `altoPie` (alto del numero) en `componerLandingMovil`, por defecto las de hoy; el movil no cambia |
| `src/motion/landingLayoutEscritorio.ts` | crear | `RANGO_ESCRITORIO` (D2), el desfase de la cabecera y la composicion de escritorio, pura y determinista (servidor y cliente iguales) |
| `src/motion/LandingComposition.tsx` | modificar | Fuera `LANDING_LAYOUT` y `buildLayout`; posiciones en `vw`; alto de la vuelta; participacion en la entrada; `priority` solo en la primera pantalla; fuera el contador de escritorio y `focalIndex`; `sizes` con los anchos nuevos |
| `src/app/layout.tsx` | modificar | `photos` en vez de `getFeaturedPhotos()` para el escritorio |
| `src/app/globals.css` | modificar | Fuera la regla de 2,4x por debajo de 900 px |
| `scripts/lib/landingEscritorio.mjs`, `scripts/diagnostico.mjs` | crear / modificar | Seccion `landing-escritorio` (CA3, CA4); lo que hoy cuente 15 fotos o el contador de escritorio |
| `CLAUDE.md`, `docs/design-spec-v2.md` §1 | modificar al cierre | 15 destacadas → 31 generadas, «7 de 15» participantes, contador, el rango D2 |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| Con solape 0 y aire, la composicion sale distinta de la maqueta D2 que eligio Javi | Alta | Medio | T1 rehace las capturas con la regla de escritorio y Javi las ve antes de tocar el landing |
| El parallax acerca dos vecinas hasta tocarse al hacer scroll | Media | Medio | CA3 mide a lo largo de la vuelta; si pasa, se sube el aire o se baja la profundidad, no se fija a 0 a mano |
| 62 nodos en `GLSurface` (hoy 30): mas texturas y mas decodificacion al montar | Media | Alto | Las fotos son mas pequeñas (`sizes` pide menos px); subidas ya escalonadas (`UPLOADS_PER_FRAME`); CA5 y CA9 contra T0 |
| La entrada tarda mas con mas participantes (70 ms de espaciado cada uno) | Alta | Bajo | CA5 ya lo descuenta; si Javi lo ve lento en CA10, se baja `PILE_JOIN_MIN_GAP_MS` (decision suya) |
| El bucle salta: la altura de la vuelta en `vw` frente al contenedor en `vh` | Media | Alto | La condicion es `scrollHeight - clientHeight` = vuelta: se mantiene con `calc(<vuelta>vw + 100vh)`; CA4 recorre 3 vueltas |
| El movil cambia sin querer al tocar el generador | Baja | Alto | JSON de las tres composiciones moviles identico antes y despues (T1); CA8 |
| Comprobaciones del diagnostico que asumen 15 fotos o el contador fallan | Media | Bajo | T0 las busca; se adaptan en T2, sin bajar lo que miden |

## Vuelta atras

- **Rama:** `feat/030-landing-escritorio-movil`
- **Como se revierte:** `git revert` de los commits de la rama. El generador no cambia el movil por si solo, y `LANDING_LAYOUT` vuelve con el revert.
- **Que invariante avisaria de que esto ha roto algo:** consola 0; un `<main>` visible; ningun ancestro del blend con transform/opacity/filter; `SUQUIA` en reposo; ninguna `.landing-photo` a opacidad 0; el buffer del canvas; sin barra de pagina; proporciones naturales (CA1, CA7); `landing-movil` en los siete perfiles (CA8).

## Verificacion

- **T0:** base de escritorio (`--capturas-guardar 030-capturas-base`), geometria del carrusel, entrada (3 repeticiones), rueda a CPU x4, los siete perfiles contra `next start`, JSON de las composiciones moviles. Salidas `2026-12-NN_030-t0-*` en el scratchpad, para copiar a `evidencia/`.
- **Cada T:** su comprobacion en `tasks.md`.
- **Cierre:** CA1 a CA9 contra `next start` en `en` y `es`; CA10, Javi en su navegador sobre la preview.
