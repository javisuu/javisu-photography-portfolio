# Tareas 031 · Recarga del landing de escritorio (B2)

- **Plan:** `plan.md` (borrador, pendiente de la aprobacion de Javi)

Pasos atomicos, en orden. Cada uno deja el sitio en un estado que carga sin errores y tiene su comprobacion.

- [ ] **T0** · Linea base y reproduccion local
  - Fichero(s): ninguno del repo (sondas en el scratchpad)
  - Comprobacion: diagnostico completo de escritorio, `--capturas-guardar`, siete perfiles con `--dispositivo`; sonda de recarga en local con la red ralentizada por CDP (¿falla como en produccion?) y sonda de historial (CA4) con el codigo actual. Responde la pregunta abierta 1.
- [ ] **T1** · Seccion `recarga` del diagnostico
  - Fichero(s): `scripts/lib/recarga.mjs`, `scripts/diagnostico.mjs`
  - Comprobacion: contra el codigo actual falla si T0 reproduce el bug en local; contra produccion (`--url`) falla como el 2026-12-19; CA4 pasa (es la linea base).
- [ ] **T2** · `scrollRestoration` manual en el landing de escritorio
  - Fichero(s): `src/motion/LandingComposition.tsx`
  - Comprobacion: `tsc` y lint limpios; seccion `recarga` en verde (CA2, CA4, CA7); `transicion` y `barra de scroll` igual que en T0.
- [ ] **T3** · Verificacion completa
  - Comprobacion: CA1, CA5 (0 px frente a T0), CA6 (siete perfiles como en T0). CA3 y CA8 necesitan la preview: proponer push de la rama a Javi.

## Cierre

- [ ] `node scripts/diagnostico.mjs` en verde, salida guardada en `evidencia/`
- [ ] Criterios de aceptacion de la spec ejecutados
- [ ] `CLAUDE.md` y `docs/design-spec-v2.md` actualizados si cambio algo documentado
- [ ] Estado de `spec.md` → Implementada
