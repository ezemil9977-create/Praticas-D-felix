# AUDITORÍA — INVENTARIO DE VÍDEOS TURÍSTICOS REALES DE ATLAS DE LUZ

- **Fecha:** 10 de diciembre de 2026
- **Ruta inspeccionada:** `C:\Users\Magnaurys J\Downloads\atlas destino\` (recursiva, solo lectura)
- **Estructura encontrada:** una subcarpeta repetida (`atlas destino/atlas destino/`) con cinco carpetas por continente: `africa`, `america`, `asia`, `europa`, `oceania`.
- **Método:** inventario recursivo de archivos; metadatos con ffprobe (códec, resolución, fps, duración, tamaño, audio, etiquetas de formato); medición de movimiento por diferencia de fotogramas entre el segundo 1 y el penúltimo segundo; extracción de fotogramas de muestra de Punta Cana, Santo Domingo y Samaná para inspección visual.
- **Restricciones cumplidas:** no se ha modificado, movido, renombrado ni eliminado ningún original; no se ha generado ningún derivado; no se han reactivado botones ni ventanas de vídeo; no se ha tocado la transición, el catálogo ni las secciones 1 y 2; sin commits, push ni despliegues.

**Conclusión:** la carpeta contiene **50 archivos MP4**, uno por cada destino oficial del catálogo. Son grabaciones con movimiento real (no fotografías animadas), con correspondencia 1:1 por nombre de archivo y carpeta continental. La auditoría anterior (`AUDITORIA_CORRESPONDENCIA_VIDEOS_REALES_ATLAS.md`) fue incompleta porque no inspeccionó esta carpeta; su conclusión de ausencia queda invalidada en lo que respecta a disponibilidad de material. Lo que sí se mantiene: los derivados que hoy están en el proyecto (`public/media/atlas/videos/`) siguen siendo fotografías animadas y siguen marcados como demostración, correctamente.

---

## 1. Cantidad de archivos por tipo

| Tipo | Cantidad |
|---|---:|
| Vídeo MP4 (H.264) | **50** |
| Fotografía fija (JPG/PNG) | 0 |
| Animación derivada de fotografía | 0 en esta carpeta¹ |
| Otros archivos (documentos, metadatos, enlaces) | 0 |

¹ Las animaciones de fotografía existen en el proyecto (`public/media/atlas/videos/preview/*.mp4`, HLS inmersivo), no aquí.

Distribución por carpeta continental: África 8 · América 13 · Asia 12 · Europa 12 · Oceanía 5 = **50 archivos**, 1.182.989.979 bytes (**≈1,10 GiB**).

Características técnicas comunes:

- **Formato:** MP4 (marca `mp42`/`isom`/`mp41`), códec de vídeo **H.264** en los 50.
- **Resolución:** 1920×1080 en 45 archivos; **3840×2160 (4K)** en 4 (`punta cana.mp4`, `Santo domingo.mp4`, `rio de janeiro.mp4`, `machu pichu.mp4`); `tokio.mp4` 1620×1080; `santorini.mp4` 1280×720; `barcelona.mp4` 1922×1080 (ancho no estándar, 2 px de diferencia).
- **Duración:** de 7,57 s (`machu pichu.mp4`) a 66,41 s (`samana.mp4`). La mayoría está entre 10 y 30 s.
- **Fotogramas por segundo:** entre 23,98 y 60 según archivo (mezcla de 24, 25, 29,97, 30, 47,95, 50 y 59,94/60). Nada bloqueante: al generar derivados se normalizará.
- **Audio:** 20 de 50 tienen pista AAC; 30 no tienen audio. (Esta misión no integra audio; se registra solo como dato.)
- **Etiquetas de formato:** solo `major_brand`, `minor_version`, `compatible_brands` y, en 25 de 50, `creation_time` (años 2016–2024). **Ningún archivo declara autor, licencia, fuente ni créditos.** Ver §5.

## 2. Inventario completo

El inventario detallado (50 filas: archivo, destino, duración, resolución, fps, tamaño, audio y medición de movimiento) está en el **Anexo A** de este informe, con los datos en crudo en `evidencia-videos-reales/inventario-originales.json` y `evidencia-videos-reales/motion-check.json`.

Clasificación por naturaleza del material:

- **Grabaciones turísticas con movimiento real: 50.** En los 50 archivos hay diferencia medible entre fotogramas (YAVG de diferencia entre el segundo 1 y el penúltimo: mínimo 7,38 en `monte fuji.mp4`, máximo 173,36 en `samana.mp4`; **ningún valor es 0**). En los derivados fotográficos actuales del proyecto esa diferencia era nula salvo el zoom: el fotograma inicial y el final eran la misma imagen.
- **Fotografías fijas: 0.** No hay ninguna imagen suelta en la carpeta.
- **Animaciones creadas a partir de fotografías: 0 detectadas en esta carpeta.** Todos los archivos tienen muchos fotogramas distintos (p. ej. `samana.mp4`: 1.592 fotogramas; `nueva york.mp4`: 1.446) y cambio de escena o de encuadre. La inspección visual de los tres destinos dominicanos lo confirma (ver §4).
- **Duplicados o derivados: ninguno.** Los 50 tamaños de archivo son distintos, no hay dos archivos para el mismo destino y ninguno coincide con los derivados del proyecto (que miden KB, no decenas de MB).

## 3. Matriz de cobertura de los 50 destinos

**Cobertura: 50 de 50 destinos con grabación real disponible.**

| Estado | Cantidad de destinos |
|---|---:|
| Con vídeo real confirmado | **50** |
| Pendientes (sin grabación) | 0 |
| Correspondencia no determinable | 0 (ver nota en §4) |

La matriz completa destino por destino está en el **Anexo B**.

## 4. Correspondencias confirmadas y dudosas

**Confirmadas (por nombre de archivo + carpeta continental, cruzadas con el catálogo oficial de 50 destinos):**

- Cada archivo lleva el nombre del destino (`punta cana.mp4`, `kioto.mp4`, `uluru.mp4`…) y vive en la carpeta de su continente. El cruce es 1:1: 50 archivos ↔ 50 destinos, sin sobrantes ni ausencias (salvo las variantes de nombre anotadas abajo).
- Coherencia continental: los 13 de América, 12 de Europa (incluidos Estambul ID 45 e Islas Lofoten ID 48, Europa en el catálogo oficial), 12 de Asia, 8 de África y 5 de Oceanía coinciden con la región oficial de cada destino en `destinos.data.ts`.

**Variantes de nombre resueltas (con evidencia, sin inventar):**

| Archivo | Nombre oficial | Nota |
|---|---|---|
| `estanbul.mp4` | Estambul (ID 45) | Falta una «t» en el nombre del archivo |
| `milford sounds.mp4` | Milford Sound (ID 41) | plural en el archivo |
| `diamond beach.mp4` (europa) | Islandia – Diamond Beach (ID 21) | carpeta `europa` confirma Islandia |
| `costa de amalfitana.mp4` | Costa Amalfitana (ID 20) | «de» añadida en el archivo |
| `avenida de baobabs.mp4` | Avenida de los Baobabs (ID 30) | sin «los» en el archivo |
| `gran arrecife de coral.mp4` | Gran Barrera de Coral (ID 43) | nombre descriptivo equivalente |
| `machu pichu.mp4` | Machu Picchu (ID 5) | grafía del archivo |
| `sidney.mp4` | Sídney (ID 40) | grafía del archivo |
| `parque nacional del yosemite.mp4` | Parque Nacional de Yosemite (ID 50) | «del» por «de» |
| `Santo domingo.mp4` | Santo Domingo (ID 2) | mayúscula inicial |

**Dudosas / no verificadas visualmente en esta misión:**

- La correspondencia se confirma por **nombre + carpeta**. Solo se inspeccionaron visualmente fotogramas de Punta Cana, Santo Domingo y Samaná (ver §6). Para los otros 47 destinos no se ha hecho inspección visual fotograma a fotograma: la correspondencia descansa en el nombre del archivo y la medición técnica (movimiento real, duración, resolución). Se clasifican como **confirmadas por nombre; verificación visual pendiente** en la siguiente etapa, antes de integrar.
- Dos archivos merecen una segunda mirada en la siguiente etapa por su baja diferencia entre fotogramas inicial y final: `monte fuji.mp4` (7,38) y `tokio.mp4` (8,78). Una diferencia baja puede ser un plano fijo legítimo (un monte que no se mueve) y no una fotografía animada; no se puede distinguir sin ver el vídeo. Quedan marcados para revisión visual, **no** declarados inválidos.

## 5. Estado de licencias y procedencia

- **En la carpeta no hay ningún documento** de procedencia, licencia, autor o créditos (ni `.txt`, ni `.md`, ni adjuntos).
- **En los metadatos de los archivos** solo hay marca de contenedor y, en la mitad de los casos, fecha de creación. No hay autor, fuente ni licencia declarados en ninguno de los 50.
- Por tanto: **procedencia y licencia: desconocidas en el material disponible.** No se inventa ninguna atribución en este informe ni en el código.
- Esto tiene una consecuencia práctica para la siguiente etapa: antes de publicar derivados de estas grabaciones conviene documentar su origen y derechos (quién grabó, con qué licencia o autorización). Hasta entonces, los clips seguirán sin marcarse como `integrated` en el manifiesto (el contrato exige `source` con archivo, licencia y origen).

## 6. Comprobación de Punta Cana, Santo Domingo y Samaná

Los tres destinos que hoy tienen demostraciones fotográficas **sí tienen grabación real** en la carpeta:

| Destino | Archivo real | Resolución | Duración | Tamaño | Movimiento (dif. 1 s ↔ final) | Inspección visual |
|---|---|---|---:|---:|---:|---|
| Punta Cana (ID 1) | `america/punta cana.mp4` | 3840×2160 | 19,2 s | 54,2 MB | 54,95 | Vista aérea de costa con resort: los fotogramas a 1 s, 6 s y 12 s muestran avance de dron (cambia el encuadre). Crea `creation_time` 2020. |
| Santo Domingo (ID 2) | `america/Santo domingo.mp4` | 3840×2160 | 20,65 s | 61,1 MB | 121,62 | Alcázar de Colón y plaza: fotogramas a 1 s, 6 s y 12 s con alejamiento claro y personas en la plaza. Movimiento real evidente. |
| Samaná (ID 3) | `america/samana.mp4` | 1920×1080 | 66,41 s | 45,3 MB | 173,36 | Playa tropical: en los primeros segundos el plano es casi fijo (patrón de olas) y la diferencia 1 s↔final es la mayor de los 50 (cambio de escena dentro del vídeo). 1.592 fotogramas. |

Evidencias: fotogramas y tiras en `evidencia-videos-reales/samples/` (`pc-strip.png`, `sd-strip.png`, `sam-strip.png`). Metadatos en `evidencia-videos-reales/inventario-originales.json`.

Nota de honestidad: en Punta Cana y Samaná, las muestras de los primeros 12 segundos se parecen mucho entre sí (vuelo estable sobre la costa / playa en calma). La medición completa (segundo 1 frente al penúltimo) confirma cambio real de contenido en ambos (54,95 y 173,36 sobre 255), muy lejos del caso fotográfico (misma imagen). Santo Domingo muestra movimiento claro ya en las muestras cortas.

## 7. Posibles problemas de reproducción a tener en cuenta en la siguiente etapa

Ninguno bloqueante para generar derivados (todos los archivos se abren y se miden bien con ffprobe/ffmpeg). Sí hay que prever:

1. **Resoluciones 4K (3840×2160)** en Punta Cana, Santo Domingo, Río de Janeiro y Machu Picchu: para la web se generarán derivados 1080p/720p; no se sirven los originales tal cual.
2. **Anchos no estándar:** `barcelona.mp4` 1922×1080 y `tokio.mp4` 1620×1080 (recorte 3:2). Al derivar se normaliza/sanea el tamaño.
3. **Mezcla de fps** (23,98 a 60): se normaliza en la generación de derivados.
4. **Duraciones dispares** (7,57 s a 66,41 s): Samaná (66 s) y Nueva York (60 s) necesitarán recorte o segmentación HLS por tramos en la siguiente etapa; el resto cabe en esquemas cortos.
5. **Audio presente en 20 archivos:** esta misión no lo integra. En la siguiente etapa se decidirá (típicamente silencio en previews, como hasta ahora).
6. **Rutas con espacios y una subcarpeta repetida** (`atlas destino/atlas destino/`): al copiar originales a un almacén seguro del proyecto se normalizarán nombres sin tocar los originales en Downloads.

## 8. Recomendación técnica para la siguiente etapa

1. **Documentar procedencia y derechos** de las 50 grabaciones (autor, fuente, licencia o autorización). Sin esto, el manifiesto no puede marcar ningún clip como `integrated` (contrato actual), aunque el material sea real.
2. **Verificación visual** de los 47 destinos no muestreados (al menos un fotograma inicial, medio y final por destino) y revisión expresa de `monte fuji.mp4` y `tokio.mp4`, para cerrar la correspondencia destino↔contenido antes de integrar.
3. **Copia de originales a un almacén del proyecto** (sin sobrescribir ni renombrar los de Downloads), con nombres normalizados (`<slug>-original.mp4`) y registro de procedencia por archivo.
4. **Generación de derivados desde la grabación** (nunca desde fotos): vista previa MP4 ≤720p en bucle y versión inmersiva HLS 1080p (segmentada si la duración lo exige, p. ej. Samaná y Nueva York). Pósters desde un fotograma real del vídeo.
5. **Sustituir las demostraciones fotográficas** de IDs 1–3 por los derivados reales, mantener intactos los originales y reactivar ventanas/botones solo cuando el derivado supere la validación (`isValidClip`: procedencia documentada, formatos correctos).
6. **Revalidar la transición** (ventana → expansión → inmersivo → regreso) con el material real y regenerar la grabación continua de evidencia, que hoy muestra el derivado fotográfico.

---

## Anexo A — Inventario completo (50 archivos)

Ruta base inspeccionada: `C:\Users\Magnaurys J\Downloads\atlas destino\atlas destino\`. Formato de todos: MP4 (H.264). «Movim.» = diferencia media de luminosidad entre el segundo 1 y el penúltimo segundo (YAVG de la diferencia de fotogramas): valores altos = cambio de escena/movimiento amplio; valores bajos = plano casi fijo. Ningún archivo tiene diferencia 0.

### África (8)

| ID | Archivo (carpeta africa) | Destino | Duración | Resolución | fps | Tamaño | Audio | Movim. |
|---:|---|---|---:|---|---:|---:|:---:|---:|
| 23 | `sossusvlei.mp4` | Sossusvlei | 22.76 s | 1920×1080 | 29.97 | 16.0 MB | aac | 23.0522 |
| 24 | `ciudad del cabo.mp4` | Ciudad del Cabo | 21.8 s | 1920×1080 | 29.97 | 15.4 MB | aac | 48.0758 |
| 25 | `marrakech.mp4` | Marrakech | 17.28 s | 1920×1080 | 25 | 7.8 MB | — | 15.8821 |
| 26 | `serengeti.mp4` | Serengeti | 17.66 s | 1920×1080 | 29.97 | 12.6 MB | aac | 131.222 |
| 27 | `cataratas victoria.mp4` | Cataratas Victoria | 10.99 s | 1920×1080 | 29.97 | 6.9 MB | aac | 40.6284 |
| 28 | `guiza.mp4` | Guiza | 9.62 s | 1920×1080 | 29.97 | 5.9 MB | aac | 134.506 |
| 29 | `zanzibar.mp4` | Zanzíbar | 22.8 s | 1920×1080 | 30 | 59.0 MB | — | 25.9677 |
| 30 | `avenida de baobabs.mp4` | Avenida de los Baobabs | 15.02 s | 1920×1080 | 23.98 | 10.6 MB | aac | 13.2345 |

### América (13)

| ID | Archivo (carpeta america) | Destino | Duración | Resolución | fps | Tamaño | Audio | Movim. |
|---:|---|---|---:|---|---:|---:|:---:|---:|
| 1 | `punta cana.mp4` | Punta Cana | 19.2 s | 3840×2160 | 25 | 54.2 MB | aac | 54.9468 |
| 2 | `Santo domingo.mp4` | Santo Domingo | 20.65 s | 3840×2160 | 23.98 | 61.1 MB | aac | 121.617 |
| 3 | `samana.mp4` | Samaná | 66.41 s | 1920×1080 | 23.98 | 45.3 MB | aac | 173.364 |
| 4 | `rio de janeiro.mp4` | Río de Janeiro | 26.16 s | 3840×2160 | 29.97 | 78.2 MB | — | 39.9496 |
| 5 | `machu pichu.mp4` | Machu Picchu | 7.57 s | 3840×2160 | 30 | 38.3 MB | — | 37.1449 |
| 6 | `nueva york.mp4` | Nueva York | 60.33 s | 1920×1080 | 23.98 | 42.0 MB | aac | 141.719 |
| 7 | `banff.mp4` | Banff | 22.93 s | 1920×1080 | 30 | 14.3 MB | — | 24.5757 |
| 8 | `patagonia.mp4` | Patagonia | 16.88 s | 1920×1080 | 29.97 | 8.9 MB | — | 17.4058 |
| 9 | `cataratas del iguazu.mp4` | Cataratas del Iguazú | 20.99 s | 1920×1080 | 59.94 | 24.9 MB | — | 110.025 |
| 10 | `desierto de atacama.mp4` | Desierto de Atacama | 25.96 s | 1920×1080 | 59.94 | 30.6 MB | — | 114.81 |
| 11 | `salar de uyuni.mp4` | Salar de Uyuni | 11.55 s | 1920×1080 | 47.95 | 5.0 MB | — | 38.6134 |
| 12 | `torres del paine.mp4` | Torres del Paine | 19.37 s | 1920×1080 | 59.94 | 25.3 MB | — | 39.1948 |
| 50 | `parque nacional del yosemite.mp4` | Parque Nacional de Yosemite | 12.88 s | 1920×1080 | 59.94 | 21.7 MB | — | 39.4784 |

### Asia (12)

| ID | Archivo (carpeta asia) | Destino | Duración | Resolución | fps | Tamaño | Audio | Movim. |
|---:|---|---|---:|---|---:|---:|:---:|---:|
| 31 | `kioto.mp4` | Kioto | 8.01 s | 1920×1080 | 59.94 | 9.5 MB | — | 30.3403 |
| 32 | `bali.mp4` | Bali | 24.49 s | 1920×1080 | 25 | 17.2 MB | aac | 38.2112 |
| 33 | `dubai.mp4` | Dubái | 12.97 s | 1920×1080 | 60 | 39.5 MB | — | 38.0484 |
| 34 | `taj mahal.mp4` | Taj Mahal | 11.3 s | 1920×1080 | 30 | 8.7 MB | — | 24.5567 |
| 35 | `bahia de ha long.mp4` | Bahía de Ha Long | 13.78 s | 1920×1080 | 29.97 | 4.1 MB | — | 96.9138 |
| 36 | `petra.mp4` | Petra | 19.28 s | 1920×1080 | 25 | 12.3 MB | aac | 22.7895 |
| 37 | `tokio.mp4` | Tokio | 14.76 s | 1620×1080 | 24 | 10.3 MB | aac | 8.78222 |
| 38 | `monte fuji.mp4` | Monte Fuji | 27.08 s | 1920×1080 | 25 | 52.0 MB | — | 7.38054 |
| 39 | `gran muralla china.mp4` | Gran Muralla China | 12.46 s | 1920×1080 | 59.94 | 7.1 MB | — | 14.8417 |
| 46 | `wadi rum.mp4` | Wadi Rum | 8.12 s | 1920×1080 | 50 | 11.6 MB | — | 35.8273 |
| 47 | `angkor wat.mp4` | Angkor Wat | 25.41 s | 1920×1080 | 29.97 | 17.9 MB | aac | 26.6501 |
| 49 | `maldivas.mp4` | Maldivas | 23 s | 1920×1080 | 25 | 14.7 MB | aac | 45.81 |

### Europa (12)

| ID | Archivo (carpeta europa) | Destino | Duración | Resolución | fps | Tamaño | Audio | Movim. |
|---:|---|---|---:|---|---:|---:|:---:|---:|
| 13 | `roma.mp4` | Roma | 10.4 s | 1920×1080 | 25 | 8.9 MB | — | 31.467 |
| 14 | `santorini.mp4` | Santorini | 29.12 s | 1280×720 | 29.97 | 10.4 MB | aac | 119.825 |
| 15 | `paris.mp4` | París | 21.35 s | 1920×1080 | 59.94 | 21.2 MB | — | 36.3697 |
| 16 | `alpes suizos.mp4` | Alpes suizos | 14.06 s | 1920×1080 | 23.98 | 11.4 MB | — | 119.544 |
| 17 | `venecia.mp4` | Venecia | 17.65 s | 1920×1080 | 29.97 | 21.9 MB | — | 41.6308 |
| 18 | `skogafoss.mp4` | Skógafoss | 12.48 s | 1920×1080 | 23.98 | 7.0 MB | aac | 23.898 |
| 19 | `barcelona.mp4` | Barcelona | 16.06 s | 1922×1080 | 23.98 | 11.0 MB | aac | 33.6353 |
| 20 | `costa de amalfitana.mp4` | Costa Amalfitana | 15.37 s | 1920×1080 | 30 | 18.5 MB | — | 37.1995 |
| 21 | `diamond beach.mp4` | Islandia – Diamond Beach | 18.47 s | 1920×1080 | 59.94 | 50.6 MB | — | 21.9813 |
| 22 | `capadocia.mp4` | Capadocia | 10.4 s | 1920×1080 | 25 | 5.5 MB | — | 20.7269 |
| 45 | `estanbul.mp4` | Estambul | 14.5 s | 1920×1080 | 50 | 43.6 MB | — | 28.6479 |
| 48 | `islas lofoten.mp4` | Islas Lofoten | 23.76 s | 1920×1080 | 29.97 | 16.7 MB | aac | 69.8163 |

### Oceanía (5)

| ID | Archivo (carpeta oceania) | Destino | Duración | Resolución | fps | Tamaño | Audio | Movim. |
|---:|---|---|---:|---|---:|---:|:---:|---:|
| 40 | `sidney.mp4` | Sídney | 9.96 s | 1920×1080 | 60 | 7.3 MB | aac | 17.8033 |
| 41 | `milford sounds.mp4` | Milford Sound | 9.96 s | 1920×1080 | 25 | 5.8 MB | — | 17.8365 |
| 42 | `bora bora.mp4` | Bora Bora | 15.62 s | 1920×1080 | 29.97 | 35.5 MB | — | 143.764 |
| 43 | `gran arrecife de coral.mp4` | Gran Barrera de Coral | 14.6 s | 1920×1080 | 30 | 22.5 MB | — | 57.9228 |
| 44 | `uluru.mp4` | Uluru | 34.23 s | 1920×1080 | 29.97 | 41.5 MB | — | 120.863 |
## Anexo B — Matriz de cobertura (50 destinos)

| ID | Destino oficial | Grabación real | Archivo original | Resolución | Duración | Estado |
|---:|---|:---:|---|---:|---:|---|
| 1 | Punta Cana | Sí | `atlas destino\america\punta cana.mp4` | 3840×2160 | 19.2 s | Confirmado por nombre; movimiento medido |
| 2 | Santo Domingo | Sí | `atlas destino\america\Santo domingo.mp4` | 3840×2160 | 20.65 s | Confirmado por nombre; movimiento medido |
| 3 | Samaná | Sí | `atlas destino\america\samana.mp4` | 1920×1080 | 66.41 s | Confirmado por nombre; movimiento medido |
| 4 | Río de Janeiro | Sí | `atlas destino\america\rio de janeiro.mp4` | 3840×2160 | 26.16 s | Confirmado por nombre; movimiento medido |
| 5 | Machu Picchu | Sí | `atlas destino\america\machu pichu.mp4` | 3840×2160 | 7.57 s | Confirmado por nombre; movimiento medido |
| 6 | Nueva York | Sí | `atlas destino\america\nueva york.mp4` | 1920×1080 | 60.33 s | Confirmado por nombre; movimiento medido |
| 7 | Banff | Sí | `atlas destino\america\banff.mp4` | 1920×1080 | 22.93 s | Confirmado por nombre; movimiento medido |
| 8 | Patagonia | Sí | `atlas destino\america\patagonia.mp4` | 1920×1080 | 16.88 s | Confirmado por nombre; movimiento medido |
| 9 | Cataratas del Iguazú | Sí | `atlas destino\america\cataratas del iguazu.mp4` | 1920×1080 | 20.99 s | Confirmado por nombre; movimiento medido |
| 10 | Desierto de Atacama | Sí | `atlas destino\america\desierto de atacama.mp4` | 1920×1080 | 25.96 s | Confirmado por nombre; movimiento medido |
| 11 | Salar de Uyuni | Sí | `atlas destino\america\salar de uyuni.mp4` | 1920×1080 | 11.55 s | Confirmado por nombre; movimiento medido |
| 12 | Torres del Paine | Sí | `atlas destino\america\torres del paine.mp4` | 1920×1080 | 19.37 s | Confirmado por nombre; movimiento medido |
| 13 | Roma | Sí | `atlas destino\europa\roma.mp4` | 1920×1080 | 10.4 s | Confirmado por nombre; movimiento medido |
| 14 | Santorini | Sí | `atlas destino\europa\santorini.mp4` | 1280×720 | 29.12 s | Confirmado por nombre; movimiento medido |
| 15 | París | Sí | `atlas destino\europa\paris.mp4` | 1920×1080 | 21.35 s | Confirmado por nombre; movimiento medido |
| 16 | Alpes suizos | Sí | `atlas destino\europa\alpes suizos.mp4` | 1920×1080 | 14.06 s | Confirmado por nombre; movimiento medido |
| 17 | Venecia | Sí | `atlas destino\europa\venecia.mp4` | 1920×1080 | 17.65 s | Confirmado por nombre; movimiento medido |
| 18 | Skógafoss | Sí | `atlas destino\europa\skogafoss.mp4` | 1920×1080 | 12.48 s | Confirmado por nombre; movimiento medido |
| 19 | Barcelona | Sí | `atlas destino\europa\barcelona.mp4` | 1922×1080 | 16.06 s | Confirmado por nombre; movimiento medido |
| 20 | Costa Amalfitana | Sí | `atlas destino\europa\costa de amalfitana.mp4` | 1920×1080 | 15.37 s | Confirmado por nombre; movimiento medido |
| 21 | Islandia – Diamond Beach | Sí | `atlas destino\europa\diamond beach.mp4` | 1920×1080 | 18.47 s | Confirmado por nombre; movimiento medido |
| 22 | Capadocia | Sí | `atlas destino\europa\capadocia.mp4` | 1920×1080 | 10.4 s | Confirmado por nombre; movimiento medido |
| 23 | Sossusvlei | Sí | `atlas destino\africa\sossusvlei.mp4` | 1920×1080 | 22.76 s | Confirmado por nombre; movimiento medido |
| 24 | Ciudad del Cabo | Sí | `atlas destino\africa\ciudad del cabo.mp4` | 1920×1080 | 21.8 s | Confirmado por nombre; movimiento medido |
| 25 | Marrakech | Sí | `atlas destino\africa\marrakech.mp4` | 1920×1080 | 17.28 s | Confirmado por nombre; movimiento medido |
| 26 | Serengeti | Sí | `atlas destino\africa\serengeti.mp4` | 1920×1080 | 17.66 s | Confirmado por nombre; movimiento medido |
| 27 | Cataratas Victoria | Sí | `atlas destino\africa\cataratas victoria.mp4` | 1920×1080 | 10.99 s | Confirmado por nombre; movimiento medido |
| 28 | Guiza | Sí | `atlas destino\africa\guiza.mp4` | 1920×1080 | 9.62 s | Confirmado por nombre; movimiento medido |
| 29 | Zanzíbar | Sí | `atlas destino\africa\zanzibar.mp4` | 1920×1080 | 22.8 s | Confirmado por nombre; movimiento medido |
| 30 | Avenida de los Baobabs | Sí | `atlas destino\africa\avenida de baobabs.mp4` | 1920×1080 | 15.02 s | Confirmado por nombre; movimiento medido |
| 31 | Kioto | Sí | `atlas destino\asia\kioto.mp4` | 1920×1080 | 8.01 s | Confirmado por nombre; movimiento medido |
| 32 | Bali | Sí | `atlas destino\asia\bali.mp4` | 1920×1080 | 24.49 s | Confirmado por nombre; movimiento medido |
| 33 | Dubái | Sí | `atlas destino\asia\dubai.mp4` | 1920×1080 | 12.97 s | Confirmado por nombre; movimiento medido |
| 34 | Taj Mahal | Sí | `atlas destino\asia\taj mahal.mp4` | 1920×1080 | 11.3 s | Confirmado por nombre; movimiento medido |
| 35 | Bahía de Ha Long | Sí | `atlas destino\asia\bahia de ha long.mp4` | 1920×1080 | 13.78 s | Confirmado por nombre; movimiento medido |
| 36 | Petra | Sí | `atlas destino\asia\petra.mp4` | 1920×1080 | 19.28 s | Confirmado por nombre; movimiento medido |
| 37 | Tokio | Sí | `atlas destino\asia\tokio.mp4` | 1620×1080 | 14.76 s | Confirmado por nombre; movimiento medido |
| 38 | Monte Fuji | Sí | `atlas destino\asia\monte fuji.mp4` | 1920×1080 | 27.08 s | Confirmado por nombre; movimiento medido |
| 39 | Gran Muralla China | Sí | `atlas destino\asia\gran muralla china.mp4` | 1920×1080 | 12.46 s | Confirmado por nombre; movimiento medido |
| 40 | Sídney | Sí | `atlas destino\oceania\sidney.mp4` | 1920×1080 | 9.96 s | Confirmado por nombre; movimiento medido |
| 41 | Milford Sound | Sí | `atlas destino\oceania\milford sounds.mp4` | 1920×1080 | 9.96 s | Confirmado por nombre; movimiento medido |
| 42 | Bora Bora | Sí | `atlas destino\oceania\bora bora.mp4` | 1920×1080 | 15.62 s | Confirmado por nombre; movimiento medido |
| 43 | Gran Barrera de Coral | Sí | `atlas destino\oceania\gran arrecife de coral.mp4` | 1920×1080 | 14.6 s | Confirmado por nombre; movimiento medido |
| 44 | Uluru | Sí | `atlas destino\oceania\uluru.mp4` | 1920×1080 | 34.23 s | Confirmado por nombre; movimiento medido |
| 45 | Estambul | Sí | `atlas destino\europa\estanbul.mp4` | 1920×1080 | 14.5 s | Confirmado por nombre; movimiento medido |
| 46 | Wadi Rum | Sí | `atlas destino\asia\wadi rum.mp4` | 1920×1080 | 8.12 s | Confirmado por nombre; movimiento medido |
| 47 | Angkor Wat | Sí | `atlas destino\asia\angkor wat.mp4` | 1920×1080 | 25.41 s | Confirmado por nombre; movimiento medido |
| 48 | Islas Lofoten | Sí | `atlas destino\europa\islas lofoten.mp4` | 1920×1080 | 23.76 s | Confirmado por nombre; movimiento medido |
| 49 | Maldivas | Sí | `atlas destino\asia\maldivas.mp4` | 1920×1080 | 23 s | Confirmado por nombre; movimiento medido |
| 50 | Parque Nacional de Yosemite | Sí | `atlas destino\america\parque nacional del yosemite.mp4` | 1920×1080 | 12.88 s | Confirmado por nombre; movimiento medido |

## Anexo C — Evidencias de esta auditoría

Carpeta `evidencia-videos-reales/` del proyecto:

- `inventario-originales.json` — metadatos ffprobe de los 50 archivos (códec, resolución, fps, duración, tamaño, audio).
- `motion-check.json` — diferencia de fotogramas (movimiento) y etiquetas de formato de los 50.
- `inventario-correspondencia.json` — cruce archivo ↔ destino oficial con variantes de nombre resueltas.
- `samples/pc-strip.png`, `samples/sd-strip.png`, `samples/sam-strip.png` — fotogramas a 1 s, 6 s y 12 s de Punta Cana, Santo Domingo y Samaná.
- `puntacana-strip.png`, `samana-strip.png`, `santodomingo-strip.png` — tiras de la auditoría anterior (derivados fotográficos, para contraste).
- Scripts de inspección en solo lectura: `probe-originals.ps1`, `motion-and-tags2.ps1`, `extract-samples.ps1`, `summarize-inventory.mjs`, `build-report-tables.mjs`.
