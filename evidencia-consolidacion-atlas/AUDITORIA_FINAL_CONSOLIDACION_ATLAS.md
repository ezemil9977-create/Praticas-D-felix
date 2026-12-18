# AUDITORÍA FINAL — CONSOLIDACIÓN DE ATLAS DE LUZ

**Fecha:** 14 de diciembre de 2026  
**Rol:** revisión independiente de los cambios de esta misión. No se acepta «funciona» porque las
pruebas pasen: cada afirmación remite a una medición o a una captura.

---

## 1. Qué se revisó

1. Las cinco correcciones de código (`C-01` a `C-07`) contra la causa raíz documentada en la
   auditoría inicial.
2. Los resultados en vivo: encuadre, etiquetas, ciclos de perfil, DPR, navegación, portal y consola.
3. Las capturas de las cinco resoluciones a ojo (encuadre, limbo, costura, etiquetas, paneles).
4. La compilación, las pruebas unitarias y la integridad del repositorio.

## 2. Contraste de criterios obligatorios

### Visual

| Criterio | Resultado | Evidencia |
|---|---|---|
| Espacio abisal coherente | Sin cambios en `space.ts`; calibración C′′ intacta | `REGISTRO_CAMBIOS` C-03 |
| Gradiente sin óvalos artificiales | Sin cambios; la máscara nueva no crea halo | capturas 1920 y 390 |
| Nebulosa perceptible | Visible en la captura 1920×1080 (velos laterales) | `capturas/consolidacion-1920x1080.png` |
| Estrellas por perfil | T0 1,0 · T1 0,75 · T2 0,45 · T3 0,0 (decisión de 4B-1, K-1 opción a, justificada abajo) | `scene-builder.ts` |
| **Atmósfera solar coherente** | Meseta eliminada; día 0,20 · noche 1,00 · pico 1,35 | `datos/atmosfera-factor-solar.json` |
| Terminador natural | Sin cambios (H-08 es decisión de arte documentada) | código |
| **Planeta correctamente encuadrado** | Cabe en las cinco resoluciones con 96 % del lado corto | `datos/verificacion-live.json` |
| Sin costuras ni recortes involuntarios | Sin rectángulo del canvas ni corte de casquetes en las capturas | capturas |

**Sobre T3 sin estrellas (K-1).** La misión permite mantenerlo si se contrasta con la dirección
artística y se documenta. Se mantiene porque: (a) es la decisión aprobada en 4B-1; (b) T3 conserva
abismo, degradado y nebulosa, que es lo que pide «conservar el cielo y la composición espacial»;
(c) el campo estelar procedural funcionaba a 171 fps en T3 según la Ronda 3, así que el ahorro no es
la razón, sino la simplificación visual; (d) cambiarlo sin dirección es una decisión de arte no
autorizada.

### Funcional

| Criterio | Resultado |
|---|---|
| Mundo → País → Destino | OK (regresión: doble clic Brasil → país, destinos `[4]`) |
| Regreso correcto | OK (ESC ×2, nivel `world`, marcador eliminado) |
| Portal estable | OK (fase `immersive`, 1 canvas, 1 vídeo) |
| Vista previa | OK (1 decodificador al seleccionar; se libera en inmersión) |
| Inmersivo | OK (abre; sin decoders huérfanos al cerrar) |
| ESC correcto | OK (portal → país → mundo) |
| Sin autoplay accidental | OK (seleccionar no inicia el vídeo inmersivo) |

### Rendimiento

| Criterio | Resultado |
|---|---|
| Perfiles T0–T3 funcionales | OK (1920→T0, 1366→T1, 900→T1, 834→T2, 390→T3) |
| DPR controlado | OK (3,30 Mpx en T0 a DPR 2; antes 5,86) |
| Sin acumulación de recursos | OK (8 ciclos, 0 deltas de geometría/textura/programa/objeto) |
| Sin bucles ni renderers duplicados | OK (1 canvas, 1 componente en todas las medidas) |
| Estabilidad prolongada | **NO MEDIDO en esta misión** (Ronda 3: 60 min T0 y T3 sin fuga) |

### Responsive

Escritorio, tablet horizontal, tablet vertical y móvil: encuadre y etiquetas verificados con captura.
El *bottom sheet* de tablet vertical **no** está implementado (queda como pendiente).

### Arquitectura

| Criterio | Resultado |
|---|---|
| Separación Angular / Three | Intacta (motor en `atlas/engine/`, puente único) |
| Un renderer, un bucle, un ticker | Intacto |
| Limpieza de recursos | Mejorada: registro de escena separado + quad del post liberado |
| Recuperación de visibilidad | Sin cambios; no se probó ocultar la pestaña en esta misión |
| Estado preservado en resize/cambio de perfil | OK (selección, marcador y nivel conservados) |

### Regresión

| Criterio | Resultado |
|---|---|
| Compilación | OK con avisos de presupuesto preexistentes |
| Pruebas unitarias | 211/211 |
| Pruebas funcionales | Navegación, portal y ESC OK |
| Consola sin errores del producto | 0 errores en las ejecuciones en vivo |
| `/seccion1` y `/seccion2` | Sin tocar |

### Vídeo

| Criterio | Resultado |
|---|---|
| Asociación exacta de archivos | 50/50 por ID, 150 archivos presentes |
| Destinos y previews correctos | Manifiesto único por ID; preview e inmersivo del mismo destino |
| Recursos liberados | OK (decoders liberados al abrir inmersión y al cerrar) |
| Licencias documentadas sin inventar permisos | Documentadas como **desconocidas** |

## 3. Revisión crítica: qué no se puede afirmar

- **No se afirma** que la atmósfera se vea mejor: se afirma que el factor es continuo y sin meseta,
  verificado sobre la fórmula real del shader. El ciclo solar de 360 muestras con capturas **no se
  repitió**.
- **No se afirma** que T0 en HiDPI mantenga 60 fps: la medición dio 46,8 fps a 1,5 con arrastre
  continuo. El buffer sí está dentro del presupuesto.
- **No se afirma** que la accesibilidad esté verificada: `prefers-reduced-motion`, fallback 2D,
  teclado y contraste siguen sin prueba real.
- **No se afirma** que las 50 grabaciones se puedan publicar: autor, fuente y licencia siguen sin
  documentar.
- La captura de tablet vertical (900×1200) muestra el panel de tiempo abierto sobre el limbo del
  planeta: es una deuda de composición de interfaz, no un defecto del encuadre.

## 4. Riesgos residuales

| Riesgo | Nivel | Nota |
|---|---|---|
| Cambio de perfil durante el portal inmersivo | Bajo | `resize()` sale temprano con la luz ambiental conectada |
| Cooldown de 60 s impide dos cambios seguidos de perfil | Bajo | Comportamiento conservador buscado |
| `+1` geometría tras abrir/cerrar portales (15→16) | Bajo | Se estabiliza; no crece por ciclo |
| Textura de día del perfil anterior tras cambiar de perfil | Bajo | T0→T3 conserva la textura 3840 (memoria, no corrección) |
| Máscara del canvas al 97 % | Muy bajo | Funde solo el 3 % exterior; verificado en capturas |

## 5. Veredicto

**APROBADO CON OBSERVACIONES.**

Los criterios obligatorios de encuadre, atmósfera, perfiles, fugas, DPR, navegación, portal y
catálogo están verificados con medición. Quedan limitaciones documentadas que no bloquean el uso del
producto: estabilidad de 60 min no repetida, accesibilidad y fallback 2D no probados, tablet
vertical sin *bottom sheet*, y licencias de vídeo pendientes. **No se declara terminada la
publicación audiovisual.**
