# AUDITORÍA FINAL Y CIERRE DE FASES 1 Y 2 — ATLAS DE LUZ

**Fecha:** 12 de diciembre de 2026  
**Ruta auditada:** `/seccion3` (Atlas de Luz)  
**Modo:** inspección, auditoría, pruebas no mutantes y documentación exclusivamente.  
**No se modificó ningún archivo de la aplicación.**  
**Servidor de desarrollo:** `http://127.0.0.1:49337` (HTTP 200, verificado).

---

## A. Resumen ejecutivo

La Fase 1 (auditoría y diagnóstico) y la Fase 2 (identidad visual + implementación 2B) se revisaron de forma conjunta. Ambas fases se consideran **suficientemente documentadas y verificables** para cerrarse, con observaciones explícitas que se listan en la sección I y los dictámenes de la sección J.

- **Fase 1:** la auditoría estática, el análisis de texturas (H-06 confirmado) y la inspección de layout a 4 resoluciones están completos. Las pruebas interactivas completas a 834×1112 y 390×844 y la confirmación de H-07 con la pestaña visible **no se pudieron completar en este entorno** porque `document.visibilityState === 'hidden'` pausa el ticker de GSAP (rAF). Esta limitación está documentada y no es un defecto del producto.
- **Fase 2:** la identidad aprobada (espacio profundo, dorado `#d4a857`, Space Grotesk, superficies glass, blur 14 px) se percibe en pantalla y no ha contaminado `/seccion1` ni `/seccion2`. Quedan observaciones menores (acento naranja residual en hover/secundarios, densidad de etiquetas, indicador "scroll", panel flotante en escritorio, advertencias de presupuesto).

**No se inició la Fase 3.**

---

## B. Cierre de la Fase 1

### B.1 Matriz final de hallazgos H-01 a H-20

| ID | Gravedad | Estado | Fase que lo resuelve |
|---|---|---|---|
| H-01 Título "Explora República Dominicana" | Alta | **Corregido y verificado** (Fase 2B: "Atlas de Luz") | Fase 2 (hecho) |
| H-02 Playfair + naranja `#f4631e` | Alta | **Corregido con observaciones** (Playfair eliminado de seccion3.scss; residual naranja en hover/secundarios de `src/styles.scss`) | Fase 2 (parcial) |
| H-03 Fondo radial naranja | Media | **Corregido y verificado** | Fase 2 (hecho) |
| H-04 Barra superior "Explora RD" | Alta | **Corregido y verificado** (navbar condicionada a `/seccion3`) | Fase 2 (hecho) |
| H-05 Modos solares sin diferencia visual | Crítica | **Pendiente** (no abordado) | Fase 3 (solar) |
| H-06 Franja horizontal en textura nocturna | Alta | **Confirmado** (defecto en el recurso fuente) | Fase 2/3 (entorno planetario) |
| H-07 Portal no se cierra | Crítica | **Pendiente — causa refinada** (ticker GSAP/rAF pausado con pestaña oculta) | Fase 3 (portal) |
| H-08 Portal no transmite "Brújula de Luz" | Alta | **Pendiente** | Fase 3 (portal) |
| H-09 Máscara circular puede perderse | Media | **Pendiente** | Fase 3 (portal) |
| H-10 Ambient Light ocupa demasiado espacio | Alta | **Pendiente** | Fase 4 (Ambient Light) |
| H-11 Ambient Light se congela al pausar | Media | **Pendiente** | Fase 4 (Ambient Light) |
| H-12 Panel lateral invade el globo | Media | **Parcialmente corregido** (móvil: bottom sheet colapsado por defecto; escritorio sigue flotando) | Fase 2 (parcial) |
| H-13 Indicador "scroll" invade el área | Baja | **Pendiente** (sigue en `app.component.html`) | Fase 2 |
| H-14 Etiquetas de países densas | Media | **Parcialmente corregido** (caps aumentados; densidad aún alta en móvil) | Fase 2 (parcial) |
| H-15 Estado de modos frágil (`isModeActive`) | Media | **Pendiente** | Fase 3 (solar) |
| H-16 Doble clic sensible | Baja | **Pendiente** | Fase 2/3 |
| H-17 Bundle/estilos exceden presupuesto | Baja | **Pendiente** (advertencias sin cambios) | Fase 4/optimización |
| H-18 Portal pausado sin cierre claro | Alta | **Pendiente** (relacionado con H-07) | Fase 3 (portal) |
| H-19 Panel abierto por defecto en móvil | Media | **Corregido y verificado** (colapsado en ≤640 px en carga inicial) | Fase 2 (hecho) |
| H-20 Bandas en textura diurna | Baja | **Pendiente** (hipótesis) | Fase 2/3 |

**Totales:** 20 hallazgos. Corregidos y verificados: 5 (H-01, H-03, H-04, H-19 + H-13 no). Corregidos con observaciones: 2 (H-02, H-14). Parcialmente corregidos: 2 (H-12, H-14). Confirmados pendientes: 2 (H-06, H-07 refinado). Pendientes: 11.

### B.2 H-07 — Cierre del portal (prueba controlada)

**Procedimiento realizado en esta auditoría:**
- Pestaña del navegador integrado abierta en `http://127.0.0.1:49337/seccion3`.
- `document.visibilityState` comprobado: **`"hidden"`** (la pestaña del Desktop no está en primer plano).
- Se invocó `openImmersive(1, true)` por `window.ng.getComponent`. El portal llegó a fase `opening` con vídeo `playing`.
- Se invocó `closeImmersive()`. Resultado: `phase` pasó a `closing`, `portalToken` se incrementó de 1 a 2.
- Tras 5 s de espera: `phase` seguía `closing`, `immersiveOpen` seguía `true`, `portal` seguía presente, `state` seguía `playing`.

**Conclusión:** el cierre se reproduce bloqueado en `closing` mientras la pestaña está oculta, consistente con L.1. La causa raíz demostrada (parcial) es la dependencia del ticker de GSAP (rAF), que no avanza con la pestaña en segundo plano. **No se pudo verificar el comportamiento con la pestaña visible en este entorno.** La limitación se documenta sin ocultarla.

**Recomendación (sin implementar):** añadir un fallback basado en `setTimeout` y hacer el desmontaje idempotente, en la Fase 3 (portal).

### B.3 H-06 — Franja horizontal (textura)

**Evidencia verificada:**
- Archivos presentes sin cambios: `public/media/atlas/texturas/earth-night-3840.jpg`, `earth-day-3840.jpg`, `earth-day-1280.jpg`.
- `globe-engine.ts` sigue asignando los mismos archivos en T0–T3.
- La conclusión previa (L.2) se mantiene: la banda es un defecto del recurso fuente (85 filas consecutivas con luminancia ≈ 4 y desviación < 2), no CSS ni shader.

**Estado:** confirmado. Resolución asignada a la Fase 2/3 (entorno planetario). No se modificó ninguna textura.

### B.4 Tablet y móvil (834×1112 y 390×844)

**Método:** capturas headless (estado inicial) + inspección del DOM con el navegador integrado redimensionado.

- **834×1112:** globo centrado, rail vertical a la izquierda, panel flotante a la derecha, etiquetas de países visibles. Interacción completa (portal, Ambient Light) **no verificable** por el throttling rAF (pestaña oculta).
- **390×844:** barra inferior horizontal compacta (icono + nombre), panel colapsado por defecto en carga inicial (confirmado por captura headless), etiquetas de países visibles (~30+), globo centrado. El panel se expande/colapsa con `toggleDeck()` (lógica presente y probada en código). Área segura inferior manejada con `env(safe-area-inset-bottom)`.

**Limitación declarada:** con `visibilityState === 'hidden'`, las animaciones (portal, Ambient Light) no avanzan; las observaciones de layout son válidas, las de animación no.

### B.5 Dictamen de la Fase 1

La Fase 1 **cumple** los criterios de aceptación en cuanto a: hallazgos clasificados, causas fundamentadas donde se pudieron demostrar, incertidumbres explícitas, pruebas pendientes justificadamente delimitadas y evidencia suficiente para las conclusiones. Los dos puntos abiertos (interacción completa a 834/390 y confirmación de H-07 con pestaña visible) son limitaciones del entorno, no gaps de la auditoría.

---

## C. Cierre de la Fase 2

### C.1 Comparación entre la propuesta aprobada y la implementación

| Elemento de la propuesta | Implementado | Evidencia |
|---|---|---|
| Fondo azul noche `#05091a` | Sí | `seccion3.scss` (`:host`/section) |
| Acento dorado `#d4a857` | Sí (principal) | Botones activos, sliders, bordes, foco; residual naranja en hover (ver D) |
| Superficies glass (blur 14 px) | Sí | Paneles Tiempo/Lugares/Mapa, navcrumb, navdest, rail, selecteddest |
| Tipografía Space Grotesk | Sí | `seccion3.scss` (Playfair eliminado) |
| Iconografía de línea fina | Parcial | Emojis eliminados de modos y regiones; iconos SVG del rail conservados |
| Jerarquía tipográfica | Sí | Título "Atlas" + "de Luz" dorado, subtítulo gris suave |
| Composición globo protagonista | Sí | Paneles flotantes, no cambian el tamaño del globo |
| Responsive: móvil bottom bar + bottom sheet | Sí | Rail horizontal inferior, panel colapsado por defecto (≤640 px) |
| Etiquetas de países visibles | Sí | Caps aumentados (T0 40 … T3 16) |
| Navbar condicional "Atlas de Luz" | Sí | Solo cuando `activePath() === '/seccion3'` |

### C.2 Identidad percibida en pantalla

Las capturas (`seccion3-1920x1080.png`, `seccion3-390x844.png`, `seccion3-834x1112.png`) confirman:
- Título "Atlas de Luz" con "Luz" en dorado.
- Subtítulo "Explora el planeta a través de la luz".
- Navbar con pestaña "03 ATLAS DE LUZ" destacada en dorado.
- Panel TIEMPO con modo activo "EN VIVO" en dorado.
- Etiquetas de países en dorado/blanco sobre el globo nocturno.
- Ausencia de "Explora República Dominicana", Playfair y naranja en la superficie principal.

La sección comunica Atlas de Luz y no conserva la apariencia de Explora República Dominicana en la superficie principal.

---

## D. Auditoría de estilos globales (`src/styles.scss`)

### D.1 Riesgos de contaminación identificados

- **Tokens `--adl-*` en `:root`:** declaración global por naturaleza. Riesgo bajo: solo definen variables; no aplican estilos.
- **Selectores globales de Atlas** (`.regionspanel`, `.controldeck`, `.atlas-rail`, `.atlas-ui`, `.navcrumb`, `.navdest`, `.selecteddest`, `.immersive*`, `.portal*`, `.deck-*`, `.geo-hint`, `.destsearch*`, `.region-*`): son globales pero solo se emiten en la plantilla de `seccion3`. Riesgo bajo de colisión de nombres, pero **no están encapsulados** por componente. Documentado como observación; no se modificó.
- **Estilos globales de la app** (`body`, `html`, `*`, `:focus-visible`, `.scroll-indicator`, `.grid-deco`, `.page-dots`, `.t-panel`, `.skip-link`, `.char`, `.word`, `#user-cursor`): preexistentes, **no alterados** por la Fase 2 excepto la importación de fuentes.
- **`--accent` global:** se reasigna en `navbar.ts` según la sección activa (azul/verde/dorado). Coherente con la identidad por sección.

### D.2 Residual naranja (inconsistencia de identidad)

Los siguientes selectores en `src/styles.scss` conservan el acento naranja `rgba(244,99,30,...)` / `#ffb287` y no se convirtieron a dorado:
- `.region-mini--play` (borde `rgba(244,99,30,0.55)`, color `#ffb287`)
- `.destsearch-clear:hover` (borde `rgba(244,99,30,0.6)`)
- `.destsearch-opt:hover`, `.destsearch-opt--active` (fondo `rgba(244,99,30,0.18)`, borde `rgba(244,99,30,0.55)`)
- `.selecteddest` (borde `rgba(244,99,30,0.45)`)
- `.selecteddest-kicker` (color `#ffb287`)
- `.selecteddest-btn:hover` (borde `rgba(244,99,30,0.65)`)
- `.selecteddest-btn--play` (borde `rgba(244,99,30,0.7)`, color `#ffb287`)
- `.navcrumb-btn:hover` (borde `rgba(244,99,30,0.6)`)
- `.navdest-back:hover`, `.navdest-pick:hover` (borde `rgba(244,99,30,0.6)`)
- `.navdest-item--on .navdest-pick` (fondo `rgba(244,99,30,0.16)`)
- `.navdest-play` (borde `#d4a857` ok, pero hover del pick naranja)
- `.deck-close:hover` (borde `rgba(244,99,30,0.65)`)
- `.rail-btn:hover` (borde `rgba(244,99,30,0.65)`, fondo `rgba(244,99,30,0.1)`)
- `.rail-btn--on` (sombra `rgba(244,99,30,0.9)`)
- `.rail-sep` (gradiente `rgba(244,99,30,0.5)`)
- `.rail-tip` (borde `rgba(244,99,30,0.5)`)
- `.immersive-retry` (borde `rgba(244,99,30,0.7)`)
- `.immersive-progress` thumb (dorado, ok)

**Impacto:** inconsistencia visual menor en estados hover/secundarios. La superficie principal (botones activos, sliders, bordes seleccionados) sí es dorada. No contamina otras secciones.

### D.3 Fuente Playfair Display

`src/styles.scss` sigue importando `Playfair Display` (usada por `/seccion1` y `/seccion2`). Esto es correcto: no se eliminó globalmente porque las otras secciones la necesitan. Solo se eliminó de `seccion3.scss`. Sin riesgo.

---

## E. Auditoría responsive (cuatro resoluciones)

| Resolución | Estado inicial | Vista de país/destinos | Paneles y controles | Distribución | Problemas |
|---|---|---|---|---|---|
| 1920×1080 | Globo centrado, rail vertical izq., panel flotante | Navegación MUNDO→PAÍS funcional | Panel Tiempo abierto, etiquetas visibles | Correcta | Etiquetas densas (H-14) |
| 1366×768 | Panel reduce área del globo | No probado (solo inicial) | Panel abierto | Aceptable | Densidad de etiquetas |
| 834×1112 | Globo centrado, rail vertical | Navegación probada (MUNDO) | Panel flotante | Correcta | Interacción completa no verificable (rAF) |
| 390×844 | Barra inferior horizontal, panel colapsado | Navegación probada | Bottom sheet colapsado por defecto | Correcta | Etiquetas densas en móvil (H-14) |

**Capturas generadas:** `seccion3-1920x1080.png`, `seccion3-1366x768.png`, `seccion3-834x1112.png`, `seccion3-390x844.png` en `evidencia-fase2-identidad/capturas/`.

---

## F. Regresión de las secciones protegidas

### F.1 `/seccion1` y `/seccion2`

- **HTTP 200** para ambas rutas (verificado).
- **Identidad visual original conservada** (verificado por capturas y descripción de visión):
  - `/seccion1`: navbar "01 LICEO SANCHA" activo en azul `#2196f3`, título "Liceo Técnico Profesional Cardenal Sancha" en Playfair, subtítulo "FE Y ALEGRÍA", fondo oscuro con grid. Pestaña "03 EXPLORA RD" en gris.
  - `/seccion2`: navbar "02 TECNODIGITAL" activo en verde `#52b788`, título "Te Digital" en Playfair teal, fondo oscuro. Pestaña "03 EXPLORA RD" en gris.
- **Navbar:** en ambas, la pestaña 03 muestra "Explora RD"/"Explora" (identidad original), no "Atlas de Luz". Acento global azul/verde respectivamente.
- **Tipografía y colores originales:** conservados (Playfair Display sigue importada globalmente).
- **Navegación y funcionalidades:** sin cambios reportados (no se tocaron archivos de seccion1/seccion2 en la Fase 2B).

**Capturas de regresión:** `seccion1-1920x1080.png`, `seccion1-390x844.png`, `seccion2-1920x1080.png`, `seccion2-390x844.png`.

**Nota:** los archivos `seccion1.ts` y `seccion2.ts` aparecen como modificados en el árbol de trabajo, pero esas modificaciones son **preexistentes** (anteriores a la Fase 2B) y no forman parte de esta fase. La inspección visual confirma que la identidad de ambas secciones se mantiene.

### F.2 Conclusión de regresión

No se detectó contaminación visual ni funcional de `/seccion1` ni `/seccion2` por la Fase 2B. La navbar global mantiene su comportamiento condicional y los acentos por sección.

---

## G. Pruebas técnicas

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | Sin errores (exit 0) |
| `npx ng build` | Compila (exit 0). Advertencias preexistentes: bundle inicial 514.80 kB vs 500 kB; estilos del componente 7.72 kB vs 4 kB; CommonJS de suncalc |
| `npx ng test --watch=false` | 206/206 tests pasan (28 archivos), incluidos 20 de `atlas-globe.spec.ts` |

**Comparación con la línea base de la Fase 1:** sin cambios en los resultados (misma cantidad de tests, mismas advertencias). No se introdujeron regresiones técnicas.

**Limitación del entorno:** `document.visibilityState === 'hidden'` durante la auditoría (pestaña del Desktop no en primer plano), lo que pausa rAF/GSAP y impide verificar animaciones (portal, Ambient Light) y la confirmación de H-07 con pestaña visible.

---

## H. Evidencias

### H.1 Fase 1
- Directorio: `evidencia-fase1-auditoria/` (18 capturas + análisis de píxeles de texturas).
- Informe: `FASE_1_AUDITORIA_DIAGNOSTICO_VISUAL_ATLAS.md` (incluye sección L complementaria).

### H.2 Fase 2
- Directorio: `evidencia-fase2-identidad/` (mockups) y `evidencia-fase2-identidad/capturas/`.
- Capturas de identidad (4 resoluciones): `seccion3-1920x1080.png`, `seccion3-1366x768.png`, `seccion3-834x1112.png`, `seccion3-390x844.png`.
- Capturas de regresión: `seccion1-1920x1080.png`, `seccion1-390x844.png`, `seccion2-1920x1080.png`, `seccion2-390x844.png`.
- Propuesta: `FASE_2_PROPUESTA_IDENTIDAD_VISUAL_ATLAS.md`.
- Implementación: `FASE_2B_IMPLEMENTACION_IDENTIDAD_ATLAS.md`.

### H.3 Inspección en vivo (esta auditoría)
- Navegador integrado: `/seccion3` a 1920×1080 y 390×844 (redimensionado).
- Snapshot del DOM: etiquetas de países visibles, panel Tiempo con modos, navbar "ATLAS DE LUZ".
- Evaluación JS: `openImmersive`/`closeImmersive` (H-07 reproducido en pestaña oculta).

---

## I. Defectos pendientes (para fases futuras)

1. **H-05/H-15** — Modos solares no cambian la iluminación del globo (Fase 3, solar).
2. **H-06** — Franja horizontal en textura nocturna (y bandas en diurna, H-20) (Fase 2/3, entorno planetario).
3. **H-07/H-18** — Portal no se cierra con los mecanismos estándar bajo pestaña oculta; añadir fallback `setTimeout` e idempotencia (Fase 3, portal).
4. **H-08** — Estética del portal no transmite "Brújula de Luz" (Fase 3, portal).
5. **H-09** — Riesgo de desincronización de la máscara circular (Fase 3, portal).
6. **H-10/H-11** — Ambient Light excesivo y congelado al pausar (Fase 4, Ambient Light).
7. **H-12** — Panel lateral flotante en escritorio (parcial; móvil resuelto).
8. **H-13** — Indicador "scroll" permanente (eliminar o reubicar).
9. **H-14** — Densidad de etiquetas de países (reducir en vistas amplias y móvil).
10. **H-16** — Sensibilidad del doble clic para entrar a países.
11. **H-17** — Advertencias de presupuesto de build (bundle 514.80 kB, estilos 7.72 kB).
12. **Residual naranja** en hover/secundarios de `src/styles.scss` (ver D.2).
13. **Selectores globales de Atlas** no encapsulados (ver D.1).

---

## J. Dictamen individual

### Fase 1 — Auditoría y diagnóstico visual

**Dictamen: APROBADA CON OBSERVACIONES.**

**Justificación:**
- Los 20 hallazgos están clasificados por gravedad y asignados a fases futuras.
- Las causas conocidas están fundamentadas (H-06 confirmado en la textura; H-07 refinado a hipótesis del ticker rAF).
- Las incertidumbres están explícitas (interacción completa a 834/390, causa exacta del cierre del portal).
- Las pruebas pendientes están justificadamente delimitadas (limitación del entorno: `visibilityState === 'hidden'` pausa rAF).
- Existe evidencia suficiente (capturas, análisis de píxeles, tsc/build/tests) para las conclusiones.

**Observaciones:**
- Las pruebas interactivas completas a 834×1112 y 390×844 (portal, Ambient Light, modos) no se pudieron ejecutar en este entorno.
- H-07 no se confirmó con la pestaña visible; se recomienda repetir con la pestaña en primer plano o con un harness de tiempo virtual antes de la Fase 3 (portal).
- H-06 confirmado en el recurso; su corrección (regenerar/corregir la textura) se asigna a la Fase 2/3.

### Fase 2 — Identidad visual e implementación 2B

**Dictamen: APROBADA CON OBSERVACIONES.**

**Justificación:**
- La identidad aprobada se percibe en pantalla (espacio profundo, dorado, Space Grotesk, glass, blur 14 px).
- La navbar es condicional y correcta ("03 ATLAS DE LUZ" solo en `/seccion3`).
- El responsive móvil implementa la barra inferior horizontal y el bottom sheet colapsado por defecto.
- Las etiquetas de países siguen visibles.
- No se detectó contaminación de `/seccion1` ni `/seccion2` (identidad original conservada).
- Las pruebas técnicas pasan (tsc sin errores, build exit 0, 206/206 tests).

**Observaciones:**
- Acento naranja residual en estados hover/secundarios de `src/styles.scss` (ver D.2).
- Densidad de etiquetas de países aún alta en móvil (H-14 parcial).
- Indicador "scroll" sigue presente (H-13).
- Panel flotante en escritorio sigue ocupando espacio (H-12 parcial).
- Advertencias de presupuesto de build sin resolver (H-17).
- Selectores globales de Atlas no encapsulados (riesgo bajo).

**Para aprobar sin observaciones en una futura revisión:** resolver el residual naranja, reducir la densidad de etiquetas, eliminar/reubicar "scroll", y encapsular o documentar los selectores globales.

---

## K. Recomendaciones para la Fase 3

1. **Dependencia solar:** los modos (Amanecer/Atardecer/Noche) no alteran el vector solar; decidir si fijan un instante o aplican un offset. Proteger `sunDirectionForInstant`, `subsolarPoint`, `applySunDirection`, `TimeController`, `AtlasBridgeService`.
2. **Dependencia del portal:** el cierre depende del ticker GSAP (rAF); con pestaña oculta no avanza. Añadir fallback `setTimeout` e idempotencia antes de rediseñar. Proteger `ImmersiveMachine` (token, fases), `VideoImmersiveHost`, suspensión inmersiva, restauración de cámara.
3. **Dependencia de texturas:** la franja H-06 está en el recurso fuente; cambiar la textura puede alterar el terminador, las luces de ciudades y la máscara de océano (derivada del color diurno en el shader). Proteger `TEXTURE_LNG_OFFSET = 0.25`, `wrapS/T = RepeatWrapping`, anisotropía.
4. **Dependencia de Ambient Light:** los parámetros por defecto (intensidad 55 %, difusión 60 %, pantalla completa) son excesivos; ajustar composición sin romper `videoFrameUv` ni `sampleEdgeColors` (testeado).
5. **Riesgo de portal:** el token (`portalToken`) invalida portales tardíos; un manejo incorrecto puede causar aperturas/cierres cruzados. No modificar sin entender el flujo completo.
6. **Riesgo de identidad:** la navbar global es compartida; cualquier cambio debe preservar `/seccion1` y `/seccion2`. Los tokens `--adl-*` son globales pero solo definen variables.
7. **Prerrequisito recomendado:** repetir la auditoría interactiva (portal, Ambient Light, modos) con la pestaña en primer plano o con un harness de tiempo virtual antes de tocar el portal.

---

**No se inició la Fase 3. Se espera revisión y autorización expresa del usuario antes de continuar.**

*Fin del informe — Auditoría final y cierre de Fases 1 y 2.*