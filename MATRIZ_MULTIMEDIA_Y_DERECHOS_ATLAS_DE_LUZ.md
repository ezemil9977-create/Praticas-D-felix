# Matriz multimedia y derechos — Atlas de Luz

Fecha: 15 de diciembre de 2026. Este documento separa dos cosas que no se pueden confundir:
**la integración técnica está verificada**; **los derechos no lo están**.

---

## 1. Verificación técnica (ejecutada)

Script: `evidencia-consolidacion-atlas/scripts/verificar-videos.mjs` (repetido en esta misión).
Salida literal:

```
Destinos: 50 · manifiesto: 50 · únicos: 50
Archivos comprobados: 150
Carpetas sin destino en public: immersive, preview
Sin problemas: 50 asociaciones, 150 archivos presentes.
Veredicto: ASOCIACIÓN COMPLETA Y ARCHIVOS PRESENTES
```

| Comprobación | Resultado |
|---|---|
| Destinos del catálogo | 50 |
| Entradas de manifiesto | 50 |
| Identificadores únicos | 50 |
| Destinos sin vídeo | 0 |
| Asociaciones cambiadas en esta misión | **0** |
| Archivos esperados | 150 (`preview.mp4`, `poster.jpg`, `immersive/index.m3u8`) |
| Archivos presentes | **150/150** |
| Problemas detectados | 0 |
| Carpetas sin destino | `public/media/atlas/videos/immersive/` y `.../preview/` (piloto antiguo de 3 destinos; no referenciadas; no se borran) |

Reproducción en vivo (Chrome headless, 1920×1080): Sídney → vídeo inmersivo con
`immersive/index.m3u8`, fase `immersive`, estado `playing`, `readyState 4`, **1** elemento `<video>` en
el DOM y **0** decodificadores de preview activos durante la inmersión.

## 2. Reparto de decodificadores

| Momento | Previews activos | Inmersivo | Total `<video>` en DOM |
|---|---|---|---|
| Mundo | hasta 2 | 0 | ≤2 |
| País / destino | hasta 2 | 0 | ≤2 |
| Inmersión abierta | 0 (pausados y liberados) | 1 | 1 |
| Regreso al globo | hasta 2 recuperados | 0 | ≤2 |

Medido: `videoDiagnostics()` = `{ activeDecoders: 0, domElements: 0, playing: 0 }` con 1 `<video>`
inmersivo en reproducción.

## 3. Audio

| Elemento | Estado |
|---|---|
| Carpeta de audios independiente en el repositorio | **No existe.** `find public -iname "*.mp3" -o "*.wav" -o "*.m4a"` devuelve 0 archivos |
| Audio dentro de los derivados inmersivos | 7 destinos con pista AAC 128 kbps, 48 kHz, de su propio original (documentado en `public/media/atlas/videos/PROCEDENCIA.md`) |
| Asociaciones de audio inventadas | Ninguna. No se asignó audio a los otros 43 destinos |
| Autoplay no solicitado | No: el visor arranca con sonido según decisión del dueño y ofrece «Silenciar»; al ocultar la pestaña se pausa |
| Controles accesibles | Botón «Activar sonido»/«Silenciar» con `aria-label` |
| Liberación | El `<video>` se destruye al cerrar el visor |

**Carpeta de audio en Descargas (comprobada el 16 dic 2026, solo lectura):**
`C:\Users\Magnaurys J\Downloads\todos los audios ordenados\todos los audios ordenados\`

| Dato | Valor |
|---|---|
| Archivos de audio | **48** (40 wav, 3 mp3, 2 flac, 2 m4a, 1 aiff) |
| Carpetas de categoría | 34 (con `.gitkeep`; 4 grupos: A_Naturaleza, B_Urbano, C_Ambientes_especiales, D_Capas_complementarias) |
| Tamaño | ≈ 909 MB (más `todos los audios ordenados.zip`, 786 MB, en la misma carpeta) |
| Copia en el repositorio | **No** (`public` no tiene archivos de audio; no se copió nada) |
| Nombres | Descriptivos por ambiente (p. ej. `A_Naturaleza/Aves_y_fauna/mixkit-morning-birds-singing-2467.wav`). No indican destino ni licencia |
| Inventario completo | `evidencia-final-atlas/datos/audios-descargas-inventario.txt` |

**Pendiente externo:** existen archivos, pero no un **criterio verificable de correspondencia**
(destino ↔ audio) ni licencia por archivo. Según el encargo, no se inicia la integración sin eso.
No se inventó ninguna correspondencia. El audio de los 7 derivados inmersivos sigue siendo el suyo
propio (AAC de su original), no procede de esta carpeta.

## 4. Matriz individual de derechos (50 destinos)

Criterio: sin evidencia documental de autor, fuente y licencia no se marca autorizado.
`PROCEDENCIA.md` declara autor desconocido, fuente desconocida y licencia no documentada en los 50.
Por eso **los 50 quedan en PENDIENTE DE AUTORIZACIÓN** y bloquean la publicación de cada recurso.

| Dato | Valor común a los 50 |
|---|---|
| Autor | Desconocido (ningún archivo lo declara) |
| Fuente | Desconocida (solo marca de contenedor `mp42`/`isom`; `creation_time` en 25 de 50) |
| Licencia | No documentada |
| Permiso de uso interno | Aprobado por el dueño (aptitud visual, dic. 2026) |
| Permiso de publicación | **NO** |
| Evidencia documental | Ninguna en el repositorio |

### 4.1 Tabla por destino

La lista sale de `verificar-videos.mjs` (identificador real, nombre real, carpeta real).

| ID | Destino | Carpeta | Archivos | Asociación | Autor | Licencia | Publicación |
|---|---|---|---|---|---|---|---|
| 1 | Punta Cana | `punta-cana/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 2 | Santo Domingo | `santo-domingo/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 3 | Samaná | `samana/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 4 | Río de Janeiro | `rio-de-janeiro/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 5 | Machu Picchu | `machu-picchu/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 6 | Nueva York | `nueva-york/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 7 | Banff | `banff/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 8 | Patagonia | `patagonia/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 9 | Cataratas del Iguazú | `cataratas-del-iguazu/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 10 | Desierto de Atacama | `desierto-de-atacama/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 11 | Salar de Uyuni | `salar-de-uyuni/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 12 | Torres del Paine | `torres-del-paine/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 13 | Roma | `roma/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 14 | Santorini | `santorini/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 15 | París | `paris/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 16 | Alpes suizos | `alpes-suizos/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 17 | Venecia | `venecia/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 18 | Skógafoss | `skogafoss/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 19 | Barcelona | `barcelona/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 20 | Costa Amalfitana | `costa-amalfitana/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 21 | Islandia – Diamond Beach | `islandia-diamond-beach/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 22 | Capadocia | `capadocia/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 23 | Sossusvlei | `sossusvlei/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 24 | Ciudad del Cabo | `ciudad-del-cabo/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 25 | Marrakech | `marrakech/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 26 | Serengeti | `serengeti/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 27 | Cataratas Victoria | `cataratas-victoria/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 28 | Guiza | `guiza/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 29 | Zanzíbar | `zanzibar/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 30 | Avenida de los Baobabs | `avenida-de-los-baobabs/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 31 | Kioto | `kioto/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 32 | Bali | `bali/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 33 | Dubái | `dubai/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 34 | Taj Mahal | `taj-mahal/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 35 | Bahía de Ha Long | `bahia-de-ha-long/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 36 | Petra | `petra/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 37 | Tokio | `tokio/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 38 | Monte Fuji | `monte-fuji/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 39 | Gran Muralla China | `gran-muralla-china/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 40 | Sídney | `sidney/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 41 | Milford Sound | `milford-sound/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 42 | Bora Bora | `bora-bora/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 43 | Gran Barrera de Coral | `gran-barrera-de-coral/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 44 | Uluru | `uluru/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 45 | Estambul | `estambul/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 46 | Wadi Rum | `wadi-rum/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 47 | Angkor Wat | `angkor-wat/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 48 | Islas Lofoten | `islas-lofoten/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 49 | Maldivas | `maldivas/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |
| 50 | Parque Nacional de Yosemite | `parque-nacional-de-yosemite/` | 3/3 OK | Confirmada | Desconocido | Sin documentar | PENDIENTE |

## 5. Qué falta para publicar

1. Identificar **autor** y **fuente** de cada una de las 50 grabaciones (o de sus originales en
   `Downloads/atlas destino/`).
2. Obtener **licencia o autorización escrita** de uso y de publicación por recurso.
3. Guardar la evidencia (captura de licencia, correo, contrato) junto a la matriz.
4. Solo entonces cambiar el estado de la fila de PENDIENTE a AUTORIZADO.

Ninguna de esas acciones está en mi alcance: dependen del dueño de los archivos y de terceros.
