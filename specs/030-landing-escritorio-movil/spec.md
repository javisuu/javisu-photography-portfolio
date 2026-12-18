# Spec 030 · El landing de escritorio, mas parecido al movil

- **Estado:** Descartada (Javi, 2026-12-18: «no me convencen, creo que cerraremos esta spec como abortada», tras ver D2 sin solapes, las variantes densas E1-E3 y el diseño del iPad tumbado en escritorio). Aprobada antes el mismo dia («apruebo»).
- **Fecha:** 2026-12-17
- **Requiere decision de Javi:** Si (motivo: scroll infinito, porque cambia la longitud del bucle de Lenis; GLSurface, porque cambia cuantas texturas sube y cuantas fotos entran en el monton de la entrada; y choca con el spec, ver abajo)

## Problema

Javi (2026-12-14, al aprobar la spec 029) quiere un landing de escritorio mas parecido al del movil: **mas fotos y mas pequeñas**, conservando `GLSurface` y todo lo demas del escritorio. Esta spec se dejo fuera de la 029 a proposito (`specs/029-ipad-horizontal-movil/spec.md`, «Fuera de alcance»).

Hoy los dos landings son distintos:

- **Escritorio:** las 15 fotos destacadas (`isFeatured`, `getFeaturedPhotos()` en `src/data/photos.ts:526`, montadas desde `src/app/layout.tsx:48`), en una composicion escrita a mano para 1440x900 (`LANDING_LAYOUT`, `src/motion/LandingComposition.tsx:231-247`): de 15 a 31 vw de ancho, una secuencia de 320 vh (`SEQUENCE_HEIGHT_VH`, `:63`) repetida dos veces (`COPIES`, `:83`) para el bucle infinito de Lenis (`useLenis({ infinite: true }`, `:376`), pintadas por `GLSurface` con la curvatura del landing (`BEND_DEPTH = 1`, `:59`). Cada foto lleva su numero debajo (`:1101`) y hay un contador `01 / 15` (`:1197`). El design spec dice «9–10» fotos con «2–3 on screen at a time» (`docs/design-spec-v2.md` §1); cuantas se ven hoy a la vez a 1440x900: SIN VERIFICAR (lo mide T0).
- **Movil (spec 025):** las 31 fotos, en una composicion generada desde una semilla (`SEMILLA_MOVIL`, `src/motion/landingLayoutMovil.ts:60`), del 20 al 28 % del ancho para una 3:2 en cuatro tamaños y huecos de 11–20 u (rango «A», `RANGO_MOVIL`, `:42`), 8–14 fotos a la vez, sin numero bajo cada foto (el contador `NN / 31` si sigue, `src/motion/LandingComposition.tsx:1199-1202`), vueltas que se reciclan (`src/motion/LandingMovil.tsx`).

## Objetivo

A 1440x900, el landing de escritorio enseña mas fotos a la vez y mas pequeñas, con el aire y la ligereza del de movil, sin perder nada de lo que solo tiene el escritorio: `GLSurface` con su curvatura, Lenis y su bucle infinito, la entrada en monton, el parallax, SUQUIA con su blend, el descriptor, la navegacion y `CREDITS`. Ni el movil ni el resto de paginas cambian.

## Fuera de alcance

- El landing movil, en cualquier orientacion y en la tableta (`movil:`, `movil-h:`, `tableta-h:`), y su capa `LandingMovil.tsx`.
- El wordmark (`DecipherWordmark.tsx`) y su descifrado.
- El carrusel, el album, el atlas, About y Credits.
- El hover de las fotos («image hover rule», pendiente en `CLAUDE.md`): su propia spec.
- B14 (scroll durante la entrada) y B2 (la entrada al recargar en escritorio).

## Zonas afectadas

- [x] Landing (`src/motion/LandingComposition.tsx`; quiza un generador de escritorio junto a `src/motion/landingLayoutMovil.ts`)
- [ ] Wordmark (`src/motion/DecipherWordmark.tsx`): no se toca, pero las fotos pasan bajo su blend y la composicion debe seguir respetando su banda
- [ ] Carrusel de albumes (`src/motion/AlbumsCarousel.tsx`)
- [ ] Pagina de album (`src/motion/AlbumPhotos.tsx`)
- [ ] Atlas (`src/app/[lang]/atlas/`)
- [x] Renderizador GL (`src/motion/GLSurface.tsx`): no se edita, pero el landing le pasa mas nodos (hasta 31 por copia frente a 15)
- [x] Datos (`src/data/photos.ts`): solo si cambia que fotos entran (las 31, o `isFeatured` ampliado)
- [x] Diagnostico: una medida del landing de escritorio (fotos a la vez, tamaños, huecos, bucle)

## Choca con el spec

Si. `docs/design-spec-v2.md` §1 fija el landing de escritorio en «9–10» fotos, «spaced so 2–3 are on screen at a time», cada una «≤ 70vh», con su numero debajo y «min ~60px» de aire entre vecinas. Mas fotos y mas pequeñas cambia al menos las dos primeras. Al cerrar la spec se reescribe §1 con lo que Javi decida. Las reglas duras de `CLAUDE.md` no chocan: las fotos siguen enteras y cabiendo en un alto, en color, sin parallax de cursor (el parallax es de scroll), y `prefers-reduced-motion` sigue como hoy.

## Criterios de aceptacion

Los rangos de CA3 y CA4 los fija Javi en T de diseño (preguntas 1 a 3), eligiendo entre propuestas en capturas, como el rango «B» de la tableta en la spec 029; hasta entonces son marcadores.

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs --capturas-comparar <base de T0>` (escritorio 1440x900) | Consola 0 en las 6 rutas; las capturas de `/albums`, el album, el atlas y sus estados, a 0 px; la del landing cambia (es el objetivo) y se guarda como base nueva; las invariantes de T0 sin fallos nuevos (blend sin ancestros que lo rompan, `SUQUIA` en reposo, ninguna `.landing-photo` a opacidad 0, buffer del canvas igual a su caja por el dpr) |
| CA2 | `node scripts/medir-carrusel.mjs --geometria … --comparar <base de T0>` | 0 px en las cinco posiciones (el carrusel no cambia) |
| CA3 | Seccion nueva del diagnostico, `landing-escritorio`, a 1440x900 y a 1280x800, en 10 posiciones de scroll a lo largo de una vuelta | Rango D2: 7-10 fotos visibles a la vez a 1440x900; ancho de cada foto entre 13·√(r/1,5) y 18·√(r/1,5) vw (r, su proporcion; tope 38 vw); ninguna se solapa con otra, contando su numero, en reposo y a lo largo de la vuelta con el parallax; aire minimo entre vecinas de 2 vw (marcador: lo confirma Javi con las capturas de T1; el design spec pedia ~60 px); ninguna dentro de la banda de la cabecera con `scrollY` 0 |
| CA4 | La misma seccion: rueda hasta recorrer 3 vueltas enteras | El bucle no se acaba ni salta: `scrollY` sigue creciendo o envuelve sin que ninguna foto visible cambie de sitio entre dos fotogramas mas de lo que mueve la rueda |
| CA5 | Seccion `entrada /` del diagnostico (escritorio, cache vacia, 3 repeticiones) | 0 frames > 50 ms; el monton se forma con todas las fotos de la primera pantalla, sin tope (P5); llega al reposo en no mas de lo medido en T0 + 70 ms por cada participante de mas (`PILE_JOIN_MIN_GAP_MS`, el espaciado entre uniones) + 10 %. No aparece el contador `NN / NN` de escritorio y cada foto conserva su numero (P4) |
| CA6 | Secciones de fallo forzado de GL (`fallo de textura forzado`, `bitmap vacio forzado`, `contexto perdido forzado`) en escritorio | Las mismas fotos visibles con el fallo que sin el, y el landing cae entero al DOM como hoy |
| CA7 | Seccion `barra de scroll` y `fotos enteras` | Sin barra de pagina; cada foto del landing con su proporcion natural (< 1 % de desviacion) |
| CA8 | `node scripts/diagnostico.mjs --url <next start> --dispositivo <perfil>` en `iphone`, `iphone-max`, `ipad-mini`, `ipad`, `iphone --horizontal`, `ipad-mini --horizontal` e `ipad --horizontal` | Las mismas invariantes que en T0, sin fallos nuevos: el movil no cambia |
| CA9 | Escritorio con `--cpu 4`, rueda continua por el landing | Frames > 50 ms no peor que en T0 (la medida exacta la define el plan) |
| CA10 | Javi, en su navegador de escritorio, sobre la preview de Vercel | «Mas fotos y mas pequeñas», el landing sigue fluido y la entrada se ve como hoy; visto bueno a ojo |

## Decisiones de Javi

Respuestas del 2026-12-17 (testimonio en la conversacion: «la idea es cambiar la posicion y añadir nuevas imagenes a la landing en ordenador, el contador lo quitaria y los nuevos los dejaria, pondria todas las fotos. No pongas tope en la entrada»):

- **P1, que fotos:** las 31, todas. Se deja de filtrar por `isFeatured` en el landing de escritorio.
- **P4, numeros y contador:** se quita el contador (`01 / 15`, `src/motion/LandingComposition.tsx:1197`); el numero bajo cada foto se queda. Lectura de «los nuevos los dejaria» como «los numeros»: pendiente de que Javi la confirme.
- **P5, la entrada:** sin tope. Forman el monton todas las fotos cuya posicion final cae en la primera pantalla.
- **Posicion:** la composicion cambia (no se conserva `LANDING_LAYOUT`).

Respuestas del 2026-12-17, segunda tanda (testimonio: «1. vale 2. generada 3. si»):

- **P2, tamaño y cuantas a la vez:** se eligen a ojo entre 2 o 3 rangos en capturas a 1440x900, como el «B» de la tableta.

Tercera tanda, 2026-12-17 (testimonio: «d2, los numeros si»):

- **P2:** **D2**: 13-18 u de ancho para una 3:2 (1 u = 1 vw), en cuatro tamaños, huecos de 6-10 u, con el generador del movil (`componerLandingMovil`, semilla 25). En la maqueta a 1440x900: 7-10 fotos a la vez, de 115 a 286 px de ancho, alto maximo 262 px, una vuelta de 3503 px (3,9 pantallas). Frente a D1 (11-15 u, 8-12 a la vez) y D3 (15-21 u, 6-9). Maquetas estaticas, sin `GLSurface` ni parallax: `030-rangos/` del scratchpad de la sesion (`rangos.mjs`, `informe.txt`, `D1-3.png`, `D2-3.png`, `D3-3.png`), por copiar a `evidencia/`.
- **P4 confirmada:** el numero bajo cada foto se queda; el contador se quita.
- **P3, composicion:** generada desde una semilla, como el movil, respetando la banda de SUQUIA y la de la cabecera.
- **P6, el bucle:** una vuelta es la seleccion entera (las 31) una vez.

## Preguntas abiertas

1. ~~**Que fotos**~~ Respondida: las 31.
2. **Cuantas a la vez y de que tamaño:** ¿enseño dos o tres rangos en capturas a 1440x900 (por ejemplo del 12 al 18 vw y del 15 al 22 vw) para que elijas, como el «B» de la tableta?
3. ~~**Composicion**~~ Respondida: generada desde semilla.
4. ~~**Numeros y contador**~~ Respondida: fuera el contador de escritorio, se quedan los numeros (confirmado). El contador del movil no se toca.
5. ~~**La entrada**~~ Respondida: sin tope, todas las de la primera pantalla.
6. ~~**El bucle**~~ Respondida: una vuelta son las 31 una vez.

## Descarte (2026-12-18)

Javi vio cinco composiciones generadas para el escritorio y no lo convencio ninguna: D2 sin solapes (`030-t1/`), E1-E3 con solapes y mas densas (`030-t1b/`, 10-24 fotos a la vez) y el rango «B» del iPad tumbado escalado al escritorio (`030-t1c/`, 8-11 a la vez). El landing de escritorio se queda como esta (15 destacadas, `LANDING_LAYOUT`). Lo que queda de la spec: la medida del bucle y de la rueda continua (`scripts/lib/landingEscritorio.mjs`, CA4 y CA9) y el defecto que encontro, B19. El generador (`src/motion/landingLayoutMovil.ts`) vuelve a su estado de T0, con las composiciones moviles identicas al JSON de T0 (`030-t0/composiciones-descartada.json`).
