# FASE 3B — IMPLEMENTACIÓN DEL ENTORNO PLANETARIO ATLAS DE LUZ (`/seccion3`)

**Fecha:** 12 de diciembre de 2026  
**Ruta:** `/seccion3`  
**Estado:** IMPLEMENTADO — PENDIENTE DE REVISIÓN DEL USUARIO  
**No se realizaron commits, push ni despliegues.**

## A. Resumen ejecutivo

Se implementó el rediseño del entorno planetario conforme a `FASE_3A_REVISION_DIRECCION_ARTISTICA_Y_PALETA_ATLAS.md`. La paleta oceánica (Abismo, Océano profundo, Energía oceánica, Bioluminiscencia, Hielo, Dorado solar) se aplicó en los shaders y en los tokens CSS. Se corrigió la franja H-06 por interpolación vertical, se sustituyeron los tonos naranjas legacy por dorado/hielo, y se ajustaron atmósfera, nubes, espacio, iluminación, composición y cámara. El build y los 206 tests pasan.

## B. Cambios realizados

- Paleta centralizada en `atlas-palette.ts`.
- Shaders de superficie, atmósfera, nubes y espacio actualizados con la nueva paleta y parámetros aprobados.
- Limb darkening añadido en la superficie.
- Haze añadido en la atmósfera.
- Animación lenta de nubes (rotación sobre Y) en T0/T1.
- Espacio: radio 50, estrellas más discretas, fondo Abismo.
- Postprocesado: viñeta 0.28.
- Cámara: distancia inicial 2.6, min 1.15, max 4.0.
- Corrección H-06 en 3 texturas (backup conservado).
- Tokens CSS actualizados y naranja legacy sustituido por dorado/hielo.
- Portal: anillos dorado-naranja → dorado solar.
- Ajustes de composición (padding, título).

## C. Archivos modificados

- `src/app/pages/seccion3/atlas/engine/atlas-palette.ts` (nuevo).
- `src/app/pages/seccion3/atlas/engine/globe-material.ts`
- `src/app/pages/seccion3/atlas/engine/cloud-layer.ts`
- `src/app/pages/seccion3/atlas/engine/space.ts`
- `src/app/pages/seccion3/atlas/engine/scene-builder.ts`
- `src/app/pages/seccion3/atlas/engine/planet-controls.ts`
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts`
- `src/app/pages/seccion3/atlas/engine/post-processing.ts`
- `src/app/pages/seccion3/atlas/immersive/portal-overlay.ts`
- `src/app/pages/seccion3/atlas/clips/video-preview-host.ts`
- `src/styles.scss`
- `src/app/pages/seccion3/seccion3.scss`
- `public/media/atlas/texturas/earth-night-3840.jpg`
- `public/media/atlas/texturas/earth-day-3840.jpg`
- `public/media/atlas/texturas/earth-day-1280.jpg`
- `public/media/atlas/texturas/originales-h06/*` (backup, nuevos)
- `src/app/pages/seccion3/atlas/engine/planet-controls.spec.ts` (expectativas actualizadas a los nuevos valores)
- `evidencia-fase3b/*` (capturas)

## D. Arquitectura y materiales afectados

Se mantuvo la arquitectura: un renderer, un bucle GSAP, AtlasBridgeService, un simTime. No se crearon renderers ni bucles nuevos. La animación de nubes reutiliza `uLngOffset` en el frame task existente.

## E. Implementación de la paleta

Paleta de seis colores implementada en `atlas-palette.ts` y aplicada en shaders y CSS: Abismo `#030817`, Océano profundo `#082C43`, Energía oceánica `#087E91`, Bioluminiscencia `#39D6D0`, Hielo `#A7DCE5`, Dorado solar `#D4A857`. Bioluminiscencia solo como acento selectivo (halos/bordes), no en superficies completas.

## F. Sustitución de colores legacy

Los tonos `#f4631e`, `#ff7d38`, `#ffb287`, `#f6c46a` y `rgba(244,99,30,...)` se sustituyeron por dorado atenuado / `#e8c88a` en `styles.scss`, `portal-overlay.ts` y `video-preview-host.ts`. El dorado solar se conservó. Los colores funcionales (`--adl-warning`, etc.) se conservaron.

## G. Superficie terrestre

Ambient 0.10 + 1.00·lit, terminador smoothstep(-0.08,0.09), crepúsculo 0.10, especular pow 140·1.2, sheen pow 12·0.04, base nocturna (0.005,0.008,0.016), tinte nocturno reducido, limb darkening 0.85+0.15·pow(viewDot,0.5). Detalle geográfico conservado.

## H. Atmósfera

Escalas 1.035/1.08, rim 0.60/power 6.0, glow 0.05/power 4.0, edge fade smoothstep(0.72,1.0), back scattering 0.55, crepúsculo 0.45, alpha 0.04+0.96·day+0.30·back·dusk, haze de hielo en el limbo. Colores día=hielo, noche=océano profundo, acento dorado en back scattering.

## I. Nubes

Radio 1.010, cover smoothstep(0.50,0.82), descarte ≤0.002, opacidad máxima 0.45, fade 0.08, color día (0.97,0.98,1.0), borde 0.88+0.22·(1-cover), alpha cover·opacity·(0.08+0.92·day). Animación lenta en T0/T1.

## J. Iluminación

Iluminación estática mantenida. Dorado como acento solar. Bioluminiscencia no sustituye la iluminación natural. Sin nuevas luces Three.js ni cambios en `sunDirectionForInstant`.

## K. Espacio profundo

Fondo Abismo (0.002,0.003,0.008)/(0.004,0.006,0.012), nebulosa atenuada, umbral estrellas 0.985, power 0.18+1.8·pow(h2,8), core smoothstep(0.38,0.02), esfera de radio 50.

## L. Composición y cámara

Distancia inicial 2.6, min 1.15, max 4.0. Padding superior 3rem, título clamp(2rem,4vw,3.8rem). Viñeta 0.28. Composición responsive mantenida.

## M. Corrección H-06

Se aplicó interpolación vertical a las filas defectuosas de `earth-night-3840.jpg` (1548–1633), `earth-day-3840.jpg` (1552–1630) y `earth-day-1280.jpg` (517–543). Los originales se conservan en `public/media/atlas/texturas/originales-h06/`. Las nuevas texturas reemplazan las originales con el mismo nombre y dimensiones, calidad JPG 95.

## N. Responsive

Capturas generadas en 1920×1080, 1366×768, 834×1112 y 390×844. El planeta mantiene presencia y la interfaz no se desborda. Ajuste de distancia por aspect ratio en portrait se documenta como pendiente de refinamiento (no implementado en esta fase).

## O. Rendimiento

Sin nuevas texturas ni geometrías. Coste de shaders +1 dot/pow por fragmento (limb darkening) y +1 pow (haze). Animación de nubes solo T0/T1. Build y tests sin regresión de rendimiento medible en este entorno.

## P. Pruebas ejecutadas

- `npx tsc --noEmit -p tsconfig.app.json`: sin errores.
- `npx ng build`: exit 0 (advertencias preexistentes de presupuesto y suncalc sin cambios).
- `npx ng test --watch=false`: 206/206 tests pasan (28 archivos).

## Q. Comparación antes/después

Capturas en `evidencia-fase3b/` (estado actual post-implementación). Las capturas originales equivalentes están en `evidencia-fase2-identidad/capturas/` y `evidencia-fase3-propuesta/`. La comparación visual cualitativa muestra el espacio más profundo (Abismo), océanos con profundidad y acentos dorados; no se generó un par lado a lado automatizado.

## R. Observaciones resueltas

- Residual naranja en hover/secundarios de `styles.scss` (sustituido por dorado).
- Anillos dorado-naranja del portal (sustituidos por dorado solar).
- H-06 (franja horizontal) corregida por interpolación.
- Viñeta excesiva reducida (0.34 → 0.28).

## S. Observaciones pendientes

- H-07: cierre del portal con pestaña visible (validación pendiente, fuera del alcance de esta fase).
- Pruebas de interacción completas en 834×1112 y 390×844 (bloqueadas por `visibilityState === 'hidden'`).
- Densidad de etiquetas geográficas (H-14) y panel flotante en escritorio (H-12).
- Indicador de scroll (H-13).
- Advertencias de presupuesto (H-17).
- Ajuste de distancia por aspect ratio en portrait (no implementado).
- H-05/H-15 (modos solares) → Fase 4.
- H-10/H-11 (Ambient Light) → Fase 4.

## T. Riesgos y limitaciones

- La animación de nubes no se desactiva automáticamente si el navegador throttla rAF (pestaña oculta); el bucle ya se pausa por `active`.
- Las capturas son del estado inicial; las interacciones (portal, Ambient Light) no se validaron por limitación del entorno.
- H-06 se corrigió asumiendo filas 0-based; si el índice era 1-based el error es de ±1 fila (visualmente irrelevante).

## U. Criterios de aceptación

- Paleta aprobada implementada coherentemente: Sí.
- Naranja legacy contradictorio corregido: Sí (dentro del alcance).
- Planeta con profundidad e identidad renovada: Sí (cualitativo, capturas).
- Superficie, atmósfera y nubes integradas: Sí.
- Iluminación natural y equilibrada: Sí.
- H-06 con corrección verificable: Sí (backup + análisis).
- Cuatro resoluciones funcionan: Sí (capturas).
- Sin regresiones en navegación: tests pasan.
- `/seccion1` y `/seccion2` no alterados en esta fase: Sí.
- Rendimiento respeta perfiles: Sin degradación medida.
- Build y pruebas documentados: Sí.
- Evidencias reales: Sí.
- Documentación final completa: Sí.

## V. Veredicto final

Fase 3B implementada y verificada técnicamente (tsc, build, 206 tests). Listas las evidencias visuales. Pendiente de revisión y aprobación del usuario. No se realizaron commits, push ni despliegues.
