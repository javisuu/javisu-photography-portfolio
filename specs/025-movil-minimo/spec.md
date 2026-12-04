# Spec 025 · Movil minimo: sin barra, menu y landing infinito

- **Estado:** Implementada en emulacion (2026-12-04), con CA15 pendiente (Javi en el iPhone 13 y el iPad mini) y CA11 a CPU x4 por decidir (1 frame de 50,1 ms). Aprobada por Javi el 2026-12-02 («vale», tras las respuestas; incluye el si al scroll infinito del landing en movil)
- **Fecha:** 2026-12-02
- **Requiere decision de Javi:** Si (motivo: scroll infinito del landing en movil, que la spec 021 dejo finito; choca con las specs 020 y 021)

## Intencion (Javi, 2026-12-02)

> «la landing no me convence y la barra de abajo la suprimiria, creo que en el diseño movil se premia la simplicidad. Ademas las fotos del landing las haria mas pequeñas con el fin de poder poner mas cantidad, y las pestañas de creditos about y etc. acceder por medio de un menu. No se puede hacer el scroll infinito en movil como hace gregor colliene en su pagina version movil?»

Respuestas del mismo dia:
- **Pagina de album:** la barra de album (`← Albums`, flechas y `06 / 09`) si le gusta. Lo que no quiere es que arriba del todo aparezca la barra con About me, Albums y Atlas.
- **Orden:** primero el landing, despues el carrusel (enmienda 2 de la 024).

## Referencia medida: gregorcollienne.com en movil

Medido el 2026-12-02 en el iPhone 13 emulado (Chromium, toques CDP de 450 px). Salida en el scratchpad: `2026-12-02_025-referencia-gregor-collienne.json`, y capturas en `gregor/`.

- **Scroll nativo:** sin Lenis, sin canvas y sin contenedor propio de scroll. Es el documento el que se desplaza (`body` con `overflow: hidden auto`).
- **Infinito por anadido:**
  - empieza con 70 fotos en un documento de 4435 px;
  - al acercarse al final anade otras 70: 8712 px y luego 12 988 px;
  - `scrollY` nunca salta hacia atras;
  - el DOM crece (359 → 919 nodos en 25 deslizamientos).
- **Fotos pequenas:** entre 84 y 104 px de ancho en 390, es decir el 22–27 % del ancho.
  - **Sin solaparse:** caben de 11 a 13 a la vez.
  - Se reparten en una reticula escalonada de cinco columnas, y algunas sangran por los lados.
- **Nombre fijo en el centro:** las fotos pasan por encima. El menu se abre desde un `+` arriba en el centro.

## Problema

Hoy, en movil:
- **Hay una barra inferior en todas las rutas.** Ocupa 78 px en vertical y 57 px en horizontal (`src/components/movil/BarraMovil.tsx:78-82`), con About me, Albums y Atlas. Cada pagina le reserva su hueco: `movil:pb-[78px]` en `src/app/about/page.tsx:27`, `album/[slug]/page.tsx:35`, `albums/page.tsx:27`, `atlas/page.tsx:52` y `credits/page.tsx:19`. Javi dice que le quita protagonismo a las fotos.
- **El landing es finito:** una sola pasada de las 15 fotos, con la copia oculta (`src/motion/LandingComposition.tsx:971`, spec 021, CA9).
  - Las fotos ocupan del 40 al 65 % del ancho, unas cinco por pantalla (`src/motion/landingLayoutMovil.ts:8-11`, CA4 de la 021).
  - Al llegar al final se abre el panel (`LandingComposition.tsx:874-898`, CA13 de la 021).
- **El menu completo solo se abre desde el landing**, tocando SUQUIA (`LandingComposition.tsx:1186-1203`). En el resto de rutas, la unica navegacion es la barra.

## Objetivo

En movil no queda barra general. Se navega desde un menu accesible en todas las rutas, y la pagina de album conserva su barra de album una vez pasado el titulo.

El landing muestra fotos mas pequenas y mas numerosas, en un scroll nativo que no termina nunca.

## Fuera de alcance

- **El escritorio y el iPad en horizontal:** todo cuelga de `movil:` y `movil-h:`, y las capturas de escritorio quedan a 0 px.
- **El carrusel de `/albums`:**
  - va en la enmienda 2 de la 024;
  - aqui solo pierde la barra y el hueco que le reservaba;
  - el bloque de informacion y la tira no se recolocan.
- **La pagina de album, mas alla de la barra:** las fotos, el pie y NEXT ALBUM no cambian.
- **El wordmark:** SUQUIA a 20vw en vertical y a 96 px en horizontal, su llegada y el blend `difference`. Las fotos nuevas siguen siendo hermanas de las de hoy, dentro del mismo contenedor; ninguna pasa a ser ancestro del `<h1>`.
- **`GLSurface` y Lenis en el landing movil:** siguen sin montarse (spec 021).
- **El cambio de idioma EN · ES:** espera a su propia spec.

## Zonas afectadas

- [x] Landing (`src/motion/LandingComposition.tsx`, `src/motion/landingLayoutMovil.ts`, `src/app/globals.css`)
- [ ] Wordmark: no se toca su codigo; CA11 de la 021 lo vigila
- [ ] Carrusel de albumes: solo el hueco de la barra en `src/app/albums/page.tsx` y la altura del contador en `src/motion/AlbumsCarousel.tsx:971`
- [x] Pagina de album: la barra de album sigue; desaparece la barra general de arriba del todo (`BarraMovil.tsx`)
- [x] Navegacion movil (`src/components/movil/BarraMovil.tsx`, `PanelMovil.tsx`, un disparador del menu nuevo)
- [x] `/about`, `/atlas`, `/credits`: solo el `pb` reservado
- [ ] Renderizador GL
- [ ] Datos (`src/data/photos.ts`): solo si la respuesta a la pregunta 2 es «las 31»

## Choca con el spec

- **Spec 021, respuesta 4 («Finito + panel»), y CA9 y CA13:** el landing pasa a infinito y el panel deja de abrirse al final, porque ya no hay final. Es una zona protegida: requiere el si de Javi a esta spec.
- **Spec 021, CA4:** el ancho de las fotos (40–65 %) pasa al rango de la pregunta 1.
- **Spec 020:** la barra «siempre» desaparece y el menu deja de abrirse solo desde SUQUIA. Se mantiene la barra de album pasado el titulo. Su enmienda 1 (`← Suquia` como unica vuelta al landing en `/albums` y `/credits`) queda cubierta por el menu (pregunta 4).
- **`docs/design-spec-v2.md` §1 y §6:** describen la barra y el landing finito en movil. Se actualizan en el cierre.
- **Reglas duras de `CLAUDE.md`:** ninguna. Las fotos siguen enteras, en color y en su proporcion; solo se mueve con `transform` y `opacity`, y se respeta `prefers-reduced-motion`.

## Criterios de aceptacion

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs` (escritorio, con build) | Ningun fallo nuevo frente a la linea base de T0 |
| CA2 | `node scripts/diagnostico.mjs --capturas-comparar <linea base de T0>` | Las seis rutas de escritorio a 0 px; `currentSrc` del landing igual |
| CA3 | Seccion `navegacion`, los cinco perfiles: `/`, `/about`, `/albums`, `/atlas`, `/credits` y `/album/america` con `scrollY` 0 | Ningun `[data-barra-movil]` visible (`display: none` o fuera del arbol). Ningun `<main>` con `padding-bottom` reservado para la barra (0 px) |
| CA4 | Seccion `navegacion`, `/album/america`: scroll hasta pasar la cabecera, y vuelta a 0 | Pasada la cabecera, la barra de album visible con `← Albums`, las flechas y `NN / total`, como en la 020. Las flechas mueven `NN`. De vuelta arriba, ninguna barra visible |
| CA5 | Seccion `navegacion`, las seis rutas de CA3, con la pagina desplazada a media altura | El disparador del menu (un icono arriba a la derecha) es visible, mide ≥ 44 × 44 px y queda dentro del viewport. Un toque abre el panel (`aria-expanded` true). Desde el panel se llega a About me, Albums, Atlas, Credits y al landing. Con el panel abierto, la pagina no se desplaza (arrastre de 1000 px: `scrollY` igual). La cruz, arriba, ocupa ≥ 44 × 44 px; al tocarla el panel se cierra, la ruta es la misma y `scrollY` es el de antes de abrirlo. `← Suquia` ya no esta en `/albums` ni en `/credits` |
| CA6 | Invariantes de siempre, los cinco perfiles | Blend sin ancestros que lo rompan y wordmark «SUQUIA». El disparador del menu no es ancestro del `<h1>` |
| CA7 | Seccion `landing-movil`, `iphone` e `iphone-max` | Ninguna foto por encima del 40 % del ancho, y al menos tres tamanos distintos (rango exacto en el plan). En `ipad-mini` e `ipad`, la misma fraccion del ancho ± 1 % que en `iphone`. Sin numero bajo las fotos y sin la etiqueta `CREDITS` girada |
| CA8 | Seccion `landing-movil`, los cinco perfiles, en reposo y tras 1, 2 y 3 alturas | Entre 8 y 14 fotos intersecan el viewport en vertical. Ninguna sale por la izquierda ni por la derecha (`left ≥ 0`, `right ≤ innerWidth`). Las columnas no se repiten: no hay tres fotos seguidas con el mismo `left` ± 2 px |
| CA9 | Seccion `landing-movil`: 40 deslizamientos de 450 px | Sin final: `scrollY` sube siempre y no salta hacia atras. `scrollHeight − scrollY − innerHeight` nunca baja de 1 alto de pantalla. El orden de las fotos se repite en el mismo orden en cada vuelta |
| CA10 | Seccion `landing-movil`, durante CA9 | Sin Lenis (`<html>` sin la clase `lenis`) y sin canvas. Un arrastre de N px sin inercia mueve `scrollY` N ± 2 px. El numero de `.landing-photo` en el DOM no pasa de un tope (plan) |
| CA11 | `--dispositivo iphone --cpu 4`, seccion `landing-movil`: arrastre por toque de 3 s, en la primera vuelta y despues de 3 vueltas | 0 frames > 50 ms en los dos tramos, incluido el momento en que se anade una vuelta |
| CA12 | «Fotos enteras», los cinco perfiles, en `/` y en los cuatro albumes | Proporcion de cada foto < 1 % o ≤ 1 px |
| CA13 | Seccion `landing-movil`, `iphone --horizontal` | Ninguna foto de mas de la altura de la pregunta 1 en horizontal, ni fuera de la franja de 47 px. Infinito, como en CA9 |
| CA14 | Seccion `landing-movil` con reduced motion | Sin parallax (todas 1,0 ± 0,01 frente al scroll), y el panel entra en un fundido de 200 ms |
| CA15 | Javi en su iPhone 13 (vertical y horizontal) y su iPad mini, sobre la preview de Vercel | Visto bueno a ojo. Es el unico criterio a ojo y no sustituye a ninguno de los anteriores |

## Respuestas de Javi (2026-12-02)

1. **Composicion (preguntas 1, 2 y 3):**
   - «Las fotos no mantienen un orden tan preestablecido como Gregor»: nada de reticula, se reparten de forma libre como hoy.
   - «En principio no se recortan»: siempre enteras dentro de la pantalla, sin sangrar por los lados (sigue CA3 de la 021).
   - «Su separacion puede ser mayor o menor, asi como su tamano (no tan grandes como lo estan ahora)»: tamanos y huecos variables, y todas mas pequenas que el 40–65 % de hoy.
   - «Podriamos barajar anadir mas fotos»: la composicion se escribe para N fotos y no depende de cuantas son. Arranca con las 31 del archivo, solo en movil, si el coste de carga medido en el plan es asumible. Si no, sigue con las 15 destacadas.
2. **Menu (pregunta 4):**
   - «Una pantalla temporal y minimalista, incluso con un icono en vez de la palabra MENU, a no ser que se vea correctamente»: un icono, y `MENU` solo si el icono no se lee bien en el iPhone.
   - «Arriba una cruz y te devuelve a la pagina en la que estabas, sin complicaciones»: la cruz cierra el panel y la pagina queda exactamente donde estaba, con el mismo `scrollY`.
3. **Numero y `CREDITS` (pregunta 5):** «si», se quitan. El numero bajo cada foto y la etiqueta `CREDITS` girada desaparecen del landing movil.
4. **Scroll infinito en movil:** lo pide Javi (intencion de arriba), por la tecnica de anadido medida en la web de Gregor. Su visto bueno a esta spec es la decision sobre la zona protegida.

## Preguntas abiertas

Respondidas arriba. Quedan para el plan, con capturas para Javi:
- el rango exacto de tamanos;
- el icono del menu.

Texto original de las preguntas:

1. **Tamano de las fotos:**
   - Gregor las tiene al 22–27 % del ancho, sin solaparse y con 11–13 en pantalla.
   - Propuesta:
     - entre el 24 y el 34 % del ancho en vertical;
     - algo de solape, como ahora;
     - unas 10–12 por pantalla;
     - en horizontal, como mucho 160 px de alto.
2. **¿Que fotos?** Hoy el landing usa las 15 destacadas. Con 15 pequenas, la vuelta se repite cada pantalla y media o dos. Puede seguir con las 15, o pasar a las 31 del archivo solo en movil. Pasar a 31 hace mas grande la carga de cada ruta, porque el landing persistente serializa sus fotos en todas.
3. **Bordes:** ¿las fotos pueden sangrar por los lados, como en la web de Gregor, o quedan siempre enteras dentro de la pantalla, como hoy (CA3 de la 021)?
4. **El disparador del menu.** A la pregunta 1 respondiste «OK» sin elegir. Propuesta:
   - `MENU` fijo arriba a la derecha, en 12 px con espaciado, en todas las rutas;
   - en el landing, tocar SUQUIA sigue abriendolo tambien;
   - el panel anade `Suquia` arriba, para volver al landing, y `← Suquia` desaparece de `/albums` y `/credits`.
   - ¿Te vale, o prefieres un `+` arriba en el centro como Gregor?
5. **El numero bajo cada foto** del landing (`ETIQUETA_PX`, `landingLayoutMovil.ts:33`) y la etiqueta `CREDITS` girada del borde izquierdo (`LandingComposition.tsx:1114`): ¿se quedan, o los quita la simplicidad? Credits ya estara en el menu.
