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
- [ ] **T2** · Gestos y fisica vertical
  - Fichero(s): `TiraAlbumesMovil.tsx`, `carruselMovil.mjs` (CA8, CA9, CA10), `diagnostico.mjs` («deslizar cambia de album» en vertical)
  - Comprobacion:
    - CA8, CA9 y CA10 en los cinco perfiles;
    - reduced motion con fundido de 200 ms;
    - ajuste de las constantes con Javi en el iPhone, si hace falta.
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
