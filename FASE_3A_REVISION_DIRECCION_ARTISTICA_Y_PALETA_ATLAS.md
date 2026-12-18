# FASE 3A — REVISIÓN DE DIRECCIÓN ARTÍSTICA Y PALETA (ATLAS DE LUZ, `/seccion3`)

**Fecha:** 12 de diciembre de 2026  
**Ruta:** `/seccion3` (Atlas de Luz)  
**Tipo:** revisión de la propuesta artística y cromática. **No se ha modificado ningún archivo del producto.**  
**Base:** `FASE_3_PROPUESTA_ENTORNO_PLANETARIO_ATLAS.md`, `AUDITORIA_PALETA_CROMATICA_ATLAS.md`, `AUDITORIA_FINAL_CIERRE_FASES_1_Y_2.md`, `FASE_2B_IMPLEMENTACION_IDENTIDAD_ATLAS.md`, `FASE_2_PROPUESTA_IDENTIDAD_VISUAL_ATLAS.md`, código de `src/app/pages/seccion3` y los cinco mockups nuevos.  
**Estado:** esperando revisión y aprobación expresa del usuario. No se implementa nada hasta la aprobación.

**Resumen en una frase:** evolucionar la identidad aprobada (azul noche + dorado) hacia una dirección oceánica, abisal y bioluminiscente inspirada en Atlas de Mobile Legends: Bang Bang, con una jerarquía cromática de seis colores, sin copiar el personaje, sus modelos, texturas ni ilustraciones, y sin tocar la lógica geográfica, los modos solares ni el portal.

---

## 0. Cómo leer esta revisión

- Las secciones A–T responden al encargo de revisión.
- Los valores numéricos son propuestas para la Fase 3B, no decisiones tomadas.
- Las decisiones que necesitan aprobación explícita se marcan con **[DECISIÓN]**.
- Los mockups nuevos están en `evidencia-fase3-revision/`.
- No se modifica `/seccion1`, `/seccion2`, el catálogo de 50 destinos, las asociaciones vídeo-destino ni los archivos de vídeo/audio.
- La propuesta original (`FASE_3_PROPUESTA_ENTORNO_PLANETARIO_ATLAS.md`) y sus mockups (`evidencia-fase3-propuesta/`) se conservan como evidencia histórica.

---

## A. Resumen ejecutivo

1. La propuesta original es técnicamente sólida y se conserva casi en su totalidad (arquitectura, shaders, perfiles T0–T3, fallback 2D, H-06).
2. La auditoría cromática determinó que la paleta inspirada en Atlas de MLBB **no estaba implementada ni representada**. Solo el dorado `#D4A857` coincidía, por ser la identidad aprobada en la Fase 2B.
3. Esta revisión define una **dirección artística definitiva** para la Fase 3B, inspirada en profundidad marina, energía oceánica, luz fría, transparencia y contraste solar.
4. Se adopta una **paleta de seis colores** con jerarquía de uso y proporciones orientativas.
5. Se identifican los **tonos naranjas legacy** y se propone una sustitución cromática controlada, sin eliminar el dorado solar.
6. Se generan **cinco mockups nuevos** que reflejan la misma identidad en las cuatro resoluciones obligatorias más un detalle artístico.
7. Las **ocho observaciones heredadas** se clasifican sin marcar ninguna como resuelta.
8. No se inicia la Fase 3B.

---

## B. Diagnóstico de la propuesta original

### B.1 Lo que la propuesta original hacía bien

- Diagnóstico completo del entorno (inventario, limitaciones visuales y técnicas).
- Dirección artística clara: planeta protagonista, luz natural, atmósfera integrada, nubes con profundidad, espacio discreto.
- Parámetros concretos de shader para superficie, atmósfera, nubes, espacio e iluminación.
- Estrategia de H-06 bien fundamentada (interpolación vertical, backup, validación).
- Plan de implementación por componentes y criterios de aceptación.
- Respeto a la arquitectura (un renderer, un bucle, T0–T3, fallback 2D, `prefers-reduced-motion`).

### B.2 Lo que la propuesta original no resolvía

- **Paleta cromática:** definía una "Paleta del entorno planetario" con valores `vec3` que no correspondían a la referencia MLBB ni a los tokens CSS aprobados. Solo el dorado solar coincidía.
- **Mockups:** representaban azul noche + dorado, sin cian/turquesa ni la jerarquía oceánica propuesta.
- **Naranja legacy:** identificado en la auditoría, pero sin tabla de sustituciones detallada.
- **Punto de verdad cromático:** los colores del entorno 3D se resolvían en GLSL con `vec3` literales, sin centralización.
- **Proporciones de uso:** no definía cuánto de cada color debía ocupar.

### B.3 Consecuencia

La propuesta original era técnicamente coherente, pero su identidad cromática no estaba alineada con la nueva dirección artística. Esta revisión corrige esa brecha sin descartar el trabajo aprobado.

---

## C. Decisiones artísticas definitivas

### C.1 Lo que se conserva (aprobado en Fases 1 y 2)

- **Space Grotesk** como única tipografía.
- **Minimalismo inteligente**: menos texto explicativo, controles reconocibles.
- **Espacio profundo** como fondo, evolucionado hacia el lenguaje abisal.
- **Dorado `#D4A857`** como acento solar secundario.
- **Superficies glass** (blur 14 px), adaptadas a una apariencia más oceánica sin convertir todos los paneles en superficies brillantes.
- **Iconografía fina y funcional** (iconos outline).
- **Navbar condicional** "03 ATLAS DE LUZ" (solo en `/seccion3`).
- **Barra inferior compacta en móvil**.
- **Bottom sheet inicialmente colapsado** en móvil.
- **Navegación jerárquica** MUNDO → PAÍS → DESTINO.
- **Acercamiento cinematográfico** a países y destinos.

### C.2 Lo que evoluciona

- El espacio profundo pasa de azul noche genérico a **abisal** (`#030817`), más profundo y oscuro.
- Los océanos del planeta pasan de azul natural a una **lectura oceánica controlada** (océano profundo + energía oceánica en transiciones).
- La atmósfera gana **tonos fríos controlados** (hielo + bioluminiscencia selectiva).
- El dorado se mantiene como **luz solar secundaria**, no como color dominante.
- El glass se adapta con **bordes y brillos más fríos y sutiles**, sin exceso de turquesa.

### C.3 Concepto rector (sin cambios, reforzado)

El planeta es el escenario principal. El espacio, la atmósfera, las nubes, las sombras y la luz construyen la sensación de estar ante un mundo vivo.

La experiencia debe transmitir:
- Inmensidad.
- Profundidad.
- Realismo.
- Exploración.
- Belleza natural.
- Sensación de descubrimiento.

### C.4 Principios artísticos (sin cambios, reforzados)

1. El planeta domina el encuadre (35 %–55 % del ancho visible según resolución).
2. La luz es natural (terminador sigue al Sol real).
3. La atmósfera es integrada (se funde con la superficie).
4. Las nubes tienen profundidad (translúcidas, con iluminación solar).
5. El espacio es discreto (estrellas tenues, pocas).
6. La interfaz se retira (paneles translúcidos).
7. El realismo no es efectismo (sin anillos, destellos ni brillos artificiales).

### C.5 Lo que no se quiere (sin cambios)

- Una esfera plástica.
- Un halo exagerado.
- Demasiadas estrellas.
- Nubes blancas pegadas a la superficie.
- Brillos artificiales.
- Una composición donde la interfaz compita con el planeta.
- Un globo genérico de plantilla.
- **Nuevo:** exceso de cian, superficies completamente turquesas, bordes luminosos por todas partes, gradientes decorativos sin función, apariencia de ciencia ficción genérica.

---

## D. Paleta cromática y jerarquía

### D.1 Paleta de referencia (inspirada en Atlas de MLBB, no oficial)

| Color | HEX | RGB (0–1) | Función |
|---|---|---|---|
| Abismo | `#030817` | (0.012, 0.031, 0.090) | Espacio profundo y fondos. |
| Océano profundo | `#082C43` | (0.031, 0.173, 0.263) | Tonalidad oceánica principal. |
| Energía oceánica | `#087E91` | (0.031, 0.494, 0.569) | Transiciones y profundidad. |
| Bioluminiscencia | `#39D6D0` | (0.224, 0.839, 0.816) | Acentos luminosos selectivos. |
| Hielo | `#A7DCE5` | (0.655, 0.863, 0.898) | Atmósfera y reflejos fríos. |
| Dorado solar | `#D4A857` | (0.831, 0.659, 0.341) | Acento solar secundario. |

Estos colores son una propuesta conceptual para Atlas de Luz. No son una paleta oficial extraída de Mobile Legends: Bang Bang. No se copian modelos, texturas, diseños ni ilustraciones del personaje.

### D.2 Jerarquía de uso (proporciones orientativas)

| Color | Proporción orientativa | Rol | Dónde se usa |
|---|---|---|---|
| Abismo | ~40 % | Profundidad | Fondo espacial, paneles base, sombras. |
| Océano profundo | ~25 % | Identidad principal | Océanos del planeta, atmósfera nocturna, superficies base. |
| Energía oceánica | ~15 % | Conexión entre capas | Transiciones, atmósfera crepuscular, profundidad media. |
| Hielo | ~10 % | Separación atmosférica | Atmósfera diurna, reflejos, bordes de nubes. |
| Bioluminiscencia | ~5 % | Acento selectivo | Costas, bordes atmosféricos, estados activos puntuales. |
| Dorado solar | ~5 % | Luz solar secundaria | Terminador, estados activos de UI, foco. |

### D.3 Reglas de uso

- La bioluminiscencia es **selectiva y controlada**. No se usa en superficies completas.
- El hielo aporta **separación atmosférica**, no un tinte global.
- El dorado conserva su función de **luz solar secundaria** y de acento de UI.
- El océano profundo es la **identidad principal** del planeta, no un filtro decorativo.
- La energía oceánica **conecta capas**, no compite con el océano profundo.
- El abismo proporciona **profundidad**, no un fondo plano.

### D.4 Mapeo a GLSL y CSS (propuesta para la Fase 3B)

| Color | GLSL (vec3) | CSS token (propuesto) |
|---|---|---|
| Abismo | `vec3(0.012, 0.031, 0.090)` | `--adl-abyss: #030817` |
| Océano profundo | `vec3(0.031, 0.173, 0.263)` | `--adl-ocean-deep: #082C43` |
| Energía oceánica | `vec3(0.031, 0.494, 0.569)` | `--adl-ocean-energy: #087E91` |
| Bioluminiscencia | `vec3(0.224, 0.839, 0.816)` | `--adl-bio: #39D6D0` |
| Hielo | `vec3(0.655, 0.863, 0.898)` | `--adl-ice: #A7DCE5` |
| Dorado solar | `vec3(0.831, 0.659, 0.341)` | `--adl-gold: #d4a857` (ya existe) |

### D.5 Punto de verdad cromático (recomendación)

Los colores del entorno 3D se resuelven hoy en GLSL con `vec3` literales. Se recomienda, en la Fase 3B, centralizarlos en un módulo TypeScript exportado (por ejemplo, `atlas-palette.ts` dentro de `atlas/engine/`), consumido por los shaders como uniforms o inyectado en el código GLSL. Esto mantiene un único punto de verdad sin añadir dependencias.

### D.6 Evolución de la paleta original (C.3 de la propuesta original)

| Elemento | Valor original | Valor revisado | Función |
|---|---|---|---|
| Fondo espacial (bajo) | `vec3(0.0035, 0.0055, 0.011)` | `vec3(0.012, 0.031, 0.090)` (Abismo) | Más profundo, más azul. |
| Fondo espacial (alto) | `vec3(0.006, 0.009, 0.018)` | `vec3(0.031, 0.173, 0.263)` (Océano profundo, muy atenuado) | Transición abisal. |
| Atmósfera día | `vec3(0.30, 0.56, 0.98)` | `vec3(0.655, 0.863, 0.898)` (Hielo) mezclado con `vec3(0.031, 0.494, 0.569)` (Energía) | Más frío, más natural. |
| Atmósfera noche | `vec3(0.08, 0.15, 0.33)` | `vec3(0.031, 0.173, 0.263)` (Océano profundo) | Más oscuro, más profundo. |
| Crepúsculo (atmósfera) | `vec3(1.0, 0.50, 0.22)` | `vec3(1.0, 0.55, 0.25)` (se mantiene cálido) | Transición natural. |
| Resplandor solar (back) | `vec3(0.95, 0.58, 0.32)` | `vec3(0.831, 0.659, 0.341)` (Dorado solar) | Acento solar. |
| Océano (especular) | `vec3(1.0, 0.95, 0.86)` | `vec3(0.831, 0.659, 0.341)` (Dorado solar, atenuado) | Reflejo solar cálido. |
| Luces de ciudades | `vec3(1.0, 0.84, 0.62)` | Sin cambio (cálido) | Identidad de noche. |
| Nubes (día) | `vec3(0.98, 0.99, 1.0)` | `vec3(0.655, 0.863, 0.898)` (Hielo, muy atenuado) mezclado con blanco | Ligeramente más frío. |
| Nubes (crepúsculo) | `vec3(1.0, 0.62, 0.36)` | Sin cambio (cálido) | Transición natural. |
| Bioluminiscencia (nuevo) | No existía | `vec3(0.224, 0.839, 0.816)` selectivo | Acentos en costas y bordes atmosféricos. |

---

## E. Tabla de sustituciones de colores legacy

### E.1 Dónde aparecen los tonos legacy

Según la auditoría final (sección D.2) y la auditoría de paleta (sección 7):

| Color legacy | Ubicación | Elementos que lo usan |
|---|---|---|
| `#f4631e` / `rgba(244,99,30,...)` | `src/styles.scss` | Hover de `.destsearch-clear`, `.navdest-back`, `.navdest-pick`, `.rail-btn`, `.deck-close`, `.regions-toggle` (indirecto), `.destsearch-opt`. |
| `#ff7d38` | `src/styles.scss` (histórico), `atlas-globe.ts` (ya convertido en Fase 2B) | Gradientes de modos (ya dorado en 2B). |
| `#ffb287` | `src/styles.scss` | Texto de `.region-mini--play`, `.selecteddest-kicker`, `.selecteddest-btn--play`. |
| `#f6c46a` / `#ffe7b8` | `src/app/pages/seccion3/atlas/immersive/portal-overlay.ts` | Anillos dorado-naranja del portal (stroke, fill, drop-shadow). |

### E.2 Qué contradice la nueva dirección

- El naranja legacy evoca la identidad de "Explora República Dominicana", ya abandonada en la Fase 2.
- Los hover naranjas rompen la coherencia dorada de los estados activos.
- Los anillos del portal en dorado-naranja compiten con la nueva paleta oceánica si no se ajustan.

### E.3 Sustituciones recomendadas (para la Fase 3B)

| Color legacy | Contexto | Sustitución propuesta | Justificación |
|---|---|---|---|
| `rgba(244,99,30,0.10–0.18)` (fondo hover) | `.destsearch-opt:hover`, `.rail-btn:hover` | `rgba(212,168,87,0.08–0.12)` (dorado atenuado) | Mantiene el hover sutil con el acento dorado. |
| `rgba(244,99,30,0.55–0.7)` (borde hover) | `.destsearch-clear:hover`, `.navcrumb-btn:hover`, `.navdest-back:hover`, `.navdest-pick:hover`, `.selecteddest-btn:hover`, `.deck-close:hover`, `.rail-btn:hover` | `rgba(212,168,87,0.45–0.65)` (borde dorado) | Coherencia con `--adl-border-gold`. |
| `#ffb287` (texto) | `.region-mini--play`, `.selecteddest-kicker`, `.selecteddest-btn--play` | `#e8c88a` (dorado brillante) o `#A7DCE5` (hielo) según contraste | Texto legible; dorado brillante mantiene identidad. |
| `#f6c46a` (anillos portal) | `portal-overlay.ts` | `#d4a857` (dorado solar) para anillos principales; `#e8c88a` para brillos | Portal sigue siendo "Brújula de Luz" dorada. |
| `#ffe7b8` (brillo portal) | `portal-overlay.ts` | `#e8c88a` o blanco cálido `#fff4e0` | Brillo suave sin naranja. |

### E.4 Estados que deben conservar contraste y legibilidad

- Texto sobre superficies glass oscuras (`#eaf0fa` base, `#9aa6bd` suave, `#6b7590` atenuado).
- Texto sobre dorado (`#0a0e1f`, on-gold).
- Texto sobre estados hover (debe seguir legible con el nuevo fondo dorado atenuado).
- Anillos del portal (deben seguir visibles sobre el vídeo inmersivo).
- Indicadores de foco (`:focus-visible` dorado).

### E.5 Lo que no se sustituye

- El dorado solar `#D4A857` se conserva.
- Los colores funcionales (`--adl-warning`, `--adl-error`, `--adl-success`, `--adl-info`) se conservan por ser semánticos.
- Los tonos cálidos del terminador y del crepúsculo se conservan (son luz solar, no identidad de UI).

---

## F. Diseño de superficie terrestre

Se conservan los cambios propuestos en la sección D de la propuesta original, con la nueva paleta aplicada:

- Ambient term: `0.07 + 1.03 * lit` → `0.10 + 1.00 * lit`.
- Terminador: `smoothstep(-0.055, 0.065, ndl)` → `smoothstep(-0.08, 0.09, ndl)`.
- Crepúsculo: sin cambio.
- Brillo crepuscular: `vec3(1.0, 0.44, 0.16) * dusk * 0.13` → `vec3(1.0, 0.46, 0.18) * dusk * 0.10`.
- Especular oceánico: `pow(..., 120) * 1.5` → `pow(..., 140) * 1.2`.
- Sheen: `pow(..., 16) * 0.05` → `pow(..., 12) * 0.04`.
- Base nocturna: `vec3(0.0035, 0.006, 0.013)` → `vec3(0.005, 0.008, 0.016)`.
- Tinte diurno en noche: `dayTex * vec3(0.006, 0.010, 0.018)` → `dayTex * vec3(0.005, 0.008, 0.015)`.
- Limb darkening: añadir factor de volumen (decisión pendiente).
- La apariencia geográfica realista se conserva (texturas reales de la Tierra).
- Los océanos no deben parecer una superficie plana: la profundidad cromática se logra con el especular atenuado y el ambient.
- Sin saturación excesiva.

---

## G. Diseño atmosférico

Se conservan los cambios de la sección E de la propuesta original:

- `ATMOSPHERE_SCALE`: 1.045 → 1.035.
- `GLOW_SCALE`: 1.10 → 1.08.
- Intensidad rim: 0.72 → 0.60.
- Power rim: 5.4 → 6.0.
- Intensidad glow: 0.07 → 0.05.
- Power glow: 3.8 → 4.0.
- Edge fade: `smoothstep(0.68, 1.0, rim)` → `smoothstep(0.72, 1.0, rim)`.
- Dispersión hacia adelante: 0.65 → 0.55.
- Crepúsculo atmosférico: 0.55 → 0.45.
- Alpha: más dependencia del día, menos brillo nocturno.
- Haze atmosférico: añadir neblina en el limbo diurno (decisión pendiente).

Con la nueva paleta:
- La atmósfera diurna usa **hielo** (`#A7DCE5`) mezclado con **energía oceánica** (`#087E91`), en lugar de azul puro.
- La atmósfera nocturna usa **océano profundo** (`#082C43`), más oscuro.
- La bioluminiscencia (`#39D6D0`) aparece solo como acento selectivo en el borde atmosférico, no como halo completo.

---

## H. Diseño de nubes

Se conservan los cambios de la sección F de la propuesta original:

- Radio de la capa: 1.012 → 1.010.
- Cobertura: `smoothstep(0.48, 0.85, c)` → `smoothstep(0.50, 0.82, c)`.
- Umbral de descarte: 0.001 → 0.002.
- Opacidad máxima: 0.5 → 0.45.
- Velocidad de fade: 0.06 → 0.08.
- Color de día: `vec3(0.98, 0.99, 1.0)` → `vec3(0.97, 0.98, 1.0)`.
- Brillo del borde: `0.85 + 0.30 * (1.0 - cover)` → `0.88 + 0.22 * (1.0 - cover)`.
- Alpha: `cover * uOpacity * (0.10 + 0.90 * day)` → `cover * uOpacity * (0.08 + 0.92 * day)`.

Con la nueva paleta:
- Las nubes mantienen su apariencia natural (blanco-gris).
- El tinte crepuscular se mantiene cálido (dorado solar).
- No se añade tinte bioluminiscente a las nubes (evita apariencia artificial).
- La profundidad se logra con transparencia e iluminación, no con color.

Animación de nubes: rotación lenta sobre el eje Y (decisión pendiente).

---

## I. Diseño del espacio profundo

Se conservan los cambios de la sección G de la propuesta original:

- Color base (bajo): `vec3(0.0035, 0.0055, 0.011)` → `vec3(0.002, 0.003, 0.008)` (ahora Abismo `#030817`).
- Color base (alto): `vec3(0.006, 0.009, 0.018)` → `vec3(0.004, 0.006, 0.012)` (Océano profundo muy atenuado).
- Nebulosa: `vec3(0.030, 0.042, 0.075) * band * 0.35` → `vec3(0.020, 0.030, 0.055) * band * 0.20`.
- Umbral de estrellas: `step(0.9825, h)` → `step(0.985, h)`.
- Power de estrellas: `0.22 + 2.2 * pow(h2, 7.0)` → `0.18 + 1.8 * pow(h2, 8.0)`.
- Core (tamaño): `smoothstep(0.42, 0.02, length(f))` → `smoothstep(0.38, 0.02, length(f))`.

Con la nueva paleta:
- El espacio usa **Abismo** (`#030817`) como color de fondo, más profundo que el `#05091a` actual.
- Las estrellas mantienen su tinte blanco/azulado/cálido (no se tiñen de cian).
- No se añaden nebulosas cian/turquesa.

Radio de la esfera de fondo: 60 → 50 (decisión pendiente).

---

## J. Iluminación

Se conservan los cambios de la sección H de la propuesta original:

- Ambient term (superficie): 0.07 → 0.10.
- Terminador: más ancho y suave.
- Limb darkening: añadir factor de volumen (decisión pendiente).
- Atmósfera: más integrada.
- Especular oceánico: más estrecho y menos intenso.
- Viñeta (post): 0.34 → 0.28 (decisión pendiente).

Con la nueva paleta:
- La iluminación sigue siendo **estática** y coherente con la arquitectura existente.
- El dorado funciona como **acento solar** (terminador, resplandor trasero).
- La bioluminiscencia **no reemplaza** la iluminación natural.
- El bloom se mantiene sobrio (sin exageración).
- La relación entre luz solar, atmósfera y tonos oceánicos se mantiene física (derivada del vector solar).

No se cambia `sunDirectionForInstant` ni `subsolarPoint`. No se añaden luces Three.js.

---

## K. Composición y escala

Se conservan los cambios de la sección I de la propuesta original:

- Distancia inicial de cámara: 3.1 → 2.6 (decisión pendiente).
- Distancia mínima: 1.18 → 1.15.
- Distancia máxima: 4.4 → 4.0.
- FOV: 42° (sin cambio).
- Viñeta del stage: más suave.
- Título de sección: `clamp(2.2rem, 5vw, 4.5rem)` → `clamp(2rem, 4vw, 3.8rem)`.
- Padding superior: 4rem → 3rem (escritorio).

Con la nueva paleta:
- La interfaz usa los tokens existentes (`--adl-*`), con la evolución propuesta en la sección E.
- El planeta sigue siendo el protagonista.
- Los controles y paneles no compiten visualmente con el planeta.
- El glass se adapta con bordes más fríos (`--adl-border` se mantiene; `--adl-border-gold` se mantiene para estados activos).

---

## L. Adaptación responsive

Se conservan las cuatro resoluciones obligatorias de la sección J de la propuesta original, con las mismas distancias y comportamientos. La paleta no cambia por resolución (no hay variación cromática por breakpoint).

| Resolución | Dispositivo | Distancia | Composición | Paleta |
|---|---|---|---|---|
| 1920×1080 | Escritorio | 2.6 | Planeta centrado, rail izq., panel derecho flotante. | Abismo + océano + dorado. |
| 1366×768 | Portátil | 2.7 | Panel compacto (18rem), rail visible. | Abismo + océano + dorado. |
| 834×1112 | Tablet | 2.8 | Planeta centrado arriba, panel overlay. | Abismo + océano + dorado. |
| 390×844 | Móvil | 2.9 | Planeta en 2/3 superiores, bottom sheet, rail inferior. | Abismo + océano + dorado. |

Ajuste de distancia por aspect ratio (decisión pendiente): en portrait, distancia base + 0.3.

Comportamiento en móvil:
- El planeta conserva presencia visual.
- El bottom sheet no cubre más del 40 %.
- La paleta no pierde contraste (textos verificados en sección E.4).

---

## M. Estrategia para H-06

Se confirma la estrategia de la sección K de la propuesta original:

### M.1 Diagnóstico confirmado

La franja horizontal anómala (H-06) es un defecto en el recurso original:

| Textura | Filas afectadas | Alto | Color medio | Latitud |
|---|---|---|---|---|
| `earth-night-3840.jpg` | 1548–1633 | 86 px | RGB (1, 2, 30) | −55° a −63° |
| `earth-day-3840.jpg` | 1552–1630 | 79 px | RGB (11, 10, 50) | −55° a −63° |
| `earth-day-1280.jpg` | 517–543 | 27 px | RGB (11, 10, 50) | −55° a −63° |

La banda es uniforme (desviación estándar < 2) en las tres texturas, a la misma latitud. Corresponde al océano Austral. No es un defecto de renderizado ni del shader.

### M.2 Estrategia de corrección

**Método: interpolación vertical (inpainting) de las filas del bloque.**

Para cada textura afectada:
1. Identificar el bloque de filas defectuosas (filas `y0` a `y1`).
2. Para cada columna `x` y cada fila `y` del bloque, calcular el valor interpolado entre la fila `y0 - 1` y la fila `y1 + 1`:
   ```
   t = (y - (y0 - 1)) / (y1 - y0 + 2)
   pixel(x, y) = (1 - t) * pixel(x, y0 - 1) + t * pixel(x, y1 + 1)
   ```
3. Guardar la textura con el mismo nombre y dimensiones, calidad JPG 95.

### M.3 Verificación de la estrategia

- **No destruye detalles geográficos:** la interpolación es por columna, preservando la variación longitudinal.
- **No introduce discontinuidades:** la interpolación es lineal y continua en los bordes del bloque.
- **No produce bandas visibles:** las filas vecinas son oceánicas (oscuras), por lo que la interpolación produce un océano coherente.
- **Coste razonable:** procesamiento offline, una sola vez, sobre tres archivos.

### M.4 Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Las filas vecinas contienen luces de ciudades (night) | Verificar que las filas `y0-1` y `y1+1` tengan luminancia < 10. Si no, ampliar el bloque una fila. |
| La interpolación suaviza demasiado | Usar interpolación lineal (no cúbica). |
| Pérdida de calidad JPG | Guardar con calidad 95. |
| Imposibilidad de revertir | Backup de los originales en `public/media/atlas/texturas/originales-h06/`. |

### M.5 Validación post-corrección

1. Análisis de píxeles: verificar que la banda resultante tenga desviación estándar comparable a las filas vecinas.
2. Inspección visual: captura del globo en las cuatro resoluciones, sin banda visible.
3. Verificar que el océano mask (derivado del color diurno) no se rompa.
4. Verificar que las luces de ciudades no se alteren fuera de la banda.

La corrección de H-06 se documenta para la Fase 3B, sin ejecutarse ahora.

---

## N. Arquitectura y rendimiento

Se conservan las restricciones de la sección L de la propuesta original:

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

### N.1 Archivos a modificar en Fase 3B

| Archivo | Cambio | Riesgo |
|---|---|---|
| `globe-material.ts` | Superficie: ambient, terminador, limb darkening, spec. Atmósfera: scales, colores, intensidad. | Bajo: solo parámetros del shader. |
| `cloud-layer.ts` | Geometría (radio), cover, opacidad, animación. | Bajo. |
| `space.ts` | Colores, threshold, core. | Bajo. |
| `scene-builder.ts` | `ATMOSPHERE_SCALE`, `GLOW_SCALE`. | Bajo. |
| `planet-controls.ts` | Distancias iniciales y límites. | Medio: afecta la navegación. |
| `globe-engine.ts` | Ajuste de distancia inicial por aspect ratio; animación de nubes. | Medio. |
| `post-processing.ts` | Viñeta (0.34 → 0.28). | Bajo. |
| `seccion3.scss` | Padding, título, viñeta del stage. | Bajo. |
| `atlas-globe.ts` (estilos) | Viñeta del stage. | Bajo. |
| `styles.scss` | Sustitución de tonos legacy (sección E). | Medio: muchos selectores. |
| `portal-overlay.ts` | Anillos dorado-naranja → dorado. | Bajo. |
| Texturas (3 archivos) | Corrección H-06 por interpolación. | Medio: requiere backup. |
| `atlas-palette.ts` (nuevo, opcional) | Constantes de color centralizadas. | Bajo. |

### N.2 Evaluación de rendimiento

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

### N.3 Calidad por dispositivo

Los perfiles T0–T3 se mantienen. No se añaden nuevos perfiles. Los cambios de shader se aplican en todos los perfiles (el shader es el mismo; solo cambian los uniforms y la geometría por perfil).

### N.4 Compatibilidad con `prefers-reduced-motion`

- La animación de nubes se desactiva.
- Las transiciones CSS ya respetan `prefers-reduced-motion` (Fase 2).
- El terminador sigue al Sol real (no es animación).

### N.5 Implementación de la paleta sin aumento de coste gráfico

- Los colores se aplican como valores `vec3` en los shaders existentes (sin nuevas texturas ni passes).
- No se añaden render targets ni postprocesado adicional.
- La centralización en `atlas-palette.ts` es opcional y no cambia el coste.
- La sustitución de tonos legacy en CSS es solo cambio de valores, sin nuevos selectores.

---

## O. Riesgos y mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| La corrección de H-06 introduce discontinuidades | Baja | Medio | Validación con análisis de píxeles + inspección visual. Backup de originales. |
| El limb darkening oscurece demasiado el borde | Baja | Bajo | Ajustar el factor (0.85 + 0.15) si es necesario. |
| La distancia inicial 2.6 tapa la interfaz | Media | Medio | Probar en las cuatro resoluciones antes de aprobar. |
| La animación de nubes distrae | Baja | Bajo | Velocidad muy lenta; desactivable. |
| El cambio de viñeta afecta la atmósfera | Baja | Bajo | Medir antes/después. |
| Romper la alineación de textura (TEXTURE_LNG_OFFSET) | Muy baja | Alto | No se cambia la geometría de la esfera. |
| Exceso de cian en la implementación | Media | Medio | Regla de proporción (bioluminiscencia ~5 %). Revisión visual obligatoria. |
| Contraste insuficiente en móvil | Baja | Medio | Verificar textos suaves (`#9aa6bd`, `#6b7590`) en 390×844. |
| Inconsistencia entre mockups y código | Baja | Medio | Los mockups son referencia, no implementación final. Validar en Fase 3B. |

---

## P. Observaciones heredadas y su clasificación

Las ocho observaciones pendientes se conservan. No se marca ninguna como resuelta sin evidencia.

| # | Observación | Clasificación | Fase responsable |
|---|---|---|---|
| 1 | H-07: validar cierre del portal con pestaña visible y ticker activo. | Validación pendiente (+ corrección futura del portal). | Fase 3 (portal) |
| 2 | Completar validación de interacciones en 834 × 1112. | Validación pendiente. | Fase 3 |
| 3 | Completar validación de interacciones en 390 × 844. | Validación pendiente. | Fase 3 |
| 4 | Revisar el residual naranja en hover. | Corrección necesaria dentro de la Fase 3 (sección E). | Fase 3B |
| 5 | Revisar densidad y legibilidad de etiquetas geográficas. | Validación pendiente + ajuste posterior. | Fase 2/3 |
| 6 | Revisar indicador de scroll. | Corrección necesaria dentro de la Fase 3 (composición). | Fase 3B |
| 7 | Revisar panel flotante de escritorio. | Validación pendiente + ajuste de composición. | Fase 3 |
| 8 | Revisar advertencias de presupuesto. | Trabajo de fase posterior (optimización). | Fase 4/optimización |

Además se conservan:
- H-05/H-15 (modos solares) → Fase 4.
- H-06 (franja en textura) → Fase 3B (sección M).
- H-08/H-09 (portal) → Fase 3 (portal).
- H-10/H-11 (Ambient Light) → Fase 4.
- H-12 (panel flotante) → parcialmente resuelto (móvil), escritorio pendiente.
- H-13 (indicador scroll) → pendiente.
- H-14 (densidad de etiquetas) → parcialmente resuelto.
- H-16 (doble clic) → pendiente.
- H-17 (presupuesto) → pendiente.
- H-18 (portal pausado) → relacionado con H-07.
- H-20 (bandas en textura diurna) → Fase 3B (sección M.5).

---

## Q. Criterios de aceptación de la Fase 3B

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
- [ ] Las observaciones pendientes de Fase 2 se mantienen registradas.
- [ ] La paleta MLBB inspirada está aplicada con la jerarquía documentada (bioluminiscencia ≤ 5 % de superficie).
- [ ] Los tonos naranjas legacy han sido sustituidos según la tabla E.3.
- [ ] No se han añadido dependencias nuevas.

---

## R. Comparación con la propuesta original

| Aspecto | Propuesta original | Esta revisión |
|---|---|---|
| Paleta cromática | "Paleta del entorno planetario" con `vec3` no alineados con MLBB. | Paleta de seis colores inspirada en MLBB, con jerarquía y proporciones. |
| Mockups | 5 mockups en `evidencia-fase3-propuesta/` (azul noche + dorado). | 5 mockups nuevos en `evidencia-fase3-revision/` (paleta oceánica). |
| Tonos legacy | Identificados en auditoría, sin tabla detallada. | Tabla de sustituciones completa (sección E). |
| Punto de verdad cromático | `vec3` literales en GLSL. | Recomendación de centralización en `atlas-palette.ts`. |
| Arquitectura y rendimiento | Sin cambios. | Sin cambios (conservado). |
| Parámetros de shader | Sin cambios. | Sin cambios (conservados). |
| H-06 | Confirmado, estrategia de interpolación. | Confirmado, estrategia verificada (sección M). |
| Observaciones heredadas | Listadas. | Clasificadas (sección P). |
| Decisiones pendientes | 8 decisiones. | 8 decisiones + 4 nuevas (sección T). |

---

## S. Referencias a los cinco nuevos mockups

Los mockups son imágenes generadas que comunican la dirección artística revisada. No son la implementación final ni capturas de la aplicación. Los cinco pertenecen a la misma identidad visual (paleta oceánica inspirada en MLBB).

### Mockup 1 — Planeta en escritorio 1920 × 1080

![Mockup planeta escritorio 1920x1080](evidencia-fase3-revision/mockup-planeta-escritorio-1920x1080.jpg)

Muestra: planeta dominante en espacio abisal `#030817`, océanos con profundidad `#082C43` → `#087E91`, atmósfera de hielo `#A7DCE5`, acentos bioluminiscentes selectivos `#39D6D0`, terminador dorado `#D4A857`, estrellas discretas, interfaz minimal con rail vertical y panel glass.

### Mockup 2 — Planeta en escritorio 1366 × 768

![Mockup planeta escritorio 1366x768](evidencia-fase3-revision/mockup-planeta-escritorio-1366x768.jpg)

Muestra: composición más compacta para portátil, mismo lenguaje cromático, panel reducido, planeta con presencia.

### Mockup 3 — Planeta en tablet 834 × 1112

![Mockup planeta tablet 834x1112](evidencia-fase3-revision/mockup-planeta-tablet-834x1112.jpg)

Muestra: composición portrait, planeta en los dos tercios superiores, panel como overlay, misma paleta oceánica.

### Mockup 4 — Planeta en móvil 390 × 844

![Mockup planeta móvil 390x844](evidencia-fase3-revision/mockup-planeta-movil-390x844.jpg)

Muestra: composición portrait estrecha, planeta en los dos tercios superiores, bottom sheet compacto (< 40 %), rail horizontal inferior, misma paleta.

### Mockup 5 — Detalle artístico de superficie, atmósfera, nubes e iluminación

![Mockup detalle superficie atmósfera nubes](evidencia-fase3-revision/mockup-detalle-superficie-atmosfera-nubes.jpg)

Muestra: primer plano del planeta con profundidad oceánica, atmósfera en capas (hielo + energía oceánica), nubes translúcidas, terminador dorado, acentos bioluminiscentes selectivos en costas.

---

## T. Decisiones que requieren aprobación

### T.1 Decisiones heredadas (de la propuesta original)

1. **[DECISIÓN] Limb darkening.** Añadir el factor de volumen en el borde del disco (sección F). Coste: 1 `dot` + 1 `pow` por fragmento.
2. **[DECISIÓN] Haze atmosférico.** Añadir neblina en el limbo diurno (sección G). Coste: 1 `pow` por fragmento.
3. **[DECISIÓN] Animación de nubes.** Rotación lenta de la capa (sección H). Coste: 1 float add por frame en T0/T1.
4. **[DECISIÓN] Distancia inicial de cámara.** Cambiar de 3.1 a 2.6 (sección K). Afecta la presencia del planeta.
5. **[DECISIÓN] Ajuste de distancia por aspect ratio.** Aumentar la distancia en portrait (sección L). Afecta móvil y tablet.
6. **[DECISIÓN] Radio de la esfera de fondo.** Cambiar de 60 a 50 (sección I). Menos geometría.
7. **[DECISIÓN] Viñeta del postprocesado.** Cambiar de 0.34 a 0.28 (sección J). Menos oscurecimiento de bordes.
8. **[DECISIÓN] Corrección de H-06.** Aplicar la interpolación vertical (sección M). Requiere backup de los originales.

### T.2 Decisiones nuevas (de esta revisión)

9. **[DECISIÓN] Adopción de la paleta inspirada en MLBB** como dirección artística definitiva para la Fase 3B (seis colores, sección D).
10. **[DECISIÓN] Uso de la bioluminiscencia (`#39D6D0`) solo como acento selectivo** (≤ 5 % de superficie, sección D.2).
11. **[DECISIÓN] Adopción del Abismo (`#030817`) como fondo espacial** en lugar de `#05091a` (sección I).
12. **[DECISIÓN] Centralización de los colores 3D en `atlas-palette.ts`** (opcional, sección D.5).

---

## Confirmación de no modificación

- No se ha modificado ningún archivo de código, estilos, configuración ni recursos del proyecto.
- No se ha instalado, actualizado ni eliminado ninguna dependencia.
- No se ha alterado el catálogo de 50 destinos ni las asociaciones vídeo-destino.
- No se han modificado vídeos ni audio.
- No se han realizado commits, push ni despliegues.
- `/seccion1` y `/seccion2` no se han tocado.
- La propuesta original y sus mockups se conservan como evidencia histórica.
- Los únicos archivos añadidos son este documento y las 5 imágenes en `evidencia-fase3-revision/`.

---

**Me detengo aquí, a la espera de la revisión y aprobación expresa del usuario antes de avanzar a la Fase 3B.**

*Estado: PROPUESTA ACTUALIZADA — LISTA PARA REVISIÓN.*

*Fin de la revisión — Fase 3A.*