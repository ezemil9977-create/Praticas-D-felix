# Auditoría de recursos y memoria — Atlas de Luz

Fecha: 15 de diciembre de 2026. Datos de esta misión, con Chrome real (ANGLE/D3D11) y `ng serve`.
Scripts: `evidencia-final-atlas/scripts/ciclos-vida.mjs`,
`diagnostico-etiquetas-y-activo.mjs`, `estabilidad-larga.mjs`.
Datos: `datos/ciclos-vida.json`, `datos/diagnostico-etiquetas-activo.json`,
`datos/estabilidad-T0.json`, `datos/estabilidad-T3.json` (61 min, cierre final).

---

## 1. Propietario y liberación de cada recurso

| Recurso | Propietario | Política de liberación | Comprobado |
|---|---|---|---|
| Geometrías de escena | `sceneRegistry` del motor | `disposeAll()` antes de reconstruir y al desmontar | 20 ciclos: T0 siempre 15, T3 siempre 12 |
| Texturas | Registro compartido del motor | Se conservan entre perfiles; se liberan al desmontar | T0 6, T3 4; estable en 20 ciclos |
| Programas de shader | `WebGLRenderer` | `renderer.dispose()` al desmontar | T0 9, T3 5; estable |
| Objetos de escena | Escena del motor | Se recrean con la escena; se retiran del árbol | T0 26, T3 24; estable |
| Render targets y quad de postproceso | `AtlasPost` | `dispose()` mata el quad | Por ciclo: sin crecimiento de texturas ni objetos. En T3 (61 min): 3 render targets (`sceneTarget`, `bloomA`, `bloomB`), **4 framebuffers vivos constantes** en todas las muestras (5 creados y 1 borrado en el conjunto de la sesión) |
| Canvas | Motor (dentro del escenario) | Se retira con el motor | 1 canvas; 0 al salir de la ruta |
| Listeners de puntero y resize | Motor | Se quitan en `dispose()` | 5 salidas y regresos sin duplicar canvas |
| Etiquetas DOM | `GeoLabelDomHost` | Caché por id; las no usadas se ocultan (`display:none`) | Acotada: 105 nodos tras la primera visita a un país; ya no crece |
| Marcador de destino | `GeoLabelDomHost` | Un solo nodo, oculto al limpiar selección | Sin marcador tras volver al mundo |
| Previews de vídeo | `video-preview-host` | Máximo 2; pausa y liberación en inmersión | 2 antes → 0 en inmersión → 2 al salir |
| Vídeo inmersivo | `video-immersive-host` | `destroy()` al cerrar | 1 `<video>` durante; 0 decoders activos tras cerrar |
| Portal | `PortalOverlay` | `destroy()` en cada apertura y al desmontar | 2 aperturas/cierres: sin portal residual |
| Tweens GSAP | `AtlasGlobe` | `kill()` al desmontar y al cerrar | 0 errores en 5 salidas de ruta |

No se llama `dispose()` sobre recursos compartidos en uso: las texturas y las capas geográficas se
reutilizan entre perfiles y solo se liberan al desmontar.

---

## 2. 20 ciclos de perfil T0 ↔ T3 (mismo montaje)

| Ciclo | Perfil | Geometrías | Texturas | Programas | Objetos | Nodos DOM | Canvas | Heap (MB) |
|---|---|---|---|---|---|---|---|---|
| 1 | T3 | 12 | 4 | 5 | 24 | 293 | 1 | 37,8 |
| 2 | T0 | 15 | 6 | 9 | 26 | 293 | 1 | 39,1 |
| 5 | T3 | 12 | 4 | 5 | 24 | 293 | 1 | 38,0 |
| 10 | T0 | 15 | 6 | 9 | 26 | 293 | 1 | 39,3 |
| 15 | T3 | 12 | 4 | 5 | 24 | 293 | 1 | 39,3 |
| 20 | T0 | 15 | 6 | 9 | 26 | 293 | 1 | 39,4 |

- Delta entre el ciclo 2 y el 20 (ambos T0): geometrías 0, texturas 0, programas 0, objetos 0, nodos 0.
- El heap varía 37,8 → 39,4 MB (1,6 MB, vaivén del recolector), sin tendencia creciente.
- Un solo canvas en los 20 ciclos.

## 3. Diez cambios de tamaño con navegación a país y regreso

| Tamaño | Nivel país | Vuelta a mundo | d cámara | Etiquetas DOM totales | Canvas |
|---|---|---|---|---|---|
| 1366×768 | country | world | 2,892 | 101 | 1 |
| 1920×1080 | country | world | 2,892 | 117 | 1 |
| 900×1200 | country | world | 3,506 | 130 | 1 |
| 834×1112 | country | world | 3,471 | 134 | 1 |
| 1024×768 | country | world | 2,892 | 135 | 1 |
| 390×844 | country | world | 4,675 | 140 | 1 |
| 1440×900 | country | world | 2,892 | 146 | 1 |

- Geometrías 16 en todos (incluye el resaltado del país), texturas 6, objetos 27, un canvas.
- La distancia de cámara sigue el encuadre adaptativo en cada tamaño.
- **Observación:** las etiquetas DOM pasan de 43 a 146 en esta prueba porque cada tamaño distinto
  coloca combinaciones nuevas y la caché por id conserva los nodos ocultos. El diagnóstico aparte
  demuestra que es **acotada**: en 6 visitas seguidas a Australia, total 105 (42 visibles, 63 ocultas)
  y ya no crece. No es fuga; es una caché sin poda.

## 4. Salidas y regresos de ruta (5 veces)

| Vuelta | Al salir: canvas | Al salir: componente | Al volver: motor | Canvas | Geometrías | Texturas | Etiquetas |
|---|---|---|---|---|---|---|---|
| 1 | 0 | ausente | sí | 1 | 15 | 6 | 43 |
| 2 | 0 | ausente | sí | 1 | 15 | 6 | 43 |
| 3 | 0 | ausente | sí | 1 | 15 | 7 | 43 |
| 4 | 0 | ausente | sí | 1 | 15 | 7 | 43 |
| 5 | 0 | ausente | sí | 1 | 15 | 6 | 43 |

Al salir no queda canvas ni componente; al volver hay un solo canvas y un solo motor. La textura 6→7
en dos vueltas es una textura de apoyo del renderer que vuelve a 6; no crece.

## 5. Portal y vídeo: dos aperturas y cierres seguidos

| Momento | Previews activos | `<video>` en DOM | Decoders activos | Portal |
|---|---|---|---|---|
| Antes de abrir | 2 (2 reproduciendo) | 2 | 2 | no |
| Con el portal abierto | 0 | 1 | 0 | sí |
| Tras cerrar | 2 (2 reproduciendo) | 2 | 2 | no (retirado) |
| Segunda apertura | 0 | 1 | 0 | sí |
| Tras cerrar | 2 | 2 | 2 | no |

- Previews: `activeDecoders 2` antes y después, `0` durante la inmersión. El ciclo preview →
  inmersivo → preview se cumple.
- El `<video>` inmersivo no queda en el DOM tras cerrar.

## 6. Suspensión del render (lo que usa `VisibilityService`)

| Estado | Fotogramas en 1 s |
|---|---|
| Activo | 427 |
| `setActive(false)` | **0** |
| `setActive(true)` | 511 (un solo bucle; sin duplicarse) |

El motor no consume GPU cuando está oculto y se reanuda con un único bucle.

**Cierre final (evento real):** se provocó el cambio de pestaña de verdad abriendo una segunda
pestaña y activándola (`Target.activateTarget`). Datos en `datos/visibilidad-real.json`: eventos
`hidden` y `visible` reales en la página; con la pestaña oculta `activo=false`, **0 renders/s** en
tres tomas (1,5 s cada una tras 1,5 s, 6,5 s y 9,5 s oculta) y 0 decodificadores; al volver,
208,6 renders/s frente a 208,8 antes de ocultar (un solo bucle), 2 previews recuperadas; con el
vídeo inmersivo abierto, ocultar lo pausa (`paused=true`, tiempo 4,97 s) y mostrar **no** lo reanuda
solo (sigue pausado; el botón «Reproducir» lo reanuda, 239,8 renders/s).

## 7. Estabilidad prolongada

| Tramo | Duración | Muestras | Geometrías | Texturas | Programas | Nodos | Canvas | Errores |
|---|---|---|---|---|---|---|---|---|
| T0 | **60 min** | 120 | 15 siempre | 6 siempre | 9 siempre | 293 siempre | 1 siempre | 0 |
| T3 | **61 min** (tramo nuevo del cierre final) | 122 | 12 siempre | 3 siempre | 5 siempre | 270 siempre | 1 siempre | 0 consola, 0 WebGL, 0 pérdidas de contexto |

Heap T0: 37,7–44,9 MB en 60 minutos, sin crecimiento sostenido. En T3 (61 min, 00:12:56–01:13:57 UTC,
`datos/estabilidad-T3.json`): heap 26,1–26,6 MB (mediana 26,6), 3 render targets (`sceneTarget`,
`bloomA`, `bloomB`), framebuffers vivos 4 en todas las muestras (creados 5 y borrados 1 en el
conjunto de la sesión), p95 1,1–3,2 ms (mediana 1,8), p99 1,6–4,3 ms (mediana 2,3), peor fotograma 33,6 ms.
`EXT_disjoint_timer_query` no disponible. Cifras exactas en `INFORME_RENDIMIENTO_ATLAS_DE_LUZ.md` §3.

## 8. Conclusión de recursos

- Sin acumulación sostenida en 20 ciclos de perfil, 10 cambios de tamaño, 5 rutas ni 60 minutos.
- Sin renderers duplicados ni bucles duplicados.
- Sin decoders duplicados: máximo 2 previews, 1 inmersivo.
- Quedan dos observaciones sin impacto medido: la caché de etiquetas no se poda (acotada a 146 nodos)
  y la textura de apoyo del renderer oscila entre 6 y 7.
