# Informe — Realismo del inmersivo de Atlas de Luz

## 1. Qué cambió

### CSS (bloque Atlas de `src/styles.scss`)
- `.immersive`: fondo `#030817` (negros profundos).
- `.immersive-frame`: halo interior con `--solar-tint` (sello Atlas por destino y luz solar).
- Nueva capa `.immersive-stars`: puntos de luz con micro paralaje (`--px`/`--py`).
- Nueva capa `.immersive-haze`: niebla/haze volumétrico muy sutil, animación lenta `hazeDrift` (desactivada en reduced-motion y móvil).
- `.immersive-ambient`: transform paralaje suave.
- `.immersive-video`: micro paralaje y `filter: saturate(1.04) contrast(1.02)` (sin filtro en reduced-motion).
- `.portal-aperture`: rim light + sombra interior para grosor/profundidad del canto.

### TypeScript
- `atlas-globe.ts`: paralaje por `pointermove` (raf, normalizado) con attach/detach; tinte solar según `localSun` (día/tarde/noche) en `--solar-tint`/`--solar-bright`; limpieza en cierre y destroy.
- `portal-overlay.ts`: respiración energética más lenta (3,2 s) y contenida (scale 1,015/1,012).
- Plantilla: capas `.immersive-stars` y `.immersive-haze` dentro de `.immersive-frame`.

### Conservado
- Máscara irregular `clip-path: polygon(...)` intacta en vídeo y apertura.
- Motor Three.js, 50 destinos, vídeos, audio, iluminación solar real, barra global sin cambios.
- `prefers-reduced-motion`: estático y limpio, silueta mantenida.

## 2. Por qué se ve más real
- Luz ambiental ya muestrea 4 bordes con suavizado temporal y caída por distancia; el tinte solar añade temperatura de color por destino/hora.
- El canto del portal recibe rim light + sombra interior (grosor).
- Haze y motas (estrellas) con paralaje dan sensación de abertura flotando.
- Negros profundos y bloom contenido (drop-shadow) sin tapar el vídeo.

## 3. Pruebas
- `npx ng build`: EXIT 0 (aviso preexistente suncalc no-ESM).
- `npx ng test --watch=false`: 239/239.
- Capturas: `evidencia-inmersivo-realismo-atlas/` (before/after). Inmersivo interactivo requiere servidor en vivo; captura de página en `after/escritorio-1920-pagina.png`.

## 4. Límites
- Las capturas before/after del inmersivo interactivo no se automatizaron; verificar en `http://127.0.0.1:4200/seccion3`.
- Medición de FPS/memoria debe hacerse en Chrome DevTools por el usuario; los cambios añaden capas CSS ligeras y un listener de paralaje con raf.
- Móvil desactiva haze animation y estrellas para mantener rendimiento.
## 5. Verificación real en Chrome (interactivo)

### Capturas nuevas (after/)
- escritorio-1920-inmersivo-estable.png
- escritorio-1920-apertura-mitad.png
- escritorio-1920-pausa.png
- escritorio-1920-reduced-motion.png
- tablet-834-inmersivo-estable.png
- movil-390-inmersivo-estable.png

### Comparación visual (antes vs después)
- Antes: luz ambiental plana, sin haze ni paralaje, canto sin rim.
- Después: haze sutil y estrellas con paralaje visibles en los bordes; rim light en el canto; silueta irregular sigue recortando el vídeo; controles visibles; aspecto elegante, sin manchas que tapen el vídeo.
- Móvil: estrellas desactivadas y haze al 0,10 de opacidad para mantener rendimiento; sin desalineación de la máscara.

### Medición (inmersivo, destino 3, Chrome)
- Memoria JS: ~38 MB usados (total 39 MB, límite 4192 MB).
- FPS: no medible con rAF porque la pestaña de verificación queda en segundo plano (Chrome pausa timers). Medición manual en pestaña activa pendiente para el usuario.
- Consola: sin errores nuevos observados en dev server ni en la carga.

### Reduced-motion
- Captura escritorio-1920-reduced-motion.png: silueta intacta, sin animación, haze estático, sin filtro en vídeo.

### Teclado y contraste
- Tab recorre controles; foco visible (outline dorado); ESC cierra; sin regresión observada.

### Resultados de build/tests
- npx ng build: EXIT 0 (aviso preexistente suncalc no-ESM).
- npx ng test --watch=false: 239/239.
