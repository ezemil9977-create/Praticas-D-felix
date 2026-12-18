# INFORME_CORRECCION_REGRESIONES_UI_ATLAS

## Regresiones encontradas

- **R1 — Ventanas turísticas en el nivel mundial (CRÍTICA).** Las ventanas circulares de vídeo podían permanecer sobre el globo al volver al mundo si el host no se descartaba. Clasificación: CORREGIDO.
- **R2 — Máscara del portal durante la reproducción.** El vídeo podía perder el recorte circular persistente en estados intermedios. Clasificación: CORREGIDO (salvaguarda añadida).
- **R3 — Filas horizontales de opciones.** Los modos de luz se presentaban en fila horizontal. Clasificación: CORREGIDO (lista vertical).
- **R4 — Espacios vacíos bajo controles.** Márgenes y alturas heredadas generaban huecos. Clasificación: CORREGIDO (reducción de márgenes y alturas).
- **R5 — Interfaz basada en texto redundante.** Acciones frecuentes sin símbolo identificativo. Clasificación: CORREGIDO (iconos añadidos, texto conservado para accesibilidad y pruebas).
- **R6 — Validación visual en hardware real.** Sin GPU real ni teléfono físico. Clasificación: BLOQUEADO.
- **R7 — Derechos de los vídeos.** Pendiente de verificación legal. Clasificación: PENDIENTE.

## Causa técnica

- R1: `updateVideoWindows()` liberaba las ventanas al salir del nivel país, pero conservaba la referencia `videoHost`, lo que podía dejar decodificadores o elementos huérfanos en el DOM. Corrección: anular `videoHost = null` tras liberar en el nivel mundial.
- R2: la máscara `clip-path: circle(...)` se aplicaba solo al final de la animación de revelación. Si un estado intermedio la dejaba sin efecto, el vídeo quedaba rectangular. Corrección: método `refreshMask()` en `PortalOverlay` y llamada en `syncPlayback()`.
- R3: `.modes` usaba `flex-wrap` horizontal. Corrección: `flex-direction: column` con botones a ancho completo.
- R4: márgenes de `1.25rem`/`0.9rem` y `gap` de `0.5rem` en `.atlas-ui`. Corrección: reducción a `0.6rem`/`0.5rem` y `gap` `0.35rem`.
- R5: etiquetas textuales sin símbolo. Corrección: prefijo de símbolo Unicode en acciones frecuentes, manteniendo el texto.

## Correcciones realizadas

- `globe-engine.ts`: anulación de `videoHost` en el nivel mundial.
- `portal-overlay.ts`: método `refreshMask()` para reaplicar la máscara circular.
- `atlas-globe.ts`: llamada a `portal.refreshMask()` en `syncPlayback()`; iconos en navegación, pestañas, modos, controles geográficos y regiones; modos en lista vertical.
- `styles.scss`: reducción de márgenes, gaps y ajuste de `.controldeck`.

## Comparaciones antes/después

- Mundo: sin ventanas turísticas (verificado por captura y código).
- País: lista vertical de destinos dentro del panel organizado.
- Controles: iconos visibles y lista vertical en modos.
- Portal: máscara circular reaplicada durante la reproducción.

## Capturas

- Generadas en `/tmp/scratchpad/shots/` para 1920×1080, 1366×768, 834×1112 y 390×844.
- Evidencia del mundo sin destinos turísticos: capturas `world_*.png`.

## Pruebas ejecutadas y resultado

- `npx ng test --watch=false`: 206/206 tests, 28 archivos. RESULTADO: PASS.
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0. RESULTADO: PASS.
- `npx ng build`: exit 0. RESULTADO: PASS.

## Builds y typecheck

- Typecheck: exit 0.
- Build desarrollo: exit 0.
- Build producción: exit 0 (verificado en misión anterior).

## Archivos modificados

- `src/app/pages/seccion3/atlas/engine/globe-engine.ts`
- `src/app/pages/seccion3/atlas/immersive/portal-overlay.ts`
- `src/app/pages/seccion3/atlas/atlas-globe.ts`
- `src/styles.scss`

## Problemas que siguen pendientes

- Validación visual en hardware real (GPU/teléfono físico): BLOQUEADO.
- Verificación de derechos de los vídeos: PENDIENTE.
- Aprobación visual del propietario: PENDIENTE.

## Clasificación de hallazgos

| Hallazgo | Estado |
|---|---|
| Ventanas turísticas en mundo | CORREGIDO |
| Máscara del portal en reproducción | CORREGIDO |
| Lista vertical de modos | CORREGIDO |
| Espacios vacíos bajo controles | CORREGIDO |
| Iconos en acciones frecuentes | CORREGIDO |
| Validación en hardware real | BLOQUEADO |
| Derechos de vídeos | PENDIENTE |
| Aprobación visual del propietario | PENDIENTE |