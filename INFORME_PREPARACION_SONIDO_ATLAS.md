# INFORME — PREPARACIÓN DEL SONIDO EN ATLAS DE LUZ

- **Fecha:** 10 de diciembre de 2026
- **Alcance:** preparar el reproductor para sonido activo por defecto. **No se tocaron los derivados ni los originales.**
- **Decisión del dueño:** solo preparar el reproductor; no regenerar los 7 derivados con audio.

**Resultado en una frase:** el reproductor ya abre con sonido activo, desbloquea el audio con la primera interacción cuando el navegador lo exige, pausa al ocultar la pestaña y silencia siempre las vistas previas. **Hoy no se oye nada en ningún destino**, porque los derivados no llevan pista de audio (decisión 2 del dueño).

---

## 1. Cambios aplicados

| Archivo | Cambio |
|---|---|
| `src/app/pages/seccion3/atlas/atlas-globe.ts` | Plantilla: se quita `muted` fijo y se enlaza `[muted]="immersiveMuted()"`. Al abrir: `immersiveMuted = false`, `soundOn = true`. Nuevo desbloqueo de audio con la primera interacción. Pausa del vídeo al ocultar la pestaña. Silencio al cerrar y al destruir. |
| `src/app/pages/seccion3/atlas/clips/video-immersive-host.ts` | `open()` arranca sin silencio (`startMuted` por defecto `false`). Detecta `NotAllowedError` (autoplay bloqueado): pasa a silencio y avisa por `onAudioBlocked`. Nuevo `pauseIfPlaying()`. `release()` silencia antes de soltar el origen. |

No se modificó el diseño visual, ni la transición, ni el catálogo, ni `/seccion1`, ni `/seccion2`.

## 2. Cómo se comporta ahora

1. **Abrir un destino** → el vídeo intenta reproducir con sonido. El botón muestra «🔊 Silenciar».
2. **Si el navegador lo bloquea** → sigue en silencio, el botón muestra «🔇 Activar sonido» y aparece un aviso. El primer clic o tecla en la página activa el sonido.
3. **Botón de sonido** → alterna silencio y volumen. Un clic manual cancela el desbloqueo automático.
4. **Cambiar de destino** → el host anterior se destruye y se silencia; solo hay un vídeo inmersivo.
5. **Cerrar o salir de `/seccion3`** → se silencia, se pausa y se libera el decodificador.
6. **Pestaña oculta** → el vídeo inmersivo se pausa. No se reanuda solo.
7. **Vistas previas del globo** → siempre silenciadas (`muted = true` fijo). Nunca suenan.
8. **Preferencia** → no se guarda nada entre visitas, como se decidió.

## 3. Comprobaciones

- **Pruebas automatizadas:** 170/170 en 22 archivos, EXIT 0. Nueva prueba: la inmersión abre con `immersiveMuted = false` y el elemento con `muted = false`; al cerrar, el elemento queda silenciado.
- **Build de desarrollo:** EXIT 0.
- **Navegador (Chrome headless, 1280×900):**
  - Panel: 50 destinos con «Ver vídeo».
  - Abrir Samaná: título correcto, reproduciendo, un solo vídeo inmersivo, **0 vistas previas**.
  - El navegador headless rechazó el sonido al abrir (los clics de prueba no son interacción real). La app pasó a silencio y mostró «🔇 Activar sonido»: el respaldo funciona.
  - Pulsar «Activar sonido»: `muted = false` y el botón cambia a «🔊 Silenciar». Pulsar otra vez: vuelve a silencio.
  - Cerrar: sin capa inmersiva, sin vídeos inmersivos y las 2 vistas previas de vuelta, silenciadas.
- **No verificado:** el arranque con sonido tras un clic real del usuario. En headless no hay clic real. Hay que probarlo en el navegador del dueño.

## 4. Lo que falta para oír algo

Los 50 derivados no tienen pista de audio. Con la decisión 2 (no regenerar), el sonido queda preparado pero mudo. Para oír los 7 destinos con sonido real hay que regenerar sus derivados inmersivos con la pista AAC del original y ajustar el nivel de Samaná y Guiza. Eso no se ha hecho.

## 5. Pendientes de derechos

Autor, fuente y licencia del audio siguen sin documentarse. Integración local; no se publica nada hasta resolver los derechos.
