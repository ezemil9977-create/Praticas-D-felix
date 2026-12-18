# Evidencia — Auditoría nocturna Fase 4B-2 (Atlas de Luz)

**Fecha de captura:** 13 de diciembre de 2026, entre 05:20 y 06:35 UTC.
**Aplicación:** `http://127.0.0.1:4311/seccion3` servida con `ng serve` (modo desarrollo).
**Navegador:** Chrome headless (`--headless=new`, `--use-gl=swiftshader`), DPR 1.
**Producto:** no se modificó ningún archivo. Solo se añadió esta carpeta.

## Cómo se reprodujo

1. `PORT=4311 npx ng serve --host 127.0.0.1 --port 4311` (desde la raíz del proyecto).
2. Perfil: el motor lo decide `resolvePerfTier(window.innerWidth, navigator.hardwareConcurrency)`.
   Se forzó por emulación de CDP sin tocar el producto:

   | Perfil | Ancho | `hardwareConcurrency` | pixelRatio observado (DPR 2) |
   |---|---:|---:|---:|
   | T0 | 1920 | 8 | 2.00 |
   | T1 | 1920 | 6 | 1.75 |
   | T2 | 1920 | 4 | 1.25 |
   | T3 | 1920 | 2 | 1.00 |

3. Estado solar: se usan los controles reales de la interfaz (`input.date` = 2026-12-13 e
   `input.slider` = minutos UTC del día). No se alteró el reloj ni se añadió ningún ticker.

## Contenido

| Carpeta | Qué contiene |
|---|---|
| `capturas/perfiles/` | 12 capturas 1920×1080: T0/T1/T2/T3 × día / terminador / noche. |
| `capturas/responsive/` | 9 capturas: 1366×768, 834×1112 y 390×844 × los tres estados. |
| `capturas/ciclo-solar/` | 24 capturas horarias (00:00 a 23:00 UTC), T0, 1920×1080. |
| `capturas/detalle-solar/` | 18 capturas cada 7 min de 22:00 a 23:59 (tramo de cambio rápido). |
| `capturas/detalle-solar-2/` | 18 capturas cada 7 min de 00:00 a 01:59. |
| `capturas/regresion/` | 2 capturas de la prueba funcional (doble clic y ESC), ronda 1. |
| `capturas/regresion-gpu/` | 5 capturas de la ronda 2 con GPU real: doble clic, destino, portal abierto, portal cerrado, mundo final. |
| `datos/` | Metadatos de cada captura, mediciones, sonda del motor, proyección, matemática y los seis JSON de la ronda 2. |
| `graficos/` | 4 gráficos SVG de perfil radial y del ciclo solar. |
| `tablas/` | 7 tablas Markdown (matriz solar, perfiles, direcciones, ciclo, responsive, `h03-meseta-saturada`, `tabla-composicion-exacta`). |
| `scripts/` | Herramientas de auditoría (decodificador PNG propio, captura CDP, medición, sondeo) más los 8 scripts de la ronda 2. |

## Ronda 2 — evidencia nueva (GPU real)

Añadido el 13/12 sin borrar nada de la ronda 1. Chrome headless con
`--use-angle=d3d11 --ignore-gpu-blocklist` **sí** expone la GPU real
(`ANGLE (AMD, AMD Radeon 780M Graphics, Direct3D11)`), lo que desbloqueó el rendimiento,
la memoria y la regresión funcional.

| Archivo | Qué mide |
|---|---|
| `datos/fps-gpu-real.json` | FPS medio/mín/máx, frame time, p95 y pases por fotograma: T0–T3, T0 noche, T0 con DPR 2 |
| `datos/memoria-ciclos.json` | 10 ciclos, remontaje T0↔T3, 5 resize, pestaña oculta/visible |
| `datos/costura-resize.json` | Escalón de luminancia en el borde del halo y resize en vivo con la cámara real |
| `datos/regresion-gpu.json` | Doble clic → país y vídeo preview en T3 con GPU |
| `datos/regresion-portal.json` | Destino, portal inmersivo, ESC y cámara canónica |
| `datos/h03-meseta-saturada.json` | Barrido de 1° de elevación solar y bordes exactos de la meseta |
| `datos/cierre-f-estrellas-portrait.json` | Costura exterior, conteo de estrellas y distancia en portrait |
| `tablas/tabla-composicion-exacta.md` | Desbordamiento por eje y resolución contra la composición declarada |

## Metadatos

Cada captura tiene su entrada en `datos/capturas-<grupo>.json` con:
`id`, `archivo`, `resolucion`, `dpr`, `cores`, `minutosUtc`, `horaUtc`, `estadoSolar`,
`perfil`, rectángulo del canvas, tamaño del buffer y número de canvas.

Condiciones comunes (ronda 1): Chrome headless con **SwiftShader**, DPR 1, espera fija de
1,2 s tras `.stage--ready`, sin ventanas de vídeo abiertas, sin interacción previa.
Ronda 2: Chrome headless con **GPU real (D3D11)** y las mismas esperas.
`consolaErrores` de todas las tandas: `[]` (0 errores).

## Limitaciones de esta evidencia

- **Ronda 1: sin GPU real.** Esas capturas y cifras de FPS son de SwiftShader (CPU) y solo
  sirven de contraste. Las cifras de rendimiento válidas son las de la ronda 2
  (`datos/fps-gpu-real.json`, GPU AMD 780M).
- **No se puede desactivar la atmósfera sin tocar el producto.** La referencia sin
  atmósfera se obtiene con el perfil T3 (atmósfera oculta por diseño).
- Las etiquetas de país son capas DOM encima del canvas: contaminan algunos rayos de
  medición. Se usa la mediana sobre 180 rayos para reducirlo, y se marca cuándo un valor
  está contaminado.
- Las imágenes de 1920×1080 superan el límite de lectura de imagen del entorno (768 kB).
  Las inspecciones visuales se hicieron sobre copias reducidas a 900 px y recortes 1:1.
