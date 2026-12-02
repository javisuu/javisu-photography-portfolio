# Tareas 025 · Movil minimo: sin barra, menu y landing infinito

- **Plan:** `plan.md` (2026-12-02)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores, con su comprobacion, y se commitea al verificarse.

- [x] **T0** · Linea base
  - **Fichero(s):** ninguno.
  - **Comprobacion** (con build y sin `npm run dev`):
    - escritorio con `--capturas-guardar <scratchpad>/025-capturas-base`;
    - los cinco perfiles y `ipad --horizontal`;
    - el payload RSC de `/` y de `/album/america` con 15 y con 31 fotos en el landing, que decide entre 15 y 31 (umbral de 15 KB del plan).
  - **Medido el 2026-12-02**, codigo de `c905b27` (el de `9cef2ba` en `src/`). Salidas en el scratchpad: `2026-12-02_025-t0-<perfil>.txt` y `2026-12-02_025-t0-escritorio-2.txt`.
    - **Escritorio:** las 6 capturas guardadas en `025-capturas-base/`. Una segunda pasada (`--capturas-comparar`) las da iguales.
      - **Ruido de tiempos:** las dos pasadas fallan en tiempos que no coinciden entre si: duraciones de `transicion` (CA8b, CA13 y CA11 reduced, de 437 a 1396 ms), B10 «NEXT ALBUM empieza arriba» y un frame largo en atlas (CA13 en una pasada, CA15 en la otra).
      - En T2 de la 024 solo fallaba un fundido. El codigo de escritorio no ha cambiado desde entonces, asi que es la maquina, mas lenta hoy.
      - **Para esta spec:** un fallo de escritorio solo cuenta si se repite en dos pasadas y no esta en esta lista.
    - **Moviles:**
      - `iphone-max` e `ipad-mini`: sin fallos.
      - `iphone` e `iphone-h`: el fundido reduced de `/albums` a 233 y 283 ms (CA9 de la 024, banda 170–230), tambien por tiempos.
      - `ipad`: CA9 de `album-movil` («next ny»).
      - `ipad-h`: sus `goto` agotados de siempre, deslizar, E2 y CA9 dpr, como en T0 de la 024.
    - **15 o 31:** las 31 fotos serializadas ocupan 10 576 bytes; las 15 destacadas, 5275. Son 5,3 KB de mas, por debajo del umbral de 15 KB, asi que **van las 31**, solo para movil.
- [x] **T1** · Navegacion: sin barra general, el icono del menu y la cruz
  - **Fichero(s):**
    - `BarraMovil.tsx`, `MenuMovil.tsx`, `PanelMovil.tsx`, `layout.tsx`;
    - las cuatro `page.tsx`;
    - `LandingComposition.tsx` (contador). El contador de `AlbumsCarousel.tsx` no se toca: en movil no se ve;
    - `TiraAlbumesMovil.tsx` (su zona se mide desde el icono del menu, ya sin `← Suquia`);
    - `navegacion.mjs`, `carruselMovil.mjs` y `diagnostico.mjs` (la vuelta a `/` pasa por el menu si no hay enlace visible).
  - **Comprobacion:**
    - CA3 a CA6 en los cinco perfiles;
    - CA1 y CA2 en escritorio;
    - capturas de los tres iconos en el `iphone` → Javi elige.
  - **Medido el 2026-12-02.** Salidas en el scratchpad: `2026-12-02_025-t1-<perfil>.txt`.
    - `iphone`, `iphone-max`, `iphone-h` e `ipad`: sin fallos, con las comprobaciones nuevas de `navegacion` (CA3 a CA6).
    - `ipad-mini`: CA9 de la 024 por tiempos (despliegue 580 ms y fundido reduced 233 ms), la misma familia que en T0.
    - `ipad-h`: los `goto` agotados de siempre y deslizar/CA9 dpr, como en T0. Fuera de movil, el menu da `display: none`.
    - **Escritorio:** las 6 capturas iguales a `025-capturas-base/` (CA1). Los fallos son los de tiempos de la lista de T0 (`transicion`, B10, frames del atlas); ninguno nuevo que se repita.
- [ ] **T2** · Composicion generada, sin numero ni `CREDITS`, una sola vuelta
  - **Fichero(s):** `landingLayoutMovil.ts`, `LandingMovil.tsx`, `LandingComposition.tsx`, `globals.css` y `landingMovil.mjs`.
  - **Comprobacion:**
    - CA7, CA8, CA12 y CA14 en los cinco perfiles;
    - el blend con una foto bajo SUQUIA;
    - CA1 y CA2;
    - capturas de dos o tres rangos de tamano → Javi elige.
  - El panel del final se quita aqui: con una vuelta, el landing todavia tiene final.
- [ ] **T3** · Infinito por vueltas con ventana
  - **Fichero(s):** `LandingMovil.tsx`, `LandingComposition.tsx` (`focalFrom` con `mod H`) y `landingMovil.mjs`.
  - **Comprobacion:**
    - CA9, CA10 y CA11 (`iphone --cpu 4`) en los cinco perfiles;
    - CA1 y CA2.
- [ ] **T4** · Telefono en horizontal
  - **Fichero(s):** `landingLayoutMovil.ts`, `globals.css`.
  - **Comprobacion:** CA13 en `iphone --horizontal`, y CA3 a CA5 en horizontal.

## Cierre

- [ ] Javi para su `npm run dev`. `node scripts/diagnostico.mjs` con build en escritorio, `--capturas-comparar` contra T0, los cinco perfiles e `ipad --horizontal`. Salidas en el scratchpad para copiar a `evidencia/`
- [ ] Push de la rama (Javi) y preview de Vercel. CA15: Javi en el iPhone 13 y el iPad mini
- [ ] `CLAUDE.md` («Mobile navigation», «Mobile landing»), `docs/design-spec-v2.md` §1 y §6 y `docs/ESTADO.md` actualizados
- [ ] Estado de `spec.md` → Implementada. Despues, la enmienda 2 de la 024 y su T3
