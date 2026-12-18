# INFORME — INTEGRACIÓN DEL AUDIO ORIGINAL EN 7 DESTINOS (ATLAS DE LUZ)

- **Fecha:** 10 de diciembre de 2026
- **Alcance:** añadir la pista de audio original al derivado inmersivo de los 7 destinos con sonido real.
- **Estado:** derivados generados y verificados. **Falta la escucha humana del dueño.**

**Resultado en una frase:** los 7 destinos con audio tienen ahora su pista original en el HLS inmersivo, se decodifica y suena con el sonido activo; los otros 43 siguen sin audio y las 50 vistas previas siguen silenciadas.

---

## 1. Los siete archivos originales y sus IDs

Correspondencia verificada contra `mapa-correspondencia.json` (archivo, ID, slug y manifiesto). El script se detiene si algo no coincide.

| ID | Destino | Continente | Archivo original | Bytes | Duración | SHA-256 |
|---|---|---|---|---|---|---|
| 6 | Nueva York | América | `america/nueva york.mp4` | 44.010.783 | 60,33 s | `d527cb83…f9958329` |
| 18 | Skógafoss | Europa | `europa/skogafoss.mp4` | 7.336.076 | 12,48 s | `efab5efc…e45ac1d` |
| 40 | Sídney | Oceanía | `oceania/sidney.mp4` | 7.667.498 | 9,96 s | `e0493a91…dae93f80` |
| 27 | Cataratas Victoria | África | `africa/cataratas victoria.mp4` | 7.245.172 | 10,99 s | `ce7c03e3…c418cb91` |
| 3 | Samaná | América | `america/samana.mp4` | 47.494.676 | 66,41 s | `cc0946fd…2e87d7a5` |
| 26 | Serengeti | África | `africa/serengeti.mp4` | 13.250.795 | 17,66 s | `14b7a61e…067f7719` |
| 28 | Guiza | África | `africa/guiza.mp4` | 6.185.801 | 9,62 s | `bfb5029e…17d39d23` |

Los 7 originales conservan el tamaño exacto del inventario. No se modificaron. El SHA-256 queda como referencia para futuras comprobaciones.

## 2. Derivados regenerados

Solo se regeneró `immersive/index.m3u8` + `seg*.ts` de estos 7. `preview.mp4` y `poster.jpg` no se tocaron.

| ID | Slug | Segmentos | Duración HLS | Bytes HLS |
|---|---|---|---|---|
| 6 | `nueva-york` | 16 | 60,30 s | 13.639.400 |
| 18 | `skogafoss` | 4 | 12,47 s | 3.829.748 |
| 40 | `sidney` | 3 | 9,93 s | 2.525.780 |
| 27 | `cataratas-victoria` | 3 | 10,97 s | 2.362.220 |
| 3 | `samana` | 17 | 66,40 s | 22.475.588 |
| 26 | `serengeti` | 5 | 17,63 s | 4.668.792 |
| 28 | `guiza` | 3 | 9,60 s | 1.114.840 |

Total: **50.616.368 bytes** en los 7. El conjunto de derivados pasa de 192.836.184 a 196.124.116 bytes. La ligera diferencia de duración (≤ 0,03 s) viene del redondeo a fotogramas de 30 fps, igual que en la generación anterior.

## 3. Parámetros de procesamiento

**Vídeo (idéntico al resto de derivados, sin degradar más):** H.264 `libx264`, `preset veryfast`, `crf 26`, perfil main, nivel 4.0, 1280×720 máx. con relleno par, 30 fps, GOP 120, segmentos HLS de 4 s.

**Audio (nuevo):** AAC, 128 kbps, 48 kHz, estéreo. Se toma la primera pista del original (`-map 0:a:0`), sin reutilizar pistas.

| Destino | Filtro aplicado |
|---|---|
| Nueva York, Skógafoss, Sídney, Cataratas Victoria, Serengeti | ninguno (recodificación directa) |
| Samaná | `volume=-3.0dB` + `alimiter` con límite 0,841 (≈ −1,5 dBFS), ataque 5 ms, liberación 50 ms |
| Guiza | `volume=+8.0dB` + `alimiter` con límite 0,841, ataque 5 ms, liberación 50 ms |

## 4. Samaná y Guiza: antes y después

Valores medidos con `volumedetect` y `astats` (pico máximo y RMS del canal más alto).

| Destino | Original pico / RMS | Derivado pico / RMS | Cambio |
|---|---|---|---|
| Samaná | −0,06 dB / −25,59 dB | −1,54 dB / −27,12 dB | pico bajado 1,5 dB; 1,5 dB menos de nivel medio; sin picos a 0 dB |
| Guiza | −13,37 dB / −31,02 dB | −4,48 dB / −22,13 dB | +8,9 dB de pico y de nivel medio; margen de 4,5 dB antes del techo |

**Samaná:** el primer intento (−1 dB de volumen, límite 0,891) seguía dando pico 0,0 dB tras codificar en AAC. Se reforzó a −3 dB y límite 0,841. Ahora el pico queda en −1,5 dBFS.

**Guiza:** el nivel era muy bajo. La ganancia es uniforme, así que el ruido de fondo sube los mismos 8 dB (el suelo de ruido medido ya estaba a −29,9 dB, casi al nivel de la señal). No se añadió reducción de ruido porque no hay defecto verificable, solo nivel bajo. Documentado para que el dueño decida si quiere menos ganancia.

Los otros cinco quedan sin proceso. Sus picos en el derivado coinciden con el original dentro de 0,4 dB (solo por la codificación AAC).

## 5. Resultados individuales de reproducción

Chrome headless 1280×900, `--mute-audio` (el navegador no emite a altavoces, pero decodifica el audio: se midió `webkitAudioDecodedByteCount`).

| Destino | Título mostrado | Reproducción | Sonido | Audio decodificado | Fin |
|---|---|---|---|---|---|
| Nueva York | Nueva York · Estados Unidos | 60,3 / 60,3 s | sin silencio | 983.474 bytes | terminado |
| Skógafoss | Skógafoss · Islandia | 12,5 / 12,5 s | sin silencio | 201.429 bytes | terminado |
| Sídney | Sídney · Australia | 9,9 / 9,9 s | sin silencio | 162.024 bytes | terminado |
| Cataratas Victoria | Cataratas Victoria · Zimbabue | 11,0 / 11,0 s | sin silencio | 179.431 bytes | terminado |
| Samaná | Samaná · República Dominicana | 66,1 / 66,4 s | sin silencio | 1.084.549 bytes | hasta el final |
| Serengeti | Serengeti · Tanzania | 17,6 / 17,6 s | sin silencio | 288.495 bytes | hasta el final |
| Guiza | Guiza · Egipto | 9,6 / 9,6 s | sin silencio | 157.102 bytes | terminado |

- **Pista presente y decodificable:** 7/7 con `aac/2/48000` en el manifiesto; 0 errores al decodificar los 51 segmentos.
- **Duración de audio vs vídeo:** coincide en los 7 (diferencia ≤ 0,05 s).
- **Sincronización:** audio y vídeo empiezan en el mismo instante (`start_time = 1,445333 s` en los 7). No se detectó desfase.
- **Sin clipping:** ningún derivado llega a 0 dBFS; el pico más alto es −1,54 dB (Samaná).
- **Títulos e IDs:** los 7 mostraron el nombre oficial correcto.
- **Errores de consola:** 0 durante todas las pruebas.

## 6. Los otros 43 destinos

- **Archivo:** `ffprobe` sobre las 50 listas HLS: 7 con audio, 43 sin audio, 0 discrepancias.
- **Navegador:** se abrieron 6 destinos sin sonido aprovechable (Punta Cana, Río de Janeiro, Santorini, Bali, Diamond Beach, Uluru). En los 6, `webkitAudioDecodedByteCount = 0` tras 5 s de reproducción. Santorini y Bali tienen pista, pero es silencio digital: tampoco emiten nada.
- **Vistas previas:** las 50 siguen sin pista de audio. Las 2 ventanas visibles al inicio (Serengeti, Zanzíbar) tenían `muted = true`.
- **Derivados no tocados:** las listas de los otros 43 conservan su fecha de modificación anterior (19:16–19:20 frente a 20:41 de los 7 regenerados).

## 7. Exclusividad de audio

- **Un solo vídeo inmersivo:** en cada apertura, `document.querySelectorAll('video')` devolvió 1 elemento y 1 solo en reproducción. Las vistas previas se liberan al entrar.
- **Cambio rápido:** abrir Samaná y pasar a Serengeti dejó 1 vídeo, 1 reproduciendo y el título de Serengeti. El anterior se destruye y se silencia en `release()`.
- **Cierre:** al cerrar, 0 audios sonando; quedan solo las 2 vistas previas, ambas silenciadas.
- **Salida de `/seccion3`:** al ir a `/seccion1`, 0 elementos de vídeo y 0 en reproducción.

## 8. Autoplay y desbloqueo real

- **Sin gesto previo, el navegador bloquea el sonido.** La app pasa a silencio, muestra «🔇 Activar sonido» y lo explica.
- **Desbloqueo con clic real (evento de ratón del navegador, no `element.click()`):** Samaná pasó de `muted = true` a `muted = false`; el audio decodificado subió de 66.257 a 140.816 bytes; el botón cambió a «🔊 Silenciar».
- **Reproducción completa con sonido:** Nueva York, tras el desbloqueo, llegó a 60,3 / 60,3 s con `muted = false` y 983.474 bytes decodificados.
- **No se afirma autoplay garantizado.** Depende de la política del navegador y de si hay interacción previa.
- **Defecto encontrado y corregido en esta misión:** el primer `pointerdown` desbloqueaba el audio y el `click` del mismo botón lo volvía a silenciar. Ahora el desbloqueo automático ignora los gestos sobre el botón de sonido, que conserva su lógica propia.

## 9. Pestaña oculta y regreso

- Al ocultar la pestaña: el vídeo se pausa (`paused = true`, 0 reproduciendo) y el audio deja de avanzar.
- Al volver: sigue pausado, respetando el estado elegido. No se reanuda solo.
- El estado de sonido elegido se mantiene (seguía sin silencio tras el desbloqueo).

## 10. Pruebas automatizadas y builds

| Comprobación | Resultado |
|---|---|
| `npx ng test --watch=false` | **170/170** en 22 archivos |
| `npx ng build --configuration development` | EXIT 0 |
| `npx ng build` (producción) | EXIT 0 |
| `node evidencia-integracion-videos/verify-derivados.mjs` | 50 destinos, **0 errores**, 196.124.116 bytes |
| `node evidencia-audio-7/verificar-43-sin-audio.mjs` | 7 con audio, 43 sin audio, 0 problemas |
| `node evidencia-audio-7/medir-audio-7.mjs` | 0 errores de decodificación en 51 segmentos |

## 11. Archivos modificados y archivos protegidos

**Modificados:**
- `public/media/atlas/videos/<slug>/immersive/` de los 7 destinos (listas y segmentos).
- `src/app/pages/seccion3/atlas/atlas-globe.ts` — corrección del doble cambio de sonido en el primer gesto. Sin cambios visuales.
- `src/app/pages/seccion3/atlas/clips/video-immersive-host.ts` — se retiró el aviso de diagnóstico temporal.
- `public/media/atlas/videos/PROCEDENCIA.md` — tabla de audio.
- Nuevos: `INFORME_INTEGRACION_AUDIO_7_DESTINOS_ATLAS.md`, `evidencia-audio-7/` (scripts, medidas, resultados, captura).

**Protegidos y sin cambios:**
- Los 50 originales (tamaños iguales al inventario; SHA-256 de los 7 registrado).
- `/seccion1` y `/seccion2`.
- Catálogo de 50 destinos, manifiesto y equivalencias del mapa.
- Arquitectura del globo, GSAP, animaciones, controles geográficos y diseño visual.
- Derivados de los otros 43 destinos y las 50 vistas previas.
- Sin commits, sin push, sin despliegue.

## 12. Problemas pendientes y limitaciones

1. **No he oído el audio.** Chrome headless con `--mute-audio` decodifica pero no emite a altavoces. La comprobación auditiva real es del dueño.
2. **Navegador único.** Todo se probó en Chrome. Safari, Firefox y móvil real no se probaron.
3. **El autoplay con sonido no está garantizado.** Puede requerir el primer clic, como se documentó.
4. **43 destinos siguen en silencio.** 13 tienen pista vacía y 30 no tienen pista. No se inventó audio.
5. **Derechos de autor y licencias sin documentar.** Esta integración es local. No autoriza publicar.
6. **Guiza sube el ruido de fondo 8 dB** al subir el nivel. Es una decisión reversible y documentada.
7. **Samaná pierde 1,5 dB de nivel medio** por la limitación. Es el precio de quitar el riesgo de saturación.

**La misión queda a la espera de la inspección visual y auditiva del dueño.**
