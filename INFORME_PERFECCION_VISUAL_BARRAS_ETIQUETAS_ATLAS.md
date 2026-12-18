# INFORME — Perfeccionamiento visual del globo, barras y etiquetas (Atlas de Luz)

Fecha: 11 de diciembre de 2026. Ámbito: `/seccion3` únicamente.
Sin commits, sin push y sin despliegues.

## 1. Problemas iniciales observados

En la captura de partida (1920 × 1080 y 1366 × 768) se vieron estos defectos:

1. Las etiquetas de país no tenían fondo: solo texto blanco con un borde fino. Sobre continentes iluminados y sobre las líneas geográficas se perdían.
2. El tamaño de etiqueta era fijo (16 px) y no cambiaba con el tamaño real del globo.
3. El panel de controles se limitaba a `38vh` con scroll interno. En 1366 × 768 se cortaban la fecha y el botón «Ahora».
4. Las tres pestañas (Tiempo / Lugares / Mapa) ocupaban tres filas verticales y gastaban 154 px de alto.
5. El panel medía 480 px y la fila de tiempo se partía en dos líneas con un hueco vacío a la derecha.
6. El escenario del globo tenía un borde de 1 px que lo hacía parecer una caja dentro de la página.
7. En 390 × 844 el panel abierto tapaba casi todo el globo.
8. Las etiquetas podían quedar debajo del panel o de las migas de navegación y se recortaban contra su borde.

## 2. Causa de cada problema

| Problema | Causa |
|---|---|
| Etiquetas sin fondo | `GeoLabelDomHost` borraba `el.style.background` al deseleccionar. Los nodos se crean fuera del encapsulado de Angular, así que la clase `.atlas-label` del componente no los pintaba. El fondo quedaba transparente. |
| Tamaño fijo | `estimateLabelSize()` y el estilo en línea usaban 16 px sin relación con el alto del escenario ni con el zoom. |
| Scroll del panel | `.controldeck { max-height: 38vh; overflow-y: auto }` con un contenido de 484 px. |
| Pestañas altas | `.decktabs` en columna, con tres botones de 46 px. |
| Fila de tiempo partida | `.clockrow` era `flex-wrap`; hora, estado, deslizador, fecha y «Ahora» no cabían en 480 px. |
| Borde del escenario | `.stage` conservaba `border: 1px` en el estado listo. |
| Panel móvil dominante | El panel no se podía plegar y ocupaba 377 px de un escenario de 526 px. |
| Etiquetas bajo paneles | El reparto solo conocía las ventanas de vídeo como obstáculos. |

## 3. Iteraciones realizadas

### Iteración 1 — Etiquetas legibles
- Fondo oscuro fijo en línea (`rgba(7,11,19,0.74)`), borde fino y halo de texto.
- El fondo se reaplica en cada fotograma; ya no se borra al deseleccionar.
- Caja estimada más ajustada al texto real: `ancho = caracteres × tamaño × 0.5 + 28`, `alto = tamaño × 1.35 + 10`.
- Capturas: `evidencia-perfeccion-visual/antes_1920x1080.png` y `antes_1366x768.png`.

### Iteración 2 — Panel sin scroll y con jerarquía
- Pestañas en una sola fila (son navegación, no opciones). Las opciones de configuración siguen en vertical.
- Fila de tiempo en rejilla: deslizador en su propia línea; debajo hora, estado, fecha y «Ahora», sin huecos.
- Ancho estable del panel: 30 rem (480 px); 33 rem (528 px) desde 1500 px de ancho.
- Se quitó el borde del escenario.
- En portátiles de poca altura (≤ 860 px) el título reduce su tamaño para dar más altura al globo.

### Iteración 3 — Etiquetas adaptativas y sin tapar la interfaz
- Tamaño por alto real del escenario: `alto / 40`, entre 14 y 19 px, con factor de zoom 0.9–1.0.
- El reparto de etiquetas recibe como obstáculos las migas y el panel de controles. Un nombre que quedaría debajo se omite.
- Al abrir o cerrar el panel se fuerza un nuevo reparto (`refreshLabels()`).

### Iteración 4 — Panel plegable en teléfono
- Botón de engranaje (⚙) en la cabecera del panel, con `aria-expanded`, `aria-label` y tooltip.
- En teléfonos (≤ 640 px) el panel arranca plegado: solo queda un botón de 55 × 55 px y el globo se ve completo.
- En escritorio arranca abierto.

## 4. Capturas finales

| Resolución | Archivo |
|---|---|
| 1920 × 1080 | `evidencia-perfeccion-visual/final_1920x1080.png` |
| 1366 × 768 | `evidencia-perfeccion-visual/final_1366x768.png` |
| 834 × 1112 | `evidencia-perfeccion-visual/final_834x1112.png` |
| 390 × 844 (plegado) | `evidencia-perfeccion-visual/final_390x844.png` |
| 390 × 844 (abierto) | `evidencia-perfeccion-visual/final_390x844_open.png` |

Comparación antes/después: `antes_1920x1080.png` frente a `final_1920x1080.png`.

## 5. Tamaños de etiqueta por resolución y zoom

| Resolución | Alto del escenario | Fuente | Caja aproximada |
|---|---|---|---|
| 1920 × 1080 | 680 px | 17 px | 33 px de alto |
| 1366 × 768 | 491 px | 14 px | 29 px de alto |
| 834 × 1112 | 821 px | 19 px | 36 px de alto |
| 390 × 844 | 526 px | 14 px | 29 px de alto |

Al acercar la cámara el factor baja hasta 0.9 (una etiqueta de 17 px pasa a 15 px); nunca crece por encima del valor base. El reparto usa la misma medida que la caja pintada.

## 6. Dimensiones finales del panel

| Resolución | Ancho | Alto | Scroll interno |
|---|---|---|---|
| 1920 × 1080 | 528 px | 357 px | No |
| 1366 × 768 | 480 px | 346 px | No |
| 834 × 1112 | 480 px | 357 px | No |
| 390 × 844 (abierto) | 334 px | 377 px | No |
| 390 × 844 (plegado) | 55 px | 55 px | No |

## 7. Resoluciones verificadas en navegador

Chrome headless con SwiftShader, midiendo cajas reales con CDP:

- 1920 × 1080: 29 etiquetas, 0 solapes, 0 fuera del escenario, 0 bajo panel o migas.
- 1366 × 768: 20 etiquetas, 0 solapes, 0 fuera, 0 bajo panel o migas.
- 834 × 1112: 15 etiquetas, 0 solapes, 0 fuera, 0 bajo panel o migas.
- 390 × 844: 10 etiquetas, panel plegado, 0 solapes.
- 390 × 844 con panel abierto: 0 etiquetas visibles (el panel cubre el globo; no se recorta ninguna contra su borde).

Sin desbordamiento horizontal en ninguna resolución (`scrollWidth = ancho de ventana`).

## 8. Pruebas y compilación

- `npx ng test --watch=false`: 206/206 pruebas, 28 archivos. CORREGIDO.
- `npx tsc --noEmit -p tsconfig.app.json`: salida 0. VERIFICADO.
- `npx ng build`: salida 0. VERIFICADO (queda el aviso de presupuesto de estilos del componente, 7.72 kB frente a 4 kB, y el aviso CommonJS de `suncalc`; ninguno es error).
- Consola del navegador: 0 errores y 0 excepciones al cargar, abrir/cerrar el panel, cambiar las tres pestañas y pulsar Escape en el mundo. VERIFICADO.

## 9. Archivos modificados

- `src/app/pages/seccion3/atlas/atlas-globe.ts` — pestañas en fila, engranaje, plegado, rejilla de tiempo, estilos compactos, sin borde del escenario.
- `src/app/pages/seccion3/atlas/engine/geo-label-dom.ts` — fondo fijo, tamaño adaptativo, medición coherente.
- `src/app/pages/seccion3/atlas/engine/geo-labels.ts` — `estimateLabelSize(text, fontPx)` y `labelFontPx()`.
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts` — tamaño de etiqueta por escenario, obstáculos de panel y migas, `refreshLabels()`.
- `src/app/pages/seccion3/atlas/bridge/atlas-bridge.service.ts` — `refreshLabels()`.
- `src/app/pages/seccion3/seccion3.scss` — título compacto en portátiles de poca altura.
- `src/styles.scss` — cabecera del panel, pestañas en fila, engranaje, ancho estable, plegado.

## 10. Problemas pendientes

- Validación en hardware real (GPU y teléfono físico): BLOQUEADO. Las capturas son de Chrome headless con SwiftShader.
- Pruebas manuales de teclado (Escape en país, destino seleccionado y panel abierto): PENDIENTE. La lógica no se tocó y las pruebas automáticas pasan, pero no se ejecutó el recorrido manual completo.
- Aprobación visual del propietario: PENDIENTE.
- Derechos de los vídeos: PENDIENTE (fuera de esta misión).
- El indicador global «scroll» de la aplicación sigue visible sobre el globo. Es un elemento de la shell, fuera de `/seccion3`; no se modificó.

## 11. Clasificación

| Hallazgo | Estado |
|---|---|
| Etiquetas con fondo y contraste | CORREGIDO |
| Tamaño de etiqueta adaptativo | CORREGIDO |
| Sin solapes ni etiquetas bajo paneles | VERIFICADO |
| Panel sin scroll en las cuatro resoluciones | VERIFICADO |
| Pestañas y fila de tiempo ordenadas | CORREGIDO |
| Panel plegable en teléfono | CORREGIDO |
| Pruebas, typecheck y build | VERIFICADO |
| Consola sin errores | VERIFICADO |
| Hardware real y teléfono físico | BLOQUEADO |
| Pruebas manuales de teclado | PENDIENTE |
| Aprobación visual del propietario | PENDIENTE |
