# Plan 025 · Movil minimo: sin barra, menu y landing infinito

- **Spec:** `spec.md` (aprobada el 2026-12-02: «vale»)
- **Rama:** `feat/025-movil-minimo`, sacada de `feat/024-carrusel-tactil`. La 024 no esta en `main`, y esta spec toca su pagina (`albums/page.tsx`) y su contador.

## Enfoque

**Escritorio intacto por construccion.** Todo lo visible cuelga de `movil:` y `movil-h:`, como en las specs 020 a 024. CA2 lo demuestra con capturas a 0 px contra T0.

### 1. Navegacion

**`BarraMovil.tsx`** solo pinta la barra de album: en `/album/[slug]` con la cabecera pasada (`useCabeceraPasada`, `BarraMovil.tsx:38-65`). En el resto de casos no devuelve nada.
- `ENLACES` y el modo general desaparecen.
- El `pb-[78px]` / `pb-[57px]` se quita de `/about`, `/albums`, `/atlas` y `/credits`.
- **En `/album/[slug]` se queda,** para que la barra de album no tape el pie al final de la pagina. CA3 se lee asi en esa ruta: con `scrollY` 0 no hay barra, pero el hueco del final sigue.
- **El contador del carrusel** (`AlbumsCarousel.tsx:971`, `movil:bottom-[94px]`) y el del landing (`LandingComposition.tsx:1120`) bajan a su margen sin barra. El de `/albums` lo recoloca la enmienda 2 de la 024; aqui solo baja.

**Disparador nuevo, `src/components/movil/MenuMovil.tsx`.** Es un `<button>` fijo arriba a la derecha:
- **Caja:** 44 × 44 px, a 9 px del borde en vertical y a 47 px en horizontal (los margenes de la 020).
- **Icono:** un SVG de trazo fino en `#111111`.
- **Montaje:** una vez desde el layout raiz, hermano del landing, como `BarraMovil`, sin `transform` ni `opacity` propios. Nunca es ancestro del `<h1>` (CA6). Fuera de `movil:`, `display: none`.
- **Accesibilidad:** `aria-controls={PANEL_ID}` y `aria-expanded`, desde el mismo store `panel.ts`.
- **En el landing:** tocar SUQUIA sigue abriendo el panel (`LandingComposition.tsx:1186-1203`, sin cambios).

**`PanelMovil.tsx`:**
- **La cruz:** el boton `Close` de abajo (`PanelMovil.tsx:120`) pasa a ser una cruz arriba a la derecha, en la misma caja que el icono. Al abrir, el icono se convierte en la cruz en el mismo sitio.
- **Enlaces:** se anade `Suquia` → `/` al principio. Siguen About Me, Albums, Atlas y Credits.
- **Bloqueo del scroll:** ya existe (`touch-none` y `touchmove` cancelado, `PanelMovil.tsx:46-52`). La pagina no se mueve, asi que al cerrar con la cruz se queda en la misma ruta y el mismo `scrollY` sin restaurar nada.
- **`← Suquia`:** desaparece en movil de `/albums` y `/credits` (`movil:hidden`). En escritorio sigue.

**Icono:** en T1 se proponen tres en capturas del iPhone, y Javi elige:
- dos lineas horizontales;
- un `+`;
- un punto.

Si ninguno se lee bien, se usa la palabra `MENU` en 12 px con espaciado.

### 2. Composicion del landing movil

Un componente nuevo, **`src/motion/LandingMovil.tsx`**:
- **Donde:** se renderiza dentro del `<main>` del landing, hermano del contenedor de fotos de escritorio y en el mismo contexto de apilado. El blend del `<h1>` sigue mezclando con sus fotos.
- **Escritorio:** el contenedor de escritorio lleva `movil:hidden`, y el nuevo `hidden movil:block`. En escritorio el nuevo no computa nada.
- **Clase:** sus fotos usan `landing-movil-foto`, no `.landing-photo`. Las invariantes y las secciones de escritorio no las ven.
- **Sin parpadeo:** el HTML del servidor ya trae la primera vuelta, igual que la 021 traia sus colocaciones.

**La colocacion la genera una funcion pura,** `componerLandingMovil(fotos, semilla)` en `src/motion/landingLayoutMovil.ts`:
- **Para N fotos:** responde «barajar anadir mas fotos».
- **Determinista:** una semilla fija, de modo que el servidor y el cliente den lo mismo.
- **Reglas, de las respuestas de Javi:**
  - el ancho de cada foto sale de un rango con al menos tres tamanos, como mucho el 40 % del ancho (CA7);
  - la foto entera dentro de los lados;
  - huecos verticales variables;
  - solape parcial permitido, pero nunca de mas de un tercio de la foto de debajo;
  - nunca tres fotos seguidas en la misma columna (CA8);
  - de 8 a 14 fotos por pantalla.
- **Unidades:** en vertical, todo en vw, como en la 021, asi que una tablet es la misma composicion escalada. En horizontal, alto como mucho 160 px y entre los margenes de 47 px.
- **Rango exacto:** en T2 se proponen dos o tres rangos en capturas, y Javi elige.
- **Fuera:** el numero bajo cada foto y la etiqueta `CREDITS` girada, solo en movil.
- **Parallax:** se mantiene, con el `depth` de la 021 (0,9–1,1 veces el scroll), y es 1,0 con reduced motion (CA14).

**¿15 o 31 fotos?** T0 mide cuanto pesa pasar al landing las 31 en vez de las 15. Es el payload RSC de cada ruta, porque el landing persistente se serializa en todas.
- **Si el aumento es ≤ 15 KB** (sin comprimir) en `/` y en `/album/america`, se pasan las 31, solo para movil, en un prop aparte.
- **Si es mayor,** se queda con las 15. El generador funciona igual con las dos.

### 3. Infinito por vueltas con ventana

Es la tecnica medida en la web de Gregor (anadir contenido al acercarse al final, con scroll nativo), con un tope de DOM que ella no tiene:
- **Vueltas:** la composicion es una vuelta de alto `H`. La vuelta `k` se coloca con `top: k·H` dentro de un contenedor absoluto de alto `vueltasCargadas · H`.
- **Anadir:** cuando quedan menos de 2 pantallas para el fondo, `vueltasCargadas` sube en 1. Solo crece el alto del contenedor, por debajo de lo que se ve: el contenido de arriba no se mueve, asi que Safari no corta la inercia ni salta `scrollY`.
- **Ventana:** solo se montan las vueltas `actual − 1`, `actual` y `actual + 1`. Al ser absolutas, desmontar una vuelta de arriba no cambia la altura ni el `scrollY`. Tope de DOM: 3 vueltas × N fotos (CA10).
- **Mismo orden:** cada vuelta repite la composicion de la primera (CA9). El parallax se calcula por vuelta.
- **Imagenes:** las de las vueltas 1 en adelante son `loading="lazy"` y piden el mismo `src` y los mismos `sizes` que la vuelta 0, asi que salen de la cache.
- **Sin fin, sin panel al final:** `panelAlFinal` y `panelFinalArmado` (`LandingComposition.tsx:874-898`) se borran. El contador del landing (`focalFrom`) calcula con `scrollY mod H`, como el escritorio con Lenis.
- **Sin Lenis ni `GLSurface`:** siguen sin montarse en movil, sin cambios en `useEsMovil`.

**Alternativa descartada:** saltar `scrollY` hacia atras una vuelta, que es lo que hace Lenis `infinite`. En iOS, mover el scroll por codigo corta la inercia, el mismo motivo que llevo a la 021 a dejarlo finito.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/components/movil/BarraMovil.tsx` | modificar | Solo el modo album |
| `src/components/movil/MenuMovil.tsx` | crear | El icono fijo que abre el panel |
| `src/components/movil/PanelMovil.tsx` | modificar | La cruz arriba, en lugar de `Close`, y el enlace `Suquia` |
| `src/app/layout.tsx` | modificar | Monta `MenuMovil`. Si gana el «31», pasa las fotos de movil |
| `src/app/{about,albums,atlas,credits}/page.tsx` | modificar | Fuera el `pb` de la barra; `← Suquia` con `movil:hidden` en `albums` y `credits` |
| `src/motion/AlbumsCarousel.tsx` | modificar | Solo `movil:bottom` del contador (linea 971) |
| `src/motion/LandingComposition.tsx` | modificar | `movil:hidden` en el contenedor de escritorio; monta `LandingMovil`; fuera el panel del final, el numero y `CREDITS` en movil; `focalFrom` con `mod H` |
| `src/motion/LandingMovil.tsx` | crear | Las vueltas con ventana, el parallax y el anadido |
| `src/motion/landingLayoutMovil.ts` | modificar | `componerLandingMovil`. La tabla a mano de la 021 se borra |
| `src/app/globals.css` | modificar | Reglas de `.landing-movil-foto` bajo `movil` y `movil-h`; fuera las de `.landing-photo` en movil que ya no se usan |
| `scripts/lib/navegacion.mjs` | modificar | CA3, CA4, CA5 y CA6 |
| `scripts/lib/landingMovil.mjs` | modificar | CA7 a CA11, CA13 y CA14. Fuera CA9 y CA13 de la 021 (el final y el panel del final) |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| El blend deja de mezclar con las fotos nuevas, por un contexto de apilado distinto | Media | Alto | `LandingMovil` es hermano del contenedor de hoy, sin `transform`/`opacity`/`isolation` en su raiz. La invariante del blend y una captura con una foto bajo SUQUIA en T2 |
| Desmontar una vuelta de arriba mueve `scrollY` en Safari (scroll anchoring) | Media | Alto | Vueltas absolutas en un contenedor de alto fijo, y `overflow-anchor: none` en el contenedor. CA9 mide que `scrollY` nunca salta. Javi lo prueba en el iPhone |
| Un tiron al anadir o montar una vuelta (31 `<img>` de golpe) | Media | Medio | Se anade con 2 pantallas de margen, y las imagenes son lazy y vienen de cache. CA11 mide justo ese momento a `--cpu 4`. Si falla, se monta la vuelta en dos mitades |
| La emulacion no reproduce la inercia de iOS (M9) | Alta | Medio | CA15: Javi, en su iPhone 13, con un deslizamiento largo y rapido |
| Pasar a 31 fotos engorda cada ruta | Baja | Medio | Se mide en T0 y se decide por el umbral de 15 KB |
| La composicion generada queda fea en algun ancho | Media | Medio | Capturas en los cinco perfiles en T2, y Javi elige el rango |

## Vuelta atras

- **Rama:** `feat/025-movil-minimo`.
- **Como se revierte:** `git revert` de los commits de T1 a T3, sin `--force`. Cada tarea es un commit y deja el sitio cargando.
- **Que invariante avisaria de que esto ha roto algo:**
  - las de siempre: blend, wordmark, un solo `<main>` visible, sin scroll horizontal y fotos enteras;
  - las capturas de escritorio a 0 px;
  - CA9: un `scrollY` que salta.

## Verificacion

- **T0:** linea base con build, sin `npm run dev`:
  - escritorio, con `--capturas-guardar`;
  - los cinco perfiles y `ipad --horizontal`;
  - el peso de las 15 frente a las 31.
- **Cada tarea:** escritorio con `--capturas-comparar` (CA1 y CA2) y sus CA en los cinco perfiles.
- **Salidas:** en el scratchpad, `2026-12-0X_025-<tarea>-<perfil>.txt`, para que Javi las copie a `evidencia/`.
- **CA15:** Javi, en la preview de Vercel.
