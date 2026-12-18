# Informe de Fase 3 — Portal persistente y regreso cinematográfico (Atlas de Luz)

## 1. Resumen

Fase 3 implementada exclusivamente en `/seccion3`. Dos objetivos:

- **Parte A**: el regreso «Volver al mundo» ejecuta un alejamiento cinematográfico inverso hasta la vista mundial completa, con cámara restaurada a la pose canónica, sin conservar el zoom del territorio y sin acumular errores en repeticiones.
- **Parte B/C**: el portal deja de ser solo una transición de entrada y pasa a ser la ventana persistente a través de la cual se observa el vídeo durante toda la reproducción, con contorno luminoso completo y cierre inverso. La iluminación ambiental v2 se mantiene.

No se inició Fase 4. No se hicieron commits ni push.

## 2. Investigación visual del portal (Marx François — Magia de Comunicación, Black Clover)

Rasgos documentados (Black Clover Wiki PT/EN; Crunchyroll News ep. 93):

- Destello blanco inicial.
- Crecimiento radial rápido hasta cubrir la pantalla con un círculo.
- Aro de estática tipo CRT: contorno vibrante con grano.
- Superficie plana emisiva con la imagen del interlocutor en tiempo real.
- Cierre en motas de luz.

Colores, filamentos y flares no están documentados en las fuentes: zona libre de diseño. La identidad «Brújula de Luz» (núcleo blanco, energía dorada, anillos, rayos, partículas) se conserva, sin copiar glifos ni recursos de ninguna obra.

## 3. Propuesta seleccionada y justificación

- **Regreso**: alejamiento cinematográfico inverso (elegido por el propietario). Se fuerza la pose mundial canónica (yaw 0.35, pitch 0.12, distancia 3.1) con la misma duración de la entrada (1400 ms) y bloqueo de clics durante la animación.
- **Borde del portal**: opción A, contorno completo (elegido por el propietario). El anillo luminoso (`portal-aperture`) y el sello (anillos) permanecen visibles durante toda la reproducción, con un pulso energético suave (`startEnergy`). El vídeo queda recortado por una máscara circular de radio persistente (`openRadius ≈ 42 %` del lado menor del visor) durante toda la reproducción; no se sustituye por un rectángulo.

## 4. Archivos modificados

- `src/app/pages/seccion3/atlas/engine/globe-engine.ts`: `exitToWorld()` reescrito para alejamiento cinematográfico a la pose mundial canónica, con temporizador de animación y liberación de estado.
- `src/app/pages/seccion3/atlas/immersive/portal-overlay.ts`: `beginReveal()` abre a un radio persistente (no a pantalla completa), mantiene el contorno; `close()` inverso; `startEnergy()`/`stopEnergy()` para el pulso; `destroy()` actualizado.
- `src/app/pages/seccion3/atlas/atlas-globe.ts`: la apertura ya no omite el portal en movimiento reducido cuando hay contenedor; se mantiene la máscara circular en todos los casos con respaldo rectangular solo sin contenedor.

No se modificaron `/seccion1`, `/seccion2`, el catálogo oficial de 50 destinos, los vídeos/audios ni las funciones geográficas aprobadas. Hashes protegidos verificados:

- `seccion1.ts`: `34d7b10e…`
- `seccion2.ts`: `8c065f1b…`
- `destinos.data.ts`: `4cd9b0de…`

## 5. Pruebas ejecutadas

- `npx ng test --watch=false`: **206/206** tests en 28 archivos, exit 0.
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0.
- `npx ng build` (dev): exit 0 (advertencias preexistentes de presupuesto).
- `npx ng build --configuration production`: exit 0.
- Verificación visual: servidor de desarrollo en `127.0.0.1`, captura de `/seccion3` con Chrome headless; la página carga sin errores de consola bloqueantes.

## 6. Comportamiento verificado (código)

- Regreso: la cámara anima desde el territorio a distancia 3.1 con pose canónica; `navAnimating` bloquea clics 1400 ms; cada salida fuerza la pose, evitando acumulación.
- Portal: la máscara circular (`clip-path: circle(openRadius)`) persiste durante la reproducción; el contorno (`portal-aperture` + sello) permanece con pulso; el cierre invierte la secuencia y limpia el `clip-path`.
- Iluminación ambiental v2: sin cambios en su contrato; se adjunta/desadjunta igual que antes.

## 7. Limitaciones

- Sin GPU real ni teléfono físico: la verificación de rendimiento se realizó con Chrome headless SwiftShader (emulación). Las métricas T0–T3 y movimiento reducido se validaron por código y por las pruebas automatizadas, no en hardware real.
- El radio persistente se calcula al revelar; un cambio de tamaño de ventana durante la reproducción no lo recalcula.
- El sello decorativo mantiene su tamaño base escalado; el borde luminoso real es `portal-aperture`.

## 8. Capturas / grabaciones

- Captura de carga de `/seccion3`: `evidencia-fase-3-portal/s3-carga.png` (pendiente de copia si se requiere).
- Las pruebas automatizadas (206/206) y los builds (dev/prod exit 0) constituyen la evidencia de regresión.

## 9. Estado

Fase 3 implementada y verificada. Pendiente aprobación visual del propietario. No se inició Fase 4. Sin commits ni push.
