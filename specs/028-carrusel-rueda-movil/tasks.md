# Tareas 028 · Carrusel movil como rueda

- **Plan:** `plan.md` (2026-12-10)

- [x] **T0** · Linea base
  - Comprobacion: `--capturas-guardar <scratchpad>/028-capturas-base` en escritorio; `medir-carrusel.mjs --geometria --comparar evidencia/2026-10-26_012-geometria-ref.json`; `--dispositivo iphone|iphone-max|ipad-mini|ipad` e `ipad --horizontal`. Los frames > 50 ms del deslizamiento (CA11) los cuenta T1; la base de CA11 se mide con el codigo de hoy, con `next start` y `iphone-max --cpu 4`
- [x] **T1** · Medida: la seccion `carrusel-movil` cuenta los frames > 50 ms de los deslizamientos (solo log, para CA11)
  - Fichero(s): `scripts/lib/carruselMovil.mjs`
  - Comprobacion: corre contra el codigo de hoy (base de CA11)
  - **Medido T0 + T1** (2026-12-10, `2026-12-10_028-t0-*.txt`, capturas en `028-capturas-base/` y geometria en `028-geometria-base.json`, en el scratchpad):
    - **Escritorio** (con build): consola 0 y 625 de 629. Los 4 fallos son CA11 reduced de `transicion` (402–450 ms), de la lista de ruido.
    - `medir-carrusel --geometria`: base guardada. La referencia de la 012 (`evidencia/2026-10-26_012-geometria-ref.json`) no esta en `evidencia/`, asi que se compara contra esta base.
    - **Movil:** `iphone`, `iphone-max`, `ipad-mini` e `ipad` dan 20 de 20 cada uno; `ipad --horizontal`, 9 de 9 (CA4 de la 024, carrusel de escritorio).
    - **CA11** (`next start`, `iphone-max --cpu 4`): 2056 frames en los deslizamientos y **0 de mas de 50 ms**, el peor de 16,8 ms. Sin CPU x4 (`next dev`): 0 en los cuatro perfiles.
- [x] **T2** · La rueda: geometria nueva, proyeccion, nombres a la izquierda, `+` negro
  - Fichero(s): `src/motion/TiraAlbumesMovil.tsx`, `src/components/movil/MenuMovil.tsx`
  - Comprobacion: capturas en `iphone`, `iphone-max` e `ipad-mini`, en reposo y a mitad de un deslizamiento; CA2; escritorio a 0 px (CA1)
  - **Hecho:**
    - `computeFrame` sigue dando la tira plana y `projectFrame` la pasa por la rueda (`project`): plana en la huella de la abierta, despues `F + R·sen(t/R)`. La fila ya no lleva `-offsetPx`: cada lamina se escribe donde la ve la rueda.
    - Una banda con alto < 0,5 px se oculta, y la contraescala nunca divide por 0.
    - El ancho visible sale de la apertura. Los nombres van a la izquierda, con `scaleY` del alto visible.
    - La sonda expone `rueda`. El `+` queda siempre `#111111`.
  - **Medido** (`next dev`, capturas en `028-t2/` del scratchpad), alto de las bandas en reposo de dentro afuera:
    - `iphone` (390 × 664): R = 88,8 px; 25,9, 16,8 y 3,1 px;
    - `iphone-max`: R = 107,5 px; 28,9, 20,5 y 7,2 px;
    - `ipad-mini` (768 × 1024, 520u de alto): R = 91,1 px; **una sola banda por lado**, de 40,3 px. Se enseña a Javi.
    - A mitad de un deslizamiento, la que llega crece, la que se va se pliega, y la consola queda sin errores.
  - **CA1:** escritorio 636 de 639 (3 fallos de CA11 reduced de `transicion`, ruido de T0), las 7 capturas a 0 px y `medir-carrusel --comparar` a 0 px en los cuatro pasos. **CA2:** `ipad --horizontal`, 9 de 9 (`2026-12-10_028-t2-*.txt`).
- [x] **T3** · Medida de la 028: CA3 a CA7 en `carrusel-movil`
  - Fichero(s): `scripts/lib/carruselMovil.mjs`
  - Comprobacion: CA3 a CA10 en los cuatro perfiles moviles; antes de T2 (con `git stash`) CA3, CA4 y CA6 fallan
  - **Hecho:**
    - **CA3:** la abierta como antes; cada banda, en la posicion y con el alto que da la formula de la rueda (con el radio de la sonda), y su velo.
    - **CA4:** ninguna banda cortada por el borde ni por encima del `+`, tambien con 80 px menos de alto.
    - **CA5:** nombre a 12u del borde izquierdo de la banda, blanco; numero en `#888888`, detras.
    - **CA6:** `+` `#111111` en `/albums` y en `/`.
    - **CA7:** en los deslizamientos lentos, en cada frame las bandas cerradas de cada lado menguan al alejarse, y ninguna cambia mas de un cuarto de banda entre dos frames.
    - Las laminas que la rueda pliega del todo (ocultas, 0,01 px) no cuentan como visibles.
  - **Medido** (`next dev`, `2026-12-10_028-t3-*.txt`):
    - `iphone`, `iphone-max`, `ipad-mini` e `ipad`: **21 de 21** cada uno. En CA7, el mayor cambio de alto entre frames va de 0,6 a 1,6 px (tope de 7 a 15). CA11 (`next dev`): 0 frames > 50 ms.
    - **Sin T2** (la tira y el menu de `5d085c5`, en el `iphone`): 13 de 21. Fallan CA3, CA4 (las dos), CA5, CA6 y CA7. CA8 tambien falla, porque la medida ya usa el paso nuevo de 48u.
- [x] **T4** · Javi ve las capturas y la rueda en el movil (preview) y ajusta `R` o el ancho si hace falta
    - 2026-12-11: Javi pide quitar la rueda (enmienda 1 de `spec.md`, `a5cd238`): estrechamiento plano, `r = 0,7`. En el preview: «me gusta». El iPad mini (sin bandas a 28u) queda pendiente de su decision.

## Cierre

- [ ] Diagnostico con build: escritorio con `--capturas-comparar` (CA1), los seis perfiles en `en` y `es`, CA11 contra `next start`. Salidas en el scratchpad para copiar a `evidencia/`
- [ ] Push de la rama (Javi) y preview de Vercel. CA12: Javi en el iPhone 13 y el iPad mini
- [ ] `CLAUDE.md`, `docs/design-spec-v2.md` (§2, §6 y changelog) y `docs/ESTADO.md`
- [ ] Estado de `spec.md` → Implementada
