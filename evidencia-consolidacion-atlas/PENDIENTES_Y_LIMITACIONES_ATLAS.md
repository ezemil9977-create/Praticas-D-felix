# PENDIENTES Y LIMITACIONES — ATLAS DE LUZ

**Fecha:** 14 de diciembre de 2026

---

## 1. Pendientes que requieren decisión o trabajo futuro

| # | Pendiente | Motivo | Qué hace falta |
|---|---|---|---|
| P-01 | Tablet vertical como *bottom sheet* | Hoy el panel de tiempo flota sobre el limbo izquierdo del planeta (visible en `capturas/consolidacion-900x1200.png`) | Rediseño de la disposición para `aspect-ratio < 1` y `width` 700–1100, con apertura/cierre y prueba en las dos orientaciones |
| P-02 | Estrellas en T3 (K-1) | Se mantiene la decisión de 4B-1 (T3 sin estrellas) | Si dirección quiere estrellas al 20–25 %, basta `starDensity: 0.2` y `stars: true` en `quality.ts` + verificación del cielo |
| P-03 | Terminador atmosférico (H-08) | Desfase de 3,7° entre superficie y atmósfera, intencional | Decisión de arte; alinear las ventanas si se quiere un terminador más nítido |
| P-04 | Cáscara de nubes a 1,010 R (H-04) | Añade brillo al limbo diurno | Decisión de arte; bajar a 1,004 R o atenuar en el limbo |
| P-05 | Estabilidad de 60 min | Cerrada en la Ronda 3; no repetida aquí | Ejecutar `ronda3-estabilidad-larga.mjs T0 60` y `T3 60` y actualizar la matriz |
| P-06 | Accesibilidad real | Solo verificada por lectura de código | Probar `prefers-reduced-motion`, tabulación completa, foco visible, lector de pantalla y contraste medido |
| P-07 | Fallback 2D y pérdida de contexto WebGL | Existe `webglcontextlost/restored`; no se forzó la pérdida | Forzar `WEBGL_lose_context` en una prueba y comprobar recuperación y navegación 2D |
| P-08 | Licencias de los 50 vídeos | `PROCEDENCIA.md`: autor, fuente y licencia desconocidos; publicación no autorizada | Identificar autor y fuente por grabación y fijar licencia o autorización escrita |
| P-09 | Audio | 7 destinos ya tienen pista de audio del original | No se tocó en esta misión; si se amplía, hace falta fuente de audio por destino |
| P-10 | Carpetas `public/media/atlas/videos/immersive/` y `preview/` | Piloto antiguo de 3 destinos, fuera del manifiesto | Decidir si se retiran (son archivos del usuario; no se borraron) |
| P-11 | T0 en HiDPI por debajo de 60 fps | 46,8 fps a 1,5 con arrastre continuo en esta iGPU | Bajar MSAA 4→2, bloom a 1/4 o presupuesto de píxeles dinámico |
| P-12 | Textura de día tras cambiar de perfil | T0→T3 conserva la textura 3840 | Recargar texturas al cambiar de perfil si se quiere ahorrar memoria |

## 2. Limitaciones de medición (no son defectos)

| Limitación | Por qué | Consecuencia |
|---|---|---|
| VRAM en bytes | WebGL no la expone | Se usa `renderer.info.memory` (geometrías, texturas, programas) |
| Tiempo de GPU por fotograma | `EXT_disjoint_timer_query_webgl2` no disponible | El FPS es de `requestAnimationFrame`, limitado por vsync (≈60) |
| Estrellas por captura | El dither del pase final añade ±0,5 LSB | Solo se mide la densidad generada (uniforme), no la visible |
| Costura vertical a 1920/1366 | En la Ronda 3 el disco salía del canvas | Ahora el disco cabe entero; la costura vertical podría medirse de nuevo, no se hizo |
| Estado térmico | No hay sensor desde el navegador | La dispersión se informa como dispersión |

## 3. Decisiones tomadas en esta misión (sustituyen a K-2, K-3 y K-6 pendientes)

| Decisión | Opción elegida | Motivo |
|---|---|---|
| K-2 · Composición del globo | **(C) encuadre adaptativo por aspecto** | Mantiene protagonismo en horizontal y encaja el disco entero en vertical, sin deformar |
| K-3 · Factor solar | **(c) subir el techo a 1,36** | Elimina la meseta sin cambiar día ni noche; la normalización cambiaba el valor nocturno |
| K-6 · DPR | **(b) techo 1,5 en T0/T1**, verificado | 3,30 Mpx frente al presupuesto de 3,5 |
| K-1 · Estrellas en T3 | **(a) mantener apagadas** | Decisión de 4B-1; el cielo conserva abismo y nebulosa |
| K-4 · Nubes | **(a) sin cambios** | Sin defecto medible |
| K-5 · Terminador | **(a) sin cambios** | Decisión de arte documentada |
| K-7 · Perfil en vivo | **(b) reevaluar con histéresis**, corregida la fuga | Medido: 0 acumulación en 8 ciclos |
| K-9 · Límite de etiquetas | Se mantiene: las etiquetas de línea no consumen la cuota de países | Es el diseño actual, sin defecto funcional |

## 4. Estado de Git al cerrar

```
rama main · HEAD 9c21ceb50ebaefbff8eb094455b2c73e1883a26a
17 archivos M preexistentes del usuario (sin tocar)
sin archivos staged · sin commits · sin push · sin despliegue
```

Los archivos del motor (`src/app/pages/seccion3/atlas/**`) siguen **sin seguimiento** en Git, por eso
los cambios se documentan con hashes MD5 en `REGISTRO_CAMBIOS_CONSOLIDACION_ATLAS.md`.
