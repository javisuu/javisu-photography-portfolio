# Plan 031 · Recarga del landing de escritorio (B2)

- **Spec:** `spec.md` (aprobada el 2026-12-23)
- **Plan:** borrador, pendiente de la aprobacion de Javi

## Enfoque

El navegador guarda el modo de restauracion de scroll en cada entrada del historial. Si el landing pone `history.scrollRestoration = "manual"` mientras esta activo, la entrada del landing queda en `manual` y una recarga posterior ya no restaura nada: la pagina arranca en 0 y la entrada mide el monton contra esa posicion, llegue cuando llegue la red (mecanismo SIN VERIFICAR; T0 y T1 lo miden). Se pone en el mismo layout effect que ya hace `window.scrollTo(0, 0)` al activarse (`src/motion/LandingComposition.tsx:384-386`) y se devuelve a `"auto"` al desactivarse, para que album, about, atlas y creditos conserven la restauracion del navegador. Solo en escritorio (`esMovil === false`): el landing movil no se toca (fuera de alcance).

Alternativa descartada: volver a poner el scroll a 0 cuando la restauracion llegue tarde (escuchar `scroll` durante la entrada). Pelea contra el navegador, deja ver un frame en la posicion antigua y choca con Lenis. Reserva si T2 no basta: un script inline en `<head>` que ponga `manual` antes de la primera pintura cuando la ruta sea `/` o `/es`.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/motion/LandingComposition.tsx` | modificar | el layout effect de activacion pone `scrollRestoration` en `manual` (escritorio) y su limpieza lo devuelve a `auto` |
| `scripts/lib/recarga.mjs` | crear | seccion `recarga` del diagnostico: CA2, CA4, CA7 (y CA3 con `--url`) |
| `scripts/diagnostico.mjs` | modificar | llama a la seccion en escritorio cuando se mide `/` o todo |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| No se reproduce en local ni con la red ralentizada | media | CA2 no prueba el arreglo en local | CA3 en la preview de Vercel es la prueba de verdad; T0 lo decide |
| La entrada nueva del historial (pushState de Next al salir del landing) hereda `manual` y el album pierde la restauracion | media | recargar o volver a un album lo deja arriba | la limpieza pone `auto` despues del cambio de ruta; CA4 lo mide antes y despues |
| La primera recarga tras desplegar sigue fallando (la entrada se guardo en `auto` antes del arreglo) | alta, una vez | ninguno duradero | se mide desde la segunda visita; se anota |
| Afecta a la vuelta al carrusel (`src/motion/albumTransition/flight.ts:768` lee `scrollY`) | baja | vuelta del vuelo distinta | CA4 y la seccion `transicion` del diagnostico |

## Vuelta atras

- **Rama:** `feat/031-recarga-landing-escritorio`
- **Como se revierte:** `git revert` del commit de T2 (un efecto de pocas lineas); la seccion del diagnostico puede quedarse.
- **Que invariante avisaria de que esto ha roto algo:** la seccion `recarga` (CA2, CA4), la seccion `transicion` y `barra de scroll` (rueda y teclado siguen moviendo `/` y un album).

## Verificacion

- T0: linea base (diagnostico completo, capturas de escritorio, siete perfiles, sondas de recarga e historial con el codigo actual). El agente la guarda en el scratchpad y Javi la copia a `evidencia/2026-12-23_031-t0-*.txt`.
- CA1, CA5: `node scripts/diagnostico.mjs` y `--capturas-comparar`.
- CA2, CA4, CA7: seccion `recarga`.
- CA3: seccion `recarga` con `--url` contra la preview (requiere push de la rama: solo si Javi lo pide).
- CA6: los siete perfiles con `--dispositivo`.
- CA8: Javi en su Chrome.
