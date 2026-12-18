# Índice de evidencias — Ejecución autónoma nocturna (Atlas de Luz)

- **Fecha:** 11 de diciembre de 2026
- **Alcance:** `/seccion3` (portal de entrada/regreso, luz ambiental v2, respaldo T3).
- **Navegador de las pruebas de escritorio y móvil:** Chrome headless (`--headless=new`) con
  SwiftShader (`--use-gl=swiftshader --enable-unsafe-swiftshader`). **No es una GPU física ni un
  teléfono real.**
- **Servidor usado:** `ng serve` en `http://127.0.0.1:53674/seccion3` (Angular ignoró el puerto
  pedido en la corrida; el puerto real está en el log del servidor).

## 1. Scripts y resultados

| Archivo | Qué hace | Resultado |
|---|---|---|
| `prueba-portal.mjs` | Prueba CDP de escritorio 1280×800: 50 destinos, portal (5 fases), revelación, luz, cierre, 4 ciclos, pestaña oculta, audio de Sídney y **pérdida/restauración real del contexto WebGL con `WEBGL_lose_context` (2 ciclos)**. | `resultado-portal.json` — `ok: true`, 59 fps en inmersión, 0 excepciones, 0 errores de consola |
| `prueba-movil.mjs` | Emulación móvil 390×844, DPR 2 (perfil T3) y movimiento reducido. | `resultado-movil.json` — 60/61 fps, 0 errores |
| `capturas/` | Capturas PNG de cada estado. | Ver tabla §2 |

Ambos scripts se lanzan con `APP_URL=<url del servidor> node <script>`.

## 2. Capturas: qué demuestra cada una

### Escritorio (1280×800, Chrome headless + SwiftShader)

| Captura | Qué demuestra | ¿Prueba real? |
|---|---|---|
| `00-globo.png` | Estado inicial: globo renderizando, 2 ventanas de vista previa, navbar sobre el escenario. | Sí (navegador real, GPU emulada por software) |
| `01-nucleo.png` | Portal, fase 1: el núcleo nace desde la ventana de origen; canvas oculto; UI inmersiva a opacidad 0; vídeo ya cargando (`paused:false`, `readyState:0`). | Sí |
| `02-sello.png` | Fase 2: sello/anillos visibles, partículas, `ambientOpacity 0.35`, vídeo `readyState:4` con bytes de audio decodificados antes de mostrarse. | Sí |
| `03-manifestacion.png` | Fase 3: manifestación radial (rayos), 110 partículas, 3 anillos; vídeo oculto bajo el clip circular. | Sí |
| `04-revelacion.png` | Fase 4: revelación orgánica en curso (`clip-path: circle(30–800 px)` creciendo desde el centro). | Sí |
| `05-revelado.png` | Fase 5: vídeo nítido a pantalla completa (`circle(837.9px)`), portal desvaneciéndose. | Sí |
| `06-material.png` | Transición a inmersión: `ambientOpacity 0.63`, UI apareciendo (0.65). | Sí |
| `07-inmersivo.png` | Inmersión estable: `ambientOpacity 0.85`, UI a 1, vídeo reproduciendo (t≈3.1 s). | Sí |
| `08-inmersivo-luz.png` | Luz ambiental v2 sobre el vídeo (foco, reflejo, viñeta) y capa inmersiva en z-index 1300 sobre la navbar (1000). | Sí |
| `09-cierre-500ms.png` | Cierre del visor a 500 ms: el clip se recoge, el portal regresa, UI desvaneciéndose. | Sí |
| `10-cerrado.png` | Visor cerrado: sin `.immersive`, 2 vistas previas de vuelta, globo restaurado. | Sí |
| `12-tras-4-ciclos.png` | Después de 4 aperturas/cierres rápidos: sin visor residual, 2 vistas previas, mismo estado que antes de los ciclos. | Sí |
| `15-contexto-ciclo1-antes.png` | Canvas del globo antes de perder el contexto (recorte 1136×407). | Sí |
| `15-contexto-ciclo1-perdido.png` | Contexto perdido de verdad con `WEBGL_lose_context.loseContext()`: el canvas deja de pintar; el DOM sigue sano. | Sí |
| `15-contexto-ciclo1-recuperado.png` | Contexto restaurado con `restoreContext()`: el globo vuelve a pintar (media/desviación de luminancia iguales a "antes"). | Sí |
| `15-contexto-ciclo2-antes/perdido/recuperado.png` | Segundo ciclo completo: la recuperación no funciona solo una vez. | Sí |
| `15-contexto-perdido-SINTETICO-OBSOLETO.png` | Captura antigua de la prueba sintética (evento `webglcontextlost` lanzado a mano, sin restauración). **Obsoleta: se conserva solo como histórico.** | No (simulación) |
| `16-audio-sidney.png` | Audio real de Sídney: 73.629 bytes AAC decodificados, `muted:false`, reproduciendo. | Sí |

### Emulación móvil y movimiento reducido (390×844, DPR 2)

| Captura | Qué demuestra | ¿Prueba real? |
|---|---|---|
| `20-movil-globo.png` | Globo en viewport móvil, sin desbordamiento horizontal, con ventana de vista previa. | Emulación CDP, no teléfono físico |
| `21-movil-inmersivo.png` | Portal y vídeo en móvil (perfil T3: 2 anillos, 26 partículas); inmersión a pantalla completa. | Emulación CDP |
| `22-reduced.png` | `prefers-reduced-motion`: sin portal animado (0 anillos, 0 partículas), vídeo directo. | Emulación CDP |

## 3. Estados medidos sin captura

`resultado-portal.json` guarda las instantáneas de `10-cerrado`, `11-globo-restaurado`,
`13-pestana-oculta` y `14-pestana-visible`, y el detalle de los dos ciclos WebGL. No hay PNG de
esos cuatro estados para no duplicar capturas casi idénticas; las cifras están en el JSON.

## 4. Límites de estas evidencias

- Todo se ejecutó en Chrome headless con render por software (SwiftShader). **No hay GPU real ni
  teléfono físico**, así que los fps no representan hardware de usuario.
- El audio se midió por bytes decodificados (`webkitAudioDecodedByteCount`) y por presencia de
  pista AAC en los segmentos HLS; **no hubo escucha humana**.
- La aprobación visual queda pendiente de la inspección del dueño.
