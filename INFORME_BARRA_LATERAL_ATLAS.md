# Informe · Barra lateral de iconos del Atlas de Luz

Fecha: 11 dic 2026 · Sección: `/seccion3` · Alcance: distribución y presentación de controles.

## 1. Qué se hizo

Se sustituyó el panel de pestañas del borde derecho por una **barra lateral izquierda de iconos**, vertical y con tooltips. El panel de controles abre a su derecha como capa flotante. No se movió ni se redimensionó el globo por abrir un panel.

| Archivo | Cambio |
|---|---|
| `src/app/pages/seccion3/atlas/atlas-globe.ts` | Nueva barra `.atlas-rail` con 6 botones SVG y panel contextual con título y X. Se quitaron las pestañas horizontales y los interruptores duplicados del panel Mapa. |
| `src/styles.scss` | Estilos de la barra, tooltips, estados activos, panel a la derecha de la barra y variantes responsive. |
| `src/app/pages/seccion3/atlas/engine/globe-engine.ts` | La barra entra como obstáculo para las etiquetas, igual que la miga y el panel. |

## 2. Organización de la barra

Secuencia vertical, un control por botón, sin agrupar funciones:

| Icono | Función | Comportamiento |
|---|---|---|
| Reloj | Tiempo | Abre o cierra su panel |
| Pin | Lugares | Abre o cierra su panel (buscador y regiones) |
| Globo | Mapa | Abre o cierra su panel (presets y detalle) |
| Nube | Nubes | Interruptor independiente |
| Contorno | Fronteras | Interruptor independiente |
| Cuadrícula | Líneas geográficas | Interruptor independiente |

- Los tres grupos abren el panel; los tres interruptores actúan sin abrir nada.
- El icono activo se marca con fondo naranja. Los interruptores muestran su estado con el mismo fondo.
- En escritorio no se muestran nombres fijos: aparecen en tooltip al pasar el cursor o al enfocar con teclado.
- En táctil y en móvil el nombre va siempre bajo el icono (9 px) para identificar la función sin hover.
- Áreas: botones de 48×48 px en escritorio y 46×51 px en móvil.
- El panel tiene título y botón X para cerrar. La tecla Escape conserva su lógica actual.
- No se eliminó ninguna función: buscador, regiones, presets, detalle geográfico, nombres de países y navegación siguen disponibles. La luz ambiental del vídeo no se tocó.

## 3. Medidas en navegador

Tomadas con Chrome headless y CDP (`evidencia-barra-lateral/metricas.json`).

| Resolución | Barra (ancho×alto) | Botón | Panel | Scroll interno | Etiquetas visibles | Etiquetas bajo barra/panel | Scroll de página |
|---|---|---|---|---|---|---|---|
| 1920×1080 | 62×544 | 48×48 | 320×370 | No (368/368) | 29 | 0 | No (1920×1080) |
| 1366×768 | 62×451 | 48×48 | 320×361 | No (359/359) | 22 | 0 | No (1366×768) |
| 834×1112 | 62×544 | 48×48 | 288×370 | No (368/368) | 12 | 0 | No (834×1112) |
| 390×844 (panel cerrado) | 62×349 | 46×51 | — | — | 9 | 0 | No (390×844) |
| 390×844 (panel abierto) | 62×349 | 46×51 | 264×360 | No (358/358) | 1 | 0 | No (390×844) |
| 1366×768 (Mapa) | 62×451 | 48×48 | 320×291 | No (289/289) | 23 | 0 | No (1366×768) |

- El panel de Mapa ya no necesita scroll: el detalle geográfico se abre solo a petición.
- Tooltip medido: 66×27 px, texto «Tiempo», visible al pasar el cursor.
- Foco de teclado: con `:focus-visible` forzado, el tooltip pasa a `display: block` y el botón muestra contorno naranja.
- Cerrar con X quita el panel y deja `aria-expanded="false"`. Reabrir Lugares muestra el buscador y el título «Lugares».
- El interruptor de Nubes cambia `aria-checked` de `true` a `false` y su estado visual a la vez.
- Consola del navegador: 0 errores en carga, cambio de panel, tooltip, interruptores y móvil.

## 4. Capturas

En `evidencia-barra-lateral/`:

- Antes: `antes_1920x1080.png`, `antes_1366x768.png`, `antes_834x1112.png`, `antes_390x844.png`.
- Después: `rail_1920x1080.png`, `rail_1366x768.png`, `rail_834x1112.png`, `rail_390x844.png`, `rail_390x844_open.png`.
- Estados: `rail_1366_tooltip.png`, `rail_1366_mapa.png`, `rail_1366_clouds.png`.
- Reproducción: `auditoria-barra.mjs`, `metricas.json`.

## 5. Estado

| Punto | Estado |
|---|---|
| Barra vertical a la izquierda, ancho y alto útiles | VERIFICADO |
| Opciones en una sola columna, separación uniforme | VERIFICADO |
| Iconos SVG reconocibles, sin nombres fijos en escritorio | VERIFICADO |
| Tooltip por cursor y por foco de teclado | VERIFICADO (foco simulado con `:focus-visible`) |
| Nombres visibles en táctil/móvil | VERIFICADO |
| Estados activos diferenciados | VERIFICADO |
| Funciones independientes y sin duplicados | CORREGIDO |
| Panel contextual abre sin cambiar el tamaño del globo | VERIFICADO (capa flotante) |
| Etiquetas geográficas sin solapes con barra o panel | VERIFICADO |
| Responsive 1920, 1366, 834, 390 | VERIFICADO |
| Tests, typecheck y build | VERIFICADO: 206/206, `tsc` 0, `ng build` 0 |
| Validación visual del propietario | PENDIENTE |
| GPU real y teléfono físico | BLOQUEADO: solo Chrome headless con SwiftShader |
| Navegación por país, destino, portal, ESC | PENDIENTE de recorrido manual; la lógica no se tocó y los tests pasan |

Avisos de build no bloqueantes: presupuesto de estilos del componente (7.73 kB frente a 4 kB) y dependencia CommonJS `suncalc`. Ya existían.

No se hicieron commits, push ni despliegues. No se inició la Fase 5.
