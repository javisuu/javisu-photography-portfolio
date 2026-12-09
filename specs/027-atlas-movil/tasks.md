# Tareas 027 · Atlas en movil

- **Plan:** `plan.md` (aprobado el 2026-12-09, con la spec: «si»)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores y se commitea al verificarse. En cada tarea que toca `src/`, ademas de sus CA: CA1 (escritorio a 0 px contra `027-capturas-base`) e `iphone` sin fallos nuevos.

- [x] **T0** · Linea base
  - **Fichero(s):** `scripts/diagnostico.mjs`, solo la captura nueva `atlas-visor` en `capRoutes` (clic en `[data-atlas-tour]`, con reduced motion). Commit propio antes de guardar la base. Sin `src/`.
  - **Comprobacion** (con build y sin `npm run dev`):
    - escritorio con `--capturas-guardar <scratchpad>/027-capturas-base`, y una segunda pasada con `--capturas-comparar` que salga igual;
    - `iphone`, `iphone-max`, `ipad-mini`, `ipad`, `iphone --horizontal` e `ipad --horizontal`, en ingles y con `--idioma es`;
    - CA11: `--dispositivo iphone-max --cpu 4 --fluidez-atlas --medir /atlas` y lo mismo con `ipad-mini`, contra `next start` local + `--url`;
    - anotar el buffer del canvas en el iPhone, `scrollHeight` frente a `innerHeight`, y la familia de ruido de tiempos de la T0 de la 025/026.
  - **Medido el 2026-12-09** sobre `0a33c5f` (con la T8 de la 026). Salidas `2026-12-09_027-t0-*.txt` y `027-capturas-base/` en el scratchpad.
    - **Escritorio** (con build): tsc, lint y build ok, consola 0, 625 de 629; la segunda pasada, 635 de 639, con las 7 capturas iguales a la base (`atlas-visor` 0 px). Los 4 fallos, CA11 reduced de `transicion` (401–501 ms), de la lista de ruido de T0.
    - **Moviles:**
      - `iphone`, `iphone-max` (288/288) e `iphone-h` (278/278), en `en` y `es`;
      - `ipad-mini` 288/289 (`en`: fundido reduced de `carrusel-movil`, 233 ms; `es`: apertura del panel, 328 ms);
      - `ipad` 285/289 en `en` y 287/289 en `es`: tiempos de `carrusel-movil` (553–554 ms, 233 ms), «la vertical pierde ancho» (104 px) y CA9 de `album-movil`, todos de la familia de T0 de la 024/025;
      - `ipad-h` 167/170: deslizar en `/albums` (el conocido) y E1 de `?diag` sin muestras.
    - **CA11** (`next start` en :3102, cpu x4, `--fluidez-atlas`): arrastre de 2 s con **9 frames > 50 ms en `iphone-max`** y **57 en `ipad-mini`** (pellizco: 4 y 28). La primera corrida dio `ruta invalida` por la conversion de rutas de Git Bash; repetida con `MSYS_NO_PATHCONV=1`.
- [x] **T1** · Seccion `atlas-movil` del diagnostico (primero la prueba; hoy sale en rojo)
  - **Fichero(s):**
    - `scripts/lib/atlasMovil.mjs` (nuevo, con la forma de `albumMovil.mjs`);
    - `scripts/diagnostico.mjs`: montarla en modo dispositivo; «visor del atlas» con `[data-atlas-viewer]`; la invariante del buffer con `min(dpr, 2)` en movil.
  - **Mide:** CA2 a CA10, CA14 y CA15; fuera de movil (`ipad --horizontal`), la parte de CA1.
  - **Comprobacion:** corre en los seis perfiles; sobre el codigo de hoy, el rojo esperado (CA2 sin `dvh`, CA4 con `VIEW ALL` pisando el credito, CA5 con el visor lateral, CA10 a dpr 3 en el iPhone); escritorio sin cambios.
  - **Hecho:** `scripts/lib/atlasMovil.mjs`; en `scripts/diagnostico.mjs`, la seccion montada en modo dispositivo, «visor del atlas» con `[data-atlas-viewer]` y la invariante del buffer con `min(dpr, 2)` tambien para el canvas del atlas en movil.
  - **Medido el 2026-12-09** sobre el codigo de hoy (`--medir /atlas`, `2026-12-09_027-t1-*.txt`):
    - `iphone`: el rojo esperado. CA2 sin `dvh`; CA10 buffer 1170 × 1299 (esperado 780 × 866); CA4 `VIEW ALL` × credito, `Close` × `+`, `RESET VIEW` visible; CA5 visor 110,0,280,664; CA7 miniaturas de 56 px; CA15 dos flechas; CA9 200 ms; CA8 sin gestos. Ok: CA2 sin scroll (la emulacion no tiene barras), CA3, la foto entera y reduced motion.
    - `iphone --horizontal`: el globo de hoy mide **110 px de alto** (canvas 0,231,750,110): el titulo de escritorio se come la pantalla. Con el visor abierto, el titulo y el subtitulo se cruzan con el pie de la foto.
    - `ipad --horizontal`: visor lateral a todo el alto y `RESET VIEW`: ok.
- [x] **T2** · Pagina: alto `100dvh`, titulo del frame, globo debajo
  - **Fichero(s):** `src/app/[lang]/atlas/page.tsx`.
  - **Comprobacion:** CA2 y CA3 en los cuatro perfiles e `iphone-h`; CA1 (el traslado del `fontSize`); `navegacion` CA5 de la 025.
  - **Hecho:** `movil:h-dvh` en el `<main>`; el titulo a 44/48 px a 16 px de los bordes (`movil-h:` 32/36 px, 47 px de lado); el `fontSize` en linea pasa a la clase `text-[length:clamp(40px,8vw,72px)]`.
  - **Medido el 2026-12-09** (`2026-12-09_027-t2-*.txt`):
    - CA2 (sin scroll, `100dvh` en el CSSOM) y CA3, ok en `iphone`, `iphone-max`, `ipad-mini`, `ipad` e `iphone-h`. El canvas empieza en 125 px (iPhone; antes 231) y en horizontal mide **261 px de alto (antes 110)**.
    - CA1: las 7 capturas de escritorio iguales a la base, `atlas` y `atlas-visor` incluidas; tsc y lint ok; consola 0.
    - `navegacion`, ok en la pasada completa del iPhone.
    - La pasada de escritorio tuvo mas ruido de tiempos que T0 (CA8b/CA13/CA11 de `transicion`, CA15 del atlas con 1 frame largo) y B10 en los cuatro albumes con `scrollY` sin leer («—»): repetido **sin T2** (`git stash`), B10 falla igual (`2026-12-09_027-t2-b10-sin.txt`). Es el entorno (`next dev` compilando la ruta siguiente con la maquina cargada), no T2.
    - De paso, la seccion `atlas-movil` mide los solapes con la caja del texto (un `Range`), no la del elemento: el `<h1>` de bloque daba «Atlas × +» con la palabra lejos del `+`.
- [x] **T3** · dpr del canvas como mucho 2 en movil
  - **Fichero(s):** `src/motion/Atlas.tsx` (`draw()`).
  - **Comprobacion:** CA10; CA11 frente a T0. Si `ipad-mini` no mejora, se anota y decide Javi.
  - **Hecho:** en `draw()`, `dpr = esMovilAlCargar() ? Math.min(dpr, 2) : dpr` (el unico uso del dpr en el atlas).
  - **Medido el 2026-12-09** (`2026-12-09_027-t3-*.txt`):
    - CA10 y la invariante del buffer, ok en `iphone` (780 × 1078, antes 1170 × 1617), `iphone-max` (860 × 1267) e `ipad-mini` (1536 × 1837, ya a dpr 2).
    - CA11 (`next build` + `next start`, cpu x4): arrastre en `iphone-max` **9 → 2 frames > 50 ms** (pellizco 4 → 3); en `ipad-mini` **57 → 55** (pellizco 28 → 33): no mejora, como era de esperar a dpr 2. **Anotado para Javi.**
    - CA1: las 7 capturas de escritorio iguales a la base; tsc y lint ok, consola 0. Fallos de tiempos y B10, la familia de entorno de T2.
- [ ] **T4** · Reposo: leyenda, credito, `VIEW ALL` y fuera `RESET VIEW`
  - **Fichero(s):** `src/motion/Atlas.tsx`, solo clases `movil:` y `data-*`.
  - **Comprobacion:** CA4 en reposo, en `en` y `es`; `navegacion` CA3 de la 025; CA1.
- [ ] **T5** · La hoja inferior, fija y sin animacion
  - **Fichero(s):** `src/lib/movil.ts` (`useModoAtlas`), `src/components/AtlasHoja.tsx` (nuevo), `src/motion/Atlas.tsx`.
  - **Comprobacion:** CA5, CA7, CA15 y CA4 con la hoja abierta (`en` y `es`); CA1, incluida `atlas-visor`; `ipad --horizontal` con el visor lateral.
- [ ] **T6** · El globo se centra encima de la hoja
  - **Fichero(s):** `src/motion/Atlas.tsx` (`centerShiftRef` con x/y, `desplazamientoVisor`).
  - **Comprobacion:** CA6 en 3 fotos del recorrido; CA1 y la seccion `atlas` de escritorio.
- [ ] **T7** · Movimiento y gestos de la hoja
  - **Fichero(s):** `src/components/AtlasHoja.tsx`, `src/app/globals.css`.
  - **Comprobacion:** CA8 y CA9 (con y sin reduced motion); CA6 tras deslizar; CA1.
- [ ] **T8** · Telefono en horizontal: hoja a la derecha
  - **Fichero(s):** `AtlasHoja.tsx`, `Atlas.tsx` (`"hoja-h"`), `globals.css` (`movil-h:`).
  - **Comprobacion:** CA14, y CA4, CA6 y CA7 en `iphone --horizontal` (`en` y `es`); `ipad --horizontal` con el visor lateral (CA1); capturas de la hoja en horizontal para Javi (no hay frame: maqueta propuesta).

## Cierre

- [ ] Diagnostico con build: escritorio con `--capturas-comparar` (dos pasadas), los seis perfiles en `en` y `es` (CA12), CA11 con el mismo servidor que en T0. Salidas en el scratchpad para copiar a `evidencia/`
- [ ] Push de la rama (Javi) y preview de Vercel. CA13: Javi en el iPhone 13 (vertical y horizontal) y el iPad mini
- [ ] `CLAUDE.md`, `docs/design-spec-v2.md` (§5, §6 y changelog) y `docs/ESTADO.md` (M5, M6 y M10; M7 sigue SIN VERIFICAR)
- [ ] Estado de `spec.md` → Implementada
