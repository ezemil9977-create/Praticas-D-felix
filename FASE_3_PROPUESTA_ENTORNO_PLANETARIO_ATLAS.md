# FASE 3A — PROPUESTA DE ENTORNO PLANETARIO DE ATLAS DE LUZ (`/seccion3`)

**Fecha:** 12 de diciembre de 2026  
**Ruta:** `/seccion3` (Atlas de Luz)  
**Tipo:** diagnóstico y propuesta artística/técnica. **No se ha modificado ningún archivo del producto.**  
**Base:** `FASE_1_AUDITORIA_DIAGNOSTICO_VISUAL_ATLAS.md` (H-01…H-20), `FASE_2B_IMPLEMENTACION_IDENTIDAD_ATLAS.md`, `AUDITORIA_FINAL_CIERRE_FASES_1_Y_2.md`, código de `src/app/pages/seccion3` y análisis de píxeles de las texturas.  
**Estado:** esperando aprobación expresa del usuario. No se implementa nada hasta la aprobación.

**Resumen en una frase:** transformar el globo actual en un planeta con presencia cinematográfica, atmósfera integrada, nubes naturales, espacio profundo discreto e iluminación estática coherente, sin tocar la lógica geográfica ni los modos solares (Fase 4).

---

## 0. Cómo leer esta propuesta

- Las secciones A–O responden al punto 9 del encargo (entregables de la Fase 3A).
- Cada valor numérico es una propuesta concreta para la Fase 3B, no una decisión tomada.
- Las decisiones que necesitan aprobación explícita se marcan con **[DECISIÓN]**.
- Los mockups están en `evidencia-fase3-propuesta/` y se referencian en la sección de mockups.
- No se modifica `/seccion1`, `/seccion2`, el catálogo de 50 destinos, las asociaciones vídeo-destino ni los archivos de vídeo/audio.

---

## A. Diagnóstico del planeta actual

### A.1 Inventario del entorno (estado real)

| Elemento | Archivo | Implementación actual | Estado |
|---|---|---|---|
| Geometría del planeta | `scene-builder.ts` | `SphereGeometry(1, 160/128/64/32, 100/80/40/24)` según perfil T0–T3 | Funcional, segmentos adecuados. |
| Material de superficie | `globe-material.ts` (`createSurfaceMaterial`) | Shader día+noche+terminador por `dot(normal, sun)`, relieve derivado del mapa diurno, resplandor oceánico, luces de ciudades. | Funcional, realista pero mejorable. |
| Textura diurna | `public/media/atlas/texturas/earth-day-3840.jpg` (3840×1920) y `earth-day-1280.jpg` (1280×640) | Equirectangular, cargada según perfil. | Defecto H-06/H-20 (banda horizontal uniforme). |
| Textura nocturna | `earth-night-3840.jpg` (3840×1920) | Equirectangular, misma en todos los perfiles. | Defecto H-06 (85 filas uniformes oscuras). |
| Textura de nubes | `earth-clouds-2048.jpg` (2048×1024) | Mapa grayscale MODIS; luminancia → alfa en el shader. | Funcional, capa blanca algo plana. |
| Atmósfera (rim) | `globe-material.ts` (`createAtmosphereMaterial('rim')`) | Esfera `BackSide` a escala 1,045, mezcla día/noche, halo con `pow(rim, 5.4)`. | Funcional, pero el halo puede leerse como anillo. |
| Resplandor exterior (glow) | `globe-material.ts` (`createAtmosphereMaterial('glow')`) | Esfera `BackSide` a escala 1,10, dispersión ancha, intensidad 0,07. | Funcional, sutil. |
| Nubes | `cloud-layer.ts` | Esfera a radio 1,012, shader con `smoothstep(0.48, 0.85)` de cobertura, iluminación solar. | Funcional, capa algo pegada. |
| Fondo espacial | `space.ts` (`createSkyLayer`) | Esfera de radio 60, BackSide, shader procedural: degradado azul noche + campo estelar por hash, nebulosa sutil. | Funcional, estrellas algo numerosas. |
| Postprocesado | `post-processing.ts` (`AtlasPost`) | Render a HalfFloat, bloom a mitad de resolución, ACES + sRGB + viñeta + dither. | Funcional, sobrio. |
| Iluminación | `sun-light.ts` (`applySunDirection`) | Escribe `uSunDir` en superficie, atmósfera, glow y nubes. El Sol sigue a `simTime` vía `sunDirectionForInstant`. | Funcional. Los modos solares (Fase 4) no se tocan. |
| Cámara | `planet-controls.ts` | Orbitar/zoom, distancia 1,18–4,4, distancia inicial 3,1, pitch ±1,15 rad. | Funcional. |
| Composición | `seccion3.scss`, `atlas-globe.ts` (estilos) | Título arriba, globo flex:1, viñeta cinematográfica, panel flotante. | Funcional, planeta con presencia media. |
| Calidad | `quality.ts` | Perfiles T0–T3 con segmentos, MSAA, bloom, estrellas, nubes, relieve, glow, etiquetas. | Funcional. |
| Renderizado | `globe-engine.ts` | Un renderer, un bucle (`gsap.ticker`), un objetivo HDR, suspensión inmersiva. | Funcional. |

### A.2 Lo que funciona y se conserva

- La arquitectura de un solo renderer y un solo bucle (contrato §4).
- El shader de superficie día+noche+terminador.
- La atmósfera y el glow como esferas BackSide.
- La capa de nubes independiente con iluminación solar.
- El fondo estelar procedural sin texturas.
- El pipeline HDR con ACES + bloom + viñeta + dither.
- La navegación jerárquica MUNDO → PAÍS → DESTINO y el acercamiento cinematográfico.
- Los perfiles de calidad T0–T3 y el fallback 2D.
- La gestión centralizada de visibilidad y `prefers-reduced-motion`.

### A.3 Lo que se mejora en esta fase

- Presencia y escala del planeta en pantalla (más protagonista sin tapar la interfaz).
- Profundidad y detalle de la superficie (terminador, limb darkening, ambient).
- Atmósfera: integración con la superficie, sin anillo independiente.
- Nubes: escala, profundidad, transparencia, integración.
- Espacio profundo: estrellas más discretas, profundidad natural.
- Iluminación estática: volumen, relieve, separación planeta/espacio.
- Composición responsive en las cuatro resoluciones.
- Corrección de la franja H-06.

---

## B. Limitaciones visuales y técnicas

### B.1 Visuales

| ID | Limitación | Evidencia | Gravedad |
|---|---|---|---|
| B-1 | El planeta se siente mediano: distancia inicial 3,1 unidades deja mucho espacio negativo. | Capturas Fase 1 (1920×1080). | Media |
| B-2 | Franja horizontal oscura (H-06) en hemisferio sur, visible en todas las resoluciones. | Análisis de píxeles: 85 filas (1549–1633) en night, 80 filas (1552–1631) en day. | Alta |
| B-3 | Bandas oscuras dispersas en la textura diurna (H-20) en filas 1552–1619. | Análisis de píxeles. | Baja |
| B-4 | La atmósfera puede leerse como un anillo luminoso independiente del planeta. | Inspección visual Fase 1. | Media |
| B-5 | Las nubes parecen una capa blanca pegada sobre la esfera. | Inspección visual Fase 1. | Media |
| B-6 | El terminador es una banda estrecha y algo dura. | Shader `smoothstep(-0.055, 0.065, ndl)`. | Baja |
| B-7 | El espacio tiene demasiadas estrellas brillantes en T0–T2. | Shader `step(0.9825, h)`. | Baja |
| B-8 | La viñeta es fuerte (0,34) y puede oscurecer los bordes del planeta. | `POST_DEFAULTS.vignette = 0.34`. | Baja |
| B-9 | El ambient term (0,07) es bajo y las sombras son muy oscuras. | Shader `dayTex * (0.07 + 1.03 * lit)`. | Baja |

### B.2 Técnicas

| ID | Limitación | Archivo | Impacto |
|---|---|---|---|
| T-1 | Sin normal map: el relieve se deriva de la luminancia del mapa diurno (aproximación). | `globe-material.ts` | Relieve limitado a continentes. |
| T-2 | Sin segunda capa de nubes: una sola capa a radio 1,012. | `cloud-layer.ts` | Menos profundidad de nubes. |
| T-3 | El campo estelar no tiene paralaje ni variación por distancia. | `space.ts` | Espacio algo plano. |
| T-4 | La animación de nubes no existe: la capa es estática. | `cloud-layer.ts` | Menos sensación de mundo vivo. |
| T-5 | La distancia inicial de la cámara es fija (3,1) para todas las resoluciones. | `planet-controls.ts` | Menos presencia en móvil/portrait. |
| T-6 | El postprocesado aplica la misma viñeta en todas las resoluciones. | `post-processing.ts` | Viñeta excesiva en móvil. |

### B.3 Lo que no se toca en esta fase

- Los modos solares (Amanecer/Atardecer/Noche) y su lógica (H-05, H-15) → Fase 4.
- El portal inmersivo y su cierre (H-07, H-08, H-09) → Fase 5.
- El Ambient Light del visor (H-10, H-11) → Fase 4.
- La densidad de etiquetas (H-14) y el indicador "scroll" (H-13) → observaciones pendientes de Fase 2.
- El panel flotante en escritorio (H-12) → observación pendiente de Fase 2.
- Las advertencias de presupuesto (H-17) → optimización posterior.

---

## C. Dirección artística propuesta

### C.1 Concepto rector

El planeta es el escenario principal. El espacio, la atmósfera, las nubes, las sombras y la luz construyen la sensación de estar ante un mundo vivo.

La experiencia debe transmitir:
- Inmensidad.
- Profundidad.
- Realismo.
- Exploración.
- Belleza natural.
- Sensación de descubrimiento.

### C.2 Principios artísticos

1. **El planeta domina el encuadre.** Ocupa entre el 35 % y el 55 % del ancho visible según la resolución, sin tapar la interfaz.
2. **La luz es natural.** El terminador sigue al Sol real (vía `sunDirectionForInstant`). No se inventan luces decorativas.
3. **La atmósfera es integrada.** Se funde con la superficie; no es un anillo independiente.
4. **Las nubes tienen profundidad.** Translúcidas, con iluminación solar, cerca de la superficie.
5. **El espacio es discreto.** Estrellas de intensidades variadas, pocas y tenues. Sin nebulosas vistosas.
6. **La interfaz se retira.** Paneles translúcidos que no compiten con el planeta.
7. **El realismo no es efectismo.** No se añaden anillos, destellos ni brillos artificiales.

### C.3 Paleta del entorno planetario

| Elemento | Valor actual | Valor propuesto | Función |
|---|---|---|---|
| Fondo espacial | `vec3(0.0035, 0.0055, 0.011)` | `vec3(0.002, 0.003, 0.008)` | Más profundo, más negro-azul. |
| Atmósfera día | `vec3(0.30, 0.56, 0.98)` | `vec3(0.40, 0.62, 1.00)` | Más luminosa y limpia. |
| Atmósfera noche | `vec3(0.08, 0.15, 0.33)` | `vec3(0.05, 0.10, 0.22)` | Más oscura, más profunda. |
| Crepúsculo (atmósfera) | `vec3(1.0, 0.50, 0.22)` | `vec3(1.0, 0.55, 0.25)` | Más cálido, más natural. |
| Resplandor solar (back) | `vec3(0.95, 0.58, 0.32)` | `vec3(1.0, 0.62, 0.34)` | Más dorado. |
| Océano (especular) | `vec3(1.0, 0.95, 0.86)` | `vec3(1.0, 0.96, 0.88)` | Ligeramente más cálido. |
| Luces de ciudades | `vec3(1.0, 0.84, 0.62)` | `vec3(1.0, 0.86, 0.64)` | Ligeramente más cálido. |
| Nubes (día) | `vec3(0.98, 0.99, 1.0)` | `vec3(0.97, 0.98, 1.0)` | Ligeramente menos frío. |
| Nubes (crepúsculo) | `vec3(1.0, 0.62, 0.36)` | `vec3(1.0, 0.64, 0.38)` | Más cálido. |

### C.4 Lo que no se quiere

- Una esfera plástica.
- Un halo exagerado.
- Demasiadas estrellas.
- Nubes blancas pegadas a la superficie.
- Brillos artificiales.
- Una composición donde la interfaz compita con el planeta.
- Un globo genérico de plantilla.

---

## D. Diseño de superficie terrestre

### D.1 Objetivo

Mejorar la percepción de profundidad y detalle de la superficie sin exagerar la saturación ni el contraste. Conservar una apariencia natural y cinematográfica.

### D.2 Cambios propuestos en `globe-material.ts` (`SURFACE_FRAGMENT`)

| Parámetro | Actual | Propuesto | Justificación |
|---|---|---|---|
| Ambient term (`dayCol`) | `0.07 + 1.03 * lit` | `0.10 + 1.00 * lit` | Levanta las sombras sin lavar el día. |
| Terminador (day) | `smoothstep(-0.055, 0.065, ndl)` | `smoothstep(-0.08, 0.09, ndl)` | Banda más ancha y suave. |
| Crepúsculo (dusk) | `smoothstep(-0.15, -0.01, ndl) * (1 - smoothstep(0.0, 0.10, ndl))` | Sin cambio | Ya es suave. |
| Brillo crepuscular | `vec3(1.0, 0.44, 0.16) * dusk * 0.13` | `vec3(1.0, 0.46, 0.18) * dusk * 0.10` | Menos artificial. |
| Especular oceánico (spec) | `pow(max(dot(n, halfVec), 0), 120) * 1.5` | `pow(max(dot(n, halfVec), 0), 140) * 1.2` | Más estrecho y menos intenso. |
| Sheen (sheen) | `pow(max(dot(n, halfVec), 0), 16) * 0.05` | `pow(max(dot(n, halfVec), 0), 12) * 0.04` | Más suave. |
| Base nocturna | `vec3(0.0035, 0.006, 0.013)` | `vec3(0.005, 0.008, 0.016)` | Ligeramente más visible. |
| Luces de ciudades | `nightTex * 0.20 + nightTex * nightTex * 1.35` | Sin cambio | Ya es razonable. |
| Tinte diurno en noche | `dayTex * vec3(0.006, 0.010, 0.018)` | `dayTex * vec3(0.005, 0.008, 0.015)` | Menos contaminación. |
| Limb darkening | No existe | `dayCol *= 0.82 + 0.18 * max(ndl, 0)` | Da volumen al disco. **[DECISIÓN]** |
| Relieve (uRelief) | T0: 0.55, T1: 0.45, T2/T3: 0 | Sin cambio | Ya es adecuado. |
| Ocean mask | `smoothstep(0.04, 0.22, dayTex.b - max(dayTex.r, dayTex.g) * 1.02)` | Sin cambio | Derivada del color diurno. |

### D.3 Limb darkening (decisión)

El limb darkening multiplica el color diurno por un factor que depende del ángulo entre la normal y la dirección de visión. En el shader actual no se calcula el ángulo de visión para el color (solo para el especular). La propuesta es añadir `viewDir` y aplicar un factor suave:

```glsl
float viewDot = max(dot(n, normalize(cameraPosition - vWorldPos)), 0.0);
dayCol *= 0.85 + 0.15 * pow(viewDot, 0.5);
```

Esto oscurece ligeramente el borde del disco y da volumen. Coste: un `dot` y un `pow` por fragmento. **[DECISIÓN]** aprobar o descartar.

### D.4 Texturas

- No se añaden nuevas texturas (evita peso de bundle y memoria GPU).
- Se corrige la banda H-06 (sección K).
- Se mantiene la anisotropía por perfil (16/8/4/2).
- Se mantiene `TEXTURE_LNG_OFFSET = 0.25` (no se toca la alineación).

---

## E. Diseño atmosférico

### E.1 Objetivo

La atmósfera debe aportar profundidad tridimensional. Debe integrarse con la superficie y no parecer un anillo independiente colocado alrededor de la esfera.

### E.2 Cambios propuestos en `scene-builder.ts` y `globe-material.ts`

| Parámetro | Actual | Propuesto | Justificación |
|---|---|---|---|
| `ATMOSPHERE_SCALE` | 1.045 | 1.035 | Capa más delgada, más realista. |
| `GLOW_SCALE` | 1.10 | 1.08 | Resplandor más cercano al planeta. |
| Intensidad rim (`uIntensity`) | 0.72 | 0.60 | Menos anillo luminoso. |
| Power rim (`uPower`) | 5.4 | 6.0 | Halo más concentrado en el borde. |
| Intensidad glow (`uIntensity`) | 0.07 | 0.05 | Resplandor más sutil. |
| Power glow (`uPower`) | 3.8 | 4.0 | Dispersión más definida. |
| Edge fade | `smoothstep(0.68, 1.0, rim)` | `smoothstep(0.72, 1.0, rim)` | El alfa cae a cero antes del borde geométrico (sin anillo visible). |

### E.3 Shader de atmósfera (`ATMOSPHERE_FRAGMENT`)

Cambios propuestos:
- Dispersión hacia adelante (back scattering): mantener `pow(max(dot(away, sun), 0), 5.0) * 0.65`, pero reducir a `0.55` para menos brillo artificial.
- Crepúsculo atmosférico: `dusk * 0.55` → `dusk * 0.45`.
- Alpha: `halo * uIntensity * (0.05 + 0.95 * daySide + 0.35 * back * dusk)` → `halo * uIntensity * (0.04 + 0.96 * daySide + 0.30 * back * dusk)`. Más dependencia del día, menos brillo nocturno.
- Añadir un término de "haze" (neblina) en el limbo diurno: `col += vec3(0.5, 0.7, 1.0) * pow(rim, 2.0) * daySide * 0.08`. **[DECISIÓN]**

### E.4 Integración con la superficie

- La atmósfera se dibuja después de la superficie (mismo planet group, render order por defecto).
- El halo se desvanece antes del borde geométrico (edge fade), evitando un anillo visible.
- El color de la atmósfera en el lado nocturno es más oscuro, integrándose con el espacio.

---

## F. Diseño de nubes

### F.1 Objetivo

Las nubes deben aportar escala y naturalidad. Evitar que parezcan una capa blanca pegada sobre una esfera.

### F.2 Cambios propuestos en `cloud-layer.ts`

| Parámetro | Actual | Propuesto | Justificación |
|---|---|---|---|
| Radio de la capa | 1.012 | 1.010 | Más cerca de la superficie (menos "flotante"). |
| Cobertura (cover) | `smoothstep(0.48, 0.85, c)` | `smoothstep(0.50, 0.82, c)` | Ligeramente más denso y menos "niebla". |
| Umbral de descarte | `cover <= 0.001` | `cover <= 0.002` | Menos píxeles sueltos. |
| Opacidad máxima | 0.5 (`CLOUD_MAX_OPACITY`) | 0.45 | Menos dominante. |
| Velocidad de fade | 0.06 | 0.08 | Transición más rápida al cambiar de estado. |
| Color de día | `vec3(0.98, 0.99, 1.0)` | `vec3(0.97, 0.98, 1.0)` | Ligeramente menos frío. |
| Brillo del borde | `0.85 + 0.30 * (1.0 - cover)` | `0.88 + 0.22 * (1.0 - cover)` | Borde menos marcado. |
| Alpha | `cover * uOpacity * (0.10 + 0.90 * day)` | `cover * uOpacity * (0.08 + 0.92 * day)` | Más dependencia del día. |

### F.3 Animación de nubes (decisión)

Propuesta: rotación muy lenta de la capa de nubes sobre el eje Y, simulando el movimiento atmosférico. Se implementa animando `uLngOffset` en el bucle existente:

```ts
// En globe-engine, dentro del frame task (solo T0/T1, reducedMotion = false):
if (this.cloudMaterial && this.tier !== 'T2' && this.tier !== 'T3' && !this.reducedMotion) {
  const speed = 0.0004; // radianes por frame a 60fps ≈ 0.024 rad/s
  this.cloudMaterial.uniforms['uLngOffset'].value += speed * dt / 16;
}
```

- Velocidad: 0,0004 rad/frame a 60 fps ≈ 0,024 rad/s ≈ 1,4°/s. Una vuelta completa en ~4,4 minutos. **Muy lenta, imperceptible en un vistazo.**
- Coste: un `add` por frame en T0/T1. Despreciable.
- Desactivado en T2/T3 y con `prefers-reduced-motion`.
- **[DECISIÓN]** aprobar o descartar. Si se descarta, las nubes permanecen estáticas (estado actual).

### F.4 Segunda capa de nubes

No se propone una segunda capa. Razones:
- Duplica la geometría y el draw call.
- El beneficio visual es marginal con una sola textura de 2048.
- La profundidad se logra mejor ajustando la transparencia y la iluminación de la capa existente.

### F.5 Textura de nubes

- No se modifica `earth-clouds-2048.jpg`.
- Si en la validación se aprecia que la textura es demasiado plana, se evaluará en una fase posterior (fuera de Fase 3).

---

## G. Diseño del espacio profundo

### G.1 Objetivo

El espacio debe acompañar al planeta. No llenar toda la pantalla de estrellas. No convertir el fondo en una decoración de puntos brillantes.

### G.2 Cambios propuestos en `space.ts` (`SKY_FRAGMENT`)

| Parámetro | Actual | Propuesto | Justificación |
|---|---|---|---|
| Color base (bajo) | `vec3(0.0035, 0.0055, 0.011)` | `vec3(0.002, 0.003, 0.008)` | Más profundo. |
| Color base (alto) | `vec3(0.006, 0.009, 0.018)` | `vec3(0.004, 0.006, 0.012)` | Más profundo. |
| Nebulosa (band) | `vec3(0.030, 0.042, 0.075) * band * 0.35` | `vec3(0.020, 0.030, 0.055) * band * 0.20` | Menos visible, más discreta. |
| Umbral de estrellas | `step(0.9825, h)` | `step(0.985, h)` | Menos estrellas. |
| Power de estrellas | `0.22 + 2.2 * pow(h2, 7.0)` | `0.18 + 1.8 * pow(h2, 8.0)` | Menos brillantes, más concentradas. |
| Tinte de estrellas | `mix(vec3(0.66, 0.78, 1.0), vec3(1.0, 0.87, 0.72), step(0.62, h2))` | Sin cambio | Ya es sutil. |
| Core (tamaño) | `smoothstep(0.42, 0.02, length(f))` | `smoothstep(0.38, 0.02, length(f))` | Puntos más pequeños. |

### G.3 Esfera de fondo

- Radio: 60 → 50 (menos geometría, dentro del far de la cámara). **[DECISIÓN]**
- Segmentos: 32×24 → mantener (ya es bajo).

### G.4 Profundidad

- El campo estelar se genera por hash en el shader, sin paralaje. No se propone paralaje (coste de geometría adicional).
- La profundidad se logra por la variación de intensidad y el degradado de fondo.

### G.5 Compatibilidad con perfiles

- T0/T1/T2: estrellas activas (ya).
- T3: estrellas desactivadas (ya, `quality.stars = false`).

---

## H. Iluminación ambiental propuesta (estática)

### H.1 Alcance

Esta fase define una iluminación ambiental **estática** que contribuye a volumen, relieve, profundidad y separación entre planeta y espacio. **No se implementan los modos solares (Amanecer/Atardecer/Noche)** ni se altera la lógica de `sunDirectionForInstant`. La Fase 4 será responsable de la experiencia solar.

### H.2 Cambios propuestos

| Elemento | Cambio | Justificación |
|---|---|---|
| Ambient term (superficie) | 0.07 → 0.10 (sección D.2) | Levanta las sombras. |
| Terminador | Más ancho y suave (sección D.2) | Mejor transición día/noche. |
| Limb darkening | Añadir factor de volumen (sección D.3) | Da volumen al disco. |
| Atmósfera | Más integrada (sección E) | Mejor separación planeta/espacio. |
| Especular oceánico | Más estrecho y menos intenso (sección D.2) | Menos brillo artificial. |
| Viñeta (post) | 0.34 → 0.28 | Menos oscurecimiento de bordes. **[DECISIÓN]** |

### H.3 Lo que no se hace

- No se cambia `sunDirectionForInstant` ni `subsolarPoint`.
- No se añaden luces Three.js (la iluminación se resuelve en los shaders).
- No se cambian los modos solares ni la afinidad de luz.
- No se implementa animación del terminador más allá del movimiento natural del Sol.

---

## I. Composición y escala

### I.1 Objetivo

El planeta debe tener presencia visual incluso cuando el usuario no esté interactuando. No agrandarlo indiscriminadamente: encontrar una composición equilibrada para cada resolución.

### I.2 Cambios propuestos

| Elemento | Actual | Propuesto | Justificación |
|---|---|---|---|
| Distancia inicial de cámara | 3.1 | 2.6 | Planeta más presente. **[DECISIÓN]** |
| Distancia mínima | 1.18 | 1.15 | Permite acercarse un poco más. |
| Distancia máxima | 4.4 | 4.0 | Evita que se aleje demasiado. |
| FOV | 42° | 42° | Sin cambio. |
| Viñeta del stage | `radial-gradient(ellipse 78% 72% at 50% 48%, transparent 58%, rgba(1,2,6,0.42) 100%)` + `box-shadow: inset 0 0 90px` | `radial-gradient(ellipse 82% 76% at 50% 48%, transparent 62%, rgba(1,2,6,0.38) 100%)` + `box-shadow: inset 0 0 70px` | Viñeta más suave, planeta más visible. |
| Título de sección | `clamp(2.2rem, 5vw, 4.5rem)` | `clamp(2rem, 4vw, 3.8rem)` | Menos espacio arriba. |
| Padding superior de sección | 4rem | 3rem (escritorio) | Más espacio para el globo. |

### I.3 Comportamiento al abrir paneles

- El panel flota sobre el escenario (no cambia el tamaño del globo) — se conserva.
- Las etiquetas se recalculan al abrir/cerrar (ya existe, `refreshLabels`).
- La viñeta del stage se mantiene.

### I.4 Comportamiento durante la exploración

- Al entrar a un país, la cámara se acerca (1.45–2.8 según tamaño del país). Sin cambios.
- Al enfocar un destino, la cámara se acerca a 2.1. Sin cambios.

---

## J. Adaptación responsive

### J.1 Resoluciones obligatorias

| Resolución | Dispositivo | Escala del globo | Posición | Área disponible | Relación con paneles | Visibilidad de continentes | Comportamiento al abrir paneles |
|---|---|---|---|---|---|---|---|
| 1920×1080 | Escritorio | Distancia 2.6 | Centrado | Todo el stage | Panel flota a la derecha, rail a la izquierda | Todas visibles | Panel no cambia el tamaño del globo |
| 1366×768 | Portátil | Distancia 2.7 | Centrado | Stage reducido | Panel compacto (18rem), rail visible | Todas visibles | Panel no cambia el tamaño del globo |
| 834×1112 | Tablet | Distancia 2.8 | Centrado arriba | Stage en portrait | Panel colapsado por defecto, rail visible | Todas visibles | Panel como overlay, no tapa el globo |
| 390×844 | Móvil | Distancia 2.9 | Centrado arriba | 2/3 superiores | Panel como bottom sheet, rail inferior | Todas visibles | Bottom sheet no cubre más del 40 % |

### J.2 Ajuste de distancia por aspect ratio

Propuesta: en `globe-engine.ts`, al montar, ajustar la distancia inicial según el aspect ratio del contenedor:

```ts
const aspect = container.clientWidth / container.clientHeight;
const baseDistance = 2.6;
const initialDistance = aspect < 1 ? baseDistance + 0.3 : baseDistance;
```

Esto da más espacio al planeta en portrait sin cambiar la lógica de la cámara. **[DECISIÓN]**

### J.3 Comportamiento en móvil

- El planeta conserva presencia visual aunque existan una barra inferior y un bottom sheet.
- El bottom sheet no cubre más del 40 % de la pantalla.
- Las etiquetas de países reducen su densidad en móvil (observación pendiente de Fase 2, no se resuelve aquí).
- El indicador "scroll" se elimina (observación pendiente de Fase 2, no se resuelve aquí).

### J.4 No aplicar simplemente un escalado proporcional

La composición se adapta a la relación de aspecto: en portrait el planeta se centra arriba y la distancia aumenta; en landscape se centra y la distancia es menor.

---

## K. Estrategia para H-06

### K.1 Diagnóstico (confirmado)

La franja horizontal anómala (H-06) es un defecto en el recurso original:

| Textura | Filas afectadas | Alto | Color medio | Latitud |
|---|---|---|---|---|
| `earth-night-3840.jpg` | 1548–1633 | 86 px | RGB (1, 2, 30) | −55° a −63° |
| `earth-day-3840.jpg` | 1552–1630 | 79 px | RGB (11, 10, 50) | −55° a −63° |
| `earth-day-1280.jpg` | 517–543 | 27 px | RGB (11, 10, 50) | −55° a −63° |

La banda es uniforme (desviación estándar < 2) en las tres texturas, a la misma latitud. Corresponde al océano Austral, al sur de Sudamérica/África/Australia. No es un defecto de renderizado ni del shader.

### K.2 Estrategia de corrección

**Método: interpolación vertical (inpainting) de las filas del bloque.**

Para cada textura afectada:
1. Identificar el bloque de filas defectuosas (filas `y0` a `y1`).
2. Para cada columna `x` y cada fila `y` del bloque, calcular el valor interpolado entre la fila `y0 - 1` y la fila `y1 + 1`:
   ```
   t = (y - (y0 - 1)) / (y1 - y0 + 2)
   pixel(x, y) = (1 - t) * pixel(x, y0 - 1) + t * pixel(x, y1 + 1)
   ```
3. Guardar la textura con el mismo nombre y dimensiones, calidad JPG 95.

**Justificación:**
- Preserva la variación longitudinal (x): las filas vecinas tienen variación real (océano, costas).
- No introduce discontinuidades verticales (la interpolación es por columna).
- Las filas vecinas son oceánicas (oscuras), así que la interpolación produce un océano coherente sin luces ficticias.
- No altera la geografía ni la correspondencia de las texturas.

### K.3 Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Las filas vecinas contienen luces de ciudades (night) | Verificar que las filas `y0-1` y `y1+1` tengan luminancia < 10. Si no, ampliar el bloque una fila. |
| La interpolación suaviza demasiado | Usar interpolación lineal (no cúbica) para preservar el detalle. |
| Pérdida de calidad JPG | Guardar con calidad 95 (indistinguible del original). |
| Imposibilidad de revertir | Hacer backup de los originales en `public/media/atlas/texturas/originales-h06/` antes de modificar. |

### K.4 Validación post-corrección

1. Análisis de píxeles: verificar que la banda resultante tenga desviación estándar comparable a las filas vecinas (no uniforme).
2. Inspección visual: captura del globo en las cuatro resoluciones, sin banda visible.
3. Verificar que el océano mask (derivado del color diurno) no se rompa.
4. Verificar que las luces de ciudades no se alteren fuera de la banda.

### K.5 Textura diurna (H-20)

La banda oscura en la textura diurna (filas 1552–1619) se trata con el mismo método. Es posible que sea océano legítimo; la interpolación no la empeorará si las filas vecinas son coherentes.

---

## L. Arquitectura y rendimiento

### L.1 Respeto a las decisiones técnicas del proyecto

- Three.js permanece dentro de `atlas/engine/`.
- Angular se comunica mediante `AtlasBridgeService`.
- Un renderer por montaje.
- Un único bucle de renderizado (`gsap.ticker`).
- Un único ticker GSAP en el shell.
- Destrucción correcta del motor al abandonar `/seccion3`.
- Conservación del estado Angular serializable.
- Gestión centralizada de visibilidad.
- Perfiles de calidad T0–T3.
- Fallback 2D.
- Compatibilidad con `prefers-reduced-motion`.

**No se crean renderers, tickers ni bucles duplicados.** La animación de nubes (si se aprueba) usa el uniform existente `uLngOffset`, actualizado en el frame task existente.

### L.2 Archivos a modificar en Fase 3B

| Archivo | Cambio | Riesgo |
|---|---|---|
| `globe-material.ts` | Surface: ambient, terminador, limb darkening, spec. Atmosphere: scales, colores, intensidad. | Bajo: solo parámetros del shader. |
| `cloud-layer.ts` | Geometría (radio), cover, opacidad, animación. | Bajo. |
| `space.ts` | Colores, threshold, core. | Bajo. |
| `scene-builder.ts` | `ATMOSPHERE_SCALE`, `GLOW_SCALE`. | Bajo. |
| `planet-controls.ts` | Distancias iniciales y límites. | Medio: afecta la navegación. |
| `globe-engine.ts` | Ajuste de distancia inicial por aspect ratio; animación de nubes. | Medio. |
| `post-processing.ts` | Viñeta (0.34 → 0.28). | Bajo. |
| `seccion3.scss` | Padding, título, viñeta del stage. | Bajo. |
| `atlas-globe.ts` (estilos) | Viñeta del stage. | Bajo. |
| Texturas (3 archivos) | Corrección H-06 por interpolación. | Medio: requiere backup. |

### L.3 Evaluación de rendimiento

| Métrica | Impacto propuesto | Mitigación |
|---|---|---|
| Coste de shaders | +1 `dot` y 1 `pow` por fragmento (limb darkening). Despreciable. | Ninguna. |
| Cantidad de geometría | Sin cambios (mismos segmentos). | — |
| Resolución de texturas | Sin cambios. | — |
| Memoria GPU | Sin nuevas texturas. | — |
| Consumo de CPU | +1 float add por frame en T0/T1 (animación de nubes, si se aprueba). Despreciable. | Desactivar en T2/T3. |
| Tiempo de carga | Sin cambios (mismas texturas). | — |
| FPS | Sin degradación esperada. Medir antes/después. | Medición en dev server. |
| Rendimiento en móvil | T3 sin animación, sin estrellas, sin nubes. Sin cambios. | — |

### L.4 Calidad por dispositivo

Los perfiles T0–T3 se mantienen. No se añaden nuevos perfiles. Los cambios de shader se aplican en todos los perfiles (el shader es el mismo; solo cambian los uniforms y la geometría por perfil).

### L.5 Compatibilidad con `prefers-reduced-motion`

- La animación de nubes se desactiva.
- Las transiciones CSS ya respetan `prefers-reduced-motion` (Fase 2).
- El terminador sigue al Sol real (no es animación).

---

## M. Riesgos y dependencias

### M.1 Riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| La corrección de H-06 introduce discontinuidades | Baja | Medio | Validación con análisis de píxeles + inspección visual. Backup de originales. |
| El limb darkening oscurece demasiado el borde | Baja | Bajo | Ajustar el factor (0.85 + 0.15) si es necesario. |
| La distancia inicial 2.6 tapa la interfaz | Media | Medio | Probar en las cuatro resoluciones antes de aprobar. |
| La animación de nubes distrae | Baja | Bajo | Velocidad muy lenta; desactivable. |
| El cambio de viñeta afecta la atmósfera | Baja | Bajo | Medir antes/después. |
| Romper la alineación de textura (TEXTURE_LNG_OFFSET) | Muy baja | Alto | No se cambia la geometría de la esfera. |

### M.2 Dependencias

- Fase 2 (identidad) aprobada: la paleta azul noche + dorado ya está aplicada. El entorno planetario debe convivir con ella.
- Fase 4 (modos solares) no iniciada: no se tocan los modos.
- Fase 5 (portal) no iniciada: no se toca el portal.

### M.3 Observaciones pendientes de Fase 2 que se conservan

Las siete observaciones (H-07, interacciones en 834/390, residual naranja en hover, densidad de etiquetas, indicador de scroll, panel flotante en escritorio, advertencias de presupuesto) se mantienen como pendientes. No se declaran resueltas.

---

## N. Plan de implementación por componentes

### Fase 3B (solo tras aprobación de esta propuesta)

1. **Backup de texturas (H-06).** Crear `public/media/atlas/texturas/originales-h06/` y copiar los tres archivos. (No modificar originales aún.)
2. **Corregir H-06.** Ejecutar el script de interpolación vertical sobre las tres texturas. Validar con análisis de píxeles.
3. **Superficie (`globe-material.ts`).** Aplicar los cambios de la sección D.2 (ambient, terminador, brillo crepuscular, especular, sheen, base nocturna, tinte diurno). Añadir limb darkening si se aprobó.
4. **Atmósfera (`scene-builder.ts`, `globe-material.ts`).** Aplicar los cambios de la sección E.2 y E.3 (scales, colores, intensidad, edge fade, haze si se aprobó).
5. **Nubes (`cloud-layer.ts`).** Aplicar los cambios de la sección F.2 (radio, cover, opacidad, fade, color). Añadir animación si se aprobó.
6. **Espacio (`space.ts`).** Aplicar los cambios de la sección G.2 (colores, threshold, power, core). Ajustar radio si se aprobó.
7. **Composición (`planet-controls.ts`, `globe-engine.ts`, `seccion3.scss`, `atlas-globe.ts`).** Aplicar los cambios de la sección I.2 y J.2 (distancias, viñeta, padding, título, ajuste por aspect ratio).
8. **Postprocesado (`post-processing.ts`).** Aplicar el cambio de viñeta si se aprobó.
9. **Calidad (`quality.ts`).** Verificar que los valores de relief siguen siendo adecuados. Sin cambios estructurales.
10. **Validación.** Ejecutar `tsc --noEmit`, `ng build`, `ng test`. Capturar las cuatro resoluciones. Medir FPS antes/después. Verificar regresión de `/seccion1` y `/seccion2`.

### Orden de dependencias

- Los pasos 1–2 (texturas) son independientes.
- Los pasos 3–6 (shaders) son independientes entre sí.
- El paso 7 (composición) depende de los pasos 3–6 (para validar visualmente).
- El paso 10 (validación) depende de todos los anteriores.

---

## O. Criterios de aceptación

La Fase 3B solo se considera completa cuando:

- [ ] El planeta tiene presencia visual en las cuatro resoluciones (1920×1080, 1366×768, 834×1112, 390×844) sin tapar la interfaz.
- [ ] La atmósfera se integra con la superficie (sin anillo independiente).
- [ ] Las nubes tienen apariencia natural (sin capa blanca pegada).
- [ ] El espacio profundo tiene estrellas discretas (sin exceso).
- [ ] La franja H-06 ha desaparecido.
- [ ] La banda H-20 se ha corregido o confirmado como océano legítimo.
- [ ] La navegación geográfica (MUNDO → PAÍS → DESTINO) no presenta regresión.
- [ ] El doble clic en países sigue funcionando.
- [ ] La selección de destinos no se altera.
- [ ] El regreso al mundo restaura la vista mundial sin marcadores residuales.
- [ ] `tsc --noEmit` sin errores.
- [ ] `ng build` exit 0 (advertencias preexistentes aceptables).
- [ ] `ng test` 206/206 pasan.
- [ ] FPS no inferior a la línea base en T0/T1/T2/T3.
- [ ] `prefers-reduced-motion` respetado.
- [ ] `/seccion1` y `/seccion2` sin regresión visual.
- [ ] Las siete observaciones pendientes de Fase 2 se mantienen registradas.

---

## Mockups

Los mockups son imágenes generadas que comunican la dirección artística del entorno planetario. No son la implementación final ni capturas de la aplicación.

### Mockup 1 — Planeta en vista mundial

![Mockup planeta vista mundial](evidencia-fase3-propuesta/mockup-planeta-mundial.jpg)

Muestra: planeta dominante en espacio profundo azul noche, terminador dorado cálido, atmósfera integrada, nubes translúcidas, estrellas discretas, interfaz minimal con rail de iconos y panel glass.

### Mockup 2 — Planeta con atmósfera y nubes

![Mockup atmósfera y nubes](evidencia-fase3-propuesta/mockup-atmosfera-nubes.jpg)

Muestra: primer plano del planeta con atmósfera en capas, dispersión solar, nubes con profundidad y transparencia, costas nítidas, iluminación cinematográfica.

### Mockup 3 — Vista de país

![Mockup vista de país](evidencia-fase3-propuesta/mockup-vista-pais.jpg)

Muestra: planeta acercado a un país con borde dorado, destinos apareciendo solo dentro del país, atmósfera y nubes, interfaz con panel de destinos, sin marcadores globales.

### Mockup 4 — Composición en escritorio

![Mockup composición escritorio](evidencia-fase3-propuesta/mockup-composicion-escritorio.jpg)

Muestra: composición 1920×1080 con planeta centrado y dominante, rail vertical a la izquierda, panel contextual flotante a la derecha, migas y tarjeta de destino arriba, acento dorado.

### Mockup 5 — Composición en móvil

![Mockup composición móvil](evidencia-fase3-propuesta/mockup-composicion-movil.jpg)

Muestra: composición 390×844 con planeta en los dos tercios superiores, bottom sheet compacto, rail horizontal inferior, acento dorado, planeta visible por encima del sheet.

---

## Decisiones pendientes de aprobación

1. **[DECISIÓN] Limb darkening.** Añadir el factor de volumen en el borde del disco (sección D.3). Coste: 1 `dot` + 1 `pow` por fragmento.
2. **[DECISIÓN] Haze atmosférico.** Añadir neblina en el limbo diurno (sección E.3). Coste: 1 `pow` por fragmento.
3. **[DECISIÓN] Animación de nubes.** Rotación lenta de la capa (sección F.3). Coste: 1 float add por frame en T0/T1.
4. **[DECISIÓN] Distancia inicial de cámara.** Cambiar de 3.1 a 2.6 (sección I.2). Afecta la presencia del planeta.
5. **[DECISIÓN] Ajuste de distancia por aspect ratio.** Aumentar la distancia en portrait (sección J.2). Afecta móvil y tablet.
6. **[DECISIÓN] Radio de la esfera de fondo.** Cambiar de 60 a 50 (sección G.3). Menos geometría.
7. **[DECISIÓN] Viñeta del postprocesado.** Cambiar de 0.34 a 0.28 (sección H.2). Menos oscurecimiento de bordes.
8. **[DECISIÓN] Corrección de H-06.** Aplicar la interpolación vertical (sección K.2). Requiere backup de los originales.

---

## Confirmación de no modificación

- No se ha modificado ningún archivo de código, estilos, configuración ni recursos del proyecto.
- No se ha instalado, actualizado ni eliminado ninguna dependencia.
- No se ha alterado el catálogo de 50 destinos ni las asociaciones vídeo-destino.
- No se han modificado vídeos ni audio.
- No se han realizado commits, push ni despliegues.
- Los únicos archivos añadidos son este documento y las 5 imágenes en `evidencia-fase3-propuesta/`.
- `/seccion1` y `/seccion2` no se han tocado.

---

**Me detengo aquí, a la espera de la aprobación expresa del usuario antes de avanzar a la Fase 3B.**

*Fin de la propuesta — Fase 3A.*