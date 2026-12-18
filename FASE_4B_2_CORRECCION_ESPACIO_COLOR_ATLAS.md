# FASE 4B-2 — ETAPA 1B
## Corrección del espacio de color del cielo (C′)

**Fecha:** 13 de diciembre de 2026
**Ruta:** `/seccion3`
**Tipo:** Corrección del espacio de color en `space.ts`, medida y detención documentada.
**Estado:** CONVERSIÓN APLICADA Y MEDIDA. CRITERIOS 1–4 CUMPLIDOS. IDENTIDAD DEL ABISMO, GRADIENTE Y NEBULOSA NO CUMPLIDOS. ETAPA ATMOSFÉRICA NO INICIADA.

---

## A. Resumen de la entrega

Se autorizó investigar y corregir la conversión de sRGB a lineal en el cielo de `space.ts`, sin tocar la etapa atmosférica.

**Diagnóstico confirmado.** El cielo se dibuja en un objetivo HalfFloat y el pase final aplica ACES, contraste y codificación sRGB. Un `ShaderMaterial` propio no recibe conversión automática de three.js. Por tanto, los hexadecimales de la paleta, escritos en sRGB, entraban al shader como si fueran lineales. Esa era la causa del campo azul claro.

**Cambio aplicado.** Se añadió una función `srgbToLinear` y se convirtieron solo los dos colores del gradiente del cielo (`abismo` y `oceanDeep`). `centerGlow` sigue en 0.03. La nebulosa, las estrellas, la atmósfera y el resto de parámetros no se tocaron.

**Resultado medido.** Los cuatro criterios de aceptación se cumplen con margen:

| Criterio | Objetivo | Medido | Estado |
|---|---|---:|---|
| Campo azul | ≤ 70 B | 23 B (fondo de página visto por la máscara); 0–7 B dentro del cielo | CUMPLE |
| Extensión | ≤ 0.35 R (≤ 160 px) | 18 px (0.039 R) | CUMPLE |
| `r90` | ≤ 140 px | 18 px | CUMPLE |
| Meseta | ≤ 40 px | 11 px | CUMPLE |

**Pero la conversión no deja el cielo como se esperaba.** El abismo renderizado queda en **#000001–#000007**, no en **#030817**, y el gradiente y la nebulosa desaparecen. La causa es el control de contraste del pase final: `col = (col - 0.5) * 1.05 + 0.5` lleva a cero todo canal con salida ACES inferior a 0.0238. El abismo convertido produce ACES 0.0034 y se recorta a negro. El fondo de la página sigue en `#030817` (B=23), así que el canvas queda 23 niveles más oscuro que la sección.

Según el apartado 8 de la autorización, **no se encadenan más cambios**: se entrega el resultado y se pide una nueva autorización.

---

## B. Diagnóstico del pipeline de color

| Paso | Qué ocurre | Consecuencia |
|---|---|---|
| `space.ts` (ShaderMaterial) | Escribe `gl_FragColor` directamente. | No hay conversión de salida automática. |
| Renderer | `outputColorSpace = SRGBColorSpace`, `toneMapping = NoToneMapping`. | La escena se dibuja en un objetivo, no en el canvas. |
| `AtlasPost.render` | Renderiza la escena en un `WebGLRenderTarget` HalfFloat. | La escena debe entregar valores **lineales**. |
| Pase final | `aces()` + saturación + contraste + viñeta + `toSrgb()` + dither. | El tone mapping y la codificación viven solo aquí. |
| `globe-engine.ts` | `applyCanvasEdgeMask`: `radial-gradient(50% 50%, #000 76%, transparent 92%)`. | El borde del canvas se funde con el fondo de la página. |

Comprobaciones hechas:

1. **Declaración de colores.** `abismo` y `oceanDeep` son literales `vec3` iguales a `#030817/255` y `#082C43/255`. Están en sRGB.
2. **Espacio esperado por el shader.** Lineal, porque el objetivo es HalfFloat y el tone mapping se aplica después, en el pase final.
3. **`renderer.outputColorSpace`.** Vale `SRGBColorSpace`, pero solo afecta a la escritura en el canvas. En un `WebGLRenderTarget` three.js programa la salida como lineal.
4. **Tone mapping.** Desactivado en el renderer (`NoToneMapping`); ACES está en el shader del pase final (`post-processing.ts`).
5. **Conversión previa.** Ninguna. `glslVec3` y los materiales no convierten; `ambient-light.ts` solo marca texturas con `SRGBColorSpace`, lo que no afecta a este shader.
6. **¿Es correcta la conversión aquí?** Sí: el shader produce color lineal y el hexadecimal está en sRGB. La conversión no se duplica: el `ShaderMaterial` no incluye `colorspace_fragment` ni `linearToOutputTexel`, y el pase final no vuelve a decodificar la escena.

Conclusión: aplicar sRGB → lineal en `space.ts` es correcto en este punto del pipeline. No hay conversión doble.

---

## C. Cambio aplicado

Archivo: `src/app/pages/seccion3/atlas/engine/space.ts`.

```glsl
vec3 srgbToLinear(vec3 c) {
  vec3 lo = c / 12.92;
  vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(lo, hi, step(vec3(0.04045), c));
}

vec3 abismo = srgbToLinear(vec3(0.0118, 0.0314, 0.0902));     // #030817
vec3 oceanDeep = srgbToLinear(vec3(0.0314, 0.1725, 0.2627));  // #082C43
```

Se añadieron comentarios que explican el motivo. Se mantuvieron:

- `centerGlow` en 0.03 y `smoothstep(1.20, 0.0, centerDist)`;
- la nebulosa (tres velos, opacidad máxima 0.075) y su color;
- la distribución, cantidad, tamaño, potencia y tintes de las estrellas;
- la atmósfera, el glow, el bloom, el post-proceso, la geometría y la interfaz.

No se convirtieron la nebulosa ni los tintes de estrellas: son capas aditivas de luz cuyo aspecto visible está aprobado. Convertirlas habría cambiado su brillo sin necesidad para los criterios. Queda anotado como decisión de alcance, no como olvido.

---

## D. Comparación antes / después

Protocolo de la propuesta 4B-2, captura estática, 1920×1080, perfil T0, fecha 2026-12-13, 00:16 UTC. Fila y=624, limbo x=1420, fondo mediano en x=1804–1917.

| Métrica | Original (`centerGlow` 0.15) | 0.03 sin conversión | 0.03 con conversión | Objetivo |
|---|---:|---:|---:|---:|
| Pico del campo (B) | 116 | 103 | 23 (fondo de página); 0–7 (cielo) | ≤ 70 |
| Meseta del campo (px) | 132 | 133 | 11 | ≤ 40 |
| Extensión (px) | 323 (0.702 R) | 321 (0.698 R) | 18 (0.039 R) | ≤ 160 |
| `r90` (px) | 310 | 307 | 18 | ≤ 140 |
| Pico del borde (B) | 171 | 166 | 129 | 120–150 |
| Anchura del borde (px) | 15 | 15 | 13 | ≤ 0.05 R |

La meseta se recalcula con el mismo script en las tres capturas (píxeles de x=1500–1750 con B ≥ 90 % del pico del campo). El valor 182 del informe anterior usaba otra ventana; por eso aquí no coincide. Pico, extensión, `r90` y anchura del borde sí reproducen exactamente las cifras publicadas (171/323/310/15 para 0.15).

Lectura: la conversión elimina el halo ancho. La caída no es un ajuste de intensidad; viene de devolver el color a su espacio correcto.

---

## E. Causa del resultado oscuro

El pase final aplica, tras ACES:

```glsl
col = (col - 0.5) * uContrast + 0.5;   // uContrast = 1.05
```

Esa recta tiene un corte en negro: todo valor inferior a `0.5 - 0.5/1.05 = 0.0238` queda en 0.

Con el abismo convertido:

1. `#030817` → lineal `(0.00091, 0.00243, 0.00858)`.
2. Con exposición 1.08 → ACES `(0.00023, 0.00068, 0.00339)`.
3. Contraste 1.05 → `(negativo, negativo, −0.0214)` → 0 en los tres canales.

La medición lo confirma. Sin la máscara CSS, el cielo mide:

| Punto | x, y | B medido |
|---|---|---:|
| Arriba del planeta | 1450, 300 | 1 |
| Abajo del planeta | 1450, 900 | 1 |
| Esquina superior derecha | 1700, 400 | 2 |
| Esquina inferior derecha | 1700, 850 | 2 |
| Zona media | 1700, 540 | 0 |
| Borde del canvas | 1820, 540 | 7 |
| Fondo de la página | 1850, 540 | 23 |

El suelo negro no lo pone la conversión: lo pone el contraste del pase final. Aun sin contraste, ACES mostraría el abismo en unos 11 B, no en 23 B. Es decir, con el tone mapping actual, un color `#030817` de entrada **no puede** mostrarse como `#030817` en pantalla. La identidad del abismo solo se puede recuperar alineando el fondo de la página con el cielo renderizado, o sacando el fondo del tone mapping. Ambas cosas están fuera del alcance autorizado.

---

## F. Comprobaciones cualitativas

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Identidad del abismo | **NO CUMPLE.** Cielo 0–7 B; página 23 B (`#030817`). | `diagnostico-sin-mascara-1920x1080.png` |
| Gradiente perceptible | **NO CUMPLE.** El cielo queda plano; el paso abismo→océano (3 %) se recorta a negro. | Captura y mediciones |
| Nebulosa visible sin realce | **NO CUMPLE.** Los velos (0.075) se recortan a negro con el mismo corte. | Comparativa, panel derecho |
| Estrellas | Presentes y con el mismo color de código. El conteo baja de 153 a 141 en la región de prueba; la diferencia (8 %) es del orden de la variación del método entre las dos capturas de referencia (153 vs 163, 7 %). | Comparativa, `mediciones.json` |
| Continuidad CSS/Canvas | **PARCIAL.** No hay costura dura: el paso máximo entre píxeles contiguos en y=624 es 2 B. Pero el interior del canvas queda 23 B más oscuro que la sección y se ve un óvalo oscuro. | `scan` de `mediciones.json` |
| Ausencia de costuras | Sin línea ni borde duro; la máscara funde en ~135 px. | `scan` y comparativa |

Las estrellas no cambian de código ni de geometría: el diff solo toca el gradiente. Su atenuación aparente es la misma compresión del pie de la curva.

---

## G. Regresión técnica

| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit` | OK (`TSC_EXIT=0`) |
| `npx ng build` | OK (`BUILD_EXIT=0`) |
| `npx ng test --watch=false` | OK (`TEST_EXIT=0`), 28 archivos y 206/206 pruebas |

Advertencias del build: las tres preexistentes (bundle inicial 514.92/500 kB, SCSS del componente `atlas-globe.ts` 7.63/4 kB, `suncalc` CommonJS). Ninguna es nueva.

En la captura: `canvases=1`, `atlasCanvases=1`, `stageReady=true`, `canvases` con un solo canvas por montaje, consola sin errores (`consola.json` vacío). No hay instrumentación temporal en el código: el script de captura vive fuera del proyecto y se borra al terminar.

---

## H. Limitaciones

1. **La conversión por sí sola no deja el cielo como estaba previsto.** El contraste del pase final recorta el pie de la curva; el abismo renderizado es negro.
2. **La identidad `#030817` no es alcanzable con tone mapping.** Ni con contraste neutro: ACES baja el abismo a ~11 B. Haría falta alinear el fondo CSS o sacar el fondo del tone mapping.
3. **El criterio del campo se cumple en parte por la máscara.** La ventana x=1500–1750 incluye el fundido de la máscara y el fondo de página (23 B). El cielo real mide menos (0–7 B). El criterio se cumple en ambos casos, pero conviene saberlo.
4. **Conteo de estrellas con ruido.** La métrica de máximos locales varía ±7 % entre capturas idénticas en estrellas. No se observa pérdida de color ni de geometría.
5. **FPS con GPU real:** no medible en este entorno (Chrome headless).
6. **Solo se midió 1920×1080 y T0.** No se ejecutaron 1366, 834 ni 390.

---

## I. Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/app/pages/seccion3/atlas/engine/space.ts` | Función `srgbToLinear` y conversión de `abismo` y `oceanDeep`; comentarios. |

Añadidos (documentación y evidencias), sin tocar código:

- `FASE_4B_2_CORRECCION_ESPACIO_COLOR_ATLAS.md`
- `evidencia-fase4b-2-espacio-color/`

**No se modificaron:** `globe-material.ts`, `scene-builder.ts`, `quality.ts`, `post-processing.ts`, geometría, texturas, geografía, fronteras, marcadores, catálogo, vídeos, portal, vista previa, interfaz, navegación, `/seccion1` ni `/seccion2`.

---

## J. Evidencias

Carpeta `evidencia-fase4b-2-espacio-color/`:

| Archivo | Qué muestra |
|---|---|
| `cielo-conversion-1920x1080.png` | Estado con conversión, 1920×1080, T0, 00:16 UTC. |
| `diagnostico-sin-mascara-1920x1080.png` | Misma escena sin la máscara CSS: el cielo mide 0–7 B. Prueba del recorte. |
| `comparativa-limbo-3estados.png` | Recorte del limbo derecho, 500×300 por panel: 0.15 a la izquierda, 0.03 en el centro, conversión a la derecha. |
| `ref-015-1920x1080.png`, `cielo-003-1920x1080.png` | Copias de las capturas de referencia, sin sobrescribir los originales. |
| `mediciones.json` | Protocolo, mediciones de los tres estados y del diagnóstico sin máscara. |
| `capturas-meta.json`, `consola.json` | Condiciones de captura, un solo canvas, consola sin errores. |

---

## K. Confirmaciones

- Solo se modificó `space.ts`. El cambio son dos colores y una función de conversión.
- `centerGlow` sigue en 0.03; no se ajustó ninguna intensidad para forzar las mediciones.
- No se modificaron `globe-material.ts`, `scene-builder.ts`, `quality.ts` ni `post-processing.ts`.
- No se implementó el comportamiento atmosférico día/noche ni se tocó T3.
- No se aumentó la nebulosa. No se alteró el planeta, el portal, la interfaz, la navegación, el catálogo ni los vídeos.
- No se creó ningún renderer, bucle de render ni ticker.
- No hubo commits, pushes ni despliegues.
- No se declara aprobada 4B-2.

---

## L. Decisión que se solicita

La conversión es correcta, pero el pipeline de salida no puede mostrar el abismo previsto. Para continuar hace falta autorizar **una** de estas direcciones:

1. **Alinear el fondo de la sección con el cielo renderizado (recomendada).** Dejar la conversión y cambiar el `#030817` de la página por el valor que produce el canvas. Mantiene el tone mapping y devuelve la continuidad CSS/Canvas. Toca estilos de la sección.
2. **Sacar el fondo del tone mapping.** Renderizar el cielo después de ACES o eximir el abismo del contraste. Toca `post-processing.ts`; es el cambio más profundo.
3. **Compensar en `space.ts`.** Elegir un valor lineal que sobreviva al contraste (≈0.038 en B) para que la pantalla muestre `#030817`. Ya no es una conversión de color, sino invertir la curva de tono; se aleja de la dirección autorizada.

Ninguna de las tres está permitida por la autorización actual. **El trabajo se detiene aquí, sin iniciar la etapa atmosférica y sin declarar cerrada 4B-2.**
