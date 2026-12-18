# Fase 10 — Auditoría final del rediseño de Atlas de Luz

Fecha: 16 de diciembre de 2026. Auditoría de cierre del rediseño. Evidencia en
`evidencia-rediseno-atlas/`. Sin commit, push ni despliegue.

## 1. Comparación con el estado anterior

| Comprobación | Antes del rediseño | Después del rediseño | Veredicto |
|---|---|---|---|
| `npx ng build` | exit 0 | **exit 0** | Sin regresión |
| Avisos de build | Bundle 520,08 kB; SCSS `atlas-globe` 7,76 kB > 4 kB; `suncalc` no ESM | Bundle 525,58 kB (+5,50 kB); **sin aviso de SCSS de componente**; `suncalc` no ESM | Mejora el presupuesto de estilos; bundle inicial preexistente por encima de 500 kB (P-08) |
| `npx ng test --watch=false` | 214/214 en 28 archivos | **217/217 en 28 archivos** | Sin regresión; +3 pruebas |
| Errores de consola en recorrido normal | 0 | **0** (17 capturas, 0 errores) | Sin regresión |
| Catálogo y multimedia | 50 destinos; 50 asociaciones; 423 archivos | 50 destinos; IDs 1–50 únicos; 423 archivos | Intacto |
| `/seccion1` y `/seccion2` | MD5 registrados | MD5 idénticos | Intactas |
| Shell global (`Navbar`, `app.component.html`) | Sin cambios en esta misión | Sin cambios | Intacta |

## 2. Matriz de pruebas ejecutadas (Chrome headless real)

### 2.1 Responsive y capturas (6 tamaños pedidos + zoom 200 %)

| Tamaño | Scroll horizontal | Solapes barra/panel/pila | Controles < 40 px | Panel inicial | Capturas |
|---|---|---|---|---|---|
| 1920×1080 | No (scrollW 1920) | Ninguno | 0 | Abierto (Tiempo) | tiempo, lugares, mapa, capas |
| 1366×768 | No | Ninguno | 0 | Abierto | tiempo, lugares, mapa, capas |
| 1024×768 | No | Ninguno | 0 | Abierto | tiempo, lugares, mapa, capas |
| 900×1200 (tablet vertical) | No | Ninguno | 0 | Plegado; abierto por clic | tiempo |
| 390×844 | No | Ninguno | 0 | Plegado; abierto por clic | tiempo |
| 360×800 | No | Ninguno | 0 | Plegado; abierto por clic | tiempo |
| Zoom 200 %: 960×540 | No | Ninguno | 0 | Abierto | zoom200-escritorio |
| Zoom 200 %: 195×422 | No (scroll vertical 674 px permitido) | Ninguno | 0 | Plegado; abierto por clic | zoom200-movil |

Observación preexistente de la shell global (fuera de alcance): `.page-dots` y los enlaces de la
`Navbar` sobresalen en móvil/195 px CSS (P-12 y shell). No se tocaron.

### 2.2 Accesibilidad real (árbol AX de Chromium y teclado)

Datos en `datos/accesibilidad-regresion-rediseno.json`.

| Elemento | Rol AX | Nombre accesible | Propiedades comprobadas |
|---|---|---|---|
| Globo | `image` | «Globo terráqueo 3D de Atlas de Luz. Arrastra para girar…» | — |
| Identidad | grupo | «Atlas de Luz. Siempre es hora dorada en algún lugar» | — |
| Herramientas | 4 × `button` | Tiempo, Lugares, Mapa, Capas | `expanded` (Tiempo `true`, resto `false`), `controls="atlas-deck"` |
| Nivel | `status` | texto del nivel (Mundo / país · destino) | `live="polite"` |
| Indicador temporal | `status` | «Tiempo en vivo» / «Tiempo simulado» | `live="polite"` |
| Panel | `region` | «Panel de Tiempo», «Panel de Capas», «Panel de Mapa» | `aria-label` dinámico |
| Título del panel | `heading` nivel 2 | «TIEMPO», «CAPAS», «MAPA» | — |
| Cerrar panel | `button` | «Cerrar panel de controles» | — |
| En vivo / Simulado | 2 × `button` | En vivo, Simulado | `pressed` reflejado; al activar Simulado se habilitan deslizador y fecha |
| Hora / fecha | `slider` / fecha | «Hora UTC simulada» y «Fecha UTC simulada» | `disabled` en vivo; habilitados en simulado; `aria-valuetext` |
| Ahora | `button` | «Ahora» | Devuelve a En vivo y deshabilita edición |
| Capas | 3 × `switch` | Nubes, Fronteras, Líneas geográficas | `checked` true/false; cambio por clic y por Enter con foco |
| Nombres de países | `status` | «Nombres de países: siempre activos» | Sin casilla ni interruptor (0 `checkbox`); no se apaga |
| Presets de mapa | 3 × `button` | Cinemático, Geográfico, Exploración + descripción | `pressed` reflejado en la interfaz |
| Búsqueda | `searchbox` | «Buscar destino o país» | `hasPopup="listbox"`, `controls="atlas-search-results"`, `expanded="true"` |
| Resultados | `listbox` + botones | «Resultados de búsqueda»; «Sídney Australia» | Flechas ↑↓, Enter elige, Escape cierra |
| Destino seleccionado | `region` | «Destino seleccionado» | Tarjeta con nombre, país, coordenadas, zona horaria y acciones |
| Vídeo inmersivo | `dialog` | «Sídney · Australia» | `modal="true"`; botón «Volver al globo»; Escape cierra y restaura la vista |

- **Teclado**: 18 paradas de Tab recorridas (skip link → navbar → indicadores → Tiempo → Lugares →
  Mapa → Capas → Mundo → Cerrar → En vivo → Simulado → Ahora), todas con foco visible
  (`outline-style` distinto de `none` y ancho > 0). Enter activa el interruptor Fronteras con foco.
- **Escape**: cierra resultados de búsqueda; en país regresa a Mundo; en inmersión cierra el diálogo
  (verificado tras la animación de portal) y conserva el nivel país; con el panel abierto lo pliega.
- **Movimiento reducido**: `prefers-reduced-motion: reduce` emulado; transiciones de interfaz a
  `1e-06s`, panel abierto con opacidad 1 sin animación.
- **Alternativa 2D**: con WebGL bloqueado desde el arranque, aparece la lista con **50 destinos y 50
  botones «Ver vídeo»** y aviso «La vista 3D no está disponible en este navegador…». Esto valida
  además la prueba P-04 que había quedado como no ejecutada.
- **Nota de pruebas**: el único error de consola del script es el de la prueba intencional sin WebGL
  (`THREE.WebGLRenderer: Error creating WebGL context`), esperado.

### 2.3 Regresión funcional

| Caso | Resultado |
|---|---|
| Abrir/cerrar panel: X, pestaña activa, Escape | Pasó; al cerrar, barra, migas y tarjeta de destino siguen visibles |
| Reabrir panel | Conserva pestaña, país, destino seleccionado y búsqueda |
| Un solo panel a la vez | Pasó (contenido de Lugares desaparece al abrir Mapa/Capas; 1 `.controldeck`) |
| Alternar En vivo / Simulado; mover hora; Ahora | Pasó; «Ahora» devuelve a En vivo y deshabilita edición |
| Buscar país/destino; seleccionar | Pasó («Sídney» → Sídney · Australia); no abre el vídeo |
| Nivel mundo → país → destino | Pasó; migas «Mundo › Australia › Sídney», lista «Australia · 3 destinos» |
| Activar/desactivar Nubes y Fronteras | Pasó; Nombres sigue siempre activo |
| Presets de mapa y detalle geográfico | Pasó; presets con descripción; detalle con líneas y nota |
| Abrir vídeo (portal) y cerrar con Escape | Pasó; diálogo modal, cierre y cámara/vista restaurada por el flujo existente |
| Escape en búsqueda / en país | Pasó |
| Estados de carga | `Cargando vista 3D…` con `role="status"` mientras el motor no está listo |
| Sin presets solares | `amanecer`, `atardecer`, `noche` ausentes del texto visible |

## 3. Matriz de accesibilidad (resumen)

| Requisito | Estado tras pruebas reales |
|---|---|
| Tab, foco visible, Enter/Espacio, Escape | **Validado en navegador real** (18 paradas + Enter + Escape) |
| Nombres accesibles de iconos y botones | **Validado en árbol AX** |
| Roles y estados (`expanded`, `pressed`, `checked`, `modal`, `status`) | **Validado en árbol AX** |
| Contraste y texto legible | Valores del sistema visual ≥ 4,5:1 en textos principales sobre superficie oscura; revisado en capturas |
| Zoom 200 % | **Probado** en 960×540 y 195×422 CSS |
| Estados de carga anunciables | `role="status"` + región `aria-live="polite"` |
| Alternativa 2D sin WebGL | **Validado en arranque real sin WebGL** (50 destinos) |
| Lector de pantalla con voz (Narrador) | **Pendiente de validación manual (C)**; no ejecutado |
| Movimiento reducido | **Validado** con emulación |

## 4. Restricciones y bloqueos

- Derechos de los 50 vídeos: **D (bloqueado por terceros)**; no autorizada la publicación.
- Audios de Descargas: **D**; no integrados (0 archivos en `public`).
- Sesión de voz con Narrador: **C (pendiente de validación manual)**.
- Sin commit, push ni despliegue. Git: 17 `M` preexistentes y 121 entradas `??` (113 previas + 7 documentos + evidencia).
- Estabilidad larga T3 de 61 min no se repitió sobre la nueva interfaz (el motor no se modificó; la
  medición previa sigue vigente). No es un fallo, es cobertura no repetida.

## 5. Veredicto de Fase 10

**Rediseño completado técnicamente y validado mediante pruebas de navegador reales.** El producto
queda listo para revisión del usuario. La publicación sigue bloqueada por derechos de terceros y la
validación con lector de pantalla con voz sigue pendiente.
