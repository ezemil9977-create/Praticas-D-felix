# PROPUESTA — REVISIÓN VISUAL DE LA ILUMINACIÓN Y LA TRANSICIÓN MÁGICA
## Atlas de Luz · `/seccion3`

- **Fecha:** 11 de diciembre de 2026
- **Tipo:** revisión de diseño y arquitectura. **No se ha modificado ningún archivo del producto.**
- **Base estudiada:** `src/app/pages/seccion3/atlas/` (componente, motor, pase ambiental, máquina inmersiva, host de vídeo, perfiles), `src/styles.scss`, capturas de la misión anterior e informe de transición.
- **Estado:** esperando la aprobación explícita del dueño. Nada implementado.

**Resumen en una frase:** la luz actual es correcta pero plana porque analiza un solo fotograma reducido, lo desenfoca una sola vez y lo aplica con una máscara simétrica; la propuesta la convierte en luz con estructura, profundidad y reflejos, y sustituye el zoom por un portal de cinco fases con identidad propia.

---

## ÍNDICE

1. Diagnóstico de la iluminación actual
2. Comparativa: resultado actual y resultado deseado
3. Storyboard completo de la nueva transición
4. Secuencia visual de referencia por fase
5. Propuesta técnica de implementación
6. Presupuesto temporal de cada fase
7. Adaptación a T0–T3 y móvil
8. Riesgos de rendimiento
9. Plan de pruebas
10. Mockup visual detallado y decisiones pendientes

---

# 1. DIAGNÓSTICO DE LA ILUMINACIÓN ACTUAL

## 1.1 Qué hace hoy el código, exactamente

`engine/ambient-light.ts` ejecuta este camino dentro del renderer y del bucle existentes:

1. `drawImage(video, 0, 0, 160, 90)` a un canvas oculto (192×108 en T0, 128×72 en T2). Sin leer píxeles.
2. Una mezcla temporal exponencial: `mix(anterior, actual, 1 − e^(−dt/260))`. Un solo tiempo.
3. Un desenfoque separable de 5 muestras, radio `0,7 + 2,2 × (desenfoque/100)` texeles.
4. Una composición a pantalla completa: saturación, caída radial `smoothstep(0.45, 1.0, d) × 0.38`, techo `c/(1+0.22c)` e intensidad `× 1,6 × opacidad`.
5. El canvas se pinta a media resolución y el CSS lo escala.
6. En T3 no hay WebGL: una paleta de 9 colores del póster se convierte en 5 degradados CSS.

Valores vigentes: intensidad 55 %, desenfoque 72, saturación 115 %.

## 1.2 Por qué el resultado se percibe simple

| Causa | Qué produce en pantalla | Evidencia en código |
|---|---|---|
| **Una sola escala de análisis** | Todo el fotograma se funde en una mancha. El cielo y el suelo se mezclan; no hay capas. | Un único par de objetivos y un solo desenfoque (`blurA`, `blurB`). |
| **Sin continuación del borde** | El color no «sale» del vídeo: se estira el promedio. La franja superior no es el cielo; es una media. | La textura se muestrea en `vUv` completo, sin espejo ni extensión fuera del encuadre. |
| **Máscara simétrica** | La luz es igual arriba que abajo, a la izquierda que a la derecha, sin relación con la composición. | `distance(vUv, vec2(0.5))` en el shader de composición. |
| **Sin separación de luces** | Un cielo con sol y un suelo en sombra reciben el mismo tratamiento. No hay destellos ni reflejos. | No existe umbral de luminancia ni capa de brillos. |
| **Un solo tiempo de mezcla** | Los cambios son lentos y «borrosos»; un corte de escena tarda lo mismo que un movimiento suave. | `1 − e^(−dt/260)` para todo. |
| **Sin dithering** | Degradados grandes de 8 bits: bandas visibles, sobre todo en escenas nocturnas. | El pase escribe color final sin ruido. |
| **Paleta de respaldo pobre** | 9 bloques (3×3) del póster; no conserva dirección ni color dominante. | `ambient-palette.ts`, `PALETTE_GRID = 3`. |
| **Superficie visible mínima** | En 16:9 o 16:10 el vídeo `contain` deja franjas de 30–70 px; en escritorio apenas hay luz que ver. | Captura `escritorio-sidney-ambiente.png`: la luz se intuye, no se aprecia. |
| **La barra del sitio tapa la franja superior** | Parte del efecto queda oculta. Problema anterior, fuera del alcance de la misión pasada. | Informe anterior, limitación 2. |

## 1.3 El detalle que cambia la percepción

En escritorio con relación 16:10, el vídeo 16:9 ocupa el 90 % de la altura. **No hay espacio para una luz rica.** En móvil vertical, en cambio, las franjas laterales o superior/inferior son enormes y la luz se ve.

Por eso la propuesta incluye una decisión de composición: un **marco de luz** del 10 % (el vídeo ocupa el 90 % del encuadre). No es una banda negra: es luz del propio contenido. Sin este margen, cualquier mejora del shader se verá solo en móvil y en pantallas muy panorámicas.

## 1.4 Lo que sí funciona y se conserva

- Un único renderer, un único bucle y un único pipeline.
- Cero lecturas de píxeles por fotograma (`drawImage`, nunca `getImageData`/`readPixels`).
- El vídeo sigue nítido: la luz vive fuera del vídeo.
- Se apaga con el vídeo en pausa, la pestaña oculta o el cierre.
- T3 sin WebGL y respeto a `prefers-reduced-motion`.
- El color sale del contenido real, no del catálogo.

---

# 2. COMPARATIVA: RESULTADO ACTUAL Y RESULTADO DESEADO

![Comparativa de iluminación: hoy frente a la propuesta](capturas/ambiente-comparativa.png)

*Izquierda: una sola muestra, un solo desenfoque, una máscara radial. Derecha: extensión por capas, continuación del borde, foco luminoso, reflejo y grano.*

| Aspecto | Hoy | Propuesto |
|---|---|---|
| Análisis | 1 fotograma reducido | 1 fotograma reducido + muestreo regional en GPU |
| Escalas | 1 desenfoque | 3 niveles: cercano, medio, lejano |
| Borde del vídeo | Mancha uniforme | Continuación del color del borde + halo de 20–60 px |
| Reflejos | Ninguno | Reflejo especular atenuado bajo el vídeo |
| Brillo | Media global | Foco en la zona más luminosa del fotograma |
| Noche | Franjas casi negras | Suelo de luminancia con croma protegido |
| Alto contraste | Se lava | Hombro filmico y saturación por luminancia |
| Movimiento | Un tiempo (260 ms) | Dos tiempos + detección de corte |
| Bandas | Visibles en degradados | Dithering y grano de 1–2 % |
| T3 | 5 degradados de 9 colores | 9 colores + dirección + foco + reflejo estático |

**Criterio de aceptación visual:** el vídeo sigue siendo el elemento más brillante y nítido. La luz se nota en el espacio libre, no sobre la imagen. Si el borde compite con el vídeo, la intensidad está alta.

---

# 3. STORYBOARD COMPLETO DE LA NUEVA TRANSICIÓN

## 3.1 Principio

La transición no es un zoom. Es una **apertura energética** que ocurre en cinco actos y termina en la experiencia inmersiva. El vídeo real no se sustituye en ningún momento por una imagen artificial.

Duración propuesta: **4,4 s** en la primera visita; **3,2 s** en visitas siguientes (la identidad ya se conoce). Reduced motion: **0,35 s** de fundido, sin portal.

La fase 3 se alarga si el vídeo aún no tiene datos (`readyState < 2`). El sello gira y espera; nunca se revela una imagen falsa.

## 3.2 Apertura

### FASE 1 — FORMACIÓN DEL NÚCLEO · 0,00–0,45 s

- La ventana circular del destino se contrae un 4 % y su borde se afina.
- Nace un núcleo blanco de 2–4 px con un halo dorado de 30 px.
- 24–40 partículas de polvo entran en espiral desde el borde de la ventana.
- El fondo se oscurece un 12 %; el globo pierde nitidez (desenfoque de 4 px por CSS, solo el fondo).
- **No hay luz ambiental todavía.** El dorado manda.

### FASE 2 — FORMACIÓN DEL SELLO · 0,30–1,55 s

- Tres anillos concéntricos aparecen con 80 ms de diferencia.
- Radios: 0,62, 0,88 y 1,12 del radio de la ventana.
- Giran en direcciones alternas: +38°, −24°, +61° durante la fase.
- Cada anillo tiene un patrón propio: el interior, arcos largos; el medio, 28 muescas; el exterior, 8 puntos de brújula y 4 arcos orbitales.
- Dos nodos luminosos recorren los anillos con estela corta.
- Profundidad: el anillo exterior es más fino y tenue; el interior tiene más brillo y sombra. Los nodos se escalan al pasar «detrás».
- La ventana sigue visible en el centro, atenuada al 55 %. El núcleo brilla delante.

**Identidad original:** el sello se llama **Brújula de Luz**. Usa la gramática de compás, astrolabio y carta náutica, no glifos de ninguna obra. No hay letras, runas ni círculos copiados.

### FASE 3 — MANIFESTACIÓN RADIAL · 1,40–2,35 s

- El núcleo emite un pulso; el sello se abre 6 % y vuelve.
- Tres ondas de choque orgánicas se expanden y se desvanecen.
- 64–96 rayos radiales de longitud irregular salen del borde.
- El borde deja de ser un círculo: un ruido de 3 octavas lo deforma ±6 %. Amplitud mayor en las zonas donde hay más partículas.
- 120–170 partículas aceleran hacia fuera con paralaje (las cercanas son más grandes y rápidas).
- Una distorsión espacial sutil (máximo 0,6 % de UV) curva el fondo alrededor del portal.
- La ventana se consume y el centro queda blanco.

### FASE 4 — REVELACIÓN DEL DESTINO · 2,25–3,55 s

- El vídeo real aparece **desde el centro**: una máscara radial crece desde el radio del portal hasta cubrir el encuadre.
- El vídeo entra con una escala de 1,34 y se asienta en 1,00: sensación de atravesar la abertura.
- El borde de la máscara es un degradado de 60–90 px; el anillo orgánico del portal se dibuja justo fuera, de modo que el ojo lee un borde irregular, no un círculo perfecto.
- El borde energético tiene dos capas: blanco interior y dorado exterior, con ruido lento.
- El título del destino entra a 2,8 s; los controles, a 3,3 s.
- La luz ambiental empieza a asomar al 30 % bajo el vídeo.

### FASE 5 — MATERIALIZACIÓN · 3,45–4,40 s

- La máscara supera la diagonal de la pantalla; el vídeo queda completo.
- Los anillos se expanden hacia fuera y se apagan; las partículas se desvanecen de dentro hacia fuera.
- El borde energético se disuelve en el halo de luz del vídeo.
- La luz ambiental sube de 30 % a 85 % en 700 ms.
- El portal deja de existir; solo queda la escena.

### Estado inmersivo

- El vídeo sigue nítido y completo, con el marco de luz si se aprueba.
- La luz respira con la escena (oscilación de ±2 % a 0,08 Hz) y cambia con el contenido.
- Los controles actuales no cambian.

## 3.3 Regreso (Parte C)

Duración: **2,3 s**. Reduced motion: 0,2 s de fundido.

### R1 — RECOGIDA · 0,00–0,25 s

- Los controles y el título se desvanecen en 180 ms.
- El vídeo se contrae un 2 % y la luz ambiental baja al 70 %.

### R2 — CIERRE DEL IRIS · 0,25–1,10 s

- La máscara radial se invierte: el paisaje se recoge hacia el centro.
- El borde recupera el ruido orgánico y el doble filo blanco/dorado.
- La luz ambiental se concentra hacia el radio del portal (no un fundido plano).
- El vídeo se pausa y se libera el decodificador en el primer 30 % del cierre.

### R3 — RETORNO DEL SELLO · 1,00–1,85 s

- Los tres anillos reaparecen girando en sentido inverso al de la apertura.
- Los nodos recorren las órbitas hacia el núcleo.
- Las partículas vuelven en espiral; las más lejanas tardan más (paralaje).

### R4 — COLAPSO Y GLOBO · 1,75–2,30 s

- El núcleo se contrae a un punto y desaparece con un pulso corto.
- El portal se cierra sobre el rectángulo real de la ventana del destino.
- El globo recupera nitidez y la cámara vuelve por el camino corto (ya existe `restoreCamera`).
- Las ventanas de destino reaparecen en la siguiente pasada del bucle único.

![Regreso: el visor ya recogido hacia el portal](capturas/regreso-medio.png)

**Regla:** si el usuario cierra durante las fases 1–3, el cierre empieza desde el estado visual actual, no desde cero. La misma línea de tiempo GSAP se invierte; no hay una segunda animación.

---

# 4. SECUENCIA VISUAL DE REFERENCIA POR FASE

Las imágenes son fotogramas de la maqueta `mockup-portal.html`, no de la aplicación. Usan el póster real de Sídney.

| Fase | Imagen | Qué debe leerse |
|---|---|---|
| 1 · Núcleo | `capturas/fase1-nucleo.png` | La ventana manda; el núcleo apenas nace; partículas entrando en espiral. |
| 2 · Sello | `capturas/fase2-sello.png` | Tres anillos con patrones distintos, giros opuestos, nodos con estela; la ventana sigue dentro. |
| 3 · Manifestación | `capturas/fase3-manifestacion.png` | Rayos, ondas y borde irregular; el sello se abre; el centro blanco. |
| 4 · Revelación | `capturas/fase4-revelacion.png` | El vídeo real emerge del centro con borde orgánico dorado; el sello todavía sostiene el portal. |
| 5 · Materialización | `capturas/fase5-materializacion.png` | Portal expandido, anillos disueltos, luz ambiental ocupando el espacio libre. |
| Móvil · revelación | `capturas/movil-revelacion.png` | El portal cabe en 390×844 y el borde se ve completo. |
| Móvil · inmersivo | `capturas/movil-inmersivo.png` | Luz arriba y abajo en vertical, con el vídeo completo y nítido. |

## 4.1 Lectura de cada fase

**Fase 1.** La ventana no se mueve: se concentra. El núcleo es pequeño y muy brillante, no una bola. Las partículas tienen tamaño variable para dar profundidad.

**Fase 2.** Los anillos no son decoración: cada uno tiene una función. El interior marca el compás; el medio, la medida; el exterior, la orientación. Los giros opuestos evitan la sensación de rueda rígida.

**Fase 3.** El borde irregular es lo que separa «portal» de «círculo que crece». La amplitud del ruido baja al final para que la revelación sea limpia.

**Fase 4.** El vídeo entra con escala 1,34 y se asienta: la imagen no aparece, se atraviesa. La máscara es radial pero el borde lo pone el portal.

**Fase 5.** Lo importante es lo que desaparece: anillos, partículas y borde se apagan en ese orden. La luz ambiental queda sola.

---

# 5. PROPUESTA TÉCNICA DE IMPLEMENTACIÓN

## 5.1 Arquitectura que se conserva

- Angular 22 y el componente `AtlasGlobe`.
- `AtlasBridgeService` como única frontera con el motor.
- Three.js dentro de `atlas/engine/`.
- **Un** `WebGLRenderer`, **un** bucle (`gsap.ticker` vía `frame-loop.ts`), **un** pipeline de post (`post-processing.ts`) y **un** `ResourceRegistry`.
- GSAP para la línea de tiempo; sin dependencias nuevas.
- El `<video>` sigue siendo un elemento DOM (HLS/MSE intacto).

No se crea otro motor, renderer, ticker ni bucle global.

## 5.2 Pieza nueva: `ImmersiveCompositor`

En lugar de añadir un pase por efecto, se propone **un solo pase final** dentro del canvas existente, que compone:

1. la luz ambiental (capas y reflejos),
2. el borde orgánico del portal,
3. los rayos y las partículas,
4. el velo de la máscara (si hace falta).

Así hay **una** llamada de composición a pantalla completa, no tres. El vídeo DOM se pinta encima, con su máscara CSS.

```
<video> (HLS, DOM, encima del canvas)
   │  drawImage 160×90 (sin leer píxeles)
   ▼
CanvasTexture ─► mezcla temporal doble ─► 3 niveles de desenfoque
   │
   ├─► muestreo regional (9–12 zonas) ─► foco y reflejos
   ├─► continuación del borde (UV espejadas)
   └─► composición única + portal + grano
   ▼
mismo canvas del motor, movido a .immersive-frame durante la inmersión
```

### Cambios de shader propuestos

| Efecto | Técnica | Coste |
|---|---|---|
| Extensión del borde | UV espejadas fuera del rect del vídeo, con caída por distancia al marco | 4 muestras |
| Tres escalas | 3 objetivos pequeños (160×90, 80×45, 40×23) y suma ponderada | 6 pasadas pequeñas |
| Foco luminoso | 9 muestras regionales; la de mayor luminancia se proyecta fuera del borde | 9 muestras |
| Reflejo | UV espejadas en Y bajo el marco, atenuadas por distancia | 2 muestras |
| Brillo separado | Umbral suave sobre la capa media; se suma con tinte del propio color | 2 muestras |
| Noche | Elevación de negros con croma protegido (`pow` selectivo) | 0 |
| Alto contraste | Hombro filmico por canal con desaturación al acercarse a 1 | 0 |
| Bandas | Ruido azul de 1 LSB + grano animado de 1,5 % | 1 muestra de ruido |
| Movimiento | Dos tiempos (90 ms brillos, 480 ms base) y detección de corte | 0 |
| Distorsión | Desplazamiento UV de 0,6 % con ruido de 2 octavas dentro del portal | 2 muestras |

Nada de esto lee píxeles ni sube el fotograma completo a la GPU.

## 5.3 Portal: dónde se dibuja

La clave es la relación entre el canvas (debajo) y el vídeo (encima):

- El **vídeo** se revela con `mask-image: radial-gradient(...)` y una variable CSS `--portal-r` que se actualiza una vez por fotograma. Es barato y no toca el decodificador.
- El **borde orgánico, los anillos, los rayos y las partículas** los dibuja el canvas del motor, que está debajo; se ven en la zona aún no revelada.
- La máscara tiene un degradado de 60–90 px, así que el borde del vídeo y el anillo del canvas se funden. El ojo no ve un círculo perfecto.
- En T3/reduced motion, el borde lo pone un SVG/CSS estático; el vídeo usa la misma máscara radial.

## 5.4 El problema C-01 y cómo se resuelve

La misión anterior documentó que pintar el canvas bloqueaba el primer arranque HLS en Chrome headless. Hoy el canvas se oculta y se suspende hasta que el vídeo reproduce.

Con un portal de 4,4 s esto ya no sirve: el portal tiene que verse **antes** de que el vídeo tenga datos.

Propuesta:

1. Al hacer clic se carga el vídeo con el canvas **oculto**, como hoy.
2. Los primeros **0–600 ms** muestran el núcleo y el primer anillo con una capa **DOM/SVG** (gradientes y trazos). No es un segundo renderer: es una capa de interfaz animada por la misma línea de tiempo GSAP.
3. Cuando `readyState >= 2` (hay datos, no hace falta que reproduzca), se conecta el canvas al visor y el pase WebGL toma el relevo **en el mismo estado visual** (mismo radio, mismo ángulo). El SVG se funde en 120 ms.
4. El vídeo arranca en ese momento para conservar el permiso de audio del gesto. En la revelación se hace un **seek a 0** (ya está en búfer): el vídeo aparece desde el principio.
5. Si `readyState` no llega en 2,5 s, la fase 3 sigue girando; el estado muestra «Preparando el viaje…». No se revela nada falso.
6. Al cerrar, se libera el pase, el canvas vuelve al escenario y se restaura la cámara.

Este orden mantiene la corrección de C-01 y permite un portal largo sin retrasar el audio.

## 5.5 Línea de tiempo y estados

- La máquina `ImmersiveMachine` conserva sus fases. Se añaden dos marcas internas, no estados nuevos: `coreReady` y `videoReady`.
- Una sola línea de tiempo GSAP (`portalTimeline`) controla radios, ángulos, opacidades y la variable CSS de la máscara.
- El token de apertura/cierre sigue invalidando operaciones viejas.
- El pase se dibuja dentro de `tick()` cuando `immersiveSuspended` es verdadero, igual que la luz actual. No hay bucle nuevo.
- Si el usuario cierra a mitad, la línea de tiempo se invierte desde el progreso actual; no se reinicia.

## 5.6 Limpieza y exclusividad

- Un solo vídeo y un solo decodificador inmersivo.
- Previews liberadas al abrir; vueltas a crear al cerrar.
- Pausa al ocultar la pestaña (ya existe).
- `detachAmbient`/`detachPortal` liberan objetivos, materiales y geometría.
- Cierre en 10 ciclos sin restos (se vuelve a probar).
- El canvas nunca queda huérfano en el DOM.

## 5.7 Fallback 2D

Si WebGL no está disponible o el perfil es T3:

- Núcleo, sello y borde: SVG + CSS con la misma línea de tiempo.
- Partículas: 24–40 nodos DOM con `transform` (sin canvas).
- Luz: paleta del póster en 9 zonas, con foco y reflejo estáticos.
- La máscara del vídeo es la misma.
- Resultado: misma narrativa, menos profundidad.

## 5.8 Barra de navegación

La barra del sitio se pinta encima del visor y tapa la franja superior de luz. Es un problema anterior. Propuesta: subir `.immersive` por encima de la barra (z-index) o reenviar la barra al fondo al abrir la inmersión. Requiere aprobación porque afecta al armazón del sitio; no se toca en esta propuesta.

---

# 6. PRESUPUESTO TEMPORAL DE CADA FASE

## 6.1 Duración en pantalla

| Fase | Apertura | Regreso |
|---|---|---|
| Núcleo | 0,45 s | — |
| Sello | 1,25 s (solapa 0,15 s) | 0,85 s |
| Manifestación | 0,95 s (solapa 0,10 s) | — |
| Revelación | 1,30 s (solapa 0,10 s) | 0,85 s |
| Materialización | 0,95 s (solapa 0,10 s) | 0,45 s |
| **Total** | **4,40 s** | **2,30 s** |

En la segunda visita: apertura 3,2 s (se recortan 0,4 s del sello y 0,8 s de la manifestación).

## 6.2 Trabajo de implementación

| Tarea | Días |
|---|---|
| Tokens visuales y especificación del sello | 0,5 |
| Luz ambiental v2 (capas, borde, foco, reflejo, noche, dither) | 2,0 |
| Pase del portal (shaders, máscara, partículas, borde orgánico) | 3,0 |
| Línea de tiempo GSAP, fases y regreso | 1,0 |
| Integración con C-01, fallback SVG y T3 | 1,0 |
| Ajuste T0–T3 y móvil | 1,0 |
| Pruebas, capturas y medición | 1,0 |
| **Total** | **9,5 días** (8–10) |

Riesgo de calendario: el punto más incierto es la convivencia del portal con el arranque HLS (§5.4). Si el fallback SVG no basta, hay que reservar un día extra para probar en GPU real.

---

# 7. ADAPTACIÓN A T0–T3 Y MÓVIL

| Recurso | T0 | T1 | T2 | T3 / móvil |
|---|---|---|---|---|
| Muestreo de luz | 192×108, cada fotograma | 160×90, 30 Hz | 128×72, 15 Hz | 0 Hz (póster) |
| Niveles de desenfoque | 3 | 3 | 2 | 0 |
| Muestras regionales | 9 | 9 | 4 | 0 |
| Reflejo especular | Sí | Sí | Atenuado | Estático |
| Partículas del portal | 170 | 120 | 60 | 28 DOM |
| Rayos | 96 | 78 | 44 | 24 |
| Anillos | 3 + arcos | 3 | 2 | 2 SVG |
| Distorsión espacial | Sí (0,6 %) | Sí (0,4 %) | No | No |
| Máscara de revelación | CSS radial | CSS radial | CSS radial | CSS radial |
| Borde orgánico | WebGL | WebGL | WebGL simplificado | SVG |
| Nitidez del vídeo | Intacta | Intacta | Intacta | Intacta |

Reglas:

- **T3 nunca enciende WebGL para el portal ni para la luz.** Usa SVG/CSS y la paleta del póster.
- **Reduced motion:** sin portal. Fundido de 350 ms, luz fija, sin partículas ni giros.
- **Móvil real:** el portal dura 3,2 s; el sello tiene 2 anillos; se evita el desenfoque de fondo (caro).
- **Batería baja** (`navigator.getBattery`): se aplica como máximo el perfil T2.
- **Pantalla vertical:** el marco de luz es obligatorio si se aprueba; sin él, las franjas laterales son enormes y la luz plana se nota más.
- **`prefers-reduced-motion`:** el estado se comprueba al abrir, no solo al cargar.

---

# 8. RIESGOS DE RENDIMIENTO

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| El portal compite con el arranque HLS (C-01) | Media | Alto | Orden de §5.4: SVG primero, canvas cuando hay datos; prueba dedicada. |
| Coste de la máscara CSS sobre vídeo 1080p | Media | Medio | Máscara radial simple; sin `clip-path` con ruido por fotograma. Medir en móvil. |
| Tres niveles de desenfoque | Baja | Medio | Objetivos de 160×90 y menores; solo 6 pasadas pequeñas. |
| Partículas y rayos en canvas | Baja | Medio | Presupuesto por perfil; partículas en un solo `draw` por lotes. |
| SVG animado en móvil | Media | Medio | 28 nodos como máximo; `transform` y `opacity`; sin filtros SVG. |
| Desenfoque del fondo del globo al abrir | Media | Bajo | CSS `filter` solo en el escenario, nunca en el visor; se retira al terminar. |
| Bandas en degradados nocturnos | Alta sin dither | Bajo | Ruido de 1 LSB + grano de 1,5 %. |
| Fotosensibilidad | Baja | Alto | Sin destellos > 3 Hz; máximo 1 pulso por fase; reduced motion; control para apagar. |
| Memoria | Baja | Medio | Todo en `ResourceRegistry`; liberar al cerrar; 10 ciclos de prueba. |
| Audio bloqueado por el retraso | Media | Alto | Arranque temprano + seek a 0 en la revelación (§5.4); desbloqueo existente como red. |
| Barra del sitio sobre el visor | Alta | Bajo | Corrección de z-index aparte, con aprobación. |

**Presupuesto de fotograma:** el pase completo debe costar ≤ 1,2 ms en T0, ≤ 0,8 ms en T1, ≤ 0,6 ms en T2 y 0 en T3, medido en GPU real. Si se supera, se baja un nivel de forma automática y no se vuelve a subir en la sesión.

**Medición obligatoria:** Chrome con GPU real (no solo SwiftShader) y un teléfono Android/iOS. Las cifras anteriores (60 fps) son del peor caso por software y no sustituyen esta prueba.

---

# 9. PLAN DE PRUEBAS

## 9.1 Automatizadas

1. **Parámetros:** límites de intensidad, desenfoque y saturación; valores por defecto intactos.
2. **Perfiles:** T0–T2 encienden el portal WebGL; T3 no crea pase WebGL; `ambient` y `portal` coherentes por perfil.
3. **Línea de tiempo:** cada fase alcanza su valor final; el regreso desde cualquier progreso termina en `idle`.
4. **Máscara:** el radio de revelación es monótono y termina por encima de la diagonal.
5. **Recursos:** 20 aperturas/cierres sin aumentar geometrías, materiales ni texturas.
6. **Tokens:** un cierre tardío no toca una apertura nueva; un cambio rápido no reproduce el destino anterior.
7. **Audio:** sigue habiendo un solo decodificador; el seek a 0 no deja el vídeo en pausa.
8. **Reduced motion:** no hay portal; el estado final es el mismo.
9. **Fallback 2D:** sin WebGL se crea la capa SVG y no hay errores de consola.

## 9.2 Visuales (navegador real)

10. Los 5 destinos de referencia (océano, atardecer, cascada, ciudad nocturna, desierto): la luz corresponde al contenido.
11. Escena nocturna: no hay franjas negras ni bandas; el croma se conserva.
12. Escena de alto contraste (sol directo): no se lava; el vídeo sigue siendo el más brillante.
13. Corte de escena: sin destello; la luz se asienta en 480 ms.
14. Comparativa antes/después en 1280×800, 768×1024 y 390×844.
15. La barra del sitio no tapa el borde del portal (si se aprueba la corrección).
16. Portal completo a 60 fps percibidos; sin tirones en la revelación.

## 9.3 Rendimiento

17. Tiempo de fotograma del pase en T0–T3 con los 5 destinos.
18. Uso de memoria antes y después de 20 ciclos.
19. Prueba en GPU real y en un teléfono físico; documentar modelo y resultado.
20. Battery/thermal en móvil durante 3 minutos de inmersión.

## 9.4 Accesibilidad y regresión

21. Reduced motion y contraste de controles.
22. Sin parpadeos de más de 3 Hz; máximo un pulso por fase.
23. Cierre con Escape a mitad del portal; foco devuelto al botón de origen.
24. Pestaña oculta durante el portal: se pausa y no queda audio.
25. Audio intacto: los 7 destinos con audio siguen sonando; los 43 sin audio no fallan.
26. Cierre de 10 ciclos: canvas en el escenario, 0 restos, previews restauradas.
27. `/seccion1` y `/seccion2` sin cambios.

## 9.5 Criterios de aceptación

- El vídeo se mantiene nítido y es el elemento más brillante.
- La luz tiene estructura visible: se distingue el cielo del suelo y hay un foco relacionado con la escena.
- No hay halos planos, manchas lavadas ni bandas.
- El portal no parece un zoom: se reconocen núcleo, sello, manifestación, revelación y materialización.
- El regreso se siente como el inverso, no como un fundido.
- Sin WebGL o con reduced motion, la experiencia sigue siendo coherente.
- Pérdida de FPS < 10 % en T0/T1, < 5 % en T2, 0 en T3.

---

# 10. MOCKUP VISUAL DETALLADO Y DECISIONES PENDIENTES

## 10.1 Cómo abrir la maqueta

Archivo: `evidencia-revision-visual-atlas/mockup-portal.html`.

- Abrir directamente en el navegador (doble clic). No necesita servidor.
- Botones: **Reproducir**, **Reiniciar**, **Regresar** (cierre inverso).
- Deslizador: recorre las 5 fases. Chips superiores: salto directo a cada fase.
- Selector de destino: Sídney, Serengeti, Guiza (pósteres reales del proyecto).
- Selector de perfil: T0–T3 cambia partículas, rayos y anillos.
- **Marco de luz:** activa o desactiva el 10 % de margen. Es la decisión de composición.
- **Movimiento reducido:** portal mínimo.
- Parámetros de URL: `?view=ambient`, `?still=1&t=0.47`, `?scene=serengeti`, `?tier=T3`, `?marco=0`.

Vistas:

| Vista | URL | Contenido |
|---|---|---|
| Portal | `mockup-portal.html` | Transición completa interactiva. |
| Comparativa de luz | `mockup-portal.html?view=ambient` | Hoy frente a la propuesta. |
| Fotograma fijo | `mockup-portal.html?still=1&t=0.47` | Para capturas y revisión. |

La maqueta usa Canvas 2D y CSS para mostrar el lenguaje visual; **no es la implementación**. El producto usaría el renderer y los shaders descritos en §5.

La maqueta alarga el ritmo a **7,2 s** para poder inspeccionar cada fase con calma. El storyboard de §3 mantiene la propuesta final de **4,4 s**; los tiempos de la maqueta no son los de producción.

## 10.2 Qué se ha verificado

- La maqueta se ha renderizado en Chrome headless a 1280×800 y 390×844.
- Las cinco fases, el regreso y la comparativa se ven sin errores de consola.
- Las capturas de `capturas/` son fotogramas de esa maqueta.
- **No se ha probado en GPU real ni en teléfono físico.**
- **No se ha modificado ningún archivo del producto.**

## 10.3 Decisiones que necesito del dueño

1. **Marco de luz (recomendado: sí).** El vídeo ocupa el 90 % y el 10 % restante es luz. Sin esto, en 16:9 la luz casi no se ve. Alternativa: dejar `contain` puro y aceptar que la mejora se aprecie sobre todo en móvil y pantallas panorámicas.
2. **Duración (recomendado: 4,4 s la primera vez, 3,2 s después).** Alternativa: 3,2 s siempre, o 5 s si se quiere más ceremonia.
3. **Barra del sitio (recomendado: corregir).** Subir la capa inmersiva por encima de la barra o retirar la barra durante el visor. Afecta al armazón del sitio.
4. **Identidad del sello (recomendado: Brújula de Luz).** Si el dueño envía la referencia de Marx de Black Clover, se ajustan proporciones y ritmo, sin copiar trazos ni símbolos.
5. **Orden de implementación.** Recomiendo tres entregas: (A) luz v2, (B) portal de apertura y regreso, (C) perfiles, fallback y pruebas. Cada una se puede revisar y detener.

## 10.4 Qué no incluye esta propuesta

- No se implementa nada todavía.
- No se tocan vídeos, audio, derivados, catálogo, `/seccion1` ni `/seccion2`.
- No se añaden dependencias, servicios ni commits.
- No se promete el resultado en GPU real sin medirlo.

**Me detengo aquí, a la espera de la aprobación explícita del dueño.**
