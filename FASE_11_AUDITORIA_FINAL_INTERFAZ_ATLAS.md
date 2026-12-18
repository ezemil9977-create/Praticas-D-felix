# Fase 11 — Auditoría final de la interfaz de Atlas de Luz

Fecha: 16 de diciembre de 2026. Auditoría independiente de solo lectura sobre el resultado de las
fases anteriores. **No se corrigió ningún hallazgo durante esta auditoría.** Evidencia:
`evidencia-rediseno-atlas/datos/`, `capturas/` y `REGISTRO_CAMBIOS_REDISENO_ATLAS.md`.

## 1. Qué se auditó

- Código final de `/seccion3` y bloque de estilos de Atlas en `src/styles.scss`.
- `ng build` y `ng test --watch=false` (ejecución final con logs guardados).
- Capturas reales en 1920×1080, 1366×768, 1024×768, 900×1200, 390×844 y 360×800, más zoom 200 %
  (960×540 y 195×422 CSS).
- Árbol de accesibilidad real de Chromium, recorrido de teclado, Escape en cascada y movimiento
  reducido.
- Estado de Git, integridad de datos y de secciones vecinas.

## 2. Hallazgos

### 2.1 Conformidad con las decisiones aprobadas (a)–(f)

| Decisión | Comprobación | Resultado |
|---|---|---|
| (a) Presets como configuraciones de capas, no modos de cámara | Mapa muestra Cinemático, Geográfico, Exploración con descripción de capas; no hay controles de cámara ni fotos de paisaje; `applyGeoPreset` sin cambios | **Conforme** |
| (b) Nombres de países siempre activos | Fila fija «Siempre activos» con `role="status"`, sin interruptor ni casilla; 3 `switch` reales; no se apaga | **Conforme** |
| (c) Portal como animación de entrada al vídeo, reproductor intacto | No se tocó `portal-overlay.ts`, máquina inmersiva, hosts de vídeo, flujo de `openImmersive`; `dialog` modal verificado y cierre con Escape | **Conforme** |
| (d) Barra superior dentro de Atlas; shell global intacta | `.atlas-topbar` dentro de `app-atlas-globe`; `app.component.html` y `core/navbar/*` sin cambios en Git | **Conforme** |
| (e) Modos solares fuera de tipo, interfaz y pruebas | Sin `LightMode`, sin `Amanecer/Atardecer/Noche` en texto visible, sin `.modes`; `solar-engine`, iluminación y `LightPhase` intactos | **Conforme** |
| (f) Un solo panel abierto a la vez; tarjeta y migas visibles | Un único `.controldeck`; al plegar panel o cambiar de pestaña la tarjeta y las migas siguen visibles; estado conservado al reabrir | **Conforme** |

### 2.2 Conformidad con las funciones reales

- Sin funciones ficticias: no hay modos de cámara, ni selección manual de calidad, ni audios, ni
  descripciones o fotos inventadas. La zona horaria y la posición solar usan datos reales del
  catálogo y `solar-engine`.
- Catálogo y asociaciones intactos: 50 destinos, IDs de asociación 1–50 únicos, 423 archivos de
  medios, 0 audios.
- Arquitectura intacta: `three` solo en `atlas/engine/`, comunicación por `AtlasBridgeService`, un
  `simTime` en `TimeController`, ticker GSAP compartido, sin segundo renderer ni bucle.

### 2.3 Hallazgos abiertos (no corregidos en esta fase)

| # | Hallazgo | Tipo | Impacto | Recomendación |
|---|---|---|---|---|
| 1 | `.page-dots` de la shell global sobresalen en móvil (390/360) y la `Navbar` global en 195 px CSS (zoom 200 % móvil) | Preexistente, fuera de alcance | Menor; no hay scroll horizontal (`scrollW = vw`) | Tratar en una misión de shell si el usuario lo autoriza |
| 2 | En zoom 200 % móvil (195×422) la página requiere scroll vertical (alto 674 px) para ver el panel completo | Limitación conocida y aceptada en la Fase 0/1 | Menor | Sin acción |
| 3 | El subtítulo de marca se trunca con puntos suspensivos en pantallas estrechas | Diseño responsive | Muy menor; el nombre completo está en `aria-label` | Aceptado |
| 4 | Los resultados de búsqueda son `<li role="option">` con un `<button>` dentro (nombre AX = botón) | Patrón preexistente | Menor | Se mantiene para no romper las pruebas y el manejo de teclado actual |
| 5 | El aviso de bundle inicial (525,58 kB > 500 kB) sigue activo | Preexistente (P-08) | Informativo; no rompe | Presupuesto global del proyecto; fuera de alcance |
| 6 | Estabilidad T3 de 61 min no se repitió sobre la interfaz nueva | Cobertura no repetida | Sin impacto esperado: motor y bucle sin cambios | Repetir si se desea antes de publicar |
| 7 | Validación con lector de pantalla con voz (Narrador) | Pendiente de validación manual (C) | Accesibilidad hablada no confirmada | Sesión manual de 5–10 min |
| 8 | Derechos de autor, fuente y licencia de los 50 vídeos; correspondencia y licencias de los 48 audios | Bloqueado por terceros (D) | Impide publicar; audios no integrados | Esperar autorización del usuario/terceros |
| 9 | Error de consola `THREE.WebGLRenderer: Error creating WebGL context` al simular ausencia de WebGL | Provocado en la prueba | Ninguno en uso normal (0 errores) | Es el comportamiento esperado del respaldo 2D |

No hay hallazgos **nuevos** de bloqueo ni de regresión funcional o de accesibilidad introducidos por el
rediseño.

## 3. Comprobaciones finales

- `npx ng build`: **exit 0** (`datos/build-final-rediseno.log`).
- `npx ng test --watch=false`: **exit 0, 217/217 en 28 archivos** (`datos/test-final-rediseno.log`).
- Navegador real: 17 capturas y 0 errores de consola; árbol AX y teclado correctos; regresión de
  paneles, tiempo, lugares, mapa, capas, país, destino, portal/vídeo y Escape correcta; 2D sin WebGL
  desde el arranque correcta.
- Git: rama `main`, HEAD `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`, 17 `M` preexistentes, 121
  entradas sin seguimiento, staging vacío, sin commit, push ni despliegue.

## 4. Veredicto

**APTO TÉCNICAMENTE PARA REVISIÓN DEL USUARIO. VALIDADO MEDIANTE PRUEBAS EN NAVEGADOR REAL.
NO APTO PARA PUBLICACIÓN HASTA RESOLVER DERECHOS DE LOS 50 VÍDEOS.**

Categorías del cierre:

- **A. Completado técnicamente:** rediseño de interfaz (barra, cuatro paneles, responsive, hoja
  inferior, animaciones, eliminación de modos solares, documentación).
- **B. Validado mediante pruebas:** build, 217/217 pruebas unitarias, capturas en 6 tamaños y zoom
  200 %, árbol AX, teclado, Escape, regresión funcional, movimiento reducido y alternativa 2D sin
  WebGL desde el arranque.
- **C. Pendiente de validación manual:** sesión con lector de pantalla con voz (Narrador). No
  declarado validado.
- **D. Bloqueado por terceros:** derechos de autor, fuente y licencia de los 50 vídeos;
  correspondencia y licencias de los audios de Descargas; licencia cartográfica y de texturas.
  Impide publicar. No hay autorización de publicación de vídeos.
- **E. No ejecutado:** ninguno nuevo del rediseño; la estabilidad larga T3 no se repitió (motor sin
  cambios).
