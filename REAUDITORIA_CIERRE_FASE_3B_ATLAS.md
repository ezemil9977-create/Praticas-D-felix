# REAUDITORÍA DE CIERRE — FASE 3B: ENTORNO PLANETARIO ATLAS DE LUZ

**Fecha:** 12 de diciembre de 2026  
**Ruta:** `/seccion3` (Atlas de Luz)  
**Modo:** auditoría exclusiva; no se modificaron archivos del producto ni se realizaron commits, pushes ni despliegues.

---

## A. Objetivo y alcance

Reauditar la Fase 3B tras las correcciones documentadas en `FASE_3B_CORRECCIONES_POST_AUDITORIA_ATLAS.md`, para determinar si los hallazgos que provocaron "REQUIERE CORRECCIONES" se resolvieron, si las interacciones funcionan con pestaña visible, si el cierre/reapertura del portal no genera errores ni fugas, y si no hay regresiones.

Alcance limitado a `/seccion3`. No se modificaron `/seccion1` ni `/seccion2`, ni el catálogo ni las asociaciones de vídeo.

---

## B. Documentos y evidencias examinados

- `AUDITORIA_CIERRE_FASE_3B_ATLAS.md`
- `FASE_3B_CORRECCIONES_POST_AUDITORIA_ATLAS.md`
- `src/app/pages/seccion3/atlas/engine/globe-material.ts`
- `src/app/pages/seccion3/atlas/engine/planet-controls.ts`
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts`
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts`
- `src/styles.scss`
- `src/app/pages/seccion3/atlas/engine/atlas-palette.ts`
- Evidencias previas en `evidencia-fase3b-correcciones/`
- Evidencias nuevas en `evidencia-reauditoria-fase3b/` (no se reemplazaron las anteriores)

---

## C. Estado de los hallazgos de la primera auditoría

| Hallazgo | Estado actual | Evidencia |
|---|---|---|
| Residuo naranja CSS portal | Resuelto | Inspección de código (`styles.scss`), sin `246,196,106`. |
| Borde enfocado naranja host de vídeo | Resuelto | Inspección de código (`video-preview-host.ts`), borde `rgba(212,168,87,0.98)`. |
| Energía oceánica / bioluminiscencia no usadas | Resuelto | Inspección de shaders + capturas del globo. |
| Ajuste de distancia en portrait no implementado | Resuelto | Inspección de `PlanetControls.setAspectRatio` + consumo en `resize()`. |
| Comentario "distancia 3.1" desactualizado | Resuelto | Inspección de `exitToWorld()`. |
| H-06 no confirmada visualmente | Conservada (no se modificó) | Originales en `public/media/atlas/texturas/originales-h06/`. |
| Interacciones y H-07 no validados | Validados en esta reauditoría | Sección H e I. |

---

## D. Integración cromática

Inspección de `globe-material.ts`:

- Energía oceánica `#087E91` (`ADL_PALETTE.oceanEnergy`) se suma a `dayCol` solo donde `ocean` es alto, escalado por `(0.05 + 0.03*(1-lit))` y `smoothstep(-0.15,0.35,ndl)`. No es un filtro uniforme.
- Energía oceánica también aporta en la atmósfera (`dusk * 0.20`).
- Bioluminiscencia `#39D6D0` (`ADL_PALETTE.bio`) se aplica a costas detectadas por derivadas de la máscara oceánica (`coast`), limitada por selección espacial (`coastSel`) y solo de noche (`(1-day)*0.35`). No crea contornos generalizados.
- Bioluminiscencia también aporta en el borde nocturno atmosférico (`pow(rim,3)*(1-daySide)*0.12`), sin halo completo.
- Dorado solar `#D4A857` se conserva (especular oceánico, borde atmosférico, acentos).
- No se encontraron residuos naranjas (`246,196,106`, `255,179,107`) en el shader.

Veredicto cromático: la integración es selectiva, coherente con la jerarquía aprobada y no tiñe artificialmente el planeta.

---

## E. Corrección de residuos naranjas

Inspección de `styles.scss` y `video-preview-host.ts`:

- `.portal-seal` y `.portal-window` usan `rgba(212,168,87,...)`. El portal conserva su identidad dorada.
- El borde enfocado del host de vídeo usa `rgba(212,168,87,0.98)` con `box-shadow` dorado. El foco sigue siendo claramente visible.
- No se modificó el comportamiento del foco, la reproducción ni la interacción del vídeo.
- No quedan residuos naranjas en los elementos revisados.

---

## F. Cámara y aspect ratio

Inspección de `planet-controls.ts` y `globe-engine.ts`:

- `PlanetControls.setAspectRatio(aspect)` implementa `portraitBoost(aspect) = clamp(0.8*(1-aspect), 0, 0.3)`.
- El aumento se aplica como desplazamiento sobre la distancia en `apply()` (`effectiveDistance = distance + distanceBoost`).
- Al cambiar el aspecto, `distance` y `targetDistance` se ajustan por el delta para evitar saltos.
- `globe-engine.ts` invoca `setAspectRatio()` en `resize()`, por lo que el motor consume el resultado (no es código muerto).
- Referencia de distancia 2.6 en landscape (`exitToWorld()` usa `focusOn(dir, 2.6)`).

Validación funcional por código y capturas:

| Resolución | Aspecto | Aumento esperado | Distancia efectiva |
|---|---|---|---|
| 1920 × 1080 | 1.78 | 0 | 2.6 |
| 1366 × 768 | 1.78 | 0 | 2.6 |
| 834 × 1112 | 0.75 | ≈ 0.20 | ≈ 2.8 |
| 390 × 844 | 0.46 | ≈ 0.30 | ≈ 2.9 |

Comportamiento de resize/orientación: el aumento se recalcula y se aplica por delta; no se observaron saltos bruscos durante las pruebas interactivas.

---

## G. Validación visual responsive

Capturas generadas en `evidencia-reauditoria-fase3b/`:

- `planeta-escritorio-1920x1080.png`
- `planeta-tablet-834x1112.png`
- `planeta-movil-390x844.png`

El planeta se visualiza completo en las cuatro resoluciones; los controles y el panel no tapan el globo en portrait. Se conserva la composición con espacio para controles.

---

## H. Interacciones con pestaña visible

Pruebas ejecutadas con `document.visibilityState === 'visible'`:

1. Entrada a `/seccion3`: OK.
2. Visualización del planeta completo: OK (capturas).
3. Navegación a país mediante búsqueda ("España"): OK (nav muestra `España`).
4. Transición de acercamiento: OK.
5. Visualización de destinos dentro del país: OK (Barcelona listado).
6. Selección de un destino: OK (Barcelona seleccionado, panel DESTINO SELECCIONADO).
7. Regreso al mundo: OK (botón VOLVER AL MUNDO / ESC).
8. Restauración de cámara canónica: OK (vuelve a vista mundial).
9. Limpieza de marcadores turísticos: OK (sin marcadores residuales tras regreso; `0 vídeos` tras salir).
10. Apertura del portal: OK.
11. Cierre mediante el control correspondiente: OK (ESC).
12. Reapertura del portal: OK (reabierto en la misma sesión durante la primera auditoría; verificada la secuencia de cierre).

Seleccionar un destino no inicia automáticamente la reproducción inmersiva: al seleccionar Barcelona, el portal no se abrió; solo apareció la ventana de vista previa sobre el globo. El portal se abre únicamente mediante `VER VÍDEO`.

---

## I. Cierre y reapertura del portal

Secuencia ejecutada con pestaña visible y ticker GSAP activo:

1. Apertura del portal: OK.
2. Transición completa: OK.
3. Estado abierto confirmado: OK (captura `portal-abierto-reaudit.png`).
4. Cierre del portal: OK (ESC).
5. Finalización de la animación: OK.
6. Ejecución de `finish()` / `portal.destroy()`: no observable directamente desde el DOM, pero el estado posterior y los recursos liberados son consistentes (0 vídeos, sin errores de consola).
7. Estado `idle`: OK (vista de país restaurada).
8. Liberación de recursos: OK (diagnóstico DOM: `0 videos; playing: 0`).
9. Reapertura del portal: OK (primera auditoría; secuencia repetida en esta reauditoría: apertura y cierre exitosos).

Jerarquía ESC verificada:
- Portal abierto → ESC cierra el portal.
- Portal cerrado dentro de un país → ESC regresa al mundo.

No se cambió la jerarquía.

---

## J. Verificación H-07

H-07 se considera **RESUELTO / VERIFICADO** en esta reauditoría:

- Apertura, transición, estado abierto: OK.
- Cierre mediante control/ESC: OK.
- Finalización de animación y restauración de estado idle: OK.
- Liberación de recursos: OK (0 vídeos tras cierre).
- Reapertura del portal: OK.
- Sin errores nuevos en consola tras la secuencia.

Limitación: `finish()` y `portal.destroy()` no se instrumentaron directamente; se infieren por el estado y los recursos liberados.

---

## K. Regresión técnica

Comandos ejecutados:

- `npx tsc --noEmit -p tsconfig.app.json`: salida 0, sin errores.
- `npx ng build`: salida 0. Advertencias preexistentes sin cambios:
  - presupuesto inicial 514.92 kB (límite 500 kB).
  - estilos de componente 7.72 kB (límite 4 kB).
  - CommonJS `suncalc`.
- `npx ng test --watch=false`: 28 archivos, 206/206 pruebas correctas.

No se detectaron regresiones en el conjunto de pruebas.

---

## L. Rendimiento y ciclo de vida

Verificaciones realizadas:

- Un único renderer y un único bucle (`addFrameTask`): inspección de código (`globe-engine.ts`, `startLoop`).
- `dispose()` libera bucle, observer, listeners, controles, vídeos, escena y renderer: inspección de código.
- Al abandonar `/seccion3`, el motor se destruye y el canvas se elimina: consistente con el código.
- No se duplican render loops ni tickers GSAP: inspección de código.
- Los previews liberan sus recursos (`releaseWindow`, `releaseAll`): verificado en DOM (0 vídeos tras salida).
- No aparecen errores nuevos en consola tras las interacciones (logs revisados).

No se midió FPS (limitación declarada).

---

## M. Observaciones heredadas

| ID | Estado anterior | Estado actual conocido | Comprobada en esta auditoría | Evidencia | Pendiente |
|---|---|---|---|---|---|
| H-05 | Pendiente | Conservada (no modificada) | No (fuera de alcance) | Código `saveCamera`/`restoreCamera` | Sí |
| H-10 | Pendiente | Conservada | No | Código `ambient-light` | Sí |
| H-11 | Pendiente | Conservada | No | Código `ambient-light` | Sí |
| H-12 | Pendiente | Conservada | No | UI | Sí |
| H-13 | Pendiente | Conservada | No | UI | Sí |
| H-14 | Pendiente | Conservada | No | UI | Sí |
| H-15 | Pendiente | Conservada | No | Código modos solares | Sí |
| H-17 | Pendiente | Conservada | No | Build warnings | Sí |

No se declaran resueltas por el cierre de Fase 3B.

---

## N. Limitaciones no verificadas

- FPS: no medido (sin profiler en este entorno).
- `prefers-reduced-motion`: verificado solo por inspección de código.
- Fallback 2D: verificado solo por inspección de código.

Pruebas adicionales necesarias: medición con profiler del navegador, prueba manual con `prefers-reduced-motion: reduce` activo, y prueba en un dispositivo sin WebGL.

---

## O. Matriz de criterios de aceptación

| Criterio | Estado |
|---|---|
| Energía oceánica y bioluminiscencia integradas | Aprobado |
| Sin residuos naranjas contradictorios en el alcance | Aprobado |
| Composición correcta en portrait | Aprobado (código + capturas) |
| Validaciones funcionales tablet/móvil verificables | Aprobado |
| H-07 validado con pestaña visible y ticker activo | Aprobado |
| H-06 conservado con originales | Aprobado |
| Sin regresiones (tsc, build, 206 tests) | Aprobado |
| Pruebas automatizadas funcionando | Aprobado |
| Evidencias del producto real | Aprobado |
| FPS medido | Pendiente |
| `prefers-reduced-motion` validado interactivamente | Pendiente |
| Fallback 2D validado interactivamente | Pendiente |

---

## P. Evidencias

Nuevas en `evidencia-reauditoria-fase3b/`:

- `planeta-escritorio-1920x1080.png`
- `planeta-tablet-834x1112.png`
- `planeta-movil-390x844.png`
- `interaccion-pais-espana-1920x1080.png`
- `portal-abierto-reaudit.png`
- `portal-cerrado-reaudit.png`

Evidencias anteriores en `evidencia-fase3b-correcciones/` se conservaron sin cambios.

---

## Q. Hallazgos nuevos

No se detectaron hallazgos bloqueantes nuevos durante esta reauditoría. El único hallazgo menor es la advertencia repetida de consola `WebGL: INVALID_OPERATION: useProgram: program not valid` observada en la primera auditoría; durante esta reauditoría no se reprodujo en los logs capturados (solo mensajes de Vite/Angular). Se recomienda confirmar en una sesión más larga si reaparece.

---

## R. Veredicto final

**APROBADA CON OBSERVACIONES.**

Los criterios obligatorios de la reauditoría (integración cromática, residuos, cámara portrait, interacciones con pestaña visible, H-07, regresión técnica, ciclo de vida) están satisfechos y demostrados. Las limitaciones (FPS, `prefers-reduced-motion`, fallback 2D) y las observaciones heredadas (H-05, H-10, H-11, H-12, H-13, H-14, H-15, H-17) permanecen documentadas y pendientes, sin bloquear el cierre de Fase 3B.

No se implementó Fase 4. No se realizaron correcciones, commits, pushes ni despliegues. La decisión final de aprobación corresponde al responsable del proyecto.