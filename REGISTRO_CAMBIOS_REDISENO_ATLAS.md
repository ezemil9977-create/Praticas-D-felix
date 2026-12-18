# Registro de cambios del rediseño de Atlas de Luz

Fecha: 16 de diciembre de 2026. Sin commit, sin push, sin despliegue.

## Archivos de código modificados

| Archivo | Cambio | MD5 final |
|---|---|---|
| `src/app/pages/seccion3/atlas/atlas-globe.ts` | Nueva plantilla y estilos mínimos; barra superior, bloque de herramientas, pila contextual, panel único, TIEMPO sin presets solares, LUGARES, MAPA, CAPAS; señales de fecha, zona horaria y posición solar; animaciones GSAP breves; `role="status"` en el indicador vivo/simulado. | `e660c6fcfc1dedd021e4da86880b1c20` |
| `src/app/pages/seccion3/atlas/modes/time-controller.ts` | Se retiraron los modos de luz (`mode`, `setMode`, `LightMode`); queda el reloj único `simTime`, En vivo y Simulado. | `77ee5e8126e48a87d2100fa3d98c1fb2` |
| `src/app/pages/seccion3/atlas/bridge/atlas-bridge.service.ts` | Se retiraron `setMode` y `currentMode` (sin uso tras quitar los modos solares). Resto del contrato igual. | `17c50e469cbaf5c7bda28d642d306769` |
| `src/app/pages/seccion3/atlas/core/destino.ts` | Se retiró el tipo `LightMode`. `LightPhase` y `Destino` sin cambios. | `e601068a99b2ceddb485bac4cb5e255f` |
| `src/app/pages/seccion3/atlas/atlas-globe.spec.ts` | Pruebas actualizadas (pestaña Capas, sin `.mode`, sin textos solares) y 3 pruebas nuevas (Simulado/Ahora, panel plegado conserva barra/migas/tarjeta, posición solar y zona horaria informativas). | `69019235b67aa7773ac349bd8be039aa` |
| `src/app/pages/seccion3/atlas/modes/time-controller.spec.ts` | Prueba de modos sustituida por congelar instante y volver a En vivo con `goLive()`. | `43ca91eb570632ae2d83269921a6fa90` |
| `src/app/pages/seccion3/seccion3.ts` | La sección solo pausa/reanuda el enjambre y monta el atlas; sin título ni ScrollTrigger. | `9733bec1cef092e7ad415cc0577a53e5` |
| `src/app/pages/seccion3/seccion3.html` | Eliminado el título/subtítulo sueltos; solo `<app-atlas-globe>`. | `051fc728302f73c2d0f7dadc98a38e7a` |
| `src/app/pages/seccion3/seccion3.scss` | Sección a alto completo bajo la barra global; scroll vertical en pantallas bajas/zoom. | `5e32fd44e190fdde831ea3b1bd19c397` |
| `src/styles.scss` | Bloque de estilos de Atlas sustituido por el nuevo sistema (barra, panel, tiempo, lugares, mapa, capas, hoja inferior, alternativa 2D). Estilos de inmersión, portal y luz ambiental conservados. Shell global sin cambios. | `26007885b6a1816a9138324988ec3e17` |

`seccion1.ts` (`12adba2213abcb57030e8e6135ef5650`) y `seccion2.ts`
(`e2e0a189ad6477dfc46483fdec73ef7d`): MD5 iguales al cierre anterior.

## Archivos no modificados (verificado)

`atlas/engine/*`, `atlas/core/*` salvo `destino.ts`, `atlas/data/*`, `atlas/clips/*`,
`atlas/immersive/*`, `core/navbar/*`, `app.component.html`, `public/media/atlas/*`.
Catálogo: 50 destinos. Asociaciones: IDs 1–50 únicos. `public/media/atlas/videos`: 423 archivos. Audios: 0.

## Documentos creados

- `FASE_0_AUDITORIA_INTERFAZ_ATLAS.md`
- `FASE_1_ARQUITECTURA_INFORMACION_ATLAS.md`
- `FASE_2_SISTEMA_VISUAL_ATLAS.md`
- `FASE_3_A_9_IMPLEMENTACION_REDISENO_ATLAS.md`
- `FASE_10_AUDITORIA_FINAL_REDISENO_ATLAS.md`
- `FASE_11_AUDITORIA_FINAL_INTERFAZ_ATLAS.md`
- `REGISTRO_CAMBIOS_REDISENO_ATLAS.md` (este archivo)

## Evidencia y scripts nuevos

- `evidencia-rediseno-atlas/scripts/capturas-rediseno.mjs`
- `evidencia-rediseno-atlas/scripts/accesibilidad-regresion-rediseno.mjs`
- `evidencia-rediseno-atlas/datos/{build-fase3,test-fase3,build-final-rediseno,test-final-rediseno}.log`
- `evidencia-rediseno-atlas/datos/capturas-rediseno.json`
- `evidencia-rediseno-atlas/datos/accesibilidad-regresion-rediseno.json`
- `evidencia-rediseno-atlas/capturas/` (20 PNG)

## Resultados por fase

| Fase | Prueba | Resultado |
|---|---|---|
| 3–9 | `ng build` | exit 0; avisos: bundle 525,58 kB y `suncalc` no ESM (sin aviso de estilos de componente) |
| 3–9 | `ng test --watch=false` | exit 0; 28 archivos, 217/217 |
| 8–9 | Chrome real: capturas, layout, AX, teclado, regresión, 2D sin WebGL, reduced motion, zoom 200 % | Pasó; ver `FASE_10_AUDITORIA_FINAL_REDISENO_ATLAS.md` |

## Git al cerrar

Rama `main`, HEAD `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`. 17 `M` preexistentes y 121 entradas
sin seguimiento (113 previas + 7 documentos nuevos + la carpeta de evidencia). Staging vacío.
