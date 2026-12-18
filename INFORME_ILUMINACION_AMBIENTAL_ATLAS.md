# INFORME — ILUMINACIÓN AMBIENTAL DINÁMICA (ATLAS DE LUZ)

- **Fecha:** 11 de diciembre de 2026
- **Alcance:** implementación de la propuesta aprobada. Solo la experiencia inmersiva de Atlas de Luz.
- **Estado:** implementado y probado en Chrome. **Falta la inspección visual del dueño en su equipo.**

**Resultado en una frase:** el vídeo inmersivo se ve completo y su propia luz llena el espacio libre; los 50 destinos la tienen, sin tocar vídeos, audio ni el resto del sitio.

---

## 1. Qué cambió, archivo por archivo

**Nuevos**
- `engine/ambient-light.ts` — el pase de luz: vídeo reducido → mezcla temporal → desenfoque → composición.
- `engine/ambient-palette.ts` — paleta de respaldo calculada del póster (9 colores, una vez por destino).
- `engine/ambient-light.spec.ts`, `engine/ambient-palette.spec.ts`, `engine/ambient-quality.spec.ts` — pruebas.

**Modificados**
- `engine/globe-engine.ts` — `attachAmbient`, `detachAmbient`, `setAmbientOpacity`, `setAmbientParams`, tamaño propio y dibujo dentro del bucle existente.
- `engine/quality.ts` — campo `ambient` por perfil (T0–T2 sí, T3 no).
- `bridge/atlas-bridge.service.ts` — paso de las cuatro llamadas nuevas.
- `atlas-globe.ts` — capa de luz, paleta, controles y rampa por fases.
- `styles.scss` — vídeo `contain`, capas y panel de ambiente.
- `core/perf-tier.ts` — sin cambios (solo lectura para el perfil).

**Sin tocar:** vídeos originales, derivados, audio, reproductor HLS, catálogo, globo, GSAP, `/seccion1`, `/seccion2`.

---

## 2. Cómo funciona

Se mantiene la arquitectura: **un renderer, un bucle y un pipeline**. No hay canvas nuevo ni reloj nuevo.

```
<video> del destino (HLS, el mismo de siempre)
   │  drawImage a 160×90 (192×108 en T0) — sin leer píxeles
   ▼
CanvasTexture  →  mezcla temporal (250 ms)  →  desenfoque separable
   ▼
Composición a pantalla completa (máscara + techo suave)
   ▼
Mismo canvas WebGL del globo, movido dentro del visor mientras dura la inmersión
```

- El canvas del motor se **mueve** dentro de `.immersive-frame` al empezar la reproducción y vuelve al escenario al cerrar. No se crea otro renderer.
- El globo sigue suspendido (`immersiveSuspended`); en el mismo `tick()` solo se dibuja la luz.
- **Nunca hay negro puro:** debajo está la paleta del póster en degradados CSS. Si WebGL falla o es T3, esa capa es la luz.
- El análisis se detiene con el vídeo en pausa, al ocultar la pestaña, al cerrar y al cambiar de destino.
- El vídeo se pinta con `object-fit: contain`: se ve el encuadre completo, sin recortar paisajes.

### Por qué no se usa `filter: blur()` en CSS

La primera versión usaba un desenfoque CSS de pantalla completa como respaldo. Medido en el mismo equipo: **12 fps** con el desenfoque, **60 fps** sin él. Se sustituyó por la paleta en degradados y el pase WebGL a media resolución. La luz dinámica no perdió calidad visible.

---

## 3. Fases y rampa medida

| Fase | Luz objetivo | Qué se ve |
|---|---|---|
| `focusing` | 0 % | El dorado de la invocación manda |
| `opening` | 35 % | La luz asoma mientras el círculo se abre |
| `immersive` | 85 % | Luz estable; respira con la escena |
| pausa / fin | se congela | Sin análisis, última imagen |
| `closing` | 0 % en 0,45 s | La luz se recoge y se apaga |

Rampa medida al abrir Sídney (muestreo cada ~120 ms):

`0 → 0,30 → 0,58 → 0,81 → 0,85` en **571 ms**. Sin saltos.

En reduced motion la luz aparece directa (sin rampa) y no oscila.

---

## 4. Controles

Botón «✨ Ambiente» en los controles inmersivos. Abre un panel con:

| Control | Rango | Valor |
|---|---|---|
| Activar / desactivar | — | Activado |
| Intensidad | 0–100 | **55** |
| Desenfoque | 0–100 | **72** |
| Saturación | 0–150 | **115** |

Se aplican en vivo. No se guardan entre visitas. Al apagar, el canvas vuelve al escenario y la luz desaparece.

---

## 5. Perfiles y dispositivos

| Perfil | Análisis | Frecuencia | Luz |
|---|---|---|---|
| T0 | 192×108 | cada fotograma | WebGL, 2 pasadas |
| T1 | 160×90 | 30 Hz | WebGL |
| T2 | 128×72 | 15 Hz | WebGL |
| T3 (móvil) | ninguno | 0 Hz | Degradado del póster, sin WebGL |

- **T3 medido** (ventana 390×844 real): 60 fps, sin canvas, luz visible al 85 %.
- **Reduced motion:** luz estática, sin variación por escena.
- El canvas de luz se pinta a **media resolución** y el CSS lo escala: 4 veces menos píxeles, sin diferencia visible (está desenfocado).

---

## 6. Pruebas visuales

En `evidencia-iluminacion-ambiental/captures/`:

| Archivo | Qué muestra |
|---|---|
| `comparativa-sidney.png` | Maqueta aprobada: antes (negro) / después (luz). |
| `escritorio-sidney-ambiente.png` | Implementación real, 1280×800, océano y cielo. |
| `escritorio-sidney-apagado.png` | El mismo visor con la luz apagada. |
| `escritorio-serengeti-ambiente.png` | Sabana y cielo de tormenta: luz gris azulada. |
| `movil-guiza-ambiente.png` | Móvil 390×844: azul del cielo arriba, arena abajo. |
| `t3-guiza.png`, `reduced-guiza.png` | Perfil T3 y reduced motion. |

Los 50 destinos tienen luz, incluidos los 43 sin audio (verificado con Punta Cana y Santorini).

---

## 7. Rendimiento medido

Chrome headless, renderizado por software (SwiftShader), 1280×800. Es el peor caso: no hay GPU real.

| Escenario | Fotogramas por segundo |
|---|---|
| Ambiente activo (versión final) | **60** |
| Ambiente apagado | 60–61 |
| Versión inicial (desenfoque CSS + canvas a resolución completa) | 10–12 |
| Móvil 390×844, T3 (sin WebGL) | 60 |

- No hay caída medible frente a apagado en el peor caso probado.
- El análisis se salta fotogramas entre muestras en T1/T2 (30 y 15 Hz).
- Sin trabajo cuando el vídeo está pausado, oculto o cerrado (verificado: la luz se congela y la pestaña oculta pausa el vídeo).

**Pendiente:** medir en GPU real y en un teléfono físico. No lo puedo hacer desde aquí.

---

## 8. Audio y reproductor

No se modificó el audio ni el comportamiento del reproductor.

Comprobado en el navegador tras el cambio:
- El audio sigue decodificando (Sídney: 84.703 → 117.097 bytes).
- El desbloqueo con clic real sigue funcionando (`muted: true → false`).
- Un solo vídeo a la vez; al cerrar, el canvas vuelve al escenario y no queda nada en el visor.

---

## 9. Pruebas automatizadas y builds

| Comprobación | Resultado |
|---|---|
| `npx ng test --watch=false` | **180/180** en 25 archivos |
| `npx ng build --configuration development` | EXIT 0 |
| `npx ng build` (producción) | EXIT 0 |
| `node evidencia-integracion-videos/verify-derivados.mjs` | 50 destinos, 0 errores, 196.124.116 bytes |
| Consola del navegador en todas las pruebas | 0 errores |

Pruebas nuevas: perfiles y valores de la luz, paleta (colores, alfa, cuadrícula), capa en el DOM, botón de apagado y rampa a cero.

---

## 10. Archivos protegidos (sin cambios)

- Los 50 vídeos originales y sus 50 derivados.
- Pistas de audio y manifiesto.
- Catálogo y equivalencias.
- `/seccion1` y `/seccion2`.
- Arquitectura del globo, GSAP, animaciones y controles geográficos.
- Sin commits, sin push, sin despliegue.

---

## 11. Limitaciones y pendientes

1. **No he visto la luz en una GPU real ni en un teléfono.** Las cifras son de renderizado por software. La inspección visual y de fluidez es del dueño.
2. **La barra de navegación del sitio se pinta encima del visor** (problema anterior a esta misión). Tapa parte de la franja superior de luz y parte del título. No lo he tocado porque está fuera del alcance; se puede corregir en otra misión si lo aprueba.
3. **La paleta de respaldo es estática por destino** (del póster). La luz dinámica la pone el pase WebGL; en T3 la luz no cambia con la escena.
4. **El encuadre completo cambia la composición**: en pantallas muy panorámicas aparecen franjas laterales iluminadas en lugar de recorte. Es lo aprobado.
5. **Derechos de imagen y audio siguen sin documentar.** Esta integración es local y no autoriza publicar.

**Me detengo aquí para su inspección.**
