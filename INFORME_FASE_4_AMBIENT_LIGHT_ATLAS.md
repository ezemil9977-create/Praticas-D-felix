# Informe de Fase 4 — Ambient Light avanzado (Atlas de Luz)

## 1. Resumen

Fase 4 implementada exclusivamente en `/seccion3`. La iluminación ambiental deja de ser un desenfoque uniforme y pasa a muestrear el contenido real del vídeo de forma direccional (cuatro bordes), con difusión exterior controlable, suavizado temporal y soporte por perfil T0–T3. Se conserva el portal persistente de la Fase 3 y la iluminación ambiental v2.

No se inició fase posterior. No se hicieron commits ni push.

## 2. Referencia funcional

Se tomó como referencia funcional la extensión «Ambient Light for YouTube» (Wessel Kroos): difusión alrededor del reproductor, muestreo de bordes, suavizado de cambios de color, controles de intensidad/saturación/desenfoque/brillo y optimización. Se utilizó como referencia de comportamiento, sin copiar su interfaz ni sus recursos.

Distinguiendo lo documentado de lo propio de Atlas de Luz:

- Documentado en la referencia: difusión perimetral, respuesta a cambios de escena, controles discretos.
- Propio de Atlas de Luz: integración con el portal mágico persistente, muestreo a 160×90 o menos, un único renderer y bucle, respeto de T0–T3, iluminación ambiental v2 (reflejo, viñeta, grano), controles en español con valores aprobados (55/72/115).

## 3. Arquitectura implementada

- Reutiliza el elemento `<video>` existente y el renderer único del motor.
- Captura cada fotograma a un canvas reducido (máx. 192×108, nunca resolución completa).
- Mezcla temporal exponencial (≈250 ms para asentarse) para evitar parpadeos.
- Desenfoque separable de 5 muestras (horizontal + vertical).
- Composición final con reflejo, separación de brillos, adaptación nocturna, derrame y viñeta.
- Muestreo direccional de cuatro bordes: cada captura calcula el color medio de las franjas superior, inferior, izquierda y derecha (`sampleEdgeColors`), conservando las diferencias cromáticas.
- La difusión exterior se controla con el parámetro `diffusion` (0–100, por defecto 60), que modula la amplitud del halo en el shader.
- En movimiento reducido no se actualiza la iluminación tras la primera muestra (estado estático).

## 4. Controles

Se mantienen intensidad (55), desenfoque (72) y saturación (115) como valores iniciales, y se añade «Difusión exterior» (60). Todos normalizados por `clampAmbientParams`. Controles con áreas táctiles adecuadas, sin tapar el portal.

## 5. Perfiles de calidad

- T0: 192×108, 0 ms de intervalo (máxima calidad).
- T1: 160×90, ≈33 ms.
- T2: 128×72, ≈66 ms.
- T3: sin análisis (usa respaldo estático del póster).

No se creó un segundo renderer ni otro bucle. El muestreo se pausa con el vídeo pausado o la pestaña oculta.

## 6. Archivos modificados

- `src/app/pages/seccion3/atlas/engine/ambient-light.ts`: `AmbientParams` + `diffusion`, `AMBIENT_DEFAULTS`, `clampAmbientParams`, `sampleEdgeColors`, captura de bordes, uniforms `uDiffusion`/`uEdge*`, movimiento reducido.
- `src/app/pages/seccion3/atlas/engine/ambient-light.spec.ts`: expectativas actualizadas para `diffusion`.
- `src/app/pages/seccion3/atlas/bridge/atlas-bridge.service.ts`: `setAmbientParams` acepta `diffusion`.
- `src/app/pages/seccion3/atlas/atlas-globe.ts`: señal `ambientDiffusion`, control deslizante y envío del parámetro.

## 7. Pruebas ejecutadas

- `npx ng test --watch=false`: 206/206 tests en 28 archivos, exit 0.
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0.
- `npx ng build` (dev) y `npx ng build --configuration production`: exit 0.

## 8. Limitaciones

- Sin GPU real ni teléfono físico: rendimiento verificado por código y pruebas automatizadas, no en hardware real.
- La lectura de píxeles (`getImageData`) se realiza sobre el canvas reducido (máx. 192×108) en cada muestra; en T3 no se analiza.
- El suavizado temporal se basa en el intervalo de muestreo del perfil.

## 9. Estado

Fase 4 implementada y verificada. Pendiente aprobación visual del propietario. No se inició fase posterior. Sin commits ni push.
