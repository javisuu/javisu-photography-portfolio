# Plan 026 · Version EN | ES

- **Spec:** `spec.md` (aprobada por Javi el 2026-12-04: «si»)
- **Plan:** aprobado por Javi el 2026-12-04 («si»)
- **Textos, los dos idiomas precargados (Javi, 2026-12-04: «¿se puede hacer que las imágenes no se vuelvan a cargar y solo cambien las letras por medio de animación de scramble?» / «o precargar los textos de ambas versiones»):**
- Un diccionario por idioma para la interfaz (`src/i18n/en.ts`, `src/i18n/es.ts`, con el mismo tipo, asi que a `es` no le puede faltar una clave: `tsc` falla).
- En `photos.ts`, cada campo de texto pasa a `{ en, es }`: `title`, `location`, `place.country`, `quote.text` y `text.body`.
- Los textos de Javi pierden su `lang` por texto: el idioma es el de la pagina (CA4).
- Todo sale de `textos.md` tal como esta aprobado; ninguna cadena se escribe nueva en el codigo.
- **Cada texto visible pasa por un componente cliente `<Texto en="…" es="…" />`.** El servidor lo pinta en el idioma de la URL, asi que el HTML de `/es/...` ya sale en espanol, sin parpadeo. El otro idioma viaja en el payload, precargado.
  - **Coste:** unos KB mas por ruta, porque el landing persistente serializa todas las fotos. Se mide en T0 y T2, con un umbral de +15 KB.

**Idioma en el cliente:**
- Un contexto `IdiomaContext`, inicializado con el `lang` de la ruta; `useIdioma()` lo lee.
- `rutaLocal(lang, "/albums")` pone el prefijo a cada enlace interno (CA7).
- `sinIdioma(pathname)` lo quita donde hoy se compara la ruta: `active` del landing, el `+` blanco en `/albums` y la barra del album. Son `LandingComposition.tsx`, `MenuMovil.tsx`, `BarraMovil.tsx` y `AlbumTransitionLayer.tsx`, los cuatro que usan `usePathname`.

**El control `EN | ES` (respuesta 3 y segunda ronda):**
- En escritorio, arriba a la derecha tras `ATLAS`, en la linea de la navegacion.
- En movil, en el panel abierto, en la linea de abajo del lienzo (`Nav-B.dc.html:29-31`).
- La etiqueta activa en `#111111` y la otra en `#A8A8A8`; se pulsa la gris.
- Guarda la cookie `idioma` (un ano).

**Cambiar de idioma no recarga ni navega: solo cambian las letras.**
- **Al pulsar:**
  - el contexto pasa al otro idioma;
  - cada `<Texto>` visible hace scramble del texto viejo al nuevo, con el mismo efecto que las etiquetas de la navegacion (`src/motion/ScrambleText.tsx`): resuelve de izquierda a derecha, en un solo bucle `requestAnimationFrame` para todos, ~600 ms;
  - los que estan fuera de pantalla cambian sin animacion;
  - con `prefers-reduced-motion`, todos cambian de golpe.
- **Ademas:**
  - `history.replaceState` pone la URL del otro idioma; Next 16 sincroniza `usePathname` con el history nativo;
  - `document.documentElement.lang` y `document.title` se actualizan, y se guarda la cookie.
- **Que no cambia:** nada se desmonta. Las fotos, el contexto GL, el scroll y el landing siguen igual. Es el CA5 tal como esta en la spec, sin enmienda.
- **El scramble solo escribe texto:** no anade `transform`, `opacity` ni `filter` a ningun ancestro del `<h1>` con blend. `SUQUIA` y su pie no son `<Texto>`.
- **El riesgo que queda** es el siguiente enlace tras un cambio: el arbol cargado es el de `en`, la URL ya es `/es/...`, y al pulsar `ALBUMS` Next navega a `/es/albums`.
  - Next no lo trata como otra raiz: compara el nombre del parametro e ignora su valor (`node_modules/next/dist/client/components/router-reducer/is-navigating-to-new-root-layout.js:12-45`), asi que es una navegacion de cliente.
  - Falta saber si React remonta el contenido de la raiz al cambiar el valor de `[lang]`. Eso lo mide T1, antes de escribir nada mas (ver «Estructura» abajo).

**Estructura: la decide la prueba de T1.**
- **Decidida: B** (prueba de T1, 2026-12-06; Javi: «ve con B»). Enmienda 1 de la spec, sobre CA2.
- **A, la del patron de Next:** `app/[lang]/layout.tsx` como raiz, con `<html lang={lang}>` desde el servidor.
  - Vale si, en T1, una navegacion de `/about` a `/es/albums` conserva el mismo nodo `<main>` del landing y el mismo contexto GL.
- **B, si A remonta el landing:** la raiz sigue siendo `app/layout.tsx`, con el landing, y solo las paginas van bajo `app/[lang]/`.
  - Como la raiz no conoce el idioma, el landing pinta sus pocos textos (navegacion, descriptor) en los dos idiomas, y una regla CSS sobre `html[lang]` oculta el otro.
  - El `lang` de `<html>` lo pone un script en linea del `<head>` antes de pintar, leyendo la URL.
  - Coste: CA2 pide `<html lang="es">` en el HTML del servidor, y con B solo lo cumple despues de ese script. Seria una enmienda menor, que Javi tendria que aprobar.

**El diagnostico** (`scripts/diagnostico.mjs` y `scripts/lib/`):
- `--idioma es` recorre las mismas rutas con el prefijo (CA10).
- Las etiquetas literales de `navegacion.mjs` (4) y `diagnostico.mjs` (2) se leen del diccionario.
- Una seccion nueva, `scripts/lib/idioma.mjs`, cubre CA2 a CA9.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/app/layout.tsx` | mover a `src/app/[lang]/layout.tsx` (estructura A; en B se queda) | `<html lang={lang}>`, `generateStaticParams`, `generateMetadata` con `alternates.languages` (CA2) |
| `src/app/page.tsx`, `about/`, `albums/`, `album/[slug]/`, `atlas/`, `credits/` | mover bajo `src/app/[lang]/` | texto del diccionario; `generateMetadata` por idioma; `generateStaticParams` de album por idioma y slug |
| `src/app/lab/` | fuera de `[lang]` con su propio layout raiz minimo | herramienta interna, sin idioma |
| `src/app/robots.ts`, `favicon.ico` | se quedan en `src/app/` | — |
| `next.config.ts` | modificar | `rewrites` (EN sin prefijo) y `redirects` (`/en/*` → `/*`) |
| `src/proxy.ts` | crear | idioma por defecto en `/` (respuesta 2) |
| `src/i18n/en.ts`, `es.ts`, `index.ts` | crear | diccionarios, `t()`, `rutaLocal()`, `sinIdioma()`, `useIdioma()` |
| `src/data/photos.ts` | modificar | campos `{ en, es }`; cita de Cowboy con «Orio» (Javi) |
| `src/components/IdiomaControl.tsx` | crear | `EN \| ES`, cookie, `replaceState`, `lang` y titulo |
| `src/i18n/Texto.tsx`, `src/motion/scrambleIdioma.ts` | crear | el texto bilingue y el bucle de scramble compartido |
| `LandingComposition.tsx`, `ScrambleText` (sin cambios), `AlbumsCarousel.tsx`, `TiraAlbumesMovil.tsx`, `AlbumPhotos.tsx`, `AlbumTexts.tsx`, `AlbumPhotoNav.tsx`, `BackToAlbums.tsx`, `flight.ts`, `Atlas.tsx`, `AtlasViewer.tsx`, `Footer.tsx`, `movil/*` | modificar | texto por idioma, enlaces con `rutaLocal`, rutas con `sinIdioma` |
| `scripts/diagnostico.mjs`, `scripts/lib/navegacion.mjs`, `scripts/lib/idioma.mjs` (nuevo) | modificar / crear | `--idioma`, etiquetas del diccionario, CA2 a CA9 |
| `.github/workflows/mirror.yml` | revisar | `public/photos/` no se mueve; sin cambios previstos |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| Mover el layout raiz cambia el orden o los ancestros del `<h1>` con blend | Baja | Alto (zona protegida) | La invariante de ancestros del blend y las capturas a 0 px (CA1) en T1, antes de tocar ningun texto |
| `usePathname()` devuelve la ruta reescrita (`/en/...`) en el servidor y la visible en el cliente: error de hidratacion | Media | Alto (consola con errores, el landing sin `active`) | T1 solo mueve rutas y mide la consola en las 6 rutas; `sinIdioma` acepta las dos formas |
| El `rewrite` atrapa ficheros estaticos (`/photos`, `/atlas/local`, `/textures`, `robots.txt`) | Media | Alto (fotos rotas) | Lista de exclusion explicita; T1 comprueba con `curl` una foto, una mascara del atlas y `robots.txt` |
| Las etiquetas en espanol, mas largas, solapan o saltan con el scramble | Media | Medio | CA8 mide rectangulos en escritorio y en los cinco perfiles; capturas de la cabecera para Javi en T3 |
| La transicion carrusel→album: el scramble de la descripcion y el `store` comparan rutas | Media | Medio | `transicion` del diagnostico en los dos idiomas en T2 |
| Un texto que cambia de largo (un parrafo de album entre dos fotos) mueve las fotos de debajo | Alta | Bajo | El anclaje de scroll del navegador mantiene lo que esta en pantalla; CA6 mide la foto en pantalla antes y despues (±1 px) |
| El scramble de parrafos largos fuerza un layout por frame | Media | Medio | Solo los visibles; un bucle para todos; frames > 50 ms medidos en CA6 |
| Al cambiar de idioma, el arbol cargado es el del otro `lang` y el enlace siguiente remonta el landing | Media | Alto (zona protegida) | Prueba de T1 antes de todo; estructura B si pasa |
| Doble carga de texto en el payload (cada foto con `en` y `es`, serializada en cada ruta por el landing) | Alta | Bajo | Se mide el payload RSC de `/` antes y despues, como en T0 de la 025; umbral: +15 KB |
| La redireccion por `Accept-Language` confunde a los buscadores | Baja | Medio | Solo en `/`, solo sin cookie; `hreflang` en todas las paginas (CA2) |

## Orden con la 025

La 025 esta sin cerrar (docs y estado) y su rama sin fusionar.
- **Javi, 2026-12-04: «vale».** Se cierra la 025, se fusiona `feat/025-movil-minimo` en `main`, y abrir `feat/026-idiomas-en-es` desde `main`.

## Vuelta atras

- **Rama:** `feat/026-idiomas-en-es`
- **Como se revierte:** cada tarea es un commit; `git revert` de los de la 026. T1 (mover rutas) es el unico que toca la estructura entera y se revierte solo.
- **Que invariante avisaria de que esto ha roto algo:** las capturas de escritorio contra `026-capturas-base` (CA1); 0 errores de consola; un solo `<main>`; los ancestros del blend; `SUQUIA` en reposo; fotos sin `opacity: 0`.

## Verificacion

Cada tarea, con build y sin `npm run dev`. Salidas en el scratchpad como `AAAA-MM-DD_026-<tarea>-<perfil>.txt`, para que Javi las copie a `evidencia/`.

| Comprobacion | CA |
|---|---|
| Escritorio con `--capturas-comparar 026-capturas-base`, en ingles | CA1 |
| `curl` de las 6 rutas y de los 4 albumes en los dos idiomas: `lang`, `hreflang`, `<title>` | CA2 |
| `idioma.mjs`: textos visibles contra el diccionario, en los dos idiomas | CA3, CA4 |
| `idioma.mjs`: el control en `/`, el mismo `<main>` y el mismo contexto GL; despues un enlace en ES, y siguen iguales | CA5 |
| `idioma.mjs`: el control en cada ruta, misma ruta y `scrollY`, sin peticiones de imagen nuevas; recorrido en ES | CA6, CA7 |
| `idioma.mjs`: rectangulos y color de las etiquetas y del control | CA8, CA9 |
| Los cinco perfiles, `iphone --horizontal` e `ipad --horizontal`, con y sin `--idioma es` | CA10 |
| Javi en el iPhone 13 y el iPad mini | CA11 |
