# Tareas 024 · Carrusel de albumes tactil

- **Plan:** `plan.md` (2026-11-28)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores, con su comprobacion, y se commitea al verificarse.

- [x] **T0** · Linea base
  - Fichero(s): `scripts/diagnostico.mjs` (captura de `/albums` en `--capturas-guardar` / `--capturas-comparar`)
  - Comprobacion:
    - **Escritorio con build:** `--capturas-guardar <scratchpad>/024-capturas-base`;
    - `medir-carrusel --geometria`, contra `evidencia/2026-10-26_012-geometria-ref.json`;
    - **los cinco perfiles y `ipad --horizontal`:** sin fallos nuevos frente al cierre de la 023, salvo los de `/albums` ya conocidos.
  - **Medido el 2026-11-28**, codigo de `6db6b65`, con build y sin `npm run dev`. Salidas en el scratchpad: `2026-11-28_024-t0-<perfil>.txt` (`escritorio`, `geometria`, `iphone`, `iphone-max`, `ipad-mini`, `ipad`, `iphone-h`, `ipad-h`).
    - **Escritorio:** 551/553. Los 2 fallos son la duracion del fundido en `transicion reduced` (412 y 417 ms), los mismos que en T0 de la 023. Capturas en `024-capturas-base/`, `albums.png` incluida.
    - **La referencia de la 012 no existe:** `evidencia/2026-10-26_012-geometria-ref.json` nunca se copio a `evidencia/`. Se quedo en el scratchpad de aquella sesion, que ya no esta (buscado en todos los scratchpads). `CLAUDE.md` la cita sin que exista. `medir-carrusel` midio y guardo antes de fallar al comparar: llegada con 7 laminas en pantalla; `ArrowRight`/`ArrowLeft` x2 con 9, en reposo a 450–519 ms. **CA2 compara contra `2026-11-28_024-t0-geometria.json`**, medida antes de cualquier codigo de esta spec. Javi la copia a `evidencia/` como referencia nueva.
    - **Moviles:** `iphone` 184/184, `iphone-max` 184/184, `ipad-mini` 185/185, `iphone-h` 183/183. `ipad` 183/185: «deslizar cambia de album», con y sin reduced motion, como en la 023. `ipad-h` 83/93: los `goto` agotados en las 6 rutas, la landing-photo a opacity < 1, CA9 dpr y el carrusel, todos ya en el cierre de la 023. Ninguno nuevo.
- [x] **T1** · Fisica a `carouselPhysics.ts`, envoltorio y tira en reposo
  - Fichero(s): `carouselPhysics.ts`, `AlbumsCarousel.tsx` (solo imports y `movil:invisible`), `CarruselAlbumes.tsx`, `TiraAlbumesMovil.tsx` (maqueta en reposo, sin gestos), `albums/page.tsx`, `globals.css`, `scripts/lib/carruselMovil.mjs` (CA5, CA6, CA7)
  - Comprobacion:
    - CA2 a 0 px en escritorio;
    - CA5, CA6 y CA7 en los perfiles en vertical;
    - capturas para Javi.
  - **Medido el 2026-11-28**, con build y sin `npm run dev`. Salidas en el scratchpad: `2026-11-28_024-t1-<perfil>.txt` y `2026-11-28_024-t1-geometria.json`.
    - `globals.css` no hizo falta: la tira se dimensiona en JS con `u`, y `main` lleva `movil:h-[100dvh]` en `albums/page.tsx`. `navegacion.mjs` lee el bloque de informacion de la tira en `/albums` cuando existe.
    - **Escritorio:** 560/562, los mismos 2 fallos de `transicion reduced` (426 y 409 ms). Las 6 capturas, `albums` incluida, iguales a T0. CA2: llegada y `ArrowRight`/`ArrowLeft` x2 a 0 px contra la geometria de T0.
    - **Moviles en vertical** (`iphone`, `iphone-max`, `ipad-mini`, `ipad`): CA5, CA6 y CA7 ok, tambien con 80 px menos de alto. Unico fallo: «deslizar cambia de album», con y sin reduced motion (el gesto llega en T2).
    - **`iphone-h`:** CA7 ok; CA5 y CA6 esperan a T5. Mismo fallo de deslizar.
    - **`ipad-h`:** CA4 ok (carrusel de escritorio). Sus 10 fallos, los mismos de T0.
    - Capturas para Javi en `024-t1/` del scratchpad.
- [x] **T2** · Gestos y fisica vertical
  - Fichero(s): `TiraAlbumesMovil.tsx`, `carruselMovil.mjs` (CA8, CA9, CA10), `diagnostico.mjs` («deslizar cambia de album» en vertical)
  - Comprobacion:
    - CA8, CA9 y CA10 en los cinco perfiles;
    - reduced motion con fundido de 200 ms;
    - ajuste de las constantes con Javi en el iPhone, si hace falta.
  - **Medido el 2026-11-28**, con build y sin `npm run dev`. Salidas en el scratchpad: `2026-11-28_024-t2-<perfil>.txt`, y `2026-11-28_024-t2-{ipad-mini,ipad,iphone}-ca9.txt` tras corregir CA9 (abajo).
    - **Dos cambios frente a la fisica de escritorio**, para que Javi los juzgue en el iPhone:
      - **Ganancia del arrastre:** la de escritorio (0,7) mueve la tira ~8 veces lo que el puntero; en el movil un deslizamiento normal pasaria una docena de albumes. Pasa a `(1 - FRICTION) / FRICTION`: con el dedo puesto, la tira lo sigue 1:1. Al soltar, la misma inercia, friccion, cambio a medio paso y encaje de escritorio.
      - **Al soltar, siempre encaja:** en escritorio un scroll lento se queda donde lo deja la friccion. CA8 pide que la tira se asiente centrada, asi que al levantar el dedo, ya lenta, encaja en el album mas cercano a donde pararia (un paso como mucho), con el mismo muelle.
    - **Escritorio:** 561/562. El unico fallo es el de siempre, `transicion reduced` america a 408 ms. Las 6 capturas, iguales a T0. CA2 a 0 px contra la geometria de T0.
    - **CA8**, en los cinco perfiles moviles: el cambio llega a medio paso, por ejemplo a 31,2 px con un medio paso de 31 en el `iphone`. La lamina nueva esta entonces a 133 px del centro. Se asienta centrada a 250–330 ms de soltar. Un deslizamiento rapido encadena 2 y encaja.
    - **CA9:** el layout de las laminas no cambia nunca. Con reduced motion, un fundido de 200 ms en la lamina y en el bloque, sin escala.
      - El despliegue con `ArrowDown` daba 574 y 581 ms en los iPad. El muelle es el mismo, pero la tolerancia de 0,5 px fijos le pide mas tiempo cuanto mayor es la pantalla (u = 2,1).
      - Con la tolerancia en u (0,5u), como el resto de la tira, da 529 (`ipad-mini`), 527 (`ipad`) y 524 ms (`iphone`).
    - **CA10:** circular, 4 pasos arriba y 4 abajo vuelven a America. Encima de America asoma NY.
    - **«Deslizar cambia de album»** (`diagnostico.mjs`): en vertical sobre la tira, con el indice absoluto de `window.__tira` (con 4 albumes circulares, varios pasos podrian volver al mismo numero). Ok en los cinco perfiles moviles, tambien con reduced motion, M8 en el `ipad` vertical incluido. `ipad-h`, con el carrusel de escritorio, sigue con sus 10 fallos de T0.
    - **Pendiente:** la sensacion del gesto, en el iPhone de Javi.
- [x] **Enmienda 2** · Tira a pantalla completa (Javi, 2026-12-03, canvas «Albumes A a pantalla completa · 3 · nombre en cada banda»)
  - Fichero(s): `TiraAlbumesMovil.tsx`, `MenuMovil.tsx` (`+` blanco en `/albums`), `carruselMovil.mjs` (CA5, CA6 y CA7 con la geometria nueva; color del menu), `spec.md` (enmienda 2)
  - **Hecho:**
    - la zona de la tira es la pantalla entera;
    - las bandas van de borde a borde;
    - la abierta mide 292,5u de alto y el bloque de informacion (78u) va debajo y se mueve con ella;
    - cada banda lleva su nombre y su numero, que se apagan al abrirse;
    - el `+` es blanco en `/albums`.
  - **Medido el 2026-12-03**, con build y sin `npm run dev`. Salidas en el scratchpad: `2026-12-03_024-e2-<perfil>.txt`, y `-e2b-` para la segunda pasada de `ipad` y escritorio.
    - `iphone` 211/211 e `iphone-h` 201/201.
    - `iphone-max`, `ipad-mini` e `ipad`: solo el CA9 por tiempos (fundido reduced de 233–250 ms, despliegue de 556–614 ms), la familia de T0 de la 025.
    - En el `ipad`, la enmienda 1 dio 9 frames intermedios en la primera pasada, con 44 grabados frente a ~85 de los demas perfiles. En la segunda, 13 de 52: ok.
    - `ipad-h`: deslizar en `/albums` y E2, como en T0.
    - **Escritorio:** las 6 capturas iguales a `025-capturas-base/` en las dos pasadas. Todos los fallos repetidos estan en la lista de tiempos de T0 de la 025: `transicion` CA8b/CA13/CA11 reduced y B10. CA5b ya fallaba en T0 y T1 de la 025. CA3, CA4 y `ny` salieron solo en la primera pasada.
    - **Por mirar en el iPhone:** al deslizar, la etiqueta de la banda de arriba pasa bajo el `+`; en reposo no se tocan.
- [ ] **T3** · Transicion de ida en movil
  - Fichero(s): `flight.ts`, `store.ts` si hace falta, `TiraAlbumesMovil.tsx`, `carruselMovil.mjs` (CA11), `albumMovil.mjs` (CA9 de la 023)
  - Comprobacion: CA11, y CA9 de `album-movil`, en los cinco perfiles; CA3 en escritorio.
- [ ] **T4** · Transicion de vuelta en movil
  - Fichero(s): `flight.ts`, `TiraAlbumesMovil.tsx`, `carruselMovil.mjs` (CA12)
  - Comprobacion: CA12 con `← ALBUMS` y con el boton atras, con y sin scroll y con reduced motion.
- [ ] **T5** · Telefono en horizontal
  - Paso 1: propuesta de medidas en capturas → Javi → enmienda de `spec.md`.
  - Paso 2: maqueta `movil-h`.
  - Comprobacion: CA5 a CA12 en `iphone --horizontal` con las medidas aprobadas.

## Cierre

- [ ] Javi para su `npm run dev`. `node scripts/diagnostico.mjs` con build en escritorio (CA1, CA2, CA3) y `medir-carrusel --comparar <T0>` (la geometria de T0, ver arriba); los cinco perfiles y `ipad --horizontal` (CA4 a CA13). Salidas en el scratchpad para copiar a `evidencia/`
- [ ] Push de la rama (Javi) y preview de Vercel. CA14: Javi en el iPhone 13 y el iPad mini
- [ ] `CLAUDE.md` y `docs/design-spec-v2.md` (§2, §6 y Motion inventory #3 y #4) actualizados; `docs/ESTADO.md`: M8 (en vertical) y M10 (carrusel)
- [ ] Estado de `spec.md` → Implementada
