# Evidencia — Fase 2: Navegación geográfica jerárquica (Atlas de Luz)

Verificación real en Chrome headless (SwiftShader), Angular dev server en
`http://127.0.0.1:53674/seccion3`. Sin GPU real ni teléfono físico: mide el
peor caso por software. La aprobación visual corresponde al propietario.

## Ejecución

```bash
node evidencia-fase-2-navegacion/prueba-fase2.mjs
# APP_URL y CDP_PORT configurables por entorno
```

Resultado: `resultado-fase2.json` (`ok: true`, 0 excepciones, 0 errores de
consola tras filtrar avisos WebGL/SwiftShader).

## Capturas (`capturas/`)

| Archivo | Nivel / prueba |
|---|---|
| `00-mundo-1920.png` | **Mundo**: globo completo, nombres y fronteras, **sin círculos, marcadores ni ventanas turísticas** (29 etiquetas). |
| `01-pais-via-busqueda.png` | **País (Brasil)** vía búsqueda Fase 1: acercamiento y fibra «Brasil · 1 destino». |
| `02-destino-seleccionado.png` | **Destino seleccionado sin abrir vídeo**: marcador visible, tarjeta Fase 1, lista con Río de Janeiro destacada. |
| `03-regreso-mundo.png` | **Regreso País → Mundo**: sin ventanas ni marcador visible. |
| `04-pais-doble-clic.png` | **Doble clic sobre territorio** (Rep. Dem. del Congo): centrado en la geometría real, estado vacío honesto «0 destinos». |
| `05-repetida-australia.png` | **Navegación repetida**: Australia con sus 3 destinos exclusivos (Sídney, Gran Barrera de Coral, Uluru), 2 ventanas máx. |
| `06-repetida-francia.png` | Francia con su único destino (París). |
| `07-escritorio-1366-pais.png` | Escritorio 1366×768 en nivel país, sin scroll horizontal. |
| `08-tableta-834-pais.png` | Tableta 834 px en nivel país, sin scroll horizontal. |
| `09-movil-390-pais.png` | Móvil en nivel país: botón «Volver al mundo» 162×44 px. |
| `10-movil-390-mundo.png` | Móvil en mundo tras regreso: 0 ventanas, marcador oculto. |
| `11-reduced-motion-pais.png` | Movimiento reducido: París/Francia sin errores y regreso limpio. |

## Hallazgos clave (resumen de `resultado-fase2.json`)

- **Mundo limpio**: 0 ventanas `video[data-video-destino]`, marcador `null` u
  oculto (display none), 29 etiquetas de países visibles.
- **Doble clic por territorio**: el motor resolvió `pointInCountry` con
  lat/lng reales (p. ej. −1,22°, 22,66° → República Democrática del Congo)
  y `navShellDiagnostics`/`navDiagnostics` coinciden en nivel `country`.
- **Filtrado exclusivo**: Australia muestra solo sus 3 destinos del catálogo
  oficial con coordenadas (`Sídney -33.86°, 151.22°`, etc.); las ventanas de
  vídeo en globo nunca superan 2 (T0–T2) / 1 (T3) y son solo de ese país.
- **Selección ≠ vídeo**: elegir destino deja tarjeta + marcador sin abrir
  la capa inmersiva (verificado en Brasil y con movimiento reducido).
- **Regreso**: País → Mundo retira ventanas/marcador y restaura la cámara
  previa (mismo renderer y bucle único).
- **Resoluciones**: sin scroll horizontal en 1366, tableta 834 y móvil;
  áreas táctiles ≥ 44 px en lista y botón de regreso. Nota: la emulación
  móvil de este run reportó 745 px CSS de ancho interno (mínimo de Chrome
  headless), no 390 px físicos; debe confirmarse en dispositivo real.
- **Movimiento reducido**: entrada en país y regreso sin excepciones
  (la animación de acercamiento se suprime en el motor).

## Limitaciones

1. Chrome headless con SwiftShader: sin GPU real ni teléfono físico.
2. El doble clic se despachó como eventos pointer reales sobre el canvas
   con intervalo < 450 ms (equivalentes a los del ratón en código); en
   escritorio real el gesto es el mismo, pero debe confirmarlo el propietario.
3. Maldivas no tiene geometría en `countries-50m.json`: entra solo vía
   búsqueda/lista con encuadre por catálogo (`catalogCountryFrame`), nunca
   por doble clic en océano. Documentado en `core/nav-level.ts`.
4. La aprobación visual (suavidad del acercamiento, legibilidad) es del
   propietario; esta evidencia es funcional/DOM.
