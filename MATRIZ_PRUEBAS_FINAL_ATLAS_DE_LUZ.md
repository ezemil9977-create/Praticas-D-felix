# Matriz de pruebas final — Atlas de Luz

Fecha: 15 de diciembre de 2026. Cada fila indica procedimiento, resultado esperado, resultado obtenido,
evidencia y estado. Estados posibles: APROBADO, FALLIDO, BLOQUEADO, NO EJECUTADO.
Ninguna prueba se marca APROBADA sin ejecutarse.

Entorno: Windows, Chrome real (no SwiftShader) con `--use-angle=d3d11 --ignore-gpu-blocklist`,
`ng serve` en `http://localhost:58816/seccion3`. Scripts en `evidencia-final-atlas/scripts/`.

---

## 1. Compilación y pruebas automáticas

| ID | Prueba | Procedimiento | Esperado | Obtenido | Evidencia | Estado |
|---|---|---|---|---|---|---|
| T-01 | Build de producción | `npx ng build` | Sin errores; solo los 3 avisos preexistentes | Exit 0; 3 avisos: bundle 520,08 kB > 500 kB, `atlas-globe` SCSS 7,76 kB > 4 kB, `suncalc` no ESM | Salida de consola | APROBADO |
| T-02 | Pruebas unitarias e integración | `npx ng test --watch=false` | Todas | **214/214 en 28 archivos** (3 pruebas nuevas de la hoja en `planet-controls.spec.ts`) | Salida de consola | APROBADO |
| T-03 | Prueba actualizada de pestañas | Incluida en T-02 | 4 pestañas `.decktab` | 4 (se actualizó el valor 3 → 4) | `atlas-globe.spec.ts` | APROBADO |
| T-04 | Rutas y carga diferida | Navegación a `/seccion3` y `/seccion1` repetida | Chunk `globe-engine` se carga una vez por montaje | 5 salidas y regresos sin errores | `datos/ciclos-vida.json` | APROBADO |
| T-05 | Errores nuevos de compilación | Comparar avisos con el estado inicial | Ninguno nuevo | Ninguno nuevo | Consola | APROBADO |

## 2. Visuales (capturas revisadas una a una)

| ID | Prueba | Captura | Qué se vio | Estado |
|---|---|---|---|---|
| V-01 | Mundo en 1920×1080 | `final-1920x1080.png` | Disco completo, 43 etiquetas, panel a la izquierda, sin recorte | APROBADO |
| V-02 | Mundo en 1366×768 | `final-1366x768.png` | Disco completo, 33 etiquetas; el panel llega al limbo izquierdo con 44 px de solape | APROBADO con observación (V-02b) |
| V-03 | Mundo en 1024×768 | `final-1024x768.png` | Disco completo, 28 etiquetas | APROBADO |
| V-04 | Tablet vertical cerrado | `tablet-vertical-inicial.png` | Disco completo, 35 etiquetas, barra abajo en horizontal, sin hoja | APROBADO |
| V-05 | Tablet vertical con hoja | `tablet-vertical-hoja-abierta.png` | Hoja inferior con asa y cierre, barra debajo, etiquetas repartidas arriba | APROBADO con R-01 (cubre el 40,5 % del disco) |
| V-06 | Tablet vertical hoja cerrada | `tablet-vertical-hoja-cerrada.png` | Sin hoja; el disco vuelve a verse entero | APROBADO |
| V-07 | Móvil 390×844 | `final-390x844.png` | Disco al ancho, 14 etiquetas, barra de 4 pestañas | APROBADO |
| V-08 | Móvil pestaña Capas | `movil-capas.png` | Panel con 3 interruptores y su estado en texto | APROBADO |
| V-09 | Portal abierto | `nav-3-portal.png` | Anillos, sello, rayos, partículas y ventana con el vídeo real | APROBADO |
| V-10 | Vídeo inmersivo | `nav-4-inmersivo.png` | Vídeo a pantalla con controles y título del destino | APROBADO |
| V-11 | Movimiento reducido | `reduced-motion.png`, `reduced-motion-video.png` | Sin animación de portal; vídeo reproduciendo | APROBADO |
| V-12 | Alternativa 2D | `fallback-2d.png` | Lista por regiones, 50 destinos, sin etiquetas del globo encima | APROBADO |
| V-13 | Recuperación 2D | `fallback-recuperado.png` | Globo de vuelta, 14 etiquetas | APROBADO |
| V-14 | Regreso al mundo | `nav-5-regreso-mundo.png` | Migas «Mundo», cámara canónica | APROBADO |

**V-02b:** en 1366×768 el panel abierto (`right=466`) se superpone 44 px al limbo izquierdo del disco
(izquierda del disco 422). El globo sigue completo y las etiquetas se apartan; se acepta.

## 3. Funcionales

| ID | Flujo | Resultado obtenido | Evidencia | Estado |
|---|---|---|---|---|
| F-A | Mundo → País → Destino → Portal → Vídeo → ESC → País → ESC → Mundo | Búsqueda «Sídney» → país (`navLevel=country`) → portal (`opening`) → inmersivo (`immersive`/`playing`, HLS) → primer ESC deja `country` a d=2,1001 → segundo ESC deja `world` a d=4,6748 (encaje del viewport) con 1 canvas y 25 objetos | `verificacion-final.json` → `navegacion` | APROBADO |
| F-B | Mundo → País → Mundo | 10 combinaciones de tamaño: entrar a Australia y volver | `ciclos-vida.json` → `resizes` | APROBADO |
| F-C | Portal → cerrar → reabrir → cerrar | Dos aperturas seguidas de Sídney: `immersive/playing` con 1 vídeo; tras cerrar, `idle`, portal retirado, 2 previews recuperados | `ciclos-vida.json` → `portal.ciclos` | APROBADO |
| F-D | Preview → inmersivo → salir → preview | 2 previews reproduciendo antes; **0** durante la inmersión; **2** reproduciendo al salir | `ciclos-vida.json` → `portal.previewsAntes/Despues` | APROBADO |
| F-E | T0 → T1 → T2 → T3 → T0 | 20 ciclos: T0 (geo 15, tex 6, prog 9, obj 26) y T3 (12, 4, 5, 24), delta 0 entre ciclos impares; nodos 293, canvas 1 | `ciclos-vida.json` → `ciclosPerfil` | APROBADO |
| F-F | Resize → orientación → navegación → regreso | 10 tamaños: entra a Australia (`country`) y vuelve al mundo con d = 2,892 / 3,506 / 3,471 / 4,675 según aspecto; 1 canvas | `ciclos-vida.json` → `resizes` | APROBADO |
| F-G | Pestaña visible → oculta → visible (evento real) | **Probado con dos pestañas reales** (`Target.activateTarget`): eventos `hidden`/`visible` reales; oculta 5 s y 10 s con `activo=false`, **0 renders/s** y 0 decodificadores; al volver, 208,6 renders/s (antes 208,8) → un solo bucle; 2 previews recuperadas. Detalle en §7 | `datos/visibilidad-real.json` | APROBADO |
| F-H | WebGL → pérdida de contexto → alternativa 2D → recuperación | Lista con 50 destinos; `restoreContext` devuelve el motor | `verificacion-final.json` → `fallback2d` | APROBADO |
| F-I | Teclado → navegación → selección → cierre | 13 paradas de foco, todas con contorno visible; Enter abre el panel; Escape cierra | `verificacion-final.json` → `teclado` | APROBADO |
| F-J | Tablet vertical → hoja → pestaña → cerrar | Abre con Tiempo, cambia a Mapa, cierra con X, con Escape y con arrastre de 240 px; con 40 px sigue abierta | `verificacion-final.json` → `tablet` | APROBADO |

## 4. Portal y multimedia

| ID | Prueba | Obtenido | Estado |
|---|---|---|---|
| M-01 | Portal con identidad | `rig`, núcleo, apertura, sello, rayos, 26 partículas | APROBADO |
| M-02 | Cierre por botón y por Escape | Botón «Volver al globo» y Escape dejan `idle` y sin portal | APROBADO |
| M-03 | Máscara circular persistente | Vídeo con `clip-path` durante toda la reproducción | APROBADO |
| M-04 | Máximo 2 previews | `videoDiagnostics()` nunca supera 2 | APROBADO |
| M-05 | Inmersivo libera previews | 1 `<video>` en el DOM durante la inmersión | APROBADO |
| M-06 | 50 IDs, 50 asociaciones | 50/50/50, sin duplicados | APROBADO |
| M-07 | 150 archivos | 150/150 presentes | APROBADO |
| M-08 | Reproducción real | HLS `index.m3u8`, `readyState 4`, `playing` | APROBADO |
| M-09 | Derechos | Autor, fuente y licencia desconocidos en los 50 | BLOQUEADO (externo) |

## 5. Estabilidad y recursos

Resultados en `INFORME_RENDIMIENTO_ATLAS_DE_LUZ.md` y `AUDITORIA_RECURSOS_Y_MEMORIA_ATLAS.md`.

| ID | Prueba | Duración | Estado |
|---|---|---|---|
| S-01 | Tramo continuo T0 | 60 min | APROBADO: 120 muestras, 0 errores, geo 15 / tex 6 / prog 9 / nodos 293 / canvas 1 constantes |
| S-02 | Tramo continuo T3 | **61 min** (tramo nuevo, repetido tras los cambios de código) | APROBADO: métricas finales en `INFORME_RENDIMIENTO_ATLAS_DE_LUZ.md` §3 y en §7 de esta matriz |
| S-03 | 20 ciclos de perfil | ≈ 1 min | APROBADO |
| S-04 | 10 cambios de tamaño con navegación | ≈ 1,5 min | APROBADO |
| S-05 | Visibilidad de pestaña ×4 | — | BLOQUEADO (protocolo sin emulación de visibilidad); mecanismo probado con `setActive` |
| S-06 | 5 salidas y regresos de ruta | ≈ 1 min | APROBADO |

## 6. Regresión

| ID | Prueba | Obtenido | Estado |
|---|---|---|---|
| R-01 | `/seccion1` sigue funcionando | Navegación y carga sin errores; su enjambre no se toca | APROBADO |
| R-02 | `/seccion2` sigue funcionando | No modificada; build correcto | APROBADO |
| R-03 | Ruta directa a `/seccion3` | Carga y construye la sección sin scroll previo | APROBADO |
| R-04 | Recarga de página | Motor monta de nuevo; 1 canvas | APROBADO |
| R-05 | Errores de consola del recorrido | 0 en toda la verificación | APROBADO |
| R-06 | Servicios compartidos | `VisibilityService`, `SwarmService` con tokens; sin duplicar responsabilidades | APROBADO (código) |

## 7. Pruebas del cierre de pendientes (16 dic 2026)

Todos los scripts están en `evidencia-final-atlas/scripts/` y sus datos en `datos/`.

| ID | Prueba | Procedimiento | Obtenido | Evidencia | Estado |
|---|---|---|---|---|---|
| C-01 | Hoja inferior: reencuadre adaptativo | Tablet 900×1200: abrir Tiempo, cambiar a Lugares y volver, girar a 1200×900 y volver, arrastrar 40 y 260 px; móvil 390×844: Capas y cerrar | Tablet abierta: franja 450, d 7,1997, R 265,44, borde del disco 706,5 < hoja 718,5, **solape 0 %**, 0 etiquetas debajo; Lugares solape 0 %; transición en ~0,5 s sin salto; al plegar Δy 0,00 / ΔR −0,01 / Δd 0,0001 con ventana desactivada; móvil solape 0 % y restauración exacta | `datos/hoja-inferior.json`, `capturas/hoja-*.png` | APROBADO |
| C-02 | Hoja: pruebas unitarias | `ng test` | `fitDistanceForViewport` coincide con `fitDistanceForAspect` sin franja; con franja aleja, activa `camera.view` y restaura al quitar; conserva el zoom del usuario | `planet-controls.spec.ts` | APROBADO |
| C-03 | Estabilidad T3 60 min | `estabilidad-larga.mjs T3 61` (2 núcleos → T3, 1920×1080) | 61 min, 0 errores de consola, 0 errores WebGL, sin pérdida de contexto, recursos y framebuffers constantes | `datos/estabilidad-T3.json` | APROBADO |
| C-04 | Reevaluación de calidad en caliente | 1920×1080, 8 núcleos, dentro de Australia con destino 40: resize al mismo nivel, a T1, cooldown + T2, T3, orientación 1080×520, núcleos 8→2→8 | T0→T1 en 644 ms; T1→T2 56,2 s (retenido por cooldown y aplicado solo al cumplirse); T2→T3 58,9 s; orientación → T1 59,0 s; núcleos 2 → T3 59,0 s; núcleos 8 → T1 59,0 s. Cada cambio: 1 reconstrucción, `tier` del anfitrión actualizado, nav `country/Australia/destino 40` intacta, yaw/pitch idénticos; resize dentro del mismo nivel: 0 reconstrucciones y cámara intacta; 1 canvas | `datos/calidad-caliente.json` | APROBADO |
| C-05 | `visibilitychange` real | Dos pestañas reales; segunda pestaña activa; ocultar 5 s y 10 s; volver; vídeo inmersivo: ocultar y mostrar | Eventos reales `hidden`/`visible`; oculta: `activo=false`, 0 renders/s, 0 decodificadores; visible: 208,6 renders/s (sin duplicar bucle), 2 previews reproduciendo; inmersivo: ocultar lo pausa (`paused=true`), mostrar **no** lo reanuda solo, el botón «Reproducir» sí (239,8 renders/s) | `datos/visibilidad-real.json` | APROBADO |
| C-06 | Árbol de accesibilidad real (Chromium AX) | `accesibilidad-ax.mjs`: AX por nodo en escritorio y móvil + Tab ×38 | Roles y nombres correctos en globo, pestañas, interruptores, hoja, modos, búsqueda, país, diálogo y controles de vídeo; `expanded/pressed/checked` correctos; **corregido** nombre del `<video>` inmersivo; 2D: 7 regiones / 50 destinos / 50 vídeos | `datos/accesibilidad-ax.json` | APROBADO (árbol AX) |
| C-07 | Lector de pantalla con voz | Narrador de Windows | No ejecutado: Narrador no tiene modo headless y su voz no se puede capturar sin escritorio/altavoces | `MATRIZ_ACCESIBILIDAD_ATLAS_DE_LUZ.md` §6.3 | PENDIENTE DE VALIDACIÓN |
| C-08 | Zoom 200 % escritorio | 960×540 y 683×384 CSS con DPR 2 | Sin desborde horizontal; 0 controles inalcanzables en `/seccion3`; 0 solapes en reposo; navegación Lugares→Sídney→país→inmersivo operable; diálogo y 4 controles dentro; en 683×384 la página gana scroll vertical | `datos/zoom-200.json`, `capturas/zoom-escritorio-*` | APROBADO |
| C-09 | Zoom 200 % móvil | 195×422 CSS con DPR 2 | Sin desborde horizontal; 0 controles inalcanzables en `/seccion3`; 0 solapes en reposo; 4 pestañas en dos filas; hoja y búsqueda operables; los 3 `.page-dots` de la shell global sobresalen a la derecha (fuera de alcance) | `datos/zoom-200.json`, `capturas/zoom-movil-*` | APROBADO con observación de shell |
| C-10 | Regresión completa | `verificacion-final.mjs` | 6 resoluciones con encuadre 96 %; tablet/móvil/teclado/reduced-motion/fallback/navegación iguales; 0 errores de consola | `datos/verificacion-final.json`, `datos/run-verificacion.log` | APROBADO |
| C-11 | Multimedia sin cambios | `verificar-videos.mjs` (no se tocó el manifiesto) | 50/50 asociaciones, 150/150 archivos | `MATRIZ_MULTIMEDIA_Y_DERECHOS_ATLAS_DE_LUZ.md` | APROBADO (técnico) |
| C-12 | Audio en Descargas | Inventario de solo lectura | 48 audios (40 wav, 3 mp3, 2 flac, 2 m4a, 1 aiff), 34 carpetas, 909 MB; sin correspondencia ni licencia → no se integra | `datos/audios-descargas-inventario.txt` | BLOQUEADO POR TERCEROS |
