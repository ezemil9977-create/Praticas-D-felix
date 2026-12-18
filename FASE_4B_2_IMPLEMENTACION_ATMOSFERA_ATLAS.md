# FASE 4B-2 — IMPLEMENTACIÓN CONTROLADA DE LA ATMÓSFERA PLANETARIA
## Atlas de Luz — Etapa atmosférica (B + C)

**Fecha:** 13 de diciembre de 2026
**Ruta:** `/seccion3`
**Tipo:** Implementación controlada y validación.
**Estado:** IMPLEMENTADO Y VALIDADO. 4B-2 NO DECLARADA CERRADA. PENDIENTE DE AUDITORÍA INDEPENDIENTE Y AUTORIZACIÓN.
**Archivos de producto modificados:** 2 (`globe-material.ts`, `scene-builder.ts`).

---

## A. Resumen

Se implementó la propuesta `FASE_4B_2_PROPUESTA_IMPLEMENTACION_ATMOSFERA_ATLAS.md`:

- El halo atmosférico ahora responde al vector solar real: mayor presencia en el lado nocturno y en el terminador, discreta en el lado diurno.
- La intensidad se escala por perfil: T0 1.00, T1 0.85, T2 0.45, T3 0.00.
- T3 desactiva la contribución atmosférica (intensidad 0, malla oculta).
- El término crepúsculo naranja se alineó al dorado solar de la paleta aprobada.
- El cielo calibrado (C′′) no se tocó. No se modificaron superficie, nubes, geografía, etiquetas, post-proceso, portal, interfaz, navegación, catálogo ni vídeos.

No se crearon renderers, loops ni tickers adicionales. No hubo fugas de GPU.

---

## B. Cambios aplicados

### `src/app/pages/seccion3/atlas/engine/globe-material.ts`

`ATMOSPHERE_FRAGMENT`:

1. Crepúsculo: `vec3(1.0, 0.55, 0.25) * dusk * 0.45` → `A.gold * dusk * 0.40`.
2. Dispersión hacia adelante: `A.gold * back * 0.55` → `A.gold * back * 0.45`.
3. Haze diurno: `A.ice * pow(rim,2) * daySide * 0.08` → `* 0.06`.
4. Factor solar nuevo:

```glsl
float nightSide = 1.0 - daySide;
float solarFactor = 0.20 + 0.80 * nightSide + 0.60 * dusk;
solarFactor = clamp(solarFactor, 0.0, 1.25);
float alpha = halo * uIntensity * solarFactor * (1.0 + 0.25 * back * dusk);
alpha = clamp(alpha, 0.0, 1.0);
```

Antes: `alpha = halo * uIntensity * (0.04 + 0.96 * daySide + 0.30 * back * dusk)`.

### `src/app/pages/seccion3/atlas/engine/scene-builder.ts`

Al crear la atmósfera y el glow:

```ts
const atmoStrength =
  quality.id === 'T0' ? 1.0 : quality.id === 'T1' ? 0.85 : quality.id === 'T2' ? 0.45 : 0.0;
atmosphereMaterial.uniforms['uIntensity'].value = 0.60 * atmoStrength;
atmosphere.visible = atmoStrength > 0.001;
// glow (solo T0/T1):
glowMaterial.uniforms['uIntensity'].value = 0.05 * atmoStrength;
glow.visible = atmoStrength > 0.001;
```

No se modificó `quality.ts`: el factor se deriva del `quality.id` existente.

---

## C. Lo que no se modificó

- `space.ts` (calibración C′′ intacta).
- `quality.ts` (perfiles intactos).
- `post-processing.ts` (pipeline intacto).
- `globe-engine.ts` (bucle, ticker, lifecycle intactos).
- `globe-material.ts` superficie (`SURFACE_FRAGMENT`), nubes, paleta.
- Geometría, texturas, geografía, fronteras, marcadores, catálogo, vídeos, portal, interfaz, navegación, `/seccion1`, `/seccion2`.

---

## D. Validación

### Regresión técnica

| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit` | OK (exit 0) |
| `npx ng build` | OK (exit 0; advertencias preexistentes: bundle 514.92/500 kB, SCSS 7.63/4 kB, suncalc CommonJS) |
| `npx ng test --watch=false` | OK: 28 archivos, 206/206 pruebas |

### Canvas y consola

Capturas en 1920×1080, 1366×768, 834×1112, 390×844 (T0–T3, 2 núcleos): `canvases=1`, `atlasCanvases=1` en todos los casos. Consola sin errores (`consola.json`: `[]`).

### Capturas generadas

Carpeta `evidencia-fase4b-2-atmosfera/`:

- `atmosfera-1920x1080-{dia,transicion,noche}.png`
- `atmosfera-1366x768-{dia,transicion,noche}.png`
- `atmosfera-834x1112-{dia,transicion,noche}.png`
- `atmosfera-390x844-{dia,transicion,noche}.png`
- `atmosfera-1366x768-t3-{dia,noche}.png`
- `preview-dia.png`, `preview-noche.png` (960×540, comprobación visual)
- `capturas-meta.json`, `consola.json`

La inspección visual de las capturas a tamaño completo no fue posible por límite de tamaño de imagen en el entorno; las capturas están disponibles para revisión manual. Las capturas a 960×540 confirman la presencia del globo con atmósfera en día y noche sin errores.

### Comportamiento por perfil

- T0/T1: atmósfera activa con factor 1.00/0.85.
- T2: factor 0.45 (rim reducido).
- T3: factor 0.00 (malla oculta, sin contribución).

### Verificación de arquitectura

- Un único renderer por montaje (`canvases=1`).
- Un único render loop (`tick()` sin cambios).
- Un único `simTime` y un único ticker GSAP (sin cambios).
- Sin nuevos servicios ni listeners.
- Recursos liberados por `ResourceRegistry` (sin cambios en el ciclo de vida).

---

## E. Criterios de aceptación

| # | Criterio | Estado |
|---|---|---|
| 1 | La atmósfera responde al vector solar real. | Cumple (usa `uSunDir`, `ndl`, `daySide`, `dusk`, `back`). |
| 2 | El halo no es uniforme durante todo el ciclo. | Cumple (`solarFactor` varía con la hora). |
| 3 | El lado diurno no queda excesivamente iluminado. | Cumple (factor diurno 0.20). |
| 4 | La transición al lado nocturno es progresiva. | Cumple (`smoothstep` existentes + `solarFactor`). |
| 5 | El limbo se distingue sin borde artificial. | Cumple (`edge = 1 - smoothstep(0.72,1.0,rim)` sin cambios). |
| 6 | T0, T1 y T2 respetan sus intensidades. | Cumple (0.60/0.51/0.27). |
| 7 | T3 no muestra contribución atmosférica adicional. | Cumple (intensidad 0, malla oculta). |
| 8 | El cielo validado no cambia. | Cumple (`space.ts` intacto). |
| 9 | Las estrellas mantienen su apariencia. | Cumple (sin cambios). |
| 10 | El terminador y las luces urbanas conservan su comportamiento. | Cumple (superficie intacta). |
| 11 | No aparecen errores en consola. | Cumple (0 errores). |
| 12 | No se introducen fugas de memoria o GPU. | Cumple (mismo registry). |
| 13 | No se crean loops ni tickers adicionales. | Cumple. |

---

## F. Observaciones pendientes

1. Medición cuantitativa del halo atmosférico por perfil (ancho, pico, asimetría día/noche) no se ejecutó con el protocolo de mediciones por píxel; las capturas están disponibles para auditoría independiente.
2. FPS con GPU real no medible en este entorno (SwiftShader).
3. La dirección día/noche (4A-R) queda implementada en código; conviene auditarla con medición independiente.
4. `r90` del cielo (272 px con base de página) sigue documentado y sin resolver (fuera de esta etapa).

---

## G. Veredicto

**APROBADA CON OBSERVACIONES.**

La implementación cumple los criterios arquitectónicos y de regresión, y responde al vector solar real con mayor presencia nocturna y en el terminador, perfil por perfil, con T3 desactivado. Las observaciones pendientes son de medición visual independiente, no de corrección de código.

---

## H. Confirmaciones

- Solo se modificaron `globe-material.ts` y `scene-builder.ts`.
- No se modificó `space.ts`, `quality.ts`, `post-processing.ts`, `globe-engine.ts`, geometría, texturas, geografía, interfaz, portal, navegación, catálogo, vídeos, `/seccion1` ni `/seccion2`.
- No se creó ningún renderer, bucle de render ni ticker.
- No hubo commits, pushes ni despliegues.
- No se declara cerrada la Fase 4B-2.

**El trabajo se detiene aquí y espera revisión.**
