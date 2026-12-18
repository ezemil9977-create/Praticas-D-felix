# AUDITORÍA DE CIERRE — FASE 4B-2 CALIBRACIÓN DEL CIELO (C′′)

**Fecha de auditoría:** 13 de diciembre de 2026
**Ruta auditada:** `/seccion3`
**Archivo de producto bajo auditoría:** `src/app/pages/seccion3/atlas/engine/space.ts`
**Tipo de tarea:** solo lectura. No se modificó ningún archivo de producto.

---

## 1. Alcance y metodología

Se auditaron los siguientes aspectos de la calibración C′′:

1. Métricas del protocolo de 4B-2, con especial atención a la discrepancia de `r90`.
2. Inspección visual de las capturas en 1920×1080, 1366×768, 834×1112 y 390×844.
3. Identidad cromática frente a las cuatro referencias aprobadas.
4. Integridad del producto (diff, parámetros, pipeline).
5. Regresión (TypeScript, build, tests, canvas, consola).

Las mediciones se repitieron de forma independiente con un decodificador PNG propio (sin dependencias externas) sobre las capturas existentes, aplicando el protocolo documentado en `FASE_4B_2_CALIBRACION_FINAL_CIELO_ATLAS.md`. No se sustituyó el protocolo anterior por uno más favorable: se midieron ambas bases (página y cielo) cuando representan fenómenos distintos.

---

## 2. Auditoría de métricas

### 2.1 Definición exacta de `r90`

`r90` = distancia en píxeles, medida a la derecha del pico del limbo, hasta el primer píxel cuya componente B (azul) sea menor o igual a:

```
umbral = fondo + 0.10 * (pico - fondo)
```

donde:

- `pico` = máximo de B en la fila del limbo (x ≥ 1420).
- `fondo` = mediana de B en la ventana x = 1703..1815 de la misma fila.

El resultado se expresa como `r90_x - pico_x`.

### 2.2 Región de interés (ROI)

- Imagen: captura completa de la ventana (1920×1080), perfil T0.
- Fila: y = 622 (absoluta de la captura; equivale a ~426 px dentro del canvas).
- Limbo: x = 1420.
- Ventana de fondo: x = 1703..1815 (dentro del canvas, a la derecha del planeta).
- Ventana de campo: x = 1500..1750.
- Canvas en 1920×1080: x=96, y=195.66, w=1728, h=852.

### 2.3 Referencia de luminancia

Se utiliza el canal B (azul) del espacio sRGB codificado de la captura PNG. No se convierte a luminancia perceptual (Y). El protocolo original de 4B-2 trabaja sobre B porque el problema auditado es el exceso de azul del cielo.

### 2.4 Tratamiento del fondo CSS

La página tiene fondo `rgb(3, 8, 23)` (B = 23). El canvas se superpone sobre ella. La máscara radial del canvas (`applyCanvasEdgeMask` en `globe-engine.ts`, gradiente elíptico 50%/50%, `#000 76% → transparent 92%`) oscurece los bordes del canvas hasta mostrar la página.

### 2.5 Tratamiento de la máscara radial

- Con máscara (captura `cielo-1920x1080.png`): los bordes del canvas muestran la página (B ≈ 22-23). La medición del campo se hace sobre esta captura.
- Sin máscara (captura `diagnostico-sin-mascara-1920x1080.png`): la máscara CSS se retiró del DOM; el cielo puro es visible hasta el borde del canvas (B ≈ 43-52).

### 2.6 Condiciones de captura (verificadas en `capturas-meta.json`)

- URL: `http://127.0.0.1:4301/seccion3`.
- Chrome headless, `--use-gl=swiftshader`, DPR 1.
- `input.date` = `2026-12-13`; `.slider` = `16` (perfil T0, instante 00:16).
- Espera 6 s tras `.stage--ready` + `canvas.atlas-canvas`.
- Un canvas por montaje en los cuatro tamaños (`canvases=1`, `atlasCanvases=1`).
- Fondo de sección `rgb(3, 8, 23)` en los cuatro tamaños.

### 2.7 Mediciones reproducidas

**Captura con máscara (`cielo-1920x1080.png`)** — base del protocolo original:

| Magnitud | Valor medido | Objetivo | Estado |
|---|---:|---:|---|
| Fondo (mediana x=1703-1815) | 22 B | — | página |
| Pico del limbo | 147 B @ x=1427 | — | — |
| Umbral r90 | 34.5 B | — | — |
| `r90` | 272 px (a x=1699) | ≤ 140 px | NO CUMPLE |
| Extensión (última x con B > fondo+5) | 306 px = 0.177 R | ≤ 0.35 R (605 px) | CUMPLE |
| Meseta (x=1500-1750 con B ≥ 90 % del pico) | 0 px | ≤ 40 px | CUMPLE |
| Campo: mediana B (x=1500-1750) | 50 B | ≤ 70 B | CUMPLE |
| Campo: máximo B (x=1500-1750) | 53 B | ≤ 70 B | CUMPLE |

**Captura sin máscara (`diagnostico-sin-mascara-1920x1080.png`)** — base del propio cielo:

| Magnitud | Valor medido | Objetivo | Estado |
|---|---:|---:|---|
| Fondo (mediana x=1703-1815) | 50 B | — | cielo |
| Pico del limbo | 147 B @ x=1431 | — | — |
| Umbral r90 | 59.7 B | — | — |
| `r90` | 32 px (a x=1463) | ≤ 140 px | CUMPLE |
| Extensión | 43 px | ≤ 605 px | CUMPLE |
| Meseta | 0 px | ≤ 40 px | CUMPLE |
| Campo: mediana B | 52 B | ≤ 70 B | CUMPLE |
| Campo: máximo B | 53 B | — | — |

### 2.8 Costura canvas / CSS (verificación por filas)

Fuente: `verificacion.json`. Pasos máximos de B entre píxeles contiguos en el borde del canvas (x ≈ 1824):

| Fila y | Paso máximo (B) | Observación |
|---|---:|---|
| 260 | 25 | Estrella junto al borde; no es costura del degradado |
| 420 | 2 | Sin línea dura |
| 540 | 2 | Sin línea dura |
| 700 | 2 | Sin línea dura |
| 860 | 3 | Sin línea dura |

Diferencia cielo-página en el borde: 27 B (cielo 50-53 B vs página 23 B en el centro; borde del canvas 21-27 B).

### 2.9 Por qué cambiar la base de medición modifica tanto el resultado

El umbral de `r90` depende linealmente del `fondo`:

- Base página (22 B): umbral = 22 + 0.1·(147-22) = 34.5 B. El cielo (50-53 B) se mantiene por encima de 34.5 B hasta que la máscara radial lo apaga, a ~272 px del pico. La máscara, no el color, es la que hace caer el valor.
- Base cielo (50 B): umbral = 50 + 0.1·(147-50) = 59.7 B. El cielo cae de 147 a 59.7 B en ~32-39 px, porque el degradado real del cielo es corto.

Las dos cifras miden fenómenos distintos: la primera mide la extensión efectiva de la máscara sobre la página; la segunda mide la caída real del brillo del cielo. El protocolo original usa la primera. Ninguna de las dos es "incorrecta", pero no son comparables entre sí ni con el objetivo de 140 px si la base no se declara.

### 2.10 Conflicto documentado

Cada capa por separado ya supera el umbral de `r90` con la base de protocolo:

- Variante gradiente a 0 (nebulosa intacta): campo 39 B, `r90` 222 px.
- Variante nebulosa a 0 (gradiente intacto): campo 37 B, `r90` 225 px.

Por tanto, el criterio de 140 px solo lo cumplía el cielo negro de la etapa C. Cumplirlo con la base del protocolo exige reducir la nebulosa o el alcance del `smoothstep`, lo cual está fuera del alcance de esta calibración y fuera de la autorización recibida.

---

## 3. Auditoría visual

Inspección de las capturas reales (1920×1080, 1366×768, 834×1112, 390×844) y de los recortes del cielo:

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Profundidad del abismo | El abismo es azul noche visible, no negro. El campo típico es `#072434` (B 52-53); el borde del canvas cae a `#051C2B` (B 43). | `cielo-1920x1080.png`, `diagnostico-sin-mascara-1920x1080.png`, recortes `_tmp_*` |
| Continuidad del gradiente | Sí. B pasa de 22-43 en el borde a 53 junto al limbo, con paso máximo de 2 B entre píxeles contiguos en el cielo. | `recorte-cielo-derecho-1920.png`, perfil horizontal en `mediciones.json` |
| Visibilidad de la nebulosa | Sí. Los tres velos se ven; opacidad máxima 0.075 sin cambios. | `comparativa-capas-cielo.png` |
| Integración con el fondo de página | Sin línea dura. El borde del canvas queda en 21-27 B frente a 23 B de la página. El centro del canvas es ~30 B más claro, con transición suave por la máscara radial. | `verificacion.json`, capturas de los cuatro tamaños |
| Ausencia de óvalos o costuras | Sin óvalos duros. La máscara radial produce un degradado suave. En móvil el cielo se ve casi negro por la máscara, sin borde duro. | Crops de 1366, 834 y 390 |
| Legibilidad y presencia de estrellas | Sí. Mismo código y geometría. Conteo por prominencia ≥ 20 B: 286 en C′′ (vs 344 en 0.15 y 281 en 0.03). | `mediciones.json` |
| Relación visual cielo / planeta | El planeta, sus etiquetas y la interfaz no cambiaron. El cielo queda como fondo de apoyo, no como mancha azul. | Capturas de los cuatro tamaños |

No se utilizó únicamente RGB como sustituto de la inspección: las capturas y los recortes se visualizaron directamente (descripciones del modelo de visión) y se contrastaron con los perfiles numéricos.

---

## 4. Identidad cromática

### 4.1 Comparación con las referencias aprobadas

| Referencia | sRGB entrada al shader | Valor lineal de escena | Color final mostrado (forward) |
|---|---|---|---|
| Abismo `#030817` | (0.0118, 0.0314, 0.0902) | (0.03206, 0.03315, 0.03738) | `#030817` (verificado) |
| Océano profundo `#082C43` | (no usado directo) | (0.03414, 0.04850, 0.06519) | `#082C43` (verificado) |
| Energía oceánica `#087E91` | (no usado directo) | (0.04100, 0.14141, 0.17764) | `#087E91` (verificado) |
| Bioluminiscencia `#39D6D0` | (no usado directo) | (0.07544, 0.52421, 0.46620) | `#39D6D0` (verificado) |
| Paso visible del centro `#051C2B` | (0.0196, 0.1098, 0.1686) | (0.03289, 0.03972, 0.04740) | `#051C2B` (verificado) |
| Pendiente del degradado `oceanDeep` | — | (0.05985, 0.25229, 0.37168) | no es un color de paleta |

Verificación numérica: `forward(inverse(c))` reproduce el sRGB original con error < 0.5/255 en los cuatro colores de referencia.

### 4.2 Distinción de espacios

- **Color de entrada del shader:** lo que se escribe en `space.ts`. Para el abismo es `displayToScene(#030817)`, no `srgbToLinear(#030817)`.
- **Color lineal de escena:** el valor que entra al renderer HalfFloat. Es el resultado de la inversa exacta del pase final.
- **Color después de ACES:** resultado de `aces(hdr)` en `post-processing.ts`.
- **Color final mostrado:** resultado de saturación, contraste, viñeta, clamp, `toSrgb()` y dither. Debe coincidir con el sRGB deseado.

### 4.3 Por qué el mínimo visible es `#061A28`

`#030817` es la base exacta del gradiente (`abismo`), pero no aparece en pantalla porque:

1. `centerGlow` usa `smoothstep(1.20, 0.0, centerDist)` con peso 0.03. Ese smoothstep abarca casi todo el cielo, así que siempre suma algo al abismo.
2. La nebulosa (parámetros intactos, opacidad 0.075) suma luz adicional.

El mínimo visible, con nebulosa sola y sin gradiente, es `#061A28` (B 40). El campo típico, con gradiente y nebulosa, es `#072434` (B 52-53). Para ver `#030817` literal habría que cambiar el alcance del `smoothstep`, reducir la nebulosa o sacar el fondo del tone mapping. Las tres opciones están fuera del alcance de esta calibración.

Esto conserva la dirección artística aprobada (azul noche profundo) pero no reproduce el hex literal en pantalla. Es una limitación documentada, no un error de implementación.

---

## 5. Integridad del producto

### 5.1 Verificación de archivos modificados

`git status --short` muestra que `atlas/` completo es untracked (no hay baseline en el repositorio para comparar). Por tanto, no es posible verificar con `git diff` que únicamente `space.ts` se modificó en esta calibración. La auditoría verificó por inspección directa del código:

- `space.ts`: contiene `srgbToLinear`, `displayToScene`, `abismo = displayToScene(#030817)`, `oceanCenter = displayToScene(#051C2B)`, `oceanDeep = abismo + (oceanCenter - abismo) / 0.03`, `mix(abismo, oceanDeep, centerGlow * 0.03)`. Sin cambios en la estructura de estrellas, nebulosa ni anclas.
- `centerGlow`: el peso del mix es `0.03` (`centerGlow * 0.03`). Confirmado en el código.
- Nebulosa: `col += vec3(0.050, 0.300, 0.450) * neb * 0.075;`. Sin cambios.
- Estrellas: código idéntico al de la etapa anterior (densidad, agrupación, anclas, tintes).
- `post-processing.ts`: pipeline intacto (exposure 1.08, saturation 1.07, contrast 1.05, vignette 0.28, bloom 0.55/0.72, ACES, toSrgb, dither).
- No se modificaron `globe-material.ts`, `scene-builder.ts`, `quality.ts`, el fondo CSS, la exposición global, el material del planeta ni el brillo de las estrellas.

### 5.2 Cambios temporales

Las dos variantes temporales (gradiente a 0 y nebulosa a 0) se capturaron y se revirtieron. El archivo final es idéntico a la calibración. No quedan cambios temporales en el producto. Los archivos temporales de medición se crearon en `C:/tmp` y en la carpeta de evidencias con prefijo `_tmp_`; se eliminaron al finalizar la auditoría.

---

## 6. Regresión

| Comprobación | Resultado | Tipo | Notas |
|---|---|---|---|
| `npx tsc --noEmit` | OK (exit 0) | Ejecutada en auditoría | Sin errores |
| `npx ng build` | OK (exit 0) | Ejecutada en auditoría | Warnings preexistentes de presupuesto (bundle +4.92 kB, scss +3.63 kB) y aviso de `suncalc` CommonJS. No son errores |
| `npx ng test --watch=false` | OK: 28 archivos, 206/206 | Ejecutada en auditoría | Warnings de WebGL/canvas en jsdom (esperados) |
| Un canvas por montaje | `canvases=1`, `atlasCanvases=1` en los cuatro tamaños | Heredada de `capturas-meta.json` | No re-ejecutada en auditoría; datos del script de captura |
| Consola del navegador | Un error `net::ERR_CONNECTION_CLOSED` y logs de Vite/Angular | Heredada de `consola.json` | El error de conexión es atribuible al servidor de desarrollo, no a la aplicación. Sin excepciones de la app |

Distinción: las pruebas de TypeScript, build y tests se re-ejecutaron durante la auditoría y pasaron. La verificación de canvas y consola se toma de los artefactos de captura generados en la etapa C′′, no se repitió.

---

## 7. Veredicto

**APROBADA CON OBSERVACIONES**

El resultado visual es satisfactorio: cielo azul noche visible, gradiente progresivo, nebulosa recuperada, estrellas presentes, sin costuras ni óvalos duros, planeta y pipeline sin cambios. Las métricas principales cumplen (campo 53 B ≤ 70, extensión 0.177 R ≤ 0.35, meseta 0 ≤ 40, costura 2-3 B). La regresión técnica pasa (tsc, build, 206 tests).

Limitaciones documentadas (no bloquean la aceptación como base cromática, pero deben tenerse en cuenta):

1. `r90` no cumple con la base del protocolo (272 px > 140 px) porque esa base es la página (22 B) y el cielo se mantiene por encima del umbral (34.5 B) hasta que la máscara lo apaga. Con la base del propio cielo (50 B) `r90` = 32-39 px (cumple). El conflicto es de definición de métrica, no de color.
2. La identidad `#030817` no es visible en pantalla; el mínimo visible es `#061A28` y el campo típico es `#072434`. Es consecuencia de `centerGlow` + nebulosa, no de un error de calibración.
3. El cielo queda ~30 B más claro que la página en el centro del canvas (óvalo suave, no costura).
4. No se ejecutó la etapa atmosférica ni la etapa responsive. Solo se capturó el perfil T0 en un solo instante (00:16 UTC, 2026-12-13).

**Recomendación:** aceptar la calibración actual como base cromática definitiva para continuar Atlas de Luz, con las observaciones anteriores documentadas. Si se desea cumplir `r90` ≤ 140 px con la base del protocolo, se requiere autorización expresa para revisar la nebulosa o el alcance del `smoothstep` (única vía dentro de `space.ts`). No se inicia ninguna corrección automáticamente.

---

## 8. Evidencias referenciadas

Carpeta `evidencia-fase4b-2-calibracion-cielo/`:

| Archivo | Uso en la auditoría |
|---|---|
| `cielo-1920x1080.png`, `cielo-1366x768.png`, `cielo-834x1112.png`, `cielo-390x844.png` | Inspección visual de los cuatro tamaños |
| `diagnostico-sin-mascara-1920x1080.png` | Medición del cielo puro (base cielo) |
| `recorte-cielo-derecho-1920.png` | Inspección del gradiente y las estrellas |
| `comparativa-limbo-3estados.png` | Comparación 0.15 / 0.03 sin conversión / C′′ |
| `comparativa-capas-cielo.png` | Aislamiento de gradiente y nebulosa |
| `variante-sin-gradiente-1920x1080.png`, `variante-sin-nebulosa-1920x1080.png` | Prueba de que r90 no se cumple sin tocar la nebulosa |
| `mediciones.json`, `verificacion.json`, `capturas-meta.json`, `consola.json`, `variantes-diagnostico.json` | Datos numéricos y de regresión |

Informes previos: `FASE_4B_2_CALIBRACION_FINAL_CIELO_ATLAS.md`, `FASE_4B_2_CORRECCION_ESPACIO_COLOR_ATLAS.md`.

---

**Fin de la auditoría. Se detiene y se espera autorización expresa para cualquier corrección. No se realizaron commits, pushes ni despliegues.**
