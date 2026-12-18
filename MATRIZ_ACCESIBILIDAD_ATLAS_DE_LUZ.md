# Matriz de accesibilidad y alternativas — Atlas de Luz

Medición: Chrome headless con emulación de `prefers-reduced-motion`, eventos de teclado reales por CDP
y pérdida de contexto WebGL provocada con `WEBGL_lose_context`. Datos:
`evidencia-final-atlas/datos/verificacion-final.json` (`reducedMotion`, `teclado`, `fallback2d`).

---

## 1. Movimiento reducido

| Requisito | Estado | Evidencia medida |
|---|---|---|
| La preferencia se detecta | Cumple | `matchMedia('(prefers-reduced-motion: reduce)').matches = true`; `MotionPreferenceService.reduced() = true` |
| La cámara no amortigua | Cumple | `controls.enableDamping = false` con la preferencia activa |
| La navegación no anima | Cumple | `navAnimDurationMs = 0` tras entrar en un país (antes de navegar la propiedad aún vale 1400, es el valor de reserva) |
| El portal no gira ni hace prólogo | Cumple | `playIntro` retorna sin animación; el portal se muestra como marco estático (`.portal` con `display: block`, sin giro ni partículas animadas) |
| El vídeo se reproduce igual | Cumple | Fase `immersive`, estado `playing` con la preferencia activa |
| Las transiciones CSS se anulan | Cumple | `.rail-btn` y `.navcrumb-btn`: `transition-property: none`, `transition-duration: 1e-06s` |
| Se respeta durante toda la sesión | Cumple (por diseño) | El servicio es un `signal`; el motor lo recibe al montar y el portal al abrirse |

**Observación A-01:** con movimiento reducido el portal sigue apareciendo, pero sin animación. Los
informes previos decían «no se muestra»; es inexacto. No es un defecto: no hay movimiento.

## 2. Alternativa 2D

| Caso | Estado | Evidencia |
|---|---|---|
| Sin WebGL al arrancar | Implementado, no forzado en esta sesión | El motor lanza `WebglUnavailableError` → evento `webgl-unavailable` → lista 2D |
| Pérdida de contexto en caliente | **Cumple** | `loseContext()` → lista visible; aviso «Se interrumpió la vista 3D…» |
| Contenido de la lista | **Cumple** | 7 regiones, 50 destinos, 50 botones «Ver vídeo» |
| No deja canvas vacío ni error como única respuesta | **Cumple** | `stage` oculto, lista navegable con teclado |
| Etiquetas no flotan sobre la lista | **Cumple** | `stageVisibility = "hidden"`, `labelVisibility = "hidden"` |
| Recuperación | **Cumple** | `restoreContext()` → lista retirada, motor activo (`motor: true`, 14 etiquetas) |
| Capturas | — | `capturas/fallback-2d.png`, `capturas/fallback-recuperado.png` |

**Observación A-02:** el caso «WebGL desactivado desde el arranque» no se forzó con el indicador
`--disable-webgl` en esta sesión; se probó la ruta de fallo con pérdida de contexto, que usa el mismo
componente y la misma señal. Ver pendiente P-04.

## 3. Teclado

Recorrido real con Tab por CDP (13 paradas registradas) y activación con Enter.

| Requisito | Estado | Evidencia |
|---|---|---|
| Tab recorre en orden lógico | Cumple | Enlace de salto → marca → 3 enlaces de sección → 3 botones de sección → Mundo → Tiempo → Lugares → Mapa → Capas |
| Foco visible en todos | **Cumple** | 13 de 13 con `:focus-visible` y contorno `2px solid` |
| Enter activa el control | **Cumple** | Enter sobre «Tiempo» abre el panel (`enterAbre: true`) |
| Shift+Tab retrocede | Cumple | Vuelve al elemento anterior; desde el primero pasa al documento |
| Escape en orden | **Cumple** | Portal → país → resultados → regiones → menú geográfico → panel |
| Los controles no salen de pantalla al enfocarse | Cumple | Todos los enfocados dentro del área visible |

**Observación A-03:** el orden de Tab no entra en el panel hasta que se abre (correcto), pero los
iconos de capa de escritorio quedan después de las pestañas; se comprobó su presencia con
`aria-label` («Nubes», «Divisiones entre países», «Líneas geográficas»).

## 4. Contraste y semántica

| Requisito | Estado | Evidencia |
|---|---|---|
| Texto principal sobre fondo abisal | Cumple (AAA) | `#eaf0fa` sobre `#030817` = **17,45:1** |
| Texto secundario | Cumple (AAA) | `#9aa6bd` sobre `#030817` = **8,15:1** |
| Acento dorado sobre abismo | Cumple (AAA) | `#d4a857` sobre `#030817` = **9,08:1** |
| Texto sobre superficie de panel | Cumple (AAA) | `#fff8ee` sobre `#0a101e` = **18,01:1** |
| Estado activo no depende solo del color | Cumple | Pestañas con `aria-expanded`; interruptores con `aria-checked` **y** texto «Activadas/Desactivadas»; modo de luz con `aria-pressed` |
| Botones con nombre accesible | Cumple | `aria-label` en los 6 iconos de la barra y en el cierre del panel |
| El arrastre no es el único cierre | Cumple | La hoja se cierra con la X, con Escape y con el icono de su pestaña; el arrastre es un extra |
| Diálogos anunciados | Cumple | Visor con `role="dialog"`, `aria-modal="true"` y título propio |
| Estados por `role="status"` | Cumple | Aviso de WebGL, estado del vídeo, anuncio de modo/destino |
| Reproductor con controles accesibles | Cumple | Reproducir/Pausa, progreso `input[type=range]` con `aria-label`, sonido, reintentar, ambiente con `aria-pressed` |
| Foco devuelto al cerrar | Cumple | Al cerrar el menú geográfico el foco vuelve al botón de menú |

**Limitación A-04 (actualizada en el cierre final):** se auditó el **árbol de accesibilidad real de
Chromium** (`Accessibility.getPartialAXTree`) y el orden de tabulación completo; ver §6. La sesión con
voz de Narrador queda PENDIENTE DE VALIDACIÓN (ver §6.3).

## 5. Tamaño de objetivos y zoom

| Requisito | Estado | Evidencia |
|---|---|---|
| Áreas táctiles ≥44 px | Cumple | `min-height: 2.75rem` en botones del panel, de la barra y del visor |
| Texto ampliable | Cumple | Tipografía en `rem` y `clamp()`; sin `user-scalable=no` en el visor |
| Zoom 200 % | **Cumple** tras corregir 4 reglas CSS | 960×540, 683×384 y 195×422 CSS: sin desborde horizontal y sin controles inalcanzables dentro de `/seccion3` (ver `MATRIZ_RESPONSIVE_ATLAS_DE_LUZ.md` §9). Queda una observación menor de shell (`.page-dots`, P-12) |

## 6. Árbol de accesibilidad real y lector de pantalla (cierre final)

Script: `evidencia-final-atlas/scripts/accesibilidad-ax.mjs`. Datos: `datos/accesibilidad-ax.json`.
Se consultó el árbol AX real de Chromium por CDP para cada control, en escritorio (1200×900) y móvil
(390×844), más el recorrido de Tab completo.

### 6.1 Lo que ve un lector (árbol AX, resumen literal)

| Zona | Nodo AX | Estado |
|---|---|---|
| Globo | `image` «Globo terráqueo 3D de Atlas de Luz. Arrastra para girar y usa la rueda o dos dedos para acercar.» | Correcto |
| Pestañas escritorio | `button` Tiempo/Lugares/Mapa con `expanded`; Capas está oculta (`display:none`) en escritorio a propósito | Correcto |
| Interruptores de capa | `switch` «Nubes» `checked=true`, «Divisiones entre países» `checked=false`, «Líneas geográficas» `checked=true` | Correcto |
| Hoja inferior | `region` «Controles del globo», `heading` «TIEMPO», `button` «Cerrar controles del globo» | Correcto |
| Modos de luz | `button` EN VIVO `pressed=true`, AMANECER/ATARDECER/NOCHE `pressed=false` | Correcto |
| Tiempo | `slider` «Hora UTC simulada», `Date` «Fecha UTC simulada», `button` «AHORA» | Correcto |
| Búsqueda | `searchbox` «Buscar destino o país», `listbox` con `option` seleccionada, `aria-expanded=true`, `aria-activedescendant=atlas-search-opt-0` | Correcto |
| País | `navigation` «Nivel de navegación», `heading` «Australia · 3 destinos», botones de destino con `pressed` (Sídney `true`, otros `false`), `region` «Destino seleccionado» con 3 botones | Correcto |
| Diálogo inmersivo | `dialog` «Sídney · Australia» (`aria-modal`), `heading` homónimo, botones «VOLVER AL GLOBO», «Pausar» → «Reproducir», «Silenciar» → «Activar sonido», «Activar iluminación ambiental» `pressed=false`, `slider` «Progreso del vídeo» | Correcto |
| Vídeo | `Video` «Vídeo de Sídney · Australia» | **Corregido en esta misión** (no tenía nombre hasta ahora) |
| Móvil | Pestañas Tiempo/Lugares/Mapa/**Capas** con `expanded`; `region` «Controles del globo», `heading` «CAPAS», 3 `switch` | Correcto |
| Alternativa 2D | `region` «Atlas en modo de lista (sin 3D)», 7 `heading` de región, 50 botones de destino y 50 «Ver vídeo» | Correcto |

Recorrido con Tab (38 pulsaciones, orden completo): salto → cabecera → `button:Sídney, Australia` →
`button:Gran Barrera de Coral, Australia` (etiquetas del globo) → `MUNDO` → «Volver al mundo» → 3
destinos con sus 3 «Ver vídeo» → «Ver en el globo», «Ver vídeo», «Quitar selección» → Tiempo,
Lugares, Mapa → Nubes, Fronteras, Líneas → Cerrar controles → interruptores de la hoja de Capas →
vuelta al salto. Ningún elemento sin nombre salvo el documento.

Corrección aplicada: `aria-label` al `<video>` inmersivo («Vídeo de <destino>»).
Observaciones sin cambio: el estado del vídeo (`role=status`) expone el texto como hijo (nombre vacío
en el nodo `status`, normal en ARIA); el país actual de las migas es un `span` con `aria-current=page`
(rol genérico, se lee su texto).

### 6.2 Elementos revisados por la petición

Navegación geográfica ✓ · botones ✓ · pestañas ✓ · hoja inferior ✓ · diálogo inmersivo ✓ · estados
activos (`aria-pressed`, `aria-checked`, `aria-expanded`, `aria-selected`) ✓ · controles de vídeo ✓ ·
alternativa 2D ✓.

### 6.3 Sesión con lector de pantalla real (voz)

Estado: **NO EJECUTADO / PENDIENTE DE VALIDACIÓN**. En esta máquina, Windows 11 Pro tiene Narrador
instalado (`C:\Windows\System32\Narrator.exe`), pero Narrator no tiene modo headless: para usarlo
hay que tomar el escritorio y los altavoces del usuario y su voz no se puede capturar desde un script.
Lo que sí se ejecutó es la capa que el lector consume (árbol AX/UIA) y el recorrido de teclado.

Lista de comprobación manual (5–10 min, con Atlas abierto en Chrome):

1. `Ctrl+Win+Enter` para activar Narrador; abrir `/seccion3`.
2. Pulsar `H` hasta oír «TIEMPO» (encabezados) y leer el globo: debe decir su etiqueta.
3. Tabulador: oír cada control con su nombre; en pestañas, que anuncie «expandido/contraído».
4. Abrir «Lugares», escribir «Sídney»: que lea resultados y la opción activa.
5. Entrar al país, recorrer destinos (`pressed`) y abrir «Ver vídeo»: que anuncie «diálogo», título,
   botón Pausar/Reproducir, progreso, sonido y ambiente.
6. Con la hoja móvil de «Capas», pulsar un interruptor y oír el cambio a activado/desactivado.
7. Provocar la pérdida de WebGL o abrir sin 3D y confirmar que la lista 2D se lee por regiones.
