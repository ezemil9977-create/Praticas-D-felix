# Revisión de plataforma — Atlas de Luz (rediseño)

Fecha: 17 de diciembre de 2026 (hora local de la sesión: 16 dic, 20:40 -04:00).
URL revisada: `http://127.0.0.1:4200/seccion3` (servidor de desarrollo `ng serve`, ya en marcha).
Método: Chrome real headless vía CDP (puerto 9899), 23 comprobaciones automáticas y
comprobaciones de disco solo lectura. Script: `scripts/revision-plataforma.mjs`;
datos: `datos/revision-plataforma.json`; capturas: `capturas/*.png`;
disco: `datos/comprobacion-disco.txt`, `scripts/comprobacion-disco.sh`.

Restricciones respetadas: sin editar código de producto, sin commit, push ni despliegue.
Solo se creó esta carpeta de evidencia. No se tocó `/seccion1`, `/seccion2` ni el motor.

## Resultado global

| Bloque | Resultado |
|---|---|
| 1. Carga 1920×1080 y 1366×768 | PASS |
| 2. Barra superior, pestañas, panel único, migas y tarjeta | PASS (con hallazgo H-02) |
| 3. Tiempo (En vivo / Simulado / hora / fecha / Ahora / sin presets / zona y sol) | PASS |
| 4. Lugares (buscador, regiones, destinos del país, selección) | PASS |
| 5. Mapa (3 presets, grilla, país seleccionado) | PASS (con hallazgo H-01) |
| 6. Capas (Nubes, Fronteras, Líneas; Nombres siempre activo) | PASS |
| 7. Mundo → País → Destino → vídeo, Escape | PASS |
| 8. Responsive 900×1200, 390×844, 360×800 y zoom 200 % | PASS |
| 9. Accesibilidad (árbol AX, Tab, Enter, Escape, alternativa 2D) | PASS |
| 10. Comprobaciones en disco | PASS |

**23 PASS, 0 FAIL.** Sin errores de consola reales y sin peticiones HTTP fallidas en
todo el recorrido. El único error de consola es el esperado de la prueba sin WebGL
(`THREE.WebGLRenderer: Error creating WebGL context`).

## Detalle por comprobación

### 1. Carga en escritorio
- **1920×1080**: `stage--ready` en canvas, sin aviso de error ni fallback 2D; 0 errores de
  consola, 0 respuestas ≥400, 0 peticiones fallidas. Captura `1920x1080-tiempo.png`.
- **1366×768**: igual; scrollW 1366 = viewport; panel «Tiempo» abierto. Captura `1366x768-tiempo.png`.
- En todo el recorrido (incluida la reproducción del vídeo HLS): 0 respuestas ≥400.

### 2. Barra superior
- Identidad: «Atlas de Luz» / «Siempre es hora dorada en algún lugar».
- 4 pestañas: Tiempo, Lugares, Mapa, Capas. Panel abierto al cargar: Tiempo.
- Estado de nivel: «Mundo» → «Australia · Sídney» → «Australia · Gran Barrera de Coral».
- Indicador temporal: «En vivo» / «Simulado» (role status, aria-live polite, nombre AX
  «Tiempo en vivo»).
- Botones de accesibilidad y tamaño de texto: **no existen** en la barra (0 botones/enlaces
  en `.atlas-topbar` y 0 en el árbol AX). Ver hallazgo H-02.
- Cada pestaña abre su panel: Tiempo → `.timebar`; Lugares → `.destsearch`; Mapa → `.presets`;
  Capas → `.geo-rows`. Siempre 1 `.controldeck`, 1 icono activo, `aria-expanded` coherente.
  Volver a pulsar la pestaña activa pliega el panel; pulsarla de nuevo lo reabre.
- Cerrar con X conserva migas y tarjeta visibles y el destino seleccionado.

### 3. Tiempo
- En vivo: deslizador y fecha deshabilitados; reloj UTC en directo.
- Simulado: habilita ambos; hora 720 → «12:00»; fecha 2026-06-21 → «dom, 21 de junio de 2026».
- «Ahora»: vuelve a «En vivo» y deshabilita la edición.
- Sin presets Amanecer / Atardecer / Noche (ausentes del texto visible).
- Zona horaria: «UTC (referencia)» sin destino; «Australia/Sydney · …» con Sídney.
- Posición solar (informativa): punto subsolar o altura/azimut del destino.

### 4. Lugares
- Búsquedas reales: «Sídney» → Sídney (Australia); «Brasil» → Río de Janeiro (Brasil);
  «París» → París (Francia); «zzzz» → «Sin resultados para «zzzz»…».
- Regiones: abre y lista 7 regiones con sus destinos (América del Norte, América Central y el
  Caribe, América del Sur, Europa, África, Asia, Oceanía).
- Selección: «Sídney» deja nivel Australia, 3 destinos (Sídney, Gran Barrera de Coral, Uluru),
  migas «Mundo › Australia › Sídney», tarjeta con coordenadas y `Australia/Sydney`; no abre el vídeo.
- Elegir «Gran Barrera de Coral» actualiza migas, nivel y tarjeta.

### 5. Mapa
- Presets (estado real del componente y píxeles del globo, `capturas` de comparación):
  - Cinemático: borders=false, lines=false, poles=false, grid=false.
  - Geográfico: borders=true, lines=true, poles=true, grid=false.
  - Exploración: borders=true, lines=true, poles=true, grid=true, gridStep=30.
  - Los tres marcan `aria-pressed=true` y cambian la imagen del globo (diferencia media
    39–51 contra ruido base 35,8; la diferencia visual es real aunque el fondo animado añade ruido).
- Detalle geográfico: lista Ecuador, trópicos, círculos polares, Greenwich, antimeridiano y
  «Cuadrícula de coordenadas cada …»; país seleccionado «Australia AUS» con botón Quitar;
  nota de Natural Earth.
- Ver H-01: el selector de intervalo muestra «15» cuando el estado aplicado es 30°.

### 6. Capas
- Switches `role=switch`: Nubes, Fronteras, Líneas geográficas. Cada uno pasa de activado a
  desactivado con clic (`aria-checked=false` y estado real `false`) y vuelve con Enter.
- Cada cambio altera la imagen del globo (diferencia media 23–49).
- «Nombres de países»: fila fija con texto «Siempre activos», `aria-label` «Nombres de países:
  siempre activos», 0 controles dentro y 0 casillas en el panel. No es interruptor apagable.

### 7. Navegación y vídeo
- Búsqueda «Sídney» → nivel país Australia → destino Sídney seleccionado.
- «Ver vídeo»: diálogo `.immersive` modal con título «Sídney · Australia»; a 1,5 s ya viaja y
  el `<video>` está cargando (`index.m3u8`, readyState 4, sin error); a 4 s está
  «Reproduciendo…» con `currentTime` 1,97 s de 9,9 s, pausado=false, portal presente.
- Escape cierra el diálogo y conserva «Mundo › Australia › Sídney» y el nivel país.
- Escape en búsqueda cierra resultados sin cambiar de nivel.
- Escape en país con panel abierto: primero vuelve a Mundo (deja el panel abierto, según el
  comentario del código); segundo Escape pliega el panel. Ver H-03 (comportamiento esperado).

### 8. Responsive (emulado con CDP, sin dispositivo físico)
| Tamaño | Panel inicial | Scroll horizontal | Solapes propios | Controles <44 px | Barra inferior 4 pestañas | Hoja sobre la barra |
|---|---|---|---|---|---|---|
| 900×1200 | Plegado | No (900) | Ninguno | 0 | Sí (4×48 px alto) | Sí (b 1127 ≤ rail 1132) |
| 390×844 | Plegado | No (390) | Ninguno | 0 | Sí (4×48) | Sí (b 771 ≤ rail 776) |
| 360×800 | Plegado | No (360) | Ninguno | 0 | Sí (4×48) | Sí (b 727 ≤ rail 732) |
| Zoom 200 % escritorio (960×540, dpr 2) | Abierto | No (960) | Ninguno | 0 | Barra superior 4×44 | n/a |
| Zoom 200 % móvil (195×422, dpr 2) | Plegado | No (195) | Ninguno | 0 | Sí (2 filas de 81×48) | Hoja y barra quedan por debajo del pliegue: exige scroll vertical (ya documentado) |

Capturas: `capturas/responsive-*`.

### 9. Accesibilidad
- Árbol AX: globo `image` con nombre descriptivo; 4 pestañas `button`; panel `region`
  «Panel de Tiempo»; título `heading` nivel 2; deslizador `slider`; fecha control de fecha;
  botón «Ahora»; nivel y estado temporal `status` con `live=polite`.
- Tab: 22 paradas recorridas (skip link, navbar, accesos de sección, 4 pestañas, Mundo,
  Cerrar panel, En vivo, Simulado, Ahora); todas con foco visible.
- Enter en interruptor Fronteras: cambia el estado real y `aria-checked`.
- Escape en búsqueda, país e inmersión: comprobado arriba.
- Alternativa 2D sin WebGL: lista visible, 50 destinos, 50 botones «Ver vídeo», 7 regiones,
  aviso «La vista 3D no está disponible en este navegador…». Captura `ax-sin-webgl-1440x900.png`.

### 10. Comprobaciones en disco
- `/seccion1` y `/seccion2`: `seccion1.ts` MD5 `12adba2213abcb57030e8e6135ef5650` y
  `seccion2.ts` MD5 `e2e0a189ad6477dfc46483fdec73ef7d`, iguales a los documentados en
  `CIERRE_PENDIENTES_FINAL_ATLAS_DE_LUZ.md` y `FASE_3_A_9_IMPLEMENTACION_REDISENO_ATLAS.md`.
  Sus `.scss` y `.html` no tienen diff contra HEAD. El diff `.ts` es el preexistente del usuario.
- Catálogo: 50 destinos (`destinos.data.ts`); en `videos-reales.data.ts` hay 50 `recursoId`
  únicos y 0 `destinoId` duplicados (50 asociaciones únicas).
- `atlas/engine/*`: la carpeta no está versionada (`??`); MD5 de los críticos coinciden con los
  documentados al cierre: `globe-engine.ts` `2b9145e9407a06b29b839f3c00b378bb`,
  `planet-controls.ts` `0061696c6a90434542da2763a4b3120d`, `globe-material.ts`
  `5d6e89a9572d1d04a0e0128f9f77d6db`, `post-processing.ts` `efe230a4f6c6c13f70dde0ae58ff31a6`,
  `geo-labels.ts` `3177539593e910343c642249ff89c6af`, `planet-controls.spec.ts`
  `4b299825f4e8e682a72199cb6dbb567d`. (De la revisión de rediseño no hay MD5 de todo `engine/`;
  se comparó contra el último cierre documentado.)
- Temporales: no existen `_redesign_tmp`, `_fix_tmp` ni `_tmp_resize.ps1` en la raíz ni hasta
  profundidad 3 fuera de `node_modules`.
- HEAD: `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`.

## Hallazgos (estado al 17 de diciembre de 2026)

| Id | Severidad | Descripción | Estado |
|---|---|---|---|
| H-01 | Baja | El selector «Intervalo de la cuadrícula» mostraba «15°» cuando el estado real era 30° (preset Exploración y valor por defecto). | **Resuelto** |
| H-02 | Media | La barra superior no tenía botones de accesibilidad ni de tamaño de texto. | **Resuelto** |
| H-03 | Informativa | Escape en país con panel abierto volvía primero a Mundo y dejaba el panel abierto. | **Resuelto** |

Detalle de las correcciones y sus pruebas en la sección siguiente.

## Correcciones aplicadas (H-01, H-02, H-03)

Solo se tocaron `/seccion3` (`src/styles.scss`, bloque de Atlas) y sus pruebas. Sin commit, push ni despliegue.
Motor, catálogo, `/seccion1` y `/seccion2` intactos (MD5 de `seccion1.ts` `12adba…`, `seccion2.ts` `e2e0a1…`,
`globe-engine.ts` `2b9145…` y `planet-controls.ts` `006169…` sin cambios).

### H-01 — Selector del intervalo de la cuadrícula
- **Cambio:** se quitó `[value]="geo().gridStep"` del `<select class="geo-select">` y cada opción lleva
  `[selected]="step === geo().gridStep"`. La etiqueta sigue siempre al estado real.
  Archivo: `src/app/pages/seccion3/atlas/atlas-globe.ts` (bloque «Detalle geográfico»).
- **Prueba en Chrome real** (`datos/correcciones-revision.json`, `h01`, captura `h01-selector-30.png`):
  al abrir, select «30°» y estado 30; cambio a 15°, 45°, 90° y 30°: en los cuatro casos la etiqueta
  y el estado coinciden; con el preset Exploración: «30°» y estado 30. **PASS**.
- **Prueba unitaria:** «H-01: el selector del intervalo de la cuadrícula muestra el valor real del estado».

### H-02 — Tamaño de texto y accesibilidad en la barra superior
- **Cambios en la barra** (`src/app/pages/seccion3/atlas/atlas-globe.ts`, cabecera `.atlas-topbar`):
  grupo `.atlas-tools` con dos botones de tamaño de texto («A−», «A+», `aria-label` «Reducir/Aumentar
  tamaño de texto») y botón «Accesibilidad» (icono, `aria-label`, `aria-haspopup`, `aria-expanded`,
  `aria-controls`). El botón abre el panel `#atlas-a11y-panel` (role group, «Ajustes de accesibilidad»)
  con un interruptor real `role="switch"` «Movimiento reducido» sobre `MotionPreferenceService.reduced`
  (servicio existente; no se inventan funciones). Aviso `aria-live` en la barra.
- **Funciones reales:** escala base del documento en 100 %, 112,5 % y 125 % (16, 18 y 20 px), con
  límites (botón deshabilitado en el extremo), persistida en `sessionStorage` (`atlas-tamano-texto`) y
  restaurada en la sesión; el movimiento reducido se guarda en `sessionStorage`
  (`atlas-movimiento-reducido`) y afecta a las animaciones reales de Atlas.
- **Estilos** (`src/styles.scss`, bloque de Atlas): `.atlas-tools`, `.atlas-textsize`, `.atlas-iconbtn`
  (44×44 px, foco visible), `.atlas-a11y-panel`, `.a11y-switch`, `.a11y-note`; ajustes móviles de la
  barra (se oculta el subtítulo, se compacta el título y, con texto ampliado al 125 %, queda el
  emblema con su nombre accesible) y `.atlas-headstack` baja a `4.1rem` para no solaparse con la barra
  más alta. La Navbar global no se tocó.
- **Pruebas en Chrome real** (`datos/correcciones-revision.json`, `h02` y `responsive`):
  - A+ → 18 px → 20 px; en el máximo A+ queda deshabilitado; recarga conserva 20 px; A− dos veces
    vuelve a 16 px; en el mínimo A− queda deshabilitado. **PASS**.
  - Accesibilidad: el panel abre con `aria-expanded=true`; el interruptor pasa de
    `aria-checked=false` a `true`, el componente queda con `reducedMotion()=true` y guarda `1` en la
    sesión; Enter con foco también lo activa en el árbol AX (`switch`, nombre «Movimiento reducido»,
    `checked=true`); Escape cierra el panel antes que el panel principal. **PASS**.
  - Botones en árbol AX: `button` «Reducir tamaño de texto» (`disabled` en la base), `button`
    «Aumentar tamaño de texto», `button` «Accesibilidad» (`expanded`). **PASS**.
  - Barra en 1920×1080, 1366×768, 900×1200, 390×844, 360×800, zoom 200 % escritorio (960×540 dpr 2) y
    zoom 200 % móvil (195×422 dpr 2): sin scroll horizontal, sin solape entre grupos de la barra ni
    con pila/panel/barra inferior, 0 controles <44 px. **PASS**.
  - Con texto al 125 % en 1366×768, 390×844 y 360×800: sin scroll horizontal, sin solapes, 0
    controles <44 px. **PASS**.
  - Capturas: `capturas-correcciones/barra-<tamaño>.png` y `-recorte.png`,
    `barra-1920x1080-accesibilidad*.png`, `barra-<w>x<h>-texto-125.png`.
- **Pruebas unitarias:** escala con límites y sesión, restauración desde la sesión, panel e interruptor
  de movimiento reducido (incluye Escape y `sessionStorage`).

### H-03 — Orden de Escape
- **Cambio:** `onEscape()` ahora cierra primero el panel abierto (si lo hay) y en el siguiente Escape
  vuelve de País a Mundo. La cascada queda: inmersión → búsqueda → regiones → detalle geográfico →
  panel de accesibilidad → panel de controles → País a Mundo. Archivo:
  `src/app/pages/seccion3/atlas/atlas-globe.ts`, `onEscape()`.
- **Prueba en Chrome real** (`h03`): en Australia con el panel abierto, primer Escape: panel cerrado,
  nivel sigue en País, migas «Mundo › Australia › Sídney»; segundo Escape: nivel Mundo, migas de mundo,
  sin tarjeta. **PASS**.
- **Pruebas unitarias:** orden Escape (panel → Mundo), cascada conservada (búsqueda, detalle
  geográfico, inmersión) y las pruebas existentes de Escape siguen en verde.

### Resultados de la corrección

| Comprobación | Resultado |
|---|---|
| `npx ng build` | exit 0 (avisos ya existentes: bundle inicial 528,16 kB y `suncalc` no ESM) |
| `npx ng test --watch=false` | **223/223** en 28 archivos (antes 217; +6 pruebas nuevas) |
| Revisión de plataforma repetida (`datos/revision-plataforma.json`) | **23/23 PASS**; único error de consola: el esperado sin WebGL; 0 HTTP ≥400 |
| Correcciones en Chrome real (`datos/correcciones-revision.json`) | **8/8 PASS**, 0 errores de consola |
| Capturas nuevas | 21 en `capturas-correcciones/` |
| Servidor | `http://127.0.0.1:4200/seccion3` (el mismo `ng serve`, con recarga automática) |

Nota: en la revisión repetida, la comparación de píxeles de los presets de Mapa es informativa
(el fondo animado del globo mete ruido); la prueba de que los presets cambian capas se apoya en el
estado verificado de cada capa y en `aria-pressed`.

## Limitaciones de la revisión
- Todo se probó en Chrome headless (escritorio emulado y móvil emulado con CDP). No hubo
  teléfono ni tableta física, ni lector de pantalla con voz.
- El zoom 200 % se emula reduciendo el viewport a la mitad con dpr 2 (mismo método que la
  auditoría de rediseño), no con el zoom real del navegador.
- Los cambios de capas y presets se verifican por el estado del componente (señales `geo()`)
  y por diferencia de píxeles del globo capturado; no se inspecciona la escena Three por dentro.
- La revisión de píxeles del globo tiene ruido de fondo (estrellas/nubes animadas); las
  afirmaciones de cambio se apoyan sobre todo en el estado de los controles.
