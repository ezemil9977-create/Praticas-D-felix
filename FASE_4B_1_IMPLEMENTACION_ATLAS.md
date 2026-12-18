# FASE 4B-1 — IMPLEMENTACIÓN: AMBIENTE ESPACIAL Y COMPOSICIÓN GENERAL
## ATLAS DE LUZ — EL ABISMO VIVO

**Fecha:** 12 de diciembre de 2026
**Ruta:** `/seccion3` (Atlas de Luz)
**Estado:** IMPLEMENTACIÓN COMPLETADA — PENDIENTE DE AUDITORÍA DEL USUARIO
**No se realizaron commits, pushes ni despliegues.**

---

## A. Objetivo

Implementar el fondo espacial «El Abismo Vivo» con seis capas de profundidad, siguiendo el alcance documentado de la subfase 4B-1 en `FASE_4A_R_REVISION_FINAL_DIRECCION_ARTISTICA_ATLAS.md` (sección Q.1) y refinado en `FASE_4A_R1_REFINAMIENTO_FINAL_DIRECCION_ARTISTICA_ATLAS.md`.

Alcance de esta subfase:
- Capa 0 — Abismo base (`#030817`) con degradado radial hacia Océano profundo (`#082C43`).
- Capa 1 — Nebulosidad ambiental (opacidad < 0.08).
- Capa 2 — Estrellas con clusters, anclas brillantes y variación de color.
- Integración CSS ↔ Canvas sin costura (el canvas pinta el fondo; el CSS solo conserva el color base del abismo).
- Escalado de densidad de estrellas por perfil T0–T3.

No se implementan: atmósfera/rim glow nuevo (4B-2), rediseño de interfaz (4B-3), panel de lugares (4B-4), transiciones solares (4B-5), responsive/auditoría final (4B-6).

---

## B. Alcance real

**Archivos modificados:**
- `src/app/pages/seccion3/atlas/engine/space.ts`
- `src/app/pages/seccion3/atlas/engine/scene-builder.ts`
- `src/app/pages/seccion3/seccion3.scss`
- `src/app/pages/seccion3/atlas/atlas-globe.ts` (estilos inline del host)

**Archivos NO modificados (fuera de alcance):**
- `atlas/data/`, `atlas/clips/`, `atlas/immersive/`, `atlas/core/`, `atlas/bridge/`, `atlas/modes/`.
- `globe-material.ts`, `planet-controls.ts`, `globe-engine.ts` (sin cambios en esta subfase).
- `/seccion1`, `/seccion2`.

---

## C. Referencia a las decisiones del documento rector

Documento rector: `FASE_4A_R1_REFINAMIENTO_FINAL_DIRECCION_ARTISTICA_ATLAS.md`.

Decisiones aplicadas (sección E del documento rector):
- Paleta inmutable: Abismo `#030817`, Océano profundo `#082C43`, Energía oceánica `#087E91`, Bioluminiscencia `#39D6D0`, Hielo `#A7DCE5`, Dorado solar `#D4A857`.
- Seis capas de profundidad (sección E.5 del documento rector y sección E.1 de la revisión final).
- Nebulosidad con opacidad < 0.08.
- Estrellas: clusters suaves, 3–5 anclas brillantes, variación de color (azul frío, dorado cálido, blanco).
- Escalado de estrellas por perfil T0–T3 (T0 ~300, T1 ~200, T2 ~120, T3 desactivadas).
- Integración CSS ↔ Canvas: el canvas pinta el fondo; el CSS no pinta fondo (transparente/respaldo abismo) para evitar costura.

Restricciones arquitectónicas respetadas (sección L.1 del documento rector):
- Three.js exclusivamente en `atlas/engine/`.
- Un único `simTime`, un único ticker GSAP, un único render loop, un renderer por montaje.
- Sin nuevos renderers ni bucles.
- Perfiles T0–T3, fallback 2D y `prefers-reduced-motion` conservados.

---

## D. Estado de la puerta de control de Fase 3B

Se revisaron:
- `AUDITORIA_CIERRE_FASE_3B_ATLAS.md` (veredicto original: REQUIERE CORRECCIONES).
- `FASE_3B_CORRECCIONES_POST_AUDITORIA_ATLAS.md` (correcciones implementadas).
- `REAUDITORIA_CIERRE_FASE_3B_ATLAS.md` (veredicto: APROBADA CON OBSERVACIONES).

**Conclusión:** Fase 3B está cerrada con observaciones no bloqueantes para 4B-1:
- Integración cromática (Energía oceánica + Bioluminiscencia) aprobada.
- Residuos naranjas resueltos.
- Cámara portrait implementada.
- H-07 validado con pestaña visible.
- Regresión técnica (tsc, build, 206 tests) aprobada.

Observaciones heredadas (H-05, H-10, H-11, H-12, H-13, H-14, H-15, H-17) permanecen documentadas y no comprometen la implementación de 4B-1. La única bloqueante declarada (medición de FPS) se aborda en la sección H.

---

## E. Diagnóstico previo

Estado anterior del fondo espacial:
- `space.ts` pintaba en un único shader de esfera (BackSide, radio 50) un cielo oscuro con una banda diagonal y estrellas procedurales con umbral fijo `step(0.985, h)`. No había separación explícita de capas.
- `seccion3.scss` usaba un fondo con dos gradientes radiales sobre `#05091a`.
- `atlas-globe.ts` (`:host`) usaba un degradado `rgba(24,44,82,0.55) → rgba(4,6,12,0.95)` antes de estar listo y un degradado similar en el stage listo, generando riesgo de costura con el canvas.
- El conteo de estrellas no se escalaba por perfil (solo el booleano `quality.stars` activaba/desactivaba toda la capa).

---

## F. Archivos modificados y justificación

### F.1 `src/app/pages/seccion3/atlas/engine/space.ts`

**Cambios:**
- Shader fragment reestructurado en tres capas explícitas:
  - Capa 0 — Abismo base: `mix(#030817, #082C43, centerGlow * 0.38)` con degradado radial hacia el centro (donde está el planeta, dirección `(0, 0.05, -1)`).
  - Capa 1 — Nebulosidad ambiental: tres blobs suaves con `smoothstep`, combinados con opacidad máxima ≈ 0.07 (< 0.08), en tonos océano profundo y abismo.
  - Capa 2 — Estrellas: se conserva la lógica procedural con umbral ajustado por densidad, más cuatro anclas brillantes (estrellas de referencia) con variación de color (azul frío, dorado cálido, blanco).
- Nuevo uniform `uStarDensity` (0..1) que escala el umbral de estrellas, la potencia y las anclas.
- Nueva interfaz `SkyLayerOptions` con campo `starDensity`.
- `createSkyLayer(registry, opts)` acepta `starDensity` (por defecto 1.0), clampeado a [0,1].

**Justificación:** Implementa las capas 0, 1 y 2 del concepto «El Abismo Vivo» sin añadir meshes ni renderers nuevos; reutiliza la esfera BackSide existente. El uniform permite escalar la densidad por perfil sin duplicar shaders.

### F.2 `src/app/pages/seccion3/atlas/engine/scene-builder.ts`

**Cambios:**
- Al crear la capa de cielo, se calcula `starDensity` según el perfil: T0 = 1.0, T1 = 0.75, T2 = 0.45, T3 = 0.0 (T3 no crea cielo porque `quality.stars === false`).

**Justificación:** Cumple el requisito de escalar el conteo de estrellas por perfil T0–T3. No se añaden nuevos meshes ni bucles.

### F.3 `src/app/pages/seccion3/seccion3.scss`

**Cambios:**
- El fondo de `section` se sustituye por `background-color: #030817;` (color base del abismo), eliminando los gradientes radiales previos.

**Justificación:** El canvas pinta las capas 0–3; el CSS solo conserva el color base del abismo como respaldo, evitando costura CSS ↔ Canvas.

### F.4 `src/app/pages/seccion3/atlas/atlas-globe.ts` (estilos inline)

**Cambios:**
- El fondo de `:host` (antes de estar listo) cambia de degradado `rgba(24,44,82,0.55) → rgba(4,6,12,0.95)` a `#030817`.
- El fondo del stage en estado listo cambia del mismo degradado a `#030817`.

**Justificación:** Elimina el degradado que competía con el canvas y alinea el respaldo con el abismo, evitando costura visual.

Las capas 3 (halo), 4 (planeta) y 5 (interfaz) se conservan tal cual existen (atmósfera/rim, globo, UI). Su refinamiento detallado corresponde a 4B-2 a 4B-4.

---

## G. Implementación realizada

- Capa 0 (Abismo base): degradado radial `#030817 → #082C43` centrado donde está el planeta.
- Capa 1 (Nebulosidad): tres blobs con opacidad combinada < 0.08.
- Capa 2 (Estrellas): procedurales + 4 anclas brillantes + variación de color, escaladas por `uStarDensity`.
- Escalado por perfil T0–T3 mediante `starDensity`.
- Integración CSS ↔ Canvas: fondos alineados a `#030817`.

---

## H. Resultados de rendimiento

Medición de FPS ejecutada con Chrome headless (CDP, SwiftShader) sobre `http://127.0.0.1:4200/seccion3`:

| Medición | Antes (pre-4B-1) | Después (post-4B-1) |
|---|---|---|
| FPS (SwiftShader, escritorio 1920×1080) | 2 | 3 |

**Limitación importante:** SwiftShader es renderizado por software y no es representativo del rendimiento con GPU real. No se dispone de profiler de GPU en este entorno. La medición sirve únicamente para verificar que la aplicación carga y renderiza sin bloqueo tras los cambios. No se inventan valores de FPS real.

Criterio de aceptación de 4B-1: FPS ≥ 30 en T1. No se pudo verificar con GPU real en este entorno; se documenta como pendiente.

---

## I. Resultados responsive

Capturas reales generadas en `evidencia-fase4b-1/`:

| Archivo | Dimensiones |
|---|---|
| `vista-planetaria-1920x1080.png` | 1920 × 1080 ✓ |
| `vista-planetaria-1366x768.png` | 1366 × 768 ✓ |
| `vista-planetaria-834x1112.png` | 834 × 1112 ✓ |
| `vista-planetaria-390x844.png` | 390 × 844 ✓ |

Inspección visual (captura 1920×1080): el planeta se renderiza completo, el fondo es oscuro (abismo) coherente, la interfaz (barra lateral, panel de tiempo, etiquetas) permanece funcional. No se observa costura visible entre el CSS y el canvas (ambos abismo `#030817`).

---

## J. Resultados de pruebas

Comandos ejecutados:

1. `npx tsc --noEmit -p tsconfig.app.json` → salida 0, sin errores.
2. `npx ng build` → salida 0. Mismas 3 advertencias preexistentes (presupuesto inicial 514.92 kB, estilos de componente 7.63 kB, CommonJS `suncalc`).
3. `npx ng test --watch=false` → 28 archivos, 206/206 pruebas correctas.

Sin regresiones. Sin dependencias nuevas. Un renderer y un bucle GSAP; sin render loops duplicados.

---

## K. Comparación con la línea base

| Aspecto | Antes (Fase 3B cerrada) | Después (4B-1) |
|---|---|---|
| Capas de fondo | 1 shader combinado (cielo + banda + estrellas) | 3 capas explícitas (abismo, nebulosidad, estrellas) + halo/planeta/interfaz existentes |
| Nebulosidad | Banda diagonal tenue | 3 blobs con opacidad < 0.08 |
| Anclas brillantes | No | 4 estrellas de referencia |
| Escalado de estrellas por perfil | Solo booleano `quality.stars` | `uStarDensity` por tier (T0 1.0 / T1 0.75 / T2 0.45 / T3 off) |
| Fondo CSS | Gradientes radiales sobre `#05091a` | `#030817` (abismo) |
| Host loading/ready | Degradado azul | `#030817` |
| Costura CSS ↔ Canvas | Riesgo presente | Eliminado (ambos abismo) |
| Pruebas | 206/206 | 206/206 |

---

## L. Problemas encontrados

- Ningún problema bloqueante. El build y las pruebas pasan.
- La advertencia de presupuesto de estilos del componente (7.63 kB vs 4 kB) es preexistente y no se agravó (la modificación no añade estilos al componente; solo se tocaron estilos inline existentes).

---

## M. Limitaciones

- FPS no medido con GPU real (sin profiler en este entorno). Solo se verificó carga/renderizado con SwiftShader (2→3 FPS, no representativo).
- `prefers-reduced-motion` y fallback 2D verificados por inspección de código, no interactivamente en esta subfase.
- La nebulosidad se implementa en el shader (capa de cielo) en lugar de CSS, por coherencia con las demás capas y evitar costura. La recomendación del documento rector (CSS cuando sea posible) se priorizó por coherencia visual; el coste es mínimo (3 blobs en un shader ya existente).
- Las capas 3 (halo), 4 (planeta) y 5 (interfaz) no se refinan en esta subfase (corresponden a 4B-2 a 4B-4).

---

## N. Pendientes

1. Medir FPS con GPU real en los cuatro perfiles T0–T3 (bloqueante para declarar 4B-1 cerrada).
2. Validar `prefers-reduced-motion` y fallback 2D interactivamente.
3. Validar comportamiento en orientación vertical/horizontal y desmontaje/montaje del motor.
4. Auditoría de 4B-1 por el responsable del proyecto.
5. Si se aprueba, iniciar 4B-2 (Planeta, iluminación y profundidad).

---

## O. Criterios de aceptación

### Diseño
- [x] Fondo con capas de profundidad (abismo, nebulosidad, estrellas) visibles.
- [x] Sin costura CSS ↔ Canvas (ambos abismo `#030817`).
- [ ] FPS ≥ 30 en T1 (pendiente de medición con GPU real).

### Arquitectura
- [x] Three.js permanece en `atlas/engine/`.
- [x] Sin nuevos renderers ni bucles.
- [x] Un único `simTime`, ticker GSAP y render loop conservados.
- [x] Desmontaje limpio del motor conservado.
- [x] Perfiles T0–T3 respetados (starDensity por tier).
- [x] Fallback 2D y `prefers-reduced-motion` conservados en código.

### Funcionalidad
- [x] Navegación MUNDO → PAÍS → DESTINO conservada.
- [x] 50 destinos y videos sin alterar.
- [x] Visor inmersivo sin modificar.
- [x] Modos de luz funcionales.
- [x] Capas geográficas funcionales.
- [x] Búsqueda de destinos funcional.
- [x] ESC cierra paneles y regresa al mundo.
- [x] Seleccionar un destino no inicia automáticamente el video.

---

## P. Veredicto técnico

**4B-1 IMPLEMENTADO — PENDIENTE DE AUDITORÍA.**

La implementación cumple el alcance documentado de 4B-1 (ambiente espacial con capas 0, 1 y 2, integración CSS ↔ Canvas, escalado por perfil). Las pruebas técnicas (tsc, build, 206 tests) pasan sin regresiones. Las limitaciones (FPS con GPU real, validación interactiva de reduced-motion y fallback 2D) permanecen documentadas y no bloquean la entrega para auditoría.

No se declara aprobada la subfase por cuenta propia. No se inicia 4B-2 automáticamente. Se entrega para revisión del responsable del proyecto.

No se realizaron commits, pushes ni despliegues.
No se modificaron `/seccion1` ni `/seccion2`.
No se alteraron los 50 destinos ni sus videos.
No se modificó el portal ni el comportamiento de reproducción.
