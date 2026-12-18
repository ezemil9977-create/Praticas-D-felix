# Fase 1 — Arquitectura de información de Atlas de Luz (`/seccion3`)

Fecha: 16 de diciembre de 2026. Base: `FASE_0_AUDITORIA_INTERFAZ_ATLAS.md` y respuestas aprobadas
del usuario (a)–(f). Este documento define la organización de la interfaz antes de implementarla.

## 1. Principio rector

El globo es el protagonista. La interfaz lo acompaña con una **barra superior de identidad y
herramientas** y un **único panel contextual** que se abre sobre el escenario sin reconstruir la
escena ni bloquear la exploración. Se conservan las funciones reales existentes; no se inventan
modos ni se duplica estado.

## 2. Capas de información

```
/seccion3 (Seccion3)                      sección a pantalla completa; solo monta el atlas
  └─ app-atlas-globe (AtlasGlobe)         anfitrión único de interfaz y estado de UI
       ├─ Barra superior (.atlas-topbar)
       │    ├─ Identidad: «ATLAS DE LUZ · Siempre es hora dorada en algún lugar»
       │    ├─ Herramientas (.atlas-rail.atlas-toolbar): Tiempo · Lugares · Mapa · Capas
       │    └─ Estado: nivel actual (Mundo / País · Destino) + En vivo / Simulado
       ├─ Pila contextual (.atlas-headstack), siempre visible
       │    ├─ Migas (.navcrumb): Mundo › País › Destino + pista de doble clic
       │    ├─ Destinos del país (.navdest) cuando hay país activo
       │    └─ Tarjeta de destino seleccionado (.selecteddest)
       ├─ Panel contextual (.controldeck): un solo panel abierto a la vez
       │    ├─ TIEMPO   ├─ LUGARES   ├─ MAPA   └─ CAPAS
       ├─ Escenario (.stage) con el canvas y las etiquetas DOM del motor
       ├─ Alternativa 2D (.fallback2d) si no hay WebGL o se pierde el contexto
       └─ Capa inmersiva (.immersive) con portal y vídeo (sin cambios de reproductor)
```

## 3. Los cuatro espacios

| Espacio | Contenido real | Fuente de datos |
|---|---|---|
| **TIEMPO** | Conmutador real En vivo / Simulado (el botón «Simulado» congela el instante actual y habilita hora y fecha; «En vivo» y «Ahora» vuelven a la hora real), reloj UTC, fecha UTC, deslizador de minutos UTC y campo de fecha **solo activos en simulado**, zona horaria de referencia (UTC o la del destino seleccionado con su hora local), posición solar informativa (altura y azimut del destino seleccionado; si no hay destino, punto subsolar). **Sin botones Amanecer, Atardecer ni Noche.** | `TimeController`, `core/solar-engine.ts` (`localSun`, `subsolarPoint`, `localTimeLabel`), datos del catálogo |
| **LUGARES** | Buscador de los 50 destinos por nombre o país (teclado ↑↓/Enter, Escape, estado vacío), 7 regiones reales con sus destinos y acciones «Ver en el globo» / «Ver vídeo», pista de doble clic en Mundo, lista de destinos del país activo, tarjeta de destino seleccionado. | `data/busqueda.ts`, `data/regiones.ts`, `data/catalogo.ts`, `mediaFor` |
| **MAPA** | Tres configuraciones de capas reales con descripción breve de lo que cambian: **Cinemático** (nubes del usuario; sin fronteras, líneas, grilla ni polos), **Geográfico** (fronteras, líneas principales y polos; sin grilla), **Exploración** (lo anterior + grilla). Detalle geográfico: país seleccionado con «Quitar», detalle de líneas cuando están activas, intervalo de grilla 15/30/45/90°, nota cartográfica. **No son modos de cámara.** | `core/geo-state.ts`, `applyGeoPreset`, motor (`setGeoState`) |
| **CAPAS** | Interruptores reales: **Nubes**, **Fronteras**, **Líneas geográficas** (con `role="switch"` y `aria-checked`). **Nombres de países** figura como estado fijo «Siempre activos» (`role="status"`), nunca como interruptor apagable. Un solo lugar para las capas, sin duplicar con la barra. | `core/geo-state.ts` (regla permanente `labels: true`), motor |

## 4. Navegación y flujo

1. **Mundo**: globo, etiquetas, líneas y capas activas. Sin ventanas ni marcadores de destino. Pista: «Doble clic en un país para entrar».
2. **País**: doble clic en el territorio (o búsqueda/región/lista). El motor acerca la cámara, emite `nav-country-entered`; la interfaz muestra la lista de destinos del país y hasta 2 ventanas circulares de vista previa (1 en T3).
3. **Destino**: elegir un destino lo selecciona y enfoca sin abrir vídeo. La tarjeta muestra nombre, país, coordenadas, zona horaria, descripción del catálogo y acciones «Ver en el globo», «Ver vídeo», «Quitar selección».
4. **Portal → Vídeo**: «Ver vídeo» o clic en una ventana circular abre la animación de portal y el vídeo inmersivo. El portal sigue siendo la entrada al vídeo; no se añade una pantalla intermedia. Al cerrar se restaura cámara y foco.
5. **Escape** (orden invariable): inmersión → país → resultados de búsqueda → regiones → detalle geográfico → panel contextual plegado. El segundo Escape en país regresa a Mundo.

## 5. Reglas de estado y convivencia

- Un **solo panel principal abierto a la vez**: abrir otra pestaña sustituye el contenido; pulsar la pestaña activa o la X pliega el panel; Escape también lo pliega.
- Al cerrar y reabrir se conserva el estado: pestaña activa, nivel de navegación, país, destino seleccionado, búsqueda y capas. Nada se reinicia.
- Las migas y la tarjeta de destino seleccionado permanecen visibles fuera del panel.
- La barra superior vive dentro de `app-atlas-globe`; no se toca la `Navbar` global ni `app.component.html`.
- No se duplica el estado del motor ni el reloj: las señales actuales de `AtlasGlobe` siguen siendo el espejo de UI y `TimeController` la única fuente temporal.

## 6. Comportamiento responsive

| Formato | Barra y panel | Notas |
|---|---|---|
| Escritorio (>1024 px, horizontal) | Barra superior horizontal con identidad, herramientas y estado. Panel flotante a la izquierda bajo la barra. Pila contextual a la derecha. | El globo queda libre en el centro. |
| Tablet horizontal (641–1180 px) | Igual que escritorio, panel más estrecho. | Sin solapes críticos. |
| Tablet vertical (641–1024 px, vertical) | Barra de herramientas inferior en horizontal; panel como hoja inferior con asa, cabecera arrastrable y botón de cierre; arranca plegado. El motor reencuadra el planeta con `setBottomInset`. | Restauración exacta al plegar. |
| Móvil (≤640 px) | Barra inferior de cuatro pestañas (icono + nombre); hoja inferior plegada al inicio, con asa, arrastre, cierre y Escape; sin scroll horizontal. | Objetivos ≥44 px; en ≤300 px la barra pasa a dos filas. |
| Zoom 200 % (p. ej. 195×422 CSS) | La página puede desplazarse en vertical; el atlas conserva altura mínima; los paneles siguen utilizables. | Sin recorte horizontal. |

## 7. Animación

- GSAP con el ticker global existente; sin bucles nuevos ni timelines que compitan con el globo.
- Apertura del panel y entrada de la barra con animación corta (≤0,22 s). Con `prefers-reduced-motion` el cambio es inmediato.
- Los tweens se matan al destruir el componente.
- Las animaciones existentes del portal, la inmersión y la luz ambiental no se modifican.

## 8. Accesibilidad

- Herramientas con `aria-expanded`, `aria-controls`, nombre accesible y foco visible; panel con etiqueta; cierre con nombre.
- Conmutadores con `role="switch"` y `aria-checked`; estado de nombres con `role="status"`.
- Región `aria-live="polite"` para anuncios de modo, capas, país y destino; estado de carga anunciable.
- Navegación completa por teclado (Tab, Enter/Espacio, Escape, flechas en búsqueda, Espacio en vídeo).
- Alternativa 2D intacta; contraste de texto sobre superficies oscuras; zoom 200 %.

## 9. Trazabilidad con las restricciones

- No se toca `atlas/engine/*`, portales, reproductor, catálogo, manifiesto de medios ni datos.
- No se integran audios. Derechos de los 50 vídeos siguen pendientes.
- `/seccion1`, `/seccion2`, `Navbar`, `app.component.html` y los 17 `M` preexistentes no se alteran.
- Sin commit, push ni despliegue.
