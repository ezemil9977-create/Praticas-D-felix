# AUDITORÍA — CORRESPONDENCIA DE VÍDEOS REALES EN ATLAS DE LUZ

- **Fecha:** 10 de diciembre de 2026
- **Motivo:** corrección crítica del propietario. La experiencia inmersiva reproducía archivos MP4 generados desde fotografías estáticas (imagen fija con zoom digital), presentados como vídeos turísticos. Un MP4 derivado de una foto no es una grabación turística real.
- **Alcance de la corrección:** `/seccion3` y módulos Atlas. Sin tocar `/seccion1` ni `/seccion2`, sin tocar el catálogo oficial de 50 destinos, sin sobrescribir originales, sin inventar contenido, sin servicios, sin despliegues, sin commits ni push. No se ha comenzado el trabajo de audio.

**Conclusión en una frase:** en el proyecto no existe ninguna grabación turística real. Los tres únicos «vídeos» son derivados de fotografías. Se ha retirado su clasificación de vídeo real; los 50 destinos quedan honestamente como «Sin vídeo integrado» hasta que existan grabaciones reales.

---

## 1. Vídeos originales encontrados

**Ninguno.** No se encontró ninguna grabación turística real (archivo de vídeo grabado en el destino) en todo el repositorio.

Búsqueda realizada (10 dic. 2026):

- Inventario completo de archivos en `public/` y `src/`: solo fotografías JPG, texturas del globo y datos geoespaciales.
- Búsqueda en todo el proyecto (sin `node_modules` ni `dist`) por extensiones `.mp4`, `.mov`, `.webm`, `.mkv`, `.avi`, `.m3u8` y segmentos `.ts` de vídeo.
- Revisión de carpetas: `public/media/atlas/videos/`, `public/media/destinos/`, `public/media/areas/`, `evidencia-videos-atlas/`, `evidencia-transicion-inmersiva/`, `screenshots/`.
- Revisión de la documentación de misiones anteriores: `INFORME_IMPLEMENTACION_VIDEOS_ATLAS_POR_REGION.md`, `AUDITORIA_FUNCIONAL_EXPERIENCIA_INMERSIVA_ATLAS.md`, `INFORME_IMPLEMENTACION_TRANSICION_INMERSIVA_ATLAS.md`.

Resultado: los únicos archivos de vídeo del proyecto son los 3 derivados fotográficos de vista previa y los 3 derivados fotográficos inmersivos (HLS), más la grabación de evidencia de la misión anterior. No hay masters de vídeo (`original.mp4`, cámaras, drones, etc.) en ninguna carpeta.

## 2. Ubicación de cada archivo

| # | Archivo | Ubicación | Destino | Qué es |
|---|---|---|---|---|
| 1 | `puntacana-loop.mp4` | `public/media/atlas/videos/preview/` | Punta Cana (ID 1) | Derivado de foto con zoom |
| 2 | `santodomingo-loop.mp4` | `public/media/atlas/videos/preview/` | Santo Domingo (ID 2) | Derivado de foto con zoom |
| 3 | `samana-loop.mp4` | `public/media/atlas/videos/preview/` | Samaná (ID 3) | Derivado de foto con zoom |
| 4 | `immersive/puntacana/index.m3u8` + `seg000.ts` | `public/media/atlas/videos/immersive/puntacana/` | Punta Cana (ID 1) | HLS derivado de la foto |
| 5 | `immersive/santodomingo/index.m3u8` + `seg000.ts` | `public/media/atlas/videos/immersive/santodomingo/` | Santo Domingo (ID 2) | HLS derivado de la foto |
| 6 | `immersive/samana/index.m3u8` + `seg000.ts` | `public/media/atlas/videos/immersive/samana/` | Samaná (ID 3) | HLS derivado de la foto |
| 7 | `grabacion-globo-inmersivo-regreso.mp4` | `evidencia-transicion-inmersiva/` | Punta Cana (recorrido) | Grabación de evidencia de la misión de transición; reproduce el derivado fotográfico |

Fotografías maestras relacionadas (originales, intactas):

| Archivo | Ubicación | Destino | Licencia |
|---|---|---|---|
| `puntacana.jpg` | `public/media/destinos/` | Punta Cana | CC BY 2.0 (channone, Wikimedia Commons) |
| `santodomingo.jpg` | `public/media/destinos/` | Santo Domingo | CC BY-SA 3.0 (Ernesto Fortuna) |
| `samana.jpg` | `public/media/destinos/` | Samaná | CC BY-SA 3.0 (AMartiniouk, Salto El Limón) |
| `puertoplata.jpg` | `public/media/destinos/` | Puerto Plata (foto; no figura en el catálogo oficial de 50) | CC BY 2.0 |

## 3. Destino correspondiente

| Destino (catálogo oficial) | ID | Ventana circular | Reproductor inmersivo | ¿Grabación real? |
|---|---|---|---|---|
| Punta Cana | 1 | `preview/puntacana-loop.mp4` (antes de la corrección) | `immersive/puntacana/index.m3u8` (antes) | **No**: foto `puntacana.jpg` |
| Santo Domingo | 2 | `preview/santodomingo-loop.mp4` (antes) | `immersive/santodomingo/index.m3u8` (antes) | **No**: foto `santodomingo.jpg` |
| Samaná | 3 | `preview/samana-loop.mp4` (antes) | `immersive/samana/index.m3u8` (antes) | **No**: foto `samana.jpg` |
| IDs 4–50 (47 destinos) | — | — | — | **No**: sin ningún archivo |

La correspondencia destino↔archivo era correcta (cada ventana abría su propio derivado); el problema no era de correspondencia, sino de naturaleza del material: era fotografía animada, no grabación. Vista previa e inmersivo procedían del mismo maestro fotográfico por destino, así que había continuidad entre ambos, pero el contenido nunca fue movimiento real del lugar.

## 4. Diferencia entre grabaciones reales y fotografías animadas

| | Grabación turística real | Derivados actuales (antes de la corrección) |
|---|---|---|
| Origen | Cámara grabando el lugar en movimiento | Una fotografía fija convertida a vídeo con ffmpeg |
| Movimiento | Personas, agua, viento, cámara: movimiento real | Solo zoom/paneo digital sobre la misma imagen (efecto Ken Burns) |
| Variación entre fotogramas | Rica y continua | Nula salvo el zoom: el fotograma a 1 s, 4 s y 7 s es la misma foto |
| Prueba en esta auditoría | — | Tiras de 3 fotogramas (1 s, 4 s, 7 s) idénticos en los tres destinos (`evidencia-videos-reales/*-strip.png`) |

Verificación técnica (ffprobe, 10 dic. 2026):

| Archivo de vista previa | Formato | Resolución | Duración |
|---|---|---|---|
| `puntacana-loop.mp4` | H.264 + AAC | 1080×720, 24 fps | 8,0 s |
| `santodomingo-loop.mp4` | H.264 + AAC | 964×720, 24 fps | 8,0 s |
| `samana-loop.mp4` | H.264 + AAC | 1082×720, 24 fps | 8,0 s |

| Archivo inmersivo (segmento TS) | Formato | Resolución | Duración |
|---|---|---|---|
| `puntacana/seg000.ts` | H.264 (sin audio) | 1920×1080, 24 fps | 10,0 s |
| `santodomingo/seg000.ts` | H.264 (sin audio) | 1920×1080, 24 fps | 10,0 s |
| `samana/seg000.ts` | H.264 (sin audio) | 1920×1080, 24 fps | 10,0 s |

## 5. Archivos que actualmente se reproducen

**Después de la corrección: ninguno.**

- El manifiesto (`media-manifest.data.ts`) solo hace reproducibles los clips en estado `integrated`. Los tres clips han pasado a `associated` (demostración fotográfica), así que `mediaFor()` devuelve `undefined` para los 50 destinos.
- En la página, el panel de regiones muestra «Sin vídeo integrado» en los 50 destinos, sin botones «Ver vídeo» (verificado en el navegador: 50 elementos «Sin vídeo integrado», 0 botones de reproducción, 0 ventanas de vídeo en el globo).
- `openImmersive()` no crea capa ni decodificador para ningún destino, porque no hay medio reproducible. La infraestructura de transición (máquina de estados, expansión, suspensión, regreso) queda intacta y lista para cuando existan grabaciones reales.

Antes de la corrección, la ventana circular reproducía `preview/<slug>-loop.mp4` y el reproductor inmersivo reproducía `immersive/<slug>/index.m3u8`, ambos derivados de la misma fotografía del destino. Los archivos permanecen en el repositorio (no se han borrado ni sobrescrito) como demostración técnica trazable, pero ya no se presentan como vídeos turísticos.

## 6. Correcciones necesarias

Aplicadas en esta misión:

1. **Retirada la clasificación de vídeo real** en `clips/clips.data.ts`: los tres clips pasan de `status: 'integrated'` a `status: 'associated'`, con `source` explícito: «DEMOSTRACIÓN FOTOGRÁFICA (no grabación real): derivado ffmpeg de la foto …; imagen fija con zoom digital». La documentación del archivo declara que no son grabaciones y que ningún destino tiene todavía vídeo real integrado.
2. **Contrato reforzado** en `data/media-manifest.data.ts`: un derivado de fotografía nunca cuenta como reproducible; solo un derivado trazable a un maestro de vídeo real (archivo, licencia y origen en `source`) puede pasar a `integrated`.
3. **Tests actualizados** al nuevo contrato honesto (`catalogo.spec.ts` y `atlas-globe.spec.ts`): `reproducibleIds()` = `[]`, 50 destinos «sin vídeo», sin botones «Ver vídeo» y apertura sin capa ni decodificador. **Resultado: 159/159 tests, EXIT:0. Build de desarrollo: EXIT:0.**
4. **Integridad conservada:** hashes idénticos a la base conocida (`destinos.data.ts` `4cd9b0de…`, `seccion1.ts` `34d7b10e…`, `seccion2.ts` `8c065f1b…`). Las fotografías maestras y los derivados fotográficos no se han modificado.

Pendientes (requieren material que no existe en el proyecto):

5. **Aportar grabaciones turísticas reales** por destino (originales), con licencia y procedencia documentadas.
6. Cuando lleguen: generar derivados de vista previa e inmersivos **desde la grabación** (nunca desde fotos), conservar los originales intactos, verificar movimiento real y correspondencia, y solo entonces marcar el clip como `integrated`. La transición (ventana → expansión → inmersivo → regreso) reutilizará ese mismo material, con continuidad entre ventana e inmersivo.

## 7. Destinos sin grabación disponible

**Los 50.** Ningún destino del catálogo oficial dispone de grabación turística real en el proyecto:

- IDs 1–3 (Punta Cana, Santo Domingo, Samaná): solo fotografía animada (demostración técnica).
- IDs 4–50 (47 destinos): sin archivo de vídeo de ningún tipo.

Esto se refleja ya en la interfaz («Sin vídeo integrado» en los 50) y en el manifiesto (0 reproducibles).

## 8. Evidencias de reproducción real

- **Del material anterior (fotografía animada):** tiras de fotogramas a 1 s, 4 s y 7 s de cada inmersivo en `evidencia-videos-reales/puntacana-strip.png`, `samana-strip.png` y `santodomingo-strip.png`. Los tres fotogramas de cada tira son la misma imagen: no hay movimiento grabado, solo zoom digital. Metadatos ffprobe en §4.
- **De la corrección en la página:** verificación en Chrome real tras recargar `/seccion3`: panel con 50 destinos, los 50 con «Sin vídeo integrado», 0 botones «Ver vídeo», 0 elementos de vídeo en el globo. Build EXIT:0; tests 159/159.
- **De la infraestructura de transición:** sigue verificada por la misión anterior (grabación continua `evidencia-transicion-inmersiva/grabacion-globo-inmersivo-regreso.mp4`), pero ojo: esa grabación muestra el derivado fotográfico. Cuando existan grabaciones reales, deberá regenerarse con el material auténtico.

---

### Resumen

- **DEFECTO confirmado y corregido en clasificación:** la experiencia inmersiva presentaba fotografías animadas como vídeos turísticos. Ahora ningún destino se anuncia con vídeo.
- **Material auténtico: ausente.** No se ha encontrado ninguna grabación real en el repositorio, la documentación ni las carpetas de evidencia. No se ha fabricado ningún sustituto.
- **Siguiente paso necesario:** aportar las grabaciones turísticas reales por destino (con licencia). Con ese material, la corrección es mecánica: derivados desde la grabación, verificación de movimiento y correspondencia, y reactivación de la transición sobre material real.
