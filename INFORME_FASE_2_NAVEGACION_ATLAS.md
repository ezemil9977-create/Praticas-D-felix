# ATLAS DE LUZ — INFORME FASE 2: NAVEGACIÓN GEOGRÁFICA JERÁRQUICA

**Alcance**: solo `/seccion3` (Atlas). Sin commits, sin push, sin despliegues.
**Estado técnico**: pruebas superadas (abajo). **Aprobación visual**: pendiente del propietario.

## 1. Objetivo cumplido

Navegación **MUNDO → PAÍS → DESTINOS TURÍSTICOS → EXPERIENCIA INMERSIVA**:

- **Vista mundial**: globo completo con nombres de países (29 etiquetas visibles en la prueba), fronteras y controles geográficos existentes (nubes, líneas, cuadrícula, presets), iluminación/atmósfera/nubes conservadas. **Sin círculos, marcadores ni ventanas turísticas** (0 elementos, verificado por DOM). Los 50 destinos siguen en el catálogo; simplemente no se pintan en mundo.
- **Selección de país**: **doble clic sobre el territorio** (geometría real `pointInCountry`, no solo la etiqueta). El motor identifica el país real (diagnóstico con lat/lng), lo resalta (borde seleccionado existente), guarda la cámara del mundo y ejecuta el acercamiento cinematográfico con `focusOn` (mismo bucle único, camino corto, sin atravesar el planeta). Durante la animación (`navAnimating`, 1400 ms) se ignora todo clic: no hay selección accidental de otro país.
- **Vista del país**: la misma esfera 3D (no mapa plano), centrada en el territorio a una distancia calculada desde su geometría real (`countryZoomDistance`, 1,45–2,8 según tamaño), rotación/exploración libres y controles geográficos independientes.
- **Destinos**: solo dentro de un país y **solo los de ese país**, con las **coordenadas oficiales del catálogo** (`destinosByPais`, campo `pais`). Selección sin abrir vídeo con marcador DOM + tarjeta de Fase 1 reutilizadas; el destino seleccionado se diferencia (borde naranja, marcador, ventana prioritaria, etiqueta de país priorizada).
- **Regreso**: Destino → País (se guarda la cámara del país al enfocar) y País → Mundo con restauración de la cámara guardada (`controls.restore`), sin reiniciar el globo ni crear estado nuevo innecesario. Migas «Mundo › País › Destino» y botón «← Volver al mundo».

## 2. Arquitectura implementada

Un solo renderer, un solo bucle (`tick` del motor), sin motores paralelos ni decodificadores nuevos (máx. 2 ventanas en T0–T2, 1 en T3, como ya existía).

| Pieza | Rol |
|---|---|
| `core/nav-level.ts` (nuevo) | Lógica pura: tipo `NavLevel`, cotas de distancia, radio angular desde la geometría real, centroide de respaldo por catálogo para países sin pieza en 50 m (Maldivas). |
| `engine/globe-engine.ts` | Nivel jerárquico en el motor único: `navLevel/navCountry`, cámaras guardadas del mundo y del país (separadas de la del inmersivo), doble clic en `handlePick` (<450 ms, <48 px, mismo país), bloqueo durante la animación, filtrado de ventanas **solo del país actual** y liberación total en mundo, `enterCountry`/`exitToWorld`/`navDiagnostics`. |
| `bridge/atlas-bridge.service.ts` + `atlas-events.ts` | Frontera Angular↔motor existente, ampliada con `enterCountry`, `exitToWorld`, `navDiagnostics` y eventos `nav-country-entered`/`nav-world-entered`. |
| `data/catalogo.ts` | Añadido `destinosByPais(pais)`: fuente de verdad del nivel país (filtro exacto por `pais`, sin tocar el catálogo oficial). |
| `atlas-globe.ts` (shell) | Señales espejo `navLevel/navCountry`, migas Mundo › País (› Destino), panel de destinos del país (lista + coords + «Ver vídeo» solo si hay medio), botón volver, handlers de eventos `nav-*`. Reutiliza búsqueda, tarjeta y deck de Fase 1. |
| `src/styles.scss` | Estilos `.navcrumb`/`.navdest` (fuera del presupuesto del componente), áreas táctiles ≥44 px, foco visible naranja. |

Movimiento reducido respetado: si la preferencia está activa, el motor no anima el acercamiento (distancia 0) y `PlanetControls` ya desactivaba la inercia.

## 3. Archivos modificados / creados

**Modificados** (solo `seccion3` y estilos globales de la shell):
- `src/app/pages/seccion3/atlas/atlas-globe.ts`
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts`
- `src/app/pages/seccion3/atlas/bridge/atlas-bridge.service.ts`
- `src/app/pages/seccion3/atlas/bridge/atlas-events.ts`
- `src/app/pages/seccion3/atlas/data/catalogo.ts`
- `src/styles.scss`

**Creados**:
- `src/app/pages/seccion3/atlas/core/nav-level.ts`
- `src/app/pages/seccion3/atlas/core/nav-level.spec.ts`
- `evidencia-fase-2-navegacion/prueba-fase2.mjs`, `resultado-fase2.json`, `README.md`, `capturas/` (12)
- Este informe.

**No tocados** (hashes SHA-256 verificados tras el trabajo):
- `src/app/pages/seccion1/seccion1.ts` → `34d7b10e…`
- `src/app/pages/seccion2/seccion2.ts` → `8c065f1b…`
- `src/app/pages/seccion3/atlas/data/destinos.data.ts` (catálogo oficial de 50) → `4cd9b0de…`

Vídeos, audios, portal mágico y Ambient Light v2: sin cambios. Sin commits ni push.

## 4. Pruebas ejecutadas y resultados

| # | Prueba obligatoria | Resultado |
|---|---|---|
| — | Suite unitaria `npx ng test --watch=false` | **206/206 tests, 28 ficheros** (incluye `nav-level.spec.ts`: encuadre grande>pequeño, cotas 1,45–2,8, centroide, respaldo Maldivas). Un test de aviso WebGL fue flaky en una corrida completa y verde al repetir aislado y en suite completa. |
| — | Builds `ng build` (dev) y `--configuration production` | **Exit 0** ambos; solo avisos preexistentes (presupuesto inicial/componente, `suncalc` CommonJS). |
| 1 | Mundo sin marcadores | ✅ 0 ventanas, 0 marcador visible, 29 etiquetas, hint «Doble clic en un país para entrar». |
| 2 | Doble clic por territorio | ✅ pointer doble sobre geometría real → Rep. Dem. del Congo (lat −1,22°, lng 22,66°, `pointInCountry`); diagnósticos shell y motor coinciden en `country`. |
| 3 | Acercamiento y regreso | ✅ Brasil vía búsqueda y regreso a Mundo sin ventanas/marcador; cámara del mundo restaurada. |
| 4 | Destinos exclusivos del país | ✅ Australia: solo Sídney/Gran Barrera/Uluru (3); Francia: solo París (1); RDC: 0 con mensaje honesto. Ventanas en globo: solo de ese país (máx. 2). |
| 5 | Coordenadas/correspondencia | ✅ Lista muestra lat/lon oficiales (p. ej. Sídney −33,86°, 151,22°); IDs del motor = IDs del catálogo por país. |
| 6 | Selección sin abrir vídeo | ✅ Tarjeta + marcador (34×34, visible) con `immersive: false`. |
| 7 | Navegación repetida | ✅ Mundo→Brasil→Mundo→Australia→Francia y vuelta, sin errores ni fugas observables (sin decodificadores huérfanos: al volver a mundo las ventanas se liberan). |
| 8 | Escritorio/tableta/móvil | ✅ 1920, 1366×768 y tableta 834 sin scroll horizontal; móvil en nivel país (44 px táctiles) y regreso limpio. Nota: la emulación móvil reportó 745 px CSS internos (mínimo de Chrome headless); confirmar en dispositivo real. |
| 9 | Movimiento reducido | ✅ Recarga con preferencia: mundo limpio, entrada en Francia/París sin errores y regreso correcto. |
| 10 | Errores/fugas | ✅ 0 excepciones, 0 errores de consola (filtrados solo avisos WebGL/SwiftShader), 1 renderer/bucle, ventanas liberadas al cambiar de nivel. |

Evidencia completa: `evidencia-fase-2-navegacion/` — `prueba-fase2.mjs` (reproducible), `resultado-fase2.json` (`ok: true`), `README.md` y 12 capturas:

- `00-mundo-1920.png` — mundo sin marcadores.
- `01-pais-via-busqueda.png` — país Brasil vía búsqueda.
- `02-destino-seleccionado.png` — destino sin abrir vídeo (tarjeta + marcador).
- `03-regreso-mundo.png` — regreso País→Mundo limpio.
- `04-pais-doble-clic.png` — doble clic sobre territorio (RDC).
- `05-repetida-australia.png` / `06-repetida-francia.png` — repetida y filtrado exclusivo.
- `07-escritorio-1366-pais.png`, `08-tableta-834-pais.png`, `09-movil-390-pais.png`, `10-movil-390-mundo.png` — resoluciones.
- `11-reduced-motion-pais.png` — movimiento reducido.

## 5. Limitaciones pendientes

1. **Sin GPU real ni teléfono físico**: verificación en Chrome headless SwiftShader (emulación). Pendiente confirmación visual del propietario: suavidad del acercamiento, legibilidad de etiquetas y tamaño móvil real (390 px).
2. **Maldivas** no existe como pieza en `countries-50m.json`: solo entra por búsqueda/lista con encuadre por catálogo, nunca por doble clic en océano (documentado y testeado en `nav-level.ts`).
3. El doble clic en la prueba se despachó como eventos pointer equivalentes a los del ratón (intervalo <450 ms); en hardware real el gesto es el mismo, pero la confirmación visual es del propietario.
4. Países sin destinos del catálogo (p. ej. Rep. Dem. del Congo) muestran correctamente «0 destinos» y permiten seguir explorando.
5. Identidad global y alcance dominicano/mundial: fuera de alcance, como se pidió. No se inicia ninguna fase posterior.

---

**Entrega**: implementación funcional completa y verificada según el cuadro anterior. Queda a la inspección y aprobación visual del propietario. Sin commits, push ni despliegues.
