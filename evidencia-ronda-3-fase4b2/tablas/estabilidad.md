# Ronda 3 — estabilidad de una hora por perfil

Muestreo cada 30 s: FPS por rAF (3 s), frame time p95, `renderer.info.memory`, heap con GC forzado, nodos del DOM y errores de consola. Mismo Chrome headless con GPU real, ventana 1920×1080.

| Tramo | Duración real | Muestras | FPS medio | p05 | Mínimo | Primeros 10 | Últimos 10 | Deriva | Pendiente |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| T0 | 60 min | 120 | **140** | 114.9 | 91.3 | 121 | 140.6 | 16.3 % | 0.36 fps/min |
| T3 | 60 min | 120 | **1228** | 983 | 816.5 | 1242 | 1255.2 | 1.1 % | -0.995 fps/min |

| Tramo | Heap inicio → fin | Heap máx | Pendiente | Geometrías | Texturas | Programas | Nodos DOM | Canvas | Errores |
|---|---|---:|---:|---|---|---|---:|---:|---:|
| T0 | 44.8 → 37.8 MB | 44.8 MB | -0.64 MB/h | 14 | 6 | 9 | 285 | 1 | 0 |
| T3 | 28.1 → 26.4 MB | 28.1 MB | 0.08 MB/h | 11 | 3 | 5 | 261 | 1 | 0 |