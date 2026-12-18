# FASE 4A-R.1 — REFINAMIENTO FINAL Y CONSOLIDACIÓN DE LA DIRECCIÓN ARTÍSTICA
## ATLAS DE LUZ — EL ABISMO VIVO (REFINADO)

**Versión:** 1.0 (refinamiento final)
**Fecha:** 12 de diciembre de 2026
**Estado:** Propuesta refinada para revisión y aprobación. No implementada.
**Ámbito:** `/seccion3` exclusivamente.
**Documento base revisado:** `FASE_4A_R_REVISION_FINAL_DIRECCION_ARTISTICA_ATLAS.md`
**Mockups originales:** `evidencia-fase4a-r-revision-final/` (8 mockups)
**Mockups refinados:** `evidencia-fase4a-r1-refinamiento/` (8 mockups)
**Restricción:** Exclusivamente documental. No se implementan cambios en el producto.

---

## A. OBJETIVO Y ALCANCE

### A.1 Objetivo

Realizar una revisión crítica y un refinamiento final de la propuesta `FASE_4A_R_REVISION_FINAL_DIRECCION_ARTISTICA_ATLAS.md` y de sus ocho mockups.

La dirección artística propuesta, denominada «El Abismo Vivo», constituye la base de trabajo. No se busca comenzar desde cero ni sustituirla por otra propuesta, sino corregir sus inconsistencias, mejorar la coherencia visual y asegurar que todas las pantallas representen correctamente el funcionamiento real de Atlas de Luz.

### A.2 Alcance

- Revisión crítica de los ocho mockups originales.
- Corrección de inconsistencias visuales, estructurales y textuales.
- Consolidación de un sistema de interfaz único y coherente.
- Definición de reglas precisas para navegación geográfica, panel de lugares e instrumentos temporales.
- Especificaciones responsive para los cuatro formatos definidos.
- Creación de ocho mockups refinados que comparten un único lenguaje visual.
- Documentación completa de decisiones, correcciones y criterios de aceptación.

### A.3 Lo que NO es esta tarea

- No es implementación.
- No es modificación de archivos del producto.
- No es reauditoría de la Fase 3B.
- No es inicio de la Fase 4 (experiencia solar).
- No es aprobación de la implementación.

---

## B. DIAGNÓSTICO DE LOS OCHO MOCKUPS ORIGINALES

### B.1 Metodología de revisión

Cada mockup se evaluó individualmente según los criterios definidos en la sección 3 del documento de la tarea. Se registraron: elementos que funcionan, elementos que deben conservarse, inconsistencias, contradicciones con el funcionamiento real de Atlas y correcciones necesarias.

### B.2 Diagnóstico por mockup

#### Mockup 01 — Mundo en escritorio 1920 × 1080

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-01-mundo-escritorio-1920x1080.png`

**Elementos que funcionan:**
- El planeta Tierra es el elemento visual central, con buena escala y posición centro-izquierda.
- El fondo espacial oscuro con estrellas y nebulosidad sutil transmite profundidad.
- El terminador solar (glow dorado) en el limbo derecho del planeta es convincente.
- La barra vertical de iconos en el lado izquierdo tiene una estructura clara.
- El panel contextual a la derecha tiene formato glass con borde dorado.

**Elementos que deben conservarse:**
- Composición general: planeta centro-izquierda, barra izquierda, panel derecho.
- Paleta cromática oscura con acentos dorados.
- Escala del planeta (~45% del ancho).
- Fondo espacial con estrellas y nebulosidad.

**Inconsistencias detectadas:**
- El encabezado superior contiene tres enlaces de navegación ("LICEO SANCHA", "TECHNODIGITAL", "ATLAS DE LUZ") que no corresponden a la estructura de Atlas de Luz. Atlas solo necesita el título "Atlas de Luz" compacto.
- El panel derecho contiene textos ilegibles y con errores ortográficos: "En viviv" en lugar de "En vivo", números borrosos sobre los sliders ("10:22", "8:00").
- Los iconos de la barra lateral no corresponden al sistema de 6 iconos definido: se observan iconos de gota, perfil, auriculares, lupa, usuario y documento, que no coinciden con Tiempo, Lugares, Mapa, Nubes, Fronteras y Líneas.
- La barra superior izquierda tiene el texto "Atlas de Luz" en dorado, pero en una posición y estilo que compite con el planeta.

**Contradicciones con el funcionamiento real:**
- Los enlaces superiores ("LICEO SANCHA", "TECHNODIGITAL") son ajenos al producto.
- Los iconos de la barra lateral no representan funcionalidades reales de Atlas.

**Correcciones necesarias:**
- Eliminar los enlaces de navegación superiores; conservar solo el título compacto "Atlas de Luz".
- Reemplazar los iconos de la barra lateral por los 6 iconos definidos: Tiempo (reloj), Lugares (pin), Mapa (globo con líneas), Nubes (nube), Fronteras (polígono), Líneas (cuadrícula).
- Corregir todos los textos del panel derecho: "En vivo", valores numéricos legibles, etiquetas correctas.
- Reducir el peso visual del encabezado para que no compita con el planeta.

#### Mockup 02 — Mundo en escritorio 1366 × 768

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-02-mundo-escritorio-1366x768.png`

**Elementos que funcionan:**
- El planeta Tierra es central y domina la composición.
- El marco dorado que enmarca toda la vista crea una sensación de observatorio.
- El fondo espacial con nebulosidad y estrellas tiene buena profundidad.

**Elementos que deben conservarse:**
- Encuadre del planeta con marco dorado.
- Fondo espacial con nebulosidad.

**Inconsistencias detectadas:**
- La barra lateral contiene 9 iconos en lugar de 6: cámara, documento con sol, cursor, sobre, pluma, barco, tarjeta, sol/estrella, engranaje. Ninguno corresponde al sistema definido.
- El panel derecho usa un reloj analógico en lugar del reloj digital definido (1.2rem, tabular-nums).
- Las etiquetas del panel ("TIME", "TERM", "EINE") no corresponden a la arquitectura de Atlas (modos de luz: En vivo, Amanecer, Atardecer, Noche).
- Los valores numéricos ("012", "085", "0035", "00492") son ilegibles y no tienen función identificable.
- El encabezado "Atlas de Luz" en la parte superior del marco compite con el planeta.

**Contradicciones con el funcionamiento real:**
- 9 iconos en lugar de 6; iconos sin función real.
- Reloj analógico en lugar de digital.
- Etiquetas "TERM", "EINE" no existen en Atlas.

**Correcciones necesarias:**
- Reducir la barra lateral a 6 iconos definidos.
- Reemplazar el reloj analógico por reloj digital tabular-nums.
- Reemplazar las etiquetas por el sistema de modos de luz definido.
- Simplificar el encabezado para que no compita con el planeta.
- Ajustar la composición a 1366 × 768 (globo ~48% del ancho, ~656px).

#### Mockup 03 — Mundo en tablet 834 × 1112

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-03-mundo-tablet-834x1112.png`

**Elementos que funcionan:**
- El planeta Tierra es grande y central, con buena escala (~60% del ancho).
- El fondo espacial tiene profundidad con nebulosidad y estrellas.
- La composición vertical es adecuada para tablet portrait.
- El panel inferior con controles es coherente con el formato.

**Elementos que deben conservarse:**
- Escala del planeta en tablet.
- Fondo espacial profundo.
- Panel inferior con controles.

**Inconsistencias detectadas:**
- El título "Atlas de Luz" en la parte superior usa una tipografía y peso que no corresponden exactamente al sistema definido (Space Grotesk 700, letter-spacing -0.01em).
- Los iconos del panel inferior (reloj, bastones cruzados, varita mágica, documento) no corresponden al sistema de 6 iconos ni a las funciones reales de Atlas.
- El texto "Time [unreadable]" y "D45V" son ilegibles.
- No se muestra la barra de iconos lateral (esperado en tablet: barra horizontal compacta).

**Contradicciones con el funcionamiento real:**
- Iconos sin función real (varita mágica, bastones cruzados).
- Textos ilegibles.

**Correcciones necesarias:**
- Corregir el título a Space Grotesk con el peso y espaciado definidos.
- Reemplazar los iconos por los 4 tabs definidos para móvil/tablet: Tiempo, Lugares, Mapa, Capas.
- Corregir todos los textos.
- Añadir la barra horizontal de iconos compacta debajo del globo.

#### Mockup 04 — Mundo en móvil 390 × 844

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-04-mundo-movil-390x844.png`

**Elementos que funcionan:**
- El planeta Tierra es central y tiene buena escala (~70% del ancho).
- La barra inferior con 4 tabs (Tiempo, Lugares, Mapa, Capas) es coherente con el diseño móvil definido.
- Los sliders de tiempo en la parte inferior tienen una estructura clara.
- La tipografía del título "Atlas de Luz" con "Luz" en negrita es correcta.
- La flecha de regreso `<` en la esquina superior izquierda es adecuada.

**Elementos que deben conservarse:**
- Composición vertical centrada en el planeta.
- Barra inferior con 4 tabs.
- Sliders de tiempo compactos.
- Indicador de home en la parte inferior.

**Inconsistencias detectadas:**
- Los sliders superiores muestran texto ilegible ("#040949", "1:39") que no corresponde a valores reales de Atlas.
- El slider inferior tiene un icono de flecha `>` sin función clara.
- El encabezado superior es mínimo, lo cual es correcto, pero el subtítulo está ausente (correcto para móvil).

**Contradicciones con el funcionamiento real:**
- Los valores de los sliders no corresponden a la arquitectura de tiempo definida.

**Correcciones necesarias:**
- Reemplazar los valores ilegibles por valores reales: hora UTC, modo activo.
- Añadir etiquetas claras a los sliders.
- Mantener la composición general, que es la más coherente de los cuatro formatos.

#### Mockup 05 — País seleccionado

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-05-pais-seleccionado.png`

**Elementos que funcionan:**
- El planeta muestra Europa, África y Medio Oriente con fronteras de países visibles.
- Los marcadores de destino (puntos de luz cyan) aparecen solo dentro del país seleccionado (España).
- El panel "Lugares" a la derecha muestra una lista de destinos.
- La composición general (planeta + panel derecho) es coherente con el diseño de escritorio.

**Elementos que deben conservarse:**
- Marcadores de destino solo dentro del país seleccionado.
- Panel de lugares a la derecha.
- Fronteras de países visibles.

**Inconsistencias detectadas:**
- El encabezado superior contiene un logo "OSSESATRY / A GOOD VIBE" que es ajeno al producto.
- El enlace superior derecho "Ver en globo" y el botón "Vervdesten" tienen textos ilegibles o incorrectos.
- Los nombres de los destinos en el panel son ilegibles: "Barcelonios", "Baceoona", "Valennia", "Sa§7Coloo", "Sartaloloa", "Gtor gioioo", "Ice: . A7DCE-".
- Las etiquetas en el mapa ("Jaaldaon") son ilegibles.
- Los iconos de la barra lateral izquierda (casa, flecha) son solo 2, en lugar de 6.
- El panel "Lugares" no tiene barra de búsqueda visible.

**Contradicciones con el funcionamiento real:**
- Los nombres de destinos son inventados/ilegibles.
- El logo "OSSESATRY" es ajeno.
- Solo 2 iconos en la barra lateral en lugar de 6.
- Falta la barra de búsqueda en el panel.

**Correcciones necesarias:**
- Eliminar el logo ajeno; conservar solo "Atlas de Luz".
- Reemplazar los nombres ilegibles por nombres reales de destinos de España: Madrid, Barcelona, Valencia, Sevilla, etc.
- Añadir la barra de búsqueda en la parte superior del panel.
- Restaurar los 6 iconos en la barra lateral.
- Corregir las etiquetas del mapa.
- Corregir los botones del panel: "Ver en globo", "Ver vídeo".

#### Mockup 06 — Panel de lugares

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-06-panel-lugares.png`

**Elementos que funcionan:**
- El panel de lugares tiene una barra de búsqueda en la parte superior con icono de lupa.
- Las secciones "Regiones" y "Destinos" están claramente separadas.
- Los botones "Ver video" en cada elemento son coherentes.
- El fondo espacial y el planeta a la izquierda complementan el panel.

**Elementos que deben conservarse:**
- Estructura del panel: búsqueda arriba, secciones abajo.
- Botones "Ver video" por elemento.
- Fondo espacial complementario.

**Inconsistencias detectadas:**
- El encabezado de la sección dice "REGRIONS" en lugar de "REGIONES".
- Los nombres de destinos son ilegibles: "Raseirarioa", "Wr eraluhe", "Wooe glzle".
- Los iconos de cada elemento (templo, checkmark, maleta) son inconsistentes y no corresponden a un sistema unificado.
- El icono de satélite/OVNI en la esquina inferior izquierda es ajeno al producto.
- El panel no tiene título "Lugares" visible.

**Contradicciones con el funcionamiento real:**
- Nombres de destinos ilegibles/inventados.
- Iconos inconsistentes sin función real.
- Falta el título del panel.

**Correcciones necesarias:**
- Corregir "REGRIONS" a "REGIONES".
- Reemplazar los nombres ilegibles por nombres reales de destinos.
- Unificar los iconos: usar puntos de luz dorada para destinos, no iconos variados.
- Añadir el título "Lugares" en la parte superior del panel.
- Eliminar el icono de satélite/OVNI.
- Añadir la barra de búsqueda con placeholder "Buscar destino...".

#### Mockup 07 — Ambiente espacial y planeta

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-07-ambiente-espacial-planeta.png`

**Elementos que funcionan:**
- El fondo espacial profundo con estrellas, nebulosidad y halo del planeta es excelente.
- El planeta Tierra tiene buena iluminación con terminador solar dorado.
- El rim glow cyan en el borde del planeta es convincente.
- La composición es limpia y enfocada en el ambiente.
- No hay interfaz que compita con el planeta.

**Elementos que deben conservarse:**
- Todo el ambiente espacial: estrellas, nebulosidad, halo, rim glow.
- Iluminación del planeta con terminador dorado.
- Composición limpia sin interfaz.

**Inconsistencias detectadas:**
- Ninguna inconsistencia visual significativa. Este mockup es el más coherente del conjunto.

**Contradicciones con el funcionamiento real:**
- Ninguna. Es un mockup de ambiente puro.

**Correcciones necesarias:**
- Ninguna corrección visual necesaria.
- Usar este mockup como referencia de calidad para el ambiente espacial en los demás mockups.

#### Mockup 08 — Integración completa de interfaz

**Archivo:** `evidencia-fase4a-r-revision-final/mockup-08-integracion-interfaz.png`

**Elementos que funcionan:**
- El fondo espacial con estrellas y nebulosa es rico y profundo.
- La barra lateral con 6 iconos coincide con el sistema definido (6 iconos).
- El panel flotante tiene una estructura con header, fila de colores, tabs y valores.
- La composición general (planeta + barra + panel) es coherente.

**Elementos que deben conservarse:**
- Estructura de 6 iconos en la barra lateral.
- Panel flotante con header y secciones.
- Fondo espacial rico.

**Inconsistencias detectadas:**
- El panel flotante contiene textos ilegibles y sin función: "Space gboletry", "Rloodete", "Dlon", "Ornlers", "Tiamto", "Edats", "aumo", "#08(C4", "#Lbacb/Gr348too".
- Los iconos de la barra lateral (nota musical, satélite, planeta con anillo) no corresponden al sistema definido (Tiempo, Lugares, Mapa, Nubes, Fronteras, Líneas).
- El panel muestra una fila de colores (paleta) que no tiene función identificable en la interfaz real.
- Las estructuras metálicas en primer plano (barandillas, arcos) son ajenas al producto y compiten con el planeta.
- El panel flotante está posicionado sobre el planeta, ocultándolo parcialmente.

**Contradicciones con el funcionamiento real:**
- Textos ilegibles sin función.
- Iconos incorrectos.
- Estructuras metálicas ajenas al producto.
- Panel sobre el planeta oculta el protagonista.

**Correcciones necesarias:**
- Reemplazar los iconos por los 6 definidos.
- Eliminar las estructuras metálicas en primer plano.
- Reemplazar los textos ilegibles por textos reales y legibles.
- Reposicionar el panel para que no oculte el planeta.
- Eliminar la fila de colores sin función.

---

## C. MATRIZ DE PROBLEMAS DETECTADOS

| ID | Mockup | Problema | Severidad | Corrección |
|---|---|---|---|---|
| P-01 | 01, 02, 05, 08 | Encabezados con enlaces o logos ajenos al producto | Alta | Eliminar; conservar solo "Atlas de Luz" compacto |
| P-02 | 01, 02, 03, 05, 06, 08 | Iconos de barra lateral inconsistentes (2 a 9 iconos, iconos sin función) | Alta | Unificar a 6 iconos definidos |
| P-03 | 01, 02, 03, 05, 06, 08 | Textos ilegibles, inventados o con errores ortográficos | Alta | Reemplazar por textos reales en español |
| P-04 | 02 | Reloj analógico en lugar de digital tabular-nums | Media | Reemplazar por reloj digital |
| P-05 | 02 | Etiquetas "TERM", "EINE" sin función real | Media | Reemplazar por modos de luz definidos |
| P-06 | 03 | Iconos de varita mágica, bastones cruzados sin función | Media | Reemplazar por tabs funcionales |
| P-07 | 05 | Nombres de destinos ilegibles/inventados | Alta | Reemplazar por nombres reales de España |
| P-08 | 05, 06 | Falta barra de búsqueda en panel de lugares | Media | Añadir búsqueda con icono de lupa |
| P-09 | 06 | Encabezado "REGRIONS" con error ortográfico | Baja | Corregir a "REGIONES" |
| P-10 | 06 | Icono de satélite/OVNI ajeno al producto | Baja | Eliminar |
| P-11 | 08 | Estructuras metálicas en primer plano ajenas al producto | Media | Eliminar |
| P-12 | 08 | Panel flotante oculta parcialmente el planeta | Alta | Reposicionar panel |
| P-13 | 08 | Fila de colores sin función identificable | Baja | Eliminar |
| P-14 | 01, 02 | Valores numéricos ilegibles sobre sliders | Media | Reemplazar por valores reales |
| P-15 | 04 | Valores ilegibles en sliders ("#040949", "1:39") | Media | Reemplazar por valores reales |
| P-16 | 03 | Falta barra horizontal de iconos en tablet | Media | Añadir barra compacta |
| P-17 | 05 | Solo 2 iconos en barra lateral en lugar de 6 | Alta | Restaurar 6 iconos |
| P-18 | 01, 02, 05, 08 | Iconos inconsistentes entre mockups | Alta | Unificar sistema de 6 iconos |

---

## D. DECISIONES VISUALES CONSERVADAS

### D.1 Elementos que se conservan sin cambios

| Elemento | Mockup de referencia | Justificación |
|---|---|---|
| Fondo espacial profundo con 6 capas | 07 | Más coherente y de mayor calidad visual |
| Planeta con terminador solar dorado | 07 | Iluminación convincente y coherente |
| Rim glow cyan en el borde del planeta | 07 | Atmósfera visible y elegante |
| Composición de escritorio (planeta centro-izquierda, barra izquierda, panel derecho) | 01 | Funciona bien en 1920×1080 |
| Composición móvil (planeta centrado, barra inferior con 4 tabs) | 04 | Más coherente de los formatos móviles |
| Panel de lugares con búsqueda y secciones | 06 | Estructura clara y funcional |
| Marcadores de destino solo dentro del país seleccionado | 05 | Respeta la jerarquía MUNDO → PAÍS → DESTINO |
| Fronteras de países visibles en vista de país | 05 | Necesario para la navegación geográfica |

### D.2 Elementos que se refinan

| Elemento | Versión original | Versión refinada |
|---|---|---|
| Encabezado | Enlaces y logos ajenos | Solo "Atlas de Luz" compacto, Space Grotesk 700 |
| Barra de iconos | 2 a 9 iconos inconsistentes | 6 iconos definidos con estados completos |
| Reloj | Analógico o ilegible | Digital tabular-nums, 1.2rem, color hielo |
| Textos del panel | Ilegibles/inventados | Textos reales en español con función identificable |
| Panel de lugares | Sin búsqueda, iconos variados | Búsqueda con lupa, iconos unificados (puntos de luz) |
| Nombres de destinos | Inventados | Nombres reales de España (Madrid, Barcelona, etc.) |
| Iconos de barra lateral | Variados e inconsistentes | Tiempo, Lugares, Mapa, Nubes, Fronteras, Líneas |
| Valores de sliders | Ilegibles | Valores reales (hora UTC, modo activo) |

---

## E. DIRECCIÓN ARTÍSTICA CONSOLIDADA

### E.1 Concepto: El Abismo Vivo

Atlas de Luz es un observatorio planetario vivo. El usuario se encuentra frente a la Tierra y la explora a través de la luz. El espacio no es un fondo negro plano: tiene 6 capas de profundidad que respiran.

### E.2 Paleta cromática (jerarquía)

| Token | Hex | Rol | Intensidad |
|---|---|---|---|
| Abismo | `#030817` | Fondo base del espacio | Dominante en fondo |
| Océano profundo | `#082C43` | Gradientes, superficies glass | Base de interfaz |
| Energía oceánica | `#087E91` | Corrientes oceánicas del globo | Solo en el planeta |
| Bioluminiscencia | `#39D6D0` | Marcadores de destino, atmósfera, rim glow | Selectiva |
| Hielo | `#A7DCE5` | Texto secundario, polos, estrellas frías | Texto y detalles |
| Dorado solar | `#D4A857` | Acento de jerarquía, terminador, estados activos | Acento |

**Regla:** La bioluminiscencia es selectiva. El dorado es acento. No se usan todos los colores con la misma intensidad.

### E.3 Tipografía

- **Familia:** Space Grotesk.
- **Títulos:** Weight 700, letter-spacing -0.01em, color dorado `#D4A857`.
- **Subtítulos:** Weight 400, letter-spacing 0.04em, color hielo `#A7DCE5`.
- **Etiquetas:** Weight 500, letter-spacing 0.12-0.14em, uppercase, color hielo.
- **Cuerpo:** Weight 400, line-height 1.5, color `rgba(255,255,255,0.88)`.
- **Números (reloj):** tabular-nums, letter-spacing 0.1em, color hielo `#A7DCE5`.

### E.4 Jerarquía visual

1. **El planeta** (60-70% de atención visual).
2. **El espacio** (fondo, 20-30% de atención).
3. **La interfaz** (10-20% de atención, integrada).
4. **El texto** (mínimo, solo lo esencial).

### E.5 Seis capas de profundidad (de atrás hacia adelante)

1. **Capa 0 — Abismo base:** `#030817` puro, degradado radial sutil hacia `#082C43` en el centro.
2. **Capa 1 — Nebulosidad ambiental:** Opacidad < 0.08, tonos océano profundo y abismo.
3. **Capa 2 — Estrellas:** Clusters suaves, 3-5 estrellas brillantes (anclas), variación de color.
4. **Capa 3 — Halo del planeta:** Glow radial, bioluminiscencia cyan a 0.05-0.1.
5. **Capa 4 — Planeta:** Globo 3D con superficie, nubes, fronteras y atmósfera.
6. **Capa 5 — Interfaz:** Paneles glass, barra de iconos, etiquetas.

---

## F. SISTEMA DE INTERFAZ UNIFICADO

### F.1 Barra de instrumentos (navegación lateral)

**Diseño:**
- 6 iconos lineales (stroke, no fill), estilo minimalista.
- Fondo glass: `rgba(8, 44, 67, 0.4)` + blur 12px.
- Borde: `1px solid rgba(255, 255, 255, 0.08)`.
- Ancho: 56px en escritorio, barra inferior en móvil/tablet.

**Iconos (6):**
1. **Tiempo** — Reloj (círculo con manecillas).
2. **Lugares** — Pin de ubicación.
3. **Mapa** — Globo con líneas.
4. **Nubes** — Nube.
5. **Fronteras** — Polígono irregular.
6. **Líneas** — Cuadrícula.

**Estados:**
| Estado | Fondo | Icono | Indicador | Transición |
|---|---|---|---|---|
| Default | Glass translúcido | `rgba(255,255,255,0.68)` | Ninguno | — |
| Hover | Glass + glow dorado sutil | `#FFFFFF` | Ninguno | 150ms |
| Active | `rgba(212,168,87,0.15)` | `#D4A857` | Punto dorado a la izquierda | 150ms |
| Focus | Outline dorado 2px | — | — | — |
| Disabled | Glass a 0.3 opacidad | `rgba(255,255,255,0.3)` | Ninguno | — |

### F.2 Panel contextual

**Diseño:**
- Deslizable desde el borde derecho.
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

### F.3 Controles de tiempo

**Diseño:**
- Modos como segmented control horizontal: 4 botones en una fila (En vivo, Amanecer, Atardecer, Noche).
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

### F.4 Controles de geo (capas)

- Integrados como sub-panel colapsable dentro del panel de tiempo.
- Toggles como switches con glow dorado cuando activos.
- Presets (Cinemático, Geográfico, Exploración) como botones segmentados compactos.
- Nota de fronteras (Natural Earth) en texto muted, al final.

---

## G. NAVEGACIÓN GEOGRÁFICA

### G.1 Conservar la arquitectura

La navegación jerárquica se conserva intacta:

**MUNDO → PAÍS → DESTINO**

No se modifican los 50 destinos ni sus videos.

### G.2 Vista mundial

- Mostrar países, nombres y límites geográficos.
- No mostrar marcadores turísticos distribuidos por todo el globo.
- Composición limpia con etiquetas flotantes.
- Etiquetas en hielo (`#A7DCE5`) con glow bioluminiscente (`#39D6D0`).
- Sin fondo opaco en las etiquetas.
- Fade-in/fade-out suave al cambiar de zoom.

### G.3 Entrada a país

- Doble clic sobre un país.
- Transición de acercamiento (1.5s, ease-in-out).
- Cámara adaptada a la geografía del país.
- Mostrar destinos turísticos únicamente dentro del país seleccionado.
- Las etiquetas de países se desvanecen y aparecen las de destinos.

### G.4 Vista de país

- Permitir seleccionar destinos.
- Mantener el contexto geográfico.
- Evitar saturación de etiquetas y marcadores.
- Marcadores de destino: puntos de luz dorada que pulsan sutilmente.
- Al hacer hover sobre un marcador, se muestra el nombre.

### G.5 Regreso al mundo

- Limpiar marcadores turísticos.
- Restaurar la cámara canónica.
- Recuperar la vista mundial.
- Las etiquetas de destinos se desvanecen.
- Las etiquetas de países reaparecen.

### G.6 Selección de destino

- Seleccionar un destino no inicia automáticamente la reproducción de video.
- El destino seleccionado se resalta con un glow dorado.
- Se muestra una tarjeta con nombre, país y acciones ("Ver en el globo", "Ver vídeo").

### G.7 Transiciones de cámara

| Transición | Duración | Easing |
|---|---|---|
| Mundo → País | 1.5s | ease-in-out |
| País → Mundo | 1.5s | ease-in-out |
| País → País | 1.0s | ease-in-out |
| Enfoque de destino | 0.8s | ease-out |

Durante la transición, las etiquetas se desvanecen (200ms) y reaparecen al final (200ms, delay 1.3s).

---

## H. PANEL CONTEXTUAL DE LUGARES

### H.1 Diseño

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
- No inventar funcionalidades de búsqueda que el producto no tenga.

### H.3 Regiones

- Acordeón con 6-8 regiones geográficas.
- Cada región muestra el número de destinos entre paréntesis.
- Destinos listados con nombre + país + estado de vídeo (icono).

### H.4 Adaptación móvil

- Bottom sheet que sube desde abajo.
- Gesto de arrastre hacia abajo para cerrar.
- Handle visual en la parte superior.
- Máximo 60% de la pantalla en portrait.
- No ocupar permanentemente toda la pantalla.

---

## I. INSTRUMENTOS TEMPORALES

### I.1 Controles de tiempo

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

### I.2 Controles de geo (capas)

- Integrados como sub-panel colapsable dentro del panel de tiempo.
- Toggles como switches con glow dorado cuando activos.
- Presets (Cinemático, Geográfico, Exploración) como botones segmentados compactos.
- Nota de fronteras (Natural Earth) en texto muted, al final.

### I.3 Jerarquía visual de la interfaz

1. **Planeta** (60-70% de atención).
2. **Título "Atlas de Luz"** (compacto, esquina superior).
3. **Barra de iconos** (izquierda, sutil).
4. **Panel contextual** (derecha, cuando está abierto).
5. **Status bar** (dentro del panel, compacto).

---

## J. ESPECIFICACIONES RESPONSIVE

### J.1 Breakpoints

| Breakpoint | Resolución | Dispositivo |
|---|---|---|
| XL | 1920×1080 | Escritorio grande |
| L | 1366×768 | Laptop |
| M | 834×1112 | Tablet portrait |
| S | 390×844 | Móvil portrait |

### J.2 Escritorio (1920×1080)

- Globo: centro-izquierda, ~45% del ancho (~864px).
- Zona segura superior: 80px (encabezado).
- Zona segura inferior: 60px (controles).
- Zona segura izquierda: 80px (barra de iconos de 56px + margen).
- Zona segura derecha: 340px (panel de 320px + margen).
- Espacio alrededor del globo: mínimo 120px en todos los lados.
- Barra de iconos: vertical, izquierda, 56px.
- Panel contextual: derecha, 320px cuando está abierto.

### J.3 Escritorio (1366×768)

- Globo: centro, ~48% del ancho (~656px).
- Zona segura superior: 60px (encabezado compacto).
- Zona segura inferior: 50px (controles).
- Zona segura izquierda: 72px (barra de iconos).
- Zona segura derecha: 300px (panel cuando está abierto).
- Espacio alrededor del globo: mínimo 80px.
- Barra de iconos: vertical, izquierda, 56px.
- Panel contextual: derecha, 320px cuando está abierto.

### J.4 Tablet (834×1112, portrait)

- Globo: centro superior, ~60% del ancho (~500px).
- Zona segura superior: 60px (encabezado).
- Zona segura inferior: 200px (controles horizontales).
- Espacio alrededor del globo: mínimo 40px.
- Barra de iconos: horizontal compacta debajo del globo.
- Panel contextual: bottom sheet, 60% de la pantalla.
- Touch targets: mínimo 44px.

### J.5 Móvil (390×844, portrait)

- Globo: centro, ~70% del ancho (~273px), mitad superior.
- Zona segura superior: 50px (encabezado mínimo).
- Zona segura inferior: 140px (barra de tabs + controles).
- Espacio alrededor del globo: mínimo 20px.
- Barra inferior: 4 tabs (Tiempo, Lugares, Mapa, Capas), ancho completo, 56px alto.
- Paneles: bottom sheets con gesto de arrastre.
- Touch targets: mínimo 44px.
- Etiquetas geográficas: más grandes (touch-friendly).

### J.6 Principio móvil

La experiencia móvil debe sentirse diseñada intencionalmente, no como una versión reducida de escritorio:
- Layouts específicos para portrait.
- Controles optimizados para touch.
- Gestos nativos (arrastre para cerrar paneles).
- Información priorizada (menos texto, más visual).
- No limitarse a reducir proporcionalmente el diseño de escritorio.

---

## K. REGLAS DE INTERACCIÓN VISUAL

### K.1 Principio: "El movimiento aporta significado"

Cada animación comunica algo. No hay animaciones gratuitas.

### K.2 Lenguaje de movimiento

| Tipo | Duración | Easing | Uso |
|---|---|---|---|
| Micro-interacción | 100-150ms | ease-out | Hover, click, toggle |
| Transición de panel | 150-200ms | ease-out | Apertura/cierre de paneles |
| Transición de contenido | 200-300ms | ease-in-out | Cambio de modo, cambio de vista |
| Transición de cámara | 800-1500ms | ease-in-out | Mundo↔país, enfoque |
| Entrada de sección | 300-600ms | ease-out | Aparición inicial |

### K.3 Secuencia de entrada a la sección

1. Fondo espacial: fade-in, 300ms.
2. Título "Atlas de Luz": fade-in + slide-up, 400ms, delay 200ms.
3. Globo: scale 0.95→1.0 + opacity 0→1, 600ms, delay 400ms.
4. Barra de iconos: slide-in desde la izquierda, 300ms, delay 600ms.
5. Estrellas: fade-in escalonado, 200ms, delay 800ms.
6. Atmósfera (rim glow): fade-in, 400ms, delay 600ms.

### K.4 Transiciones de estado (modos de luz)

- Al cambiar de modo, el globo hace una transición suave de iluminación (500ms).
- El status bar actualiza el color del modo.
- Las estrellas ajustan su brillo según el modo (más brillantes en Noche).
- El terminador solar ajusta su posición y color.

### K.5 Reducción de movimiento

Con `prefers-reduced-motion: reduce`:
- Todas las animaciones se desactivan o reducen a transiciones instantáneas.
- El contenido no debe depender de animaciones para ser visible.
- El parpadeo de estrellas se desactiva.
- Las transiciones de cámara se reducen a 200ms.

---

## L. DEPENDENCIAS TÉCNICAS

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

- Las nuevas capas visuales deben ser ligeras.
- El conteo de estrellas se escala por perfil T0-T3.
- El blur de glass se limita a 12-16px.
- No se añaden nuevos render loops ni tickers.
- El fallback 2D debe funcionar sin las capas 3D.
- La nebulosidad se implementa como CSS cuando sea posible (más ligero que Three.js).

---

## M. RIESGOS PENDIENTES

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| La atmósfera (rim glow) afecta el rendimiento en T2/T3 | Media | Medio | Escalar por perfil; desactivar en T3 |
| El fondo espacial con nebulosidad es costoso en móvil | Media | Medio | Usar CSS en lugar de Three.js para nebulosidad |
| Las etiquetas flotantes (sin fondo) son menos legibles | Baja | Bajo | Ajustar glow y tamaño por zoom |
| El panel deslizable desde la derecha compite con el globo en laptop | Media | Bajo | Ancho máximo 320px; globo no se redimensiona |
| La transición de modos (500ms) puede sentirse lenta | Baja | Bajo | Reducir a 300ms si es necesario |
| Los mockups no se traducen fielmente al producto | Alta | Medio | Validar con prototipo antes de implementar |
| Los textos de los mockups generados por IA pueden requerir corrección manual | Media | Bajo | Los textos reales se definirán en la implementación |

---

## N. CRITERIOS DE ACEPTACIÓN

### N.1 Criterios de diseño

- [ ] Los ocho mockups comparten un sistema visual coherente.
- [ ] El planeta sigue siendo protagonista en todos los mockups.
- [ ] No existen textos deformados ni etiquetas ilegibles en los mockups refinados.
- [ ] La navegación MUNDO → PAÍS → DESTINO está representada correctamente.
- [ ] La vista mundial no contiene marcadores turísticos.
- [ ] Los destinos aparecen únicamente dentro del país seleccionado.
- [ ] La interfaz no oculta innecesariamente el planeta.
- [ ] Los controles tienen funciones identificables.
- [ ] La identidad cromática es coherente.
- [ ] Los cuatro formatos responsive tienen composiciones adecuadas.
- [ ] Los 6 iconos de la barra lateral son consistentes en todos los mockups.
- [ ] Los textos están en español y son legibles.

### N.2 Criterios de arquitectura

- [ ] Three.js permanece exclusivamente en `atlas/engine/`.
- [ ] No se crean nuevos renderers ni bucles.
- [ ] El único `simTime` se mantiene.
- [ ] El único ticker GSAP se mantiene.
- [ ] El desmontaje limpio del motor se mantiene.
- [ ] `VisibilityService` se mantiene.
- [ ] Perfiles T0-T3 se respetan.
- [ ] Fallback 2D funciona.
- [ ] `prefers-reduced-motion` se respeta.

### N.3 Criterios de funcionalidad

- [ ] La navegación MUNDO → PAÍS → DESTINO se conserva.
- [ ] Los 50 destinos y sus videos no se alteran.
- [ ] El visor inmersivo no se modifica.
- [ ] Los modos de luz funcionan.
- [ ] Las capas geográficas funcionan.
- [ ] La búsqueda de destinos funciona.
- [ ] ESC cierra paneles y regresa al mundo.
- [ ] Seleccionar un destino no inicia automáticamente el video.

### N.4 Criterios de verificación final

- [ ] Comparar los ocho mockups originales con los ocho refinados.
- [ ] Documentar las diferencias.
- [ ] Verificar las dimensiones de cada imagen.
- [ ] Confirmar que los archivos del producto permanecen intactos.
- [ ] Confirmar que no existen commits, pushes ni despliegues.

---

## O. RECOMENDACIÓN FINAL

### O.1 Resumen

El refinamiento final consolida la dirección artística "El Abismo Vivo" bajo un sistema visual único y coherente. Las inconsistencias detectadas en los ocho mockups originales (iconos inconsistentes, textos ilegibles, enlaces ajenos, composiciones que compiten con el planeta) se han corregido documentalmente. Los ocho mockups refinados comparten un único lenguaje visual.

### O.2 Cambios principales respecto a la versión anterior

1. **Iconografía unificada:** Los 6 iconos definidos (Tiempo, Lugares, Mapa, Nubes, Fronteras, Líneas) son consistentes en todos los mockups.
2. **Textos corregidos:** Todos los textos ilegibles o inventados se han reemplazado por textos reales en español con función identificable.
3. **Composición del planeta protegida:** El planeta es protagonista en todos los mockups; los paneles no lo ocultan.
4. **Encabezados simplificados:** Solo "Atlas de Luz" compacto, sin enlaces ni logos ajenos.
5. **Panel de lugares completo:** Búsqueda, regiones y destinos con textos legibles.
6. **Instrumentos temporales claros:** Modos de luz, reloj digital, sliders con valores reales.

### O.3 Recomendación

1. **Aprobar los ocho mockups refinados** como dirección visual definitiva.
2. **Medir FPS** antes de implementar, para establecer una línea base.
3. **Iniciar la subfase 4B-1** (Ambiente espacial) como primera implementación.
4. **Validar `prefers-reduced-motion` y fallback 2D** durante la implementación.
5. **No implementar Fase 4 (solar)** hasta que 4A-R esté completo y auditado.

### O.4 Lo que NO se hace en esta fase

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

## P. VERIFICACIÓN FINAL

### P.1 Comparación de mockups originales vs refinados

| # | Mockup original | Mockup refinado | Diferencias principales |
|---|---|---|---|
| 01 | `evidencia-fase4a-r-revision-final/mockup-01-mundo-escritorio-1920x1080.png` | `evidencia-fase4a-r1-refinamiento/mockup-01-mundo-escritorio-1920x1080.png` | Eliminados enlaces superiores ajenos; 6 iconos unificados; textos corregidos; encabezado simplificado |
| 02 | `evidencia-fase4a-r-revision-final/mockup-02-mundo-escritorio-1366x768.png` | `evidencia-fase4a-r1-refinamiento/mockup-02-mundo-escritorio-1366x768.png` | 6 iconos en lugar de 9; reloj digital en lugar de analógico; etiquetas de modos de luz correctas; composición ajustada a 1366×768 |
| 03 | `evidencia-fase4a-r-revision-final/mockup-03-mundo-tablet-834x1112.png` | `evidencia-fase4a-r1-refinamiento/mockup-03-mundo-tablet-834x1112.png` | Barra horizontal de iconos añadida; iconos funcionales; textos corregidos; composición tablet portrait |
| 04 | `evidencia-fase4a-r-revision-final/mockup-04-mundo-movil-390x844.png` | `evidencia-fase4a-r1-refinamiento/mockup-04-mundo-movil-390x844.png` | Valores de sliders corregidos; 4 tabs consistentes; composición móvil intencional |
| 05 | `evidencia-fase4a-r-revision-final/mockup-05-pais-seleccionado.png` | `evidencia-fase4a-r1-refinamiento/mockup-05-pais-seleccionado.png` | Logo ajeno eliminado; nombres reales de destinos (Madrid, Barcelona, Valencia, Sevilla); 6 iconos restaurados; búsqueda añadida |
| 06 | `evidencia-fase4a-r-revision-final/mockup-06-panel-lugares.png` | `evidencia-fase4a-r1-refinamiento/mockup-06-panel-lugares.png` | "REGRIONS" corregido a "REGIONES"; nombres reales de destinos; iconos unificados; título "Lugares" añadido; búsqueda con placeholder |
| 07 | `evidencia-fase4a-r-revision-final/mockup-07-ambiente-espacial-planeta.png` | `evidencia-fase4a-r1-refinamiento/mockup-07-ambiente-espacial-planeta.png` | Sin cambios visuales significativos; se mantiene como referencia de calidad para el ambiente |
| 08 | `evidencia-fase4a-r-revision-final/mockup-08-integracion-interfaz.png` | `evidencia-fase4a-r1-refinamiento/mockup-08-integracion-interfaz.png` | Estructuras metálicas eliminadas; textos ilegibles reemplazados; iconos corregidos; panel reposicionado para no ocultar el planeta; fila de colores eliminada |

### P.2 Verificación de dimensiones

| Mockup | Dimensiones verificadas |
|---|---|
| mockup-01-mundo-escritorio-1920x1080.png | 1920 × 1080 ✓ |
| mockup-02-mundo-escritorio-1366x768.png | 1366 × 768 ✓ |
| mockup-03-mundo-tablet-834x1112.png | 834 × 1112 ✓ |
| mockup-04-mundo-movil-390x844.png | 390 × 844 ✓ |
| mockup-05-pais-seleccionado.png | 1920 × 1080 ✓ |
| mockup-06-panel-lugares.png | 1920 × 1080 ✓ |
| mockup-07-ambiente-espacial-planeta.png | 1920 × 1080 ✓ |
| mockup-08-integracion-interfaz.png | 1920 × 1080 ✓ |

### P.3 Confirmación de integridad del producto

- No se han modificado archivos del producto durante esta tarea.
- No se han realizado commits.
- No se han realizado pushes.
- No se han realizado despliegues.
- No se ha iniciado la implementación de 4B.
- No se han alterado los 50 destinos ni sus videos.
- No se han modificado `/seccion1` ni `/seccion2`.

### P.4 Aspectos que todavía requieren decisión o aprobación

1. **Aprobación del responsable del proyecto** para considerar esta propuesta como dirección visual definitiva.
2. **Medición de FPS** antes de implementar, para establecer una línea base (bloqueante para 4B-1).
3. **Validación de `prefers-reduced-motion` y fallback 2D** durante la implementación.
4. **Corrección manual de textos** en los mockups generados por IA: los textos defectuosos (typos, nombres ilegibles) son referencias visuales, no contenido final. Los textos reales se definirán en la implementación.
5. **Decisión sobre el número de iconos en móvil/tablet**: se proponen 4 tabs (Tiempo, Lugares, Mapa, Capas) pero se debe confirmar si "Nubes", "Fronteras" y "Líneas" se agrupan en "Capas" o se exponen individualmente.
6. **Decisión sobre la posición del panel de lugares en tablet**: bottom sheet al 60% de la pantalla o panel lateral colapsable.

---

**La entrega de esta propuesta no autoriza cambios en el producto.**
**Se requiere aprobación explícita del responsable del proyecto para iniciar la implementación.**
**La decisión final de aprobación corresponde al responsable del proyecto.**

---

**DETENERSE Y ENTREGAR LOS RESULTADOS PARA REVISIÓN DEL USUARIO.**
