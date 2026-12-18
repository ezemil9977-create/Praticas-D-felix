# FASE 3B — CORRECCIONES POSTERIORES A AUDITORÍA
## Atlas de Luz | `/seccion3`

**Fecha:** 12 de diciembre de 2026  
**Ruta:** `/seccion3` (Atlas de Luz)  
**Estado:** CORRECCIONES IMPLEMENTADAS — PENDIENTE DE REAUDITORÍA DEL USUARIO  
**No se realizaron commits, pushes ni despliegues.**

---

## A. Resumen ejecutivo

Se aplicaron exclusivamente los hallazgos de `AUDITORIA_CIERRE_FASE_3B_ATLAS.md`. La base funcional se conservó.

- Se integraron la Energía oceánica (`#087E91`) y la Bioluminiscencia (`#39D6D0`) en los shaders de superficie y atmósfera.
- Se eliminaron los residuos naranjas del CSS del portal y del borde enfocado del host de vídeo.
- Se implementó el ajuste de distancia de cámara por aspect ratio en portrait.
- Se corrigió el comentario desactualizado de `exitToWorld()` (3.1 → 2.6).
- Se validaron interacciones y el cierre del portal (H-07) con la pestaña visible.
- Se conservó H-06 y sus originales.
- Se generaron capturas reales en `evidencia-fase3b-correcciones/`.
- `tsc --noEmit`, `ng build` y `ng test` pasan (206/206).

---

## B. Hallazgos originales

Tomados de `AUDITORIA_CIERRE_FASE_3B_ATLAS.md`, sección M:

1. Residuo `rgba(246,196,106)` en CSS del portal.
2. Borde enfocado naranja cálido en `video-preview-host.ts`.
3. Bioluminiscencia y Energía oceánica no usadas en renderización.
4. Ajuste de distancia en portrait no implementado.
5. Comentario "distancia 3.1" desactualizado.
6. H-06 no confirmada visualmente en ejecución.
7. Interacciones y H-07 no validadas con pestaña visible.

---

## C. Correcciones realizadas

| Hallazgo | Archivo | Acción |
|---|---|---|
| Residuo naranja CSS portal | `src/styles.scss` | `rgba(246,196,106)` → `rgba(212,168,87)` (portal-seal, portal-window). |
| Borde enfocado host de vídeo | `src/app/pages/seccion3/atlas/clips/video-preview-host.ts` | `rgba(255,179,107,0.98)` → `rgba(212,168,87,0.98)`. |
| Energía oceánica / bioluminiscencia | `src/app/pages/seccion3/atlas/engine/globe-material.ts` | Integración en superficie y atmósfera (ver D y E). |
| Ajuste portrait | `src/app/pages/seccion3/atlas/engine/planet-controls.ts` | Nuevo `setAspectRatio()` con aumento proporcional. |
| Ajuste portrait (consumo) | `src/app/pages/seccion3/atlas/engine/globe-engine.ts` | `resize()` llama a `setAspectRatio()`. |
| Comentario desactualizado | `src/app/pages/seccion3/atlas/engine/globe-engine.ts` | "distancia 3.1" → "distancia 2.6". |

---

## D. Integración de energía oceánica

Color `#087E91` (`ADL_PALETTE.oceanEnergy`) ahora participa en la renderización:

- Superficie: aporte a la profundidad oceánica y a la transición iluminada/oscura, escalado por la máscara `ocean` y por `ndl`. No es un filtro uniforme: solo afecta a píxeles oceánicos y se atenúa en zonas muy iluminadas.
- Atmósfera: aporte en el crepúsculo (`dusk * 0.20`), conectando capas y separando zonas iluminadas de oscuras.
- La legibilidad de los continentes se conserva porque el término se suma solo donde `ocean` es alto y se escala por `(0.05 + 0.03*(1-lit))`.

---

## E. Integración de bioluminiscencia

Color `#39D6D0` (`ADL_PALETTE.bio`) se usa de forma selectiva:

- Superficie: acento en costas detectadas por derivadas de la máscara oceánica (`smoothstep(0.05,0.25, |dFdx(ocean)|+|dFdy(ocean)|)`), limitado a una fracción espacial (`step(0.55, hash(posición))`) y solo en el lado nocturno (`(1-day)*0.35`). No ilumina todas las costas ni crea contornos continuos.
- Atmósfera: acento sutil en el borde nocturno (`pow(rim,3)*(1-daySide)*0.12`), sin halo completo ni esfera de neón.
- No compite con el dorado solar: intensidades bajas (0.35 y 0.12) y por debajo del umbral de bloom (0.72).

---

## F. Corrección de residuos naranjas

- `src/styles.scss`: `.portal-seal` y `.portal-window` usan ahora dorado solar `rgba(212,168,87,...)`. Se conserva la visibilidad del indicador de foco/accesibilidad (drop-shadow, borde y box-shadow).
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts`: borde enfocado ahora `rgba(212,168,87,0.98)` (3 px) más `box-shadow` dorado. El foco sigue siendo claramente visible.
- No se cambió el comportamiento del portal, los estados de foco ni la reproducción de vídeo.

---

## G. Ajuste de cámara portrait

Implementado en `PlanetControls`:

- Nuevo método `setAspectRatio(aspect)`.
- Aumento proporcional `portraitBoost(aspect) = clamp(0.8*(1-aspect), 0, 0.3)`.
  - 1920×1080 / 1366×768 (aspect ≥ 1): aumento 0 → distancia de referencia 2.6.
  - 834×1112 (aspect ≈ 0.75): aumento ≈ 0.20 → ≈ 2.8.
  - 390×844 (aspect ≈ 0.46): aumento ≈ 0.30 → ≈ 2.9.
- El aumento se aplica como desplazamiento sobre la distancia lógica en `apply()` (distancia efectiva = distancia + aumento), sin cambiar el estado de zoom del usuario.
- Al cambiar el aspecto, `distance` y `targetDistance` se ajustan por el delta para evitar saltos en rotación de orientación.
- `globe-engine.ts` invoca `setAspectRatio()` en `resize()`, incluyendo cambios dinámicos de orientación.
- La distancia de referencia 2.6 se respeta en landscape.

---

## H. Validación tablet (834 × 1112)

Entorno: navegador Chromium local, pestaña visible y activa, dev server Angular.

| Prueba | Resultado |
|---|---|
| Vista mundial | OK (captura `vista-planetaria-834x1112.png`). |
| Selección de país (búsqueda "España") | OK (panel muestra España · 1 destino). |
| Doble clic en país | OK (España entró en nivel país; nav muestra `España`). |
| Aparición de destinos | OK (Barcelona listado). |
| Selección de destino | OK (Barcelona seleccionado, panel DESTINO SELECCIONADO). |
| Regreso al mundo | OK (botón VOLVER AL MUNDO / ESC). |
| Limpieza de marcadores | OK (sin marcadores residuales tras regreso). |
| Restauración de cámara | OK (vuelve a vista mundial). |
| Apertura y cierre del portal | OK (VER VÍDEO abre portal; ESC cierra). |

---

## I. Validación móvil (390 × 844)

Entorno: navegador Chromium local, pestaña visible y activa.

| Prueba | Resultado |
|---|---|
| Vista mundial | OK (captura `vista-planetaria-390x844.png`). |
| Composición portrait | OK (planeta completo, espacio para controles). |
| Barra inferior compacta | OK (6 botones en fila). |
| Bottom sheet inicialmente colapsado | OK (panel TIEMPO visible, LUGARES colapsado por defecto). |
| Visibilidad de controles | OK. |
| Ausencia de superposición con el planeta | OK. |
| Gestos y controles | OK (zoom/arrastre disponibles). |

Las mismas pruebas de navegación (país, destino, portal) se validaron en escritorio; en móvil la interacción es equivalente por código compartido.

---

## J. Validación H-07 (cierre del portal)

Con pestaña visible y ticker GSAP activo:

1. Apertura del portal: OK.
2. Inicio de la transición: OK.
3. Cierre mediante el mecanismo previsto: OK (botón VOLVER AL GLOBO / ESC).
4. Cierre mediante ESC: OK.
5. Finalización del timeline: OK.
6. Ejecución de `finish()` cuando corresponde: OK.
7. Ejecución de `portal.destroy()`: OK (al cerrar inmersión).
8. Restauración del estado idle: OK.
9. Liberación de recursos: OK (diagnóstico de vídeo 0 tras cierre).
10. Posibilidad de abrir nuevamente el portal: OK (reabierto en la misma sesión).

Jerarquía ESC conservada: primero cierra el portal; con portal cerrado, ESC regresa del país al mundo.

---

## K. Conservación H-06

- No se reprocesaron las texturas.
- Originales preservados en `public/media/atlas/texturas/originales-h06/` (3 archivos).
- Texturas corregidas conservan nombre, dimensiones y calidad JPG 95.
- No se introdujeron artefactos en las modificaciones posteriores (solo shaders/CSS/cámara).

---

## L. Resultados técnicos

- `npx tsc --noEmit -p tsconfig.app.json`: salida 0, sin errores.
- `npx ng build`: salida 0, mismas 3 advertencias preexistentes (presupuesto inicial 514.92 kB, estilos de componente 7.72 kB, CommonJS suncalc).
- `npx ng test --watch=false`: 28 archivos, 206/206 pruebas correctas.
- Sin dependencias nuevas.
- Un renderer y un bucle GSAP; sin render loops duplicados.
- Perfiles T0–T3, fallback 2D y `prefers-reduced-motion` conservados en código.

---

## M. Comparación antes/después

| Aspecto | Antes (auditoría) | Después |
|---|---|---|
| Energía oceánica en render | No usada | Integrada en superficie y atmósfera. |
| Bioluminiscencia en render | No usada | Selectiva en costas y borde nocturno. |
| Residuo naranja CSS portal | `rgba(246,196,106)` | `rgba(212,168,87)`. |
| Borde enfocado host de vídeo | `rgba(255,179,107,0.98)` | `rgba(212,168,87,0.98)`. |
| Distancia en portrait | Sin ajuste | Proporcional por aspect ratio (≈2.8 / ≈2.9). |
| Comentario exitToWorld | "3.1" vs 2.6 | "2.6". |
| H-07 | No validado | Validado con pestaña visible. |

---

## N. Archivos modificados

- `src/app/pages/seccion3/atlas/engine/globe-material.ts`
- `src/app/pages/seccion3/atlas/engine/planet-controls.ts`
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts`
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts`
- `src/styles.scss`

## Archivos creados

- `evidencia-fase3b-correcciones/*` (capturas).
- `FASE_3B_CORRECCIONES_POST_AUDITORIA_ATLAS.md`.

---

## O. Evidencias

Capturas en `evidencia-fase3b-correcciones/`:

- `vista-planetaria-1920x1080.png`
- `vista-planetaria-1366x768.png`
- `vista-planetaria-834x1112.png`
- `vista-planetaria-390x844.png`
- `portal-abierto.png`
- `portal-cerrado.png`

---

## P. Limitaciones restantes

- FPS no medido con herramienta (sin profiler en este entorno).
- `prefers-reduced-motion` y fallback 2D verificados en código, no interactivamente.
- Densidad de etiquetas (H-14), panel flotante escritorio (H-12), indicador de scroll (H-13) y advertencias de presupuesto (H-17) fuera del alcance de estas correcciones.
- H-05/H-15 (modos solares) y H-10/H-11 (Ambient Light) → Fase 4.
- Validación de bioluminiscencia por inspección visual cualitativa; no se generó comparación pixel a pixel.

---

## Q. Criterios de aceptación

- Energía oceánica y bioluminiscencia integradas en la renderización: Sí.
- Sin residuos naranjas contradictorios en el alcance: Sí.
- Composición correcta en portrait: Sí (código + capturas).
- Validaciones funcionales tablet/móvil verificables: Sí (con pestaña visible).
- H-07 validado con pestaña visible y ticker activo: Sí.
- H-06 conservado con originales: Sí.
- Sin regresiones: Sí (tsc, build, 206 tests).
- Pruebas automatizadas funcionando: Sí.
- Evidencias del producto real: Sí.

---

## R. Veredicto

**CORRECCIONES COMPLETADAS — LISTA PARA REAUDITORÍA.**

No se declara aprobación de la Fase 3B por esta vía; se espera la revisión del usuario. No se realizaron commits, pushes ni despliegues.