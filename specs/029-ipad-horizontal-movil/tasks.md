# Tareas 029 · El iPad en horizontal con el diseño movil

- **Plan:** `plan.md` (aprobado por Javi el 2026-12-14: «si»)

Pasos atomicos, en orden. Cada uno deja el sitio en un estado que carga sin errores y tiene su comprobacion.

- [x] **T0** · Linea base
  - Fichero(s): ninguno del sitio. Salidas en el scratchpad.
  - Comprobacion: escritorio con `--capturas-guardar 029-capturas-base`; `medir-carrusel.mjs --geometria 029-geometria-base.json`; los perfiles `iphone`, `iphone-max`, `ipad-mini`, `ipad`, `iphone --horizontal`, `ipad-mini --horizontal` e `ipad --horizontal` contra `next start`. Medir por que falla «deslizar cambia de album» en `ipad --horizontal` (M8) y cuanto supera la pagina de `/albums` el alto con 70 px menos.
  - Resultado (2026-12-14, `2026-12-14_029-t0-*.txt`): tsc, lint y build ok; 0 errores de consola en todos. Escritorio 627/629: los dos fallos son CA11 «duracion del fundido» en reduced motion (443 y 445 ms), que ya fallaba igual en la linea base de 028 (`2026-12-10_028-t0-escritorio.txt:701`, 450 ms) y en `evidencia/2026-11-17_020-b15-escritorio.txt:619`: preexistente, no de 029. Geometria guardada (`029-geometria-base.json`, 7/9 diapositivas). iphone 304/304, iphone-max 304/304, ipad-mini 305/305, ipad 305/305, iphone-h 294/294, ipad-mini-h 172/172, ipad-h 170/172.
  - M8, por que falla (sonda con eventos de puntero y el contador en cada frame): **el gesto funciona**. Los 13 `pointermove` llegan y el carrusel gira, pero el deslizamiento del diagnostico (80 % → 20 % del ancho en 192 ms) es un lanzamiento tan rapido que pasa 30-40 albumes y, con 4 albumes circulares, a veces para otra vez en el 01 (iPad 11: `01>02>03>04>…>01`; en el iPad mini paro en el 03 y paso por suerte). Es un fallo de la medicion, no del carrusel: T5 leera un indice absoluto o hara un deslizamiento lento. `touchAction: pan-y` no es la causa.
  - Alto de `/albums`: en la emulacion la pagina mide exactamente el viewport (834 de 834; con 70 px menos, 764 de 764), porque en Chromium `100vh` es el viewport. En el iPad de Javi se pasa porque la pagina es `h-screen` (`src/app/[lang]/albums/page.tsx:36`) y en Safari `100vh` es el alto con la barra recogida: sobra lo que mida la barra (~70 px) y el bloque de abajo queda fuera. A 834 px la diapositiva abierta ocupa 160-660; a 764, 125-625; en el iPad mini con 70 px menos, 92-592 de 698. T3 lo resuelve con `dvh` y la escala `k`.
- [x] **T1** · La consulta: clausula de tableta en horizontal en `movil`/`movil-h` y `MOVIL_QUERY`/`MOVIL_H_QUERY`; `tableta-h`, `TABLETA_H_QUERY` y `useTabletaH()`. `CarruselAlbumes` aun sin cambiar (el iPad en horizontal ve la tira de momento)
  - Fichero(s): `src/lib/movil.ts`, `src/app/globals.css`
  - Comprobacion: CA3; `navegacion` verde en los dos iPad en horizontal; escritorio: capturas a 0 px (CA1)
  - Resultado: ademas, `scripts/lib/navegacion.mjs` exporta `TABLETA_H` y falla si `globals.css` no la contiene, y `scripts/lib/notasMovil.mjs` ya no lleva la consulta de `movil-h` copiada a mano (usa `MOVIL_H`). CA3 8 de 8 (`2026-12-14_029-t1-ca3.txt`): `true` en iPad Mini e iPad Pro 11 en horizontal y en tactil a 1366x1024; `false` a 1367x1024 tactil y en escritorio sin tactil a 1024x768, 1194x834, 1366x768 y 1440x900. Escritorio (`2026-12-14_029-t1-escritorio.txt`): las 7 capturas iguales a la referencia (CA1); fallan medidas de tiempo de `transicion` y B10 (p. ej. «la pagina moviendose 6377 px en 2 frames»), sintoma de la maquina cargada: la consulta es `false` en escritorio (CA3), asi que no puede venir de aqui; se repite en el Cierre. iphone-h 294/294. La primera pasada de los iPad se colgo horas en `contexto perdido forzado` (como el incidente de 028); repetida con un servidor nuevo por perfil (`2026-12-15_029-t1-*`): ipad-mini-h 296/297, ipad-h 295/297, `navegacion` verde y «deslizar cambia de album» verde (ahora es la tira). Los unicos fallos son de `landing-movil`, esperados al dar el diseño del telefono a una pantalla de iPad: CA8 (025) 15-18 fotos a la vez (pide 8-14) y, en el iPad 11, CA13 (025) cuatro fotos de 176-189 px de alto (pide ≤ 160). Son la materia de T2.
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
