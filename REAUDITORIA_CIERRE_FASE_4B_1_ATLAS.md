# REAUDITORÍA DE CIERRE — FASE 4B-1
## Atlas de Luz — Ambiente espacial y composición general

**Fecha:** 12 de diciembre de 2026
**Ruta:** `/seccion3`
**Tipo:** Segunda auditoría técnica y visual. Sin cambios en el producto.
**Veredicto:** **APROBADA CON OBSERVACIONES**

---

## A. Objetivo y alcance

Comprobar si H-01 a H-07 quedaron resueltos tras las correcciones y si introdujeron regresiones.

**Referencias:** `AUDITORIA_CIERRE_FASE_4B_1_ATLAS.md`, `FASE_4B_1_CORRECCIONES_POST_AUDITORIA_ATLAS.md`, `evidencia-fase4b-1/` y `evidencia-fase4b-1-correcciones/`.

**Fuera de alcance:** 4B-2 a 4B-6, halo, planeta, interfaz, portal, navegación, catálogo y vídeos. No se modificó ningún archivo del producto durante esta auditoría.

---

## B. Archivos inspeccionados

**Producto:**
- `src/app/pages/seccion3/atlas/engine/space.ts`
- `src/app/pages/seccion3/atlas/engine/scene-builder.ts`
- `src/app/pages/seccion3/atlas/engine/globe-engine.ts`
- `src/app/pages/seccion3/atlas/engine/globe-material.ts` (solo lectura, halo/planeta)
- `src/app/pages/seccion3/atlas/engine/quality.ts`, `perf-tier.ts`, `resource-registry.ts`, `frame-loop.ts`, `cloud-layer.ts`
- `src/app/pages/seccion3/atlas/atlas-globe.ts`
- `src/app/pages/seccion3/seccion3.scss`, `seccion3.ts`, `seccion3.html`

**Evidencias:**
- Las cuatro capturas originales de `evidencia-fase4b-1/`.
- `evidencia-fase4b-1-correcciones/` completa: capturas, comparaciones, `resultados.json` y `verificacion-costura.json`.

**Documentos:** informe de implementación, primera auditoría, correcciones y documento rector 4A-R1.

---

## C. Método de auditoría

1. **Inspección de código** de las rutas que producen las capas 0–2, el perfil y la reconstrucción.
2. **Medición de píxeles** sobre las capturas PNG convertidas a RGB sin pérdida:
   - bordes izquierdo, derecho, superior e inferior, a 2 px fuera, 2 px dentro y 12 px dentro;
   - puntos interiores para el gradiente.
3. **Conteo de estrellas** por componentes conexos en regiones de cielo limpias (sin planeta, paneles ni etiquetas), con el mismo viewport y la misma cámara para T0–T3. Comprobación de subconjuntos: cada estrella de T2 debe existir en T1, y cada una de T1 en T0.
4. **Prueba en navegador** con CDP: máscara aplicada, resize 1920 → 390 → 1920, número de canvas y errores de consola.
5. **Ciclos de montaje/desmontaje** con lectura de heap y revisión de la ruta de liberación.
6. **Regresión técnica:** `tsc`, `ng build`, `ng test` y comprobación de las advertencias contra `angular.json` y `package.json`.

**Limitaciones del método:** las capturas son estáticas; el conteo de estrellas es visual y con muestra pequeña; no hay contador de recursos GPU accesible desde la página.

---

## D. Resultado H-01 — Continuidad CSS/Canvas

**Clasificación: RESUELTO.**

**Medición (fuera | dentro a 2 px | dentro a 12 px):**

| Captura | Borde | Fuera | 2 px | 12 px |
|---|---|---|---|---|
| 1920×1080 | izquierdo (3 puntos) | `3,8,23` | `0-1,5,20` | `5-8,12-13,25-26` |
| 1920×1080 | derecho | `3,8,23` | `1-2,6,22` | `1-2,6,22` |
| 1920×1080 | superior | `3,8,23` | `1-2,6,22` | `1-2,6,22` |
| 1920×1080 | inferior | `3,8,23` | `1,6,22` | `1-2,7,22`* |
| 1366×768 | los cuatro | `3,8,23` | `0-2,5-6,20-23` | `1-5,5-12,21-25` |
| 834×1112 | los cuatro | `3,8,23` | `0-2,5-7,20-23` | `1-9,5-14,21-26` |
| 390×844 | los cuatro | `3,8,23` | `0-2,4-7,16-23` | `1-8,5-13,21-26` |
| T3 1366×768 | los cuatro | `3,8,23` | `0-2,5-6,20-22` | `1-5,5-12,21-25` |

\* En el centro inferior de 1920 el punto a 12 px cae sobre el limbo del planeta (`31,35,49`); a 2 px ya es `1,6,22`. No es una costura del fondo.

**Comprobaciones adicionales:**
- La máscara calculada es `radial-gradient(50% 50%, #000 76%, transparent 92%)`.
- **Resize en vivo 1920 → 390 → 1920:** la máscara se mantiene, hay un solo canvas, los bordes del nuevo tamaño siguen en `1,5,19`–`2,6,22` contra `3,8,23`, y no hay errores de consola.
- **Planeta:** en 1920 y 1366 el planeta queda dentro de la zona opaca en horizontal. En 1366 el limbo inferior entra en la zona de fundido; en 834 y 390 los limbos externos se funden suavemente con el abismo. Es el efecto previsto para unir el Canvas con la página, no un oscurecido general.
- **Luz ambiental:** `attachAmbient` retira la máscara y `detachAmbient` la vuelve a aplicar. Verificado por código; no se abrió el visor para probarlo interactivamente.
- **Cambio de perfil:** no existe cambio en caliente; el perfil se fija al montar. La máscara es relativa al tamaño, así que no depende del perfil.

**Evidencia:** `comparacion-costura-antes-despues.png`, `verificacion-costura.json` y medición propia de esta auditoría.

**Observación:** la máscara también funde el limbo del planeta cuando toca el borde del Canvas. Es intencional y no se considera defecto.

---

## E. Resultado H-02 — Densidad real de estrellas

**Clasificación: RESUELTO.**

**Código:** la probabilidad de estrella es `0.016 × uStarDensity × clusterField`, con `clusterField` entre 0.30 y 1.70. No hay multiplicación de brillo por densidad en las estrellas comunes; el perfil cambia la cantidad.

**Conteo (misma cámara, 1600×900, regiones limpias):**

| Perfil | Estrellas contadas | Ratio medido | Ratio esperado |
|---|---:|---:|---:|
| T0 | 16 | 100 % | 100 % |
| T1 | 13 | 81 % | 75 % |
| T2 | 9 | 56 % | 45 % |
| T3 | 0 | 0 % | 0 % |

- **Subconjuntos:** las 13 estrellas de T1 están presentes en T0 (13/13) y las 9 de T2 en T1 (9/9). Es la misma distribución con menos estrellas, no campos distintos.
- **Distribución:** las agrupaciones del shader se ven como zonas densas y zonas vacías; no hay rejilla uniforme evidente. Los tamaños varían.
- **T3:** cero componentes en las tres regiones.

**Limitación:** la muestra es pequeña (16 estrellas en T0) y el umbral de luminancia puede perder estrellas tenues. La diferencia de T2 (56 % medido frente a 45 % esperado) está dentro del error de muestreo; la fórmula del shader sí es proporcional exacta. No se usó una modificación de brillo como prueba.

**Evidencia:** `densidad-t0/t1/t2-1600x900.png`, recortes `densidad-t*-detalle.png` y `comparacion-densidad-t0-t1-t2.png`.

---

## F. Resultado H-03 — Perfil T3

**Clasificación: RESUELTO.**

- `buildGlobeScene` crea el cielo siempre; `starDensity` es 0 solo para T3.
- T3 conserva el degradado: esquinas del Canvas en `5,11,25` frente al abismo `3,8,23`; la nebulosa sigue en el shader.
- T3 tiene 0 estrellas (conteo de componentes).
- No se destruyen recursos compartidos: el perfil solo cambia un uniform. No hay `dispose` en la ruta de perfil.
- **Volver a T0:** no existe cambio de perfil en caliente. Para volver a T0 hay que recargar; no se puede probar dentro de la misma sesión. Se documenta como limitación de la arquitectura existente, no como regresión.

**Evidencia:** `ambiente-t3-escritorio-1366x768.png` y `ambiente-t3-1600x900.png`.

---

## G. Resultado H-04 — Intensidad del gradiente

**Clasificación: RESUELTO (gradiente).**

**Antes / después en la misma captura 1920×1080:**

| Punto | Antes | Después |
|---|---|---|
| 1750, 300 | `0,53,88` | `1,6,19` |
| 1700, 500 | `0,81,132` | `2,12,31` |
| 1600, 900 | `0,61,111` | `2,8,22` |
| 1800, 700 | `0,57,99` | `2,7,21` |

- En las cuatro resoluciones las esquinas y bordes se mantienen cerca del abismo (`1-9,5-14,21-26`).
- El gradiente no desaparece: las zonas interiores conservan valores superiores al abismo.
- El planeta sigue siendo el elemento de mayor atención.

**Observación R-01:** en 1920 queda una zona azul amplia alrededor del planeta; por ejemplo, `(1500,600) = 0,55,116`. El elemento en ese punto es el canvas. La amplitud supera lo que puede aportar el shader del cielo con la mezcla actual, por lo que se atribuye al halo/bloom del planeta (capa 3), no modificado en 4B-1. No se puede separar su aporte sin ocultar el planeta. Debe evaluarse en 4B-2, donde corresponde el halo.

---

## H. Resultado H-05 — Nebulosidad

**Clasificación: PARCIALMENTE RESUELTO.**

- La capa existe, con tres velos separados del centro y coeficiente máximo `0.075`, por debajo del límite `0.08`. Sin artefactos ni bandas.
- T3 conserva la nebulosa.
- **En las capturas normales no se distingue con seguridad**: el velo se confunde con el halo azul del planeta y con el degradado. Solo en `detalle-nebulosa-realce.png` (contraste 2.6) se aprecia una variación suave.
- No compite con el planeta ni parece una mancha; el problema es el contrario: es demasiado sutil para demostrar su aporte sin realce.

**Impacto:** bajo. La capa está técnicamente presente y respeta el límite, pero no cumple de forma demostrable el objetivo de aportar profundidad perceptible.

**Recomendación:** en 4B-2, con el halo bajo control, subir el contraste de los velos dentro de `0.08` o redistribuirlos; o aceptar explícitamente la sutileza como decisión de dirección.

**Evidencia:** `detalle-nebulosa-t0.png` (render real) y `detalle-nebulosa-realce.png` (solo inspección).

---

## I. Resultado H-06 — Ciclo de vida y recursos

**Clasificación: RESUELTO (con limitación de medición).**

**Código:**
- `rebuildSceneWithClouds` ya no existe. `addCloudLayer` crea solo la capa de nubes, la añade al grupo del planeta y actualiza `cloudMaterial`/`cloudMesh`.
- La llamada está protegida por `!this.sceneRoot.cloudMaterial`: no se añade dos veces.
- La textura de nubes se comparte y se registra una sola vez; no se libera antes de tiempo.
- Geometría, material y mesh de nubes pasan por `ResourceRegistry`.
- No se añaden listeners ni suscripciones. La máscara son propiedades de estilo.
- `dispose()` detiene el bucle, desconecta `ResizeObserver`, quita los listeners del canvas, libera la luz ambiental, los controles, las ventanas de vídeo, la escena (`disposeScene`), el renderer y el canvas.

**Pruebas:**
- Cinco ciclos de recarga: heap `60 401`, `40 554`, `54 603`, `31 714`, `57 084` kB. Sin tendencia creciente; las variaciones son recolección de basura.
- Resize y montaje/desmontaje sin errores de consola.
- Un solo canvas tras resize.

**Limitación:** no se puede leer `renderer.info` desde la página; no hay conteo directo de geometrías/materiales GPU. La ausencia de duplicados se demuestra por la ruta de código, no por un contador de GPU. El heap fluctuante no se usa como prueba única.

**Riesgo residual R-02:** `addCloudLayer` es exportada y no comprueba duplicados por sí misma. Hoy solo se llama bajo la guarda del motor; una llamada futura sin guarda duplicaría la capa.

---

## J. Resultado H-07 — Evidencias

**Clasificación: RESUELTO.**

- Dimensiones reales verificadas: 1920×1080, 1366×768, 834×1112 y 390×844.
- `resultados.json`: `titleDone: true` en las ocho capturas y `title: "Atlas de Luz"`.
- Las capturas se tomaron a las 18:51–18:53 locales, después de la última modificación del producto (18:51). Corresponden a la versión corregida.
- No hay capturas a mitad del typewriter.
- Las comparaciones antes/después usan la evidencia original, que se conserva intacta.
- Las imágenes son legibles y representativas de cada perfil.

**Limitación:** las capturas son estáticas; no documentan interacción, ni móvil en landscape, ni el visor inmersivo.

---

## K. Regresión técnica

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 errores (exit 0) |
| `npx ng build` | Exit 0 |
| `npx ng test --watch=false` | 28 archivos, 206/206 pruebas |

**Advertencias del build y comprobación de que son preexistentes:**

1. Presupuesto inicial: 514.92 kB. `angular.json` fija `maximumWarning: 500kB` y `maximumError: 1MB`. No es un error.
2. Estilos de `atlas-globe.ts`: 7.63 kB. `angular.json` fija `maximumWarning: 4kB` y `maximumError: 8kB`. Mismo valor que la línea base.
3. `suncalc` no es ESM. `package.json` declara `suncalc ^1.9.0`; la advertencia viene de la dependencia.

No hay advertencias nuevas ni pruebas omitidas.

**Otras comprobaciones:**
- Errores de consola: 0 en las capturas y en la prueba de resize.
- Resize: correcto, un canvas, sin desbordamiento (`scrollW`/`scrollH` iguales al viewport).
- Montaje/desmontaje: sin errores; el motor se libera.
- Cambio de perfil: solo al montar; no hay cambio en caliente que probar.
- Regresión visual: las cuatro resoluciones mantienen la composición; el planeta sigue completo en 1920 y 1366, y recortado en 834 y 390 como en la línea base (H-09 heredado, 4B-6).

---

## L. Evidencias visuales

- `evidencia-fase4b-1-correcciones/vista-planetaria-*.png`: cuatro resoluciones, título completo.
- `comparacion-costura-antes-despues.png`: el corte recto desaparece.
- `comparacion-gradiente-antes-despues.png`: el campo azul se reduce de forma clara.
- `comparacion-densidad-t0-t1-t2.png`: menos estrellas por perfil.
- `ambiente-t3-*.png`: T3 con fondo y sin estrellas.
- `detalle-nebulosa-t0.png` y `detalle-nebulosa-realce.png`.
- `verificacion-costura.json` y `resultados.json`.

Las evidencias originales de 4B-1 se conservan sin cambios.

---

## M. Limitaciones pendientes

| Prueba | Estado | Qué falta |
|---|---|---|
| FPS ≥ 30 en T1 con GPU real | **NO VERIFICABLE aquí** | Profiler de GPU y equipo de referencia. SwiftShader no es representativo. |
| `prefers-reduced-motion` interactivo | **NO VERIFICABLE aquí** | Prueba funcional con la preferencia activada. Por código, el motor y el typewrite la respetan. |
| Fallback 2D interactivo | **NO VERIFICABLE aquí** | Prueba con WebGL desactivado. El aviso y el fondo `#030817` existen por código. |
| Cambio de perfil en caliente | **NO VERIFICABLE** | No existe mecanismo; el perfil se resuelve al montar. |
| Luz ambiental / visor inmersivo | **NO VERIFICABLE** | Requiere abrir el visor y reproducir vídeo. La máscara se retira por código al conectar la luz. |
| Recursos GPU | **NO VERIFICABLE** | `renderer.info` no está expuesto en la página. |

---

## N. Riesgos residuales

| ID | Riesgo | Impacto | Tratamiento |
|---|---|---|---|
| R-01 | Halo/bloom azul amplio alrededor del planeta en 1920 | Medio visual | Capa 3, fuera de 4B-1. Evaluar en 4B-2. |
| R-02 | `addCloudLayer` sin guarda propia | Bajo | Mantener la guarda actual; añadir comprobación si se reutiliza. |
| R-03 | Nebulosa solo perceptible con realce | Bajo | Decidir en 4B-2 o aceptar la sutileza. |
| R-04 | Sin cambio de perfil en caliente | Bajo | Comportamiento preexistente; documentado. |
| R-05 | Limbo del planeta difuminado en portrait | Bajo | Efecto intencional de la máscara; vigilar en 4B-6. |
| R-06 | Orden de dibujo de nubes cambió (se añaden después del halo aditivo) | Bajo | No se observó defecto; verificar en la QA visual de 4B-2. |
| R-07 | Coste del shader: un `hash31` adicional por píxel | Bajo | FPS sin medir con GPU real. |

---

## O. Comparación con la primera auditoría

| Aspecto | Primera auditoría | Ahora |
|---|---|---|
| Costura CSS/Canvas | Corte de `(3,8,23)` a `(0,1,50)`, fondo hasta `B=111` | Diferencia de 1–3 niveles en los cuatro bordes |
| Gradiente | `B=88–132` en el fondo lejano | `B=19–31` |
| Densidad | Solo brillo; T2 conservaba ~74 % del conteo | Conteo 100/81/56/0 medido; subconjuntos exactos |
| T3 | Sin cielo | Cielo con abismo, gradiente y nebulosa; 0 estrellas |
| Nebulosa | No perceptible (~3 niveles) | Presente, límite 0.075; aún sutil (parcial) |
| Reconstrucción | Escena completa duplicada al llegar nubes | Capa añadida sin reconstruir |
| Evidencia 1920 | Título a medio typewriter | Título completo |
| Regresión | 0 / 0 / 206 | 0 / 0 / 206 |

---

## P. Veredicto final

# APROBADA CON OBSERVACIONES

**Cumple los criterios esenciales:**
- Continuidad CSS/Canvas verificada en los cuatro bordes, las cuatro resoluciones y tras resize.
- Densidad de estrellas con reducción real de cantidad y distribución orgánica.
- T3 conserva el ambiente base sin estrellas.
- Gradiente profundo y sutil; el azul ya no domina el fondo lejano.
- Sin reconstrucción duplicada de la escena.
- Evidencias completas, con título íntegro y dimensiones correctas.
- Regresión técnica sin cambios: 0 errores, build correcto, 206/206 pruebas.

**Observaciones no bloqueantes:**
1. **H-05 parcialmente resuelto:** la nebulosa no se distingue en capturas normales; solo con realce de contraste.
2. **R-01:** el halo azul amplio del planeta sigue presente en 1920; pertenece a la capa 3 y debe evaluarse en 4B-2.
3. **Validaciones pendientes:** FPS con GPU real, `prefers-reduced-motion`, fallback 2D y luz ambiental interactiva.
4. **Sin cambio de perfil en caliente.**

No se declara aprobada la subfase 4B completa ni se inicia 4B-2. No se modificó el producto. No se realizaron commits, pushes ni despliegues.

**Se detiene la auditoría y se entrega el informe para revisión.**
