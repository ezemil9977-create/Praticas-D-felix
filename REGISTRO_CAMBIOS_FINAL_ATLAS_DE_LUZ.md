# Registro de cambios final — Atlas de Luz

Fecha: 15 de diciembre de 2026. Solo `/seccion3` y los estilos compartidos que ya usaba Atlas.
`/seccion1` y `/seccion2` no se tocaron. Sin commits, sin staging, sin push, sin despliegue.

---

## 1. Cambios de esta misión

### C-01 · Hoja inferior en tablet vertical (N-01, H-12, H-19)

- **Archivos:** `src/styles.scss`, `src/app/pages/seccion3/atlas/atlas-globe.ts`.
- **Motivo:** en 900×1200 el panel flotaba sobre el limbo izquierdo y tapaba territorio. El sistema
  responsive aprobado pide hoja inferior colapsable en tablet vertical.
- **Qué se hizo:**
  - Regla `@media (min-width: 641px) and (max-width: 1024px) and (orientation: portrait)`: la barra
    pasa a la parte inferior en horizontal y el panel se ancla encima, con `border-radius` superior,
    `max-height: min(46vh, 26rem)`, `overscroll-behavior: contain` y `env(safe-area-inset-bottom)`.
  - Asa visual `.deck-grip` en la cabecera del panel (solo en ese formato).
  - `deckCollapsed` arranca en `true` también en tablet vertical (`matchMedia('(max-width:1024px) and
    (orientation: portrait)')`).
  - Tablet horizontal: tope de altura del panel para no invadir el planeta.
- **Prueba:** 900×1200 → panel `y=718,5`, `bottom=1091,2`; barra `top=1094,8`; sin solape entre
  panel y barra; Escape lo cierra.
- **Evidencia:** `evidencia-final-atlas/capturas/tablet-vertical-{inicial,hoja-abierta,hoja-cerrada}.png`
  y `datos/verificacion-final.json` → `tablet`.

### C-01b · Arrastre para plegar la hoja inferior (N-11, N-12)

- **Archivos:** `atlas-globe.ts` (`onDeckDragStart`), `styles.scss`.
- **Motivo:** el encargo pide hoja inferior «con arrastre y cierre».
- **Qué se hizo:** la cabecera de la hoja (`.deckhead`) es el asidero. Con `pointerdown` mueve la
  hoja con el dedo (`translateY`); con `pointerup` decide: si bajó más de 48 px o del 25 % del alto,
  la pliega; si no, vuelve a su sitio. Solo actúa en móvil y tablet vertical. `touch-action: none`
  solo en la cabecera, para no bloquear el scroll del contenido. El asa usa `.controldeck .deck-grip`
  para ganar en especificidad al orden del archivo.
- **Prueba en vivo (900×1200):** arrastre de 40 px → sigue abierta; arrastre de 240 px → plegada.
- **Evidencia:** `verificacion-final.json` → `tablet.arrastre`.

### C-02 · Escape cierra el panel (N-02)

- **Archivo:** `atlas-globe.ts` (`onEscape`).
- **Motivo:** el panel quedaba abierto; el orden de Escape no lo contemplaba.
- **Qué se hizo:** cuarto paso, después de resultados, regiones y menú geográfico: si el panel está
  abierto, se pliega y se recalculan etiquetas. Reabrir y cerrar con Escape se probó en tablet y móvil.
- **Prueba:** `tablet.escape = { reabierto: true, panelTrasEscape: false }`; `movil.panelTrasEscape: false`.
- **Riesgo:** ninguno sobre navegación: país y portal se resuelven antes.

### C-03 · Alternativa 2D real (N-03, N-05)

- **Archivos:** `atlas-globe.ts` (señal `fallback2d`, bloque `allGeoRegionsWithDestinations`,
  plantilla y estilos), `styles.scss`.
- **Motivo:** sin WebGL solo había un texto de aviso. El requisito 7.2 pide una alternativa
  funcional para explorar la información esencial.
- **Qué se hizo:**
  - Señal `fallback2d` que se activa con `webgl-unavailable`, `error` y `context-lost`, y se
    desactiva con `ready` y `context-restored`.
  - Lista 2D por región geográfica (7 regiones) con los 50 destinos y su acción «Ver vídeo»
    (el vídeo no necesita WebGL).
  - `:host(:has(.fallback2d)) .stage { visibility: hidden }` para que las etiquetas del globo no
    floten sobre la lista.
- **Prueba en vivo:** pérdida de contexto con `WEBGL_lose_context` → lista con 50 destinos, 7
  regiones, 50 botones de vídeo, aviso «Se interrumpió la vista 3D…»; `restoreContext()` → la lista
  se retira y el motor vuelve (`motor: true`, 14 etiquetas en 390 px).
- **Evidencia:** `capturas/fallback-2d.png`, `capturas/fallback-recuperado.png`, JSON `fallback2d`.

### C-04 · Cuatro pestañas en móvil: «Capas» (N-04)

- **Archivos:** `atlas-globe.ts`, `styles.scss`, `atlas-globe.spec.ts`.
- **Motivo:** §6.4 pide cuatro pestañas (Tiempo, Lugares, Mapa, Capas) con nubes, fronteras y líneas
  dentro de Capas.
- **Qué se hizo:**
  - Cuarta pestaña `.decktab--capas` (visible solo ≤640 px) con panel propio de tres interruptores
    `role="switch"` y estado textual («Activadas» / «Desactivadas»), sin depender solo del color.
  - Los tres interruptores directos de la barra (`.rail-layer`) se ocultan en móvil: ningún control
    se duplica a la vista.
  - Consejo del panel Mapa reescrito («Nubes, fronteras y líneas son capas independientes») para no
    mentir en móvil.
  - Prueba actualizada: `.decktab` = 4.
- **Prueba en vivo:** pestañas = `["Tiempo","Lugares","Mapa","Capas"]`; panel Capas = 3
  interruptores; nubes `true → false` con `aria-checked` sincronizado.

### C-05 · Verificación final reproducible

- **Archivo nuevo:** `evidencia-final-atlas/scripts/verificacion-final.mjs`.
- **Qué hace:** encuadre en 6 resoluciones, hoja de tablet, pestañas de móvil, teclado, movimiento
  reducido, pérdida y recuperación de contexto WebGL, y recorrido Mundo → País → Destino → Portal →
  Vídeo → Escape → Mundo. Guarda JSON y capturas.
- **Datos:** `evidencia-final-atlas/datos/verificacion-final.json`, `capturas/*.png`.

### C-07 · Pruebas de ciclo de vida y diagnóstico

- **Archivos nuevos:** `evidencia-final-atlas/scripts/ciclos-vida.mjs` y
  `evidencia-final-atlas/scripts/diagnostico-etiquetas-y-activo.mjs`.
- **Qué hacen:** el primero recorre 20 ciclos de perfil, 10 cambios de tamaño con navegación, 5
  salidas y regresos de ruta y 2 aperturas y cierres de portal; el segundo mide la caché de
  etiquetas DOM y la suspensión del render con `setActive`.
- **Motivo:** el encargo exige pruebas de ciclo de vida ejecutadas, no solo revisión de código.
- **Datos:** `datos/ciclos-vida.json`, `datos/diagnostico-etiquetas-activo.json`.

### C-08 · Auditoría independiente: dos fallos encontrados y corregidos

- **N-11:** la hoja no tenía gesto de arrastre. Se añadió `onDeckDragStart` y se probó con eventos
  de ratón reales por CDP (40 px no pliega; 240 px sí).
- **N-12:** el asa no se veía en móvil porque la regla base `.deck-grip { display:none }` aparecía
  después en el archivo. Se corrigió con `.controldeck .deck-grip` y se comprobó en la captura
  `movil-capas.png`.
- **Reprueba:** build, 211/211 pruebas y la verificación completa repetida con 0 errores de consola.

### C-06 · Copia del medidor de estabilidad

- **Archivo nuevo:** `evidencia-final-atlas/scripts/estabilidad-larga.mjs` (copia del de Ronda 3).
- **Motivo:** el original trunca su JSONL al arrancar. La copia escribe en
  `evidencia-final-atlas/datos/` y deja intactos los datos históricos de `evidencia-ronda-3-fase4b2/`.

---

## 2. Cambios de la consolidación anterior (vigentes, sin tocar en esta misión)

| ID | Cambio | Archivo |
|---|---|---|
| Consolidación C-01 | Encuadre adaptativo por aspecto (`fitDistanceForAspect`, `getFitDistance`, margen 0,04) | `engine/planet-controls.ts` |
| C-02 | `exitToWorld()` usa la distancia de encaje real | `engine/globe-engine.ts` |
| C-03 | Máscara del canvas a 97→100 % | `engine/globe-engine.ts` |
| C-04 | `distanceScale` para etiquetas según distancia de encaje | `engine/geo-labels.ts`, `engine/globe-engine.ts` |
| C-05 | `sceneRegistry` separado y liberado antes de reconstruir | `engine/globe-engine.ts` |
| C-06 | `quadGeometry` del postproceso liberada | `engine/post-processing.ts` |
| C-07 | Techo solar 1,36 | `engine/globe-material.ts` |

---

## 3. Archivos modificados y creados en esta misión

| Archivo | Tipo | MD5 final |
|---|---|---|
| `src/app/pages/seccion3/atlas/atlas-globe.ts` | Modificado | `5ada65867165f8c3e1f41219d64b73bc` |
| `src/styles.scss` | Modificado | `ad2eeaf8319a3b273dedaab13af7177e` |
| `src/app/pages/seccion3/atlas/atlas-globe.spec.ts` | Modificado | `eebd2937c05f476ac46f2cb2a54a312e` |
| `evidencia-final-atlas/scripts/verificacion-final.mjs` | Nuevo | — |
| `evidencia-final-atlas/scripts/estabilidad-larga.mjs` | Nuevo (copia) | — |
| `evidencia-final-atlas/datos/*` | Nuevos | — |
| `evidencia-final-atlas/capturas/*` | Nuevos | — |
| 10 documentos de cierre en la raíz | Nuevos | — |

No se borró ningún archivo del usuario. No se descartó ninguno de los 17 modificados preexistentes.
No se añadieron dependencias.

---

## 4. Cómo se conserva el motor sin seguimiento en Git

El motor (`src/app/pages/seccion3/atlas/**`) y los medios (`public/media/atlas/**`) no están en Git.
Esta misión no los añade al staging. Para incorporarlos correctamente hace falta una decisión del
dueño:

1. Revisar `.gitignore` (hoy no los excluye de forma explícita: simplemente nunca se añadieron).
2. Decidir si `public/media/atlas/videos/**` (≈150 archivos) va a Git o a un almacén de objetos.
   Con derechos sin resolver, versionar los vídeos no autoriza su publicación.
3. `git add src/app/pages/seccion3/atlas src/app/pages/seccion3/seccion3.spec.ts
   src/app/shared/visibility` en una rama propia, y commit separado de los medios.
4. No mezclar ese commit con los 17 archivos modificados preexistentes del usuario.

---

## 5. Cierre de pendientes internos (misión final, 16 dic 2026)

Los MD5 de la tabla del §3 quedaron obsoletos al cambiar el código en esta misión final.
MD5 vigentes al cierre:

| Archivo | Cambio en esta misión | MD5 final |
|---|---|---|
| `atlas-globe.ts` | Pila `.atlas-headstack`; `syncBottomInset`/`refreshLayout`; listener de resize; `tier-changed`; `aria-label` del `<video>` | `3f74cf584d9b26624c49a6ccd74dbd95` |
| `engine/planet-controls.ts` | `fitDistanceForViewport`; `setViewport`; `setBottomInset`; `applyViewOffset`; franja interpolada en `update()` | `0061696c6a90434542da2763a4b3120d` |
| `engine/globe-engine.ts` | `setBottomInset`/`frameDiagnostics`; resize con `setViewport`; reevaluación con temporizador (`schedulePendingTier`/`tryApplyPendingTier`), primer cooldown a −∞; evento `tier-changed` | `2b9145e9407a06b29b839f3c00b378bb` |
| `bridge/atlas-bridge.service.ts` | `setBottomInset`, `frameDiagnostics` | `f12c690d85cd955406c677520778a558` |
| `bridge/atlas-events.ts` | `tier-changed` | `71b71c575f0ce78125d58a66daf00e5b` |
| `engine/planet-controls.spec.ts` | 3 pruebas nuevas de la franja/hoja | `4b299825f4e8e682a72199cb6dbb567d` |
| `atlas-globe.spec.ts` | Sin cambios | `eebd2937c05f476ac46f2cb2a54a312e` |
| `seccion3/seccion3.scss` | Reglas para ventanas bajas (zoom 200 %): scroll vertical, cabecera compacta, `min-height` del atlas | `aed3f969738cfe5c8159622e5b22575a` |
| `src/styles.scss` | Hoja/flujo por altura y ancho (≤520 px de alto, ≤300 px de ancho); `.atlas-headstack`; `navdest-list` con scroll; hoja sobre barra de dos filas | `e8e9fb46ffa85a70d80dc8dbe16aada2` |

Scripts nuevos de evidencia: `hoja-inferior.mjs`, `calidad-caliente.mjs`, `visibilidad-real.mjs`,
`accesibilidad-ax.mjs`, `zoom-200.mjs`, `sonda-zoom.mjs`; `estabilidad-larga.mjs` ampliado
(p50/p95/p99, render targets, framebuffers, errores WebGL y pérdidas de contexto).

Sin cambios en: los 50 IDs y 50 asociaciones de vídeo, la calibración C′′, `/seccion1` y `/seccion2`,
los 17 modificados preexistentes (se tocaron `seccion3.scss` y `styles.scss`, ya modificados por el
usuario antes de todo el trabajo de Atlas; no se descartó ninguno de los otros 15). Sin commit, push
ni despliegue.
