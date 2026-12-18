# AUDITORÍA DE CIERRE — FASE 3B
## Atlas de Luz | Validación visual, técnica y funcional

**Fecha:** 12 de diciembre de 2026  
**Ruta auditada:** `/seccion3` (Atlas de Luz)  
**Modo:** inspección, comprobación técnica y documentación. No se modificó ningún archivo del producto durante esta auditoría.  
**Archivos creados por la auditoría:** `AUDITORIA_CIERRE_FASE_3B_ATLAS.md`.  
**No se realizaron commits, pushes ni despliegues.**

---

## A. Resumen ejecutivo

1. La Fase 3B está implementada en código y documentada en `FASE_3B_IMPLEMENTACION_ENTORNO_PLANETARIO_ATLAS.md`.
2. La verificación técnica solicitada pasa: `tsc --noEmit` sin errores, `ng build` con salida 0 y `ng test` con 206/206 pruebas correctas.
3. Existen capturas reales en `evidencia-fase3b/` para las cuatro resoluciones obligatorias, más capturas de detalle y estado.
4. La corrección H-06 está respaldada por los originales en `public/media/atlas/texturas/originales-h06/` y por análisis de píxeles.
5. No se detectó un uso visible de naranja legacy en las capturas (0 a 27 píxeles por captura, compatibles con luces de ciudad o terminador).
6. Se detectaron brechas concretas: residuo naranja en CSS del portal (`rgba(246,196,106)`), bioluminiscencia y energía oceánica no usadas en la renderización, distancia de cámara en portrait no ajustada, e interacciones no validadas con la pestaña visible.
7. No se ejecutó ninguna corrección durante esta auditoría.

**Veredicto:** REQUIERE CORRECCIONES.

---

## B. Estado de los criterios de aceptación

| Criterio | Estado | Evidencia |
|---|---|---|
| Planeta con presencia en 4 resoluciones | Parcialmente verificado | Capturas con dimensiones 1920×1080, 1366×768, 834×1112 y 390×844 existen. No se validó interacción. |
| Atmósfera integrada | Verificado en código | `globe-material.ts`: edge fade `smoothstep(0.72,1.0)`; sin anillo independiente. |
| Nubes naturales | Verificado en código | `cloud-layer.ts`: cover `smoothstep(0.50,0.82)`, opacidad 0.45. Capturas nocturnas no las muestran. |
| Estrellas discretas | Verificado en código | `space.ts`: umbral 0.985, power `0.18 + 1.8·pow(h2,8)`. |
| H-06 desaparecida | Corregido y validación parcial | Backup conservado; interpolación vertical aplicada; análisis de filas. |
| H-20 corregida/confirmada | Corregido en textura diurna | `earth-day-3840.jpg` y `earth-day-1280.jpg` reprocesadas. |
| Navegación sin regresión | No verificada interactivamente | 206/206 pruebas automatizadas. |
| Doble clic en países | No verificado interactivamente | Código y pruebas unitarias. |
| Selección de destinos | No verificada interactivamente | Código y pruebas unitarias. |
| Regreso al mundo sin marcadores residuales | No verificado interactivamente | `exitToWorld()` usa `focusOn(..., 2.6)`. |
| `tsc --noEmit` sin errores | Verificado | Salida 0. |
| `ng build` exit 0 | Verificado | Salida 0; 3 advertencias preexistentes. |
| `ng test` 206/206 | Verificado | 28 archivos, 206 pruebas. |
| FPS no inferior a la línea base | No medido | Sin herramienta de medición en este entorno. |
| `prefers-reduced-motion` | Verificado en código | Animación de nubes desactivada con `reducedMotion`. |
| `/seccion1` y `/seccion2` sin regresión | No verificado visualmente | No se modificaron en esta fase según el documento de implementación. |
| Observaciones pendientes registradas | Verificado | Sección S del documento de implementación. |
| Paleta aplicada con jerarquía | Parcial | Tokens CSS completos; en shaders se usan Abismo, Océano profundo, Hielo y Dorado. Bioluminiscencia y Energía oceánica no se usan en renderización. |
| Naranja legacy sustituido | Parcial | `styles.scss`, `portal-overlay.ts` y `video-preview-host.ts` usan dorado. Residuo en CSS del portal y borde enfocado del host de vídeo. |
| Sin dependencias nuevas | Verificado | `package.json` no añade dependencias por la Fase 3B. |

---

## C. Auditoría visual

### C.1 Capturas disponibles

| Archivo | Dimensiones |
|---|---|
| `evidencia-fase3b/vista-planetaria-1920x1080.png` | 1920×1080 |
| `evidencia-fase3b/vista-planetaria-1366x768.png` | 1366×768 |
| `evidencia-fase3b/vista-planetaria-834x1112.png` | 834×1112 |
| `evidencia-fase3b/vista-planetaria-390x844.png` | 390×844 |
| `evidencia-fase3b/detalle-superficie-atmosfera-nubes.png` | detalle |
| `evidencia-fase3b/estado-iluminacion.png` | estado |
| `evidencia-fase3b/estado-nubes.png` | estado |

### C.2 Observaciones cuantitativas

Análisis de píxeles de las capturas:

| Captura | Color medio (RGB) | Píxeles dorado-ish | Píxeles cian/bio-ish | Píxeles naranja legacy-ish |
|---|---|---|---|---|
| 1920×1080 | 15.9, 15.7, 20.1 | 16528 | 1007 | 27 |
| 1366×768 | no calculado por separado | 14640 | 308 | 3 |
| 834×1112 | no calculado por separado | 16950 | 52 | 2 |
| 390×844 | no calculado por separado | 5097 | 56 | 0 |
| Detalle | no calculado por separado | 2380 | 563 | 25 |

Interpretación:

- El fondo es muy oscuro y coherente con Abismo.
- El dorado está presente como acento.
- Los píxeles cian/bioluminiscentes son escasos en las capturas. Esto no prueba que la bioluminiscencia esté aplicada como acento selectivo en la renderización; solo confirma que no domina la imagen.
- Los píxeles naranja legacy son despreciables y compatibles con luces de ciudad o el terminador cálido.

### C.3 Limitaciones visuales

- Las capturas son del estado inicial, no de interacciones.
- No se generó una comparación lado a lado automatizada con los cinco mockups aprobados.
- La comparación con los mockups de `evidencia-fase3-revision/` se hizo por inspección documental, no por superposición pixel a pixel.
- No se pudo validar visualmente la atmósfera, el haze y las nubes en movimiento porque las capturas son estáticas y nocturnas.

---

## D. Auditoría cromática

### D.1 Paleta centralizada

`atlas-palette.ts` contiene los seis colores aprobados con hex y RGB:

- Abismo `#030817`
- Océano profundo `#082C43`
- Energía oceánica `#087E91`
- Bioluminiscencia `#39D6D0`
- Hielo `#A7DCE5`
- Dorado solar `#D4A857`

`styles.scss` expone los seis tokens CSS correspondientes.

### D.2 Uso real en la renderización

| Color | Uso real en shaders/CSS | Observación |
|---|---|---|
| Abismo | Tokens CSS y fondo espacial en `space.ts` como literales. | Coherente. |
| Océano profundo | Atmósfera nocturna en `globe-material.ts`. | Coherente. |
| Energía oceánica | Solo token CSS y constante en `atlas-palette.ts`. | No se usa en shaders ni en CSS. |
| Bioluminiscencia | Solo token CSS y constante en `atlas-palette.ts`. | No se usa en shaders ni en CSS. |
| Hielo | Atmósfera diurna y haze en `globe-material.ts`. | Coherente. |
| Dorado solar | Especular oceánico, back scattering, portal y UI. | Coherente. |

Conclusión: la paleta está centralizada, pero no todos sus colores participan en la renderización. La afirmación de bioluminiscencia como acento selectivo no está respaldada por el código actual.

### D.3 Residuo naranja legacy

Búsqueda en `src/`:

- `#f4631e`, `#ff7d38`, `#ffb287`, `#f6c46a` y `rgba(244, 99, 30, ...)` no aparecen en los archivos del motor de Atlas.
- Persisten en `src/app/core/swarm-intro/swarm-intro.scss` y `src/app/core/swarm-intro/swarm-intro.ts`. Este elemento no forma parte del alcance de `/seccion3` según la auditoría, pero conviene registrarlo.
- Persisten en CSS global del portal: `.portal-seal`, `.portal-window` usan `rgba(246,196,106, ...)` en `src/styles.scss`. Esto contradice la sustitución declarada en la Fase 3B.
- `video-preview-host.ts` usa `rgba(255,179,107,0.98)` para el borde enfocado. Este tono no está en la tabla legacy original, pero es un naranja cálido no alineado con la paleta aprobada.

---

## E. Auditoría responsive

### E.1 Evidencia disponible

Las cuatro resoluciones obligatorias tienen captura con las dimensiones exactas:

- 1920×1080: existe.
- 1366×768: existe.
- 834×1112: existe.
- 390×844: existe.

### E.2 Limitaciones

- No se probaron interacciones en ninguna resolución.
- No se verificó el comportamiento del bottom sheet, del panel flotante ni de la densidad de etiquetas en tablet o móvil.
- No se verificó si el planeta queda tapado por la interfaz en portrait.

---

## F. Cámara y aspect ratio

### F.1 Valores implementados

- Distancia inicial: 2.6.
- Distancia mínima: 1.15.
- Distancia máxima: 4.0.
- `exitToWorld()` llama a `focusOn(dir, 2.6)`.
- El comentario del código dice "distancia 3.1", pero el valor real es 2.6. El comentario está desactualizado.

### F.2 Ajuste por aspect ratio en portrait

La Fase 3A proponía aumentar la distancia en portrait (`+0.3`). No se implementó. `PlanetControls` no tiene ninguna rama basada en `aspect` o en orientación. `resize()` actualiza el aspecto de la cámara, pero no la distancia.

Impacto: no se puede afirmar que la composición en 834×1112 y 390×844 esté optimizada. Tampoco se ha demostrado un problema visible en las capturas, porque son estados iniciales.

---

## G. Corrección H-06

### G.1 Preservación de originales

Los tres archivos originales están en:

- `public/media/atlas/texturas/originales-h06/earth-night-3840.jpg`
- `public/media/atlas/texturas/originales-h06/earth-day-3840.jpg`
- `public/media/atlas/texturas/originales-h06/earth-day-1280.jpg`

Las texturas corregidas conservan el mismo nombre, las mismas dimensiones y calidad JPG 95.

### G.2 Filas afectadas

Según la documentación de la Fase 3A y la implementación:

- `earth-night-3840.jpg`: filas 1548–1633.
- `earth-day-3840.jpg`: filas 1552–1630.
- `earth-day-1280.jpg`: filas 517–543.

### G.3 Análisis de píxeles

Comparación por filas entre original y corregido en `earth-day-3840.jpg`:

- Filas fuera de la banda: diferencia media absoluta de 1.0 a 2.4 por byte, compatible con recompresión JPG.
- Filas dentro de la banda: la desviación estándar por fila baja a 1.4–3.0, frente a 10–19 en filas vecinas.
- La banda corregida es más uniforme que el océano circundante, pero no se observa una franja de color constante como la original.

Conclusión: la corrección aplicó la interpolación propuesta. No se puede afirmar por este análisis que la banda sea invisible en todas las condiciones de visualización; falta inspección visual con la aplicación en ejecución y la pestaña visible.

---

## H. Portal y video-preview host

### H.1 Archivos modificados

Ambos archivos son nuevos y no estaban versionados:

- `src/app/pages/seccion3/atlas/immersive/portal-overlay.ts`
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts`

### H.2 Cambios observados

- `portal-overlay.ts` usa `#d4a857` y `#e8c88a` en anillos, arcos y nodos. No contiene `#f6c46a` ni `#ffe7b8`.
- `video-preview-host.ts` usa `rgba(212,168,87,0.35)` para el foco y `rgba(255,179,107,0.98)` para el borde enfocado.
- No se detectaron cambios en la lógica del portal ni en la reproducción de vídeo. Los cambios son cromáticos y de estilo.

### H.3 Regresiones

- Las pruebas automatizadas de `atlas-globe.spec.ts` pasan (20 pruebas).
- No se ejecutaron pruebas interactivas del portal con la pestaña visible.
- El CSS global del portal en `src/styles.scss` conserva `rgba(246,196,106)` en sombras y bordes. Esto es una inconsistencia visual, no una regresión funcional.

### H.4 Alcance

Los cambios están dentro del alcance de la Fase 3B para el portal. No afectan la lógica de inmersión ni la gestión de decodificadores.

---

## I. Navegación y funcionalidades

### I.1 Verificado automáticamente

- 206/206 pruebas pasan.
- Incluye pruebas de navegación, paneles, vídeos e inmersión.

### I.2 No verificado en esta auditoría

- Navegación mundial → país → destino con pestaña visible.
- Doble clic en países.
- Selección de destinos.
- Regreso al mundo sin marcadores residuales.
- Apertura y cierre del portal.
- Comportamiento en 834×1112 y 390×844 con interacción.

Motivo: el entorno de auditoría tiene `document.visibilityState === 'hidden'`, lo que pausa el ticker de GSAP. No se declara una validación completa de interacciones.

---

## J. Rendimiento y arquitectura

### J.1 Arquitectura

- Un renderer por montaje.
- Un bucle GSAP (`addFrameTask`).
- Three.js encapsulado en `atlas/engine/`.
- `AtlasBridgeService` como puente.
- Perfiles T0–T3 sin cambios.
- Fallback 2D y `prefers-reduced-motion` conservados.
- La animación de nubes reutiliza `uLngOffset` en el frame task existente.

### J.2 Build

- Bundle inicial: 514.92 kB (advertencia de presupuesto 500 kB, preexistente).
- Estilos de componente: 7.72 kB (advertencia de presupuesto 4 kB, preexistente).
- Advertencia CommonJS de `suncalc` (preexistente).
- Chunk de seccion3: 679.44 kB.

### J.3 Gestión de recursos

- `ResourceRegistry` sigue centralizando geometrías, materiales y texturas.
- `dispose()` libera renderer, controles, escena y canvas.
- No se crearon renderers ni bucles nuevos en la Fase 3B.

---

## K. Pruebas

Comandos ejecutados:

1. `npx tsc --noEmit -p tsconfig.app.json` → salida 0, sin errores.
2. `npx ng build` → salida 0, con 3 advertencias preexistentes.
3. `npx ng test --watch=false` → 28 archivos, 206/206 pruebas correctas.

No se ejecutaron pruebas de navegador ni capturas interactivas.

---

## L. Regresiones detectadas

- No se detectaron regresiones en compilación, build o pruebas automatizadas.
- No se detectaron regresiones de TypeScript.
- No se verificó visualmente la ausencia de regresión en `/seccion1` ni `/seccion2`.
- El comentario "distancia 3.1" en `exitToWorld()` está desactualizado respecto al valor real 2.6.

---

## M. Correcciones necesarias

1. Eliminar o sustituir `rgba(246,196,106)` del CSS global del portal por dorado solar o tokens `--adl-gold`.
2. Sustituir o justificar `rgba(255,179,107)` del borde enfocado en `video-preview-host.ts`.
3. Decidir si Energía oceánica y Bioluminiscencia se usan en la renderización. Si no se usan, documentar que son tokens reservados y no afirmar su aplicación visual.
4. Implementar el ajuste de distancia en portrait o dejarlo documentado como fuera de alcance con justificación.
5. Actualizar el comentario desactualizado "distancia 3.1" en `exitToWorld()`.
6. Validar H-06 con la aplicación en ejecución y la pestaña visible en las cuatro resoluciones.
7. Validar interacciones y H-07 con la pestaña visible y activa.

---

## N. Observaciones pendientes heredadas

- H-07: cierre del portal con pestaña visible.
- Interacciones completas en 834×1112 y 390×844.
- Densidad y legibilidad de etiquetas geográficas (H-14).
- Panel flotante en escritorio (H-12).
- Indicador de scroll (H-13).
- Advertencias de presupuesto (H-17).
- Ajuste de distancia por aspect ratio en portrait.
- H-05/H-15 (modos solares) → Fase 4.
- H-10/H-11 (Ambient Light) → Fase 4.

---

## O. Veredicto final

**REQUIERE CORRECCIONES.**

La Fase 3B cumple la verificación técnica y cuenta con evidencia visual real, pero no se puede declarar cerrada porque:

- persiste residuo naranja en el CSS del portal;
- la bioluminiscencia y la energía oceánica no se usan en la renderización;
- el ajuste de cámara en portrait no está implementado;
- las interacciones y H-07 no se validaron con la pestaña visible;
- la ausencia visual de H-06 no se confirmó en ejecución.

No se realizaron correcciones, commits, pushes ni despliegues durante esta auditoría. Se espera instrucción del usuario para la siguiente acción.