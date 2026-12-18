# REGISTRO DE CAMBIOS — CONSOLIDACIÓN DE ATLAS DE LUZ

**Fecha:** 14 de diciembre de 2026  
**Alcance:** solo `/seccion3` y sus dependencias directas. Sin commits, push ni despliegue.

Cada entrada: hallazgo → causa raíz → archivo → cambio → motivo técnico → prueba → resultado.

---

## C-01 · Encuadre adaptativo del planeta (H-02, K-2 opción C)

| Campo | Dato |
|---|---|
| Hallazgo | El globo desborda el canvas: 36,23 px en 1920×1080, 24,40 en 1366×768, 65,96 en 834×1112, 73,46 en 900×1200, 77,39 por lado en 390×844 |
| Causa raíz | Cámara con FOV 42° fijo y distancia 2,6; el único ajuste por aspecto era `portraitBoost` ≤ 0,3. El disco medía 108,5 % del lado corto en horizontal y 161 % del ancho en 390×844 |
| Archivo | `atlas/engine/planet-controls.ts` |
| Cambio | Se sustituye `portraitBoost` por `fitDistanceForAspect(aspect, fov)` (fórmula en el plan, margen 4 %), exportada y probada. `setAspectRatio` desplaza distancia y objetivo por igual (conserva el zoom del usuario), actualiza el techo de alejamiento (`max(fit + 1,2, 4,0)`) y expone `getFitDistance()` / `getMaxDistance()` |
| Motivo técnico | La fórmula del radio proyectado permite despejar la distancia exacta que encaja el disco en el lado corto sin recortar y sin deformar: no reduce el planeta «a ojo» |
| Prueba | `planet-controls.spec.ts` (4 pruebas nuevas: encaje 96 % en cinco aspectos, protagonismo en horizontal y crecimiento solo en vertical, reencuadre y restauración, conservación del zoom). En vivo en 5 resoluciones |
| Resultado | Desborde: **−16,96 / −11,42 / −16,20 / −15,02 / −7,00 px** (negativo = cabe). Diámetro 96 % del lado corto en las cinco. Distancias 2,892 (horizontal), 3,506 / 3,471 (vertical tablet), 4,675 (móvil) |
| Evidencia | `datos/encuadre.json`, `datos/encuadre.md`, `datos/verificacion-live.json`, `capturas/consolidacion-*.png` |
| Estado | **Cerrado** |

## C-02 · Restauración de la distancia canónica al volver al mundo

| Campo | Dato |
|---|---|
| Hallazgo | `exitToWorld()` fijaba la distancia 2.6, valor que ya no encaja el planeta |
| Causa raíz | Constante escrita a mano, anterior al encuadre adaptativo |
| Archivo | `atlas/engine/globe-engine.ts` (`exitToWorld`) |
| Cambio | `focusOn(dir, this.controls.getFitDistance())` con comentario que explica el motivo |
| Prueba | Regresión de navegación: doble clic en Brasil → país, ESC ×2 → mundo |
| Resultado | `tras 2 ESC … dist: 2.892` (coincide con la distancia de encaje); marcador de destino eliminado; nivel `world` |
| Evidencia | salida de `ronda3-regresion.mjs` en `MATRIZ_PRUEBAS_CONSOLIDACION_ATLAS.md` |
| Estado | **Cerrado** |

## C-03 · Máscara del canvas compatible con el disco encajado

| Campo | Dato |
|---|---|
| Hallazgo | La máscara radial `#000 76 %, transparent 92 %` apagaba el limbo superior e inferior del disco, que ahora llega al 96 % del alto del canvas |
| Causa raíz | Máscara calibrada cuando el globo ocupaba 108,5 % del alto y su limbo caía fuera del canvas |
| Archivo | `atlas/engine/globe-engine.ts` (`applyCanvasEdgeMask`) |
| Cambio | Degradado `#000 97 %, transparent 100 %` |
| Motivo técnico | Solo el 3 % exterior del canvas se funde: el borde rectangular sigue invisible (el cielo del borde ya es el abismo) y el planeta conserva todo su limbo. Evita un «corte» de los casquetes |
| Prueba | Capturas 1920×1080 y 390×844 revisadas; sin costura ni rectángulo visible |
| Resultado | Limbo completo visible; la nebulosa y las estrellas del borde se funden como antes |
| Evidencia | `capturas/consolidacion-1920x1080.png`, `capturas/consolidacion-390x844.png` |
| Estado | **Cerrado** |

## C-04 · Nombres de país en vertical (regresión inducida por C-01)

| Campo | Dato |
|---|---|
| Hallazgo | En 390×844 (T3) se mostraban **0** nombres de país: 220 candidatas, 0 colocadas |
| Causa raíz | `selectVisibleLabels` compara la distancia absoluta de cámara con `minDistance` (máximo 4,4). En vertical la cámara canónica pasa a 4,675: ningún país era elegible |
| Archivos | `atlas/engine/geo-labels.ts` (opción `distanceScale`), `atlas/engine/globe-engine.ts` (`updateLabels` pasa `getFitDistance()/2,6`) |
| Cambio | La comparación usa la distancia **normalizada** por la escala de encaje (1 = escritorio). La escala no adelanta el zoom: un microterritorio sigue necesitando acercarse |
| Prueba | `geo-labels.spec.ts`: prueba nueva con escala (sin escala → 0; con escala → etiqueta; microterritorio → sigue fuera). En vivo en 5 resoluciones |
| Resultado | Etiquetas visibles: 43 (1920), 33 (1366), 32 (900), 24 (834), **14 (390×844 T3)** |
| Evidencia | `datos/verificacion-live.json`, capturas |
| Estado | **Cerrado** |

## C-05 · Fuga de escena en el cambio de perfil (H-21)

| Campo | Dato |
|---|---|
| Hallazgo | Cada `applyTierChange()` añadía recursos de GPU: **+2 geometrías por ciclo** T0↔T3 |
| Causa raíz | `buildScene()` registraba cielo, esfera, materiales, nubes, atmósfera y resplandor en el `ResourceRegistry` compartido, que solo se vacía al destruir el motor. La escena anterior quedaba huérfana |
| Archivo | `atlas/engine/globe-engine.ts` |
| Cambio | Nuevo `sceneRegistry` (propiedad del montaje) para los recursos de escena; se vacía con `disposeAll()` justo antes de reconstruir y también en `disposeScene()`. Las texturas, capas geográficas, etiquetas y ventanas de vídeo siguen en el registro de vida y se reutilizan |
| Motivo técnico | Separar «recursos que mueren con cada reconstrucción» de «recursos que viven mientras el motor existe» evita liberar texturas compartidas y evita acumular geometrías |
| Prueba | 8 ciclos T0↔T3 en vivo midiendo `renderer.info.memory` y recorriendo la escena |
| Resultado | Geometrías 12 (T3) / 15 (T0), texturas 4/6, programas 5/9, objetos 24/26: **constantes**. Deltas finales `geo 0, tex 0, programas 0, objetos 0, nodos 0` |
| Evidencia | `datos/verificacion-live.json` → `ciclos` |
| Estado | **Cerrado** |

## C-06 · Quad del post-proceso no liberado

| Campo | Dato |
|---|---|
| Hallazgo | Segunda fuga: +1 geometría por cada `AtlasPost` creado (un cambio de perfil) |
| Causa raíz | `post-processing.ts:191` registraba `PlaneGeometry(2,2)` en el registro compartido; `dispose()` liberaba objetivos y materiales, pero no la geometría |
| Archivo | `atlas/engine/post-processing.ts` |
| Cambio | `quadGeometry` es propiedad del pase; se libera en `dispose()` |
| Prueba | Misma prueba de 8 ciclos (antes de esta corrección el delta era +8; después, 0) |
| Resultado | Delta de geometrías 0 |
| Evidencia | `datos/verificacion-live.json` → `ciclos.deltas` |
| Estado | **Cerrado** |

## C-07 · Meseta del factor solar (H-03, K-3 opción conservadora)

| Campo | Dato |
|---|---|
| Hallazgo | El factor solar quedaba plano en 1,25 durante 12,79° de elevación (28 muestras del ciclo real) |
| Causa raíz | `0,20 + 0,80·noche + 0,60·crepúsculo` alcanza 1,35025 y el `clamp(…, 1,25)` lo recortaba |
| Archivo | `atlas/engine/globe-material.ts` (`ATMOSPHERE_FRAGMENT`) |
| Cambio | Techo 1,36 y comentario con el motivo, el rango y el efecto |
| Motivo técnico | Es la corrección mínima que elimina la meseta sin cambiar el día (0,20) ni la noche (1,00) ni la fórmula; el pico sube 8 %. Se descarta normalizar la suma porque cambiaría también el valor nocturno |
| Prueba | `scripts/atmosfera.mjs`: lee la fórmula y el techo del propio shader, muestrea 20 001 valores de `ndl` y comprueba meseta y monotonía |
| Resultado | `plateauSamples 0`, pico 1,35025 en elevación −3,57°, sin tramos planos en la ventana de crepúsculo. Valores: día 0,200 · terminador 1,314 · crepúsculo 1,339 |
| Evidencia | `datos/atmosfera-factor-solar.json` |
| Estado | **Cerrado** |

## C-08 · DPR verificado (H-19, sin cambio de código en esta misión)

| Campo | Dato |
|---|---|
| Hallazgo | T0 a DPR 2 caía a 48–60 fps por un buffer de 5,86 Mpx |
| Estado | El techo 1,5 en T0/T1 (aplicado en la pasada de emergencia) se mantiene |
| Prueba | `scripts/probe-dpr.mjs` con DPR emulado 1 y 2 en 1920×1080 y 390×844, con arrastre continuo y FPS por `requestAnimationFrame` |
| Resultado | T0 DPR 2 → pr 1,5, buffer 2592×1272 = **3,30 Mpx** (antes 5,86), 46,8 fps. T0 DPR 1 → 1,47 Mpx, 58,8 fps. T3 DPR 2 → pr 1, 59,5 fps |
| Limitación | La medición está limitada por vsync (≈60 fps) y no es comparable con la matriz de la Ronda 3 (98–171 fps con otro método). T0 en HiDPI sigue por debajo de 60 fps en esta iGPU |
| Evidencia | `datos/dpr.json` |
| Estado | **Abierto con observaciones** |

## C-09 · Pruebas de encuadre y etiquetas añadidas

| Archivo | Contenido |
|---|---|
| `planet-controls.spec.ts` | 4 pruebas de encuadre adaptativo (fórmula, protagonismo, reencuadre, zoom conservado) |
| `geo-labels.spec.ts` | 1 prueba de escala de distancia en vertical |

Resultado: **211 pruebas OK** (antes 206; +5).

## C-10 · Scripts de evidencia creados (no tocan el producto)

| Script | Función |
|---|---|
| `scripts/encuadre.mjs` | tabla antes/después del encuadre en 5 resoluciones |
| `scripts/atmosfera.mjs` | verificación del factor solar leyendo el shader |
| `scripts/verificar-videos.mjs` | 50 asociaciones y 150 archivos del catálogo |
| `scripts/verificacion-live.mjs` | encuadre, etiquetas, perfiles, ciclos y selección en Chrome real |
| `scripts/probe-etiquetas.mjs` | diagnóstico de etiquetas y obstáculos (usado para C-04) |
| `scripts/probe-dpr.mjs` | techo de DPR y FPS por perfil |

---

## Hashes MD5 de los archivos modificados

| Archivo | MD5 final |
|---|---|
| `atlas/engine/planet-controls.ts` | `93e196e0abcac3c34e41abd4d46cf972` |
| `atlas/engine/globe-engine.ts` | `c544ad63dc6c2d8d0fd434ae0c74c5fa` |
| `atlas/engine/globe-material.ts` | `5d6e89a9572d1d04a0e0128f9f77d6db` |
| `atlas/engine/post-processing.ts` | `efe230a4f6c6c13f70dde0ae58ff31a6` |
| `atlas/engine/geo-labels.ts` | `3177539593e910343c642249ff89c6af` |
| `atlas/engine/planet-controls.spec.ts` | `2e9e01d0aece5173e7c128f310323ea3` |
| `atlas/engine/geo-labels.spec.ts` | `4d9a37ca18ae1d075ef1c5b9ca0c82a1` |

De la Ronda 3, `globe-material.ts` estaba en `95301a6522e824ece39242690c692fce` y `globe-engine.ts`
en `05c322e2f387726634d5f62e759fedcd`; el resto de archivos críticos (`space.ts`, `scene-builder.ts`,
`quality.ts`) **no se tocaron en esta misión**.
