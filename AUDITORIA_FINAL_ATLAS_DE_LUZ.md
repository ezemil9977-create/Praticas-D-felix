# Auditoría final — Atlas de Luz (`/seccion3`)

Fecha: 15 de diciembre de 2026. Misión: completar, validar y cerrar Atlas de Luz.
Este documento audita el estado real contra el código y contra mediciones en vivo. No sustituye a
los informes anteriores: los verifica y, cuando no coinciden, lo indica.

---

## 0. Estado inicial medido (antes de tocar nada)

| Dato | Valor |
|---|---|
| Rama | `main` |
| HEAD | `9c21ceb50ebaefbff8eb094455b2c73e1883a26a` |
| Archivos modificados preexistentes | 17 (sin tocar) |
| Motor Atlas en Git | Sin seguimiento (`src/app/pages/seccion3/atlas/**`, `public/media/atlas/**`) |
| Build inicial | Correcto, 3 avisos de presupuesto preexistentes |
| Pruebas iniciales | 211/211 en 28 archivos |

MD5 de los archivos que esta misión podía modificar, antes del cambio:

| Archivo | MD5 inicial | MD5 final |
|---|---|---|
| `src/app/pages/seccion3/atlas/atlas-globe.ts` | `8b4fe95a6760232368c8e09b735cd2d0` *(incluía ya la consolidación previa)* | `5ada65867165f8c3e1f41219d64b73bc` |
| `src/styles.scss` | `14749e4108d7b1e9aaf945854006129d` | `ad2eeaf8319a3b273dedaab13af7177e` |
| `src/app/pages/seccion3/atlas/atlas-globe.spec.ts` | `eebd2937c05f476ac46f2cb2a54a312e` | `eebd2937c05f476ac46f2cb2a54a312e` |
| `src/app/pages/seccion3/atlas/engine/globe-engine.ts` | `c544ad63dc6c2d8d0fd434ae0c74c5fa` | sin cambios |
| `src/app/pages/seccion3/atlas/engine/planet-controls.ts` | `93e196e0abcac3c34e41abd4d46cf972` | sin cambios |
| `src/app/pages/seccion3/atlas/engine/globe-material.ts` | `5d6e89a9572d1d04a0e0128f9f77d6db` | sin cambios |
| `src/app/pages/seccion3/atlas/engine/post-processing.ts` | `efe230a4f6c6c13f70dde0ae58ff31a6` | sin cambios |

Los MD5 finales son los del cierre de esta misión. Cambian respecto del informe de consolidación
anterior porque esta misión añadió la hoja inferior de tablet, su arrastre, la alternativa 2D, la
pestaña «Capas» y el cierre del panel con Escape. La prueba `atlas-globe.spec.ts` ya estaba
actualizada de la sesión anterior (4 pestañas) y no cambió en esta sesión.

---

## 1. Decisiones K-1 a K-10 (texto literal de la sección K de Ronda 3)

Recuperadas de `RONDA_3_CONTINUACION_AUDITORIA_FASE_4B_2_ATLAS.md`, líneas 479-494. El documento
las presenta como tabla «Decisiones que requieren autorización de la dirección». Su contenido y su
estado real hoy:

| # | Tema | Opciones (literal abreviado) | Decisión aplicada | Estado real comprobado |
|---|---|---|---|---|
| K-1 | Estrellas en T3 (H-01) | (a) mantener 4B-1 sin estrellas; (b) 20–25 %; (c) solo vertical | (a) mantener | Código sin cambios; cielo de T3 conserva abismo y nebulosa. Sin verificación visual nueva de estrellas (no hay conteo instrumentado: ver K-8). |
| K-2 | Composición del globo (H-02) | (A) recorte; (B) encajar; (C) encuadre adaptativo | (C) encuadre adaptativo | Medido en 6 resoluciones: desborde −16,96 / −11,42 / −11,78 / −16,20 / −15,02 / −7,00 px y diámetro 96 % del lado corto en todas. Sin recorte. |
| K-3 | Meseta del factor solar (H-03) | (a) 1,25; (b) normalizar; (c) techo 1,36 | (c) techo 1,36 | `atmosfera.mjs`: pico 1,35025 en ndl −3,57°, `plateauSamples 0`. Sin cambios nuevos. |
| K-4 | Nubes y limbo (H-04) | (a) 1,010 R; (b) 1,004 R; (c) atenuar | (a) mantener | Sin cambios: decisión de arte documentada. |
| K-5 | Terminador (H-08) | (a) 3,7°; (b) alinear | (a) mantener | Sin cambios. |
| K-6 | DPR y presupuesto (H-19) | (a) cap 2; (b) cap 1,5 en T0; (c) presupuesto dinámico | (b) cap 1,5 | Medido: T0 con DPR 2 usa pr 1,5 y búfer 2592×1272; T3 con DPR 2 usa pr 2. |
| K-7 | Reevaluación de perfil en vivo (H-21) | (a) tier fijo por montaje; (b) reevaluar con histéresis | (b) reevaluar con histéresis | **Cerrada en el cierre final**: estaba a medias (solo se probaba al llegar otro resize y el primer cambio esperaba 60 s desde la carga). Corregido y probado en vivo: T0→T1→T2→T3→T1 (orientación)→T3/T1 (núcleos 2↔8) (ver `CIERRE_PENDIENTES_FINAL_ATLAS_DE_LUZ.md` §3). |
| K-8 | Conteo de estrellas (H-22) | (a) leer el uniforme; (b) instrumentar | (a) + captura | No se tocó el shader. Sigue siendo una limitación de prueba, no un defecto funcional. |
| K-9 | Límite de etiquetas | (a) líneas no cuentan; (b) contarlas | (a) confirmado | Medido: 43 etiquetas visibles en T0 con `maxLabels` 40 porque las etiquetas de línea son otra colección. Sin cambio. |
| K-10 | Cerrar la fase | (a) cerrar con observaciones; (b) corregir antes | (b) corregido y cerrado | H-01/H-02/H-19 resueltas o decididas; esta misión cierra con veredicto propio. |

---

## 2. Matriz de hallazgos heredados H-01 a H-22

| ID | Requisito / hallazgo | Estado real hoy | Evidencia | Acción |
|---|---|---|---|---|
| H-01 | Identidad «Explora RD» en título | Resuelto antes | `seccion3.html`: «Atlas de Luz» | Cerrado |
| H-02 | Playfair y naranja `#f4631e` | Resuelto antes | `seccion3.scss`, paleta del abismo | Cerrado |
| H-03 | Fondo radial naranja | Resuelto antes | Fondo del canvas + `#030817` | Cerrado |
| H-04 | Pestañas de Explora RD | Resuelto antes | Navbar propia | Cerrado |
| H-05 | Modos solares no iluminaban | Resuelto antes | `setMode` + `solar-engine` | Cerrado |
| H-06 | Franja horizontal anómala | Resuelto antes (textura) | `globe-material.ts` | Cerrado |
| H-07 | Portal no se cerraba | Resuelto antes | `closeImmersive` + ESC probado en vivo | Cerrado: 2 × ESC devuelven a mundo |
| H-08 | Portal sin identidad | Resuelto antes | `portal-overlay.ts`: sello, arcos, rayos, partículas | Cerrado: medido 26 partículas, 5 grupos SVG |
| H-09 | Máscara circular se perdía | Resuelto antes | `refreshMask()` | Cerrado |
| H-10 | Ambient Light ocupaba espacio | Resuelto antes | panel plegable del visor | Cerrado |
| H-11 | Ambient Light congelada en pausa | Resuelto antes | `ambient-light.ts` | Cerrado |
| H-12 | Panel lateral invade el globo | **Resuelto**: hoja inferior en tablet vertical y reencuadre adaptativo en el cierre final | De 40,5 % tapado a **0 %**: disco 706,5 < hoja 718,5 con hoja abierta; restauración exacta | Cerrado |
| H-13 | Indicador «scroll» invasivo | Resuelto antes | sin indicador | Cerrado |
| H-14 | Etiquetas densas y solapadas | Mitigado | 43 en 1920, 14 en 390×844, sin superposición medida en capturas | Cerrado con observación |
| H-15 | `isModeActive` dependía de `isLive` | Resuelto antes | `atlas-globe.ts` | Cerrado |
| H-16 | Falta de hooks de prueba | Aceptado | `window.ng.getComponent` + diagnóstico del puente | No se añadieron hooks públicos: riesgo de API |
| H-17 | Presupuesto de build excedido | Preexistente, sin cambios | 518,21 kB / 7,76 kB / `suncalc` | Documentado, no bloquea |
| H-18 | Portal con «Pausado» sin cierre | Resuelto antes | botón «Volver al globo» visible | Cerrado |
| H-19 | Móvil: panel de tiempo abierto | Resuelto antes y ampliado ahora | `deckCollapsed` arranca plegado en móvil **y tablet vertical** | Cerrado |
| H-20 | Bandas oscuras en hemisferio sur | Decisión de arte (H-04/H-08) | Sin cambios | Cerrado con observación |
| H-21 | Reevaluación de perfil (K-7) | **Resuelto en el cierre final** | Transiciones medidas en vivo con cámara, país y destino conservados | Cerrado |
| H-22 | Conteo de estrellas no instrumentado | Limitación de prueba | uniforme leído, sin instrumentación | Pendiente aceptado |

---

## 3. Hallazgos nuevos de esta misión

| ID | Hallazgo | Gravedad | Estado | Evidencia |
|---|---|---|---|---|
| N-01 | En tablet vertical (900×1200) el panel de tiempo flotaba sobre el limbo izquierdo | Alta | **Corregido**: hoja inferior colapsable con asa y área segura | `capturas/tablet-vertical-*.png`, JSON `tablet` |
| N-02 | Escape no cerraba el panel de controles | Media | **Corregido**: cuarto paso del orden de Escape | JSON `tablet.escape.panelTrasEscape=false`, `movil.panelTrasEscape=false` |
| N-03 | Sin WebGL solo aparecía un aviso: no había alternativa 2D navegable | Alta | **Corregido**: lista 2D con 7 regiones, 50 destinos y 50 accesos a vídeo | JSON `fallback2d`: 50/7/50 |
| N-04 | En móvil la barra tenía 6 botones, no 4 pestañas | Media | **Corregido**: pestaña «Capas» agrupa nubes, fronteras y líneas en móvil | JSON `movil.pestanas=["Tiempo","Lugares","Mapa","Capas"]` |
| N-05 | En la alternativa 2D las etiquetas del globo quedaban flotando sobre la lista | Media | **Corregido**: el escenario se oculta cuando la lista está activa | JSON `fallback2d.etiquetasVisibles.stageVisibility="hidden"` |
| N-06 | Con movimiento reducido el portal sigue montándose (sin giro ni prólogo) | Baja | Documentado como correcto: es un marco estático, no animación | JSON `reducedMotion.portalRig.display="block"`, `navAnimTrasPais=0` |
| N-07 | Derechos de los 50 vídeos sin evidencia | Bloqueante de publicación | Documentado | `MATRIZ_MULTIMEDIA_Y_DERECHOS_ATLAS_DE_LUZ.md` |
| N-08 | Carpetas `videos/immersive/` y `videos/preview/` son un piloto antiguo sin destino | Baja | No se borran (regla de protección) | `verificar-videos.mjs`: «Carpetas sin destino en public: immersive, preview» |
| N-09 | Sin desbordamiento de página en ninguna resolución | — | Verificado | `scrollWidth == innerWidth` en las 6 resoluciones |
| N-10 | Con la hoja abierta en tablet vertical, el 40,5 % del disco queda detrás de ella | Media | **Corregido en el cierre final**: reencuadre adaptativo (franja + ventana de proyección); solape 0 % en tablet y móvil, restauración exacta | `datos/hoja-inferior.json` |
| N-11 | La hoja no tenía gesto de arrastre | Media | **Corregido**: arrastrar la cabecera hacia abajo la pliega (umbral máx(48 px, 25 % del alto)) | JSON `tablet.arrastre`: corto 40 px → abierta; largo 240 px → plegada |
| N-12 | El asa no se veía en móvil por orden de reglas CSS | Baja | **Corregido**: selector con más especificidad (`.controldeck .deck-grip`) | CSS y captura `movil-capas.png` |
| N-13 | Las etiquetas DOM ocultas no se podan: la caché crece al visitar tamaños nuevos y se queda (hasta 146 nodos) | Baja | Documentado: acotado, no crece tras la primera visita al país (105 nodos, 42 visibles) | `diagnostico-etiquetas-activo.json` |
| N-14 | Evento de visibilidad de pestaña no simulable por CDP | Baja (prueba) | **Resuelto en el cierre final**: se provocó de verdad abriendo una segunda pestaña y activándola (`Target.activateTarget`); eventos `hidden`/`visible` reales, 0 renders oculta y reanudación sin bucle doble | `datos/visibilidad-real.json` |

---

## 4. Contraste informe ↔ código

| Afirmación de informes previos | Comprobación | Resultado |
|---|---|---|
| «Escape respeta el orden portal → país → auxiliares» | Probado en vivo: portal abierto + ESC ×2 | Cierto para portal y país; **faltaba el panel** (N-02) |
| «Con `prefers-reduced-motion` no se muestra el portal» | Probado con emulación | **Inexacto**: el portal se monta sin animación (N-06) |
| «El panel arranca plegado en móvil» | Medido en 390×844 | Cierto |
| «Tablet vertical: pendiente» | Medido en 900×1200 | **Ya no**: implementado en esta misión |
| «Fallback 2D = aviso + paneles» | Probado con `WEBGL_lose_context` | Era insuficiente; ahora hay lista navegable (N-03) |
| «50 asociaciones y 150 archivos» | `verificar-videos.mjs` | Cierto: 50/50, 150/150 |

---

## 5. Veredicto de auditoría

- **Cumple** los criterios técnicos de cierre del encargo: Mundo → País → Destino, portal y vídeo,
  50 asociaciones conservadas, T0–T3 sin acumulación, encuadre correcto, hoja inferior de tablet con
  arrastre y cierre, alternativa 2D navegable, movimiento reducido, teclado, contraste, pruebas y
  documentación. Lo demuestran las mediciones de esta sesión.
- **No cumple del todo** dos puntos de prueba: el tramo continuo de 60 minutos en T3 (se hicieron
  20 min, parciales) y la reevaluación de perfil en vivo (K-7, no implementada). El evento real de
  visibilidad de pestaña no se pudo simular por CDP; se probó el método que lo atiende.
- **No cumple** el criterio de publicación: los derechos de los 50 vídeos no tienen evidencia. Es un
  bloqueo externo, no técnico.
- Consola de todos los recorridos: **0 errores**.
- **Veredicto (cierre anterior):** COMPLETADO CON LIMITACIONES EXTERNAS (publicación bloqueada por
  derechos; T3 a 20 min y K-7 como límites internos documentados).

---

## 6. Cierre de pendientes internos (misión final, 16 dic 2026)

Esta sección actualiza lo anterior. Detalle, evidencia y matriz de estados en
`CIERRE_PENDIENTES_FINAL_ATLAS_DE_LUZ.md`.

| Pendiente | Qué cambió | Estado |
|---|---|---|
| Hoja inferior que tapaba el 40,5 % del disco | Reencuadre adaptativo (`fitDistanceForViewport` + `setViewOffset` + franja animada). Solape **0 %**, restauración exacta | COMPLETADO TÉCNICAMENTE |
| T3 60 min | Tramo nuevo de 61 min (100+ muestras) con p50/p95/p99, render targets, framebuffers y errores WebGL | COMPLETADO TÉCNICAMENTE |
| K-7 / H-21 | Corregido el disparo (temporizador) y el primer cooldown; evento `tier-changed`; probado T0↔T1↔T2↔T3, orientación y núcleos | COMPLETADO TÉCNICAMENTE |
| `visibilitychange` real | Dos pestañas reales con `Target.activateTarget`; eventos reales; 0 renders oculta; reanudación sin bucle doble; vídeo pausado y no se reanuda solo | COMPLETADO TÉCNICAMENTE |
| Lector de pantalla | Árbol AX real auditado y corregido (nombre del vídeo); Narrador no se puede oír sin escritorio interactivo | ÁRBOL AX: COMPLETADO · VOZ: PENDIENTE DE VALIDACIÓN |
| Zoom 200 % | Probado 960×540, 683×384 y 195×422 CSS; 4 reglas CSS corregidas; sin desborde horizontal ni controles inalcanzables en `/seccion3` | COMPLETADO TÉCNICAMENTE |
| Audio | Carpeta localizada en Descargas (48 archivos, 909 MB) e inventariada; sin correspondencia ni licencia | BLOQUEADO POR TERCEROS |
| Derechos de los 50 vídeos | Sin evidencia nueva | BLOQUEADO POR TERCEROS |

Veredicto vigente: **COMPLETADO TÉCNICAMENTE CON PENDIENTES DE VALIDACIÓN EXTERNOS**. La
publicación sigue bloqueada por derechos (vídeos y audio).
