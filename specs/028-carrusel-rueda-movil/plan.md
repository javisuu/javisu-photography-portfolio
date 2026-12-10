# Plan 028 · Carrusel movil como rueda

- **Spec:** `spec.md` (aprobada el 2026-12-10)

## Enfoque

**La fisica no se toca.** `computeFrame` (`src/motion/TiraAlbumesMovil.tsx:127-159`) sigue dando la tira «desenrollada», en linea recta: el mismo paso, la misma apertura con muelle y el mismo cambio a medio paso. Lo nuevo es una **proyeccion** que se aplica justo antes de escribir cada lamina en pantalla. Recibe una `y` de la tira recta y devuelve la `y` vista en la rueda:

- **Zona plana.** Alrededor del centro del alto hay una zona plana de media altura `F = (292,5u + 74u) / 2`, el sitio de la abierta y su bloque. Dentro, nada cambia. Por eso la abierta y su bloque se ven exactamente como hoy (CA3).
- **Fuera de la zona plana**, a una distancia `t` de su borde, la `y` pasa a `F + R · sin(t / R)`. Es un cilindro de radio `R` visto de frente. Se aplica al borde de arriba y al de abajo de cada lamina, asi que el alto visible de una banda, y tambien su hueco, menguan como `cos` al alejarse. Pasado `t = R · π/2` la banda tiene alto 0 y se oculta (`visibility: hidden`): no hay corte en seco.
- **Las que quepan** (respuesta 2). `R = min(105u, alto/2 − F − 60 px)`: la rueda acaba antes del borde y del `+` (44 px a 9 px del borde, mas margen). En el iPhone 13 emulado (390 × 664) sale `R` ≈ 89u: bandas de ~26u, ~19u y ~8u, y la cuarta ya no existe.
- **La proyeccion es una funcion fija de la posicion**, asi que es continua aunque la tira se mueva. Una banda que llega crece hasta la zona plana y despues se abre con el muelle de hoy. La que se va se pliega y despues mengua.
- **Medidas del frame:** banda de 28u, hueco de 20u, bloque de 74u, abierta de 292,5u. Las bandas miden `min(mas ancha abierta, ancho − 2 · 16u)` = 358u. Por la enmienda 1, una apaisada se ensancha de 358u a 390u al abrirse y una vertical se estrecha a 219,4u.
- **El ancho visible** se calcula con la apertura de la lamina (`open`) y no con su alto: una abierta que la rueda comprime al salir no debe estrecharse.
- **Contraescala.** La de hoy sirve para cualquier alto: la foto se recorta, no se deforma. Hay que protegerla del alto 0 (division por 0).
- **Nombre de cada banda** a la izquierda (12u del borde de la banda, 12u hasta el numero). Va centrado en su alto visible y con `scaleY(alto visible / 28u)`, para que el texto se comprima con su banda como en una rueda.
- **El bloque de informacion** cuelga del borde inferior proyectado de la foto abierta. No se escala.
- **El `+`** vuelve a `#111111` en todas las rutas.

**Descartadas:**
- **Escalar cada banda por la distancia de su centro, sin proyectar los huecos**: las bandas se separarian o se solaparian al pasar.
- **Una rueda 3D con `perspective`/`rotateX`**: añade un ancestro con `perspective` a la tira. La tira no lleva el blend, pero el `+` blanco y negro tampoco lo necesita, y el 2D da lo mismo en una vista frontal sin coste de composicion.

## Ficheros

| Fichero | Accion | Que cambia |
|---|---|---|
| `src/motion/TiraAlbumesMovil.tsx` | modificar | constantes de la geometria; `rueda(geo)` (F y R) y `proyectar(y)`; `slotsPerSide` hasta el final de la rueda; escritura con la proyeccion; visibilidad; nombres a la izquierda con `scaleY`; la sonda `__tira` expone `rueda: { centro, F, R }` |
| `src/components/movil/MenuMovil.tsx` | modificar | `+` siempre `#111111` |
| `scripts/lib/carruselMovil.mjs` | modificar | CA3 a CA7 de la 028: la geometria nueva en reposo con la formula de la rueda, nombres a la izquierda, sin banda cortada ni bajo el `+`, `+` negro, la rueda en un deslizamiento lento y los frames > 50 ms del deslizamiento (CA11) |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| La division de la contraescala con alto 0 da `Infinity` y un `transform` invalido | Alta si no se cuida | Banda que parpadea | Alto minimo de 0,01 px y `visibility: hidden` por debajo de 0,5 px |
| En el iPad mini, mas bajo en u (520u de alto), la rueda queda muy corta | Media | Se ven 1 o 2 bandas | Es la respuesta 2 («las que quepan»). Se enseña en capturas a Javi |
| La transicion de la 024 (T3, T4) se escribio para la tira de pantalla completa | Seguro | Hay que rehacerla | Ya esta decidido: va despues (respuesta 4) |
| `next dev` da ruido de tiempos en el carrusel (CA9 de la 024 en iPad) | Alta | Falsos fallos | Se compara con T0 y los tiempos se juzgan con build |

## Vuelta atras

- **Rama:** `feat/028-carrusel-rueda-movil`
- **Como se revierte:** `git revert` de los commits de la rama. Solo tocan la tira movil, el color del `+` y la seccion `carrusel-movil`.
- **Que invariante avisaria de que esto ha roto algo:** el CA4 de la 024 (`ipad --horizontal` sigue el carrusel de escritorio), las capturas de escritorio a 0 px y `medir-carrusel --comparar`.

## Verificacion

- **T0:** linea base de escritorio (capturas y `medir-carrusel`) y de los cuatro perfiles moviles.
- **Cada tarea:** CA de la tarea en `iphone` y `ipad-mini`, y escritorio con `--capturas-comparar`.
- **Cierre:** con build, los seis perfiles en `en` y `es` y CA11 contra `next start`.
- Salidas en el scratchpad (`2026-12-10_028-*.txt`), para copiar a `evidencia/`.
