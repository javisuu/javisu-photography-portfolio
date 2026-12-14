# Tareas 029 · El iPad en horizontal con el diseño movil

- **Plan:** `plan.md` (aprobado por Javi el 2026-12-14: «si»)

Pasos atomicos, en orden. Cada uno deja el sitio en un estado que carga sin errores y tiene su comprobacion.

- [ ] **T0** · Linea base
  - Fichero(s): ninguno del sitio. Salidas en el scratchpad.
  - Comprobacion: escritorio con `--capturas-guardar 029-capturas-base`; `medir-carrusel.mjs --geometria 029-geometria-base.json`; los perfiles `iphone`, `iphone-max`, `ipad-mini`, `ipad`, `iphone --horizontal`, `ipad-mini --horizontal` e `ipad --horizontal` contra `next start`. Medir por que falla «deslizar cambia de album» en `ipad --horizontal` (M8) y cuanto supera la pagina de `/albums` el alto con 70 px menos.
- [ ] **T1** · La consulta: clausula de tableta en horizontal en `movil`/`movil-h` y `MOVIL_QUERY`/`MOVIL_H_QUERY`; `tableta-h`, `TABLETA_H_QUERY` y `useTabletaH()`. `CarruselAlbumes` aun sin cambiar (el iPad en horizontal ve la tira de momento)
  - Fichero(s): `src/lib/movil.ts`, `src/app/globals.css`
  - Comprobacion: CA3; `navegacion` verde en los dos iPad en horizontal; escritorio: capturas a 0 px (CA1)
- [ ] **T2** · Revision del diseño del telefono en horizontal en el iPad: capturas de `/`, un album, `/atlas` con la hoja, `/about`, `/credits` y el panel, en los dos iPad en horizontal. Se le enseñan a Javi antes de ajustar nada
  - Fichero(s): ninguno, salvo los ajustes que Javi pida, siempre bajo `tableta-h:`
  - Comprobacion: CA4, CA5, CA6, CA9; capturas en `029-t2/`
- [ ] **T3** · El carrusel de escritorio en la tableta en horizontal: `CarruselAlbumes` por orientacion, visible bajo `tableta-h:`, escalado por `k`, ancho logico y arrastres divididos por `k`, el contador en su sitio, y el gesto de M8
  - Fichero(s): `src/motion/CarruselAlbumes.tsx`, `src/motion/AlbumsCarousel.tsx`, `src/lib/movil.ts`
  - Comprobacion: CA7, CA8; un clic en la diapositiva abierta abre su album; CA2 y CA1 a 0 px
- [ ] **T4** · Girar: `albumAbierto.ts`, escrito y leido por los dos carruseles
  - Fichero(s): `src/motion/albumAbierto.ts`, `src/motion/AlbumsCarousel.tsx`, `src/motion/TiraAlbumesMovil.tsx`
  - Comprobacion: CA7b; `carrusel-movil` verde en `ipad-mini` e `ipad` vertical
- [ ] **T5** · El diagnostico: las secciones que tratan `ipad --horizontal` como escritorio, y CA3, CA7 y CA7b como invariantes
  - Fichero(s): `scripts/lib/*.mjs`, `scripts/diagnostico.mjs`
  - Comprobacion: los perfiles de T0 sin fallos nuevos (CA10)
- [ ] **T6** · Javi en su iPad mini en horizontal, sobre la preview (CA11)

## Cierre

- [ ] Diagnostico con build: escritorio con `--capturas-comparar` (CA1), geometria (CA2), los siete perfiles en `en` y `es`, CA8 a CPU x4, contra `next start`. Salidas en el scratchpad para copiar a `evidencia/`
- [ ] `CLAUDE.md`, `docs/design-spec-v2.md` (§2, §5, §6 y changelog) y `docs/ESTADO.md`
- [ ] Estado de `spec.md` → Implementada
