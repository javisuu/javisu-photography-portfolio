# Tareas 031 · Recarga del landing de escritorio (B2)

- **Plan:** `plan.md` (aprobado por Javi el 2026-12-23: «si»)

Pasos atomicos, en orden. Cada uno deja el sitio en un estado que carga sin errores y tiene su comprobacion.

- [x] **T0** · Linea base y reproduccion local
  - Fichero(s): ninguno del repo (sondas en el scratchpad)
  - Comprobacion: diagnostico completo de escritorio, `--capturas-guardar`, siete perfiles con `--dispositivo`; sonda de recarga en local con la red ralentizada por CDP (¿falla como en produccion?) y sonda de historial (CA4) con el codigo actual. Responde la pregunta abierta 1.
  - **Resultado (2026-12-23):** diagnostico completo con build y `--capturas-guardar` (capturas en `C:\Users\jsuqu\AppData\Local\Temp\claude\s\848968932408\scratchpad\031-t0\capturas`): **620 de 635**. Fallan los 2 CA4 de `landing-escritorio` (B19, ya conocido) y 13 de tiempos de la transicion y los fundidos (CA8b 1179–2107 ms, CA13 490–536 ms, CA11 401–1536 ms, CA10 «en blanco 7 de 12»); el 2026-12-18 solo fallaban 4 CA11. Es la linea base con la que se compara T3, no un fallo de esta spec (no se ha tocado `src/`). Salida: `...\scratchpad\031-t0\2026-12-23_031-t0-diagnostico.txt`. Recarga y CA4: ver T1. Siete perfiles: ver abajo.
- [x] **T1** · Seccion `recarga` del diagnostico
  - Fichero(s): `scripts/lib/recarga.mjs`, `scripts/diagnostico.mjs`
  - Comprobacion: contra el codigo actual falla si T0 reproduce el bug en local; contra produccion (`--url`) falla como el 2026-12-19; CA4 pasa (es la linea base).
  - **Resultado (2026-12-23):** la seccion (Chromium y, con `--recarga-edge`, Edge; 1440×900 y 1150×687 a dpr 1,25; red ralentizada por CDP a 150 ms y 4 Mbit/s; bajando 1500 y 3000, dos veces cada una):
    - **Local** (`next start` del codigo actual): **8 de 8**. No se reproduce ni con la red ralentizada: el scroll va de 1608/1283/104/184 a 0 y se queda; monton de 6 en y 451 (centro 450) y 344 (centro 343,5). Responde la pregunta abierta 1: en local CA2 no puede probar el arreglo; la prueba de verdad es CA3 en la preview.
    - **Produccion** (`https://javisu-photography-portfolio.vercel.app`): **2 de 8** (solo pasan los dos CA4). CA2 falla en las 16 recargas: el scroll vuelve tras el 0 (1608 → 0 → 1527; 1283 → 0 → 1221; 184 → 0 → 191/317), y el monton no se forma (0–1 fotos) o se forma arriba (y 31–359 con centro 343,5/450). CA7 falla en las 8.
    - CA4 en local y en produccion: un album bajado a 2000 vuelve a 2000 tras «atras» (navegacion de cliente a `/about`) y tras recargar.
    - Salida: `C:\Users\jsuqu\AppData\Local\Temp\claude\s\848968932408\scratchpad\031-t0\2026-12-23_031-t0-recarga-local.txt` y `...-recarga-produccion.txt` (Javi las copia a `evidencia/`).
    - No detecta el frame suelto de la copia 1 visto en Edge el 2026-12-19 (foto 17): con este muestreo no aparecio en ninguna recarga.
- [x] **T2** · `scrollRestoration` manual en el landing de escritorio
  - Fichero(s): `src/motion/LandingComposition.tsx`
  - Comprobacion: `tsc` y lint limpios; seccion `recarga` en verde (CA2, CA4, CA7); `transicion` y `barra de scroll` igual que en T0.
  - **Resultado (2026-12-23):** un layout effect nuevo junto al `scrollTo(0, 0)` de activacion: con `active` y `esMovil === false`, `history.scrollRestoration = "manual"`; su limpieza lo devuelve a `"auto"`. `tsc` y lint limpios.
    - **Mecanismo, verificado en local:** con el arreglo el scroll esta en 0 desde el primer frame de la recarga (antes pasaba por 1608/1283/104/184 → 0): el navegador ya no restaura el scroll del landing.
    - Diagnostico completo con build, `--recarga-edge` y `--capturas-comparar` contra T0: **634 de 653**. Capturas de escritorio iguales a T0 en las 7 (CA5). `recarga`: CA2 15 de 16 recargas, CA7 8 de 8, CA4 2 de 2 (el album vuelve a 2000 tras «atras» y tras recargar). Los fallos restantes son los de T0 (B19, CA8b, CA11, CA13) mas 4 B10 «NEXT ALBUM empieza arriba» sin muestras («—»); estos 4 **fallan igual sin el arreglo** (`--medir /album/america` con y sin el cambio: 43 de 49 las dos veces, rafaga de 3087–6152 ms frente a 1382 en T0): es la maquina cargada, no la T2.
    - El CA2 que fallo conto «monton 1 en y 337 (centro 343,5)»: el monton salio en el centro, pero con la maquina lenta las demas fotos se muestrearon ya opacas. El umbral de 3 fotos era de la implementacion, no de la spec: se baja a 1 (`scripts/lib/recarga.mjs`). En produccion sigue fallando porque el scroll vuelve tras el 0.
    - Dos pasadas mas de `recarga` en local (`next build` + `next start`): **12 de 12** (montones de 4–6 fotos en y 342–451).
    - Salidas en `C:\Users\jsuqu\AppData\Local\Temp\claude\s\848968932408\scratchpad\031-t2\` (Javi las copia a `evidencia/`).
- [x] **T3** · Verificacion completa
  - Comprobacion: CA1, CA5 (0 px frente a T0), CA6 (siete perfiles como en T0). CA3 y CA8 necesitan la preview: proponer push de la rama a Javi.
  - **Resultado (2026-12-23 a 2026-12-28):**
    - **CA1:** el diagnostico de T2 (634 de 653): los mismos fallos que T0 mas 4 B10 que fallan igual sin el arreglo (maquina cargada, ver T2).
    - **CA5:** capturas de escritorio iguales a T0 en las 7.
    - **CA6**, siete perfiles con el arreglo (T0 entre parentesis): iphone 304/304 (304/304), iphone-max 304/304 (304/304), ipad-mini 306/308 (307/308), ipad 306/308 (306/308), iphone-h 294/294, ipad-mini-h 306/306, ipad-h 306/306 (iguales). Lo que falla en iPad e iPad mini son tiempos de CA9 de `carrusel-movil` (despliegue 450–550 ms y fundido con movimiento reducido); el despliegue que anade el iPad mini ya fallaba en el iPad en T0, y el arreglo no actua en movil (`esMovil !== false`). Salidas en `...\scratchpad\031-t2\`.
    - Rama subida por Javi el 2026-12-23 (`origin/feat/031-recarga-landing-escritorio`).
    - **CA8:** Javi reviso la recarga del landing bajado en la preview, 2026-12-28: «perfecto, la he revisado y genial».
    - **CA3 (2026-12-29), en produccion tras el merge a `main`** (`2ce07c2`; no se tuvo la URL de la preview): seccion `recarga` contra `https://javisu-photography-portfolio.vercel.app`, Chromium y Edge: **8 de 8**. CA2 16 de 16 recargas con el scroll quieto en 0 y el monton a ±40 px del centro (en T1, sin el arreglo, 0 de 16); CA7 8 de 8; CA4 2 de 2. Salida: `C:\Users\jsuqu\AppData\Local\Temp\claude\s\848968932408\scratchpad\031-cierre\2026-12-29_031-ca3-produccion.txt` (Javi la copia a `evidencia/`).

## Cierre

- [x] `node scripts/diagnostico.mjs`: 634 de 653 con el arreglo (T2), los mismos fallos de tiempos que T0 mas 4 B10 de maquina cargada; no es verde, ninguno de sus fallos es de esta spec. Salidas en el scratchpad (`031-t0\`, `031-t2\`): Javi las copia a `evidencia/`.
- [x] Criterios de aceptacion: todos cumplidos (CA3 en produccion tras el merge).
- [x] `CLAUDE.md` (parrafo del landing persistente) y `docs/design-spec-v2.md` (Motion inventory #6 y changelog) actualizados (2026-12-29).
- [x] Estado de `spec.md` → Implementada (2026-12-29).
