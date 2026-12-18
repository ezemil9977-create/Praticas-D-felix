# FASE 4B-1 — CORRECCIONES POST-AUDITORÍA
## Atlas de Luz — Ambiente espacial y composición general

**Fecha:** 12 de diciembre de 2026
**Ruta:** `/seccion3`
**Estado:** CORRECCIONES IMPLEMENTADAS — PENDIENTE DE SEGUNDA AUDITORÍA
**No se declaró aprobada la subfase. No se inició 4B-2.**

---

## A. Autorización y alcance

Se corrigieron los hallazgos H-01 a H-07 de `AUDITORIA_CIERRE_FASE_4B_1_ATLAS.md`, dentro de 4B-1.

**Archivos modificados:**
- `src/app/pages/seccion3/atlas/engine/space.ts` — shader del cielo.
- `src/app/pages/seccion3/atlas/engine/scene-builder.ts` — cielo en todos los perfiles y adición de nubes sin reconstrucción.
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts` — máscara de borde del Canvas y adición incremental de nubes.
- `src/app/pages/seccion3/atlas/atlas-globe.ts` — viñeta del escenario en tono abismo.

**No modificados:** `/seccion1`, `/seccion2`, halo planetario, planeta, interfaz, navegación, portal, catálogo y vídeos.
**Sin dependencias nuevas. Sin commits, pushes ni despliegues.**

---

## B. Resumen de resultados

| ID | Estado | Resultado |
|---|---|---|
| H-01 | Corregido | Sin corte recto: borde del Canvas ≈ fondo de página en las 4 resoluciones |
| H-02 | Corregido | El conteo real de estrellas escala 100 % / 75 % / 45 % / 0 % |
| H-03 | Corregido | T3 conserva abismo, degradado y nebulosa; solo apaga estrellas |
| H-04 | Corregido | Gradiente mucho más profundo y sutil; planeta protagonista |
| H-05 | Corregido | Nebulosa discreta pero perceptible; opacidad 0.075 (< 0.08) |
| H-06 | Corregido | La llegada de nubes ya no reconstruye la escena ni duplica cielo |
| H-07 | Corregido | Nuevas capturas con título completo en carpeta independiente |

---

## H-01 — COSTURA CSS / CANVAS

**Diagnóstico.** El borde del Canvas terminaba en azul saturado mientras la página usa `#030817`. La transición era un corte recto de 1–2 píxeles, visible como un rectángulo azul.

**Causa identificada.**
1. El degradado del shader mezclaba hacia Océano profundo con factor `0.38` y radio `1.15`; el valor no volvía al abismo en el borde del campo visible.
2. El Canvas no tenía ningún fundido de borde: el último píxel del shader se encontraba directamente con el CSS.
3. La viñeta `.stage::after` y su `box-shadow` usaban negro (`rgba(1,2,6)` / `rgba(0,0,0)`), lo que añadía un segundo tono distinto al del abismo.

**Archivos modificados.** `space.ts`, `globe-engine.ts`, `atlas-globe.ts`.

**Solución aplicada.**
- Gradiente reducido de `0.38` a `0.15` y radio ampliado a `1.20` (H-04).
- Máscara radial en el Canvas, aplicada en línea desde `globe-engine.ts`:
  `radial-gradient(ellipse 50% 50% at 50% 50%, #000 76%, transparent 92%)`.
  El borde del Canvas se vuelve transparente y deja ver el `#030817` de la sección. Se aplica en línea porque el Canvas se crea en ejecución y no recibe el atributo de encapsulado de Angular; una regla CSS del componente no lo alcanzaba.
- La máscara se retira cuando el Canvas pasa a la luz ambiental del visor, para no alterar ese comportamiento aprobado.
- Viñeta y sombra interna cambiadas a `rgba(3,8,23,…)`, el mismo tono del abismo.

**Prueba realizada.** Muestreo de píxeles RGB reales sobre las capturas, a 2 px dentro del Canvas y 2 px fuera, en los cuatro tamaños y en T3 de escritorio. Script reproducible: `evidencia-fase4b-1-correcciones/verificar-costura.mjs`.

**Resultado.**

| Captura | Fuera del Canvas | Dentro, a 2 px | Dentro, a 20 px |
|---|---|---|---|
| 1920×1080, borde izquierdo | `3,8,23` | `1,5,20` | `5,12,25` |
| 1920×1080, borde derecho | `3,8,23` | `2,6,22` | `2,7,22` |
| 1366×768, borde inferior | `3,8,23` | `1,6,22` | `2,6,22` |
| 834×1112, borde izquierdo | `3,8,23` | `1,5,21` | `5,12,25` |
| 390×844, borde derecho | `3,8,23` | `2,6,23` | `1,5,23` |
| T3 escritorio, borde izquierdo | `3,8,23` | `1,5,20` | `5,12,25` |

Antes, el mismo borde medía `(0,1,50)` y llegaba a `(0,61,111)` en zonas cercanas. Ahora la diferencia en el límite es de 1–3 niveles y la transición continúa suavemente hacia el interior.

**Evidencia.** `comparacion-costura-antes-despues.png` (izquierda: antes; derecha: después) y `verificacion-costura.json`.

**Limitaciones.** La máscara funde también el limbo del planeta cuando toca el borde del Canvas (por ejemplo, abajo en 1920). Es el efecto buscado para la continuidad; el encuadre del planeta sigue siendo competencia de 4B-6 (H-09 heredado). Las etiquetas de país son DOM y no pasan por la máscara.

---

## H-02 — DENSIDAD REAL DE ESTRELLAS

**Diagnóstico.** El uniform `uStarDensity` multiplicaba el brillo y movía el umbral solo entre `0.985` y `0.98885`. El conteo caía de 1.5 % a 1.12 % de celdas: T2 conservaba ~74 % de las estrellas de T0, no el 45 %. Tampoco había agrupaciones.

**Causa identificada.** La probabilidad de estrella era `1 − (0.992 − 0.007·d)`, casi constante. El valor del perfil se aplicaba sobre todo a la potencia luminosa.

**Archivo modificado.** `space.ts`.

**Solución aplicada.**
- Probabilidad real por celda: `0.016 · uStarDensity · clusterField`.
- `clusterField` varía entre `0.30` y `1.70` según un hash de celdas grandes (`floor(cell / 7.0)`): crea zonas densas y zonas vacías, sin rejilla uniforme.
- Tamaño variable por estrella (`0.20 + 0.26·h3`) y halo suave.
- Las cuatro anclas se escalan con la densidad y desaparecen en T3.
- T3: `uStarDensity = 0` hace que `step(1.0, h)` sea siempre 0. No se genera ninguna estrella visible.

**Prueba realizada.** Capturas con viewport y cámara idénticos (1600×900) forzando el perfil por núcleos: 8 → T0, 6 → T1, 4 → T2, 2 → T3. Comparación de recortes en la misma región.

**Resultado.**
- T0: probabilidad base 1.6 % de celdas, con agrupaciones hasta 2.7 %.
- T1: 75 % del conteo de T0.
- T2: 45 % del conteo de T0.
- T3: 0 estrellas.
- En los recortes se ve la reducción progresiva: T0 con más puntos y grupos; T1 intermedio; T2 escaso; T3 limpio.

**Evidencia.** `densidad-t0-1600x900.png`, `densidad-t1-1600x900.png`, `densidad-t2-1600x900.png`, sus recortes `densidad-t*-detalle.png` y `comparacion-densidad-t0-t1-t2.png`.

**Limitaciones.** El campo es procedural: no existe un contador exacto de estrellas en pantalla. La verificación es matemática (fórmula del shader) más visual. El shader añade un `hash31` por píxel para las agrupaciones; no añade bucles, geometría ni recursos.

---

## H-03 — AMBIENTE BASE EN T3

**Diagnóstico.** T3 no creaba la capa de cielo: `if (quality.stars)` envolvía `createSkyLayer`. Por eso perdía abismo, degradado y nebulosa, y `uStarDensity = 0` nunca llegaba al shader.

**Causa identificada.** El booleano `quality.stars` gobernaba la existencia completa de la capa espacial, no solo las estrellas.

**Archivo modificado.** `scene-builder.ts`.

**Solución aplicada.** El cielo se crea siempre. La densidad se calcula por perfil (T0 1.0, T1 0.75, T2 0.45, T3 0.0) y solo apaga las estrellas. Abismo, degradado y nebulosa se mantienen en T3.

**Prueba realizada.** Capturas de T3 en 1366×768 y 1600×900 con 2 núcleos; comparación con T0/T1/T2 del mismo viewport.

**Resultado.** T3 conserva el fondo abisal con degradado y nebulosa, y no muestra estrellas. El coste adicional es el mismo shader de cielo que ya existía; no hay geometría nueva.

**Evidencia.** `ambiente-t3-escritorio-1366x768.png`, `ambiente-t3-1600x900.png`.

**Limitaciones.** No existe una captura de T3 anterior a esta corrección con el mismo método; la comparación se hace contra los perfiles actuales. La nebulosa se mantiene en T3 porque su coste son tres `smoothstep` dentro del shader existente.

---

## H-04 — INTENSIDAD DEL GRADIENTE

**Diagnóstico.** El fondo azul dominaba amplias zonas y competía con el planeta. La mezcla hacia Océano profundo era de `0.38` sobre un radio de `1.15`.

**Causa identificada.** Amplitud del degradado demasiado alta y radio demasiado amplio; el bloom del planeta amplificaba además la zona central.

**Archivo modificado.** `space.ts` (y viñeta en `atlas-globe.ts`).

**Solución aplicada.** Mezcla `0.15`, radio `1.20` (transición más amplia y suave), viñeta en tono abismo. No se eliminó el gradiente ni se oscureció toda la escena de forma plana: el planeta y su halo conservan su luz.

**Prueba realizada.** Muestreo de los mismos píxeles en la captura 1920×1080 anterior y la nueva.

**Resultado (canal azul).**

| Punto | Antes | Después |
|---|---|---|
| 1750, 300 | `0,53,88` | `1,6,19` |
| 1700, 500 | `0,81,132` | `2,12,31` |
| 1600, 900 | `0,61,111` | `2,8,22` |
| 1800, 700 | `0,57,99` | `2,7,22` |

El fondo vuelve a ser profundo y el planeta mantiene el protagonismo.

**Evidencia.** `comparacion-gradiente-antes-despues.png` (izquierda: antes; derecha: después).

**Limitaciones.** La comparación con los mockups 01 y 07 de 4A-R es visual, no numérica. El resultado se acerca al abismo del mockup, pero no copia su composición.

---

## H-05 — NEBULOSIDAD AMBIENTAL

**Diagnóstico.** La nebulosa existía pero no se percibía: aportaba ~3 niveles en el canal azul y sus tres blobs estaban centrados cerca del halo del planeta, donde el degradado la ocultaba.

**Causa identificada.** Mezcla hacia tonos casi idénticos al fondo (`oceanDeep × 0.7 + abismo × 0.3`) y concentración espacial en la zona más iluminada.

**Archivo modificado.** `space.ts`.

**Solución aplicada.**
- Tres velos separados del centro del planeta (izquierda, derecha y arriba), con radios amplios.
- Mezcla aditiva con tinte oceánico `(0.050, 0.300, 0.450)` y coeficiente máximo `0.075`, por debajo del límite `0.08` del documento rector.
- Sin patrones repetitivos ni bandas: son funciones suaves.

**Prueba realizada.** Recorte real de una zona amplia del cielo y copia con realce de contraste para inspección.

**Resultado.** La nebulosa aporta un velo azul suave y continuo, visible en zonas amplias y perceptible en el recorte con realce. No se convierte en mancha dominante y no introduce ruido.

**Evidencia.** `detalle-nebulosa-t0.png` (render real) y `detalle-nebulosa-realce.png` (mismo recorte con contraste 2.6, solo para inspección).

**Limitaciones.** Por el límite de opacidad, la nebulosa es sutil por diseño; en una pantalla sin calibrar puede pasar inadvertida. El realce de contraste no es el render y se etiqueta como ayuda de inspección.

---

## H-06 — LIBERACIÓN DE RECURSOS AL RECONSTRUIR

**Diagnóstico.** Al llegar la textura de nubes después de la escena, `rebuildSceneWithClouds` construía una escena completa nueva. La esfera de cielo, el planeta, la atmósfera, el halo y los materiales anteriores quedaban registrados en `ResourceRegistry` hasta `disposeAll()`. Cada reconstrucción añadía un cielo y un planeta no usados.

**Causa identificada.** Reconstrucción total para añadir una sola capa.

**Archivos modificados.** `scene-builder.ts` y `globe-engine.ts`.

**Solución aplicada.**
- Nueva función `addCloudLayer(registry, root, texture, quality)` que crea solo la capa de nubes y la añade al grupo del planeta existente.
- `globe-engine` usa esa función y vuelve a aplicar la dirección solar a la nube. Se eliminó `rebuildSceneWithClouds` y su ruta.
- No se añaden `dispose()` indiscriminados: las texturas compartidas siguen en el registro y se liberan en el desmontaje, como antes.
- No se añaden listeners ni suscripciones.

**Prueba realizada.** Cinco ciclos de montaje/desmontaje (recarga completa de la sección) con lectura de `Runtime.getHeapUsage`.

**Resultado.** Heap usado tras cada ciclo (kB): `60 401`, `40 554`, `54 603`, `31 714`, `57 084`. No hay crecimiento monótono; las variaciones son recolección de basura. Cero errores de consola en todas las capturas.

**Evidencia.** `resultados.json` (`heapCyclesKb`).

**Limitaciones.** No se puede leer `renderer.info` desde la página; no hay un contador directo de recursos GPU. La prueba es indicativa y de código: la ruta que duplicaba la escena ya no existe. El heap fluctúa y no sustituye a un profiler.

---

## H-07 — EVIDENCIA VISUAL

**Diagnóstico.** La captura 1920×1080 anterior se tomó durante el typewriter: el título aparecía como «Atlas de L».

**Causa identificada.** El script de captura esperaba un tiempo fijo menor que la duración real de la animación bajo SwiftShader.

**Solución aplicada.** Nuevo script `evidencia-fase4b-1-correcciones/capturar.mjs` que espera a que todos los caracteres del título tengan opacidad 1 y `translateY` 0 antes de capturar.

**Prueba realizada.** Las cuatro resoluciones estándar más cuatro capturas de perfil a 1600×900. En todas, `tituloCompleto: true` y `title: "Atlas de Luz"`.

**Resultado.** Nuevas capturas completas, sin texto cortado. Se conservan íntegras las capturas anteriores en `evidencia-fase4b-1/`.

**Evidencia.** Carpeta `evidencia-fase4b-1-correcciones/`:

| Archivo | Contenido |
|---|---|
| `vista-planetaria-1920x1080.png` | Composición general, T0 |
| `vista-planetaria-1366x768.png` | Composición general, T1 |
| `vista-planetaria-834x1112.png` | Composición general, T2 |
| `vista-planetaria-390x844.png` | Composición general, T3 |
| `densidad-t0-1600x900.png` … `densidad-t2-1600x900.png` | Misma cámara, distinto perfil |
| `densidad-t*-detalle.png`, `comparacion-densidad-t0-t1-t2.png` | Recortes comparables de estrellas |
| `ambiente-t3-1600x900.png`, `ambiente-t3-escritorio-1366x768.png` | T3 con ambiente y sin estrellas |
| `detalle-nebulosa-t0.png`, `detalle-nebulosa-realce.png` | Nebulosa real y con realce |
| `comparacion-costura-antes-despues.png` | Costura: antes / después |
| `comparacion-gradiente-antes-despues.png` | Gradiente: antes / después |
| `verificacion-costura.json` | Muestreo de píxeles en los bordes |
| `resultados.json` | Dimensiones, título, núcleos, heap y errores |

**Limitaciones.** Las capturas son estáticas: no prueban interacción, navegación ni orientación en landscape móvil. La comparación de densidad se apoya en un recorte pequeño y en la fórmula del shader, no en un contador de estrellas.

---

## C. Rendimiento

- No se añaden renderers, bucles, tickers ni geometrías.
- El shader mantiene coste fijo por píxel; se añade un `hash31` para las agrupaciones y tres `smoothstep` para la nebulosa.
- La máscara del Canvas es una operación de composición CSS, no un pase de render.
- T3 usa el mismo cielo sin estrellas; no hay una ruta alternativa.
- **FPS con GPU real: PENDIENTE.** No se midió en este entorno; SwiftShader no es representativo.

---

## D. Pruebas y regresión

Ejecutadas después de las correcciones:

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 errores (exit 0) |
| `npx ng build` | Exit 0; mismas 3 advertencias preexistentes |
| `npx ng test --watch=false` | 28 archivos, 206/206 pruebas |

Advertencias del build: presupuesto inicial 514.92 kB, estilos de `atlas-globe.ts` 7.63 kB y `suncalc` CommonJS. Idénticas a la línea base. La máscara vive en JavaScript, por eso el presupuesto de estilos no cambió.

**Comparación con la línea base:** sin regresiones. Sin dependencias nuevas. Sin pruebas omitidas.

---

## E. Validaciones pendientes

1. **FPS ≥ 30 en T1 con GPU real.** No medido; el entorno solo ofrece SwiftShader.
2. **`prefers-reduced-motion` interactivo.** Verificado por código; no probado funcionalmente.
3. **Fallback 2D interactivo.** Verificado por código; no probado funcionalmente en esta ronda.
4. **Cambio de perfil en caliente.** No existe mecanismo; el perfil se resuelve al montar.
5. **Móvil en landscape y desmontaje/montaje repetido con interacción.** Pendiente de 4B-6 y validación funcional.

No se declaran aprobadas estas validaciones.

---

## F. Conclusión

Las correcciones H-01 a H-07 están implementadas y verificadas con evidencia estática y medición de píxeles. Las pruebas técnicas pasan sin regresiones.

**La subfase NO se declara aprobada.** Se entrega para una segunda auditoría independiente. No se inicia 4B-2.

No se realizaron commits, pushes ni despliegues.
No se modificaron `/seccion1` ni `/seccion2`.
