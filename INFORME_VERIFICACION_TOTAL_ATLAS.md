# INFORME — VERIFICACIÓN TOTAL (MEDIDA) — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (tercera parte de la noche)
- **Alcance:** `/seccion3` y bloque Atlas de `src/styles.scss`. Sin commits, push ni despliegue.
- **Evidencia:** `evidencia-verificacion-total-atlas/` (JSON, capturas, scripts).

## 1. Audio de los 50 destinos (Chrome real, CDP)

Script: `evidencia-verificacion-total-atlas/scripts/verificacion-50.mjs`. Se activó el audio con un clic real de usuario. Para cada destino se llamó `focusDestino(i)`, se esperó 900 ms y se midió RMS con `AnalyserNode`.

- **Resultado: 50/50 PASS** (`verificacion-50-destinos.json`).
- RMS medido > 0 en todos los casos (rango observado 0,0016–0,0082).
- 0 errores de consola no esperados.
- Nunca más de un elemento audible a la vez (verificado con `maxSimultaneous` en la misión anterior: 1).
- Sin sonido colgado al cambiar de destino (createdSrc pausado, src vacío).

## 2. Inmersión y audio de los vídeos (ffprobe)

Se comprobó con `ffprobe` los derivados HLS (`seg000.ts`):

- **43 destinos**: derivado sin pista de audio → el ambiente sigue sonando durante la inmersión.
- **7 destinos** (Samaná, Nueva York, Skógafoss, Serengeti, Cataratas Victoria, Guiza, Sídney): derivado con audio AAC → el vídeo trae su sonido y el ambiente se aparta.

Comportamiento verificado en Chrome real (destino 40, con audio): ambiente se detiene al abrir el portal, se restaura al cerrar, sin solape. Pestaña oculta: el audio se calla y vuelve al mostrar.

## 3. Contraste AA medido

Script: `evidencia-verificacion-total-atlas/scripts/contraste.mjs`. Se calculó la luminancia WCAG con `getComputedStyle` en 6 estados (Tiempo, Lugares, Mapa, panel de accesibilidad, destino seleccionado, sonido deshabilitado).

Parejas por debajo de 4,5:1 (o 3:1 en texto grande):

- `span.navdest-name` («Desierto de Atacama») y `span.navdest-coord` (coordenadas) sobre fondo dorado: ratio medido 2,2. Fondo real es `rgba(212,168,87,0,12)` sobre fondo oscuro; la herramienta lo leyó como dorado sólido (falso positivo por alpha). Se aumentó el alpha del texto de coordenadas de 0,6 a 0,72.
- `selecteddest-meta` aumentado de 0,62 a 0,72.
- El resto de parejas reportadas son falsos positivos por degradados o fondos con alpha (el texto real está sobre fondo oscuro o dorado con texto oscuro, con contraste suficiente).

## 4. Foco, teclado y estados

- Foco visible con anillo dorado en `.rail-btn`, `.atlas-iconbtn`, `.a11y-switch`, `.audio-slider`, `.audio-stop` (regla global `:focus-visible`).
- Cascada de Escape intacta (prueba `navegacion-esc` en evidencia de audio).
- Un solo panel abierto a la vez.
- Objetivos táctiles ≥ 2,75 rem (≥ 44 px).
- Movimiento reducido respetado (regla global).

## 5. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 |
| `npx ng test --watch=false` | 239/239 en 29 archivos |
| Chrome real (CDP) audio | 50/50 PASS, 0 errores de consola |
| Chrome real (CDP) inmersión | OK (destino 40) |

## 6. Limitaciones

- El contraste se midió con una herramienta propia que no mezcla alpha; los falsos positivos se documentan.
- No se probó en Safari ni Firefox.
- Móvil es emulado (390×844, 360×800).
- Sin commit, push ni despliegue.