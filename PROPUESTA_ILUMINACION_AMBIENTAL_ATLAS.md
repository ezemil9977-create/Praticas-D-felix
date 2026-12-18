# PROPUESTA — ILUMINACIÓN AMBIENTAL DINÁMICA (ATLAS DE LUZ)

- **Fecha:** 10 de diciembre de 2026
- **Tipo:** propuesta de diseño y arquitectura. **No se modificó código de la aplicación.**
- **Base estudiada:** `src/app/pages/seccion3/atlas/` (componente, motor, reproductor, perfiles).

**Idea en una frase:** el vídeo del destino no se muestra dentro de un rectángulo negro; su propia luz se derrama fuera del encuadre y llena el espacio de la experiencia.

**Estado:** esperando autorización. Nada implementado.

---

## 1. Análisis de la referencia visual

La extensión Ambient Light de los reproductores hace tres cosas, y solo tres:

1. **Toma el color del fotograma**, no de una paleta fija. El color cambia cuando cambia la escena.
2. **Lo aplica fuera del vídeo**, en el espacio que quedaría negro (barras, bordes, fondo).
3. **Lo difumina mucho y lo atenúa**, para que no compita con la imagen.

Lo que hay que copiar:

| Acierto de la referencia | Cómo se traduce en Atlas |
|---|---|
| Color real del contenido | Se muestrea el fotograma actual, nunca el catálogo. |
| Difuminado amplio | Desenfoque de 40–90 px equivalentes; sin detalle reconocible. |
| Baja intensidad | El vídeo sigue siendo el elemento más brillante. |
| Cambio lento | Suavizado temporal; sin destellos en los cortes. |
| Sin halos | Máscara y viñeta; el brillo decae hacia los bordes de la pantalla. |

Lo que **no** hay que copiar:

- Colores saturados tipo “gaming” o arcoíris.
- Bordes duros o bandas visibles junto al marco.
- Reflejos que se mueven más rápido que la propia imagen.
- Coste de analizar el fotograma a resolución completa.

**Conclusión:** no hace falta leer píxeles en la CPU ni analizar el vídeo completo. Basta con reducir el fotograma a 160×90, desenfocarlo en la GPU y mezclarlo con el fotograma anterior.

---

## 2. Storyboard de iluminación ambiental

### 2.1 Fases y luz

| Fase real del código | Qué se ve | Luz ambiental | Duración |
|---|---|---|---|
| `focusing` (viaje al destino) | Globo acercándose, efecto dorado de invocación | 0 % | ~0,9 s |
| `opening` (ventana → pantalla) | Apertura del círculo, borde dorado | 0 → 25 %, entra desde el centro | ~0,45 s |
| Primer fotograma | Vídeo nítido, sin adornos | 25 → 65 % | 700 ms |
| `immersive` estable | Exploración | 65 → 100 % y respira con la escena | continuo |
| Corte o cambio de escena | La imagen cambia | Transición suave, 400–600 ms | automático |
| Pausa | Imagen fija | Se congela la luz actual | instantáneo |
| `closing` | Vuelta al globo | 100 → 20 %, se concentra hacia el portal | ~0,45 s |
| Fin del cierre | Globo restaurado | 0 % | instantáneo |

### 2.2 Reglas de la luz

1. **Nunca empieza antes que el vídeo.** Si el vídeo aún carga, no hay luz.
2. **Nunca tapa la invocación dorada.** Durante `focusing` la luz es 0.
3. **La luz llega desde el centro hacia fuera.** Refuerza la idea de portal.
4. **En el regreso, la luz vuelve al portal.** Se atenúa y se concentra en el punto de salida.
5. **Sin cambios bruscos.** Un corte de escena no puede producir un destello.
6. **Con movimiento reducido**, la luz se queda fija tras los primeros 700 ms.

---

## 3. Ejemplo visual

Carpeta `evidencia-iluminacion-ambiental/`. Son **maquetas estáticas** hechas con fotogramas reales de los pósteres del proyecto y CSS. No son la implementación.

| Archivo | Qué muestra |
|---|---|
| `comparativa-sidney.png` | Izquierda: vídeo aislado sobre negro. Derecha: el mismo vídeo iluminando el espacio. Es la comparación directa. |
| `ejemplo-movil-sidney.png` | Móvil 390×844: cielo azul arriba, agua y piedra abajo. |
| `ejemplo-movil-guiza.png` | Móvil con desierto: luz cálida de arena y azul del cielo. |
| `ejemplo-movil-skogafoss.png` | Cascada: tonos fríos y blancos. |
| `ejemplo-escritorio-sidney.png`, `ejemplo-escritorio-guiza.png` | Escritorio 1280×800. |
| `mockup.html` | Fuente de las capturas, con parámetros `?slug=` y `?mode=mobile`. |

Cómo mirarlas: el vídeo debe seguir llamando la atención primero. Si la luz del borde compite con la imagen, está demasiado fuerte.

**Decisión de composición propuesta:** pasar el vídeo inmersivo de `object-fit: cover` a `object-fit: contain`. Hoy el vídeo recorta la imagen para llenar la pantalla; en un móvil vertical se pierde más de la mitad del paisaje. Con `contain` se ve el encuadre completo y el espacio libre se llena con luz. Es la única forma de que “no haya espacios negros” sin recortar el contenido.

---

## 4. Arquitectura técnica propuesta

### 4.1 Lo que ya existe (verificado en el código)

- **Un solo renderer:** `WebGLRenderer` creado en `engine/globe-engine.ts` (`mount`), canvas `.atlas-canvas` dentro del escenario. Ningún otro renderer.
- **Un solo bucle:** `engine/frame-loop.ts` registra el reloj del motor en `gsap.ticker`. `tick()` sale pronto si `immersiveSuspended` o `!active`.
- **Un solo pipeline de post:** `engine/post-processing.ts` (`AtlasPost`), con ACES, bloom y viñeta.
- **Registro de recursos:** `engine/resource-registry.ts` libera geometrías, materiales y texturas.
- **Capa inmersiva:** DOM fijo (`.immersive`, z-index 120) con `<video class="immersive-video">` a pantalla completa y `object-fit: cover`.
- **Reproductor:** `clips/video-immersive-host.ts` con HLS por MSE. Un solo decodificador.
- **Suspensión inmersiva:** `setImmersiveActive(true)` oculta el canvas y pausa el bucle del globo.
- **Perfiles:** `core/perf-tier.ts` y `engine/quality.ts` (T0–T3) con `resolvePerfTier(ancho, núcleos)`.

**No existe ningún módulo llamado “Portales de Luz” en el código.** La invocación dorada es la transición actual del globo a la ventana y de la ventana a pantalla completa, gobernada por `ImmersiveMachine` y las fases `focusing / opening / immersive / closing`.

### 4.2 Pieza nueva: `AmbientLightPass`

Una sola clase nueva dentro de `engine/`, sin renderer ni bucle propios:

```
<video> (HLS, ya existe)
   │  drawImage reducido (sin leer píxeles)
   ▼
CanvasTexture 160×90  ──►  paso 1: reducción + primer desenfoque
                            ▼
                     paso 2: desenfoque separable (H/V)
                            ▼
                     paso 3: mezcla temporal (ping-pong)
                            ▼
                     paso 4: composición en el canvas del motor
```

**Por qué así:**

- **No se analiza el fotograma en la CPU.** `drawImage(video, 0, 0, 160, 90)` deja el trabajo en el compositor del navegador. No hay `getImageData` ni `readPixels`: cero bloqueos.
- **No se sube el fotograma a resolución completa.** La textura que viaja a la GPU mide 160×90 (unos 57 KB). Subir 1080p cada fotograma costaría 20–40 veces más.
- **No hay renderer nuevo.** Se usan los mismos `WebGLRenderer`, `ResourceRegistry` y `gsap.ticker`.
- **No hay bucle nuevo.** El `tick()` existente dibuja la luz cuando el globo está suspendido. Si no hay luz activa, no dibuja nada (el coste es cero).
- **No hay análisis cuando no hace falta.** Se detiene con el vídeo en pausa, la pestaña oculta, el cierre y el cambio de destino.

### 4.3 Cambios mínimos en lo existente

| Archivo | Cambio |
|---|---|
| `engine/globe-engine.ts` | `setAmbientSource(video \| null)`, `setAmbientParams(...)`. En `tick()`: si el globo está suspendido y hay fuente, renderizar solo el pase ambiental en el mismo canvas. No se toca el render del globo. |
| `engine/ambient-light.ts` (nuevo) | La clase del pase, sus objetivos y shaders. |
| `styles.scss` | `.immersive` y el marco dejan ver el canvas: fondo transparente; `.immersive-video { object-fit: contain; }`. |
| `atlas-globe.ts` | Conectar el vídeo al motor al abrir y soltarlo al cerrar. Añadir los controles y la rampa de opacidad por fase. |
| `quality.ts` | Cuatro campos nuevos: `ambient`, `ambientHz`, `ambientScale`, `ambientPasses`. |

Nada de esto se ha hecho todavía.

### 4.4 Uso de VideoTexture

`THREE.VideoTexture` es apropiado para el vídeo, pero **no directamente sobre el `<video>` del inmersivo**: obliga a subir el fotograma completo a la GPU. La propuesta usa `CanvasTexture` sobre un canvas de 160×90 que se actualiza con `drawImage`. Es más barato y compatible con HLS/MSE, porque solo ve el elemento `<video>` ya decodificado.

Si en el futuro se quisiera `VideoTexture` directa, habría que limitar el tamaño del vídeo o aceptar el coste. No lo recomiendo.

### 4.5 Shaders (resumen)

- **Desenfoque:** dos pasadas separables de 5 muestras sobre 160×90. Con ese tamaño, el resultado ya es una mancha de color suave.
- **Extensión lateral:** se muestrea la textura con coordenadas espejadas fuera del encuadre, para que el color “continúe” el paisaje en lugar de estirarse.
- **Composición:** `color * intensidad`, mezcla en espacio lineal, saturación controlada, máscara radial (más luz cerca del marco, menos en los bordes de la pantalla) y viñeta.
- **Temporal:** `mezcla = mix(fotogramaAnterior, actual, 0.12–0.25)`. A 60 Hz, el color tarda 200–400 ms en asentarse. Eso elimina el parpadeo y los destellos en los cortes.
- **Nada de tone mapping doble:** el pase ambiental se compone después del tone mapping del motor y escribe color final, no HDR.

### 4.6 CORS y licencias

- Los vídeos y pósteres son del mismo origen (`/media/atlas/videos/...`). `canvas.drawImage` no marca el canvas como contaminado.
- Con HLS por MSE el `<video>` también es del mismo origen, así que no hay problema.
- Si en el futuro los vídeos se sirven desde un CDN, harán falta cabeceras CORS y `crossOrigin = 'anonymous'` **antes** de asignar el `src`. Sin eso, el canvas queda contaminado y la luz no se puede leer.
- Esto no cambia el estado de derechos: la integración sigue siendo local.

---

## 5. Integración con Portales de Luz

La luz ambiental y la invocación comparten reloj, no compiten.

| Momento | Invocación dorada | Luz ambiental |
|---|---|---|
| `focusing` | Protagonista: giro, acercamiento, borde dorado | Apagada (0 %) |
| `opening` | El círculo se abre; el dorado marca el borde | Aparece desde el centro, máximo 25 % |
| Primer fotograma | Sin adornos | Sube a 65 % en 700 ms |
| `immersive` | Desaparece | Protagonista discreta; respira con la escena |
| Pausa | — | Se congela, sin oscilar |
| `closing` | El dorado vuelve a cerrar el círculo | Baja a 20 % y se concentra hacia el portal |

Detalles:

- La opacidad se controla con la **misma** línea de tiempo GSAP del viaje (`openToken` / `closeToken`). No se crea otro tween ni otro ticker.
- Durante el destello dorado, la luz ambiental baja de saturación para que el dorado no se vuelva naranja sucio.
- El “regreso al portal” reutiliza el radio del marco (`immersiveRadius`) como máscara: la luz se recoge hacia ese círculo mientras se cierra.
- Si `prefers-reduced-motion`, el regreso es un fundido simple, sin concentración.

---

## 6. Controles propuestos

Dentro de los controles inmersivos existentes, un botón «Ambiente» que abre un panel pequeño:

| Control | Rango | Predeterminado | Nota |
|---|---|---|---|
| Activar / desactivar | sí / no | **activado** | Botón con estado visible. |
| Intensidad | 0–100 % | **55 %** | Por encima de 70 % empieza a competir con el vídeo. |
| Desenfoque | 0–100 | **72** | Menos desenfoque = se reconocen formas. No bajar de 45. |
| Saturación | 0–150 % | **115 %** | Subir saturación sube el riesgo de halos. |

- Se aplican en vivo, sin recargar el vídeo.
- No se guardan entre visitas (coherente con la decisión de sonido).
- El botón de ambiente recuerda el estado mientras la pestaña está abierta.
- En T3 el control de desenfoque se oculta (siempre al máximo) para no prometer algo que no se aplica.

---

## 7. Estrategia de rendimiento

| Perfil | Frecuencia de muestreo | Resolución de análisis | Pasadas | Extras | Presupuesto GPU |
|---|---|---|---|---|---|
| **T0** | cada fotograma (hasta 60 Hz) | 192×108 | 2 + temporal | extensión espejada + respiración lenta | ≤ 0,8 ms |
| **T1** | 30 Hz | 160×90 | 2 + temporal | extensión espejada | ≤ 1,0 ms |
| **T2** | 15 Hz | 128×72 | 1 + temporal | solo mancha lateral | ≤ 1,2 ms |
| **T3** | 0 Hz (estático) | color medio del póster, una vez | 0 | degradado CSS, sin canvas | ~0 ms |

Reglas:

- **Sin trabajo cuando no hace falta:** vídeo pausado, terminado, pestaña oculta, capa cerrada o destino sin vídeo → no se actualiza la textura ni se dibuja el pase.
- **Sin trabajo al cambiar de destino:** se libera la textura y se vuelve a crear con el nuevo vídeo.
- **Memoria:** objetivo reducido (≤ 0,3 MB), dos objetivos ping-pong de 1/16 (≤ 0,1 MB). Nada comparado con el HLS.
- **Adaptación:** si el tiempo de fotograma supera 20 ms durante 30 fotogramas seguidos, se baja un nivel (frecuencia y resolución). Nunca se sube sola durante la misma sesión.
- **Móvil:** T3 no usa WebGL para la luz; usa un degradado estático calculado del póster. Ahorra batería y evita calentar el teléfono.
- **Reduced motion:** la luz se queda fija; sin respiración ni cambios de escena. Intensidad limitada al 40 %.
- **Batería:** con batería baja (`navigator.getBattery`) se aplica el perfil T2 como máximo.

---

## 8. Riesgos técnicos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| `object-fit: contain` deja barras visibles si la luz falla | Aspecto pobre | La luz tiene un color de respaldo del póster; nunca queda negro puro. |
| Coste de subir el fotograma a la GPU | Caída de FPS | Canvas reducido a 160×90; nunca resolución completa. |
| Parpadeo en cortes de escena | Distracción, molestia visual | Mezcla temporal 0,12–0,25; límite de cambio por fotograma. |
| Halos demasiado brillantes | Rompe la elegancia | Máscara radial + viñeta + techo de luminancia. |
| Conflicto con el dorado del portal | Suciedad cromática | Luz a 0 % durante `focusing`; desaturada durante el destello. |
| CORS si el vídeo va a un CDN | La luz no se puede leer | Mismo origen; documentar `crossOrigin` para el futuro. |
| Safari/iOS con `drawImage` de vídeo | Puede fallar o ir lento | Prueba obligatoria; si falla, perfil estático del póster. |
| Canvas contaminado | Excepción de seguridad | Solo recursos del mismo origen. |
| Memoria y contextos WebGL | Fugas al abrir/cerrar | Todo registrado en `ResourceRegistry`; liberar al cerrar. |
| Fotosensibilidad | Riesgo de accesibilidad | Sin destellos, cambio máximo por 100 ms, respeto a reduced motion y control para apagar. |
| Vídeo con bordes negros propios | La luz sería negra | Detección de luminancia mínima: si el fotograma es casi negro, se usa el póster. |
| Doble tone mapping | Colores lavados | El pase escribe color final después de ACES. |

---

## 9. Pruebas necesarias

**Automáticas**

1. `quality.ts`: los cuatro perfiles declaran los campos de ambiente y T3 no enciende WebGL.
2. `AmbientLightPass`: creación, cambio de tamaño, liberación de recursos (sin fugas tras 20 aperturas).
3. Rampa de fases: 0 % en `focusing`, subida en `opening`, 100 % en `immersive`, bajada en `closing`.
4. Límites de los controles (0–100, 0–150) y valores predeterminados.
5. El pase no se ejecuta con el vídeo en pausa, oculto o cerrado.

**Manuales / navegador**

6. Los 7 destinos con audio y 6 destinos sin audio: la luz aparece en todos (la luz no depende del audio).
7. Comparar océano, atardecer, cascada, ciudad nocturna, desierto y bosque: el color debe corresponder al contenido.
8. Cambio rápido entre destinos: sin luz residual del anterior, sin doble textura.
9. Cierre y salida de `/seccion3`: canvas limpio y bucle del globo restaurado.
10. Pestaña oculta: sin trabajo de análisis; al volver, la luz se reanuda suave.
11. Reduced motion: luz fija, sin oscilación.
12. Móvil real (Android e iOS) en T3: degradado estático, sin calentamiento.
13. Medición de FPS y tiempo de GPU en T0–T3 con los 7 vídeos, antes y después.
14. Captura visual antes/después en 390×844, 768×1024 y 1280×800.
15. Accesibilidad: contraste de los controles, foco visible, opción de apagar.

**Criterio de aceptación**

- El fotograma se mantiene nítido.
- La luz cambia con la escena y no parpadea.
- No hay halos brillantes ni bandas duras.
- Ningún destino muestra negro alrededor cuando el vídeo no llena la pantalla.
- La pérdida de FPS es menor del 10 % en T0/T1 y menor del 5 % en T2.
- Con movimiento reducido o luz apagada, el coste es cero.

---

## 10. Recomendación final

**Recomiendo implementarlo, en tres fases y con autorización separada.**

**Fase A — base (bajo riesgo).**
Pasar el vídeo a `contain`, añadir la capa de luz con el pase GPU reducido, sin controles y con valores fijos. Validar en los 7 destinos y medir FPS. Si algo falla, se apaga la luz y todo queda como hoy.

**Fase B — integración con el portal.**
Rampa de opacidad por fases, concentración en el cierre y respeto a reduced motion. Sin cambios en la invocación dorada.

**Fase C — controles y perfiles.**
Panel de ambiente, persistencia en memoria, perfiles T0–T3 y degradación estática en T3.

Motivos:

- Encaja con la arquitectura actual: un renderer, un bucle, un registro de recursos.
- El coste es bajo y acotado: una textura de 160×90 y tres o cuatro dibujos de pantalla completa.
- Sin análisis de píxeles: no hay bloqueos ni lecturas de CPU.
- Se puede apagar por completo con un control, sin romper nada.
- Resuelve el problema real: en móvil, el vídeo 16:9 dentro de una pantalla vertical pierde el paisaje o deja negro. Con luz ambiental, se ve el encuadre completo y el espacio forma parte de la escena.

**Lo que no recomiendo:** analizar el fotograma a resolución completa, usar `getImageData`, crear un segundo renderer o un segundo bucle, o poner colores fijos por destino. Las tres cosas rompen las reglas del proyecto y no mejoran el resultado.

**Decisión pendiente del dueño:**

1. ¿Aprueba el cambio de `cover` a `contain`? Es visible y cambia el encuadre.
2. ¿Aprueba las tres fases o solo la Fase A?
3. ¿Los valores predeterminados (intensidad 55 %, desenfoque 72, saturación 115 %) le parecen bien?

No se ha modificado ningún archivo de la aplicación.
