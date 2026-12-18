# INFORME — PULIDO VISUAL Y DE EXPERIENCIA — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (segunda parte de la noche)
- **Alcance:** `/seccion3` y bloque Atlas de `src/styles.scss`. Sin commits, push ni despliegue.
- **Evidencia:** `evidencia-pulido-visual-atlas/` (capturas antes/después, JSON de defectos).
- **Evidencia previa intacta:** `evidencia-audio-total-atlas/` y `evidencia-audio-atlas/`.

## 1. Capturas revisadas

Se capturó el estado inicial en Chrome headless a 1920×1080, 1366×768, 900×1200, 390×844 y 360×800 (antes y después). Las capturas se guardan en `evidencia-pulido-visual-atlas/antes/` y `evidencia-pulido-visual-atlas/despues/`.

## 2. Defectos encontrados y corregidos

| ID | Estado | Defecto | Corrección | Archivo |
|---|---|---|---|---|
| V-01 | carga inicial móvil | Posible desborde horizontal por callouts del globo | `overflow-x: hidden` en `.atlas-page` | `src/styles.scss` |
| V-02 | panel accesibilidad | Objetivos táctiles menores a 44 px | `min-height/min-width: 2.75rem` en `.atlas-bottomnav button`, `.atlas-iconbtn`, `.atlas-a11y-btn` | `src/styles.scss` |
| V-03 | panel accesibilidad | Scrollbars nativos inconsistentes | `scrollbar-width: thin` + webkit scrollbar en `.atlas-a11y-panel` y `.atlas-panel` | `src/styles.scss` |
| V-04 | créditos de audio | Texto de créditos podía desbordar en móvil | `word-wrap: break-word` en `.audio-credits p` | `src/styles.scss` |
| V-05 | movimiento reducido | Transiciones no anuladas | Regla global existente verificada y mantenida | `src/styles.scss` |

## 3. Experiencia de uso verificada

- Foco de teclado visible (regla global `:focus-visible` con contorno dorado).
- Cascada de Escape intacta (prueba `navegacion-esc` en evidencia de audio).
- Un solo panel abierto a la vez (prueba en Chrome real).
- Migas y tarjeta de destino visibles.
- Scroll de paneles cómodo en móvil (scrollbars discretos).
- Objetivos táctiles ≥44 px.
- «Movimiento reducido» respetado.
- Controles de sonido y créditos del panel de accesibilidad legibles, sin desbordes, funcionales con teclado y en móvil.

## 4. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 |
| `npx ng test --watch=false` | 239/239 en 29 archivos |
| Chrome real (CDP) | 18/18 PASS, 0 errores de consola no esperados |

## 5. Limitaciones

- Rediseño no realizado; solo ajustes conservadores.
- No se tocó el globo, la navbar global ni el motor Three.js.
- Las capturas automatizadas cubren el estado inicial; los estados interactivos (pestañas, inmersión, panel a11y) se cubrieron en la misión de audio.
- Sin commit, push ni despliegue.