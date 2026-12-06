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
- [x] **T1** · Rutas bajo `[lang]`, todo en ingles todavia
  - **Primero, la prueba:** con la estructura A, navegar de `/about` a `/es/albums` y de vuelta; ¿el mismo nodo `<main>` del landing y el mismo contexto GL? Si no, estructura B (plan).
  - **Prueba hecha el 2026-12-06** en un worktree aparte (`next dev`, chromium 1440×900; sin commit, el worktree ya se quito de git). Salidas: `2026-12-06_026-t1-prueba-A.txt` y `-B.txt` en el scratchpad, y el script `t1-remontaje.mjs`.
    - Recorrido: `/` → `ABOUT ME` → enlace a `/es/albums` → enlace a `/` → atras. A cada paso se mira si el `<main>` del landing y el `<canvas>` GL son los mismos nodos.
    - **A remonta el landing:** al llegar a `/es/albums` los dos son nodos nuevos, y otra vez al volver a `/`. No hay recarga (el estado de `window` sigue), pero React rehace el arbol entero por debajo de la raiz.
    - **B lo conserva:** el mismo `<main>` y el mismo `<canvas>` en los cinco pasos; solo cambia la pagina.
    - **Va B** (Javi, 2026-12-06: «ve con B»; enmienda 1 de la spec, sobre CA2).
  - **Hecho con B:**
    - las seis paginas bajo `src/app/[lang]/`. `[lang]/layout.tsx` solo valida el idioma (`dynamicParams = false`), y la raiz sigue fuera con el landing;
    - `next.config.ts`: `rewrites` en `afterFiles` (sin prefijo → `/en/...`, con exclusiones explicitas) y `redirects` `/en/*` → `/*` (308);
    - `src/i18n/index.ts` (`IDIOMAS`, `idiomaDe`, `sinIdioma`, `rutaLocal`). Los hooks (`useIdioma`, `useRutaSinIdioma`) van en `src/i18n/hooks.ts`, con `"use client"`, porque el layout de servidor importa `index.ts`;
    - `lang` de `<html>`: un script en linea del `<head>` en la carga (`SCRIPT_LANG`, sin regex: con una regex las barras escapadas no llegaban y fallaba en cada ruta) y `LangHtml` en cada navegacion;
    - los cuatro `usePathname` comparan con `sinIdioma`, y tambien el `popstate` de `AlbumTransitionLayer` (`window.location.pathname`).
  - **Medido el 2026-12-06** (con build, `next start`). Salidas en el scratchpad: `2026-12-06_026-t1-<perfil>.txt`, `2026-12-06_026-t1-idioma.txt` y el script `t1-idioma.mjs`.
    - **`curl`:** las 6 rutas con y sin `/es` → 200; `/en`, `/en/albums` y `/en/album/sol` → 308 a su ruta sin prefijo. Una foto, una mascara del atlas, `grano.png`, `robots.txt`, `favicon.ico` y `/lab/tube` → 200. `/nada`, `/es/nada` y `/fr/albums` → 404.
    - **`t1-idioma.mjs`, las 12 rutas:** consola a 0 errores, un solo `<main>` visible, y `lang` `en` o `es` ya en el primer pintado. La navegacion `/` → `/about` → `/es/albums` conserva el `<main>` y el `<canvas>` del landing, con `lang="es"`.
    - **CA1, escritorio:** las 6 capturas iguales a `026-capturas-base`; consola a 0; 546 de 562. Los 16 fallos estan todos en la lista de T0 (duraciones de `transicion` y B10).
    - **`iphone`:** 211 de 211.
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
