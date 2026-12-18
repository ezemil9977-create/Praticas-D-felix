# Informe de rendimiento — Atlas de Luz

Fecha: 15 de diciembre de 2026. Chrome real con ANGLE/D3D11 (`--use-angle=d3d11
--ignore-gpu-blocklist`), no SwiftShader. `ng serve`, 1920×1080, `deviceScaleFactor 1`.
Script: `evidencia-final-atlas/scripts/estabilidad-larga.mjs` (copia del de Ronda 3, escribe sus
datos en `evidencia-final-atlas/datos/`). Datos: `datos/estabilidad-T0.json`, `datos/estabilidad-T3.json`.

---

## 1. Cómo se midió y qué significa

- Cada 30 s se muestreó durante 3 s con `requestAnimationFrame`: FPS, tiempo de fotograma medio, p95,
  mínimo y máximo; `renderer.info.memory`; `renderer.info.render`; heap con `gc()` forzado.
- El navegador se lanzó con `--disable-gpu-vsync --disable-frame-rate-limit`. Por eso los FPS salen
  **por encima de 60**: miden cuánto trabajo por segundo admite la GPU, no la tasa que vería una
  pantalla. **No son FPS de pantalla.** La cifra útil para 60 Hz es el tiempo de fotograma y su p95:
  si caben en 16,7 ms, la escena sostiene 60 fotogramas por segundo.
- La GPU es la de esta máquina (clase Radeon 780M, según el antecedente del encargo). No se probó en
  otras GPU.
- No se aplicó ninguna optimización nueva en esta misión; no hay «antes y después» de rendimiento.
  Los cambios de esta misión son DOM y CSS.

## 2. Tramo continuo T0 — 60 minutos

120 muestras entre las 00:50:05 y las 01:49:36 UTC (15 dic 2026). 0 errores de consola.

| Métrica | Valor |
|---|---|
| FPS sin vsync (referencia, no de pantalla) | mínimo 120,6 · p10 136,5 · mediana 247,6 · p90 307,5 · máximo 401,8 |
| Tiempo de fotograma | mínimo 2,49 ms · mediana **4,01 ms** · máximo **8,29 ms** |
| p95 de fotograma | mediana 9,1 ms · máximo **12,7 ms** |
| Geometrías / texturas / programas | 15 / 6 / 9, constantes en las 120 muestras |
| Llamadas y triángulos | 1 y 2 (es el último pase de postproceso; `renderer.info` se reinicia en cada render) |
| Heap JS | 37,7 – 44,9 MB (sin tendencia) |
| Nodos DOM / canvas | 293 / 1, constantes |
| Búfer | 1728×848 (canvas CSS 1920×942, escala 0,9) |
| Perfil | T0 en todas las muestras |

Lectura: el p95 máximo (12,7 ms) cabe en el presupuesto de 16,7 ms de 60 Hz. No hay caída acumulativa:
las últimas muestras (t+3571 s: 138,1 fps, 7,24 ms) están en el mismo rango que las primeras
(t+0 s: 138 fps, 7,24 ms).

## 3. Tramo continuo T3 — 61 minutos (completo)

Tramo nuevo del cierre final, ejecutado tras los cambios de código (encuadre con franja y
reevaluación en caliente). No se encadenó a los 20 min anteriores: se descartó aquel resultado
parcial. Datos en `evidencia-final-atlas/datos/estabilidad-T3.json` y `run-estabilidad-T3.log`.

| Métrica | Valor |
|---|---|
| Inicio → fin (UTC) | 2026-12-16 00:12:56,600 → 01:13:57,484 |
| Duración efectiva | **61 min 0,9 s** (3660,9 s) — cumple los 60 min |
| Muestras | **122** (una cada ≈30 s; ventana de 3 s con rAF) |
| Condiciones | 1920×1080, 2 núcleos, perfil **T3 en todas las muestras**, búfer 1728×848, sin vsync |
| FPS sin vsync (referencia) | mínimo 547,0 · mediana 1085,1 · máximo 1873,7 |
| Tiempo de fotograma (mediana de cada ventana) | 0,53 – 1,83 ms · mediana 0,92 ms |
| p50 | 0,4 – 1,8 ms · mediana 0,8 ms |
| p95 | 1,1 – 3,2 ms · mediana 1,8 ms |
| p99 | 1,6 – 4,3 ms · mediana 2,3 ms |
| Peor fotograma individual | 33,6 ms (00:52:27 UTC, ≈ t+2371 s; un solo pico aislado) |
| Geometrías / texturas / programas | 12 / 3 / 5 en las 122 muestras |
| Render targets | 3 (`sceneTarget`, `bloomA`, `bloomB`), constantes |
| Framebuffers vivos | 4 en todas las muestras (creados 5 y borrados 1 en el conjunto de la sesión) |
| Heap JS (tras GC forzado) | 26,1 – 26,6 MB · mediana 26,6 MB |
| Nodos DOM / canvas | 270 / 1 |
| Errores de consola | 0 |
| Errores WebGL (`getError`) | 0 |
| Contexto perdido / restaurado | no / no |

El perfil T3 es claramente más ligero (12 geometrías, 3 texturas, 5 programas; p95 de 1,8 ms de
mediana). Los recursos, los render targets, los framebuffers vivos y el heap son planos de principio a
fin: no hay fuga ni crecimiento sostenido. El peor fotograma individual (33,6 ms) es un pico
puntual; la mediana del p95 por ventana es 1,8 ms, así que no se repite. Sin errores de consola,
sin errores WebGL y sin pérdida de contexto en 61 minutos.

**Conclusión:** APROBADO. 61 minutos continuos en T3 sin errores, sin acumulación de recursos y sin
caídas progresivas.

## 4. Perfiles T0–T3: asignación y comprobación

`resolvePerfTier(ancho, núcleos)` al montar. Medido en la verificación en vivo:

| Resolución | Núcleos | Perfil | d cámara | Diámetro | Etiquetas |
|---|---|---|---|---|---|
| 1920×1080 | 8 | T0 | 2,892 | 96 % | 43 |
| 1366×768 | 8 | T1 | 2,892 | 96 % | 33 |
| 1024×768 | 8 | T1 | 2,892 | 96 % | 28 |
| 900×1200 | 8 | T1 | 3,5059 | 96 % | 35 |
| 834×1112 | 8 | T2 | 3,4714 | 96 % | 27 |
| 390×844 | 8 | T3 | 4,6749 | 96 % | 14 |

Los cuatro perfiles se montaron y funcionaron. El cambio de perfil en caliente se probó en 20 ciclos
(ver `AUDITORIA_RECURSOS_Y_MEMORIA_ATLAS.md`): T0 y T3 se reconstruyen sin acumular recursos.

## 5. DPR y presupuesto de píxeles

- Decisión K-6 vigente: tope de `pixelRatio` 1,5 en T0/T1.
- En esta sesión se midió con `deviceScaleFactor 1`: búfer 1728×848 = 1,47 Mpx en T0 y T3.
- El antecedente del encargo con DPR 2 (T0: pr 1,5 → búfer 2592×1272 = 3,30 Mpx, ~46,8 FPS en
  arrastre continuo) **no se repitió** en esta sesión. Queda como dato anterior, no como medición
  nueva.

## 6. Coste de los cambios de esta misión

| Cambio | Coste esperado | Medido |
|---|---|---|
| Hoja inferior (CSS) | Ninguno en GPU | 60 min T0 con 4,01 ms de mediana, igual que antes del cambio |
| Arrastre de la hoja | Nada en GPU (solo `transform` en el arrastre) | Sin cambio en el muestreo |
| Alternativa 2D | Cero GPU: oculta el escenario y pinta DOM | Fuera del tramo de 60 min; sin canvas |
| Pestaña «Capas» | DOM estático | Sin cambio |

## 7. Límites de esta medición

1. No hay FPS de pantalla real: el entorno no tiene monitor a 60 Hz con vsync. Se reportan tiempos de
   fotograma.
2. No hay bytes de VRAM (`EXT_disjoint_timer_query_webgl2` no está; WebGL no expone VRAM).
3. `renderer.info.render` (llamadas, triángulos) da el último pase, no la escena completa. Para el
   total habría que instrumentar el bucle; no se hizo.
4. Una sola máquina y una sola GPU.
5. T3: 61 min, 2 núcleos forzados por emulación (`setHardwareConcurrencyOverride`), sin vsync; no es
   una prueba de GPU real a 60 Hz (ver punto 1) ni mide VRAM (punto 2).

## 8. Conclusión de rendimiento

- T0 sostiene 60 Hz con margen en esta máquina: p95 de 9,1 ms de mediana y 12,7 ms de máximo durante
  60 minutos, sin fugas de recursos ni caídas acumulativas.
- T3 es mucho más ligero: p95 de 1,8 ms de mediana y 3,2 ms de máximo en 61 minutos, sin
  errores, sin pérdida de contexto y con recursos constantes (12 geometrías, 3 texturas, 5 programas,
  3 render targets, 4 framebuffers vivos, heap 26,1–26,6 MB).
- No se promete 60 FPS en todo hardware. No se cambió ningún efecto artístico ni presupuesto.
