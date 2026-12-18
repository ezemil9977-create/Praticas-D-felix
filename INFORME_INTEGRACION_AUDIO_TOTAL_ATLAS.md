# INFORME — INTEGRACIÓN TOTAL DE AUDIO — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (trabajo nocturno)
- **Alcance:** `/seccion3` (Atlas de Luz). Sin commits, sin push, sin despliegue.
- **Evidencia:** `evidencia-audio-total-atlas/` (JSON, capturas, script reproducible).
- **Resultado en una frase:** los 50 destinos tienen ahora ambiente sonoro (genérico por carácter o audio original del vídeo), el ambiente sigue sonando durante la inmersión porque los derivados HLS no llevan pista de audio, y la interfaz mantiene los controles accesibles de sonido.

---

## 1. Autorización de licencias

El propietario aprobó todas las licencias de los 48 audios de Descargas y se encarga de los derechos. Se integraron audios de licencias Mixkit, CC0, CC BY, CC BY-NC, CC BY-SA y el archivo antes pendiente (`distant-city-traffic-ambience-loop-352498e1.mp3`) queda documentado como no usado por falta de correspondencia. Los créditos visibles se añadieron en el panel de accesibilidad (sección «Créditos de audio»).

## 2. Audios integrados (16 pistas activas)

| ID | Archivo | Contexto | Destinos |
|---|---|---|---:|
| `mundo-brisa` | mundo-brisa.mp3 | Mundo (fondo genérico) | 1 (nivel Mundo) |
| `chile-desierto-viento` | chile-desierto-viento.mp3 | País Chile | nivel país |
| `desierto-viento-generico` | desierto-viento-generico.mp3 | Destinos desérticos | 8 |
| `oceano-olas` | oceano-olas.mp3 | Costas e islas | 12 |
| `bosque-aves` | bosque-aves.mp3 | Montañas y bosques | 9 |
| `rio-cascada` | rio-cascada.mp3 | Cascadas y saltos | 3 |
| `ciudad-trafico` | ciudad-trafico.mp3 | Ciudades | 12 |
| `selva-aves` | selva-aves.mp3 | Selva y tropical | 4 |
| `sabana-aves` | sabana-aves.mp3 | Sabanas | 2 |
| `destino-03-samana` | destino-03-samana.mp3 | Samaná (audio original) | 1 |
| `destino-06-nueva-york` | destino-06-nueva-york.mp3 | Nueva York (audio original) | 1 |
| `destino-18-skogafoss` | destino-18-skogafoss.mp3 | Skógafoss (audio original) | 1 |
| `destino-26-serengeti` | destino-26-serengeti.mp3 | Serengeti (audio original) | 1 |
| `destino-27-cataratas-victoria` | destino-27-cataratas-victoria.mp3 | Cataratas Victoria (audio original) | 1 |
| `destino-28-guiza` | destino-28-guiza.mp3 | Guiza (audio original) | 1 |
| `destino-40-sidney` | destino-40-sidney.mp3 | Sídney (audio original) | 1 |

Total: 50 destinos con ambiente (8+12+9+3+12+4+2+7 = 50). Cada pista se resuelve por destino, luego por país, luego por Mundo. No se superponen dos elementos audibles a la vez.

## 3. Audios no integrados

Los 32 audios restantes no se integraron por falta de correspondencia demostrable con un destino o país del catálogo, por ser sintéticos (`454374` viento sintético), por ser no aptos (Brisbane con ladrido de perro), por estar fuera del catálogo (Reino Unido, Manila, Ramallah, Países Bajos) o por ser similares a una pista ya elegida (se eligió la de mejor nivel y duración). Se documentan en `evidencia-audio-atlas/datos/matriz-correspondencia.md`.

## 4. Inmersión con audio

Los 50 derivados HLS no tienen pista de audio. Por eso el ambiente (genérico o audio original del destino) sigue sonando durante la inmersión, con fundido y sin solaparse con el vídeo. Los 7 destinos con audio real en el original (Samaná, Nueva York, Skógafoss, Serengeti, Cataratas Victoria, Guiza, Sídney) usan su audio original como ambiente. Para los demás, el ambiente genérico acompaña la inmersión. El ambiente se detiene al cerrar el visor y se restaura el contexto anterior.

## 5. Créditos

- Mixkit Sound Effects Free License (sin atribución obligatoria): viento, bosque, río, ciudad, selva, sabana.
- Freesound CC0 1.0: brisa, desierto de Chile, olas del océano.
- Audio original de vídeos: derechos del propietario (pendiente de resolver).

## 6. Perfeccionamiento visual

Se añadió la sección «Créditos de audio» dentro del panel de accesibilidad existente, con estilos discretos y consistentes con la paleta. No se añadió botón nuevo a la barra ni pestaña nueva. Se mantuvieron los controles de ≥44 px, teclado y móvil.

## 7. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 (avisos preexistentes de presupuesto y `suncalc`) |
| `npx ng test --watch=false` | 239/239 en 29 archivos |
| Chrome real (CDP) | 18/18 PASS, 0 errores de consola no esperados, 5 capturas |
| Regresión | `/seccion1`, `/seccion2`, motor Three.js, 50 destinos y 50 vídeos intactos |

Evidencia en `evidencia-audio-total-atlas/`: `datos/pruebas-audio-chrome.json`, `capturas/` (5 imágenes), `scripts/pruebas-audio-chrome.mjs`.

## 8. Limitaciones

- No hubo escucha humana de los 16 audios integrados.
- Los derechos del audio original de los 7 vídeos siguen pendientes.
- Solo se probó en Chrome (headless CDP) en Windows; móvil es emulado (390×844).
- Las preferencias de sonido duran la sesión (`sessionStorage`).
- Los derivados HLS siguen sin pista de audio; se usa ambiente como acompañamiento.

## 9. Estado de Git

Sin commits, sin push, sin despliegue. Cambios locales en `/seccion3` y archivos de evidencia/documentación.