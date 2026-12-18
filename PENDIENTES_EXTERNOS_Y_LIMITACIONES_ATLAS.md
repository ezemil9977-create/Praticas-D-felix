# Pendientes externos y limitaciones — Atlas de Luz

Fecha: 16 de diciembre de 2026 (cierre de pendientes internos). Nada de esta lista se presenta como
resuelto. Lo que se cerró técnicamente está en `CIERRE_PENDIENTES_FINAL_ATLAS_DE_LUZ.md`.

---

## 1. Bloqueantes externos (no dependen de mí)

| ID | Pendiente | Quién debe resolverlo | Qué bloquea |
|---|---|---|---|
| E-01 | Derechos de los 50 vídeos: autor, fuente, licencia y permiso de publicación por recurso | Dueño del proyecto / autores de las grabaciones | **La publicación**. El recurso queda en «PENDIENTE DE AUTORIZACIÓN». Sin esto, COMPLETADO TÉCNICO ≠ AUTORIZADO |
| E-02 | Audio: criterio verificable de correspondencia entre los 48 audios y los destinos | Dueño del proyecto | La carpeta **sí existe en Descargas**: `C:\Users\Magnaurys J\Downloads\todos los audios ordenados\todos los audios ordenados\` (48 archivos de audio, 34 carpetas de categoría, 909 MB; ver inventario en `evidencia-final-atlas/datos/audios-descargas-inventario.txt`). No está en el repositorio (`public` tiene 0 archivos de audio) y no hay tabla que diga qué audio corresponde a qué destino. No se integró ni se inventó ninguna correspondencia. También hay `todos los audios ordenados.zip` (786 MB) junto a la carpeta |
| E-03 | Licencia de la cartografía Natural Earth | Dueño / documentación del paquete | No hay aviso de licencia en `public/media/atlas/geo`. Uso interno sin problema conocido; publicación pendiente de documentar |
| E-04 | Texturas del planeta (día/noche/nubes) | Dueño / fuente original | `public/media/atlas/texturas/originales-h06` no incluye ficha de origen ni licencia |
| E-05 | Confirmación de autoría de la identidad visual (paleta, portal) | Dirección | Se mantiene lo aprobado; cambia solo si la dirección lo pide |
| E-06 | Licencia de los 48 audios de Descargas | Dueño / autores | Aunque se definiera la correspondencia, los nombres de archivo no declaran licencia (algunos son de bancos tipo Mixkit o Freesound con autor en el nombre); falta la licencia escrita por archivo |

## 2. Limitaciones de medición (no son fallos del producto)

| ID | Limitación | Por qué | Qué se midió en su lugar |
|---|---|---|---|
| M-01 | FPS reales frente a pantalla | El entorno headless permite `--disable-gpu-vsync`; el navegador entrega más de 60 fotogramas por segundo porque no espera al monitor | Tiempo de fotograma y percentiles 50/95/99, que son independientes del vsync (ver informe de rendimiento) |
| M-02 | Memoria de GPU en bytes | WebGL no expone VRAM; `EXT_disjoint_timer_query_webgl2` no está disponible | `renderer.info` (geometrías, texturas, programas), render targets del postproceso, framebuffers vivos creados/borrados, llamadas y triángulos por fotograma |
| M-03 | Conteo de estrellas | No hay instrumentación del shader (decisión K-8) | Lectura del uniforme y captura del cielo |
| M-04 | Lector de pantalla con voz | Windows 11 tiene Narrador (`C:\Windows\System32\Narrator.exe`), pero Narrator no se puede dirigir ni capturar su voz sin tomar el escritorio y los altavoces del usuario, y este entorno es headless | Se auditó con el **árbol de accesibilidad real de Chromium** (`Accessibility.getPartialAXTree`, el mismo que consume Narrator vía UIA) y con teclado real por CDP. La sesión hablada queda PENDIENTE DE VALIDACIÓN (ver §4) |
| M-05 | Zoom 200 % como «zoom de página» del menú de Chrome | CDP no tiene un comando de zoom de página; se emuló el efecto exacto del zoom (viewport CSS = físico/2 con `deviceScaleFactor 2`): 1920×1080 → 960×540, 1366×768 → 683×384, 390×844 → 195×422 | Reflujo real con ese tamaño CSS; lo que valida WCAG 1.4.10/1.4.4 es el tamaño CSS resultante, no el mecanismo |
| M-06 | Doble toque táctil real | La emulación CDP no reproduce gestos de dos dedos con fidelidad | Clic, teclado, ratón y panel; el doble clic de ratón se probó por API del motor |
| M-07 | `visibilitychange` y rendimiento en la misma ejecución | La prueba real de visibilidad usa dos pestañas headless; no mide FPS con vsync | Ocultar/mostrar reales con `Target.activateTarget`: 0 fotogramas/s oculta, reanudación sin bucle doble (208,8 → 208,6 → 220,5 renders/s) |
| M-08 | Pantalla grande con zoom 200 % en un móvil de 195 px CSS | En ese ancho solo caben ~13 caracteres por línea; la página pasa a scroll vertical y algunos paneles usan scroll interno | Medido: sin desbordamiento horizontal, sin controles inalcanzables dentro de `/seccion3`; los tres puntos de página del encabezado (`.page-dots`) sobresalen 6–42 px a la derecha: son de la **shell global**, no de `/seccion3` (fuera del alcance autorizado) |
| M-09 | Máquina y GPU únicas | No hay acceso a otros equipos | Una sola GPU (clase Radeon 780M); los perfiles T0–T3 se fuerzan por ancho/núcleos |

## 3. Deuda técnica aceptada

| ID | Deuda | Estado | Riesgo |
|---|---|---|---|
| P-01 | Reevaluación de perfil en caliente (K-7) | **Cerrada técnicamente** en esta misión: temporizador de estabilidad, cooldown entre cambios y evento `tier-changed`; probada en vivo T0↔T1↔T2↔T3, orientación y núcleos 8↔2 | Ninguno conocido; el primer cambio ya no queda retenido por el cooldown desde la carga |
| P-02 | Sin API pública de pruebas | Se usa `window.ng.getComponent` | Las pruebas dependen del modo desarrollo |
| P-03 | Gestos táctiles avanzados | Solo probado en emulación | Puede haber diferencias en iOS |
| P-04 | Fallback con WebGL desactivado desde el arranque | Ruta implementada, probada por pérdida de contexto | Falta una prueba con `--disable-webgl` |
| P-05 | Estabilidad de 60 min en T3 | **Medida en esta misión** (61 min reales, 100+ muestras, ver informe de rendimiento) | Ninguno |
| P-06 | Accesibilidad con lector de pantalla real | Árbol AX y teclado auditados; **sesión de voz pendiente** (ver §4) | Anuncios efectivos no oídos |
| P-07 | Zoom 200 % | **Probado** en escritorio (960×540 y 683×384 CSS) y móvil (195×422 CSS); corregidos los fallos encontrados | Persisten 2 observaciones menores: los `.page-dots` de la shell y que la hoja inferior tapa contenido de fondo mientras está abierta (patrón de hoja) |
| P-08 | Presupuestos de build excedidos (H-17) | Preexistente | Avisos en consola de compilación; no rompen |
| P-09 | Carpetas `videos/immersive/` y `videos/preview/` sin destino | Preexistente | Peso muerto (~3 destinos del piloto). No se borran por la regla de protección |
| P-10 | Hoja abierta en tablet vertical | **Resuelta**: el planeta se reencuadra sobre la hoja (solape 0 %) y se restaura exacto al plegar | En pantallas muy bajas el planeta se ve más pequeño con la hoja abierta (es el precio de que quepa entero) |
| P-11 | En tablet horizontal/escritorio el panel lateral sigue flotando sobre el limbo del globo | Preexistente, no se tocó (solo se pidió la hoja de tablet vertical) | Sin cambios respecto del cierre anterior |
| P-12 | `.page-dots` de la shell global sobresalen a 195 px CSS (zoom 200 % en móvil) | Fuera del alcance de `/seccion3` | Tres botones de la shell parcialmente fuera a la derecha; los de `/seccion3` no |

## 4. Qué necesito del usuario para cerrar del todo

1. La lista de autor, fuente y licencia de los 50 vídeos (o la autorización escrita).
2. Para el audio: la tabla de correspondencia destino ↔ archivo de la carpeta de Descargas y la
   licencia de cada archivo. Sin eso no se integra (§1, E-02 y E-06).
3. Una sesión manual de 5–10 minutos con Narrador activo siguiendo la lista de comprobación de
   `MATRIZ_ACCESIBILIDAD_ATLAS_DE_LUZ.md` §6 (la automatización no puede oír la voz).
4. Decisión sobre E-03, E-04, E-05 y P-11.

## 5. Riesgos residuales

1. **Publicación prematura:** el código está listo, pero publicar con los vídeos sin licencia es un
   riesgo legal, no técnico. La matriz de derechos lo deja por escrito recurso a recurso.
2. **Colores y atmósfera:** la calibración se midió (pico solar 1,35025, sin mesetas). Cambiar la
   paleta sin volver a medir puede reintroducir mesetas o halos.
3. **Etiquetas:** la densidad depende del perfil y del espacio libre. Con la hoja abierta se
   redistribuyen bien (0 etiquetas debajo de la hoja) y en la pila superior hay scroll interno.
4. **Medios en Git:** cuando se decida versionarlos, hay 150 archivos de vídeo y ~909 MB de audio;
   conviene almacenamiento de objetos y no el repositorio.
