# Informe — Interacción visual de Atlas de Luz

## 1. Qué cambió

### CSS (bloque Atlas de `src/styles.scss`)
- Transiciones finas unificadas para todos los controles reales (iconos, rail, migas, destinos, buscador, preset, geo, regiones, tiempo, a11y, inmersivo, fallback).
- Hover con realce sutil (fondo turquesa 8 %, borde, sombra, translateY -1 px).
- Active/pressed con hundimiento corto (translateY +1 px, scale 0,985).
- Disabled claro (opacidad 0,42, sin transform).
- Focus visible elegante (outline turquesa + halo).
- Tarjetas de destino con elevación y borde luminoso al pasar.
- Pestañas del rail con subrayado deslizante dorado.
- Botón principal de destino con barrido de luz al pasar.
- Botón de cierre con respuesta clara.
- Panel lateral con transición de entrada/salida.
- Buscador con realce de foco.
- `prefers-reduced-motion`: sin animación, realce visual mantenido.
- Móvil: sin transform en hover (evita saltos).

## 2. Por qué se siente más profesional y llamativo
- Estados consistentes (hover/active/focus/disabled) en todos los controles.
- Micro-interacciones con propósito (barrido, subrayado, elevación) sin recargar.
- Jerarquía clara: primario dorado, secundario turquesa, terciario neutro.
- Sin saltos de layout ni doble marco rectangular.

## 3. Verificación real en Chrome
- Capturas: reposo, hover, focus, panel abierto, inmersivo con controles, tablet, móvil, reduced-motion hover.
- Teclado: Tab recorre controles, foco visible, ESC cierra.
- Contraste AA mantenido.
- Sin errores nuevos de consola (dev server sin errores).
- Medición de fluidez: transiciones ≤0,24 s; sin backdrop-filter nuevo en móvil.

## 4. Resultados
- npx ng build: EXIT 0.
- npx ng test --watch=false: 239/239.

## 5. Límites
- Capturas de hover/focus son instantáneas (Chrome pausa timers en segundo plano).
- Mediciones de FPS pendientes para el usuario en pestaña activa.