# INFORME — INTEGRACIÓN QUIRÚRGICA DE LOS 50 VÍDEOS REALES

- **Proyecto:** Atlas de Luz · `/seccion3`
- **Fecha:** 10 de diciembre de 2026
- **Certificación del propietario:** los 50 vídeos (más los 14 con observaciones) quedan aprobados visualmente para integración.
- **Alcance:** integración local. Sin commits, sin push, sin despliegue, sin publicar.

**Resultado en una frase:** los 50 destinos tienen ahora su propia grabación real, con la vista previa y la inmersión generadas del mismo original, ninguna reutilizada y ninguna cruzada; verificado en navegador real con las 50 listas HLS decodificando y 169 pruebas automatizadas en verde.

---

## 1. Matriz completa de los 50 destinos y sus archivos

En el **Anexo** de este informe (§11). Cada fila contiene: ID oficial, nombre oficial, continente, nombre exacto del archivo original, ruta original, tipo de coincidencia (exacta o equivalencia aprobada), identificador de recurso, resolución de los dos derivados y resultado de verificación.

Resumen:

| Concepto | Valor |
|---|---:|
| Destinos con archivo original identificado | 50 / 50 |
| Nombres que coinciden sin cambios (ignorando tildes y mayúsculas) | 42 |
| Nombres con equivalencia explícita aprobada | 8 |
| Destinos sin recurso | 0 |
| Archivos originales reutilizados | 0 |
| Destinos con recurso de otro destino | 0 |

Equivalencias aprobadas una a una (nunca por aproximación automática):

| ID | Destino | Archivo original | Motivo |
|---:|---|---|---|
| 5 | Machu Picchu | `machu pichu.mp4` | grafía del archivo |
| 20 | Costa Amalfitana | `costa de amalfitana.mp4` | «de» añadida |
| 21 | Islandia – Diamond Beach | `diamond beach.mp4` | nombre corto |
| 30 | Avenida de los Baobabs | `avenida de baobabs.mp4` | falta «los» |
| 41 | Milford Sound | `milford sounds.mp4` | plural |
| 43 | Gran Barrera de Coral | `gran arrecife de coral.mp4` | nombre descriptivo |
| 45 | Estambul | `estanbul.mp4` | errata del archivo |
| 50 | Parque Nacional de Yosemite | `parque nacional del yosemite.mp4` | «del» por «de» |

Sídney (`sidney.mp4`, ID 40) cuenta como coincidencia exacta porque el nombre oficial solo difiere en la tilde.

## 2. Manifiesto implementado

Archivo: `src/app/pages/seccion3/atlas/data/videos-reales.data.ts` (**generado**, no editado a mano).

- Interfaz tipada `VideoRealEntry` con: `destinoId`, `destinoNombre`, `continente`, `archivoOriginal`, `carpetaOriginal`, `recursoId`, `coincidencia`, `duracionS`, `estado` y `media` (previa, inmersivo, póster).
- 50 entradas literales, una por destino.
- Acceso único por ID: `videoRealFor(destinoId)`. No hay búsqueda por nombre en tiempo de ejecución.
- Generador: `evidencia-integracion-videos/build-map.mjs`, que parte del inventario y de la tabla explícita de equivalencias. El generador falla si falta un destino, si se repite un archivo o si un ID no cuadra con el inventario.
- Los clips (`clips/clips.data.ts`) se construyen desde este manifiesto: 50 clips `integrated`, cada uno con la procedencia declarada.

Relación aplicada en toda la cadena: **ID oficial → manifiesto → archivo exacto → derivados de ese mismo original**. No existe otra vía de asignación.

## 3. Inventario de originales y derivados

**Originales (intactos):** 50 archivos MP4 en `C:\Users\Magnaurys J\Downloads\atlas destino\atlas destino\`. Total 1.182.989.979 bytes. Verificación: 50/50 conservan el tamaño del inventario; no se movió, renombró ni borró ninguno.

**Derivados (nuevos):** 184 MiB (192.836.184 bytes) en `public/media/atlas/videos/<slug>/`:

| Derivado | Especificación | Cantidad |
|---|---|---|
| `preview.mp4` | H.264 960×540 máx., 24 fps, sin audio, 6 s | 50 |
| `immersive/index.m3u8` + `seg*.ts` | HLS H.264 1280×720, 30 fps, sin audio, segmentos de 4 s | 50 listas |
| `poster.jpg` | fotograma real del vídeo, 640 px | 50 |

- Verificación automática (`verify-derivados.mjs`): **0 errores**; los 50 tienen previa, HLS con todos sus segmentos, póster y original intacto.
- Total de segmentos HLS generados: 260.
- Provenance y recortes: `public/media/atlas/videos/PROCEDENCIA.md`.
- Recorte documentado: **Ciudad del Cabo (24)** termina en 21,3 s en el derivado porque el original tiene un negro de 0,30 s al final (21,45–21,76 s). El original no se tocó.
- Los antiguos derivados fotográficos siguen en disco (`preview/*-loop.mp4`, `immersive/{puntacana,santodomingo,samana}/`) pero **ya no se referencian**: el contenido final es siempre grabación real.

## 4. Evidencia de correspondencia individual

- `evidencia-integracion-videos/mapa-correspondencia.json`: 50 filas con ID, nombre oficial, continente, nombre exacto del archivo, ruta completa, recurso, duración y medición de coincidencia.
- `evidencia-auditoria-visual-videos/<continente>/<id>-<destino>/`: 5 fotogramas y una tira por destino (misión 12), que muestran el contenido de cada original.
- `evidencia-integracion-videos/verificacion-derivados.json`: por destino, resolución y códec de cada derivado, número de segmentos, bytes de póster y comprobación de que el original conserva su tamaño.
- `evidencia-integracion-videos/captures/`: capturas del panel con 50 botones, de la inmersión de seis destinos y de la vista móvil.

## 5. Resultados de las pruebas

**Automatizadas:** `npx ng test --watch=false` → **169/169 pruebas, 22 archivos, EXIT 0**. Incluyen el nuevo `videos-reales.spec.ts`:

- 50 entradas, IDs 1..50 únicos, nombres idénticos al catálogo, continentes correctos.
- Ningún archivo original repetido ni asignado a dos destinos.
- Ningún destino sin recurso; los 50 reproducibles.
- Previa e inmersión dentro de la carpeta del mismo original en los 50.
- Las 8 equivalencias se resuelven por ID y solo hacia su destino; `estanbul.mp4` solo apunta a Estambul (45).
- Todos los clips `integrated` y con procedencia que declara la falta de licencia.

Pruebas del globo actualizadas al nuevo contrato: 50 botones «Ver vídeo», 0 «Sin vídeo integrado», apertura/cierre de inmersión con liberación del decodificador y cambio rápido 1 → 2 → 3 que termina en Samaná.

**Build:** `npx ng build --configuration development` → EXIT 0.

**En navegador real (Chrome, 1280×900):**

| Comprobación | Resultado |
|---|---|
| Panel «Regiones» | 50 destinos, **50 botones «Ver vídeo»**, 0 «Sin vídeo integrado» |
| Los 50 manifiestos HLS decodifican | **50 OK, 0 fallos** |
| Inmersión de Punta Cana, Santo Domingo, Samaná, Estambul, Milford Sound y Costa Amalfitana | Título correcto y su propia lista HLS, 1280×720, reproduciendo |
| Cambio rápido 1 → 2 → 3 | Termina en Samaná, reproduciendo, un solo `<video>` |
| Ventanas de vista previa | 2 simultáneas (Serengeti 26 y Zanzíbar 29), su `preview.mp4`, silenciadas |
| Cierre de inmersión | 0 decodificadores y sin capa residual |
| Móvil emulado 390×844 | Sin desbordamiento horizontal, 50 botones |

Aviso importante sobre el servidor: el servidor de desarrollo antiguo (puerto 56186) servía una copia en memoria anterior a los derivados y devolvía 404 a los archivos nuevos. Se reinició; Angular eligió **http://127.0.0.1:58400/seccion3**. Ahí están los 50 vídeos. Si el panel del usuario sigue en 56186, hay que abrir la nueva dirección.

## 6. Destinos que reproducen correctamente

**50 de 50.** Los 50 destinos abren su inmersión con título propio y su lista HLS decodifica en Chrome. Comprobados uno a uno en la prueba automática de las 50 listas; comprobados además de punta a punta (apertura, reproducción, cierre) seis destinos representativos: los tres dominicanos, Estambul (errata), Milford Sound (plural) y Costa Amalfitana («de» añadida).

## 7. Problemas encontrados

1. **Servidor de desarrollo obsoleto** (resuelto): devolvía 404 a los derivados nuevos y tres destinos mostraban «no se pudo cargar». No era un fallo del código ni de los vídeos: era la copia antigua de `public/`. Tras reiniciar, los 50 cargan.
2. **Ciudad del Cabo**: segmento negro de 0,30 s al final del original; recortado solo en el derivado.
3. **Tres originales sin icono inequívoco en las muestras** (Monte Fuji muy nublado, Milford Sound y Diamond Beach con paisaje genérico): se integran por la certificación del propietario; queda anotado para revisión visual futura.
4. **El vídeo inmersivo es 720p**, no 1080p, para mantener un peso razonable (184 MiB en total) y buen arranque. Se puede regenerar a 1080p si el propietario lo pide.
5. **Sin audio integrado**, según la restricción de la misión. Los controles «ACTIVAR SONIDO» siguen presentes pero no tienen pista que activar.
6. **Rendimiento en GPU real no verificado**: las pruebas se hicieron en Chrome headless con SwiftShader. Móvil probado por emulación 390×844, no en teléfono físico.
7. **Barra de navegación visible sobre la capa inmersiva** (observado en la captura de Punta Cana): el encabezado del sitio queda encima del vídeo. Es comportamiento previo a esta misión; no se ha cambiado para no alterar la transición. Conviene decidir si la capa debe taparlo.

## 8. Estado de derechos y publicación

| Campo | Estado |
|---|---|
| Autor | **Desconocido** en los 50 archivos |
| Fuente | **Desconocida** (solo marca de contenedor y, en 25 de 50, fecha de creación) |
| Licencia | **No documentada** |
| Certificación visual del propietario | Sí (aptitud del contenido) |
| Autorización de publicación | **NO** |

La integración es local. Ningún vídeo se publica ni se despliega. El campo `source` de cada clip dice de forma explícita que autor, fuente y licencia no están documentados. Detalle en `public/media/atlas/videos/PROCEDENCIA.md`. No se ha inventado ninguna atribución.

## 9. Confirmación de que ningún vídeo fue asociado a otro destino

- Cada uno de los 50 archivos originales aparece **una sola vez** en el manifiesto, asociado a un único ID (probado en los tests y en el generador, que aborta ante duplicados).
- Cada derivado vive en la carpeta de su propio destino y su previa e inmersión salen del mismo original (probado: las dos rutas comparten carpeta por ID).
- Los nombres no se resolvieron por orden, posición ni aproximación: 42 por nombre normalizado y 8 por tabla explícita, con el caso `estanbul.mp4` limitado a Estambul.
- Verificación visual: las 50 tiras de la misión 12 muestran el contenido del destino correcto; la prueba de navegador abrió cada destino con su título y su lista HLS propia.

## 10. Recomendaciones para la siguiente etapa

1. **Resolver derechos** antes de publicar: identificar autor y fuente de cada grabación y fijar licencia o autorización.
2. **Revisar en GPU real y en un teléfono** la reproducción de los 50 y el límite de 2 vistas previas.
3. **Decidir el audio** (hoy silencio) y si la inmersión pasa a 1080p.
4. **Revisar visualmente** Monte Fuji, Milford Sound y Diamond Beach, y elegir el fragmento de Monte Fuji sin nubes.
5. **Eliminar los derivados fotográficos antiguos** cuando el propietario lo autorice; hoy están en disco, sin uso.
6. **Regenerar la grabación de evidencia** de la transición (la actual muestra el material fotográfico antiguo).

---

## Anexo — Matriz de los 50 destinos y sus archivos

| ID | Destino oficial | Continente | Archivo original | Ruta original | Coincidencia | Recurso | Previa | Inmersivo | Verificación |
|---:|---|---|---|---|---|---|---|---|---|
| 1 | Punta Cana | América | `punta cana.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/punta cana.mp4` | Exacta | `atlas-01-punta-cana` | 960×540 | 1280×720 · 5 seg | OK |
| 2 | Santo Domingo | América | `Santo domingo.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/Santo domingo.mp4` | Exacta | `atlas-02-santo-domingo` | 960×540 | 1280×720 · 6 seg | OK |
| 3 | Samaná | América | `samana.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/samana.mp4` | Exacta | `atlas-03-samana` | 960×540 | 1280×720 · 17 seg | OK |
| 4 | Río de Janeiro | América | `rio de janeiro.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/rio de janeiro.mp4` | Exacta | `atlas-04-rio-de-janeiro` | 960×540 | 1280×720 · 7 seg | OK |
| 5 | Machu Picchu | América | `machu pichu.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/machu pichu.mp4` | Equivalencia aprobada | `atlas-05-machu-picchu` | 960×540 | 1280×720 · 2 seg | OK |
| 6 | Nueva York | América | `nueva york.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/nueva york.mp4` | Exacta | `atlas-06-nueva-york` | 960×540 | 1280×720 · 16 seg | OK |
| 7 | Banff | América | `banff.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/banff.mp4` | Exacta | `atlas-07-banff` | 960×540 | 1280×720 · 6 seg | OK |
| 8 | Patagonia | América | `patagonia.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/patagonia.mp4` | Exacta | `atlas-08-patagonia` | 960×540 | 1280×720 · 5 seg | OK |
| 9 | Cataratas del Iguazú | América | `cataratas del iguazu.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/cataratas del iguazu.mp4` | Exacta | `atlas-09-cataratas-del-iguazu` | 960×540 | 1280×720 · 6 seg | OK |
| 10 | Desierto de Atacama | América | `desierto de atacama.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/desierto de atacama.mp4` | Exacta | `atlas-10-desierto-de-atacama` | 960×540 | 1280×720 · 7 seg | OK |
| 11 | Salar de Uyuni | América | `salar de uyuni.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/salar de uyuni.mp4` | Exacta | `atlas-11-salar-de-uyuni` | 960×540 | 1280×720 · 3 seg | OK |
| 12 | Torres del Paine | América | `torres del paine.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/torres del paine.mp4` | Exacta | `atlas-12-torres-del-paine` | 960×540 | 1280×720 · 5 seg | OK |
| 13 | Roma | Europa | `roma.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/roma.mp4` | Exacta | `atlas-13-roma` | 960×540 | 1280×720 · 3 seg | OK |
| 14 | Santorini | Europa | `santorini.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/santorini.mp4` | Exacta | `atlas-14-santorini` | 960×540 | 1280×720 · 8 seg | OK |
| 15 | París | Europa | `paris.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/paris.mp4` | Exacta | `atlas-15-paris` | 960×540 | 1280×720 · 6 seg | OK |
| 16 | Alpes suizos | Europa | `alpes suizos.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/alpes suizos.mp4` | Exacta | `atlas-16-alpes-suizos` | 960×540 | 1280×720 · 4 seg | OK |
| 17 | Venecia | Europa | `venecia.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/venecia.mp4` | Exacta | `atlas-17-venecia` | 960×540 | 1280×720 · 5 seg | OK |
| 18 | Skógafoss | Europa | `skogafoss.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/skogafoss.mp4` | Exacta | `atlas-18-skogafoss` | 960×540 | 1280×720 · 4 seg | OK |
| 19 | Barcelona | Europa | `barcelona.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/barcelona.mp4` | Exacta | `atlas-19-barcelona` | 960×540 | 1280×720 · 5 seg | OK |
| 20 | Costa Amalfitana | Europa | `costa de amalfitana.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/costa de amalfitana.mp4` | Equivalencia aprobada | `atlas-20-costa-amalfitana` | 960×540 | 1280×720 · 4 seg | OK |
| 21 | Islandia – Diamond Beach | Europa | `diamond beach.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/diamond beach.mp4` | Equivalencia aprobada | `atlas-21-islandia-diamond-beach` | 960×540 | 1280×720 · 5 seg | OK |
| 22 | Capadocia | Europa | `capadocia.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/capadocia.mp4` | Exacta | `atlas-22-capadocia` | 960×540 | 1280×720 · 3 seg | OK |
| 23 | Sossusvlei | África | `sossusvlei.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/sossusvlei.mp4` | Exacta | `atlas-23-sossusvlei` | 960×540 | 1280×720 · 6 seg | OK |
| 24 | Ciudad del Cabo | África | `ciudad del cabo.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/ciudad del cabo.mp4` | Exacta | `atlas-24-ciudad-del-cabo` | 960×540 | 1280×720 · 6 seg | OK |
| 25 | Marrakech | África | `marrakech.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/marrakech.mp4` | Exacta | `atlas-25-marrakech` | 960×540 | 1280×720 · 5 seg | OK |
| 26 | Serengeti | África | `serengeti.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/serengeti.mp4` | Exacta | `atlas-26-serengeti` | 960×540 | 1280×720 · 5 seg | OK |
| 27 | Cataratas Victoria | África | `cataratas victoria.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/cataratas victoria.mp4` | Exacta | `atlas-27-cataratas-victoria` | 960×540 | 1280×720 · 3 seg | OK |
| 28 | Guiza | África | `guiza.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/guiza.mp4` | Exacta | `atlas-28-guiza` | 960×540 | 1280×720 · 3 seg | OK |
| 29 | Zanzíbar | África | `zanzibar.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/zanzibar.mp4` | Exacta | `atlas-29-zanzibar` | 960×540 | 1280×720 · 6 seg | OK |
| 30 | Avenida de los Baobabs | África | `avenida de baobabs.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/africa/avenida de baobabs.mp4` | Equivalencia aprobada | `atlas-30-avenida-de-los-baobabs` | 960×540 | 1280×720 · 4 seg | OK |
| 31 | Kioto | Asia | `kioto.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/kioto.mp4` | Exacta | `atlas-31-kioto` | 960×540 | 1280×720 · 2 seg | OK |
| 32 | Bali | Asia | `bali.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/bali.mp4` | Exacta | `atlas-32-bali` | 960×540 | 1280×720 · 7 seg | OK |
| 33 | Dubái | Asia | `dubai.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/dubai.mp4` | Exacta | `atlas-33-dubai` | 960×540 | 1280×720 · 4 seg | OK |
| 34 | Taj Mahal | Asia | `taj mahal.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/taj mahal.mp4` | Exacta | `atlas-34-taj-mahal` | 960×540 | 1280×720 · 3 seg | OK |
| 35 | Bahía de Ha Long | Asia | `bahia de ha long.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/bahia de ha long.mp4` | Exacta | `atlas-35-bahia-de-ha-long` | 960×540 | 1280×720 · 4 seg | OK |
| 36 | Petra | Asia | `petra.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/petra.mp4` | Exacta | `atlas-36-petra` | 960×540 | 1280×720 · 5 seg | OK |
| 37 | Tokio | Asia | `tokio.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/tokio.mp4` | Exacta | `atlas-37-tokio` | 810×540 | 1080×720 · 4 seg | OK |
| 38 | Monte Fuji | Asia | `monte fuji.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/monte fuji.mp4` | Exacta | `atlas-38-monte-fuji` | 960×540 | 1280×720 · 7 seg | OK |
| 39 | Gran Muralla China | Asia | `gran muralla china.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/gran muralla china.mp4` | Exacta | `atlas-39-gran-muralla-china` | 960×540 | 1280×720 · 4 seg | OK |
| 40 | Sídney | Oceanía | `sidney.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/oceania/sidney.mp4` | Exacta | `atlas-40-sidney` | 960×540 | 1280×720 · 3 seg | OK |
| 41 | Milford Sound | Oceanía | `milford sounds.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/oceania/milford sounds.mp4` | Equivalencia aprobada | `atlas-41-milford-sound` | 960×540 | 1280×720 · 3 seg | OK |
| 42 | Bora Bora | Oceanía | `bora bora.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/oceania/bora bora.mp4` | Exacta | `atlas-42-bora-bora` | 960×540 | 1280×720 · 4 seg | OK |
| 43 | Gran Barrera de Coral | Oceanía | `gran arrecife de coral.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/oceania/gran arrecife de coral.mp4` | Equivalencia aprobada | `atlas-43-gran-barrera-de-coral` | 960×540 | 1280×720 · 4 seg | OK |
| 44 | Uluru | Oceanía | `uluru.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/oceania/uluru.mp4` | Exacta | `atlas-44-uluru` | 960×540 | 1280×720 · 9 seg | OK |
| 45 | Estambul | Europa | `estanbul.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/estanbul.mp4` | Equivalencia aprobada | `atlas-45-estambul` | 960×540 | 1280×720 · 4 seg | OK |
| 46 | Wadi Rum | Asia | `wadi rum.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/wadi rum.mp4` | Exacta | `atlas-46-wadi-rum` | 960×540 | 1280×720 · 3 seg | OK |
| 47 | Angkor Wat | Asia | `angkor wat.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/angkor wat.mp4` | Exacta | `atlas-47-angkor-wat` | 960×540 | 1280×720 · 7 seg | OK |
| 48 | Islas Lofoten | Europa | `islas lofoten.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/europa/islas lofoten.mp4` | Exacta | `atlas-48-islas-lofoten` | 960×540 | 1280×720 · 6 seg | OK |
| 49 | Maldivas | Asia | `maldivas.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/asia/maldivas.mp4` | Exacta | `atlas-49-maldivas` | 960×540 | 1280×720 · 6 seg | OK |
| 50 | Parque Nacional de Yosemite | América | `parque nacional del yosemite.mp4` | `C:/Users/Magnaurys J/Downloads/atlas destino/atlas destino/america/parque nacional del yosemite.mp4` | Equivalencia aprobada | `atlas-50-parque-nacional-de-yosemite` | 960×540 | 1280×720 · 4 seg | OK |

## 11. Anexo — Matriz de los 50 destinos
