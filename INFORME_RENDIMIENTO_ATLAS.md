# INFORME — RENDIMIENTO — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (séptima parte de la noche)
- **Alcance:** `/seccion3` y bloque Atlas de `src/styles.scss`. Sin commits, push ni despliegue.
- **Evidencia:** `evidencia-rendimiento-atlas/` (JSON antes/después, script).

## 1. Carga inicial (escritorio, Chrome real)

| Métrica | Antes | Después |
|---|---|---|
| Hasta globo interactivo | 1805 ms | 1503 ms |
| Hasta interfaz lista | 2809 ms | 2512 ms |
| Transferencia total | ~20 MB | ~15 MB (varía por caché) |

Recursos pesados (no modificables, pertenecen al motor): `three.module` (5,9 MB), `core` (3,1 MB), `countries-10m.json` (2,6 MB), texturas de la Tierra (1,4 + 0,9 + 0,4 MB). Los audios ya no se precargan (`preload='none'`).

## 2. Fluidez (fotogramas, escritorio sin ralentizar)

| Caso | Mediana | p95 | Peor | Largos >50 ms |
|---|---|---|---|---|
| Arrastrar globo | 16,7 | 22,5 | 26,5 | 0 |
| Zoom globo | 16,8 | 19,0 | 20,8 | 0 |
| Pestaña Tiempo | 16,7 | 18,5 | 19,3 | 0 |
| Pestaña Lugares | 16,9 | 18,8 | 20,5 | 0 |
| Pestaña Mapa | 16,9 | 18,7 | 56,4 | 5 |
| Búsqueda | 16,8 | 18,4 | 18,6 | 0 |
| Nivel País (Chile) | 33,2 | 58,9 | 116,9 | 14 |
| Inmersión abrir/cerrar | 16,7 | 269,5 | 532,7 | 48 |
| Panel accesibilidad + sliders | 16,7 | 33,5 | 33,6 | 0 |

## 3. Memoria

- Uso inicial: ~39 MB. Tras recorrer 10 destinos y abrir/cerrar la inmersión 2 veces: ~48 MB (delta ~8 MB). No se observa crecimiento sostenido tras repetir el ciclo. Los elementos de audio se liberan (`releaseEl` quita `src` y listeners).

## 4. Cambios aplicados

- `atlas-audio.service.ts`: `preload = 'none'` (los audios se cargan bajo demanda).
- `src/styles.scss`: `backdrop-filter: none` y `box-shadow: none` en móvil para paneles/botones; eliminado `backdrop-filter: blur(6px)` de los botones inmersivos.
- Respetado «Movimiento reducido» (transiciones ya desactivadas).

## 5. Límites (no modificados por estar en el motor Three.js)

- `countries-10m.json` (2,6 MB) y texturas de la Tierra (2,7 MB) se cargan con el motor (`atlas/engine/*`), fuera del alcance permitido.
- Los fotogramas largos al abrir la inmersión (hasta ~530 ms) y al entrar a un país (~117 ms) provienen del motor de etiquetas/vídeo y del portal; no se tocaron.
- La variabilidad entre corridas (15–20 MB transferidos) se debe a caché del servidor de desarrollo.

## 6. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 |
| `npx ng test --watch=false` | 239/239 en 29 archivos |
| Barrido 50 destinos con audio | 50/50 PASS |
| Interfaz en móvil sin errores de consola | 0 errores no esperados |