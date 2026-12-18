# AUDITORÍA DE CIERRE — FASE 4B-1
## Ambiente espacial y composición general — Atlas de Luz

**Fecha:** 12 de diciembre de 2026
**Ruta auditada:** `/seccion3`
**Tipo:** Auditoría técnica, visual y funcional. Sin cambios en el producto.
**Veredicto:** **REQUIERE CORRECCIONES**

---

## A. Objetivo y alcance

Determinar si la subfase 4B-1 (capas 0–2 del ambiente espacial, integración CSS ↔ Canvas y escalado de estrellas por perfil) cumple la dirección artística aprobada en 4A-R y puede dar paso a 4B-2.

**Alcance revisado:**
- `src/app/pages/seccion3/atlas/engine/space.ts`
- `src/app/pages/seccion3/atlas/engine/scene-builder.ts`
- `src/app/pages/seccion3/seccion3.scss`
- `src/app/pages/seccion3/atlas/atlas-globe.ts`
- Integración en `globe-engine.ts`, `quality.ts`, `perf-tier.ts`, `resource-registry.ts`, `frame-loop.ts`.
- Evidencias de `evidencia-fase4b-1/` y líneas base de `evidencia-fase3b-correcciones/`.

**Fuera de alcance:** capas 3–5 (halo, planeta, interfaz), 4B-2 a 4B-6, catálogo de 50 destinos, vídeos, navegación y portal.

**Restricción respetada:** no se modificó ningún archivo del producto ni se implementaron correcciones durante esta auditoría.

---

## B. Documentación consultada

- `FASE_4A_R1_REFINAMIENTO_FINAL_DIRECCION_ARTISTICA_ATLAS.md` (documento rector).
- `FASE_4A_R_REVISION_FINAL_DIRECCION_ARTISTICA_ATLAS.md`.
- `FASE_4B_1_IMPLEMENTACION_ATLAS.md`.
- Evidencias de la revisión 4A-R:
  - `evidencia-fase4a-r1-refinamiento/mockup-01-mundo-escritorio-1920x1080.png`
  - `evidencia-fase4a-r1-refinamiento/mockup-07-ambiente-espacial-planeta.png`
- Evidencias previas de la línea base:
  - `evidencia-fase3b-correcciones/vista-planetaria-1366x768.png`
  - `evidencia-fase3b-correcciones/vista-planetaria-834x1112.png`
- Evidencias actuales: `evidencia-fase4b-1/vista-planetaria-*.png`.

**Discrepancias documentales:** no hay contradicciones de dirección artística. La revisión más reciente (4A-R1, secciones E.2, E.5 y J) confirma: Abismo `#030817` dominante, degradado radial **muy sutil** hacia `#082C43`, nebulosidad con opacidad < 0.08, 3–5 anclas brillantes, variación cromática y seis capas. Las cifras de conteo de estrellas (T0 ~300, T1 ~200, T2 ~120) aparecen en el informe de implementación, no en el documento rector.

---

## C. Auditoría del abismo base

**Código (`space.ts`, fragment shader):**

```glsl
vec3 abismo = vec3(0.0118, 0.0314, 0.0902);      // ≈ #030817
vec3 oceanDeep = vec3(0.0314, 0.1725, 0.2627);   // ≈ #082C43
float centerGlow = smoothstep(1.15, 0.0, centerDist);
vec3 col = mix(abismo, oceanDeep, centerGlow * 0.38);
```

- **Color base:** correcto, `#030817` (0.0118, 0.0314, 0.0902).
- **Degradado radial:** existe y es continuo dentro del Canvas. Dirección `(0, 0.05, -1)`, centrada en el planeta.
- **Profundidad:** la transición no tiene bandas ni escalones internos.
- **Costura CSS ↔ Canvas:** **NO se cumple.** Es el hallazgo H-01.
- **Competencia con el planeta:** el campo azul resultante es más brillante que el de la referencia 4A-R. Es el hallazgo H-04.

**Evidencia de costura (píxeles reales):**

| Captura | Transición | Valor observado |
|---|---|---|
| 1920×1080 | Horizontal, y=900: x=94 → x=96 | `(3,8,23)` → `(0,1,50)` |
| 1920×1080 | Interior del Canvas, y=900, x=1600 | `(0,61,111)` |
| 1366×768 | Vertical, x=300: y=742 → y=744 | `(0,10,53)` → `(3,8,23)` |

El fondo de página es exactamente `#030817` (`3,8,23`). El borde del Canvas salta en 1–2 píxeles a azul saturado (hasta B=111). No hay degradado de unión: es un corte recto perceptible, visible en la captura 1366×768 como un rectángulo azul sobre la página casi negra.

---

## D. Auditoría de nebulosidad

- Existe una capa independiente dentro del shader (tres blobs con `smoothstep`).
- Opacidad máxima: `(n1*0.55 + n2*0.30 + n3*0.15) * 0.07`; el coeficiente máximo es **0.07 < 0.08**. Cumple.
- No produce ruido, bandas ni patrones repetitivos: los blobs son funciones suaves.
- **Profundidad aportada:** prácticamente nula. El incremento máximo en el canal azul es ≈ `0.07 × (0.2627 − 0.0902) ≈ 0.012` (≈ 3 niveles de 255) sobre el abismo. En las cuatro capturas la nebulosidad no se distingue.
- No convierte en mancha dominante (no hay riesgo de ello con esta amplitud).

---

## E. Auditoría de estrellas

- **Distribución:** rejilla de celdas 3D con `hash31`; umbral `step(threshold, h)`.
- **Anclas:** 4 direcciones fijas (`a0`–`a3`), dentro del rango 3–5 exigido. Brillos 1.5/1.3/1.2/1.1.
- **Variación cromática:** sí (azul frío, dorado cálido, blanco) con `mix(tintCold, tintWarm, step(0.62, h2))`.
- **Clusters:** **no implementados.** No hay campo de densidad secundario ni agrupación; la rejilla es uniforme.
- **Tamaño:** el núcleo usa `smoothstep(0.38, 0.02, length(f))`, igual para todas las estrellas; solo varía el brillo, no el tamaño.
- **Anclas y protagonismo:** no distraen del planeta; son puntos discretos.
- **Adaptación por perfil:** parcial. Es el hallazgo H-02 (la densidad casi no cambia el conteo).

Las estrellas son estáticas: no hay parpadeo que desactivar con `prefers-reduced-motion` (ver sección L).

---

## F. Auditoría de perfiles T0–T3

**Recorrido real del valor:**

1. `buildGlobeScene` calcula `starDensity` con `quality.id` (T0 1.0, T1 0.75, T2 0.45, T3 0.0) en `scene-builder.ts:67`.
2. Llama `createSkyLayer(registry, { starDensity })`.
3. `createSkyLayer` lo clampea a [0,1] y lo asigna a `uniforms.uStarDensity.value` (`space.ts:86-90`).
4. El shader usa el uniform en el umbral, el brillo y las anclas.

**Comprobaciones:**

| Perfil | Valor reportado | Valor en código | Llega al shader | Efecto real |
|---|---:|---:|---|---|
| T0 | 1.0 | 1.0 | Sí | Umbral 0.985 → 1.5 % de celdas |
| T1 | 0.75 | 0.75 | Sí | Umbral 0.98675 → 1.32 % |
| T2 | 0.45 | 0.45 | Sí | Umbral 0.98885 → 1.12 % |
| T3 | 0 | 0.0 | **No** | No se crea la capa de cielo |

- **T2 conserva ≈ 74 % del conteo de T0**, no el 45 % que sugiere la tabla. El valor 0.45 reduce sobre todo el **brillo** (multiplicación lineal), no la cantidad. Hallazgo H-02.
- **T3:** `quality.stars === false`, por lo que `createSkyLayer` no se ejecuta. El valor 0.0 es código muerto. T3 pierde también las capas 0 y 1 (abismo con degradado y nebulosidad), no solo las estrellas. Hallazgo H-03.
- **Cambio de perfil en caliente:** no existe. El tier se resuelve una vez al montar (`atlas-globe.ts:1186`) y el uniform nunca se actualiza después. No hay regresión (antes tampoco existía), pero la afirmación «el cambio de perfil actualiza la escena» no puede verificarse ni está implementada. Se registra como PENDIENTE (H-08).
- **Recursos duplicados al cambiar de perfil:** no aplica (no hay cambio en caliente). Al reconstruir la escena por carga de nubes sí se crea una segunda esfera de cielo (ver H-06).
- **T3 sin estrellas por ruta alternativa:** correcto. El fondo de T3 queda plano `#030817` sin estrellas; no hay otra generación (CSS o sprites).

---

## G. Continuidad CSS ↔ Canvas

| Elemento | Color | Estado |
|---|---|---|
| `section` (`seccion3.scss:10`) | `#030817` | Correcto |
| `:host` antes de listo (`atlas-globe.ts:559`) | `#030817` | Correcto |
| `.stage` listo (`atlas-globe.ts:588`) | `#030817` | Correcto |
| Fondo del shader en el centro | `#030817 → #082C43` | Correcto |
| Fondo del shader en el borde visible | Hasta `(0,61,111)` | **No vuelve al abismo** |

La alineación de colores CSS es correcta, pero la continuidad **no** se alcanza: el Canvas termina en azul y la página en `#030817`. La afirmación de la sección G del informe de implementación («Integración CSS ↔ Canvas: fondos alineados») es cierta solo para el color nominal, no para el resultado en pantalla. H-01.

Además, la viñeta `.stage::after` (radial `rgba(1,2,6,0.42)` en bordes) oscurece pero no elimina el escalón.

---

## H. Composición visual

- **Planeta protagonista:** sí en 1920×1080 y 1366×768; en tablet y móvil la interfaz tapa parte del globo, como estaba previsto.
- **Espacio:** tiene profundidad, pero el azul es más intenso que la referencia. En el mockup 01 el fondo es casi negro con un halo muy local; en el producto el campo azul ocupa todo el escenario. H-04.
- **Capas diferenciadas:** halo, planeta e interfaz siguen separados; no se tocaron sus shaders ni su geometría (mtimes de `globe-material.ts` 00:37, `globe-engine.ts` 00:30, `planet-controls.ts` 00:30, todos anteriores a 4B-1 a las 17:43).
- **Capas reservadas:** no se modificaron anticipadamente. Correcto.
- **Captura 1920×1080:** el título aparece como «Atlas de L» porque se capturó durante el efecto de máquina de escribir (`typewriteElement` oculta cada carácter con `yPercent: 110` y `opacity: 0`). No es un defecto del producto, pero invalida esa captura como prueba del estado final. H-07.

---

## I. Responsive

**Dimensiones verificadas por cabecera IHDR:**

| Archivo | Declarada | Real |
|---|---|---|
| `vista-planetaria-1920x1080.png` | 1920×1080 | 1920×1080 ✓ |
| `vista-planetaria-1366x768.png` | 1366×768 | 1366×768 ✓ |
| `vista-planetaria-834x1112.png` | 834×1112 | 834×1112 ✓ |
| `vista-planetaria-390x844.png` | 390×844 | 390×844 ✓ |

**Composición observada:**

- **1920×1080:** planeta completamente visible, centrado-izquierda. Espacio amplio. Sin desbordamiento de página.
- **1366×768:** el planeta se sale del contenedor por la izquierda y por abajo; el limbo inferior queda cortado. La escala supera el ~48 % de ancho previsto.
- **834×1112:** globo cortado por izquierda, derecha e inferior; ocupa casi todo el ancho. Etiquetas y panel legibles.
- **390×844:** globo muy recortado; etiquetas próximas al borde derecho («Arabia Saudita» queda ajustada). Barra inferior de 4 tabs visible y legible.

La escala y el encuadre no los cambió 4B-1 (solo fondos y shader del cielo). Por tanto, el recorte se clasifica como **heredado**, no como regresión de esta subfase, y corresponde a 4B-6. H-09.

No hay evidencias de móvil en horizontal (landscape) distintas de 1366×768. La continuidad del fondo en portrait y landscape no puede confirmarse con par de capturas equivalente; se declara pendiente.

---

## J. Rendimiento

- **Geometrías:** se reutiliza la esfera `SphereGeometry(50, 32, 24)` ya existente; no se añaden meshes nuevos.
- **Estrellas:** procedurales en fragment shader, sin partículas ni buffers.
- **Coste por fotograma:** fijo, sin bucles ni ramas de longitud variable. Añade 3 `length`/`smoothstep` para nebulosa y 4 para anclas; el coste dominante siguen siendo los dos `hash31` por píxel, ya presentes.
- **`uStarDensity`:** se lee del uniform; no hay subida por fotograma ni cálculos en CPU.
- **Render loops:** uno solo (`frame-loop.ts` vía `gsap.ticker`). Sin `requestAnimationFrame` propio ni `setAnimationLoop` en el motor.
- **Renderers:** uno por montaje (`globe-engine.ts:213`). Sin renderizadores adicionales.
- **Tickers GSAP nuevos:** ninguno. `time-controller.ts` ya existía.
- **Memoria:** al reconstruir la escena por la carga diferida de nubes (`rebuildSceneWithClouds`) se crea una nueva esfera de cielo y su material; los anteriores quedan registrados hasta `disposeAll()`. Fuga pequeña y acotada. H-06.
- **FPS:** no medible con GPU real en este entorno. La medición con SwiftShader del informe (2 → 3 FPS) no es representativa y no se usa como aprobación. PENDIENTE (H-08).

---

## K. Arquitectura

- Three.js permanece exclusivamente en `atlas/engine/`. Correcto.
- Shader y opciones encapsulados en `space.ts`; el cálculo de perfil en `scene-builder.ts`. Sin duplicación.
- Un único `simTime`, un ticker, un renderer, un render loop. Correcto.
- Recursos registrados en `ResourceRegistry` (geometría, material y mesh). Correcto dentro del patrón existente.
- Sin dependencias nuevas: `space.ts` solo importa `three`; `scene-builder.ts`, módulos locales.
- **Alcance de archivos:** `/seccion1` y `/seccion2` conservan fecha de modificación 2026-12-08; los cambios de 4B-1 son del 2026-12-12 a las 17:43. No fueron tocados por esta subfase. (El repositorio no tiene commits; la comparación se hizo por marcas de tiempo y contenido.)
- Archivos de capas 3–5 sin cambios posteriores al 12-12 00:37.

---

## L. Accesibilidad y fallback 2D

- **`prefers-reduced-motion`:** `MotionPreferenceService.reduced()` se pasa al motor y al portal. El motor desactiva amortiguación de cámara y reduce duraciones de navegación a 0 (`globe-engine.ts:252, 342, 1099, 1349`). El typewrite muestra el texto de inmediato (`swarm.service.ts`, rama `this.reduced`). Las estrellas del cielo son estáticas: no hay parpadeo que desactivar. **Verificado por código y por pruebas existentes; no verificado interactivamente en esta auditoría.**
- **Fallback 2D / sin WebGL:** si el montaje falla, `atlas-globe.ts:2107` muestra «No se pudo cargar el globo. Puedes seguir explorando la sección.». El fondo de la sección y del host es `#030817`, de modo que la interfaz no depende del Canvas. **Verificado por código; no probado interactivamente en esta subfase.**
- **T3:** perfil reducido con WebGL; si el contexto falla, aplica el mismo aviso. El fondo de T3 es plano `#030817` (sin cielo), lo que elimina la costura en ese perfil, pero también la profundidad. H-03.
- **Dependencias que impidan cargar la interfaz:** ninguna. El motor se monta después del DOM; un fallo de WebGL no bloquea paneles ni navegación.

---

## M. Regresión

Comandos ejecutados en esta auditoría:

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | **0 errores** (exit 0) |
| `npx ng build` | **Exit 0**; mismas 3 advertencias preexistentes |
| `npx ng test --watch=false` | **28 archivos, 206/206 pruebas** (exit 0) |

Advertencias del build (idénticas a la línea base):

1. Presupuesto inicial superado: 514.92 kB (límite 500 kB).
2. Estilos de componente `atlas-globe.ts`: 7.63 kB (límite 4 kB).
3. `suncalc` no es ESM (CommonJS).

No hay advertencias nuevas, pruebas omitidas ni cambios inesperados. La regresión técnica coincide con la línea base reportada.

---

## N. Matriz de hallazgos

| ID | Severidad | Componente | Evidencia | Esperado | Observado | Impacto | Recomendación |
|---|---|---|---|---|---|---|---|
| **H-01** | **ALTO** | `space.ts` + CSS del stage | 1920: x=94 `(3,8,23)` → x=96 `(0,1,50)`; 1366: y=742 `(0,10,53)` → y=744 `(3,8,23)` | Fondo sin costura; el Canvas debe fundirse con la sección | Corte recto visible entre el borde del Canvas (azul) y la página (`#030817`) | Incumple un criterio de aceptación explícito; se ve como una caja azul | Hacer que el degradado vuelva al abismo en el borde del campo visible, o fundir el borde del escenario con el fondo de la sección |
| **H-02** | MEDIO | `space.ts` (umbral y brillo) | `threshold = 0.992 − 0.007·d`: P = 1.5 / 1.32 / 1.12 %; T2 conserva 74 % del conteo; sin clusters | Densidad adaptada por perfil (T0 ~300, T1 ~200, T2 ~120) y clusters suaves | El valor solo atenúa el brillo; el conteo apenas baja y no hay clusters | Los perfiles no reducen carga de estrellas como se reporta; falta un rasgo de dirección artística | Escalar el conteo con rechazo por densidad y añadir un campo de agrupación suave |
| **H-03** | MEDIO | `scene-builder.ts` / `quality.ts` | `if (quality.stars)` envuelve todo `createSkyLayer`; T3 `stars:false` | T3 conserva abismo y nebulosa, sin estrellas | T3 no crea cielo: pierde capas 0 y 1; `uStarDensity = 0` nunca se usa | Fondo de T3 plano, distinto del resto; el valor reportado es código muerto | Crear siempre el cielo y usar `uStarDensity` para apagar solo las estrellas en T3 |
| **H-04** | MEDIO | `space.ts` (amplitud del degradado) | Interior del Canvas hasta `(0,61,111)`; comparación con mockups 01 y 07 | Degradado radial **muy sutil**; abismo dominante | Campo azul saturado en todo el escenario | Reduce la sensación de profundidad y compite con el planeta | Bajar la mezcla y estrechar el radio del halo central |
| **H-05** | BAJO | `space.ts` (nebulosa) | Coeficiente máx. 0.07; ΔB ≈ 3/255; no visible en las 4 capturas | Aportar profundidad sin mancha | Cumple el límite, pero no se percibe | La capa no aporta nada visual | Subir la amplitud dentro de < 0.08 y ampliar los blobs |
| **H-06** | BAJO | `globe-engine.ts` / `space.ts` | `rebuildSceneWithClouds` crea otra esfera y material de cielo; el anterior sigue en el registro | Sin recursos duplicados | Recursos antiguos se liberan solo en `disposeAll()` | Fuga pequeña y acotada | Reutilizar el cielo o liberar la escena anterior al reconstruir |
| **H-07** | BAJO | Evidencia 1920×1080 | Título «Atlas de L» por typewrite a medio revelar | Captura del estado final | Captura durante la animación de entrada | La evidencia no documenta la composición final | Recapturar tras completar la entrada (≥ 1.5 s) |
| **H-08** | PENDIENTE DE VALIDACIÓN | Rendimiento / accesibilidad / perfiles | Sin profiler de GPU; sin prueba interactiva | FPS ≥ 30 en T1; reduced-motion y fallback 2D probados; cambio de perfil aplicado | Solo verificación por código y SwiftShader (no representativo); no existe cambio de perfil en caliente | No se puede aprobar el criterio de FPS ni la interacción | Medir con GPU real; probar reduced-motion y fallback 2D; definir si el tier se actualiza en caliente |
| **H-09** | BAJO (heredado) | Cámara / responsive | 1366, 834 y 390 recortan el globo; escala lejos del 48–70 % previsto | Globo completo y escala según J.2–J.5 | Globo sobredimensionado y recortado en 3 de 4 capturas | Composición degradada en tablet y móvil | Corregir en 4B-6; no es regresión de 4B-1 |

**Sin hallazgos CRÍTICOS.**

---

## O. Evidencias y limitaciones

**Inspeccionado:**
- Código completo de `space.ts`, `scene-builder.ts`, `quality.ts`, `perf-tier.ts`, `resource-registry.ts`, `frame-loop.ts` y las partes relevantes de `globe-engine.ts` y `atlas-globe.ts`.
- Las cuatro capturas de `evidencia-fase4b-1/`, con dimensiones verificadas.
- Comparación visual con `evidencia-fase3b-correcciones/` y los mockups 01 y 07 de 4A-R1.
- Muestreo de píxeles reales (RGB) sobre las capturas 1920×1080 y 1366×768 para medir la costura.
- Marcas de tiempo de archivos para confirmar el alcance.

**Limitaciones declaradas:**
1. **FPS:** no hay GPU real ni profiler en este entorno. SwiftShader (2 → 3 FPS) no es representativo. El criterio FPS ≥ 30 en T1 queda PENDIENTE.
2. **`prefers-reduced-motion`, fallback 2D y pérdida de WebGL:** verificados por código y por pruebas automatizadas existentes, no con interacción real en esta auditoría.
3. **Cambio de perfil en caliente:** no existe mecanismo; no se puede probar.
4. **Responsive:** no hay capturas de móvil en landscape; la continuidad del fondo en ambas orientaciones no está documentada.
5. **Captura 1920:** tomada durante la animación del título; no refleja el estado final.
6. **T3:** no hay captura específica que demuestre el perfil T3; la captura 390×844 corresponde a T3 por ancho (< 640), pero no está etiquetada como tal.

---

## P. Veredicto final

# REQUIERE CORRECCIONES

La implementación compila, construye y pasa las 206 pruebas sin regresiones, y la arquitectura se mantiene (un renderer, un bucle, Three.js en `engine/`, sin dependencias nuevas). Sin embargo, no cumple dos criterios verificables de la subfase:

1. **La costura CSS ↔ Canvas existe y es visible.** El degradado no vuelve al abismo en el borde del Canvas; hay un corte medible de `#030817` a azul saturado. Es un criterio de aceptación explícito de 4B-1 (H-01, ALTO).
2. **El escalado de estrellas por perfil no reduce el conteo como se reporta** (H-02) y **T3 elimina también las capas 0 y 1**, no solo las estrellas (H-03).

Además, el degradado es más intenso que la dirección «muy sutil» y que los mockups de 4A-R (H-04).

**No se aprueba el paso a 4B-2.** Corregir H-01 (bloqueante de la subfase) y decidir H-02, H-03 y H-04 antes de continuar. H-05 a H-07 son mejoras menores; H-08 exige medición con GPU real y pruebas interactivas; H-09 corresponde a 4B-6.

**No se modificó ningún archivo del producto. No se implementó 4B-2. No se crearon commits, pushes ni despliegues. No se sobrescribieron evidencias anteriores.**

Se detiene la auditoría y se espera revisión y autorización explícita.
