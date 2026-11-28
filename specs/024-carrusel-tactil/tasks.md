# Tareas 024 · Carrusel de albumes tactil

- **Plan:** `plan.md` (2026-11-28)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores, con su comprobacion, y se commitea al verificarse.

- [ ] **T0** · Linea base
  - Fichero(s): `scripts/diagnostico.mjs` (captura de `/albums` en `--capturas-guardar` / `--capturas-comparar`)
  - Comprobacion:
    - **Escritorio con build:** `--capturas-guardar <scratchpad>/024-capturas-base`;
    - `medir-carrusel --geometria`, contra `evidencia/2026-10-26_012-geometria-ref.json`;
    - **los cinco perfiles y `ipad --horizontal`:** sin fallos nuevos frente al cierre de la 023, salvo los de `/albums` ya conocidos.
- [ ] **T1** · Fisica a `carouselPhysics.ts`, envoltorio y tira en reposo
  - Fichero(s): `carouselPhysics.ts`, `AlbumsCarousel.tsx` (solo imports y `movil:invisible`), `CarruselAlbumes.tsx`, `TiraAlbumesMovil.tsx` (maqueta en reposo, sin gestos), `albums/page.tsx`, `globals.css`, `scripts/lib/carruselMovil.mjs` (CA5, CA6, CA7)
  - Comprobacion:
    - CA2 a 0 px en escritorio;
    - CA5, CA6 y CA7 en los perfiles en vertical;
    - capturas para Javi.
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

- [ ] Javi para su `npm run dev`. `node scripts/diagnostico.mjs` con build en escritorio (CA1, CA2, CA3) y `medir-carrusel --comparar`; los cinco perfiles y `ipad --horizontal` (CA4 a CA13). Salidas en el scratchpad para copiar a `evidencia/`
- [ ] Push de la rama (Javi) y preview de Vercel. CA14: Javi en el iPhone 13 y el iPad mini
- [ ] `CLAUDE.md` y `docs/design-spec-v2.md` (§2, §6 y Motion inventory #3 y #4) actualizados; `docs/ESTADO.md`: M8 (en vertical) y M10 (carrusel)
- [ ] Estado de `spec.md` → Implementada
