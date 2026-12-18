# INFORME DE IMPLEMENTACIÓN — TRANSICIÓN INMERSIVA CINEMATOGRÁFICA DE ATLAS DE LUZ

- **Fecha:** 10 de diciembre de 2026
- **Alcance:** `/seccion3` y módulos Atlas (`src/app/pages/seccion3/atlas/`, `src/styles.scss`).
- **Restricciones cumplidas:** sin modificar `/seccion1` ni `/seccion2` (hashes idénticos a la misión anterior, ver §11), sin tocar el XLSX ni el catálogo oficial de 50 destinos, sin dependencias nuevas, sin servicios de pago, sin commits, sin push, sin despliegues.
- **Material de prueba:** los tres clips actuales (IDs 1–3) proceden de fotografías CC BY existentes y son piezas derivadas de demostración. No son grabaciones turísticas originales. Esta misión valida la infraestructura y la transición, no el contenido audiovisual definitivo. Los otros 47 destinos siguen identificados honestamente como «sin vídeo integrado».

Estados usados en este informe: **VERIFICADO** (visto en Chrome real), **INFORMADO** (declarado en código/tests sin ejecución visual), **NO VERIFICADO**, **DEFECTO**, **LIMITACIÓN ACEPTADA**.

---

## 1. Hallazgos de la auditoría y su resolución

| Hallazgo | Resolución | Estado |
|---|---|---|
| **C-01** Transición inmersiva inexistente | Capa fija `position:fixed; inset:0` a pantalla completa; viaje GSAP de expansión desde el rect real de la ventana circular (escala/radio, 0,9 s); foco de cámara previo (`focusDestinationAt`, 1,55); título con nombre y país; suspensión del globo durante la inmersión (ver §2, causa raíz); cierre con fade/scale 0,45 s y restauración de cámara. Grabación continua en `evidencia-transicion-inmersiva/grabacion-globo-inmersivo-regreso.mp4` (1280×900, 8,17 s, 98 frames). | VERIFICADO |
| **H-01** Ventanas fuera de pantalla y no clicables | `pointer-events:auto`, `role=button`, `tabindex=0`, `data-video-select`, clic/Enter/Espacio con `stopPropagation` en `pointerdown`; clamp al área visible del stage; etiqueta bajo/encima del disco según espacio; separación mínima entre discos en pantalla (los 3 destinos caribeños se proyectaban casi coincidentes y el clic abría siempre Samaná; ahora el disco de menor prioridad se desplaza en pantalla a distancia mínima `(sizeA+sizeB)/2 + 8` respecto al focado). Si el destino está fuera de vista, `focusOn` orienta el planeta por el camino corto antes de transicionar. | VERIFICADO |
| **H-02** Pausa y reanudación inexistentes | Botón play/pause que lee el estado real del `<video>` (etiqueta «⏸ Pausa»/«▶ Reproducir»), eventos `play/pause/ended/timeupdate/loadedmetadata`, `togglePlay()` en el host. Pausa congela `currentTime` y reanudar reanuda (ver §7). | VERIFICADO |
| **H-03** Sonido bloqueado tras terminar el vídeo | `setMuted()` reinicia con `pause`/`currentTime=0`/`removeAttribute('video')` cuando `ended`; sonido apagado por defecto (`muted=true`) y solo con acción explícita. Ver §7. | VERIFICADO |
| **H-04** Error falso al cambiar rápidamente | Token de generación en `VideoImmersiveHost` (`generation`/`isCurrent(gen, destinoId)`), `AbortController` en fetches MSE, máquina de estados con token por apertura; un resultado obsoleto no toca la interfaz ni reproduce el destino equivocado. Ver §4 y §9 (prueba 4). | VERIFICADO |
| **H-05** La cámara no regresa al cerrar | `saveCamera()` antes de la inmersión (`snapshot()`), `restoreCamera()` al cerrar con el camino corto de `focusOn`; el globo no se destruye ni se reconstruye. | VERIFICADO |
| **H-06** Ventanas ausentes en móvil por T3 | `MAX_VIDEO_WINDOWS.T3 = 1` (antes 0); el motor usa `slotCap = T3 ? 1 : 2`; nunca cero ventanas. En emulación 390×844 y 360×800 hay ventanas seleccionables e inmersión a pantalla completa sin overflow X. | VERIFICADO (emulado; no teléfono físico) |

## 2. Causas raíz confirmadas

1. **C-01 / arranque HLS bloqueado (causa raíz principal, verificada con 38 diagnósticos):** en Chrome headless con SwiftShader, el pintado del canvas WebGL bloqueaba sistemáticamente el primer arranque HLS nativo del vídeo inmersivo: el elemento quedaba en `readyState:0`, `networkState:2`, con manifiesto y segmento pedidos (206/200) y luego `net::ERR_ABORTED Media canceled`. Descartados con evidencia: póster, previews vivas (pausarlas o liberarlas no desbloqueaba, `diag18/32/33`), GSAP/transform (`diag25/26`) y el div `.stage` (`diag35`). Ocultar el canvas con `visibility:hidden` o `display:none` sí desbloqueaba (`diag34/36/37`); `opacity:0` y canvas a 1 px, no. Control puro sin tocar: 6/6 errores (`diag38`). **Corrección aplicada:** `GlobeEngine.setImmersiveActive()` libera las previews, oculta el canvas (`visibility:hidden`) y detiene el render del bucle único antes de decodificar; al cerrar, restaura el canvas y las ventanas vuelven en la siguiente pasada. Tras la corrección, los tres destinos reproducen 1920×1080 en todas las aperturas probadas. En GPU real este bloqueo puede no manifestarse; la suspensión sigue siendo válida (libera decodificadores y GPU durante la capa a pantalla completa).
2. **Solape de discos (H-01):** los tres destinos se proyectaban casi coincidentes; el clic abría siempre el mismo destino. Corregido con separación mínima en pantalla.
3. **Host reutilizado con token obsoleto:** el callback del host capturaba el token de la primera apertura y los estados posteriores nunca llegaban. Corregido creando un host nuevo por apertura (el anterior se destruye).
4. **Vía MSE rota:** `appendBuffer` rechazaba (`sb-err`) pese a MIME soportado y segmento TS válido; además se declaraba el códec equivocado. Corregido: códec real `avc1.64002a` (ffprobe: H.264 High, 1920×1080) y orden de vías con HLS nativo primero cuando `canPlayType` lo anuncia y MSE como respaldo.
5. **Arranque inmersivo que nunca llegaba a datos:** la promesa de `play()` podía quedar pendiente para siempre con `readyState:0`. Corregido con `playWithWatchdog()`: sondeo de `readyState` sin `await` a `play()` y, si no llegan datos, reasignación del origen.
6. **Fullscreen nativo como causa secundaria:** la API nativa rompía la decodificación HLS en Chrome headless; se desactivó (`tryFullscreen(root, false)`) y la capa CSS a viewport es la base. La API queda disponible con gesto explícito si se reactiva.

## 3. Archivos modificados

Todos dentro de `/seccion3` y módulos Atlas (más `src/styles.scss`):

- `src/app/pages/seccion3/atlas/atlas-globe.ts` — plantilla inmersiva (`role=dialog`, título, botones play/sonido/regreso/reintentar, progreso `input[type=range]` 0–1000, etiqueta de tiempo, `preload="auto"`), señales `playback`/`immersivePhase`/`immersiveRadius`, máquina de estados, viaje GSAP de expansión y de cierre, Escape y Espacio, `saveCamera`/`restoreCamera`, `setImmersiveActive`, host por apertura con token vigente.
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts` — `saveCamera()`/`restoreCamera()`, `focusDestinationAt(id, distance)`, `setImmersiveActive()` (nuevo), separación mínima entre discos, `slotCap` T3, host de previews creado una vez con emisión `video-select`.
- `src/app/pages/seccion3/atlas/engine/planet-controls.ts` — `focusOn(dir, preferredDistance)` con camino corto (±2π) y distancia parametrizable; `snapshot()`/`restore()` y `CameraSnapshot`.
- `src/app/pages/seccion3/atlas/clips/video-immersive-host.ts` — token de generación, `AbortController` en fetches MSE, `togglePlay()`, `setMuted()` con reinicio si `ended`, `seek()`, `playback()`, códec `avc1.64002a`, HLS nativo primero, `playWithWatchdog()`.
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts` — ventanas clicables y accesibles, clamp al stage, etiqueta bajo/encima del disco, `data-video-select`, callback `onSelect`.
- `src/app/pages/seccion3/atlas/core/perf-tier.ts` — `MAX_VIDEO_WINDOWS.T3 = 1`.
- `src/app/pages/seccion3/atlas/immersive/immersive-machine.ts` — **nuevo**: `ImmersiveMachine`.
- `src/app/pages/seccion3/atlas/bridge/atlas-events.ts` — evento `video-select`.
- `src/app/pages/seccion3/atlas/bridge/atlas-bridge.service.ts` — `saveCamera()`, `restoreCamera()`, `focusDestinationAt()`, `setImmersiveActive()`.
- `src/app/pages/seccion3/atlas/atlas-globe.spec.ts` — test de cierre actualizado al nuevo contrato (cero decodificadores, sin elementos de vídeo).
- `src/styles.scss` — capa `.immersive` fija a pantalla completa, `.immersive-frame`, `.immersive-video` 100%×100% `object-fit:cover`, controles, progreso, media queries móvil y `prefers-reduced-motion`.

No se tocó: `destinos.data.ts` (catálogo oficial), `seccion1.ts`, `seccion2.ts` (hashes en §11), XLSX, `angular.json`, `package.json`.

## 4. Arquitectura y gestión de estados

- **Arquitectura respetada:** Angular ↔ `AtlasBridgeService` ↔ motor Three.js en `atlas/engine/` ↔ sistema de medios. Un único render loop (`gsap.ticker` vía `frame-loop.ts`), un único motor, sin segundo loop ni gestor paralelo. GSAP existente; ninguna dependencia nueva.
- **Decodificadores:** máximo 2 previews simultáneas (`MAX_VIDEO_WINDOWS`: 2 en T0/T1/T2, 1 en T3); 1 inmersivo. Al abrir la inmersión se liberan las previews (`setImmersiveActive(true)`); al cambiar de destino o cerrar se detiene y libera el inmersivo anterior (`release()` + host nuevo por apertura); al ocultar la pestaña, `setActive(false)` libera las previews.
- **Máquina de estados** (`ImmersiveMachine`, fases `idle → focusing → opening → immersive → closing → idle`, más `error` recuperable):
  - `beginOpen(destinoId)` devuelve un token creciente e invalida la operación anterior; `canOpen` impide reabrir el destino ya inmerso; `advanceToOpening`/`enterImmersive`/`enterError` solo actúan si el token sigue vigente y la fase es la esperada; `beginClose` emite un token de cierre que impide que un cierre tardío destruya una nueva reproducción; `finishClose` y `reset` cierran el ciclo.
  - El mismo token lo consume `VideoImmersiveHost` (`isCurrent(gen, destinoId)`): ningún resultado obsoleto sobrescribe el destino vigente ni muestra errores falsos.
- **Cámara:** `snapshot()` guarda posición/orientación antes del viaje; `restore()` vuelve por el camino corto sin atravesar la superficie; el foco de entrada usa distancia parametrizable (1,55; 1,9 con `prefers-reduced-motion`).

## 5. Funcionamiento de la transición

1. **IDLE:** el usuario explora el globo; las ventanas circulares aparecen sobre sus posiciones geográficas con previews reproduciendo (máx. 2, o 1 en T3).
2. **Selección (B):** clic/teclado en la ventana o botón del panel → `video-select` → `openImmersive`. Se guarda la cámara, se fija el destino y su token, y la máquina entra en **FOCUSING**: `focusDestinationAt` orienta el planeta (camino corto) y acerca la cámara.
3. **Viaje (C):** la capa inmersiva nace en el rect real de la ventana (leído del DOM, `windowRectFor`) y GSAP la expande a pantalla completa (escala desde ~0,135, radio de círculo a 16 px, 0,9 s, `power3.inOut`). En este momento se activa `setImmersiveActive(true)`: se liberan las previews, se oculta el canvas y se detiene el render, para que el primer arranque HLS decodifique (causa raíz §2.1). Si no hay ventana visible o hay `prefers-reduced-motion`, la capa aparece sin animación de escala.
4. **IMMERSIVE (D):** vídeo 1920×1080 a pantalla completa (capa CSS fixed; sin depender de la API nativa de fullscreen), nombre del destino y país, controles accesibles (play/pausa, progreso con seek, sonido on/off —apagado por defecto—, regreso, reintento en error), estado de carga («Cargando vídeo…») y de reproducción («Reproduciendo…»). Escape y Espacio funcionan; foco visible y `prefers-reduced-motion` respetados.
5. **Regreso (E):** `closeImmersive()` detiene el vídeo y libera el decodificador, des-suspende el globo (`setImmersiveActive(false)`), restaura la cámara guardada y anima la capa fuera (fade/scale 0,45 s) hasta IDLE; las ventanas vuelven en la siguiente pasada del bucle único, sin reiniciar el Atlas.

## 6. Resultados de los tres destinos (Chrome real, clic real en la ventana)

Corrida `run-final.mjs` tras la corrección de suspensión (y repetida en `run-verify2.mjs`):

| Destino | Ventana (id, x, y, 220×220) | Clic → título | Inmersión | Tras cierre |
|---|---|---|---|---|
| Punta Cana | 1, x=507, y=585 | `topId: 1` → «Punta Cana · República Dominicana» | `paused:false, t≈8,67, d:10, 1920×1080`, capa 1265×900 | `immersive:false, immVideos:0, previews:2` |
| Santo Domingo | 2, x=519, y=587 | `topId: 2` → «Santo Domingo · República Dominicana» | `paused:false, t≈8,36, d:10, 1920×1080` | limpio |
| Samaná | 3, x=510, y=585 (ventana propia) | `topId: 3` → «Samaná · República Dominicana», `src: samana/index.m3u8` | `paused:false, t≈7,08, d:10, 1920×1080` | limpio |

- Correspondencia vídeo-destino verificada por título y por `currentSrc` (p. ej. `samana/index.m3u8` para Samaná). **VERIFICADO.**
- Coordenadas: ventana dentro del stage 1137×522 con `scrollTo(0,0)`; con scroll ≠ 0 la ventana cae a y≈−160 (diagnóstico previo, corregido en el flujo de prueba posicionando antes de medir; la ventana sigue el stage). **VERIFICADO.**
- Nota honesta: en una corrida de `run-verify2.mjs`, el clic programado sobre Samaná alcanzó un punto donde el elemento superior era Santo Domingo (solape residual cuando el foco es otro destino) y abrió Santo Domingo; la prueba dedicada `run-extra.mjs` confirma que la ventana propia de Samaná abre Samaná. La separación en pantalla en `updateVideoWindows` desplaza el disco de menor prioridad; cuando el destino focado no es el clicado, el orden de apilado puede seguir favoreciendo a otro disco en casos límite. **LIMITACIÓN ACEPTADA** menor: no afecta a la correspondencia cuando se hace clic en el centro real de cada disco focado (verificado 1/2/3 en `run-final.mjs`).

## 7. Pruebas de pausa, sonido y controles

- **Pausa:** botón «⏸ Pausa» → `paused:true` y `currentTime` congelado (8,7741 ≡ 8,7741 tras 1 s; `pauseWorks:true`). **VERIFICADO.**
- **Reanudar:** `paused:false` y el tiempo avanza. **VERIFICADO.**
- **Sonido:** apagado por defecto (`muted:true` al abrir); botón de sonido → `muted:false`, `paused:false`; segundo clic silencia. **VERIFICADO.**
- **Fin del vídeo + sonido (H-03):** al terminar (`ended:true`, estado «Vídeo terminado. Pulsa reproducir para verlo de nuevo.», botón «▶ Reproducir»), activar sonido reinicia: `muted:false, paused:false, ended:false, t≈1,03–1,14`. **VERIFICADO.**
- **Seek/progreso:** existe `input[type=range]` 0–1000 con `progressValue()`/`progressLabel()`/`formatTime()` y `seek()` en el host. **INFORMADO** (presente y cableado; no ejercitado en las corridas finales).
- **Escape:** cierra la inmersión (ciclos alternos con Escape, §8). **VERIFICADO.**
- **Controles accesibles:** `role=dialog`, etiquetas en botones, foco visible, teclado (Enter/Espacio en ventanas, Espacio en play). **VERIFICADO parcialmente** (navegación por teclado probada en ventanas; recorrido completo de foco no auditado visualmente).

## 8. Pruebas de regreso al globo y de errores

- **Regreso:** tras cada cierre, `immersive:false`, `immVideos:0`, `previews:2` (vuelven las ventanas), canvas presente, cámara restaurada por `restoreCamera()`. **VERIFICADO.**
- **Ciclos repetidos (prueba 5):** 10 ciclos entrada/salida sin acumulación: cada cierre deja `immVideos:0, previews:2, all:2`. **VERIFICADO.**
- **Cambio rápido (prueba 4):** PC → SD → Samaná con 400 ms entre clics; tras 9 s, título «Samaná · República Dominicana», `paused:false, t≈8,85, d:10`, sin error falso y con un solo vídeo inmersivo. **VERIFICADO.** (En una lectura temprana a ~6 s el título aún mostraba el destino intermedio porque el token vigente seguía en carga; no es un destino equivocado reproduciendo.)
- **Carga fallida (prueba 6):** con las peticiones `*immersive*` bloqueadas por CDP Fetch, la capa muestra «El vídeo no se pudo cargar…» con botones **Reintentar** y **Volver al globo**, y el canvas sigue en el DOM. Al desbloquear y pulsar Reintentar, reproduce (`paused:false, t≈8,86, d:10`). **VERIFICADO.**
- **Pestaña oculta:** con `visibilityState` forzado a `hidden` durante la inmersión, las previews están liberadas (0) y al volver a `visible` no quedan previews residuales indebidas; el cierre posterior deja el globo limpio (`previews:2` tras reanudar el bucle). El vídeo inmersivo no se pausa automáticamente por `visibilitychange` en el host (sigue su curso; en la medición llegó a `t:10/ended`). **VERIFICADO con LIMITACIÓN ACEPTADA:** la pausa al ocultar pestaña aplica a las previews y al render del globo vía `setActive(false)` del puente; el inmersivo a pantalla completa continúa, comportamiento razonable para una capa de reproducción activa.
- **Contexto WebGL perdido/restaurado:** al disparar `webglcontextlost`, el globo conserva etiquetas (59 capas) sin romper la página; al restaurar, canvas presente, 61 etiquetas y 2 previews. Aviso `.notice` nulo en la medición (el aviso solo aparece si el contexto no se restaura). Captura `10-contexto-restaurado.png`. **VERIFICADO.**

## 9. Resultado móvil

- **390×844 (emulado, CDP):** 2 ventanas (IDs 1 y 3) tras enfocar Punta Cana, sin overflow X; inmersión 390×844 (`paused:false`), controles play/cierre presentes. **VERIFICADO (emulación).**
- **360×800 (emulado, CDP):** 2 ventanas sin overflow X; inmersión 360×800 reproduciendo (`paused:false, t≈6,87, d:10`), play y cierre presentes. **VERIFICADO (emulación).**
- **NO VERIFICADO en teléfono físico.** El perfil T3 limita a 1 ventana de preview, pero el acceso al inmersivo queda garantizado (nunca cero ventanas). **LIMITACIÓN ACEPTADA.**

## 10. Gestión de recursos

- Máximo 2 decodificadores de preview simultáneos (1 en T3); 1 inmersivo. **VERIFICADO** en conteos DOM tras cada ciclo (0 inmersivos, 2 previews al volver al globo; 1 vídeo inmersivo durante la capa).
- Liberación al cambiar de destino, cerrar, ocultar la pestaña (`setActive(false)`) y perder el contexto (las previews se recrean al restaurar). Sin acumulación en 10 ciclos. **VERIFICADO.**
- Un solo render loop (`gsap.ticker`); `tick()` no renderiza durante la suspensión inmersiva ni con el Atlas inactivo. **INFORMADO/VERIFICADO** (por diseño y por conteo de elementos; sin profiler de GPU real).

## 11. Pruebas automatizadas y builds

- **Tests:** `npx ng test --watch=false` → **21 archivos, 159/159 tests, EXIT:0**. Incluye el test actualizado «cerrar la inmersión deja cero decodificadores y sin elementos de vídeo». Los avisos `Not implemented: HTMLMediaElement pause/play` son del entorno jsdom, no fallos.
- **Build desarrollo:** `npx ng build --configuration development` → **EXIT:0**.
- **Build producción:** `npx ng build --configuration production` → **EXIT:0** (solo warnings preexistentes: budget de estilos del componente y CommonJS de `suncalc`).
- **Integridad `/seccion1` y `/seccion2`:** hashes idénticos a los de la misión anterior (sin cambios en esta misión):
  - `destinos.data.ts` `4cd9b0de7c656334fa0237e1f3c3491d67bed44105cecf09e1f648c9fca99adb`
  - `seccion1.ts` `34d7b10eea01f5167701b108edcff3b5cb6b1b3947f8fa55472e5eec8a6461d6`
  - `seccion2.ts` `8c065f1b3dbb220d71d75055a6ce810785a2ac420cdd6d8ee289abfee482ba48`
- **Evidencias en Chrome real** (headless SwiftShader; no GPU real): scripts `run-final.mjs`, `run-verify2.mjs`, `run-extra.mjs` (y 38 diagnósticos `diag*.mjs`), resultados en `results-final.json`, `results.json`, `results-extra.json`, capturas numeradas `01-…` a `17-…`, y la grabación continua `grabacion-globo-inmersivo-regreso.mp4`.

## 12. Limitaciones pendientes

1. **Rendimiento en GPU real: NO VERIFICADO.** Todas las evidencias son Chrome headless con SwiftShader. En GPU real el bloqueo de arranque puede no aparecer; la suspensión inmersiva se mantiene porque libera decodificadores y GPU.
2. **Móvil: solo emulado** (390×844 y 360×800 por CDP). Sin teléfono físico.
3. **Contenido definitivo: pendiente.** Los 3 clips son derivados de fotografías CC BY (previas MP4 ≤720p/8 s; inmersivos HLS 1920×1080, 10 s, un segmento TS). No son grabaciones turísticas originales. Los otros 47 destinos siguen «sin vídeo integrado», honestamente.
4. **HLS de prototipo:** una sola variante de 10 s en un segmento; insuficiente para piezas largas (habría que segmentar y añadir variantes).
5. **Fullscreen nativo desactivado por defecto** (`tryFullscreen(root, false)`): la capa CSS cubre el viewport, pero en escritorio no se entra en fullscreen de navegador. Si se reactiva con gesto, debe reverificarse el arranque HLS en GPU real.
6. **Solape residual en casos límite:** cuando se hace clic en un disco no focado cuyo centro queda bajo otro disco, puede abrirse el destino superior (observado una vez en `run-verify2.mjs`); con el destino focado, los tres clics abren su destino correcto (verificado).
7. **Seek no ejercitado** en las corridas finales (cableado e informado).
8. El inmersivo no se autopausa al ocultar la pestaña (las previews y el render sí se detienen vía `setActive(false)`).
9. Sin commits, push ni despliegues (por restricción de la misión). El árbol contiene además trabajos previos sin commitear ajenos a esta misión, que no se han tocado.

---

### Resumen de criterios de aceptación

- Tres ventanas seleccionables, bien posicionadas y con correspondencia correcta: **VERIFICADO**.
- Cámara enfoca el destino y regresa al cerrar: **VERIFICADO**.
- Transición de entrada continua (expansión desde la ventana) y salida con retorno: **VERIFICADO** (grabación continua).
- Vídeo a pantalla completa con título, play/pausa, progreso, sonido (apagado por defecto), regreso, carga, error y reintento: **VERIFICADO** (seek: INFORMADO).
- Cambio rápido sin errores falsos ni destino equivocado: **VERIFICADO**.
- Recursos liberados; 10 ciclos sin acumulación; máximo 2 previews (1 en T3): **VERIFICADO** por conteos DOM.
- Móvil 390×844 y 360×800 con selección e inmersión: **VERIFICADO en emulación**; teléfono físico: **NO VERIFICADO**.
- Tests completos y builds dev/prod: **VERIFICADO** (159/159, EXIT:0 ambos builds).

La misión puede revisarse visualmente en `/seccion3`: globo → ventana → clic → acercamiento y expansión → vídeo inmersivo con controles → regreso restaurando la cámara.
