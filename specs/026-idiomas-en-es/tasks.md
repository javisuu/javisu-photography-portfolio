# Tareas 026 · Version EN | ES

- **Plan:** `plan.md` (aprobado por Javi el 2026-12-04: «si»)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores, con su comprobacion, y se commitea al verificarse.

- [x] **T0** · Linea base
  - **Fichero(s):** ninguno.
  - **Comprobacion** (con build y sin `npm run dev`):
    - escritorio con `--capturas-guardar <scratchpad>/026-capturas-base`;
    - los cinco perfiles e `ipad --horizontal`;
    - el payload RSC de `/` (referencia del riesgo del payload).
  - **Medido el 2026-12-05**, codigo de `5f863e6`. Salidas en el scratchpad: `2026-12-05_026-t0-<perfil>.txt`.
    - **Escritorio:** consola a 0 errores, 536 de 553. Las 6 capturas guardadas en `026-capturas-base/`.
      - Los 17 fallos son la familia de ruido de tiempos de la T0 de la 025: duraciones de `transicion` (CA8b, CA13, CA11 reduced; de 443 a 1560 ms), CA5b (apertura 0.001), B10 «NEXT ALBUM empieza arriba» en los cuatro albumes, y CA15 del atlas (1 frame largo).
      - Uno nuevo en la lista: E2 «rescatado sin caer al DOM» en `/album/america`, porque la foto 0 no termino de decodificar en 1500 ms. El mismo E2 pasa en `/` en la misma pasada. Es tiempo, no codigo; entra en la lista.
      - **Para esta spec:** igual que en la 025, un fallo de escritorio solo cuenta si se repite en dos pasadas y no esta en esta lista.
    - **Moviles:** `iphone` 211/211, `iphone-max` 211/211, `ipad-mini` 212/212, `ipad` 212/212 e `iphone-h` 201/201, sin fallos. `ipad-h` 92/94: solo deslizar en `/albums` (con y sin reduced motion), el fallo conocido.
    - **Payload de `/`** (`next start`, el RSC que va dentro del HTML, `self.__next_f.push`): 21 662 bytes, 4399 con gzip. HTML entero: 187 172 bytes, 16 892 con gzip.
      - De referencia: `/albums` 25 711 (5366 gzip) y `/about` 24 746 (5113 gzip).
      - El umbral del plan (+15 KB) se mide contra los 21 662 bytes de `/`, con el mismo metodo.
- [ ] **T1** · Rutas bajo `[lang]`, todo en ingles todavia
  - **Primero, la prueba:** con la estructura A, navegar de `/about` a `/es/albums` y de vuelta; ¿el mismo nodo `<main>` del landing y el mismo contexto GL? Si no, estructura B (plan).
  - **Fichero(s):** el arbol de `src/app/` bajo `[lang]/`, `next.config.ts` (`rewrites`, `redirects`), `src/i18n/index.ts` (`sinIdioma`, `rutaLocal`, `useIdioma`), los cuatro `usePathname`.
  - **Comprobacion:**
    - CA1: capturas a 0 px y 0 fallos nuevos;
    - `curl` de una foto, una mascara del atlas y `robots.txt`;
    - `/es/...` responde con `lang="es"`, con el texto aun en ingles;
    - `/en/albums` → 308 a `/albums`;
    - la consola a 0 errores en las 6 rutas de los dos prefijos.
- [ ] **T2** · Diccionarios y datos en los dos idiomas
  - **Fichero(s):** `src/i18n/en.ts`, `es.ts`, `photos.ts`, cada componente con texto, `generateMetadata`.
  - **Comprobacion:**
    - CA1 (el ingles sigue identico);
    - CA2, CA3 y CA4;
    - `transicion` en los dos idiomas;
    - el payload de `/` frente a T0.
- [ ] **T3** · El control `EN | ES`, el scramble y el idioma por defecto
  - **Fichero(s):** `IdiomaControl.tsx`, `Texto.tsx`, `scrambleIdioma.ts`, `LandingComposition.tsx` y las cabeceras de escritorio, `PanelMovil.tsx`, `src/proxy.ts`.
  - **Comprobacion:**
    - CA5, CA6, CA7, CA8 y CA9;
    - capturas de la cabecera en escritorio y del panel en el iPhone, en los dos idiomas → Javi.
- [ ] **T4** · Diagnostico en los dos idiomas
  - **Fichero(s):** `diagnostico.mjs` (`--idioma`), `navegacion.mjs`, `idioma.mjs`.
  - **Comprobacion:** CA10 en los cinco perfiles e `iphone`/`ipad --horizontal`, con y sin `--idioma es`.

## Cierre

- [ ] Javi para su `npm run dev`. Diagnostico con build en escritorio (`--capturas-comparar` contra T0) y los perfiles, en los dos idiomas. Salidas en el scratchpad para copiar a `evidencia/`
- [ ] Push de la rama (Javi) y preview de Vercel. CA11: Javi en el iPhone 13 y el iPad mini
- [ ] `CLAUDE.md` (rutas bajo `[lang]`, diccionarios, `photos.ts` bilingue), `docs/design-spec-v2.md` (§6 y el control) y `docs/ESTADO.md` actualizados
- [ ] Estado de `spec.md` → Implementada
