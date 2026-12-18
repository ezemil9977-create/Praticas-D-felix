# Atlas de Luz — Fase 1: Claridad, navegación y jerarquía visual

Informe de la Fase 1 ejecutada localmente. No se ha hecho commit, push ni
despliegue, y no se ha pasado a la Fase 2.

## 1. Diagnóstico inicial

| Área | Estado previo |
|---|---|
| Etiquetas | El sistema por cajas ya evitaba solapes entre etiquetas, respetaba cara visible, zoom por perfil T0–T3 y estabilidad. **No evitaba las ventanas circulares de vídeo**: una etiqueta podía quedar sobre un círculo. |
| Selección | Elegir un destino de la lista giraba la cámara y abría directamente el vídeo; no existía «seleccionar sin entrar». |
| Búsqueda | No existía. Encontrar un destino exigía abrir el panel de regiones y recorrer la lista. |
| Controles | Tres bloques apilados (tiempo, regiones, geográfico) sin jerarquía explícita; varios botones por debajo de 44 px táctiles. |
| Ventanas | Máximo 2 decodificadores (correcto), separación mínima ya aplicada; el destino seleccionado no tenía prioridad visual propia. |

## 2. Archivos modificados / creados

**Creados**

- `src/app/pages/seccion3/atlas/data/busqueda.ts` — búsqueda pura sobre el catálogo oficial (índice normalizado precomputado una vez; sin estructura duplicada del catálogo).
- `src/app/pages/seccion3/atlas/data/busqueda.spec.ts` — 8 pruebas de búsqueda.
- `evidencia-fase-1-claridad/` — capturas, script CDP y resultado JSON.

**Modificados**

- `src/app/pages/seccion3/atlas/engine/geo-labels.ts` — `obstacleBoxes`/`obstaclePaddingPx` en la colocación; marca `selected` en la etiqueta priorizada.
- `src/app/pages/seccion3/atlas/engine/geo-labels.spec.ts` — prueba de obstáculo (ventana).
- `src/app/pages/seccion3/atlas/engine/geo-label-dom.ts` — estilo de etiqueta seleccionada y marcador DOM de destino reutilizable.
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts` — selección de destino (`selectDestination`/`clearDestinationSelection`/`claimSelection`), marcador sincronizado con la cámara, prioridad del destino seleccionado en ventanas, obstáculos de ventanas a las etiquetas, limpieza de selección al clicar lejos en el globo, y orden de fotograma ventanas→etiquetas.
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts` — `focusedId` con borde diferenciado sin decodificadores nuevos; `visiblePlacements()` devuelve la posición realmente pintada (ya recortada al escenario).
- `src/app/pages/seccion3/atlas/bridge/atlas-events.ts` y `atlas-bridge.service.ts` — eventos `destination-selected`/`destination-cleared` y métodos `selectDestination`/`clearDestinationSelection`/`destinationDiagnostics` (con `pendingDestinoId` si el motor aún no cargó).
- `src/app/pages/seccion3/atlas/atlas-globe.ts` — shell: deck de pestañas Tiempo/Lugares/Mapa sin duplicar controles, buscador accesible con teclado, tarjeta de destino seleccionado separada del deck, cableado de eventos del motor, áreas táctiles a 44 px.
- `src/styles.scss` — estilos del deck, buscador y tarjeta (global por el presupuesto `anyComponentStyle`, como el resto de la shell).
- `src/app/pages/seccion3/atlas/atlas-globe.spec.ts` — 6 pruebas nuevas de Fase 1.

## 3. Mejoras implementadas

### 3.1 Etiquetas (Mejora 1)

- Las ventanas circulares visibles son **obstáculos** para la colocación de etiquetas: la etiqueta se desplaza según la escalera existente o se omite; las ventanas nunca se mueven por esto.
- La etiqueta del país del destino seleccionado se marca como priorizada (estilo naranja) sin apagar las demás.
- Se conserva lo que ya cumplía la spec: nombres de países siempre presentes cuando están en campo visible y la escala lo permite (regla «Siempre activos», también en T3), densidad por zoom/perfil (T0 26, T1 20, T2 12, T3 8 países), desplazamiento máximo acotado (96×68 px) para no perder la relación con el territorio, y estabilidad anti-parpadeo entre fotogramas.
- Corrección de orden en el bucle único: las ventanas se colocan **antes** de recalcular etiquetas en el mismo fotograma, para que el obstáculo sea el círculo real del fotograma actual (medido: 5 etiquetas sobre ventanas antes de la corrección, 0 después).

### 3.2 Selección de destino (Mejora 2)

- Nueva acción de selección **sin abrir el vídeo**: botón «Ver en el globo» y resultados del buscador seleccionan; «Ver vídeo» entra en el visor.
- Marcador DOM reutilizable (anillo de 34 px) anclado a la posición real del destino, sincronizado con la cámara en el bucle único; se oculta cuando el destino sale de la cara visible.
- Tarjeta «Destino seleccionado» con nombre y país y acciones Ver en el globo / Ver vídeo / Quitar selección, visible con cualquier pestaña activa.
- Clicar el globo lejos (>44 px) de la proyección del destino limpia la selección; ningún clic de selección abre el vídeo por sí solo.
- Sin descripciones inventadas: solo nombre y país del catálogo.

### 3.3 Búsqueda (Mejora 3)

- `buscarDestinos(query)`: parcial, sin distinción de mayúsculas ni tildes (normalización NFD sin marcas diacríticas), por nombre y país; orden exacto > prefijo > incluye, conservando el orden del catálogo; límite por defecto 50.
- Índice normalizado precomputado una vez a nivel de módulo: las pulsaciones no recalculan el catálogo ni crean estructuras duplicadas; la búsqueda trabaja sobre el catálogo oficial (`DESTINOS`) como única fuente.
- Interfaz: resultados en vivo con nombre + país, navegación ↑/↓/Enter/Escape, `role=listbox`/`option` con `aria-activedescendant`, botón «Limpiar» que devuelve el foco al input, y estado vacío «Sin resultados para «…». Prueba con otro nombre o país.».

### 3.4 Controles y jerarquía (Mejora 4)

- Un único deck con tres pestañas **Tiempo / Lugares / Mapa**; cada control vive en un único sitio (sin duplicar): temporizador y modos en Tiempo, búsqueda y regiones en Lugares, interruptores geográficos en Mapa.
- Estados diferenciados no solo por color: la pestaña activa cambia fondo y negrita; los interruptores geográficos son `role=switch` con `aria-checked`; la opción de búsqueda activa lleva borde interior.
- Áreas táctiles mínimas de 44 px en pestañas, buscador, tarjeta y botones de regiones.
- Tarjeta del destino seleccionado fuera del deck, para que la selección se entienda sea cual sea la pestaña abierta.

### 3.5 Ventanas circulares (Mejora 5)

- El destino seleccionado/focado tiene prioridad 0 y borde naranja diferenciado si tiene ventana, **sin crear decodificadores nuevos**: se respeta el máximo de 2 (y 1 en T3).
- `visiblePlacements()` devuelve el centro ya recortado al escenario y el tamaño pintado, de modo que el obstáculo para etiquetas coincide con el círculo DOM real.
- La correspondencia ventana↔destino no cambia: cada ventana sigue anclada a su coordenada real.

## 4. Decisiones visuales y técnicas

- **Selección en el motor, no solo en la shell**: el marcador debe seguir a la cámara; se reutiliza el bucle único existente (sin ticker ni renderer nuevo) y la comunicación sigue pasando por `AtlasBridgeService`.
- **Estilos en `src/styles.scss`**: el presupuesto `anyComponentStyle` (8 kB) del componente ya estaba excedido por la shell (avisos preexistentes); los estilos nuevos siguen el patrón ya usado por `.regionspanel`/`.immersive`.
- **Deck sin duplicar**: una sola instancia de cada control; las pestañas solo muestran/ocultan bloques existentes.
- **Obstáculos de ventanas**: se prefieren desplazar/omitir etiquetas antes que mover ventanas, porque la ventana mantiene la relación con su destino real.

## 5. Pruebas ejecutadas y resultados

| Prueba | Resultado |
|---|---|
| Suite completa (`npx ng test --watch=false`) | **202/202** (187 previos + 8 búsqueda + 6 shell Fase 1 + 1 obstáculo de etiquetas). |
| Búsqueda: exacto, parcial, por país, mayúsculas/tildes, vacío, consulta vacía, límite | Cubierta por `busqueda.spec.ts` (8 casos) y por la prueba de navegador. |
| Selección sin abrir el vídeo + navegación suave | `seleccion-sidney` / `busqueda-por-pais` en `resultado-fase1.json`: `immersive: false`, tarjeta y marcador presentes. |
| Etiquetas sin solapes ni sobre ventanas | 29 etiquetas, 0 solapes etiqueta/etiqueta, **0 sobre ventanas** (antes de la corrección de orden: 5). |
| Teclado (↑/↓/Enter/Escape, foco al limpiar) | Verificado en navegador con eventos reales de teclado y por tests de shell. |
| Movimiento reducido | Emulación `prefers-reduced-motion: reduce`: página funcional, sin excepciones. |
| Resoluciones 1920×1080, 1366×768, tableta 834×1112, móvil 390×844 | Capturas `00/08/09/10` + `11`; sonda DOM a 834 px: `scrollWidth == innerWidth`, ningún elemento fuera del viewport. |
| Perfiles T0–T3 | Densidad de etiquetas por perfil conservada (cuotas existentes); verificación visual realizada en el perfil por defecto del navegador emulado. Los perfiles T2/T3 no se forzaron en navegador (ver Limitaciones). |
| Portal de entrada/regreso e iluminación ambiental | Regresión en navegador: `inmersion-desde-tarjeta` abre el visor desde la tarjeta, vídeo 1280×720 reproduciendo, cierre correcto (`inmersion-cerrada`). |
| Vídeos correctos | Las ventanas siguen usando `mediaFor(destinoId).loopUrl`; 50 destinos con botón de vídeo (conteo previo sin regresión). |
| Build desarrollo | `npx ng build` → exit 0 (solo avisos preexistentes de presupuesto/CommonJS). |
| Build producción | `npx ng build --configuration production` → exit 0 (mismos avisos preexistentes). |

## 6. Comparación antes / después

- **Antes**: sin buscador; seleccionar un destino abría el vídeo directamente; las etiquetas podían quedar sobre los círculos de vídeo (5 casos medidos en la misma vista).
- **Después**: buscador por nombre/país con teclado; selección diferenciada de la entrada al vídeo con marcador y tarjeta; 0 etiquetas sobre ventanas y 0 solapes entre etiquetas; controles agrupados en Tiempo/Lugares/Mapa con áreas táctiles de 44 px.
- Evidencia visual: `capturas/anterior-globo-nocturna.png` (antes) frente a `capturas/00-globo-1920.png` (después).

## 7. Rendimiento por perfil

- Sin renderer, ticker ni bucle nuevos; la selección y los obstáculos se calculan en el bucle único existente y solo cuando cambian cámara (cuantizada), selección o tamaño — no en cada frame sin cambios.
- La búsqueda usa un índice precomputado: coste por pulsación proporcional al número de destinos (50), sin recálculos de catálogo.
- Decodificadores: máximo 2 simultáneos (1 en T3), sin cambios. Densidad de etiquetas por perfil sin cambios (T0 26, T1 20, T2 12, T3 8 países).

## 8. Evidencias

`evidencia-fase-1-claridad/` — ver su `README.md` para el detalle de cada captura, y `resultado-fase1.json` para la salida completa de la prueba automática (`prueba-fase1.mjs`).

## 9. Limitaciones

- Verificación en Chrome headless con SwiftShader (renderizado por software): mide comportamiento, layout y legibilidad, **no** sustituye una GPU real ni un teléfono físico.
- Los perfiles T2/T3 se verificaron por código y por la suite, no forzando el tier en el navegador emulado.
- La pista de audio: en `public/media/atlas/videos/` solo tres bucles de vista previa (Punta Cana, Samaná, Santo Domingo) llevan pista AAC; ninguno de los archivos de vídeo fue modificado en esta fase (sin cambios en `public/media/` atribuibles a la Fase 1; el árbol sigue sin trackear, como antes).
- Al volver a una pestaña visible tras estar oculta, el vídeo inmersivo queda pausado y no reanuda solo (limitación ya documentada en misiones anteriores; fuera del alcance de esta fase).

## 10. Problemas pendientes

- Ninguno bloqueante para la Fase 1. Queda para inspección del dueño: aspecto visual en dispositivo real y ajuste fino de la estética del deck en móvil.
- La decisión de identidad (dominicana vs. mundial) queda fuera de alcance, tal como se pidió: el catálogo de 50 destinos no se ha tocado.

## 11. Confirmación de integridad de las secciones protegidas

Hashes SHA-256 verificados tras los cambios (idénticos a las referencias previas):

- `src/app/pages/seccion1/seccion1.ts` → `34d7b10e…`
- `src/app/pages/seccion2/seccion2.ts` → `8c065f1b…`
- `src/app/pages/seccion3/atlas/data/destinos.data.ts` → `4cd9b0de…`

No se modificaron `/seccion1`, `/seccion2`, el catálogo de 50 destinos, ningún vídeo ni audio, ni el portal ni la iluminación ambiental v2.

## 12. Estado de Git

Sin commits, sin push, sin despliegues. El árbol sigue con los cambios de trabajo previos sin commitear (todo `src/app/pages/seccion3/atlas/` y `public/media/atlas/` sin trackear, informes y evidencias como no trackeados), más las modificaciones de esta fase descritas en la sección 2.

---

**Fase 1 cerrada y a la espera de inspección visual del dueño. No se ha iniciado la Fase 2.**
