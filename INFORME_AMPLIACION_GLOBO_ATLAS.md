# INFORME — AMPLIACIÓN DEL ESPACIO DEL GLOBO Y ELIMINACIÓN DE GALERÍA INFERIOR (ATLAS DE LUZ)

## 1. Componente visual eliminado

- Sección inferior `.destinos-grid` del template `src/app/pages/seccion3/seccion3.html`.
- Las cuatro tarjetas `.destino-card` (Punta Cana, Samaná, Santo Domingo, Puerto Plata) con sus imágenes, superposiciones y píldoras.
- La lógica de animación asociada en `src/app/pages/seccion3/seccion3.ts` (`destinos`, `destinoCards`, `revealCard` y el paso C de `buildSection`).
- Los estilos correspondientes en `src/app/pages/seccion3/seccion3.scss` (`.destinos-grid`, `.destino-card`, `.destino-img`, `.destino-overlay`, `.destino-name`, `.destino-sub`, `.destino-pill`).

No se eliminaron los 50 destinos del catálogo oficial, los vídeos, los pósteres, los manifiestos ni sus asociaciones. La reproducción inmersiva dentro del portal sigue funcionando igual.

## 2. Archivos modificados

- `src/app/pages/seccion3/seccion3.html`
- `src/app/pages/seccion3/seccion3.scss`
- `src/app/pages/seccion3/seccion3.ts`
- `src/app/pages/seccion3/atlas/atlas-globe.ts` (altura del globo)

## 3. Nueva distribución

- El globo (`app-atlas-globe`) es el elemento visual dominante de la sección.
- Controles (`controldeck`, `navcrumb`, paneles de tiempo/lugares/mapa) siguen disponibles, superpuestos de forma controlada, sin reservar una galería inferior permanente.
- Información del destino aparece solo cuando corresponde (destino seleccionado, panel de país).
- No queda espacio vacío reservado para la galería eliminada.

## 4. Comparación del espacio disponible para el globo

- Antes: altura del globo limitada a `clamp(320px, 58vh, 620px)`, más la cuadrícula inferior de cuatro tarjetas con `aspect-ratio: 4/3` y `margin-top: 4rem`.
- Después: altura del globo ampliada a `clamp(420px, 72vh, 820px)`, sin cuadrícula inferior ni contenedor reservando altura.

## 5. Capturas después

Carpeta: `evidencia-ampliacion-globo/`

- `1920x1080.png`
- `1366x768.png`
- `834x1112.png`
- `390x844.png`

## 6. Resoluciones verificadas

- Escritorio: 1920 × 1080.
- Portátil: 1366 × 768.
- Tablet: 834 × 1112.
- Móvil: 390 × 844.

En todas ellas el globo se muestra más grande, centrado, sin galería inferior ni scroll provocado por imágenes. Las capturas se generaron con Chrome headless (swiftshader).

## 7. Resultados de pruebas y builds

- `npx ng test --watch=false`: 206/206 tests, 28 archivos, exit 0.
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0.
- `npx ng build`: exit 0 (advertencias preexistentes de presupuesto de bundle y estilo).
- `npx ng build --configuration production`: exit 0.
- Chrome headless: sin errores de consola de la aplicación en `/seccion3`.

## 8. Problemas pendientes

- Validación visual final en hardware real (GPU/teléfono físico): pendiente.
- Aprobación visual del propietario: pendiente.
- Verificación de derechos de los vídeos: sigue pendiente; el contenido no se presenta como legalmente autorizado.
- No se realizaron commits, push ni despliegues. No se inició Fase 5.