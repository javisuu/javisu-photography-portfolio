# Spec 028 · Carrusel movil como rueda

- **Estado:** Implementada (2026-12-14; cierre en `tasks.md`). Aprobada por Javi el 2026-12-10 («acepto la spec», con las preguntas 1 a 4 respondidas; la 5 resuelta con la fusion de la 027 en `main`)
- **Fecha:** 2026-12-10
- **Requiere decision de Javi:** No para las cuatro zonas protegidas: no toca el wordmark, el blend, `GLSurface` ni el scroll del landing. El carrusel esta dado por cerrado, pero el cambio lo pide Javi (2026-12-10) y solo toca la tira movil (`src/motion/TiraAlbumesMovil.tsx`), no `src/motion/AlbumsCarousel.tsx`.

## Problema

Javi, 2026-12-10: «actualmente el carrusel ocupa mucho espacio y es como muy negro el contraste que hace».

- **Llena la pantalla de negro.** Desde la enmienda 2 de la spec 024, la tira va de borde a borde y de arriba abajo (`specs/024-carrusel-tactil/spec.md`, enmienda 2). Las bandas miden 390u × 56u con 6u de hueco (`src/motion/TiraAlbumesMovil.tsx:61-62`), y CA7 exige que no quede franja blanca arriba ni abajo (`scripts/lib/carruselMovil.mjs:223`). Cada banda lleva un panel `#111111` con grano (`src/motion/TiraAlbumesMovil.tsx:320-333`). En el iPhone son unas 9 bandas negras alrededor de la abierta.
- **No se lee como una rueda.** Todas las bandas tienen el mismo alto, se esten acercando al centro o alejando de el. Solo cambia la que se abre.

## Intencion (imagen de Javi, 2026-12-10)

Imagen de 360 × 710 px con el telefono de 319 × 690 px, en el scratchpad de la sesion: `C:\Users\jsuqu\AppData\Local\Temp\claude\s\948425352480\scratchpad\028-diseno-rueda.png`. Medida por columnas de pixeles y pasada a u (390u = ancho del telefono, 1 px = 1,22u):

- **Fondo `#FAFAFA` y pocas bandas.** En reposo se ven dos bandas encima de la abierta y dos debajo. Por encima y por debajo no hay nada: blanco desde `top` 0 hasta la primera banda (~155u) y desde la ultima hasta el fondo (~130u).
- **Bandas mas finas y con margen:** ~358u × 28u (antes 390u × 56u), a 16u de cada borde, con ~20u de hueco entre ellas (antes 6u).
- **Lamina abierta como hoy:** a todo el ancho, 390u × ~292u, con el bloque de informacion debajo (titulo `América` y `01 / 04` en la misma linea, lugar debajo). Tras el bloque, ~20u hasta la banda siguiente. Lamina abierta mas bloque, centrados en el alto como hoy.
- **Nombre y numero de cada banda, a la izquierda** (a ~11u del borde de la banda; hoy van alineados a la derecha, `src/motion/TiraAlbumesMovil.tsx:865`), con el nombre en blanco y el numero en gris.
- **El `+` arriba a la derecha, sobre blanco.** Hoy es blanco en `/albums` porque se superpone a las bandas (`src/components/movil/MenuMovil.tsx:26-28,38`).
- **El gris de las bandas exteriores no cuenta** («no hagas caso al gris en principio»). Todas las bandas son negras, con el velo y el grano de hoy.
- **Efecto rueda** («que sus proporciones cambien por proximidad para dar más sensacion de rueda»). Cada banda cambia de tamaño segun lo cerca que esta del centro, de modo que la tira parezca la superficie de un cilindro que gira. Una imagen fija no lo muestra: la curva concreta esta en las preguntas abiertas.

## Objetivo

En movil, `/albums` es una columna corta sobre blanco. La lamina abierta queda en el centro y hay unas pocas bandas finas a cada lado, que crecen al acercarse al centro y menguan al alejarse, como una rueda. El escritorio y el iPad en horizontal no cambian.

## Fuera de alcance

- **El carrusel de escritorio** (`src/motion/AlbumsCarousel.tsx`), incluido el iPad en horizontal.
- **La fisica de la tira:** friccion, muelle, encaje a medio paso, orden circular y la deriva de la foto dentro de la banda. Solo cambia la geometria que se le aplica.
- **La transicion carrusel→album en movil** (spec 024, T3 y T4) y el telefono en horizontal (spec 024, T5). Ver las preguntas abiertas.
- **El gris de las bandas exteriores**, salvo que Javi lo pida despues de verlo.

## Zonas afectadas

- [ ] Landing (`src/motion/LandingComposition.tsx` y alrededores)
- [ ] Wordmark (`src/motion/DecipherWordmark.tsx`)
- [x] Carrusel de albumes, solo en movil (`src/motion/TiraAlbumesMovil.tsx`; `src/components/movil/MenuMovil.tsx` por el color del `+`)
- [ ] Pagina de album (`src/motion/AlbumPhotos.tsx`)
- [ ] Atlas (`src/app/atlas/`)
- [ ] Renderizador GL (`src/motion/GLSurface.tsx`)
- [ ] Datos (`src/data/photos.ts`)
- [ ] Solo documentacion

Tambien la medida: `scripts/lib/carruselMovil.mjs`. CA5, CA6 y CA7 miden hoy la geometria de la enmienda 2 y pasan a medir la nueva.

## Choca con el spec

- **Sustituye la enmienda 2 de la spec 024 en vertical**: la tira deja de ir a pantalla completa y el `+` vuelve a `#111111` en `/albums`. Su enmienda 1 (todas las bandas del mismo ancho; la portada vertical pierde ancho al abrirse) sigue en pie, con el ancho de banda nuevo.
- **Reglas duras:**
  - **Escala de grises:** sigue, porque las bandas son negras.
  - **Fotos sin recortar:** la abierta va entera. Las bandas recortan, la excepcion que ya permite el spec.
  - **Solo transform y opacity:** el efecto rueda se hace con `scale`, como la apertura de hoy.
  - **Reduced motion:** las bandas se quedan con su tamaño de reposo y el cambio de album es el fundido de 200 ms de hoy.
  - **Parallax de cursor:** no hay.

## Criterios de aceptacion

Todos en la seccion `carrusel-movil` de `scripts/diagnostico.mjs`, en `iphone`, `iphone-max`, `ipad-mini` e `ipad` (en vertical), en `en` y en `es`, salvo donde se diga.

| # | Comando | Resultado esperado |
|---|---|---|
| CA1 | `node scripts/diagnostico.mjs --capturas-comparar <base de T0>` | Escritorio a 1440×900: las capturas iguales a la base (0 px) y 0 fallos nuevos frente a T0. `scripts/medir-carrusel.mjs --geometria --comparar evidencia/2026-10-26_012-geometria-ref.json`: geometria de reposo igual |
| CA2 | `--dispositivo ipad --horizontal` | Sigue el carrusel de escritorio (CA4 de la 024) |
| CA3 | `--dispositivo <perfil>`: CA5 nuevo, en reposo | Bandas de 358u × 28u (± 0,5 px) a 16u de cada borde, 20u de hueco, con velo `#111111` y grano. Abierta de 390u × 292,5u, con el bloque de informacion debajo y 20u hasta la banda siguiente. Abierta mas bloque, centrados en el alto (± 8 px). Las cifras finales, tras la respuesta a la pregunta 1 |
| CA4 | CA7 nuevo | Por encima de la primera banda visible y por debajo de la ultima solo hay fondo `#FAFAFA`: ninguna banda queda cortada por el borde de la pantalla. Sin scroll nativo, tambien con 80 px menos de alto (M10) |
| CA5 | CA6 nuevo | Nombre en blanco y numero en `#888888`, a la izquierda de cada banda y centrados en su alto. El bloque de informacion como hoy |
| CA6 | El `+` del menu | `rgb(17, 17, 17)` en `/albums`, en `/` y en un album |
| CA7 | Rueda: durante un deslizamiento lento, muestra del alto visible de cada banda por frame | El alto visible solo depende de la distancia de la banda al centro: crece al acercarse y mengua al alejarse, sin saltos de mas de un cuarto del recorrido entre dos frames. Dos bandas a la misma distancia miden lo mismo (± 0,5 px) |
| CA8 | Solo transform: el `width` y el `height` de cada lamina durante el deslizamiento | No cambian: el tamaño visible sale de `transform` (CA9 de la 024) |
| CA9 | Reduced motion | Sin muelle ni animacion propia: la rueda solo sigue al dedo (es manipulacion directa, como hoy la tira), y el cambio de album es un fundido de 200 ms (CA9 reduced de la 024). *Corregido al escribir el plan: decia «bandas a su tamaño de reposo durante todo el gesto», pero con la tira moviendose bajo el dedo una banda tiene que cambiar de tamaño al pasar por el centro, o se solaparia con la abierta.* |
| CA10 | CA8 y CA10 de la 024, deslizar y tocar | Siguen: el cambio llega a medio paso, se asienta centrada y tocar la abierta abre el album |
| CA11 | `--dispositivo iphone-max --cpu 4`, deslizamiento de la tira, con build de produccion | Frames > 50 ms, no mas que en T0 |
| CA12 | Javi en el iPhone 13 y el iPad mini, con la preview de Vercel | Se lee como una rueda, no como una pared negra |

## Preguntas abiertas

1. **La curva de la rueda.** En la imagen, las dos bandas de cada lado miden lo mismo (28u), y una imagen fija no muestra el cambio. Propuesta: la tira como un cilindro visto de frente.
   - El alto visible de cada banda es `28u × cos(angulo)`, con el angulo proporcional a su distancia al centro.
   - Asi, a ±2 pasos mide unos 24u, y a ±3 tiende a 0 y desaparece por arriba y por abajo, sin un corte en seco. Por eso se ven dos bandas a cada lado.
   - Al acercarse al centro, la banda pasa de 28u a abrirse con el muelle de hoy.
   - ¿Solo el alto, o tambien el ancho (las bandas lejanas mas estrechas)?
2. **Cuantas bandas visibles.** En la imagen, dos a cada lado. ¿Fijo en dos, o las que quepan con la curva de la pregunta 1? En el iPad mini en vertical (1024 px de alto) caben mas.
3. **Las medidas.** Salen de la imagen, a ±1u: bandas de 28u, huecos de 20u y margenes de 16u. ¿Hay un frame en el lienzo con las cifras exactas, o valen estas?
4. **El orden con la spec 024.** Le quedan T3 y T4 (transicion de ida y vuelta en movil) y T5 (telefono en horizontal), que dependen de esta geometria.
   - Propuesta: hacer primero esta spec y despues las de la 024 sobre la geometria nueva.
   - El telefono en horizontal queda fuera de las dos hasta tener diseño.
5. **La rama.** `feat/027-atlas-movil` aun no esta fusionada en `main`. Esta spec no toca nada de la 027. ¿Fusionas la 027 y abro la rama `feat/028-carrusel-rueda-movil` desde `main`?

## Respuestas de Javi (2026-12-10)

1. **La curva de la rueda:** «si», el cilindro visto de frente. Se aplica al alto, que es lo que pedia la propuesta; el ancho de las bandas no cambia con la distancia (si Javi lo quiere tras verlo, es una linea en el plan).
2. **Bandas visibles:** «las que quepan pero considerando el ratio de estrechamiento, en el caso del movil la siguiente no existiria casi porque quedaria muy estrecha». La rueda acaba donde la curva llega a 0, y su radio se ajusta al alto disponible: la tercera banda casi no existe en el telefono.
3. **Medidas:** las de la imagen.
4. **Orden con la 024:** primero esta spec; la transicion de la 024 (T3, T4) despues, sobre la geometria nueva.

## Enmienda 1 (Javi, 2026-12-11): estrechamiento, sin rueda

Tras verlo en el preview: «no se trata de hacer el efecto rueda como tal […] las silvers no se pueden cortar por los márgenes superior e inferior […] que las silvers más pegadas a las fotos tengan la anchura que tienen ahora pero las que hay detrás tengan menos […] No necesito esa torsión cilíndrica […] Espero una animación más minimalista».

Sustituye la proyeccion de cilindro de T2 (`src/motion/TiraAlbumesMovil.tsx`, `taperFor` / `projectFrame`):

- La tira se sigue colocando plana (fisica intacta). Cada lamina se ve con su centro desplazado por un estrechamiento continuo: plano hasta el centro de la primera banda en reposo; mas alla, cada paso conserva `r = 0,7` del anterior (alto de banda y hueco). En reposo: 28u, 19,6u, 13,7u…
- Solo se estrecha la banda; la parte que se abre de la foto nunca, y la foto nunca se deforma (contraescala).
- El nombre y el numero ya no se aplastan: se funden cuando su banda baja de 0,6 a 0,4.
- Ninguna banda cruza los limites (60 px bajo el borde superior, por el `+`, y 60 px sobre el inferior): se funde en sus ultimos 12 px antes de tocarlos y se oculta.
- CA3 a CA7 se miden con esa formula (`scripts/lib/carruselMovil.mjs`, sonda `__tira.estado.estrechamiento`).

Medido (dev, 2026-12-11): iphone, iphone-max e ipad 21/21; en los deslizamientos ninguna banda cambia mas de 0,7 px de alto entre frames y ningun frame pasa de 50 ms. **iPad mini: 19/21**: a 28u (55 px) la primera banda no cabe entre la abierta y el `+`, asi que no se ve ninguna banda. Javi (2026-12-12) elige la opcion 2, la abierta mas pequena:

- La abierta mide `min(292,5u, lo justo para que la primera banda de 28u quepa entera a cada lado dentro de los limites)` (`openUFor`); en el iPhone y el iPhone Max no cambia nada. En el iPad mini (1024 px) queda en unos 277u (545 px), centrada y con margen a los lados. El diagnostico calcula ese alto por su cuenta, no lo lee de la sonda.
- Medido (dev, 2026-12-12): iphone 21/21, iphone-max 21/21; ipad-mini 20/21 e ipad 20/21, con el fallo en CA9 en reduced motion (fundido de 250 a 333 ms, frente a 170–230). **No es de este cambio**: con el codigo anterior el ipad-mini da los mismos 333 ms. El equipo iba lento (un frame de 597 s en otra pasada), asi que CA9 se repite en el diagnostico de cierre.
