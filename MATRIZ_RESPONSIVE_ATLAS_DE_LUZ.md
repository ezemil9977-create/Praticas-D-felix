# Matriz responsive — Atlas de Luz

Medición: Chrome headless real con ANGLE/D3D11, `deviceScaleFactor 1`, núcleos simulados por perfil.
Script: `evidencia-final-atlas/scripts/verificacion-final.mjs`. Datos: `datos/verificacion-final.json`.
Capturas revisadas visualmente: `capturas/final-*.png`, `tablet-vertical-*.png`, `movil-capas.png`.

---

## 1. Encuadre medido por resolución

`d` = distancia de cámara; `R` = radio proyectado del disco en px; «desborde» = R − lado corto/2
(negativo = el disco cabe con margen); «diámetro» = 2R / lado corto del canvas.

| Resolución | Perfil | d | R (px) | Desborde (px) | Diámetro | Etiquetas | Panel | Desbordamiento de página |
|---|---|---|---|---|---|---|---|---|
| 1920×1080 | T0 | 2,892 | 407,04 | −16,96 | 96 % | 43 | Abierto a la derecha de la barra | Ninguno |
| 1366×768 | T1 | 2,892 | 274,08 | −11,42 | 96 % | 33 | Abierto | Ninguno |
| 1024×768 | T1 | 2,892 | 282,72 | −11,78 | 96 % | 28 | Abierto | Ninguno |
| 900×1200 | T1 | 3,5059 | 388,80 | −16,20 | 96 % | 35 → 39 con hoja abierta | Hoja inferior, arranca plegado | Ninguno |
| 834×1112 | T2 | 3,4714 | 360,48 | −15,02 | 96 % | 27 | Hoja inferior, plegado | Ninguno |
| 390×844 | T3 | 4,6749 | 168,00 | −7,00 | 96 % | 14 | Hoja inferior, plegado | Ninguno |

`scrollWidth == innerWidth` y `scrollHeight == innerHeight` en las seis resoluciones: la página no
desplaza en horizontal ni en vertical.

## 2. Escritorio (≥1181 px)

| Requisito | Estado | Evidencia |
|---|---|---|
| Globo protagonista, sin recorte | Cumple | 1920: diámetro 96 %, desborde −16,96 px |
| Paneles equilibrados a la derecha de la barra | Cumple | `deck.x=174,4`, `right=494,4`, `bottom=808,6` en 1920 |
| Navegación discreta (migas + barra de iconos) | Cumple | Captura `final-1920x1080.png` |
| Controles con área ≥44 px | Cumple | `min-height: 2.75rem` en botones de panel y barra |
| Sin superposición de paneles | Cumple | Migas arriba, panel a la izquierda, visor a pantalla completa |

## 3. Tablet horizontal (641–1180 px de ancho, ancho > alto)

| Requisito | Estado | Evidencia |
|---|---|---|
| Espacio para el planeta | Cumple | 1024×768: diámetro 96 %, 28 etiquetas |
| Panel lateral estrecho y plegable | Cumple | Regla `(min-width:1500px)` amplía; ≤1024 limita a 18 rem; tope de altura 72vh |
| Controles de tamaño apropiado | Cumple | 2,75 rem de alto mínimo; iconos 1,25 rem |
| Jerarquía clara | Cumple | Barra de iconos + título de panel + cierre |

## 4. Tablet vertical (900×1200 y 834×1112)

| Requisito | Estado | Evidencia |
|---|---|---|
| Hoja inferior colapsada al inicio | **Cumple** | `deck` ausente del DOM al cargar; `deckCollapsed` inicial = verdadero |
| Expandible y contraíble | **Cumple** | Abrir con Tiempo: `y=718,5`, `h=372,7`; cerrar con X, con Escape y con arrastre: panel ausente |
| Arrastre para plegar | **Cumple** | Asa en la cabecera; arrastre de 40 px la deja abierta; arrastre de 240 px la pliega (`tablet.arrastre`: corto abierta = sí, largo abierta = no) |
| Estados visuales claros | **Cumple** | Asa dorada `.deck-grip`, pestaña activa dorada, botón de cierre |
| Gestos sin interferir con la rotación | **Cumple** | La hoja está fuera del canvas; `pointer-events` del contenedor en `none` salvo hijos |
| Sin tapar información crítica | **Cumple (cierre final)** | La hoja abierta ya no tapa el disco (solape 0 %) ni etiquetas (0 debajo de la hoja): ver §8 |
| Área segura respetada | **Cumple** | `bottom: calc(4.8rem + env(safe-area-inset-bottom))`; barra a `0.75rem + inset` |
| Sin flotar sobre el limbo | **Cumple** | Barra `top=1094,8`; hoja `bottom=1091,2`; ambas por debajo del centro del disco |
| Pestañas accesibles | **Cumple** | Cuatro pestañas de grupo y tres interruptores en la barra, todos ≥3 rem y con `aria-expanded` |

**Observación R-01 (resuelta en el cierre final):** antes la hoja abierta cubría el 40,5 % del disco.
Ahora el planeta se reencuadra sobre la franja libre y se restaura al plegar. Ver §8.

## 5. Móvil (≤640 px)

| Requisito | Estado | Evidencia |
|---|---|---|
| Cuatro pestañas: Tiempo, Lugares, Mapa, Capas | **Cumple** | `pestanas=["Tiempo","Lugares","Mapa","Capas"]` (los tres interruptores directos se ocultan en móvil) |
| Nubes, fronteras y líneas dentro de Capas | **Cumple** | Panel con 3 interruptores; nubes `true → false` al pulsar, `aria-checked=false` |
| Barra inferior horizontal y compacta | **Cumple** | Barra a `0.5rem` del borde con `env(safe-area-inset-bottom)`; 6 botones visibles (4 pestañas + 2 ocultos) |
| No es un dashboard de botones | **Cumple** | Una sola fila inferior; el resto es el globo |
| Táctil, scroll y cierre de paneles | **Cumple** | Hoja con `max-height: 55vh` y scroll interno; Escape cierra; la X cierra; arrastrar la cabecera hacia abajo la pliega (mismo código que tablet, `touch-action: none` solo en la cabecera) |
| Etiquetas móviles | **Cumple** | 14 etiquetas en 390×844, legibles en la captura |
| Doble toque | No medido con gesto sintético | Ver pendiente P-03 |

## 6. Puntos de quiebre activos

| Rango | Comportamiento |
|---|---|
| ≥1500 px | Panel a 33 rem |
| 1181–1499 px | Panel a 30 rem |
| 641–1180 px horizontal | Panel a 18 rem (≤1024) con tope de altura 72vh |
| 641–1024 px vertical | **Hoja inferior** + barra horizontal abajo |
| ≤640 px | Hoja inferior + barra horizontal + 4 pestañas |

## 7. Regresiones responsive comprobadas

- Cambiar de resolución no produce salto de cámara: la distancia se recalcula por aspecto
  (2,892 → 3,506 → 4,675) y el disco mantiene el 96 % del lado corto.
- Las etiquetas se recalculan al abrir y cerrar la hoja (`refreshLabels` con retardo de 60 ms).
- Ninguna resolución presenta desplazamiento de página ni controles fuera de pantalla.

## 8. Hoja inferior: reencuadre adaptativo (cierre final)

Script: `evidencia-final-atlas/scripts/hoja-inferior.mjs`. Datos: `datos/hoja-inferior.json`.
Capturas: `capturas/hoja-tablet-cerrada.png`, `hoja-tablet-abierta.png`, `hoja-tablet-restaurada.png`,
`hoja-movil-capas.png`. La medición proyecta el disco con la ventana real de la cámara
(`camera.view`), de modo que centro y radio son los que se ven en pantalla.

Cómo funciona: al abrir la hoja se reserva la franja del canvas que tapa (`canvas.bottom −
hoja.top`). La cámara aplica `setViewOffset(W, H+franja, 0, franja, W, H)` (sube la imagen media
franja sin deformar el planeta) y la distancia de encaje se recalcula con
`fitDistanceForViewport(W, H, fov, franja)` para que el disco quepa en `W × (H − franja)` con el
mismo margen del 4 %. Franja y distancia se interpolan en el bucle único con el amortiguado actual
(≈ 0,5 s; instantáneo con movimiento reducido). Al plegar se libera la franja y se vuelve exacto.

| Medida (900×1200, canvas 810×1003) | Valor |
|---|---|
| Hoja plegada | y=666,1 · R=388,8 px · d=3,5059 · sin ventana de proyección |
| Hoja Tiempo abierta (hoja top=718,5) | franja=450 px · d=7,1997 · **R=265,44 px** · centro y=441,1 · borde inferior del disco **706,5 < 718,5** (12 px de margen) · **solape 0 %** |
| Etiquetas | 35 nodos cerrada → 58 con la hoja abierta; **0** debajo de la hoja |
| Transición (muestras cada 60 ms) | y: 666 → 666 → 525 → 479 → 455 → 447 → 444 → 442 → 442 → 441 → 441 (suave, sin salto) |
| Pestaña Lugares (hoja top=909,4, franja=259) | R=357,11 · solape 0 % |
| Vuelta a Tiempo | R=265,44 · solape 0 % (mismo estado que antes) |
| Giro a 1200×900 con la hoja abierta | franja=0, ventana desactivada, d=2,892 (escritorio: el panel es lateral, R=328,31) |
| Vuelta a 900×1200 | franja=450 · R=265,44 · solape 0 % |
| Arrastre 40 px | sigue abierta (franja 450, mismo R) |
| Arrastre 260 px (pliega) | Δy=0,00 px · ΔR=−0,01 px · Δd=0,0001 · ventana de proyección desactivada · franja 0 |

| Medida (390×844, canvas 350×589) | Valor |
|---|---|
| Hoja plegada | y=485,7 · R=168,0 px · d=4,6749 |
| Capas abierta (hoja top=486,3) | franja=294 px · d=8,1837 · R=141,6 px · centro y=338,7 · borde 480,3 < 486,3 · **solape 0 %** · 0 etiquetas debajo |
| Al cerrar | Δy=0,00 · ΔR=0,00 · Δd=0,0001 |

Nota: en 390×844 el disco ya tocaba el ancho (R=168 = 48 % del ancho); con la hoja abierta también se
reduce por altura (141,6 px). En 900×1200 la cámara pasa de 3,51 a 7,20 y el disco de 778 a 531 px
de diámetro: es el precio de que el planeta quede entero sobre la hoja. Sin la hoja, nada cambia.

## 9. Zoom del navegador al 200 % (cierre final)

Script: `evidencia-final-atlas/scripts/zoom-200.mjs`. Datos: `datos/zoom-200.json`. Capturas
`capturas/zoom-<caso>-{inicio,pais,inmersivo}.png`. Emulación: viewport CSS = físico/2 con
`deviceScaleFactor 2` (ver limitación M-05).

| Caso (CSS) | Desborde horizontal | Controles inalcanzables en `/seccion3` | Solapes entre controles | Página | ¿Navegación completa? |
|---|---|---|---|---|---|
| 960×540 (1920×1080 al 200 %, T1) | No | 0 | 0 | Sin scroll | Sí: Lugares → «Sídney» → país → portal → vídeo |
| 683×384 (1366×768 al 200 %, T2) | No | 0 (algunos exigen scroll vertical de página: 6) | 0 en reposo | Scroll vertical (docH 516) | Sí; con la hoja abierta tapa el panel de fondo (patrón de hoja) |
| 195×422 (390×844 al 200 %, T3) | No | 0 en `/seccion3`; 3 `.page-dots` de la shell global | 0 en reposo | Scroll vertical (docH 759) | Sí; ídem |

Diálogo inmersivo al 200 %: ocupa todo el viewport en los tres casos y sus 4 controles (Pausar,
Progreso, Silenciar, Ambiente) están dentro de pantalla.

Correcciones CSS de esta misión para que esto se cumpliera:

- `seccion3.scss`: con `max-height: 520px` la sección deja de recortar, compacta cabecera y da al
  atlas `min-height: max(22rem, 68vh)` (36 rem si además el ancho ≤ 300 px); la página gana scroll
  vertical.
- `styles.scss`: con `641–1024 px` y `max-height: 520px` la barra y el panel pasan abajo (como en
  móvil). Con `max-width: 300px` la barra pasa a dos filas (las 4 pestañas caben enteras), la hoja
  se apoya encima y los nombres/coordenadas de destinos hacen wrap.
- Pila superior (`.atlas-headstack`, migas + destinos del país + destino seleccionado): contenedor
  con scroll interno propio y `max-height` que descuenta la barra inferior, para que nunca recorte
  la tarjeta de destino seleccionado.
- `.navdest-list`: `max-height: min(26vh, 14rem)` con scroll propio.

Observaciones menores que quedan (ver limitaciones M-08 / P-12): los `.page-dots` del encabezado de
la shell global sobresalen unos píxeles a 195 px CSS, y una hoja abierta tapa el contenido de fondo
mientras está abierta (se cierra con su X, que siempre está visible).
