# FASE 4A-R — PROPUESTA DE REDISEÑO DE LA EXPERIENCIA GENERAL
## ATLAS DE LUZ

**Versión:** 1.0
**Fecha:** 12 de diciembre de 2026
**Estado:** Propuesta para aprobación. No implementada.
**Ámbito:** `/seccion3` exclusivamente. No se modifican `/seccion1` ni `/seccion2`.
**Restricción:** Fase exclusivamente de auditoría, dirección artística, diseño conceptual y planificación. No se implementan cambios en el producto.

---

## A. VISIÓN ARTÍSTICA

### A.1 Concepto central

Atlas de Luz no debe sentirse como una aplicación oscura con un planeta colocado en el centro. Debe sentirse como la entrada a un **observatorio planetario futurista**: un espacio donde el usuario se detiene a contemplar la Tierra y descubre, a través de la luz, los lugares que el planeta contiene.

La experiencia debe transmitir, en orden de prioridad:

1. **Asombro** — el planeta debe impresionar al primer vistazo.
2. **Curiosidad** — el usuario debe querer explorar, girar, acercarse.
3. **Descubrimiento** — cada interacción debe revelar algo nuevo.
4. **Profundidad** — capas visuales que sugieran un espacio real, no una superficie plana.
5. **Exploración** — la navegación geográfica debe ser intuitiva y fluida.
6. **Conexión con el planeta** — el usuario debe sentir que la Tierra es el protagonista, no el decorado.

### A.2 Tono emocional

- **Cinemático, no técnico.** La interfaz debe parecer parte del entorno, no un panel de control superpuesto.
- **Elegante, no recargado.** Cada elemento visual debe tener propósito. Nada decorativo sin función.
- **Profundo, no vacío.** El espacio debe tener capas, gradientes y luz ambiental, pero sin ruido visual.
- **Cálido en la frialdad.** La paleta abisal se equilibra con el dorado solar y la bioluminiscencia cyan.

### A.3 Identidad que se conserva

Los seis colores aprobados de la Fase 3B permanecen como identidad inmutable:

| Token | Hex | Rol en el rediseño |
|---|---|---|
| Abismo | `#030817` | Fondo base del espacio. Capa más profunda. |
| Océano profundo | `#082C43` | Gradientes intermedios. Superficies glass. |
| Energía oceánica | `#087E91` | Corrientes oceánicas del globo. Acento de profundidad. |
| Bioluminiscencia | `#39D6D0` | Brillos costeros, marcadores de destino, atmósfera. |
| Hielo | `#A7DCE5` | Polos, nubes, texto secundario. |
| Dorado solar | `#D4A857` | Acento de jerarquía: títulos, estados activos, terminador solar. |

Tipografía: **Space Grotesk** (ya cargada).
Superficies: **glass elegante** (translúcidas, con blur y borde fino).
Protagonista: **el planeta**.

### A.4 Principio de jerarquía cromática

Los colores no deben aplicarse indiscriminadamente como acentos. La jerarquía es:

1. **El planeta** ocupa el 60-70% de la atención visual. Sus colores (océano, bioluminiscencia, hielo, dorado) son los que dominan.
2. **El espacio** es la capa de fondo: abismo y océano profundo en gradientes sutiles. No compite.
3. **La interfaz** usa abismo/océano profundo como base translúcida. El dorado aparece solo en estados activos y títulos clave.
4. **La bioluminiscencia cyan** aparece en marcadores de destino y brillos costeros del globo, no en la interfaz general.

---

## B. DIAGNÓSTICO DE LA SECCIÓN ACTUAL

### B.1 Fondo y ambiente espacial (A)

**Estado actual:** El fondo es un `radial-gradient` oscuro sobre `#05091a` con una elipse tenue en la parte superior y un degradado vertical hacia negro. Las estrellas son generadas por el motor Three.js en `space.ts`.

**Problemas identificados:**
- El fondo CSS y el espacio 3D no están integrados: el canvas 3D tiene su propio fondo y el CSS otro, creando una costura visible en el borde.
- Las estrellas tienen distribución uniforme, sin variación de luminosidad ni agrupación natural. Se perciben como ruido aleatorio.
- No hay capas de profundidad: todo el espacio se lee como un plano negro con puntos.
- El degradado CSS es tan sutil que el fondo parece plano negro en la mayoría de las pantallas.

**Consecuencia:** La sensación de "espacio" es débil. El usuario ve un fondo negro con un planeta, no un entorno inmersivo.

**Propuesta:** Crear un fondo espacial con 3-4 capas de profundidad: (1) abismo base, (2) nebulosidad ambiental muy sutil en océano profundo, (3) estrellas con distribución natural (agrupadas, con variación de brillo), (4) halo ambiental alrededor del planeta que conecta el espacio con la superficie. La integración entre CSS y canvas debe ser seamless.

**Riesgo técnico:** Bajo. Las estrellas ya se generan en `space.ts`. Requiere ajustar la distribución y añadir capas CSS. No se crean nuevos renderers.

**Prioridad:** Alta.

### B.2 Composición del planeta (B)

**Estado actual:** El globo se renderiza dentro de un contenedor `:host` con borde y fondo que se eliminan al estar ready. Hay una viñeta cinematográfica (`stage::after`) y un box-shadow inset. El planeta se centra en el viewport.

**Problemas identificados:**
- El planeta parece "colocado" en el centro, no integrado en un espacio. No hay conexión visual entre el planeta y el fondo.
- La viñeta es uniforme y no sigue la forma del planeta.
- No hay atmósfera visible (rim glow) que separe el planeta del espacio.
- La escala del planeta es la misma en todas las resoluciones, sin adaptación proporcional.

**Consecuencia:** El planeta se lee como un objeto 3D flotando en un fondo negro, no como un cuerpo celeste en su entorno.

**Propuesta:** Añadir un halo atmosférico (rim glow) en bioluminiscencia cyan alrededor del planeta. Ajustar la viñeta para que siga la forma del globo. Crear una conexión visual entre el terminador solar (dorado) y el fondo. Adaptar la escala del planeta por resolución.

**Riesgo técnico:** Bajo-Medio. El material del globo (`globe-material.ts`) ya tiene los colores. Requiere añadir un mesh de atmósfera o ajustar el shader. Dentro de `atlas/engine/`.

**Prioridad:** Alta.

### B.3 Escala y posición del globo (C)

**Estado actual:** La cámara usa distancia 2.6 en landscape y ajuste proporcional `0.8 * (1 - aspect)` en portrait, tope 0.3 (Fase 3B). El globo ocupa el centro del contenedor.

**Problemas identificados:**
- En escritorio 1920×1080, el globo podría ser más grande para tener mayor presencia.
- En tablet portrait, el globo compite con el panel de controles.
- En móvil, el globo es demasiado pequeño relativo al viewport.

**Consecuencia:** La presencia visual del planeta varía inconsistentemente entre resoluciones.

**Propuesta:** Definir escalas de cámara por breakpoint: (1) escritorio: globo ocupa ~45% del ancho del viewport, (2) tablet portrait: globo en la mitad superior, ~60% del ancho, (3) móvil: globo centrado, ~70% del ancho. Ajustar la distancia de cámara proporcionalmente.

**Riesgo técnico:** Medio. Requiere modificar `planet-controls.ts` y `globe-engine.ts`. Dentro de la arquitectura existente.

**Prioridad:** Media.

### B.4 Atmósfera y profundidad (D)

**Estado actual:** No hay atmósfera visible. El planeta tiene una superficie sólida con nubes y fronteras. La profundidad se logra solo por la perspectiva 3D.

**Problemas identificados:**
- Sin rim glow, el planeta se funde con el fondo oscuro en los bordes.
- No hay capas de profundidad entre el planeta y la interfaz.
- Los paneles flotan sin relación espacial con el globo.

**Consecuencia:** Falta de sensación de volumen y presencia.

**Propuesta:** Añadir un halo atmosférico sutil (mesh esférico con shader de rim light en cyan/hielo). Crear capas de profundidad Z entre el globo, la interfaz y el fondo. Los paneles deben tener sombras que los conecten con el globo.

**Riesgo técnico:** Medio. Requiere un mesh adicional en `scene-builder.ts` o `globe-material.ts`. Sin nuevo renderer.

**Prioridad:** Alta.

### B.5 Estrellas y elementos del espacio (E)

**Estado actual:** Estrellas generadas proceduralmente en `space.ts`. Distribución aparentemente uniforme.

**Problemas identificados:**
- Distribución uniforme: no hay clusters ni zonas de mayor densidad.
- Luminosidad uniforme: no hay estrellas brillantes que actúen como anclas visuales.
- No hay variación de color: todas las estrellas son blancas.
- No hay nebulosidad ambiental.

**Consecuencia:** El espacio se lee como ruido, no como un entorno natural.

**Propuesta:** Redistribuir las estrellas con: (1) clusters suaves, (2) 3-5 estrellas brillantes (anclas), (3) variación de color sutil (azul frío, dorado cálido), (4) nebulosidad ambiental muy tenue en océano profundo. Mantener el conteo dentro de los límites de rendimiento (T0-T3).

**Riesgo técnico:** Bajo. Modificación de `space.ts` dentro de `atlas/engine/`.

**Prioridad:** Media.

### B.6 Encabezado de Atlas de Luz (F)

**Estado actual:** El encabezado está en `seccion3.html`: una sección con label "Atlas de Luz", título "Atlas de Luz" (con "de Luz" en dorado), y subtítulo "Explora el planeta a través de la luz". Se anima con GSAP typewrite.

**Problemas identificados:**
- El título es grande y ocupa espacio valioso en la parte superior, compitiendo con el globo.
- El subtítulo es genérico y no aporta información contextual.
- La animación typewrite es lenta y puede sentirse técnica.
- En móvil, el encabezado ocupa demasiado espacio vertical.

**Consecuencia:** El encabezado compite con el globo en lugar de complementarlo.

**Propuesta:** Reducir el encabezado a una línea compacta: "Atlas de Luz" en Space Grotesk, con "de Luz" en dorado. El subtítulo se convierte en una línea de estado contextual (ej. "Modo: En vivo · 04:58 UTC") que se actualiza dinámicamente. En móvil, el encabezado se reduce a solo el nombre. La animación se simplifica a un fade-in suave.

**Riesgo técnico:** Bajo. Modificación de `seccion3.html` y `seccion3.scss`.

**Prioridad:** Media.

### B.7 Navegación lateral (G)

**Estado actual:** Una barra vertical (`atlas-rail`) a la izquierda con 6 botones: Tiempo, Lugares, Mapa, Nubes, Fronteras, Líneas. Cada uno tiene icono SVG, nombre visible en móvil y tooltip en escritorio. Los botones de grupo abren un panel flotante (`controldeck`).

**Problemas identificados:**
- Los nombres en móvil ("Tiempo", "Lugares", etc.) ocupan espacio y se superponen con el globo.
- Los iconos son genéricos y no tienen una identidad visual clara.
- No hay indicador de estado activo claro (solo un cambio de color).
- La barra no tiene relación visual con el globo (parece un panel pegado al borde).

**Consecuencia:** La navegación se siente como un menú de aplicación, no como parte del observatorio.

**Propuesta:** Rediseñar la barra como una "columna de instrumentos" del observatorio: iconos más refinados, con glow sutil al activarse, indicador de punto dorado para el estado activo. En móvil, convertir a una barra inferior nativa con 4-5 tabs principales. Los nombres se muestran solo al tocar (tooltip) o en la barra inferior. La barra debe tener un fondo glass que se funda con el borde del viewport.

**Riesgo técnico:** Bajo-Medio. Modificación de `atlas-globe.ts` (template y estilos). No cambia la lógica.

**Prioridad:** Media.

### B.8 Panel de lugares (H)

**Estado actual:** El panel de lugares es un `controldeck` que contiene búsqueda, resultados y regiones. Se abre/cierra con el icono "Lugares". En móvil arranca plegado.

**Problemas identificados:**
- El panel es ancho y compite con el globo en escritorio.
- La búsqueda y las regiones están en el mismo panel, creando densidad visual.
- No hay jerarquía clara entre búsqueda, resultados y regiones.
- En móvil, el panel ocupa toda la pantalla y se siente como una página aparte.

**Consecuencia:** El panel de lugares se siente como una ventana técnica, no como un elemento contextual del observatorio.

**Propuesta:** Rediseñar como un panel contextual que se desliza desde el borde derecho (no desde el izquierdo, que compite con la barra de iconos). Ancho máximo ~320px en escritorio. Búsqueda en la parte superior con resultados inmediatos. Regiones como acordeón colapsable debajo. En móvil, el panel se convierte en un sheet que sube desde abajo (bottom sheet) con gesto de arrastre para cerrar. El panel debe tener glass translúcido que deje ver el globo detrás.

**Riesgo técnico:** Medio. Modificación de `atlas-globe.ts` (template, estilos y lógica de apertura/cierre). No cambia la funcionalidad.

**Prioridad:** Media-Alta.

### B.9 Etiquetas geográficas (I)

**Estado actual:** Las etiquetas se crean fuera del encapsulado de Angular mediante `GeoLabelDomHost`. Se posicionan sobre el globo con estilos en línea (fondo, halo, tamaño). Los nombres de países se muestran según el nivel de zoom.

**Problemas identificados:**
- Las etiquetas tienen un fondo oscuro con borde que las hace parecer "pegatinas" sobre el globo.
- El halo es uniforme y no se adapta al color del país.
- En niveles de zoom intermedios, las etiquetas se superponen y crean ruido.
- No hay transición suave al aparecer/desaparecer.

**Consecuencia:** Las etiquetas rompen la inmersión del globo.

**Propuesta:** Rediseñar las etiquetas como texto flotante con glow sutil, sin fondo opaco. Usar el color hielo (`#A7DCE5`) para texto y bioluminiscencia (`#39D6D0`) para el glow. Añadir fade-in/fade-out suave. Implementar clustering: cuando hay muchas etiquetas cercanas, mostrar solo las más importantes. Las etiquetas de destinos (cuando se entra a un país) deben ser más prominentes (dorado).

**Riesgo técnico:** Medio. Modificación de `geo-label-dom.ts` y `geo-labels.ts` en `atlas/engine/`. No cambia la lógica de posicionamiento.

**Prioridad:** Media.

### B.10 Controles de navegación (J)

**Estado actual:** Los controles de tiempo (modos, slider, fecha, botón "Ahora") están en el panel `timebar`. Los controles de geo (nubes, fronteras, líneas) están en el panel `geopanel`. Ambos son paneles glass con borde fino.

**Problemas identificados:**
- Los botones de modo (EN VIVO, AMANECER, etc.) son rectangulares y ocupan mucho espacio vertical.
- El slider de tiempo es pequeño y difícil de usar en móvil.
- El panel de geo (capas) está separado del panel de tiempo, creando fragmentación.
- Los estados activos no son lo suficientemente distintivos.

**Consecuencia:** Los controles se sienten como un formulario, no como instrumentos de un observatorio.

**Propuesta:** Rediseñar los modos como un segmented control horizontal (4 botones en una fila). El slider de tiempo debe ser más grande y con mejor affordance. Unificar los controles de geo en un sub-panel colapsable dentro del panel de tiempo (no un panel separado). Los estados activos usan dorado con glow.

**Riesgo técnico:** Bajo. Modificación de estilos en `atlas-globe.ts`.

**Prioridad:** Media.

### B.11 Indicadores de estado (K)

**Estado actual:** El reloj muestra la hora UTC. El estado "En vivo/Simulado" se muestra como texto. No hay indicador visual del modo activo más allá del botón resaltado.

**Problemas identificados:**
- No hay un indicador global del estado del observatorio (qué modo, qué hora, qué nivel de navegación).
- El reloj y el estado están separados visualmente.
- No hay feedback visual cuando se cambia de modo (transición de luz).

**Consecuencia:** El usuario no tiene un sentido claro del estado actual del sistema.

**Propuesta:** Crear un "status bar" compacto en la parte superior del panel de tiempo que muestre: modo activo (con color: dorado para En vivo, naranja cálido para Amanecer, ámbar para Atardecer, azul oscuro para Noche), hora UTC, y nivel de navegación (Mundo/País). Al cambiar de modo, el globo debe hacer una transición suave de iluminación que refuerce el cambio.

**Riesgo técnico:** Bajo-Medio. Requiere modificar el template y conectar con el motor de modos.

**Prioridad:** Media.

### B.12 Adaptación móvil (L)

**Estado actual:** En móvil, el panel arranca plegado. Los controles se apilan verticalmente. La navegación lateral se convierte en barra inferior. El encabezado ocupa espacio vertical.

**Problemas identificados:**
- El panel de tiempo en móvil es demasiado alto y ocupa toda la pantalla.
- Los botones de modo son verticales y ocupan mucho espacio.
- El slider de tiempo es difícil de usar con el dedo.
- No hay gesto de arrastre para cerrar paneles.
- El globo es demasiado pequeño.

**Consecuencia:** La experiencia móvil se siente como una versión reducida de escritorio, no como algo diseñado intencionalmente.

**Propuesta:** Diseñar la experiencia móvil desde cero: (1) globo más grande y centrado, (2) barra inferior con 4 tabs principales (Tiempo, Lugares, Mapa, Capas), (3) paneles como bottom sheets con gesto de arrastre, (4) controles de tiempo en formato compacto horizontal, (5) encabezado reducido a solo "Atlas de Luz". Respetar la navegación inferior y el comportamiento del panel móvil aprobados, salvo que se presente una alternativa justificada.

**Riesgo técnico:** Medio. Requiere reestructurar el CSS responsive y posiblemente el template.

**Prioridad:** Alta.

### B.13 Relación entre interfaz y planeta (M)

**Estado actual:** La interfaz (barra lateral, paneles) se superpone al globo sin integración visual. Los paneles tienen fondo glass pero no hay conexión con el globo.

**Problemas identificados:**
- Los paneles flotan sin relación espacial con el globo.
- No hay sombras ni reflejos que conecten la interfaz con el planeta.
- El globo se siente "detrás" de la interfaz, no "dentro" del mismo espacio.
- La viñeta del canvas no se conecta con los bordes de los paneles.

**Consecuencia:** La interfaz y el planeta se sienten como dos capas independientes.

**Propuesta:** Crear una integración visual mediante: (1) sombras suaves que conecten los paneles con el globo, (2) glass translúcido que deje ver el globo detrás, (3) bordes de paneles que se fundan con el espacio, (4) la viñeta del canvas debe ser coherente con los bordes de los paneles. El globo debe sentirse "dentro" del mismo espacio que la interfaz.

**Riesgo técnico:** Bajo. Modificación de CSS.

**Prioridad:** Media.

---

## C. PROBLEMAS DE COMPOSICIÓN

### C.1 Resumen de problemas por prioridad

| # | Problema | Prioridad | Elemento |
|---|---|---|---|
| 1 | Fondo plano sin profundidad | Alta | A |
| 2 | Planeta sin atmósfera ni conexión con el espacio | Alta | B, D |
| 3 | Experiencia móvil como versión reducida | Alta | L |
| 4 | Panel de lugares como ventana técnica | Media-Alta | H |
| 5 | Estrellas sin distribución natural | Media | E |
| 6 | Encabezado compite con el globo | Media | F |
| 7 | Etiquetas geográficas como pegatinas | Media | I |
| 8 | Controles fragmentados y densos | Media | J |
| 9 | Navegación lateral sin identidad | Media | G |
| 10 | Indicadores de estado dispersos | Media | K |
| 11 | Interfaz sin conexión con el planeta | Media | M |
| 12 | Escala del globo inconsistente | Media | C |

### C.2 Lo que funciona y se conserva

- La paleta cromática aprobada (6 colores) es adecuada y se mantiene.
- La navegación jerárquica MUNDO → PAÍS → DESTINO funciona y se conserva.
- El sistema de modos de luz (En vivo, Amanecer, Atardecer, Noche) es funcional.
- El sistema de capas geográficas (nubes, fronteras, líneas) es completo.
- La búsqueda de destinos funciona correctamente.
- El visor inmersivo de vídeo es funcional y no se modifica.
- El fallback 2D y los perfiles T0-T3 existen.
- El sistema de un único renderer y un único bucle se mantiene.

---

## D. NUEVA DIRECCIÓN ESPACIAL

### D.1 Concepto: "El Abismo Vivo"

El fondo de Atlas de Luz debe ser un **abismo vivo**: un espacio profundo que respira, con capas de luz y profundidad, pero sin ruido. No es un fondo negro con estrellas. Es un entorno.

### D.2 Capas de profundidad (de atrás hacia adelante)

1. **Capa 0 — Abismo base:** `#030817` puro, con un degradado radial muy sutil hacia `#082C43` en el centro (donde está el planeta). Esto crea la sensación de que el espacio "se ilumina" alrededor de la Tierra.

2. **Capa 1 — Nebulosidad ambiental:** Una capa de nebulosidad muy tenue (opacidad < 0.08) en tonos océano profundo y abismo. No debe ser visible como "nube", sino como una variación de brillo en el fondo. Se implementa como un gradiente CSS o un mesh en `space.ts`.

3. **Capa 2 — Estrellas:** Redistribuidas con clusters suaves, 3-5 estrellas brillantes (anclas), variación de color sutil (azul frío, dorado cálido, blanco). Opacidad variable. No más de ~200-300 estrellas en escritorio, escalado por perfil T0-T3.

4. **Capa 3 — Halo del planeta:** Un glow radial alrededor del globo que conecta el planeta con el espacio. Color: bioluminiscencia cyan (`#39D6D0`) a muy baja opacidad (0.05-0.1), mezclado con océano energía (`#087E91`). Este halo es la transición entre el espacio y la superficie.

5. **Capa 4 — Planeta:** El globo 3D con su superficie, nubes, fronteras y atmósfera.

6. **Capa 5 — Interfaz:** Paneles glass, barra de iconos, etiquetas. Con sombras suaves que los conectan con el globo.

### D.3 Integración CSS ↔ Canvas

El fondo CSS y el fondo del canvas 3D deben usar la misma paleta y los mismos gradientes. La solución es:

- El canvas 3D tiene un fondo transparente o con alpha, y el CSS proporciona el fondo base.
- Alternativamente, el canvas pinta su propio fondo con los mismos valores que el CSS, y el CSS no pinta fondo (transparente).
- La opción más limpia: el canvas pinta el fondo (Capas 0-3) y el CSS no pinta fondo. Esto evita la costura.

**Riesgo técnico:** Bajo. Requiere modificar `scene-builder.ts` o `space.ts` y `seccion3.scss`.

### D.4 Evitar

- Fondos recargados con nebulosas brillantes.
- Partículas decorativas sin propósito (polvo, chispas).
- Apariencia de videojuego genérico (nebulosas moradas, estrellas de colores saturados).
- Efectos que compitan con la Tierra (brillos excesivos, animaciones de fondo).

---

## E. REDISEÑO DEL PLANETA Y SU PRESENCIA

### E.1 Tamaño y composición

| Breakpoint | Ancho del globo (relativo al viewport) | Distancia de cámara |
|---|---|---|
| 1920×1080 | ~45% | 2.4 |
| 1366×768 | ~48% | 2.5 |
| 834×1112 (portrait) | ~60% (mitad superior) | 2.8 (ajustado por aspect) |
| 390×844 (portrait) | ~70% (centrado) | 3.0 (ajustado por aspect) |

La fórmula portrait actual (`0.8 * (1 - aspect)`, tope 0.3) se conserva pero se ajustan los valores base.

### E.2 Iluminación ambiental

- El terminador solar (línea día/noche) debe ser más visible y cálido (dorado `#D4A857` con glow).
- La cara nocturna debe mostrar city lights con un brillo sutil (bioluminiscencia cyan mezclado con dorado).
- La cara diurna debe tener un tono cálido (océano energía `#087E91` mezclado con dorado).
- El océano profundo (`#082C43`) debe ser visible como el color base de los océanos.

### E.3 Atmósfera

- Añadir un mesh esférico de atmósfera con shader de rim light.
- Color del rim: bioluminiscencia cyan (`#39D6D0`) a baja opacidad (0.15-0.25).
- El rim debe ser más visible en el lado nocturno (contraste con el espacio oscuro).
- El rim debe ser sutil en el lado diurno (el sol ya ilumina).

### E.4 Profundidad

- El planeta debe tener una sombra suave en el lado opuesto al sol (no negro puro, sino abismo `#030817` a 0.8 opacidad).
- Las nubes deben tener profundidad (sombras propias).
- Los polos deben brillar sutilmente (hielo `#A7DCE5` con glow).

### E.5 Integración con el espacio

- El halo del planeta (Capa 3) debe conectar visualmente el globo con el fondo.
- El terminador solar debe "tocar" el fondo: el dorado del terminador debe fundirse con el degradado del espacio.
- Las estrellas brillantes deben estar distribuidas alrededor del planeta, no solo detrás.

---

## F. REDISEÑO DE INTERFAZ

### F.1 Principio: "Instrumentos del observatorio"

La interfaz debe sentirse como los instrumentos de un observatorio: elegantes, precisos, integrados. No como paneles de una aplicación web.

### F.2 Barra lateral (columna de instrumentos)

**Diseño actual:** 6 botones verticales con iconos genéricos y nombres en móvil.

**Diseño propuesto:**
- 6 iconos refinados, con estilo lineal (stroke, no fill).
- Fondo glass translúcido (`#082C43` a 0.4 opacidad + blur 12px).
- Borde fino `rgba(255,255,255,0.08)`.
- Estado activo: fondo dorado sutil (`rgba(212,168,87,0.15)`), icono en dorado, punto indicador dorado a la izquierda.
- Hover: glow sutil dorado, desplazamiento de 1px.
- En escritorio: solo iconos, nombres en tooltip.
- En móvil: barra inferior con 4 tabs principales (Tiempo, Lugares, Mapa, Capas) con icono + texto pequeño.

### F.3 Panel contextual (controldeck)

**Diseño actual:** Panel flotante a la izquierda del globo, con fondo glass y borde fino.

**Diseño propuesto:**
- Panel deslizable desde el borde derecho (no izquierdo).
- Ancho máximo: 320px en escritorio, 100% en móvil (bottom sheet).
- Fondo glass: `rgba(8, 44, 67, 0.5)` + blur 16px.
- Borde: `1px solid rgba(212, 168, 87, 0.15)` (dorado sutil).
- Sombra: `0 8px 32px rgba(0, 0, 0, 0.4)`.
- Header con título en Space Grotesk, dorado, y botón de cierre.
- Contenido con scroll interno si es necesario.
- Transición de entrada: slide-in desde la derecha (200ms, ease-out).

### F.4 Controles de tiempo

**Diseño actual:** Modos verticales, slider, fecha, botón "Ahora".

**Diseño propuesto:**
- Modos como segmented control horizontal: 4 botones en una fila, con el activo en dorado.
- Reloj grande (1.2rem) con fuente tabular, color hielo.
- Estado "En vivo/Simulado" como badge compacto al lado del reloj.
- Slider de tiempo: más alto (6px), con thumb de 16px, glow dorado.
- Fecha: input compacto con icono de calendario.
- Botón "Ahora": outline dorado, no sólido.
- Status bar superior: modo activo (con color) + hora + nivel de navegación.

### F.5 Controles de geo (capas)

**Diseño actual:** Panel separado (`geopanel`) con toggles y presets.

**Diseño propuesto:**
- Integrar los controles de geo como un sub-panel colapsable dentro del panel de tiempo.
- Toggles como switches con glow dorado cuando activos.
- Presets (Cinemático, Geográfico, Exploración) como botones segmentados compactos.
- Nota de fronteras (Natural Earth) en texto muted, al final.

### F.6 Jerarquía visual

1. **Planeta** (60-70% de atención).
2. **Título "Atlas de Luz"** (compacto, esquina superior).
3. **Barra de iconos** (izquierda, sutil).
4. **Panel contextual** (derecha, cuando está abierto).
5. **Status bar** (dentro del panel, compacto).

---

## G. NAVEGACIÓN GEOGRÁFICA

### G.1 Conservar la navegación jerárquica

La navegación MUNDO → PAÍS → DESTINO se conserva intacta. No se modifican los 50 destinos ni sus videos.

### G.2 Mejoras visuales

- **Países:** Al hacer hover sobre un país, el borde se ilumina sutilmente en dorado. Al hacer doble clic, la cámara se acerca con una transición suave.
- **Etiquetas:** Texto flotante en hielo (`#A7DCE5`) con glow bioluminiscente (`#39D6D0`). Sin fondo opaco. Fade-in/fade-out suave.
- **Marcadores de destino:** Cuando se entra a un país, los destinos aparecen como puntos de luz dorada que pulsan sutilmente. Al hacer hover, se muestra el nombre.
- **Indicador de ubicación:** Un pequeño indicador en la esquina inferior del globo que muestra el país actual o "Mundo".

### G.3 Transiciones

- Mundo → País: la cámara se acerca (1.5s, ease-in-out). El planeta rota para centrar el país. Las etiquetas de países se desvanecen y aparecen las de destinos.
- País → Mundo: la cámara se aleja (1.5s, ease-in-out). Las etiquetas de destinos se desvanecen y reaparecen las de países.
- País → País: la cámara se desplaza lateralmente (1s, ease-in-out).

---

## H. PANEL DE LUGARES

### H.1 Diseño propuesto

- **Posición:** Panel contextual deslizable desde la derecha.
- **Ancho:** 320px en escritorio, 100% en móvil (bottom sheet).
- **Contenido:**
  1. Barra de búsqueda (siempre visible en la parte superior).
  2. Resultados de búsqueda (lista compacta con nombre + país).
  3. Regiones geográficas (acordeón colapsable).
  4. Cada destino: nombre, país, botones "Ver en el globo" y "Ver vídeo".
- **Estados:** Abierto (slide-in), cerrado (slide-out), colapsado (solo icono).

### H.2 Búsqueda

- Input con icono de lupa.
- Resultados inmediatos (debounce 150ms).
- Highlight del texto coincidente en dorado.
- Sin resultados: mensaje amigable con sugerencia.

### H.3 Regiones

- Acordeón con 6-8 regiones geográficas.
- Cada región muestra el número de destinos entre paréntesis.
- Destinos listados con nombre + país + estado de vídeo (icono).

### H.4 Adaptación móvil

- Bottom sheet que sube desde abajo.
- Gesto de arrastre hacia abajo para cerrar.
- Handle visual en la parte superior.
- Máximo 60% de la pantalla en portrait.

---

## I. MOVIMIENTO Y RESPUESTA VISUAL

### I.1 Principio: "El movimiento aporta significado"

Cada animación debe comunicar algo: una transición de estado, una respuesta a la interacción, una guía visual. No hay animaciones gratuitas.

### I.2 Entrada a la sección

1. El fondo espacial aparece con un fade-in (300ms).
2. El título "Atlas de Luz" aparece con un fade-in + slide-up (400ms, delay 200ms).
3. El globo aparece con un scale-up sutil (1.0 → 1.0, opacity 0 → 1, 600ms, delay 400ms).
4. La barra de iconos aparece con un slide-in desde la izquierda (300ms, delay 600ms).
5. Las estrellas aparecen con un fade-in escalonado (200ms, delay 800ms).

### I.3 Aparición del planeta

- El globo no "aparece" de golpe. Emerge del espacio con un fade-in de opacidad (0.6 → 1) y un scale sutil (0.95 → 1.0).
- La atmósfera (rim glow) aparece después del globo (delay 200ms).
- El halo espacial (Capa 3) aparece con el globo.

### I.4 Respuesta de controles

- Hover en icono: glow dorado + desplazamiento 1px (150ms).
- Click en icono: scale 0.95 → 1.0 (100ms).
- Apertura de panel: slide-in desde la derecha (200ms, ease-out).
- Cierre de panel: slide-out (150ms, ease-in).

### I.5 Selección de países

- Hover: borde del país se ilumina en dorado (100ms).
- Doble clic: la cámara se acerca (1.5s, ease-in-out). El país seleccionado se resalta con un glow dorado que se desvanece.

### I.6 Transiciones de cámara

- Todas las transiciones de cámara usan ease-in-out.
- Duración: 1.5s para mundo↔país, 1s para país↔país.
- Durante la transición, las etiquetas se desvanecen (200ms) y reaparecen al final (200ms, delay 1.3s).

### I.7 Apertura de paneles

- Slide-in desde el borde (200ms, ease-out).
- El globo no se redimensiona (el panel flota sobre él).
- Las etiquetas se redistribuyen (setTimeout 60ms, como actualmente).

### I.8 Cambios de estado (modos de luz)

- Al cambiar de modo, el globo hace una transición suave de iluminación (500ms).
- El status bar actualiza el color del modo.
- Las estrellas ajustan su brillo sutilmente según el modo (más brillantes en Noche).

### I.9 Regreso al mundo

- La cámara se aleja (1.5s, ease-in-out).
- Las etiquetas de destinos se desvanecen.
- Las etiquetas de países reaparecen.
- El panel de lugares se cierra si estaba abierto.

### I.10 Reducción de movimiento

- Con `prefers-reduced-motion: reduce`, todas las animaciones se desactivan o reducen a transiciones instantáneas.
- El contenido no debe depender de animaciones para ser visible.

---

## J. RESPONSIVE

### J.1 Breakpoints

| Breakpoint | Resolución | Dispositivo típico |
|---|---|---|
| XL | 1920×1080 | Escritorio grande |
| L | 1366×768 | Laptop |
| M | 834×1112 | Tablet portrait |
| S | 390×844 | Móvil portrait |

### J.2 Escritorio (1920×1080 y 1366×768)

- Globo centrado, ocupando ~45-48% del ancho.
- Barra de iconos a la izquierda, vertical.
- Panel contextual a la derecha (cuando está abierto).
- Encabezado compacto en la parte superior izquierda.
- Status bar dentro del panel.

### J.3 Tablet (834×1112, portrait)

- Globo en la mitad superior, ~60% del ancho.
- Barra de iconos se convierte en barra horizontal compacta debajo del globo.
- Panel contextual se convierte en bottom sheet (60% de la pantalla).
- Encabezado reducido a solo "Atlas de Luz".
- Controles de tiempo en formato compacto horizontal.

### J.4 Móvil (390×844, portrait)

- Globo centrado, ~70% del ancho, en la mitad superior.
- Barra inferior con 4 tabs (Tiempo, Lugares, Mapa, Capas).
- Paneles como bottom sheets con gesto de arrastre.
- Controles de tiempo en formato compacto: modos en fila horizontal, slider debajo.
- Encabezado reducido a solo "Atlas de Luz" (sin subtítulo).
- Etiquetas geográficas más grandes (touch-friendly).

### J.5 Principio móvil

La experiencia móvil debe sentirse diseñada intencionalmente, no como una versión reducida de escritorio. Esto implica:

- Layouts específicos para portrait.
- Controles optimizados para touch (mínimo 44px de área táctil).
- Gestos nativos (arrastre para cerrar paneles).
- Información priorizada (menos texto, más visual).

---

## K. INTEGRACIÓN CON LA EXPERIENCIA SOLAR

### K.1 Relación con Fase 4 (Amanecer, Atardecer, Noche)

El rediseño general (Fase 4A-R) prepara el entorno para que las tres experiencias solares (Amanecer, Atardecer, Noche) se integren naturalmente. No se duplica el sistema solar.

### K.2 Cómo el nuevo ambiente potencia las experiencias solares

1. **Atmósfera (rim glow):** El halo atmosférico cambiará de color según el modo: dorado cálido en Amanecer, ámbar en Atardecer, azul frío en Noche. Esto hace que el planeta "responda" al modo activo.

2. **Halo espacial (Capa 3):** El halo alrededor del planeta ajustará su color y opacidad según el modo. En Noche, será más visible (contraste con el espacio oscuro). En Amanecer, será cálido y suave.

3. **Estrellas:** En Noche, las estrellas brillarán más. En Amanecer y Atardecer, serán más tenues (el sol "compite" con ellas).

4. **Terminador solar:** La línea día/noche será más visible y cálida en Amanecer/Atardecer. En Noche, el terminador desaparece (todo nocturno).

5. **Fondo espacial:** El degradado base ajustará su tono: más cálido en Amanecer, más frío en Noche.

### K.3 Preparación técnica

- El sistema de `ExperienceParams` (Fase 4) se implementará posteriormente. El rediseño 4A-R no lo implementa, pero prepara el entorno visual para que los parámetros tengan impacto.
- Los shaders del globo ya tienen los colores aprobados. El rediseño no modifica los shaders, pero los usa de manera más visible (atmósfera, halo).
- El único bucle de render y el único renderer se mantienen.

---

## L. ARQUITECTURA Y RENDIMIENTO

### L.1 Restricciones que se respetan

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

### L.2 Archivos potencialmente afectados (futuro)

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

### L.3 Lo que NO se toca

- `atlas/data/` (catálogo de 50 destinos, videos).
- `atlas/clips/` (visor inmersivo).
- `atlas/immersive/` (máquina de estados, portal).
- `atlas/core/` (navegación, geo-state, perf-tier).
- `atlas/bridge/` (AtlasBridgeService).
- `atlas/modes/` (TimeController).

### L.4 Rendimiento

- Las nuevas capas visuales (nebulosidad, atmósfera, halo) deben ser ligeras.
- El conteo de estrellas se escala por perfil T0-T3.
- El blur de glass se limita a 12-16px (no 20px+).
- No se añaden nuevos render loops ni tickers.
- El fallback 2D debe funcionar sin las capas 3D.

---

## M. MOCKUPS

Ocho mockups conceptuales se encuentran en `evidencia-fase4a-r-propuesta/`:

1. **mockup-01-mundo-escritorio-1920x1080.png** — Vista mundial escritorio 1920×1080. Muestra el globo como protagonista, barra de iconos a la izquierda, encabezado compacto, fondo espacial con profundidad.

2. **mockup-02-mundo-escritorio-1366x768.png** — Vista mundial escritorio 1366×768. Adaptación a laptop: globo ligeramente más grande, panel contextual compacto.

3. **mockup-03-mundo-tablet-834x1112.png** — Vista mundial tablet 834×1112. Layout portrait: globo en mitad superior, controles en barra horizontal inferior.

4. **mockup-04-mundo-movil-390x844.png** — Vista mundial móvil 390×844. Layout móvil nativo: globo centrado, barra inferior con tabs, bottom sheet para paneles.

5. **mockup-05-pais-seleccionado.png** — Vista de un país seleccionado (España). Globo acercado, fronteras resaltadas, marcadores de destino dorados, panel de lugares a la derecha.

6. **mockup-06-panel-lugares.png** — Vista del panel de lugares. Búsqueda, regiones en acordeón, destinos con acciones. Panel contextual glass.

7. **mockup-07-ambiente-espacial-planeta.png** — Detalle del ambiente espacial y el planeta. Sin interfaz. Muestra las capas de profundidad, estrellas, nebulosidad, atmósfera, halo.

8. **mockup-08-integracion-interfaz.png** — Detalle de la integración de la interfaz. Muestra cómo los paneles glass se funden con el espacio y el globo.

---

## N. RIESGOS

### N.1 Riesgos de implementación

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| La atmósfera (rim glow) afecta el rendimiento en T2/T3 | Media | Medio | Escalar por perfil; desactivar en T3 |
| El fondo espacial con nebulosidad es costoso en móvil | Media | Medio | Usar CSS en lugar de Three.js para nebulosidad |
| Las etiquetas flotantes (sin fondo) son menos legibles | Baja | Bajo | Ajustar glow y tamaño por zoom |
| El panel deslizable desde la derecha compite con el globo en laptop | Media | Bajo | Ancho máximo 320px; globo no se redimensiona |
| La transición de modos (500ms) puede sentirse lenta | Baja | Bajo | Reducir a 300ms si es necesario |

### N.2 Riesgos de diseño

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| El observatorio se siente "demasiado oscuro" de nuevo | Media | Alto | Aumentar la luminosidad del halo y las estrellas |
| La interfaz glass es difícil de leer sobre el globo | Media | Medio | Aumentar la opacidad del glass y el contraste del texto |
| Los mockups no se traducen fielmente al producto | Alta | Medio | Validar con prototipo antes de implementar |

### N.3 Riesgos heredados

Los pendientes heredados (H-05, H-10, H-11, etc.) se mantienen. Ver sección O.

---

## O. PENDIENTES HEREDADOS

| ID | Descripción | Riesgo para el rediseño |
|---|---|---|
| FPS sin medición real | No se ha medido FPS en ninguna resolución | Alto: las nuevas capas visuales (atmósfera, nebulosidad) pueden afectar el rendimiento. Se debe medir FPS antes de implementar. |
| `prefers-reduced-motion` pendiente | Solo verificado por inspección de código | Medio: el rediseño añade más animaciones. Se debe validar que todas respetan la preferencia. |
| Fallback 2D pendiente | Solo verificado por inspección de código | Medio: el fallback debe mostrar el nuevo diseño sin las capas 3D. |
| H-05 | Cierre inmersivo puede dejar capa huérfana | Bajo: no afecta el rediseño visual. |
| H-10 | Advertencia WebGL `INVALID_OPERATION` | Bajo: no se reprodujo en reauditoría. |
| H-11 | Etiquetas pueden superponerse en zoom intermedio | Medio: el rediseño propone clustering. |
| H-12 | Panel de geo puede desbordar en pantallas pequeñas | Medio: el rediseño integra los controles de geo en el panel de tiempo. |
| H-13 | Búsqueda puede ser lenta con muchos resultados | Bajo: el índice precomputado ya existe. |
| H-14 | Sonido puede bloquearse por autoplay | Bajo: no afecta el rediseño visual. |
| H-15 | Fullscreen nativo puede fallar en algunos navegadores | Bajo: la capa CSS ya ocupa el viewport. |
| H-17 | Transiciones de cámara pueden ser bruscas en T3 | Medio: el rediseño propone transiciones más suaves. |

---

## P. CRITERIOS DE ACEPTACIÓN

### P.1 Criterios de diseño

- [ ] El fondo espacial tiene al menos 3 capas de profundidad visibles.
- [ ] El planeta tiene atmósfera (rim glow) visible.
- [ ] La interfaz se siente parte del observatorio, no un panel superpuesto.
- [ ] Las etiquetas geográficas son flotantes sin fondo opaco.
- [ ] Los controles de tiempo usan segmented control horizontal.
- [ ] El panel de lugares se desliza desde la derecha.
- [ ] La experiencia móvil tiene layout propio (no es versión reducida).
- [ ] Las 8 mockups se corresponden con el diseño propuesto.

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
- [ ] Los modos de luz (En vivo, Amanecer, Atardecer, Noche) funcionan.
- [ ] Las capas geográficas (nubes, fronteras, líneas) funcionan.
- [ ] La búsqueda de destinos funciona.
- [ ] ESC cierra paneles y regresa al mundo.

---

## Q. PLAN DE IMPLEMENTACIÓN

### Q.1 Subfases propuestas

#### Subfase 4A-R-1: Ambiente y composición espacial
- **Dependencias:** Ninguna (primera subfase).
- **Archivos afectados:** `space.ts`, `seccion3.scss`, `scene-builder.ts`.
- **Cambios:** Fondo espacial con capas de profundidad, nebulosidad, redistribución de estrellas, integración CSS↔Canvas.
- **Riesgos:** Rendimiento en T2/T3. Mitigación: escalar por perfil.
- **Pruebas:** Inspección visual en 4 resoluciones. Medición de FPS.
- **Criterios de aceptación:** Fondo con 3+ capas de profundidad visibles. Sin costura CSS↔Canvas. FPS ≥ 30 en T1.

#### Subfase 4A-R-2: Presencia visual del planeta
- **Dependencias:** 4A-R-1 (el fondo debe estar listo para integrar el halo).
- **Archivos afectados:** `globe-material.ts`, `scene-builder.ts`, `planet-controls.ts`, `globe-engine.ts`.
- **Cambios:** Atmósfera (rim glow), halo espacial, escalas por breakpoint, terminador solar mejorado.
- **Riesgos:** Rendimiento del mesh de atmósfera. Mitigación: desactivar en T3.
- **Pruebas:** Inspección visual en 4 resoluciones. Verificación de atmósfera.
- **Criterios de aceptación:** Rim glow visible. Escalas correctas por breakpoint. Sin impacto en FPS.

#### Subfase 4A-R-3: Interfaz y controles
- **Dependencias:** 4A-R-1 (el fondo debe estar listo para integrar la interfaz).
- **Archivos afectados:** `atlas-globe.ts` (template y estilos).
- **Cambios:** Barra de iconos rediseñada, panel contextual deslizable, controles de tiempo con segmented control, status bar.
- **Riesgos:** Regresión de funcionalidad. Mitigación: pruebas automatizadas.
- **Pruebas:** 206+ pruebas existentes. Inspección visual.
- **Criterios de aceptación:** Interfaz glass integrada. Controles funcionales. Pruebas pasan.

#### Subfase 4A-R-4: Navegación geográfica y paneles
- **Dependencias:** 4A-R-3 (la interfaz debe estar lista).
- **Archivos afectados:** `atlas-globe.ts`, `geo-label-dom.ts`, `geo-labels.ts`.
- **Cambios:** Etiquetas flotantes, clustering, panel de lugares rediseñado, marcadores de destino.
- **Riesgos:** Regresión de etiquetas. Mitigación: pruebas de geo-labels.
- **Pruebas:** Pruebas de geo-labels. Inspección visual.
- **Criterios de aceptación:** Etiquetas flotantes sin fondo opaco. Panel de lugares deslizable. Clustering funcional.

#### Subfase 4A-R-5: Adaptación responsive
- **Dependencias:** 4A-R-3, 4A-R-4 (interfaz y navegación listas).
- **Archivos afectados:** `atlas-globe.ts`, `seccion3.scss`.
- **Cambios:** Layouts específicos para tablet y móvil, bottom sheets, barra inferior.
- **Riesgos:** Regresión en escritorio. Mitigación: pruebas en 4 resoluciones.
- **Pruebas:** Inspección visual en 4 resoluciones. Pruebas de responsive.
- **Criterios de aceptación:** Layouts correctos en 4 resoluciones. Touch targets ≥ 44px.

#### Subfase 4A-R-6: Integración con experiencia solar
- **Dependencias:** 4A-R-1 a 4A-R-5 (todo el rediseño listo).
- **Archivos afectados:** `globe-material.ts`, `space.ts`, `scene-builder.ts`.
- **Cambios:** Ajuste de colores por modo (atmósfera, halo, estrellas, terminador). Preparación para `ExperienceParams`.
- **Riesgos:** Interferencia con Fase 4. Mitigación: coordinar con la propuesta de Fase 4.
- **Pruebas:** Inspección visual en 4 modos. Verificación de transiciones.
- **Criterios de aceptación:** Los 4 modos se ven distintos. Transiciones suaves.

#### Subfase 4A-R-7: Regresión y auditoría
- **Dependencias:** 4A-R-1 a 4A-R-6 (todo implementado).
- **Archivos afectados:** Ninguno (solo pruebas).
- **Cambios:** Auditoría completa, medición de FPS, validación de fallback 2D y `prefers-reduced-motion`.
- **Riesgos:** Descubrimiento de regresiones. Mitigación: corrección antes de cerrar.
- **Pruebas:** 206+ pruebas. Inspección visual. Medición de FPS. Validación de accesibilidad.
- **Criterios de aceptación:** Todas las pruebas pasan. FPS ≥ 30 en T1. Fallback 2D funciona. `prefers-reduced-motion` respetado.

### Q.2 Orden de ejecución

```
4A-R-1 (Ambiente) → 4A-R-2 (Planeta) → 4A-R-3 (Interfaz) → 4A-R-4 (Navegación) → 4A-R-5 (Responsive) → 4A-R-6 (Solar) → 4A-R-7 (Auditoría)
```

Cada subfase debe cerrarse con auditoría antes de pasar a la siguiente.

---

## R. RECOMENDACIÓN FINAL

### R.1 Resumen

El rediseño propuesto transforma Atlas de Luz de una "aplicación oscura con un planeta" a un "observatorio planetario futurista". Los cambios son visuales y de composición, no funcionales. La identidad cromática, la navegación jerárquica, los 50 destinos y el visor inmersivo se conservan intactos.

### R.2 Recomendación

1. **Aprobar la propuesta** y los 8 mockups como dirección visual.
2. **Iniciar la subfase 4A-R-1** (Ambiente y composición espacial) como primera implementación.
3. **Medir FPS** antes de implementar cualquier cambio visual, para establecer una línea base.
4. **Validar `prefers-reduced-motion` y fallback 2D** durante la implementación, no después.
5. **No implementar Fase 4 (solar)** hasta que 4A-R esté completo y auditado.

### R.3 Lo que NO se hace en esta fase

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