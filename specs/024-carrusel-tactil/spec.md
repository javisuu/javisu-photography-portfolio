# Spec 024 · Carrusel de albumes tactil (Albumes A, tira vertical)

- **Estado:** Borrador
- **Fecha:** 2026-11-28
- **Requiere decision de Javi:** Si (motivo: el carrusel esta dado por cerrado, y en movil deja de ser circular o pasa a hacer scroll nativo; ver "Choca con el spec").
  - **Tocar `src/motion/AlbumsCarousel.tsx`:** pedido el 2026-11-01 (`docs/ESTADO.md`, "Esperando a"). Javi eligio esta spec el 2026-11-28 («carrusel-tactil») despues de que se le dijera que la necesitaba; se toma como el permiso. Que lo confirme al aprobar.
  - **Scroll infinito:** la zona protegida es la del landing, no la del carrusel. Pero el carrusel tambien es «infinite and circular» (`docs/design-spec-v2.md` §2), y en movil eso cambia (pregunta 1).

## Problema

En movil, `/albums` muestra el carrusel de escritorio sin adaptar:

- **No cabe en el iPhone.** Cada lamina mide 500 px de alto (`src/motion/carouselGeometry.ts:12`). A 390 × 844, con la barra inferior de 78 px, la lamina llena la pantalla, y el titulo y el contador caen sobre la foto (`specs/020-navegacion-movil/tasks.md:35`, visto en captura).
- **El gesto va de lado.** El arrastre es horizontal (`src/motion/AlbumsCarousel.tsx:858`, con `touchAction: "pan-y"` en la tira, `:987`). En el iPad Pro 11 (834 px) emulado, deslizar no cambia de album en vertical ni en horizontal (M8: `evidencia/2026-11-03_017-linea-base-chromium-ipad.txt:257`). Sigue igual en la spec 023: «deslizar cambia de album · 01 -> 01» en `ipad` e `ipad --horizontal` (`specs/023-album-movil/tasks.md`, Cierre). Si es el sitio o la longitud del gesto del harness (`scripts/diagnostico.mjs:710-721`): SIN VERIFICAR.
- **No cabe en el alto real del iPad mini** (M10). Javi tiene que hacer scroll para llegar abajo. La pagina usa `h-screen` (`src/app/albums/page.tsx:27`). La emulacion no lo ve, porque el perfil da el alto entero, sin la barra de Safari (`scripts/lib/dispositivo.mjs:7-8`). Causa SIN VERIFICAR: `100vh` frente al alto visible.
- **La transicion carrusel→album esta dibujada sobre Albumes B**, no sobre el A que Javi eligio (`docs/referencias/movil/README.md`, "Pendiente"; nota `n_sel` de `canvas.json`). Hoy, en movil, vuela el carrusel de escritorio (`src/motion/albumTransition/flight.ts:465`). Lo mide CA9 de la spec 023.

## Intencion (lienzo de diseño, seleccion de Javi del 2026-11-16)

Frame `docs/referencias/movil/Albums-A.dc.html` (390 × 844), nota `n_aa`:

- **Tira vertical a todo el ancho**, con margenes de 16 px. La lamina abierta mide 358 × 268 (en el frame, `top` 232). Las cerradas son bandas de 358 × 56, con 6 px entre ellas. Llevan velo `#111111` al 90 % y grano al 30 %, como las laminas plegadas de escritorio.
- **El orden es circular.** Encima de la abierta (America) hay NY y Sol; debajo, Norte y otra vez Sol.
- **Bloque de informacion** a `top` 648:
  - titulo 30/34 px, peso 500;
  - lugar en 12 px, 0.18em, `#888888`, en mayusculas;
  - contador `01 / 04` a la derecha, en 14 px `#666666`, con cifras tabulares.
- **Barra A** fija abajo, con `ALBUMS` activo. En `/albums` no cambia con el scroll: «su scroll vertical ES el carrusel» (`n_sel`).
- **Movimiento (`n_aa`):**
  - «Scroll vertical nativo con snap proximity por album».
  - La lamina que llega al centro se despliega «escala Y con contraescala de la imagen (sin animar altos), muelle de 450 ms»; la que sale se pliega a banda de 56 px con grano al 90 %.
  - Reduced motion: el cambio de album es un fundido de 200 ms.
- **Transicion, nota `n_tr`** (dibujada sobre B; `n_sel`: «la lamina abierta ya esta a todo el ancho, asi que el recorrido es aun mas corto»): unos 720 ms, cubic-out, en tres pasos.
  1. **0 ms:** la portada baja a escala 0,98 durante 80 ms.
  2. **Hacia 320 ms:**
     - la portada viaja al hueco de la foto 01 con translate y scale, sin recortarse;
     - las vecinas salen hacia abajo en bloque, fundiendose;
     - el titulo NO vuela: es un fundido cruzado con desplazamiento. «America» de 28 px sube 16 px y se apaga mientras «America» de 64 px aparece bajando 16 px;
     - arriba aparecen la etiqueta y el lugar.
  3. **Hacia 720 ms:** el DOM real sustituye a las copias. Si la portada no es la foto 01 (America, Sol), se cierra con un fundido cruzado de 150 ms.
  - **Vuelta:** el recorrido al reves en 600 ms, solo con el album arriba del todo; si no, un fundido de 300 ms.
  - **Reduced motion:** fundido cruzado de 300 ms en los dos sentidos.

## Objetivo

Bajo `movil:`, `/albums` es la tira vertical de Albumes A:
- cabe entera en el alto visible;
- se cambia de album con el pulgar en vertical;
- el toque en la lamina abierta lleva al album con la transicion de `n_tr`, adaptada a A.

En escritorio y en el iPad en horizontal no cambia nada, ni un pixel ni en comportamiento.

## Fuera de alcance

- **El carrusel de escritorio y el del iPad en horizontal** (fuera de `movil:`, `src/app/globals.css:19-28`): su fisica, su geometria y su transicion (spec 019).
- **M8 en el iPad en horizontal.** Ahi sigue el carrusel de escritorio. Si falla el sitio o el gesto del harness se mira en la spec del harness (paso 8 de "Proximos pasos"), salvo que Javi lo quiera aqui (pregunta 7).
- **La transicion de NEXT ALBUM album→album** (`n_af`). Va en su propia spec, como dejo dicho la spec 023.
- **`EN · ES`** en la barra: es de la spec de idioma.
- **`← Suquia`** en `/albums`: se queda visible en movil (spec 020, enmienda 1). El frame no lo dibuja, pero es la unica vuelta al landing.
- **Los datos** (`src/data/photos.ts`).

## Zonas afectadas

- [x] **Carrusel de albumes** (`src/motion/AlbumsCarousel.tsx`, `src/app/albums/page.tsx`). Llevara una rama movil, leida con `useEsMovil` (`src/lib/movil.ts:38`) como el landing y el album, y estilos bajo `movil:` / `movil-h:`. Si la tira movil es un componente aparte o una rama del actual, lo decide el plan. **Zona cerrada: permiso de Javi.**
- [x] **Transicion carrusel→album** (`src/motion/albumTransition/flight.ts`, `store.ts`): un camino movil de ida y de vuelta. El de escritorio no cambia.
- [x] **Diagnostico:** una seccion `carrusel-movil` nueva (`scripts/lib/`). La comprobacion «deslizar cambia de album» (`scripts/diagnostico.mjs:710-721`) pasa a deslizar en vertical en los perfiles `movil:`. CA9 de `album-movil` (`scripts/lib/albumMovil.mjs`) se ajusta a la tira nueva.
- [ ] Landing
- [ ] Wordmark
- [ ] Pagina de album: la transicion aterriza en ella, pero no se toca
- [ ] Atlas
- [ ] Renderizador GL: en movil ya no hay `GLSurface` en el album (spec 023), y el carrusel nunca lo uso
- [ ] Datos

## Choca con el spec

Ninguna regla dura de `CLAUDE.md` se rompe, con una condicion: las portadas verticales.
- **Fotos sin recortar:** las bandas cerradas recortan, pero las laminas plegadas son la unica excepcion permitida («carousel slivers are the only exception»).
- **El problema son las portadas verticales.** En el frame, la abierta es 358 × 268 (4:3). Norte y Sol tienen portada vertical (1875 × 2500, `src/data/photos.ts:115,128`): a ese alto no caben sin recortarse (pregunta 2).
- **El resto se cumple:** todo en grises y sin parallax de cursor. El reduced motion esta dibujado: fundido de 200 ms en la tira y de 300 ms en la transicion.

Choca con descripciones de `docs/design-spec-v2.md` §2, que en movil dejarian de ser ciertas. Se actualizan al cerrar la spec:
- «Infinite and circular»: segun la pregunta 1.
- «constant height (500px) always … nothing ever scales vertically»: en A la lamina se despliega en escala Y.
- «No native scroll on either axis»: A es scroll vertical nativo.
- «Info bottom-left …, pagination bottom-right (`01 / 04`)»: se mantiene. En movil el contador pasa a `01 / 04` en texto, en vez de `01 —— 04`.

## Criterios de aceptacion

**Perfiles:** los cinco moviles del diagnostico (`iphone`, `iphone-max`, `ipad-mini` e `ipad` en vertical, mas `iphone --horizontal`). `ipad --horizontal` es el control fuera de `movil:`.

**«Medicion carrusel-movil»** es la seccion nueva, con `--dispositivo <perfil>`.

**Tolerancias:** ± 1 px en distancias y ± 0,5 px en cuerpos de letra. Las cifras son las del frame a 390 px; en tablets se escalan por `ancho / 390` con la unidad `--u` de la spec 023 (`src/app/globals.css:232-235`), y la tipografia no. El horizontal del telefono depende de la pregunta 3.

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs` (escritorio, con build) | Ningun fallo nuevo frente a la linea base de T0 |
| CA2 | `node scripts/medir-carrusel.mjs --geometria <salida> --comparar evidencia/2026-10-26_012-geometria-ref.json`, y `node scripts/diagnostico.mjs --capturas-comparar <linea base de T0>` con una captura de `/albums` añadida | Geometria en reposo a 0 px de la referencia. Capturas de `/albums`, `/`, `/album/america` y `/atlas` a 0 px |
| CA3 | Seccion `transicion` del diagnostico (escritorio) | Las mismas comprobaciones de geometria que en T0, sin fallos nuevos. Las duraciones solo se juzgan en produccion (paso 8 de "Proximos pasos") |
| CA4 | Medicion carrusel-movil, `ipad --horizontal` | Sigue el carrusel de escritorio: laminas de 500 px de alto y arrastre horizontal, como hoy |
| CA5 | Medicion carrusel-movil, perfiles en vertical, en reposo | Lamina abierta de 358u de ancho; su alto, segun la pregunta 2. Bandas de 358u × 56u, con 6u entre caja y caja. Margenes de 16u. Bandas con velo `rgb(17, 17, 17)` al 90 % y grano. Ninguna `<img>` de lamina abierta recortada (proporcion natural, desviacion < 1 %) |
| CA6 | Medicion carrusel-movil, perfiles en vertical | Titulo a 30/34 px, peso 500. Lugar a 12 px, mayusculas, 0.18em, `rgb(136, 136, 136)`. Contador `NN / 04` en 14 px `rgb(102, 102, 102)`. Ninguna caja de titulo, lugar o contador se cruza con una lamina, ni con la barra inferior, ni con `← Suquia` |
| CA7 | Medicion carrusel-movil, perfiles en vertical | Toda la composicion (laminas visibles, bloque de informacion y barra) cabe en `visualViewport.height`, tambien con el alto recortado en 80 px para simular la barra de Safari (M10). No hay scroll horizontal |
| CA8 | Medicion carrusel-movil, con toques reales de CDP (`scripts/lib/dispositivo.mjs`) | Deslizar hacia arriba media pantalla cambia el contador al album siguiente; hacia abajo, al anterior. Al soltar, la tira se asienta con una lamina abierta centrada (± 1 px del centro de la zona de la tira) en 1000 ms como mucho. Tambien en `ipad` (M8) |
| CA9 | Medicion carrusel-movil, durante el cambio de album | Solo se animan `transform` y `opacity`: ningun cambio de `height` ni `width` en las laminas mientras se mueve. El despliegue tarda 450 ± 50 ms. Con reduced motion, un fundido de 200 ± 30 ms, sin escala |
| CA10 | Medicion carrusel-movil, el orden | Segun la pregunta 1: circular (por encima del primero aparece el ultimo, y deslizar sin parar no llega a ningun final) o finito (`01` arriba del todo, `04` abajo del todo) |
| CA11 | Medicion carrusel-movil: toque en la lamina abierta, ida | Primer cambio de escala (0,98) en menos de 100 ms desde el toque. La copia de la portada aterriza sobre la `<img>` de la foto 1 del album con ± 1 px de caja y sin recortar en ningun fotograma. El titulo no se traslada mas de 16 px (es un fundido, no un vuelo). Ida completa en 720 ± 100 ms. Sin `GLSurface`. Despues, la `<img>` del album queda visible y la capa vacia |
| CA12 | Medicion carrusel-movil: vuelta con `← ALBUMS` y con el boton atras | Con `scrollY` 0, recorrido inverso en 600 ± 100 ms y la tira reabierta en el mismo album. Con scroll, un fundido de 300 ± 50 ms. Con reduced motion, un fundido cruzado de 300 ms en los dos sentidos |
| CA13 | Invariantes del modo dispositivo, cinco perfiles, mas `navegacion`, `album-movil` y `notas-movil` | Sin fallos nuevos frente a T0. «deslizar cambia de album» ok en los cinco. La barra inferior no cambia de modo en `/albums` |
| CA14 | Javi, en su iPhone 13 y su iPad mini en vertical, sobre la preview de Vercel | La tira cabe en la pantalla sin scroll de pagina, se cambia de album con el pulgar, la transicion lleva al album y vuelve, y da el visto bueno al diseño a ojo. La emulacion no ve la barra de Safari (M10) |

## Preguntas abiertas

1. **¿Circular o finita en movil?** El frame la dibuja circular (Sol arriba y abajo), como el escritorio. Con scroll nativo y snap, una tira infinita necesita recolocar el scroll sin que se note, y con la inercia de iOS eso es fragil. El landing movil se hizo finito por la misma razon (spec 021). Propuesta: finita, de `01` a `04`. Decide Javi.
2. **Portadas verticales (Norte, Sol).** La lamina abierta del frame es 358 × 268, apaisada. Opciones:
   - **(a)** mismo alto, 268u, con la portada vertical de 201u de ancho, centrada; es como hace el escritorio, que fija el alto;
   - **(b)** mismo ancho, 358u, con la lamina de 477u de alto, que en el iPhone apenas deja sitio para las bandas;
   - **(c)** un alto intermedio comun a todas.

   Propuesta: (a).
3. **Telefono en horizontal** (844 × 390, `movil-h:`). El lienzo no dibuja `/albums` en horizontal: con 390 px de alto, una lamina de 268 y la barra (57 px) no dejan sitio para las bandas ni para el bloque de informacion. Opciones:
   - **(a)** la misma tira, escalada al alto, con el bloque de informacion a la derecha (como el album horizontal de la spec 023);
   - **(b)** en horizontal, el carrusel de escritorio de hoy, escalado al alto.

   Propuesta: (a), con medidas que Javi apruebe en captura.
4. **¿Donde esta «el centro»** en el que se abre la lamina? En el frame, la abierta esta centrada en y 366 (de 232 a 500), mas o menos el centro de la zona entre `← Suquia` y el bloque de informacion. Propuesta: el centro de la zona de la tira (de debajo de `← Suquia` hasta encima del titulo), y no el del viewport.
5. **¿El bloque de informacion queda fijo** mientras se desliza (cambiando de album con el snap), o se mueve con la tira? El frame es estatico. Propuesta: fijo, con el titulo cambiando por fundido igual que el escritorio cambia de album.
6. **Transicion.** `n_tr` habla de «las vecinas salen hacia abajo en bloque, fundiendose»; en A las vecinas son bandas por encima y por debajo. ¿Salen todas hacia abajo, o las de arriba hacia arriba? Propuesta: todas hacia abajo, como en escritorio (la cascada sale por abajo).
7. **M8 en el iPad en horizontal** (fuera de `movil:`, carrusel de escritorio): ¿se mira aqui o en la spec del harness? Propuesta: en la del harness, para no tocar el carrusel de escritorio en esta.
