# Plan 027 · Atlas en movil

- **Spec:** `spec.md` (aprobada el 2026-12-09, con el plan: «si»)
- **Rama:** `feat/027-atlas-movil`, desde `main` en `13b4935` (incluye la T8 de la 026, fusionada antes de T0).
- Borrador del subagente de planificacion (solo lectura) a partir del codigo de `3420917`; revisado por el agente principal.

## Enfoque

**El escritorio queda intacto por construccion.**
- **Lo visual** (alto y titulo de la pagina, leyenda, credito, `RESET VIEW`, vista previa hover) va con clases `movil:` / `movil-h:` (`src/app/globals.css:19-28`).
- **Lo que depende del modo** (que visor se monta, hacia donde se desplaza el centro del globo, tope del dpr):
  - se decide con `useModoAtlas()`, nuevo en `src/lib/movil.ts`, que devuelve `"escritorio" | "hoja" | "hoja-h"`;
  - es una suscripcion viva a `MOVIL_QUERY` y `MOVIL_H_QUERY`, las mismas cadenas que el CSS; en el servidor, `"escritorio"`;
  - vivo y no `useEsMovil`, porque un iPad cargado en vertical y girado debe volver al visor lateral, como hace su CSS;
  - el visor nunca se pinta en el servidor (`viewer` empieza en `null`, `src/motion/Atlas.tsx:483`), asi que no hay desajuste de hidratacion.
- **Con `"escritorio"`** cada funcion nueva devuelve los numeros de hoy:
  - desplazamiento x = `atlasViewerWidth(vw)/2` e y = 0;
  - dpr sin tope;
  - el mismo `AtlasViewer`, sin tocar su marcado.

**Las piezas:**
- **Pagina** (`page.tsx`, solo CSS):
  - el `<main>` con `movil:h-dvh`, y `h-screen` como reserva;
  - titulo del frame (44/48 px, a 16 px del borde) y subtitulo como hoy;
  - el canvas, a menos de 24 px bajo el subtitulo;
  - en `movil-h`, margenes de 47 px.
- **dpr:** en `draw()` (`Atlas.tsx:921-930`), `esMovilAlCargar() ? Math.min(devicePixelRatio, 2) : devicePixelRatio`. Lo que se fija al cargar vale aqui, porque el iPad ya tiene dpr 2.
- **Hoja:** componente nuevo, `src/components/AtlasHoja.tsx`, en lugar de ramificar `AtlasViewer`, para que el DOM del visor de escritorio no cambie ni un nodo.
  - Reutiliza `toDMS` y los `data-*` que ya lee el diagnostico (`data-atlas-viewer`, `-photo`, `-thumb`).
  - Contenido: asa, `Close`, contador, la foto entera, titulo, lugar, enlace al album, la linea de coordenadas y camara si cabe (CA15) y la tira de 36 px; sin `‹ ›`.
- **Centro del globo:** `centerShiftRef` pasa a llevar x e y (`Atlas.tsx:538-543`, `893-898`, `936-937`).
  - `"hoja"`: `y = (h - franja)/2`, con `franja` igual al borde de la hoja menos el borde del canvas;
  - `"hoja-h"`: `x = anchoHoja/2`;
  - todas las llamadas pasan por una funcion, `desplazamientoVisor(modo, vp)`.
- **Gestos:** la hoja es hermana del contenedor del globo, no su hija (`Atlas.tsx:1515-1532` frente a `:1575-1577`), asi que sus punteros no llegan a `handlePointerDown`.
  - `touch-action: none` en la foto y la cabecera, `pan-x` en la tira;
  - bloqueo de direccion a los 10 px.
- **Movimiento:**
  - en CSS bajo `movil:`, `atlas-hoja-in`: 380 ms de `translateY(100%)` a 0 (`translateX` en `movil-h`);
  - con reduced motion, fundido;
  - la salida la anima `AtlasHoja` antes de `onClose`;
  - el cambio de foto, 240 ms.

**Descartado:**
- **`useEsMovil`:** se fija al cargar y desincroniza JS y CSS al girar un iPad.
- **`AtlasViewer` con un prop `modo`:** mezcla dos maquetas en el componente cerrado de escritorio.
- **Globo a pantalla completa detras del titulo:** rompe CA3.
- **En horizontal, cerrar arrastrando la foto:** la foto es la zona de cambio de foto (CA14).

**Fuera, como dice la spec:** el tamaño del globo. El del frame (~520 px de diametro en 390) es mayor que la semilla de hoy (`0.42 · min(w,h)`, `Atlas.tsx:711`). Si Javi lo quiere, va como enmienda.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/app/[lang]/atlas/page.tsx` | modificar | `movil:h-dvh` (`:56`); bloque del titulo con `movil:` (`:66`); el `fontSize` en linea del `h1` (`:68-71`) pasa a clase con el mismo valor, mas `movil:text-[44px] movil:leading-[48px]` |
| `src/lib/movil.ts` | modificar | `useModoAtlas()` |
| `src/motion/Atlas.tsx` | modificar | Tope del dpr (`:921-930`). `centerShiftRef` con x/y y `desplazamientoVisor()`. Monta `AtlasHoja` o `AtlasViewer` segun el modo. Leyenda y credito con `movil:` y `data-*`. `RESET VIEW` y vista previa hover con `movil:hidden`. La fila de botones no se corre con la hoja (`:1608`) |
| `src/components/AtlasHoja.tsx` | crear | La hoja inferior y la lateral de `movil-h`: maqueta, gestos, entrada y salida, cambio de foto, linea de coordenadas y camara |
| `src/components/AtlasViewer.tsx` | no se toca | Solo se importa `toDMS` (ya exportado); `pad2` se exporta si hace falta, sin cambiar el render |
| `src/app/globals.css` | modificar | `@keyframes` de la hoja bajo `movil`/`movil-h`, con fundido en reduced motion. `.atlas-viewer` no cambia |
| `scripts/lib/atlasMovil.mjs` | crear | Seccion `atlas-movil`: CA2 a CA10, CA14 y CA15. Fuera de movil, la parte de CA1 |
| `scripts/diagnostico.mjs` | modificar | Captura `atlas-visor` en `capRoutes`. Invariante del buffer con `min(dpr,2)` en movil. «visor del atlas» con `[data-atlas-viewer]`. Monta `seccionAtlasMovil` |
| `CLAUDE.md`, `docs/design-spec-v2.md` (§5, §6), `docs/ESTADO.md` | modificar (cierre) | Atlas en movil; M5, M6 y M10 cerrados en el atlas; M7 sigue abierto |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| El escritorio se mueve un pixel (el `fontSize` del `h1` pasando de `style` a clase, o una clase sin `movil:`) | Media | Alto | Clase arbitraria con el mismo valor. Capturas `atlas` y `atlas-visor` a 0 px contra T0 en cada tarea (CA1). Cada clase nueva fuera de `movil:` es un traslado puro |
| Los gestos de la hoja chocan con los punteros del globo (`setPointerCapture`, contenedor `touch-none`) | Media | Alto | La hoja es hermana del contenedor. `touch-action` por zona, bloqueo de direccion. CA8 |
| El desplazamiento vertical descoloca el pin, el clic o el vuelo | Media | Alto | `cx`/`cy` en un solo sitio; el escritorio pasa y = 0. CA6 en 3 fotos. Si el zoom de `photoR`/`flyTo` no cabe en la franja, la caja visible solo en `"hoja"` |
| El iPad en horizontal pierde el visor lateral | Baja | Alto | `useModoAtlas` vivo, con las cadenas del CSS. CA1 en `ipad --horizontal`. El giro en caliente, Javi (CA13) |
| Las etiquetas en espanol se pisan a 390 px | Alta | Alto | Leyenda en columna de tres filas, como el frame, con el boton alineado a la primera. CA4 con `--idioma es`. Si no cabe, el boton baja a su propia fila |
| La cabecera de la hoja en horizontal queda bajo el `+` (`MenuMovil.tsx:21`) | Alta | Medio | 87 px libres a la derecha de la cabecera en `movil-h`. CA4 incluye el `+` |
| En horizontal, cerrar arrastrando a la derecha choca con deslizar la foto | Alta | Medio | Por zonas: en la foto se cambia de foto; en el asa, la cabecera y el texto se cierra. CA14 |
| CA11 no mejora en `ipad-mini` (ya va a dpr 2 y el canvas crece) | Media | Medio | Se mide en T0 y tras T3, misma maquina y mismo servidor. Si no baja, se para y decide Javi |
| `dvh` y las barras de Safari no se ven en emulacion | Alta | Medio | CA2 lee la regla `dvh` en el CSSOM; la prueba real es CA13 |
| Los tiempos de CA9 dan ruido en una maquina lenta | Media | Bajo | Con build; un fallo cuenta si se repite en dos pasadas |

## Vuelta atras

- **Rama:** `feat/027-atlas-movil`
- **Como se revierte:** `git revert` del commit de cada tarea, sin `--force`. El movil esta en `AtlasHoja.tsx`, `useModoAtlas` y clases `movil:`.
- **Que invariante avisaria de que esto ha roto algo:**
  - las capturas de escritorio (las 6 de siempre mas `atlas-visor`) a 0 px;
  - en escritorio, buffer del canvas = caja × dpr;
  - un solo `<main>` visible y sin scroll horizontal;
  - `navegacion` CA3/CA5 de la 025;
  - la seccion `atlas` de escritorio (spec 016).

## Verificacion

Con build y sin `npm run dev`. Salidas en el scratchpad (`2026-12-XX_027-<tarea>-<perfil>[-es].txt`), para copiar a `evidencia/`. `<p>` = `iphone`, `iphone-max`, `ipad-mini`, `ipad` e `iphone --horizontal`.

| CA | Comando | Nota |
|---|---|---|
| CA1 | `--capturas-comparar <scratchpad>/027-capturas-base` y `--dispositivo ipad --horizontal` | Captura `atlas-visor` nueva en T0 |
| CA2 a CA10, CA15 | `--dispositivo <p>` (seccion `atlas-movil`) | CA4 tambien con `--idioma es`; CA8 por CDP (WebKit: NO MEDIBLE); CA9 con y sin `reducedMotion` |
| CA11 | `--dispositivo iphone-max --cpu 4 --fluidez-atlas --medir /atlas`, e `ipad-mini` | Mismo servidor que en T0 (`next start` + `--url`) |
| CA12 | `--dispositivo <p>` e `ipad --horizontal`, en `en` y `es` | 0 fallos nuevos frente a T0 |
| CA13 | Javi en la preview: iPhone 13 en vertical y horizontal, iPad mini | `dvh` con las barras, inercia real, giro del iPad |
| CA14 | `--dispositivo iphone --horizontal` | Hoja a la derecha; cerrar a la derecha |
