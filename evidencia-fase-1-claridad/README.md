# Evidencia — Fase 1: Claridad, navegación y jerarquía visual

## Qué es esto

Capturas y resultados de la verificación en navegador real (Chrome headless
con SwiftShader) de los cambios de la Fase 1, ejecutada con
`prueba-fase1.mjs` contra el dev server
(`APP_URL=http://127.0.0.1:53674/seccion3`). SwiftShader es renderizado por
software: sirve para medir comportamiento y legibilidad, **no sustituye una
GPU real ni un teléfono físico**.

## Capturas (`capturas/`)

| Archivo | Qué demuestra |
|---|---|
| `anterior-globo-nocturna.png` | Estado anterior (captura de la misión nocturna, mismo globo y mismas ventanas). |
| `00-globo-1920.png` | Globo a 1920×1080 tras los cambios: etiquetas sin solapes entre sí ni con las ventanas. |
| `01-busqueda-resultados.png` | Buscador abierto con resultado en vivo («Sidney» → Sídney · Australia). |
| `02-seleccion-sidney.png` | Destino seleccionado **sin** abrir el vídeo: tarjeta + marcador + cámara girada. |
| `03-busqueda-vacia.png` | Estado vacío comprensible con texto imposible. |
| `04-panel-mapa.png` | Pestaña Mapa: interruptores con estado, nota «Siempre activos» en nombres. |
| `05-tiempo-atardecer.png` | Pestaña Tiempo con modo Atardecer activo. |
| `06-zoom.png` | Acercamiento: densidad de etiquetas por zoom conservada. |
| `07-inmersion-sidney.png` | Entrada al visor desde la tarjeta «Ver vídeo» (regresión del portal). |
| `08-escritorio-1366.png` | 1366×768 sin scroll horizontal. |
| `09-tableta-834.png` | Tableta intermedia 834×1112 (sin scroll horizontal: verificado por sonda). |
| `10-movil-390-lugares.png` | Móvil 390×844: pestañas, buscador y tarjeta sin desborde. |
| `11-movil-busqueda.png` | Móvil con resultados abiertos. |
| `12-reduced-motion.png` | `prefers-reduced-motion: reduce` activo, página funcional. |

## Resultado automatizado

`resultado-fase1.json` (salida de `prueba-fase1.mjs`):

- `etiquetas-iniciales`: 29 etiquetas visibles, **0 solapes** entre
  etiquetas, **0 etiquetas sobre ventanas** (antes de la corrección de
  orden: 5 solapes etiqueta/ventana sobre las mismas 2 ventanas).
- `busqueda-sidney`: 1 resultado, `aria-activedescendant` y clase activa.
- `busqueda-vacia` + `busqueda-limpiar`: mensaje «Sin resultados…», botón
  Limpiar presente, valor vacío y foco devuelto al input.
- `seleccion-sidney`: `immersive: false`, tarjeta con nombre·país y
  marcador visible.
- `busqueda-por-pais`: «australia» + ↓ + Enter selecciona Gran Barrera de
  Coral sin abrir el vídeo.
- `panel-mapa`: 3 interruptores, nota «Siempre activos», etiquetas de
  países presentes.
- `tiempo`: reloj y modo Atardecer activos.
- `1366` / tableta / móvil: sin scroll horizontal.
- `inmersion-desde-tarjeta`: visor abierto desde la tarjeta, vídeo
  reproduciendo (readyState 4, no pausado, 1280×720); cierre correcto.
- `excepciones: 0`, `errores consola (filtrados): 0`.

## Cómo reproducir

```bash
APP_URL=http://127.0.0.1:53674/seccion3 node evidencia-fase-1-claridad/prueba-fase1.mjs
```

El puerto del dev server puede variar entre sesiones; ajústese `APP_URL`.
