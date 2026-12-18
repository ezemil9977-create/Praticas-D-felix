# AUDITORÍA PROFUNDA NOCTURNA — FASE 4B-2
## Atlas de Luz · Validación atmosférica, rendimiento y estabilidad del motor

**Fecha:** 13 de diciembre de 2026
**Ruta auditada:** `/seccion3` (Atlas de Luz)
**Tipo:** auditoría de solo lectura. **No se modificó ningún archivo del producto.**
**Estado de la fase:** **LA FASE 4B-2 NO SE DECLARA CERRADA.** Este documento es una auditoría, no un cierre.
**Veredicto de esta auditoría:** **APROBADA CON OBSERVACIONES** (ver §19).

---

## 0. Tiempo efectivo y alcance real

| Concepto | Valor |
|---|---|
| Inicio del trabajo | 13/12/2026 05:07 UTC |
| Fin del trabajo | 13/12/2026 06:40 UTC (aprox.) |
| Tiempo efectivo | **≈ 1 h 35 min** de trabajo activo |
| Duración objetivo de la misión | 8 h |

**No se alcanzaron las 8 horas.** Motivo: el trabajo se ejecutó en un entorno con
límites de tiempo por respuesta y una reinicio del ejecutor a mitad de la sesión; no se
añadieron esperas artificiales ni tareas repetitivas para alargar el reloj. Se priorizó
la medición real sobre la cantidad de documentos. Lo que quedó sin hacer está en §18
con su causa.

**Bloques completados:** A, B, C, D, E, F (parcial), H (parcial), I, J (parcial), K, L, M, N, O.
**Bloques pendientes:** G (GPU real: bloqueado por el entorno), H (memoria GPU: sin acceso),
F (perfiles T1/T2 en tamaños no escritorio: no ejecutado), J (portal y vídeo preview con
atmósfera: no ejecutado).

---

## 1. Resumen ejecutivo

1. **El modelo atmosférico hace lo que dice el documento de implementación.** Se leyó
   `uIntensidad` del motor en vivo: T0 **0.600**, T1 **0.510**, T2 **0.270**, T3 **0** con la
   malla `atlas-atmosphere` con `visible = false`. La sonda confirma el escalado por perfil.
2. **El halo medido mide exactamente lo que la geometría predice.** Banda del rim de
   **2 a 16 px** (0.004R–0.035R) alrededor de un planeta de **R = 460,42 px**, con final
   seco a 16 px = `1.035R` (`ATMOSPHERE_SCALE`). El `glow` exterior ocupa de **16 a 36 px**
   y termina en 36,8 px = `1.08R` (`GLOW_SCALE`). La coincidencia es de ±1 px.
3. **El halo responde al Sol.** En T0, el exceso mediano sobre el cielo pasa de **+43 B**
   de noche a **+37 B** en el terminador y **+50 B** de día (la cifra de día incluye la
   cáscara de nubes a `1.010R`). El ciclo diario mide entre **49,8 B** (16:00 UTC) y
   **106,9 B** (22:00 UTC): variación de 2,1×.
4. **La fórmula `0.20 + 0.80·noche + 0.60·terminador` supera 1,0 y satura.** Su máximo
   real es **1,285** y está limitado por `clamp(…, 0, 1.25)`. La saturación cubre una
   banda de **12,72° de elevación** alrededor del terminador (H-03).
5. **T3 elimina el halo, pero también las estrellas.** `uStarDensity = 0` en T3 (leído en
   vivo). El criterio del encargo ("T3 conserva estrellas") **no se cumple**, y no es por
   la atmósfera: es el diseño previo de `quality.ts` + `scene-builder.ts` (H-01).
6. **El globo no cabe en el canvas.** Con la cámara real, el diámetro aparente es 920,8 px
   sobre un canvas de 848,3 px de alto: **36 px recortados arriba y abajo** en 1920×1080, y
   **65–77 px recortados a los lados** en 834×1112 y 390×844 (H-02).
7. **No hay GPU real.** Todo el rendimiento medido es SwiftShader. T0 y T1 dan ~2 fps a
   1920×1080 en CPU; T2 y T3 dan ~55 fps. **No es una medición de GPU** (H-05).
8. **Regresión técnica intacta:** `tsc` 0, `ng build` 0 (solo avisos preexistentes),
   `ng test` 206/206 en 28 archivos. Un canvas por montaje en las 83 capturas.
9. **Cero errores de consola** en todas las tandas de captura (metadato
   `consolaErrores: []`).
10. **No se tocó ningún archivo de producto.** Se demuestra con `git status` idéntico al
    inicial y con las fechas de modificación de los archivos del motor (00:44 y 23:00 del
    12/12, anteriores al inicio de la auditoría).

---

## 2. Estado inicial y contraste de los documentos base

Se leyeron:

- `FASE_4B_2_PROPUESTA_IMPLEMENTACION_ATMOSFERA_ATLAS.md`
- `FASE_4B_2_IMPLEMENTACION_ATMOSFERA_ATLAS.md`
- `AUDITORIA_CIERRE_FASE_4B_2_CALIBRACION_CIELO_ATLAS.md`
- `FASE_4B_2_CALIBRACION_FINAL_CIELO_ATLAS.md`
- `AUDITORIA_CIERRE_FASE_4B_1_ATLAS.md`, `REAUDITORIA_CIERRE_FASE_4B_1_ATLAS.md`,
  `AUDITORIA_CIERRE_FASE_3B_ATLAS.md`
- Evidencias `evidencia-fase4b-2-atmosfera/` (capturas, `capturar.mjs`, metadatos).

### 2.1 Afirmaciones de los documentos y resultado del contraste

| Afirmación del documento | Contraste en esta auditoría | Resultado |
|---|---|---|
| `uIntensidad` = 0.60 / 0.51 / 0.27 / 0 | Leída del motor en vivo por perfil | **Confirmado** (§5) |
| En T3 la malla se oculta | `atmosphereMesh.visible = false` en vivo | **Confirmado** |
| Un canvas por montaje | 83 capturas, `canvases = 1` siempre | **Confirmado** |
| Consola sin errores | `consolaErrores: []` en 6 tandas | **Confirmado** |
| `tsc` OK, build OK, 206/206 | Re-ejecutado | **Confirmado** |
| Cielo C′′: campo 53 B | Medido en capturas nuevas: **B = 51** a 1600,602 | **Confirmado** (±2 B) |
| Glow solo en T0/T1 | `glowMaterial = null` en T2 y T3 en vivo | **Confirmado** |
| "T3 conserva nebulosa, gradiente y estrellas" | Estrellas: `uStarDensity = 0` | **CONTRADICHO** (H-01) |
| "El halo nocturno es más visible" | Medición: noche +43 B, día +50 B (con nubes) | **Parcial**: la asimetría existe pero es menor de lo que sugiere el documento |
| `r90` 272/32-39 px | No re-medido (fuera del alcance de la fase atmosférica) | **No verificado aquí** |

### 2.2 Estado del repositorio al inicio y al final

`git status --porcelain` es **idéntico** antes y después. Los 17 archivos modificados
(`angular.json`, `package.json`, `src/app/app.ts`, `seccion3.ts`, etc.) ya estaban
modificados por el usuario antes de empezar. `src/app/pages/seccion3/atlas/` está
**untracked** por completo, así que `git diff` no puede demostrar que el motor no cambió;
se usa la fecha de modificación:

```
globe-material.ts   2026-12-13 00:44:46   (antes de las 05:07 de la auditoría)
scene-builder.ts    2026-12-13 00:44:54   (antes)
space.ts            2026-12-12 23:00:29   (antes)
quality.ts          2026-12-11 21:21:09   (antes)
post-processing.ts  2026-12-11 23:20:34   (antes)
```

Los MD5 de los 30 archivos de `engine/` se registran en `evidencia-…/datos/` para una
comparación futura.

---

## 3. Archivos inspeccionados

**Motor (`src/app/pages/seccion3/atlas/engine/`)**
`globe-material.ts`, `scene-builder.ts`, `space.ts`, `quality.ts`, `globe-engine.ts`,
`post-processing.ts`, `frame-loop.ts`, `sun-light.ts`, `cloud-layer.ts`,
`resource-registry.ts`, `geo-label-dom.ts` (parcial), `geo-labels.ts` (parcial).

**Núcleo y puente**
`core/perf-tier.ts`, `core/solar-engine.ts`, `core/geo.ts` (uso), `modes/time-controller.ts`,
`bridge/atlas-bridge.service.ts`, `atlas-globe.ts` (ciclo de vida y controles de tiempo).

**Documentos**: los de §2 y los informes de 3B / 4B-1.

---

## 4. BLOQUE A — Auditoría matemática del modelo solar

### 4.1 Qué representa cada variable (código real)

| Variable | Definición exacta en el código |
|---|---|
| Vector solar `uSunDir` | `sunDirectionForInstant(instant)` → `latLngToVec3(declinación, longitud subsolar, 1)`. Unitario. Ejes del globo: +Y norte, 0°→+Z, 90°E→+X. Se escribe en los 4 materiales en `sun-light.ts`. **No hay astronomía en el shader.** |
| Normal de superficie | `vWorldNormal = normalize(mat3(modelMatrix) * normal)`. Con relieve activo (`uRelief > 0`), la normal se perturba por la pendiente del mapa diurno. |
| `ndl` | `dot(normal, sun)`. Igual a `sin(elevación solar local)`. |
| Terminador de superficie | `day = smoothstep(-0.08, 0.09, ndl)`; `dusk = smoothstep(-0.15,-0.01,ndl)·(1-smoothstep(0,0.10,ndl))`. |
| Terminador atmosférico | `daySide = smoothstep(-0.28, 0.42, ndl)`; `dusk = smoothstep(-0.38,0.02,ndl)·(1-smoothstep(0.02,0.38,ndl))`. |
| Factor nocturno | `nightSide = 1 - daySide`. **No es independiente**: es el complemento del anterior. |
| Rim lighting | `rim = 1 - |dot(normalize(vNormal), normalize(vViewDir))|` (espacio de vista). `edge = 1 - smoothstep(0.72,1.0,rim)`; `halo = pow(rim, uPower) · edge`, `uPower = 6` (rim) / 4 (glow). |
| Glow | Misma función con `uPower = 4`, esfera `1.08R`, `uIntensidad = 0.05` (T0) / 0.0425 (T1). |
| Crepúsculo | Color: `A.gold · dusk · 0.40` + `A.oceanEnergy · dusk · 0.20`. |
| Crepúsculo trasero | `back = pow(max(dot(away, sun), 0), 5)` con `away = normalize(vWorldPos - cameraPosition)`. Dispersión hacia adelante: vale 1 cuando el Sol queda justo detrás del planeta. |
| Alpha | `alpha = halo · uIntensity · solarFactor · (1 + 0.25·back·dusk)`, `clamp(0,1)`. |
| Resultado | `gl_FragColor = vec4(col, alpha)` sobre `AdditiveBlending`, `BackSide`, `depthWrite: false`. |

### 4.2 Respuestas a las diez preguntas

1. **Rango del factor.** Crudo: **0,200 … 1,3502** (máximo en `ndl = −0,0622`, elevación **−3,57°**; corregido en la ronda 2 con un barrido de 2·10⁶ muestras — ver §23.1). Tras el `clamp`: **0,200 … 1,250**.
2. **¿Puede superar 1.0?** **Sí.** Supera 1,0 en toda la banda `ndl ∈ (-0,183, 0,038)`.
3. **¿Hay saturación o clamp?** **Sí, dos.** El `clamp(…, 0, 1.25)` actúa sobre el factor y el `clamp(0,1)` final sobre el alpha. La saturación del factor **sí se alcanza**: cubre **12,79° de elevación** (de −10,60° a +2,19°), 13 filas de 1° seguidas (meseta plana a 1,25; ver §23.1).
4. **Noche y terminador superpuestos.** `dusk > 0,5` en `ndl ∈ (-0,18, 0,20)` y `nightSide` vale ~0,6 en esa banda. **Se suman**, y de ahí el pico de 1,285. No son independientes: las tres variables (`daySide`, `nightSide`, `dusk`) son funciones de `ndl`.
5. **¿Transición continua?** **Sí.** Con paso de 1e-4 en `ndl`, el salto máximo del factor es **4,0e-4** (derivada ≈ 4 por unidad de `ndl`). Todos los tramos son `smoothstep`.
6. **¿Discontinuidades?** **Ninguna en el factor.** La única no-derivable es la esquina del `clamp` en `ndl ≈ -0,183` y `0,038` (cambio de pendiente, no salto).
7. **¿Depende del vector solar real?** **Sí.** `ndl` sale de `uSunDir`, que se escribe desde `sunDirectionForInstant` en cada `setSimTime`; el shader no tiene reloj ni astronomía propia.
8. **¿Mismo sistema de coordenadas?** **Sí.** Superficie y atmósfera usan `mat3(modelMatrix)·normal` y el mismo `uSunDir`. Diferencia menor: la superficie perturba la normal con relieve; la atmósfera no.
9. **¿Diferencias entre la iluminación del planeta y la de la atmósfera?** **Sí, dos, y son de criterio:**
   - **Desplazamiento del terminador:** la atmósfera alcanza el 50 % de "día" en `ndl ≈ 0,069`; la superficie lo alcanza en `ndl ≈ 0,005`. La frontera atmosférica está **~3,7° hacia el día** respecto a la del planeta.
   - **Anchura:** la banda de transición atmosférica es de `ndl ∈ (-0,28, 0,42)` (≈ 41°); la de superficie, de `(-0,08, 0,09)` (≈ 10°).
10. **¿Puede iluminarse el lado incorrecto?** **No se encontró ningún caso.** `daySide`, `dusk` y `back` usan el mismo Sol y la misma normal; no hay signos invertidos. El único efecto relacionado es el desplazamiento de 3,7° del punto 9: el halo empieza a "encenderse" un poco antes de que el planeta salga de la noche.

### 4.3 Tabla representativa (calculada con las fórmulas reales)

| Estado | ndl | elev. | Sup. day | Atm. daySide | Atm. dusk | Factor crudo | Factor | ¿Saturado? | alpha (back=1) |
|---|---:|---:|---:|---:|---:|---:|---:|:--:|---:|
| Noche profunda | −1,00 | −90° | 0,000 | 0,000 | 0,000 | 1,000 | 1,000 | no | 0,600 |
| Noche | −0,40 | −23,6° | 0,000 | 0,000 | 0,000 | 1,000 | 1,000 | no | 0,600 |
| Crepúsculo | −0,15 | −8,6° | 0,000 | 0,077 | 0,735 | 1,179 | 1,179 | no | 0,678 |
| Pico del sistema | −0,062 | −3,6° | 0,463 | 0,230 | 0,891 | **1,350** | **1,250** | **sí** | 0,797 |
| Terminador | 0,00 | 0° | 0,545 | 0,394 | 1,000 | 1,285 | **1,250** | **sí** | 0,797 |
| Cerca del terminador (día) | 0,10 | 5,7° | 0,989 | 0,643 | 0,729 | 1,150 | 1,150 | no | 0,710 |
| Día pleno | 1,00 | 90° | 1,000 | 1,000 | 0,000 | 0,200 | 0,200 | no | 0,120 |

(La cadena completa de alpha, con `uIntensidad = 0,6` de T0 y `halo = 1`, llega a un máximo
de **0,9974** en `ndl = -0,035` con `back = 1`: **el alpha nunca se recorta**.)

---

## 5. BLOQUE C — Comparación T0 / T1 / T2 / T3 con datos del motor

Valores leídos en vivo con la sonda (`datos/sonda-motor.json`), 1920×1080:

| Perfil | `uIntensidad` | Glow | Malla visible | `uStarDensity` | Geometrías | Texturas |
|---|---:|---:|---:|---:|---:|---:|
| T0 | 0,600 | 0,050 | sí | 1,00 | 14 | 6 |
| T1 | 0,510 | 0,0425 | sí | 0,75 | 14 | 6 |
| T2 | 0,270 | — (sin malla) | sí | 0,45 | 13 | 4 |
| T3 | **0,000** | — | **no** | **0,00** | 11 | 3 |

### 5.1 Efecto real en la imagen (medición, no lectura de código)

Exceso mediano de luminancia sobre el cielo en el borde, 180 rayos, 1920×1080:

| Perfil | Día | Terminador | Noche | FWHM (px) | Pico L (noche) |
|---|---:|---:|---:|---:|---:|
| T0 | **90,9** | **50,7** | **59,0** | 16,3 | 80 |
| T1 | 75,3 | 46,1 | 60,4 | 16,5 | 79 |
| T2 | 65,9 | 35,7 | 43,0 | 13,6 | 65 |
| T3 | 18,4 | 18,4 | 18,4 | 3,5 | 32 |

- **Monotonía correcta:** el efecto cae con la intensidad en los tres estados.
- **El valor de T3 (18,4 B, idéntico en los tres estados) es el cielo, no la atmósfera.**
  Es la prueba de que T3 deja de aportar contribución atmosférica: el residuo no cambia
  con el Sol porque solo es el degradado del cielo cerca del limbo.
- **Perfil radial por desplazamiento** (noche, T0 frente a T3): +36 B a 3 px, +43 B a 8 px,
  +46 B a 16 px, **caída a +22 B a 20 px** y cola de +10 B hasta 34 px. T3 se mantiene en
  ~7 B. El salto de 16→20 px marca el final de la cáscara atmosférica.
- **T3 y la conservación de elementos:** planeta, continentes, océanos, terminador, cielo,
  gradiente y nebulosa **permanecen** (B = 51 en el campo, igual que T0). **Las estrellas
  no**: `uStarDensity = 0`. Ver H-01.

---

## 6. BLOQUE B — Medición cuantitativa del halo

### 6.1 Protocolo reproducible

`scripts/measure.mjs` (sin dependencias, decodificador PNG propio en `scripts/png.mjs`):

1. **Centro y radio del planeta**: proyección real de la cámara del motor, leída en vivo
   (`datos/proyeccion-globo.json`). 1920×1080: centro (960, 623,83), **R = 460,42 px**,
   distancia 2,6, FOV 42°. Verificado a mano en la fila y = 622: el limbo derecho está en
   x = 1420 (960 + 460).
2. **180 rayos** (paso 2°) desde el centro. Perfil radial bilineal de 0,96R a 1,30R con
   paso 0,25 px. Se descartan los rayos que salen del canvas.
3. **Cielo local** por rayo: mediana de 1,24R–1,30R (anula viñeta y degradado).
4. Métricas: exceso sobre el cielo en desplazamientos fijos, pico exterior, posición del
   pico, FWHM, extensión al 10 % e integral.
5. Agregación robusta: **mediana y p90 sobre los rayos**. Las etiquetas de país (capas DOM)
   afectan a pocos rayos y quedan como valores atípicos.

### 6.2 Separación de contribuciones

| Contribución | Cómo se separa | Resultado |
|---|---|---|
| Cielo (gradiente + nebulosa) | Perfil T3 (sin atmósfera ni glow) | **+7 B** de 1 a 16 px, +2,8 B a 34 px |
| Bloom | Activo solo en T0/T1 (`quality.bloom`) | La diferencia T0−T2 mezcla bloom; no se puede aislar sin tocar el producto |
| Glow exterior | Banda 16–36 px, ausente en T2/T3 | **+8 a +10 B** sobre T3, termina en 36,8 px = 1,08R |
| Cáscara de nubes | Está a `1.010R` = 4,6 px | Contamina el pico diurno (H-04) |
| Etiquetas DOM | Mediana sobre 180 rayos | p90 = 176 B frente a mediana 51 B: quedan fuera |
| Máscara radial (`applyCanvasEdgeMask`) | Afecta a los bordes del canvas (a 26 % del centro) | No afecta a la medición del limbo a 460 px |

### 6.3 Perfil radial medido (T0 noche, mediana de rayos)

| Distancia al limbo | 1 px | 2 | 3 | 4 | 6 | 8 | 10 | 12 | 16 | 20 | 26 | 34 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Exceso T0 | −7,5 | +12,2 | +36,0 | +39,9 | +41,4 | +43,4 | +45,2 | +46,4 | **+45,6** | +22,1 | +10,1 | +10,6 |
| Exceso T3 | +7,1 | +7,2 | +7,1 | +6,7 | +6,9 | +7,1 | +6,6 | +6,5 | +5,5 | +5,3 | +5,1 | +2,8 |
| **Atmósfera (T0−T3)** | — | +5 | **+29** | +33 | +34 | +36 | +39 | +40 | **+40** | +17 | +5 | +8 |

- **Ancho del borde atmosférico:** 2 → 16 px = **14 px = 0,030R**. Coincide con
  `1.035 − 1.0 = 0.035R` (16,1 px) dentro de ±2 px.
- **Extensión radial del halo (glow incluido):** hasta 34–36 px = **0,075R–0,078R**
  (`GLOW_SCALE − 1 = 0.08R`).
- **Luminancia máxima en el borde:** L = 80 (T0 noche) frente a L = 32 (T3): **+150 %**.
- **Diferencia halo-cielo:** +43 B de mediana en el pico (T0 noche).
- **FWHM:** 16,3 px (0,035R) de día y de noche; 13,6 px en T2.
- **Croma del pico:** **frío**, con R < G < B. Derecha: `[70,87,93]` de noche, `[91,123,129]`
  de día; izquierda: `[45,51,62]`. **No se mide naranja en el halo** (ver §9).

### 6.4 Perfiles por dirección

En `tablas/tabla-direcciones.md`. Las direcciones verticales caen fuera del canvas a
1920×1080 (el planeta mide 920 px y el canvas 848 px de alto): **90 de 180 rayos son
válidos**, todos en la banda horizontal ±58°. Se documenta como límite del protocolo, no
como fallo del producto.

---

## 7. BLOQUE D — Ciclo solar completo

24 capturas horarias (00:00–23:00 UTC) y dos tramos finos cada 7 min (22:00–23:59 y
00:00–01:59), T0, 1920×1080. Serie completa en `tablas/tabla-ciclo-solar.md` y en
`graficos/halo-ciclo-solar.svg`.

| Hora UTC | 00 | 02 | 04 | 06 | 08 | 10 | 12 | 14 | 16 | 18 | 20 | 22 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Exceso mediano (B) | 105,6 | 57,4 | 56,1 | 57,2 | 64,4 | 100,9 | 85,1 | 51,1 | **49,8** | 50,5 | 64,2 | **106,9** |

- **Continuidad:** en los tramos de 7 minutos el cambio máximo es **14,5 B** (00:14→00:21)
  y el resto está por debajo de 10 B. **No hay saltos, parpadeos ni cambios de color
  bruscos.** Las pequeñas no monotonicidades (±5 B) están dentro del ruido del método.
- **Coherencia superficie/atmósfera:** el máximo de halo (22:00–00:00) coincide con el
  momento en que el Sol está detrás del planeta visible (máximo de `back`), que es
  exactamente cuando el terminador coincide con el limbo. El mínimo (16:00) es el mediodía
  local de la cara visible.
- **Cielo conservado:** B = 51 en el campo en todas las capturas del ciclo (no se midió
  variación del cielo con la hora; el cielo no depende del Sol en el código).

---

## 8. BLOQUE E — Integración cromática

| Comprobación | Resultado medido |
|---|---|
| La atmósfera no domina el planeta | El exceso máximo del halo (+46 B) es menor que la luminancia de la superficie diurna (L 114–200). |
| El halo no parece una línea artificial | `edge = 1 − smoothstep(0.72, 1.0, rim)` deja el alpha a 0 en el borde geométrico: el perfil cae de +40 a 0 en ~4 px, sin escalón. |
| Sin circunferencia uniforme y brillante | La asimetría día/noche es real: +36 B (noche) frente a +50 B (día con nubes), y varía 2,1× a lo largo del día. |
| El crepúsculo dorado no se vuelve naranja saturado | El pico del halo es **frío** (`[70,87,93]`, `[91,123,129]`). El arco dorado que se ve de noche está **dentro** del disco, a ~0,83R: es el término de superficie `vec3(1.0,0.46,0.18)·dusk·0.10`, no el halo. |
| La noche conserva profundidad | Base del cielo B = 51; el halo nocturno añade +43 B solo en la banda de 2–16 px. |
| El océano no pierde identidad | No se tocó el material de superficie; el océano conserva `oceanEnergy` y el specular dorado. |
| No vuelve el campo azul excesivo corregido en C′′ | Campo B = **51** a (1600, 602) en los 4 perfiles y los 2 estados: idéntico a la calibración C′′ (50–53). |

**Limitación:** la comparación "con y sin atmósfera" se hace contra T3, que además cambia
nubes, estrellas, relieve y segmentos. No se puede aislar la atmósfera sola sin tocar el
producto, y no se hizo.

---

## 9. BLOQUE F — Responsive y composición

Geometría real medida con la cámara del motor (`datos/proyeccion-globo.json`):

| Tamaño | Perfil | Canvas | Distancia cámara | R planeta | Diámetro/alto | Recorte |
|---|---|---:|---:|---:|---:|---|
| 1920×1080 | T0 | 1728×848 | 2,60 | 460,4 px | **1,09** | **36 px arriba y abajo** |
| 1366×768 | T1 | 1229×571 | 2,60 | 309,6 px | **1,09** | **25 px arriba y abajo** |
| 834×1112 | T2 | 751×920 | **2,89** | 441,3 px | 0,96 | **65 px a cada lado** |
| 390×844 | T3 | 350×589 | **3,20** | 252,3 px | 0,86 | **77 px a cada lado** |

- **Composición:** en escritorio el globo desborda el canvas por arriba y por abajo; en
  vertical lo desborda por los lados. La máscara radial del canvas funde esos bordes, de
  modo que el recorte **no se ve como un corte duro**, pero el planeta pierde casquete
  polar en escritorio y limbo lateral en móvil (H-02).
- **El perfil depende del ancho**: a 390 px el motor usa **T3 y no hay halo atmosférico**.
  En móvil, por tanto, la atmósfera no existe (por diseño del perfil, no por la 4B-2).
- **Grosor del halo como proporción del radio:** 16,3/460,4 = **3,5 %**; 11/309,6 = **3,6 %**;
  constante, como corresponde a un factor de escala fijo (`1.035`).
- **Resize:** 4 cambios de tamaño seguidos mantienen `canvases = 1` y el buffer igual al
  rectángulo CSS (`datos/capturas-recursos.json`).
- **Costuras:** cerrada en la ronda 2 (§23.3). El halo no corta contra el cielo: su caída
  máxima es de **−30,5 B en un solo píxel** a 19 px del limbo (1,041R) a 1920 y **−31,5 B**
  a 14 px a 1366, sobre un gradiente local de 1,3–4,6 B/px. El escalón de la izquierda
  (−18,9 / −19,4 B a 22 px) aparece **igual en T3**, donde no hay atmósfera: pertenece al
  fondo de la página, no al halo.
- **Resize en vivo (ronda 2):** 7 cambios seguidos (1920 → 1366 → 900×1200 → 390 → 1920 →
  390 → 1920) devuelven **siempre el mismo centro y radio** (desvío 0,00 px; R = 462,59 px
  y distancia 2,60 al volver). El aumento de portrait sigue la fórmula del código al
  milímetro: boost 0,157 a aspecto 0,804 y 0,300 a 0,590 (`clamp(0.8·(1−aspecto), 0, 0.3)`).
- **Composición declarada por el código:** `distancia = 2,6 + clamp(0,8·(1−aspecto), 0, 0,3)`
  con FOV 42° y radio 1. Eso da, por geometría, un **diámetro = 1,085 × alto del canvas** en
  horizontal y **0,957–0,968 × alto** en vertical (tabla exacta en
  `tablas/tabla-composicion-exacta.md`). El recorte vertical de 1920/1366 **no es un error
  de encuadre: es la composición que la propia fórmula produce**.

---

## 10. BLOQUE G — Rendimiento medido en GPU real (actualizado, ronda 2)

**GPU REAL DISPONIBLE — MEDIDO.** La ronda 1 se quedó en SwiftShader porque se lanzaba
headless sin flags de ANGLE. Con `--headless=new --use-angle=d3d11 --ignore-gpu-blocklist`
(Chrome 158.0.8127.109) el contexto **sí** es de GPU real:

```
vendor   Google Inc. (AMD)
renderer ANGLE (AMD, AMD Radeon 780M Graphics (0x00001900) Direct3D11 vs_5_0 ps_5_0, D3D11)
version  WebGL 2.0 (OpenGL ES 3.0 Chromium) · maxTexture 16384 · EXT_disjoint_timer_query_webgl2: sí
```

Protocolo: ventana headless 1920×1080, `deviceScaleFactor 1`, `Emulation.setHardwareConcurrencyOverride`
(8/6/4/2 núcleos) para resolver T0/T1/T2/T3 con el mismo ancho; arrastre continuo
(60 eventos/s) durante 6 s para forzar repintado; `requestAnimationFrame` con
`--disable-gpu-vsync --disable-frame-rate-limit` (sin tope de 60 Hz). Datos:
`datos/fps-gpu-real.json`; script: `scripts/fps-gpu-real.mjs`.

| Perfil | Núcleos | FPS medio | Frame time medio | p95 | FPS mín. observado | Pases por fotograma |
|---|---:|---:|---:|---:|---:|---:|
| T0 | 8 | **94,0** | **10,64 ms** | 18,9 ms | 30,0 | 7,22 |
| T1 | 6 | **102,2** | **9,78 ms** | 15,5 ms | 36,9 | 7,27 |
| T2 | 4 | **176,1** | **5,68 ms** | 8,7 ms | 82,0 | 2,01 |
| T3 | 2 | **204,5** | **4,89 ms** | 7,6 ms | 84,7 | 2,00 |

Casos extra, mismo equipo:

| Caso | FPS | Frame time | Nota |
|---|---:|---:|---|
| T0 en noche (sin Sol) | 103,0 | 9,7 ms | el coste es de post-proceso, no de la iluminación |
| T0 con `devicePixelRatio = 2` (buffer 3456×1696) | **38,5** | **25,9 ms** | **único caso por debajo de 60 fps** |

Lectura:

- **En GPU real el motor va sobrado**: T0 sostiene 94 fps de media con 7,2 pases por
  fotograma (bloom + glow + MSAA). Al tope de pantalla (60 Hz) el margen es de 1,56×.
- **El salto T1→T2 no es de la atmósfera**: coincide con apagar bloom, glow y MSAA
  (7,27 → 2,01 pases por fotograma). T0/T1 cuestan casi lo mismo entre sí (94 vs 102 fps),
  lo que confirma que el coste dominante es el post-proceso compartido, no el halo.
- **`renderer.info.render.frame` no mide fps**: cuenta pases de render. En ronda 1 se
  interpretó como fps (419 en T0 ≈ 7,2 × 58). Aquí se corrige con rAF.
- **Riesgo real de composición:** con pantalla HiDPI (`DPR 2`, buffer 3456×1696) T0 cae a
  **38,5 fps**. No es la atmósfera: es el coste de post-proceso a 5,9 Mpx. Queda como
  observación de rendimiento (H-19).

**Referencia CPU (ronda 1, SwiftShader) — se conserva solo como contraste:**

| Perfil | Frames en 2,5 s | Frame time medio | p95 | Mín. | Máx. |
|---|---:|---:|---:|---:|---:|
| T0 | 7 | **488,9 ms** (~2,0 fps) | 500 ms | 483 ms | 500 ms |
| T1 | 7 | 458,3 ms (~2,2 fps) | 466,7 ms | 449,9 ms | 466,7 ms |
| T2 | 143 | **17,6 ms** (~56,8 fps) | 16,7 ms | 16,5 ms | 116,6 ms |
| T3 | 135 | 18,5 ms (~54,1 fps) | 16,8 ms | 16,6 ms | 83,4 ms |

Lectura: en CPU, el coste se concentra en lo que solo existe en T0/T1 (bloom a media
resolución, MSAA 4× en el objetivo HDR, glow exterior y 160×100/128×80 segmentos). **No se
puede atribuir ese coste a la atmósfera** con esta evidencia: la malla del rim es de
64×40 y su sombreado es barato; el salto T1→T2 (458 → 17,6 ms) coincide con apagar bloom,
MSAA y glow.

El coste atribuible al halo sigue sin aislarse: T3 apaga también nubes, glow, bloom y
MSAA. La estimación por diferencia T1−T2 mezcla todo el post-proceso.

---

## 10-bis. BLOQUE H — Memoria y recursos (cerrado en ronda 2)

Protocolo: 10 ciclos completos de montaje/desmontaje (`/seccion3` → `/seccion1` →
`/seccion3`), `--js-flags=--expose-gc` y `window.gc()` antes de cada lectura, GPU real.
Script `scripts/memoria-ciclos.mjs`; datos `datos/memoria-ciclos.json`.

| Prueba | Resultado | Veredicto |
|---|---|---|
| 10 ciclos montar/desmontar | `renderer.info.memory` **geometrías 14, texturas 6 en los 10 ciclos** | sin crecimiento |
| Canvas | `canvases = 1` y `atlas-canvas = 1` en los 10 ciclos | sin fugas de contexto |
| Nodos DOM | **285, constante** en los 10 ciclos | sin crecimiento |
| Heap JS con GC forzado | 64,5 → 84,1 → 103,6 → 110,7 → 120,4 → 120,5 → 112,1 → 104,9 → 80,1 → **58,8 MB** | **sube y baja: no es fuga**, es basura pendiente de recolección |
| Programas GL | T0 = 9 · T3 = 5 | coherencia de perfil |
| Remontaje T0→T3→T0 | geometrías 14 → 11 → 14; texturas 6 → 3 → 6 | se liberan y se recrean |
| Resize 1920→1366→900×1200→390→1920 | geometrías 14 → 14 → **15** → 15 → 15 | **+1 geometría al pasar a vertical; no vuelve a 14** (H-20) |
| Pestaña oculta | `document.visibilityState` sustituido en memoria + `visibilitychange` → `engine.active = false` y **0 pases de render en 1500 ms** | la pausa funciona |
| Pestaña visible de nuevo | `active = true` y **315 pases en 1512 ms** (208 fps) | la reanudación funciona |

`Emulation.setPageVisibilityOverride` sigue sin existir en Chrome 158, pero la sustitución
en memoria del getter es equivalente para el producto: el servicio lee
`document.visibilityState` dentro del manejador de `visibilitychange`, que es exactamente lo
que se disparó. **H-11 queda cerrada.**

Sigue sin medirse **memoria de GPU** (no hay API de bytes en WebGL): se miden objetos
(geometrías, texturas, programas), no megabytes de VRAM.

---

## 11. BLOQUE H — Memoria y recursos (ronda 1, superado por §10-bis)

> Esta sección es la de la primera ronda. La ronda 2 la cierra con 10 ciclos, GC forzado y
> visibilidad real: ver **§10-bis**.

Lo que **sí** se midió:

| Prueba | Resultado |
|---|---|
| 5 ciclos montar/desmontar `/seccion3` (ida y vuelta a `/seccion1`) | `canvases = 1` y `atlasCanvases = 1` en los 5 ciclos |
| Nodos DOM del documento | **285, constante** en los 5 ciclos (sin crecimiento) |
| `performance.memory.usedJSHeapSize` | 75 → 174 → 115 → 157 → **262 MB**: sube, pero sin control de GC no se puede concluir fuga |
| `renderer.info.memory` | Geometrías 14/14/13/11 y texturas 6/6/4/3 para T0/T1/T2/T3 (coherente con el perfil) |
| Cambio T0→T3 y T3→T0 | **No existe en caliente**: el perfil se resuelve una sola vez al montar (`resolvePerfTier` en `ngAfterViewInit`). Para cambiar de perfil hay que remontar. |
| Resize (4 cambios) | Sin canvas nuevos; buffer ajustado al rectángulo |
| Pestaña oculta / visible | **No ejecutado**: `Emulation.setPageVisibilityOverride` no existe en este Chrome. Se revisó el código (`visibility` → `bridge.setActive` → `engine.setActive`), pero no se probó en vivo. |

**No se pudo medir memoria de GPU** (sin `WEBGL_debug_*` de memoria ni GPU real en esa
ronda). Esto era una **limitación de herramienta**, no una prueba superada; en la ronda 2 se
midió con GPU real (§10-bis).

---

## 12. BLOQUE I — Arquitectura del motor

| Requisito | Comprobación | Resultado |
|---|---|---|
| Un único `simTime` | `AtlasBridgeService.simTimeMs` + `TimeController` | **Cumple** |
| Un único ticker GSAP en el shell | `gsap.ticker.add` en `frame-loop.ts` y `time-controller.ts` (dos suscriptores, **un solo ticker**) | **Cumple** |
| Un único renderer por montaje | Un `new WebGLRenderer` en `globe-engine.ts:213`; `canvases = 1` medido | **Cumple** |
| Un único render loop | `addFrameTask(tick)`; sin `setAnimationLoop` ni RAF propio en el motor | **Cumple** |
| Three.js solo en `atlas/engine/` | 12 archivos importan `three`; todos en `atlas/engine/` | **Cumple** |
| Angular solo por `AtlasBridgeService` | `atlas-globe.ts` usa `bridge.*`; no importa `three` | **Cumple** |

**Observaciones (no desviaciones de la 4B-2):**
- Existe un `requestAnimationFrame` propio en `app.ts` (aro de la barra) y otro en el
  arranque de `seccion1/2/3` (una sola vez, para diferir el montaje). No son bucles de
  render del Atlas.
- `resolvePerfTier` usa solo ancho y núcleos; sigue siendo **no calibrado** (declarado
  como tal en el código).

---

## 13. BLOQUE J — Regresión funcional (con la atmósfera activa)

> Ronda 1, con SwiftShader. La ronda 2 repite la prueba **en T3 con GPU real** y la cierra
> completa (doble clic, vídeo preview, destino, portal, ESC, cámara canónica): ver **§23.4**.

| Prueba | Día (12:00 UTC) | Noche (01:00 UTC) |
|---|---|---|
| Clic en Brasil (−10, −55) | `found = "Brasil"` | `found = "Brasil"` |
| Clic en Egipto (27, 30) | `found = "Egipto"` | `found = "Egipto"` |
| Clic en India (22, 79) | `found = "India"` | `found = "India"` |
| Canvas tras la selección | 1 | 1 |
| Errores de consola | 0 | 0 |

La selección **no depende del estado solar ni de la atmósfera**: mismo resultado con el
lado diurno y el nocturno.

- **Doble clic → PAÍS:** con eventos sintéticos, **funciona en T3** (`navLevel = "country"`,
  `navCountry = {Brasil, BRA}`). **En T0 no se reprodujo**: el motor registró el doble clic
  (`navLastDblCountry = "Brasil"`) pero el nivel siguió en `world`. T0 corre a ~2 fps en
  SwiftShader; la hipótesis más probable es el momento de la animación (`navAnimating`),
  no la atmósfera. **Requiere confirmación en GPU real** (H-06).
- **ESC desde nivel país:** probado en T3 → vuelve a `world` con `navCountry = null`.
- **Marcadores y ventanas de vídeo:** no se abrieron ventanas; `videoDiagnostics` no se
  probó en país. **Pendiente.**
- **Portal e inmersión:** no ejecutados en esta auditoría. **Pendiente.**

---

## 14. BLOQUE K — Regresión técnica

| Comprobación | Comando | Código de salida | Resultado |
|---|---|---:|---|
| TypeScript | `npx tsc --noEmit` | **0** | Sin errores |
| Build | `npx ng build` | **0** | Correcto. Avisos preexistentes: `atlas-globe.ts` SCSS 7,63 kB / 4 kB; `suncalc` CommonJS |
| Tests | `npx ng test --watch=false` | **0** | **206/206** en 28 archivos (7,32 s) |
| Canvas por montaje | 83 capturas | — | `canvases = 1`, `atlasCanvases = 1` |
| Consola | 6 tandas | — | 0 errores |
| Errores WebGL / shader | Log de consola | — | Ninguno |

No se ocultó ningún error ni se excluyó ninguna prueba.

---

## 15. BLOQUE L — Protección del repositorio

- `git status --porcelain`: **idéntico antes y después** (17 archivos ya modificados por el
  usuario + untracked preexistentes + esta carpeta nueva).
- **No se hizo** commit, push ni despliegue.
- **No se modificó** ningún archivo del producto: `globe-material.ts` y `scene-builder.ts`
  conservan su fecha del 13/12 a las 00:44; `space.ts`, `quality.ts` y `post-processing.ts`
  son del 11–12/12.
- **Scripts temporales:** todos viven dentro de `evidencia-auditoria-nocturna-fase4b2/scripts/`
  (documentación reproducible). No queda nada en la raíz del proyecto ni en `src/`.
- **Servidores:** el `ng serve` de la auditoría se detuvo al terminar; solo queda el que ya
  estaba en el puerto 50210 antes de empezar.
- **Perfiles de Chrome temporales:** en la carpeta temporal del sistema (`tmpdir`), no en el
  proyecto.

---

## 16. BLOQUE M — Matriz de hallazgos

Severidad: **CRÍTICO / ALTO / MEDIO / BAJO / INFORMATIVO**.
Tipo: **E** = error demostrado · **R** = riesgo potencial · **O** = observación visual ·
**L** = limitación de herramienta · **P** = prueba no ejecutada.

| ID | Área | Hallazgo | Sev. | Tipo | Evidencia | Estado |
|---|---|---|---|---|---|---|
| H-01 | Perfiles / T3 | **Solo T3 pierde las estrellas:** `uStarDensity` = 1 / 0,75 / 0,45 / **0** en T0/T1/T2/T3 (lectura en vivo, ronda 2). El criterio del encargo ("T3 conserva estrellas") no se cumple. No lo causa la 4B-2. | **MEDIO** | E | `datos/sonda-motor.json`; `scene-builder.ts` (starDensity T3 = 0); `quality.ts` (`stars: false`) | **Cerrado (confirmado)** |
| H-02 | Composición | **El globo desborda el canvas, y la fórmula del código lo compone así:** 36,6 px arriba/abajo a 1920 y 24,3 px a 1366 (diámetro = 1,086 × alto); 71,5–108,7 px a cada lado en vertical (834: 71,5; 900×1200: 106,2; 390: 108,7). La distancia declarada (2,6 + boost) reproduce el diámetro al milímetro. | **MEDIO** | E | `datos/proyeccion-globo.json`; `datos/costura-resize.json`; `tablas/tabla-composicion-exacta.md` | **Cerrado (cuantificado)** |
| H-03 | Matemática | **El factor solar satura en 1,25** durante **12,79°** de elevación (de −10,60° a +2,19°), no 12,72°; el máximo crudo real es **1,3502** en elevación −3,57° (no 1,285). 13 filas de 1° con el mismo valor. | **BAJO** | E | `datos/h03-meseta-saturada.json`; `tablas/h03-meseta-saturada.md` | **Cerrado (corregido)** |
| H-04 | Medición / nubes | La cáscara de nubes está a `1.010R` (4,6 px): **contamina el pico diurno** del halo y hace que "día" mida más que "noche". | **BAJO** | E | `cloud-layer.ts` (SphereGeometry 1.010); perfil de día | Documentado |
| H-05 | Rendimiento | **Medido en GPU real** (AMD 780M, D3D11): T0 94,0 fps / 10,64 ms · T1 102,2 / 9,78 · T2 176,1 / 5,68 · T3 204,5 / 4,89. Sin vsync. El único caso bajo 60 fps es **T0 con DPR 2** (38,5 fps). | — | E | `datos/fps-gpu-real.json`; §10 | **Resuelto** |
| H-06 | Regresión | **Doble clic → país reproducible en T3 con GPU real** (Brasil, destino 4, 1 decoder de vídeo). En T0 con SwiftShader no se reproducía. | **BAJO** | R | `datos/regresion-gpu.json`; `datos/regresion-portal.json` | **Cerrado** |
| H-07 | Memoria | **Sin fuga en 10 ciclos:** geometrías 14, texturas 6, canvas 1, nodos 285 constantes; heap con GC forzado 64,5 → 120,5 → **58,8 MB** (sube y baja). | **BAJO** | E | `datos/memoria-ciclos.json` | **Resuelto (no hay fuga)** |
| H-08 | Terminador | La frontera día/noche de la atmósfera está **3,7° desplazada hacia el día** respecto a la de la superficie (`ndl ≈ 0,069` frente a `0,005`). | **BAJO** | E | `datos/auditoria-matematica.json` | Documentado |
| H-09 | Medición | Las etiquetas DOM contaminan los picos por rayo: **p90 = 176 B frente a mediana = 51 B**. | **BAJO** | L | `tablas/tabla-perfiles.md` | Mitigado con mediana |
| H-10 | Medición | Las direcciones verticales del halo no son medibles a 1920×1080 (90 de 180 rayos válidos). | **BAJO** | L | `mediciones-halo.json` (`rayosValidos`) | Documentado |
| H-11 | Ciega | Pestaña oculta: se sustituyó el getter de `document.visibilityState` y se disparó `visibilitychange` → `engine.active = false`, **0 pases en 1500 ms**; al volver, 315 pases. La pausa funciona. | — | E | `datos/memoria-ciclos.json` (`visibilidad`) | **Resuelto** |
| H-12 | Verificación | **Cielo C′′ conservado:** B = 51 en el campo en los 4 perfiles y en todo el ciclo. | — | E | `cielo-estrellas.json` | Correcto |
| H-13 | Verificación | **Atmósfera y glow terminan exactamente en 1,035R y 1,08R** (±1 px). | — | E | §6.3 | Correcto |
| H-14 | Verificación | **La cadena de alpha no se recorta** (máximo 0,9974 con uIntensidad 0,6). | — | E | §4.3 | Correcto |
| H-15 | Verificación | **T3 sin contribución atmosférica**: exceso idéntico (18,4 B) en día, terminador y noche. | — | E | §5 | Correcto |
| H-16 | Verificación | **No hay errores de WebGL, shader ni consola** en 83 capturas. | — | E | `datos/capturas-*.json` | Correcto |
| H-17 | Verificación | **Portal inmersivo cerrado:** doble clic → país (Brasil) con preview de vídeo (1 decoder), `selectDestination(4)` marca destino, `openImmersive` → fase `immersive`, canvas `hidden`, 1 overlay, 1 canvas total; **ESC** cierra → preview vuelve; **ESC** → MUNDO con cámara canónica (d = 2,600; dirección 0,34/0,12/0,933) y 0 decoders. | — | E | `datos/regresion-portal.json`; `capturas/regresion-gpu/j-*.png` | **Cerrado** |
| H-18 | Costura | No hay corte duro: el escalón máximo al cruzar el halo hacia el cielo es **−30,5 B en 1 px** a 1,041R (1920, derecha) y −31,5 B a 1366; medio 3,1–4,6 B/px. El escalón de la izquierda (−19 B) sale **igual en T3**, sin atmósfera: es el fondo de página. | **BAJO** | O | `datos/cierre-f-estrellas-portrait.json` | **Cerrado** |
| H-19 | Rendimiento | **DPR 2 hunde T0 a 38,5 fps** (buffer 3456×1696): el único caso por debajo de 60 fps en GPU real. El coste es de post-proceso a 5,9 Mpx, no del halo (T0 noche da 103 fps con DPR 1). | **MEDIO** | R | `datos/fps-gpu-real.json` | Nuevo |
| H-20 | Recursos | Un **resize a vertical añade 1 geometría** (14 → 15) y no la libera al volver a horizontal. Es una sola geometría: no crece con más resize (15 → 15 → 15). | **BAJO** | O | `datos/memoria-ciclos.json` (`resize`) | Nuevo |
| H-21 | Perfiles | **El perfil no se re-evalúa al redimensionar:** un canvas de 390 px dentro de una pestaña arrancada a 1920 sigue en T0 (con bloom, glow y 14 geometrías). El perfil se fija en `ngAfterViewInit`. | **BAJO** | O | `datos/memoria-ciclos.json` (`resize[].tier`) | Nuevo |
| H-22 | Estrellas | El conteo de píxeles **no distingue** estrellas de dither: T1, T2 y T3 dan exactamente 221 máximos / 2709 píxeles brillantes en la misma región. La prueba válida es la lectura en vivo de `uStarDensity` (H-01). | **BAJO** | L | `datos/cierre-f-estrellas-portrait.json` (`estrellas`) | Nuevo |

---

## 17. Limitaciones de esta auditoría

1. **No hay GPU real** (SwiftShader). Todo lo de rendimiento es indicativo de CPU.
2. **No se puede aislar la atmósfera sin tocar el producto**: la referencia es T3, que
   además apaga nubes, glow, estrellas y relieve.
3. **El disco del planeta se recorta** en 1920 y 1366, así que 90 de 180 rayos son válidos.
4. **Etiquetas DOM** por encima del canvas: se mitigan con mediana, no se eliminan.
5. **Sin control de GC**: la serie de memoria no distingue fuga de retraso de recolección.
6. **Sin medición de memoria de GPU** ni de `renderer.info.render.calls` por frame (el
   valor leído es del último pase de post-proceso: `calls = 1`, `triangles = 2`).
7. **Tiempo efectivo de 1 h 35 min**, por debajo de las 8 h objetivo (ver §0).
8. **No se re-midió `r90`** del cielo, que ya tenía su propia auditoría de cierre.

---

## 18. Pendientes y por qué

> Varios de estos pendientes se cerraron en la ronda 2 (FPS en GPU real, memoria, pestaña
> oculta, doble clic/portal, costura). Ver **§23** y **§24**.

| Pendiente | Causa |
|---|---|
| FPS con GPU real, por perfil y con/sin atmósfera | Sin GPU en el entorno (H-05) |
| Memoria de GPU, crecimiento tras 20–50 ciclos | Sin API de memoria GPU; sin control de GC (H-07) |
| Ocultar/recuperar pestaña | `setPageVisibilityOverride` no disponible (H-11) |
| Doble clic, portal, vídeo preview en T0 | T0 a ~2 fps impide la prueba fiable (H-06, H-17) |
| Perfiles T1/T2 en 834 y 390 | Solo se probó el perfil que el ancho resuelve por sí mismo |
| Costura canvas/página con el halo | No medida en esta sesión (H-18) |
| `r90` del cielo | Fuera del alcance de la fase atmosférica |

---

## 19. Veredicto (ronda 1)

> Sustituido por el veredicto actualizado de la ronda 2: **§24**.

**APROBADA CON OBSERVACIONES.**

Motivos:

- El modelo atmosférico **está implementado y funciona**: responde al vector solar real,
  escala con el perfil (0,60 / 0,51 / 0,27 / 0) y desaparece en T3 (malla oculta e
  intensidad 0, comprobado en vivo).
- Las **mediciones confirman la geometría del código** (banda 2–16 px = 1,035R; glow hasta
  36 px = 1,08R) y la **preservación del cielo C′′** (B = 51).
- La **regresión técnica pasa** (tsc, build, 206/206) y **no hay errores de consola** en 83
  capturas.
- **No se puede declarar APROBADA a secas:** hay un criterio del encargo que **no se
  cumple** (T3 y las estrellas, H-01), una **composición que recorta el planeta** en las
  cuatro resoluciones (H-02), una **saturación del factor** en el terminador (H-03) y el
  **rendimiento no está medido en GPU real** (H-05).
- **No se declara cerrada la Fase 4B-2.** Esta auditoría es un insumo para decidir el
  siguiente paso.

---

## 20. PENDIENTES QUE REQUIEREN AUTORIZACIÓN DEL USUARIO

Ninguna de estas acciones se ejecutó. Todas requieren autorización expresa.

1. **H-01 — Estrellas en T3.** Decidir si T3 debe conservar el campo estelar. Si sí:
   cambiar `starDensity` de T3 en `scene-builder.ts` (por ejemplo 0,25) y valorar
   `quality.stars`. Coste: una línea; impacto: perfil de móvil.
2. **H-02 — Recorte del planeta.** Decidir la composición: bajar la distancia de cámara en
   escritorio (2,6 → ~2,9) o reducir `PLANET_RADIUS` aparente con FOV, para que el disco
   quepa en el canvas con margen. Afecta a todos los tamaños y a las etiquetas.
3. **H-03 — Saturación del factor.** Decidir si se acepta la meseta de 1,25 o se cambia la
   fórmula por una suma normalizada (por ejemplo `0,20 + 0,55·noche + 0,45·terminador`,
   máximo 1,20 sin saturar).
4. **H-08 — Desplazamiento del terminador atmosférico.** Decidir si se alinea la ventana de
   `daySide` con la de la superficie (`-0.08 … 0.09` en vez de `-0.28 … 0.42`).
5. **H-04 — Nubes y halo.** Decidir si la cáscara de nubes debe quedar en 1.010R (brillo
   diurno en el borde) o retirarse del limbo.
6. **H-05 — Medición en GPU real.** Autorizar una sesión en una máquina con GPU dedicada
   (Chrome no headless, `chrome://tracing` o `EXT_disjoint_timer_query`).
7. **H-07 — Memoria.** Autorizar una prueba de 30–50 ciclos con `--js-flags=--expose-gc`
   para separar fuga de recolección.
8. **H-06 / H-17 — Regresión funcional completa.** Autorizar la prueba manual en GPU real:
   doble clic, portal, vídeo preview, audio y ESC.
9. **H-11 — Visibilidad de pestaña.** Autorizar la prueba con un Chrome que soporte
   `Emulation.setPageVisibilityOverride`, o hacerla a mano.
10. **`r90` del cielo.** Sigue en 272 px con la base del protocolo. Fuera de esta fase;
    requiere decisión sobre la nebulosa o el alcance del `smoothstep` de `space.ts`.

---

## 21. Evidencias creadas

Carpeta **`evidencia-auditoria-nocturna-fase4b2/`** (83 PNG, 75 MB):

| Ruta | Contenido |
|---|---|
| `README.md` | Índice, protocolo y limitaciones de la evidencia |
| `capturas/perfiles/` (12) | T0–T3 × día / terminador / noche, 1920×1080 |
| `capturas/responsive/` (9) | 1366×768, 834×1112, 390×844 × 3 estados |
| `capturas/ciclo-solar/` (24) | Serie horaria completa, T0 |
| `capturas/detalle-solar/` (18) | 22:00–23:59 cada 7 min |
| `capturas/detalle-solar-2/` (18) | 00:00–01:59 cada 7 min |
| `capturas/regresion/` (2) | Doble clic y ESC |
| `datos/capturas-*.json` (7) | Metadatos por captura (resolución, perfil, hora, estado, canvas) |
| `datos/mediciones-*.json` (5) | Perfiles radiales, 180 rayos por captura, métricas |
| `datos/sonda-motor.json` | Uniformes, mallas y `renderer.info` en vivo por perfil |
| `datos/proyeccion-globo.json` | Centro y radio del globo medidos con la cámara real |
| `datos/auditoria-matematica.json` | Tabla y rangos del modelo solar |
| `datos/cielo-estrellas.json` | Campo del cielo y conteo de estrellas |
| `datos/analisis-cromatico.json` | Color del halo por dirección y estado |
| `datos/regresion-funcional.json` | Selección de país día/noche, doble clic, ESC |
| `graficos/*.svg` (4) | Perfil radial por perfil (día/terminador/noche) y ciclo solar |
| `tablas/*.md` (5) | Matriz solar, perfiles, direcciones, ciclo, responsive |
| `scripts/` (12 `.mjs` + 1 `.ps1`) | Herramientas reproducibles (PNG, captura, medición, sonda, gráficos, comprobación de procesos) |

---

## 22. Confirmaciones finales

- **El producto no fue modificado.** Ningún archivo de `src/`, `public/`, configuración ni
  documentación previa se editó. Solo se creó esta carpeta de evidencias y este documento.
- **No se corrigió ningún hallazgo.**
- **No hubo commits, pushes ni despliegues.**
- **No se declaró cerrada la Fase 4B-2.**
- **No se inventaron resultados.** Cada cifra de este documento tiene su archivo en
  `evidencia-auditoria-nocturna-fase4b2/`. Lo que no se pudo medir está marcado como
  bloqueado o pendiente.

---

# RONDA 2 — CIERRE DE PENDIENTES Y PROFUNDIZACIÓN

## 23. Ronda 2: qué se cerró y qué se midió

Tiempo efectivo de esta ronda: **≈ 2 h** (estimación, no cronometrada — no se llevó reloj). Se
emplearon en 8 ejecuciones de navegador y 7 scripts nuevos. Total acumulado de la auditoría:
**≈ 3 h 40 min**, todavía por debajo del objetivo de 8 h.

| Bloque | Estado al empezar | Estado ahora |
|---|---|---|
| G — rendimiento | GPU REAL NO DISPONIBLE | **Cerrado con GPU real** (§10) |
| H — memoria | parcial, sin GC, sin visibilidad | **Cerrado** (§10-bis) |
| F — costura y resize | pendiente | **Cerrado** (§23.3) |
| J — doble clic, portal, vídeo, ESC | pendiente / no reproducible | **Cerrado en T3 con GPU real** (§23.4) |
| H-01 estrellas | abierto | **Cerrado** (solo T3) |
| H-02 desbordamiento | cualitativo | **Cerrado y cuantificado** (§23.2) |
| H-03 meseta | 12,72°, máximo 1,285 | **Corregido**: 12,79°, máximo 1,3502 (§23.1) |

### 23.1 H-03 — mapa fino de la meseta (cada 1°)

Script `scripts/h03-meseta.mjs`; datos `datos/h03-meseta-saturada.json`; tabla
`tablas/h03-meseta-saturada.md`. Barrido de 2 000 001 muestras para el máximo y bisección de
80 iteraciones para los bordes.

- **Máximo crudo real: 1,3502** en `ndl = −0,0622` → elevación **−3,57°** (no 1,285 en el
  terminador, como decía la ronda 1: 1,285 era el valor *en* el terminador, no el pico).
- **Meseta saturada (≥ 1,25): `ndl ∈ [−0,18399, 0,03816]` → elevación de −10,60° a +2,19°,
  ancho 12,79°**, 13 filas consecutivas de 1° (−10° … +2°).
- Dentro de la meseta, `noche` cae de 0,938 a 0,575 y `terminador` sube de 0,524 a 0,995:
  **la exposición del halo no cambia en 12,8° de rotación**, que es el 13,4 % del recorrido
  solar visible.
- Fuera de la meseta el factor baja de forma continua; el `clamp` solo actúa en esa banda.

### 23.2 H-02 — desbordamiento exacto contra la composición declarada

Tabla completa en `tablas/tabla-composicion-exacta.md`; datos `datos/costura-resize.json`.

| Tamaño | Canvas | Distancia | boost | R | Diámetro/alto | Vertical | Horizontal |
|---|---:|---:|---:|---:|---:|---|---|
| 1920×1080 | 1728×852 | 2,600 | 0 | 462,6 px | **1,086** | **36,6 px arriba/abajo** | 401,4 px de margen |
| 1366×768 | 1229×575 | 2,600 | 0 | 311,8 px | **1,085** | **24,3 px arriba/abajo** | 302,7 px de margen |
| 834×1112 | 751×924 | 2,750 | 0,150 | 447,0 px | 0,968 | 15,0 px de margen | **71,5 px a cada lado** |
| 900×1200 | 810×1008 | 2,757 | 0,157 | 511,2 px | 1,014 | **7,2 px arriba/abajo** | **106,2 px a cada lado** |
| 390×844 | 350×593 | 2,900 | 0,300 | 283,7 px | 0,957 | 12,8 px de margen | **108,7 px a cada lado** |

Comparación con lo que **declara el código** (`portraitBoost = clamp(0,8·(1−aspecto), 0, 0,3)`,
referencia 2,6, FOV 42°, radio 1):

- La distancia medida coincide **exactamente** con la fórmula: 2,600 / 2,600 / 2,750 / 2,757 /
  2,900, con boost 0 / 0 / 0,150 / 0,157 / 0,300 (8 de 8 lecturas en 2 cargas a 834).
- Por geometría, esa distancia produce **diámetro = 1,085–1,086 × alto** en horizontal. El
  recorte vertical de 36,6 px (1920) y 24,3 px (1366) **es exactamente lo que la fórmula
  compone**, no un fallo de encuadre sobrevenido.
- En vertical el boost **sí** cumple su función: quita el recorte vertical (hay margen en 834
  y 390) pero **no el horizontal**, que es el que manda en 834/390/900×1200 (71–109 px).
- **Nota de la ronda 1 corregida:** una lectura de `proyeccion-globo.json` a 834 dio 2,894 en
  vez de 2,750. No se reprodujo (8 de 8 lecturas dan 2,750). Se documenta como lectura
  anómala de esa sesión, no como comportamiento del producto.

### 23.3 Bloque F — costura del halo y resize en vivo

Scripts `scripts/bloque-f-costura-resize.mjs` y `scripts/cierre-f-estrellas-portrait.mjs`;
datos `datos/costura-resize.json` y `datos/cierre-f-estrellas-portrait.json`.

**Costura (ventana 12–42 px más allá del limbo, 30 muestras por rayo):**

| Captura | Derecha | Izquierda | Lectura |
|---|---|---|---|
| T0 1920×1080 | **−30,5 B en 1 px** a 19 px (1,041R); medio 3,1 B/px | −18,9 B a 22 px; medio 1,33 B/px | caída rápida pero continua |
| T3 1920×1080 | −0,54 B (suave) | **−19,4 B a 22 px** | la izquierda **no** es atmósfera (T3 no tiene) |
| 1366×768 (T1) | **−31,5 B a 14 px**; medio 4,63 B/px | −0,45 B (suave) | mismo patrón que T0 |
| 834×1112 (T2) | no medible (0 muestras) | no medible | el globo llena el canvas |
| 390×844 (T3) | no medible | — | arriba/abajo: ±0,85 B |

Conclusiones: **(1)** no hay borde duro en el límite exterior del halo; la caída máxima es de
~30 B en un píxel, sobre un gradiente local de 1–5 B/px, y solo del lado soleado;
**(2)** el escalón de la izquierda aparece idéntico en T3, así que pertenece al fondo de la
página, no al halo; **(3)** en vertical no es medible porque el disco sale del canvas (H-02).

**Resize en vivo (sin recargar, 1920 → 1366 → 900×1200 → 390 → 1920 → 390 → 1920):**

| Paso | Centro medido | R | Distancia | boost | Perfil |
|---|---:|---:|---:|---:|---|
| 1920×1080 | (960,00 ; 621,83) | 462,59 | 2,600 | 0 | T0 |
| 1366×768 | (683,00 ; 456,75) | 311,80 | 2,600 | 0 | T0 |
| 900×1200 | (450,00 ; 663,80) | 511,21 | 2,757 | 0,157 | T0 |
| 390×844 | (195,00 ; 483,59) | 283,66 | 2,900 | 0,300 | T0 |
| 1920×1080 | (960,00 ; 621,83) | 462,59 | 2,600 | 0 | T0 |

- **Centro siempre exacto** en el centro del canvas (desvío 0,00 px) y **radio idéntico al
  volver** (462,59 px, 2,600): el ciclo repetido no acumula deriva.
- El boost de portrait entra y sale sin saltos: 0 → 0,157 → 0,300 → 0, exacto a la fórmula.
- **El perfil NO se re-evalúa** en el resize: toda la serie se quedó en T0 aunque el canvas
  bajara a 350×593 (H-21).

### 23.4 Bloque J — regresión funcional en T3 con GPU real

Scripts `scripts/bloque-j-funcional.mjs` y `scripts/bloque-j-portal.mjs`; datos
`datos/regresion-gpu.json` y `datos/regresion-portal.json`; capturas
`capturas/regresion-gpu/j-*.png`. **Perfil: T3 (2 núcleos, 1920×1080), GPU real.**

| Paso | Resultado medido |
|---|---|
| Doble clic en Brasil | `navDiagnostics.level = country`, país **Brasil**, `destinoIds = [4]` |
| Vídeo preview al entrar al país | `activeDecoders 1`, `domElements 1`, `playing 1` |
| `selectDestination(4)` | `selectedDestinoId 4`, marcador `visible: true` |
| `openImmersive(4, true)` | fase **`immersive`**, `abierto: true`, canvas `style.visibility = hidden`, **1 overlay**, **1 canvas en total** (no se crea otro contexto) |
| ESC en el portal | fase `idle`, canvas `visible`, preview de vídeo vuelve (1 decoder), sin errores |
| ESC de nuevo | `level = world`, **distancia 2,600**, dirección **0,340 / 0,120 / 0,933** (la canónica), marcador y decoders a 0 |
| Consola | **0 excepciones** en toda la secuencia |

En T3 con GPU real el doble clic **sí** se reproduce (en la ronda 1, con SwiftShader a 2 fps,
no). El límite era de tasa de fotogramas, no del producto. **H-06 queda cerrado.**

### 23.5 H-01 — estrellas por perfil

- Lectura en vivo (ronda 1, `datos/sonda-motor.json`): `uStarDensity` **1 / 0,75 / 0,45 / 0**
  para T0/T1/T2/**T3**. Es decir: **las estrellas solo desaparecen del todo en T3**; en T0,
  T1 y T2 hay campo estelar, con densidad decreciente.
- Verificación por imagen (ronda 2): el conteo de máximos locales con umbral L > 80 en una
  región limpia de cielo da **249 en T0** y **exactamente 221 en T1, T2 y T3**. La igualdad
  T1 = T2 = T3 demuestra que ese conteo mide **dither de la máscara**, no estrellas: la
  prueba por píxeles **no sirve** para este hallazgo (H-22).
- Conclusión: H-01 se sostiene con la lectura de uniformes; no se puede añadir evidencia
  fotométrica independiente con este método.

### 23.6 Bloque H — resumen de recursos (detalle en §10-bis)

- 10 ciclos: **geometrías 14 / texturas 6 / canvas 1 / nodos 285 constantes**.
- Heap con GC forzado: 64,5 → 120,5 → **58,8 MB** (sube y vuelve a bajar).
- T0↔T3 por remontaje: 14/6 → 11/3 → 14/6 y programas 9 → 5 → 9.
- Resize: una geometría extra al pasar a vertical (H-20), sin crecimiento posterior.
- Pestaña oculta: 0 pases en 1500 ms; al volver, 315 pases en 1512 ms.

## 24. Veredicto actualizado (ronda 2)

**APROBADA CON OBSERVACIONES** — y ahora con la evidencia de rendimiento y estabilidad que
faltaba.

Lo que **mejora** respecto a la ronda 1:

- **Rendimiento medido en GPU real**: 94 / 102 / 176 / 205 fps por perfil; el motor va
  sobrado a 60 Hz y el coste no está en el halo sino en el post-proceso (7,2 pases por
  fotograma en T0/T1 frente a 2 en T2/T3).
- **Estabilidad confirmada**: 10 ciclos sin fugas de objetos, DOM ni canvas; heap que sube
y baja con GC; pausa real de la pestaña oculta.
- **Funcional completo en T3**: doble clic, país, vídeo preview, destino, portal inmersivo,
  ESC y cámara canónica, sin excepciones.
- **Costura y resize cerrados**: sin borde duro, centro y radio estables en 7 cambios de
tamaño.

Lo que **sigue impidiendo** cerrar la fase sin observaciones:

1. **H-01 (MEDIO)** — T3, el perfil de móvil, se queda **sin estrellas** (`uStarDensity = 0`).
   Es una decisión de calidad, no de la 4B-2, pero el criterio del encargo no se cumple.
2. **H-02 (MEDIO)** — La composición recorta el planeta: 36,6 px arriba/abajo a 1920, 24,3 a
   1366, y 71–109 px a los lados en vertical. Es la composición que la fórmula produce, pero
   el resultado es un disco sin casquetes polares en escritorio.
3. **H-19 (MEDIO)** — Con **DPR 2** (pantallas HiDPI, muy comunes en portátiles) T0 cae a
   **38,5 fps**: por debajo de 60. No hay degradación automática por DPR.
4. **H-03 (BAJO)** — 12,79° de elevación con el halo plano a 1,25 (máximo crudo 1,3502).
5. **H-04, H-08, H-20, H-21 (BAJO)** — nubes en el limbo, terminador desplazado 3,7°,
   +1 geometría al pasar a vertical, perfil fijo tras el resize.

**No se declara cerrada la Fase 4B-2.**

## 25. Evidencias nuevas de la ronda 2

| Ruta | Contenido |
|---|---|
| `datos/fps-gpu-real.json` | FPS, frame time, p95, mín. y pases por fotograma de T0–T3, T0 noche y T0 DPR 2 |
| `datos/memoria-ciclos.json` | 10 ciclos, remontaje T0/T3, 5 resize y visibilidad |
| `datos/costura-resize.json` | Costura por dirección y resize en vivo con cámara real |
| `datos/regresion-gpu.json` | Doble clic en T3, vídeo preview, ESC (GPU real) |
| `datos/regresion-portal.json` | Destino, portal inmersivo, cierre y cámara canónica |
| `datos/h03-meseta-saturada.json` | Barrido de 1° de elevación y bordes exactos de la meseta |
| `datos/cierre-f-estrellas-portrait.json` | Costura exterior, conteo de estrellas, portrait × 2 cargas |
| `tablas/h03-meseta-saturada.md` | Tabla de −14° a +8° con el indicador de saturación |
| `tablas/tabla-composicion-exacta.md` | Desbordamiento exacto por eje y resolución |
| `capturas/regresion-gpu/` (7 PNG) | Doble clic, destino, portal abierto, portal cerrado, mundo final |
| `scripts/gpu-detect.mjs`, `fps-gpu-real.mjs`, `memoria-ciclos.mjs`, `bloque-f-costura-resize.mjs`, `bloque-j-funcional.mjs`, `bloque-j-portal.mjs`, `h03-meseta.mjs`, `cierre-f-estrellas-portrait.mjs` | Ocho scripts nuevos, reproducibles |

## 26. Confirmaciones de la ronda 2

- **El producto no fue modificado.** MD5 al final de la ronda 2 idénticos a los del inicio:
  `globe-material.ts` `10c0ee292ee020a04687bd3332816387`, `scene-builder.ts`
  `9ff9f08dedf1b02ec94b105579d2c121`, `space.ts` `21d5935fc5cabac92bb342eff6dd8a56`.
- **Sin commits, pushes ni despliegues.** Dos entradas untracked en `git status`:
  este documento y la carpeta de evidencias.
- **No se corrigió ningún hallazgo ni se cerró la Fase 4B-2.**
- **No se inventaron resultados.** Lo que no se pudo medir sigue marcado: memoria de VRAM en
  bytes (sin API), costura vertical a 1920 (el disco sale del canvas) y prueba fotométrica
  de estrellas (el dither la invalida, H-22).

**El trabajo se detiene aquí y espera autorización expresa.**
