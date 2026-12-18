# FASE 2A — PROPUESTA DE IDENTIDAD VISUAL DE ATLAS DE LUZ (`/seccion3`)

**Fecha:** 12 de diciembre de 2026  
**Ruta:** `/seccion3` (Atlas de Luz)  
**Tipo:** definición y presentación de identidad visual. **No se ha modificado ningún archivo del producto.**  
**Base:** inventario y hallazgos de `FASE_1_AUDITORIA_DIAGNOSTICO_VISUAL_ATLAS.md` (H-01…H-20), código de `src/app/pages/seccion3`, `src/styles.scss`, y la maqueta `evidencia-revision-visual-atlas/mockup-portal.html`.  
**Estado:** esperando aprobación expresa del usuario. No se implementa nada hasta la aprobación.

**Resumen en una frase:** Atlas de Luz deja de verse como "Explora República Dominicana" y pasa a ser una experiencia inmersiva de exploración planetaria, con espacio profundo, acento dorado cálido, superficies de cristal y minimalismo inteligente; el planeta sigue siendo el protagonista.

---

## 0. Cómo leer esta propuesta

- Las secciones A–M responden al punto 9 del encargo (entregables de la Fase 2A).
- Cada color incluye valor HEX y función.
- Cada decisión sobre un elemento heredado se justifica en la sección J.
- Los mockups están en `evidencia-fase2-identidad/` y se referencian en la sección de mockups.
- Las decisiones que necesitan aprobación explícita se marcan con **[DECISIÓN]**.

---

## A. Concepto artístico

### A.1 Idea central

Atlas de Luz es una experiencia inmersiva para descubrir el planeta a través de la luz.

No es una agencia de viajes. No es un catálogo turístico. No es una página convencional de destinos. No es una interfaz administrativa colocada encima de un globo 3D.

La experiencia debe transmitir cinco cosas: exploración, descubrimiento, profundidad, elegancia y conexión con el planeta.

Lema conceptual: **«Siempre es hora dorada en algún lugar»**.

### A.2 Los cuatro pilares de la identidad

**1. Espacio profundo.**  
Los fondos son oscuros con profundidad. Negros azulados y tonos azul noche. Sensación de espacio abierto. Gradientes atmosféricos sutiles. Se evitan fondos planos que parezcan una aplicación convencional. El espacio debe sentirse como un cielo nocturno con profundidad, no como una pantalla gris.

**2. Luz dorada.**  
El dorado cálido es el acento visual. La luz ambiental se usa con moderación. Hay contraste entre zonas oscuras y zonas iluminadas. Los brillos son controlados, no efectos luminosos excesivos. La luz transmite significado (estado activo, foco de atención, portal) y no se convierte en decoración permanente.

**3. Transparencia y profundidad.**  
Los paneles tienen transparencias controladas. Las superficies se integran con el entorno. Hay separación clara entre elementos. Las sombras y la profundidad son discretas. Los paneles no parecen ventanas genéricas de un panel de control.

**4. Minimalismo inteligente.**  
Los controles son reconocibles. Hay pocos elementos simultáneos. La jerarquía visual es clara. La tipografía es elegante y legible. La iconografía es consistente. La información es contextual, sin explicaciones innecesarias.

Regla de oro: **no se usa texto para explicar acciones que un símbolo universal ya representa.** Lápiz = editar. Lupa = buscar. Reloj = tiempo. Engranaje = configuración. Capas = opciones de visualización. Los controles tienen nombres accesibles y tooltips cuando hace falta.

### A.3 Lo que la identidad NO es

- No es el naranja `#f4631e` de Explora RD.
- No es la serif Playfair Display.
- No es el fondo radial naranja.
- No es la barra `01 LICEO SANCHA / 02 TECNODIGITAL / 03 EXPLORA RD`.
- No es un dashboard con paneles opacos apilados.
- No es un efecto luminoso permanente sobre el globo.

### A.4 Relación con las fases posteriores

La identidad reserva espacio visual para que la iluminación del planeta (Fase 3), la atmósfera, los modos solares (Fase 4) y el portal (Fase 5) sean protagonistas. La interfaz no compite con ellos: se retira cuando el usuario está inmerso y vuelve cuando sale.

---

## B. Referencias visuales y justificación

### B.1 Referencias conceptuales (no copia de obras)

| Referencia | Qué se toma | Qué se evita |
|---|---|---|
| Interfaces de exploración espacial (NASA Eyes, Celestia) | Fondo profundo, etiquetas discretas, globo protagonista | Estética de "consola de control" |
| Apps de astronomía (Stellarium, SkySafari) | Etiquetas limpias, iconos finos, modo nocturno | Densidad de datos |
| Diseño de producto premium (Apple, Linear) | Transparencias controladas, espaciado generoso, tipografía legible | Minimalismo vacío sin jerarquía |
| Cartografía náutica y astrolabios | Iconos de brújula, anillos, dorado cálido, líneas finas | Glifos copiados de obras (Black Clover) |
| Fotografía de "hora dorada" | Contraste cálido/frío, degradados suaves, luz con significado | Efectos de brillo excesivos |

### B.2 Justificación de las decisiones

- **Dorado cálido en lugar de naranja.** El naranja `#f4631e` es el acento de Explora RD. El dorado `#d4a857` evoca la "hora dorada", el lema del proyecto, y se lee como luz, no como marca institucional.
- **Azul noche en lugar de negro puro.** El negro puro (#000) se siente como "pantalla apagada". El azul noche (#05091a) se siente como espacio abierto y da profundidad.
- **Transparencias en lugar de paneles opacos.** El globo es el protagonista; los paneles deben integrarse con él, no taparlo.
- **Tipografía sans-serif geométrica (Space Grotesk) en lugar de serif editorial.** Playfair Display es la tipografía de Explora RD. Space Grotesk ya está cargada en el proyecto, es legible en móvil y tiene un carácter técnico-elegante sin ser futurista.
- **Iconos de línea fina en lugar de emojis.** Los emojis (🌅🌇🌙⏱📍) son decoración heredada. Los iconos de línea fina (stroke 1.5) son consistentes, escalables y reconocibles.

---

## C. Paleta cromática

### C.1 Colores del entorno

| Token | HEX | RGB | Función |
|---|---|---|---|
| `--adl-space-0` | `#05091a` | 5, 9, 26 | Fondo principal del espacio profundo. Base de la sección. |
| `--adl-space-1` | `#0a0e1f` | 10, 14, 31 | Fondo secundario, degradados atmosféricos. |
| `--adl-space-2` | `#0d1322` | 13, 19, 34 | Superficie de paneles (fondo opaco de respaldo). |
| `--adl-space-3` | `#141a2e` | 20, 26, 46 | Superficie elevada (hover de panel, tarjeta activa). |

### C.2 Acento dorado

| Token | HEX | RGB | Función |
|---|---|---|---|
| `--adl-gold` | `#d4a857` | 212, 168, 87 | Acento principal. Estados activos, botones primarios, foco, separadores. |
| `--adl-gold-bright` | `#e8c88a` | 232, 200, 138 | Highlight del dorado. Texto sobre fondo oscuro, brillo del núcleo. |
| `--adl-gold-dim` | `#8a6e3a` | 138, 110, 58 | Dorado apagado. Bordes inactivos, separadores sutiles. |
| `--adl-gold-glow` | `rgba(212,168,87,0.35)` | — | Glow de foco y sombra de botones activos. |

### C.3 Superficies y bordes

| Token | Valor | Función |
|---|---|---|
| `--adl-surface` | `rgba(10,16,30,0.55)` | Fondo de paneles flotantes (con blur). |
| `--adl-surface-strong` | `rgba(10,16,30,0.78)` | Fondo de paneles con contenido denso (listas, resultados). |
| `--adl-surface-hover` | `rgba(212,168,87,0.08)` | Fondo de hover en elementos interactivos. |
| `--adl-border` | `rgba(255,255,255,0.08)` | Borde de paneles y separadores. |
| `--adl-border-strong` | `rgba(255,255,255,0.16)` | Borde de inputs y botones secundarios. |
| `--adl-border-gold` | `rgba(212,168,87,0.45)` | Borde de elementos activos o seleccionados. |
| `--adl-blur` | `14px` | Desenfoque de paneles flotantes. |
| `--adl-shadow` | `0 18px 40px -18px rgba(0,0,0,0.85)` | Sombra de paneles flotantes. |
| `--adl-shadow-gold` | `0 8px 22px -10px rgba(212,168,87,0.5)` | Sombra de botones primarios. |

### C.4 Texto

| Token | HEX | Función |
|---|---|---|
| `--adl-text` | `#eaf0fa` | Texto principal. |
| `--adl-text-soft` | `#9aa6bd` | Texto secundario, coordenadas, hints. |
| `--adl-text-muted` | `#6b7590` | Texto terciario, etiquetas pequeñas, placeholders. |
| `--adl-text-on-gold` | `#0a0e1f` | Texto sobre fondo dorado (botones primarios). |

### C.5 Estados de interacción

| Token | Valor | Función |
|---|---|---|
| `--adl-state-active` | `--adl-gold` | Elemento seleccionado/activo. |
| `--adl-state-inactive` | `rgba(255,255,255,0.35)` | Elemento inactivo. |
| `--adl-state-hover-border` | `rgba(212,168,87,0.45)` | Borde en hover. |
| `--adl-state-hover-bg` | `rgba(212,168,87,0.08)` | Fondo en hover. |
| `--adl-state-pressed-bg` | `rgba(212,168,87,0.18)` | Fondo en pressed. |
| `--adl-state-disabled` | `opacity: 0.4` | Elemento deshabilitado. |
| `--adl-state-focus` | `2px solid #d4a857` | Anillo de foco (accesibilidad). |

### C.6 Estados de sistema

| Token | HEX | Función |
|---|---|---|
| `--adl-warning` | `#e0a04a` | Advertencia (amber). |
| `--adl-error` | `#e06060` | Error (rojo suave). |
| `--adl-success` | `#6fbf8a` | Éxito (verde suave, uso puntual). |
| `--adl-info` | `#6fa8e0` | Información (azul suave, uso puntual). |

### C.7 Por qué esta paleta y no otra

- **Espacio profundo (azul noche) frente a negro puro:** el negro puro se lee como "pantalla apagada"; el azul noche se lee como espacio abierto y da profundidad sin distraer.
- **Dorado frente a naranja:** el naranja es la marca de Explora RD; el dorado es la luz del lema. El contraste cálido (dorado) sobre frío (azul noche) crea jerarquía sin gritar.
- **Superficies translúcidas frente a opacas:** el globo es el protagonista; los paneles deben integrarse, no tapar.
- **Texto cálido-blanco (#eaf0fa) frente a blanco puro:** reduce el contraste excesivo y se integra con el dorado.

---

## D. Tipografía

### D.1 Fuentes

| Uso | Fuente | Pesos | Notas |
|---|---|---|---|
| Principal (toda la UI) | Space Grotesk | 300, 400, 500, 600, 700 | Ya cargada en `src/styles.scss`. Geométrica, legible, técnica-elegante. |
| Título de sección (opcional) | Space Grotesk 700 con tracking -0.01em | 700 | Sin serif. Evita Playfair Display. |
| Números y coordenadas | Space Grotesk con `font-variant-numeric: tabular-nums` | 400–500 | Alineación de cifras. |

**[DECISIÓN]** Si se desea un título de sección con más carácter editorial, se puede añadir una fuente serif contemporánea (ej. Fraunces o Cormorant Garamond) vía Google Fonts. Esto requiere modificar `src/styles.scss` (carga de fuente) y autorización, porque añade un recurso externo. La propuesta por defecto usa solo Space Grotesk para evitar dependencias nuevas.

### D.2 Jerarquía de tamaños

| Nivel | Tamaño | Peso | Uso |
|---|---|---|---|
| Título de sección | `clamp(2rem, 4vw, 3.5rem)` | 700 | "Atlas de Luz" (encabezado de la sección). |
| Título de panel | `0.68rem` | 600, uppercase, letter-spacing 0.16em | "TIEMPO", "LUGARES", "MAPA". |
| Título de tarjeta | `1.05rem` | 500 | Nombre del destino seleccionado. |
| Texto principal | `0.85–0.95rem` | 400 | Contenido de listas, nombres. |
| Texto informativo | `0.78rem` | 400 | Hints, coordenadas, estado. |
| Etiqueta pequeña | `0.66–0.72rem` | 500, uppercase, letter-spacing 0.12–0.16em | Kickers, etiquetas de modo. |

### D.3 Legibilidad en móvil

- Tamaño mínimo de texto interactivo: `0.78rem` (≈ 12.5 px) en móvil; se prefiere `0.85rem`.
- Contraste mínimo: texto principal sobre superficie ≥ 4.5:1 (WCAG AA).
- Altura de línea: 1.4–1.5 para texto informativo; 1.1–1.2 para títulos uppercase.
- No usar pesos 300 en tamaños menores de 0.85rem (pierde legibilidad).

### D.4 Lo que se evita

- Playfair Display (serif editorial de Explora RD).
- Tipografías futuristas difíciles de leer (ej. Orbitron, Exo).
- Mezclar más de dos familias.

---

## E. Iconografía

### E.1 Estilo

- **Outline (trazo), no fill.** Stroke width 1.5–1.6 px, linecap round, linejoin round.
- Viewbox 24×24. Tamaño de render: 1.25rem (20 px) en la rail, 1rem en botones.
- Color: `currentColor` (hereda del botón). Activo: texto sobre dorado.
- Sin mezclar estilos: todos los iconos del atlas usan el mismo lenguaje (línea fina, esquinas redondeadas).

### E.2 Inventario de iconos del atlas (rail + controles)

| Acción | Icono | Notas |
|---|---|---|
| Tiempo | Reloj (círculo + manecillas) | Ya existe. Conservar. |
| Lugares | Pin de ubicación | Ya existe. Conservar. |
| Mapa | Globo con meridianos | Ya existe. Conservar. |
| Nubes | Nube | Ya existe. Conservar. |
| Fronteras | Polígono irregular | Ya existe. Conservar. |
| Líneas | Cuadrícula | Ya existe. Conservar. |
| Buscar | Lupa | Reemplaza texto "Buscar". |
| Cerrar | X | Ya existe. Conservar. |
| Reproducir/Pausar | Triángulo / barras | Reemplaza emojis ▶ ⏸. |
| Sonido | Bocina con/sin onda | Reemplaza emojis 🔇 🔊. |
| Ambiente | Brillo/destello (sparkle) | Reemplaza ✨. |
| Regiones | Pin con etiqueta | Reemplaza 📍. |
| En vivo | Punto pulsante (dot) | Reemplaza ⏱. |
| Amanecer | Sol naciente (semicírculo + rayos) | Reemplaza 🌅. |
| Atardecer | Sol poniente (semicírculo + rayos bajos) | Reemplaza 🌇. |
| Noche | Luna creciente | Reemplaza 🌙. |

### E.3 Reglas de uso

- Un icono por acción. No duplicar iconos para acciones distintas.
- Siempre acompañado de `aria-label` y, en táctil, de texto visible bajo el icono.
- Tooltip en escritorio (hover/focus). Nombre visible en móvil.
- No usar iconos decorativos sin función.

---

## F. Sistema de paneles

### F.1 Apariencia base (glass)

Todos los paneles flotantes comparten:

```
background: var(--adl-surface);        /* rgba(10,16,30,0.55) */
backdrop-filter: blur(var(--adl-blur)); /* 14px */
border: 1px solid var(--adl-border);    /* rgba(255,255,255,0.08) */
border-radius: 12px;
box-shadow: var(--adl-shadow);
```

- El panel **no** tiene fondo opaco. Se integra con el globo detrás.
- El borde es sutil (8 % blanco). No se usan bordes dorados en paneles, solo en elementos seleccionados.
- El radio es 12 px (8 px en móvil para paneles densos).

### F.2 Tipos de panel

| Tipo | Uso | Diferencia |
|---|---|---|
| Rail (barra de iconos) | Herramientas del atlas (Tiempo, Lugares, Mapa, capas) | Vertical, 3.9rem de ancho, fondo más opaco (0.88). |
| Panel contextual | Controldeck (Tiempo, Lugares, Mapa) | Flota a la derecha del rail. Ancho 20rem (18rem en tablet). |
| Tarjeta de destino | Destino seleccionado | Borde izquierdo dorado 3px. Fondo con tinte cálido muy sutil. |
| Lista de destinos | Destinos del país | Filas con hover dorado. |
| Panel inmersivo | Controles del vídeo | Fondo opaco oscuro (0.84) con blur 8px. Más sólido porque está sobre vídeo. |
| Panel de iluminación ambiental | Sliders de Ambient Light | Compacto, esquina inferior derecha. |

### F.3 Estados

| Estado | Apariencia |
|---|---|
| Default | Glass base. |
| Hover | Fondo `--adl-surface-hover`, borde `--adl-border-strong`. |
| Activo/abierto | Borde `--adl-border-gold`, fondo ligeramente más opaco. |
| Focus | Anillo `--adl-state-focus` (2px dorado, offset 2px). |
| Disabled | Opacidad 0.4, sin hover. |

### F.4 Lo que se evita

- Paneles opacos que tapen el globo.
- Bordes dorados en todos los paneles (solo en seleccionados).
- Sombras pesadas (más de 40px de blur).
- Esquinas cuadradas (radio 0).

---

## G. Sistema de botones y controles

### G.1 Tipos de botón

| Tipo | Apariencia | Uso |
|---|---|---|
| Primario | Fondo dorado sólido `#d4a857`, texto `#0a0e1f`, radio 8px, sombra dorada | Acciones principales: "Ver vídeo", "Reproducir", "Ahora". |
| Secundario | Fondo transparente, borde `--adl-border-strong`, texto `--adl-text` | Acciones secundarias: "Volver al mundo", "Quitar selección". |
| Discreto (ghost) | Sin borde, texto `--adl-text-soft`, hover con fondo `--adl-surface-hover` | Acciones terciarias, cerrar, limpiar. |
| Icono | Cuadrado 2.75rem (44px), borde sutil, icono centrado | Rail, cerrar, toggles. |
| Toggle (switch) | Botón con estado on/off, on = fondo dorado | Capas (nubes, fronteras, líneas), modos. |

### G.2 Estados

| Estado | Apariencia |
|---|---|
| Default | Según tipo. |
| Hover | Borde dorado sutil, fondo `--adl-surface-hover`, transform `translateY(-1px)` (solo en pointer fine). |
| Pressed | Fondo `--adl-state-pressed-bg`, transform `translateY(0)`. |
| Active/On | Fondo dorado, texto oscuro, sombra dorada. |
| Disabled | Opacidad 0.4, cursor not-allowed, sin hover. |
| Focus-visible | Anillo dorado 2px, offset 2px. |

### G.3 Tamaños

- Altura mínima de área táctil: 2.75rem (44 px) en todos los botones (accesibilidad).
- Botones de texto: padding 0.48rem 0.85rem.
- Botones de icono: 2.75rem × 2.75rem.
- Botones primarios en inmersivo: radio 9999px (píldora), padding 0.5rem 0.85rem.

### G.4 Sliders (range)

- Track: 3px de alto, fondo `linear-gradient(90deg, gold-dim, rgba(255,255,255,0.18))`.
- Thumb: 14px, círculo dorado con borde blanco 2px, sombra.
- Focus: anillo dorado.
- Accent color: dorado (no naranja).

### G.5 Lo que se evita

- Botones excesivamente grandes o con apariencia de plantilla comercial.
- Mezclar radios (usar 8px para botones, 12px para paneles, 9999px para píldoras inmersivas).
- Efectos de brillo permanentes en botones.

---

## H. Composición de interfaz

### H.1 Layout general (escritorio)

```
┌─────────────────────────────────────────────────────────────┐
│  Navbar global (compartida, fuera del alcance de Fase 2)     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌────┐  ┌──────────────────────────────┐  ┌────────────┐ │
│  │Rail│  │                              │  │  Panel     │ │
│  │    │  │        GLOBO 3D              │  │  contextual│ │
│  │ 🕐 │  │        (protagonista)        │  │  (Tiempo/  │ │
│  │ 📍 │  │                              │  │  Lugares/  │ │
│  │ 🌐 │  │                              │  │  Mapa)     │ │
│  │ ☁️ │  │                              │  │            │ │
│  └────┘  └──────────────────────────────┘  └────────────┘ │
│                                                             │
│  Navcrumb (MUNDO › País › Destino) — arriba derecha         │
│  SelectedDest card — arriba derecha (cuando hay selección)   │
└─────────────────────────────────────────────────────────────┘
```

- El globo ocupa el centro y es el protagonista.
- La rail está a la izquierda, vertical, con iconos.
- El panel contextual flota a la derecha del rail, sin cambiar el tamaño del globo.
- Las migas de navegación y la tarjeta de destino seleccionado flotan arriba a la derecha.

### H.2 Jerarquía de información

1. Globo (más importante).
2. Destino seleccionado / país (si aplica).
3. Panel contextual activo.
4. Rail de herramientas.
5. Migas de navegación.

### H.3 Listas de opciones en vertical

Las listas de opciones (modos de luz, destinos, regiones, capas) se organizan **verticalmente**, no en filas horizontales para llenar espacio. Los modos de luz ya están en columna (`.modes { flex-direction: column }`). Se mantiene este patrón.

### H.4 Lo que se evita

- Colocar opciones independientes en filas horizontales solo para llenar espacio.
- Paneles que cambien el tamaño del globo.
- Superposiciones entre rail, panel y migas.

---

## I. Adaptación responsive

### I.1 Resoluciones objetivo

| Resolución | Dispositivo | Prioridad |
|---|---|---|
| 1920 × 1080 | Escritorio | Panel abierto, rail visible, globo protagonista. |
| 1366 × 768 | Portátil | Panel compacto (18rem), espaciado reducido, globo protagonista. |
| 834 × 1112 | Tablet | Panel colapsado por defecto, rail visible, globo protagonista. |
| 390 × 844 | Móvil | Panel como bottom sheet o colapsado, rail inferior o hamburger, globo protagonista. |

### I.2 Qué permanece visible en todas las resoluciones

- El globo (siempre).
- La rail de herramientas (en móvil, se mueve a la parte inferior o se convierte en menú).
- Las migas de navegación (MUNDO › País).
- El botón de cerrar el panel.

### I.3 Qué se contrae

- El panel contextual: de 20rem (desktop) a 18rem (tablet) a bottom sheet (móvil).
- El espaciado: de 0.65rem a 0.5rem en móvil.
- El tamaño de los iconos: de 1.25rem a 1.1rem en móvil.

### I.4 Qué se puede ocultar

- La rail completa en móvil si se convierte en menú (decisión de producto).
- El panel contextual por defecto en tablet y móvil (colapsado).
- Las etiquetas de países: reducir densidad en móvil (H-14).
- El indicador "scroll" (eliminar o reubicar, H-13).

### I.5 Cómo se mantiene la navegación

- En móvil, la rail se convierte en una barra horizontal inferior o en un menú hamburguesa.
- El panel se abre como bottom sheet sobre el globo (no tapa el globo por completo).
- Las migas de navegación se mantienen arriba, compactas.
- El gesto de doble clic para entrar a un país se mantiene (con tolerancia ajustada si hace falta).

### I.6 Cómo evitar superposiciones

- El panel contextual tiene `max-height: calc(100% - 7rem)` en móvil.
- La rail y el panel no se solapan: el panel se posiciona a la derecha de la rail.
- Las migas y la tarjeta de destino se posicionan arriba, fuera del área del panel.

---

## J. Inventario de elementos heredados y decisiones

Clasificación: **Eliminar / Rediseñar / Conservar / Adaptar**.

| # | Elemento heredado | Ubicación | Decisión | Justificación |
|---|---|---|---|---|
| 1 | Título "Explora República Dominicana" | `seccion3.html` | **Eliminar** | Es la identidad del proyecto anterior. Reemplazar por "Atlas de Luz". |
| 2 | Subtítulo "Sección 3 · Agencia de Viajes" | `seccion3.html` | **Eliminar** | Lenguaje de "agencia de viajes" de Explora RD. Reemplazar por subtítulo propio. |
| 3 | Tipografía Playfair Display | `seccion3.scss`, `atlas-globe.ts` | **Eliminar** | Serif editorial de Explora RD. Usar Space Grotesk. |
| 4 | Color naranja `#f4631e`/`#ff7d38` | `seccion3.scss`, `atlas-globe.ts` | **Eliminar** | Acento de Explora RD. Usar dorado `#d4a857`. |
| 5 | Fondo radial naranja | `seccion3.scss` | **Eliminar** | Tinte cálido de Explora RD. Usar fondo de espacio profundo. |
| 6 | Barra global `01 LICEO SANCHA / 02 TECNODIGITAL / 03 EXPLORA RD` | `navbar.html` (compartida) | **Adaptar** | La navbar es compartida con seccion1/seccion2. No se puede modificar sin afectarlas. Decisión de producto: renombrar la pestaña "03" a "Atlas de Luz" solo si se aprueba el cambio global. |
| 7 | Marca `Freebuff` / `D. Félix` | `navbar.html` | **Conservar** | Marca del entorno de desarrollo. No afecta la identidad de la sección. |
| 8 | Emojis en modos (🌅🌇🌙⏱) y regiones (📍) | `atlas-globe.ts` | **Eliminar** | Decoración heredada. Reemplazar por iconos SVG consistentes. |
| 9 | Etiqueta "scroll" permanente | `geo-labels.ts` | **Eliminar** | Invade el área principal del planeta (H-13). |
| 10 | Panel lateral (controldeck) | `atlas-globe.ts` | **Rediseñar** | Funciona, pero invade el globo en móvil (H-12, H-19). Aplicar nueva superficie y colapso. |
| 11 | Rail de iconos | `atlas-globe.ts` | **Adaptar** | Estructura buena. Aplicar nueva paleta y iconos. |
| 12 | Migas de navegación (navcrumb) | `atlas-globe.ts` | **Adaptar** | Funciona. Aplicar nueva paleta. |
| 13 | Tarjeta de destino seleccionado | `atlas-globe.ts` | **Adaptar** | Funciona. Aplicar nueva superficie y borde dorado. |
| 14 | Lista de destinos del país | `atlas-globe.ts` | **Adaptar** | Funciona. Aplicar nueva superficie y hover dorado. |
| 15 | Buscador de destinos | `atlas-globe.ts` | **Adaptar** | Funciona. Aplicar nueva superficie, icono lupa. |
| 16 | Panel de capas geográficas | `atlas-globe.ts` | **Adaptar** | Funciona. Aplicar nueva superficie. |
| 17 | Panel de regiones | `atlas-globe.ts` / `styles.scss` | **Adaptar** | Funciona. Aplicar nueva superficie. |
| 18 | Portal inmersivo (estructura) | `portal-overlay.ts` | **Conservar** | La arquitectura funciona. La estética se rediseña en Fase 5. |
| 19 | Ambient Light (sistema) | `ambient-light.ts` | **Conservar** | El sistema técnico funciona. La composición se ajusta en Fase 4. |
| 20 | Etiquetas de países | `geo-labels.ts` | **Adaptar** | Funcionan. Reducir densidad en móvil (H-14). |

### J.1 Regla de protección

No se eliminan elementos funcionales únicamente por su apariencia. La prioridad es separar la identidad anterior de la nueva sin destruir funcionalidades que ya funcionan (navegación, catálogo, búsqueda, portal, Ambient Light, tests).

---

## K. Aplicación de la identidad a los estados de la experiencia

### K.1 Vista inicial del planeta

- Fondo: espacio profundo `#05091a` con degradado atmosférico sutil.
- Globo: centrado, con viñeta cinematográfica (ya existe).
- Título de sección: "Atlas de Luz" en Space Grotesk 700, color `#eaf0fa`, con la palabra "Luz" en dorado `#d4a857` (sustituye al "Explora" naranja).
- Subtítulo: texto discreto en `--adl-text-muted`, ej. "Explora el planeta a través de la luz".
- Rail: visible a la izquierda, glass oscuro.
- Panel: colapsado por defecto en tablet/móvil; abierto en escritorio.

### K.2 Vista de exploración mundial

- Etiquetas de países: color `--adl-text-soft`, tamaño 0.72rem, sin fondo opaco (solo halo sutil). Reducir densidad en móvil.
- Sin indicador "scroll".
- Migas: "🌍 Mundo" con icono de globo (no emoji), estilo discreto.

### K.3 Vista de un país

- Migas: "Mundo › Francia" (y destino si aplica).
- Panel de destinos: lista vertical, fondo glass, hover dorado.
- Tarjeta de destino seleccionado: borde izquierdo dorado 3px, fondo con tinte cálido sutil.

### K.4 Panel de destinos

- Fondo glass, borde sutil.
- Filas: nombre + coordenadas, hover dorado.
- Botón "Ver vídeo": primario (dorado).
- Botón "Ver en el globo": secundario.
- Estado vacío: "Este país no tiene destinos en el catálogo oficial." en texto muted, con borde dashed.

### K.5 Controles de tiempo y ubicación

- Panel "TIEMPO": fondo glass, título uppercase dorado suave.
- Modos de luz: botones verticales, activo = dorado sólido, inactivo = ghost.
- Reloj: números tabulares, color `#fff8ee`.
- Slider: track con degradado dorado, thumb dorado.
- Fecha: input dark con borde sutil.
- Botón "Ahora": secundario.

### K.6 Capas de visualización

- Panel "MAPA": fondo glass.
- Capas (nubes, fronteras, líneas): toggles con iconos, activo = dorado.
- Presets (Cinemático/Geográfico/Exploración): botones secundarios, activo = dorado.
- Detalle de líneas: lista vertical con texto muted.

### K.7 Paneles contextuales

- Todos los paneles contextuales (Tiempo, Lugares, Mapa) comparten la superficie glass.
- El panel se abre a la derecha del rail, sin mover el globo.
- Cierre con botón X (icono) en la esquina superior derecha.

### K.8 Experiencia de vídeo inmersivo

- Fondo: `#05070b` (negro azulado).
- Portal: identidad "Brújula de Luz" (anillos dorados, rayos, partículas) — se rediseña en Fase 5, pero la paleta dorada ya se aplica.
- Controles: píldoras translúcidas con borde sutil, texto uppercase.
- Ambient Light: se ajusta en Fase 4 (menos espacio, menos intensidad).
- Título del destino: Space Grotesk, color `#fff8ee`.

### K.9 Estados de carga

- Indicador: texto "Cargando…" en `--adl-text-muted`, con un spinner dorado sutil (o punto pulsante).
- Sin barras de progreso pesadas.
- El globo muestra un estado de carga (opacidad 0.65, ya existe).

### K.10 Estados vacíos y errores

- Vacío: texto muted con borde dashed (ej. "Sin resultados para «X»").
- Error: texto en `--adl-error` suave, con botón "Reintentar" secundario.
- El globo no se ve afectado por errores del vídeo.

---

## L. Tokens visuales propuestos

### L.1 Tokens CSS (propuesta para Fase 2B)

```css
:root {
  /* Espacio */
  --adl-space-0: #05091a;
  --adl-space-1: #0a0e1f;
  --adl-space-2: #0d1322;
  --adl-space-3: #141a2e;

  /* Dorado */
  --adl-gold: #d4a857;
  --adl-gold-bright: #e8c88a;
  --adl-gold-dim: #8a6e3a;
  --adl-gold-glow: rgba(212, 168, 87, 0.35);

  /* Superficies */
  --adl-surface: rgba(10, 16, 30, 0.55);
  --adl-surface-strong: rgba(10, 16, 30, 0.78);
  --adl-surface-hover: rgba(212, 168, 87, 0.08);
  --adl-border: rgba(255, 255, 255, 0.08);
  --adl-border-strong: rgba(255, 255, 255, 0.16);
  --adl-border-gold: rgba(212, 168, 87, 0.45);
  --adl-blur: 14px;
  --adl-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.85);
  --adl-shadow-gold: 0 8px 22px -10px rgba(212, 168, 87, 0.5);

  /* Texto */
  --adl-text: #eaf0fa;
  --adl-text-soft: #9aa6bd;
  --adl-text-muted: #6b7590;
  --adl-text-on-gold: #0a0e1f;

  /* Estados */
  --adl-state-hover-border: rgba(212, 168, 87, 0.45);
  --adl-state-pressed-bg: rgba(212, 168, 87, 0.18);
  --adl-state-focus: 2px solid #d4a857;

  /* Sistema */
  --adl-warning: #e0a04a;
  --adl-error: #e06060;
  --adl-success: #6fbf8a;
  --adl-info: #6fa8e0;

  /* Espaciado (escala 4px) */
  --adl-space-xs: 0.25rem;   /* 4px */
  --adl-space-sm: 0.5rem;    /* 8px */
  --adl-space-md: 0.75rem;   /* 12px */
  --adl-space-lg: 1rem;      /* 16px */
  --adl-space-xl: 1.5rem;    /* 24px */
  --adl-space-2xl: 2rem;     /* 32px */
  --adl-space-3xl: 3rem;     /* 48px */

  /* Radios */
  --adl-radius-sm: 8px;
  --adl-radius-md: 12px;
  --adl-radius-pill: 9999px;

  /* Tipografía */
  --adl-font: 'Space Grotesk', sans-serif;
  --adl-font-size-xs: 0.66rem;
  --adl-font-size-sm: 0.78rem;
  --adl-font-size-md: 0.85rem;
  --adl-font-size-lg: 0.95rem;
  --adl-font-size-xl: 1.05rem;
}
```

### L.2 Cómo se aplicarían en Fase 2B

- Los tokens se añadirían a `src/styles.scss` (o a un archivo de tokens nuevo) y se usarían en `seccion3.scss` y en los estilos embebidos de `atlas-globe.ts`.
- Los valores hardcodeados (`#f4631e`, `#ff7d38`, `rgba(244,99,30,...)`) se reemplazarían por los tokens.
- Playfair Display se eliminaría de `seccion3.scss` (y opcionalmente de `src/styles.scss` si no se usa en otras secciones — pero seccion1/seccion2 la usan, así que se mantiene la carga global).

---

## M. Riesgos y dependencias con las fases posteriores

### M.1 Riesgos de la identidad

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| La navbar global (compartida) no se puede cambiar sin afectar seccion1/seccion2 | Alta | Medio | Decisión de producto: renombrar solo la pestaña "03" si se aprueba. |
| El presupuesto de estilos (4 kB) se excede al añadir tokens | Media | Bajo | Mover estilos a `src/styles.scss` (ya se hace para regiones/inmersivo). |
| Las transparencias reducen la legibilidad en algunos fondos | Media | Medio | Ajustar opacidad de superficie por contexto (0.55 vs 0.78). |
| El dorado puede parecer "lujoso" en lugar de "exploración" | Baja | Medio | Usar dorado con moderación, solo en acentos y estados activos. |

### M.2 Dependencias con Fase 3 (entorno planetario)

- La identidad no rediseña el planeta, los materiales ni las luces solares.
- La paleta de la interfaz (azul noche + dorado) debe convivir con el globo (azules de océano, terminador solar). El contraste se mantiene porque la interfaz es translúcida y el globo es opaco.
- La franja horizontal anómala (H-06) se resuelve en Fase 3, no en Fase 2.

### M.3 Dependencias con Fase 4 (experiencia solar)

- Los modos solares (Amanecer/Atardecer/Noche) deben producir diferencias visuales reales (H-05). La identidad reserva el botón activo dorado para el modo seleccionado.
- La identidad no define la iluminación del planeta; solo la interfaz.

### M.4 Dependencias con Fase 5 (portal mágico)

- El portal usa la paleta dorada (ya definida). La identidad "Brújula de Luz" (anillos, rayos, partículas) se rediseña en Fase 5, pero usa el dorado `#d4a857` como base.
- El Ambient Light se ajusta en Fase 4 (menos espacio, menos intensidad). La identidad no define su composición, solo su superficie (panel de sliders).

### M.5 Dependencias con Fase 6 (integración y validación)

- La identidad debe verificarse en las cuatro resoluciones.
- `/seccion1` y `/seccion2` no deben presentar regresiones (la navbar es compartida).

---

## Mockups y prototipos visuales

Los mockups son imágenes generadas que comunican la dirección artística. No son la implementación final.

### Mockup 1 — Vista inicial (escritorio, 1920×1080)

![Mockup vista inicial desktop](evidencia-fase2-identidad/mockup-inicial-desktop.jpg)

Muestra: fondo de espacio profundo, globo centrado con terminador dorado, rail de iconos a la izquierda, panel "TIEMPO" a la derecha con modos verticales en dorado, título "Atlas de Luz" con "Luz" en dorado.

### Mockup 2 — Vista de país y destinos (escritorio, 1920×1080)

![Mockup país y destinos](evidencia-fase2-identidad/mockup-pais-destinos.jpg)

Muestra: globo con país destacado, panel de destinos con lista vertical, tarjeta de destino seleccionado con borde dorado, botones "Ver en el globo / Ver vídeo / Quitar selección".

### Mockup 3 — Portal inmersivo (escritorio, 1920×1080)

![Mockup portal inmersivo](evidencia-fase2-identidad/mockup-portal-desktop.jpg)

Muestra: fondo cinematográfico, portal "Brújula de Luz" con anillos dorados, vídeo dentro de máscara circular, Ambient Light alrededor, controles en píldoras translúcidas.

### Mockup 4 — Vista móvil (390×844)

![Mockup móvil](evidencia-fase2-identidad/mockup-movil.jpg)

Muestra: globo centrado, panel como bottom sheet, rail inferior, texto compacto, dorado como acento.

### Mockup adicional — Maqueta interactiva del portal

La maqueta `evidencia-revision-visual-atlas/mockup-portal.html` (ya existente) muestra la transición del portal (5 fases + regreso) de forma interactiva. Se mantiene como referencia para Fase 5.

---

## Criterios de aprobación (según el encargo)

La propuesta solo se considera aprobable cuando:

- [ ] Se reconoce una identidad diferente de Explora República Dominicana. → Sí: espacio profundo + dorado + glass + Space Grotesk.
- [ ] La estética corresponde al concepto de Atlas de Luz. → Sí: exploración, descubrimiento, profundidad, elegancia.
- [ ] Existe coherencia entre colores, tipografía, iconos y superficies. → Sí: paleta dorada sobre azul noche, Space Grotesk, iconos outline, glass.
- [ ] La interfaz no parece un dashboard genérico. → Sí: paneles translúcidos, globo protagonista, pocos elementos.
- [ ] Los controles son reconocibles y discretos. → Sí: iconos universales, tooltips, texto solo cuando es necesario.
- [ ] La composición permite que el planeta sea protagonista. → Sí: globo centrado, paneles flotantes, no cambian su tamaño.
- [ ] La identidad funciona en las cuatro resoluciones. → Definido en la sección I.
- [ ] No entra en conflicto con las fases 3, 4 y 5. → Verificado en la sección M.

---

## Decisiones pendientes de aprobación

1. **[DECISIÓN] Fuente serif opcional para el título de sección.** Por defecto se usa Space Grotesk 700. Si se desea más carácter editorial, se puede añadir Fraunces o Cormorant Garamond (requiere modificar `src/styles.scss` y autorización).
2. **[DECISIÓN] Renombrar la pestaña "03 EXPLORA RD" de la navbar global.** La navbar es compartida. Solo se renombra si se aprueba el cambio global (afecta a seccion1 y seccion2).
3. **[DECISIÓN] Rail en móvil.** ¿Se convierte en barra horizontal inferior o en menú hamburguesa?
4. **[DECISIÓN] Panel en móvil.** ¿Bottom sheet o colapsado por defecto?
5. **[DECISIÓN] Densidad de etiquetas de países en móvil.** ¿Reducir a la mitad o mantener?

---

## Confirmación de no modificación

- No se ha modificado ningún archivo de código, estilos, configuración ni recursos del proyecto.
- No se ha instalado, actualizado ni eliminado ninguna dependencia.
- No se ha alterado el catálogo de 50 destinos ni las asociaciones vídeo-destino.
- No se han modificado vídeos.
- No se han realizado commits, push ni despliegues.
- Los únicos archivos añadidos son este documento y las 4 imágenes en `evidencia-fase2-identidad/`.

---

**Me detengo aquí, a la espera de la aprobación expresa del usuario antes de avanzar a la Fase 2B.**

*Fin de la propuesta — Fase 2A.*