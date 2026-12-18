# INFORME — AUDITORÍA DE INTERFAZ — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (sexta parte de la noche)
- **Alcance:** `/seccion3` y bloque Atlas de `src/styles.scss`. Sin commits, push ni despliegue.
- **Evidencia:** `evidencia-auditoria-interfaz-atlas/` (datos por viewport, textos visibles, JSON de medición antes/después).

## 1. Método

Auditoría medida en Chrome real (`headless`, CDP) sobre `http://127.0.0.1:4200/seccion3`, en los viewports 1920×1080, 1366×768, 900×1200, 390×844, 360×800, 960×540 (zoom 200 %) y 1440×900. En cada viewport se recorrieron los estados: Mundo; pestañas Tiempo, Lugares, Mapa; búsqueda con resultados y sin resultados; País (Chile) con tarjeta; detalle geográfico; Destino seleccionado; Inmersión; Panel de accesibilidad; pie. En cada estado se midió en el DOM: desbordes (scrollWidth/clientWidth, scrollHeight/clientHeight), scroll horizontal del documento, textos < 12 px, objetivos táctiles < 44×44 px en móvil, botones con icono sin nombre accesible, imágenes rotas. También se extrajeron todos los textos visibles, aria-labels, títulos y placeholders para revisión ortográfica.

## 2. Problemas encontrados y corregidos

| # | Problema medido | Dónde | Corrección |
|---|---|---|---|
| 1 | Textos < 12 px (0,68–0,74 rem) en el panel de accesibilidad y controles | `src/styles.scss` | Elevados a 0,75 rem (12 px) en el bloque Atlas |
| 2 | Botones inmersivos de 38 px de alto | `.immersive-close, .immersive-btn` | `min-height` 2,4 rem → 2,75 rem |
| 3 | Píldora `.atlas-level` truncada (overflow 5–17 px) en móvil | `.atlas-level` | `max-width` 9,5 → 13 rem, `flex: 1 1 auto` en `.atlas-status`, espacio liberado ocultando `.brand-text` en móvil |
| 4 | Título de marca truncado en móvil | `.brand-title` | Ocultado `.brand-text` en móvil (el contenedor conserva `aria-label`) |
| 5 | Reloj `.clock` con scrollHeight 31 vs clientHeight 29 | `.clock` | `line-height` 1,1 → 1,25 |
| 6 | Separador `.navcrumb-sep` con scrollHeight 18 vs clientHeight 16 | `.navcrumb-sep` | `line-height` 1 → 1,2 |
| 7 | Fuente 0,6 rem en móvil para `.atlas-level` y `.atlas-live` | media query ≤640 px | Elevada a 0,75 rem |
| 8 | Espacio extra en `.atlas-level` («Chile  ·») | `atlas-globe.ts` | Unificado a «Chile ·» |

## 3. Resultados medidos (después de corregir)

| Viewport | Estados | Desbordes | Táctiles < 44 | Scroll horizontal | Textos < 12 px (Atlas) |
|---|---|---|---|---|---|
| 1920×1080 | 10 | 0 | 0 | No | 0 |
| 1366×768 | 10 | 0 | 0 | No | 0 |
| 900×1200 | 10 | 0 | 0 | No | 0 |
| 390×844 | 10 | 0 | 0 | No | 0 |
| 360×800 | 10 | 0 | 0 | No | 0 |
| 960×540 (zoom 200 %) | 10 | 0 | 0 | No | 0 |
| 1440×900 | 10 | 0 | 0 | No | 0 |

Botones con icono sin nombre accesible: 0 en todos los estados. Imágenes/SVG sin cargar: 0. Errores de consola no esperados: 0 (solo mensajes de desarrollo de Vite/Angular).

## 4. Textos revisados

Se extrajeron 102 textos visibles y 64 atributos `aria-label`/`title`/`placeholder`. No se encontraron erratas, faltas de tilde, mezcla de idiomas ni textos de desarrollo. Las abreviaturas («Rep. Dem. del Congo», «Territorio Britán…», «Tierras Australes…») son intencionales en las etiquetas del globo (motor de etiquetas) y mantienen el tono coherente. El subtítulo «Siempre es hora dorada en algún lugar» y el título «Atlas de Luz» se conservan.

## 5. Interactivos

Botones, pestañas, opciones y sliders cuentan con estilos distintos y visibles para hover, focus-visible, active/pressed, disabled y seleccionado (`--on`). Se verificó en Chrome real.

## 6. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 |
| `npx ng test --watch=false` | 239/239 en 29 archivos |

## 7. Pendiente para el usuario

- Confirmar visualmente el rediseño en los estados recorridos.
- Resolver derechos del audio original de los 7 vídeos.
- Validar asociaciones dudosas (Atacama, Australia, París).