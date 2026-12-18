# INFORME DE EJECUCIÓN AUTÓNOMA NOCTURNA — ATLAS DE LUZ (`/seccion3`)

- **Fecha:** 11 de diciembre de 2026
- **Alcance:** portal de entrada y regreso, iluminación ambiental v2, respaldo T3, auditoría final y evidencias.
- **Rutas tocadas:** `src/app/pages/seccion3/atlas/immersive/portal-overlay.ts` (nuevo),
  `src/app/pages/seccion3/atlas/atlas-globe.ts`, `src/app/pages/seccion3/atlas/engine/ambient-light.ts`,
  `src/app/pages/seccion3/atlas/engine/ambient-palette.ts`, `src/styles.scss`,
  `src/app/pages/seccion3/seccion3.scss`, pruebas de esos módulos y
  `evidencia-ejecucion-nocturna/`.
- **No tocado:** `/seccion1`, `/seccion2`, catálogo de 50 destinos, originales, derivados,
  pistas de audio, servicios externos, despliegues.
- **Aprobación visual:** **PENDIENTE** de la inspección personal del dueño. Este informe no la declara.

Estados usados: **VERIFICADO** (visto en Chrome), **EMULADO** (viewport emulado por CDP),
**NO VERIFICADO**, **DEFECTO**, **LIMITACIÓN**.

---

## 1. Resumen ejecutivo

Quedó implementado el portal mágico de entrada y regreso del visor inmersivo y la iluminación
ambiental v2, con respaldo T3 por póster. La navegación se corrigió: la capa inmersiva
(`z-index: 1300`) queda sobre la barra de navegación (1000) y la fase inmersiva solo se activa
cuando termina la revelación.

La recuperación del contexto WebGL se probó **de verdad** con `WEBGL_lose_context`: pérdida real,
restauración real y dos ciclos seguidos. El globo vuelve a pintar, hay un solo canvas, un solo
renderizador, 27 etiquetas y ningún aviso de error. La media de luminancia antes/después coincide
(22,50/22,47 en el primer ciclo; 22,52/22,50 en el segundo).

Resultados: **187/187 pruebas**, build de desarrollo y de producción con salida 0, derivados con
**50 destinos y 0 errores**. Los siete destinos con sonido tienen pista AAC estéreo confirmada por
`ffprobe`. Todo se ejecutó en Chrome headless con SwiftShader: **no hay GPU real ni teléfono
físico**, así que el rendimiento y el aspecto no son prueba de hardware.

## 2. Archivos modificados y propósito

| Archivo | Cambio | Propósito |
|---|---|---|
| `atlas/immersive/portal-overlay.ts` | **Nuevo.** Capa DOM/SVG con GSAP: núcleo, sello, anillos, arcos, muescas, rayos, partículas, ventana de origen, apertura, revelación con `clip-path: circle(px)`, borde orgánico, cierre y limpieza. `portalProfile(tier)` elige partículas, rayos, anillos y duración por nivel. | Portal de entrada/regreso sin depender de WebGL (el canvas no puede pintar antes del arranque HLS). |
| `atlas/immersive/portal-overlay.spec.ts` | **Nuevo.** Pruebas de los perfiles T0–T3 y del respeto a `reducedMotion`. | Cubrir la configuración del portal. |
| `atlas/atlas-globe.ts` | Abre el portal al entrar y al salir; espera `readyState` antes de revelar; `seek(0)` al revelar; `finishPortalReveal` activa la fase inmersiva; corrige el callback `playing`; `ngOnDestroy` destruye el portal; monta la imagen de ambiente y la plantilla del visor. | Integrar el portal y la luz con el ciclo del visor. |
| `atlas/engine/ambient-light.ts` | v2: nuevo `COMPOSITE_FRAGMENT`; uniformes `uFrame`, `uTime`, `tWide`, `tTight`; ayudante `videoFrameUv`. | Luz ambiental rica (foco, reflejo, viñeta) con un solo pase. |
| `atlas/engine/ambient-palette.ts` | Foco/reflejo/viñeta, base translúcida y `paletteImage()`. | Paleta del ambiente y respaldo con póster. |
| `atlas/engine/ambient-light.spec.ts`, `ambient-palette.spec.ts` | Expectativas nuevas (alfa 0,34/0,5). | Cubrir la v2. |
| `src/styles.scss` | Estilos del portal, `.immersive { z-index: 1300 }`, UI oculta durante la intro, rig a 420 px (320 en móvil). | Presentación y orden de capas. |
| `seccion3.scss` | Se quitó `z-index: 10` de `.seccion3` (con comentario). | Evitar un contexto de apilado que dejaba la navbar por encima del visor. |
| `evidencia-ejecucion-nocturna/prueba-portal.mjs` | Prueba de contexto WebGL real por `WEBGL_lose_context`, dos ciclos, estadística de luminancia del canvas. | Medir la recuperación sin simular el evento. |
| `evidencia-ejecucion-nocturna/README.md` | Índice de capturas y pruebas. | Evidencias ordenadas. |

## 3. Portal de entrada y de regreso

- **Entrada (10 movimientos):** 1) velo al 62 %; 2) el rig viaja del rect de la ventana al centro
  y escala a 1; 3) la ventana se concentra (opacidad 0,25, escala 0,55); 4) nace el núcleo
  (`back.out`); 5) aparece el sello; 6) salen las partículas; 7) se encienden los rayos; 8) el rig
  late a 1,06; 9) las partículas se expanden y se apagan; 10) `onBurst` a los 2,02 s. Los anillos
  giran sin fin (26, −34 y 19 s por vuelta) hasta la revelación.
- **Revelación:** `clip-path: circle(0 → maxR)` durante 1,75 s con `power2.inOut`; el sello se
  expande y desaparece; el velo cae; el borde orgánico acompaña el clip. El vídeo está nítido
  encima y el portal queda por debajo.
- **Regreso (8 movimientos):** 1) el clip se recoge a 0 (0,95 s); 2) velo al 60 %; 3) el sello
  reaparece; 4) el núcleo vuelve; 5) se apaga el borde orgánico; 6) el rig se desvanece; 7) la raíz
  se desvanece; 8) limpieza (`clip-path` vacío, `display:none`, opacidad 0) a los 1,85 s.
- **Identidad:** anillos con muescas, arcos asimétricos, rayos y partículas en espiral áurea con
  posición determinista. No copia ninguna referencia externa.
- **Movimiento reducido:** `playIntro` llama a `onBurst` de inmediato y no se crea portal.
- **Datos medidos:** en `01-nucleo` el canvas está oculto, `ambientOpacity 0` y el vídeo ya carga;
  en `02-sello` el vídeo tiene `readyState 4` y audio decodificado; en `05-revelado` el clip mide
  837,9 px; en `09-cierre-500ms` el clip baja a 349,4 px y el visor sigue abierto; en `10-cerrado`
  no hay `.immersive` y vuelven 2 vistas previas. **VERIFICADO.**

## 4. Iluminación ambiental v2

- Un solo pase (`AmbientLightPass`) dentro del renderizador y del bucle únicos. Se alimenta de un
  fotograma del vídeo (`videoFrameUv`) y compone foco, reflejo y viñeta con base translúcida.
- Ajustes fijados: encuadre `contain`, activada, intensidad 55, desenfoque 72, saturación 115,
  análisis 160×90, T3 estático. Sin halos, sin parpadeos, sin bordes duros (el desenfoque es alto y
  la base es translúcida).
- T3 usa una miniatura de 32×18 del póster como data URL y degradados translúcidos, en lugar de un
  `filter: blur` a pantalla completa.
- Medición: la opacidad sube de 0,35 (portal) a 0,63–0,73 (material) y 0,85 (inmersión).
  **VERIFICADO** en Chrome; la calidad estética queda **PENDIENTE** de revisión del dueño.
- La luz se pinta a media resolución y el CSS la escala: menos píxeles sin diferencia visible.
  **INFORMADO** (decisión de diseño, sin comparación visual a pantalla completa).

## 5. Integración con los 50 destinos

- `verify-derivados.mjs`: **destinos: 50, errores: 0, bytes derivados: 196.124.116**. Sin cambios en
  esta misión.
- La prueba de navegador cuenta **50 botones** `.region-mini--play` y abre destinos reales por clic.
- Correspondencia: los `currentSrc` y los títulos coinciden con el destino abierto (Serengeti y
  Sídney comprobados en esta corrida; Nueva York, Skógafoss, Cataratas Victoria, Samaná y Guiza
  verificados en la misión de audio, sin tocar aquí).
- No se modificaron asociaciones, originales ni derivados. **VERIFICADO.**

## 6. Estado de los siete audios

`ffprobe` sobre el primer segmento de cada HLS inmersivo:

| Destino | Pista | Canales |
|---|---|---|
| Nueva York | AAC | 2 |
| Skógafoss | AAC | 2 |
| Sídney | AAC | 2 |
| Cataratas Victoria | AAC | 2 |
| Samaná | AAC | 2 |
| Serengeti | AAC | 2 |
| Guiza | AAC | 2 |

En navegador, Sídney decodificó **73.629 bytes** de audio con `muted:false` y `paused:false`
(captura `16-audio-sidney.png`). Los otros 43 destinos siguen sin audio. **VERIFICADO** por datos;
**NO VERIFICADO por escucha humana**.

## 7. Pruebas unitarias y builds

| Comando | Resultado |
|---|---|
| `npx ng test --watch=false` | **187/187 en 26 archivos, salida 0** (8,06 s) |
| `npx ng build --configuration development` | **Salida 0** |
| `npx ng build` (producción) | **Salida 0**; solo el aviso preexistente de CommonJS (`suncalc`) |

## 8. Pruebas de navegador

Corrida `prueba-portal.mjs` (Chrome headless, 1280×800, SwiftShader, CDP 9391):

- `ok: true`; 50 destinos; 59 fps durante la inmersión; **0 excepciones** y **0 errores de consola**.
- Entrada completa con las cinco fases capturadas; revelación progresiva; cierre real (el clic
  llega a `BUTTON.immersive-close`); globo restaurado con 2 vistas previas.
- Cuatro ciclos de apertura/cierre rápido sin residuos.
- Pestaña oculta: el vídeo se pausa (`paused:true`); al volver a visible **sigue en pausa** (ver §11).
- Audio de Sídney con clic real.

Corrida `prueba-movil.mjs` (390×844, DPR 2, 390 px = perfil T3):

- 60 fps; portal con 2 anillos y 26 partículas; vídeo 1280×720; sin errores.
- Movimiento reducido: 61 fps; **sin portal**; vídeo directo; sin errores.

## 9. Rendimiento observado y limitaciones

- Inmersión: **59–60 fps** con el globo suspendido y la luz activa.
- Globo inactivo en esta máquina headless: **25–27 fps**, igual antes y después de perder el
  contexto. Es el entorno de software, no una regresión medida.
- No hay perfil de GPU, ni memoria de GPU, ni prueba en hardware real. **NO VERIFICADO.**
- El canvas del globo usa `pixelRatio` limitado por perfil y la luz se pinta a media resolución.

## 10. Prueba de pérdida y recuperación WebGL

Método: `canvas.getContext('webgl2').getExtension('WEBGL_lose_context')`, luego `loseContext()` y
`restoreContext()`. No se lanzó ningún evento a mano. Se registraron `webglcontextlost` y
`webglcontextrestored` en el canvas. La comprobación de pintado usa la media y la desviación de
luminancia de una captura del canvas (PNG decodificado, sin muestreo del DOM).

| Ciclo | Antes (media/desv.) | Después (media/desv.) | fps antes/después | Canvas | Etiquetas | Aviso | Eventos |
|---|---|---|---|---|---|---|---|
| 1 | 22,50 / 45,71 | 22,47 / 45,62 | 25 / 25 | 1 (`.atlas-canvas` 1) | 27 | ninguno | `lost`, `restored` |
| 2 | 22,52 / 45,73 | 22,50 / 45,70 | 26 / 27 | 1 (`.atlas-canvas` 1) | 27 | ninguno | `lost`, `restored` |

- `isContextLost()` pasó a `true` y volvió a `false` en ambos ciclos. **VERIFICADO.**
- El motor ya tenía manejadores correctos (`handleContextLost`/`handleContextRestored`): el primero
  llama a `preventDefault`, marca `lost`, libera las ventanas de vídeo y emite `context-lost`; el
  segundo limpia `lost`, fuerza etiquetas y un cuadro, y emite `context-restored`. Three.js vuelve a
  subir geometrías, texturas y objetivos al nuevo contexto. **No hizo falta cambiar el motor.**
- Sin canvas duplicado, sin renderizador adicional, sin bucle nuevo y sin acumulación de vídeos.
- **La prueba anterior era sintética** (lanzaba `webglcontextlost` y no restauraba). Se sustituyó;
  la captura antigua queda como `15-contexto-perdido-SINTETICO-OBSOLETO.png`.

## 11. Ocultar y volver a mostrar la pestaña

- Al ocultar: el motor pausa el render (`setActive(false)`) y libera las vistas previas; el vídeo
  inmersivo queda `paused:true`.
- Al volver: el globo reanuda el render, pero **el vídeo inmersivo no se reanuda solo**: sigue
  `paused:true`, en el mismo tiempo (0,86 s en la medición). El usuario debe pulsar reproducir.
- Esto es el comportamiento actual y se documenta como **LIMITACIÓN** de experiencia, no como
  aprobación. No se cambió en esta misión.

## 12. Escritorio, móvil emulado y hardware no probado

| Entorno | Qué se probó | Estado |
|---|---|---|
| Escritorio 1280×800, Chrome headless + SwiftShader | Portal, luz, audio, ciclos, pestaña oculta, contexto WebGL, cierre | **VERIFICADO** en navegador; GPU emulada por software |
| Móvil emulado 390×844, DPR 2 (T3) | Portal reducido, inmersión, fps, movimiento reducido | **EMULADO**, no teléfono físico |
| Teléfono físico, GPU real, Safari/Firefox | Nada | **NO VERIFICADO** |
| Lectura del audio por una persona | Nada | **NO VERIFICADO** |

Los fps y el aspecto en hardware real pueden diferir. No se presenta la emulación como prueba física.

## 13. Evidencias y ubicación

- Carpeta: `evidencia-ejecucion-nocturna/`
  - `README.md` — índice que explica qué demuestra cada captura y cada prueba.
  - `prueba-portal.mjs`, `prueba-movil.mjs` — scripts reproducibles.
  - `resultado-portal.json`, `resultado-movil.json` — resultados completos.
  - `capturas/` — 22 PNG: cinco fases, luz, cierre, ciclos, audio, dos ciclos WebGL, móvil y
    movimiento reducido.
- Evidencias anteriores relacionadas: `evidencia-integracion-videos/verificacion-derivados.json`,
  `evidencia-integracion-videos/mapa-correspondencia.json`.
- Este informe:
  - `C:\Users\Magnaurys J\Atlas-de-Luz\INFORME_EJECUCION_AUTONOMA_NOCTURNA_ATLAS.md`
  - Copia junto al proyecto: `praticas-d-felix/INFORME_EJECUCION_AUTONOMA_NOCTURNA_ATLAS.md`

## 14. Decisiones técnicas tomadas de forma autónoma

1. **Portal en DOM/SVG con GSAP**, no en WebGL: el canvas no puede pintar mientras se prepara el
   arranque HLS, y el portal debe verse durante ese tiempo.
2. **El vídeo va nítido encima**; la revelación usa `clip-path: circle(px)` y un borde orgánico en
   DOM, para no reescalar el vídeo ni perder calidad.
3. **El vídeo reproduce escondido durante el prólogo** para conservar el audio; se hace `seek(0)` al
   revelar.
4. **Se quitó `z-index: 10` a `.seccion3`** para no crear contexto de apilado; así el visor (1300)
   queda sobre la navbar (1000).
5. **La fase inmersiva espera al final de la revelación**; el evento `playing` ya no la adelanta.
6. **T3 con miniatura de póster 32×18** como data URL y degradados, en lugar de desenfoque a
   pantalla completa.
7. **Prueba de contexto real** con `WEBGL_lose_context` y dos ciclos; se descartó la simulación.

## 15. Problemas pendientes y riesgos

1. **Aprobación visual pendiente.** Ningún apartado de este informe sustituye la inspección del
   dueño.
2. **Rendimiento en GPU real: NO VERIFICADO.** Todo es SwiftShader.
3. **Móvil: solo emulado.** Sin teléfono físico.
4. **Audio sin escucha humana.** Solo bytes decodificados y pista AAC detectada.
5. **El vídeo no se reanuda solo al volver a la pestaña.** Comportamiento actual documentado.
6. **El portal es DOM/SVG.** Con `prefers-reduced-motion` no se muestra; es una decisión, no un
   fallo, pero conviene revisarla visualmente.
7. **Árbol de Git sucio** por misiones anteriores. No se hicieron commits, así que estos cambios
   conviven con trabajo previo sin confirmar.
8. **Riesgo evitado:** no se tocaron originales, derivados ni audios. La verificación de derivados
   se hizo en modo lectura y dio 0 errores.

## 16. Estado final de Git

- **Sin commits, sin push, sin cambios remotos y sin despliegues.**
- `git status` sigue mostrando modificaciones y archivos sin seguimiento de misiones anteriores
  (`angular.json`, `package*.json`, `seccion1.ts`, `seccion2.ts`, `seccion3.*`, `styles.scss`,
  informes y carpetas de evidencia). **No se revirtió nada** y no se creó ninguna rama.
- Integridad comprobada por hash:
  - `seccion1.ts` `34d7b10eea01f5167701b108edcff3b5cb6b1b3947f8fa55472e5eec8a6461d6`
  - `seccion2.ts` `8c065f1b3dbb220d71d75055a6ce810785a2ac420cdd6d8ee289abfee482ba48`
  - `destinos.data.ts` `4cd9b0de7c656334fa0237e1f3c3491d67bed44105cecf09e1f648c9fca99adb`
  - Son los mismos valores de la misión anterior: **sin cambios**.
- Servidor local: `ng serve` en `http://127.0.0.1:53674/seccion3`, en marcha al cerrar el informe.

---

### Criterios de aceptación

| Criterio | Estado |
|---|---|
| Portal de entrada y regreso con identidad propia | **VERIFICADO** (capturas 01–10) |
| Revelación orgánica sin perder nitidez | **VERIFICADO** |
| Luz ambiental v2 con los ajustes pedidos | **VERIFICADO** en datos y capturas; estética **PENDIENTE** |
| Respaldo T3 con póster | **VERIFICADO en emulación** |
| 50 destinos y correspondencia | **VERIFICADO** (50 botones, 0 errores) |
| Siete audios presentes | **VERIFICADO** por `ffprobe` y bytes decodificados |
| Pausa al ocultar la pestaña | **VERIFICADO**; no reanuda sola (limitación) |
| Cierre del visor y limpieza | **VERIFICADO** (4 ciclos, 1 canvas, 2 vistas previas) |
| Recuperación real del contexto WebGL | **VERIFICADO** (2 ciclos) |
| Pruebas unitarias y builds | **VERIFICADO** (187/187, salidas 0) |
| `/seccion1` y `/seccion2` intactas | **VERIFICADO** por hash |
| Aprobación visual del dueño | **PENDIENTE** |
