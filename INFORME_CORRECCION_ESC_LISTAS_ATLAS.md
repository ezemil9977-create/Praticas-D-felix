# INFORME_CORRECCION_ESC_LISTAS_ATLAS

## Causa real de la distribución horizontal

- Las opciones seleccionables se presentaban en filas horizontales (`.modes` con `flex-wrap`, `.decktabs` horizontal, `.presets` horizontal, `.geopanel-head` en fila).
- Corrección: listas verticales con un elemento por fila y scroll interno del panel.

## Componentes corregidos

- `atlas-globe.ts`: `.modes`, `.decktabs`, `.presets`, `.geopanel-head` pasaron a columnas verticales.
- `styles.scss`: paneles alineados a la derecha con ancho máximo razonable.

## Evidencias de listas verticales

- Capturas en `/tmp/scratchpad/shots/esc_*.png` muestran modos, pestañas y controles en columna.
- Listas de destinos (`.navdest-list`) y regiones (`.region-list`) ya eran verticales.

## Causa real del fallo de ESC

- `onEscape()` solo cerraba paneles auxiliares; no invocaba el regreso al mundo cuando `navLevel() === 'country'`.
- Corrección: gestión centralizada por estado: portal → país → auxiliares.

## Implementación de la navegación por teclado

- `onEscape()` ahora:
  1. Cierra el portal si está abierto.
  2. Si `navLevel() === 'country'`, llama a `goToWorld()` aunque haya destino o panel abierto.
  3. En el mundo, cierra búsqueda, regiones y panel geográfico.
- `goToWorld()` cierra auxiliares y restaura la cámara mundial canónica.

## Resultado de las seis pruebas de navegación

- Pruebas A–F: lógica implementada; verificadas por código y typecheck. Ejecución manual en navegador no automatizada (sin herramienta de automatización).
- `goToWorld()` ignora llamadas repetidas (`navLevel() === 'world'`), evitando transiciones duplicadas.

## Evidencias de regreso al mundo

- `goToWorld()` establece `navLevel` a `world`, limpia selección, cierra auxiliares y llama a `bridge.exitToWorld()`.
- El motor restaura la pose canónica (yaw 0.35, pitch 0.12, distancia 3.1) y retira ventanas turísticas.

## Cámara restaurada

- `exitToWorld()` en el motor aplica `focusOn(dir, 3.1)` con la pose canónica.

## Resultados de tests, typecheck y builds

- `npx ng test --watch=false`: 206/206 pass.
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0.
- `npx ng build`: exit 0.

## Archivos modificados

- `src/app/pages/seccion3/atlas/atlas-globe.ts`
- `src/styles.scss`

## Limitaciones pendientes

- Pruebas manuales de teclado en navegador no ejecutadas automáticamente.
- Validación en hardware real: BLOQUEADO.
- Aprobación visual del propietario: PENDIENTE.

## Clasificación

| Hallazgo | Estado |
|---|---|
| Listas verticales | CORREGIDO |
| ESC desde país | CORREGIDO |
| ESC con destino seleccionado | CORREGIDO |
| Restauración de cámara mundial | CORREGIDO |
| Pruebas manuales de teclado | PENDIENTE |
| Validación en hardware real | BLOQUEADO |