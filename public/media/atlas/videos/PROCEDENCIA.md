# Procedencia de los vídeos reales — Atlas de Luz

Estado a 10 de diciembre de 2026. Documento de trazabilidad: no es una licencia.

## Resumen

- **50 grabaciones**, una por destino oficial, en `C:\Users\Magnaurys J\Downloads\atlas destino\atlas destino\` (carpetas `africa`, `america`, `asia`, `europa`, `oceania`).
- **Aptitud visual:** certificada por el propietario (dic. 2026), incluidos los 14 vídeos con observaciones.
- **Autor:** desconocido. Ningún archivo lo declara.
- **Fuente:** desconocida. Solo marca de contenedor (`mp42`/`isom`) y, en 25 de 50, `creation_time` (2016–2024).
- **Licencia:** no documentada. No hay documento de derechos en la carpeta ni etiqueta en los archivos.
- **Publicación:** NO autorizada todavía. La integración es local. Antes de publicar hay que identificar autor y fuente de cada grabación y fijar licencia o autorización de uso.

## Trazabilidad

Cada derivado vive en `public/media/atlas/videos/<slug>/` y procede de un único original:

| Derivado | Uso | Especificación |
|---|---|---|
| `preview.mp4` | ventana circular sobre el globo | H.264 960×540 máx., 24 fps, sin audio, 6 s en bucle |
| `immersive/index.m3u8` + `seg*.ts` | reproducción inmersiva | HLS H.264 1280×720 máx., 30 fps, segmentos de 4 s; con audio en los 7 destinos de la lista de abajo, sin audio en los otros 43 |
| `poster.jpg` | póster del visor | fotograma real del vídeo, 640 px de ancho |

El mapa completo archivo original → destino está en `evidencia-integracion-videos/mapa-correspondencia.json` y en `src/app/pages/seccion3/atlas/data/videos-reales.data.ts`.

## Recortes documentados

- **Ciudad del Cabo (ID 24):** el original tiene un segmento negro de 0,30 s al final (21,45–21,76 s). El derivado inmersivo termina en 21,3 s. El original no se ha tocado.

## Audio integrado (misión de audio, dic. 2026)

Solo 7 originales tienen sonido real aprovechable. Su derivado inmersivo lleva la pista original en AAC 128 kbps, 48 kHz, estéreo. Los demás siguen sin audio.

| ID | Destino | Original | Proceso aplicado al derivado |
|---|---|---|---|
| 6 | Nueva York | `america/nueva york.mp4` | sin proceso |
| 18 | Skógafoss | `europa/skogafoss.mp4` | sin proceso |
| 40 | Sídney | `oceania/sidney.mp4` | sin proceso |
| 27 | Cataratas Victoria | `africa/cataratas victoria.mp4` | sin proceso |
| 3 | Samaná | `america/samana.mp4` | atenuación −3 dB + limitador a −1,5 dBFS (pico original −0,06 dB) |
| 26 | Serengeti | `africa/serengeti.mp4` | sin proceso |
| 28 | Guiza | `africa/guiza.mp4` | ganancia +8 dB + limitador a −1,5 dBFS (nivel original muy bajo) |

Las vistas previas siguen sin audio en los 50 destinos. Detalle y medidas en `INFORME_INTEGRACION_AUDIO_7_DESTINOS_ATLAS.md` y `evidencia-audio-7/`.

## Restricciones aplicadas

- Los 50 originales no se han modificado, movido, renombrado ni eliminado (tamaños verificados contra el inventario: 50/50 intactos; SHA-256 de los 7 con audio registrado en el informe).
- Sin audio integrado en 43 destinos.
- Los antiguos derivados fotográficos (`preview/*-loop.mp4`, `immersive/{puntacana,santodomingo,samana}/`) siguen en disco como demostración técnica antigua, pero **ya no se referencian** y no forman parte de la experiencia.
