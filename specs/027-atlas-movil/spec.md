# Spec 027 · Atlas en movil

- **Estado:** Implementada (2026-12-10; CA13, Javi: «me gusta» sobre la preview de `f52179b`). Aprobada el 2026-12-09 («si», con el plan), con las preguntas 1 a 4 respondidas el mismo dia
- **Fecha:** 2026-12-09
- **Requiere decision de Javi:** No por las cuatro zonas (el atlas es un canvas 2D propio, sin `GLSurface`, wordmark, blend ni scroll infinito: `src/motion/Atlas.tsx:913-921`). Si por las preguntas abiertas de diseño.

## Problema

En movil, `/atlas` es el de escritorio encogido. Javi lo pide el 2026-12-09: «El atlas para movil está? ... sigue sin caber toda la página entera, por lo que hay que scrollear un mínimo para centrarla bien».

Medido el 2026-12-09 en emulacion de iPhone 13 (390 × 664, dpr 3) y iPad Mini (768 × 1024, dpr 2) sobre `main` (`3420917`). Script y salida en el scratchpad: `027-hoy.mjs`, `2026-12-09_027-hoy.txt` y `027-hoy/iphone-visor.png`.

- **El visor tapa el globo (M6).**
  - El visor es el panel lateral de escritorio: `min(520, max(min(280, vw), 0,4·vw))` de ancho (`src/components/AtlasViewer.tsx:27-38`), a todo el alto (`:102`).
  - En el iPhone mide 280 de 390 px y deja 110 px de globo. En el iPad Mini mide 307 de 768 px.
  - Su `CLOSE` queda debajo del `+` del menu movil (captura `027-hoy/iphone-visor.png`): los dos van arriba a la derecha.
- **Etiquetas que se pisan.**
  - En reposo, en el iPhone, `VIEW ALL PHOTOGRAPHS` (x 84–265, y 630–648) pisa el credito de OpenStreetMap (x 68–136, y 633–647).
  - Con el visor abierto, `RESET VIEW` pisa el credito: la fila de botones se corre a `right: viewerW + 24` (`src/motion/Atlas.tsx:1608`) y en 110 px no cabe.
  - Ese credito es obligatorio por la licencia ODbL (`CLAUDE.md`, «Atlas»). Ya se vio en `specs/020-navegacion-movil/tasks.md` (T3).
- **No cabe en el alto real (M10).**
  - La pagina mide `h-screen` (`src/app/[lang]/atlas/page.tsx:56`), es decir `100vh`.
  - En Safari de iOS `100vh` es el alto con las barras recogidas, mayor que el visible. Javi tiene que hacer scroll para ver el atlas entero (`docs/ESTADO.md`, M10; testimonio del 2026-12-09).
  - La emulacion no lo ve: da `innerHeight` = alto del documento (664 = 664).
- **El canvas no limita el dpr (M5).**
  - El buffer es caja × `devicePixelRatio` (`src/motion/Atlas.tsx:921-926`): 1170 × 1299 en el iPhone.
  - Con CPU ×4, arrastrar dio 60 frames > 50 ms en el iPad Mini en vertical y 24 en el iPhone Max (`evidencia/2026-11-03_017-linea-base-chromium-ipad-mini-cpu4-atlas.txt:70`, `docs/ESTADO.md`, M5).
- **El globo empieza a 231 px** en el iPhone y a 281 en el iPad Mini, bajo el titulo de escritorio (`pt-28`, `src/app/[lang]/atlas/page.tsx:66`).

**El diseño existe:** Javi eligio «Atlas A · Hoja inferior» el 2026-11-16 (`docs/referencias/movil/README.md:22`; frames `Atlas.dc.html`, reposo, y `Atlas-A.dc.html`, visor abierto). Sus notas (`docs/referencias/movil/canvas.json:76-77`):

- **Reposo:** globo a pantalla completa, recortado por los lados. Arrastrar gira, pellizcar acerca, tocar un grupo acerca hasta separarlo. La pagina no hace scroll. Leyenda y credito fijos abajo.
- **Visor (A):** una hoja que sube desde abajo y ocupa el 56 % del alto (en el frame, desde y = 372 de 844). El globo sigue vivo arriba y nunca baja de un tercio del alto.
  - Arriba, un asa, `Close` a la izquierda y `14 / 31` a la derecha.
  - La foto entera, el titulo en cursiva (20 px), el lugar en versalitas espaciadas (12 px) y, a la derecha, el enlace al album (`Norte →`).
  - Abajo, una tira horizontal de miniaturas de 36 px de alto, con la actual marcada.
  - Con la hoja abierta, el credito de OSM va a la derecha, justo encima de la hoja.
- **Movimiento (A):**
  - la hoja sube en 380 ms (`translateY`);
  - el globo vuela al punto en 900 ms;
  - deslizar la foto en horizontal pasa a la siguiente (240 ms) y el globo vuela otra vez;
  - arrastrar la hoja hacia abajo la cierra;
  - reduced motion: fundidos, y el globo salta sin vuelo.

Los frames son de antes de la spec 025: llevan la barra inferior de navegacion, que ya no existe. Hoy la navegacion es el `+` arriba a la derecha (`src/components/movil/MenuMovil.tsx`).

## Objetivo

Bajo `movil:`, el atlas es el diseño A, con las decisiones de Javi del 2026-12-09 (seccion «Decisiones de Javi»):
- el globo llena la pantalla visible sin scroll de pagina;
- el visor es una hoja inferior que deja al menos un tercio de globo, con el punto de la foto a la vista; en el telefono en horizontal, una hoja a la derecha que deja al menos la mitad del ancho;
- ningun texto se pisa con otro ni con el `+`;
- el canvas no pasa de dpr 2.

El escritorio y el iPad en horizontal no cambian ni un pixel.

## Fuera de alcance

- El atlas de escritorio y el del iPad en horizontal (fuera de `movil:`): zoom, mascaras, grupos, recorrido, visor lateral y paso hover.
- Los datos (`src/data/photos.ts`, `src/data/atlas-zones.json`) y las mascaras de OSM.
- La logica del globo (proyeccion, zoom, inercia, deriva, vuelo): solo cambia donde se centra cuando la hoja esta abierta, y el limite del dpr.
- M7 (buffer a 300 × 150 en WebKit): es del harness o de Safari, SIN VERIFICAR; se mira en el dispositivo y, si sigue, en spec propia.

## Zonas afectadas

- [ ] Landing (`src/motion/LandingComposition.tsx` y alrededores)
- [ ] Wordmark (`src/motion/DecipherWordmark.tsx`)
- [ ] Carrusel de albumes (`src/motion/AlbumsCarousel.tsx`)
- [ ] Pagina de album (`src/motion/AlbumPhotos.tsx`)
- [x] Atlas: `src/app/[lang]/atlas/page.tsx`, `src/motion/Atlas.tsx` y `src/components/AtlasViewer.tsx`; el diagnostico (`scripts/diagnostico.mjs`, seccion «visor del atlas», `:623-680`), y una seccion nueva `atlas-movil`.
- [ ] Renderizador GL (`src/motion/GLSurface.tsx`)
- [ ] Datos (`src/data/photos.ts`)
- [ ] Solo documentacion

## Choca con el spec

Nada, si se respetan estas reglas duras:

- **Fotos sin recortar:**
  - la foto de la hoja y las miniaturas guardan su proporcion (hoy ya: `maxWidth/maxHeight: 100%`, `src/components/AtlasViewer.tsx:132`; miniaturas a `THUMB_H × ancho/alto`, `:184-185`);
  - en movil no hay hover, asi que la vista previa de 64 × 64 con `object-cover` (`src/motion/Atlas.tsx:1555-1558`) no sale.
- **Una foto horizontal en la hoja** queda en ~307 × 230 px y una vertical en ~172 px de ancho (nota de A). Entra en el alto visible: no rompe «fits within one viewport height».
- **Reduced motion:** la hoja entra y sale con fundido, sin `translateY`; el globo salta sin vuelo, como ya hace el visor de escritorio.
- **Escala de grises:** la hoja usa los grises de hoy (`#FAFAFA`, borde `#E4E4E4`, asa `#CCCCCC`).

## Criterios de aceptacion

Perfiles: `iphone`, `iphone-max`, `ipad-mini`, `ipad` (en vertical, todos `movil:`) e `iphone --horizontal` (`movil-h:`) para CA2 a CA10; donde la hoja de horizontal difiere, lo dice CA14. «Seccion `atlas-movil`» es la seccion nueva del diagnostico (`scripts/lib/atlasMovil.mjs`), que corre con `--dispositivo <perfil>`.

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs --capturas-comparar <scratchpad>/027-capturas-base` (base de T0, escritorio 1440 × 900) e `ipad --horizontal` | **El escritorio no cambia:** capturas de `/atlas` (reposo y visor abierto) y de las demas rutas a 0 px de la base. 0 fallos nuevos frente a T0. El iPad en horizontal sigue con el visor lateral (`[data-atlas-viewer]` a todo el alto, pegado a la derecha). |
| CA2 | Seccion `atlas-movil`, en reposo, en los cuatro perfiles | **Sin scroll de pagina:** `scrollHeight` del documento = `innerHeight`. El `<main>` del atlas mide `100dvh`: la regla de alto que lo dimensiona usa `dvh` (leida del CSSOM), porque la emulacion no tiene barras. |
| CA3 | Seccion `atlas-movil`, en reposo | **El globo llena la pantalla:** la caja del canvas va de x 0 a `innerWidth` y de su `top` hasta `innerHeight`. Su `top` no pasa del borde inferior del subtitulo + 24 px. |
| CA4 | Seccion `atlas-movil`, en reposo y con la hoja abierta | **Nada se pisa:** entre la leyenda, el credito de OSM, `VIEW ALL PHOTOGRAPHS`, `Close`, el contador, el enlace al album y el `+` del menu, ningun par de cajas visibles se cruza. Todas dentro del viewport. `RESET VIEW` no existe en movil (0 nodos visibles). |
| CA5 | Seccion `atlas-movil`: tocar una marca y `VIEW ALL PHOTOGRAPHS` | **La hoja:** `[data-atlas-viewer]` a todo el ancho, pegada abajo, con su borde de arriba entre el 40 % y el 50 % del alto (el frame: 372/844 = 44 %). Lo que queda por encima es al menos 1/3 de `innerHeight`. |
| CA6 | Seccion `atlas-movil`, con la hoja abierta, 3 fotos del recorrido | **El punto a la vista:** el pin de la foto actual (`window.__atlas`) cae en la franja visible del globo, entre y 0 y el borde de la hoja, con 24 px de margen, al terminar el vuelo. |
| CA7 | Seccion `atlas-movil`, con la hoja abierta | **La foto entera:** la `<img>` de la hoja se desvia menos del 1 % de la proporcion de su fichero y cabe en la hoja. Las miniaturas, en una fila horizontal de 36 px de alto que se desplaza en x (`scrollWidth > clientWidth`) sin barra (`innerWidth - clientWidth` = 0, como en la spec 009). |
| CA8 | Seccion `atlas-movil`, gestos CDP como en la spec 017 | **Gestos de la hoja:** deslizar la foto a la izquierda pasa a la siguiente del recorrido (contador +1), a la derecha a la anterior; arrastrar la hoja hacia abajo mas de un umbral la cierra; `Close` la cierra. Sin la hoja, arrastrar el globo lo gira y no mueve la pagina (`scrollY` 0). |
| CA9 | Seccion `atlas-movil`, tiempos con `requestAnimationFrame` | **Movimiento:** la hoja sube en 380 ms ± 50 (`translateY` de su alto a 0), el cambio de foto al deslizar en 240 ms ± 50. Con `reducedMotion: "reduce"`: sin `translateY` (fundido) y el globo sin vuelo, como el visor de hoy. |
| CA10 | Seccion `atlas-movil`, en reposo, en los cuatro perfiles | **dpr limitado:** buffer del canvas = caja × `min(devicePixelRatio, 2)`, ±1 px: 780 × 2·alto en el iPhone (dpr 3), sin cambio en el iPad Mini (dpr 2). En escritorio, la invariante de siempre (buffer = caja × dpr, `CLAUDE.md`) sigue igual. |
| CA11 | `node scripts/diagnostico.mjs --dispositivo iphone-max --cpu 4 --fluidez-atlas` y lo mismo con `ipad-mini` | **Fluidez:** arrastrar el globo, menos frames > 50 ms que la linea base del 2026-11-03 (60 en `ipad-mini`, 24 en `iphone-max`, `docs/ESTADO.md`, M5), medidos los dos en la misma maquina en T0 y al cerrar. |
| CA12 | `node scripts/diagnostico.mjs --dispositivo <perfil>` (cuatro perfiles, `iphone --horizontal` e `ipad --horizontal`), en ingles y con `--idioma es` | 0 fallos nuevos frente a T0. La seccion `idioma` (CA3 y CA8 de la spec 026) en verde: las etiquetas en espanol tampoco se pisan. |
| CA13 | Javi en el iPhone 13 (vertical y horizontal) y el iPad mini, con la preview de Vercel | El atlas se ve entero sin scroll de pagina, la hoja abre y cierra con los gestos, el globo vuela al punto y nada se pisa. `?diag` si algo no se ve. |
| CA14 | Seccion `atlas-movil` en `iphone --horizontal` | **Hoja de horizontal:** `[data-atlas-viewer]` pegada a la derecha, a todo el alto visible, con ancho ≤ 50 % de `innerWidth`; el globo a su izquierda, con el pin dentro de esa franja (24 px de margen). Arrastrar la hoja hacia la derecha la cierra (en lugar de hacia abajo); deslizar la foto en horizontal cambia de foto. La foto entera (CA7) y nada se pisa (CA4). |
| CA15 | Seccion `atlas-movil`, con la hoja abierta | **Contenido de la hoja:** sin flechas `‹ ›` (0 `[data-atlas-viewer-prev]`/`-next]` visibles). Coordenadas (fotos `exact`) y linea de camara en una linea de 11–12 px bajo el lugar, solo si caben: la foto no baja de la medida que tendria sin ellas (se compara la caja de la `<img>` con y sin esa linea). |

## Decisiones de Javi (2026-12-09)

1. **Titulo en reposo** («si»): las medidas del frame (`Atlas` a 44/48 px, arriba, a 16 px del borde), con el subtitulo como hoy, en versalitas de 13 px con tracking (etiqueta, regla dura).
2. **Contenido de la hoja** («vale»): sin flechas `‹ ›`, porque se desliza la foto. Coordenadas y linea de camara en una linea pequeña bajo el lugar, si caben sin achicar la foto (CA15).
3. **`RESET VIEW`** («fuera del todo»): no sale en movil, ni en reposo ni con la hoja abierta. En escritorio y en el iPad en horizontal sigue igual.
4. **Telefono en horizontal** («hazlo en esta, me gusta»): dentro de esta spec. Hoja a la derecha a todo el alto, que deja al menos la mitad del ancho de globo; se cierra arrastrandola a la derecha (CA14).
5. **Tamaño del globo** («globo como hoy»): el de hoy (`0.42 · min(ancho, alto)`, `src/motion/Atlas.tsx:711`), no el del frame (~520 px de diametro en 390). La logica del globo queda fuera, como dice la spec.

## Preguntas abiertas

- Ninguna. Rama `feat/027-atlas-movil`, creada por Javi desde `main` (`3420917`) el 2026-12-09.
