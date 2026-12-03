# Spec 024 · Carrusel de albumes tactil (Albumes A, tira vertical)

- **Estado:** Aprobada (Javi, 2026-11-28: «aprove, ok albums carousel»). Enmienda 1 (Javi, 2026-12-01): bandas del mismo ancho
- **Fecha:** 2026-11-28
- **Requiere decision de Javi:** Si (motivo: el carrusel esta dado por cerrado, y en movil deja de ser circular o pasa a hacer scroll nativo; ver "Choca con el spec").
  - **Tocar `src/motion/AlbumsCarousel.tsx`:** pedido el 2026-11-01 (`docs/ESTADO.md`, "Esperando a"). Javi eligio esta spec el 2026-11-28 («carrusel-tactil») despues de que se le dijera que la necesitaba; se toma como el permiso. Que lo confirme al aprobar.
  - **Scroll infinito:** la zona protegida es la del landing, no la del carrusel. El carrusel tambien es «infinite and circular» (`docs/design-spec-v2.md` §2). **Javi, 2026-11-28: en movil sigue circular** (respuesta 1).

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

**Lo que cambia frente a `n_aa` por las respuestas de Javi (2026-11-28):** no es scroll nativo con snap. Es **el mismo mecanismo que el carrusel de escritorio, en vertical** (respuesta 4), y por eso puede seguir siendo circular (respuesta 1) sin recolocar ningun scroll nativo:
- **El gesto alimenta una velocidad.** El arrastre del pulgar y la inercia al soltar empujan la velocidad, con friccion por tiempo (spec 011).
- **El cambio de album llega a medio paso.** La lamina siguiente empieza a desplegarse antes de llegar al centro (spec 012, enmienda 1).
- **En reposo, la lamina abierta queda centrada.** «El objetivo es ver centrada la imagen del album actual, asi que tiene que abrirse fuera del centro.»
- **Despues de un deslizamiento rapido, encaje.** La tira se asienta donde la habria parado la friccion.
- **Pliegue y despliegue con el muelle de escritorio.** Escala Y con contraescala de la imagen, sin animar altos.
- **La pagina no tiene scroll nativo,** como en escritorio.

## Objetivo

Bajo `movil:`, `/albums` es la tira vertical de Albumes A, con la fisica del carrusel de escritorio girada a vertical:
- cabe entera en el alto visible;
- se cambia de album con el pulgar en vertical, en un bucle sin principio ni fin;
- el toque en la lamina abierta lleva al album con la transicion de `n_tr`, adaptada a A.

En escritorio y en el iPad en horizontal no cambia nada, ni un pixel ni en comportamiento.

## Fuera de alcance

- **El carrusel de escritorio y el del iPad en horizontal** (fuera de `movil:`, `src/app/globals.css:19-28`): su fisica, su geometria y su transicion (spec 019).
- **M8 en el iPad en horizontal.** Ahi sigue el carrusel de escritorio. Si falla el sitio o el gesto del harness se mira en la spec del harness (paso 8 de "Proximos pasos") (respuesta 7).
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

Ninguna regla dura de `CLAUDE.md` se rompe:
- **Fotos sin recortar:** las bandas cerradas recortan, pero las laminas plegadas son la unica excepcion permitida («carousel slivers are the only exception»).
- **Portadas verticales:** Norte y Sol (1875 × 2500, `src/data/photos.ts:115,128`) se abren al mismo alto que las apaisadas, 268u, con su ancho natural, 201u, centradas (respuesta 2). Es lo que hace el escritorio, que fija el alto. No se recortan.
- **El resto se cumple:** todo en grises y sin parallax de cursor. El reduced motion esta dibujado: fundido de 200 ms en la tira y de 300 ms en la transicion.

Choca con descripciones de `docs/design-spec-v2.md` §2, que en movil dejan de ser ciertas. Se actualizan al cerrar la spec:
- **«constant height (500px) always … nothing ever scales vertically»:** en movil todo va girado. Lo constante es el ancho (358u), y la lamina se despliega en altura, por escala Y con contraescala, igual que en escritorio lo hace en anchura.
- **«Direction-based image anchoring»:** pasa de izquierda/derecha a arriba/abajo.
- **«Info bottom-left …, pagination bottom-right»:** se mantiene, fijo bajo la tira. En movil el contador es `01 / 04` en texto, en vez de `01 —— 04`.
- **Lo que no cambia:** «infinite and circular» y «no native scroll on either axis» siguen siendo ciertos en movil (respuestas 1 y 4).

## Criterios de aceptacion

**Perfiles:** los cinco moviles del diagnostico (`iphone`, `iphone-max`, `ipad-mini` e `ipad` en vertical, mas `iphone --horizontal`). `ipad --horizontal` es el control fuera de `movil:`.

**«Medicion carrusel-movil»** es la seccion nueva, con `--dispositivo <perfil>`.

**Tolerancias:** ± 1 px en distancias y ± 0,5 px en cuerpos de letra. Las cifras son las del frame a 390 px; en tablets se escalan por `ancho / 390` con la unidad `--u` de la spec 023 (`src/app/globals.css:232-235`), y la tipografia no.

**Telefono en horizontal** (respuesta 3): la misma tira, escalada al alto, con el bloque de informacion a la derecha, como el album en horizontal (spec 023). Sus medidas no estan en el lienzo. Las propone T de diseño con capturas, Javi las aprueba, y entonces se escriben aqui como enmienda. Hasta entonces, en `iphone --horizontal` se miden CA7, CA8, CA10 y CA11, que no dependen de esas medidas.

**«Zona de la tira»:** de debajo de `← Suquia` a encima del bloque de informacion. **«Centrada»:** el centro de la lamina abierta coincide con el centro de esa zona.

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs` (escritorio, con build) | Ningun fallo nuevo frente a la linea base de T0 |
| CA2 | `node scripts/medir-carrusel.mjs --geometria <salida> --comparar evidencia/2026-11-28_024-t0-geometria.json` (la de T0: la de la 012 nunca llego a `evidencia/`, ver T0 en `tasks.md`), y `node scripts/diagnostico.mjs --capturas-comparar <linea base de T0>` con una captura de `/albums` añadida | Geometria en reposo a 0 px de la referencia. Capturas de `/albums`, `/`, `/album/america` y `/atlas` a 0 px |
| CA3 | Seccion `transicion` del diagnostico (escritorio) | Las mismas comprobaciones de geometria que en T0, sin fallos nuevos. Las duraciones solo se juzgan en produccion (paso 8 de "Proximos pasos") |
| CA4 | Medicion carrusel-movil, `ipad --horizontal` | Sigue el carrusel de escritorio: laminas de 500 px de alto y arrastre horizontal, como hoy |
| CA5 | Medicion carrusel-movil, perfiles en vertical, en reposo | Lamina abierta de 268u de alto, centrada en la zona de la tira (± 1 px): 358u de ancho con portada apaisada (America, NY) y 201u, centrada a lo ancho, con portada vertical (Norte, Sol). Bandas de 56u de alto, con 6u entre caja y caja, y del mismo ancho que su lamina abierta: 358u las apaisadas y 201u, centradas, las verticales (respuesta 8). La `<img>` no cambia de tamaño entre banda y abierta (± 0,5 px). Margenes de 16u. Bandas con velo `rgb(17, 17, 17)` al 90 % y grano. Ninguna `<img>` de lamina abierta recortada (proporcion natural, desviacion < 1 %) |
| CA6 | Medicion carrusel-movil, perfiles en vertical | Bloque de informacion fijo bajo la tira (respuesta 5): su caja no se mueve mientras se desliza (± 0 px) y, al cambiar de album, solo cambia su texto. Titulo a 30/34 px, peso 500. Lugar a 12 px, mayusculas, 0.18em, `rgb(136, 136, 136)`. Contador `NN / 04` en 14 px `rgb(102, 102, 102)`. Ninguna caja de titulo, lugar o contador se cruza con una lamina, ni con la barra inferior, ni con `← Suquia` |
| CA7 | Medicion carrusel-movil, cinco perfiles | Toda la composicion (laminas visibles, bloque de informacion y barra) cabe en `visualViewport.height`, tambien con el alto recortado en 80 px para simular la barra de Safari (M10). `scrollHeight == clientHeight` y `scrollWidth == clientWidth`: sin scroll nativo en ningun eje |
| CA8 | Medicion carrusel-movil, cinco perfiles, con toques reales de CDP (`scripts/lib/dispositivo.mjs`) | Deslizar hacia arriba cambia el contador al album siguiente; hacia abajo, al anterior. El cambio llega cuando la tira ha recorrido medio paso (banda + hueco), con la lamina nueva aun fuera del centro (respuesta 4). Al soltar, la tira se asienta con la abierta centrada (± 1 px) en 1000 ms como mucho. Un deslizamiento rapido encadena varios albumes y encaja en uno. Tambien en `ipad` (M8 en vertical) |
| CA9 | Medicion carrusel-movil, durante el cambio de album | Solo se animan `transform` y `opacity`: ningun cambio de `height` ni `width` en el layout de las laminas mientras se mueve. El despliegue se asienta en 450 a 550 ms (muelle de escritorio, 18.6 rad/s; el lienzo dice 450). Con reduced motion, un fundido de 200 ± 30 ms, sin escala |
| CA10 | Medicion carrusel-movil, el orden | Circular (respuesta 1): con 4 albumes, 4 deslizamientos de un paso hacia arriba vuelven al album de partida, y 4 hacia abajo tambien. Por encima de `01` asoma la banda de `04` |
| CA11 | Medicion carrusel-movil: toque en la lamina abierta, ida | Primer cambio de escala (0,98) en menos de 100 ms desde el toque. La copia de la portada aterriza sobre la `<img>` de la foto 1 del album con ± 1 px de caja y sin recortar en ningun fotograma. Las bandas, las de arriba y las de abajo, salen todas hacia abajo fundiendose (respuesta 6). El titulo no se traslada mas de 16 px (es un fundido, no un vuelo). Ida completa en 720 ± 100 ms. Sin `GLSurface`. Despues, la `<img>` del album queda visible y la capa vacia |
| CA12 | Medicion carrusel-movil: vuelta con `← ALBUMS` y con el boton atras | Con `scrollY` 0, recorrido inverso en 600 ± 100 ms y la tira reabierta en el mismo album. Con scroll, un fundido de 300 ± 50 ms. Con reduced motion, un fundido cruzado de 300 ms en los dos sentidos |
| CA13 | Invariantes del modo dispositivo, cinco perfiles, mas `navegacion`, `album-movil` y `notas-movil` | Sin fallos nuevos frente a T0. «deslizar cambia de album» ok en los cinco. La barra inferior no cambia de modo en `/albums` |
| CA14 | Javi, en su iPhone 13 y su iPad mini en vertical, sobre la preview de Vercel | La tira cabe en la pantalla sin scroll de pagina, se cambia de album con el pulgar, la transicion lleva al album y vuelve, y da el visto bueno al diseño a ojo. La emulacion no ve la barra de Safari (M10) |

## Respuestas de Javi (2026-11-28)

1. **Circular** en movil, como en escritorio.
2. **Portadas verticales:** «ok» a la propuesta. Mismo alto, 268u, y ancho natural (201u), centradas.
3. **Telefono en horizontal:** «yes». La misma tira escalada al alto, con el bloque de informacion a la derecha. Las medidas se aprueban en captura.
4. «The same mechanism but vertical, the objective is to see the image of the actual album centered, so it has to be opened outside the center.» Es la fisica del carrusel de escritorio girada: cambio a medio paso, despliegue antes de llegar al centro y reposo centrado. Sustituye al «scroll vertical nativo con snap» de `n_aa`.
5. **Bloque de informacion:** fijo bajo la tira, como en el frame (elegido entre tres bocetos).
6. **Transicion:** las bandas salen todas hacia abajo, como en escritorio.
7. **M8 en el iPad en horizontal:** va a la spec del harness.
8. **Bandas de las portadas verticales** (preguntado al escribir el plan): «Narrower bands». **Sustituida por la enmienda 1.** Miden 201u de ancho, centradas, para que la foto no cambie de tamaño al desplegarse, igual que en escritorio. La tira tiene dos anchos de banda.

## Preguntas abiertas

- **Permiso para tocar `src/motion/AlbumsCarousel.tsx`:** confirmado al aprobar («ok albums carousel»).
- **Medidas del telefono en horizontal:** pendientes de captura (respuesta 3).

## Enmienda 1 · Bandas del mismo ancho (Javi, 2026-12-01)

> «creo que las silvers deberían tener todas la misma anchura y en el caso de las fotos verticales hacer una ligera animación para comprender la transición en la que pierden anchura»

Sustituye la respuesta 8 y la frase de CA5 sobre el ancho de las bandas.

- **Todas las bandas tienen el mismo ancho:** el de la portada mas ancha abierta, la apaisada (357,3u en el `iphone`, con su margen de 16u), y nunca mas que el viewport menos 16u a cada lado. La tira tiene un solo ancho de banda.
- **Una portada vertical en banda** muestra su foto escalada sin deformar hasta ese ancho; la banda es una ventana de 56u sobre ella, con el mismo anclaje y la misma deriva que las demas. Las bandas recortan, como ya permitia el spec («carousel slivers are the only exception»).
- **Al abrirse, la vertical pierde ancho poco a poco**, de la banda a su ancho natural (201u), con el mismo muelle que el alto: el ancho visible sigue a la apertura. Al cerrarse, lo recupera. La foto abierta no cambia: 268u × 201u, entera.
- **Las apaisadas no cambian:** su ancho abierto es el de la banda.
- **Solo transform** (CA9 sigue igual): la lamina se maqueta a su tamaño abierto y se muestra con `scale(ancho visible / ancho, alto / 268u)`; la contraescala de su hijo deshace solo el aplastamiento vertical y conserva la escala uniforme de la foto.

**CA5, en su lugar:** bandas de 56u de alto y del ancho de banda, centradas, con la `<img>` a la escala `ancho de banda / ancho natural` (1 en las apaisadas, ± 0,5 px). La abierta, como estaba.

**Comprobacion nueva** (`carrusel-movil`): al abrir una vertical, su ancho pasa de la banda al natural en al menos 10 frames intermedios, sin volver a crecer y sin un salto de mas de un cuarto del recorrido entre dos frames. Medido en el `iphone` (dev): Norte de 357,3 a 201 px en 23 frames, paso mayor 17,6 px.

## Enmienda 2 · Tira a pantalla completa (Javi, 2026-12-03)

> «me gusta este diseño para el carrousel, pero lo de suquia habría que quitarlo y el + habría que hacerlo visible, el objetivo es que el carousel ocupe toda la pantalla»

Lienzo: «Álbumes A a pantalla completa · 3 · nombre en cada banda» (390 × 844, PNG de Javi; medido por columnas de pixeles el 2026-12-03). `← Suquia` ya no existe desde la spec 025 (T1). Respuestas del mismo dia: el `+` blanco en `/albums` y el bloque de informacion pegado a la foto abierta.

Sustituye la geometria de CA5, CA6 y CA7 en vertical. La fisica, los gestos, el orden circular y la enmienda 1 (bandas del mismo ancho, la vertical pierde ancho al abrirse) no cambian.

- **Toda la pantalla:** la tira va de `top` 0 al fondo del viewport, sin margenes. Ya no hay zona entre el icono del menu y el bloque de informacion.
- **A todo el ancho:** las bandas miden 390u de ancho (borde a borde), 56u de alto y 6u de hueco. La lamina abierta mide 390u × 292,5u con portada apaisada (la de 4:3; antes 357,3u × 268u, todo escalado por 390 / 357,3), y 219,4u de ancho, centrada, con portada vertical.
- **Bloque de informacion pegado a la foto:** una franja `#FAFAFA` de 78u bajo la lamina abierta, y despues el hueco de 6u hasta la banda siguiente (84u en el lienzo, de la foto a la banda). Se mueve con la lamina abierta; al cambiar de album cambia su texto, como hoy. Titulo 30/34 px peso 500 a 16u de la izquierda, contador `NN / 04` a 16u de la derecha, lugar debajo del titulo; tamaños y colores de CA6.
- **En reposo,** lamina abierta mas bloque, centrados en el alto del viewport (en el lienzo: 241 a 618, centro 430 de 844, ± 8).
- **Nombre en cada banda:** el del album en mayusculas, 12 px, 0.18em, blanco, alineado a la derecha, y su numero `NN` en 12 px `#888888` a 16u del borde derecho. Centrados en el alto de la banda. La lamina abierta no lo lleva (su titulo esta en el bloque).
- **El `+` del menu, blanco en `/albums`** (en reposo siempre queda sobre bandas). En el resto de rutas sigue `#111111`.
- **Telefono en horizontal (T5):** fuera de esta enmienda.

**Criterios, en su lugar** (`carrusel-movil`, perfiles en vertical):
- **CA5:** bandas de 390u × 56u desde x 0 (± 0,5 px), hueco de 6u; abierta de 292,5u de alto, 390u de ancho apaisada y 219,4u vertical centrada; la `<img>` abierta entera (desviacion < 1 %).
- **CA6:** el bloque de informacion empieza en el borde inferior de la lamina abierta (± 1 px), mide 78u y se mueve con ella; textos como estaban. Cada banda lleva el nombre y el numero de su album, dentro de la banda.
- **CA7:** la primera lamina visible empieza en `top` ≤ 0 y la ultima acaba en ≥ `innerHeight`: sin franja blanca arriba ni abajo. Sin scroll nativo, tambien con 80 px menos de alto.
- **CA nuevo:** el `+` del menu en `/albums` con `color` blanco; en `/` y en un album, `rgb(17, 17, 17)`.
