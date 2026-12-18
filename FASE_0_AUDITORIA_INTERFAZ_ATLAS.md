# Fase 0 — Auditoría de estado de la interfaz de Atlas de Luz (`/seccion3`)

Fecha: 16 de diciembre de 2026. Modo: **solo lectura** (el único archivo creado es este documento).
Fuente de verdad: el código real. No se ha supuesto ninguna función a partir de la propuesta visual.

Estado de Git al iniciar la auditoría: rama `main`, HEAD `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`,
**17 archivos modificados (`M`) preexistentes** y **113 entradas sin seguimiento (`??`)**.
No se ejecutó ninguna operación de escritura en Git. No hay commit, push ni despliegue.

---

## 1. Matriz de funciones reales

| Función | Componente actual | Estado | Dependencias |
|---|---|---|---|
| Tiempo en vivo | `AtlasGlobe` (plantilla `.timebar` → `.modes` con botón «En vivo», reloj `.clock`, `TimeController` con `mode='live'` y `gsap.ticker` cada 1 s) | **Verificado y funcional.** Publica `simTime` (ms UTC) → `AtlasBridgeService.setSimTime` → `sunDirectionForInstant` → `engine.setSunDirection`. Los botones «Amanecer», «Atardecer» y «Noche» existen, pero **no cambian la iluminación**: `bridge.setMode()` solo guarda el valor y el motor no lo consume; solo congelan el reloj y actúan como etiqueta de afinidad. | `SimTime` (`TimeController`, `core/solar-engine.ts`), `AtlasBridgeService`, ticker GSAP |
| Tiempo simulado | `AtlasGlobe` (`.slider` rango 0–1439 min UTC, `<input type="date">`, botón «Ahora»; `TimeController.setSliderMinutes/setDate/setMode('live')`) | **Verificado y funcional.** No hay un indicador separado «En vivo / Simulado» conmutable: el estado se muestra en `.state`. El paso a simulado ocurre al mover el deslizador o la fecha. `«Ahora»` vuelve a `live`. | `SimTime`, `core/solar-engine.ts`, motor (`setSunDirection`), puente |
| Lugares | `AtlasGlobe`, pestaña `panelTab='lugares'`: `.destsearch` (buscador), `.regionspanel` (7 regiones), `.navcrumb` (Migas y pista «Doble clic en un país para entrar»), `.navdest` (destinos del país activo), `.selecteddest` (tarjeta de destino seleccionado, fuera del panel) | **Verificado.** La búsqueda recorre los **50 destinos** por nombre o país (`buscarDestinos`), no hay lista de países sin destinos. Las regiones son 7 (América del Norte, América Central y el Caribe, América del Sur, Europa, África, Asia, Oceanía) y listan destinos con «Ver en el globo» / «Ver vídeo». El panel de destinos del país solo aparece con `navCountry`. La tarjeta de seleccionado ofrece «Ver en el globo», «Ver vídeo» y «Quitar selección». | Navegación (`core/nav-level.ts`, eventos `nav-country-entered` / `nav-world-entered`), catálogo (50 destinos), `mediaFor`, motor (`enterCountry`, `exitToWorld`, `focusDestination`, `selectDestination`) |
| Mapa | `AtlasGlobe`, pestaña `panelTab='mapa'`: `.geopanel` con «Detalle geográfico» y `.presets` (**Cinemático, Geográfico, Exploración**), fila fija «Nombres de países: siempre activos», detalle de líneas, selector de intervalo de grilla (15/30/45/90°), país seleccionado con «Quitar», nota Natural Earth | **Verificado con matiz importante.** Los tres «presets» son **configuraciones de capas** (`applyGeoPreset`: nubes/fronteras/líneas/grilla/polos), **no modos de cámara ni de iluminación**. No existen «modo geográfico / cinemático / exploración» con comportamiento de cámara ni fotos de paisaje. No hay controles manuales de zoom ni de cámara en la interfaz (arrastre, rueda y dos dedos sobre el canvas). | Motor 3D (`setGeoState`, `engine/geo-layers.ts`, `cloud-layer.ts`), `core/geo-state.ts` |
| Capas | Escritorio/tablet: 3 interruptores directos en `.atlas-rail` (`role="switch"`: Nubes, Fronteras, Líneas). Móvil (≤640 px): la barra oculta esos 3 y muestra la pestaña **Capas** (`.decktab--capas`) con `.geo-switch` dentro del panel (Nubes, Fronteras, Líneas) | **Verificado.** Una sola función `toggleGeo()` alimenta ambas variantes; en cada ancho solo una está visible (`display: none` por CSS), pero ambas existen en el DOM. **Los nombres de países no son un interruptor apagable**: `normalizeGeoState` fuerza `labels: true` en todos los perfiles T0–T3 (regla permanente del propietario). `geo` persiste en la sesión de Angular (no en `localStorage`). | Escena (`geo-layers`, `cloud-layer`, `geo-label-dom`), `core/geo-state.ts`, puente (`setGeoState`) |
| Portal | `immersive/portal-overlay.ts` (`PortalOverlay`) + `immersive/immersive-machine.ts` (`ImmersiveMachine`) invocados desde `AtlasGlobe.openImmersive()` | **Verificado.** El portal **no es una pantalla ni un botón independiente**: es la animación de entrada al vídeo (fases `focusing → opening → immersive`). Se abre al pulsar «Ver vídeo» o una ventana circular de vista previa del país (`VideoPreviewHost` → evento `video-select`). Perfil por tier (`portalProfile`). En el nivel mundo no hay ventanas ni marcadores; dentro de un país hay hasta 2 vistas previas circulares (1 en T3). | Destino (catálogo + `mediaFor`), motor (`saveCamera`, `focusDestinationAt`, `setImmersiveActive`, `restoreCamera`), GSAP, `QualityProfile`/tier |
| Video | `<video class="immersive-video">` dentro de la plantilla de `AtlasGlobe`; `clips/video-immersive-host.ts` (HLS `.m3u8`); controles `.immersive-controls` (play, progreso, sonido, reintentar, ambiente); iluminación ambiental (`engine/ambient-light.ts`, `ambient-palette.ts`) | **Verificado.** 50 clips `integrated` derivados de `videos-reales.data.ts` (50 asociaciones). `public/media/atlas/videos/` tiene 50 carpetas, 50 `preview.mp4` + 50 `immersive/index.m3u8` + 50 pósteres (más segmentos `.ts`): 423 archivos. El vídeo se pausa al ocultar la pestaña y se libera el decodificador al cerrar. Derechos de los 50 vídeos: **PENDIENTE DE AUTORIZACIÓN** (`MATRIZ_MULTIMEDIA_Y_DERECHOS`). | Multimedia (`media-manifest`, `videos-reales`, `clips`), `VisibilityService`, motor (suspensión y ambiente), `MotionPreferenceService` |
| Calidad | **No existe `QualityService`.** La calidad real es: `core/perf-tier.ts` (`resolvePerfTier(ancho, núcleos)` → T0–T3), `engine/quality.ts` (`QUALITY_PROFILES`), reevaluación en caliente en `globe-engine.ts` (`maybeReevaluateTier` / `applyTierChange`) y evento `tier-changed` que actualiza `AtlasGlobe.tier` (portal y ambiente) | **Verificado.** No hay selector manual de calidad en la interfaz: es automática por ancho y núcleos, con histéresis, cooldown y conservación de cámara/país/destino. La reducción de movimiento se respeta con `prefers-reduced-motion` (`MotionPreferenceService`), sin interruptor manual. La alternativa 2D aparece por `webgl-unavailable`, `error` o `context-lost`. | Motor, `core/perf-tier.ts`, `engine/quality.ts`, `MotionPreferenceService` |

---

## 2. Hallazgos por punto de la misión

### 2.1 Estructura Angular de `/seccion3`
- Ruta diferida `seccion3` → `Seccion3` (standalone, `src/app/pages/seccion3/seccion3.ts`), con `seccion3.component.ts` como alias.
- `seccion3.html`: etiqueta, título «Atlas de Luz», subtítulo «Explora el planeta a través de la luz» y `<app-atlas-globe>`.
- `Seccion3` pausa el enjambre del sitio (`SwarmService`), se suscribe a `VisibilityService` y anima el título con GSAP/ScrollTrigger.
- Todo el resto de la interfaz vive **dentro de `AtlasGlobe`** (`src/app/pages/seccion3/atlas/atlas-globe.ts`, 2382 líneas): plantilla inline, estilos inline y clase con señales. **No hay componentes separados para paneles, barra o portal.**
- Motor en `src/app/pages/seccion3/atlas/engine/` (Three.js solo aquí), lógica pura en `atlas/core/`, datos en `atlas/data/`, portal en `atlas/immersive/`, decodificadores en `atlas/clips/`.

### 2.2 Componente principal de interfaz
`AtlasGlobe` (`app-atlas-globe`), componente standalone con `providers: [AtlasBridgeService, TimeController]`. Contiene: escenario `.stage`, aviso `.notice`, alternativa 2D `.fallback2d`, pila `.atlas-headstack` (migas, destinos del país, destino seleccionado), capa inmersiva `.immersive`, barra `.atlas-rail`, panel `.controldeck` con pestañas Tiempo / Lugares / Mapa / Capas.

### 2.3 Paneles actuales
- **Panel contextual único** `#atlas-deck.controldeck`: solo uno abierto a la vez; se abre con la barra lateral y se cierra con la X (`toggleDeck`) o con el icono activo. Arranca abierto en escritorio y **plegado** en móvil o tablet vertical (`deckCollapsed` por `matchMedia`).
- Cabecera `.deckhead` con asa de arrastre en hoja inferior, título y cierre.
- Contenido según pestaña: Tiempo (`.timebar`), Lugares (`.destsearch` + `.regionspanel`), Mapa (`.geopanel` con presets y detalle), Capas (`.geopanel` con 3 `.geo-switch`).
- Fuera del panel: `.navcrumb`, `.navdest`, `.selecteddest` (pila superior) y `.atlas-rail` (barra de iconos).

### 2.4 Barra de navegación
- En la interfaz del atlas: `.atlas-rail`, barra lateral izquierda en escritorio y tablet horizontal (iconos de 48 px con tooltip; en táctil, nombre bajo el icono). En móvil (≤640 px) y tablet vertical pasa a barra inferior horizontal de 4 pestañas (Tiempo, Lugares, Mapa, Capas); en escritorio la pestaña Capas está oculta (`display: none`) porque las 3 capas son interruptores directos en la barra.
- Migas de nivel: `.navcrumb` con botón «Mundo», país actual, destino actual o la pista «Doble clic en un país para entrar». No hay indicador tipo cápsula «Mundo» con punto.
- Barra global del sitio (`Navbar` en `src/app/core/navbar/`): fija arriba, compartida con `/seccion1` y `/seccion2`. Indicadores `.page-dots` globales a la derecha. **No son específicos de `/seccion3`.**

### 2.5 Controles de tiempo
- Solo dentro de la pestaña Tiempo: 4 botones de modo (`En vivo`, `Amanecer`, `Atardecer`, `Noche`), reloj `HH:MM` UTC, etiqueta «En vivo / Simulado», deslizador de minutos UTC (0–1439), campo de fecha, botón «Ahora», región `aria-live` para anuncios.
- No hay indicador de zona horaria, ni hora local, ni posición solar visible en la interfaz, ni tarjetas de fecha/hora separadas.
- `catalogo.ts` ya expone `destinoSolarState(id, instante)` y `destinoTimeZone(id)` (sin uso en la plantilla actual).

### 2.6 Controles de mapa y capas
- Mapa: «Detalle geográfico» (plegable), presets Cinemático / Geográfico / Exploración (cambian capas, no cámara), fila fija «Nombres de países: siempre activos», detalle de líneas solo si `geo().lines`, selector de grilla, país seleccionado con «Quitar», nota de Natural Earth.
- Capas: Nubes, Fronteras, Líneas geográficas. Nombres de países = siempre activo (no hay interruptor).
- No existen controles de zoom, vista 2D/3D, fullscreen de mapa ni selector manual de calidad.

### 2.7 Selección de países y destinos
- **Globo (motor)**: `handlePick` → raycast contra la esfera unitaria y `pointInCountry`. Doble clic sobre territorio (dos clics en <450 ms y <48 px sobre el mismo país) → `enterCountry`. Clic simple → `setSelection` (evento `country-selected`). Con un destino seleccionado, un clic fuera de ±44 px lo deselecciona.
- **Mundo → País**: `enterCountry(pais)` guarda cámara del mundo, fija `navLevel='country'`, acerca con `countryZoomDistance`/`catalogCountryFrame` (animación 1400 ms o instantánea con movimiento reducido, bloquea clics durante la animación), emite `nav-country-entered`. `exitToWorld()` vuelve a la pose mundial canónica (yaw 0.35, pitch 0.12, `getFitDistance()`) y emite `nav-world-entered`.
- **País → Destino**: `focusDestino(id)` selecciona y enfoca sin abrir vídeo (`focusDestination` + `selectDestination`); el motor emite `destination-selected` y pinta el marcador DOM. `clearSelectedDestino` emite `destination-cleared`.
- **Búsqueda / regiones / lista del país**: eligen destino (`chooseSearchResult`, botones «Ver en el globo» / «Ver vídeo»). «Ver vídeo» o clic en ventana circular → `openImmersive` (evento `video-select`). El vídeo **nunca** se abre por seleccionar un destino.
- **Países sin destinos en el catálogo**: `navdest-empty` («Este país no tiene destinos en el catálogo oficial»).
- Datos: 50 destinos en `data/destinos.data.ts`; 50 asociaciones en `data/videos-reales.data.ts`; `destinosByPais`, `destinosByGeoRegion`, `buscarDestinos`.

### 2.8 Portal y vídeo inmersivo
- Capa `.immersive` fija a pantalla completa (z-index 1300) con `.immersive-frame`, `.immersive-ambient`, `<video>`, cabecera con título y «Volver al globo», estado `role="status"`, controles (play, progreso 0–1000, tiempo, sonido, reintentar, ambiente) y panel de ambiente (intensidad, desenfoque, saturación, difusión).
- Portal: `PortalOverlay` (DOM/SVG, `clip-path` circular, anillos, sello, partículas; sin renderer ni bucle propio; `playIntro` → espera primer fotograma → `beginReveal` → `enterImmersive`; `close` recoge el paisaje).
- Máquina de estados `ImmersiveMachine`: `idle, focusing, opening, immersive, closing, error`; tokens para ignorar aperturas/cierres tardíos.
- `VideoImmersiveHost`: HLS, estado `idle/loading/playing/poster/error`, reproducción, sonido, seek, `pauseIfPlaying`, `close`, `destroy`. Desbloqueo de audio tras bloqueo de autoplay.
- Al abrir: `saveCamera`, `setImmersiveActive(true)` (oculta canvas y libera vistas previas), foco de cámara. Al cerrar: `setImmersiveActive(false)`, `restoreCamera`, devuelve foco al elemento anterior.
- Teclado: Escape cierra la inmersión; Espacio pausa/reanuda si el foco no está en control.

### 2.9 Estilos compartidos
- `src/styles.scss` (828 líneas): importación de Space Grotesk y Playfair Display; tokens `:root` de la identidad (`--adl-abyss #030817`, `--adl-ocean-deep #082C43`, `--adl-ocean-energy #087E91`, `--adl-bio #39D6D0`, `--adl-ice #A7DCE5`, `--adl-gold #d4a857`, superficies, bordes, `--adl-blur: 14px`, radios) y estilos de la shell global (cursor propio, `.page-dots`, `.skip-link`, `.scroll-indicator`, `.t-panel`).
- Desde la línea ~190 hasta el final: estilos de la interfaz de Atlas fuera del encapsulado del componente (`.regionspanel`, `.immersive*`, `.portal*`, `.controldeck`, `.deckhead`, `.destsearch`, `.selecteddest`, `.navcrumb`, `.navdest`, `.atlas-ui`, `.atlas-headstack`, `.atlas-rail`, `.rail-*`, `.geo-switch`, `.fallback2d` y media queries responsive). Motivo documentado: presupuesto `anyComponentStyle`.
- `seccion3.scss` (72 líneas): sección, título, subtítulo, zoom 200 % y movimiento reducido.
- `atlas-globe.ts` tiene estilos inline (`.stage`, `.notice`, `.timebar`, `.modes`, `.clockrow`, `.geopanel`, `.geo-*`, `.preset`, `.switch`, `.sr-only`). El build avisa que superan el presupuesto de 4 kB (7,76 kB).
- Hay duplicación de `backdrop-filter: blur(14px)` y bordes/fondos repetidos en lugar de usar los tokens en todos los casos.

### 2.10 Comunicación Angular ↔ `AtlasBridgeService`
- `AtlasBridgeService` (`atlas/bridge/atlas-bridge.service.ts`) es la única frontera; una instancia por `AtlasGlobe` (no `providedIn: 'root'`); importa `three` solo a través de `import('../engine/globe-engine')` diferido.
- **Angular → motor**: `mount(container, {tier, reducedMotion})`, `setActive(bool)`, `setSimTime(ms)` (calcula vector solar y llama `engine.setSunDirection`), `setMode(mode)` (solo guarda; sin efecto en el motor), `setGeoState(state)`, `clearCountry()`, `enterCountry(pais)`, `exitToWorld()`, `refreshLabels()`, `setBottomInset(px)`, `focusDestination(id)`, `selectDestination(id)`, `clearDestinationSelection()`, `saveCamera()`, `restoreCamera()`, `setImmersiveActive(bool)`, `attachAmbient(host, video)`, `detachAmbient()`, `setAmbientOpacity(v)`, `setAmbientParams(p)`, `focusDestinationAt(id, dist)`, `dispose()`, más diagnósticos de solo lectura (`navDiagnostics`, `pickDiagnostic`, `frameDiagnostics`, `labelDiagnostics`, `destinationDiagnostics`, `videoDiagnostics`, `ambientDiagnostics`) y `currentMode()`.
- **Motor → Angular** (`atlas/bridge/atlas-events.ts`): `ready`, `webgl-unavailable`, `context-lost`, `context-restored`, `error`, `country-selected`, `country-cleared`, `nav-country-entered`, `nav-world-entered`, `video-preview`, `video-select`, `destination-selected`, `destination-cleared`, `video-immersive`, `tier-changed`.
- El puente guarda el último `simTime`, `geoState`, `pendingDestinoId` y `mode` para aplicarlos si el motor aún no existe al montar.

### 2.11 Dependencias del motor Three.js con la interfaz
1. **Contenedor**: `mount(this.stage.nativeElement, …)`; el motor inserta el `<canvas>` dentro de `.stage`, mide `container.clientWidth/Height` y usa `ResizeObserver` sobre el contenedor + `window.resize`. `.stage` debe seguir siendo `position:absolute; inset:0` y cubrir el escenario.
2. **Etiquetas DOM**: `GeoLabelDomHost` crea `<span class="atlas-label">` y `.atlas-destination-marker` dentro del contenedor del canvas, con estilos en línea (no dependen de clases de componente).
3. **Evitación de paneles por etiquetas** (`globe-engine.ts` ≈1379–1382): busca en `host = container.closest('app-atlas-globe')` los selectores **`.navcrumb`, `.controldeck`, `.atlas-rail`** y usa sus rectángulos como obstáculos. **Si se renombran esas clases, las etiquetas volverán a quedar debajo de los paneles.**
4. **Reencuadre de hoja inferior**: `AtlasGlobe.syncBottomInset()` mide `document.querySelector('.controldeck')` y el canvas, y llama `bridge.setBottomInset(alto)` → `PlanetControls.setBottomInset`/ventana de proyección. Depende de la clase `.controldeck` y de los `matchMedia` de móvil/tablet vertical.
5. **Clase de canvas ambiental**: `styles.scss` define `.atlas-canvas--ambient`; el motor añade esa clase al canvas cuando pinta la luz ambiental en `.immersive-frame`.
6. **Vistas previas**: `VideoPreviewHost` añade ventanas circulares al contenedor del escenario, con `pointer`/teclado; clic → `video-select`.
7. **Ciclo de vida**: `setActive(false)` libera vistas previas y pausa el render; `setImmersiveActive(true)` oculta canvas, libera previas y detiene el render; al desactivar restaura.
8. **Membresía**: el motor emite eventos que la UI espeja (`navLevel`, `navCountry`, `selectedDestinoId`, `selectedCountry`, `ready`, `fallback2d`, `tier`). La UI no debe convertirse en una segunda fuente de verdad de esos estados.

### 2.12 Estados, eventos y callbacks que no deben romperse
- **Señales de `AtlasGlobe`**: `ready`, `notice`, `fallback2d`, `geo`, `geoOpen`, `activePreset`, `selectedCountry`, `navLevel`, `navCountry`, `destinosDelPais`, `regionsOpen`, `panelTab`, `deckCollapsed`, `selectedDestinoId`, `selectedDestino`, `searchQuery`, `searchOpen`, `searchActiveIndex`, `searchResults`, `immersiveOpen`, `immersiveDestinoId`, `immersiveTitle`, `immersiveState`, `immersiveMuted`, `soundOn`, `ambientOn/Intensity/Blur/Saturation/Diffusion/PanelOpen/Opacity/Palette/Image`, `playback`, `immersivePhase`, `immersiveRadius`, `announcement`.
- **Métodos de UI que las pruebas usan directamente** (no eliminar sin actualizar `atlas-globe.spec.ts` y `time-controller.spec.ts`): `onMode`, `onSlider`, `onDate`, `onNow`, `toggleDeck`, `onRailTab`, `setPanelTab`, `toggleGeo`, `onPreset`, `onGeoToggle`, `onGeoStep`, `toggleGeoPanel`, `toggleRegionsPanel`, `toggleGeoPanel`, `goToCountry`, `goToWorld`, `focusDestino`, `focusSelectedDestino`, `clearSelectedDestino`, `chooseSearchResult`, `onSearchInput`, `onSearchKeydown`, `clearSearch`, `openImmersive`, `closeImmersive`, `retryImmersive`, `togglePlay`, `toggleSound`, `toggleAmbient`, `onSeek`, `onEscape`, `onKeyDown`, `onDocumentClick`, `auditDiagnostics`, `destinationShellDiagnostics`, `navShellDiagnostics`, `immersiveMachineDiagnostics`.
- **Cascada de Escape** (orden actual, probado): inmersión → país → resultado de búsqueda → regiones → menú geográfico → panel plegado. Espacio = play/pausa en inmersión (salvo foco en control). Flechas/Enter en búsqueda. Clic fuera cierra búsqueda y menú geográfico.
- **Ciclo de vida**: `ngOnDestroy` mata tweens, destruye portal y host, detiene el reloj, desuscribe, llama `bridge.dispose()`; `Seccion3` libera suscripción de visibilidad y motivos del enjambre. `ngOnInit`/`ngAfterViewInit` monta motor, suscribe reloj, aplicación de `geo`, `mode`, y `visibility`.

---

## 3. Inventario de funciones reales (resumen)

| Grupo | Funciones reales hoy |
|---|---|
| Tiempo | Reloj en vivo (1 s, GSAP ticker único), hora simulada por deslizador (minutos UTC del día), fecha UTC, botón «Ahora», anuncio accesible. Cálculo solar real por instante (`solar-engine`) e iluminación dinámica del globo. Modos «Amanecer/Atardecer/Noche» son solo etiqueta/afinidad sin efecto en la iluminación. |
| Lugares | Búsqueda de los 50 destinos (por nombre o país, con tildes/mayúsculas, teclado ↑↓/Enter y lista accesible), 7 regiones con sus destinos, nivel país con lista de destinos, tarjeta de destino seleccionado («Ver en el globo», «Ver vídeo», «Quitar»), ventanas circulares de destinos dentro del país (máx. 2; 1 en T3). |
| Mapa | Presets de capas (Cinemático = nubes del usuario, sin fronteras/líneas/grilla/polos; Geográfico = fronteras + líneas + polos, sin grilla; Exploración = Geográfico + grilla), intervalo de grilla 15/30/45/90°, país seleccionado y «Quitar», nota cartográfica. |
| Capas | Nubes, Fronteras, Líneas geográficas (interruptores reales); nombres de países siempre activos; estado por fuente única `geo-state`. |
| Exploración | Mundo (arrastre/rueda/dos dedos; etiquetas; sin marcadores) → doble clic en país → país (zoom 1400 ms, ventanas de vista previa) → seleccionar destino (marcador, sin abrir vídeo) → «Ver vídeo» / ventana → portal animado → vídeo inmersivo con controles y luz ambiental → Escape/«Volver al globo» restaura cámara y foco. |
| Calidad y accesibilidad | Perfiles automáticos T0–T3 y cambio en caliente; respeto de `prefers-reduced-motion`; alternativa 2D por lista (sin WebGL o contexto perdido); teclado (Tab, Enter/Espacio, Escape, flechas en búsqueda); estado de error con reintento; regiones `aria-live` de anuncio; objetivos táctiles ≥44 px; zoom 200 % con scroll vertical y hoja inferior. |
| Multimedia | 50 asociaciones destino↔vídeo real (MP4 vista previa + HLS inmersivo + póster), 423 archivos presentes; derechos pendientes; sin audios integrados (0 archivos de audio en `public`). |

---

## 4. Riesgos de regresión del rediseño

1. **Motores y ciclo de vida** (crítico): crear un segundo renderer, bucle `requestAnimationFrame`, ticker GSAP, reloj `simTime` o importar `three` fuera de `atlas/engine/` rompe las garantías del proyecto. Toda animación nueva debe usar GSAP con el ticker global y limpiar tweens/listeners al destruir.
2. **Selectores acoplados al motor**: `.stage`, `.navcrumb`, `.controldeck`, `.atlas-rail`, `.atlas-canvas--ambient` y la clase `.immersive-frame` los consulta el motor o el anfitrión para etiquetas, reencuadre y luz ambiental. Si el rediseño cambia la estructura, hay que mantener esos ganchos o actualizar el motor de forma coordinada (lo segundo exige autorización si toca `engine/`).
3. **Doble fuente de verdad**: reflejar `navLevel`, `navCountry`, `selectedCountry`, `selectedDestinoId`, `geo`, `immersivePhase` en nuevos componentes sin pasar por las señales actuales duplicaría estado y rompería la sincronización con el motor.
4. **Selección y apertura**: si un destino abre el vídeo al seleccionarlo, o si un país entra con un clic simple, se rompe el flujo verificado Mundo → País → Destino → Portal → Vídeo y la regresión de las pruebas.
5. **Portal**: no es una pantalla; convertirlo en un paso intermedio cambia el flujo del producto y `ImmersiveMachine`. Requiere decisión explícita del usuario.
6. **Capa «Nombres de países»**: la propuesta visual la muestra como interruptor apagable. La regla permanente vigente prohíbe apagarla en todos los perfiles. Mostrarla apagable sin cambio de regla crea una función ficticia y contradice las pruebas (`geo-state.spec.ts`, `quality*.spec.ts`).
7. **Presets como «Modo de mapa»**: presentarlos como modos de cámara/vista con imágenes de paisaje promete algo que no existe. Solo cambian capas.
8. **Presets solares**: «Amanecer/Atardecer/Noche» no afectan la iluminación; eliminarlos no quita ninguna función real, pero hay que actualizar `TimeController`, `LightMode` (usado por `TimeController.mode`, `bridge.setMode`, pruebas y `light-classifier` si aplica) sin dejar estado muerto ni romper tipos compartidos. Conviene verificar si `LightMode` se usa en otros archivos antes de recortar el tipo.
9. **Responsive y hoja inferior**: `syncBottomInset` y `onDeckDragStart` dependen de `matchMedia`, de `.controldeck` y de la estructura de la cabecera; cambiar umbrales o nombres exige recuento de encuadre (solape 0 %) y pruebas `planet-controls.spec.ts`/hoja inferior.
10. **Escape y foco**: la cascada actual está probada; nuevos paneles deben integrarse en el orden sin interferir con el foco del portal ni con la devolución de foco (`previousFocus`).
11. **Visibilidad y pestaña oculta**: no duplicar listeners de `visibilitychange` (usar `VisibilityService`); la suspensión del motor y la pausa del vídeo dependen de ello.
12. **Estilos globales**: `src/styles.scss` lo comparten las tres secciones; tocar los tokens o clases globales (`.page-dots`, cursor, navbar) puede afectar `/seccion1` y `/seccion2`. El bloque de Atlas empieza tras el comentario de `.regionspanel`.
13. **Derechos y medios**: no publicar ni reordenar vídeos, no integrar audios, no tocar las 50 asociaciones ni el catálogo.
14. **Archivos preexistentes**: 17 archivos `M` y 113 entradas `??` (más este documento) no deben descartarse ni sobrescribirse a ciegas; antes de editar hay que revisar `git diff` de los archivos que se vayan a tocar.
15. **Móvil y zoom 200 %**: la barra actual usa dos filas por debajo de 300 px y la hoja se apoya encima; un rediseño con barra inferior de 4 pestañas debe conservar objetivos ≥44 px y evitar scroll horizontal.
16. **Presupuesto de estilos**: el componente ya supera el presupuesto de 4 kB; añadir estilos en `atlas-globe.ts` empeorará el aviso. Los estilos nuevos de shell deberían ir en `src/styles.scss` o en componentes nuevos con su propio presupuesto.

---

## 5. Dependencias con el motor 3D (resumen operativo)

- Montaje sobre `.stage`; tamaño y `ResizeObserver` sobre el contenedor.
- Vector solar desde `simTime` (nunca desde la UI directamente ni desde el modo de luz).
- `setGeoState` → capas 3D (`geo-layers`, `cloud-layer`) y etiquetas (`geo-label-dom`).
- Navegación: `enterCountry`, `exitToWorld`, `focusDestination`, `focusDestinationAt`, `selectDestination`, `clearDestinationSelection`; eventos `nav-*`, `country-*`, `destination-*`.
- Inmersión: `saveCamera`, `restoreCamera`, `setImmersiveActive`, `attachAmbient`, `detachAmbient`, `setAmbientOpacity`, `setAmbientParams`.
- Encuadre: `setBottomInset`, `refreshLabels`, `frameDiagnostics`.
- Ciclo: `mount`, `setActive`, `dispose`, `tier-changed`, `ready`, `webgl-unavailable`, `context-lost/restored`, `error`.
- La UI no accede a Three, ni a la escena, ni a objetos del motor: todo pasa por `AtlasBridgeService`.

---

## 6. Propuesta de organización de los cuatro paneles

Premisa: un **único panel contextual abierto a la vez** (salvo excepción documentada), barra de herramientas con iconos y nombres, cierre visible, conservación del estado de navegación y selección al cerrar/reabrir, sin bloquear el globo ni reconstruir la escena.

- **TIEMPO**
  - Conmutador real «En vivo / Simulado» derivado de `clock.isLive()`: en vivo, el reloj sigue la hora real; simulado, se habilita la edición. Para pasar a simulado, el primer cambio de hora/fecha sale de `live`. No hay botón de modo solar.
  - Hora UTC y fecha del instante simulado; «Ahora» vuelve a `live` (y anuncia con `aria-live`).
  - Controles de fecha y hora (deslizador de minutos 0–1439 y campo de fecha) **solo activos en simulado**; en vivo, deshabilitados o sustituidos por texto con explicación.
  - Referencia temporal: zona horaria de referencia. Hoy el reloj es UTC (`TimeController` fija UTC). Para mostrar zona local del destino o del usuario hay que derivarla con `destinoTimeZone` / `Intl` y decidir si es solo informativa; no debe alterar el `simTime` único.
  - Posición solar informativa: se puede calcular con `core/solar-engine.ts` (y `catalogo.destinoSolarState` para el destino seleccionado) sin tocar el motor. Es una función nueva de presentación, no un selector.
  - Se eliminan «Amanecer», «Atardecer» y «Noche»: no tienen efecto de iluminación y el plan los descarta.

- **LUGARES**
  - Buscador real sobre los 50 destinos (`buscarDestinos`) con lista accesible y teclado actual; el placeholder debe decir «Buscar destino o país» (hoy busca destinos por nombre o país; no busca países sin destino).
  - Regiones: las 7 reales (`GEO_REGIONS`). Al elegir una región, mostrar sus destinos; el botón por destino mantiene «Ver en el globo» y «Ver vídeo» (selección ≠ vídeo).
  - País: lista de destinos del país activo (`navdest`) con el mismo patrón; entrada por doble clic en el globo o por búsqueda/región. El nivel Mundo muestra la pista de doble clic.
  - Destino seleccionado: tarjeta persistente (`selecteddest`) con nombre, país, «Ver en el globo», «Ver vídeo» (si `hasVideo`), «Quitar». No incluir descripciones ni fotos inventadas: no existen en el catálogo (hay `descripcion` y `fuente` en el dato; si se muestran, deben ser las del catálogo y verificarse su licencia).
  - Indicador de nivel (Mundo / País / Destino) en la cabecera o migas, sin duplicar estado.

- **MAPA**
  - Los tres presets reales, honestamente etiquetados: **Cinemático, Geográfico, Exploración** como configuraciones de capas (describir qué activan: cinemático sin fronteras/líneas/grilla/polos; geográfico con fronteras+líneas+polos; exploración añade grilla), no como modos de cámara. Si se prefiere un nombre, «Vista de capas» o «Configuración rápida» dentro de MAPA/CAPAS, sin duplicar con CAPAS.
  - «Detalle geográfico» con el estado del país seleccionado y botón «Quitar», detalle de líneas cuando corresponda, intervalo de grilla (15/30/45/90°) y nota cartográfica.
  - No crear «vista real del planeta» con foto ni botones de zoom/cámara que no existan.

- **CAPAS**
  - Un único espacio con los interruptores reales: **Nubes, Fronteras, Líneas geográficas** (y, si se separa el detalle, intervalos de grilla como propiedad de Líneas).
  - **Nombres de países**: mostrarlo como estado informativo «Siempre activo» (no como interruptor apagable) salvo autorización expresa para cambiar la regla permanente.
  - Estado visual claro activado/desactivado con `role="switch"` y `aria-checked`; en escritorio y móvil el mismo conjunto, sin duplicar los interruptores entre barra y panel (hoy conviven ocultos por CSS).
  - Eliminar la duplicidad actual: los presets de MAPA y los interruptores de CAPAS comparten `geo-state`; separar presentación sin crear dos fuentes.

---

## 7. Archivos que probablemente deberán modificarse en fases siguientes

| Archivo | Motivo |
|---|---|
| `src/app/pages/seccion3/atlas/atlas-globe.ts` | Plantilla y señales de la interfaz (paneles, barra, tiempo, lugares, mapa, capas). Conservar ganchos `.stage`, `.controldeck`, `.navcrumb`, `.atlas-rail` o coordinar el cambio con el motor. |
| `src/styles.scss` | Bloque de estilos de la shell de Atlas (desde `.regionspanel` hasta el final) y posiblemente tokens de identidad; no tocar la shell global ni `/seccion1`/`/seccion2`. |
| `src/app/pages/seccion3/seccion3.html` / `seccion3.scss` | Cabecera/identidad de la sección si la barra superior de la propuesta absorbe título y subtítulo; relación con la `Navbar` global que se debe confirmar. |
| `src/app/pages/seccion3/atlas/modes/time-controller.ts` | Retirar los modos `sunrise/sunset/night` y dejar `live`/simulado limpio; conservar `simTime` único, ticker GSAP y API de pruebas. |
| `src/app/pages/seccion3/atlas/bridge/atlas-bridge.service.ts` y `atlas-events.ts` | Solo si se agregan eventos o se retira `setMode`; evitar tocar el contrato sin necesidad. |
| `src/app/pages/seccion3/atlas/core/geo-state.ts` y `core/destino.ts` | Ajustar tipos (`LightMode`, presets) si se retiran modos; conservar regla `labels: true` y reglas de presets. |
| Posibles componentes nuevos de panel | Si se extraen TIEMPO / LUGARES / MAPA / CAPAS a componentes standalone con sus propios estilos; no necesarios para empezar y no deben crear estado duplicado. |
| `src/app/pages/seccion3/atlas/atlas-globe.spec.ts`, `modes/time-controller.spec.ts`, `core/geo-state.spec.ts` | Actualizar pruebas de UI al retirar botones solares y al nuevo panel; no debilitar las pruebas existentes de navegación, portal, vídeo, 2D, teclado y hoja inferior. |

**No deberían modificarse** en el rediseño sin autorización expresa: `atlas/engine/*`, `atlas/core/*` (salvo los tipos indicados), `atlas/data/*` (catálogo, manifiesto, regiones, búsqueda), `atlas/clips/*`, `atlas/immersive/*`, `atlas/bridge/*` (salvo necesidad contractual), `shared/*`, `core/navbar/*`, `app.component.html`, `seccion1*`, `seccion2*`, `public/media/atlas/*`, documentos y carpetas de evidencia.

---

## 8. Comprobaciones realizadas en esta fase

- Lectura de código de `/seccion3` (sección, `AtlasGlobe`, puente, eventos, núcleo, datos, motor, portal, hosts de vídeo, estilos inline y `styles.scss`, shell global `app.ts`, `app.component.html`, navbar, servicios compartidos).
- Recuentos verificados: 50 destinos; 50 clips `integrated`; 50 carpetas de vídeo; 423 archivos en `public/media/atlas/videos/` (50 jpg, 53 mp4, 53 m3u8, 266 ts, 1 md); 0 archivos de audio en `public`.
- Pruebas existentes documentadas en `evidencia-final-atlas/datos/test-final.log`: 28 archivos, 214/214 pruebas en verde (no se reejecutaron en esta fase de solo lectura).
- Auditorías previas revisadas: `ARQUITECTURA_FINAL_ATLAS_DE_LUZ.md`, `CIERRE_PENDIENTES_FINAL_ATLAS_DE_LUZ.md` (§9–§10), `PENDIENTES_EXTERNOS_Y_LIMITACIONES_ATLAS.md`, `MATRIZ_ACCESIBILIDAD_ATLAS_DE_LUZ.md` (resumen), `MATRIZ_MULTIMEDIA_Y_DERECHOS_ATLAS_DE_LUZ.md`.
- Git: rama `main`, HEAD `9c21ceb…`, 17 `M` preexistentes y 113 `??` antes de crear este documento; sin cambios en staging ni commits.

---

## 9. Veredicto

**El proyecto está preparado para iniciar el rediseño con condiciones.** La arquitectura está bien separada
(Motor Three.js ↔ `AtlasBridgeService` ↔ `AtlasGlobe`), las funciones reales están identificadas y
probadas, y no hace falta tocar el motor para reorganizar la interfaz. Pero hay que resolver antes
de la Fase 1 estos puntos, porque la propuesta visual incluye elementos que el producto no tiene o
que contradicen reglas vigentes:

1. **Modos de mapa**: los presets son configuraciones de capas, no modos de cámara. Hay que decidir si se presentan así (recomendado) o si se cambia su significado (requeriría tocar el motor y autorización).
2. **Nombres de países**: la propuesta lo muestra como interruptor apagable; la regla vigente lo fija siempre activo. Se propone mostrarlo como estado fijo. Cambiarlo exige autorización expresa.
3. **Portal**: hoy es la animación de entrada al vídeo, no una pantalla independiente. Confirmar si se mantiene así o si se autoriza un paso intermedio nuevo.
4. **Posición solar y zona horaria**: son datos reales calculables (`solar-engine`, `destinoTimeZone`), pero hoy no se muestran; se añadirán como información derivada sin crear un reloj nuevo.
5. **Presets solares**: se eliminarán «Amanecer/Atardecer/Noche» (decisión del plan; no tienen efecto de iluminación). Confirmar que se retiran también del tipo `LightMode` y de las pruebas asociadas.
6. **Cabecera e identidad**: la propuesta incluye barra superior con identidad; hoy hay `<h1>` de sección y una `Navbar` global compartida con `/seccion1` y `/seccion2`. Hay que acordar si la barra nueva sustituye solo la cabecera de la sección o si convive con la `Navbar` global, sin tocar las otras secciones.
7. **Panel principal único**: confirmar la regla «un panel abierto a la vez» y si la tarjeta de destino seleccionado y las migas permanecen visibles como contexto fuera de los paneles.
8. **Derechos y restricciones**: siguen en pie el bloqueo de publicación por derechos de los 50 vídeos, la prohibición de integrar audio y la prohibición de commit/push/despliegue. El rediseño no altera ninguna de esas condiciones.

Con esas decisiones confirmadas por el usuario, se puede autorizar la Fase 1 sin riesgo para el motor
ni para el catálogo.
