# Arquitectura final — Atlas de Luz

Estado a 15 de diciembre de 2026. Refleja el código real, no la propuesta.

---

## 1. Capas

```
/seccion3 (Seccion3)                 ← sección, título, enjambre pausado
  └─ app-atlas-globe (AtlasGlobe)    ← anfitrión Angular: UI, estado, portal, vídeo
       ├─ AtlasBridgeService         ← única frontera Angular ↔ motor (una instancia)
       ├─ TimeController             ← un solo `simTime` (ms UTC) y modo de luz
       ├─ engine/globe-engine.ts     ← Three.js, cámara, render loop, escena
       ├─ engine/*                   ← piezas del motor (material, controles, etiquetas…)
       └─ immersive/portal-overlay   ← capa DOM/SVG del portal (sin renderer propio)
```

Dependencias y reglas que se conservan:

- **`three` solo dentro de `atlas/engine/`.** El anfitrión importa tipos, no la librería.
- **Un renderer por montaje.** `AtlasEngine.mount()` crea el `WebGLRenderer`; `dispose()` lo libera.
- **Un bucle de render.** `engine/frame-loop.ts` es el único `requestAnimationFrame` del globo.
- **Un ticker GSAP.** El del portal y las transiciones usan el ticker global de GSAP, no bucles propios.
- **Un `simTime`.** `TimeController` publica; el puente calcula el vector solar en `core/solar-engine`.
- **`VisibilityService` centralizado.** Publica `visible$`; la sección pausa y reanuda el enjambre con
  tokens de razón (`'atlas'`, `'hidden'`) y el puente detiene el render (`setActive`).
- **Estado de Angular serializable.** Señales con tipos simples; nada de objetos de Three en la UI.

## 2. Ciclo de vida de recursos

| Recurso | Propietario | Liberación |
|---|---|---|
| Geometrías de escena | `AtlasEngine.sceneRegistry` | `disposeAll()` antes de `buildScene()` y en `disposeScene()` |
| Material del globo / atmósfera / nubes | `sceneRegistry` | Igual que arriba; se reconstruyen por perfil |
| Texturas (día, noche, normales) | Registro de carga compartido | Se conservan entre perfiles; se liberan al desmontar |
| Render targets y framebuffers del postproceso | `AtlasPost` | `dispose()`; incluye su `quadGeometry` |
| Programas y shaders | `WebGLRenderer` | `renderer.dispose()` y `forceContextLoss()` al desmontar |
| Canvas | Anfitrión (lo inserta el motor en `container`) | Se retira con el motor |
| Listeners de resize/orientación/puntero | `globe-engine.ts` | Se quitan en `dispose()` (`canvasHandlers`) |
| Eventos de teclado | `AtlasGlobe` (`@HostListener`) | Los retira Angular al destruir el componente |
| Vídeos de ventana (preview) | `video-preview-host.ts` | Máximo 2 decodificadores; se pausan y liberan en inmersión |
| Vídeo inmersivo (HLS) | `video-immersive-host.ts` | `destroy()` al cerrar; pausa al ocultar la pestaña |
| Etiquetas DOM | `GeoLabelDomHost` | Se reutilizan por id; el contenedor se va con el escenario |
| Portal | `PortalOverlay` | `destroy()` en cada apertura y al desmontar; mata sus timelines |
| Tweens GSAP | `AtlasGlobe` | `kill()` en `ngOnDestroy` (viaje, cierre, ambiente) |

Regla respetada: nunca se llama `dispose()` sobre algo compartido en uso; las texturas y las capas
geográficas se reutilizan al cambiar de perfil y solo se liberan al desmontar.

## 3. Navegación

`MUNDO → PAÍS → DESTINO`, con espejo de estado en Angular (`navLevel`, `navCountry`) alimentado por
eventos del motor (`nav-country-entered`, `country-cleared`).

- **Mundo:** cámara a la distancia de encaje (`getFitDistance()`), etiquetas de países y líneas, sin
  círculos de destino.
- **País:** doble clic o búsqueda; el motor acerca, revela solo los destinos de ese país y emite el
  nivel. El panel cambia a «Lugares».
- **Destino:** selección sin abrir vídeo; marcador propio (`destinationDiagnostics().marker`).
- **Escape:** portal → país → resultados → regiones → menú geográfico → panel.

## 4. Portal y multimedia

- Portal en DOM/SVG con `clip-path` circular sobre el `<video>`: anillos, sello, arcos, rayos y
  partículas según perfil (`portalProfile(tier)`).
- Preview: `preview.mp4` H.264 ≤720p en ventanas circulares sobre el globo, máximo 2.
- Inmersivo: HLS (`immersive/index.m3u8`) ≤1080p; al abrirse se pausan y liberan los previews; al
  salir se recupera el preview.
- Iluminación ambiental: el canvas del globo pinta la luz del vídeo; si no hay motor, queda el póster.

## 5. Rendimiento por perfil

`resolvePerfTier(ancho, núcleos)` decide al montar; `applyTierChange()` reconstruye la escena con
liberación previa. Presupuestos por perfil en `engine/quality.ts` (densidad de estrellas, DPR, post,
nubes). DPR con tope 1,5 en T0/T1 (K-6). En resize, orientación o cambio de núcleos, el motor
reevalúa el perfil en caliente (ver §6).

## 6. Puntos de extensión y deuda conocida

- **Reevaluación de perfil en caliente (K-7):** implementada en `globe-engine.ts`
  (`maybeReevaluateTier`, `tryApplyPendingTier`, `applyTierChange`): histéresis de 40 px, estabilidad
  de 500 ms con temporizador propio (un solo `resize` basta), cooldown de 60 s entre cambios (el
  primer cambio no espera desde la carga) y evento `tier-changed` hacia el anfitrión. Conserva cámara
  (snapshot/restore), país, destino y selección; solo se reconstruye la escena cuando el perfil cambia.
  El encaje usa `fitDistanceForViewport(W, H, fov, franja)` y la hoja inferior reserva su franja con
  `setBottomInset(px)` (interpolada en el bucle único).
- **Pila superior (`.atlas-headstack`):** migas + destinos del país + destino seleccionado van juntos
  en un contenedor con scroll interno propio para no desbordar en pantallas bajas o con zoom 200 %.
- **Alternativa 2D:** lista por región con acceso a vídeo; no dibuja mapa.
- **Audio:** los derivados inmersivos de 7 destinos ya llevan su pista original; no hay carpeta de
  audio independiente en el repositorio.
- **Pruebas:** el acceso a diagnóstico usa `window.ng.getComponent`; no hay API pública de pruebas.

## 7. Archivos clave

| Ruta | Papel |
|---|---|
| `atlas-globe.ts` | Anfitrión: plantilla, señales, portal, vídeo, teclado, alternativa 2D |
| `bridge/atlas-bridge.service.ts` | Frontera única con el motor |
| `engine/globe-engine.ts` | Montaje, escena, bucle, navegación, etiquetas |
| `engine/planet-controls.ts` | Cámara, encuadre adaptativo (`fitDistanceForAspect`, `fitDistanceForViewport`), ventana de proyección para la hoja (`setViewport`, `setBottomInset`, `applyViewOffset`), límites |
| `engine/globe-material.ts` | Día/noche, atmósfera, crepúsculo |
| `engine/post-processing.ts` | Bloom/viñeta y sus recursos |
| `engine/geo-labels.ts` + `geo-label-dom.ts` | Selección y pintado de etiquetas |
| `immersive/portal-overlay.ts` | Portal de luz |
| `clips/video-*.ts` | Decodificadores de preview e inmersivo |
| `src/styles.scss` | Superficies de la shell de Atlas (panel, barra, hoja inferior, 2D) |
