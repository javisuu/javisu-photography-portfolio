# Plan 024 · Carrusel de albumes tactil

- **Spec:** `spec.md` (aprobada el 2026-11-28: «aprove, ok albums carousel»; el permiso para tocar `src/motion/AlbumsCarousel.tsx` queda dado)

## Enfoque

**Escritorio intacto por construccion.** La tira vertical va en un componente nuevo; el carrusel de escritorio no cambia de logica.

**1. Quien se monta.** Un envoltorio cliente, `src/motion/CarruselAlbumes.tsx`, lee `useEsMovil` (`src/lib/movil.ts:38`):
- **`esMovil === true`:** monta la tira nueva.
- **`null` (servidor e hidratacion) y `false`:** monta el `AlbumsCarousel` de hoy. En escritorio no se desmonta ni se remonta nunca: el arbol es el mismo que ahora.
- **Sin destello en movil:** para que no se vea el carrusel de escritorio antes de hidratar, su raiz lleva `movil:invisible`. Es una clase que fuera de `movil:` no computa nada.
- **La pagina:** `src/app/albums/page.tsx` cambia `AlbumsCarousel` por el envoltorio y se queda como esta.

**2. Fisica compartida sin cambiar el escritorio.** Las funciones puras y las constantes de la fisica salen tal cual de `AlbumsCarousel.tsx` a `src/motion/carouselPhysics.ts`, como hizo la spec 019 con `carouselGeometry.ts`:
- funciones: `stepDistanceFactor`, `springStep`, `clamp`, `mod`;
- constantes: `FRICTION`, `SPRING_OMEGA`, `OPEN_SPEED`, `SLOW_SPEED`, `FAST_OPENNESS*`, `TRAIL_*`, `SNAP_*`, `MAX_DT_MS`, `REFERENCE_FRAME_MS`.

El escritorio las importa y no cambia ninguna linea de su bucle. CA2 (geometria a 0 px) lo demuestra. El bucle de la tira es una copia del de escritorio (`AlbumsCarousel.tsx:562-825`) con el eje girado. No se generaliza el bucle de escritorio a dos ejes: seria tocar 260 lineas cerradas para ahorrar una copia.

**3. La tira, `src/motion/TiraAlbumesMovil.tsx`.** Es el modelo de escritorio con los ejes cambiados:
- **Geometria:** la unidad es `u = innerWidth / 390` en vertical.
  - **Banda:** 56u de alto.
  - **Hueco:** 6u.
  - **Lamina abierta:** 268u de alto.
  - **Ancho de cada lamina:** el natural de su portada a 268u, constante, sea banda o abierta. Da 357u en apaisada (America, NY) y 201u en vertical (Norte, Sol), centrada. Asi la foto nunca cambia de tamaño: la banda es una ventana de 56u sobre ella (respuesta de Javi del 2026-11-28, «Narrower bands»).
- **`computeFrame` vertical:** igual que `AlbumsCarousel.tsx:192-224`, pero con `y` y alto en lugar de `x` y ancho. El paso es `STEP = 62u`. El centro es el de la zona de la tira, medido en el DOM (de la base de `← Suquia` a la parte de arriba del bloque de informacion), no el del viewport.
- **Pliegue:** la lamina se maqueta a 268u y se muestra con `scaleY(alto / 268u)`. Su hijo lleva la contraescala `scaleY(268u / alto)`, con `transform-origin` arriba o abajo segun la direccion congelada. Es la misma regla de anclaje que `carouselGeometry.ts:42-74`, girada. La deriva del `<img>` va en Y.
- **Panel de grano:** el de escritorio, `PANEL_OPACITY * (1 - apertura)`.
- **Entrada:**
  - **Arrastre en Y:** con `touch-action: none` en la tira, porque la pagina no tiene scroll nativo (CA7). Arrastrar hacia arriba avanza.
  - **Rueda:** `deltaY`, para poder medir en escritorio emulado.
  - **Teclado:** `ArrowDown` y `ArrowUp`.
  - **Toque en la abierta:** lanza la transicion, por el mismo camino que `onPointerUp` en `AlbumsCarousel.tsx:878-890`.
- **Constantes en px por frame de referencia** (umbrales de velocidad, estela, deriva): se escalan por `STEP / 142`, el paso de escritorio. Asi un mismo gesto en proporcion da la misma fisica. Si en el iPhone se siente distinto, se ajustan en T2 con Javi.
- **Circular:** indices con `mod` y una ventana de laminas por encima y por debajo, como `computeSlotsPerSide`.
- **Reduced motion (`n_aa`):** sin muelle. Al cambiar de album la apertura salta, y la lamina nueva y el bloque de informacion entran con un fundido de opacidad de 200 ms. Ni escala ni estela.

**4. Maqueta fija** (`src/app/globals.css`, bajo `@variant movil`):
- `main` de `/albums` a `100dvh` en lugar de `h-screen`, para M10;
- bloque de informacion fijo bajo la tira: titulo 30/34, lugar 12 px 0.18em `#888`, contador `NN / 04` a 14 px `#666`;
- el contador `01 —— 04` de escritorio, oculto en movil.

La tira mide su zona en cada `resize` (y con `visualViewport`) y centra la abierta en ella.

**5. Transicion movil** (`src/motion/albumTransition/flight.ts`, dos funciones nuevas: `startAlbumOpenMovil` y `startAlbumReturnMovil`). Reutilizan la capa, el store y los destinos de la spec 019 (`TransitionTarget`, `getTarget`):
- **Ida (`n_tr` adaptada a A), en tres pasos:**
  1. `scale(0.98)` en 80 ms.
  2. El clon de la lamina abierta (ya a todo su ancho) va con translate y scale al rect de la `<img>` de la foto 1, sin recortarse.
     - Si la portada no es la foto 1 (America, Sol), el clon lleva la foto 1 y se cierra con un fundido cruzado de 150 ms. Es la «lamina que sube» de escritorio, a la vez que la portada se aparta.
     - Las bandas, arriba y abajo, salen hacia abajo fundiendose.
     - El titulo de 30 px sube 16 px y se apaga, mientras el `<h1>` de 64 px aparece bajando 16 px.
     - La etiqueta y el lugar entran por fundido.
  3. Cubic-out, 720 ms en total.
- **Vuelta:** el mismo recorrido al reves en 600 ms si `scrollY` es 0; si no, el fundido de 300 ms. Hoy el escritorio ya decide asi (`flight.ts:852`).
- **Reduced motion:** el fundido cruzado de 300 ms de `startAlbumOpenReduced`, que ya existe (`flight.ts:653`).
- **El escritorio sigue con `startAlbumOpen` / `startAlbumReturn` sin cambios.** La tira llama solo a las suyas.

**6. Telefono en horizontal (respuesta 3).**
- **Propuesta para el diseño:** la misma tira escalada al alto disponible (`u = alto util / 844`, aprox.), con el bloque de informacion en una columna a la derecha. Primero se proponen las medidas en capturas, y no se maqueta nada hasta que Javi las apruebe (enmienda de la spec).
- **Lo de 1 a 5 es igual en vertical y en horizontal**, salvo la unidad y donde va el bloque de informacion.

**7. Diagnostico.**
- **Seccion nueva `carrusel-movil`** (`scripts/lib/carruselMovil.mjs`). La tira expone una sonda de solo lectura, `window.__tira`: indice activo, apertura de cada lamina y la zona. Es como `window.__atlas` (spec 016).
- **«Deslizar cambia de album»** (`scripts/diagnostico.mjs:708-722`) desliza en vertical cuando el perfil es `movil:`.
- **CA9 de `album-movil`** (`scripts/lib/albumMovil.mjs`) toca la lamina abierta de la tira.
- **Una captura de `/albums` mas** en `--capturas-guardar` / `--capturas-comparar`, añadida en T0, antes de la linea base.

**Alternativa descartada: scroll nativo con snap (`n_aa`).** Javi pidio el mecanismo de escritorio en vertical (respuesta 4), y con scroll nativo la tira no podria ser circular sin recolocar el scroll bajo la inercia de iOS.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/motion/carouselPhysics.ts` | crear | Funciones puras y constantes de la fisica, movidas tal cual |
| `src/motion/AlbumsCarousel.tsx` | modificar | Importa la fisica del modulo nuevo; `movil:invisible` en su raiz. Nada mas |
| `src/motion/TiraAlbumesMovil.tsx` | crear | La tira vertical |
| `src/motion/CarruselAlbumes.tsx` | crear | El envoltorio que elige por `useEsMovil` |
| `src/app/albums/page.tsx` | modificar | Usa el envoltorio; `movil:h-[100dvh]` |
| `src/app/globals.css` | modificar | Maqueta movil de `/albums`, solo dentro de `@variant movil` / `movil-h` |
| `src/motion/albumTransition/flight.ts` | modificar | `startAlbumOpenMovil` y `startAlbumReturnMovil`; las de escritorio no cambian |
| `src/motion/albumTransition/store.ts` | modificar, si hace falta | La instantanea de la tira (laminas en Y) |
| `scripts/lib/carruselMovil.mjs` | crear | Seccion `carrusel-movil` |
| `scripts/diagnostico.mjs` | modificar | Registrar la seccion; deslizar en vertical en `movil:`; captura de `/albums` |
| `scripts/lib/albumMovil.mjs` | modificar | CA9 con la tira |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| Mover la fisica a un modulo cambia el escritorio | Baja | Alto | Se mueve el texto tal cual. CA2: geometria de `medir-carrusel` y capturas a 0 px |
| El carrusel de escritorio se ve un instante en movil antes de hidratar | Media | Medio | `movil:invisible` en su raiz; la tira se pinta en el primer render cliente |
| La fisica de escritorio, en px, se siente demasiado rapida o lenta en una tira de 62u por paso | Media | Medio | Constantes escaladas por `STEP / 142`; ajuste en el iPhone con Javi (T2) |
| `touch-action: none` en la tira roba gestos del navegador (atras desde el borde) | Baja | Medio | Solo en la tira, no en la pagina; los bordes de 16u quedan libres |
| El clon de la ida no coincide con la foto 1 por la escala `--u` | Media | Medio | Destino medido en el DOM (`getTarget`), no calculado; CA11 a ± 1 px |
| `100dvh` en navegadores sin soporte | Baja | Bajo | `h-screen` queda como respaldo antes en la misma regla |

## Vuelta atras

- **Rama:** `feat/024-carrusel-tactil`.
- **Como se revierte:** `git revert` de los commits de la rama. El envoltorio es el unico punto de entrada: dejarlo montando siempre `AlbumsCarousel` apaga la tira entera.
- **Que avisaria de que esto ha roto algo:**
  - en escritorio: `medir-carrusel --geometria --comparar evidencia/2026-10-26_012-geometria-ref.json`, las capturas de T0 y la seccion `transicion`;
  - en movil: `carrusel-movil`, `navegacion` y «deslizar cambia de album».

## Verificacion

| Comprobacion | CA | Salida |
|---|---|---|
| `node scripts/diagnostico.mjs --capturas-comparar <T0>` con build | CA1, CA2, CA3 | `evidencia/AAAA-MM-DD_024-escritorio.txt` |
| `node scripts/medir-carrusel.mjs --geometria <salida> --comparar evidencia/2026-10-26_012-geometria-ref.json` | CA2 | `evidencia/AAAA-MM-DD_024-geometria.txt` |
| `--dispositivo` en los cinco perfiles y en `ipad --horizontal` (`carrusel-movil`, `navegacion`, `album-movil`, `notas-movil`) | CA4 a CA13 | `evidencia/AAAA-MM-DD_024-<perfil>.txt` |
| Javi en el iPhone 13 y el iPad mini, sobre la preview | CA14 | En `tasks.md`, con sus palabras |

Las salidas van al scratchpad, y Javi las copia a `evidencia/` (regla deny de `.claude/settings.json`).
