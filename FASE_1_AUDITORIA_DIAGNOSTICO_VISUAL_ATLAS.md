# FASE 1 — Auditoría y diagnóstico visual de Atlas de Luz (`/seccion3`)

**Fecha de auditoría:** 12 de diciembre de 2026  
**Ruta auditada:** `/seccion3` (Atlas de Luz)  
**Modo:** investigación, inspección y documentación exclusivamente. No se implementaron correcciones.  
**Servidor de desarrollo:** `http://127.0.0.1:49337/seccion3` (HTTP 200, verificado).  
**Informe:** `FASE_1_AUDITORIA_DIAGNOSTICO_VISUAL_ATLAS.md`  
**Evidencias:** `evidencia-fase1-auditoria/` (18 capturas propias, ver §K).

---

## A. Resumen ejecutivo

Atlas de Luz (`/seccion3`) es una sección funcional y técnicamente rica: globo 3D con texturas día/noche, terminador solar, nubes, fronteras, etiquetas, navegación jerárquica MUNDO → PAÍS → DESTINO, portal inmersivo de vídeo con máscara circular y Ambient Light. El build de producción compila (679 kB lazy chunk para seccion3) y los 206 tests automatizados pasan, incluidos 20 de `atlas-globe.spec.ts`.

Sin embargo, la auditoría visual y técnica revela que **la sección todavía transmite de forma evidente la identidad de "Explora República Dominicana"** (título, tipografía serif Playfair, color naranja `#f4631e`, fondo radial naranja, pestañas `01 LICEO SANCHA / 02 TECNODIGITAL / 03 EXPLORA RD` en la barra superior). Además, los tres modos solares (Amanecer/Atardecer/Noche) **no modifican la iluminación del globo**: solo congelan el reloj y guardan una "afinidad de luz" que ningún sistema consume para cambiar el Sol. El portal inmersivo **no se cierra con el botón "Volver al globo", ni con Escape ni con `closeImmersive()`** en las pruebas de interacción (permanece abierto y pausado). Y el Ambient Light ocupa un fondo ampliado y desenfocado que compite con el contenido principal.

El entorno planetario presenta una **franja horizontal anómala** documentada en la textura nocturna (`earth-night-3840.jpg`, filas 1549–1633, ~85 filas consecutivas con luminancia media ≈ 4 y desviación < 2), que se renderiza como banda oscura horizontal en el hemisferio sur del globo. Es una causa probable en la textura (no confirmada como defecto CSS).

**No se modificó ningún archivo del proyecto** durante esta auditoría.

---

## B. Inventario de hallazgos

Convención de IDs: `H-XX` (X = número secuencial). Gravedad: **Crítica / Alta / Media / Baja**.

### H-01 — Identidad Explora RD en el título y subtítulo de la sección
- **Categoría:** Identidad visual (heredado).
- **Gravedad:** Alta.
- **Descripción:** El encabezado muestra `Explora` (serif italic naranja) + `República` + `Dominicana` (serif blanco) y el subtítulo `Sección 3 · Agencia de Viajes`.
- **Evidencia visual:** `01-inicial-1920x1080.png`, `05-pais-francia-1920x1080.png`, `13-inicial-1366x768.png`, `15-inicial-390x844.png` (transcripción de la visión: "Explora República Dominicana").
- **Resolución:** todas.
- **Archivo/componente:** `src/app/pages/seccion3/seccion3.html` (líneas 4–9), `src/app/pages/seccion3/seccion3.scss` (`.section-title`, `.section-label`).
- **Causa confirmada:** texto literal en la plantilla y estilos heredados.
- **Consecuencia:** la sección se presenta como "Explora RD", no como Atlas de Luz.
- **Fase posterior:** Fase 2 (identidad).

### H-02 — Tipografía Playfair Display y color naranja `#f4631e`
- **Categoría:** Identidad visual (heredado).
- **Gravedad:** Alta.
- **Descripción:** Fuente `Playfair Display` (serif) y acento naranja `#f4631e` / `#ff7d38` en títulos, botones activos, sliders, bordes.
- **Evidencia visual:** capturas iniciales (transcripción: serif orange "Explora").
- **Resolución:** todas.
- **Archivo/componente:** `seccion3.scss` (`.section-title { font-family:'Playfair Display' }`, `em { color:#f4631e }`), `atlas-globe.ts` (estilos embebidos: `.mode--on { background: linear-gradient(#ff7d38,#f4631e) }`, `.slider::-webkit-slider-thumb { background:#f4631e }`).
- **Causa confirmada:** CSS heredado.
- **Consecuencia:** identidad visual de Explora RD persistente.
- **Fase posterior:** Fase 2.

### H-03 — Fondo radial naranja en la sección
- **Categoría:** Identidad visual (heredado).
- **Gravedad:** Media.
- **Descripción:** `background: radial-gradient(ellipse 70% 60% at 75% 40%, rgba(244,99,30,.07), transparent)` en `section`.
- **Evidencia visual:** capturas iniciales (fondo oscuro con tono cálido).
- **Resolución:** todas.
- **Archivo/componente:** `seccion3.scss` (líneas 6–12).
- **Causa confirmada:** CSS.
- **Fase posterior:** Fase 2.

### H-04 — Barra superior con pestañas de Explora RD
- **Categoría:** Identidad visual / navegación (heredado).
- **Gravedad:** Alta.
- **Descripción:** La barra global muestra `01 LICEO SANCHA`, `02 TECNODIGITAL`, `03 EXPLORA RD` (esta última destacada con píldora naranja). La marca `Freebuff` / `D. Félix` aparece arriba a la izquierda.
- **Evidencia visual:** todas las capturas (transcripción: "03 EXPLORA RD highlighted in orange pill").
- **Resolución:** todas.
- **Archivo/componente:** `src/app/core/navbar/navbar.html` (y `navbar.ts`).
- **Causa confirmada:** navbar compartida de la app.
- **Consecuencia:** la sección queda enmarcada por la identidad de Explora RD.
- **Fase posterior:** Fase 2 (o decisión de producto sobre la navbar global).

### H-05 — Modos solares no cambian la iluminación del globo
- **Categoría:** Experiencia solar.
- **Gravedad:** Crítica.
- **Descripción:** Al seleccionar Amanecer/Atardecer/Noche, `TimeController.setMode` pone `liveSig=false` (congela el instante) y `AtlasBridgeService.setMode` solo guarda `this.mode`. Ninguno llama a `engine.setSunDirection` con un vector distinto. El Sol sigue atado a `simTime`. Visualmente no se aprecia diferencia de terminador/iluminación entre los tres modos en las capturas (todas muestran luces de ciudad + terminador).
- **Evidencia visual:** `02-amanecer-1920x1080.png`, `03-atardecer-1920x1080.png`, `04-noche-1920x1080.png` (las tres muestran escena nocturna con luces de ciudad; el modo seleccionado cambia pero el globo no).
- **Resolución:** 1920×1080.
- **Archivo/componente:** `time-controller.ts` (`setMode`), `atlas-bridge.service.ts` (`setMode` solo guarda afinidad), `atlas-globe.ts` (`onMode` llama `clock.setMode` + `bridge.setMode`), `globe-engine.ts` (`setSunDirection`).
- **Causa confirmada:** código (comentarios explícitos: "los otros modos congelan el instante actual y cambian solo la afinidad de luz. El Sol no se mueve por el modo").
- **Consecuencia:** los tres modos son visualmente indistinguibles salvo la hora congelada; la promesa de "Amanecer/Atardecer/Noche" no se cumple.
- **Fase posterior:** Fase 3 (solar).

### H-06 — Franja horizontal anómala en el globo (textura nocturna)
- **Categoría:** Entorno planetario.
- **Gravedad:** Alta.
- **Descripción:** Banda horizontal oscura que atraviesa el globo en el hemisferio sur. Análisis de la textura `earth-night-3840.jpg` (3840×1920) revela 85 filas consecutivas (1549–1633) con luminancia media ≈ 4 y desviación estándar < 2 (píxeles casi negros uniformes). En una textura equirectangular, esas filas corresponden a latitudes ≈ −55° a −63° (océano Austral / borde antártico). La uniformidad (std < 2) es anómala: una textura real de luces nocturnas tendría variación (ciudades costeras). Hipótesis: (a) región deliberadamente oscurecida/máscara en la textura fuente; (b) artifact de compresión/edición. No es un defecto CSS ni del shader (el shader solo muestrea la textura).
- **Evidencia visual:** capturas iniciales del globo (la banda se aprecia en el hemisferio inferior); evidencia técnica del análisis de píxeles.
- **Resolución:** 1920×1080 (observación visual); análisis a resolución completa de la textura.
- **Archivo/componente:** `public/media/atlas/texturas/earth-night-3840.jpg`; `globe-material.ts` (sampler `uNightMap`); `globe-engine.ts` (`TEXTURES`).
- **Causa:** hipótesis pendiente (textura). El shader no genera la banda.
- **Consecuencia:** franja oscura horizontal visible sobre el globo, rompe la coherencia planetaria.
- **Fase posterior:** Fase 2/3 (entorno planetario).

### H-07 — Portal inmersivo no se cierra con el botón, Escape ni `closeImmersive()`
- **Categoría:** Portal mágico / navegación.
- **Gravedad:** Crítica.
- **Descripción:** En las pruebas de interacción, al pulsar "Volver al globo", pulsar Escape y llamar a `closeImmersive()` por evaluate, el portal permaneció abierto y en estado pausado (`Pausado.`) con los controles visibles (capturas 09, 10, 11, 12). El estado de la máquina pasó a `closing` pero la capa DOM no desapareció en el tiempo observado.
- **Evidencia visual:** `09-portal-salida-1920x1080.png`, `10-portal-despues-salida-1920x1080.png`, `11-despues-escape-1920x1080.png`, `12-despues-close-1920x1080.png` (todas muestran el portal pausado con `REPRODUCIR` y progreso `0:00`).
- **Resolución:** 1920×1080.
- **Archivo/componente:** `atlas-globe.ts` (`closeImmersive`), `immersive-machine.ts` (`beginClose`/`finishClose`), `portal-overlay.ts` (`close`).
- **Causa:** hipótesis pendiente. En `closeImmersive`, se llama `portal.close(finish)` con un timeline GSAP de 1.6 s; el `onComplete` debería ejecutar `finish()`. Posibles causas: (a) el timeline se interrumpe o no completa; (b) `token !== closeToken` descarta el finish; (c) `portal` es null en el momento del cierre (entonces se usa el path de fallback con `gsap.to(root, opacity 0)`). Los tests jsdom pasan porque no hay WebGL ni vídeo real.
- **Consecuencia:** el usuario queda atrapado en el portal; no puede volver al globo por los mecanismos estándar.
- **Fase posterior:** Fase 3 (portal).

### H-08 — Portal no transmite la inspiración "Brújula de Luz" / Marx François
- **Categoría:** Portal mágico (artístico).
- **Gravedad:** Alta.
- **Descripción:** La implementación actual ("Brújula de Luz") usa anillos concéntricos dorados, rayos radiales, partículas con paralaje y un núcleo. La referencia artística (magia de Marx François, Black Clover) evoca un lenguaje arcánico coherente y reconocible. Lo implementado se lee como un HUD genérico (retícula dorada) sin identidad arcánica; los anillos/partículas/destellos se perciben como decoración acumulada, no como un sistema mágico con intención. La captura 08 (reproducción) muestra el portal con retícula dorada y anillos; el video queda dentro de la máscara circular pero el borde mágico compite con el HUD.
- **Evidencia visual:** `07-portal-formacion-1920x1080.png`, `08-portal-reproduccion-1920x1080.png`, `09-portal-salida-1920x1080.png`.
- **Resolución:** 1920×1080.
- **Archivo/componente:** `portal-overlay.ts` (toda la clase), `immersive-machine.ts`.
- **Causa:** diseño actual; no es un bug técnico.
- **Consecuencia:** el portal no transmite la identidad buscada.
- **Fase posterior:** Fase 3 (portal).

### H-09 — La máscara circular del vídeo puede perderse durante la reproducción
- **Categoría:** Portal mágico (técnico/composición).
- **Gravedad:** Media.
- **Descripción:** El vídeo se recorta con `clip-path: circle(...)` y se refresca en `syncPlayback()` (`portal.refreshMask()`). En las capturas de reproducción (08) el vídeo aparece dentro del círculo, pero el borde mágico (anillos) se superpone y el vídeo puede parecer rectangular si la máscara no se reaplica tras cambios de estado. Riesgo: tras pausa/reanudación o resize, la máscara puede desincronizarse.
- **Evidencia visual:** `08-portal-reproduccion-1920x1080.png` (vídeo circular con HUD dorado superpuesto).
- **Resolución:** 1920×1080.
- **Archivo/componente:** `portal-overlay.ts` (`applyClip`, `refreshMask`, `beginReveal`), `atlas-globe.ts` (`syncPlayback`).
- **Causa:** hipótesis (dependencia de re-render de clip-path).
- **Fase posterior:** Fase 3.

### H-10 — Ambient Light ocupa demasiado espacio y compite con el contenido
- **Categoría:** Ambient Light / composición.
- **Gravedad:** Alta.
- **Descripción:** El fondo ampliado y desenfocado (difusión exterior 60 %, desenfoque 72 %, intensidad 55 %) ocupa toda la pantalla detrás del vídeo, compitiendo con el contenido principal. La composición actual (canvas a pantalla completa con el vídeo en `contain` encima) hace que la luz "inunde" el visor. El problema es combinación de tamaño (pantalla completa), intensidad (55 %) y difusión (60 %).
- **Evidencia visual:** `08-portal-reproduccion-1920x1080.png`, `09-portal-salida-1920x1080.png` (fondo oscuro con glow difuso alrededor del círculo).
- **Resolución:** 1920×1080.
- **Archivo/componente:** `ambient-light.ts` (`COMPOSITE_FRAGMENT`, `AMBIENT_DEFAULTS`, `videoFrameUv`), `atlas-globe.ts` (`ambientOn`, `ambientIntensity`, etc.).
- **Causa confirmada (parcial):** los parámetros por defecto y el diseño de composición a pantalla completa. El sistema técnico funciona (muestreo, mezcla temporal, desenfoque), pero la composición es excesiva.
- **Consecuencia:** la luz ambiental distrae en lugar de ambientar.
- **Fase posterior:** Fase 4 (Ambient Light).

### H-11 — Ambient Light se congela cuando el vídeo está pausado
- **Categoría:** Ambient Light.
- **Gravedad:** Media.
- **Descripción:** En `AmbientLightPass.render`, si `video.paused || video.ended` devuelve `false` sin pintar; la luz queda congelada en la última imagen. Esto es por diseño, pero no hay transición de salida ni feedback visual de que la luz se detuvo. Además, en T3 (móvil) `ambientFrameIntervalMs` devuelve 0 → sin análisis (usa el póster).
- **Evidencia visual:** capturas de portal pausado (09–12) muestran el fondo congelado/desvanecido.
- **Resolución:** 1920×1080.
- **Archivo/componente:** `ambient-light.ts` (`render`), `ambientSampleSize`, `ambientFrameIntervalMs`.
- **Causa confirmada:** código.
- **Fase posterior:** Fase 4.

### H-12 — Panel lateral (controldeck) ocupa espacio y dificulta la exploración
- **Categoría:** Interfaz y navegación.
- **Gravedad:** Media.
- **Descripción:** El panel de controles (`controldeck`) flota sobre el escenario y, en móvil, arranca plegado pero al abrirse (por defecto en escritorio está abierto) reduce el área visible del globo. Las etiquetas se recalculan al abrir/cerrar, pero el panel compite con el globo. En móvil (390×844) el panel abierto ocupa una porción significativa (captura 15).
- **Evidencia visual:** `13-inicial-1366x768.png` (panel abierto), `15-inicial-390x844.png` (panel abierto en móvil).
- **Resolución:** 1366×768, 390×844.
- **Archivo/componente:** `atlas-globe.ts` (template, `.controldeck`, `.atlas-rail`), `atlas-globe.ts` (estilos).
- **Causa confirmada:** diseño.
- **Fase posterior:** Fase 2.

### H-13 — Indicador "scroll" invade el área principal
- **Categoría:** Interfaz.
- **Gravedad:** Baja.
- **Descripción:** La palabra `scroll` aparece en la parte inferior del globo (etiqueta DOM de referencia). Es un indicador de desplazamiento que invade el área principal del planeta.
- **Evidencia visual:** capturas 01, 05, 06, 13, 15 (transcripción: "scroll at the bottom center edge of the globe").
- **Resolución:** todas.
- **Archivo/componente:** `geo-label-dom.ts` / `geo-labels.ts` (etiquetas de referencia, `referenceLabelCandidates`), `atlas-globe.ts` (obstacle boxes incluyen `.navcrumb`, `.controldeck`, `.atlas-rail` pero no `scroll`).
- **Causa confirmada:** etiqueta de referencia "scroll" permanente.
- **Fase posterior:** Fase 2.

### H-14 — Etiquetas de países densas y solapadas en vistas amplias
- **Categoría:** Interfaz / legibilidad.
- **Gravedad:** Media.
- **Descripción:** En la vista mundial, decenas de etiquetas de países aparecen simultáneamente (captura 13 lista ~20 etiquetas visibles, captura 15 lista ~24). En móvil esto satura la vista. Aunque hay `maxCountryLabels` por perfil, la densidad es alta.
- **Evidencia visual:** `13-inicial-1366x768.png`, `15-inicial-390x844.png`.
- **Resolución:** 1366×768, 390×844.
- **Archivo/componente:** `geo-labels.ts` (`selectVisibleLabels`, `countryLabelCandidates`), `atlas-globe.ts` (`updateLabels`).
- **Causa confirmada:** configuración de densidad de etiquetas.
- **Fase posterior:** Fase 2.

### H-15 — Inconsistencia de control de modos: `isModeActive` depende de `isLive`
- **Categoría:** Experiencia solar / estado.
- **Gravedad:** Media.
- **Descripción:** `isModeActive(mode)` devuelve para modos no-live: `!isLive() && mode() === mode`. Tras seleccionar "Amanecer", el modo queda activo visualmente (botón naranja) aunque el Sol no cambie. Pero si el usuario mueve el slider (que pone `liveSig=false`), todos los modos no-live podrían aparecer simultáneamente activos o ninguno, según el estado. La gestión de estado solar es frágil.
- **Evidencia visual:** captura 13 (AMANECER seleccionado, botón naranja).
- **Resolución:** 1366×768.
- **Archivo/componente:** `atlas-globe.ts` (`isModeActive`), `time-controller.ts` (`setMode`, `setSliderMinutes`).
- **Causa confirmada:** código.
- **Fase posterior:** Fase 3.

### H-16 — `window.ng.getComponent` necesario para automatización (no es un defecto del producto, pero indica falta de hooks de prueba)
- **Categoría:** Arquitectura.
- **Gravedad:** Baja.
- **Descripción:** Para entrar a un país en la auditoría fue necesario usar `window.ng.getComponent(app-atlas-globe).goToCountry('Francia')` porque el doble clic automatizado no disparó la entrada. Esto es una limitación del harness de automatización, pero también sugiere que la interacción de doble clic es sensible (requiere `navLastDblClickMs` dentro de ventana y mismo país).
- **Evidencia visual:** captura 05 (Francia entrado).
- **Resolución:** 1920×1080.
- **Archivo/componente:** `globe-engine.ts` (`handlePick`, doble clic), `atlas-globe.ts` (`goToCountry`? no existe; se usó `enterCountry` vía bridge).
- **Causa:** código (detección de doble clic con tolerancia).
- **Fase posterior:** Fase 2/3.

### H-17 — Bundle y estilos exceden presupuesto de build
- **Categoría:** Arquitectura / rendimiento.
- **Gravedad:** Baja.
- **Descripción:** El build de producción emite dos advertencias: (a) bundle inicial 513.71 kB vs presupuesto 500 kB (+13.71 kB); (b) estilos del componente atlas-globe 7.73 kB vs presupuesto 4 kB (+3.73 kB). Además, `suncalc` es CommonJS (optimización bailouts).
- **Evidencia:** salida de `npx ng build` (2026-12-12).
- **Resolución:** n/a (build).
- **Archivo/componente:** `angular.json` (budgets), `atlas-globe.ts` (estilos embebidos), `solar-engine.ts` (import suncalc).
- **Causa confirmada:** configuración.
- **Fase posterior:** Fase 4/optimización.

### H-18 — Portal salida: estado "Pausado" con controles visibles pero sin cierre
- **Categoría:** Portal mágico (UX).
- **Gravedad:** Alta.
- **Descripción:** Tras intentar cerrar, el portal queda en estado pausado con `REPRODUCIR`, progreso `0:00`, `ACTIVAR SONIDO` y `AMBIENTE`. El usuario no tiene una vía clara para volver al globo (el botón "Volver al globo" no funcionó en la prueba). El estado de la máquina (`closing`) no se refleja en la UI.
- **Evidencia visual:** `11-despues-escape-1920x1080.png`, `12-despues-close-1920x1080.png`.
- **Resolución:** 1920×1080.
- **Archivo/componente:** `atlas-globe.ts` (`immersivePhase`, `closeImmersive`, template estado).
- **Causa:** relacionada con H-07.
- **Fase posterior:** Fase 3.

### H-19 — Mobile: panel de tiempo abierto por defecto invade el globo
- **Categoría:** Interfaz / responsive.
- **Gravedad:** Media.
- **Descripción:** En 390×844, el panel `TIEMPO` aparece abierto sobre el globo (captura 15 muestra el panel con EN VIVO/AMANECER/ATARDECER/NOCHE y el slider). Aunque `deckCollapsed` arranca `true` en `max-width: 640px`, la captura muestra el panel abierto; esto sugiere que el estado inicial o la interacción abrió el panel. La densidad de etiquetas + panel reduce la legibilidad del globo.
- **Evidencia visual:** `15-inicial-390x844.png`.
- **Resolución:** 390×844.
- **Archivo/componente:** `atlas-globe.ts` (`deckCollapsed` signal, `panelTab`).
- **Causa:** hipótesis (estado inicial o interacción previa en la captura).
- **Fase posterior:** Fase 2.

### H-20 — Textura diurna: bandas oscuras dispersas en el hemisferio sur
- **Categoría:** Entorno planetario.
- **Gravedad:** Baja.
- **Descripción:** Análisis de `earth-day-3840.jpg` muestra bandas oscuras dispersas en filas 1552–1619 (media 13.1) en el hemisferio sur. Podrían ser océano legítimo o artifacts. Requiere confirmación visual.
- **Evidencia visual:** análisis de píxeles (sin captura específica).
- **Resolución:** textura completa.
- **Archivo/componente:** `public/media/atlas/texturas/earth-day-3840.jpg`.
- **Causa:** hipótesis (océano o artifact).
- **Fase posterior:** Fase 2.

---

## C. Inventario de elementos heredados (Explora RD)

Elementos que deben desaparecer o transformarse en Fase 2:

| # | Elemento | Ubicación visual | Archivo/componente | Por qué no encaja | Investigar |
|---|----------|------------------|--------------------|-------------------|------------|
| 1 | Título "Explora República Dominicana" | Encabezado izquierdo | `seccion3.html`, `seccion3.scss` | Es la identidad del proyecto anterior | Nuevo título/branding Atlas de Luz |
| 2 | Subtítulo "Sección 3 · Agencia de Viajes" | Encabezado | `seccion3.html` | Lenguaje de "agencia de viajes" Explora RD | Nuevo subtítulo |
| 3 | Tipografía Playfair Display (serif) | Título y UI | `seccion3.scss`, `atlas-globe.ts` | Serif editorial de Explora RD | Tipografía de Atlas de Luz |
| 4 | Color naranja `#f4631e`/`#ff7d38` | Botones, sliders, bordes activos | `seccion3.scss`, `atlas-globe.ts` (estilos) | Acento de Explora RD | Paleta propia |
| 5 | Fondo radial naranja | Sección | `seccion3.scss` | Tinte cálido de Explora RD | Fondo propio |
| 6 | Barra global `01 LICEO SANCHA / 02 TECNODIGITAL / 03 EXPLORA RD` | Top | `navbar.html` | Identidad institucional Explora RD | Decisión de producto (navbar global) |
| 7 | Marca `Freebuff` / `D. Félix` | Top-left | `navbar.html` | Marca del entorno de desarrollo | Decisión de producto |
| 8 | Emojis en modos (🌅🌇🌙⏱) | Panel Tiempo | `atlas-globe.ts` (`modes`) | Decoración heredada | Iconografía propia |
| 9 | Etiqueta "scroll" permanente | Globo | `geo-labels.ts` / `geo-label-dom.ts` | Invade el área principal | Eliminar o reubicar |

---

## D. Inventario de elementos que deben conservarse

Funcionalidades, componentes y recursos que funcionan correctamente y deben protegerse:

1. **Motor Three.js único** (`globe-engine.ts`): un renderer, un bucle, sin loops adicionales. Suspensión inmersiva (C-01) libera previas y detiene render. **Conservar.**
2. **Texturas equirectangulares** día/noche/nubes (3840×1920 / 2048×1024) y el sistema de carga diferida. **Conservar** (salvo la banda H-06).
3. **Shader de superficie** día+noche+terminador (`globe-material.ts`): mezcla por `dot(normal, sun)`, relieve, resplandor oceánico, luces de ciudades. **Conservar** la arquitectura; ajustar parámetros en Fase 2.
4. **Atmósfera y halo** (rim + glow): composición visual coherente. **Conservar.**
5. **Capa de nubes** con fade y opacidad máxima 0.5. **Conservar.**
6. **Fondo estelar** (`space.ts`, `createSkyLayer`) en T0–T2. **Conservar.**
7. **Navegación jerárquica** MUNDO → PAÍS → DESTINO con acercamiento cinematográfico (1400 ms) y bloqueo de clics. **Conservar.**
8. **Catálogo oficial de 50 destinos** y asociaciones vídeo-destino. **No tocar** (restricción).
9. **Búsqueda de destinos** por nombre/país con normalización de tildes, navegación por teclado (↑/↓/Enter/Escape). **Conservar.**
10. **Selección de destino sin abrir vídeo** (Fase 1) con tarjeta `DESTINO SELECCIONADO` y botones `Ver en el globo / Ver vídeo / Quitar selección`. **Conservar.**
11. **Etiquetas de países permanentes** (nunca se apagan, ni en T3). **Conservar** la regla.
12. **Controles geográficos** (nubes, fronteras, líneas, grilla con paso seleccionable) y presets (Cinemático/Geográfico/Exploración). **Conservar.**
13. **Portal inmersivo**: máquina de estados con token, intro de 2.15 s, revelación con máscara circular persistente, controles de reproducción/sonido/progreso. **Conservar** la arquitectura; rediseñar la estética (H-08) y corregir el cierre (H-07).
14. **Ambient Light**: pipeline técnico (muestreo a 160×90, mezcla temporal, desenfoque separable, composición, muestreo de 4 bordes). **Conservar** el sistema; ajustar composición (H-10).
15. **Tests automatizados** (206 pasan, incluidos 20 de atlas-globe). **Conservar** y ampliar.
16. **Accesibilidad**: `aria-label`, `aria-pressed`, `aria-expanded`, foco, Escape. **Conservar.**
17. **Build de producción** compila (con advertencias de presupuesto, H-17). **Conservar.**

---

## E. Diagnóstico del portal

### Problemas artísticos
- **E-1 (H-08):** La estética "Brújula de Luz" (anillos dorados concéntricos, rayos radiales, partículas) se lee como HUD genérico, no como lenguaje arcánico coherente. Los anillos/partículas/destellos se perciben como decoración acumulada. No se transmite la inspiración de Marx François.
- **E-2:** El borde mágico (anillos) compite con el HUD y con el vídeo durante la reproducción (captura 08).
- **E-3:** No hay una composición arcánica unificada; cada elemento (anillos, rayos, partículas, núcleo, aperture) anima de forma independiente.

### Problemas de composición
- **E-4 (H-09):** La máscara circular (`clip-path: circle`) debe persistir durante toda la reproducción; se reaplica en `syncPlayback()`, pero hay riesgo de desincronización tras pausa/reanudación/resize.
- **E-5 (H-10):** El Ambient Light (fondo ampliado y desenfocado) ocupa toda la pantalla y compite con el vídeo circular.
- **E-6:** El portal tiene una posición centrada pero el vídeo (`contain`) deja barras negras que la luz "rellena" con color difuso, ensanchando visualmente el portal.

### Problemas técnicos
- **E-7 (H-07, H-18):** El portal **no se cierra** con "Volver al globo", Escape ni `closeImmersive()`. La capa DOM permanece abierta y pausada.
- **E-8:** El estado de la máquina (`closing`) no se refleja en la UI (sigue mostrando `Pausado.`).
- **E-9:** `immersivePhase` y `immersiveOpen` pueden quedar desincronizados si el cierre no completa (`finish()` no se ejecuta).
- **E-10:** `portalToken++` en `closeImmersive` invalida el portal actual; si `portal.close(finish)` no llama `onComplete`, `finish()` nunca se ejecuta y el estado queda en `closing`.

---

## F. Diagnóstico solar

### Comparación de los tres modos (observación visual)

| Modo | Botón activo | Globo observado | Diferencia visible |
|------|--------------|-----------------|---------------------|
| En vivo | ⏱ En vivo | Luces de ciudad + terminador | Hora real |
| Amanecer | 🌅 Amanecer | Luces de ciudad + terminador | **Ninguna apreciable** (H-05) |
| Atardecer | 🌇 Atardecer | Luces de ciudad + terminador | **Ninguna apreciable** (H-05) |
| Noche | 🌙 Noche | Luces de ciudad + terminador | **Ninguna apreciable** (H-05) |

### Evidencias
- `02-amanecer-1920x1080.png`: modo Amanecer seleccionado, globo con luces de ciudad y terminador.
- `03-atardecer-1920x1080.png`: modo Atardecer seleccionado, globo idéntico.
- `04-noche-1920x1080.png`: modo Noche seleccionado, globo idéntico.

### Causa confirmada
- `TimeController.setMode`: para modos no-live pone `liveSig=false` (congela el instante) pero **no cambia el vector solar**.
- `AtlasBridgeService.setMode`: solo guarda `this.mode` (afinidad). No llama a `engine.setSunDirection`.
- El Sol siempre sigue a `simTime` vía `setSimTime` → `sunDirectionForInstant`.

### Estado lógico vs. resultado visual
- **Estado lógico:** el modo queda guardado (`modeSig`, `bridge.mode`).
- **Resultado visual:** idéntico entre los tres modos (solo cambia la hora congelada si el usuario movió el slider).
- **Problema de sincronización:** `isModeActive` depende de `isLive()`; si el usuario mueve el slider (live=false), la selección visual de modos se vuelve ambigua (H-15).

### Recomendación para Fase 3 (sin implementar)
- Definir qué debe hacer cada modo (fijar un instante representativo, o aplicar un offset al vector solar, o animar el terminador).
- Asegurar que el estado lógico y el visual coincidan.
- Eliminar la "afinidad de luz" si no se consume.

---

## G. Diagnóstico de Ambient Light

### Comportamiento real observado
- **Fuente de iluminación:** frames del `<video>` inmersivo, muestreados a 160×90 (T1) sin `getImageData` del fotograma completo (solo del reducido).
- **Muestreo direccional:** 4 bordes (top/bottom/left/right) con franja del 12 %.
- **Difusión exterior:** exponencial con `mix(12.0, 2.5, uDiffusion)` (difusión 60 % → ~6.2).
- **Intensidad:** 55 % → `uIntensity * 1.6` → ganancia ~0.88 × spill.
- **Desenfoque:** 5 muestras separables, radio `0.7 + (blur/100)*2.2` → 2.3 texels a 72 %.
- **Saturación:** 115 % → `uSaturation = 1.15`.
- **Suavizado temporal:** mezcla `1 - exp(-dt/260)` ≈ 250 ms para asentarse; primer frame entra entero.
- **Flicker:** reducido por la mezcla temporal; el grano de 1 LSB rompe bandas.
- **Sincronización con el vídeo:** `render()` devuelve false si el vídeo está pausado/finalizado; la luz se congela.
- **Comportamiento en pausas/cambios:** la luz se congela (sin transición de salida).
- **Impacto en rendimiento:** T1 muestrea a 30 fps (33 ms), T2 a 15 fps; el canvas se pinta a media resolución. Impacto moderado.

### Problemas identificados
1. **G-1 (H-10):** El fondo ampliado y desenfocado ocupa toda la pantalla y compite con el contenido principal. Causa: composición a pantalla completa + intensidad 55 % + difusión 60 %.
2. **G-2 (H-11):** La luz se congela al pausar el vídeo, sin transición ni feedback.
3. **G-3:** En T3 (móvil) no se analiza (intervalo 0 → usa el póster), por lo que la luz es estática.
4. **G-4:** El reflejo especular bajo el vídeo (`refl` mezclado con `below * 0.32`) puede crear un "espejo" que compite con el portal.
5. **G-5:** La viñeta de pantalla (`1.0 - smoothstep(0.55, 1.0, dv) * 0.30`) oscurece las esquinas, pero no reduce el área de la luz.

### Posibles causas del exceso de espacio
- **Tamaño:** el canvas ocupa toda la pantalla (`width/height` del host), no solo el área alrededor del vídeo.
- **Distribución:** la composición usa `m` (UV reflejada en el borde del vídeo) para extender el color del borde, lo que estira la luz más allá del vídeo.
- **Intensidad:** 55 % con factor 1.6 → ganancia alta.
- **Color:** la saturación 115 % amplifica el croma.
- **Combinación:** todos los anteriores.

---

## H. Matriz de resoluciones

| Resolución | Dispositivo | Distribución | Superposiciones | Recortes | Posición del globo | Legibilidad | Paneles |
|------------|-------------|--------------|-----------------|----------|--------------------|-------------|---------|
| 1920×1080 | Escritorio | Correcta; panel flota a la izquierda | Etiquetas densas sobre el globo | Ninguno visible | Centrado, con viñeta | Buena (etiquetas pequeñas) | Panel Tiempo abierto |
| 1366×768 | Escritorio (portátil) | Panel abierto reduce área del globo | Panel + globo | Ninguno visible | Centrado | Buena | Panel Tiempo abierto |
| 834×1112 | Tablet | Captura inicial (headless, solo estado inicial) | n/a (sin interacción) | n/a | Centrado | n/a | n/a |
| 390×844 | Móvil | Panel abierto invade el globo (H-19) | Etiquetas muy densas | Ninguno visible | Centrado | Reducida por densidad | Panel Tiempo abierto |

**Notas de la matriz:**
- Las capturas a 1366×768, 834×1112 y 390×844 se tomaron con Chrome headless (`--window-size`) porque el `preview resize` del navegador integrado no cambió `window.innerWidth` (siguió en 1920). El headless solo captura el estado inicial (sin interacción completa).
- La captura de 834×1112 (`hl-834x1112-inicial.png`) se tomó en modo headless; no se pudo interactuar (entrar a país, abrir portal) a esa resolución.
- Inspección completa (modos, país, destino, portal, Ambient Light) solo a 1920×1080 con el navegador integrado.

**Evidencias por resolución:**
- 1920×1080: `01-inicial` … `12-despues-close` (12 capturas).
- 1366×768: `13-inicial-1366x768.png` (+ `hl-1366x768-inicial.png`).
- 834×1112: `14-inicial-834x1112.png` (+ `hl-834x1112-inicial.png`).
- 390×844: `15-inicial-390x844.png` (+ `hl-390x844-inicial.png`).

---

## I. Riesgos y dependencias

### Si se modifica el entorno planetario (texturas/shaders)
- **Riesgo:** cambiar la textura nocturna (H-06) puede alterar el terminador, las luces de ciudades y la máscara de océano (derivada del color diurno en el shader).
- **Proteger:** `TEXTURE_LNG_OFFSET = 0.25` (alineación de textura con ejes geo), `wrapS/T = RepeatWrapping`, anisotropía.
- **Dependencia:** el shader deriva el océano del color diurno (`ocean = smoothstep(0.04, 0.22, dayTex.b - max(dayTex.r, dayTex.g)*1.02)`); cambiar la textura diurna puede romper el océano y el relieve.

### Si se modifican los modos solares (H-05)
- **Riesgo:** cambiar `setMode` para que altere el Sol rompe la invariante "la iluminación siempre sigue a simTime" (contrato §4). Hay que decidir si los modos fijan un instante o aplican un offset.
- **Proteger:** `sunDirectionForInstant`, `subsolarPoint`, `applySunDirection` (escriben uniforms en superficie/atmósfera/nubes).
- **Dependencia:** `TimeController` (reloj único), `AtlasBridgeService` (frontera Angular↔motor).

### Si se rediseña el portal (H-07, H-08)
- **Riesgo:** cambiar el cierre (GSAP timeline de 1.6 s) sin entender por qué no completa puede dejar el estado en `closing` indefinidamente. El token (`portalToken`) invalida portales tardíos; un manejo incorrecto puede causar aperturas/cierres cruzados.
- **Proteger:** `ImmersiveMachine` (token, fases), `VideoImmersiveHost` (decodificadores), suspensión inmersiva (`setImmersiveActive`), restauración de cámara (`restoreCamera`).
- **Dependencia:** HLS/decodificación de vídeo (C-01: el canvas debe estar oculto durante el arranque).

### Si se ajusta el Ambient Light (H-10)
- **Riesgo:** cambiar los parámetros por defecto o el tamaño del canvas puede romper la composición (el vídeo en `contain` y el frame UV). El muestreo a 4 bordes y la mezcla temporal dependen del tamaño de muestra.
- **Proteger:** `videoFrameUv` (puro, testeado), `sampleEdgeColors` (puro, testeado), `ambientSampleSize`, `ambientFrameIntervalMs`.
- **Dependencia:** el motor (renderer compartido), el vídeo (readyState ≥ 2).

### Si se cambia la identidad visual (H-01…H-04)
- **Riesgo:** bajo a nivel técnico, pero alto a nivel de producto (navbar global compartida con seccion1/seccion2).
- **Proteger:** no modificar `/seccion1` ni `/seccion2` (restricción). La navbar es compartida; cambiarla afecta a las tres secciones.
- **Dependencia:** `app-routing.module.ts`, `navbar`.

### Si se toca la navegación jerárquica (H-16)
- **Riesgo:** el doble clic tiene tolerancia temporal (`navLastDblClickMs`) y por país; cambiarla puede hacer la entrada a países más o menos sensible.
- **Proteger:** `enterCountry`, `exitToWorld`, `focusDestination`, `saveCamera`/`restoreCamera`.

---

## J. Recomendaciones para la Fase 2

Requisitos que debe cumplir la futura identidad visual (sin desarrollar una propuesta de implementación):

1. **J-1:** Eliminar toda referencia a "Explora República Dominicana" (título, subtítulo, navbar tab, marca) en `/seccion3`. Definir el nombre y el subtítulo de Atlas de Luz.
2. **J-2:** Reemplazar la tipografía Playfair Display y el acento naranja por una paleta y tipografía propias de Atlas de Luz.
3. **J-3:** Reemplazar el fondo radial naranja por un fondo coherente con Atlas de Luz.
4. **J-4:** Decidir el tratamiento de la navbar global (compartida) sin afectar a seccion1/seccion2.
5. **J-5:** Resolver la franja horizontal anómala (H-06): verificar la textura fuente; si es un artifact, regenerar/corregir la textura sin alterar el catálogo.
6. **J-6:** Reducir la densidad de etiquetas de países en vistas amplias y en móvil (H-14); eliminar o reubicar el indicador "scroll" (H-13).
7. **J-7:** Rediseñar el panel lateral (controldeck) para que no invada el globo en móvil (H-12, H-19); considerar colapso por defecto en tablet.
8. **J-8:** El portal debe transmitir un lenguaje arcánico coherente (no acumulación de anillos/partículas). Rediseñar la estética sin copiar la obra de referencia.
9. **J-9:** El portal debe cerrarse de forma fiable (botón, Escape, programático) y el estado de la máquina debe reflejarse en la UI.
10. **J-10:** El Ambient Light debe ocupar menos espacio (no pantalla completa) y reducir intensidad/difusión para no competir con el contenido.
11. **J-11:** Los modos solares deben producir diferencias visuales reales (H-05) o eliminarse si no se implementan.
12. **J-12:** Resolver las advertencias de presupuesto de build (H-17) sin romper funcionalidad.
13. **J-13:** Asegurar que `/seccion1` y `/seccion2` no presenten regresiones tras cualquier cambio (inspección visual).

---

## K. Estado de validación

### Qué se inspeccionó
- Estructura de archivos: `src/app/pages/seccion3`, `atlas/`, subdirectorios `engine`, `core`, `immersive`, `modes`, `bridge`.
- Código clave leído: `seccion3.ts/html/scss`, `atlas-globe.ts`, `globe-engine.ts`, `solar-engine.ts`, `light-classifier.ts`, `time-controller.ts`, `atlas-bridge.service.ts`, `sun-light.ts`, `scene-builder.ts`, `globe-material.ts`, `portal-overlay.ts`, `ambient-light.ts`, `immersive-machine.ts`, `atlas-globe.spec.ts`.
- Navegador integrado (preview): se abrió `http://127.0.0.1:49337/seccion3` y se interactuó (modos, país, destino, portal, Ambient Light). Resolución efectiva 1920×1080.
- Chrome headless con `--window-size` para 1366×768, 834×1112 y 390×844 (solo estado inicial).
- Análisis de píxeles de las texturas (PowerShell + System.Drawing): `earth-day-3840.jpg`, `earth-night-3840.jpg`, `earth-clouds-2048.jpg`.

### Pruebas ejecutadas
- `npx tsc --noEmit -p tsconfig.app.json` → **sin errores** (exit 0).
- `npx ng build` → **compila** (exit 0) con 2 advertencias de presupuesto (H-17) y 1 de CommonJS (suncalc).
- `npx ng test --watch=false` → **206 tests pasan** (28 archivos), incluidos 20 de `atlas-globe.spec.ts`. Advertencias de jsdom (WebGL/Canvas no disponibles) esperadas.
- `curl` a `/seccion1`, `/seccion2`, `/seccion3` → HTTP 200.

### Inspecciones visuales con el navegador integrado (requisito cumplido)
- Vista inicial del planeta (1920×1080).
- Panel lateral abierto (Tiempo).
- Modos Amanecer, Atardecer, Noche (seleccionados y observados).
- Entrada a país (Francia) y navegación (MUNDO > Francia).
- Destino seleccionado (París) sin abrir vídeo.
- Portal durante la formación (captura 07).
- Portal durante la reproducción (captura 08).
- Portal durante la salida (captura 09).
- Ambient Light en funcionamiento (capturas 08–09, fondo difuso).
- Composición en escritorio (1920×1080) y móvil (390×844, captura 15).

### Inspecciones pendientes y por qué
- **Interacción completa a 1366×768, 834×1112 y 390×844:** el `preview resize` del navegador integrado no cambió `window.innerWidth` (siguió en 1920); se usó Chrome headless, que solo permite estado inicial (sin interacción). Pendiente: repetir la auditoría interactiva a esas resoluciones con un harness que controle el tamaño de viewport (p. ej., Playwright/Puppeteer) o con el navegador integrado cuando soporte resize real.
- **Ambient Light a resoluciones menores:** no se probó el Ambient Light en móvil/tablet por la misma limitación.
- **Portal a resoluciones menores:** idem.
- **Causa raíz del cierre del portal (H-07):** no se pudo determinar con la inspección disponible; requiere depuración con breakpoints/consola en el navegador integrado (timeline GSAP, token). Documentado como hipótesis.
- **Franja horizontal (H-06):** la causa en la textura es hipótesis; no se verificó si la banda aparece también en la textura 1280 (T2/T3) ni si el shader la amplifica. Pendiente: comparar con `earth-day-1280.jpg` y `earth-night-3840.jpg` a nivel de píxeles en la banda correspondiente.

### Confirmación de no modificación
- No se modificó ningún archivo de código, estilos, configuración ni recursos del proyecto.
- No se instaló, actualizó ni eliminó ninguna dependencia.
- No se alteró el catálogo de 50 destinos ni las asociaciones vídeo-destino.
- No se modificaron vídeos.
- No se realizaron commits, push ni despliegues.
- Los únicos archivos añadidos son este informe y las capturas en `evidencia-fase1-auditoria/`.
- El estado de Git del proyecto (modificaciones preexistentes) no fue alterado por esta auditoría.

---

## Resumen de cierre (formato §12)

1. **Total de hallazgos:** 20 (H-01 a H-20).
2. **Por gravedad:** Crítica: 2 (H-05, H-07). Alta: 7 (H-01, H-02, H-04, H-06, H-08, H-10, H-18). Media: 7 (H-03, H-09, H-11, H-12, H-14, H-15, H-19). Baja: 4 (H-13, H-16, H-17, H-20).
3. **Problemas heredados de Explora RD:** 9 (sección C).
4. **Estado del entorno planetario:** funcional pero con franja horizontal anómala en la textura nocturna (H-06) y bandas dispersas en la diurna (H-20). Texturas, shaders, atmósfera, nubes y estrellas conservables.
5. **Estado de los tres modos solares:** visualmente indistinguibles (H-05). Solo congelan el reloj y guardan afinidad; el Sol no cambia.
6. **Estado del portal:** no se cierra con los mecanismos estándar (H-07); estética no transmite la inspiración buscada (H-08); máscara circular con riesgo de desincronización (H-09).
7. **Estado de Ambient Light:** técnico funcional, pero composición excesiva (pantalla completa, intensidad 55 %, difusión 60 %) que compite con el contenido (H-10); se congela al pausar (H-11).
8. **Problemas de interfaz y navegación:** panel lateral invade el globo en móvil (H-12, H-19); indicador "scroll" invade el área principal (H-13); etiquetas densas (H-14); estado de modos frágil (H-15); doble clic sensible (H-16).
9. **Resultado de las pruebas:** tsc sin errores; build compila con 2 advertencias de presupuesto; 206/206 tests pasan.
10. **Inspecciones visuales con navegador integrado:** realizadas (vista inicial, panel, modos, país, destino, portal formación/reproducción/salida, Ambient Light, escritorio/móvil).
11. **Inspecciones pendientes:** interacción completa a 1366×768/834×1112/390×844; causa raíz del cierre del portal; verificación de la banda en texturas 1280.
12. **Confirmación:** no se modificó ningún archivo del proyecto.

---

*Fin del informe — Fase 1. Pendiente de revisión y aprobación del usuario antes de avanzar a Fase 2.*
---

## L. Auditoría complementaria (inspección pendiente)

### L.1 H-07 — Cierre del portal: resultado de la investigación

- **Estado:** Hipótesis refinada (no confirmada como causa única ni como defecto del producto).
- **Evidencia concreta:**
  - Reproducción en el navegador integrado a 1920×1080: al llamar `closeImmersive()`, `phase` pasó a `closing`, `portalToken` se incrementó, `closeToken` se asignó y `portal.close(finish)` creó un timeline GSAP de 1.65 s con `onComplete = finish`.
  - Mientras `document.visibilityState === 'hidden'` (pestaña en segundo plano), el timeline **no avanzó**: el tiempo del timeline padre (global) quedó congelado en el valor de creación y `_time` del `closeTl` permaneció en 0; `isActive() === false`.
  - Tras ~5 s (al reactivarse el ticker), el timeline completó, `finish()` se ejecutó, `portal.destroy()` se invocó, `phase='idle'`, `immersiveOpen=false`, `portal=null`.
  - En jsdom (tests), el cierre reporta `phase !== 'immersive'` pero no verifica el desmontaje visual; los tests pasan porque no hay WebGL/vídeo real ni ticker GSAP activo.
- **Archivos/componentes:** `atlas-globe.ts` (`closeImmersive`, cierre `finish`), `portal-overlay.ts` (`close`, timeline), `immersive-machine.ts` (`beginClose`/`finishClose`).
- **Causa raíz demostrada (parcial):** la dependencia del ticker de GSAP (requestAnimationFrame) hace que, con la pestaña no visible, la animación no avance y el portal permanezca abierto hasta que el ticker se reactive. No se pudo demostrar una causa independiente del entorno en pestaña visible; no se modificó código.
- **Consecuencia visual/funcional:** en uso real con la pestaña visible, el cierre debería completarse; en pestañas en segundo plano o con rAF pausado, el portal puede quedar abierto.
- **Fase:** Fase 3 (portal). Recomendación (sin implementar): añadir un fallback basado en `setTimeout` y hacer el desmontaje idempotente.

### L.2 H-06 — Franja horizontal: resultado de la investigación

- **Estado:** Confirmado (defecto en el recurso original).
- **Evidencia concreta:**
  - Análisis de píxeles (System.Drawing) de `earth-night-3840.jpg`: 85 filas consecutivas (1549–1633, ~55°–63° S) con luminancia media ≈ 4 y desviación < 2.
  - `earth-day-3840.jpg`: banda uniforme de baja luminancia en filas 1555–1631.
  - `earth-day-1280.jpg` (640 px de alto): banda uniforme en filas 519–537 (latitud equivalente, factor de escala 3).
  - La banda aparece en ambas resoluciones del recurso diurno y en el nocturno, a la misma latitud. No es un defecto de renderizado: el shader solo muestrea `uNightMap`/`uDayMap`; `wrapS/T = RepeatWrapping`; la anisotropía no genera bandas.
  - `globe-material.ts` y `globe-engine.ts` no generan la banda; `TEXTURES` asigna el mismo archivo en T0–T3.
- **Archivos/componentes:** `public/media/atlas/texturas/earth-night-3840.jpg`, `earth-day-3840.jpg`, `earth-day-1280.jpg`; `globe-material.ts` (sampler `uNightMap`); `globe-engine.ts` (`TEXTURES`, `prepareTexture`).
- **Causa raíz demostrada:** el recurso fuente (textura) contiene una región deliberadamente oscurecida/uniforme. No es CSS ni shader.
- **Consecuencia visual/funcional:** banda oscura horizontal visible en el hemisferio sur del globo en todas las resoluciones de textura.
- **Fase:** Fase 2/3 (entorno planetario).

### L.3 Inspección tablet y móvil (834×1112 y 390×844)

- **Método:** navegador integrado con `resize` real (`window.innerWidth` cambió correctamente a 390 y 834 en esta sesión). Interacción limitada por el ticker (pestaña oculta).
- **Resultados:**
  - 390×844: panel Lugares/Tiempo abierto por defecto invade el globo (H-12, H-19). Etiquetas de países densas (H-14). La navegación MUNDO→PAÍS funciona (Francia, París listado). El globo se centra.
  - 834×1112: no se pudo completar la interacción (portal) por el mismo motivo del ticker; layout inicial correcto, globo centrado.
  - Los modos solares (Amanecer/Atardecer/Noche) no cambian la iluminación en ninguna resolución (H-05), confirmado por código y por observación.
- **Limitaciones:** con la pestaña en segundo plano, las animaciones (portal, Ambient Light) no avanzan; las observaciones de estado inicial son válidas para layout pero no para animaciones.

### L.4 Inspección funcional complementaria

- Navegación mundo↔país: funcional (`goToCountry`, `goToWorld`, `VOLVER AL MUNDO`). Doble clic sensible (H-16).
- Selección/deselección de destinos: funcional (tarjeta `DESTINO SELECCIONADO`, botones `Ver en el globo / Ver vídeo / Quitar selección`).
- Controles solares: Amanecer/Atardecer/Noche congelan el reloj y guardan afinidad; sin diferencia visual (H-05, H-15).
- Formación del portal: prólogo 2.15 s, revelación con máscara circular persistente (`clip-path: circle`). Riesgo de desincronización (H-09).
- Reproducción inmersiva: HLS nativo, estado `playing` alcanzado. Ambient Light se adjunta.
- Persistencia de la máscara: `refreshMask()` en `syncPlayback()`. Riesgo tras pausa/reanudación/resize (H-09).
- Integración Ambient Light: funciona (muestreo 160×90, 4 bordes, mezcla temporal). Composición excesiva (H-10). Se congela al pausar (H-11).
- Paneles: Tiempo/Lugares/Mapa separados, sin duplicar controles. Panel flota (no cambia el tamaño del globo).

### L.5 Matriz de inspección por resolución (actualizada)

| Resolución | Layout | Interacción probada | Animaciones | Limitación |
|------------|--------|---------------------|-------------|------------|
| 1920×1080 | Correcto | Modos, país, destino, portal, Ambient Light | Portal abre y cierra (ticker se reactivó al final) | Pestaña oculta throttles rAF |
| 1366×768 | Panel reduce área | Solo inicial | No probadas | Solo estado inicial |
| 834×1112 | Globo centrado | Navegación, panel | No probadas | Ticker pausado |
| 390×844 | Panel invade globo | Navegación, Lugares | No probadas | Ticker pausado |

### L.6 Cuestiones todavía pendientes

1. Confirmar H-07 en pestaña visible (no se pudo en este entorno).
2. Verificar la banda H-06 en la textura nocturna a 1280 (no existe archivo 1280 night; T2/T3 usan la 3840).
3. Inspección completa del portal (formación/reproducción/salida) a 1366/834/390 con animaciones.
4. Ambient Light a resoluciones menores.
5. Causa raíz exacta del cierre del portal si no es solo el ticker.

### L.7 Dictamen: ¿cumple la Fase 1 los criterios de aceptación?

Parcialmente. Se completó la auditoría estática, el análisis de texturas (H-06 confirmado) y la inspección de layout a 4 resoluciones. H-07 se refinó (hipótesis del ticker rAF) pero no se confirmó en pestaña visible. Los criterios de aceptación requieren evidencias de interacción completa a 834 y 390, que no se lograron por la limitación del entorno (pestaña oculta pausa rAF). Se recomienda repetir la auditoría interactiva con la pestaña en primer plano o con un harness headless con virtual-time, antes de cerrar la Fase 1. No se inició la Fase 2.

### Confirmación de no modificación (complementaria)

- No se modificó ningún archivo de código, estilos, configuración ni recursos del proyecto.
- Los únicos cambios son la adición de esta sección L al informe y las evidencias técnicas (análisis de píxeles) documentadas arriba.
- No se realizaron commits, push ni despliegues.
