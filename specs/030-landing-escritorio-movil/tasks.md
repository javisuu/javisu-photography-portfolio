# Tareas 030 · El landing de escritorio, mas parecido al movil

- **Plan:** `plan.md` (pendiente de aprobacion de Javi)

Pasos atomicos, en orden. Cada uno deja el sitio en un estado que carga sin errores y tiene su comprobacion. Zonas protegidas: scroll infinito y `GLSurface` (el «si» de Javi al plan cubre lo que aqui se describe; nada mas).

- [ ] **T0** · Linea base, sin tocar codigo
  - Fichero(s): ninguno (salidas en el scratchpad)
  - Comprobacion: `--capturas-guardar 030-capturas-base` a 1440x900; `medir-carrusel.mjs --geometria 030-geometria-base.json`; `entrada /` con 3 repeticiones (arranque, reposo, participantes); rueda continua a `--cpu 4`; los siete perfiles contra `next start`; JSON de las composiciones moviles (`RANGO_MOVIL`, `_H`, `TABLETA_H`); lista de comprobaciones del diagnostico que dependen de las 15 fotos o del contador de escritorio
- [ ] **T1** · Generador con opciones de escritorio y composicion D2
  - Fichero(s): `src/motion/landingLayoutMovil.ts`, `src/motion/landingLayoutEscritorio.ts` (nuevo)
  - Comprobacion: JSON movil identico al de T0; composicion de escritorio sin solapes y con el aire minimo, contando el numero; capturas estaticas a 1440x900 (como `030-rangos/`) **que Javi ve antes de T3**, con el aire propuesto
- [ ] **T2** · Seccion `landing-escritorio` del diagnostico
  - Fichero(s): `scripts/lib/landingEscritorio.mjs` (nuevo), `scripts/diagnostico.mjs`
  - Comprobacion: corre contra el landing de T0 y da sus cifras de hoy (fotos a la vez, anchos, solapes, bucle); falla donde debe (CA3 pide D2); las comprobaciones de T0 que contaban 15 fotos o el contador quedan adaptadas, sin bajar lo que miden
- [ ] **T3** · El landing usa la composicion generada con las 31 fotos
  - Fichero(s): `src/motion/LandingComposition.tsx`, `src/app/layout.tsx`, `src/app/globals.css` (regla de 2,4x, si Javi la aprueba)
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
