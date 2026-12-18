# FASE 4B-2 — ETAPA 1B (C′′)
## Calibración del cielo después del pipeline de color

**Fecha:** 13 de diciembre de 2026
**Ruta:** `/seccion3`
**Archivo de producto modificado:** `src/app/pages/seccion3/atlas/engine/space.ts` (único).
**Estado:** CALIBRACIÓN APLICADA Y MEDIDA. CIELO AZUL VISIBLE, GRADIENTE Y NEBULOSA RECUPERADOS, CAMPO 53 B. UN CRITERIO (r90) NO SE CUMPLE CON LA BASE DEL PROTOCOLO Y SE DOCUMENTA EL CONFLICTO. ETAPA ATMOSFÉRICA NO INICIADA. 4B-2 NO DECLARADA CERRADA.

---

## A. Resumen

La conversión sRGB → lineal de la etapa C era correcta, pero el control de contraste del pase final recortaba a cero todo canal con salida ACES inferior a 0.0238. El abismo `#030817` produce ACES 0.0034 y el cielo quedaba negro (#000001–#000007).

En esta prueba se conserva la conversión y se corrige **lo que entra al shader**: en vez de escribir el color de la paleta como valor lineal, se calcula la **inversa exacta del pase final** (`exposure 1.08 → ACES → saturación 1.07 → contraste 1.05`) y se le pasa al shader el valor de escena que **se muestra en pantalla** como el sRGB deseado.

Resultado: el abismo vuelve a ser un azul noche y el gradiente y la nebulosa se ven. El campo azul queda en 53 B (límite 70), la meseta en 0 px y la costura en pasos de 3 B. El `r90` medido con la base del protocolo (23 B, la página) da 272 px; el ancho real de la caída del limbo es de 39 px. El origen de ese desajuste está documentado en el apartado I con dos variantes medidas.

---

## B. Diagnóstico del pipeline (orden exacto de operaciones)

De `post-processing.ts`, `COMPOSITE_FRAGMENT`, aplicado a cada píxel del cielo:

| # | Operación | Efecto en el cielo |
|---|---|---|
| 1 | `hdr = escena + bloom·0.55` | El bloom es 0 por debajo del umbral 0.54; no toca el cielo. |
| 2 | `hdr *= uExposure` (1.08) | Multiplica el valor lineal. |
| 3 | `col = aces(hdr)` | Curva racional. Aplasta el pie de la escala. |
| 4 | `col = lum + 1.07·(col − lum)` | Saturación; conserva la luminancia (pesos suman 1). |
| 5 | `col = 1.05·col − 0.025` | **Corte en negro:** todo valor < 0.0238 queda en 0. |
| 6 | `col *= 1 − 0.28·smoothstep(0.32, 0.86, dist)` | Viñeta radial; 1 en el centro del canvas. |
| 7 | `clamp(0,1)`, `toSrgb()`, dither `±0.5/255` | Codificación final. |

Sin conversión (estado previo a la etapa C) el abismo entraba como `0.0118/0.0314/0.0902` lineales y se mostraba en B≈95. Con la conversión sola (etapa C) entraba como `0.00091/0.00243/0.00857` y el paso 5 lo recortaba a 0. Ninguno de los dos es el color previsto.

No hay exposición, tone mapping ni conversión adicional fuera de este pase: el renderer usa `NoToneMapping` y el objetivo de escena es HalfFloat. El `ShaderMaterial` del cielo no incluye `colorspace_fragment`, así que no hay conversión doble.

---

## C. Fórmulas utilizadas

**Inversa, en orden inverso al apartado B** (implementada en `space.ts`):

```glsl
// 1. sRGB -> lineal (paso 7 de la ida)
lin = c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)

// 2. inversa del contraste (paso 5 de la ida): y = 1.05x - 0.025
x = (lin + 0.025) / 1.05

// 3. inversa de la saturación (paso 4): conserva la luminancia
L = dot(x, vec3(0.2126, 0.7152, 0.0722))
x = (x + 0.07 * L) / 1.07

// 4. inversa de ACES (paso 3): (2.43y - 2.51)x^2 + (0.59y - 0.03)x + 0.14y = 0
a = 2.43*y - 2.51;  b = 0.59*y - 0.03;  c = 0.14*y
x = (-b - sqrt(b*b - 0.56*a*y)) / (2.0*a)

// 5. inversa de la exposición (paso 2)
escena = x / 1.08
```

**Verificación numérica** (`C:/tmp` fuera del proyecto): `forward(inverse(c))` devuelve `c` con error < 0.5/255 en los tres colores de referencia (`#030817`, `#051C2B`, `#082C43`).

**Por qué el extremo del gradiente se divide por 0.03.** El degradado mezcla en espacio lineal con peso `centerGlow * 0.03`. Si se calibra el extremo para que su propio `displayToScene` valga `#082C43`, el 3 % solo mueve 0.0003 en escena y la pantalla cambia 1 nivel: el gradiente desaparece. Por eso el extremo se define por **lo que debe verse en el centro** y se despeja el valor lineal:

```glsl
vec3 oceanDeep = abismo + (oceanCenter - abismo) / 0.03;
// mix(abismo, oceanDeep, 0.03) == oceanCenter
```

`oceanDeep` deja de ser un color y pasa a ser la pendiente del degradado. Está comentado en el código para que no se lea como un color de la paleta.

---

## D. Valores finales del shader

| Elemento | sRGB en pantalla | Valor lineal de escena |
|---|---|---|
| `abismo` | `#030817` | (0.03206, 0.03315, 0.03738) |
| `oceanCenter` (paso visible del centro) | `#051C2B` | (0.03289, 0.03972, 0.04740) |
| `oceanDeep` (pendiente del mix) | — | ≈ (0.0597, 0.2522, 0.3717) |

`#051C2B` es la recta `#030817 → #082C43` al 20 %: misma dirección cromática que el océano profundo, con B = 43, de modo que el degradado se ve sin llegar a mancha.

Sin cambios respecto a la etapa anterior: `centerGlow` 0.03 y `smoothstep(1.20, 0.0, ...)`, nebulosa (`0.050/0.300/0.450 · neb · 0.075`), estrellas, anclas, densidad, atmósfera, bloom, post-proceso, geometría.

---

## E. Comparación de las tres variantes

1920×1080, perfil T0, 13/12/2026, `input.date` = 2026-12-13, `.slider` = 16, Chrome headless. Fila y=622, limbo x=1420.

| Medición | Original (glow 0.15) | 0.03 sin conversión | **C′′ calibrado** | Objetivo |
|---|---:|---:|---:|---:|
| Máximo B en la ventana de campo (x 1500–1750) | 116 | 103 | **53** | ≤ 70 |
| Cielo medido en (1610, 622) | `#003573` (B 115) | `#001D66` (B 102) | **`#072434` (B 52)** | — |
| Cielo medido en (1810, 540) | `#020715` (B 21) | `#020715` (B 21) | **`#051C2B` (B 43)** | — |
| Pico del borde del limbo (B) | 171 | 165 | **147** | — |
| Extensión del campo (px) | 325 | 324 | **306** | ≤ 605 (0.35 R) |
| `r90` (px, base = página) | 306 | 302 | **272** | ≤ 140 |
| Meseta (px) | 0 | 0 | **0** | ≤ 40 |
| Paso máximo entre píxeles contiguos en el cielo | — | — | **2 B** | sin línea |

Lectura: el cielo deja de ser una superficie azul de 103–116 B y pasa a un azul noche de 43–53 B, con caída progresiva. La extensión del campo se reduce un 6 % respecto al original y la meseta desaparece.

---

## F. Mediciones con el protocolo de 4B-2

Capturas: `cielo-1920x1080.png` (estado real) y `diagnostico-sin-mascara-1920x1080.png` (misma escena con la máscara CSS retirada en el DOM, para medir el cielo puro). Protocolo: fila y=622, limbo x=1420, fondo = mediana x=1703–1815, pico = máximo B desde el limbo, extensión = última x con B > fondo + 5, `r90` = primera x tras el pico con B ≤ fondo + 10 % del exceso, meseta = píxeles x=1500–1750 con B ≥ 90 % del pico.

| Criterio | Objetivo | Medido | Estado |
|---|---|---:|---|
| Campo azul | ≤ 70 B | 53 B (máximo de la ventana); 50 B de mediana | CUMPLE |
| Extensión | ≤ 0.35 R (605 px) | 306 px = 0.177 R | CUMPLE |
| `r90` | ≤ 140 px | 272 px con base de página; **39 px con base del propio cielo** | NO CUMPLE (base de protocolo) / CUMPLE (base del cielo) |
| Meseta | ≤ 40 px | 0 px | CUMPLE |
| Costura Canvas/CSS | sin línea dura | pasos de 2–3 B; 25 B en una fila por una estrella junto al borde | CUMPLE |

Puntos medidos (sin máscara, RGB):

| Punto | x, y | Color | B |
|---|---|---:|---:|
| Arriba del planeta | 1450, 300 | `#072535` | 53 |
| Zona media | 1610, 622 | `#072434` | 52 |
| Esquina superior derecha | 1700, 400 | `#062230` | 48 |
| Borde del canvas | 1810, 540 | `#051C2B` | 43 |
| Fondo de la página | 1850, 540 | `#030817` | 23 |

Perfil vertical del cielo en x=1700 (sin máscara): B = 40 (y=300), 48 (y=400), 53 (y=540), 52 (y=700), 45 (y=860). Existe un degradado radial continuo; el paso máximo entre píxeles contiguos es 2 B, así que no hay bandas.

**Sobre la base de `r90`.** El protocolo toma como fondo la ventana x=1703–1815, que en la captura con máscara es casi transparente y muestra la página (23 B). Con un cielo más brillante que la página, esa base ya no representa el cielo: el cielo se mantiene por encima del umbral (`23 + 0.1·(147−23) = 34.5 B`) hasta que la máscara lo apaga. Medido contra el nivel del propio cielo (50 B), el exceso del limbo cae al 10 % en 39 px. Las dos cifras están en `mediciones.json`.

---

## G. Inspección visual

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Abismo azul noche visible | **PARCIAL.** La base del degradado es exactamente `#030817`, pero el cielo visible nunca llega a ese valor: la nebulosa (parámetros intactos) lo deja en `#061A28` y el gradiente lo sube a `#072434`. | `diagnostico-sin-mascara`, `variante-sin-gradiente` |
| Gradiente visible y progresivo | **SÍ.** B pasa de 22 en el borde del cielo a 53 junto al limbo, con paso de 2 B entre píxeles contiguos. | `recorte-cielo-derecho-1920.png` |
| Nebulosa visible sin realce | **SÍ.** Vuelve a verse; sus tres velos y su opacidad 0.075 no se tocaron. | `comparativa-capas-cielo.png` |
| Estrellas | **SÍ.** Mismo código y misma geometría. Conteo por contraste local (prominencia ≥ 20 B): 344 (0.15), 281 (0.03), 286 (C′′). | `mediciones.json` |
| Planeta | Sin cambios: no se editó su material ni la escena. | Capturas |
| Costura CSS/Canvas | Sin línea. El borde del canvas queda en 21–27 B frente a los 23 B de la página. | `verificacion.json` |
| Color del cielo vs página | El centro del canvas es 30 B más claro que la página; el borde está a 2 B. La transición la hace la máscara radial existente. | Capturas |

---

## H. Regresión

| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit` | OK (`TSC_EXIT=0`) |
| `npx ng build` | OK (`BUILD_EXIT=0`) |
| `ng test --watch=false` | OK (`TEST_EXIT=0`): 28 archivos, 206/206 pruebas |
| Un solo Canvas por montaje | `canvases=1`, `atlasCanvases=1` en 1920×1080, 1366×768, 834×1112 y 390×844 |
| Consola | Sin errores ni excepciones en la carga limpia (`verificacion.json`: `consola: []`) |
| Modificaciones temporales | Las dos variantes (gradiente a 0 y nebulosa a 0) se capturaron y se revirtieron; el archivo final es idéntico a la calibración (`diff` vacío) |
| Desbordamiento horizontal | No en ninguno de los cuatro tamaños |
| Commits / push / despliegue | Ninguno |

Capturas por tamaño: `cielo-1920x1080.png`, `cielo-1366x768.png`, `cielo-834x1112.png`, `cielo-390x844.png`. Revisé las cuatro: el cielo se mantiene azul noche, sin costuras, y el globo, las etiquetas y la interfaz no cambiaron.

---

## I. Conflicto documentado y limitaciones

1. **`r90` no se puede cumplir sin tocar la nebulosa.** Dos variantes temporales lo demuestran:
   - Gradiente a 0 (nebulosa intacta): campo 39 B, `r90` 222 px.
   - Nebulosa a 0 (gradiente intacto): campo 37 B, `r90` 225 px.
   Es decir: cada capa, por separado, ya deja el cielo por encima del umbral de `r90` hasta que la máscara lo apaga. Reducir el gradiente no arregla la métrica. El criterio de 140 px solo lo cumplía el cielo negro de la etapa C. No reduje la nebulosa ni el brillo de las estrellas para forzarlo.
2. **La identidad del abismo no aparece en pantalla.** `#030817` es la base exacta del gradiente, pero `centerGlow` (peso 0.03 sobre un `smoothstep` que abarca casi todo el cielo) y la nebulosa siempre suman algo. El mínimo visible es `#061A28` (nebulosa sola) y el campo típico es `#072434`. Para ver `#030817` literal habría que cambiar el alcance del `smoothstep`, reducir la nebulosa o sacar el fondo del tone mapping: las tres cosas están fuera de esta autorización.
3. **El cielo queda 30 B más claro que la página en el centro y 2 B en el borde.** No hay costura, pero el óvalo del canvas se insinúa con luz suave en lugar de con sombra.
4. **`r90` con base de protocolo** (272 px) sigue por encima de 140. Si el criterio se mantiene con esa base, conviene revisar el protocolo, no el color: la ventana de fondo está bajo la máscara.
5. **Rendimiento:** no medible. Chrome headless usa SwiftShader; no afirmo FPS reales de GPU.
6. **Sin pruebas de atmósfera, T3 ni perfiles distintos de T0.** Solo se capturó T0 y un solo instante (00:16 UTC, 2026-12-13).

---

## J. Evidencias

Carpeta `evidencia-fase4b-2-calibracion-cielo/`:

| Archivo | Qué muestra |
|---|---|
| `cielo-1920x1080.png`, `cielo-1366x768.png`, `cielo-834x1112.png`, `cielo-390x844.png` | Estado calibrado en los cuatro tamaños. |
| `diagnostico-sin-mascara-1920x1080.png` | Cielo sin la máscara CSS: es la fuente de las mediciones del campo. |
| `recorte-cielo-derecho-1920.png` | Detalle del cielo a la derecha del planeta: gradiente, estrellas y dither. |
| `comparativa-limbo-3estados.png` | Recorte del limbo, 500×300: 0.15 \| 0.03 sin conversión \| C′′. |
| `comparativa-capas-cielo.png` | 460×300 por panel: sin gradiente \| sin nebulosa \| calibrado. |
| `variante-sin-gradiente-1920x1080.png`, `variante-sin-nebulosa-1920x1080.png` | Capturas de las dos variantes temporales. |
| `verificacion-1920x1080.png`, `verificacion.json` | Carga limpia, costura medida por filas, un canvas, consola vacía. |
| `mediciones.json` | Protocolo, mediciones, puntos, perfiles y conteo de estrellas. |
| `variantes-diagnostico.json` | Comparación de los tres estados y de las dos variantes. |
| `capturas-meta.json`, `consola.json` | Condiciones de captura por tamaño y consola. |

---

## K. Confirmaciones

- Solo se modificó `src/app/pages/seccion3/atlas/engine/space.ts` en el producto.
- `centerGlow` sigue en 0.03. No se cambió ningún parámetro de nebulosa ni de estrellas, ni el brillo de nada, para ajustar las mediciones.
- No se modificaron `globe-material.ts`, `scene-builder.ts`, `quality.ts`, `post-processing.ts`, el fondo CSS, la exposición, el planeta, el portal, la interfaz, la navegación, el catálogo, los vídeos, `/seccion1` ni `/seccion2`.
- No se desactivó ACES ni se tocó el composite pass.
- No se implementó la atmósfera día/noche ni cambios para T3.
- No se añadió ninguna capa de fondo.
- No hubo commits, pushes ni despliegues.
- No se declara cerrada la Fase 4B-2.

## L. Estado

El trabajo se detiene aquí. No se inicia la etapa atmosférica ni la etapa responsive. Queda a la espera de revisión: (a) si se acepta el cielo actual con `r90` = 272 px y se corrige el protocolo, o (b) si se autoriza revisar la nebulosa o el alcance del `smoothstep` para bajar ese valor, que es la única vía que queda dentro de `space.ts`.
