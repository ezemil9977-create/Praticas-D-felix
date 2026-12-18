# AUDITORÍA DE AUDIO — 50 VÍDEOS REALES DE ATLAS DE LUZ

- **Fecha:** 10 de diciembre de 2026
- **Ruta inspeccionada:** `C:\Users\Magnaurys J\Downloads\atlas destino\atlas destino\` (solo lectura)
- **Alcance:** auditoría y diagnóstico. **No se modificó código, originales, derivados, manifiestos ni configuración del reproductor.**
- **Evidencias:** `evidencia-auditoria-audio/` (JSON técnicos, anexos y scripts de inspección).

**Conclusión en una frase:** de los 50 vídeos, **7 tienen sonido real**, **2 de esos 7 tienen observaciones**, **13 traen una pista AAC completamente en silencio** y **30 no tienen ninguna pista de audio**. Además, los derivados que usa la aplicación **no llevan audio en ninguno de los 50 destinos**. Por eso hoy el sonido no puede sonar aunque se active: no hay pista que reproducir.

---

## 1. Metodología

1. **Pista de audio:** `ffprobe` sobre cada original, buscando flujos de audio y leyendo códec, frecuencia, canales, bitrate y duración.
2. **Nivel real:** `ffmpeg -af volumedetect` y `astats` sobre el audio de cada archivo con pista, para medir RMS y pico. Un pico y un RMS de −∞ dB significan silencio digital, no sonido bajo.
3. **Silencios internos:** `silencedetect` con umbral −40 dB y 1 s, para detectar cortes o pistas vacías.
4. **Derivados:** `ffprobe` sobre las 50 listas HLS y sobre las vistas previas, para comparar con el original.
5. **Reproductor:** lectura del código de `/seccion3` (`atlas-globe.ts`, `video-immersive-host.ts`, `video-preview-host.ts`, `globe-engine.ts`). Sin ejecutar cambios.

Límite honesto: no se ha escuchado el contenido con oídos humanos. «Sonido real» significa **nivel medido distinto de silencio y con variación temporal**, no una escucha crítica del contenido. Esa escucha queda pendiente.

## 2. Inventario técnico individual de los 50 vídeos

Tabla completa en el **Anexo A** (§10). Datos en crudo: `evidencia-auditoria-audio/audio-inventario.json` y `audio-detalle.json`.

Resumen técnico de las 20 pistas existentes:

| Dato | Valor |
|---|---|
| Códec | AAC en las 20 |
| Frecuencia | 48 kHz en las 20 |
| Canales | 2 (estéreo) en las 20 |
| Bitrate | 137–256 kbps |
| Duración | igual a la del vídeo en las 20 |
| Pista con sonido real | 7 |
| Pista en silencio digital | 13 |

## 3. Clasificación y tabla resumen

| Categoría | Destinos | Porcentaje |
|---|---:|---:|
| **AUDIO APROVECHABLE** | **5** | 10 % |
| **AUDIO CON OBSERVACIONES** | **2** | 4 % |
| **AUDIO AUSENTE** | **30** | 60 % |
| **SILENCIO O AUDIO DEFECTUOSO** | **13** | 26 % |
| **Total** | **50** | 100 % |

- **AUDIO APROVECHABLE (5):** Nueva York (6), Skógafoss (18), Serengeti (26), Cataratas Victoria (27), Sídney (40).
- **AUDIO CON OBSERVACIONES (2):** Samaná (3), pico a −0,1 dB con riesgo de saturación; Guiza (28), nivel muy bajo (RMS −32,4 dB, pico −13,4 dB).
- **SILENCIO O AUDIO DEFECTUOSO (13):** Punta Cana (1), Santo Domingo (2), Santorini (14), Barcelona (19), Sossusvlei (23), Ciudad del Cabo (24), Avenida de los Baobabs (30), Bali (32), Petra (36), Tokio (37), Angkor Wat (47), Islas Lofoten (48), Maldivas (49).
- **AUDIO AUSENTE (30):** los 30 restantes (lista en el **Anexo B**).

Detalle de los 7 con sonido:

| ID | Destino | RMS | Pico | ¿Silencios ≥1 s? |
|---:|---|---:|---:|:---:|
| 6 | Nueva York | −18,9 dB | −3,1 dB | No |
| 18 | Skógafoss | −21,1 dB | −2,9 dB | No |
| 40 | Sídney | −21,7 dB | −2,3 dB | No |
| 27 | Cataratas Victoria | −24,7 dB | −11,7 dB | No |
| 3 | Samaná | −25,6 dB | −0,1 dB | No |
| 26 | Serengeti | −28,5 dB | −4,3 dB | No |
| 28 | Guiza | −31,7 dB | −13,4 dB | No |

## 4. Destinos sin audio

**30 destinos** sin ninguna pista de audio (60 %). Lista nominal en el **Anexo B**. En la práctica, la experiencia inmersiva de esos destinos no puede sonar: no hay nada que reproducir.

## 5. Destinos con audio problemático

- **13 con silencio digital.** Tienen pista AAC de 48 kHz estéreo y duración completa, pero el pico y el RMS son −∞ dB. No hay sonido, ni siquiera ruido de fondo. Ejemplos confirmados con dos herramientas distintas: Punta Cana y Barcelona.
- **2 con nivel problemático.** Samaná casi satura (pico −0,06 dB) y Guiza está muy baja (pico −13,4 dB). Ambos necesitan normalización antes de mezclar.
- **Ninguno con cortes internos:** `silencedetect` no encontró tramos de silencio de 1 s o más por debajo de −40 dB en los 7 que tienen sonido real.

## 6. Diferencia entre original y derivados

| Elemento | Audio |
|---|---|
| Originales (50) | 20 con pista: 7 con sonido, 13 en silencio |
| Derivados HLS (50 listas, `seg*.ts`) | **0 con audio** (verificado en las 50) |
| Vistas previas (`preview.mp4`, 50) | **0 con audio** (se generaron sin pista, `-an`) |

**Consecuencia:** aunque el reproductor active el sonido por defecto, hoy no sonaría en ningún destino. El audio de los 7 se perdió al generar los derivados. Recuperarlo exige regenerar los derivados con pista de audio; eso pertenece a la fase de implementación y no se ha hecho.

## 7. Diagnóstico del reproductor con sonido por defecto

Cómo está hoy (todo verificado en el código):

| Punto | Estado actual |
|---|---|
| Atributo del elemento | `<video … muted …>` fijo en la plantilla de `atlas-globe.ts` (línea 116) |
| Al abrir la inmersión | `openImmersive()` fija `immersiveMuted = true`, `soundOn = false` y `playback.muted = true` |
| Al preparar el vídeo | `VideoImmersiveHost.open()` hace `video.muted = true` siempre |
| Al cerrar | `closeImmersive()` vuelve a `muted = true` y `soundOn = false` |
| Botón de sonido | `toggleSound()` calcula `next = !video.muted`; con el vídeo silenciado, el primer clic activa; con sonido, silencia |
| Vista previa del globo | `el.muted = true` fijo; nunca se desactiva. Correcto para la regla «solo el inmersivo suena» |
| Preferencia guardada | **No existe**: `localStorage`/`sessionStorage` no se usan en el proyecto |
| Cambio de destino | Cada apertura crea un host nuevo; el anterior se libera con `release()` (pausa y quita `src`). El audio viejo se corta |
| Cierre y salida de `/seccion3` | `closeImmersive()` y `ngOnDestroy()` llaman a `host.close()`/`destroy()`: pausa y libera el decodificador |
| Pestaña oculta | `GlobeEngine.setActive(false)` libera solo las vistas previas. **El vídeo inmersivo no se pausa** por esta vía: puede seguir sonando en segundo plano |

**Sobre el autoplay con sonido:** Chrome solo permite reproducir con audio sin interacción previa en casos excepcionales (alta afinidad del usuario con el sitio). La apertura nace de un clic («Ver vídeo» o la ventana), lo que normalmente habilita el sonido, pero el `play()` real ocurre después de un `setTimeout` y de cargar el manifiesto HLS. **No se puede afirmar que el autoplay con sonido esté garantizado.** La solución segura es: intentar con sonido y, si el navegador lo rechaza (`NotAllowedError`), seguir en silencio y desbloquear con la primera interacción válida del usuario.

## 8. Propuesta técnica de implementación (no ejecutada)

**Parte A — Recuperar el audio en los derivados (fase posterior, requiere autorización).**

1. Regenerar solo los derivados inmersivos de los 7 destinos con sonido real, añadiendo la pista AAC del original (`-c:a aac -b:a 128k -ac 2`), dentro de la misma carpeta y sustituyendo la lista HLS. Los originales no se tocan.
2. Normalizar el nivel en el derivado, no en el original: Samaná con limitador suave (pico objetivo −1 dBFS) y Guiza con `loudnorm` hasta unos −23 LUFS.
3. Los 13 en silencio y los 30 sin pista se quedan sin audio. No se inventa sonido ni se usan audios externos (la carpeta `Descargas\todos los audios ordenados` queda fuera de alcance).
4. Las vistas previas siguen sin audio: la regla es que solo el inmersivo suene.

**Parte B — Sonido activado por defecto en el reproductor.**

1. Quitar el atributo `muted` fijo del `<video>` y enlazarlo al estado: `[muted]="immersiveMuted()"`.
2. `openImmersive()` abre con `immersiveMuted = false` y `soundOn = true` (sin preferencia de silencio impuesta).
3. `VideoImmersiveHost.open()` deja de forzar `video.muted = true`; recibe un parámetro `startMuted` (por defecto `false`).
4. Intento de reproducción con sonido. Si `play()` rechaza con `NotAllowedError`: pasar a silencio, marcar el botón como «Activar sonido» y registrar **un** oyente de desbloqueo (`pointerdown`/`keydown`, una sola vez) que reactive el sonido si la inmersión sigue abierta.
5. Al cerrar, cambiar de destino, destruir el componente o salir de `/seccion3`: `video.muted = true` antes de pausar y liberar, para que no quede ningún audio residual.
6. Añadir pausa del vídeo inmersivo cuando la pestaña se oculta (hoy no ocurre): completar `setActive(false)` o escuchar `visibilitychange` en `AtlasGlobe`.
7. El botón de sonido sigue alternando silencio/volumen; su etiqueta debe leer el estado real del elemento.
8. Sin preferencia persistida. Si el dueño quiere recordar la elección, habría que decidir dónde guardarla (hoy no existe almacenamiento).

**Parte C — Verificación prevista.** Pruebas con los 7 destinos con sonido y con 2 sin audio: comprobar `video.muted`, que solo exista un `<video>` con audio, que al cambiar de destino el anterior quede pausado, que al cerrar no quede audio, y que el desbloqueo funcione tras un rechazo de autoplay.

## 9. Riesgos y decisiones que necesitan aprobación del dueño

| # | Decisión pendiente | Por qué importa |
|---:|---|---|
| 1 | Aceptar que **solo 7 de 50** destinos tendrán sonido | Es el estado real del material; el resto quedaría en silencio |
| 2 | Autorizar **regenerar los derivados de esos 7 con audio** | Cambia archivos de `public/media`; hoy los 50 no tienen audio |
| 3 | Decidir qué hacer con los **13 en silencio digital** | Puede ser un fallo de exportación; habría que buscar otra copia o aceptar silencio |
| 4 | Aceptar la **normalización de nivel** en los derivados (Samaná y Guiza) | Cambia el volumen respecto al original |
| 5 | Aceptar que el sonido puede **arrancar silenciado** hasta la primera interacción, según el navegador | No se puede garantizar autoplay con sonido |
| 6 | Decidir si se **pausa el inmersivo al ocultar la pestaña** | Hoy no se pausa y podría sonar en segundo plano |
| 7 | Decidir si se **recuerda la preferencia** de sonido entre visitas | Hoy no hay almacenamiento |
| 8 | Revisar **derechos del audio** | Música o voces pueden tener licencia distinta a la imagen; no hay documentación |

## 10. Cierre y comprobación de la misión

- **50 originales contabilizados individualmente**, uno por ID, con el nombre exacto del archivo y su ruta. Sin asignaciones por orden ni aproximaciones: se reutilizó el mapa quirúrgico aprobado en la misión anterior (`evidencia-integracion-videos/mapa-correspondencia.json`), que valida cada archivo contra el catálogo.
- Suma de categorías: 5 + 2 + 30 + 13 = **50**.
- **Nada modificado:** ni originales, ni derivados, ni código, ni manifiestos. Sin commits, sin push, sin despliegues.
- La carpeta `Descargas\todos los audios ordenados` **no se ha abierto ni usado**.

Quedo a la espera de la revisión del dueño. **No se avanza a la implementación sin autorización explícita.**

---

## Anexo A — Inventario técnico individual

### Inventario técnico individual de los 50 vídeos

| ID | Destino | Archivo | ¿Audio? | Códec | Dur. audio | Muestreo | Canales | Bitrate | RMS / Pico | Categoría | Observaciones |
|---:|---|---|:---:|---|---:|---:|---:|---:|---|---|---|
| 1 | Punta Cana | `punta cana.mp4` | Sí | aac | 19.20 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 2 | Santo Domingo | `Santo domingo.mp4` | Sí | aac | 20.65 s | 48.0 kHz | 2 (estéreo) | 189 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 3 | Samaná | `samana.mp4` | Sí | aac | 66.41 s | 48.0 kHz | 2 (estéreo) | 137 kbps | -25.6 / -0.1 dB | **AUDIO CON OBSERVACIONES** | Sonido real con pico a −0,06 dB: riesgo de saturación en la mezcla. |
| 4 | Río de Janeiro | `rio de janeiro.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 5 | Machu Picchu | `machu pichu.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 6 | Nueva York | `nueva york.mp4` | Sí | aac | 60.33 s | 48.0 kHz | 2 (estéreo) | 253 kbps | -18.9 / -3.1 dB | **AUDIO APROVECHABLE** | Sonido real, sin tramos de silencio de 1 s o más por debajo de −40 dB. |
| 7 | Banff | `banff.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 8 | Patagonia | `patagonia.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 9 | Cataratas del Iguazú | `cataratas del iguazu.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 10 | Desierto de Atacama | `desierto de atacama.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 11 | Salar de Uyuni | `salar de uyuni.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 12 | Torres del Paine | `torres del paine.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 13 | Roma | `roma.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 14 | Santorini | `santorini.mp4` | Sí | aac | 29.12 s | 48.0 kHz | 2 (estéreo) | 189 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 15 | París | `paris.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 16 | Alpes suizos | `alpes suizos.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 17 | Venecia | `venecia.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 18 | Skógafoss | `skogafoss.mp4` | Sí | aac | 12.48 s | 48.0 kHz | 2 (estéreo) | 256 kbps | -21.4 / -2.9 dB | **AUDIO APROVECHABLE** | Sonido real, sin tramos de silencio de 1 s o más por debajo de −40 dB. |
| 19 | Barcelona | `barcelona.mp4` | Sí | aac | 16.06 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 20 | Costa Amalfitana | `costa de amalfitana.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 21 | Islandia – Diamond Beach | `diamond beach.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 22 | Capadocia | `capadocia.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 23 | Sossusvlei | `sossusvlei.mp4` | Sí | aac | 22.76 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 24 | Ciudad del Cabo | `ciudad del cabo.mp4` | Sí | aac | 21.80 s | 48.0 kHz | 2 (estéreo) | 189 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 25 | Marrakech | `marrakech.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 26 | Serengeti | `serengeti.mp4` | Sí | aac | 17.66 s | 48.0 kHz | 2 (estéreo) | 189 kbps | -28.7 / -7.2 dB | **AUDIO APROVECHABLE** | Sonido real, sin tramos de silencio de 1 s o más por debajo de −40 dB. |
| 27 | Cataratas Victoria | `cataratas victoria.mp4` | Sí | aac | 10.99 s | 48.0 kHz | 2 (estéreo) | 253 kbps | -24.6 / -11.7 dB | **AUDIO APROVECHABLE** | Sonido real, sin tramos de silencio de 1 s o más por debajo de −40 dB. |
| 28 | Guiza | `guiza.mp4` | Sí | aac | 9.62 s | 48.0 kHz | 2 (estéreo) | 253 kbps | -32.4 / -15.3 dB | **AUDIO CON OBSERVACIONES** | Sonido real pero muy bajo (RMS −32 dB, pico −13,4 dB): habrá que subir el nivel. |
| 29 | Zanzíbar | `zanzibar.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 30 | Avenida de los Baobabs | `avenida de baobabs.mp4` | Sí | aac | 15.02 s | 48.0 kHz | 2 (estéreo) | 189 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 31 | Kioto | `kioto.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 32 | Bali | `bali.mp4` | Sí | aac | 24.49 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 33 | Dubái | `dubai.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 34 | Taj Mahal | `taj mahal.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 35 | Bahía de Ha Long | `bahia de ha long.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 36 | Petra | `petra.mp4` | Sí | aac | 19.29 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 37 | Tokio | `tokio.mp4` | Sí | aac | 14.76 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 38 | Monte Fuji | `monte fuji.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 39 | Gran Muralla China | `gran muralla china.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 40 | Sídney | `sidney.mp4` | Sí | aac | 9.96 s | 48.0 kHz | 2 (estéreo) | 190 kbps | -21.9 / -2.3 dB | **AUDIO APROVECHABLE** | Sonido real, sin tramos de silencio de 1 s o más por debajo de −40 dB. |
| 41 | Milford Sound | `milford sounds.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 42 | Bora Bora | `bora bora.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 43 | Gran Barrera de Coral | `gran arrecife de coral.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 44 | Uluru | `uluru.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 45 | Estambul | `estanbul.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 46 | Wadi Rum | `wadi rum.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |
| 47 | Angkor Wat | `angkor wat.mp4` | Sí | aac | 25.41 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 48 | Islas Lofoten | `islas lofoten.mp4` | Sí | aac | 23.77 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 49 | Maldivas | `maldivas.mp4` | Sí | aac | 23.00 s | 48.0 kHz | 2 (estéreo) | 253 kbps | −∞ / −∞ dB | **SILENCIO O AUDIO DEFECTUOSO** | Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo). |
| 50 | Parque Nacional de Yosemite | `parque nacional del yosemite.mp4` | No | — | — | — | — | — | — | **AUDIO AUSENTE** | El archivo no contiene ninguna pista de audio. |

## Anexo B — Listas de destinos por estado de audio

### Destinos sin pista de audio (30)

| ID | Destino | Archivo | Comprobación |
|---:|---|---|---|
| 4 | Río de Janeiro | `rio de janeiro.mp4` | ffprobe no encuentra ningún flujo de audio |
| 5 | Machu Picchu | `machu pichu.mp4` | ffprobe no encuentra ningún flujo de audio |
| 7 | Banff | `banff.mp4` | ffprobe no encuentra ningún flujo de audio |
| 8 | Patagonia | `patagonia.mp4` | ffprobe no encuentra ningún flujo de audio |
| 9 | Cataratas del Iguazú | `cataratas del iguazu.mp4` | ffprobe no encuentra ningún flujo de audio |
| 10 | Desierto de Atacama | `desierto de atacama.mp4` | ffprobe no encuentra ningún flujo de audio |
| 11 | Salar de Uyuni | `salar de uyuni.mp4` | ffprobe no encuentra ningún flujo de audio |
| 12 | Torres del Paine | `torres del paine.mp4` | ffprobe no encuentra ningún flujo de audio |
| 13 | Roma | `roma.mp4` | ffprobe no encuentra ningún flujo de audio |
| 15 | París | `paris.mp4` | ffprobe no encuentra ningún flujo de audio |
| 16 | Alpes suizos | `alpes suizos.mp4` | ffprobe no encuentra ningún flujo de audio |
| 17 | Venecia | `venecia.mp4` | ffprobe no encuentra ningún flujo de audio |
| 20 | Costa Amalfitana | `costa de amalfitana.mp4` | ffprobe no encuentra ningún flujo de audio |
| 21 | Islandia – Diamond Beach | `diamond beach.mp4` | ffprobe no encuentra ningún flujo de audio |
| 22 | Capadocia | `capadocia.mp4` | ffprobe no encuentra ningún flujo de audio |
| 25 | Marrakech | `marrakech.mp4` | ffprobe no encuentra ningún flujo de audio |
| 29 | Zanzíbar | `zanzibar.mp4` | ffprobe no encuentra ningún flujo de audio |
| 31 | Kioto | `kioto.mp4` | ffprobe no encuentra ningún flujo de audio |
| 33 | Dubái | `dubai.mp4` | ffprobe no encuentra ningún flujo de audio |
| 34 | Taj Mahal | `taj mahal.mp4` | ffprobe no encuentra ningún flujo de audio |
| 35 | Bahía de Ha Long | `bahia de ha long.mp4` | ffprobe no encuentra ningún flujo de audio |
| 38 | Monte Fuji | `monte fuji.mp4` | ffprobe no encuentra ningún flujo de audio |
| 39 | Gran Muralla China | `gran muralla china.mp4` | ffprobe no encuentra ningún flujo de audio |
| 41 | Milford Sound | `milford sounds.mp4` | ffprobe no encuentra ningún flujo de audio |
| 42 | Bora Bora | `bora bora.mp4` | ffprobe no encuentra ningún flujo de audio |
| 43 | Gran Barrera de Coral | `gran arrecife de coral.mp4` | ffprobe no encuentra ningún flujo de audio |
| 44 | Uluru | `uluru.mp4` | ffprobe no encuentra ningún flujo de audio |
| 45 | Estambul | `estanbul.mp4` | ffprobe no encuentra ningún flujo de audio |
| 46 | Wadi Rum | `wadi rum.mp4` | ffprobe no encuentra ningún flujo de audio |
| 50 | Parque Nacional de Yosemite | `parque nacional del yosemite.mp4` | ffprobe no encuentra ningún flujo de audio |

### Destinos con pista de audio pero silencio digital (13)

| ID | Destino | Archivo | Comprobación |
|---:|---|---|---|
| 1 | Punta Cana | `punta cana.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 2 | Santo Domingo | `Santo domingo.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 14 | Santorini | `santorini.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 19 | Barcelona | `barcelona.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 23 | Sossusvlei | `sossusvlei.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 24 | Ciudad del Cabo | `ciudad del cabo.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 30 | Avenida de los Baobabs | `avenida de baobabs.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 32 | Bali | `bali.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 36 | Petra | `petra.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 37 | Tokio | `tokio.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 47 | Angkor Wat | `angkor wat.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 48 | Islas Lofoten | `islas lofoten.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |
| 49 | Maldivas | `maldivas.mp4` | AAC 48 kHz estéreo, RMS y pico −∞ dB |

### Destinos con audio aprovechable (5)

| ID | Destino | Archivo | RMS / Pico |
|---:|---|---|---|
| 6 | Nueva York | `nueva york.mp4` | -18.9 / -3.1 dB |
| 18 | Skógafoss | `skogafoss.mp4` | -21.4 / -2.9 dB |
| 26 | Serengeti | `serengeti.mp4` | -28.7 / -7.2 dB |
| 27 | Cataratas Victoria | `cataratas victoria.mp4` | -24.6 / -11.7 dB |
| 40 | Sídney | `sidney.mp4` | -21.9 / -2.3 dB |

### Destinos con audio y observaciones (2)

| ID | Destino | Archivo | Observación |
|---:|---|---|---|
| 3 | Samaná | `samana.mp4` | Sonido real con pico a −0,06 dB: riesgo de saturación en la mezcla. |
| 28 | Guiza | `guiza.mp4` | Sonido real pero muy bajo (RMS −32 dB, pico −13,4 dB): habrá que subir el nivel. |
