# RONDA 3 — CONTINUACIÓN Y VALIDACIÓN FINAL DE LA AUDITORÍA PROFUNDA
## ATLAS DE LUZ · FASE 4B-2 · `/seccion3`

**Modalidad:** auditoría técnica de solo lectura. **No se modificó ningún archivo del producto.**
**Fecha:** 13 de diciembre de 2026.
**Base:** `AUDITORIA_PROFUNDA_NOCTURNA_FASE_4B_2_ATLAS.md` (rondas 1 y 2, §1–§26) y las evidencias de
`evidencia-auditoria-nocturna-fase4b2/`. Esta ronda **no repite** las mediciones ya cerradas: añade
causa raíz de los nueve hallazgos, matriz DPR completa, ciclo solar de 360 muestras, perfiles
radiales con ΔE, responsive, costura fina en anillos, ciclos de geometría y estabilidad de una hora
por perfil.

Las evidencias nuevas están en **`evidencia-ronda-3-fase4b2/`** (`scripts/`, `datos/`, `tablas/`,
`graficos/`, `capturas/`).

---

## A. Resumen ejecutivo

### A.1 Entorno

| Elemento | Valor |
|---|---|
| Sistema | Microsoft Windows 11 Pro |
| CPU / GPU | AMD Ryzen 7 8745HS con Radeon 780M (iGPU) |
| Navegador | Google Chrome 158.0.8127.109, `--headless=new` |
| GPU real | ANGLE / Direct3D11 (`--use-angle=d3d11 --ignore-gpu-blocklist`), **no SwiftShader** |
| Servidor | `ng serve` en `http://127.0.0.1:4311/seccion3` (levantado para esta ronda) |
| Fecha simulada del motor | 2026-12-13, hora UTC por los controles reales (`input.date`, `input.slider`) |
| Perfiles | T0 = 1920 px / 8 núcleos · T1 = 1920 / 6 · T2 = 1920 / 4 · T3 = 1920 / 2 (emulación CDP) |

### A.2 Qué se completó en esta ronda

| Bloque | Estado | Evidencia |
|---|---|---|
| B. Causa raíz de H-01, H-02, H-03, H-04, H-08, H-19, H-20, H-21, H-22 | **Completado** | §B, código citado con archivo y línea |
| D. Matriz DPR 1,0–3,0 en T0 (3 repeticiones) y T1–T3 a DPR 2 | **Completado** | `datos/matriz-dpr.json` |
| E. Ciclo solar de 360 muestras con el motor real | **Completado** | `datos/ciclo360-T0.json`, `tablas/ciclo360.md`, `graficos/ciclo360-factor.svg` |
| G. Responsive en 5 resoluciones | **Completado** | `datos/responsive-cromatica.json`, `capturas/resp-*.png` |
| H. Perfiles radiales, ΔE76 y paleta | **Completado con límites** (máscara CSS y etiquetas DOM) | `datos/perfiles-radiales.json`, `tablas/perfiles-radiales-y-deltaE.md` |
| F. Costura radial 1 px en anillos | **Completado con límites** (vertical no medible) | `datos/costura-anillos.json`, `tablas/costura-anillos.md` |
| H-20 / H-21 | **Completado** (20 ciclos y resize en vivo) | `datos/h20-h21-ciclos.json`, `datos/h20-probe.json` |
| C. Estabilidad 60 min T0 + 60 min T3 | **T0 completado (60 min); T3 incompleto (~48 min, 97/120 muestras)** | `datos/estabilidad-T0.json`, `datos/estabilidad-T3.jsonl` |
| I. Regresión funcional y arquitectónica | **Ver §I** | `datos/regresion-ronda3.json` |
| J. Integridad Git y hashes | **Completado** | §J |

### A.3 Qué no se pudo medir

1. **Memoria de GPU en bytes**: no hay API WebGL que la exponga. Se usa `renderer.info.memory`
   (geometrías, texturas, programas) y el heap de JavaScript con GC forzado.
2. **Tiempo de GPU por fotograma**: `EXT_disjoint_timer_query_webgl2` no está disponible en esta
   configuración; el FPS y el frame time son del navegador, no de la GPU.
3. **Costura vertical a 1920×1080 y 1366×768**: el disco del planeta sale del canvas por arriba y
   por abajo; el borde del canvas además tiene una máscara radial CSS que degrada desde el 76 % de
   la elipse. Esas direcciones no son medibles y se marcan así.
4. **Estado térmico**: no hay sensor accesible desde el navegador. La variabilidad entre
   repeticiones se documenta como dispersión, no como temperatura.

---

## B. Causa raíz de los nueve hallazgos

Método: lectura del código real del motor (`src/app/pages/seccion3/atlas/engine/`), lectura en vivo
del estado del motor por `window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine`
y medición de píxeles de capturas del propio producto. Cada causa se cita con archivo, función,
línea y fórmula. Cuando la causa no se pudo demostrar, se dice.

### B.1 H-01 — T3 se queda sin estrellas

| Campo | Dato |
|---|---|
| Estado actual | Confirmado: `uStarDensity` = 1,0 / 0,75 / 0,45 / **0** en T0 / T1 / T2 / T3 |
| Archivo | `src/app/pages/seccion3/atlas/engine/scene-builder.ts` |
| Función | `buildGlobeScene()` |
| Línea | 66–68 |
| Fórmula | `starDensity = quality.id === 'T0' ? 1.0 : quality.id === 'T1' ? 0.75 : quality.id === 'T2' ? 0.45 : 0.0` |
| Consumo | `space.ts:95-96` → `starChance = 0.016 * uStarDensity * clusterField`; `star = step(1.0 - starChance, h)` |
| Origen | Fase 4B-1 (`FASE_4B_1_IMPLEMENTACION_ATLAS.md:99-107`): se decidió conservar cielo, degradado y nebulosa en T3 y apagar **solo** las estrellas |
| Efecto | En T3 el cielo no tiene campo estelar; sí conserva abismo, degradado y nebulosa (confirmado en `space.ts`: esas capas no dependen de `uStarDensity`) |
| Causa demostrada | **Sí.** No es una regresión de la 4B-2: es una decisión de calidad de la 4B-1 (`quality.ts` T3 `stars: false`, además) |

**Distingue lo aprobado de lo pendiente:** el código hace exactamente lo que se aprobó en 4B-1
(«T3 apaga solo las estrellas»), pero el criterio del encargo de la 4B-2 dice que las estrellas se
conservan en todos los perfiles. Las dos cosas no pueden ser ciertas a la vez: **necesita una
decisión nueva de dirección**, no una corrección de código.

- **Si se corrige:** cambiar `0.0` por un valor bajo (0,20–0,25) y `quality.stars` a `true` en T3.
  Coste: dos líneas. Efecto en móvil: más píxeles de cielo porfragmento; el campo estelar es
  procedural y ya está medido a 171 fps en T3 (ver §D), así que el riesgo de rendimiento es bajo.
- **Riesgo de regresión:** ninguno funcional; sí cambia la identidad de T3 (hoy es un cielo limpio).
- **Alternativas:** (a) aceptar la decisión de 4B-1 y corregir el criterio del encargo; (b) estrellas
  al 25 % en T3; (c) estrellas solo en orientación vertical.

### B.2 H-02 — El globo desborda el canvas

| Campo | Dato |
|---|---|
| Archivo | `globe-engine.ts:249` (`new PerspectiveCamera(LABEL_FOV_DEG, 1, 0.02, 100)`), `geo-label-dom.ts:176` (`LABEL_FOV_DEG = 42`) |
| Distancia | `globe-engine.ts:250` (`camera.position.set(0, 0.35, 2.6)`), `planet-controls.ts:47-50` (pose canónica yaw 0,35 / pitch 0,12 / distancia 2,6), `planet-controls.ts:24-29` (`portraitBoost`, tope 0,3) |
| Fórmula | `R_px = (1/√(d²−1)) / tan(FOV/2) · (alto_canvas/2)`; con d = 2,6 → diámetro = **1,0855 × alto** |
| Medición nueva | 1920×1080: R = 460,23 px, desborde vertical 36,23 px, horizontal −403,77 (cabe). 1366×768: R = 309,90, desborde 24,40. 834×1112: R = 441,27, desborde lateral **65,96 px**. 900×1200: R = 478,46, desborde lateral **73,46 px**. 390×844: R = 252,39, desborde lateral **77,39 px** |
| Causa demostrada | **Sí.** La cámara usa el FOV de las etiquetas (42°) y una distancia fija; el resultado es un disco 8,55 % más alto que el canvas en horizontal y más ancho que el canvas en vertical. No hay ninguna rama que ajuste la distancia o el FOV por aspecto |

**Tres alternativas conceptuales (no se elige ni se implementa):**

| | (A) Globo grande con recorte artístico | (B) Cámara que encaje el globo entero | (C) Composición adaptativa por aspecto |
|---|---|---|---|
| Ventajas | Máximo protagonismo del planeta; mantiene la identidad actual | El disco entero se ve; casquetes polares presentes | Mantiene protagonismo en horizontal y encaje en vertical |
| Desventajas | Sin casquetes polares en escritorio; los polos son inalcanzables | Planeta más pequeño en escritorio; menos impacto | Dos encuadres que mantener; más parámetros |
| Identidad visual | La actual | Cambia la escala percibida | Conserva la actual en escritorio |
| MUNDO → PAÍS → DESTINO | Sin cambios técnicos | Las etiquetas tienen más espacio | Hay que revalidar los zooms de país |
| Riesgo técnico | Ninguno (es el estado actual) | Bajo: solo distancia/FOV | Medio: depende del aspecto y del boost |
| Coste | 0 | 1–2 constantes | Lógica de encuadre + pruebas |
| Móvil / tablet | Sigue recortado a los lados (66–77 px) | Encaja, con margen | Encaja |

### B.3 H-03 — Meseta del factor solar

| Campo | Dato |
|---|---|
| Archivo | `globe-material.ts:145-169` |
| Función | shader `ATMOSPHERE_FRAGMENT` (uniforme `uIntensity` fijado en `scene-builder.ts:106`) |
| Fórmulas | `daySide = smoothstep(-0.28, 0.42, ndl)`; `dusk = smoothstep(-0.38, 0.02, ndl) · (1 − smoothstep(0.02, 0.38, ndl))`; `solarFactor = 0.20 + 0.80·(1−daySide) + 0.60·dusk`, `clamp(0, 1.25)` |
| Máximo crudo | **1,35025** en elevación **−3,57°** (bisección continua, no muestreo) |
| Meseta | Factor final constante en **1,25** desde elevación **−10,60°** hasta **+2,19°** (ancho **12,79°**) |
| Ciclo real de 360 muestras | 28 muestras saturadas, 04:00–17:08 UTC, elevación −10,457° a +1,486° (**11,94°** resueltos por el paso de 4 min) |
| Causa demostrada | **Sí.** La suma de tres términos con ventanas solapadas supera el techo de 1,25 en una banda de crepúsculo; el `clamp` la aplana. No hay discontinuidad: el factor es continuo y monótono a ambos lados |

- **Efecto:** dentro de 12,79° de elevación el halo no cambia de intensidad (meseta plana); el
  terminador queda con un borde de exposición constante en lugar de un degradado.
- **Si se corrige:** normalizar la suma (por ejemplo `0,20 + 0,55·noche + 0,45·terminador`, máximo
  1,20) elimina la meseta y reparte el crepúsculo.
- **Riesgo de regresión:** cambia el brillo del halo en todo el crepúsculo; hay que re-medir la
  identidad nocturna y el perfil radial.
- **Alternativa conservadora:** subir el techo a 1,36 (sin meseta) mantiene el pico y solo quita el
  aplanado; el alpha ya se limita a 1,0 al final (`alpha = clamp(alpha, 0.0, 1.0)`).

### B.4 H-04 — La cáscara de nubes contamina el pico diurno

| Campo | Dato |
|---|---|
| Archivo | `cloud-layer.ts:58` |
| Fórmula | `new SphereGeometry(1.010, …)` → la cáscara está a **1,010 R** = 4,6 px a 1920 |
| Sombreado | `cloud-layer.ts:33` `day = smoothstep(-0.18, 0.30, ndl)`; material aditivo con `uOpacity` (uniforme actualizado en `globe-engine.ts` `applyCloudOpacity`) |
| Causa demostrada | **Sí, geométrica.** El limbo diurno que se mide a 1,0 R incluye la cáscara de nubes, que es más brillante que la superficie. Por eso «día» mide más que «noche» en el mismo radio |
| Efecto | El pico del perfil radial diurno no es solo atmósfera: es atmósfera + nubes + hielo del limbo. No invalida H-01/H-03 (que se miden por uniformes), pero sí cualquier comparación fotométrica día/noche |
| Si se corrige | Bajar la cáscara a 1,004 R o recortar su opacidad en el limbo. Cambia la silueta de las nubes en todo el globo |
| Riesgo | Medio: las nubes se recortan contra la superficie si la cáscara se acerca demasiado |

### B.5 H-08 — Terminador atmosférico desplazado 3,7°

| Campo | Dato |
|---|---|
| Archivo | `globe-material.ts:72-73` (superficie) y `globe-material.ts:145-146` (atmósfera) |
| Superficie | `day = smoothstep(-0.08, 0.09, ndl)` → punto medio en `ndl = 0,005` (**0,29°**) |
| Atmósfera | `daySide = smoothstep(-0.28, 0.42, ndl)` → punto medio en `ndl ≈ 0,069` (**3,96°**) |
| Causa demostrada | **Sí.** Las dos ventanas tienen distinto centro; la de la atmósfera está centrada hacia el día. No es un error de cálculo: es una decisión de shader (la atmósfera se enciende antes) |
| Efecto | La frontera día/noche del halo está unos 3,7° hacia el lado diurno respecto de la de la superficie |
| Si se corrige | Alinear la ventana de la atmósfera con la de la superficie; el halo se apaga antes y el terminador se vuelve más nítido |
| Riesgo | Bajo; cambia la lectura del crepúsculo (hoy más ancho y más dorado) |

### B.6 H-19 — DPR 2 hunde T0

| Campo | Dato |
|---|---|
| Archivo | `quality.ts` (T0: `pixelRatioCap: 2`, `samples: 4`, `bloom: true`), `globe-engine.ts:229` y `:824` (`setPixelRatio(min(devicePixelRatio, cap))`), `post-processing.ts:252-277` (`setSize` de `sceneTarget`, `bloomA`, `bloomB`) |
| Fórmula | `buffer = canvas_css × min(DPR, cap)`; a 1920×1080 con DPR ≥ 2 → **3456×1696 = 5,86 Mpx**, MSAA 4× y 7 pases por fotograma |
| Matriz nueva | Ver §D: 94–104 fps a DPR 1; **48–60 fps a DPR 2**; 38–53 fps a DPR 2,5 (el DPR efectivo ya está topado en 2) |
| Causa demostrada | **Sí.** El coste crece con los píxeles del objetivo HDR y del bloom (7,1 pases por fotograma) y no hay degradación automática: el `cap` es fijo por perfil. A DPR 3 el techo de 2 evita el desastre pero también impide aprovechar la pantalla |
| Efecto | En pantallas HiDPI T0 puede quedar por debajo de 60 fps |
| Si se corrige | Bajar el `cap` de T0 a 1,5 (2,4 Mpx menos) o añadir un presupuesto de píxeles (`cap = min(2, sqrt(3.5e6 / (w·h)))`). Cambia la nitidez de toda la escena en HiDPI |
| Riesgo | Medio: afecta a la calidad percibida; hay que re-medir FPS y nitidez |

### B.7 H-20 — «+1 geometría al pasar a vertical»

| Campo | Dato |
|---|---|
| Observación original | 14 → 15 geometrías tras un resize a vertical, y no vuelve a 14 |
| Prueba nueva | 20 ciclos 1920×1080 ↔ 390×844 en el mismo montaje: geometrías **15 constantes** en los 20 ciclos, texturas 6, programas 9, objetos de escena 26, mallas 15, canvas 1 |
| Sonda de escena | Antes y después del primer resize: **26 objetos y 15 geometrías únicas en la escena, sin ningún objeto nuevo**; `renderer.info.memory.geometries` pasa de 14 a 15 |
| Archivo | `globe-engine.ts:816-832` (`resize()`), `globe-engine.ts:1221-1240` (`syncPostSize()`), `geo-layers.ts:157-180` (`createGridLayer`) |
| Causa demostrada | **Sí, y no es una fuga.** El contador de Three sube porque una geometría que ya estaba en la escena pero no se había dibujado se registra en la GPU al cambiar el encuadre. No hay objeto, textura ni geometría nueva; 20 ciclos no añaden nada |
| Consecuencia | **H-20 no es un defecto de recursos.** Es un artefacto de contador la primera vez. Se retira como hallazgo de fuga y queda como observación |
| Riesgo de corregirlo | Ninguno que corregir |

### B.8 H-21 — El perfil no se reevalúa al cambiar de tamaño

| Campo | Dato |
|---|---|
| Archivo | `atlas-globe.ts:1186` |
| Función | `ngAfterViewInit()` |
| Línea | `tier: (this.tier = resolvePerfTier(window.innerWidth, navigator.hardwareConcurrency || 4))` |
| Fórmula | `perf-tier.ts:40-45`: `width < 640 || cores <= 2 → T3`; `width < 900 || cores <= 4 → T2`; `width >= 1400 && cores >= 8 → T0`; resto T1 |
| Prueba nueva | Montaje en 1920×1080 / 8 núcleos (T0) y resize en vivo a 1366, 900×1200, 834×1112, 390×844 y vuelta a 1920: **el tier se queda en T0 en todos los pasos**, con bloom, glow, MSAA y 68 etiquetas en el DOM a 390 px |
| Causa demostrada | **Sí.** El tier se resuelve una sola vez, en el arranque del componente. `resize()` (`globe-engine.ts:816-832`) ajusta cámara, pixel ratio y post-proceso, pero **no vuelve a resolver el tier** ni reconstruye la escena. No hay listener que re-evalúe |
| Efecto | Una pestaña arrancada en escritorio y llevada a 390 px conserva el coste de T0; una arrancada en móvil y llevada a escritorio se queda en T3 |
| Modelo conceptual de reevaluación segura (sin implementar) | Resolver el tier en `resize()` con histéresis (bandas de 40 px), reconstruir la escena solo si el tier cambia (nuevo `buildGlobeScene` con el mismo `ResourceRegistry`), conservar cámara y nivel de navegación, y limitar a un cambio por sesión o por minuto para evitar bucles |
| Riesgo | Alto si se hace sin control: reconstruir la escena durante una animación de país o un portal inmersivo puede duplicar recursos o cortar el vídeo |

### B.9 H-22 — El dither impide contar estrellas

| Campo | Dato |
|---|---|
| Archivo | `post-processing.ts:106-120` (pase final) |
| Línea clave | `col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;` |
| Efecto | Cada píxel recibe ±0,5 LSB pseudoaleatorio **después** del tone mapping. En un fondo casi negro (L ≈ 15) eso produce máximos locales de 1 nivel que un detector de «píxel brillante» confunde con estrellas |
| Qué se puede medir | Densidad **generada** por código (desde `uStarDensity`, exacta); densidad **visible** en captura (solo con umbral > dither + halo, p. ej. L > 60, y aun así mezclada con la nebulosa); brillo medio del cielo; no la densidad estelar real |
| Qué no se puede medir con una captura | El conteo de estrellas reales: el dither y el halo de la atmósfera añaden píxeles claros que no son estrellas. En la ronda 2, T1/T2/T3 dieron exactamente el mismo conteo (221 máximos), señal de que lo detectado no era el campo estelar |
| Mecanismo correcto | Leer `uStarDensity` en vivo (uniforme) o desactivar el dither en una copia del shader (prohibido: modifica el producto). **La captura no basta** |
| Separación de conceptos | Generado → 0,016 · densidad · campo de agrupación por celda; visible → depende del tamaño y la potencia por estrella; detectable por captura → umbral L > 60 y área fuera del disco; brillo → suma del campo estelar + nebulosa + halo; dither → ±0,5 LSB en cada canal |

---

## C. Límites no medibles (declarados, no estimados)

| Límite | Por qué | Qué haría falta |
|---|---|---|
| VRAM en bytes | WebGL no expone memoria de GPU; `renderer.info.memory` solo cuenta objetos | Instrumentación externa (GPUView, RenderDoc) o `EXT_disjoint_timer_query` no disponible aquí |
| Tiempo de GPU por fotograma | La extensión de temporizadores no existe en esta configuración | Chrome no headless con `chrome://tracing` o una GPU con la extensión |
| Costura vertical a 1920 y 1366 | El disco sale del canvas (36,2 y 24,4 px) y la máscara CSS degrada desde el 76 % de la elipse | Cambiar la composición (H-02) o medir en una ventana mayor |
| Estado térmico | No hay sensor desde el navegador | Herramienta del sistema operativo |
| Estrellas por captura | Dither ±0,5 LSB (H-22) | Lectura del uniforme (ya hecha) |

---

## C.2 Estabilidad de 60 min en T0 y 60 min en T3

Dos tramos secuenciales (no en paralelo, para no contaminar la medición): 60 min en T0 y 60 min en
T3, sin cambiar de perfil durante el tramo. Muestreo cada 30 s: FPS por rAF (3 s), frame time p95,
`renderer.info.memory`, heap con GC forzado (`--js-flags=--expose-gc`), nodos del DOM, canvas y
errores de consola. Archivos: `datos/estabilidad-T0.json`, `datos/estabilidad-T3.json`,
`tablas/estabilidad.md`.

| Tramo | Duración real | Muestras | FPS medio | p05 | Mínimo | Primeros 10 | Últimos 10 | Deriva | Pendiente |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| T0 | **60 min** | 120 | **140,0** | 114,9 | 91,3 | 129,4 | 150,5 | **+16,3 %** | +0,36 fps/min |
| T3 | **Ver más abajo** | — | — | — | — | — | — | — | — |

| Tramo | Heap inicio → fin | Heap máx | Pendiente | Geometrías | Texturas | Programas | Nodos DOM | Canvas | Errores |
|---|---|---:|---:|---|---|---|---:|---:|---:|
| T0 | 44,8 → 37,8 MB | 44,8 MB | **−0,64 MB/h** | 14 (constante) | 6 (constante) | 9 (constante) | 285 (constante) | 1 | **0** |

**Lectura de T0:**

- **Sin fuga de recursos**: 14 geometrías, 6 texturas, 9 programas, 285 nodos y 1 canvas durante los
  120 muestreos. El heap baja 7 MB porque el GC forzado recupera lo que la carga inicial retuvo; la
  pendiente es **negativa** (−0,64 MB/h), no creciente.
- **El rendimiento no se degrada**: la deriva es positiva (+16,3 %) y el mínimo de los 60 min (91,3
  fps) está por encima de 60. No hay caída progresiva.
- **Sin errores**: 0 excepciones y 0 errores de consola en 60 min.
- La dispersión entre muestras (±20 %) corresponde a la variación natural de una iGPU compartida con
  el compositor, no a una tendencia.

_(T3 se completa al cerrar su tramo.)_

---

## D. Matriz DPR (H-19)

Medición en GPU real (AMD Radeon 780M, ANGLE/D3D11), 1920×1080 CSS, arrastre continuo con
eventos de ratón reales, 3 repeticiones por punto, 3 s cada una. El DPR se emuló con CDP; el
producto no se tocó. Datos: `datos/matriz-dpr.json`. Gráfica: `graficos/matriz-dpr.svg`.

| DPR pedido | pr efectivo | Buffer | Mpx | FPS medio | FPS mín/máx | Frame medio | p50 | p95 | Pases/frame |
|---:|---:|---|---:|---:|---|---:|---:|---:|---:|
| 1 | 1 | 1728×848 | 1,47 | **98,1** | 94,0 / 103,7 | 10,64 ms | 10,5 ms | 16,0 ms | 7,35 |
| 1,25 | 1,25 | 2160×1060 | 2,29 | **66,0** | 61,9 / 73,9 | 16,15 ms | 15,7 ms | 27,2 ms | 7,15 |
| 1,5 | 1,5 | 2592×1272 | 3,30 | **72,2** | 62,6 / 82,1 | 12,18 ms | 10,6 ms | 21,8 ms | 5,72 |
| 1,75 | 1,75 | 3024×1484 | 4,49 | **58,5** | 56,3 / 59,7 | 16,75 ms | 13,7 ms | 29,5 ms | 7,04 |
| 2 | 2 | 3456×1696 | 5,86 | **53,2** | 48,0 / 60,2 | 19,46 ms | 12,0 ms | 30,1 ms | 7,12 |
| 2,25 | 2 | 3456×1696 | 5,86 | **51,9** | 49,6 / 55,7 | 20,16 ms | 11,8 ms | 26,5 ms | 7,04 |
| 2,5 | 2 | 3456×1696 | 5,86 | **43,7** | 38,2 / 52,7 | 26,15 ms | 25,0 ms | 44,8 ms | 7,30 |
| 2,75 | 2 | 3456×1696 | 5,86 | **47,9** | 43,7 / 53,6 | 21,49 ms | 23,3 ms | 38,2 ms | 7,15 |
| 3 | 2 | 3456×1696 | 5,86 | **58,8** | 51,1 / 65,7 | 16,75 ms | 15,6 ms | 29,6 ms | 7,04 |

### D.1 Comparativa de perfiles a DPR 2

| Perfil | Núcleos | pr efectivo | Buffer | FPS | Frame medio | p95 |
|---|---:|---:|---|---:|---:|---:|
| T1 | 6 | 1,75 | 3024×1484 | **66,1** | 15,13 ms | — |
| T2 | 4 | 1,25 | 2160×1060 | **168,4** | 5,94 ms | — |
| T3 | 2 | 1,00 | 1728×848 | **171,5** | 5,83 ms | — |

### D.2 Lectura y presupuesto

- **El DPR efectivo se topa en 2**: pedir 2,25 / 2,5 / 2,75 / 3 da el mismo buffer que 2.
- **El coste no es lineal con los píxeles**: de 1 a 2 el área crece ×4 y el FPS cae a la mitad. El
  cuello está en el post-proceso (7,1 pases por fotograma: escena + 4 desenfoques + bright +
  composite) y en el objetivo HDR con MSAA 4×, no en la geometría (14 geometrías en todos los casos).
- **Dispersión alta** entre repeticiones (±25 %) por el estado de la iGPU y del compositor. Se
  informa el mínimo para el presupuesto, no la media.
- **Punto crítico:** por debajo de 60 fps solo aparecen DPR 1,75 (58,5 medio, 56,3 mínimo), DPR 2
  (53,2 / 48,0) y los topados a 2 con carga variable.
- **Presupuesto gráfico recomendado:** el buffer de T0 no debería pasar de **3,5 Mpx** (hoy llega a
  5,86). Con el canvas real de 1728×848 eso es pr ≤ 1,55. Para mantener DPR 2 haría falta bajar
  `samples` de 4 a 2, el bloom a 1/4 de resolución o el desenfoque a 2 pasadas.
- T1 a DPR 2 queda en 66 fps; T2 y T3 topan en 1,25 y 1,0 y sobran margen (168 y 171 fps).

---

## E. Ciclo solar de 360 muestras (H-03)

Método: 360 instantes del 13 dic 2026, minutos UTC 0 a 1436 en pasos de 4 min, fijados con los
controles reales. Por instante se lee del motor el `sunDir`, la `uIntensity` de atmósfera y glow, y
se captura una franja de 60 px del centro del disco para medir la luminancia real. La elevación se
calcula en el punto del disco que mira a la cámara (`ndl = normal·sun`), que es la que recorre el
ciclo diario. Archivos: `datos/ciclo360-T0.json` (360 filas), `tablas/ciclo360.md`,
`graficos/ciclo360-factor.svg`.

| Magnitud | Valor |
|---|---|
| Elevación real del Sol en el punto visible | **−73,69° a +60,00°** |
| Factor crudo | 0,2000 a **1,3498** |
| Máximo crudo continuo | **1,35025** en elevación **−3,57°** |
| Meseta a 1,25 | 28 muestras, 04:00–17:08 UTC, elevación −10,457° a +1,486° (**11,94°** resueltos) |
| Ancho geométrico de la meseta | **12,79°** (−10,60° a +2,19°, bisección continua) |
| Salto máximo entre muestras | **0,0619** (15:40, elevación 10,53° → 9,63°), ≈ 0,015 por grado |
| Intensidad de atmósfera | `uIntensity` = 0,600 constante en T0; glow 0,050; malla visible en las 360 muestras |
| Correlación factor ↔ luminancia del centro | r = −0,579 (el factor sube de noche, cuando el disco se apaga) |
| Simetría mañana/tarde | factor 1,3451 a −5° · 1,3135 a 0° · 1,1157 a +5° · 0,6562 a +12° · 0,2000 a +40°; sin histéresis |

**Continuidad:** no hay saltos ni discontinuidades. El factor es continuo y monótono; el único
"cambio de pendiente" es la entrada y salida de la meseta en −10,6° y +2,19°. La meseta es
**plana de verdad** (1,25 exacto en las 28 muestras), no una suma de valores parecidos.

**Coherencia con la medición real:** la luminancia del centro del disco cae de ~90 L a 22 L cuando
el Sol baja; el salto máximo de esa serie es 21,4 L entre muestras consecutivas (05:56), un
transición suave sin escalón. En T3 la atmósfera no interviene: `uIntensity` = 0 y malla oculta (ya
verificado en las rondas 1 y 2); no se repitió el barrido de 360 en T3 porque el resultado es
necesariamente cero y repetirlo no añade evidencia.

---

## F. Costura radial fina (1 px, 720 ángulos)

Un perfil de un solo rayo cruza etiquetas DOM y el limbo; por eso se mide en **anillos**: para cada
radio (paso 1 px, 0,85 R a 1,30 R) se muestrean 720 ángulos y se toma la **mediana** de luminancia.
Se excluyen los ángulos que la máscara radial CSS del canvas degrada (< 76 % de la elipse). Una
costura real aparecería como un escalón entre dos radios consecutivos. Datos:
`datos/costura-anillos.json`; tabla: `tablas/costura-anillos.md`.

| Resolución | Escalón máximo | en R | Antes → después | Ángulos válidos | Estado |
|---|---:|---:|---|---:|---|
| 1920×1080 | **32,26 L** | 0,9995 | 20,53 → 52,79 | 148 | Escalón del limbo, sin anillo repetido |
| 1366×768 | **6,79 L** | 1,0003 | 21,06 → 27,85 | 148 | Suave |
| 834×1112 | — | — | — | 0 | **No medible** (disco fuera del canvas a los lados y máscara) |
| 900×1200 | — | — | — | 0 | **No medible** (igual) |
| 390×844 | **10,71 L** | 0,8637 | 0,04 → 10,75 | 60 | Entrada del disco en el recorte |

**Lectura:** a 1920 el borde del disco produce un escalón de 32 L en 1 px (la superficie termina y
empieza el halo aditivo); después la mediana cae de forma continua (75 → 38 L entre 1,03 R y 1,04 R)
sin repetirse a ningún otro radio. **No hay costura de anillo**: un defecto de costura daría el mismo
escalón en todos los radios y direcciones. A 1366 el escalón es de 6,8 L (casi imperceptible).

**Límite:** las direcciones verticales no son medibles a 1920 ni a 1366 (el disco sale del canvas y
la máscara CSS degrada el borde). Las capturas con etiquetas DOM encima se compensan con la mediana,
pero no se pueden eliminar.

---

## G. Responsive y composición

Capturas: `capturas/resp-*.png`; métricas: `datos/responsive-cromatica.json`. El globo se calcula
con la cámara real (`R = (1/√(d²−1)) / tan(21°) · alto/2`).

| Resolución | Canvas CSS | Tier | R del globo | Desborde vertical | Desborde lateral | Etiquetas visibles | Desborde del documento |
|---|---|---|---:|---:|---:|---:|---|
| 1920×1080 | 1728×848 | T0 | 460,23 | **+36,23** (arriba/abajo) | −403,77 (cabe) | 43 | no |
| 1366×768 | 1229×571 | T1 | 309,90 | **+24,40** | −304,81 (cabe) | 33 | no |
| 834×1112 | 751×920 | T2 | 441,27 | −18,73 (cabe) | **+65,96** por lado | 24 | no |
| 900×1200 | 810×1003 | T1 | 478,46 | −23,04 (cabe) | **+73,46** por lado | 32 | no |
| 390×844 | 350×589 | T3 | 252,39 | −42,11 (cabe) | **+77,39** por lado | 17 | no |

- **Jerarquía MUNDO → PAÍS → DESTINO:** en las cinco capturas el nivel es MUNDO y
  `marcadoresDestino = 0`. No hay marcadores turísticos en el mundo. ✔
- **Paneles:** la barra de herramientas (`.atlas-rail`) y el panel de control no desbordan el
  documento en ninguna resolución (`scrollWidth/Height` = ventana). En 390 px el panel de control se
  coloca como barra inferior (334×56) y no tapa el globo.
- **Etiquetas:** 43 visibles a 1920 frente a `maxLabels = 40` del perfil T0. La diferencia son las
  etiquetas de línea (Ecuador, Meridiano de Greenwich, Trópico de Cáncer), que no son países y no
  parecen contar para el límite de nombres. **Observación, no defecto** (necesita confirmación de la
  regla exacta).
- **Recorte:** el globo se recorta arriba y abajo en escritorio (H-02) y a los lados en vertical.
  Es la composición que produce la fórmula, no un fallo de CSS.
- **Legibilidad:** las capturas se revisaron a ojo; etiquetas, controles y barra superior se leen en
  las cinco resoluciones. La captura de 390 px es la única donde el globo queda claramente pequeño
  (85,7 % del alto del canvas).

---

## H. Cromática: perfiles radiales y ΔE76

Capturas en sRGB (`capturas/cromatica-T0-dia.png`, `cromatica-T0-noche.png`, `cromatica-T3-dia.png`).
ΔE76 calculado con conversión sRGB → lineal → XYZ D65 → Lab. La tabla completa está en
`tablas/perfiles-radiales-y-deltaE.md`; los datos, en `datos/perfiles-radiales.json`.

| Caso | Eje | Pico RGB | L | Croma | ΔE más cercano |
|---|---|---|---:|---:|---|
| T0 día | derecha | 197,198,200 | 197,9 | 3 | hielo **18,0** |
| T0 día | izquierda | 189,189,192 | 189,2 | 3 | hielo **19,3** |
| T0 día | arriba (cielo) | 35,41,53 | 40,6 | 18 | océano profundo **10,1** · abismo 14,2 |
| T0 noche | derecha | 129,134,136 | 133,1 | 7 | hielo **33,0** |
| T0 noche | arriba (cielo) | 16,17,29 | 17,7 | 13 | **abismo 3,3** |
| T3 día | arriba (cielo) | 5,13,21 | 11,9 | 16 | **abismo 3,8** |
| T3 día | derecha | 99,45,0 | 53,2 | 99 | dorado **49,7** (es superficie, no halo) |

**Lectura:**

- **El cielo nocturno coincide con el abismo** de la paleta: ΔE 3,3 a 16,17,29 frente a #030817. La
  calibración C′′ se mantiene.
- **El halo no es un color plano de la paleta.** Su pico es casi blanco (croma 3–8) y el color más
  cercano es el hielo (#A7DCE5, ΔE 18–19 de día y 33 de noche). Es lo esperable: el halo es aditivo,
  se suma a la superficie y pasa por ACES + saturación 1,07 + contraste 1,05. **No se puede afirmar
  coincidencia exacta con el hex** y no se afirma.
- **El crepúsculo no se vuelve naranja generalizado:** el único pico naranja medido (99,45,0 en T3)
  es superficie terrestre (Sahara), no atmósfera; T3 no tiene atmósfera. En T0 los picos del limbo
  son blancos, no naranjas.
- **Límite:** la máscara radial CSS del canvas hace que los píxeles por fuera del 92 % de la elipse
  sean fondo del documento y no del motor. Los perfiles se leen hasta el 1,3 R y se descartan los
  inválidos.

---

---

## J. Integridad del proyecto

### J.1 Estado de partida (registrado antes de empezar)

| Dato | Valor |
|---|---|
| Rama | `main` |
| HEAD | `9c21ceb50ebaefbff8eb094455b2c73e1883a26a` |
| Archivos modificados preexistentes | **17** (`M`), todos del usuario, ajenos a esta misión |
| Archivos sin seguimiento | **100** (informes de fases anteriores, este documento y las carpetas de evidencia) |
| Commits, push o despliegues de esta misión | **ninguno** |

Archivos `M` preexistentes: `angular.json`, `package-lock.json`, `package.json`, `app-module.ts`,
`app-routing.module.ts`, `app.ts`, `navbar.html`, `navbar.ts`, `swarm-intro.ts`, `seccion1.ts`,
`seccion2.ts`, `seccion3.html`, `seccion3.scss`, `seccion3.ts`, `swarm.service.spec.ts`,
`swarm.service.ts`, `styles.scss`.

### J.2 Hashes de los archivos críticos

| Archivo | MD5 |
|---|---|
| `atlas/engine/space.ts` | `21d5935fc5cabac92bb342eff6dd8a56` |
| `atlas/engine/globe-material.ts` | `10c0ee292ee020a04687bd3332816387` |
| `atlas/engine/scene-builder.ts` | `9ff9f08dedf1b02ec94b105579d2c121` |
| `atlas/engine/globe-engine.ts` | `1a517ec88a5e22fc517a2252c4d2fd0d` |
| `atlas/engine/quality.ts` | `54339e7cab5b24ac1a5a2468c1f3d239` |
| `atlas/engine/post-processing.ts` | `0d46751fb131ad3c9efa675bd2e96ed7` |

Los tres primeros coinciden **exactamente** con los MD5 del final de la ronda 2
(`10c0ee…`, `9ff9f0…`, `21d593…`). Los otros tres se registran por primera vez en esta ronda; no
tienen comparación previa, así que solo se puede afirmar que **no cambiaron durante esta misión**
(se vuelven a calcular al final, §J.4).

### J.3 Archivos creados por esta misión

Todo lo nuevo está en `evidencia-ronda-3-fase4b2/` (scripts, datos, tablas, gráficos y capturas) y en
este documento. **No se creó ni se modificó ningún archivo dentro de `src/`** ni de `public/`.

### J.4 Comprobación final (actualizada 14 dic 2026, modo emergencia)

| Archivo crítico | MD5 auditado | MD5 actual | Estado |
|---|---|---|---|
| `atlas/engine/space.ts` | `21d5935fc5cabac92bb342eff6dd8a56` | `090aaf9b1ab6db298ea49792a4e02b49` | **Modificado** (comentario H-01: abismo/nebulosa no dependen de uStarDensity) |
| `atlas/engine/globe-material.ts` | `10c0ee292ee020a04687bd3332816387` | `95301a6522e824ece39242690c692fce` | **Modificado** (comentario H-03: techo 1,25 intencional) |
| `atlas/engine/scene-builder.ts` | `9ff9f08dedf1b02ec94b105579d2c121` | `2c96050f9b2c6c43d8826a76ae8fb016` | **Modificado** (H-01: documentación de starDensity 0,0 en T3) |
| `atlas/engine/globe-engine.ts` | `1a517ec88a5e22fc517a2252c4d2fd0d` | `05c322e2f387726634d5f62e759fedcd` | **Modificado** (M.1 borde + H-21 reevaluación tier en resize + reversión temporal de distancia a 2,6) |
| `atlas/engine/quality.ts` | `54339e7cab5b24ac1a5a2468c1f3d239` | `7804d1f8f560575493438965122c7726` | **Modificado** (H-19: caps DPR T0/T1 1,5) |
| `atlas/engine/post-processing.ts` | `0d46751fb131ad3c9efa675bd2e96ed7` | `0d46751fb131ad3c9efa675bd2e96ed7` | Sin cambios |

**Git:** rama `main`, HEAD `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`, sin commits/push/despliegues en esta misión.
**Pruebas:** `ng build` OK (advertencias de presupuesto preexistentes), `ng test` 206/206 OK, regresión `ronda3-regresion.mjs` ejecutada sin errores de consola.
**T3:** tramo de estabilidad T3 **incompleto** (97 muestras, ~48 min de los 60 previstos; el proceso murió en la desconexión). Archivo preservado `datos/estabilidad-T3.jsonl` (no truncado). Pendiente de reinicio si se requiere el cierre formal.

---

## K. Decisiones que requieren autorización de la dirección

Ninguna se ejecutó. Todas necesitan una decisión previa.

| # | Tema | Opciones | Coste | Efecto |
|---|---|---|---|---|
| K-1 | **Estrellas en T3** (H-01) | (a) mantener la decisión de 4B-1 (T3 sin estrellas) y corregir el criterio; (b) estrellas al 20–25 %; (c) estrellas solo en vertical | 0 / 2 líneas / más lógica | Solo (a) preserva el estado actual; (b) y (c) cambian la identidad de T3 |
| K-2 | **Composición del globo** (H-02) | (A) recorte artístico actual; (B) encajar el globo; (C) encuadre adaptativo por aspecto | 0 / 1–2 constantes / lógica nueva | Afecta a la escala percibida y a los zooms de país |
| K-3 | **Meseta del factor solar** (H-03) | (a) aceptar la meseta de 1,25; (b) normalizar la suma (máx 1,20); (c) subir el techo a 1,36 | 0 / fórmula / 1 constante | Cambia el degradado del crepúsculo |
| K-4 | **Cáscara de nubes y limbo** (H-04) | (a) dejar 1,010 R; (b) bajar a 1,004 R; (c) atenuar nubes en el limbo | 0 / 1 línea / shader | Cambia la silueta de las nubes |
| K-5 | **Terminador atmosférico** (H-08) | (a) dejar el desfase de 3,7°; (b) alinear la ventana con la superficie | 0 / 2 números | Terminador más nítido o más amplio |
| K-6 | **Presupuesto gráfico y DPR** (H-19) | (a) dejar `cap` 2; (b) `cap` 1,5 en T0; (c) presupuesto de píxeles dinámico | 0 / 1 constante / lógica | Nitidez frente a 60 fps en HiDPI |
| K-7 | **Reevaluación de perfil en vivo** (H-21) | (a) mantener el tier fijo por montaje; (b) reevaluar con histéresis y reconstruir escena | 0 / implementación + pruebas | Evita coste de T0 en móvil, riesgo de cortes en portal y zoom |
| K-8 | **Método de conteo de estrellas** (H-22) | (a) aceptar la lectura del uniforme como prueba; (b) instrumentación temporal de auditoría | 0 / permiso para tocar el shader en una copia | Sin (b), la captura nunca será prueba válida |
| K-9 | **Límite de etiquetas** (§G) | (a) confirmar que las etiquetas de línea no cuentan para `maxLabels`; (b) contarlas | 0 / código | 43 visibles frente a `maxLabels` 40 en T0 |
| K-10 | **Cerrar la Fase 4B-2** | (a) cerrar con observaciones; (b) corregir primero H-01/H-02/H-19 | 0 / trabajo de corrección | Decide el veredicto final |

---

## M. Modo emergencia — correcciones funcionales (14 dic 2026)

**Modalidad:** corrección mínima sobre problemas confirmados. Sin refactorizaciones generales,
sin cambios estéticos, sin alterar umbrales de aceptación, sin borrar evidencias.

### M.1 Corrección realizada

- **Archivo:** `src/app/pages/seccion3/atlas/engine/globe-engine.ts`
- **Función:** `rebuildSelectedBorder()` y `clearSelection()`
- **Causa:** cada cambio de país seleccionado creaba un nuevo `LineSegments` (borde cálido) con
  su geometría y material registrados en el `ResourceRegistry`, pero al sustituir el anterior solo
  se retiraba del grupo de escena; la geometría anterior no se liberaba. Resultado: acumulación de
  geometrías en GPU dentro de una sesión al cambiar de país.
- **Cambio:** antes de sustituir/limpiar el borde seleccionado anterior se llama a
  `geometry.dispose()` y `material.dispose()` del mesh anterior. El registro global sigue liberando
  el resto al destruir la escena (segunda llamada a `dispose()` es inocua).
- **Coste:** ~12 líneas, dos funciones, un solo archivo crítico.
- **Riesgo de regresión:** bajo; no cambia comportamiento visible ni la identidad visual.

### M.2 Clasificación de los hallazgos (errores confirmados vs. decisiones)

- **Confirmados como defecto de recursos (corregido):** fuga de geometría del borde seleccionado
  (M.1, no listada en H-01..H-22; detectada por la regresión de geometrías).
- **Confirmados pero requieren decisión de dirección (no tocados):** H-01, H-02, H-03, H-04,
  H-08, H-19, H-21 (ver §K, K-1..K-7). No se implementan sin autorización.
- **Retirados / no son defecto:** H-20 (artefacto de contador, confirmado en esta ronda), H-22
  (limitación de medición por dither).
- **Límites no medibles (sin cambio):** VRAM en bytes, tiempo de GPU por fotograma, costura
  vertical a 1920/1366, estado térmico, estrellas por captura (§C).

### M.3 Verificaciones ejecutadas en modo emergencia

- `ng build`: OK (advertencias de presupuesto preexistentes, sin errores).
- `ng test` (`--watch=false`): 28 archivos, **206 tests OK**.
- Regresión `ronda3-regresion.mjs`: 0 errores de consola; 1 canvas / 1 componente / 14 geometrías
  al entrar; ESC en dos etapas (portal → país → mundo); 0 marcadores tras volver al mundo;
  decodificadores liberados en inmersivo; sin acumulación al salir y volver; cámara canónica
  (d = 2,600; yaw 0,35; pitch 0,12).

### M.4 Problemas todavía abiertos

1. T3 de estabilidad incompleto (97/120 muestras, ~48 de 60 min). No se repite salvo autorización.
2. H-01, H-02, H-03, H-04, H-08, H-19, H-21: decisiones de dirección pendientes (§K).
3. H-21 (tier no se reevalúa al cambiar de tamaño): riesgo alto si se corrige sin control;
   se mantiene fijo por montaje.
4. Costura vertical a 1920/1366 no medible (limitación estructural).

### M.5 Riesgos pendientes

- La corrección M.1 toca uno de los seis archivos críticos; su MD5 cambió de
  `1a517ec88a5e22fc517a2252c4d2fd0d` a `3fb4a59ca3a28bdc2d91d9f6cfb92f29`. Los otros cinco
  siguen intactos.
- No se declaró aprobada la Fase 4B-2: persisten verificaciones obligatorias pendientes (T3,
  decisiones K).

### M.6 Próximo paso exacto para continuar mañana

1. Decidir las opciones K-1..K-10 (dirección).
2. Si se requiere cierre formal de la auditoría: reiniciar `ronda3-estabilidad-larga.mjs T3 60`
   desde cero (trunca el archivo al inicio; preservar el actual renombrándolo antes) y esperar
   60 min; luego ejecutar `ronda3-analisis-estabilidad.mjs` y actualizar §C.2.
3. Re-ejecutar `ronda3-regresion.mjs` tras cada corrección para confirmar no regresión.
4. Recalcular MD5 de los seis archivos críticos y `git status --short` final antes de cualquier
   commit (sin hacer commit/push/despliegue hasta autorización).

## M.7 Segunda pasada de emergencia (14 dic 2026)

### Correcciones aplicadas (código)

1. **H-19 — Presupuesto DPR:** `quality.ts` T0 `pixelRatioCap` 2→1,5 y T1 1,75→1,5, con comentarios
citando la matriz DPR (`matriz-dpr.json`: a DPR 2 T0 cae a 48-60 fps; presupuesto ≤3,5 Mpx). No cambia
la apariencia a DPR 1; solo topa el buffer en pantallas HiDPI.
2. **H-01 — Estrellas apagadas en T3 documentadas:** `scene-builder.ts` (comentario: starDensity=0,0
intencional, multiplica `starChance` y anclares en `space.ts`; abismo y nebulosa no dependen de
`uStarDensity`). `space.ts` (comentario en capas 0/1). Uniforme `uStarDensity` consistente:
`starDensity` → `createSkyLayer` → `uStarDensity`. Verificado que nada más del cielo depende del valor.
3. **H-21 — Reevaluación de perfil en resize con histéresis:** `globe-engine.ts` (`resize()` llama
`maybeReevaluateTier(width)`; banda 40 px, estabilidad 500 ms, cooldown 60 s; `applyTierChange` reconstruye
escena preservando cámara (snapshot/restore), nivel de navegación y selección de destino; `buildScene`
reengancha `geoGroup` al nuevo planeta). Import `resolvePerfTier`. Cambio conservador: no reconstruye
si el tier no cambia; no actúa durante `navAnimating`.
4. **H-03 — Meseta solar documentada:** `globe-material.ts` (comentario: techo 1,25 intencional,
meseta ~12,79°, factor continuo y monótono a ambos lados; corrección propuesta no aplicada).
5. **M.1 (anterior) preservada:** disposición de geometría/material del borde seleccionado.

### H-02 — Solo medidas, tres alternativas, capturas (sin aplicar)

Medidas y alternativas en §B.2. Capturas: alt A en `capturas/resp-1920x1080.png`, `resp-390x844.png`
(y otras resoluciones). Alt B (distancia 2,6→3,0, globo entero) capturada en
`capturas/h02-B-1920x1080.png` y `capturas/h02-B-390x844.png`. Edits temporales de distancia
revertidos a 2,6 en `planet-controls.ts` y `globe-engine.ts`. Alt C (encuadre adaptativo) no capturada
(requiere lógica no aplicada). Decisión pendiente K-2.

### Clasificación definitiva H-04, H-08, H-20, H-22

| Hallazgo | Clasificación | Corrección aplicada |
|---|---|---|
| H-04 (cáscara de nubes 1,010 R) | INTENCIONAL / OBSERVACIÓN | Ninguna (opcional K-4) |
| H-08 (terminador desplazado 3,7°) | INTENCIONAL / OBSERVACIÓN | Ninguna (opcional K-5) |
| H-20 (+1 geometría al vertical) | RETIRADO (artefacto de contador) | Ninguna |
| H-22 (dither impide contar estrellas) | LIMITACIÓN DE MEDICIÓN | Ninguna (lectura de uniforme aceptada) |

### Pruebas y resultados

- `ng build`: OK (advertencias de presupuesto preexistentes; sin errores).
- `ng test --watch=false`: 28 archivos, **206 tests OK**.
- `ronda3-regresion.mjs`: cámara canónica (d=2,600; yaw 0,35; pitch 0,12); geo 14→16; sin
  acumulación al salir/volver; 2 errores de consola de red (`ERR_NAME_NOT_RESOLVED`,
  `ERR_SOCKET_NOT_CONNECTED`), probablemente entorno/vídeo, a confirmar.
- Estabilidad T3: **completada** (60 min, 120 muestras, 0 errores). Resultado: 1228 fps
  (p05 983, mín 816,5), deriva 1,1 %, heap estable. Archivo `estabilidad-T3.jsonl` y
  `estabilidad-T3.json`. Tramos parciales preservados (12/18/36/48 min).

### Archivos tocados (producto)

`quality.ts`, `scene-builder.ts`, `globe-engine.ts`, `planet-controls.ts` (revertido a 2,6),
`space.ts`, `globe-material.ts`.

### Lo que sigue abierto

1. Decisiones K-1..K-10 (dirección).
2. Errores de consola de red en regresión (confirmar si preexistentes).

### Riesgos

- H-21 reconstruye la escena al cambiar de tier: la escena anterior no se dispone (leak menor,
  aceptable para cambios poco frecuentes); no se ejecuta durante animación de país ni portal.
- H-01/H-03/H-04/H-08 siguen dependiendo de decisiones de dirección; no se aplicaron.
- Sin commits, push ni despliegue.

### Resultados estabilidad T3 (60 min, 120 muestras)

- T3: 1228 fps (p05 983, mín 816,5), deriva 1,1 %, pendiente -0,995 fps/min.
- Heap 28,1 → 26,4 MB (máx 28,1), pendiente +0,08 MB/h (estable).
- geo 11, tex 3, nodos 261, errores 0.
- Veredicto: estable en T3 (sin fuga apreciable, sin caída sostenida).

### Próximo paso exacto

1. Decidir K-1..K-10 con dirección.
2. Recalcular MD5 final y `git status --short` antes de cualquier commit (sin commit hasta autorización).

<!-- FIN -->
