# Tareas 026 · Version EN | ES

- **Plan:** `plan.md` (aprobado por Javi el 2026-12-04: «si»)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores, con su comprobacion, y se commitea al verificarse.

- [ ] **T0** · Linea base
  - **Fichero(s):** ninguno.
  - **Comprobacion** (con build y sin `npm run dev`):
    - escritorio con `--capturas-guardar <scratchpad>/026-capturas-base`;
    - los cinco perfiles e `ipad --horizontal`;
    - el payload RSC de `/` (referencia del riesgo del payload).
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
