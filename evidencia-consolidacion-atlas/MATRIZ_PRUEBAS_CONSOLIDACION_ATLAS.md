# MATRIZ DE PRUEBAS — CONSOLIDACIÓN DE ATLAS DE LUZ

**Fecha:** 14 de diciembre de 2026  
**Entorno:** Windows 11 Pro · AMD Ryzen 7 8745HS / Radeon 780M (iGPU) · Chrome 158 headless
(`--use-angle=d3d11 --ignore-gpu-blocklist`, GPU real, no SwiftShader) · `ng serve` en
`http://127.0.0.1:54895/seccion3`.  
**Nota:** el servidor de desarrollo eligió el puerto 54895 (el 4311 estaba ocupado por el proceso de
la Ronda 3).

Leyenda: **OK** = ejecutado y comprobado · **NO MEDIDO** = no ejecutado en esta misión ·
**NO VERIFICADO** = sin evidencia suficiente.

---

## 1. Compilación y pruebas unitarias

| ID | Prueba | Comando | Resultado |
|---|---|---|---|
| T-01 | Compilación de producción | `npx ng build` | **OK**, exit 0 (solo avisos de presupuesto preexistentes: bundle 514,92 kB > 500 kB y `atlas-globe` 7,63 kB > 4 kB) |
| T-02 | Pruebas unitarias | `npx ng test --watch=false` | **OK**, 28 archivos, **211/211** pruebas |
| T-03 | Pruebas nuevas de encuadre | incluidas en T-02 | **OK** (4) |
| T-04 | Prueba nueva de etiquetas en vertical | incluidas en T-02 | **OK** (1) |

## 2. Encuadre del planeta (H-02)

Medición en vivo: `camera.position.length()`, FOV y `canvas.clientWidth/Height` del canvas real.
`R_px = (H/2)·tan(asin(1/d))/tan(fov/2)`. `desborde = R_px − min(W,H)/2`.

| ID | Resolución | Perfil | d | R (px) | Límite (px) | Desborde | Diámetro | Centro | Estado |
|---|---|---|---:|---:|---:|---:|---:|---|---|
| T-05 | 1920×1080 (canvas 1728×848) | T0 | 2,892 | 407,04 | 424,00 | **−16,96** | 96,0 % | centrado | OK |
| T-06 | 1366×768 (1229×571) | T1 | 2,892 | 274,08 | 285,50 | **−11,42** | 96,0 % | centrado | OK |
| T-07 | 900×1200 (810×1003) | T1 | 3,506 | 388,80 | 405,00 | **−16,20** | 96,0 % | centrado | OK |
| T-08 | 834×1112 (751×920) | T2 | 3,471 | 360,48 | 375,50 | **−15,02** | 96,0 % | centrado | OK |
| T-09 | 390×844 (350×589) | T3 | 4,675 | 168,00 | 175,00 | **−7,00** | 96,0 % | centrado | OK |
| T-10 | Antes de la corrección (cálculo) | — | 2,600–2,900 | — | — | **+36,23 / +24,40 / +73,46 / +65,96 / +77,39** | 108,5–161 % | — | Cerrado |

Evidencia: `datos/verificacion-live.json`, `datos/encuadre.json`, `capturas/consolidacion-*.png`.

## 3. Atmósfera solar (H-03)

| ID | Prueba | Resultado | Estado |
|---|---|---|---|
| T-11 | Máximo real de la suma | 1,35025 en elevación −3,57° | OK |
| T-12 | Muestras por encima del techo | **0** (antes: 28 muestras, 12,79° de meseta) | OK |
| T-13 | Monotonía en la ventana de crepúsculo (−0,36…0,40 en `ndl`) | 0 tramos planos antes y después del pico | OK |
| T-14 | Valores de referencia | día 0,200 · terminador 1,314 · crepúsculo 1,339 · noche 1,000 | OK |
| T-15 | Ciclo solar de 360 muestras en vivo | **NO MEDIDO** (la Ronda 3 lo hizo con la fórmula anterior; el cambio solo altera el techo) | NO MEDIDO |

Evidencia: `datos/atmosfera-factor-solar.json`.

## 4. Cambio de perfil y ciclo de vida (H-21)

8 ciclos T0↔T3 sobre el mismo montaje con el método real `applyTierChange()`.

| ID | Métrica | T3 | T0 | Delta final | Estado |
|---|---|---:|---:|---:|---|
| T-16 | Geometrías | 12 | 15 | **0** | OK |
| T-17 | Texturas | 4 | 6 | **0** | OK |
| T-18 | Programas | 5 | 9 | **0** | OK |
| T-19 | Objetos de escena / mallas | 24 / 13 | 26 / 15 | **0 / 0** | OK |
| T-20 | Nodos DOM | — | — | **0** | OK |
| T-21 | Canvas | 1 | 1 | **0** | OK |
| T-22 | Heap | 66,9 MB | 68,3 MB | −5,7 MB (GC forzado) | OK |

Antes de la corrección: **+8 geometrías en 8 ciclos** (+2 por ciclo: escena anterior + quad del post).

| ID | Prueba con estado activo | Resultado | Estado |
|---|---|---|---|
| T-23 | Cambio T0→T3 con destino 4 seleccionado | `selectedDestinoId 4`, marcador visible, nivel `country` | OK |
| T-24 | Cambio T3→T0 con el mismo estado | selección y marcador conservados, distancia de país 2,413 | OK |
| T-25 | Tier por resolución | 1920→T0, 1366→T1, 900→T1, 834→T2, 390→T3 | OK |
| T-26 | Cambio por debajo de 60 s (cooldown) | No se fuerza; comportamiento conservador documentado | OK (diseño) |

Evidencia: `datos/verificacion-live.json`.

## 5. DPR y rendimiento

| ID | Caso | pr | Buffer | Mpx | FPS (rAF, 3 s) | p95 | Estado |
|---|---|---:|---|---:|---:|---:|---|
| T-27 | T0 · DPR 1 · 1920×1080 | 1,0 | 1728×848 | 1,47 | 58,8 | 17,3 ms | OK |
| T-28 | T0 · DPR 2 · 1920×1080 | 1,5 | 2592×1272 | 3,30 | 46,8 | 33,7 ms | OK con observación |
| T-29 | T3 · DPR 1 · 390×844 | 1,0 | 350×589 | 0,21 | 57,8 | 17,5 ms | OK |
| T-30 | T3 · DPR 2 · 390×844 | 1,0 | 350×589 | 0,21 | 59,5 | 16,8 ms | OK |
| T-31 | Tiempo de GPU por fotograma | — | — | — | — | — | **NO MEDIDO** (extensión no disponible) |
| T-32 | VRAM en bytes | — | — | — | — | — | **NO MEDIDO** (WebGL no lo expone) |
| T-33 | Estabilidad de 60 min T0/T3 | — | — | — | — | — | **NO MEDIDO** en esta misión (cerrado en la Ronda 3) |

Evidencia: `datos/dpr.json`. La medición está limitada por vsync (≈60 fps) y no es comparable con la
matriz de la Ronda 3.

## 6. Navegación, portal y experiencia inmersiva

Regresión con `evidencia-ronda-3-fase4b2/scripts/ronda3-regresion.mjs` (script de solo lectura).

| ID | Paso | Resultado | Estado |
|---|---|---|---|
| T-34 | Entrada a `/seccion3` | 1 canvas, 1 componente, tier T0, nivel `world`, 15 geometrías, 6 texturas | OK |
| T-35 | Doble clic en país (Brasil) | nivel `country`, país `Brasil`, destinos `[4]`, sin animación colgada | OK |
| T-36 | Selección de destino 4 | marcador visible, 1 decodificador de vista previa, sin inmersivo automático | OK |
| T-37 | Abrir portal | fase `immersive`, 1 canvas, 1 vídeo | OK |
| T-38 | Primer ESC | cierra portal → nivel `country`, selección conservada | OK |
| T-39 | Segundo ESC | vuelve a `world`, marcador eliminado, **d = 2,892** (encaje) | OK |
| T-40 | Salir de `/seccion3` | 0 canvas, 0 componentes | OK |
| T-41 | Volver a `/seccion3` | 1 canvas, 1 componente, 15 geometrías | OK |
| T-42 | Dos ciclos de portal | 1 canvas, fase `idle`, geometrías 15→16 (observación, no acumulativa por ciclo) | OK con observación |
| T-43 | Errores de consola en todo el recorrido | **0** | OK |
| T-44 | Autoplay inmersivo al seleccionar destino | No se inicia; el host exige acción explícita | OK |

## 7. Responsive

| ID | Caso | Resultado | Estado |
|---|---|---|---|
| T-45 | Escritorio 1920×1080 | planeta completo, 43 etiquetas, panel lateral, barra superior | OK |
| T-46 | Portátil 1366×768 | planeta completo, 33 etiquetas | OK |
| T-47 | Tablet vertical 900×1200 | planeta completo, 32 etiquetas; **panel de tiempo flotante tapa el limbo izquierdo** | OK con observación |
| T-48 | Tablet 834×1112 | planeta completo, 24 etiquetas, T2 | OK |
| T-49 | Móvil 390×844 | planeta completo al ancho, 14 etiquetas, barra inferior de 6 controles | OK |
| T-50 | Desborde del documento | `scrollWidth/Height` = ventana en las cinco resoluciones (medido en Ronda 3) | OK |
| T-51 | Tablet vertical como *bottom sheet* | Sigue siendo panel flotante | **NO IMPLEMENTADO** |
| T-52 | Orientación con selección/portal abiertos | Probado con selección (T-23/T-24); portal con `resize()` sale temprano por la luz ambiental | OK / parcial |

Evidencia: `capturas/`.

## 8. Accesibilidad y fallback

| ID | Prueba | Resultado |
|---|---|---|
| T-53 | `prefers-reduced-motion` real | **NO VERIFICADO** (el código tiene condiciones; no se probó) |
| T-54 | Fallback 2D sin WebGL | **NO VERIFICADO** |
| T-55 | Navegación por teclado y foco visible | **NO VERIFICADO** |
| T-56 | Contraste medido | **NO VERIFICADO** (no se midió contraste WCAG) |
| T-57 | Pérdida y recuperación del contexto WebGL | **NO MEDIDO** (existe `webglcontextlost/restored`; no se forzó) |

## 9. Catálogo audiovisual

`node evidencia-consolidacion-atlas/scripts/verificar-videos.mjs`

| ID | Comprobación | Resultado | Estado |
|---|---|---|---|
| T-58 | Destinos del catálogo | 50 | OK |
| T-59 | Entradas del manifiesto | 50 | OK |
| T-60 | IDs únicos | 50 | OK |
| T-61 | Nombre manifiesto = nombre catálogo | 50/50 | OK |
| T-62 | Preview e inmersivo en la misma carpeta | 50/50 | OK |
| T-63 | Archivos existentes | **150/150** (`preview.mp4`, `immersive/index.m3u8`, `poster.jpg`) | OK |
| T-64 | Destinos sin vídeo | 0 | OK |
| T-65 | Carpetas ajenas al manifiesto | `immersive/`, `preview/` (piloto antiguo de 3 destinos) | Observación |
| T-66 | Licencia de uso / redistribución | Desconocida en los 50 (`PROCEDENCIA.md`) | **NO VERIFICADO** |

Evidencia: `datos/videos-verificacion.json`.

## 10. Integridad del repositorio

| ID | Comprobación | Resultado |
|---|---|---|
| T-67 | `/seccion1` y `/seccion2` modificados | **No** (mismo estado `M` preexistente del usuario) |
| T-68 | Commits / push / despliegue | **Ninguno** |
| T-69 | Archivos borrados | **Ninguno** |
| T-70 | Dependencias nuevas | **Ninguna** |
| T-71 | IDs de destino (1–50) | Sin cambios |
| T-72 | Asociaciones audiovisuales | Sin cambios |
| T-73 | Audio | Sin cambios en esta misión |
