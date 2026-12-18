# INFORME — INVENTARIO, ORGANIZACIÓN E INTEGRACIÓN SONORA — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026
- **Alcance:** `/seccion3` (Atlas de Luz). Sin commits, sin push, sin despliegue.
- **Evidencia:** `evidencia-audio-atlas/` (informe, JSON, scripts y capturas).
- **Resultado en una frase:** de los 48 audios de Descargas se integraron solo **2** con correspondencia y licencia demostrables (ambiente genérico de Mundo y ambiente del País Chile); los demás quedan documentados, sin asignar por intuición. El servicio central de audio, los controles accesibles y la coordinación con el vídeo inmersivo quedaron implementados y probados.

---

## 1. Ubicación real de la carpeta de audios

`C:\Users\Magnaurys J\Downloads\todos los audios ordenados\todos los audios ordenados`

Se localizó de nuevo desde cero dentro de Descargas de Windows. Los originales no se movieron, renombraron, editaron ni eliminaron. Solo se leyó su contenido para medirlo.

## 2. Cantidad de archivos

| Dato | Valor |
|---|---:|
| Archivos de audio reales | **48** |
| Carpetas con marcador `.gitkeep` | 34 (82 entradas totales en disco) |
| Tamaño total de audio | **952.319.708 bytes (908,2 MiB)** |
| Duplicados exactos (SHA-256) | 0 |
| Formatos | 40 WAV, 3 MP3, 2 M4A, 2 FLAC, 1 AIFF |
| Decodificación con ffmpeg | 47 sin avisos; 1 con aviso al final (`758868…` dice «Invalid PCM packet» en el último paquete) |
| Picos cerca de 0 dB | 4 archivos: `mixkit-rough-sea-waves-loop-1194.wav` (−0,1 dB), `mixkit-sea-coast-breaking-waves-1206.wav` (−0,5 dB), `189164…rer-train.wav` (−0,1 dB), `494966…near-city.mp3` (0,0 dB) |
| Voces o música | No se identificaron por señal ni por nombre; todos los archivos son ambientes o capas ambientales |

Inventario íntegro en `evidencia-audio-atlas/datos/inventario-audio.json` y en las tablas del **Anexo A**. Las mediciones se hicieron con `ffprobe`, `ffmpeg volumedetect`, `silencedetect` y `sha256`.

## 3. Inventario completo

El inventario completo, con nombre exacto, ruta de origen, extensión, tamaño, duración, frecuencia de muestreo, canales, códec, bitrate, etiquetas, nivel medio, pico, duplicados y licencia, está en:

- `evidencia-audio-atlas/datos/inventario-audio.json` (48 registros)
- **Anexo A** de este informe (tabla técnica resumida)
- **Anexo B** (matriz de correspondencia)

Ningún archivo se clasificó solo por el nombre: se cruzaron carpeta, nombre, etiquetas incrustadas, ficha de origen (Freesound o Mixkit) y mediciones de señal (duración, nivel, pico, silencios). **No hubo escucha humana**; se indica en limitaciones.

## 4. Categorías

| Categoría | Cantidad | Detalle |
|---|---:|---|
| A. Ambientes de destinos (candidatos genéricos) | 41 | Aves y fauna, bosques y selvas, ríos y cascadas, lluvia y tormentas, océano y olas, playas, viento, noche natural, urbano, plazas, capas complementarias |
| B. Ambientes geográficos | 6 | Chile (confirmado), Australia/Brisbane (no apto), Reino Unido, Manila/Filipinas, Ramallah/Palestina, Países Bajos (estos cuatro fuera del catálogo de 50 destinos) |
| C. Sonidos de interfaz | **0** | No hay ningún archivo de selección, panel, confirmación, portal o volver. No se usaron grabaciones ambientales como efectos de interfaz |
| D. Otros | 1 | `454374…wind-synthetic…flac` (viento sintético) |

## 5. Matriz de correspondencia

Tabla completa de 48 filas en el **Anexo B** y en `evidencia-audio-atlas/datos/matriz-correspondencia.md`.

Resumen por estado permitido:

| Estado | Cantidad | Observación |
|---|---:|---|
| CONFIRMADO | **1** | `146993…desert-of-chile.wav` → nivel País Chile (título y ficha de Freesound declaran «desert of Chile»). No se asignó a un destino concreto |
| PROBABLE REQUIERE VALIDACIÓN | **0** asignados | Se registra como candidato pendiente: Desierto de Atacama para `146993` (solo dice «desierto de Chile», no Atacama) |
| SIN CORRESPONDENCIA | **46** | 45 sin uso y 1 integrado como ambiente genérico de Mundo (`181255…gentle-breeze…`, no corresponde a ningún destino ni país) |
| NO APTO | **1** | `758868…Brisbane-australia.wav`: Australia está en el catálogo, pero el contenido es un suburbio con ladrido de perro; no representa Sídney, Uluru ni Gran Barrera de Coral |
| DUPLICADO | 0 | Sin duplicados exactos por SHA-256 |
| LICENCIA PENDIENTE | 1 (además del estado de correspondencia) | `distant-city-traffic-ambience-loop-352498e1.mp3` no tiene autor, fuente ni licencia |

No se modificó el catálogo ni las correspondencias de los 50 vídeos para acomodar ningún audio.

## 6. Audios integrados

| ID | Original en Descargas | Derivado en `public` | Contexto | Duración | Volumen recomendado | Correspondencia | Licencia |
|---|---|---|---:|---:|---:|---|---|
| `mundo-brisa` | `D_Capas_complementarias/Brisa_suave/181255__mario1298__a-gentle-breeze-wind-6.wav` | `media/atlas/audio/mundo-brisa.mp3` (1.490.036 bytes, 112 kbps, 44,1 kHz estéreo) | Mundo (fondo genérico discreto) | 106,35 s | 0,45 | SIN CORRESPONDENCIA (genérico, no geográfico) | CC0 1.0 (Freesound 181255, `mario1298`) |
| `chile-desierto-viento` | `A_Naturaleza/Desiertos_y_dunas/146993__felixblume__wind-blowing-in-an-iron-wire-on-the-ground-in-the-desert-of-chile.wav` | `media/atlas/audio/chile-desierto-viento.mp3` (1.683.256 bytes, 112 kbps, 44,1 kHz estéreo) | País Chile | 120,16 s | 0,50 | CONFIRMADO (País Chile; ficha Freesound «desert of Chile») | CC0 1.0 (Freesound 146993, `felix.blume`) |

Procesamiento sin alterar originales:

- `mundo-brisa`: +12 dB de ganancia estática (medio original −38,1 dB → −26,6 dB; pico −6,2 dB), MP3 112 kbps. Se eligió porque es un viento suave, discreto y sin lugar declarado.
- `chile-desierto-viento`: sin ganancia (medio −24,4 dB; pico −7,6 dB), MP3 112 kbps.
- Volumen efectivo = volumen general × volumen ambiental × volumen recomendado (ajustable en el panel; por defecto 0,8 × 0,6 × 0,45 ≈ 0,216 en Mundo y 0,8 × 0,6 × 0,50 = 0,24 en Chile; valores bajos y discretos).

**Audio de destino ya existente:** los 7 destinos con sonido real en su vídeo original (Nueva York, Skógafoss, Sídney, Cataratas Victoria, Samaná, Serengeti, Guiza) siguen usando la pista AAC de su propio HLS inmersivo. El nuevo servicio **aparta por completo el ambiente mientras el visor inmersivo está abierto** y lo restaura al cerrar, para no duplicar ni competir con ese audio. Los otros 43 destinos no tienen audio de destino asociado.

## 7. Descartados y razones

46 audios no se integraron:

- **Genéricos sin lugar demostrable (A/D):** 39 archivos de biblioteca Mixkit o de paisajes genéricos (aves, bosques, ríos, lluvia, olas, viento, tráfico, noche, capas). No hay evidencia de que pertenezcan a ninguno de los 50 destinos ni a un país del catálogo; asociarlos sería hacerlo por similitud o intuición.
- **País fuera del catálogo (B):** 4 archivos con lugar declarado que no existe entre los países de los 50 destinos: Reino Unido (`563152`), Manila/Filipinas (`464316`), Ramallah/Palestina (`819223`), Países Bajos (`624369`).
- **NO APTO (B):** `758868` (Brisbane, Australia): el país está en el catálogo, pero el contenido suburbano con ladrido de perro no es adecuado como ambiente de Australia ni de sus tres destinos.
- **Licencia pendiente:** `distant-city-traffic-ambience-loop-352498e1.mp3` (sin autor, fuente ni licencia).
- **Restricción no comercial:** `697496…gentle-relaxing-stream-2.wav` (CC BY-NC 4.0; no se integra para no condicionar una futura publicación).
- **Sintético:** `454374…wind-synthetic…flac` (viento sintético, no natural).
- **Sin evidencia de lugar pese a sugerir ciudad:** `189164…RER-train.wav` (RER sugiere París, pero la ficha no declara lugar de grabación; no se asigna por nombre).

Lista nominal completa en el **Anexo C**.

## 8. Pendientes de correspondencia y validación

1. **Desierto de Atacama (ID 10):** `146993` dice «desert of Chile», no «Atacama». Se usa solo a nivel País Chile. Para asignarlo al destino hace falta confirmación del autor o del propietario.
2. **Australia:** `758868` tiene lugar confirmado (Brisbane, Australia) pero se rechazó como NO APTO por el ladrido de perro y el carácter suburbano. El propietario puede cambiar la decisión si lo considera aceptable.
3. **París (ID 15):** `189164` (tren RER) podría ser de la red parisina, pero no hay lugar declarado en la ficha; queda sin asignar.
4. **43 destinos sin audio propio:** no hay ningún audio de los 48 que se pueda demostrar como propio de otro destino. No se inventaron asociaciones por bioma o por parecido.
5. **Sonidos de interfaz:** no existen archivos apropiados; no se añadió sonido a botones, cursor, tiempo ni fotogramas.

## 9. Licencias verificadas y pendientes

| Licencia | Archivos | Estado | Condiciones clave |
|---|---:|---|---|
| Mixkit Sound Effects Free License | 20 | VERIFICADA (licencia general de Mixkit, 17 dic. 2026) | Uso comercial y personal permitido; sin atribución obligatoria; prohibido redistribuir el archivo por separado como stock, plantilla o archivo fuente; no reclamar autoría. No se verificó la página individual de cada efecto |
| CC0 1.0 Universal (Freesound) | 17 | VERIFICADA en la ficha de cada sonido | Dominio público; sin atribución obligatoria (se acredita autor por trazabilidad) |
| Attribution 4.0 (CC BY 4.0, Freesound) | 9 | VERIFICADA en la ficha | Requiere atribución (autor, título, URL y licencia) si se usa |
| Attribution NonCommercial 4.0 (CC BY-NC 4.0) | 1 | VERIFICADA | Uso no comercial únicamente; requiere atribución. No integrado |
| PENDIENTE DE VERIFICACIÓN | 1 | Sin autor, fuente ni licencia | `distant-city-traffic-ambience-loop-352498e1.mp3` |

Notas:

- `536930` (grillos, CC BY 4.0 en su ficha) enlaza como origen un remix CC BY-SA 4.0; la cadena de licencias hay que aclararla antes de publicar si se usara. No está integrado.
- Los dos audios integrados son **CC0 1.0** verificados en Freesound: sin atribución obligatoria y sin restricción de uso comercial.
- No se publicó ni desplegó nada. Los archivos integrados son de licencia verificada; no se puso en producción ningún audio dudoso.

## 10. Arquitectura de audio

Archivos nuevos dentro de `/seccion3`:

- `src/app/pages/seccion3/atlas/audio/audio-manifest.ts`: manifiesto central de pistas integradas (id, nombre original, nombre final, ruta, tipo, contexto, duración, volumen recomendado, correspondencia, licencia, fuente, autor, observaciones).
- `src/app/pages/seccion3/atlas/audio/atlas-audio.service.ts`: servicio único `AtlasAudioService` (`providedIn: 'root'`), sin dependencias nuevas. Usa `HTMLAudioElement` (un solo elemento activo) y la configuración inyectable `ATLAS_AUDIO_CONFIG` (manifiesto, fábrica de elementos y tiempos de fundido).
- Integración en `atlas-globe.ts` (inyección, contexto, ciclo de vida) y estilos en `src/styles.scss`.

Comportamientos del servicio:

- **Reproducción y pausa**, volumen general, volumen ambiental, volumen de interfaz reservado (`uiVolume`, sin efectos actuales) y silencio global.
- **Contexto** Mundo → País → Destino → Inmersión. Resuelve pista por destino si existe, luego por país, luego fondo de Mundo. Si la pista resuelta es la misma, **no reinicia ni crea otro elemento** (cambios irrelevantes de estado no la cortan).
- **Fundidos:** salida 420 ms y entrada 900 ms; el cambio es secuencial (primero funde y libera el anterior, después inicia el nuevo) para evitar superposición. Al abrir la inmersión el ambiente se **detiene de inmediato** (sin solaparse con el vídeo); al cerrar se restaura el contexto si sigue vigente.
- **Cancelación y duplicados:** token de cambio en cada operación; se libera el elemento anterior (`pause`, volumen 0, `removeAttribute('src')`, `load()`) y nunca hay dos elementos sonando del mismo recurso. Máximo medido en Chrome: **1** elemento audible.
- **Errores:** bloqueo de autoplay (`NotAllowedError`) pasa a estado bloqueado y se reintenta con el siguiente gesto; error de carga o reproducción pasa a «No se pudo cargar el sonido.» / «No se pudo reproducir el sonido.» sin romper la aplicación.
- **Autoplay:** no se crea ni reproduce ningún elemento hasta una interacción válida (`pointerdown`, `keydown` o `click`) escuchada en `document`. El primer gesto arranca el ambiente de Mundo si el sonido está activo.
- **Pestaña oculta:** silencio inmediato y liberación del elemento; al volver se reanuda solo si estaba sonando por una acción válida (no si estaba detenido manualmente o desactivado).
- **Salida de `/seccion3` o destrucción:** `release()` detiene, silencia y libera todos los elementos; se retiran los oyentes de gesto.
- **Preferencias en sesión** con `sessionStorage` (mismo mecanismo que el tamaño de texto y el movimiento reducido): `atlas-audio-activo`, `atlas-audio-volumen-general`, `atlas-audio-volumen-ambiental`.
- Sin segundo sistema de tiempo, sin segundo bucle de render y sin tocar el motor Three.js.

## 11. Archivos creados y modificados

**Creados (misión):**

- `public/media/atlas/audio/mundo-brisa.mp3`
- `public/media/atlas/audio/chile-desierto-viento.mp3`
- `src/app/pages/seccion3/atlas/audio/audio-manifest.ts`
- `src/app/pages/seccion3/atlas/audio/atlas-audio.service.ts`
- `src/app/pages/seccion3/atlas/audio/atlas-audio.service.spec.ts`
- `evidencia-audio-atlas/scripts/generar-inventario.mjs`
- `evidencia-audio-atlas/scripts/pruebas-audio-chrome.mjs`
- `evidencia-audio-atlas/datos/inventario-audio.json`
- `evidencia-audio-atlas/datos/matriz-correspondencia.md`
- `evidencia-audio-atlas/datos/pruebas-audio-chrome.json`
- `evidencia-audio-atlas/capturas/01-mundo-activo-escritorio.png`
- `evidencia-audio-atlas/capturas/02-panel-sonido-escritorio.png`
- `evidencia-audio-atlas/capturas/03-pais-chile-sonido.png`
- `evidencia-audio-atlas/capturas/04-inmersivo-ambiente-apartado.png`
- `evidencia-audio-atlas/capturas/05-movil-panel-sonido.png`
- `INFORME_INTEGRACION_AUDIO_ATLAS.md`

**Modificados (misión):**

- `src/app/pages/seccion3/atlas/atlas-globe.ts`: servicio de audio, panel dentro de accesibilidad, gestos, contexto, inmersión, visibilidad, destrucción.
- `src/app/pages/seccion3/atlas/atlas-globe.spec.ts`: pruebas de controles y contextos de audio.
- `src/styles.scss`: estilos del bloque de sonido dentro del panel de accesibilidad (solo bloque Atlas).

**Protegidos y sin cambios:**

- `/seccion1` y `/seccion2`: sin cambios de esta misión (MD5 igual al inicio: `seccion1.ts 12adba2213abcb57030e8e6135ef5650`, `seccion2.ts e2e0a189ad6477dfc46483fdec73ef7d`; ya tenían cambios previos a esta misión).
- Motor Three.js (`globe-engine.ts 2b9145e9407a06b29b839f3c00b378bb`, `planet-controls.ts 0061696c6a90434542da2763a4b3120d`) y catálogo: sin cambios.
- 50 destinos y 50 asociaciones de vídeos: intactos (contados en el código: 50 `id` y 50 `destinoId`).
- Originales de Descargas: intactos.

## 12. Controles añadidos

Se añadieron **dentro del panel de accesibilidad existente** (botón «Accesibilidad» de la barra superior), sin añadir un cuarto botón a la barra ni una quinta pestaña, para no romper el ajuste móvil ya verificado:

- Interruptor **«Sonido ambiental»** (`role="switch"`, `aria-checked`, `aria-labelledby`).
- Deslizador **«Volumen general»** (0–100 %, paso 5, nombre accesible, valor mostrado).
- Deslizador **«Volumen ambiental»** (0–100 %, paso 5, nombre accesible, valor mostrado).
- Estado en vivo (`role="status"`): «Reproduciendo: Brisa del mundo», «Reproduciendo: Viento del desierto de Chile», «Sonido desactivado.», «Sonido detenido.», aviso de bloqueo del navegador o error.
- Botón **«Detener sonido»** (funde y libera el ambiente actual; se reactiva al apagar/encender el sonido o cambiar de contexto cuando corresponde).

Accesibilidad y responsive:

- Todos los controles tienen nombre comprensible, foco visible y objetivo de **≥44 px** (medido en Chrome: 44 px de alto en interruptor, sliders y botón; ancho ≥44 px).
- El panel cabe en escritorio (1440×900) y en móvil (390×844): ancho 272 px, alto 490 px, sin desbordamiento ni solapes, `scrollWidth = 390` (sin scroll horizontal).
- Teclado: Tab/Enter abren el panel, Espacio alterna el interruptor, flechas ajustan los sliders, Escape cierra el panel sin cortar el audio.
- En el panel también sigue «Movimiento reducido»; Escape conserva la cascada anterior (búsqueda → regiones → detalle geográfico → accesibilidad → panel de controles → País a Mundo).

## 13. Resultados de pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` (producción) | **EXIT 0**; avisos ya existentes: bundle inicial 529,50 kB > 500 kB y `suncalc` no ESM |
| `npx ng test --watch=false` | **239/239** pruebas en 29 archivos; incluye 16 nuevas pruebas de audio (13 del servicio + 3 del componente) |
| Chrome real (CDP, `evidencia-audio-atlas/scripts/pruebas-audio-chrome.mjs`) | **18/18 PASS**; 0 errores de consola no esperados; 5 capturas |
| Regresión de plataforma | H-01/H-02/H-03 siguen cubiertos por las pruebas existentes (239/239); sin cambios en 50 destinos, 50 vídeos ni motor |

Detalle de las 18 pruebas en Chrome (`evidencia-audio-atlas/datos/pruebas-audio-chrome.json`):

| Prueba | Resultado | Evidencia clave |
|---|---|---|
| Sin gesto no suena nada | PASS | 0 elementos de audio creados antes de interacción |
| Activación manual con primer gesto real | PASS | 1 elemento, `mundo-brisa`, volumen 0,216, `loop`, RMS de `AnalyserNode` 0,009764 |
| Panel, nombres AX, ≥44 px y sin solapes | PASS | interruptor, sliders, botón; 0 controles menores de 44 px |
| Ajuste de volumen sin reiniciar | PASS | 50 % / 40 %; volumen del elemento 0,09; mismo elemento, sin recrear |
| Silencio global | PASS | sonido apagado, ambiente liberado (`src` vacío), sesión `0`, estado visible |
| Reactivación manual | PASS | nuevo elemento `mundo-brisa`, un solo activo, `maxSimultaneous = 1` |
| Cambio de ambiente Mundo → País Chile | PASS | fundido, anterior pausado y liberado, `chile-desierto-viento`, RMS 0,003988, `maxSimultaneous = 1` |
| Cambio de destino y país sin pista | PASS | seleccionar Atacama no reinicia Chile; cambiar a Australia vuelve a Mundo y libera Chile |
| Navegación con ESC | PASS | cierra panel; 1.er Escape pliega panel en País; 2.º vuelve a Mundo; el audio cambia a Mundo |
| Pestaña oculta y visible | PASS | oculta: 0 activos, elemento pausado y liberado; visible: reanuda `mundo-brisa` |
| Reproducción repetida (3 ciclos) | PASS | un solo activo final, `maxSimultaneous = 1` |
| Portal inmersivo, vídeo y cierre | PASS | ambiente detenido al abrir (0 activos); vídeo Sídney con sonido propio (`muted=false`, 184.359 bytes decodificados), termina a 9,93/9,93 s; al cerrar vuelve `mundo-brisa`; solape ambiente/vídeo = 0 |
| Cambio de ruta (`/seccion3` → `/seccion1`) | PASS | componente destruido; todos los elementos pausados y liberados (`src` vacío) |
| Navegación con teclado | PASS | Enter abre; Espacio alterna; flechas cambian volúmenes y persisten; Escape cierra sin cortar |
| Navegación móvil 390×844 | PASS | gesto táctil activa; panel cabe (272×490); controles ≥44 px; sin scroll horizontal; RMS 0,002502 |
| Fallo de audio inexistente (404) | PASS | estado «No se pudo cargar el sonido.», 0 activos, app operativa |
| Fallo de formato no compatible | PASS | estado «No se pudo cargar el sonido.», 0 activos, app operativa |
| Recuperación tras fallos | PASS | recarga limpia, audio disponible y sin reproducción automática antes de gesto |

Nota de consola: el único error registrado fue el 404 inducido a propósito durante la prueba de audio inexistente (`Failed to load resource: 404` sobre `chile-desierto-viento.mp3`); fuera de esa prueba, **0 errores**. No hubo fugas: al salir de `/seccion3` quedan 0 elementos con `src`.

## 14. Problemas

1. **No hubo escucha humana.** La clasificación se basa en nombre, carpeta, metadatos, ficha de origen y señal medida; el Chrome de evidencia usa `--mute-audio` (no emite a altavoces). La prueba audible se apoya en `AnalyserNode` (RMS > 0) y bytes decodificados; el dueño debe escuchar los dos audios integrados.
2. **Un solo archivo con aviso de decodificación:** `758868…Brisbane-australia.wav` tiene un paquete PCM inválido al final (no integrado).
3. **No hay audio para 43 destinos** (sus vídeos no traen pista aprovechable). No se rellenó con ambientes genéricos porque no hay correspondencia demostrable.
4. **País Chile usa un audio de desierto** («desierto de Chile»); sirve como ambiente del país, pero no representa a Torres del Paine. Queda documentado.
5. **`mundo-brisa` es un viento genérico**, no una grabación del planeta; se usa como fondo discreto de Mundo, sin afirmar lugar.
6. **Licencia pendiente:** `distant-city-traffic-ambience-loop-352498e1.mp3` (no integrado).
7. **Mixkit:** se verificó la licencia general, no la página individual de cada uno de los 20 efectos; ninguno de esos 20 está integrado.
8. **CC BY / CC BY-NC / CC BY-SA:** 10 archivos requieren atribución y uno es no comercial; todos quedaron no integrados. Si el dueño quiere usarlos, hay que añadir créditos y revisar la cadena del remix `536930`.
9. **MP3 en bucle:** los dos audios integrados son MP3 de 112 kbps con `loop = true`; el bucle puede tener una pausa mínima de códec. No se percibió como corte en la evidencia (no audible).

## 15. Limitaciones

- Solo se probó en Chrome (headless con CDP) en Windows; no Safari, Firefox ni dispositivo móvil real.
- La emulación móvil (390×844) es del navegador; no sustituye una prueba táctil real.
- El autoplay depende de la política del navegador; la app no crea audio antes de un gesto válido y muestra estado si el navegador bloquea.
- Las preferencias de sonido duran lo que dura la sesión (`sessionStorage`), igual que el tamaño de texto y el movimiento reducido; no se guardan entre visitas.
- El volumen de interfaz existe en el servicio pero **no hay controles ni archivos de efectos de interfaz** porque la categoría C está vacía; no se inventaron sonidos.
- No se modificó el diseño visual del globo, paneles, portal ni barra superior; los controles de sonido viven en el panel de accesibilidad existente.
- No hay despliegue ni publicación; la integración es local, sin commit ni push.

## 16. Estado de Git

- **HEAD:** `9c21ceb50ebaefbff8eb094455b2c73e1883a26a` (sin commits nuevos).
- **Antes de la misión:** el repositorio ya tenía cambios preexistentes sin commitear (tracked modificados como `seccion1.ts`, `seccion2.ts`, `seccion3.ts`, `styles.scss`, etc., y muchos directorios/documentos sin seguimiento de misiones anteriores). No se limpiaron ni se confundieron con esta misión.
- **Añadido o cambiado por esta misión:**
  - Nuevos: `public/media/atlas/audio/`, `src/app/pages/seccion3/atlas/audio/`, `evidencia-audio-atlas/`, `INFORME_INTEGRACION_AUDIO_ATLAS.md`.
  - Editados: `src/app/pages/seccion3/atlas/atlas-globe.ts`, `src/app/pages/seccion3/atlas/atlas-globe.spec.ts`, `src/styles.scss` (solo añadidos de la sección de sonido).
- **Sin cambios confirmados:** `/seccion1`, `/seccion2`, motor (`globe-engine.ts`, `planet-controls.ts`), catálogo de 50 destinos y 50 correspondencias de vídeos. MD5 verificados al final.
- **Sin commit, sin push, sin despliegue.**

---

---

## Anexo A — Inventario técnico completo (48 archivos)

| # | Nombre original | Ruta origen | Ext | Dur. (s) | Bytes | Hz | Can. | Códec / kbps | Medio / Pico (dB) | Duplicado | Fuente / Autor | Licencia |
|---:|---|---|---:|---:|---:|---:|---:|---|---|---|---|---|
| 1 | mixkit-birds-chirping-near-the-river-2473.wav | A_Naturaleza/Aves_y_fauna/mixkit-birds-chirping-near-the-river-2473.wav | wav | 90.135 | 23849798 | 44100 | 2 | pcm_s24le / 2117 | -42.6 / -20.8 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 2 | mixkit-morning-birds-singing-2467.wav | A_Naturaleza/Aves_y_fauna/mixkit-morning-birds-singing-2467.wav | wav | 120.093 | 31776686 | 44100 | 2 | pcm_s24le / 2117 | -30 / -0.7 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 3 | mixkit-owl-in-a-forest-2466.wav | A_Naturaleza/Aves_y_fauna/mixkit-owl-in-a-forest-2466.wav | wav | 90.138 | 23850596 | 44100 | 2 | pcm_s24le / 2117 | -39.6 / -10.8 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 4 | mixkit-birds-in-the-jungle-2434.wav | A_Naturaleza/Bosques_y_selvas/mixkit-birds-in-the-jungle-2434.wav | wav | 60.828 | 16095170 | 44100 | 2 | pcm_s24le / 2117 | -35.9 / -11.5 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 5 | mixkit-birds-in-the-spring-forest-1234.wav | A_Naturaleza/Bosques_y_selvas/mixkit-birds-in-the-spring-forest-1234.wav | wav | 82.598 | 14570358 | 44100 | 2 | pcm_s16le / 1411 | -34.2 / -13.3 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 6 | mixkit-european-spring-forest-ambience-1219.wav | A_Naturaleza/Bosques_y_selvas/mixkit-european-spring-forest-ambience-1219.wav | wav | 115.927 | 20449494 | 44100 | 2 | pcm_s16le / 1411 | -33.1 / -13.1 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 7 | mixkit-forest-with-birds-singing-1235.wav | A_Naturaleza/Bosques_y_selvas/mixkit-forest-with-birds-singing-1235.wav | wav | 98.003 | 17287710 | 44100 | 2 | pcm_s16le / 1411 | -33.8 / -9.2 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 8 | mixkit-river-in-the-forest-with-birds-1216.wav | A_Naturaleza/Cascadas_y_rios/mixkit-river-in-the-forest-with-birds-1216.wav | wav | 95 | 16758046 | 44100 | 2 | pcm_s16le / 1411 | -35.7 / -12.2 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 9 | mixkit-sounds-of-the-river-and-birds-2453.wav | A_Naturaleza/Cascadas_y_rios/mixkit-sounds-of-the-river-and-birds-2453.wav | wav | 60.084 | 15898304 | 44100 | 2 | pcm_s24le / 2117 | -40 / -18 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 10 | 146993__felixblume__wind-blowing-in-an-iron-wire-on-the-ground-in-the-desert-of-chile.wav | A_Naturaleza/Desiertos_y_dunas/146993__felixblume__wind-blowing-in-an-iron-wire-on-the-ground-in-the-desert-of-chile.wav | wav | 120.159 | 34607044 | 48000 | 2 | pcm_s24le / 2304 | -24 / -7.2 | No | Freesound / felix.blume | CC0 1.0 Universal (VERIFICADA) |
| 11 | 260634__lwdickens__outdoor-winter-ambience-birds-light-wind-trees.wav | A_Naturaleza/Hielo_nieve_y_polar/260634__lwdickens__outdoor-winter-ambience-birds-light-wind-trees.wav | wav | 113.835 | 33304454 | 48000 | 2 | pcm_s24le / 2341 | -53.3 / -35.2 | No | Freesound / lwdickens | CC0 1.0 Universal (VERIFICADA) |
| 12 | mixkit-light-rain-atmosphere-2474.wav | A_Naturaleza/Lluvia_y_tormentas/mixkit-light-rain-atmosphere-2474.wav | wav | 72.897 | 19288628 | 44100 | 2 | pcm_s24le / 2117 | -35.2 / -15.5 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 13 | mixkit-light-rain-looping-1249.wav | A_Naturaleza/Lluvia_y_tormentas/mixkit-light-rain-looping-1249.wav | wav | 96 | 16968222 | 44100 | 2 | pcm_s16le / 1414 | -36.4 / -11.9 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 14 | mixkit-rain-ambien-and-thunder-1256.wav | A_Naturaleza/Lluvia_y_tormentas/mixkit-rain-ambien-and-thunder-1256.wav | wav | 63 | 11117296 | 44100 | 2 | pcm_s16le / 1412 | -17.7 / -0.7 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 15 | mixkit-forest-ambience-with-croaking-frogs-1241.wav | A_Naturaleza/Noche_natural/mixkit-forest-ambience-with-croaking-frogs-1241.wav | wav | 113.813 | 20076650 | 44100 | 2 | pcm_s16le / 1411 | -39.4 / -13.5 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 16 | mixkit-night-forest-with-insects-2414.wav | A_Naturaleza/Noche_natural/mixkit-night-forest-with-insects-2414.wav | wav | 84 | 14819334 | 44100 | 2 | pcm_s16le / 1411 | -25.2 / -5.7 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 17 | mixkit-rough-sea-waves-loop-1194.wav | A_Naturaleza/Oceano_y_olas/mixkit-rough-sea-waves-loop-1194.wav | wav | 70.837 | 12495710 | 44100 | 2 | pcm_s16le / 1411 | -18.2 / -0.1 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 18 | mixkit-sea-coast-breaking-waves-1206.wav | A_Naturaleza/Oceano_y_olas/mixkit-sea-coast-breaking-waves-1206.wav | wav | 120.147 | 31790978 | 44100 | 2 | pcm_s24le / 2117 | -20.2 / -0.5 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 19 | mixkit-small-waves-harbor-rocks-1208.wav | A_Naturaleza/Oceano_y_olas/mixkit-small-waves-harbor-rocks-1208.wav | wav | 77.856 | 20600780 | 44100 | 2 | pcm_s24le / 2117 | -31.6 / -6 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 20 | 193785__jhumbucker__ocean-waves-from-the-sand.wav | A_Naturaleza/Playas_y_costas/193785__jhumbucker__ocean-waves-from-the-sand.wav | wav | 70.805 | 40783604 | 96000 | 2 | pcm_s24le / 4608 | -27 / -4.5 | No | Freesound / jhumbucker | CC0 1.0 Universal (VERIFICADA) |
| 21 | mixkit-wind-blowing-ambience-2658.wav | A_Naturaleza/Viento_en_montanas/mixkit-wind-blowing-ambience-2658.wav | wav | 61.843 | 10909084 | 44100 | 2 | pcm_s16le / 1411 | -21.7 / -6 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 22 | 563152__chris_dagorne__uk-deciduous-woodland-in-late-winter-with-wind-through-trees.wav | A_Naturaleza/Viento_entre_arboles/563152__chris_dagorne__uk-deciduous-woodland-in-late-winter-with-wind-through-trees.wav | wav | 113.366 | 20001808 | 44100 | 2 | pcm_s16le / 1411 | -38.7 / -22 | No | Freesound / chris_dagorne | CC0 1.0 Universal (VERIFICADA) |
| 23 | mixkit-city-traffic-background-ambience-2930.wav | B_Urbano/Calles_y_avenidas/mixkit-city-traffic-background-ambience-2930.wav | wav | 67.195 | 11853176 | 44100 | 2 | pcm_s16le / 1411 | -28.3 / -9.3 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 24 | mixkit-road-traffic-sound-2463.wav | B_Urbano/Calles_y_avenidas/mixkit-road-traffic-sound-2463.wav | wav | 66.201 | 17516864 | 44100 | 2 | pcm_s24le / 2117 | -31.1 / -15.8 | No | Mixkit / Mixkit (Envato) | Mixkit Sound Effects Free License (VERIFICADA) |
| 25 | 636556__lfinck__harbor-ambiance.wav | B_Urbano/Ciudades_costeras/636556__lfinck__harbor-ambiance.wav | wav | 99.192 | 28600124 | 48000 | 2 | pcm_s24le / 2307 | -39 / -12.9 | No | Freesound / L.Finck | CC0 1.0 Universal (VERIFICADA) |
| 26 | 189164__aiwha__departure-of-a-rer-train.wav | B_Urbano/Estaciones_y_transporte/189164__aiwha__departure-of-a-rer-train.wav | wav | 71.486 | 20635834 | 48000 | 2 | pcm_s24le / 2309 | -27.3 / -0.1 | No | Freesound / Aiwha | Attribution 4.0 (VERIFICADA) |
| 27 | 464316__kevp888__ls_34205_ph_manilawalk.mp3 | B_Urbano/Grandes_ciudades/464316__kevp888__ls_34205_ph_manilawalk.mp3 | mp3 | 81.378 | 3257991 | 44100 | 2 | mp3 / 320 | -23.3 / -1.6 | No | Freesound / kevp888 | Attribution 4.0 (VERIFICADA) |
| 28 | 819223__sounds_from_palestine__evening-bazaar-ambience-at-souq-al-bashorah-ramallah-palestine.wav | B_Urbano/Mercados/819223__sounds_from_palestine__evening-bazaar-ambience-at-souq-al-bashorah-ramallah-palestine.wav | wav | 120 | 34560080 | 48000 | 2 | pcm_s24le / 2304 | -26.6 / -2.2 | No | Freesound / sounds_from_palestine | CC0 1.0 Universal (VERIFICADA) |
| 29 | 869857__mainqnd__city-midnight-ambiance.m4a | B_Urbano/Noche_urbana/869857__mainqnd__city-midnight-ambiance.m4a | m4a | 118.084 | 2915308 | 48000 | 2 | aac / 198 | -31.6 / -16 | No | Freesound / MainQND | CC0 1.0 Universal (VERIFICADA) |
| 30 | 871591__brunoboselli__medium-night-city-traffic-1.wav | B_Urbano/Noche_urbana/871591__brunoboselli__medium-night-city-traffic-1.wav | wav | 91.823 | 26445690 | 48000 | 2 | pcm_s24le / 2304 | -32.3 / -11.6 | No | Freesound / brunoboselli | CC0 1.0 Universal (VERIFICADA) |
| 31 | 874806__kvv_audio__ambcele_public-square-crowded-dialogue-chatter-01_kvv-audio_free.wav | B_Urbano/Plazas_y_espacios_publicos/874806__kvv_audio__ambcele_public-square-crowded-dialogue-chatter-01_kvv-audio_free.wav | wav | 60 | 34561022 | 96000 | 2 | pcm_s24le / 4608 | -26 / -8.4 | No | Freesound / KVV_Audio | Attribution 4.0 (VERIFICADA) |
| 32 | distant-city-traffic-ambience-loop-352498e1.mp3 | B_Urbano/Trafico_a_distancia/distant-city-traffic-ambience-loop-352498e1.mp3 | mp3 | 106.278 | 4253921 | 44100 | 2 | mp3 / 320 | -20.7 / -1.5 | No | Desconocida / Desconocido | PENDIENTE DE VERIFICACIÓN (PENDIENTE DE VERIFICACIÓN) |
| 33 | 626193__klankbeeld__backbird-morning-city-0654pm-210418_0279.wav | C_Ambientes_especiales/Amanecer/626193__klankbeeld__backbird-morning-city-0654pm-210418_0279.wav | wav | 73.897 | 21282598 | 48000 | 2 | pcm_s24le / 2304 | -28.6 / -6.2 | No | Freesound / klankbeeld | Attribution 4.0 (VERIFICADA) |
| 34 | 624369__klankbeeld__city-pasture-nl-may-943pm-210519_0282.wav | C_Ambientes_especiales/Atardecer_y_hora_dorada/624369__klankbeeld__city-pasture-nl-may-943pm-210519_0282.wav | wav | 105.992 | 30526124 | 48000 | 2 | pcm_s24le / 2304 | -34.1 / -10.7 | No | Freesound / klankbeeld | Attribution 4.0 (VERIFICADA) |
| 35 | 352867__potatokingxii__twilight-ambience.wav | C_Ambientes_especiales/Hora_azul/352867__potatokingxii__twilight-ambience.wav | wav | 60.5 | 17424736 | 48000 | 2 | pcm_s24le / 2304 | -50.4 / -24.1 | No | Freesound / PotatokingXII | CC0 1.0 Universal (VERIFICADA) |
| 36 | 520816__jonastisell__wilderness-ambience.m4a | C_Ambientes_especiales/Lugares_remotos/520816__jonastisell__wilderness-ambience.m4a | m4a | 102.805 | 828650 | 48000 | 1 | aac / 64 | -56.7 / -34.5 | No | Freesound / JonasTisell | CC0 1.0 Universal (VERIFICADA) |
| 37 | 758868__alex_hears_things__suburban-morning-with-dog-bark-and-birdsong-brisbane-australia.wav | C_Ambientes_especiales/Madrugada/758868__alex_hears_things__suburban-morning-with-dog-bark-and-birdsong-brisbane-australia.wav | wav | 73.279 | 10581310 | 48000 | 1 | pcm_s24le / 1155 | -40.4 / -12 | No | Freesound / Alex_hears_things | CC0 1.0 Universal (VERIFICADA) |
| 38 | 403489__lamamakesmusic__atmo_quiet_street_night.wav | C_Ambientes_especiales/Noche/403489__lamamakesmusic__atmo_quiet_street_night.wav | wav | 71.444 | 27434576 | 96000 | 2 | pcm_s16le / 3072 | -23.2 / -6.5 | No | Freesound / LamaMakesMusic | CC0 1.0 Universal (VERIFICADA) |
| 39 | 360628__pfannkuchn__single-cricket-chirping-during-a-summer-evening-in-the-city-with-traffic-noise.wav | C_Ambientes_especiales/Transicion_dia_noche/360628__pfannkuchn__single-cricket-chirping-during-a-summer-evening-in-the-city-with-traffic-noise.wav | wav | 69.95 | 20146380 | 48000 | 2 | pcm_s24le / 2304 | -39.9 / -23 | No | Freesound / pfannkuchn | CC0 1.0 Universal (VERIFICADA) |
| 40 | 697496__geoff-bremner-audio__gentle-relaxing-stream-2.wav | D_Capas_complementarias/Agua_en_movimiento/697496__geoff-bremner-audio__gentle-relaxing-stream-2.wav | wav | 91.18 | 17506572 | 48000 | 2 | pcm_s16le / 1536 | -30.4 / -7.5 | No | Freesound / Geoff-Bremner-Audio | Attribution NonCommercial 4.0 (VERIFICADA) |
| 41 | 494966__mrsorbias__near-city.mp3 | D_Capas_complementarias/Ambiente_urbano_lejano/494966__mrsorbias__near-city.mp3 | mp3 | 84.689 | 3387559 | 44100 | 2 | mp3 / 320 | -39.7 / 0 | No | Freesound / mrsorbias | Attribution 4.0 (VERIFICADA) |
| 42 | 853112__hoshisato__birdsong-with-blackcap-nightingale-robin-chaffinch-and-woodland-birds-ambience.flac | D_Capas_complementarias/Aves_lejanas/853112__hoshisato__birdsong-with-blackcap-nightingale-robin-chaffinch-and-woodland-birds-ambience.flac | flac | 98.748 | 3600717 | 44100 | 1 | flac / 292 | -33.6 / -15.1 | No | Freesound / hoshisato | CC0 1.0 Universal (VERIFICADA) |
| 43 | 181255__mario1298__a-gentle-breeze-wind-6.wav | D_Capas_complementarias/Brisa_suave/181255__mario1298__a-gentle-breeze-wind-6.wav | wav | 106.348 | 40843336 | 48000 | 2 | pcm_f32le / 3072 | -38.1 / -17.8 | No | Freesound / mario1298 | CC0 1.0 Universal (VERIFICADA) |
| 44 | 195174__javetakami__wind-rustling-01.wav | D_Capas_complementarias/Hojas/195174__javetakami__wind-rustling-01.wav | wav | 69.596 | 40093428 | 96000 | 2 | pcm_s24le / 4609 | -31.7 / -5.7 | No | Freesound / javetakami | Attribution 4.0 (VERIFICADA) |
| 45 | 570759__ericnorcross81__leaves-rustling (1).aiff | D_Capas_complementarias/Hojas/570759__ericnorcross81__leaves-rustling (1).aiff | aiff | 62.521 | 12015094 | 48000 | 2 | pcm_s16be / 1537 | -53.6 / -22.9 | No | Freesound / ericnorcross81 | CC0 1.0 Universal (VERIFICADA) |
| 46 | 536930__moulaythami__cricket-ambience-remix-a.wav | D_Capas_complementarias/Insectos_nocturnos/536930__moulaythami__cricket-ambience-remix-a.wav | wav | 92.16 | 26684378 | 48000 | 2 | pcm_s24le / 2316 | -48.1 / -32.6 | No | Freesound / Moulaythami | Attribution 4.0 (VERIFICADA) |
| 47 | 835313__george_papargyris__gentle-waves-with-pebbles-moving.wav | D_Capas_complementarias/Olas_suaves/835313__george_papargyris__gentle-waves-with-pebbles-moving.wav | wav | 64.752 | 22845370 | 44100 | 2 | pcm_s32le / 2822 | -41.2 / -14.6 | No | Freesound / George_Papargyris | Attribution 4.0 (VERIFICADA) |
| 48 | 454374__kyles__wind-synthetic-good-distant-variable-gusty.flac | D_Capas_complementarias/Viento_distante/454374__kyles__wind-synthetic-good-distant-variable-gusty.flac | flac | 66.464 | 5219116 | 48000 | 2 | flac / 628 | -42.5 / -19.4 | No | Freesound / kyles | CC0 1.0 Universal (VERIFICADA) |

## Anexo B — Matriz de correspondencia

| Audio | Destino candidato | Evidencia | Confianza | Decisión |
|---|---|---|---|---|
| mixkit-birds-chirping-near-the-river-2473.wav | — | Contenido genérico de biblioteca; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable con destino o país. |
| mixkit-morning-birds-singing-2467.wav | — | Contenido genérico de biblioteca; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-owl-in-a-forest-2466.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-birds-in-the-jungle-2434.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-birds-in-the-spring-forest-1234.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-european-spring-forest-ambience-1219.wav | — | «European» es una etiqueta de biblioteca, no un lugar concreto ni un país del catálogo. | SIN CORRESPONDENCIA | NO INTEGRADO: sin país demostrable. |
| mixkit-forest-with-birds-singing-1235.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-river-in-the-forest-with-birds-1216.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-sounds-of-the-river-and-birds-2453.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 146993__felixblume__wind-blowing-in-an-iron-wire-on-the-ground-in-the-desert-of-chile.wav | País Chile (nivel país); Desierto de Atacama solo como PROBABLE REQUIERE VALIDACIÓN | Título y ficha de Freesound: «Wind blowing in an iron wire on the ground, in the desert of Chile». País explícito. No nombra Atacama ni un destino concreto. | CONFIRMADO | INTEGRADO como ambiente geográfico del nivel País Chile. No asignado a destino específico. |
| 260634__lwdickens__outdoor-winter-ambience-birds-light-wind-trees.wav | — | Contenido genérico de invierno; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-light-rain-atmosphere-2474.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-light-rain-looping-1249.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-rain-ambien-and-thunder-1256.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. Pico muy alto (−0,7 dB). |
| mixkit-forest-ambience-with-croaking-frogs-1241.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-night-forest-with-insects-2414.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-rough-sea-waves-loop-1194.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. Pico a −0,1 dB. |
| mixkit-sea-coast-breaking-waves-1206.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-small-waves-harbor-rocks-1208.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 193785__jhumbucker__ocean-waves-from-the-sand.wav | — | Contenido genérico de playa; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-wind-blowing-ambience-2658.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 563152__chris_dagorne__uk-deciduous-woodland-in-late-winter-with-wind-through-trees.wav | — | Título y ficha: «UK Deciduous Woodland…». Reino Unido no está entre los países del catálogo de 50 destinos. | SIN CORRESPONDENCIA | NO INTEGRADO: país fuera del catálogo. |
| mixkit-city-traffic-background-ambience-2930.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| mixkit-road-traffic-sound-2463.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 636556__lfinck__harbor-ambiance.wav | — | Ficha verificada: «harbor-ambiance.WAV»; sin lugar concreto declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin lugar específico. |
| 189164__aiwha__departure-of-a-rer-train.wav | — | Ficha: «Departure of a "RER" train». RER sugiere París, pero la ficha no declara lugar de grabación; no se asocia por nombre. | SIN CORRESPONDENCIA | NO INTEGRADO: sin lugar demostrado; licencia CC BY exige atribución. |
| 464316__kevp888__ls_34205_ph_manilawalk.mp3 | — | Ficha: «ManilaWalk». Manila (Filipinas) no está en el catálogo de 50 destinos. | SIN CORRESPONDENCIA | NO INTEGRADO: país fuera del catálogo. |
| 819223__sounds_from_palestine__evening-bazaar-ambience-at-souq-al-bashorah-ramallah-palestine.wav | — | Ficha: «Souq Al Bashorah, Ramallah – Palestine». Palestina no está en el catálogo. | SIN CORRESPONDENCIA | NO INTEGRADO: país fuera del catálogo. |
| 869857__mainqnd__city-midnight-ambiance.m4a | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 871591__brunoboselli__medium-night-city-traffic-1.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 874806__kvv_audio__ambcele_public-square-crowded-dialogue-chatter-01_kvv-audio_free.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. |
| distant-city-traffic-ambience-loop-352498e1.mp3 | — | Sin autor, fuente ni licencia en el nombre ni en los metadatos. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia y licencia pendiente. |
| 626193__klankbeeld__backbird-morning-city-0654pm-210418_0279.wav | — | Contenido genérico de ciudad al amanecer; sin país del catálogo declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. |
| 624369__klankbeeld__city-pasture-nl-may-943pm-210519_0282.wav | — | Ficha: «City pasture NL». Países Bajos no está en el catálogo. | SIN CORRESPONDENCIA | NO INTEGRADO: país fuera del catálogo. |
| 352867__potatokingxii__twilight-ambience.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 520816__jonastisell__wilderness-ambience.m4a | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable; archivo mono de 62 kbps. |
| 758868__alex_hears_things__suburban-morning-with-dog-bark-and-birdsong-brisbane-australia.wav | País Australia (grabación en Australia); no corresponde a Sídney, Uluru ni Gran Barrera de Coral | Ficha: «Suburban morning with dog bark and birdsong, Brisbane Australia». Australia sí está en el catálogo, pero el contenido es un suburbio con ladrido de perro, no representativo de los tres destinos. | NO APTO | NO INTEGRADO: país demostrado pero contenido poco adecuado (ladrido de perro, suburbio). |
| 403489__lamamakesmusic__atmo_quiet_street_night.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 360628__pfannkuchn__single-cricket-chirping-during-a-summer-evening-in-the-city-with-traffic-noise.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 697496__geoff-bremner-audio__gentle-relaxing-stream-2.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia y licencia CC BY-NC (no comercial). |
| 494966__mrsorbias__near-city.mp3 | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable; pico a 0,0 dB y licencia CC BY. |
| 853112__hoshisato__birdsong-with-blackcap-nightingale-robin-chaffinch-and-woodland-birds-ambience.flac | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 181255__mario1298__a-gentle-breeze-wind-6.wav | — | Contenido genérico de viento suave; sin lugar declarado. No corresponde a ningún destino ni país. | SIN CORRESPONDENCIA | INTEGRADO como ambiente genérico del nivel Mundo (no es ambiente geográfico). |
| 195174__javetakami__wind-rustling-01.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. |
| 570759__ericnorcross81__leaves-rustling (1).aiff | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable. |
| 536930__moulaythami__cricket-ambience-remix-a.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia; cadena de licencia a aclarar. |
| 835313__george_papargyris__gentle-waves-with-pebbles-moving.wav | — | Contenido genérico; sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. |
| 454374__kyles__wind-synthetic-good-distant-variable-gusty.flac | — | Viento sintético (título: «wind synthetic»); sin lugar declarado. | SIN CORRESPONDENCIA | NO INTEGRADO: contenido sintético; no se usa como ambiente natural. |

Estados permitidos: CONFIRMADO, PROBABLE REQUIERE VALIDACIÓN, SIN CORRESPONDENCIA, DUPLICADO, NO APTO, LICENCIA PENDIENTE.

## Anexo C — Descartados y no integrados (46)

| # | Audio | Motivo / decisión | Licencia |
|---:|---|---|---|
| 1 | mixkit-birds-chirping-near-the-river-2473.wav | NO INTEGRADO: sin correspondencia demostrable con destino o país. | Mixkit Sound Effects Free License (VERIFICADA) |
| 2 | mixkit-morning-birds-singing-2467.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 3 | mixkit-owl-in-a-forest-2466.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 4 | mixkit-birds-in-the-jungle-2434.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 5 | mixkit-birds-in-the-spring-forest-1234.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 6 | mixkit-european-spring-forest-ambience-1219.wav | NO INTEGRADO: sin país demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 7 | mixkit-forest-with-birds-singing-1235.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 8 | mixkit-river-in-the-forest-with-birds-1216.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 9 | mixkit-sounds-of-the-river-and-birds-2453.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 10 | 260634__lwdickens__outdoor-winter-ambience-birds-light-wind-trees.wav | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 11 | mixkit-light-rain-atmosphere-2474.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 12 | mixkit-light-rain-looping-1249.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 13 | mixkit-rain-ambien-and-thunder-1256.wav | NO INTEGRADO: sin correspondencia demostrable. Pico muy alto (−0,7 dB). | Mixkit Sound Effects Free License (VERIFICADA) |
| 14 | mixkit-forest-ambience-with-croaking-frogs-1241.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 15 | mixkit-night-forest-with-insects-2414.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 16 | mixkit-rough-sea-waves-loop-1194.wav | NO INTEGRADO: sin correspondencia demostrable. Pico a −0,1 dB. | Mixkit Sound Effects Free License (VERIFICADA) |
| 17 | mixkit-sea-coast-breaking-waves-1206.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 18 | mixkit-small-waves-harbor-rocks-1208.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 19 | 193785__jhumbucker__ocean-waves-from-the-sand.wav | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 20 | mixkit-wind-blowing-ambience-2658.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 21 | 563152__chris_dagorne__uk-deciduous-woodland-in-late-winter-with-wind-through-trees.wav | NO INTEGRADO: país fuera del catálogo. | CC0 1.0 Universal (VERIFICADA) |
| 22 | mixkit-city-traffic-background-ambience-2930.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 23 | mixkit-road-traffic-sound-2463.wav | NO INTEGRADO: sin correspondencia demostrable. | Mixkit Sound Effects Free License (VERIFICADA) |
| 24 | 636556__lfinck__harbor-ambiance.wav | NO INTEGRADO: sin lugar específico. | CC0 1.0 Universal (VERIFICADA) |
| 25 | 189164__aiwha__departure-of-a-rer-train.wav | NO INTEGRADO: sin lugar demostrado; licencia CC BY exige atribución. | Attribution 4.0 (VERIFICADA) |
| 26 | 464316__kevp888__ls_34205_ph_manilawalk.mp3 | NO INTEGRADO: país fuera del catálogo. | Attribution 4.0 (VERIFICADA) |
| 27 | 819223__sounds_from_palestine__evening-bazaar-ambience-at-souq-al-bashorah-ramallah-palestine.wav | NO INTEGRADO: país fuera del catálogo. | CC0 1.0 Universal (VERIFICADA) |
| 28 | 869857__mainqnd__city-midnight-ambiance.m4a | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 29 | 871591__brunoboselli__medium-night-city-traffic-1.wav | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 30 | 874806__kvv_audio__ambcele_public-square-crowded-dialogue-chatter-01_kvv-audio_free.wav | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. | Attribution 4.0 (VERIFICADA) |
| 31 | distant-city-traffic-ambience-loop-352498e1.mp3 | NO INTEGRADO: sin correspondencia y licencia pendiente. | PENDIENTE DE VERIFICACIÓN (PENDIENTE DE VERIFICACIÓN) |
| 32 | 626193__klankbeeld__backbird-morning-city-0654pm-210418_0279.wav | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. | Attribution 4.0 (VERIFICADA) |
| 33 | 624369__klankbeeld__city-pasture-nl-may-943pm-210519_0282.wav | NO INTEGRADO: país fuera del catálogo. | Attribution 4.0 (VERIFICADA) |
| 34 | 352867__potatokingxii__twilight-ambience.wav | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 35 | 520816__jonastisell__wilderness-ambience.m4a | NO INTEGRADO: sin correspondencia demostrable; archivo mono de 62 kbps. | CC0 1.0 Universal (VERIFICADA) |
| 36 | 758868__alex_hears_things__suburban-morning-with-dog-bark-and-birdsong-brisbane-australia.wav | NO INTEGRADO: país demostrado pero contenido poco adecuado (ladrido de perro, suburbio). | CC0 1.0 Universal (VERIFICADA) |
| 37 | 403489__lamamakesmusic__atmo_quiet_street_night.wav | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 38 | 360628__pfannkuchn__single-cricket-chirping-during-a-summer-evening-in-the-city-with-traffic-noise.wav | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 39 | 697496__geoff-bremner-audio__gentle-relaxing-stream-2.wav | NO INTEGRADO: sin correspondencia y licencia CC BY-NC (no comercial). | Attribution NonCommercial 4.0 (VERIFICADA) |
| 40 | 494966__mrsorbias__near-city.mp3 | NO INTEGRADO: sin correspondencia demostrable; pico a 0,0 dB y licencia CC BY. | Attribution 4.0 (VERIFICADA) |
| 41 | 853112__hoshisato__birdsong-with-blackcap-nightingale-robin-chaffinch-and-woodland-birds-ambience.flac | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 42 | 195174__javetakami__wind-rustling-01.wav | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. | Attribution 4.0 (VERIFICADA) |
| 43 | 570759__ericnorcross81__leaves-rustling (1).aiff | NO INTEGRADO: sin correspondencia demostrable. | CC0 1.0 Universal (VERIFICADA) |
| 44 | 536930__moulaythami__cricket-ambience-remix-a.wav | NO INTEGRADO: sin correspondencia; cadena de licencia a aclarar. | Attribution 4.0 (VERIFICADA) |
| 45 | 835313__george_papargyris__gentle-waves-with-pebbles-moving.wav | NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución. | Attribution 4.0 (VERIFICADA) |
| 46 | 454374__kyles__wind-synthetic-good-distant-variable-gusty.flac | NO INTEGRADO: contenido sintético; no se usa como ambiente natural. | CC0 1.0 Universal (VERIFICADA) |

## Anexo D — Archivos integrados y sus resultados en Chrome

| Recurso | Ruta | Tamaño | Duración | Volumen recomendado | Licencia | RMS medido (AnalyserNode) |
|---|---|---:|---:|---:|---|---|
| Brisa del mundo | `media/atlas/audio/mundo-brisa.mp3` | 1.490.036 B | 106,35 s | 0,45 | CC0 1.0 (Freesound 181255, mario1298) | 0,009764 (escritorio) / 0,002502 (móvil emulado) |
| Viento del desierto de Chile | `media/atlas/audio/chile-desierto-viento.mp3` | 1.683.256 B | 120,16 s | 0,50 | CC0 1.0 (Freesound 146993, felix.blume) | 0,003988 |
