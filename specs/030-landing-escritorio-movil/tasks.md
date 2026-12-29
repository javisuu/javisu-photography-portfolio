# Tareas 030 · El landing de escritorio, mas parecido al movil

- **Plan:** `plan.md` (aprobado el 2026-12-18). **Spec descartada el 2026-12-18 tras T2** (ver `spec.md`, Descarte): T3 a T6 y el cierre no se hacen.

Pasos atomicos, en orden. Cada uno deja el sitio en un estado que carga sin errores y tiene su comprobacion. Zonas protegidas: scroll infinito y `GLSurface` (el «si» de Javi al plan cubre lo que aqui se describe; nada mas).

- [x] **T0** · Linea base, sin tocar codigo
  - Fichero(s): ninguno (salidas en el scratchpad)
  - Comprobacion: `--capturas-guardar 030-capturas-base` a 1440x900; `medir-carrusel.mjs --geometria 030-geometria-base.json`; `entrada /` con 3 repeticiones (arranque, reposo, participantes); rueda continua a `--cpu 4`; los siete perfiles contra `next start`; JSON de las composiciones moviles (`RANGO_MOVIL`, `_H`, `TABLETA_H`); lista de comprobaciones del diagnostico que dependen de las 15 fotos o del contador de escritorio
  - Resultado (2026-12-18, codigo de `1c22608`; salidas `2026-12-18_030-t0-*.txt`, `030-capturas-base/` y `030-t0/` en el scratchpad de la sesion, por copiar a `evidencia/`): **escritorio** con build, tsc, lint y build ok, consola 0 en 6 rutas, 649 de 653; los 4 fallos son CA11 reduced de `transicion` (408-448 ms, el ruido de tiempos de siempre). 7 capturas base guardadas. **Entrada** (medianas de 3): arranque 267 ms, fase B 977 ms, reposo 1710 ms (1688-1732), **7 participantes** y 1 rezagada en las tres, 0 frames > 50 ms. **Geometria del carrusel** guardada (`030-t0/030-geometria-base.json`). **CPU x4** (`--medir /`, `next dev`): 28 de 28; entrada arranque 1750 ms, reposo 5462 ms, 10 frames > 50 ms (max 233 ms); `scrollHeight` 3780 con 30 fotos. El diagnostico no tiene medida de rueda continua en el landing de escritorio: la añade T2 y la toma tambien sobre este codigo, antes de T3. **Perfiles** contra `next start`: iphone 304/304, iphone-max 304/304, ipad 308/308, iphone-h 294/294, ipad-mini-h 306/306, ipad-h 306/306; ipad-mini 307/308, el despliegue de la tira a 554,8 ms (pide 450-550, B18). **Composiciones moviles** en `030-t0/composiciones-movil-t0.json` (`composiciones.mjs`): vueltas de 469,85 / 181,27 / 257,58 u. **Comprobaciones atadas a 15 fotos o al contador de escritorio:** ninguna (`grep` en `scripts/`); el contador que lee `diagnostico.mjs:733` es el del carrusel.
- [x] **T1** · Generador con opciones de escritorio y composicion D2
  - Fichero(s): `src/motion/landingLayoutMovil.ts`, `src/motion/landingLayoutEscritorio.ts` (nuevo)
  - Comprobacion: JSON movil identico al de T0; composicion de escritorio sin solapes y con el aire minimo, contando el numero; capturas estaticas a 1440x900 (como `030-rangos/`) **que Javi ve antes de T3**, con el aire propuesto
  - Resultado (2026-12-18): `componerLandingMovil` acepta `opciones` (`solapeMax`, `aire`, `pie`, `candidatos`), con los valores del movil por defecto; cada candidata reclama su caja mas el numero y el aire. `src/motion/landingLayoutEscritorio.ts`: `RANGO_ESCRITORIO` (D2), `AIRE_ESCRITORIO` 2 u, `PIE_ESCRITORIO` 2 u, `CABECERA_ESCRITORIO` 8 u, 64 candidatas, `componerLandingEscritorio`. **Movil identico:** orden y las tres composiciones iguales al JSON de T0 (`030-t0/composiciones.mjs`, `composiciones-t1.json`). **Escritorio:** vuelta de 243,27 u (3503 px a 1440), aire minimo entre cajas con su numero 2,39 u, sin solapes, tambien contra la vuelta anterior y la siguiente; anchos 8,0-19,9 u (las verticales, mas estrechas: misma area que una 3:2), alto maximo 18,2 u. Capturas a 1440x900 en `030-t1/` (`D2-escritorio-1..3.png`, `capturas.mjs`): 7, 10 y 10 fotos a la vez, como la maqueta D2. tsc y lint limpios. Javi vio las capturas y pidio mas densidad con solapes (variantes E1-E3, `030-t1b/`) y luego el diseño del iPad tumbado (`030-t1c/`); ninguna lo convencio. **Revertido al descartar la spec:** `landingLayoutMovil.ts` vuelve a T0 y `landingLayoutEscritorio.ts` se borra.
- [x] **T2** · Seccion `landing-escritorio` del diagnostico
  - Fichero(s): `scripts/lib/landingEscritorio.mjs` (nuevo), `scripts/diagnostico.mjs`
  - Comprobacion: corre contra el landing de T0 y da sus cifras de hoy (fotos a la vez, anchos, solapes, bucle); falla donde debe (CA3 pide D2); las comprobaciones de T0 que contaban 15 fotos o el contador quedan adaptadas, sin bajar lo que miden
  - Resultado (2026-12-18): `scripts/lib/landingEscritorio.mjs`, llamada desde `diagnostico.mjs` sin `--dispositivo` y con `--medir /` o el run completo. A 1440x900 y 1280x800: banda de la cabecera con `scrollY` 0; en 10 posiciones de la vuelta (rueda, esperando a que Lenis se pare), fotos a la vez, ancho de cada una frente a D2, alto, solapes y aire entre cajas foto + numero (CA3); 3 vueltas seguidas con la rueda, leyendo tras pintar cada frame (`setTimeout` dentro del rAF: un rAF propio puede ir antes que Lenis y el parallax): envolturas, recorrido, fotos que aparecen en mitad de la pantalla y frames en que las fotos se mueven distinto (> 40 px de dispersion) (CA4); frames > 50 ms de esa rueda con el `--cpu` del run (CA9, se compara a mano). **Contra el landing de T0** (`2026-12-18_030-t2-antes-cpu1.txt` y `-cpu4.txt`, `next dev`): vuelta 2880 px a 1440 (3,2 pantallas); **4 a 8 fotos a la vez** (no 2-3 como dice el design spec §1); 14 fotos fuera de D2 (hasta 28 vw); 2 cajas que se solapan con su numero (ny/02 con sol/03, 25,7 px) y 2 parejas con menos de 2 vw; CA3 falla como debe. CA4 envuelve 4 veces en 3,2 vueltas, pero **con saltos**: en una envoltura, durante un frame, unas fotos se mueven ~200 px distinto que las demas (dispersion 158-204 px) y al siguiente vuelven; sale en 3 de 4 pasadas, tambien en una sonda aparte leyendo en rAF y tras pintar (`030-t2-saltos2.mjs`). Defecto previo a la 030 (**B19**): hipotesis SIN VERIFICAR, el parallax de cada foto se escribe en el rAF del landing antes de que Lenis envuelva el scroll en ese frame, y la copia 0 llega con el desplazamiento que tenia lejos (`distance * 0.12 * depth`, `src/motion/LandingComposition.tsx:835-840`). T3 calcula el parallax desde la composicion y tambien en el evento `scroll` de Lenis. **CA9 de T0, rueda continua 3 vueltas:** cpu x1, 0 frames > 50 ms; **cpu x4, 59 (1440) y 52 (1280) frames > 50 ms, max 200 ms**. Las comprobaciones de T0 no dependian de 15 fotos ni del contador (T0): nada que adaptar.
- [ ] **T3** · El landing usa la composicion generada con las 31 fotos
  - Fichero(s): `src/motion/LandingComposition.tsx`, `src/app/layout.tsx`, `src/app/globals.css` (fuera la regla de 2,4x)
  - Comprobacion: CA3, CA4, CA6, CA7; invariantes de escritorio de CA1; consola 0; `landing-movil` en `iphone` e `ipad-mini --horizontal`
- [ ] **T4** · Fuera el contador de escritorio
  - Fichero(s): `src/motion/LandingComposition.tsx`
  - Comprobacion: sin `NN / NN` en escritorio, el numero bajo cada foto sigue; el contador del movil igual (`landing-movil`); capturas de las demas rutas a 0 px (CA1)
- [ ] **T5** · Carga y rendimiento
  - Fichero(s): `src/motion/LandingComposition.tsx` (`priority`, `sizes`)
  - Comprobacion: CA5 (3 repeticiones) y CA9 (`--cpu 4`) contra T0, con `next start`
- [ ] **T6** · Javi en su navegador de escritorio sobre la preview de Vercel (CA10)
  - Fichero(s): ninguno
  - Comprobacion: su visto bueno; si pide ajustes (aire, velocidad de la entrada), van como enmienda

## Cierre

- [ ] `node scripts/diagnostico.mjs` con build, en `en` y `es`, con `--capturas-comparar 030-capturas-base` y la geometria (CA1, CA2); los siete perfiles (CA8); salidas en el scratchpad para copiar a `evidencia/`
- [ ] Criterios de aceptacion de la spec ejecutados
- [ ] `CLAUDE.md` (landing persistente: 15 destacadas, «7 de 15», el contador) y `docs/design-spec-v2.md` §1 reescrita con lo decidido
- [ ] Estado de `spec.md` → Implementada

## Descarte

- [x] `src/motion/landingLayoutMovil.ts` a su estado de T0; `src/motion/landingLayoutEscritorio.ts` borrado. Composiciones moviles identicas al JSON de T0; tsc y lint limpios.
- [x] `scripts/lib/landingEscritorio.mjs` sin las comprobaciones de D2 (CA3): solo CA4 (bucle, falla hoy por B19) y CA9 (frames de la rueda continua).
