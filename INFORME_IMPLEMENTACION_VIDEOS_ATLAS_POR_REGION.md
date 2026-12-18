# INFORME DE IMPLEMENTACIÓN — VÍDEOS DE ATLAS DE LUZ POR REGIONES GEOGRÁFICAS

Fecha: 9 de diciembre de 2026. Rama `main`, HEAD `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`.
Alcance ejecutado: exclusivamente `/seccion3`. Sin commits, sin push, sin despliegues, sin dependencias nuevas.

Estados usados en este informe: **VERIFICADO** (medido/ejecutado), **INFORMADO** (declarado por el
propietario/proyecto, no medido aquí), **NO VERIFICADO**, **DEFECTO**, **LIMITACIÓN ACEPTADA**.

La certificación legal del propietario sobre el contenido de los 50 destinos consta como **INFORMADO**
y no se reabre. La procedencia se verificó por archivo efectivamente integrado (§1).

---

## 1. Inventario real de archivos encontrados (VERIFICADO)

Búsquedas en todo el árbol (excluidos `node_modules/` y `dist/`):

| Búsqueda | Resultado |
|---|---|
| `**/*.mp4` | 0 archivos |
| `**/*.m3u8` | 0 archivos |
| `**/*.webm` | 0 archivos |
| `find public src` con `.mp4/.mov/.webm/.m3u8` | 0 archivos de vídeo |
| `public/` (19 archivos, `public/media` ≈ 8,6 MB) | solo fotos JPEG y datos geo/texturas |

Material existente relacionado con destinos (`public/media/destinos/`, 4 fotos con
`public/media/destinos/CREDITS.md`, Wikimedia Commons, CC BY 2.0 / CC BY-SA 3.0):

| Foto | Destino | Licencia documentada |
|---|---|---|
| `puntacana.jpg` | Punta Cana (ID 1) | CC BY 2.0 |
| `santodomingo.jpg` | Santo Domingo (ID 2) | CC BY 2.0 |
| `samana.jpg` | Samaná (ID 3) | CC BY 2.0 |
| `puertoplata.jpg` | Puerto Plata (no está en el catálogo oficial de 50) | CC BY-SA 3.0 |

Contratos leídos y respetados: `clips/clip.ts`, `clips/clips.data.ts` (`CLIPS = []` antes de esta
misión), `data/media-manifest.data.ts` (`mediaFor`, `clipStatusFor`, `isReproducible`),
`data/catalogo.ts`, `core/destino.ts` (`MediaKinds`), `core/perf-tier.ts`
(`MAX_PREVIEW_SLOTS = 2`, `MAX_IMMERSIVE_DECODERS = 1`), `bridge/atlas-events.ts` y
`bridge/atlas-bridge.service.ts`. DEC-008 (8–12 clips reproducibles en el prototipo) sigue vigente
como techo; esta misión integra 3.

**Veredicto del inventario:** antes de esta misión no existía ningún vídeo real en el proyecto.
Ningún destino podía declararse reproducible sin archivo ni reproducción comprobados.

### Material derivado e integrado en esta misión (VERIFICADO con ffprobe)

Derivados trazables a las fotos maestras anteriores, generadas con ffmpeg sin sobrescribir ningún
maestro. Carpeta: `public/media/atlas/videos/` (17 MB).

| Destino | Vista previa | Inmersivo | Duración | Formato verificado |
|---|---|---|---|---|
| Punta Cana (1) | `preview/puntacana-loop.mp4` (276 KB) | `immersive/puntacana/index.m3u8` + `seg000.ts` (3,8 MB) | previa 8 s / inmersiva 10 s | previa H.264 1080×720 ≤720p; inmersiva H.264 1920×1080 |
| Santo Domingo (2) | `preview/santodomingo-loop.mp4` (297 KB) | `immersive/santodomingo/index.m3u8` + `seg000.ts` (5,9 MB) | previa 8 s / inmersiva 10 s | previa H.264 964×720 ≤720p; inmersiva H.264 1920×1080 |
| Samaná (3) | `preview/samana-loop.mp4` (388 KB) | `immersive/samana/index.m3u8` + `seg000.ts` (5,7 MB) | previa 8 s / inmersiva 10 s | previa H.264 1082×720 ≤720p; inmersiva H.264 1920×1080 |

Las vistas previas llevan pista de audio silenciosa (`anullsrc`); la experiencia funciona sin audio
y el sonido solo se activa con acción explícita (§5). Los archivos maestros `public/media/destinos/*.jpg`
no se modificaron.

### Clasificación de los 50 destinos

| Clasificación | Cantidad | Detalle |
|---|---:|---|
| VIDEO DISPONIBLE Y VALIDADO | 3 | IDs 1 (Punta Cana), 2 (Santo Domingo), 3 (Samaná): archivo real + reproducción comprobada en Chrome (§9) |
| VIDEO DISPONIBLE, PENDIENTE DE VALIDACIÓN | 0 | Ninguno |
| SIN VIDEO | 47 | IDs 4–50: sin archivo de vídeo en el proyecto |
| VIDEO CON PROBLEMAS TÉCNICOS | 0 | Ninguno con archivo |
| LICENCIA O PROCEDENCIA PENDIENTE | 0 | Los 3 integrados documentan procedencia por archivo (`source` en `CLIPS` + `CREDITS.md` existente) |

Puerto Plata tiene foto licenciada pero **no** es destino del catálogo oficial de 50; no se integró
como vídeo de destino y no se inventó un ID.

---

## 2. Distribución de los 50 destinos por región (VERIFICADO)

El catálogo oficial (`destinos.data.ts`, sha256 `4cd9b0de…c99adb`, sin modificar) conserva su campo
`region` grueso: América 13, Europa 12, África 8, Asia 12, Oceanía 5. La clasificación en siete
regiones es una capa derivada en `data/regiones.ts` (no edita el catálogo ni el XLSX):

| Región geográfica | Destinos | IDs |
|---|---:|---|
| América del Norte | 3 | 6 Nueva York, 7 Banff, 50 Yosemite |
| América Central y el Caribe | 3 | 1 Punta Cana, 2 Santo Domingo, 3 Samaná |
| América del Sur | 7 | 4 Río de Janeiro, 5 Machu Picchu, 8–12 (Patagonia, Atacama, Uyuni, Torres del Paine, etc.) |
| Europa | 12 | según `region = Europa` del catálogo |
| África | 8 | según `region = África` del catálogo |
| Asia | 12 | según `region = Asia` del catálogo |
| Oceanía | 5 | según `region = Oceanía` del catálogo |
| **Total** | **50** | sin duplicar ni perder destinos |

Cada destino conserva ID oficial, nombre, coordenadas y zona horaria del catálogo (verificado por
test, §8). La subdivisión americana: República Dominicana → Central/Caribe; lat ≥ 23,5 → Norte;
7 ≤ lat < 23,5 → Central/Caribe; resto → Sur.

---

## 3. Destinos con vídeos integrados (VERIFICADO)

| ID | Destino | Región | Vista previa | Inmersivo |
|---:|---|---|---|---|
| 1 | Punta Cana · República Dominicana | América Central y el Caribe | `preview/puntacana-loop.mp4` | `immersive/puntacana/index.m3u8` |
| 2 | Santo Domingo · República Dominicana | América Central y el Caribe | `preview/santodomingo-loop.mp4` | `immersive/santodomingo/index.m3u8` |
| 3 | Samaná · República Dominicana | América Central y el Caribe | `preview/samana-loop.mp4` | `immersive/samana/index.m3u8` |

Solo estos tres son reproducibles (`reproducibleIds() = [1, 2, 3]`, test §8). Dentro del techo
DEC-008 (≤12).

## 4. Destinos que siguen sin material (VERIFICADO)

47 destinos sin archivo de vídeo real: IDs 4–50. En la interfaz aparecen como «Sin vídeo integrado»
en el panel de regiones. No se simula material: no hay vídeos de prueba presentados como reales ni
material de procedencia no verificable. Está pendiente el material audiovisual real de esos destinos
y, si se desea Puerto Plata como destino, su alta oficial en el catálogo (fuera de este alcance).

## 5. Arquitectura implementada (VERIFICADO)

Sin segundo motor, sin segundo render loop y sin gestor paralelo. Se reutilizan los contratos
existentes Angular ↔ `AtlasBridgeService` ↔ motor Three.js ↔ sistema de medios:

- **Clasificación regional** (`data/regiones.ts`): capa derivada pura; el catálogo oficial y el XLSX
  no se tocan. Siete regiones con `GEO_REGIONS`, `geoRegionOf()` y `destinosByGeoRegion()`.
- **Manifiesto** (`data/media-manifest.data.ts`): sigue siendo la única fuente de reproducibilidad.
  Añade validación de derivados (`isValidClip`, `isLoopPreviewUrl`, `isImmersiveUrl`): un clip
  `integrated` solo es reproducible con procedencia documentada (`source` en `Clip`), vista previa
  `.mp4` y/o inmersivo `.m3u8`. Sin procedencia o con formato inválido, `mediaFor()` no lo ofrece.
- **Catálogo de clips** (`clips/clips.data.ts`): 3 clips `integrated` trazables a sus fotos CC-BY.
- **Ventanas sobre el globo** (`clips/video-preview-host.ts` + motor): el host coloca `<video>`
  circulares proyectados con la cámara en el bucle único del motor (`updateVideoWindows()` en cada
  frame, con la misma clave de cuantización que las etiquetas). Máximo **2 decodificadores**
  (`MAX_PREVIEW_SLOTS`), solo los destinos reproducibles visibles en la cara del globo, con nombre
  del destino y país debajo. Liberación al salir de la cara visible, al pausar, al perderse el
  contexto WebGL y al destruir el motor (`pause`, quitar `src`, `load()`, `remove()`).
- **Puente** (`bridge/atlas-events.ts`, `bridge/atlas-bridge.service.ts`): eventos `video-preview` y
  `video-immersive`; métodos `focusDestination()` y `videoDiagnostics()`. El foco usa
  `PlanetControls.focusOn()` y lo consume el `update()` existente: no hay bucle nuevo.
- **Inmersión** (`clips/video-immersive-host.ts` + `AtlasGlobe`): un solo decodificador inmersivo.
  HLS nativo si `canPlayType` lo soporta; en Chrome, manifiesto + segmentos `.ts` vía MediaSource (sin
  dependencias nuevas); si nada de eso está disponible, el derivado de vista previa en el visor y,
  ente último caso, el póster con aviso (nunca un archivo inventado). Al cerrar: pausa, quita `src`,
  `load()`, revoca el object URL y devuelve el foco al globo. El sonido empieza apagado (`muted`) y
  solo cambia con el botón explícito.
- **Panel de regiones** (`AtlasGlobe`): colapsable («Regiones +/–»), sin invadir el globo: enfoca la
  cámara («Ver en el globo») o abre la inmersión («Ver vídeo»). Los estilos del panel y del visor van
  en `src/styles.scss` porque el presupuesto `anyComponentStyle` (8 kB) del build de producción lo
  exigía (§10); no se tocó `angular.json`.
- **Fallback sin WebGL:** intacto. Sin WebGL no hay globo ni ventanas (no hay motor), el panel sigue
  listando las regiones y los destinos sin vídeo se marcan igual; la inmersión puede abrirse desde el
  panel y un error de carga muestra póster sin romper la página. Cubierto por los tests jsdom sin
  WebGL y por la guarda de errores del host inmersivo (§8).

El globo sigue siendo el centro: no hay menú regional invasivo permanente ni lista de tarjetas
sustituyendo al globo; el momento solar y la iluminación no se alteraron.

## 6. Archivos creados y modificados (VERIFICADO, `git status`)

Creados:

- `src/app/pages/seccion3/atlas/data/regiones.ts`
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts`
- `src/app/pages/seccion3/atlas/clips/video-immersive-host.ts`
- `public/media/atlas/videos/preview/*.mp4` (3), `public/media/atlas/videos/immersive/*` (3×2)
- `evidencia-videos-atlas/` (capturas 01–05 y `chrome-audit-videos.mjs`)
- `INFORME_IMPLEMENTACION_VIDEOS_ATLAS_POR_REGION.md` (este informe)

Modificados (solo dentro de `/seccion3` y sus módulos de Atlas, más `src/styles.scss`):

- `src/app/pages/seccion3/atlas/data/media-manifest.data.ts` (validación de derivados y procedencia)
- `src/app/pages/seccion3/atlas/clips/clip.ts` (campo `source` obligado para reproducir)
- `src/app/pages/seccion3/atlas/clips/clips.data.ts` (3 clips integrados)
- `src/app/pages/seccion3/atlas/data/catalogo.spec.ts` (tests de 7 regiones, procedencia y 3/47)
- `src/app/pages/seccion3/atlas/atlas-globe.ts` (panel de regiones, visor inmersivo, Escape)
- `src/app/pages/seccion3/atlas/atlas-globe.spec.ts` (tests de liberación y de panel)
- `src/app/pages/seccion3/atlas/bridge/atlas-events.ts` y `bridge/atlas-bridge.service.ts`
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts` (ventanas en el bucle único, foco, liberación)
- `src/app/pages/seccion3/atlas/engine/planet-controls.ts` (`focusOn()` sobre el suavizado existente)
- `src/styles.scss` (estilos del panel/visor fuera del presupuesto de componente)

No tocados: `/seccion1`, `/seccion2`, el XLSX, `destinos.data.ts` y el resto de la arquitectura.
(El `git status` muestra modificaciones previas en seccion1/seccion2 anteriores a esta misión;
no se tocaron en esta misión — ver §10.)

## 7. Formatos y características de los vídeos (VERIFICADO con ffprobe)

| Derivado | Códec | Resolución | Duración | Nota |
|---|---|---|---:|---|
| Vista previa `*-loop.mp4` | H.264, yuv420p | alto 720 (≤720p) | 8 s | loop, `playsinline`, muted; pista de audio silenciosa |
| Inmersivo `*/index.m3u8` + `seg000.ts` | H.264 en TS | 1920×1080 (≤1080p) | 10 s | HLS VOD, un segmento de 10 s |

Los maestros JPEG de `public/media/destinos/` se conservaron sin cambios; los derivados son
trazables a ellos (`source` por clip). No se convirtieron ni sobrescribieron archivos maestros.

## 8. Resultados de pruebas y builds (VERIFICADO)

- **Tests automatizados:** `npx ng test --watch=false` → **159/159 en 21 archivos** (antes: 154).
  Nuevos: clasificación en 7 regiones cubre los 50 sin duplicar (Norte `[6,7,50]`, Central/Caribe
  `[1,2,3]`, Sur `[4,5,8,9,10,11,12]`, Europa 12, África 8, Asia 12, Oceanía 5); clip integrado solo
  reproducible con procedencia y formato válidos; `CLIPS` = 3 y reproducibles `[1,2,3]`, 47 sin vídeo;
  panel de regiones lista 50 ítems con 3 «Ver vídeo»; cerrar la inmersión deja 0 decodificadores y,
  tras destruir, 0 elementos `<video>` en el DOM. Los avisos `Not implemented: HTMLMediaElement…`
  son de jsdom (sin reproducción real), no fallos.
- **Builds:** desarrollo `EXIT:0`; producción `EXIT:0` (tras extraer los estilos del panel a
  `styles.scss`; queda solo el aviso preexistente de presupuesto 4 kB y el de `suncalc` CommonJS).
- **Correspondencia vídeo-destino y coordenadas:** cada clip declara `destinoId` oficial y el test
  «no existen referencias a destinos inexistentes» sigue en verde; las ventanas se proyectan desde
  `lat/lon` del catálogo (`destinoPosition`/`latLngToVec3`), sin coordenadas inventadas.
- **Límite de 2 previas:** el host corta a `MAX_PREVIEW_SLOTS` por prioridad; en Chrome se midieron
  exactamente 2 ventanas (Punta Cana y Samaná) y nunca más (§9).
- **`/seccion1` y `/seccion2` intactas en esta misión:** no se editaron (sus cambios en `git status`
  son previos). Hashes actuales: seccion1 `34d7b10e…461d6`, seccion2 `8c065f1b…ba48`.

## 9. Evidencias de reproducción real en Chrome (VERIFICADO)

Chrome headless real (`--use-gl=swiftshader --enable-unsafe-swiftshader`, CDP) contra
`http://127.0.0.1:57731/seccion3`. Script y capturas en `evidencia-videos-atlas/`.

- `01-globo-inicial.png`: globo listo; sin ventanas al entrar (no se cargan todos los vídeos).
- `02-panel-regiones.png`: panel con las 7 regiones; solo 3 destinos con botones de vídeo.
- `03-foco-puntacana-ventana.png`: foco a Punta Cana; ventanas circulares de Punta Cana y Samaná
  visibles sobre el Caribe con su nombre y país.
- `04-inmersiva-puntacana.png`: inmersión de Punta Cana al 1080p con el botón «Volver al globo».
- `05-tras-cerrar-inmersion.png`: tras cerrar, sin visor; el globo sigue.

Mediciones CDP de la misma sesión:

| Comprobación | Resultado |
|---|---|
| Al entrar | 0 vídeos de vista previa cargados |
| Tras enfocar Punta Cana | 2 ventanas: Punta Cana (`currentSrc …/puntacana-loop.mp4`, `paused:false`, `muted:true`, `loop:true`, 1080×720, t≈4,26 s) y Samaná (1082×720, t≈4,31 s) |
| Etiquetas de ventana | «Punta Cana · República Dominicana», «Samaná · República Dominicana» |
| Inmersión Punta Cana | `src …/immersive/puntacana/index.m3u8`, 1920×1080, `duration≈10`, `paused:false`, `muted:true`, `readyState:4`, estado «Sin audio…» |
| Tras cerrar | sin `.immersive` ni `.immersive-video`; quedan solo las 2 previas del globo; canvas y 52 etiquetas intactos |

## 10. Problemas encontrados y soluciones

1. **Sin ningún vídeo previo en el proyecto** (VERIFICADO): se integró solo material derivado de las
   fotos CC-BY existentes, con procedencia por archivo; el resto quedó «sin vídeo», sin simular.
2. **Primer derivado de vista previa a 1280 de ancho superaba 720p de alto** (854/956 px): se
   regeneró a alto 720 exacto. **Primer inmersivo era MP4 progresivo**: se convirtió a HLS
   (`.m3u8` + `.ts`) y se retiró el MP4 intermedio. Ambos son defecto corregido y reverificado.
3. **Build de producción por styles budget** (`anyComponentStyle` 8 kB): los estilos nuevos se
   movieron a `src/styles.scss`; `angular.json` no se tocó.
4. **Test antiguo que exigía `CLIPS = []`**: actualizado a 3 clips / 47 sin vídeo, manteniendo el
   techo DEC-008 (≤12).
5. `LIMITACIÓN ACEPTADA`: el HLS inmersivo usa una sola variante de 10 s (un segmento); correcto
   para el prototipo, insuficiente para piezas largas (ver §11).

## 11. Trabajo que queda pendiente

1. **Material real para los 47 destinos restantes** (IDs 4–50): maestros, derivados y licencias por
   archivo; al integrarlos, `CLIPS`/`mediaFor` los harán reproducibles sin tocar la infraestructura.
2. **DEC-008 (8–12 reproducibles)** no alcanzado: hay 3. Es el estado honesto con el material real
   disponible; no se rellenó con contenido de prueba.
3. **HLS real por pieza**: variantes múltiples (p. ej. 1080p/720p/480p), segmentos más cortos y
   manifiesto maestro; hoy cada inmersivo es un único segmento de 10 s.
4. **Rendimiento en GPU real**: las capturas de Chrome son SwiftShader; FPS y memoria con GPU real
   quedan **NO VERIFICADO**.
5. **Audio real**: las piezas actuales son mudas por construcción (foto derivada). Cuando exista
   material con sonido, debe seguir apagado por defecto (`muted`) y activarse solo por acción
   explícita, como ya implementa el visor.
6. **Puerto Plata**: tiene foto licenciada pero no es destino oficial del catálogo de 50; su alta
   requeriría decisión sobre el catálogo/XLSX (fuera de este alcance).

---

**Cierre:** infraestructura de vídeos por regiones implementada y probada con los recursos reales
disponibles (3 vídeos reproducibles en América Central y el Caribe; 47 destinos honestamente sin
vídeo). `/seccion3` queda verificable en el navegador. Se detiene aquí; no se inicia otra fase.
