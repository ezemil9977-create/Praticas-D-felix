# Fases 3–9 — Implementación del rediseño de interfaz de Atlas de Luz

Fecha: 16 de diciembre de 2026. Base: `FASE_0_AUDITORIA_INTERFAZ_ATLAS.md`,
`FASE_1_ARQUITECTURA_INFORMACION_ATLAS.md`, `FASE_2_SISTEMA_VISUAL_ATLAS.md` y las respuestas
aprobadas del usuario (a)–(f). Evidencia en `evidencia-rediseno-atlas/`.

## Alcance ejecutado

| Fase | Contenido | Resultado |
|---|---|---|
| 3. Estructura de interfaz | Barra superior de identidad y herramientas dentro de `app-atlas-globe`; barra de herramientas con 4 botones (Tiempo, Lugares, Mapa, Capas); pila contextual con migas, destinos del país y tarjeta de destino, siempre visibles; panel contextual único. Se retiró el título/subtítulo sueltos de `seccion3.html`. | Hecho |
| 4. Tiempo | Conmutador real En vivo / Simulado (`TimeController` sin modos solares), reloj UTC, fecha, deslizador y fecha deshabilitados en vivo, botón «Ahora», zona horaria de referencia o del destino, posición solar informativa con arco. Se eliminaron los botones Amanecer/Atardecer/Noche, el tipo `LightMode` y `setMode/currentMode` del puente. El cálculo astronómico y la iluminación no se tocaron. | Hecho |
| 5. Lugares | Buscador de los 50 destinos con teclado y lista accesible; 7 regiones reales con acciones «Ver en el globo» / «Ver vídeo»; destinos del país; tarjeta de destino seleccionado con coordenadas, zona horaria y acciones existentes. Selección ≠ vídeo. | Hecho |
| 6. Mapa | Presets reales (Cinemático, Geográfico, Exploración) presentados como configuraciones de capas con descripción de una línea; detalle geográfico con país seleccionado, líneas, grilla y nota cartográfica. Sin modos de cámara ni imágenes de paisaje. | Hecho |
| 7. Capas | Un solo lugar con interruptores Nubes, Fronteras y Líneas geográficas; Nombres de países como estado fijo «Siempre activos» (`role="status"`), sin interruptor ni casilla; sin duplicar controles en la barra. | Hecho |
| 8. Responsive y accesibilidad | Escritorio y tablet horizontal con barra superior y panel flotante; tablet vertical y móvil con barra inferior de 4 pestañas, hoja inferior con asa, arrastre y cierre, plegada al inicio; zoom 200 % con scroll vertical; objetivos ≥44 px; foco visible; Escape en cascada; alternativa 2D; estados de carga y anuncios `aria-live`. | Hecho |
| 9. Movimiento y calidad | Animación corta de apertura del panel y entrada de la barra con GSAP (ticker global); sin animación con `prefers-reduced-motion`; tweens matados al destruir; se conserva el ciclo de vida del motor y del portal. | Hecho |

## Restricciones respetadas

- Solo se tocaron archivos de `/seccion3` y el bloque de estilos de Atlas en `src/styles.scss`.
- `atlas/engine/*`, `atlas/data/*` (50 destinos y 50 asociaciones), `atlas/clips/*`, `atlas/immersive/*`,
  `core/nav-level.ts`, `core/geo-state.ts`, `core/solar-engine.ts`, catálogo y medios: **sin cambios**.
- `app.component.html`, `core/navbar/*`, `/seccion1` y `/seccion2`: **sin cambios** (MD5 de `seccion1.ts`
  y `seccion2.ts` iguales al cierre anterior).
- Sin audios integrados (0 archivos de audio en `public`). Derechos de los 50 vídeos: siguen pendientes.
- Sin commit, push ni despliegue. Los 17 `M` preexistentes se conservan.

## Pruebas ejecutadas

| Prueba | Resultado | Evidencia |
|---|---|---|
| `npx ng build` | **exit 0**. Avisos: bundle inicial 525,58 kB (>500 kB; antes 520,08 kB) y `suncalc` no ESM. Desaparece el aviso de presupuesto de estilos de `atlas-globe` (antes 7,76 kB > 4 kB). | `datos/build-final-rediseno.log` |
| `npx ng test --watch=false` | **exit 0. 28 archivos, 217/217** (antes 214/214): 3 pruebas nuevas de interfaz y pruebas de capas/pestañas actualizadas. | `datos/test-final-rediseno.log` |
| Capturas y layout en Chrome real (6 tamaños) | 17 capturas, **0 errores de consola**, sin scroll horizontal ni solapes entre barra, panel y pila contextual. Todos los controles visibles ≥44 px. | `datos/capturas-rediseno.json`, `capturas/*.png` |
| Accesibilidad real (árbol AX de Chromium + teclado) y regresión | **Pasó**. Ver matriz en `FASE_10_AUDITORIA_FINAL_REDISENO_ATLAS.md`. Único error de consola: el de la prueba intencional sin WebGL. | `datos/accesibilidad-regresion-rediseno.json` |
| Alternativa 2D sin WebGL desde el arranque | **Pasó**: lista con 50 destinos y 50 botones de vídeo. | `accesibilidad-regresion-rediseno.json` |
| Zoom 200 % (960×540 y 195×422 CSS) | Sin desbordamiento horizontal; page scroll vertical permitido en móvil; sin controles pequeños. | `datos/capturas-rediseno.json` |

## Capturas reales

`evidencia-rediseno-atlas/capturas/`:
- `1920x1080-{tiempo,lugares,mapa,capas}.png`
- `1366x768-{tiempo,lugares,mapa,capas}.png`
- `1024x768-{tiempo,lugares,mapa,capas}.png`
- `900x1200-tiempo.png`, `390x844-tiempo.png`, `360x800-tiempo.png`
- `zoom200-escritorio-960x540.png`, `zoom200-movil-195x422.png`
- `ax-mapa-1440x900.png`, `ax-inmersion-1440x900.png`, `ax-sin-webgl-1440x900.png`

## Hallazgos corregidos durante la implementación

1. La barra de herramientas inferior en móvil/tablet se posicionaba respecto a la cabecera y la
   solapaba. Se movió a hija directa de `.atlas-ui` y se ancló abajo. Verificado en capturas y medidas
   (sin solapes, `rail` en el borde inferior).
2. Varios controles medían 35–40 px. Se elevaron a 44 px (cierre del panel, conmutador de tiempo,
   botones de barra, interruptores, campos y botones de lista). Medida final: 0 controles < 40 px.
3. El indicador En vivo / Simulado de la barra no tenía rol accesible. Se añadió `role="status"` con
   nombre «Tiempo en vivo / Tiempo simulado».
4. En anchos ≤300 px (zoom 200 % en móvil) la identidad se solapaba con los indicadores. Se oculta el
   texto de marca en ese ancho y se conserva el icono; el nombre completo sigue en `aria-label`.

## Ubicación de la evidencia

- `evidencia-rediseno-atlas/scripts/capturas-rediseno.mjs`
- `evidencia-rediseno-atlas/scripts/accesibilidad-regresion-rediseno.mjs`
- `evidencia-rediseno-atlas/datos/*.json`, `*.log`
- `evidencia-rediseno-atlas/capturas/*.png`
