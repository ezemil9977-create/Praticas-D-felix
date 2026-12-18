# Fase 2 — Sistema visual del rediseño de Atlas de Luz (`/seccion3`)

Fecha: 16 de diciembre de 2026. Base: propuesta visual aprobada, `FASE_0_AUDITORIA_INTERFAZ_ATLAS.md`
y `FASE_1_ARQUITECTURA_INFORMACION_ATLAS.md`. Los tokens existentes se conservan y se usan sin
duplicar valores.

## 1. Paleta

| Token | Valor | Uso |
|---|---|---|
| `--adl-abyss` | `#030817` | Fondo abismo y respaldo del escenario |
| `--adl-ocean-deep` | `#082C43` | Superficies marinas y degradados contenidos |
| `--adl-ocean-energy` | `#087E91` | Acento de energía oceánica (estados activos secundarios) |
| `--adl-bio` | `#39D6D0` | Bioluminiscencia: foco visible y acentos de estado |
| `--adl-ice` | `#A7DCE5` | Texto secundario frío y líneas finas |
| `--adl-gold` | `#D4A857` | Dorado solar: acción principal y selección (se conserva `--adl-gold-bright #e8c88a`) |
| `--adl-surface` | `rgba(10,16,30,0.55)` | Panel translúcido |
| `--adl-surface-strong` | `rgba(10,16,30,0.78)` | Tarjeta de destino y elementos sobre el globo |
| `--adl-border` / `--adl-border-strong` | `rgba(255,255,255,0.08)` / `0.16` | Bordes sutiles |
| `--adl-text` / `--adl-text-soft` | `#eaf0fa` / `#9aa6bd` | Texto principal y secundario |

Reglas: nada de brillos generalizados ni degradados decorativos; el dorado se reserva a acción y
selección; los estados de foco usan el acento global (`--accent` = `#d4a857` en `/seccion3`).

## 2. Tipografía

- Familia única de interfaz: **Space Grotesk** (ya importada en `src/styles.scss`).
- Tamaños mínimos legibles: 0,78 rem para textos auxiliares (12,5 px), 0,86–0,95 rem para contenido,
  1 rem–1,6 rem para el reloj. Sin textos por debajo de 0,7 rem.
- Identidad: título en mayúsculas con espaciado amplio; subtítulo en minúsculas legibles.
- Sin tipografías serif en la interfaz de Atlas.

## 3. Superficies y forma

- Paneles: vidrio moderado con `backdrop-filter: blur(14px)` (token `--adl-blur`), borde de 1 px
  `rgba(255,255,255,0.10)`, sombra única contenida (`0 18px 40px -18px rgba(0,0,0,0.8)`).
- Radios consistentes: `--adl-radius-sm 8px`, `--adl-radius-md 12px`, `--adl-radius-pill 9999px`.
- Espaciado base de 0,25 rem; relleno de panel 0,9–1 rem; separación entre filas 0,35–0,5 rem.
- Sin tarjetas grandes ni sombras intensas.

## 4. Componentes de la interfaz

| Componente | Especificación |
|---|---|
| Barra superior `.atlas-topbar` | Identidad a la izquierda (icono de estrella SVG + «ATLAS DE LUZ» + lema), herramientas al centro, estado (nivel y En vivo/Simulado) a la derecha. Altura ≈ 3,6 rem, superficie translúcida con borde inferior sutil. |
| Herramientas `.atlas-toolbar` | Cuatro botones con icono SVG propio y nombre visible: Tiempo (reloj), Lugares (marcador), Mapa (globo), Capas (capas). Estado activo con fondo dorado contenido y borde dorado; hover, foco visible y `aria-expanded`. |
| Panel `.controldeck` | Cabecera con título, asa (solo hoja inferior) y botón de cierre con X. Un panel abierto a la vez. Cierre con X, pestaña activa o Escape. |
| TIEMPO | Segmentado En vivo / Simulado; reloj grande `HH:MM UTC`; fecha; hora y fecha deshabilitadas en vivo con aviso breve; botón «Ahora»; bloque informativo de zona horaria y posición solar con un arco simple y un punto. |
| LUGARES | Buscador con etiqueta, botón Limpiar, lista de resultados con rol `listbox`; panel de regiones desplegable con destinos y acciones; tarjeta de destino seleccionado con meta (coordenadas y zona horaria) y botones. |
| MAPA | Tres tarjetas-botón de configuración de capas con nombre y descripción de una línea (sin fotos); detalle geográfico desplegable con país, líneas, grilla y nota. |
| CAPAS | Filas con etiqueta e interruptor (`role="switch"`, texto «Activadas/Desactivadas»). Fila fija de nombres de países con punto dorado y texto «Siempre activos». |
| Migas `.navcrumb` | Botón «Mundo», separador y país/destino actual; pista de doble clic cuando no hay país. |
| Tarjeta de destino `.selecteddest` | Borde izquierdo dorado; título, meta y acciones. |
| Estados de carga y aviso | `.atlas-loading` y `.notice` con `role="status"`, texto claro y no modal. |

## 5. Iconografía

- SVG en línea coherente: trazo de 1,6 px, extremos redondeados, `currentColor`, 24×24.
- Cada icono representa una acción real: reloj (Tiempo), marcador (Lugares), globo (Mapa), capas
  (Capas), X (cerrar), estrella (identidad), flecha (volver). Sin iconos decorativos sin función.

## 6. Estados interactivos

- **Hover**: aumento de contraste y borde dorado suave; sin desplazamientos bruscos.
- **Foco visible**: contorno de 2 px (`--accent` dorado) con desplazamiento de 2 px en todos los
  controles (botones, campos, interruptores, tarjetas-botón, enlaces).
- **Activo / seleccionado**: fondo dorado con texto oscuro (`--adl-text-on-gold`) o borde dorado y
  fondo dorado translúcido en listas.
- **Deshabilitado**: opacidad reducida, cursor no permitido, sin hover (hora y fecha en En vivo).
- **Pulsado**: `aria-pressed` / `aria-expanded` reflejados en el estilo.

## 7. Movimiento

- Animación de apertura del panel: opacidad y desplazamiento vertical de 6 px en 0,18 s con
  `power2.out`; entrada de la barra superior: opacidad y `y` en 0,25 s.
- Con `prefers-reduced-motion: reduce` no hay animaciones ni transiciones de interfaz.
- Ticker único de GSAP (el que ya usa el proyecto). Tweens de UI se matan en `ngOnDestroy`.
- Portal, inmersión, luz ambiental y globo conservan su movimiento actual sin cambios.

## 8. Responsive

Breakpoints: 1180 px (tablet horizontal), 1024 px + orientación vertical (hoja inferior),
640 px (móvil), 300 px (zoom 200 % en móvil). En móvil y tablet vertical la barra de herramientas
baja al borde inferior y el panel se convierte en hoja inferior sobre ella; la pila contextual pasa
arriba a ancho completo. El globo se reencuadra con `setBottomInset` y las etiquetas evitan la barra
y el panel mediante los mismos ganchos `.navcrumb`, `.controldeck`, `.atlas-rail`.

## 9. Presupuesto de estilos

Los estilos de la interfaz de Atlas se concentran en `src/styles.scss` (bloque de Atlas, tras la
shell global) y el componente `AtlasGlobe` conserva solo estilos mínimos de anfitrión (`.stage`,
`.notice`, `.atlas-loading`, `.sr-only`) y `.fallback2d` ya existente. Esto reduce el aviso de
presupuesto `anyComponentStyle` sin tocar la shell global ni otras secciones.
