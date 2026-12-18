# FASE 4A-R — REVISIÓN FINAL Y CONSOLIDACIÓN DE LA DIRECCIÓN ARTÍSTICA
## ATLAS DE LUZ — EL ABISMO VIVO

**Versión:** 2.0 (consolidada)
**Fecha:** 12 de diciembre de 2026
**Estado:** Propuesta revisada para aprobación. No implementada.
**Ámbito:** `/seccion3` exclusivamente.
**Documento base revisado:** `FASE_4A_R_PROPUESTA_REDISENO_EXPERIENCIA_ATLAS.md`
**Mockups de referencia:** `evidencia-fase4a-r-revision-final/` (8 mockups consolidados)
**Restricción:** Exclusivamente documental. No se implementan cambios en el producto.

---

## A. OBJETIVO Y ALCANCE

### A.1 Objetivo

Revisar, consolidar y perfeccionar la propuesta de rediseño de la experiencia general de Atlas de Luz, tomando como referencia los ocho mockups de `evidencia-fase4a-r-revision-final/`.

El resultado es una dirección artística unificada y definitiva que sirva como base para la futura implementación, sin ambigüedades ni contradicciones internas.

### A.2 Alcance

- Revisión de la propuesta original (v1.0).
- Consolidación de la dirección artística bajo el concepto "El Abismo Vivo".
- Definición de reglas de composición, sistema cromático, interfaz, navegación, movimiento, responsive y arquitectura.
- Plan definitivo de implementación en 6 subfases.
- 8 mockups revisados que comparten un único lenguaje visual.

### A.3 Lo que NO es esta tarea

- No es implementación.
- No es modificación de archivos del producto.
- No es reauditoría de la Fase 3B.
- No es inicio de la Fase 4 (experiencia solar).

---

## B. REVISIÓN DE LA PROPUESTA ORIGINAL

### B.1 Qué se conserva de la v1.0

| Elemento | Estado | Justificación |
|---|---|---|
| Identidad cromática (6 colores) | Conservado íntegro | Aprobada en Fase 3B. No se reabre. |
| Navegación jerárquica MUNDO → PAÍS → DESTINO | Conservado íntegro | Funciona. No se modifica. |
| Los 50 destinos y sus videos | Conservado íntegro | Catálogo oficial. No se altera. |
| Visor inmersivo de vídeo | Conservado íntegro | Funcional. No se modifica. |
| Sistema de capas geográficas | Conservado íntegro | Completo. No se modifica. |
| Búsqueda de destinos | Conservado íntegro | Funciona. No se modifica. |
| Un único renderer, bucle, simTime, ticker | Conservado íntegro | Restricción arquitectónica. |
| Fallback 2D y perfiles T0-T3 | Conservado íntegro | Existente. No se modifica. |
| `prefers-reduced-motion` | Conservado íntegro | Existente. No se modifica. |
| Estructura de secciones del documento | Conservada y refinada | Se añade consolidación. |

### B.2 Qué se refina de la v1.0

| Elemento | v1.0 | v2.0 (consolidada) |
|---|---|---|
| Concepto artístico | "Observatorio planetario futurista" | "El Abismo Vivo" — más específico y evocador |
| Fondo espacial | 4 capas de profundidad | 6 capas de profundidad (sistema completo) |
| Composición del planeta | Proporciones por breakpoint | Reglas definitivas con zonas seguras y márgenes |
| Interfaz | "Instrumentos del observatorio" | Sistema unificado de instrumentos con estados completos |
| Navegación | Mejoras visuales generales | Reglas específicas por vista (mundo, país, destino) |
| Panel de lugares | Panel contextual deslizable | Sistema completo con estados, gestos y responsive |
| Movimiento | 9 tipos de transición | Lenguaje de movimiento con principios y timings |
| Responsive | 4 breakpoints con layouts | Reglas específicas con touch targets y gestos |
| Mockups | 8 diseños independientes | 8 mockups con lenguaje visual unificado |
| Pendientes heredados | Listados | Analizados por impacto en el rediseño |
| Plan de implementación | 7 subfases (4A-R-1 a 4A-R-7) | 6 subfases (4B-1 a 4B-6) con criterios claros |

### B.3 Qué se corrige de la v1.0

1. **Inconsistencia en mockups:** La v1.0 generó 8 mockups independientes que podían contradecirse entre sí. La v2.0 usa un lenguaje visual único y consistente en todos los mockups.

2. **Textos defectuosos:** Los mockups generados por IA contenían textos ilegibles o incorrectos. La v2.0 establece que los textos reales deben ser legibles y estar en español, y que los mockups son referencias visuales, no contenido final.

3. **Iconografía vaga:** La v1.0 no definía iconografía específica. La v2.0 establece un sistema de iconos lineales con significado claro.

4. **Composición del planeta imprecisa:** La v1.0 daba porcentajes generales. La v2.0 define zonas seguras, márgenes y proporciones específicas por resolución.

5. **Estados de interfaz incompletos:** La v1.0 no definía estados hover, focus, active, disabled de forma sistemática. La v2.0 los define completamente.

---

## C. DIRECCIÓN ARTÍSTICA DEFINITIVA: EL ABISMO VIVO

### C.1 Concepto central

Atlas de Luz no es una aplicación que contiene un planeta. Es un **observatorio planetario vivo** donde el usuario se encuentra frente a la Tierra y la explora a través de la luz.

El concepto "El Abismo Vivo" significa:

- **Abismo:** El espacio profundo que rodea al planeta. Oscuro, profundo, con capas de luz. No un fondo negro plano.
- **Vivo:** El espacio respira. Las estrellas tienen variación. La nebulosidad es sutil pero presente. El planeta tiene atmósfera y brillo. Todo tiene vida sutil.

### C.2 Tono emocional

- **Cinemático, no técnico.** La interfaz parece parte del entorno.
- **Elegante, no recargado.** Cada elemento tiene propósito.
- **Profundo, no vacío.** El espacio tiene capas y luz.
- **Cálido en la frialdad.** La paleta abisal se equilibra con dorado solar y bioluminiscencia.

### C.3 Lo que NO es

- No es un dashboard administrativo.
- No es una agencia de viajes.
- No es un mapa convencional con controles superpuestos.
- No es una página web que simplemente contiene un planeta 3D.

### C.4 Principio de jerarquía visual

1. **El planeta** (60-70% de atención visual).
2. **El espacio** (fondo, 20-30% de atención).
3. **La interfaz** (10-20% de atención, integrada).
4. **El texto** (mínimo, solo lo esencial).

---

## D. COMPOSICIÓN DEL PLANETA

### D.1 Regla principal: el planeta es el protagonista

El planeta debe:

- Ser el elemento visual dominante en todas las resoluciones.
- Tener suficiente espacio alrededor (zona segura).
- Mantener escala visual importante en escritorio.
- Adaptarse correctamente a tablet y móvil.
- Conservar separación clara respecto al fondo espacial.
- Tener profundidad atmosférica e iluminación convincente.
- Mantener protagonismo cuando se abran paneles.

### D.2 Zonas seguras y proporciones por resolución

#### 1920 × 1080 (Escritorio grande)

| Elemento | Posición | Tamaño |
|---|---|---|
| Globo | Centro-izquierda del viewport | ~45% del ancho (~864px) |
| Zona segura superior | 80px desde el borde superior | Para encabezado |
| Zona segura inferior | 60px desde el borde inferior | Para controles |
| Zona segura izquierda | 80px (barra de iconos) | Barra de 56px + margen |
| Zona segura derecha | 340px (panel cuando está abierto) | Panel de 320px + margen |
| Espacio alrededor del globo | Mínimo 120px en todos los lados | Para que el globo respire |

#### 1366 × 768 (Laptop)

| Elemento | Posición | Tamaño |
|---|---|---|
| Globo | Centro del viewport | ~48% del ancho (~656px) |
| Zona segura superior | 60px | Encabezado compacto |
| Zona segura inferior | 50px | Controles |
| Zona segura izquierda | 72px | Barra de iconos |
| Zona segura derecha | 300px | Panel cuando está abierto |
| Espacio alrededor del globo | Mínimo 80px | Para que el globo respire |

#### 834 × 1112 (Tablet portrait)

| Elemento | Posición | Tamaño |
|---|---|---|
| Globo | Centro superior (mitad superior) | ~60% del ancho (~500px) |
| Zona segura superior | 60px | Encabezado |
| Zona segura inferior | 200px | Controles horizontales |
| Espacio alrededor del globo | Mínimo 40px | Para que el globo respire |
| Controles | Barra horizontal inferior | Ancho completo, 160px alto |

#### 390 × 844 (Móvil portrait)

| Elemento | Posición | Tamaño |
|---|---|---|
| Globo | Centro (mitad superior) | ~70% del ancho (~273px) |
| Zona segura superior | 50px | Encabezado mínimo |
| Zona segura inferior | 140px | Barra de tabs + controles |
| Espacio alrededor del globo | Mínimo 20px | Para que el globo respire |
| Controles | Barra inferior con tabs | Ancho completo, 56px alto |

### D.3 Iluminación del planeta

- **Terminador solar:** Línea día/noche visible y cálida (dorado `#D4A857` con glow). Debe "tocar" el fondo espacial.
- **Cara nocturna:** City lights con brillo sutil (bioluminiscencia cyan mezclado con dorado). No saturado.
- **Cara diurna:** Tono cálido (océano energía `#087E91` mezclado con dorado). Océanos visibles en `#082C43`.
- **Polos:** Brillo sutil en hielo (`#A7DCE5`).
- **Sombra:** Lado opuesto al sol en abismo (`#030817` a 0.8 opacidad). No negro puro.

### D.4 Atmósfera (rim glow)

- Mesh esférico con shader de rim light.
- Color: bioluminiscencia cyan (`#39D6D0`) a opacidad 0.15-0.25.
- Más visible en el lado nocturno (contraste con el espacio).
- Sutil en el lado diurno (el sol ya ilumina).
- Se desactiva en T3 (fallback sin atmósfera).

### D.5 Profundidad

- Sombra suave en el lado opuesto al sol.
- Nubes con sombras propias.
- Polos con glow sutil.
- Halo espacial (Capa 3) conecta el globo con el fondo.

### D.6 Integración con el espacio

- El halo del planeta conecta visualmente el globo con el fondo.
- El terminador solar se funde con el degradado del espacio.
- Las estrellas brillantes se distribuyen alrededor del planeta, no solo detrás.

---

## E. AMBIENTE ESPACIAL: EL ABISMO VIVO

### E.1 Seis capas de profundidad (de atrás hacia adelante)

1. **Capa 0 — Abismo base:** `#030817` puro, con degradado radial muy sutil hacia `#082C43` en el centro (donde está el planeta). Crea la sensación de que el espacio "se ilumina" alrededor de la Tierra.

2. **Capa 1 — Nebulosidad ambiental:** Capa muy tenue (opacidad < 0.08) en tonos océano profundo y abismo. No visible como "nube", sino como variación de brillo. Implementada como gradiente CSS o mesh en `space.ts`.

3. **Capa 2 — Estrellas:** Redistribuidas con clusters suaves, 3-5 estrellas brillantes (anclas), variación de color sutil (azul frío, dorado cálido, blanco). Opacidad variable. Máximo ~200-300 en escritorio, escalado por perfil T0-T3.

4. **Capa 3 — Halo del planeta:** Glow radial alrededor del globo que conecta el planeta con el espacio. Color: bioluminiscencia cyan (`#39D6D0`) a opacidad 0.05-0.1, mezclado con océano energía (`#087E91`).

5. **Capa 4 — Planeta:** El globo 3D con superficie, nubes, fronteras y atmósfera.

6. **Capa 5 — Interfaz:** Paneles glass, barra de iconos, etiquetas. Con sombras suaves que los conectan con el globo.

### E.2 Integración CSS ↔ Canvas

El fondo CSS y el fondo del canvas 3D deben usar la misma paleta. Solución: el canvas pinta el fondo (Capas 0-3) y el CSS no pinta fondo (transparente). Esto evita la costura visible.

### E.3 Distribución de estrellas

- **Clusters:** 3-4 zonas de mayor densidad, distribuidas alrededor del planeta.
- **Estrellas ancla:** 3-5 estrellas brillantes (opacidad 0.8-1.0) que actúan como puntos de referencia visual.
- **Variación de color:** Azul frío (`#A7DCE5` a baja saturación), dorado cálido (`#D4A857` a baja saturación), blanco (`#FFFFFF`).
- **Opacidad variable:** 0.3-1.0, con parpadeo sutil (solo si `prefers-reduced-motion` no está activo).
- **Escalado por perfil:** T0: ~300 estrellas, T1: ~200, T2: ~120, T3: ~60 (o desactivadas en fallback 2D).

### E.4 Nebulosidad

- Opacidad máxima: 0.08.
- Colores: `#082C43` (océano profundo) y `#030817` (abismo), mezclados.
- Implementación: gradiente CSS radial o mesh en `space.ts`.
- No debe ser visible como "nube" individual. Es una variación de brillo.

### E.5 Lo que se evita

- Fondos recargados con nebulosas brillantes.
- Partículas decorativas sin propósito (polvo, chispas).
- Apariencia de videojuego genérico.
- Efectos que compitan con la Tierra.

---

## F. SISTEMA CROMÁTICO

### F.1 Identidad inmutable (Fase 3B)

| Token | Hex | Rol en "El Abismo Vivo" |
|---|---|---|
| Abismo | `#030817` | Fondo base del espacio. Capa más profunda. |
| Océano profundo | `#082C43` | Gradientes intermedios. Superficies glass. |
| Energía oceánica | `#087E91` | Corrientes oceánicas del globo. Acento de profundidad. |
| Bioluminiscencia | `#39D6D0` | Brillos costeros, marcadores de destino, atmósfera, rim glow. |
| Hielo | `#A7DCE5` | Polos, nubes, texto secundario, estrellas frías. |
| Dorado solar | `#D4A857` | Acento de jerarquía: títulos, estados activos, terminador solar, estrellas cálidas. |

### F.2 Jerarquía cromática

1. **El planeta** ocupa el 60-70% de la atención. Sus colores (océano, bioluminiscencia, hielo, dorado) dominan.
2. **El espacio** es la capa de fondo: abismo y océano profundo en gradientes sutiles. No compite.
3. **La interfaz** usa abismo/océano profundo como base translúcida. El dorado aparece solo en estados activos y títulos clave.
4. **La bioluminiscencia cyan** aparece en marcadores de destino y brillos costeros del globo, no en la interfaz general.

### F.3 Reglas de aplicación

- **Bioluminiscencia (`#39D6D0`):** Selectiva. Solo en brillos costeros, marcadores de destino, atmósfera y rim glow. No como acento general de la interfaz.
- **Dorado solar (`#D4A857`):** Función solar. Terminador, estados activos, títulos clave. No como decoración.
- **Hielo (`#A7DCE5`):** Texto secundario, polos, nubes, estrellas frías. No como acento principal.
- **Océano energía (`#087E91`):** Corrientes oceánicas del globo. Acento de profundidad. No en la interfaz.
- **Océano profundo (`#082C43`):** Superficies glass, gradientes intermedios. Base de la interfaz.
- **Abismo (`#030817`):** Fondo base. Capa más profunda. No como color de texto.

### F.4 Tipografía

- **Familia:** Space Grotesk (ya cargada).
- **Títulos:** Weight 700, letter-spacing -0.01em.
- **Subtítulos:** Weight 400, letter-spacing 0.04em.
- **Etiquetas:** Weight 500, letter-spacing 0.12-0.14em, uppercase.
- **Cuerpo:** Weight 400, line-height 1.5.
- **Números (reloj):** tabular-nums, letter-spacing 0.1em.

---

## G. SISTEMA DE INSTRUMENTOS E INTERFAZ

### G.1 Principio: "Instrumentos del observatorio"

La interfaz debe sentirse como los instrumentos de un observatorio: elegantes, precisos, integrados. No como componentes genéricos de un dashboard.

### G.2 Barra de instrumentos (navegación lateral)

**Diseño:**
- 6 iconos lineales (stroke, no fill), estilo minimalista.
- Fondo glass: `rgba(8, 44, 67, 0.4)` + blur 12px.
- Borde: `1px solid rgba(255, 255, 255, 0.08)`.
- Ancho: 56px en escritorio, barra inferior en móvil.

**Estados:**

| Estado | Fondo | Icono | Indicador | Transición |
|---|---|---|---|---|
| Default | Glass translúcido | `rgba(255,255,255,0.68)` | Ninguno | — |
| Hover | Glass + glow dorado sutil | `#FFFFFF` | Ninguno | 150ms |
| Active | `rgba(212,168,87,0.15)` | `#D4A857` | Punto dorado a la izquierda | 150ms |
| Focus | Outline dorado 2px | — | — | — |
| Disabled | Glass a 0.3 opacidad | `rgba(255,255,255,0.3)` | Ninguno | — |

**Iconos (6):**

1. **Tiempo** — Reloj (círculo con manecillas).
2. **Lugares** — Pin de ubicación.
3. **Mapa** — Globo con líneas.
4. **Nubes** — Nube.
5. **Fronteras** — Polígono irregular.
6. **Líneas** — Cuadrícula.

Los iconos deben tener significado claro y consistente. No inventar iconos que no correspondan a funcionalidades reales.

### G.3 Panel contextual

**Diseño:**
- Deslizable desde el borde derecho (no izquierdo).
- Ancho máximo: 320px en escritorio, 100% en móvil (bottom sheet).
- Fondo glass: `rgba(8, 44, 67, 0.5)` + blur 16px.
- Borde: `1px solid rgba(212, 168, 87, 0.15)`.
- Sombra: `0 8px 32px rgba(0, 0, 0, 0.4)`.
- Header con título en Space Grotesk (dorado) y botón de cierre.
- Contenido con scroll interno si es necesario.

**Transiciones:**
- Entrada: slide-in desde la derecha, 200ms, ease-out.
- Salida: slide-out, 150ms, ease-in.
- El globo no se redimensiona (el panel flota sobre él).

### G.4 Controles de tiempo

**Diseño:**
- Modos como segmented control horizontal: 4 botones en una fila.
- Modo activo: fondo dorado sólido (`#D4A857`), texto oscuro (`#0b0d14`).
- Modo inactivo: transparente, texto `rgba(255,255,255,0.68)`, borde `1px solid rgba(255,255,255,0.14)`.
- Reloj: 1.2rem, tabular-nums, color hielo (`#A7DCE5`).
- Estado "En vivo/Simulado": badge compacto al lado del reloj.
- Slider: 6px de alto, thumb de 16px, glow dorado.
- Fecha: input compacto con icono de calendario.
- Botón "Ahora": outline dorado, no sólido.

**Status bar (superior del panel):**
- Muestra: modo activo (con color) + hora UTC + nivel de navegación (Mundo/País).
- Color del modo: dorado para En vivo, naranja cálido para Amanecer, ámbar para Atardecer, azul oscuro para Noche.

### G.5 Controles de geo (capas)

- Integrados como sub-panel colapsable dentro del panel de tiempo.
- Toggles como switches con glow dorado cuando activos.
- Presets (Cinemático, Geográfico, Exploración) como botones segmentados compactos.
- Nota de fronteras (Natural Earth) en texto muted, al final.

### G.6 Jerarquía visual de la interfaz

1. **Planeta** (60-70% de atención).
2. **Título "Atlas de Luz"** (compacto, esquina superior).
3. **Barra de iconos** (izquierda, sutil).
4. **Panel contextual** (derecha, cuando está abierto).
5. **Status bar** (dentro del panel, compacto).

---

## H. NAVEGACIÓN GEOGRÁFICA

### H.1 Conservar la arquitectura

La navegación jerárquica se conserva intacta:

**MUNDO → PAÍS → DESTINO**

No se modifican los 50 destinos ni sus videos.

### H.2 Vista mundial

- Mostrar países, nombres y límites geográficos.
- No mostrar marcadores turísticos distribuidos por todo el globo.
- Composición limpia con etiquetas flotantes.
- Etiquetas en hielo (`#A7DCE5`) con glow bioluminiscente (`#39D6D0`).
- Sin fondo opaco en las etiquetas.
- Fade-in/fade-out suave al cambiar de zoom.

### H.3 Entrada a país

- Doble clic sobre un país.
- Transición de acercamiento (1.5s, ease-in-out).
- Cámara adaptada a la geografía del país.
- Mostrar destinos turísticos únicamente dentro del país seleccionado.
- Las etiquetas de países se desvanecen y aparecen las de destinos.

### H.4 Vista de país

- Permitir seleccionar destinos.
- Mantener el contexto geográfico.
- Evitar saturación de etiquetas y marcadores.
- Marcadores de destino: puntos de luz dorada que pulsan sutilmente.
- Al hacer hover sobre un marcador, se muestra el nombre.

### H.5 Regreso al mundo

- Limpiar marcadores turísticos.
- Restaurar la cámara canónica.
- Recuperar la vista mundial.
- Las etiquetas de destinos se desvanecen.
- Las etiquetas de países reaparecen.

### H.6 Selección de destino

- Seleccionar un destino no inicia automáticamente la reproducción de video.
- El destino seleccionado se resalta con un glow dorado.
- Se muestra una tarjeta con nombre, país y acciones ("Ver en el globo", "Ver vídeo").

### H.7 Transiciones de cámara

| Transición | Duración | Easing |
|---|---|---|
| Mundo → País | 1.5s | ease-in-out |
| País → Mundo | 1.5s | ease-in-out |
| País → País | 1.0s | ease-in-out |
| Enfoque de destino | 0.8s | ease-out |

Durante la transición, las etiquetas se desvanecen (200ms) y reaparecen al final (200ms, delay 1.3s).

---

## I. PANEL CONTEXTUAL DE LUGARES

### I.1 Diseño

- **Posición:** Panel contextual deslizable desde la derecha.
- **Ancho:** 320px en escritorio, 100% en móvil (bottom sheet).
- **Contenido:**
  1. Barra de búsqueda (siempre visible en la parte superior).
  2. Resultados de búsqueda (lista compacta con nombre + país).
  3. Regiones geográficas (acordeón colapsable).
  4. Cada destino: nombre, país, botones "Ver en el globo" y "Ver vídeo".
- **Estados:** Abierto (slide-in), cerrado (slide-out), colapsado (solo icono).

### I.2 Búsqueda

- Input con icono de lupa.
- Resultados inmediatos (debounce 150ms).
- Highlight del texto coincidente en dorado.
- Sin resultados: mensaje amigable con sugerencia.
- No inventar funcionalidades de búsqueda que el producto no tenga.

### I.3 Regiones

- Acordeón con 6-8 regiones geográficas.
- Cada región muestra el número de destinos entre paréntesis.
- Destinos listados con nombre + país + estado de vídeo (icono).

### I.4 Adaptación móvil

- Bottom sheet que sube desde abajo.
- Gesto de arrastre hacia abajo para cerrar.
- Handle visual en la parte superior.
- Máximo 60% de la pantalla en portrait.
- No ocupar permanentemente toda la pantalla.

---

## J. MOVIMIENTO Y TRANSICIONES

### J.1 Principio: "El movimiento aporta significado"

Cada animación comunica algo: una transición de estado, una respuesta a la interacción, una guía visual. No hay animaciones gratuitas.

### J.2 Lenguaje de movimiento

| Tipo | Duración | Easing | Uso |
|---|---|---|---|
| Micro-interacción | 100-150ms | ease-out | Hover, click, toggle |
| Transición de panel | 150-200ms | ease-out | Apertura/cierre de paneles |
| Transición de contenido | 200-300ms | ease-in-out | Cambio de modo, cambio de vista |
| Transición de cámara | 800-1500ms | ease-in-out | Mundo↔país, enfoque |
| Entrada de sección | 300-600ms | ease-out | Aparición inicial |

### J.3 Secuencia de entrada a la sección

1. Fondo espacial: fade-in, 300ms.
2. Título "Atlas de Luz": fade-in + slide-up, 400ms, delay 200ms.
3. Globo: scale 0.95→1.0 + opacity 0→1, 600ms, delay 400ms.
4. Barra de iconos: slide-in desde la izquierda, 300ms, delay 600ms.
5. Estrellas: fade-in escalonado, 200ms, delay 800ms.
6. Atmósfera (rim glow): fade-in, 400ms, delay 600ms.

### J.4 Transiciones de estado (modos de luz)

- Al cambiar de modo, el globo hace una transición suave de iluminación (500ms).
- El status bar actualiza el color del modo.
- Las estrellas ajustan su brillo según el modo (más brillantes en Noche).
- El terminador solar ajusta su posición y color.

### J.5 Reducción de movimiento

Con `prefers-reduced-motion: reduce`:
- Todas las animaciones se desactivan o reducen a transiciones instantáneas.
- El contenido no debe depender de animaciones para ser visible.
- El parpadeo de estrellas se desactiva.
- Las transiciones de cámara se reducen a 200ms.

### J.6 Restricciones arquitectónicas

- Un único `simTime`.
- Un único ticker GSAP.
- Un único render loop.
- Un renderer por montaje.
- Three.js exclusivamente en `atlas/engine/`.
- Comunicación Angular mediante `AtlasBridgeService`.
- No se crean nuevos renderers, tickers o bucles.

---

## K. INTEGRACIÓN CON EXPERIENCIAS SOLARES

### K.1 Relación con Fase 4 (Amanecer, Atardecer, Noche)

El rediseño general (4A-R) prepara el entorno para que las tres experiencias solares se integren naturalmente. No se duplica el sistema solar.

### K.2 Cómo el nuevo ambiente potencia las experiencias solares

1. **Atmósfera (rim glow):** Cambia de color según el modo: dorado cálido en Amanecer, ámbar en Atardecer, azul frío en Noche.

2. **Halo espacial (Capa 3):** Ajusta color y opacidad según el modo. Más visible en Noche. Más cálido en Amanecer.

3. **Estrellas:** Más brillantes en Noche. Más tenues en Amanecer y Atardecer.

4. **Terminador solar:** Más visible y cálido en Amanecer/Atardecer. Desaparece en Noche.

5. **Fondo espacial:** El degradado base ajusta su tono: más cálido en Amanecer, más frío en Noche.

6. **Status bar:** El color del modo se actualiza para reflejar la experiencia activa.

### K.3 Preparación técnica

- El sistema `ExperienceParams` (Fase 4) se implementará posteriormente.
- El rediseño 4A-R no lo implementa, pero prepara el entorno visual.
- Los shaders del globo ya tienen los colores aprobados.
- El único bucle de render y el único renderer se mantienen.

### K.4 Distinción entre modos

La interfaz debe permitir comprender qué experiencia está activa:

- **En vivo:** Dorado. Hora real. Estrellas según la hora real.
- **Amanecer:** Naranja cálido. Hora simulada de amanecer. Terminador visible al este.
- **Atardecer:** Ámbar. Hora simulada de atardecer. Terminador visible al oeste.
- **Noche:** Azul oscuro. Hora simulada de noche. Estrellas brillantes. Sin terminador.

---

## L. RESPONSIVE

### L.1 Breakpoints

| Breakpoint | Resolución | Dispositivo |
|---|---|---|
| XL | 1920×1080 | Escritorio grande |
| L | 1366×768 | Laptop |
| M | 834×1112 | Tablet portrait |
| S | 390×844 | Móvil portrait |

### L.2 Escritorio (1920×1080 y 1366×768)

- Globo centrado, 45-48% del ancho.
- Barra de iconos a la izquierda, vertical, 56px.
- Panel contextual a la derecha (320px cuando está abierto).
- Encabezado compacto en la parte superior izquierda.
- Status bar dentro del panel.
- Touch targets no aplican (mouse).

### L.3 Tablet (834×1112, portrait)

- Globo en la mitad superior, 60% del ancho.
- Barra de iconos se convierte en barra horizontal compacta debajo del globo.
- Panel contextual se convierte en bottom sheet (60% de la pantalla).
- Encabezado reducido a solo "Atlas de Luz".
- Controles de tiempo en formato compacto horizontal.
- Touch targets: mínimo 44px.

### L.4 Móvil (390×844, portrait)

- Globo centrado, 70% del ancho, en la mitad superior.
- Barra inferior con 4 tabs (Tiempo, Lugares, Mapa, Capas).
- Paneles como bottom sheets con gesto de arrastre.
- Controles de tiempo en formato compacto: modos en fila horizontal, slider debajo.
- Encabezado reducido a solo "Atlas de Luz" (sin subtítulo).
- Etiquetas geográficas más grandes (touch-friendly).
- Touch targets: mínimo 44px.

### L.5 Principio móvil

La experiencia móvil debe sentirse diseñada intencionalmente, no como una versión reducida de escritorio:

- Layouts específicos para portrait.
- Controles optimizados para touch.
- Gestos nativos (arrastre para cerrar paneles).
- Información priorizada (menos texto, más visual).
- No limitarse a reducir proporcionalmente el diseño de escritorio.

---

## M. ARQUITECTURA Y RENDIMIENTO

### M.1 Restricciones que se respetan

- Three.js exclusivamente dentro de `atlas/engine/`.
- Comunicación Angular mediante `AtlasBridgeService`.
- Un único `simTime`.
- Un ticker GSAP en shell.
- Un renderer por montaje.
- Un render loop.
- Desmontaje limpio del motor.
- `VisibilityService` centralizado.
- Perfiles T0–T3.
- Fallback 2D.
- `prefers-reduced-motion`.

### M.2 Archivos potencialmente afectados (futuro)

| Archivo | Cambio potencial |
|---|---|
| `seccion3.scss` | Fondo espacial, encabezado, responsive |
| `seccion3.html` | Encabezado compacto, status bar |
| `atlas-globe.ts` | Template, estilos, layout, panel |
| `atlas/engine/space.ts` | Redistribución de estrellas, nebulosidad |
| `atlas/engine/globe-material.ts` | Atmósfera, rim glow (shader) |
| `atlas/engine/scene-builder.ts` | Mesh de atmósfera, halo |
| `atlas/engine/planet-controls.ts` | Escalas por breakpoint |
| `atlas/engine/globe-engine.ts` | Consumo de escalas |
| `atlas/engine/geo-label-dom.ts` | Etiquetas flotantes, clustering |
| `atlas/engine/geo-labels.ts` | Fade-in/fade-out, clustering |

### M.3 Lo que NO se toca

- `atlas/data/` (catálogo de 50 destinos, videos).
- `atlas/clips/` (visor inmersivo).
- `atlas/immersive/` (máquina de estados, portal).
- `atlas/core/` (navegación, geo-state, perf-tier).
- `atlas/bridge/` (AtlasBridgeService).
- `atlas/modes/` (TimeController).

### M.4 Rendimiento

- Las nuevas capas visuales deben ser ligeras.
- El conteo de estrellas se escala por perfil T0-T3.
- El blur de glass se limita a 12-16px.
- No se añaden nuevos render loops ni tickers.
- El fallback 2D debe funcionar sin las capas 3D.
- La nebulosidad se implementa como CSS cuando sea posible (más ligero que Three.js).

---

## N. PENDIENTES HEREDADOS

| ID | Descripción | Impacto en el rediseño | Clasificación |
|---|---|---|---|
| FPS sin medición real | No se ha medido FPS en ninguna resolución | Alto: las nuevas capas (atmósfera, nebulosidad) pueden afectar el rendimiento. Se debe medir FPS antes de implementar. | Bloqueante para 4B-1 |
| `prefers-reduced-motion` pendiente | Solo verificado por inspección de código | Medio: el rediseño añade más animaciones. Se debe validar que todas respetan la preferencia. | No bloqueante |
| Fallback 2D pendiente | Solo verificado por inspección de código | Medio: el fallback debe mostrar el nuevo diseño sin las capas 3D. | No bloqueante |
| H-05 | Cierre inmersivo puede dejar capa huérfana | Bajo: no afecta el rediseño visual. | No bloqueante |
| H-10 | Advertencia WebGL `INVALID_OPERATION` | Bajo: no se reprodujo en reauditoría. | No bloqueante |
| H-11 | Etiquetas pueden superponerse en zoom intermedio | Medio: el rediseño propone clustering. | Parcialmente abordado |
| H-12 | Panel de geo puede desbordar en pantallas pequeñas | Medio: el rediseño integra los controles de geo en el panel de tiempo. | Parcialmente abordado |
| H-13 | Búsqueda puede ser lenta con muchos resultados | Bajo: el índice precomputado ya existe. | No bloqueante |
| H-14 | Sonido puede bloquearse por autoplay | Bajo: no afecta el rediseño visual. | No bloqueante |
| H-15 | Fullscreen nativo puede fallar en algunos navegadores | Bajo: la capa CSS ya ocupa el viewport. | No bloqueante |
| H-17 | Transiciones de cámara pueden ser bruscas en T3 | Medio: el rediseño propone transiciones más suaves. | Parcialmente abordado |

### N.1 Análisis de impacto

- **Bloqueantes:** Solo la medición de FPS (H-05 a H-17 no bloquean el rediseño visual).
- **Parcialmente abordados:** H-11, H-12, H-17 se abordan parcialmente por el rediseño (clustering, integración de controles, transiciones suaves).
- **No bloqueantes:** El resto puede permanecer como observaciones.

---

## O. RIESGOS Y DEPENDENCIAS

### O.1 Riesgos de implementación

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| La atmósfera (rim glow) afecta el rendimiento en T2/T3 | Media | Medio | Escalar por perfil; desactivar en T3 |
| El fondo espacial con nebulosidad es costoso en móvil | Media | Medio | Usar CSS en lugar de Three.js para nebulosidad |
| Las etiquetas flotantes (sin fondo) son menos legibles | Baja | Bajo | Ajustar glow y tamaño por zoom |
| El panel deslizable desde la derecha compite con el globo en laptop | Media | Bajo | Ancho máximo 320px; globo no se redimensiona |
| La transición de modos (500ms) puede sentirse lenta | Baja | Bajo | Reducir a 300ms si es necesario |
| Los mockups no se traducen fielmente al producto | Alta | Medio | Validar con prototipo antes de implementar |

### O.2 Dependencias entre subfases

```
4B-1 (Ambiente) → 4B-2 (Planeta) → 4B-3 (Interfaz) → 4B-4 (Panel) → 4B-5 (Transiciones) → 4B-6 (Responsive + Auditoría)
```

Cada subfase depende de la anterior. No se puede implementar una subfase sin haber cerrado la anterior.

---

## P. CRITERIOS DE ACEPTACIÓN

### P.1 Criterios de diseño

- [ ] El fondo espacial tiene 6 capas de profundidad visibles.
- [ ] El planeta tiene atmósfera (rim glow) visible.
- [ ] La interfaz se siente parte del observatorio, no un panel superpuesto.
- [ ] Las etiquetas geográficas son flotantes sin fondo opaco.
- [ ] Los controles de tiempo usan segmented control horizontal.
- [ ] El panel de lugares se desliza desde la derecha.
- [ ] La experiencia móvil tiene layout propio (no es versión reducida).
- [ ] Los 8 mockups comparten un único lenguaje visual.
- [ ] Todos los textos son legibles y están en español.
- [ ] Los iconos tienen significado claro y consistente.

### P.2 Criterios de arquitectura

- [ ] Three.js permanece exclusivamente en `atlas/engine/`.
- [ ] No se crean nuevos renderers ni bucles.
- [ ] El único `simTime` se mantiene.
- [ ] El único ticker GSAP se mantiene.
- [ ] El desmontaje limpio del motor se mantiene.
- [ ] `VisibilityService` se mantiene.
- [ ] Perfiles T0-T3 se respetan.
- [ ] Fallback 2D funciona.
- [ ] `prefers-reduced-motion` se respeta.

### P.3 Criterios de funcionalidad

- [ ] La navegación MUNDO → PAÍS → DESTINO se conserva.
- [ ] Los 50 destinos y sus videos no se alteran.
- [ ] El visor inmersivo no se modifica.
- [ ] Los modos de luz funcionan.
- [ ] Las capas geográficas funcionan.
- [ ] La búsqueda de destinos funciona.
- [ ] ESC cierra paneles y regresa al mundo.
- [ ] Seleccionar un destino no inicia automáticamente el video.

---

## Q. PLAN DEFINITIVO DE IMPLEMENTACIÓN

### Q.1 Subfases

#### 4B-1: Ambiente espacial y composición general

- **Objetivo:** Implementar el fondo espacial "El Abismo Vivo" con 6 capas de profundidad.
- **Archivos:** `space.ts`, `seccion3.scss`, `scene-builder.ts`.
- **Dependencias:** Ninguna (primera subfase).
- **Riesgos:** Rendimiento en T2/T3. Mitigación: escalar por perfil, usar CSS cuando sea posible.
- **Criterios de aceptación:** Fondo con 6 capas visibles. Sin costura CSS↔Canvas. FPS ≥ 30 en T1.
- **Pruebas:** Inspección visual en 4 resoluciones. Medición de FPS.
- **Condiciones para avanzar:** Auditoría de 4B-1 aprobada. FPS medido y documentado.

#### 4B-2: Planeta, iluminación y profundidad

- **Objetivo:** Añadir atmósfera (rim glow), halo espacial, escalas por breakpoint, terminador mejorado.
- **Archivos:** `globe-material.ts`, `scene-builder.ts`, `planet-controls.ts`, `globe-engine.ts`.
- **Dependencias:** 4B-1.
- **Riesgos:** Rendimiento del mesh de atmósfera. Mitigación: desactivar en T3.
- **Criterios de aceptación:** Rim glow visible. Escalas correctas por breakpoint. Sin impacto en FPS.
- **Pruebas:** Inspección visual en 4 resoluciones. Verificación de atmósfera.
- **Condiciones para avanzar:** Auditoría de 4B-2 aprobada.

#### 4B-3: Instrumentos, navegación y sistema visual

- **Objetivo:** Rediseñar la interfaz: barra de iconos, panel contextual, controles de tiempo, status bar.
- **Archivos:** `atlas-globe.ts` (template y estilos).
- **Dependencias:** 4B-1.
- **Riesgos:** Regresión de funcionalidad. Mitigación: pruebas automatizadas.
- **Criterios de aceptación:** Interfaz glass integrada. Controles funcionales. Pruebas pasan.
- **Pruebas:** 206+ pruebas existentes. Inspección visual.
- **Condiciones para avanzar:** Auditoría de 4B-3 aprobada. Pruebas pasan.

#### 4B-4: Panel contextual de lugares

- **Objetivo:** Rediseñar el panel de lugares: deslizable desde la derecha, búsqueda, regiones, bottom sheet en móvil.
- **Archivos:** `atlas-globe.ts` (template, estilos, lógica).
- **Dependencias:** 4B-3.
- **Riesgos:** Regresión de funcionalidad de búsqueda y regiones. Mitigación: pruebas automatizadas.
- **Criterios de aceptación:** Panel deslizable. Búsqueda funcional. Bottom sheet en móvil.
- **Pruebas:** Pruebas de búsqueda y regiones. Inspección visual.
- **Condiciones para avanzar:** Auditoría de 4B-4 aprobada.

#### 4B-5: Transiciones e integración solar

- **Objetivo:** Implementar transiciones de cámara suaves, cambio de modo con transición de iluminación, preparación para ExperienceParams.
- **Archivos:** `globe-material.ts`, `space.ts`, `scene-builder.ts`, `atlas-globe.ts`.
- **Dependencias:** 4B-1 a 4B-4.
- **Riesgos:** Interferencia con Fase 4. Mitigación: coordinar con la propuesta de Fase 4.
- **Criterios de aceptación:** Los 4 modos se ven distintos. Transiciones suaves. Preparación para ExperienceParams.
- **Pruebas:** Inspección visual en 4 modos. Verificación de transiciones.
- **Condiciones para avanzar:** Auditoría de 4B-5 aprobada.

#### 4B-6: Responsive, rendimiento y auditoría

- **Objetivo:** Adaptar a 4 resoluciones, medir FPS, validar fallback 2D y `prefers-reduced-motion`.
- **Archivos:** `atlas-globe.ts`, `seccion3.scss`.
- **Dependencias:** 4B-1 a 4B-5.
- **Riesgos:** Regresión en escritorio. Mitigación: pruebas en 4 resoluciones.
- **Criterios de aceptación:** Layouts correctos en 4 resoluciones. FPS ≥ 30 en T1. Fallback 2D funciona. `prefers-reduced-motion` respetado.
- **Pruebas:** Inspección visual en 4 resoluciones. Medición de FPS. Validación de accesibilidad.
- **Condiciones para avanzar:** Auditoría final aprobada. Todas las pruebas pasan.

### Q.2 Orden de ejecución

```
4B-1 → 4B-2 → 4B-3 → 4B-4 → 4B-5 → 4B-6
```

Cada subfase debe cerrarse con auditoría antes de pasar a la siguiente.

---

## R. RECOMENDACIÓN FINAL

### R.1 Resumen

El rediseño consolidado transforma Atlas de Luz de una "aplicación oscura con un planeta" a un "observatorio planetario vivo" bajo el concepto "El Abismo Vivo". Los cambios son visuales y de composición, no funcionales. La identidad cromática, la navegación jerárquica, los 50 destinos y el visor inmersivo se conservan intactos.

### R.2 Cambios respecto a la propuesta original (v1.0)

1. **Concepto artístico refinado:** De "observatorio planetario futurista" a "El Abismo Vivo" — más específico y evocador.
2. **Sistema de profundidad completo:** De 4 a 6 capas de profundidad con especificaciones técnicas.
3. **Composición del planeta precisa:** Zonas seguras, márgenes y proporciones específicas por resolución.
4. **Sistema de interfaz unificado:** Estados completos (hover, focus, active, disabled) para todos los componentes.
5. **Mockups consolidados:** 8 mockups con lenguaje visual único, no independientes.
6. **Pendientes heredados analizados:** Clasificados por impacto en el rediseño.
7. **Plan de implementación refinado:** De 7 a 6 subfases con criterios claros.

### R.3 Recomendación

1. **Aprobar la propuesta consolidada** y los 8 mockups de `evidencia-fase4a-r-revision-final/` como dirección visual definitiva.
2. **Medir FPS** antes de implementar, para establecer una línea base.
3. **Iniciar la subfase 4B-1** (Ambiente espacial) como primera implementación.
4. **Validar `prefers-reduced-motion` y fallback 2D** durante la implementación.
5. **No implementar Fase 4 (solar)** hasta que 4A-R esté completo y auditado.

### R.4 Lo que NO se hace en esta fase

- No se modifican archivos del producto.
- No se implementa el rediseño.
- No se altera la Fase 3B.
- No se modifican `/seccion1` ni `/seccion2`.
- No se alteran los 50 destinos ni sus videos.
- No se rediseña el portal.
- No se modifica el comportamiento de reproducción.
- No se realizan commits, pushes ni despliegues.
- No se inicia la implementación solar ni otras subfases.

---

**La entrega de esta propuesta no autoriza cambios en el producto.**
**Se requiere aprobación explícita del responsable del proyecto para iniciar la implementación.**
**La decisión final de aprobación corresponde al responsable del proyecto.**