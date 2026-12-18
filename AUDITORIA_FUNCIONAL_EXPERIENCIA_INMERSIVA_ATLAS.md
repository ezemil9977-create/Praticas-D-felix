# Auditoría funcional real — Experiencia inmersiva de Atlas de Luz (`/seccion3`)

> **Naturaleza:** auditoría sin correcciones. No se modificó ningún archivo de producción en esta misión.
> **Método:** recorrido completo en Chrome real (headless + CDP, SwiftShader) contra el dev server
> `http://127.0.0.1:57731/seccion3`, con clics reales de ratón, rueda, arrastre, Escape, bloqueo de red
> (Fetch) y pérdida forzada de contexto WebGL. Scripts y datos brutos en `evidencia-auditoria-inmersiva/`
> (`run-audit.mjs`, `run-mobile.mjs`, `run-extra.mjs`, `results-*.json`).
> **Límite:** GPU real NO verificada (SwiftShader). Emulación móvil ≠ teléfono físico.

---

## 1. Resumen ejecutivo

El globo funciona. Las ventanas de vídeo se crean y reproducen (máx. 2, correcto). **La experiencia
inmersiva, tal como se diseñó («seleccionar destino en el globo → viaje de cámara → ventana que crece →
vídeo a pantalla completa»), NO existe.** Lo que hay es un reproductor en línea, debajo del panel de
regiones, que aparece de golpe al pulsar «Ver vídeo» en una lista. No hay transformación de la ventana,
no hay pantalla completa, no hay pausa posible y el sonido se queda bloqueado cuando el vídeo termina.

**Veredicto: la transición inmersiva está NO IMPLEMENTADA.** El propietario tiene razón: hay numerosos
errores. 1 hallazgo crítico de experiencia, 3 altos, 3 medios, 3 bajos y 2 mejoras (sección 10).

Lo que sí funciona de verdad: globo, etiquetas con nombres siempre activos, menú geográfico, foco de
cámara desde el panel, ventanas circulares que reproducen (2 máx.), cierre con botón y con Escape,
liberación de decodificadores al cerrar/ocultar pestaña, recuperación de contexto WebGL y fallback sin
WebGL.

## 2. Recorrido completo realizado

| Prueba | Qué se hizo | Resultado |
|---|---|---|
| A. Entrada | Abrir `/seccion3`, esperar globo, abrir menú geográfico | Globo OK, menú OK, 0 errores de consola de la app |
| B. Ventanas | Foco a Punta Cana, Santo Domingo y Samaná; clic real sobre la ventana; arrastrar; rueda | Ventanas reproducen; clic sobre la ventana NO hace nada; tras el foco quedan fuera del área visible del stage |
| C. Selección e inmersión | «Ver en el globo» + «Ver vídeo» para los 3 destinos; medir rect del visor a t=0 y a t=6 s; clic en el vídeo; botón de sonido ×2 | El visor nace ya en su tamaño final en línea (sin animación); sin pausa; sonido roto al terminar el vídeo |
| D. Regreso | Cerrar con botón (×3 destinos) y con Escape (×2); repetir entrada/salida | Cierre correcto, 0 decodificadores residuales; la cámara NO regresa (queda enfocada en el destino) |
| E. Límites | Cambio rápido PC→SD→Samaná; pestaña oculta/visible; pérdida y restauración de contexto; HLS bloqueado por red; WebGL desactivado | Cambio rápido → estado de error falso; pestaña/contexto/WebGL/HLS-error: el globo sobrevive |
| F. Adaptable | Emulación 390×844 y 360×800 (escritorio 1280×900) | En móvil NO aparecen ventanas (T3); el visor inmersivo sí aparece en línea, sin desbordamiento horizontal |

## 3. Tabla de funcionalidades

| Funcionalidad | Estado | Nota |
|---|---|---|
| Globo 3D, iluminación, nubes, líneas, fronteras, nombres | **Funciona** | Verificado en capturas 01, 08, 15 |
| Menú «Visualización geográfica» | **Funciona** | 3 interruptores + texto fijo de nombres |
| Panel «Regiones» (7 regiones, 50 destinos) | **Funciona** | 47 «Sin vídeo integrado», 3 con botones |
| Foco de cámara al destino | **Funciona (parcial)** | La cámara gira a la zona, pero las ventanas quedan fuera del stage visible (H-01) |
| Ventanas circulares de vídeo (máx. 2) | **Parcial** | Reproducen a 220×220; inaccesibles al clic; mal posicionadas tras el foco; inexistentes en móvil |
| Selección tocando la ventana/destino en el globo | **Falla** | `pointer-events:none` en la ventana; el clic real no selecciona ni abre nada |
| Transformación ventana → pantalla completa | **No implementada** | No existe código de transición ni `requestFullscreen` |
| Acercamiento cinematográfico ligado a la inmersión | **Parcial** | Hay foco de cámara previo, pero es independiente del visor y no regresa al cerrar |
| Reproductor inmersivo | **Parcial** | Reproduce HLS 1080p en línea; sin controles nativos ni pausa |
| Nombre del destino y país en el visor | **Funciona** | «Punta Cana · República Dominicana», etc. |
| Pausar / reanudar | **Falla** | Sin botón, sin `controls`, clic en el vídeo no pausa (H-02) |
| Sonido on/off explícito | **Falla parcial** | Alterna el estado, pero tras el fin del vídeo queda pausado y no suena (H-03) |
| Cierre con botón / Escape y liberación | **Funciona** | 0 `<video>` inmersivos residuales; previews liberados |
| Regreso de cámara al cerrar | **Falla** | La cámara se queda en el destino (M-01) |
| Cambio rápido de destino | **Falla** | Termina en mensaje de error aunque el destino final es válido (H-04) |
| Pestaña oculta / visible | **Funciona** | Libera previews al ocultar; los recrea al volver |
| Pérdida de contexto WebGL | **Funciona** | Libera ventanas; al restaurar, etiquetas de vuelta (52) |
| Sin WebGL (fallback) | **Funciona** | Aviso visible, sin canvas, sin vídeos, página sigue |
| Error de carga HLS | **Funciona** | Mensaje claro, globo intacto, cierre limpia |
| Móvil 390 / 360 | **Falla parcial** | Sin ventanas de vídeo (T3 por ancho < 640); visor en línea OK; sin desbordamiento X |
| Vídeo corresponde al destino | **Funciona** | 3 derivados trazables de fotos CC-BY; POSICIÓN correcta, contenido = foto animada |

## 4. Resultado por destino

Los tres se comportan igual (mismo código, mismos defectos):

| Destino | Ventana previa | Inmersivo | Cierre |
|---|---|---|---|
| Punta Cana (ID 1) | Reproduce 1080×720→220×220, `t≈4,5 s/8 s`, invisible en pantalla tras el foco | HLS 1920×1080, `t≈5,95 s/10 s` a los 6 s; sin pausa; sonido roto al final | Botón y Escape OK; cámara no regresa |
| Santo Domingo (ID 2) | Reproduce 964×720→220×220, `t≈4,1 s/8 s` | HLS 1920×1080, `t≈6,42 s/10 s`; idénticos defectos | OK |
| Samaná (ID 3) | Reproduce 1082×720→220×220, `t≈3,7–4,7 s/8 s`; siempre presente por prioridad | HLS 1920×1080, `t≈6,44 s/10 s` en recorrido normal; **error** en cambio rápido | OK |

Límite de 2 decodificadores de previa: **verificado** en todos los estados (nunca más de 2
`<video data-video-destino>`, ambos `paused:false`).

## 5. Transición de entrada

**No existe transición inmersiva.** Evidencias:

- Medición a los 350 ms de abrir: el visor ya mide 1137×672 px completos, en línea, `scrollY=744`.
  No hay fase de crecimiento desde la ventana circular.
- `grep requestFullscreen|fullscreen` en `src/app/pages/seccion3/atlas/`: **0 resultados**.
- El visor es un bloque `.immersive { position: relative; margin-top: 0.9rem }` en `src/styles.scss`,
  debajo del panel de regiones. El usuario debe desplazar la página para verlo.
- El foco de cámara (`focusOn`, distancia objetivo 2.1) ocurre en paralelo, pero no está ligado al
  visor: ocurre también al pulsar «Ver en el globo» sin abrir vídeo, y el visor aparece igual aunque
  la cámara no haya llegado.

Evaluación por etapas: **selección** (desde el panel: funciona; desde el globo: falla) · **movimiento
de cámara** (existe, suave, pero desacoplado) · **transformación de la ventana** (no implementada) ·
**aparición del reproductor** (corte brusco en línea) · **continuidad visual** (rota: salto de scroll) ·
**reproducción** (funciona) · **controles** (incompletos: sin pausa/seek/progreso).

## 6. Transición de salida

El cierre sí libera correctamente (0 vídeos inmersivos, previews de vuelta, globo intacto), pero **no
es el movimiento inverso de la entrada**: simplemente desaparece el bloque y la página queda donde
estaba el scroll. La cámara **no regresa** a la vista anterior: `closeImmersive()` no llama a ninguna
restauración de cámara (confirmado en código y en captura 05: el globo queda enfocado en el Caribe).

## 7. Errores de consola y de red

- **Consola de la aplicación: sin errores.** Solo mensajes de desarrollo de Vite/Angular.
- `THREE.WebGLRenderer: Context Lost.` — esperado: fue forzado por la prueba E. La app se recuperó.
- **Red:** `net::ERR_ABORTED` ×6, tipo `Media`. Ocurren al liberar/cambiar vídeos (el navegador aborta
  la descarga del flujo anterior). Son ruido de la liberación, no fallos visibles; se registran como
  observación (L-03). Ningún 404 de manifiesto/segmentos en recorrido normal.

## 8. Problemas visuales

- Corte brusco entrada/salida: el visor aparece debajo de la lista; el usuario pierde el globo de vista.
- Las ventanas de vídeo quedan con centro en `y ≈ −160 px` respecto al stage tras el foco: el disco de
  220×220 queda cortado arriba y su etiqueta se solapa con otras («Samaná» y «Punta Cana» se pisan).
- En móvil las ventanas ni siquiera existen (ver H-01/M-02): el globo se ve limpio pero sin la
  funcionalidad principal anunciada.
- El visor parece un reproductor genérico de página, no un «viaje» del globo.

## 9. Rendimiento y recursos

- Al entrar: 0 vídeos. Tras el foco: exactamente 2 previews reproduciendo. **Límite correcto.**
- Al cerrar la inmersión: 0 decodificadores inmersivos. Al ocultar la pestaña: previews liberados.
  Al perder contexto: liberados. Tras destruir (tests): 0 `<video>` en DOM. **Sin fugas observadas.**
- GPU real: **NO VERIFICADO** (SwiftShader). Los 6 `ERR_ABORTED` son abortos de descarga al liberar,
  sin coste visible.

## 10. Hallazgos por gravedad

### CRÍTICO

**C-01 · La transición inmersiva ventana→pantalla no existe.**
- Etapa: C. Esperado: seleccionar la ventana, acercamiento, crecimiento fluido, vídeo a pantalla
  completa. Observado: bloque en línea bajo la lista, aparición instantánea, sin fullscreen.
- Reproducir: panel Regiones → «Ver vídeo» en Punta Cana. Evidencia: `04a-transicion-puntacana.png`
  (rect ya final a 350 ms), `04-inmersiva-puntacana.png`; grep `requestFullscreen` = 0.
- Causa raíz (confirmada): el diseño implementado es un visor en flujo (`.immersive` en styles.scss);
  no hay código de transformación en `atlas-globe.ts`, `video-immersive-host.ts` ni GSAP para esto.
- Archivos: `atlas-globe.ts` (`openImmersive`), `video-immersive-host.ts`, `src/styles.scss`.
- Solución recomendada: implementar el recorrido real — clic en ventana → foco de cámara → clon
  animado de la ventana a pantalla (o fullscreen API) — como fase nueva autorizada.

### ALTO

**H-01 · Las ventanas quedan fuera del área visible tras el foco y son inalcanzables.**
- Etapa: B/C. Esperado: ventana circular centrada en el destino, clicable. Observado: centro en
  `y≈−160 px` (fuera del stage), `elementFromPoint` = null (fuera de pantalla), clic real sin efecto;
  además `pointer-events:none` impide el clic aunque estuviera visible.
- Evidencia: `03-ventana-puntacana.png`, resultados `DESK WIN y:-159`; código:
  `video-preview-host.ts` (`pointer-events:none`), `globe-engine.ts` `updateVideoWindows`
  (centro = proyección del destino, sin clamp al viewport del stage).
- Causa raíz (confirmada en código): la ventana se ancla al punto geográfico proyectado; al enfocar,
  ese punto sale del alto del stage. Hipótesis complementaria: el stage es más bajo que el área
  escaneada (captura 13 muestra la ventana grande cortada arriba).
- Solución: anclar/clamp al área visible del stage y ventana clicable que dispare la inmersión.

**H-02 · No se puede pausar ni reanudar el vídeo inmersivo.**
- Etapa: C. Observado: `controls=false`, sin botón de pausa; clic sobre el vídeo → sigue (`paused:false`).
- Evidencia: JSON `afterClickVideo` en los 3 destinos; plantilla sin botón en `atlas-globe.ts`.
- Causa raíz (confirmada): la plantilla solo define sonido y cierre; el host no expone pausa.
- Solución: controles propios (pausa/seek/progreso) o `controls` nativo.

**H-03 · El sonido se bloquea cuando el vídeo termina.**
- Etapa: C. Observado: tras pulsar «Activar sonido» ya acabado el vídeo de 10 s: `muted:false` pero
  `paused:true` → no suena nada, y el botón dice «Silenciar» (estado mentiroso).
- Causa raíz (confirmada en código): `toggleSound()` llama a `play()` solo una vez y captura el error
  en silencio; no hay manejo de `ended` ni reintento visible.
- Solución: al activar sonido con `ended`, reiniciar (`currentTime=0` + play) y reflejar el estado real.

**H-04 · Cambiar rápido de destino deja un error falso.**
- Etapa: E. Observado: PC → SD → Samaná en 400 ms → visor de Samaná con «El vídeo no se pudo cargar»,
  `paused:true`, aunque Samaná carga bien en frío. El globo no se rompe.
- Causa raíz (hipótesis alta): carreras entre `open()` asíncronos del host MSE (fetch de segmentos/HLS
  del destino anterior rechazando sobre el nuevo). Evidencia: `06-cambio-rapido-samana.png`.
- Solución: token de generación en `VideoImmersiveHost.open()`; ignorar resultados de aperturas viejas.

### MEDIO

**M-01 · La cámara no regresa al cerrar la inmersión.**
- Esperado: vuelta a la vista previa. Observado: queda enfocada en el destino para siempre.
- Causa (confirmada): `closeImmersive()` no restaura cámara ni foco guardado. Archivos:
  `atlas-globe.ts`, `planet-controls.ts` (sin método de restauración usado).

**M-02 · En móvil no hay ventanas de vídeo.**
- Observado: 390×844 y 360×800 → 0 ventanas tras el foco (repetido 2 veces). El visor inmersivo sí
  funciona en móvil (en línea, sin desbordamiento X).
- Causa raíz (confirmada): `resolvePerfTier` → ancho < 640 = **T3**, y `updateVideoWindows` libera y
  retorna en T3 (`MAX_VIDEO_WINDOWS.T3 = 0`). Es decir, todo teléfono cae en el nivel sin ventanas.
- Solución: permitir ventanas en T3/móvil con presupuesto reducido (p. ej. 1 ventana) o recalibrar T3.

**M-03 · Etiquetas de ventana solapadas y cortadas.**
- «Samaná» y «Punta Cana» se pisan junto al borde superior del stage (captura 03/13). Sin reparto de
  cajas como el de etiquetas de países.
- Solución: aplicar el mismo reparto/colisión o desplazar etiquetas bajo el disco visible.

### BAJO

**L-01 · El título del visor queda fuera de pantalla al abrir.** Hay que hacer scroll (scrollY≈744).
- **L-02 · Sin indicador de progreso ni seek.** Solo sonido/cierre (ver H-02).
- **L-03 · Ruido de red `ERR_ABORTED` ×6** al liberar previews (observación, sin impacto visible).

### MEJORA

**MEJ-01 · Paleta de controles del visor** (pausa, progreso, pantalla completa) integrada en la
identidad de Atlas. **MEJ-02 · Botón «Ver en el globo»** podría indicar si la cámara ya está enfocada.

## 11. Causas raíz: confirmadas e hipótesis

| ID | Causa | Estado |
|---|---|---|
| C-01 | Visor en flujo; sin código de transición ni fullscreen | **Confirmada** (código + grep + medición) |
| H-01 | Anclaje al punto geográfico sin clamp + `pointer-events:none` | **Confirmada** (código + coordenadas medidas) |
| H-02/H-03 | Plantilla sin controles de pausa; `toggleSound` sin gestión de `ended` | **Confirmada** (código) |
| H-04 | Carrera entre aperturas HLS/MSE asíncronas | **Hipótesis alta** (reproducible; sin traza interna) |
| M-01 | `closeImmersive` no restaura cámara | **Confirmada** (código) |
| M-02 | T3 por ancho < 640 → 0 ventanas | **Confirmada** (código + 2 emulaciones) |
| L-01/L-03 | Visor en flujo; abortos al liberar | Confirmada / observación |

Ningún error de consola de la app; el pipeline de liberación (pause/src/load/remove) funciona, como
demuestran las pruebas de pestaña, contexto y cierre.

## 12. Plan recomendado de corrección (por prioridad) — NO ejecutado

1. **C-01:** diseñar e implementar la transición real (ventana clicable → foco → crecimiento a
   pantalla/fullscreen → regreso inverso). Es la fase que el propietario debe autorizar.
2. **H-01 + M-03:** clamp de ventanas y etiquetas al stage visible; ventana clicable.
3. **H-02 + L-02:** controles del visor (pausa/reanudar, progreso, seek).
4. **H-03:** sonido robusto ante `ended` (reinicio + estado real).
5. **H-04:** token de generación anti-carreras en el host inmersivo.
6. **M-01:** guardar/restaurar cámara y foco al cerrar.
7. **M-02:** ventanas de vídeo en nivel móvil (T3) con presupuesto reducido.
8. **L-01/L-03:** título siempre visible al abrir; reducir ruido de abortos si molesta en logs.

### Cobertura y límites de esta auditoría

- Escritorio real (Chrome headless SwiftShader): recorrido completo A–F.
- Móvil: **emulación** 390×844 y 360×800; teléfono físico y GPU real: **NO VERIFICADO**.
- Grabación continua: no se generó vídeo de pantalla; las capturas numeradas (01–15) + JSON de
  mediciones son la evidencia reproducible. Scripts en `evidencia-auditoria-inmersiva/`.
- Sin WebGL: verificado. Pestaña oculta: verificado por evento (no con ventana real minimizada).
- **No se corrigió nada.** A la espera de revisión del propietario.
