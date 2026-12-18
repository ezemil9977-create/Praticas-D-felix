# Cierre de pendientes internos y veredicto final — Atlas de Luz (`/seccion3`)

Fecha: 16 de diciembre de 2026. Misión: cerrar los pendientes internos que quedaron abiertos en la
auditoría anterior y dejar identificadas las autorizaciones externas que impiden publicar.

Alcance respetado: solo `/seccion3`, sus pruebas y compartidos estrictamente necesarios (`styles.scss`,
`seccion3.scss`). Sin commit, push ni despliegue. Se conservan los 50 IDs y las 50 asociaciones de
vídeo, la calibración C′′ y los 17 archivos modificados preexistentes del usuario (los dos archivos
compartidos que esta misión tocó, `src/styles.scss` y `src/app/pages/seccion3/seccion3.scss`, ya
estaban modificados por el usuario antes de todo el trabajo de Atlas).

Evidencia nueva: `evidencia-final-atlas/scripts/{hoja-inferior,calidad-caliente,visibilidad-real,accesibilidad-ax,zoom-200,sonda-zoom}.mjs`,
`estabilidad-larga.mjs` ampliado, JSON en `evidencia-final-atlas/datos/` y capturas en
`evidencia-final-atlas/capturas/`.

---

## 1. Hoja inferior de tablet vertical: el planeta deja de quedar debajo

**Problema:** con la hoja abierta en 900×1200 la hoja tapaba el 40,5 % del disco.

**Solución (reencuadre adaptativo, sin deformar el planeta):**

- `planet-controls.ts`: `fitDistanceForViewport(W, H, fov, franja)`. Con la ventana de proyección, la
  cámara proyecta una ventana virtual de alto `H + franja` y muestra `[franja, H]`. El centro óptico
  queda en `(H − franja)/2`, el centro del área libre, y el encaje es
  `k = (1 − 0,04) · min(W, H − franja) / (H + franja)`. Con franja 0 coincide exactamente con la
  fórmula vigente (`fitDistanceForAspect`).
- `setViewport(W, H, franja)`: encuadre instantáneo en `resize` (misma política que antes; conserva
  el zoom del usuario sumando el mismo delta).
- `setBottomInset(px)`: cambio suave. Solo mueve el objetivo de distancia y la franja objetivo; el
  bucle único (`update()`) los interpola con el amortiguado actual (≈ 0,5 s; instantáneo si
  `prefers-reduced-motion`). Aplica `camera.setViewOffset(W, H+franja, 0, franja, W, H)`, que sube
  la imagen media franja. Al liberar la franja se limpia la ventana (`clearViewOffset`), se devuelve
  `camera.aspect = W/H` y la distancia de encaje original.
- `globe-engine.ts` / `atlas-bridge.service.ts`: `setBottomInset(px)` y `frameDiagnostics()`.
- `atlas-globe.ts`: `syncBottomInset()` mide lo que la hoja tapa del canvas
  (`canvas.bottom − hoja.top`) cuando el layout es móvil o tablet vertical y la hoja está abierta; se
  recalcula al abrir/cerrar/cambiar pestaña/arrastrar (junto a `refreshLabels`) y tras cambiar el
  tamaño de ventana (con retardo). En escritorio y tablet horizontal la franja es 0.

**Medido** (`datos/hoja-inferior.json`, `hoja-inferior.mjs`; capturas `hoja-tablet-*.png`,
`hoja-movil-capas.png`):

| Comprobación | Resultado | Estado |
|---|---|---|
| Tablet 900×1200, hoja Tiempo abierta | franja 450 px; d 3,5059 → **7,1997**; R 388,8 → **265,44 px**; borde del disco **706,5 < 718,5** (hoja) → **solape 0 %** (antes 40,5 %); 0 etiquetas debajo de la hoja | CUMPLE |
| Transición al abrir (cada 60 ms) | y: 666 → 666 → 525 → 479 → 455 → 447 → 444 → 442 → 442 → 441 → 441: suave, sin salto de cámara | CUMPLE |
| Pestaña Lugares (hoja más baja) | franja 259; R 357,11; solape 0 % | CUMPLE |
| Vuelta a Tiempo | R 265,44; solape 0 % (mismo estado) | CUMPLE |
| Giro a 1200×900 con la hoja abierta | franja 0, ventana desactivada, encuadre de escritorio (d 2,892) | CUMPLE |
| Vuelta a 900×1200 | franja 450; R 265,44; solape 0 % | CUMPLE |
| Arrastre 40 px (sigue abierta) | mismo R y franja (no hay salto) | CUMPLE |
| Arrastre 260 px (pliega) | Δy 0,00 px · ΔR −0,01 px · Δd 0,0001 · ventana desactivada · franja 0 → **restauración exacta** | CUMPLE |
| Móvil 390×844, hoja Capas abierta | franja 294; d 4,6749 → 8,1837; R 168 → 141,6; borde 480,3 < 486,3; solape 0 %; al cerrar Δy 0,00 / ΔR 0,00 / Δd 0,0001 | CUMPLE |
| Etiquetas | 35 nodos cerrada → 58 con la hoja abierta; 0 debajo de la hoja | CUMPLE |
| Pruebas unitarias nuevas | 3 en `planet-controls.spec.ts` (coincidencia sin franja, alejamiento + `camera.view` + restauración, conservación del zoom) | APROBADO |
| Efecto en el resto | Sin hoja, el encuadre es idéntico al verificado antes (2,892 / 3,5059 / 3,4714 / 4,6749) | SIN REGRESIÓN |

**Decisión anotada:** con la hoja abierta en 900×1200 el planeta se ve más pequeño (diámetro 531 px
frente a 778 px): es la única forma de que quepa entero sobre la hoja sin recortar ni deformar. El
espacio útil de la hoja no se reduce. En tablet horizontal y escritorio el panel lateral sigue
flotando sobre el limbo izquierdo (preexistente, P-11).

**Estado: COMPLETADO TÉCNICAMENTE.**

---

## 2. Estabilidad T3: tramo nuevo de 61 minutos completos

Como el código de encuadre y de reevaluación cambió, se repitió el tramo completo de T3 (no se
encadenaron los 40 min restantes a los 20 anteriores) con el medidor ampliado
(`estabilidad-larga.mjs`): p50/p95/p99, render targets del postproceso, framebuffers vivos, errores
WebGL (`getError`), pérdidas/restauraciones de contexto, heap con GC forzado, geometrías, texturas,
programas y errores de consola. Condiciones: Chrome real ANGLE/D3D11, 1920×1080, 2 núcleos
(`setHardwareConcurrencyOverride` 2 → perfil T3), `--disable-gpu-vsync --disable-frame-rate-limit`,
muestreo cada 30 s durante 3 s con rAF.

**Resultado (`datos/estabilidad-T3.json`, `run-estabilidad-T3.log`): 61 min 0,9 s, 122 muestras,
0 errores → APROBADO.**

| Métrica | Valor |
|---|---|
| Inicio → fin (UTC) | 00:12:56,600 → 01:13:57,484 del 16-dic-2026 |
| Duración efectiva | **3660,9 s = 61 min 0,9 s** (cumple el criterio de 60 min) |
| Muestras | **122** (cada ≈30 s, ventana de 3 s) |
| Perfil / núcleos / búfer | T3 en las 122 muestras · 2 núcleos · 1728×848 · 1920×1080 · sin vsync |
| FPS sin vsync (referencia) | mín 547,0 · mediana 1085,1 · máx 1873,7 |
| Tiempo de fotograma (mediana por ventana) | 0,53 – 1,83 ms · mediana 0,92 ms |
| p50 | 0,4 – 1,8 ms · mediana 0,8 ms |
| p95 | 1,1 – 3,2 ms · mediana 1,8 ms |
| p99 | 1,6 – 4,3 ms · mediana 2,3 ms |
| Peor fotograma individual | 33,6 ms (00:52:27 UTC, ≈ t+2371 s), un pico aislado |
| Heap JS (tras GC forzado) | 26,1 – 26,6 MB · mediana 26,6 MB |
| Geometrías | 12 en todas las muestras |
| Texturas | 3 en todas las muestras |
| Programas | 5 en todas las muestras |
| Render targets | 3 (`sceneTarget`, `bloomA`, `bloomB`), constantes |
| Framebuffers vivos | 4 en todas las muestras (creados 5 y borrados 1 en el conjunto de la sesión) |
| Nodos DOM / canvas | 270 / 1 |
| Errores de consola | 0 |
| Errores WebGL (`getError`) | 0 |
| Contexto perdido / restaurado | no / no |

Conclusión: sin fugas ni acumulación (recursos, render targets, framebuffers y heap planos), sin
errores de consola ni de WebGL y sin pérdida de contexto durante 61 minutos. El pico de 33,6 ms es
un único fotograma aislado y no se repite (la mediana del p95 por ventana es 1,8 ms). Límite:
medición sin vsync y con 2 núcleos emulados; no mide VRAM.

---

## 3. Reevaluación de calidad en caliente (K-7 / H-21)

**Lo que había:** el motor ya tenía `maybeReevaluateTier` (histéresis 40 px, estabilidad 500 ms,
cooldown 60 s, `applyTierChange` con snapshot/restauración de cámara y liberación de escena), pero
solo se invocaba al llegar un `resize()`. Dos fallos reales:

1. Un cambio único de resolución u orientación no aplicaba nunca el perfil nuevo: el candidato
   quedaba pendiente y hacía falta otro `resize` después de 500 ms.
2. `lastTierChangeMs = 0` hacía que el primer cambio dentro de los primeros 60 s de carga quedara
   retenido por el cooldown.

**Corrección (`globe-engine.ts`):**

- La comprobación de estabilidad se programa con temporizador (`schedulePendingTier`); al cumplirse
  500 ms se aplica sin depender de otro resize. Si falta cooldown o hay animación de navegación, se
  reprograma para el tiempo restante (`tryApplyPendingTier`).
- `lastTierChangeMs = -Infinity`: el primer cambio no espera un cooldown que no existe. Los
  siguientes sí respetan 60 s entre cambios.
- Al cancelar candidato (vuelve el mismo perfil) o al `dispose()` se limpia el temporizador.
- Nuevo evento `tier-changed` (motor → puente → anfitrión): `AtlasGlobe.tier` se actualiza y el
  portal usa siempre el perfil vigente.

**Medido** (`datos/calidad-caliente.json`, `calidad-caliente.mjs`): 1920×1080, 8 núcleos, dentro de
Australia con un destino seleccionado (`country / Australia / destino 40`, yaw 2,63911, pitch −0,59088).

| Paso | Acción | Resultado | Tiempo | Escena | Cámara / país / destino | Estado |
|---|---|---|---|---|---|---|
| 0 | Montaje | T0 (anfitrión T0) | — | 1 | país, destino 40, d 2,1 | — |
| 1 | Resize dentro del mismo nivel (1920→1700) | Sigue T0; **sin reconstrucción** (misma escena) | — | 1 | yaw/pitch y destino idénticos | CUMPLE |
| 2 | Resize a 1200 (T1) | T1 | **644 ms** (estabilidad 500 ms) | 2 (+1) | conservados; anfitrión T1 | CUMPLE |
| 3 | Resize inmediato a 800 (T2) | Retenido por cooldown (a los 2,5 s sigue T1) y aplicado solo al cumplirse | **56,2 s** | 3 (+1) | conservados; anfitrión T2 | CUMPLE |
| 4 | Resize inmediato a 520 (T3) | T3 | **58,9 s** | 4 (+1) | conservados; anfitrión T3 | CUMPLE |
| 5 | Orientación 520×1080 → 1080×520 (T1) | T1 | **59,0 s** | 5 (+1) | conservados; anfitrión T1 | CUMPLE |
| 6 | Capacidad: núcleos 8 → 2 (evento resize) | T3 | **59,0 s** | 6 (+1) | conservados; anfitrión T3 | CUMPLE |
| 7 | Capacidad: núcleos 2 → 8 | T1 | **59,0 s** | 7 (+1) | conservados; anfitrión T1 | CUMPLE |

En todos los estados serenos: 1 canvas, nav `country/Australia/destino 40`, yaw y pitch sin cambios,
`tier` del anfitrión sincronizado con el motor. La distancia cambia solo por el encuadre del nuevo
tamaño (T2 2,7046; T3 3,9781; vuelta a T1 2,1 por el foco del destino). 0 errores de consola.

**Estado: COMPLETADO TÉCNICAMENTE.**

---

## 4. Visibilidad real de pestaña (`visibilitychange`)

**Banco de prueba:** Chrome headless con dos pestañas reales. Se crea una segunda pestaña y se
activa con `Target.activateTarget` (la pestaña de Atlas pasa a `hidden` de verdad; no es una
simulación del evento). Script `visibilidad-real.mjs`, datos `datos/visibilidad-real.json`.

| Comprobación | Resultado | Estado |
|---|---|---|
| Evento real | `visibilitychange` registrado en la página: `hidden` → `visible` (con la segunda pestaña activa) | CUMPLE |
| Ocultar pestaña | `document.visibilityState=hidden`, motor `activo=false`, **0 renders/s**, **0 decodificadores**, previews liberadas (2 → 0) | CUMPLE |
| Mantenerla oculta | A los 1,5 s, 6,5 s y 9,5 s oculta: 0 renders/s, 0 decodificadores (nada en segundo plano) | CUMPLE |
| Volver a mostrarla | `visible`, `activo=true`, rendimiento reanudado: 208,6 renders/s (antes de ocultar 208,8; después 220,5) → **un solo bucle**, sin duplicar | CUMPLE |
| Recuperación de previews | 2 previews de nuevo reproduciendo (`activeDecoders 2, domElements 2, playing 2`) | CUMPLE |
| Vídeo inmersivo | Abierto (playing, 4,95 s). Al ocultar: pausado (`paused=true`, 4,97 s) con la capa inmersiva intacta. Al mostrar: **no se reanuda solo** (decisión del código). Botón «Reproducir» → playing (7,97 s) y 239,8 renders/s | CUMPLE |
| Animaciones | El bucle reanudado vuelve a pintar el globo y la luz ambiental (renders/s del inmersivo reanudado igual que antes) | CUMPLE |
| Errores | 0 de consola | CUMPLE |

**Estado: COMPLETADO TÉCNICAMENTE.**

---

## 5. Lector de pantalla

**Disponible en la máquina:** Windows 11 Pro trae Narrador (`C:\Windows\System32\Narrator.exe`). No
hay NVDA ni JAWS instalados. Narrator no tiene modo headless: usarlo exige tomar el escritorio y los
altavoces del usuario y su voz no se puede capturar desde un script; no se lanzó sobre el escritorio.

**Ejecutado:** auditoría del **árbol de accesibilidad real de Chromium** (`Accessibility.getPartialAXTree`,
la misma información que llega a Narrador vía UIA) y recorrido completo de teclado por CDP
(`datos/accesibilidad-ax.json`, `accesibilidad-ax.mjs`), en escritorio y móvil:

| Requisito | Resultado | Estado |
|---|---|---|
| Navegación geográfica | `navigation` «Nivel de navegación», `heading` «Australia · 3 destinos», botones de destino con `pressed` (Sídney `true`, otros `false`), `region` «Destino seleccionado»; etiquetas del globo como `button` «Sídney, Australia», etc. | CUMPLE |
| Botones | Todos con nombre; interruptores como `switch` con `checked` | CUMPLE |
| Pestañas | `button` Tiempo/Lugares/Mapa/Capas con `aria-expanded` (Capas visible en móvil; oculta a propósito en escritorio) | CUMPLE |
| Hoja inferior | `region` «Controles del globo», `heading` de la pestaña, `button` «Cerrar controles del globo»; 3 `switch` en Capas | CUMPLE |
| Diálogos | `dialog` con `aria-modal` y nombre «Sídney · Australia»; `heading` del destino | CUMPLE |
| Estados activos | `aria-pressed` en modos de luz, `aria-checked` en capas, `aria-expanded` en pestañas, `aria-selected` en la opción activa de búsqueda, `aria-activedescendant` correcto | CUMPLE |
| Controles de vídeo | «Pausar» → «Reproducir», `slider` «Progreso del vídeo», «Silenciar» → «Activar sonido», «Activar iluminación ambiental» con `aria-pressed`, `status` del estado | CUMPLE |
| Vídeo | **Corregido:** el `<video>` no tenía nombre accesible; ahora `aria-label` «Vídeo de <destino>» | CUMPLE |
| Alternativa 2D | `region` «Atlas en modo de lista (sin 3D)», 7 `heading` de región, 50 botones de destino, 50 «Ver vídeo» | CUMPLE |
| Orden de lectura (Tab ×38) | Salto → cabecera → etiquetas del globo → migas → destinos → tarjeta de selección → pestañas → interruptores → cerrar → interruptores de la hoja → vuelta al salto | CUMPLE |
| Narrator con voz (anuncios efectivos) | No ejecutado | **PENDIENTE DE VALIDACIÓN** |

La lista de comprobación manual de 7 pasos para la sesión con Narrador está en
`MATRIZ_ACCESIBILIDAD_ATLAS_DE_LUZ.md` §6.3.

**Estado: árbol AX y teclado COMPLETADO TÉCNICAMENTE; prueba con voz PENDIENTE DE VALIDACIÓN.**

---

## 6. Zoom del navegador al 200 %

**Emulación:** el zoom de página refluye el layout; se emuló el resultado exacto (viewport CSS =
físico/2 con `deviceScaleFactor 2`): escritorio 1920×1080 → 960×540; 1366×768 → 683×384; móvil
390×844 → 195×422. Script `zoom-200.mjs`, datos `datos/zoom-200.json`.

**Fallos encontrados en la primera pasada y corregidos (solo CSS de `/seccion3` y de la shell de Atlas):**

1. Con la ventana baja (683×384) el título grande y el relleno dejaban el atlas con 184 px de alto y
   el panel se cortaba por abajo sin scroll. → `seccion3.scss`: con `max-height: 520px` la sección no
   recorta, compacta cabecera y da al atlas `min-height: max(22rem, 68vh)` (36 rem si además el ancho
   ≤ 300 px); la página gana scroll vertical.
2. A 683 px de ancho el panel y las migas se solapaban y el panel no cabía. → `styles.scss`: con
   641–1024 px y `max-height: 520px` la barra y la hoja pasan abajo, como en móvil.
3. A 195 px CSS las 4 pestañas no cabían (Capas quedaba cortada) y la hoja tapaba la barra. →
   barra en dos filas, hoja sobre la barra, nombres/coordenadas con wrap.
4. La tarjeta «Destino seleccionado» quedaba recortada por `.atlas-ui` (incluso a 960×540) y la lista
   de destinos empujaba el resto. → pila superior `.atlas-headstack` con scroll interno propio y
   `max-height` que descuenta la barra inferior; `.navdest-list` con `max-height` y scroll propio.

**Resultado medido:**

| Caso (CSS) | Desborde horizontal | Controles inalcanzables en `/seccion3` | Solapes en reposo | Textos | Navegación | Panel / hoja | Estado |
|---|---|---|---|---|---|---|---|
| 960×540 (T1) | No | 0 | 0 | Legibles; mínimo 9,28 px CSS (puntos «01/02/03» de la shell y rótulos de barra; a 200 % se ven al doble) | Lugares → «Sídney» → país → portal → vídeo funciona; diálogo ocupa el viewport y sus 4 controles caben | Panel dentro de pantalla (`top 153`, `bottom 515`) | CUMPLE |
| 683×384 (T2) | No | 0 (6 controles exigen scroll vertical de página; docH 516) | 0 en reposo; con la hoja abierta tapa el panel de fondo (patrón de hoja; su X siempre visible) | Mínimo 8,64 px CSS (shell) | Ídem, funciona | Hoja dentro del documento y con scroll interno; cierre visible | CUMPLE |
| 195×422 (T3) | No | 0 en `/seccion3`; **3 `.page-dots` de la shell global** sobresalen (P-12) | 0 en reposo; ídem con la hoja | Mínimo 8,8 px CSS (rótulos de la barra; a 200 % = legibles) | Ídem, funciona | Hoja 40vh con scroll interno; barra en 2 filas | CUMPLE con observación de shell |

**Estado: COMPLETADO TÉCNICAMENTE** (con la observación de shell fuera de alcance).

---

## 7. Multimedia y audio

- **50 IDs y 50 asociaciones:** sin cambios; no se tocó el manifiesto ni los archivos.
  `verificar-videos.mjs`: 50 destinos · 50 manifiesto · 50 únicos · 150 archivos comprobados ·
  «ASOCIACIÓN COMPLETA Y ARCHIVOS PRESENTES». Los 7 derivados inmersivos con pista AAC de su original
  siguen documentados en `PROCEDENCIA.md`.
- **Derechos:** ningún dato nuevo de autor, fuente ni licencia. Los 50 siguen **PENDIENTE DE
  AUTORIZACIÓN**. No se inventó nada.
- **Carpeta «todos los audios ordenados»:** **existe en Descargas**, no en el repositorio.
  Inventario de solo lectura (`datos/audios-descargas-inventario.txt`):

| Dato | Valor |
|---|---|
| Ruta | `C:\Users\Magnaurys J\Downloads\todos los audios ordenados\todos los audios ordenados\` |
| Archivos de audio | **48** (40 wav, 3 mp3, 2 flac, 2 m4a, 1 aiff) en 34 carpetas (con `.gitkeep`) |
| Grupos | `A_Naturaleza` (aves, bosques, cascadas, desierto, hielo, lluvia, noche, océano, playas, viento), `B_Urbano` (calles, tráfico, mercados, plazas, noche, estaciones…), `C_Ambientes_especiales` (amanecer, atardecer, hora azul, madrugada, noche, transición), `D_Capas_complementarias` (agua, aves lejanas, brisa, hojas, insectos, olas, viento) |
| Tamaño | ≈ 909 MB; además `todos los audios ordenados.zip` (786 MB) en la carpeta padre |
| Copia en el proyecto | Ninguna (`public` tiene 0 archivos de audio); no se copió nada |
| Correspondencia destino ↔ audio | **No existe** un criterio verificable (los nombres describen ambientes, no destinos) |
| Licencia por archivo | No consta (algunos nombres indican banco/autor, p. ej. `mixkit-…`, `146993__felixblume__…`); sin licencia escrita |

  **Decisión:** conforme al encargo, no se inicia la integración sin archivos en el proyecto y sin un
  criterio verificable de correspondencia. **Estado: BLOQUEADO POR TERCEROS** (falta la tabla de
  correspondencia y las licencias).

---

## 8. Auditoría final y regresión

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Build de producción | Exit 0; solo los 3 avisos preexistentes (bundle inicial 520,08 kB > 500 kB; `atlas-globe` SCSS 7,76 kB > 4 kB; `suncalc` no ESM). Sin errores ni avisos nuevos | `npx ng build` → `datos/build-final.log` |
| Pruebas unitarias/integración | **214/214 en 28 archivos** (antes 211; +3 de la franja/hoja); exit 0 | `npx ng test --watch=false` → `datos/test-final.log` |
| Regresión completa en vivo | 6 resoluciones con encuadre 96 %; tablet/móvil/teclado/reduced-motion/fallback/navegación; **0 errores de consola** | `datos/verificacion-final.json`, `datos/run-verificacion.log` |
| Hoja inferior | Ver §1 | `datos/hoja-inferior.json` |
| Estabilidad T3 | Ver §2 | `datos/estabilidad-T3.json` |
| Reevaluación en caliente | Ver §3 | `datos/calidad-caliente.json` |
| Visibilidad real | Ver §4 | `datos/visibilidad-real.json` |
| Accesibilidad (árbol AX + teclado) | Ver §5 | `datos/accesibilidad-ax.json` |
| Zoom 200 % | Ver §6 | `datos/zoom-200.json` |
| Multimedia | 50 asociaciones y 150 archivos intactos | `MATRIZ_MULTIMEDIA_Y_DERECHOS_ATLAS_DE_LUZ.md` |
| `/seccion1` y `/seccion2` | No modificadas por esta misión: siguen con el mismo `git diff` preexistente del usuario (MD5 `seccion1.ts` `12adba2213abcb57030e8e6135ef5650`, `seccion2.ts` `e2e0a189ad6477dfc46483fdec73ef7d`); sin cambios nuevos en rutas, plantillas ni estilos | `git diff --stat` |
| 17 archivos modificados preexistentes | Siguen siendo 17 `M`; ninguno descartado ni borrado. Los dos compartidos que se tocaron (`styles.scss`, `seccion3.scss`) ya estaban modificados por el usuario | `git status --short` |
| `git status --short` | 17 `M` + 113 `??` (112 previos + este documento); sin staging. Rama `main`, HEAD `9c21ceb`. Clasificación en §8.1 | `git status --short` |
| Commit / push / despliegue | **Ninguno** | — |
| Archivos del usuario | Ninguno borrado; no se añadieron dependencias | — |
| Documentos | 10 documentos actualizados + este documento de cierre | Raíz del proyecto |

### 8.1 Clasificación de los archivos sin seguimiento (`git status --short`)

113 entradas sin seguimiento; con `git status --short --untracked-files=all` son **1779 archivos**. No se
eliminó ni se añadió nada al staging.

| Categoría | Entradas (`--short`) | Archivos (`-uall`) | Contenido |
|---|---|---|---|
| Documentación (`.md` en la raíz) | **65** | 65 | 64 informes, auditorías, matrices y propuestas de las fases 1–4B y de esta misión + `CIERRE_PENDIENTES_FINAL_ATLAS_DE_LUZ.md` |
| Evidencia | **43 carpetas + 1 png** | 1213 | `evidencia-final-atlas/` (scripts, datos JSON, capturas, `run-*.log`), `evidencia-consolidacion-atlas/`, las demás `evidencia-*` de fases anteriores y `evidencia-atlas-visual.png` |
| Código de la aplicación | **3** | 69 (44 fuente + 25 spec) | `src/app/pages/seccion3/atlas/` (código del motor Atlas, 25 de ellos `.spec.ts`), `src/app/pages/seccion3/seccion3.spec.ts`, `src/app/shared/visibility/` (`visibility.service.ts` + spec) |
| Medios | **1** | 432 | `public/media/atlas/` (`videos/` con los 3 archivos de cada uno de los 50 destinos —150 en total: original, preview e inmersivo—, `geo/` y `texturas/`; 0 archivos de audio) |
| **Total** | **113** | **1779** | — |

Los **17 `M`** son preexistentes del usuario (`angular.json`, `package.json`, `package-lock.json`,
`app-module.ts`, `app-routing.module.ts`, `app.ts`, `navbar.html`, `navbar.ts`, `swarm-intro.ts`,
`seccion1.ts`, `seccion2.ts`, `seccion3.html`, `seccion3.scss`, `seccion3.ts`, `swarm.service.spec.ts`,
`swarm.service.ts`, `styles.scss`). De ellos, esta misión solo modificó los dos compartidos
(`seccion3.scss` y `styles.scss`) que ya estaban modificados; los otros 15 quedaron intactos.
`/seccion1` y `/seccion2` conservan su diff preexistente (MD5 de `seccion1.ts`
`12adba2213abcb57030e8e6135ef5650` y de `seccion2.ts` `e2e0a189ad6477dfc46483fdec73ef7d`, iguales a
los del inicio del trabajo de Atlas).

MD5 finales del código tocado:

| Archivo | MD5 |
|---|---|
| `src/app/pages/seccion3/atlas/atlas-globe.ts` | `3f74cf584d9b26624c49a6ccd74dbd95` |
| `src/app/pages/seccion3/atlas/engine/planet-controls.ts` | `0061696c6a90434542da2763a4b3120d` |
| `src/app/pages/seccion3/atlas/engine/globe-engine.ts` | `2b9145e9407a06b29b839f3c00b378bb` |
| `src/app/pages/seccion3/atlas/bridge/atlas-bridge.service.ts` | `f12c690d85cd955406c677520778a558` |
| `src/app/pages/seccion3/atlas/bridge/atlas-events.ts` | `71b71c575f0ce78125d58a66daf00e5b` |
| `src/app/pages/seccion3/atlas/engine/planet-controls.spec.ts` | `4b299825f4e8e682a72199cb6dbb567d` |
| `src/app/pages/seccion3/atlas/atlas-globe.spec.ts` | `eebd2937c05f476ac46f2cb2a54a312e` (sin cambios) |
| `src/app/pages/seccion3/seccion3.scss` | `aed3f969738cfe5c8159622e5b22575a` |
| `src/styles.scss` | `e8e9fb46ffa85a70d80dc8dbe16aada2` |

---

## 9. Matriz de estados del cierre

Categorías del veredicto:

- **A. Completado técnicamente** — el código y la configuración están hechos.
- **B. Validado mediante pruebas** — hay una prueba ejecutada que lo demuestra.
- **C. Pendiente de validación manual** — requiere una sesión humana que no se ejecutó.
- **D. Bloqueado por terceros** — depende de datos o autorizaciones externas.
- **E. No ejecutado** — estaba en el plan y no se hizo.

La matriz de 4 estados de la misión anterior equivale a: COMPLETADO TÉCNICAMENTE = A + B;
PENDIENTE DE VALIDACIÓN = C; BLOQUEADO POR TERCEROS = D; NO EJECUTADO = E.

| # | Pendiente | Evidencia | Categoría |
|---|---|---|---|
| 1 | Hoja inferior de tablet vertical sin tapar el disco: reencuadre, desplazamiento suave, restauración exacta, abierto/plegado/arrastre/orientación | `datos/hoja-inferior.json`, `capturas/hoja-*.png`, `planet-controls.spec.ts` | **A + B** (validado en vivo y con tests) |
| 2 | Estabilidad T3 60 min con frame time, p50/p95/p99, heap, geometrías, texturas, programas, render targets, errores de consola y WebGL | `datos/estabilidad-T3.json`, `run-estabilidad-T3.log`: 61 min 0,9 s, 122 muestras, 0 errores | **A + B** (APROBADO) |
| 3 | Reevaluación de calidad en caliente: resolución, orientación, resize, capacidad gráfica, T0–T3; sin reconstrucciones innecesarias; conserva cámara/país/destino/selección | `datos/calidad-caliente.json` | **A + B** (APROBADO) |
| 4 | `visibilitychange` real: ocultar, mantener oculta, mostrar, suspender, reanudar, sin loops duplicados, previews y animaciones | `datos/visibilidad-real.json` (eventos reales de pestaña) | **A + B** (APROBADO) |
| 5a | Lector de pantalla: árbol de accesibilidad real, roles, nombres, estados, orden de lectura y correcciones | `datos/accesibilidad-ax.json` (árbol AX de Chromium + Tab ×38) | **A + B** (solo árbol AX y teclado) |
| 5b | Lector de pantalla: sesión real con Narrador (voz) | Narrador instalado en Windows 11; no tiene modo headless ni voz capturable | **C** (pendiente de validación manual; no ejecutado; lista en `MATRIZ_ACCESIBILIDAD` §6.3) |
| 6 | Zoom 200 % escritorio y móvil: sin contenido inaccesible, controles visibles, textos legibles, sin solapes críticos, navegación y paneles utilizables | `datos/zoom-200.json`, `capturas/zoom-*` | **A + B** (APROBADO; observación de shell fuera de alcance) |
| 7a | Multimedia: 50 IDs y 50 asociaciones conservados, 150/150 archivos | `datos/verificar-videos-cierre.log`, `MATRIZ_MULTIMEDIA_Y_DERECHOS_ATLAS_DE_LUZ.md` | **A + B** (solo técnico) |
| 7b | Derechos de autor, fuente y licencia de los 50 vídeos | Sin evidencia en el repositorio ni de terceros | **D** (bloqueado por terceros) |
| 7c | Audio de «todos los audios ordenados»: inventario localizado en Descargas (48 archivos) | `datos/audios-descargas-inventario.txt` | Inventario **A + B** · Integración **D** (sin correspondencia verificable ni licencia) |
| 8 | Auditoría final: regresión, `/seccion1` y `/seccion2`, 50 asociaciones, 17 preexistentes, `git diff`/`git status`, build, tests, documentos y evidencia | §8 de este documento | **A + B** |
| 9 | Prueba con `--disable-webgl` desde el arranque (P-04) | No se ejecutó (el fallback se probó desactivando WebGL en caliente) | **E** (no ejecutado) |

## 10. Veredicto final

- **A. Completado técnicamente:** hoja inferior, reevaluación en caliente, visibilidad real, nombres
  accesibles, zoom 200 %, auditoría y documentos.
- **B. Validado mediante pruebas:** hoja (solape 0 %, restauración exacta, 3 tests), T3 61 min
  (122 muestras, 0 errores), K-7 en vivo (T0→T1→T2→T3→T1 y núcleos 2↔8), `visibilitychange` con dos
  pestañas reales, árbol AX y Tab ×38, zoom en 960×540 / 683×384 / 195×422, 214/214 tests, build y
  regresión completa, 50 asociaciones y 150 archivos.
- **C. Pendiente de validación manual:** sesión de voz con Narrador (5–10 min, lista en
  `MATRIZ_ACCESIBILIDAD_ATLAS_DE_LUZ.md` §6.3). **No validado con voz**; no hay lector de pantalla
  hablado probado.
- **D. Bloqueado por terceros (impide publicar):** derechos de autor, fuente y licencia de los 50
  vídeos; correspondencia y licencias de los 48 audios de Descargas; licencia de la cartografía y de
  las texturas; confirmación de autoría visual. **No hay autorización de publicación de vídeos.**
- **E. No ejecutado:** sesión hablada con lector de pantalla; prueba con `--disable-webgl` desde el
  arranque (P-04).
- **Veredicto:** **COMPLETADO TÉCNICAMENTE Y VALIDADO MEDIANTE PRUEBAS, CON VALIDACIÓN MANUAL
  PENDIENTE (NARRADOR) Y BLOQUEADO POR TERCEROS — NO APTO PARA PUBLICACIÓN HASTA RESOLVER
  DERECHOS.** El techo no es técnico: es la autorización de los recursos y la oída real con lector de
  pantalla.
