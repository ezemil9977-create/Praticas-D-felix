# INFORME DE CORRECCIÓN — ETIQUETAS Y ZOOM GEOGRÁFICO (Atlas de Luz)

**Misión correctiva** sobre `/seccion3`, posterior al cierre del menú
«Visualización geográfica». Trabajos únicamente en el motor de etiquetas y
zoom de `/seccion3`. Sin commits, sin push, sin despliegue. Al finalizar se
detiene la corrección; no se inicia otra fase.

**Estado de verificación:** los tres problemas (A: nombres que no aparecen
sin seleccionar; B: etiquetas superpuestas; C: zoom insuficiente) se han
comprobado en Chrome real (headless con SwiftShader, CDP), además de la
suite automatizada. Los datos de rendimiento proceden de esa misma máquina
con renderizado por software: no se afirma ninguna mejora en GPU real.

- VERIFICADO = observado en Chrome real o en tests ejecutados.
- INFORMADO = consta por documentos/tests previos, no reobservado aquí.
- NO VERIFICADO / LIMITACIÓN ACEPTADA = se declara expresamente.

---

## 1. Causas reales de los tres problemas

### Problema A — Nombres que no aparecían sin seleccionar

Cuatro causas concurrentes, todas en el motor de `/seccion3`:

1. **A1 · Clave de actualización sin dirección.** La clave que decidía si
   recalcular las etiquetas solo incluía la distancia redondeada a la
   cámara. Al girar el globo sin cambiar la distancia, las etiquetas
   quedaban congeladas: los nombres nuevos no aparecían al girar.
2. **A2 · Techo de distancia por rango.** `labelMaxDistance` daba 3.4 (la
   distancia inicial de cámara es 3.1) a los rangos 3–5 y valores menores a
   rangos superiores, de modo que países medianos y pequeños quedaban
   fuera de la vista inicial aunque estuvieran frente a la cámara.
3. **A3 · Selección forzada.** El motor añadía siempre la etiqueta del país
   seleccionado (`chosen.push(sel)`) saltándose la cara visible, la
   distancia legible y el solape. Era la única vía por la que algunos
   nombres aparecían: al seleccionarlos.
4. **A4 · Cuota llenada desde el limbo al acercar.** Con la cámara cerca
   mandaba el rango (tamaño del país); los países grandes junto al limbo
   llenaban la cuota y un territorio pequeño centrado —República
   Dominicana— quedaba fuera.

A2 y el sistema de sprites continuaban en T3 con el conjunto ligero (50m)
solo para nombres; la corrección mantiene ese diseño y elimina las cuatro
causas en los cuatro perfiles por igual (VERIFICADO en T0–T3 y móvil, §7–8).

### Problema B — Etiquetas superpuestas

1. **B1 · Sprites 3D sin tamaño en píxeles.** Las etiquetas eran sprites en
   el espacio 3D: al acercar crecían hasta hacerse enormes e ilegibles, y
   su desplazamiento en pantalla no se controlaba en píxeles.
2. **B2 · Separación por distancia 3D, no por cajas en pantalla.** El reparto
   anterior no comparaba las cajas proyectadas; dos nombres podían dibujarse
   uno encima del otro, en especial el seleccionado, que además entraba
   forzado (A3).
3. **B3 · Sin límite de desplazamiento efectivo.** El ajuste de la etiqueta
   al borde y los desplazamientos de reparto podían alejarla cientos de
   píxeles de su territorio sin que ninguna regla lo impidiera (observado
   en Chrome real: la etiqueta de República Dominicana quedó 209–267 px
   por debajo de su ancla, con el ancla incluso fuera de la pantalla).

### Problema C — Zoom insuficiente

1. **C1 · Distancia mínima 1.55.** Con el halo atmosférico en 1.045 y las
   nubes en 1.012, la cámara no podía acercarse lo bastante para leer
   territorios pequeños e islas.
2. **C2 · Plano cercano 0.1.** Con distancias próximas a la superficie, el
   valor anterior favorecía el clipping; se redujo a 0.02.
3. **C3 · Sprites que explotaban al acercar.** Al acercar a 1.18, los
   sprites 3D se hacían gigantes (evidencia ANTES, §11). Las etiquetas DOM
   mantienen tamaño constante en pantalla a cualquier zoom.

**Defecto adicional encontrado y corregido en esta misión (selección):**
el clic hacía raycast contra la malla de la esfera. Una auditoría en
Chrome real midió `hits=0` contra la malla en la etiqueta de España con el
rayo pasando por el centro visible del globo. Se sustituyó por la
intersección analítica rayo–esfera unitaria (el globo visible es una
esfera de radio 1), manteniendo el resto del cálculo. Tras el cambio, la
selección funciona de forma fiable (VERIFICADO, §5).

---

## 2. Archivos modificados

Todos dentro de `/seccion3` (`src/app/pages/seccion3/atlas/`), salvo los
dos diagnósticos de solo lectura del puente/componente, también en
`/seccion3`:

| Archivo | Cambio |
|---|---|
| `engine/geo-labels.ts` | Nueva selección por cajas en pantalla (`selectVisibleLabels` → `LabelPlacement[]`): cara visible, distancia legible por rango, reparto con desplazamientos acotados (máx. 96×68 px desde el ancla), ancla obligatoriamente dentro de la pantalla, estabilidad anti-parpadeo (`previousIds`, facing pegajoso ≥0.20 frente a ≥0.30 nueva), selección solo como prioridad temporal, `centerBoost` al acercar (prioridad al centro sobre el rango). `labelMaxDistance`: rangos 0–5 → 4.4; 6 → 3.2; 7+ → 2.4. |
| `engine/geo-label-dom.ts` (nuevo) | `GeoLabelDomHost`: spans reutilizables con estilo en línea (el encapsulado de Angular no aplica a nodos creados por JS), tamaño constante en pantalla, `pointer-events:none`. |
| `engine/geo-label-sprites.ts` | **Eliminado** (sin uso; import retirado del motor). |
| `engine/globe-engine.ts` | Clave de etiquetas con dirección de cámara cuantizada + `selectedId`; diagnósticos `labelDiagnostics()` y `pickDiagnostic()`; cámara `near 0.02`; selección por intersección rayo–esfera analítica; retirada de la selección forzada de etiquetas. |
| `engine/planet-controls.ts` | `MIN_DISTANCE` 1.55 → 1.18 (mayor que halo 1.045 y nubes 1.012); constantes exportadas `PLANET_MIN_DISTANCE` / `PLANET_MAX_DISTANCE`. |
| `engine/planet-controls.spec.ts` | Adaptado a 1.18 + pruebas de no atravesar superficie/nubes/halo y de alejarse tras acercar. |
| `engine/geo-labels.spec.ts` | Reescrito a la nueva API: candidatas (RD rango 5 visible desde la vista inicial), cara posterior, microterritorio por zoom, solape con desplazamiento acotado, selección sin tapar, estabilidad en el limbo, borde de pantalla, centrado-pequeño gana al limbo. |
| `bridge/atlas-bridge.service.ts` | Solo lectura: `pickDiagnostic()` y `labelDiagnostics()` reenviados al motor. |
| `atlas-globe.ts` | Solo lectura: `auditDiagnostics()`; clase `.atlas-label` (el estilo efectivo va en línea desde el host). Resto del menú sin cambios. |

Artefactos temporales de auditoría (scripts CDP y perfiles de Chrome)
retirados antes de cerrar (§12). Las capturas y logs quedan en
`evidencia-labels-zoom/`.

---

## 3. Solución implementada

**Etiquetas (Problemas A y B).**

- Las candidatas son todos los países; deciden la cara visible (facing),
  la distancia legible por rango y el hueco en pantalla. Ninguna
  candidata se descarta por una lista previa de «los N más grandes».
- La clave de actualización incluye la dirección de cámara cuantizada:
  al girar o al dibujar en la pantalla se recalcula; al hacer zoom por
  pasos se recalcula también (VERIFICADO, §4).
- Reparto por cajas proyectadas: cada etiqueta ocupa su caja estimada en
  píxeles CSS; si solapa con otra ya colocada, se prueban desplazamientos
  pequeños (escalera acotada a 96×68 px desde el ancla). Si el ancla
  geográfica cae fuera de la pantalla, la etiqueta se omite en vez de
  anclarse al borde: identificarse con el territorio manda sobre mostrar
  el nombre a cualquier precio.
- La selección es el grupo prioritario 0, pero sigue sujeta a cara
  visible, distancia y hueco: sube temporalmente y no tapa al resto.
  Al deseleccionar, el comportamiento vuelve a ser el normal
  (VERIFICADO, §5).
- Estabilidad: las etiquetas ya mostradas exigen facing ≥0.20 (las
  nuevas, ≥0.30), lo que evita el parpadeo en el limbo al mover el globo.
- Etiquetas DOM con tamaño constante en pantalla (12 px), proyección en
  cada actualización: legibles a cualquier zoom, sin sprites gigantes.

**Zoom (Problema C).**

- Distancia mínima 1.18 (> halo 1.045 > nubes 1.012 > superficie 1.0):
  la cámara no atraviesa ninguna capa.
- `near` de cámara 0.02: sin clipping al acercar.
- Rueda y gesto táctil (pellizco) comparten los mismos límites duros;
  al alejarse tras acercar, la cámara vuelve a la distancia inicial sin
  saltos (VERIFICADO en Chrome real: zoom in/out repetido, §5; y en
  tests de controles).

**Perfiles.** Los nombres permanecen habilitados en T0–T3. En T3 se carga
el conjunto 50m solo para nombres (sin dibujar fronteras), con cuota
reducida (8 países; T0 26, T1 20, T2 12). La reducción es de cantidad
simultánea, nunca de disponibilidad: un país visible en T3 aparece sin
seleccionarlo (VERIFICADO, §7).

---

## 4. Comportamiento de las etiquetas antes y después

| Aspecto | Antes | Después |
|---|---|---|
| Aparición al girar | Clave solo por distancia: al girar sin cambiar el zoom, las etiquetas quedaban congeladas | La clave incluye la dirección: al girar, los nombres entran y salen automáticamente |
| Vista inicial | Rangos 3–5 con techo 3.4; países medianos/pequeños fuera | Rangos 0–5 legibles desde 3.1 si hay hueco en pantalla |
| Selección | La etiqueta seleccionada entraba forzada, tapando a las demás | Prioridad temporal sujeta a cara/hueco; el resto sigue visible |
| Solapes | Sin reparto por cajas en pantalla | Cajas en píxeles CSS con desplazamientos ≤96×68 px; sin solapes entre cajas colocadas |
| Al acercar | Sprites 3D gigantes e ilegibles | Etiquetas DOM de tamaño constante; el territorio centrado gana la cuota |
| Estabilidad | Sin histéresis: parpadeos en el limbo | Facing pegajoso para las ya mostradas |

**VERIFICADO en Chrome real (después):** apertura sin seleccionar con
23 etiquetas y 0 fuera de la vista; giro guiado hasta América con
República Dominicana visible sin seleccionar junto a Haití, Puerto Rico,
Cuba, Bahamas, Islas Turcas y Caicos y Anguila; zoom profundo y
recuperación tras zoom in/out (`zoomOut`, 24 nombres). Capturas 40–43.

---

## 5. Pruebas con República Dominicana (caso obligatorio)

Secuencia ejecutada en Chrome real (CDP, ratón real):

1. Apertura de `/seccion3` sin seleccionar: 23 etiquetas, `fueraDeLaVista: 0`.
2. Giro guiado (arrastre a la derecha = hacia el oeste: `targetYaw -= dx·0.005`)
   hasta mostrar Cuba; zoom por rueda sobre el centro y pequeño arrastre al
   sureste del Caribe.
3. **Sin seleccionar:** «Rep. Dominicana» visible junto a Haití, Cuba,
   Puerto Rico, Bahamas, Jamaica, Panamá, Costa Rica, Aruba, Curazao
   (23 nombres; captura 40, log `audit-select4.log.json`).
4. **Selección:** clic en el territorio de RD (ancla de la etiqueta exacta;
   el ancla cae junto al borde con Haití, así que el clic se desplazó 16 px
   al este, dentro del territorio). Diagnóstico del motor:
   `lat 18.79, lng −70.46, found: «República Dominicana»`; panel del
   componente: `{nameEs: «República Dominicana», iso: «DOM»}` con botón
   «Quitar» en el DOM (`.geo-selected`: «República Dominicana DOMQuitar»).
5. **Con RD seleccionada:** los 23 nombres siguen visibles, incluidos
   Haití y el resto del Caribe; ninguna etiqueta tapa a otra (captura 41).
6. **«Quitar»:** clic real en el botón (tras abrir el menú «Visualización
   geográfica» y desplazar la página): `selectedCountry` vuelve a `null`
   y RD sigue visible sin seleccionar, con 23 nombres (captura 42).
7. **Zoom in/out repetido:** las etiquetas se recuperan (24 nombres;
   captura 43).

Otros territorios pequeños/islas observados en las mismas pasadas:
Haití, Puerto Rico, Cuba, Bahamas, Islas Turcas y Caicos, Anguila,
Antigua y Barbuda, Aruba, Curazao, Granada, Dominica, Barbados, San
Vicente y las Granadinas, Trinidad y Tobago, San Pedro y Miquelón.

**Datos:** RD en 50m/10m con `labelRank 5` y ancla (−70.654, 19.104)
dentro de su polígono en ambos conjuntos (INFORMADO, verificado por
ray-casting en la sesión previa).

---

## 6. Pruebas de superposición

- **Automatizadas** (`geo-labels.spec.ts`): dos candidatas cercanas no se
  solapan (la segunda se desplaza dentro del límite); el desplazamiento
  nunca supera 96×68 px; la seleccionada no tapa a la vecina (distancia
  entre centros > 20 px); el centro permanece dentro de la pantalla.
- **Chrome real (antes de esta última corrección):** se observó un
  desplazamiento real de 209–267 px en RD (B3), que motivó la regla
  «ancla fuera de la pantalla ⇒ se omite la etiqueta» y el límite también
  sobre el desplazamiento total tras el ajuste al borde.
- **Chrome real (después):** en la pasada de selección (§5) las 23
  etiquetas del Caribe conviven sin solapes visibles y ninguna quedó
  desplazada de forma inaceptable; el desplazamiento máximo observado en
  las pasadas finales fue 0 px para RD centrada.

---

## 7. Resultados en T0–T3

| Perfil | Nombres sin seleccionar | RD visible en zoom | Observación |
|---|---|---|---|
| T0 | Sí (23–26) | Sí | Inicial sin seleccionar, giro y zoom verificados |
| T1 | Sí | Sí | Misma secuencia |
| T2 | Sí | Sí | Misma secuencia |
| T3 | Sí | Sí (captura 29, 600 px) | Conjunto 50m solo para nombres; cuota 8 países |

En ningún perfil un país necesita ser seleccionado para aparecer; los
nombres no dependen del perfil gráfico. La diferencia entre perfiles es
la cantidad simultánea (cuotas 26/20/12/8), no la disponibilidad.

**LIMITACIÓN ACEPTADA (declarada):** no se garantiza que todos los países
sean visibles a la vez. Con cuotas finitas, los nombres de territorios en
el limbo o de rango bajo pueden esperar su turno cuando el disco está
lleno; aparecen al girar/acercar o cuando el territorio entra en el campo
y hay hueco. No se afirma visibilidad simultánea universal.

**Punto menor pendiente de diagnóstico:** a 600 px (T3) se midió
`overflowX: false` en una sesión y `true` en móvil (390 px). No se
determinó si es del cambio de perfil al cargar o preexistente; no afecta
a las etiquetas ni al zoom. Queda anotado como NO VERIFICADO.

---

## 8. Pruebas en escritorio y móvil

- **Escritorio (1280×1200):** secuencia completa de §5 verificada.
- **Móvil (390 px):** «Rep. Dominicana» visible sin seleccionar tras giro
  y zoom (captura 30, `overflowX: true`). El gesto táctil comparte los
  límites de distancia del control (1.18–4.4); el pellizco usa la misma
  vía que la rueda. La emulación móvil de CDP no sustituye a un dispositivo
  real: el tacto en hardware queda **NO VERIFICADO**.

---

## 9. Rendimiento antes y después

Misma máquina, Chrome headless con SwiftShader (renderizado por
software), 3 s de medición. **No se afirma mejora alguna en GPU real.**

| Métrica | Antes | Después |
|---|---|---|
| FPS | 39 | 41 |
| Frame medio | 25.97 ms | 24.61 ms |
| p95 | 16.8 ms | 16.7 ms |
| Memoria JS | 26.7 MB | 27.7 MB |
| Etiquetas candidatas | — | 220 |
| Etiquetas renderizadas | — | 23 (vista inicial/RD) |
| Coste de actualización | — | 0.5–4.7 ms por actualización (diagnóstico del motor) |

La diferencia de FPS/memoria está dentro del ruido de SwiftShader y no se
presenta como mejora. El coste nuevo medible es la actualización de
etiquetas: 0.5–4.7 ms puntuales con 220 candidatas, sin errores de
consola en ninguna sesión de auditoría. No se eliminó ningún límite sin
evaluar su coste: las cuotas por perfil se mantienen.

---

## 10. Limitaciones pendientes

1. **Cantidad simultánea finita por perfil** (26/20/12/8). No todos los
   países pueden mostrarse a la vez; se priorizan centro del disco,
   rango y estabilidad. Declarado en §7.
2. **Etiquetas omitidas en el borde:** si el ancla de un territorio cae
   fuera de la pantalla, su nombre se omite hasta que el ancla entre. Es
   deliberado (relación etiqueta–territorio), pero un territorio puede
   ser visible en parte sin nombre momentáneamente.
3. **`overflowX: false` a 600 px (T3):** causa no determinada; sin efecto
   observado en etiquetas/zoom. NO VERIFICADO.
4. **Tacto móvil en hardware real:** NO VERIFICADO (solo emulación CDP).
5. **Rendimiento en GPU real:** NO VERIFICADO; las cifras son de
   SwiftShader.
6. **Los diagnósticos `labelDiagnostics()`/`pickDiagnostic()`** quedan
   expuestos en el motor (solo lectura) para auditorías futuras; son
   internos y sin coste apreciable medido.

---

## 11. Evidencias de Chrome real

Carpeta `evidencia-labels-zoom/`:

- `00-antes-zoom-maximo.png` — ANTES: sprite gigante e ilegible
  («Rep. Dem. del Congo») al acercar al máximo.
- `01-despues-inicial.png` — DESPUÉS: vista inicial sin seleccionar.
- `08-rd-inicial.png`, `09-rd-giro-america.png` — RD al girar.
- `24-rd-zoom-sin-seleccionar.png` — RD con zoom, sin seleccionar.
- `29-T3.png` — Perfil T3 (600 px) con «Rep. Dominicana».
- `30-movil.png` — Móvil 390 px con «Rep. Dominicana».
- `40-rd-zoom-sin-seleccionar.png` — RD sin seleccionar, 23 nombres.
- `41-rd-seleccionada.png` — RD seleccionada; Haití y el resto visibles.
- `42-rd-tras-quitar.png` — Tras «Quitar»: selección nula, RD visible.
- `43-zoom-out.png` — Tras zoom in/out repetido: etiquetas recuperadas.
- Logs JSON: `audit-antes/des pues/rd/final/select*.log.json`,
  `audit-pick.log.json`, `audit-select4.log.json` (diagnóstico del motor:
  `found: República Dominicana`, panel DOM con «Quitar»).

Tests: **154/154 en verde, 21 archivos** (`npx ng test --watch=false`).
Builds: desarrollo y producción OK (EXIT:0) en las pasadas finales.
Avisos conocidos sin relación: presupuesto CSS del componente y `suncalc`
CommonJS.

---

## 12. Estado de Git y archivos protegidos

- Rama `main`, HEAD `9c21ceb50ebaefbff8eb094455b2c73e1883a26a` (sin cambios:
  no se han hecho commits, push, merges ni despliegues).
- `git status --porcelain`: **22 entradas** (13 modificados previos +
  9 rutas nuevas: este informe, `evidencia-atlas-visual.png`,
  `evidencia-geo-menu/`, `evidencia-labels-zoom/`, `public/media/atlas/`,
  `src/app/pages/seccion3/atlas/`, `seccion3.spec.ts`,
  `src/app/shared/visibility/` y el informe previo sin cerrar). La línea
  base al comenzar la misión era de 20 entradas; las diferencias son
  `evidencia-labels-zoom/` y este informe.
  Los artefactos temporales (`.audit-labels-profile*/`, `audit-labels-*.mjs`)
  se retiraron antes de cerrar.
- `/seccion1` y `/seccion2`: **sin tocar en esta misión.** Sus únicos
  cambios en `git status` (`seccion1.ts`, `seccion2.ts`) son previos a la
  corrección (constaban ya en la línea base registrada antes de tocar
  código; `git diff --stat` los muestra como trabajo anterior de otras
  misiones). Hashes MD5 combinados actuales de sus carpetas (4 archivos
  cada una): seccion1 `25eaf91754f7959dfe76b9ceb1901465`,
  seccion2 `1310e028774b4fe45b3150001cb6829e`. **Advertencia:** los hashes
  de referencia de la línea base (`12adba…` / `e2e0a1…`) se calcularon
  sobre los archivos principales, no sobre la carpeta completa; la
  comparación directa no es válida y se deja constancia para no dar una
  falsa equivalencia.
- XLSX oficial: **no localizado en el árbol auditado** (sin ruta
  `public/inventario/` ni ningún `.xlsx` fuera de `node_modules`/`dist` en
  el momento de cerrar). No se modificó ningún XLSX. El hash de referencia
  de la línea base era `e9285de8dc6a99c273f944b9833925fb`; al no estar el
  archivo presente, no puede confirmarse ni negarse su integridad:
  **NO VERIFICADO**, y se declara aquí en lugar de afirmar una protección
  que no se ha podido comprobar.
- No se modificaron: catálogo de 50 destinos, manifiesto audiovisual/clips,
  sistema de audio/vídeo, arquitectura general ni dependencias
  (sin instalaciones; £0 recurrente, solo código abierto ya presente).

---

**Fin de la corrección.** Se detiene y se espera la revisión del
propietario. No se inicia otra fase.
