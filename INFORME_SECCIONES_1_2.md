# Informe: Mejoras a Secciones 1 y 2 (balance con Sección 3)

Proyecto: `C:\Users\Magnaurys J\praticas-d-felix`
Fecha: 2026-12-17

## 1. Sección 1 — Ubicación del centro educativo

### Qué se añadió
- Bloque "Ubicación" al final de la sección, después de la cuadrícula de áreas.
- Datos mostrados:
  - Nombre: Liceo Técnico Profesional Cardenal Sancha Fe y Alegría (también aparece como Politécnico Cardenal Sancha - Fe y Alegría / Liceo Técnico Cardenal Sancha).
  - Dirección: Calle Respaldo 13 (esq. Calle 18), Barrio El Progreso, Sabana Perdida, Santo Domingo Norte 11404, República Dominicana.
  - Coordenadas: 18.5469, -69.8648 (aproximadas).
  - Teléfonos: 809-239-0361 y 809-332-3167 (enlaces `tel:`).
- Mapa real sin clave: iframe de OpenStreetMap con marcador en las coordenadas.
- Enlaces "Cómo llegar" (Google Maps directions) y "Ver en Google Maps".
- Accesibilidad: `id="ubicacion"` con `tabindex="-1"`, `aria-labelledby`, enlaces con `aria-label`, iframe con `title`, contraste adecuado, foco visible.

### Fuentes de los datos
- Directorio de Fe y Alegría Dominicana.
- OILP (Observatorio de la Infancia y la Adolescencia / listado de centros).
- MINERD (Ministerio de Educación de la República Dominicana).
- Coordenadas aproximadas (18.5469, -69.8648) indicadas como tales en la propia interfaz.

### Archivos tocados
- `src/app/pages/seccion1/seccion1.html`
- `src/app/pages/seccion1/seccion1.scss`

No se tocó `seccion1.ts` (lógica GSAP intacta).

## 2. Sección 2 — Mejora visual y de contenido

### Qué se mejoró
- Jerarquía: título ampliado (`clamp(2.4rem, 5.4vw, 5rem)`), subtítulo introductorio nuevo.
- Servicios ahora son tarjetas con icono (SVG por servicio), borde izquierdo teal, hover con elevación y brillo.
- Iconos añadidos: reparación (llave), redes (WiFi), desarrollo (código), soporte (auriculares).
- Etiqueta de sección "SERVICIOS" con línea y contador visual.
- CTA claro: "Ver servicios →" + nota "Diagnóstico inicial sin costo · Garantía de 90 días".
- Textos ajustados ligeramente (sin inventar hechos; "respaldo automatizado" en lugar de "backup automatizado").
- Estados hover/active/focus/disabled consistentes con la paleta teal.
- Robustez: las filas se revelan aunque el typewrite se interrumpa (red de seguridad con timeout de 1200 ms).

### Archivos tocados
- `src/app/pages/seccion2/seccion2.html`
- `src/app/pages/seccion2/seccion2.scss`
- `src/app/pages/seccion2/seccion2.ts` (interfaz `Service` + campo `icon`, método `revealServiceRows`, red de seguridad)

## 3. Sección 3 (Atlas de Luz)
- No se modificó. Verificado que sigue cargando y renderizando (globo nocturno, etiquetas, controles).
- Evidencia: `evidencia-secciones-1-2/seccion3-*.png`.

## 4. Barra global
- Sin cambios en esta misión (solo lo mínimo necesario; no se tocó).

## 5. Verificación

### Build
- `npx ng build` → EXIT 0.
- Avisos preexistentes: presupuesto inicial 500 kB (546,82 kB), módulo CommonJS `suncalc`, presupuestos de componente 4 kB (seccion1 6,84 kB, seccion2 4,07 kB). No son errores.

### Tests
- `npx ng test --watch=false` → 29 archivos, 239/239 tests OK.

### Capturas en Chrome (Chromium del preview)
Guardadas en `evidencia-secciones-1-2/`:
- `seccion1-1920x1080.png`, `seccion1-ubicacion-1920x1080.png`
- `seccion1-834x1112.png`, `seccion1-390x844.png`
- `seccion2-1920x1080.png`, `seccion2-834x1112.png`, `seccion2-390x844.png`
- `seccion3-1920x1080.png`, `seccion3-834x1112.png`, `seccion3-390x844.png`

### Navegación por teclado / foco / contraste / movimiento reducido
- Foco visible global (`:focus-visible` con outline de 2 px) aplicado a enlaces y botones nuevos.
- Controles con área táctil ≥ 44 px (`min-height: 44px`).
- `prefers-reduced-motion`: media queries en ambos SCSS (seccion1 y seccion2) desactivan animaciones y muestran contenido.
- Contraste: texto principal sobre fondo oscuro con opacidades ≥ 0,6; CTAs con fondo sólido.

## 6. Límites y pendientes
- El preview de Chrome pausa rAF/timers; las animaciones GSAP se verificaron forzando `buildSection()` manualmente en el navegador. En un navegador real las animaciones se ejecutan con rAF normal.
- El iframe de OpenStreetMap requiere conexión a internet para mostrar el mapa; se incluye enlace alternativo a Google Maps.
- Coordenadas aproximadas (indicadas como tales en la UI).
- Sin commit, push ni despliegue realizado. Se conservan los 17 `M` preexistentes y los archivos sin comitear.
- El servidor de desarrollo sigue en `http://127.0.0.1:4200` (reiniciado durante la misión; watch mode activo).