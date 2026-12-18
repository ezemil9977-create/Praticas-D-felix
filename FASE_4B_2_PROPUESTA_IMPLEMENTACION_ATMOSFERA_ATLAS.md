# FASE 4B-2 — PROPUESTA DE IMPLEMENTACIÓN DE LA ATMÓSFERA PLANETARIA
## Atlas de Luz — Etapa atmosférica (diagnóstico y propuesta)

**Fecha:** 13 de diciembre de 2026
**Ruta:** `/seccion3`
**Tipo:** Diagnóstico técnico y propuesta. **Sin cambios de código de producto en esta etapa.**
**Estado:** PROPUESTA PENDIENTE DE IMPLEMENTACIÓN CONTROLADA
**Archivo base preservado:** `src/app/pages/seccion3/atlas/engine/space.ts` (calibración C′′ validada, sin tocar).

---

## 1. Base que se preserva

- Conversión sRGB → lineal y `displayToScene` en `space.ts` (C′′).
- `centerGlow` en 0.03.
- Campo azul 53 B, extensión 306 px, meseta 0 px, costura 2–3 B.
- Nebulosa (opacidad máx. 0.075) y estrellas sin cambios.
- Pipeline de color (`post-processing.ts`) sin cambios.
- 206/206 tests aprobados.
- `r90`: 272 px con base de página / 39 px con base del propio cielo (documentado, no se corrige aquí).

**No se recalibra el cielo para facilitar la atmósfera.**

---

## 2. Diagnóstico del estado actual

### 2.1 Cálculo del vector solar

- `core/solar-engine.ts`: `sunDirectionForInstant(instant)` usa NOAA (declinación + longitud del punto subsolar) y `latLngToVec3` para devolver un vector unitario en los ejes del globo (+Y norte, 0,0 → +Z, 90°E → +X).
- `bridge/atlas-bridge.service.ts`: mantiene `simTimeMs` (reloj único) y llama `engine.setSunDirection(sunDirectionForInstant(...))` en `setSimTime` y al montar.
- `engine/globe-engine.ts`: `setSunDirection(direction)` copia el vector y llama `applySunDirection(surface, atmosphere, direction, { glow, clouds })`.
- `engine/sun-light.ts`: normaliza y escribe `uSunDir` en los uniforms de superficie, atmósfera, glow y nubes. **No hay astronomía en el shader.**

### 2.2 Cálculo del terminador

- En `globe-material.ts`, `SURFACE_FRAGMENT`: `ndl = dot(n, sun)`; `day = smoothstep(-0.08, 0.09, ndl)`; `dusk = smoothstep(-0.15, -0.01, ndl) * (1 - smoothstep(0.0, 0.10, ndl))`. La banda de crepúsculo es suave, sin línea dura.
- El terminador lo produce la superficie, no la atmósfera. **No se toca.**

### 2.3 Componentes del halo atmosférico

Malla `atlas-atmosphere` (esfera `PLANET_RADIUS * 1.035`, `BackSide`, `AdditiveBlending`), material `createAtmosphereMaterial('rim')`:

- `rim = 1 - abs(dot(normal, viewDir))`.
- `edge = 1 - smoothstep(0.72, 1.0, rim)` (alfa cae a cero antes del borde geométrico).
- `halo = pow(rim, uPower) * edge`.
- `daySide = smoothstep(-0.28, 0.42, ndl)`.
- `dusk = smoothstep(-0.38, 0.02, ndl) * (1 - smoothstep(0.02, 0.38, ndl))`.
- `back = pow(max(dot(away, sun), 0), 5)` (dispersión hacia adelante).
- Color: `mix(uColorNight, uColorDay, daySide)` + naranja crepúsculo + dorado `back` + energía oceánica `dusk` + bioluminiscencia nocturna + hielo diurno.
- `alpha = halo * uIntensity * (0.04 + 0.96 * daySide + 0.30 * back * dusk)`.

Malla `atlas-glow` (esfera `PLANET_RADIUS * 1.08`, mismo material con `kind='glow'`, intensidad 0.05, power 4.0), solo si `quality.outerGlow` (T0/T1).

### 2.4 Borde físico vs bloom

- El borde atmosférico es la malla `atlas-atmosphere` (rim). Anchura ~15 px (0.033 R), pico ~147 B.
- El bloom (`post-processing.ts`) solo afecta a las estrellas y al borde en <0.23 B de media. **No explica el halo ancho** (prueba A/B previa).
- El halo ancho era el cielo (corregido por C′′). La atmósfera solo aporta el borde fino.

### 2.5 Relación con perfiles T0–T3

- `quality.ts`: `outerGlow` true en T0/T1, false en T2/T3. `bloom` true en T0/T1.
- **Problema:** la malla `atmosphere` (rim) se crea siempre en `scene-builder.ts` y su intensidad no depende del perfil. En T3 el rim sigue activo, contradiciendo la dirección.
- `quality.ts` no tiene campo de fuerza atmosférica.

### 2.6 Uniformes y ticker

- Un único `simTime` (bridge), un único `gsap.ticker` (`frame-loop.ts` → `addFrameTask`), un único render loop (`tick()` en `globe-engine.ts`).
- Los uniformes solares se escriben en `setSunDirection` (fuera del loop, por evento). No se crean listeners nuevos.
- La atmósfera consume `uSunDir`, `uIntensity`, `uPower`, `uColorDay`, `uColorNight` existentes.

### 2.7 Recursos a liberar

- `dispose()` del motor: `disposeScene()` libera la escena vía `ResourceRegistry` (geometrías, materiales, texturas, render targets). La atmósfera usa el mismo registry; no crea recursos fuera de él. No hay fugas nuevas si se mantiene ese patrón.

### 2.8 Comportamiento previo de la atmósfera (prueba A/B)

- Campo azul ancho: provenía del cielo, no de la atmósfera.
- Glow: variación media 4.53 B en el borde, 0 en el campo.
- Bloom: 0 en el campo, 1.38 B de media en estrellas.
- Atmósfera: borde fino ~15 px.
- En T3 la atmósfera seguía activa (debe corregirse).
- Alpha actual: más visible de día (0.96) que de noche (0.04): **contradice la dirección** (día discreto, noche visible).

---

## 3. Modelo atmosférico propuesto

### 3.1 Variables de entrada

- `uSunDir` (vec3 unitario, real).
- `ndl = dot(normal, sun)` (elevación solar local por fragmento).
- `daySide = smoothstep(-0.28, 0.42, ndl)` (0 noche → 1 día).
- `dusk` (banda de terminador).
- `rim`, `viewDir`, `back` (dispersión hacia adelante).

### 3.2 Intensidad solar

Reemplazar el factor `(0.04 + 0.96 * daySide + 0.30 * back * dusk)` por un factor que dé más presencia a la noche y al terminador, y menos al día:

```
nightSide = 1.0 - daySide
solarFactor = 0.20 + 0.80 * nightSide + 0.60 * dusk
```

- Noche: 1.00
- Día: 0.20
- Terminador: ~1.20 (acotado por la multiplicación con `uIntensity`)

Así el halo no es uniforme y el lado diurno queda discreto.

### 3.3 Intensidad por perfil

Multiplicador sobre la base del rim (0.60) y del glow (0.05):

| Perfil | Factor | rim efectivo | glow efectivo |
|---|---:|---:|---:|
| T0 | 1.00 | 0.60 | 0.05 |
| T1 | 0.85 | 0.51 | 0.0425 |
| T2 | 0.45 | 0.27 | — (sin glow) |
| T3 | 0.00 | 0.00 | — (sin glow) |

T3: intensidad 0 y malla oculta (`visible = false`). El cielo, el gradiente, la nebulosa y las estrellas permanecen.

### 3.4 Distribución radial

Sin cambios: `rim`, `edge`, `halo` actuales. El `smoothstep(0.72, 1.0, rim)` evita el anillo duro. No se añade máscara radial fija.

### 3.5 Dirección cromática

Paleta aprobada (atlas-palette.ts):

- Abismo `#030817`, océano profundo `#082C43`, energía oceánica `#087E91`, bioluminiscencia `#39D6D0`, hielo `#A7DCE5`, dorado solar `#D4A857`.

Cambios cromáticos propuestos en `ATMOSPHERE_FRAGMENT`:

- `uColorDay` = hielo (ya).
- `uColorNight` = océano profundo (ya).
- Término crepúsculo naranja `vec3(1.0, 0.55, 0.25)` → dorado solar `A.gold` (evita naranja ajeno).
- Mantener energía oceánica en el terminador, bioluminiscencia en el borde nocturno, hielo en el limbo diurno.

No se introducen violetas ni naranjas ajenos.

### 3.6 Influencia de cámara

Sin cambios. `viewDir` ya modula `rim`. No se añaden uniformes de cámara.

---

## 4. Uniformes

Existentes (sin cambios de nombre):

- `uColorDay`, `uColorNight`, `uSunDir`, `uIntensity`, `uPower`.

Cambios:

- `uIntensity` se escala por el factor de perfil en `scene-builder.ts` al crear el material (T0 0.60, T1 0.51, T2 0.27, T3 0.00).
- No se añaden nuevos uniformes. El factor solar vive en el shader (derivado de `uSunDir`).

---

## 5. Estrategia de integración

- Three.js permanece en `atlas/engine/`.
- Angular se comunica vía `AtlasBridgeService` (sin cambios).
- Un único `simTime`, un único ticker GSAP, un único renderer, un único render loop.
- La atmósfera consume `uSunDir` y `uIntensity` existentes.
- No se crean servicios paralelos de iluminación ni listeners nuevos.
- Recursos vía `ResourceRegistry` (sin fugas).

Cambios de código (Etapa B):

1. `globe-material.ts`: `ATMOSPHERE_FRAGMENT`:
   - `solarFactor` nocturno/terminador.
   - `alpha = halo * uIntensity * solarFactor` (acotado).
   - Término crepúsculo naranja → dorado solar.
2. `scene-builder.ts`: escalar `uIntensity` del rim y del glow por el factor de perfil; ocultar las mallas si el factor es 0.
3. No se modifica `quality.ts`, `post-processing.ts`, `space.ts`, `globe-engine.ts`.

---

## 6. Riesgos

1. Noche demasiado apagada o demasiado artificial: medir asimetría.
2. Bandas por el techo HDR: usar rodilla suave (sin cambios de post-proceso).
3. T3 sin atmósfera: el limbo puede quedar duro; verificar borde del planeta.
4. Regresión visual del planeta: el material de superficie no se toca.
5. FPS: no medible con GPU real en este entorno (SwiftShader).

---

## 7. Archivos que se modificarían

| Archivo | Cambio |
|---|---|
| `src/app/pages/seccion3/atlas/engine/globe-material.ts` | Alpha nocturno/terminador, color crepúsculo → dorado, acotación. |
| `src/app/pages/seccion3/atlas/engine/scene-builder.ts` | Escalado de `uIntensity` por perfil; visibilidad de mallas. |

**No se modificarían:** `space.ts`, `quality.ts`, `post-processing.ts`, `globe-engine.ts`, superficie, nubes, geografía, etiquetas, interfaz, portal, navegación, catálogo, vídeos, `/seccion1`, `/seccion2`.

---

## 8. Pruebas de validación

- TypeScript: `npx tsc --noEmit`.
- Build: `npx ng build`.
- Tests: `npx ng test --watch=false` (206/206).
- Un canvas por montaje en 1920×1080, 1366×768, 834×1112, 390×844.
- Consola sin errores.
- Capturas: día, transición día/noche, noche, vista general, detalle del limbo.
- T0/T1/T2/T3 con atmósfera activa según factor; T3 sin contribución.
- Comparación con estado anterior y con atmósfera desactivada.
- Verificación de que el cambio de perfil no reconstruye la escena.

---

## 9. Condición de cierre de esta etapa

Esta propuesta no autoriza por sí sola la implementación. Se requiere la implementación controlada (Etapa B) y la validación (Etapa C) documentadas en `FASE_4B_2_IMPLEMENTACION_ATMOSFERA_ATLAS.md`. No se declara cerrada la Fase 4B-2 sin auditoría independiente y autorización expresa. No hay commits, pushes ni despliegues.
