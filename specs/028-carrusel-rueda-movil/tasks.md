# Tareas 028 · Carrusel movil como rueda

- **Plan:** `plan.md` (2026-12-10)

- [ ] **T0** · Linea base
  - Comprobacion: `--capturas-guardar <scratchpad>/028-capturas-base` en escritorio; `medir-carrusel.mjs --geometria --comparar evidencia/2026-10-26_012-geometria-ref.json`; `--dispositivo iphone|iphone-max|ipad-mini|ipad` e `ipad --horizontal`. Los frames > 50 ms del deslizamiento (CA11) los cuenta T1; la base de CA11 se mide con el codigo de hoy, con `next start` y `iphone-max --cpu 4`
- [ ] **T1** · Medida: la seccion `carrusel-movil` cuenta los frames > 50 ms de los deslizamientos (solo log, para CA11)
  - Fichero(s): `scripts/lib/carruselMovil.mjs`
  - Comprobacion: corre contra el codigo de hoy (base de CA11)
- [ ] **T2** · La rueda: geometria nueva, proyeccion, nombres a la izquierda, `+` negro
  - Fichero(s): `src/motion/TiraAlbumesMovil.tsx`, `src/components/movil/MenuMovil.tsx`
  - Comprobacion: capturas en `iphone`, `iphone-max` e `ipad-mini`, en reposo y a mitad de un deslizamiento; CA2; escritorio a 0 px (CA1)
- [ ] **T3** · Medida de la 028: CA3 a CA7 en `carrusel-movil`
  - Fichero(s): `scripts/lib/carruselMovil.mjs`
  - Comprobacion: CA3 a CA10 en los cuatro perfiles moviles; antes de T2 (con `git stash`) CA3, CA4 y CA6 fallan
- [ ] **T4** · Javi ve las capturas y la rueda en el movil (preview) y ajusta `R` o el ancho si hace falta

## Cierre

- [ ] Diagnostico con build: escritorio con `--capturas-comparar` (CA1), los seis perfiles en `en` y `es`, CA11 contra `next start`. Salidas en el scratchpad para copiar a `evidencia/`
- [ ] Push de la rama (Javi) y preview de Vercel. CA12: Javi en el iPhone 13 y el iPad mini
- [ ] `CLAUDE.md`, `docs/design-spec-v2.md` (§2, §6 y changelog) y `docs/ESTADO.md`
- [ ] Estado de `spec.md` → Implementada
