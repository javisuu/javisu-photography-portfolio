# Spec 026 · Version EN | ES

- **Estado:** Implementada (2026-12-09; CA11, Javi en el iPhone 13 y el iPad mini sobre la preview de `22378e1`: «ok»). Aprobada (Javi, 2026-12-04: «si»); enmienda 1, CA2 (Javi, 2026-12-06: «ve con B»)
- **Fecha:** 2026-12-04
- **Requiere decision de Javi:** Si (motivo: GLSurface y scroll infinito del landing, si cambiar de idioma lo desmonta; texto junto al wordmark; todas las traducciones son de Javi)

## Problema

El sitio esta solo en ingles, salvo los textos de Javi, que van cada uno en su idioma. Javi pide (2026-12-04): «hay que hacer la versión EN | ES».

- **Documento:** `<html lang="en">` fijo (`src/app/layout.tsx:49`); titulo y descripcion de la pagina en ingles (`src/app/layout.tsx:21-22`).
- **Interfaz en ingles**, repartida por componentes. Por ejemplo:
  - el panel movil (`src/components/movil/PanelMovil.tsx:31-34`, `aria-label` en `:74`, `:101` y `:113`);
  - el visor del atlas, «View All Photographs» y «Close» (`src/components/AtlasViewer.tsx:4` y `:109`);
  - la leyenda del atlas (`src/motion/Atlas.tsx:1583` y `:1587`);
  - los creditos (`src/app/credits/page.tsx:30-32`);
  - la navegacion y el descriptor del landing (`src/motion/LandingComposition.tsx`).
  - El inventario completo es el primer paso del plan.
- **Textos de Javi, mezclados.** Cada uno lleva su `lang` (`src/data/photos.ts:42`):
  - de album: tres en `es` (`src/data/photos.ts:104-106`, `:117-119`, `:130-132`) y uno en `en` (`:145-147`);
  - citas: una en `es` (`:221`) y cuatro en `en` (`:313`, `:346`, `:453`, `:486`).
  - Los titulos de foto (`src/data/photos.ts:1`, `:155`) y los lugares de album («España & France», `:111`) tambien son texto.
- **Ya reservado:** el lienzo movil pone el idioma en el panel abierto (`docs/referencias/movil/Nav-B.dc.html:31`, `EN` a `#A8A8A8`). El `EN · ES` de la barra quedo oculto hasta esta spec (`specs/020-navegacion-movil/spec.md:42`, `docs/design-spec-v2.md:94`).
- **Pendiente desde el 2026-11-12:** cookie o prefijo, idioma por defecto y las traducciones (`docs/ESTADO.md:254`).
- **El diagnostico busca etiquetas inglesas literales** en `scripts/lib/navegacion.mjs` (4) y `scripts/diagnostico.mjs` (2).

## Objetivo

Todo el sitio se lee entero en ingles o en espanol, y se cambia de uno a otro con un control `EN | ES`. La version inglesa queda identica a la de hoy, al pixel. No hay texto inventado: cada traduccion la escribe o la aprueba Javi.

## Fuera de alcance

- Mas idiomas que estos dos.
- Cambiar el diseno, la composicion o el movimiento de cualquier pagina. Solo cambia el texto, y el control de idioma se anade.
- **El wordmark:** `SUQUIA` y el pie «JAVIER SUAREZ SUQUIA» son un nombre y no se traducen.
- La bio de `/about`: sigue siendo `[PLACEHOLDER BIO]` hasta que Javi la escriba (`docs/ESTADO.md:249`). Esta spec solo deja sitio para sus dos versiones.
- Traduccion automatica en tiempo de ejecucion: los textos son fijos y viven en el repo.

## Zonas afectadas

- [x] Landing (`src/motion/LandingComposition.tsx` y alrededores): navegacion, descriptor y contador; el landing persistente del layout raiz.
- [x] Wordmark (`src/motion/DecipherWordmark.tsx`): no cambia su texto, pero el descriptor de debajo si.
- [x] Carrusel de albumes (`src/motion/AlbumsCarousel.tsx`, `src/motion/TiraAlbumesMovil.tsx`): titulos y lugares.
- [x] Pagina de album (`src/motion/AlbumPhotos.tsx`, `src/components/AlbumTexts.tsx`): pies, NEXT ALBUM y textos.
- [x] Atlas (`src/app/atlas/`, `src/motion/Atlas.tsx`, `src/components/AtlasViewer.tsx`).
- [ ] Renderizador GL (`src/motion/GLSurface.tsx`): no se toca, pero un cambio de idioma no puede desmontarlo (CA5).
- [x] Datos (`src/data/photos.ts`): cada texto, en dos idiomas.
- [x] Navegacion movil (`src/components/movil/`), About, Credits, metadatos y diagnostico.

## Choca con el spec

Nada. `docs/design-spec-v2.md:143` ya deja abierto «About page copy and languages (EN / EN+ES)». Las etiquetas siguen en mayusculas con tracking a 12–13 px y los titulos en serif.

Un riesgo, que no es choque: las etiquetas en espanol son mas largas («SOBRE MÍ» frente a «ABOUT ME», «ÁLBUMES» frente a «ALBUMS»). El scramble de las etiquetas usa huecos de ancho fijo por letra (`CLAUDE.md`, «ScrambleText»). CA8 mide que nada se solape.

## Criterios de aceptacion

Cada uno es un comando con su resultado esperado. `<es>` es la URL en espanol de cada ruta, segun la decision de la pregunta 1.

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs --capturas-comparar <scratchpad>/026-capturas-base` (base: T0 de esta spec, en ingles) | **El ingles no cambia:** las capturas de escritorio, iguales a la base al pixel. 0 fallos nuevos frente a T0 (los de tiempos de la lista de T0 de la 025 no cuentan). |
| CA2 | `curl -s <ruta>` y `curl -s <es>`, en las 6 rutas y en cada album | **Idioma en el HTML del servidor:** `<html lang="en">` en ingles y `<html lang="es">` en espanol. Cada pagina lleva dos `<link rel="alternate" hreflang>` (`en` y `es`) que apuntan a su par. Titulo y descripcion en el idioma de la pagina. |
| CA3 | Seccion nueva `idioma` del diagnostico: cada nodo de texto visible de cada ruta en espanol, en escritorio y en los cinco perfiles | **Sin restos del otro idioma:** 0 textos en ingles. Solo valen los del diccionario `es` o de una lista cerrada: `SUQUIA`, nombres propios, lugares, numeros y coordenadas. Lo mismo al reves, en ingles. |
| CA4 | Diagnostico, `idioma`: un texto de Javi en cada ruta en espanol | **Textos de Javi:** cada texto de album y cada cita salen en el idioma de la pagina, con su `lang` igual al de la pagina. 0 con `placeholder` en produccion. |
| CA5 | Diagnostico, `idioma`: en `/`, se marca el `<main>` del landing; se pulsa el control; se comprueba el nodo | **Cambiar de idioma no desmonta el landing:** el `<main>` es el mismo nodo; en escritorio, el mismo contexto GL (`window.__glDiag`), sin un segundo `getContext`; el wordmark lee `SUQUIA` a los 3,5 s. |
| CA6 | Diagnostico, `idioma`: en cada ruta, pulsar el control | **Mismo sitio, otro idioma:** se llega a la misma ruta en el otro idioma. En un album, la misma foto en pantalla (`scrollY` ±1 px). La consola, a 0 errores. |
| CA7 | Diagnostico, `idioma`: tras elegir ES, recorrer `ALBUMS` → un album → NEXT ALBUM → menu → `ATLAS` | **El idioma se mantiene:** cada pagina sale en espanol; ningun enlace interno lleva al ingles. |
| CA8 | Diagnostico, `idioma`: rectangulos de cada etiqueta de navegacion en espanol, escritorio a 1440x900 y los cinco perfiles | **Las etiquetas largas caben:** ningun par de etiquetas se solapa; 0 px de scroll horizontal; el control no tapa el icono del menu ni ninguna etiqueta. |
| CA9 | Diagnostico, `idioma`: el control `EN \| ES` | **El control:** en movil, una zona tactil de al menos 44 x 44 por idioma. El idioma activo en `#111111` y el otro en `#A8A8A8` (`Nav-B.dc.html:31`). El estilo de etiqueta: mayusculas, tracking de 0,18–0,22 em y 12–13 px. |
| CA10 | `node scripts/diagnostico.mjs --dispositivo <perfil>` en los cinco perfiles, `iphone --horizontal` e `ipad --horizontal`, en los dos idiomas | 0 fallos nuevos frente a T0. Las invariantes de siempre (un solo `<main>`, ancestros del blend limpios, `SUQUIA` en reposo) tambien en espanol. |
| CA11 | Javi en el iPhone 13 y el iPad mini, con la preview de Vercel | Lee todo el sitio en los dos idiomas y cambia de uno a otro desde el menu. |


## Enmienda 1 · CA2 con la estructura B (Javi, 2026-12-06: «ve con B»)

- **Por que:** la prueba de T1 (`tasks.md`, T1) midio que con la estructura A, `app/[lang]/layout.tsx` como raiz, ir de `/about` a `/es/albums` rehace el `<main>` del landing y su `<canvas>` GL. Con la B los conserva. Va B: la raiz sigue siendo `app/layout.tsx`, que no conoce el idioma.
- **CA2 queda asi:**
  - `<html lang>` en el HTML del servidor es siempre `en`. En `/es/...` lo pone a `es` un script en linea del `<head>`, antes de pintar.
  - Se mide en el navegador: `document.documentElement.lang` es `es` en cada ruta en espanol, en la carga y tras cada navegacion.
  - Lo demas de CA2 no cambia y sigue saliendo del servidor: los dos `hreflang`, el titulo y la descripcion en el idioma de la pagina.
- **Lo que se pierde:** un lector que no ejecuta JavaScript ve `lang="en"` en las paginas en espanol. Los `hreflang` siguen diciendo a los buscadores que idioma tiene cada URL.

## Respuestas de Javi (2026-12-04)

1. **Prefijo `/es`, el ingles sin prefijo:** «si».
2. **Idioma por defecto:** el del navegador en la primera visita, y despues el que elija el visitante.
3. **Control:**
   - **Escritorio:** Javi propone abajo a la izquierda («¿abajo a la izquierda?»). Ver la pregunta abierta A.
   - **Forma:** Javi plantea una sola etiqueta con el otro idioma (`ES` en ingles; al pulsar, la pagina pasa a espanol y la etiqueta a `EN`), con la duda de si se entiende. Ver la pregunta abierta B.
4. **Textos de Javi:** «proponme un borrador para las dos versiones (ahora está mezclado)». El borrador esta en `textos.md`, para su ok linea a linea.
5. **Titulos de foto y lugares:** se traducen («si»). Borrador en `textos.md`.
6. **Nombres de album:** iguales en los dos idiomas («si»).

## Respuestas de Javi (2026-12-04, segunda ronda)

- **El caballo es «Orio».** La cita de Cowboy dice «Orión» (`src/data/photos.ts:221`) y se corrige a «Orio».
- **«Luna de Sol» y «Bridge Vibes»:** iguales en los dos idiomas.
- **«Lo de atlas vale»:** el control de escritorio va arriba a la derecha, tras `ATLAS`, en la linea de la navegacion (opcion 2 de A).
- **«Lo del movil, vale»:** en movil, el control va en el panel abierto, como en el lienzo (C).
- **Sin respuesta, va la propuesta salvo que Javi diga otra cosa:**
  - las dos etiquetas `EN | ES` (B);
  - «Home» → «Casa»;
  - «y» en ES y «&» en EN.

## Respuestas de Javi (2026-12-04, tercera ronda)

- **`textos.md` aprobado** («perfecto textos md»), con dos cambios:
  - la cita de Home en ES dice «Esta simple iglesia»;
  - «New York» no se traduce en ningun sitio: «El nombre de la ciudad prevalece».

## Preguntas abiertas (primera ronda)

- **A. Abajo a la izquierda, en escritorio, choca en dos paginas.**
  - **Atlas:** la leyenda ya esta ahi (`src/motion/Atlas.tsx:1578`, `bottom-4 left-4`).
  - **`/albums`:** el bloque de titulo del carrusel esta abajo a la izquierda (lienzo, nota `n_c1`: «titulo abajo a la izquierda»).
  - **En el landing y el album:** abajo a la izquierda esta libre. `CREDITS` va a media altura del borde izquierdo (`src/motion/LandingComposition.tsx:1166`).
  - **Opciones:**
    - abajo a la izquierda, subiendo por encima de la leyenda y del titulo en esas dos paginas, con lo que el control salta de sitio;
    - arriba a la derecha, tras `ATLAS`, en la misma linea de la navegacion y libre en todas las rutas.
  - **Recomendacion:** capturas de las dos en el primer paso del plan y decides viendolas.
- **B. Una etiqueta o las dos.**
  - Una sola `ES` se lee bien como «cambiar a espanol» si esta escrita en el idioma de destino. Pero suelta no dice en que idioma estas, y a algunos les parece el idioma actual.
  - **Recomendacion: las dos, `EN | ES`.** La activa en `#111111` y la otra en `#A8A8A8`, como en el lienzo (`Nav-B.dc.html:31`). Se pulsa la gris. Ocupa poco mas y no deja dudas.
  - Si prefieres una sola, la variante mas clara es la palabra entera en el otro idioma: «ESPAÑOL» / «ENGLISH».
- **C. Movil:** el control en el panel abierto, como en el lienzo. ¿Ok?
- **D. Las dudas de `textos.md`:**
  - Orio u Orión;
  - los titulos que peor se traducen;
  - «Nueva York»;
  - «y» o «&».

## Preguntas cerradas (texto original de la spec)

1. **Como se elige el idioma en la URL.**
   - **Recomendacion: prefijo `/es`, con el ingles sin prefijo.** Asi todas las URL de hoy siguen igual (CA1), cada idioma se puede enlazar y Google indexa los dos (CA2). El HTML del servidor sale en su idioma, sin parpadeo. El plan debe conseguir que el landing persistente no se desmonte al cambiar (CA5).
   - **Cookie, con la misma URL:** no se puede compartir un enlace en espanol, y el servidor tiene que leer la cookie en cada peticion, asi que las paginas dejan de ser estaticas.
2. **Idioma por defecto.** ¿Ingles siempre, o el del navegador en la primera visita (redirigir a `/es` si `Accept-Language` empieza por `es`)? Recomendado: el del navegador solo en la primera visita a `/`, y luego lo que elija el visitante.
3. **Donde va el control.**
   - **En movil:** el lienzo lo pone en el panel abierto (`Nav-B.dc.html:31`). ¿Ahi?
   - **En escritorio:** no hay diseno. ¿Arriba a la derecha junto a `ATLAS`, o abajo?
   - **Separador:** ¿`EN | ES` (tu mensaje) o `EN · ES` (el lienzo)?
4. **Textos de Javi en el otro idioma.** Cada texto de album y cada cita existe hoy en un solo idioma.
   - ¿Los traduces tu, o te propongo un borrador de cada uno y tu lo apruebas o lo reescribes?
   - Mientras falte una traduccion, ¿sale el original con su `lang`, o no sale?
5. **Etiquetas de interfaz.** «ABOUT ME» → «SOBRE MÍ», «ALBUMS» → «ÁLBUMES», «NEXT ALBUM» → «SIGUIENTE ÁLBUM», «Close» → «Cerrar»… ¿Te propongo la tabla entera para que la apruebes?
6. **Titulos de foto y lugares.** ¿Se traducen? Por ejemplo, «San Miguel Street» o «España & France» frente a «Spain & France». Los nombres de ciudad quedan como estan.
7. **El titulo del album** («América», «Norte», «Sol», «NY»): ¿igual en los dos idiomas?

## Enmienda 2 · Tres titulos iguales en los dos idiomas (Javi, 2026-12-28)

Javi: «somos la gente es "We are the people" tanto en inglés como en español, giño a la cancion, "Duna en San Sebastián", "Dune" giño a la peli, "vaquero" cowbow en ambas»; y sobre la duna, «dune en san sebastian».

- `We Are the People` y `Cowboy` se quedan en ingles tambien en ES; la duna pasa a `Dune en San Sebastián` en ES. EN no cambia.
- Despues, Javi: «SOl rojo, barco ->  "A donde vamos?"». `Red Sun, Boat` es `¿A dónde vamos?` en ES (con la apertura y la tilde del español), y en EN `Where Are We Going?` (propuesta de Claude, Javi: «si»).
- Cambiado en `src/data/photos.ts` (los cuatro `title.es`) y en `textos.md`.
