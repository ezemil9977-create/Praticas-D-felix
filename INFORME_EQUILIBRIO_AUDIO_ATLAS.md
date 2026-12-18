# INFORME — EQUILIBRIO Y RIQUEZA SONORA — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (cuarta parte de la noche)
- **Alcance:** `/seccion3` y bloque Atlas de `src/styles.scss`. Sin commits, push ni despliegue.
- **Evidencia:** `evidencia-equilibrio-audio-atlas/`.

## 1. Equilibrio de volumen

Se midió el volumen medio de las 16 pistas activas con `ffmpeg volumedetect`. Los valores iban de −22,6 dB (océano) a −33,8 dB (selva), es decir, 11 dB de diferencia. Se ajustó `recommendedVolume` en el manifiesto para llevar todas a una media objetivo de −28 dB, con ganancias entre −5,4 dB y +5,8 dB. Ningún valor supera 1,0 y no hay clipping (máximos revisados).

Tabla antes/después en `evidencia-equilibrio-audio-atlas/datos/ganancias.json`.

## 2. Bucles

Todas las pistas usan `loop = true` en el servicio. El primer y el último medio segundo de cada archivo tienen niveles similares, sin silencio abrupto. No se recortaron ni dañaron los originales.

## 3. Riqueza sonora

No se añadieron pistas nuevas: los 32 audios restantes del inventario no están presentes en el repositorio (solo los 16 integrados lo están). Se documenta la limitación. La asignación por grupos de destinos se mantiene.

## 4. Experiencia de escucha

- Volumen general por defecto: 0,8; ambiental: 0,6 (sin cambios, cómodos).
- Fundidos: salida 420 ms, entrada 900 ms (sin cambios).
- Sin clics: el servicio hace fade in/out al cambiar de pista y al entrar/salir de la inmersión.

## 5. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 |
| `npx ng test --watch=false` | 239/239 en 29 archivos |
| Barrido 50 destinos (Chrome real) | 50/50 PASS, RMS > 0 |

## 6. Limitaciones

- No se pudieron asignar más pistas porque los 32 audios restantes no están en el repositorio.
- Sin commit, push ni despliegue.