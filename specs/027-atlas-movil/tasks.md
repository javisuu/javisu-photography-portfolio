# Tareas 027 · Atlas en movil

- **Plan:** `plan.md` (aprobado el 2026-12-09, con la spec: «si»)

Pasos atomicos, en orden. Cada uno deja el sitio cargando sin errores y se commitea al verificarse. En cada tarea que toca `src/`, ademas de sus CA: CA1 (escritorio a 0 px contra `027-capturas-base`) e `iphone` sin fallos nuevos.

- [ ] **T0** · Linea base
  - **Fichero(s):** `scripts/diagnostico.mjs`, solo la captura nueva `atlas-visor` en `capRoutes` (clic en `[data-atlas-tour]`, con reduced motion). Commit propio antes de guardar la base. Sin `src/`.
  - **Comprobacion** (con build y sin `npm run dev`):
    - escritorio con `--capturas-guardar <scratchpad>/027-capturas-base`, y una segunda pasada con `--capturas-comparar` que salga igual;
    - `iphone`, `iphone-max`, `ipad-mini`, `ipad`, `iphone --horizontal` e `ipad --horizontal`, en ingles y con `--idioma es`;
    - CA11: `--dispositivo iphone-max --cpu 4 --fluidez-atlas --medir /atlas` y lo mismo con `ipad-mini`, contra `next start` local + `--url`;
    - anotar el buffer del canvas en el iPhone, `scrollHeight` frente a `innerHeight`, y la familia de ruido de tiempos de la T0 de la 025/026.
- [ ] **T1** · Seccion `atlas-movil` del diagnostico (primero la prueba; hoy sale en rojo)
  - **Fichero(s):**
    - `scripts/lib/atlasMovil.mjs` (nuevo, con la forma de `albumMovil.mjs`);
    - `scripts/diagnostico.mjs`: montarla en modo dispositivo; «visor del atlas» con `[data-atlas-viewer]`; la invariante del buffer con `min(dpr, 2)` en movil.
  - **Mide:** CA2 a CA10, CA14 y CA15; fuera de movil (`ipad --horizontal`), la parte de CA1.
  - **Comprobacion:** corre en los seis perfiles; sobre el codigo de hoy, el rojo esperado (CA2 sin `dvh`, CA4 con `VIEW ALL` pisando el credito, CA5 con el visor lateral, CA10 a dpr 3 en el iPhone); escritorio sin cambios.
- [ ] **T2** · Pagina: alto `100dvh`, titulo del frame, globo debajo
  - **Fichero(s):** `src/app/[lang]/atlas/page.tsx`.
  - **Comprobacion:** CA2 y CA3 en los cuatro perfiles e `iphone-h`; CA1 (el traslado del `fontSize`); `navegacion` CA5 de la 025.
- [ ] **T3** · dpr del canvas como mucho 2 en movil
  - **Fichero(s):** `src/motion/Atlas.tsx` (`draw()`).
  - **Comprobacion:** CA10; CA11 frente a T0. Si `ipad-mini` no mejora, se anota y decide Javi.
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
