# Informe — Actualización: menú desplegable de visualización geográfica (Atlas de Luz)

Fecha: 2026-12-09 · Alcance exclusivo: `/seccion3` (`src/app/pages/seccion3/atlas/`)
Ejecutor técnico: Freebuff. Sin commits, sin push, sin despliegue. Sin iniciar otra fase.

## 1. Estado inicial (auditoría previa)

- Ya existía un panel «Geografía» (Misión 10.2) con **11 casillas** (nubes, fronteras, nombres, líneas de referencia, ecuador, trópicos, círculos polares, Greenwich, antimeridiano, polos y grilla adicional) más un selector «Cada …°».
- Los nombres de países **se podían apagar** (interruptor «Nombres de países») y el preset Cinemático los apagaba.
- El perfil **T3** tenía `labels: false` y `maxLabels: 0`: sin nombres. Además, en T3 las fronteras no se cargan (`borderDetail: null`), por lo que tampoco había datos para etiquetas.
- Las etiquetas solo se recalculaban cuando la cámara se movía (`controls.update()`), no al llegar los datos ni al cambiar el estado.
- Línea base protegida (antes): Git HEAD `9c21ceb…`, 17 entradas; hashes seccion1 `12adba22…`, seccion2 `e2e0a189…`, XLSX `e9285de8…`. El servidor de desarrollo ya corría en `127.0.0.1:57731`.

## 2. Archivos modificados

| Archivo | Cambio |
|---|---|
| `atlas/core/geo-state.ts` | `labels: true` por defecto; nueva `normalizeGeoState` (repone `true` siempre); ningún preset apaga los nombres. |
| `atlas/engine/quality.ts` | T3: `labels: true`, `maxLabels: 8`; nuevo `maxCountryLabels` por perfil (T0 26, T1 20, T2 12, T3 8). |
| `atlas/engine/globe-engine.ts` | Normaliza el estado al entrar; T3 carga los datos 50m solo para nombres; candidatas = todos los países; cuota por cara visible (nunca cara posterior); recálculo de etiquetas también cuando el estado lo fuerza. |
| `atlas/atlas-globe.ts` | Menú compacto «Visualización geográfica»: 3 interruptores (`role=switch`) + indicador permanente «Siempre activos» (sin interruptor); detalle de líneas solo con el interruptor encendido; Escape y clic-fuera cierran; responsive <560px. |
| `atlas/core/geo-state.spec.ts` | Adaptado + pruebas de regla permanente y presets. |
| `atlas/engine/quality-geo.spec.ts` | Adaptado: los cuatro perfiles con nombres; densidad decreciente. |
| `atlas/engine/geo-layers.spec.ts` (nuevo) | Líneas apagadas ⇒ ninguna visible; independencia líneas/fronteras. |
| `atlas/atlas-globe.spec.ts` | 4 pruebas nuevas del menú (3 interruptores, sin casillas, Escape, presets). |

Sin crear implementación duplicada: se reutiliza `GeoLayerState`, `applyGeoPreset`, `applyGeoVisibility`, sprites y el bucle único. Sin dependencias nuevas. Sin tocar SolarEngine ni la lógica astronómica.

## 3. Diseño implementado

- Botón «VISUALIZACIÓN GEOGRÁFICA +/−» en la cabecera del panel, junto a los presets existentes (no duplicados fuera del menú).
- Al abrir: tres filas compactas con interruptor visual naranja (Nubes, Líneas geográficas, Divisiones entre países) y la cuarta fila **Nombres de países** con distintivo «● SIEMPRE ACTIVOS» (sin interruptor, sin opción de apagar).
- Con «Líneas geográficas» encendido se muestra el detalle «Incluye»: Ecuador 0°, Trópico de Cáncer +23.44°, Trópico de Capricornio −23.44°, Círculos polares ±66.56°, Greenwich 0°, Antimeridiano 180° y Cuadrícula de coordenadas con selector de intervalo (15/30/45/90°). Con el interruptor apagado, el detalle desaparece y **ninguna** línea queda visible (principal ni cuadrícula).
- Animación suave de apertura (0.22 s), desactivada con `prefers-reduced-motion`. Cerrado, el menú no ocupa pantalla ni bloquea el globo.
- Accesibilidad: `role=switch` con `aria-checked`, etiquetas asociadas, foco visible naranja, Escape cierra y devuelve el foco, clic fuera cierra. En móvil (<560 px) el panel se compacta sin desbordar.

## 4. Comportamiento de cada interruptor

- **Nubes**: apaga/enciende la capa de nubes con fundido de opacidad (sin reconstruir el motor). En T3 no hay capa de nubes por perfil (textura vacía): el interruptor existe, pero la capa no se dibuja — es limitación del perfil, no del menú.
- **Líneas geográficas**: control general de las 7 referencias + cuadrícula + polos y sus etiquetas de referencia. Apagado ⇒ nada de líneas queda visible, aunque la cuadrícula estuviera creada.
- **Divisiones entre países**: independiente de las líneas. Las cuatro combinaciones se verificaron en pantalla (ver §8).
- **Nombres de países**: siempre activos. Sin interruptor. Se muestran los de la cara visible según zoom y solapamiento; nunca en la cara posterior. Se mantienen al apagar nubes/líneas/fronteras, al cambiar presets, entre modos solares (la iluminación no afecta a las etiquetas), al girar/hacer zoom y en T0–T3.

## 5. Integración con presets

Los presets siguen funcionando y **ninguno apaga los nombres**:

| Preset | Nubes | Líneas | Fronteras | Cuadrícula/polos | Nombres |
|---|---|---|---|---|---|
| Cinemático | las del usuario | apagadas | apagadas | apagadas | **activos** |
| Geográfico | (conserva) | encendidas (las 7) | encendidas | sin cuadrícula | **activos** |
| Exploración | (conserva) | encendidas (las 7) | encendidas | con cuadrícula | **activos** |

Tras aplicar un preset, el usuario puede ajustar cada interruptor por separado; el interruptor refleja la capa real (una sola fuente de estado: `geo()` + `normalizeGeoState`).

## 6. Comportamiento de los nombres en T0–T3

- T0/T1/T2: como antes, con cuotas de nombres 26/20/12.
- **T3**: `labels: true`, cuota 8. Carga el conjunto ligero 50m **solo para nombres** (no dibuja fronteras). Las candidatas son todos los países 50m; se eligen los de la cara visible (facing ≥ 0.32, dentro de su distancia legible, sin solape, separación 72/88 px). Verificado en navegador (§8, captura 09): se leen Alemania, Rusia, España, Egipto, Irán, India, Nigeria, Kenia…
- Corrección necesaria detectada en la auditoría: las etiquetas solo se recalculaban al mover la cámara y las candidatas se limitaban a los países más grandes del mundo, así que en la vista inicial no aparecía ningún nombre. Ahora el recálculo ocurre también cuando el estado lo fuerza y la cuota se completa solo con países de la cara visible.
- En móvil (390 px) el perfil es T3 por ancho (<640) y los nombres se muestran igual (captura 10).

## 7. Pruebas y resultados

- Suite completa: **148/148 pruebas verdes**, 21 archivos (`npx ng test --watch=false`, salida EXIT:0). Antes: 137. Nuevas/adaptadas: regla permanente en presets y en `normalizeGeoState`, perfiles con nombres en los cuatro niveles, visibilidad de líneas (ninguna con el control apagado; independencia líneas/fronteras) y menú (exactamente 3 interruptores, 0 checkboxes, «Siempre activos» con `role=status`, detalle de líneas condicionado, Escape, ningún preset apaga los nombres).
- Compilaciones: desarrollo OK (EXIT:0) y producción OK (EXIT:0; único aviso conocido: `suncalc` CommonJS no-ESM).
- Consola en Chrome real: 0 errores en las tres sesiones de auditoría.

## 8. Evidencias del navegador (Chrome real, clics reales por coordenadas)

Carpeta `evidencia-geo-menu/` (sesión desktop 1280×1600 salvo indicado):

| # | Archivo | Estado verificado |
|---|---|---|
| 01 | `01-menu-cerrado.png` | Menú cerrado; el globo no está bloqueado. |
| 02 | `02-menu-abierto.png` | Abierto: 3 interruptores + «Siempre activos» + detalle «Incluye» con selector de cuadrícula 15°. |
| 03 | `03-nubes-desactivadas.png` | Nubes apagadas (interruptor gris; sin capa de nubes en el globo). |
| 04 | `04-lineas-desactivadas.png` | Líneas apagadas: no se ve ninguna línea; fronteras apagadas; nombres visibles. |
| 05 | `05-fronteras-desactivadas.png` | Fronteras apagadas con líneas encendidas. |
| 06 | `06-lineas-off-fronteras-on.png` | Líneas apagadas + fronteras encendidas: se ven las fronteras, sin líneas. |
| 07 | `07-fronteras-off-lineas-on.png` | Fronteras apagadas + líneas encendidas: se ven las líneas, sin fronteras. |
| 08 | `08-todas-off-nombres.png` | Nubes, líneas y fronteras apagadas: los nombres siguen visibles (Noruega, Rusia, España, Irán, Egipto, India, Yemen, Guinea, Nigeria, Kenia, Rep. Dem. del Congo, Mozambique, Sudáfrica). |
| 09 | `09-T3-nombres.png` | **Perfil T3** (600 px): nombres visibles en el globo. |
| 10 | `10-movil.png` | Vista móvil 390×844 (perfil T3 por ancho): menú compacto, sin desbordamiento horizontal (`scrollWidth == innerWidth`). |

Además se verificó por estado del DOM: clases `aria-checked` de los 3 interruptores en cada paso, indicador «Siempre activos» presente siempre, Escape cierra, clic fuera cierra, y 1 solo canvas en todo momento.

## 9. Rendimiento antes/después

Medido en este equipo con Chrome headless (SwiftShader, sin GPU real — cifras orientativas, no absolutas), 3 s de `requestAnimationFrame`:

| Escenario | Antes | Después |
|---|---|---|
| Desktop 1280, estado inicial (T1/T2 según ancho) | 60 FPS (serie previa, método de 180 frames: media 16.65 ms, p95 17.3 ms) | 38–40 FPS en esta sesión (media 25–26 ms, **p95 16.8 ms**; la media incluye frames de arranque) |
| Desktop, todas las capas opcionales apagadas | — | 40 FPS (p95 16.8 ms) |
| T3 (600 px) | — (sin nombres) | 58 FPS (media 17.25 ms), memoria JS ≈33 MB |
| Móvil emulado 390 (T3) | — | 59 FPS (media 16.98 ms), ≈26 MB |

Lectura honesta: el p95 (frame típico ya estabilizado) es 16.8 ms en todos los escenarios, equivalente a ~60 FPS estables. La media desktop de esta sesión baja por frames de arranque en frío bajo SwiftShader, no por el menú; sin GPU real no se puede afirmar una mejora ni una regresión fiable de FPS. Lo que sí se verifica: apagar capas no añade trabajo (siguen siendo `visible=false`/opacidad, sin reconstruir geometrías ni materiales), y T3 con nombres ligeros (cuota 8, datos 50m) rinde igual que el móvil emulado. Memoria JS ≈26–33 MB en las sesiones.

## 10. Limitaciones pendientes

- **Nubes en T3**: el perfil T3 no carga la textura de nubes; el interruptor no tiene efecto visual en ese perfil (limitación del perfil, preexistente).
- **Cuadrícula en T2/T3**: `quality.grid=false` en T2 y T3; el selector de intervalo se muestra, pero la cuadrícula solo se dibuja en T0/T1 (comportamiento preexistente, conservado).
- **Densidad de nombres**: con el globo alejado solo se muestran los países de rango alto (labelrank 2–5) y como máximo la cuota del perfil; girar o acercar muestra más. Es el comportamiento aprobado de la Misión 10.2, no un apagado.
- **Datos de países**: si la carga de `countries-50m.json` fallara, el globo seguiría sin nombres (mismo criterio de degradación de 10.2); en las auditorías cargó siempre (HTTP 200).
- **Perfiles T0–T3 sin calibrar**: los umbrales de `resolvePerfTier` siguen siendo provisionales (NO VERIFICADO en dispositivos reales); la medición de FPS es de esta máquina con SwiftShader.

## 11. Estado de Git

- HEAD sin cambios: `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`. Sin commits, sin push, sin despliegue.
- `git status --porcelain` tras la actualización: las mismas 18 entradas que antes (13 modificados preexistentes + `evidencia-atlas-visual.png`, `evidencia-geo-menu/`, `public/media/atlas/`, `src/app/pages/seccion3/atlas/`, `src/app/pages/seccion3/seccion3.spec.ts`, `src/app/shared/visibility/`). Los scripts temporales de auditoría y los perfiles de navegador se retiraron.

## 12. Confirmación de protección

- `/seccion1` intacta: MD5 `12adba2213abcb57030e8e6135ef5650` (antes y después).
- `/seccion2` intacta: MD5 `e2e0a189ad6477dfc46483fdec73ef7d` (antes y después).
- XLSX oficial intacto: MD5 `e9285de8dc6a99c273f944b9833925fb`.
- Sin cambios en catálogo de 50 destinos, manifiesto de clips, sistema audiovisual ni audio. Dependencias sin tocar (`package.json` no modificado en esta tarea).

## Criterio de aceptación

- [x] Menú desplegable compacto «Visualización geográfica».
- [x] Nubes, líneas y fronteras con controles independientes.
- [x] Nombres de países siempre activos, sin interruptor.
- [x] Los cuatro perfiles (T0–T3) respetan la regla; T3 verificado en navegador.
- [x] Los presets no rompen los estados.
- [x] Escritorio y móvil verificados en Chrome real.
- [x] Pruebas (148/148) y evidencias respaldan el resultado.

La actualización queda detenida aquí, a la espera de la revisión del propietario. No se ha iniciado otra fase.
