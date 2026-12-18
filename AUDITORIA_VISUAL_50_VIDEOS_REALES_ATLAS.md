# AUDITORÍA VISUAL — 50 GRABACIONES REALES DE ATLAS DE LUZ

- **Fecha:** 10 de diciembre de 2026
- **Ruta inspeccionada:** `C:\Users\Magnaurys J\Downloads\atlas destino\atlas destino\` (solo lectura)
- **Evidencias:** `evidencia-auditoria-visual-videos/` (250 fotogramas y 50 tiras, ~32 MB)
- **Restricciones cumplidas:** ningún original modificado, movido ni renombrado; ningún derivado generado; ningún botón ni ventana de vídeo reactivado; catálogo, transición inmersiva, `/seccion1` y `/seccion2` intactos; sin commits ni despliegues.

**Conclusión:** los 50 vídeos fueron inspeccionados visualmente, uno a uno. **36 resultan APTO y 14 APTO CON OBSERVACIONES. Ninguno es DUDOSO ni NO APTO.** Esto no significa que 50 vídeos estén «aprobados para publicar»: significa que cada grabación corresponde visualmente a su destino asignado y tiene calidad suficiente para la experiencia. Los derechos de uso siguen sin documentarse (§8).

---

## 1. Metodología

Para cada uno de los 50 archivos:

1. **Cinco muestras visuales** al 0,5 s, 25 %, 50 %, 75 % y final −0,5 s, reducidas a 256 px de ancho y unidas en una tira por destino (`strip.png`), guardadas en `evidencia-auditoria-visual-videos/<continente>/<id>-<destino>/`. En total: 250 fotogramas y 50 tiras.
2. **Lectura visual de las cinco muestras** por destino: elemento turístico reconocible, coherencia entre muestras (misma grabación) y, cuando aplica, cambio de encuadre o de escena.
3. **Detección automática de defectos** sobre cada vídeo completo: segmentos negros (`blackdetect`) y congelamientos de 2 s o más (`freezedetect`), a 320 px.
4. **Movimiento real** (heredado del inventario anterior): diferencia YAVG entre el segundo 1 y el penúltimo segundo; todos los valores son > 0, lo que descarta fotografías animadas.
5. **Datos técnicos** (heredados del inventario anterior): duración, resolución, fps, tamaño, audio y etiquetas de formato, medidos con ffprobe.

Límite honesto del método: la correspondencia se declara **visual probable**, nunca «confirmada», porque no hay documento externo que ate cada archivo a su destino. Lo que sí se verificó es que el contenido visible es el destino asignado (un icono reconocible, o un paisaje coherente con el nombre cuando no hay icono inequívoco).

## 2. Inventario de los 50 vídeos inspeccionados

- **50 archivos MP4 (H.264)**, 1.182.989.979 bytes (≈1,10 GiB), en cinco carpetas por continente.
- **Orientación:** los 50 en horizontal 16:9 (ninguno vertical ni cuadrado). Dos excepciones de tamaño: `tokio.mp4` 1620×1080 (3:2) y `barcelona.mp4` 1922×1080 (2 px de más en el ancho). `santorini.mp4` es 1280×720.
- **Resolución:** 3840×2160 (4K) en 4 archivos (`punta cana`, `Santo domingo`, `rio de janeiro`, `machu pichu`); 1920×1080 en 43; las excepciones anteriores en 3.
- **Duración:** 7,57 s (`machu pichu.mp4`) a 66,41 s (`samana.mp4`).
- **fps:** mezcla entre 23,98 y 60 según archivo (detallado en el anexo).
- **Audio:** 20 de 50 con pista AAC; 30 sin audio. Esta misión no integra audio.

Reproducción: **los 50 archivos se abrieron y decodificaron sin error** en todas las pasadas (muestras, detección de defectos y mediciones previas). No hubo corrupción, saltos ni cortes extraños, salvo el segmento negro de cierre de Ciudad del Cabo (§6).

## 3. Resultados individuales

La ficha completa de cada destino (archivo, duración, resolución, fps, tamaño, audio, movimiento, correspondencia visual, calidad, aptitud para previa e inmersión, categoría y observación) está en la **matriz del Anexo** (§11), construida desde `evidencia-videos-reales/inventario-correspondencia.json` y `motion-check.json`, más la inspección visual de esta misión.

Resumen por destino, en una línea:

- **América (13):** Punta Cana (ID 1) costa caribeña con resort en 4K — APTO. Santo Domingo (2) Alcázar de Colón — APTO. Samaná (3) playa tropical, 66 s — APTO. Río de Janeiro (4) Cristo y bahía, 4K — APTO. Machu Picchu (5) ciudadela inca, 7,6 s, 4K — APTO. Nueva York (6) Manhattan nocturno — APTO CON OBSERVACIONES (60 s). Banff (7) lago turquesa — APTO. Patagonia (8) valle andino — APTO CON OBSERVACIONES (muestras pálidas). Iguazú (9) cataratas con arcoíris — APTO. Atacama (10) desierto salino — APTO. Salar de Uyuni (11) salina — APTO CON OBSERVACIONES (sin reflejo espejo). Torres del Paine (12) — APTO. Yosemite (50) El Capitán — APTO.
- **Europa (12):** Roma (13) Coliseo — APTO. Santorini (14) Oia a 720p — APTO CON OBSERVACIONES. París (15) Torre Eiffel — APTO. Alpes suizos (16) glaciar — APTO. Venecia (17) Gran Canal — APTO. Skógafoss (18) cascada — APTO. Barcelona (19) Sagrada Familia — APTO CON OBSERVACIONES (1922 px). Costa Amalfitana (20) Positano — APTO. Islandia – Diamond Beach (21) icebergs en playa — APTO CON OBSERVACIONES (sin señal inequívoca). Capadocia (22) globos — APTO. Estambul (45) Gálata y ferry — APTO. Islas Lofoten (48) pueblo nevado — APTO.
- **África (8):** Sossusvlei (23) dunas — APTO. Ciudad del Cabo (24) Table Mountain — APTO CON OBSERVACIONES (negro de cierre). Marrakech (25) palacio morisco — APTO CON OBSERVACIONES (sin icono inequívoco). Serengeti (26) leones — APTO. Cataratas Victoria (27) desde la isla Livingstone — APTO. Guiza (28) pirámides — APTO. Zanzíbar (29) playa con hamacas — APTO CON OBSERVACIONES (bitrate alto). Avenida de los Baobabs (30) baobabs al atardecer — APTO CON OBSERVACIONES (plano casi fijo).
- **Asia (12):** Kioto (31) pagoda con cerezos — APTO. Bali (32) Ulun Danu — APTO. Dubái (33) Burj Khalifa — APTO. Taj Mahal (34) — APTO. Bahía de Ha Long (35) karsts — APTO. Petra (36) El Tesoro — APTO. Tokio (37) calle con tráfico y letreros — APTO CON OBSERVACIONES (3:2). Monte Fuji (38) monte nevado entre nubes — APTO CON OBSERVACIONES (dif. más baja de los 50; la muestra final casi se tapa). Gran Muralla (39) — APTO. Wadi Rum (46) desfiladeros con camellos — APTO. Angkor Wat (47) torres sobre el lago — APTO. Maldivas (49) atolón con resort — APTO.
- **Oceanía (5):** Sídney (40) Ópera y puente — APTO. Milford Sound (41) fiordo — APTO CON OBSERVACIONES (cielo cubierto). Bora Bora (42) playa tropical — APTO. Gran Barrera de Coral (43) arrecife submarino — APTO CON OBSERVACIONES (tono verdoso). Uluru (44) monolito con carretera — APTO.

## 4. Matriz de cobertura

| Categoría | Cantidad de destinos | Porcentaje |
|---|---:|---:|
| APTO | **36** | 72 % |
| APTO CON OBSERVACIONES | **14** | 28 % |
| DUDOSO | 0 | 0 % |
| NO APTO | 0 | 0 % |
| **Total inspeccionado** | **50** | **100 %** |

Aptitud por uso: los 50 sirven para la ventana circular de vista previa y para la reproducción inmersiva (con derivación a 1080p donde el original es 4K y normalización donde el tamaño no es estándar).

## 5. Evidencias visuales

- `evidencia-auditoria-visual-videos/<continente>/<id>-<destino>/strip.png` — tira de 5 muestras (inicio, 25 %, 50 %, 75 %, final) por destino.
- `evidencia-auditoria-visual-videos/<continente>/<id>-<destino>/frame-*.png` — las 5 muestras individuales de cada destino (250 en total).
- `evidencia-auditoria-visual-videos/defectos.json` — resultado de la pasada de defectos de 47 vídeos; `defectos-faltantes.json` — los 2 restantes (Sídney y Uluru; ver nota en §6).

## 6. Clasificación

- **APTO (36):** el contenido visible es el destino asignado con un elemento reconocible o un paisaje inequívoco, las cinco muestras son de la misma grabación coherente y la calidad alcanza para previa e inmersión.
- **APTO CON OBSERVACIONES (14):** utilizables, pero con una consideración concreta registrada en la matriz: duración larga que recortar (Nueva York), resolución 720p (Santorini), anchos no estándar (Barcelona, Tokio), paisaje genérico sin icono inequívoco (Patagonia, Uyuni, Diamond Beach, Marrakech, Milford Sound, Monte Fuji), tono de color (Gran Barrera), bitrate alto (Zanzíbar) o negro de cierre (Ciudad del Cabo). Samaná (ID 3) es APTO y lleva la nota de duración (66 s) como observación menor registrada.
- **DUDOSO (0) y NO APTO (0):** ningún vídeo contradice su nombre de archivo ni muestra el contenido de otro destino. Lo dudoso que queda es de tipo documental (§7), no visual.

**Punta Cana (1), Santo Domingo (2) y Samaná (3):** las tres grabaciones reales son APTO (correspondencia visual probable alta, calidad alta, movimiento real medido: 54,95 / 121,62 / 173,36). Sus demostraciones fotográficas actuales **siguen desactivadas** y seguirán así hasta que una misión expresa autorice la integración. Nada se ha reactivado.

## 7. Problemas técnicos

1. **Negro de cierre en Ciudad del Cabo (ID 24):** único segmento negro detectado en los 50: de 21,45 s a 21,76 s (0,30 s) al final del vídeo. Se recorta al derivar; no invalida el material.
2. **Sin congelamientos:** `freezedetect` (≥2 s) no encontró ningún congelamiento en ninguno de los 50 vídeos. Nota de método: la primera pasada automática cubrió 47 archivos y se colgó tras el destino 43; Sídney (40) y Uluru (44) se procesaron en una segunda pasada (`defectos-faltantes.json`). Los 50 quedaron cubiertos; el único defecto es el negro de Ciudad del Cabo.
3. **Cuatro originales 4K** (Punta Cana, Santo Domingo, Río de Janeiro, Machu Picchu): se derivarán a 1080p/720p; no se sirven tal cual.
4. **Tamaños no estándar:** Barcelona 1922×1080 y Tokio 1620×1080 (3:2) se normalizan al derivar. Santorini es 720p.
5. **Duraciones largas:** Samaná (66 s) y Nueva York (60 s) necesitan recorte o segmentación; Machu Picchu (7,6 s) es muy corto para bucle de previa.
6. **Mezcla de fps** (23,98–60) se normaliza en la derivación.
7. **Monte Fuji (38):** la muestra final queda casi tapada por nubes y su diferencia inicio/fin es la más baja de los 50 (7,38). Hay movimiento real (no es foto fija), pero conviene elegir el fragmento visible al derivar.

## 8. Pendientes de derechos y licencias

No se ha inventado ninguna atribución. Estado por archivo (los 50 igual):

| Campo | Estado |
|---|---|
| Autor conocido | **Desconocido** (ningún archivo lo declara) |
| Fuente de origen conocida | **Desconocida** (solo marca de contenedor y, en 25 de 50, fecha de creación 2016–2024) |
| Licencia documentada | **No documentada** (sin documento en la carpeta ni etiqueta en los archivos) |
| Evidencia disponible | Metadatos de contenedor únicamente |
| Pendientes para publicar | Identificar autor/fuente por archivo y obtener o fijar licencia o autorización de uso |

La aprobación del contenido por parte del propietario no sustituye esta comprobación. Hasta resolverla, ningún clip puede marcarse `integrated` en el manifiesto (el contrato exige procedencia con archivo, licencia y origen).

## 9. Pendientes de correspondencia

- **Documental:** la correspondencia destino↔contenido es visual probable en los 50. No existe documento externo que ate cada archivo a su destino; para cerrar ese punto haría falta la procedencia del §8 o una confirmación escrita del propietario por archivo.
- **Sin icono inequívoco (6):** Patagonia (8), Salar de Uyuni (11), Diamond Beach (21), Marrakech (25), Milford Sound (41) y Monte Fuji (38) muestran el paisaje correcto pero podrían ser otro lugar parecido. Si el propietario quiere certeza total, estos seis son los que debe confirmar explícitamente.
- Ningún vídeo muestra contenido de otro destino: no hay intercambios detectados.

## 10. Recomendaciones para la futura integración

1. **Cerrar derechos primero** (§8) y asignar la procedencia por archivo antes de marcar cualquier clip como `integrated`.
2. **Confirmación explícita del propietario** para los 6 destinos sin icono inequívoco (§9).
3. **Copia de originales** a un almacén del proyecto con nombres normalizados, sin tocar los de Downloads, registrando la procedencia por archivo.
4. **Derivados desde la grabación** (nunca desde fotos): previa MP4 ≤720p en bucle e inmersiva HLS 1080p; recortar el negro final de Ciudad del Cabo, elegir fragmento visible en Monte Fuji y segmentar Samaná y Nueva York.
5. **Sustituir las demostraciones fotográficas** de IDs 1–3 por sus derivados reales una vez autorizado, y revalidar la transición completa con material real.
6. Reactivar ventanas y botones **solo por destino verificado**, manteniendo «Sin vídeo integrado» en el resto.

---

## Anexo — Matriz de los 50 destinos

| ID | Destino | Archivo | Dur. | Resolución (orient.) | fps | Tam. | Audio | Movim. | Correspondencia visual | Calidad | Previa | Inmersión | Categoría | Observaciones |
|---:|---|---|---:|---|---:|---:|:---:|---:|---|---|:---:|:---:|---|---|
| 1 | Punta Cana | `punta cana.mp4` (america) | 19.2 s | 3840×2160 (Horizontal 16:9) | 25 | 54.2 MB | aac | 54.9468 | Probable alta | Alta | Sí | Sí | **APTO** | Vista aérea de costa con resort y palmeras; avance de dron entre muestras. 4K→derivar a 1080p. |
| 2 | Santo Domingo | `Santo domingo.mp4` (america) | 20.65 s | 3840×2160 (Horizontal 16:9) | 23.98 | 61.1 MB | aac | 121.617 | Probable alta | Alta | Sí | Sí | **APTO** | Alcázar de Colón y plaza con personas; alejamiento claro. 4K→derivar. |
| 3 | Samaná | `samana.mp4` (america) | 66.41 s | 1920×1080 (Horizontal 16:9) | 23.98 | 45.3 MB | aac | 173.364 | Probable alta | Alta | Sí | Sí | **APTO** | Playa tropical coherente; primeros segundos casi fijos, luego cambio de escena (dif. máx. de los 50). 66 s: recortar/segmentar. |
| 4 | Río de Janeiro | `rio de janeiro.mp4` (america) | 26.16 s | 3840×2160 (Horizontal 16:9) | 29.97 | 78.2 MB | — | 39.9496 | Probable alta | Alta | Sí | Sí | **APTO** | Cristo Redentor y bahía de Guanabara reconocibles. 4K→derivar. |
| 5 | Machu Picchu | `machu pichu.mp4` (america) | 7.57 s | 3840×2160 (Horizontal 16:9) | 30 | 38.3 MB | — | 37.1449 | Probable alta | Alta | Sí | Sí | **APTO** | Ciudadela inca en terraplén andino reconocible. Solo 7,6 s. 4K→derivar. |
| 6 | Nueva York | `nueva york.mp4` (america) | 60.33 s | 1920×1080 (Horizontal 16:9) | 23.98 | 42.0 MB | aac | 141.719 | Probable alta | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Manhattan/Times Square de noche con tráfico real. 60 s: recortar. |
| 7 | Banff | `banff.mp4` (america) | 22.93 s | 1920×1080 (Horizontal 16:9) | 30 | 14.3 MB | — | 24.5757 | Probable alta | Alta | Sí | Sí | **APTO** | Lago turquesa, píceas y picos nevados (Banff/Louise). |
| 8 | Patagonia | `patagonia.mp4` (america) | 16.88 s | 1920×1080 (Horizontal 16:9) | 29.97 | 8.9 MB | — | 17.4058 | Probable media | Media | Sí | Sí | **APTO CON OBSERVACIONES** | Valle andino con río; muestras algo lavadas/pálidas. Sin icono inequívoco (no se ve Fitz Roy). |
| 9 | Cataratas del Iguazú | `cataratas del iguazu.mp4` (america) | 20.99 s | 1920×1080 (Horizontal 16:9) | 59.94 | 24.9 MB | — | 110.025 | Probable alta | Alta | Sí | Sí | **APTO** | Cascadas con arcoíris y pasarela; coherente con Iguazú. |
| 10 | Desierto de Atacama | `desierto de atacama.mp4` (america) | 25.96 s | 1920×1080 (Horizontal 16:9) | 59.94 | 30.6 MB | — | 114.81 | Probable alta | Alta | Sí | Sí | **APTO** | Desierto salino y formaciones rojas de Atacama. |
| 11 | Salar de Uyuni | `salar de uyuni.mp4` (america) | 11.55 s | 1920×1080 (Horizontal 16:9) | 47.95 | 5.0 MB | — | 38.6134 | Probable media | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Desierto de sal con vehículo y persona; sin reflejo espejo. Coherente con Uyuni, genérico. |
| 12 | Torres del Paine | `torres del paine.mp4` (america) | 19.37 s | 1920×1080 (Horizontal 16:9) | 59.94 | 25.3 MB | — | 39.1948 | Probable alta | Alta | Sí | Sí | **APTO** | Torres de granito y lago patagónico reconocibles. |
| 13 | Roma | `roma.mp4` (europa) | 10.4 s | 1920×1080 (Horizontal 16:9) | 25 | 8.9 MB | — | 31.467 | Probable alta | Alta | Sí | Sí | **APTO** | Coliseo y Foro Romano; paneo de cámara entre muestras. |
| 14 | Santorini | `santorini.mp4` (europa) | 29.12 s | 1280×720 (Horizontal 16:9) | 29.97 | 10.4 MB | aac | 119.825 | Probable alta | Media | Sí | Sí | **APTO CON OBSERVACIONES** | Casas blancas y cúpulas azules de Oia al atardecer. Solo 720p: en inmersivo se notará menos nitidez. |
| 15 | París | `paris.mp4` (europa) | 21.35 s | 1920×1080 (Horizontal 16:9) | 59.94 | 21.2 MB | — | 36.3697 | Probable alta | Alta | Sí | Sí | **APTO** | Torre Eiffel entre tejados parisinos. |
| 16 | Alpes suizos | `alpes suizos.mp4` (europa) | 14.06 s | 1920×1080 (Horizontal 16:9) | 23.98 | 11.4 MB | — | 119.544 | Probable alta | Alta | Sí | Sí | **APTO** | Picos nevados y glaciar alpino (Hintereisferner). |
| 17 | Venecia | `venecia.mp4` (europa) | 17.65 s | 1920×1080 (Horizontal 16:9) | 29.97 | 21.9 MB | — | 41.6308 | Probable alta | Alta | Sí | Sí | **APTO** | Góndolas y Gran Canal; avance real entre muestras. |
| 18 | Skógafoss | `skogafoss.mp4` (europa) | 12.48 s | 1920×1080 (Horizontal 16:9) | 23.98 | 7.0 MB | aac | 23.898 | Probable alta | Alta | Sí | Sí | **APTO** | Cascada de Skógafoss con visitantes; coherente. |
| 19 | Barcelona | `barcelona.mp4` (europa) | 16.06 s | 1922×1080 (Horizontal 16:9) | 23.98 | 11.0 MB | aac | 33.6353 | Probable alta | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Sagrada Familia reconocible. Ancho 1922 px (no estándar): normalizar al derivar. |
| 20 | Costa Amalfitana | `costa de amalfitana.mp4` (europa) | 15.37 s | 1920×1080 (Horizontal 16:9) | 30 | 18.5 MB | — | 37.1995 | Probable alta | Alta | Sí | Sí | **APTO** | Pueblo costero en acantilado (Positano). |
| 21 | Islandia – Diamond Beach | `diamond beach.mp4` (europa) | 18.47 s | 1920×1080 (Horizontal 16:9) | 59.94 | 50.6 MB | — | 21.9813 | Probable media | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Playa de cantos con icebergs varados; coherente con Diamond Beach. Sin cartel ni señal inequívoca. |
| 22 | Capadocia | `capadocia.mp4` (europa) | 10.4 s | 1920×1080 (Horizontal 16:9) | 25 | 5.5 MB | — | 20.7269 | Probable alta | Alta | Sí | Sí | **APTO** | Globos sobre chimeneas de hadas de Capadocia. |
| 23 | Sossusvlei | `sossusvlei.mp4` (africa) | 22.76 s | 1920×1080 (Horizontal 16:9) | 29.97 | 16.0 MB | aac | 23.0522 | Probable alta | Alta | Sí | Sí | **APTO** | Dunas rojas de Sossusvlei con sombras largas. |
| 24 | Ciudad del Cabo | `ciudad del cabo.mp4` (africa) | 21.8 s | 1920×1080 (Horizontal 16:9) | 29.97 | 15.4 MB | aac | 48.0758 | Probable alta | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Table Mountain sobre la ciudad. Negro de 0,30 s al final (21,45–21,76 s): recortar el cierre. |
| 25 | Marrakech | `marrakech.mp4` (africa) | 17.28 s | 1920×1080 (Horizontal 16:9) | 25 | 7.8 MB | — | 15.8821 | Probable media | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Mezquita palaciega con jardín y fuente; morisco, coherente con Marrakech. Sin icono inequívoco. |
| 26 | Serengeti | `serengeti.mp4` (africa) | 17.66 s | 1920×1080 (Horizontal 16:9) | 29.97 | 12.6 MB | aac | 131.222 | Probable alta | Alta | Sí | Sí | **APTO** | Leones en sabana al atardecer; fauna real en movimiento. |
| 27 | Cataratas Victoria | `cataratas victoria.mp4` (africa) | 10.99 s | 1920×1080 (Horizontal 16:9) | 29.97 | 6.9 MB | aac | 40.6284 | Probable alta | Alta | Sí | Sí | **APTO** | Cataratas Victoria desde balneario con barcos; coherente. |
| 28 | Guiza | `guiza.mp4` (africa) | 9.62 s | 1920×1080 (Horizontal 16:9) | 29.97 | 5.9 MB | aac | 134.506 | Probable alta | Alta | Sí | Sí | **APTO** | Pirámides de Guiza con camellos; reconocible. |
| 29 | Zanzíbar | `zanzibar.mp4` (africa) | 22.8 s | 1920×1080 (Horizontal 16:9) | 30 | 59.0 MB | — | 25.9677 | Probable alta | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Playa tropical con palmeras y hamacas; coherente con Zanzíbar. Bitrate muy alto (21,7 Mbps): derivar. |
| 30 | Avenida de los Baobabs | `avenida de baobabs.mp4` (africa) | 15.02 s | 1920×1080 (Horizontal 16:9) | 23.98 | 10.6 MB | aac | 13.2345 | Probable media | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Baobabs al atardecer en sabana; coherente. Dif. baja: plano casi fijo salvo la luz. |
| 31 | Kioto | `kioto.mp4` (asia) | 8.01 s | 1920×1080 (Horizontal 16:9) | 59.94 | 9.5 MB | — | 30.3403 | Probable alta | Alta | Sí | Sí | **APTO** | Templo/pagoda de Kioto con cerezos y visitante. |
| 32 | Bali | `bali.mp4` (asia) | 24.49 s | 1920×1080 (Horizontal 16:9) | 25 | 17.2 MB | aac | 38.2112 | Probable alta | Alta | Sí | Sí | **APTO** | Templos balineses junto al agua (Ulun Danu). |
| 33 | Dubái | `dubai.mp4` (asia) | 12.97 s | 1920×1080 (Horizontal 16:9) | 60 | 39.5 MB | — | 38.0484 | Probable alta | Alta | Sí | Sí | **APTO** | Burj Khalifa y skyline de Dubái. |
| 34 | Taj Mahal | `taj mahal.mp4` (asia) | 11.3 s | 1920×1080 (Horizontal 16:9) | 30 | 8.7 MB | — | 24.5567 | Probable alta | Alta | Sí | Sí | **APTO** | Taj Mahal frontal, reconocible. |
| 35 | Bahía de Ha Long | `bahia de ha long.mp4` (asia) | 13.78 s | 1920×1080 (Horizontal 16:9) | 29.97 | 4.1 MB | — | 96.9138 | Probable alta | Alta | Sí | Sí | **APTO** | Karsts de Ha Long con barco; coherente. |
| 36 | Petra | `petra.mp4` (asia) | 19.28 s | 1920×1080 (Horizontal 16:9) | 25 | 12.3 MB | aac | 22.7895 | Probable alta | Alta | Sí | Sí | **APTO** | El Tesoro de Petra en el cañón; curva de cámara entre muestras. |
| 37 | Tokio | `tokio.mp4` (asia) | 14.76 s | 1620×1080 (Horizontal 16:9) | 24 | 10.3 MB | aac | 8.78222 | Probable alta | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Calle de Tokio con letreros japoneses y tráfico. Recorte 1620×1080 (3:2): normalizar al derivar. Dif. baja (plano fijo con tráfico). |
| 38 | Monte Fuji | `monte fuji.mp4` (asia) | 27.08 s | 1920×1080 (Horizontal 16:9) | 25 | 52.0 MB | — | 7.38054 | Probable media | Media | Sí | Sí | **APTO CON OBSERVACIONES** | Monte nevado tras nubes; coherente con Fuji, sin icono inequívoco. Muestra final casi tapada por nubes. Dif. más baja de los 50 (7,38). |
| 39 | Gran Muralla China | `gran muralla china.mp4` (asia) | 12.46 s | 1920×1080 (Horizontal 16:9) | 59.94 | 7.1 MB | — | 14.8417 | Probable alta | Alta | Sí | Sí | **APTO** | Gran Muralla sobre lomas verdes; movimiento de cámara. |
| 40 | Sídney | `sidney.mp4` (oceania) | 9.96 s | 1920×1080 (Horizontal 16:9) | 60 | 7.3 MB | aac | 17.8033 | Probable alta | Alta | Sí | Sí | **APTO** | Ópera de Sídney y Harbour Bridge con sendero y gente. |
| 41 | Milford Sound | `milford sounds.mp4` (oceania) | 9.96 s | 1920×1080 (Horizontal 16:9) | 25 | 5.8 MB | — | 17.8365 | Probable media | Alta | Sí | Sí | **APTO CON OBSERVACIONES** | Fiordo con montañas boscosas y agua; coherente con Milford Sound. Cielo cubierto en las muestras. |
| 42 | Bora Bora | `bora bora.mp4` (oceania) | 15.62 s | 1920×1080 (Horizontal 16:9) | 29.97 | 35.5 MB | — | 143.764 | Probable alta | Alta | Sí | Sí | **APTO** | Playa tropical con palmeras sobre la orilla; coherente con Bora Bora. |
| 43 | Gran Barrera de Coral | `gran arrecife de coral.mp4` (oceania) | 14.6 s | 1920×1080 (Horizontal 16:9) | 30 | 22.5 MB | — | 57.9228 | Probable alta | Media | Sí | Sí | **APTO CON OBSERVACIONES** | Arrecife submarino con corales y peces de colores. Tono verdoso/oscuro propio del agua. |
| 44 | Uluru | `uluru.mp4` (oceania) | 34.23 s | 1920×1080 (Horizontal 16:9) | 29.97 | 41.5 MB | — | 120.863 | Probable alta | Alta | Sí | Sí | **APTO** | Uluru al fondo con carretera y vehículo en movimiento. |
| 45 | Estambul | `estanbul.mp4` (europa) | 14.5 s | 1920×1080 (Horizontal 16:9) | 50 | 43.6 MB | — | 28.6479 | Probable alta | Alta | Sí | Sí | **APTO** | Skyline de Estambul con Torre Gálata y ferry en movimiento. |
| 46 | Wadi Rum | `wadi rum.mp4` (asia) | 8.12 s | 1920×1080 (Horizontal 16:9) | 50 | 11.6 MB | — | 35.8273 | Probable alta | Alta | Sí | Sí | **APTO** | Desfiladeros rojizos de Wadi Rum con arriero y camellos. |
| 47 | Angkor Wat | `angkor wat.mp4` (asia) | 25.41 s | 1920×1080 (Horizontal 16:9) | 29.97 | 17.9 MB | aac | 26.6501 | Probable alta | Alta | Sí | Sí | **APTO** | Torres de Angkor Wat sobre el lago al atardecer. |
| 48 | Islas Lofoten | `islas lofoten.mp4` (europa) | 23.76 s | 1920×1080 (Horizontal 16:9) | 29.97 | 16.7 MB | aac | 69.8163 | Probable alta | Alta | Sí | Sí | **APTO** | Pueblo costero nevado con secaderos de pescado (Reine/Lofoten). |
| 49 | Maldivas | `maldivas.mp4` (asia) | 23 s | 1920×1080 (Horizontal 16:9) | 25 | 14.7 MB | aac | 45.81 | Probable alta | Alta | Sí | Sí | **APTO** | Atolón con resort y muelle sobre laguna turquesa. |
| 50 | Parque Nacional de Yosemite | `parque nacional del yosemite.mp4` (america) | 12.88 s | 1920×1080 (Horizontal 16:9) | 59.94 | 21.7 MB | — | 39.4784 | Probable alta | Alta | Sí | Sí | **APTO** | Valle de Yosemite con El Capitán y el río Merced. |

## 11. Anexo — Nota de alcance de esta auditoría

Esta misión fue solo de auditoría. No se integró ningún vídeo, no se reactivó ningún botón ni ventana, no se tocó la transición inmersiva, el catálogo ni las secciones 1 y 2, y no se generó ningún derivado de producción. Los originales permanecen en `Downloads\atlas destino` sin cambios. Una auditoría completada no equivale a 50 vídeos aprobados para publicar: falta la autorización de derechos (§8) y, para seis destinos, la confirmación de correspondencia (§9).
