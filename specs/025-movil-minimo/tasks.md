# Tareas 025 · Movil minimo: sin barra, menu y landing infinito

- **Plan:** `plan.md` (2026-12-02)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores, con su comprobacion, y se commitea al verificarse.

- [ ] **T0** · Linea base
  - **Fichero(s):** ninguno.
  - **Comprobacion** (con build y sin `npm run dev`):
    - escritorio con `--capturas-guardar <scratchpad>/025-capturas-base`;
    - los cinco perfiles y `ipad --horizontal`;
    - el payload RSC de `/` y de `/album/america` con 15 y con 31 fotos en el landing, que decide entre 15 y 31 (umbral de 15 KB del plan).
- [ ] **T1** · Navegacion: sin barra general, el icono del menu y la cruz
  - **Fichero(s):**
    - `BarraMovil.tsx`, `MenuMovil.tsx`, `PanelMovil.tsx`, `layout.tsx`;
    - las cuatro `page.tsx`;
    - `AlbumsCarousel.tsx` (contador) y `LandingComposition.tsx` (contador);
    - `navegacion.mjs`.
  - **Comprobacion:**
    - CA3 a CA6 en los cinco perfiles;
    - CA1 y CA2 en escritorio;
    - capturas de los tres iconos en el `iphone` → Javi elige.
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
