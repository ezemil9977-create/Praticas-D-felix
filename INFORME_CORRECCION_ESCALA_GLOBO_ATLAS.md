# INFORME — CORRECCIÓN CRÍTICA DE ESCALA Y COMPOSICIÓN DEL GLOBO (ATLAS DE LUZ)

## 1. Causa real del problema

La galería inferior se eliminó, pero el globo seguía limitado por:

- Una altura fija heredada en `atlas-globe.ts` (`clamp(320px, 58vh, 620px)` y luego `clamp(420px, 72vh, 820px)`).
- El escenario (`section`) usaba `justify-content: center` y padding grande, dejando espacio vacío arriba y abajo.
- Los controles se apilaban en flujo normal debajo del globo, compitiendo por altura y reduciendo el área disponible.
- El canvas no llenaba el contenedor real disponible.

El planeta no crecía porque el contenedor no ocupaba el viewport, no por la escala de Three.js.

## 2. Componentes y estilos corregidos

- `src/app/pages/seccion3/seccion3.scss`: sección con `min-height: 100vh`, `justify-content: flex-start`, padding reducido (`4rem 5vw 2rem`) y `overflow: hidden`.
- `src/app/pages/seccion3/atlas/atlas-globe.ts`: `:host` ahora usa `flex: 1 1 auto` y `min-height: 0` en lugar de una altura fija; `.stage` queda `position: absolute; inset: 0` en todos los estados; se eliminaron los `clamp` heredados.
- `src/styles.scss`: se añadió `.atlas-ui` como capa flotante (`position: absolute; inset: 0`) con `pointer-events: none` en el contenedor y `auto` en los hijos; `.controldeck` ahora tiene `max-height: 34vh` y scroll interno.
- Se envolvieron los controles del template en `<div class="atlas-ui">` para que floten sobre el globo sin desplazarlo.

No se modificó el motor Three.js, el renderer, el ciclo de renderizado, la navegación, el catálogo, el portal, los vídeos, el audio ni el Ambient Light.

## 3. Ajustes del canvas y cámara

- El canvas ahora llena el contenedor real mediante `ResizeObserver` + `resize()` ya existentes; no se cambió la geometría de la cámara.
- Se mantuvo la pose canónica (yaw 0.35, pitch 0.12, distancia 3.1) y el FOV existente para no romper pruebas ni navegación.
- El crecimiento del planeta se logra por el tamaño real del contenedor, no por `transform: scale()`.

## 4. Comparación visual antes/después

- Antes: globo limitado a una franja horizontal con altura fija y controles apilados debajo; espacio negro arriba y abajo.
- Después: globo ocupa prácticamente toda la altura disponible del escenario; controles flotantes con scroll interno; sin galería inferior ni espacio reservado.

## 5. Resoluciones probadas

Capturas en `evidencia-correccion-escala-globo/`:

- `1920x1080.png`
- `1366x768.png`
- `834x1112.png`
- `390x844.png`

Verificación por captura: globo grande y centrado, controles flotantes, sin galería inferior, sin recortes visibles.

## 6. Pruebas y builds

- `npx ng test --watch=false`: 206/206 tests, 28 archivos, exit 0.
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0.
- `npx ng build`: exit 0 (advertencias preexistentes de presupuesto).
- `npx ng build --configuration production`: exit 0.
- Chrome headless: sin errores de consola de la aplicación.

## 7. Pendientes

- Validación visual en hardware real (GPU/teléfono físico): pendiente.
- Aprobación visual del propietario: pendiente.
- Verificación de derechos de los vídeos: sigue pendiente.
- No se realizaron commits, push ni despliegues. No se inició Fase 5.