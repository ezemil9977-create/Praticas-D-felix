# FASE 4B-2 — PROPUESTA DEL HALO ATMOSFÉRICO
## Atlas de Luz — Prueba A/B causal y propuesta actualizada

**Fecha:** 13 de diciembre de 2026
**Ruta:** `/seccion3`
**Tipo:** Diagnóstico experimental y propuesta. **Sin implementación definitiva.**
**Estado:** PENDIENTE DE AUTORIZACIÓN

---

## A. Diagnóstico inicial y corrección

La propuesta anterior atribuía el halo ancho a la combinación de bloom y glow exterior. **La prueba A/B refuta esa hipótesis.**

El halo azul ancho es el **degradado central del cielo** (`space.ts`), no la atmósfera, no el glow y no el bloom. La atmósfera solo aporta un borde fino y brillante de 15 px en el limbo. El glow aporta una variación pequeña en ese borde. El bloom no aporta nada al campo ancho; solo afecta al brillo de las estrellas.

La confusión anterior tuvo una causa concreta: la medición de 4B-1 tomó el canal azul desde el limbo y encontró una meseta de B≈115. Esa meseta es el cielo. La atmósfera es el pico de B≈171 en los primeros 15 px. Al no separar ambos, se atribuyó al bloom lo que era el fondo.

**Resultado principal:** con atmósfera, glow y bloom apagados, el campo ancho sigue presente con el mismo pico (B=116) y la misma extensión (323 px). La diferencia en la zona del campo es 0.

---

## B. Método de la prueba A/B

### B.1 Instrumentación temporal
Se añadieron banderas de URL en `globe-engine.ts`, solo para el diagnóstico:

- `noglow`: oculta la malla `atlas-glow`.
- `nobloom`: crea el post-proceso sin bloom.
- `norim`: oculta la malla `atlas-atmosphere`.
- `noatmo`: oculta atmósfera y glow.
- `rimlow`: baja `uIntensity` del rim de 0.60 a 0.15.
- Combinaciones con `+`.

La instrumentación se eliminó al terminar. El archivo se restauró desde una copia y se verificó con `cmp` y `md5sum`: **idéntico al original**. No quedan banderas, uniforms ni recursos experimentales.

### B.2 Condiciones fijas
- Cámara inicial, sin interacción: yaw 0.35, pitch 0.12, distancia 2.6, FOV 42°.
- Resolución principal: 1920×1080, perfil T0 (bloom y glow activos).
- Resolución secundaria: 390×844 (T3) y 834×1112 (T2).
- Iluminación: modo En Vivo, hora 00:16–00:25. La posición solar cambia muy poco entre capturas; se registra la hora.
- Exposición, bloom, viñeta y máscara sin cambios.
- Capturas sin realce. La imagen de diferencia ampliada ×8 es evidencia secundaria, no sustituye la percepción normal.

### B.3 Medición
- Canal azul (B) sobre una línea horizontal por el centro del planeta, y=624 en 1920.
- Limbo fijo x=1420, porque la geometría es idéntica en todas las variantes.
- Fondo: mediana de x=1804–1917 (B=23).
- Pico: máximo desde el limbo.
- Extensión: última x con B > fondo+5.
- `r90`: primera x tras el pico con B ≤ fondo + 10 % del exceso.
- Meseta: píxeles con B ≥ 90 % del pico.
- Campo: máximo y meseta en x=1500–1750, lejos del rim.
- Diferencias: media y máximo por canal en campo (1500–1750), rim (1400–1470) y estrellas (100–450, 100–450).

**Limitación:** a 390 y 834 el planeta está recortado y el campo queda detrás o fuera del encuadre. No se puede medir un perfil radial completo en esas anchuras. Se usan como comprobación visual, no como medición principal.

---

## C. Resultados de glow

| Métrica | Referencia | Sin glow | Diferencia |
|---|---:|---:|---:|
| Pico B | 171 | 168 | −3 |
| Pico x | 1427 | 1425 | −2 px |
| Meseta del pico | 15 px | 15 px | 0 |
| Campo B (1500–1750) | 116 | 116 | 0 |
| Extensión | 323 px | 323 px | 0 |
| `r90` | 310 px | 310 px | 0 |
| Diferencia media en campo | — | — | 0.00 |
| Diferencia media en rim | — | — | 4.53 |
| Diferencia media en estrellas | — | — | 0.82 |

**Conclusión:** el glow no genera el campo ancho. Aporta una variación pequeña en el borde (media 4.53, máximo 41). Su retirada no cambia la extensión ni la meseta del cielo.

---

## D. Resultados de bloom

| Métrica | Referencia | Sin bloom | Diferencia |
|---|---:|---:|---:|
| Pico B | 171 | 171 | 0 |
| Meseta del pico | 15 px | 15 px | 0 |
| Campo B | 116 | 116 | 0 |
| Extensión | 323 px | 323 px | 0 |
| `r90` | 310 px | 310 px | 0 |
| Diferencia media en campo | — | — | 0.00 |
| Diferencia media en rim | — | — | 0.23 |
| Diferencia media en estrellas | — | — | 1.38 (máx. 209) |

**Conclusión:** el bloom no contribuye al halo ancho. Su efecto visible está en las estrellas y en un cambio mínimo del borde. Reducir el bloom global no corrige el halo y sí apaga las estrellas.

---

## E. Resultados del rim atmosférico

| Métrica | Referencia | Sin atmósfera | Sin atmósfera y sin bloom | Rim bajo (0.15) |
|---|---:|---:|---:|---:|
| Pico B | 171 | 116 | 116 | 139 |
| Pico x | 1427 | 1422 | 1422 | 1430 |
| Meseta del pico | 15 px | 211 px | 211 px | 18 px |
| Campo B | 116 | 116 | 116 | 116 |
| Extensión | 323 px | 323 px | 323 px | 323 px |
| Diferencia media en campo | — | 0.00 | 0.00 | 0.00 |
| Diferencia media en rim | — | 25.68 | 25.72 | 13.59 |

**Conclusión:** el rim atmosférico es un borde fino de 15 px (0.033 R) con pico B=171. No genera el campo. Al ocultarlo, el pico baja al nivel del cielo (116) y la meseta de 211 px es el propio cielo. Bajar su intensidad a 0.15 reduce el pico a 139 sin tocar el campo.

La atmósfera, por tanto, no es la causa del halo ancho. Su problema es otro: es más visible de día que de noche, y sigue activa en T3, en contradicción con la dirección artística.

---

## F. Interacciones entre efectos

| Combinación | Campo B | Extensión | Lectura |
|---|---:|---:|---|
| Sin atmósfera | 116 | 323 px | El campo no cambia. |
| Sin atmósfera y sin bloom | 116 | 323 px | El campo no cambia. |
| Sin glow y sin bloom | 116 | 323 px | El campo no cambia. |
| Sin atmósfera, sin glow y sin bloom | 116 | 323 px | El campo no cambia. |

- No hay interacción entre bloom, glow y atmósfera en el campo ancho. Los tres son independientes del cielo.
- La única interacción está en el borde: glow + rim suman brillo (171 frente a 168 sin glow).
- El bloom y las estrellas sí interactúan: sin bloom, la diferencia media en la región estelar es 1.38 y el máximo 209.
- **No se puede atribuir el halo a una combinación.** El halo es el cielo.

---

## G. Medición del halo antes y después

### G.1 Antes (referencia T0, 1920×1080)

| Elemento | Valor |
|---|---:|
| Fondo lejano | B=23 |
| Pico del borde | B=171 en x=1427 |
| Anchura del borde | 15 px (0.033 R) |
| Campo de cielo | B=116 |
| Meseta del campo | 182 px |
| Extensión total | 323 px (0.70 R) |
| `r90` | 310 px (0.67 R) |
| Radio aparente | ≈460 px |

### G.2 Después de ocultar atmósfera y glow

| Elemento | Valor |
|---|---:|
| Pico | B=116 (el cielo) |
| Meseta | 211 px |
| Extensión | 323 px (0.70 R) |
| `r90` | 318 px (0.69 R) |
| Diferencia en campo | 0 |

La extensión y el pico del campo no cambian. Solo desaparece el borde fino.

### G.3 Corrección de la lectura de 4B-1
La meseta de B≈115 medida en 4B-1 era el cielo. El pico de B≈171 en los primeros píxeles era la atmósfera. La conclusión anterior («bloom + glow») queda corregida por esta prueba.

---

## H. Resoluciones probadas

| Resolución | Perfil | Resultado |
|---|---|---|
| 1920×1080 | T0 | Medición completa. Campo 323 px, pico 116, borde 171/15 px. |
| 834×1112 | T2 | El planeta está recortado. El campo azul sigue visible sin atmósfera; no se puede medir un perfil completo. |
| 390×844 | T3 | El planeta llena el ancho y el campo queda detrás. No hay halo visible en el fondo. No medible. |

**Limitación:** la prueba cuantitativa es de escritorio. En móvil el encuadre recorta el planeta y el halo no se puede aislar. La comprobación visual confirma que el campo no depende de la atmósfera.

---

## I. Contradicción día/noche y T3

### I.1 Lo que dice la dirección
- **Día:** atmósfera discreta, integración natural con el Sol, sin halo azul uniforme.
- **Atardecer:** transición perceptible, mayor riqueza de color en el limbo.
- **Noche:** rim atmosférico más visible, iluminación controlada y coherente con el Sol, sin anillo uniforme artificial.
- **T3:** atmósfera visualmente desactivada; el cielo, el abismo y la nebulosa permanecen; no destruir recursos compartidos.

### I.2 Lo que hace el código
- `alpha = halo * 0.60 * (0.04 + 0.96 * daySide + 0.30 * back * dusk)`.
- La atmósfera es **más visible de día** (0.96) que de noche (0.04). Es lo contrario de la dirección.
- La atmósfera **sigue activa en T3**. `quality.ts` apaga bloom y glow, pero no el rim.
- El cielo tiene un **degradado central constante** (`centerGlow * 0.15`) que produce un halo azul uniforme en todos los modos, también de día. Eso contradice «día sin halo azul uniforme».

### I.3 Contradicciones documentales
- 4A-R, D.4: atmósfera más visible de noche, opacidad 0.15–0.25, desactivada en T3.
- 4A-R1: capa 3, rim glow cyan; no repite la regla día/noche.
- Código: dominio diurno, activo en T3, intensidad aditiva 0.60.
- La opacidad 0.15–0.25 de D.4 no es comparable con el alpha aditivo 0.60; son unidades distintas. La traducción requiere una prueba visual, no una sustitución directa.

**Decisión necesaria:** mantener la dirección de 4A-R (noche más visible, T3 apagado) o cambiarla. La propuesta sigue la dirección que indicó el responsable: día discreto, atardecer rico, noche visible, T3 apagado.

---

## J. Comportamiento propuesto para T0–T3

| Perfil | Cielo | Atmósfera | Glow | Bloom |
|---|---|---|---|---|
| T0 | Sin disco azul central; abismo y nebulosa | Fuerza 1.0, sutil de día, visible de noche | Reducido o retirado | Sin cambios |
| T1 | Igual, algo más contenido | Fuerza 0.85 | Reducido | Sin cambios |
| T2 | Igual | Fuerza 0.35–0.55 | Sin glow | Sin bloom |
| T3 | Abismo y nebulosa, sin halo | **Apagada** (fuerza 0.0) | Sin glow | Sin bloom |

La atmósfera se apaga en T3 sin destruir la malla ni los recursos. Se oculta o se pone su fuerza a cero; el registro de recursos sigue igual.

---

## K. Dirección artística definitiva recomendada

1. **Día:** el planeta flota en el abismo. Sin disco azul de fondo. La atmósfera es un borde fino, apenas perceptible, coherente con la luz solar.
2. **Atardecer:** el limbo gana riqueza de color (hielo, dorado, océano). La transición es perceptible, no un anillo.
3. **Noche:** el rim es más visible que de día, sobre todo en el lado nocturno y el terminador. No hay anillo completo ni halo uniforme.
4. **T3:** sin atmósfera. El cielo, el abismo y la nebulosa sostienen la escena.
5. **Nebulosa:** se mantiene por debajo de 0.08. Al retirar el disco azul, gana presencia sin subir opacidad. Esto prepara H-05, no lo cierra.

---

## L. Alternativa técnica recomendada

### L.1 Alternativa C — Contención del degradado central del cielo (principal)
**Qué:** reducir o retirar `centerGlow` en `space.ts`.

- `centerGlow = smoothstep(1.20, 0.0, centerDist)` y `mix(abismo, oceanDeep, centerGlow * 0.15)`.
- El peso 0.15 lleva el azul a B≈116 en el centro. Es el campo de 323 px.
- Propuesta: bajar el peso a 0.02–0.04 y, si hace falta, ampliar el degradado (`smoothstep(1.6, 0.0, ...)`) para que no quede un borde visible. También es válido retirar el `centerGlow` y dejar solo el abismo y la nebulosa.
- No se sube la nebulosa en 4B-2.

**Archivos:** `space.ts`.
**Coste:** nulo; es un cambio de constantes del shader.
**Riesgo:** el fondo puede quedar más plano; la nebulosa puede ganar protagonismo. Se mide.

### L.2 Alternativa B — Atmósfera acoplada al Sol y por perfil (complementaria)
**Qué:** mantener la malla y cambiar la distribución y la fuerza.

- Alpha con peso nocturno y transición en el terminador, no un anillo uniforme.
- `uHaloStrength` por perfil: T0 1.0, T1 0.85, T2 0.35–0.55, T3 0.0.
- `uHdrCap` para que el borde no alimente el bloom.
- Glow exterior a escala 1.05 e intensidad 0.015, o retirado.

**Archivos:** `globe-material.ts`, `scene-builder.ts`, `quality.ts`.
**Coste:** unas pocas operaciones ALU; sin pases nuevos.
**Riesgo:** bandas por el techo; noche demasiado apagada o demasiado artificial.

### L.3 Alternativa A — Bloom global (no recomendada)
La prueba muestra que el bloom aporta 0 al campo y solo afecta a las estrellas. Reducirlo no corrige el halo y degrada el cielo. **No se recomienda.** Solo se consideraría si una prueba futura mostrara lo contrario.

### L.4 Combinación recomendada
**C + B.** C elimina el halo ancho; B ajusta el borde a la dirección artística. A no se usa.

---

## M. Parámetros iniciales sugeridos

| Parámetro | Actual | Propuesto inicial | Nota |
|---|---:|---:|---|
| `centerGlow` (peso) | 0.15 | 0.02–0.04 | Estudio; medir el campo resultante. |
| `centerGlow` (radio) | 1.20 | 1.20–1.60 | Si se baja el peso, ampliar evita un borde. |
| Nebulosa | 0.075 | 0.075 | Sin cambios en 4B-2. |
| `uHaloStrength` T0 | 1.0 fijo | 1.0 | Estudio. |
| `uHaloStrength` T1 | 1.0 fijo | 0.85 | Estudio. |
| `uHaloStrength` T2 | 1.0 fijo | 0.35–0.55 | Estudio. |
| `uHaloStrength` T3 | 1.0 fijo | 0.0 | Dirección: apagada. |
| `uNightFloor` | 0.04 | 0.01–0.03 | Menos suelo nocturno. |
| `uForward` | 0.30 | 0.15–0.30 | Dispersión en el terminador. |
| `uHdrCap` | — | Bajo el umbral 0.72 | Evita alimentar el bloom. |
| Glow escala | 1.08 | 1.05 | o retirar. |
| Glow intensidad | 0.05 | 0.015 | o retirar. |
| Bloom | 0.55 / 0.72 | Sin cambios | No es la causa. |

Los valores T0 1.0, T1 0.85 y T2 0.55 son puntos de estudio, no parámetros aprobados. T3 debe ser 0.0 según la dirección.

---

## N. Archivos que se modificarían en la implementación

| Archivo | Cambio |
|---|---|
| `src/app/pages/seccion3/atlas/engine/space.ts` | Peso y radio del degradado central; sin tocar estrellas ni nebulosa. |
| `src/app/pages/seccion3/atlas/engine/globe-material.ts` | Alpha nocturno, techo HDR, uniforms de perfil. |
| `src/app/pages/seccion3/atlas/engine/scene-builder.ts` | Fuerza por perfil y escala del glow. |
| `src/app/pages/seccion3/atlas/engine/quality.ts` | Campo de fuerza de halo por perfil. |
| `src/app/pages/seccion3/atlas/engine/post-processing.ts` | **No** en la primera iteración. |

**No se modificarían:** superficie, nubes, geografía, etiquetas, interfaz, portal, navegación, catálogo, vídeos, `/seccion1` ni `/seccion2`.

---

## O. Criterios de aceptación medibles

Protocolo: captura estática, cámara fija, misma hora, 1920×1080 T0. Perfil radial en 8 sectores. Fondo local a 1.5–2 R.

| # | Criterio | Objetivo |
|---|---|---|
| 1 | Pico del campo de cielo | ≤70 B (base 116; exceso ≤50 %) |
| 2 | Extensión del campo | ≤160 px / 0.35 R (base 323 px / 0.70 R) |
| 3 | `r90` | ≤140 px (base 310 px) |
| 4 | Meseta del campo | ≤40 px (base 182 px) |
| 5 | Borde atmosférico | Anchura ≤0.05 R; pico 120–150 B |
| 6 | Día | Sin disco azul; a 1.2 R, diferencia ≤5/255 con el fondo lejano |
| 7 | Noche | Rim visible; lado antisolar ≤25 % del lado solar |
| 8 | T3 | Atmósfera apagada; cielo y nebulosa presentes; sin destruir recursos |
| 9 | Nebulosa | Visible en recorte normal; opacidad ≤0.08; H-05 se reevalúa |
| 10 | Estrellas | Diferencia media ≤2/255 frente a la base; bloom sin cambios |
| 11 | Planeta | Histograma de superficie ≤2 % de diferencia |
| 12 | Resoluciones | 1920, 1366, 834, 390; campo normalizado ±10 %; 390 solo visual |
| 13 | Rendimiento | Sin pases nuevos; draw calls +0; FPS con GPU real pendiente |
| 14 | Regresión | `tsc`, build y 206 pruebas en verde |

Los objetivos 1–4 son propuestas basadas en la medición actual. Deben aprobarse antes de implementar.

---

## P. Riesgos y regresiones posibles

1. **Fondo plano:** al retirar el disco azul, el abismo puede quedar vacío. La nebulosa y las estrellas deben sostenerlo.
2. **Nebulosa demasiado visible:** al bajar el halo, la nebulosa gana presencia. No subir su opacidad; medir.
3. **Noche artificial:** un rim nocturno fuerte puede parecer un anillo. Medir la asimetría y la transición.
4. **T3 sin atmósfera:** el limbo puede quedar duro. Verificar el borde del planeta.
5. **Banding:** el techo HDR puede introducir escalones. Usar rodilla suave y verificar.
6. **FPS:** no se puede medir con GPU real en este entorno.
7. **Móvil:** el encuadre recorta el planeta; la medición del halo no es posible a 390.
8. **Documentación:** D.4 sigue contradiciendo el código. Hay que actualizarla o derogarla.

---

## Q. Plan de implementación

1. **Cielo:** bajar el peso del degradado central en `space.ts`; capturar y medir el campo.
2. **Atmósfera:** alpha nocturno, techo HDR y fuerza por perfil; T3 a 0.
3. **Glow:** reducir o retirar; verificar el borde.
4. **Medición:** 1920, 1366, 834 y 390; perfil radial y comparación con la base.
5. **QA:** resize, modos de luz, luz ambiental, reduced-motion, fallback 2D, recursos y regresión.
6. **Auditoría:** revisar H-05 y la dirección día/noche con evidencia.

Cada paso con captura y medición. Sin nuevos renderers, loops ni tickers.

---

## R. Decisiones pendientes de autorización

1. Aprobar **C** (contención del cielo) como corrección principal del halo.
2. Aprobar **B** (atmósfera nocturna y por perfil) como complemento.
3. Confirmar **T3 sin atmósfera**.
4. Confirmar la dirección: día discreto, atardecer rico, noche visible.
5. Aprobar o ajustar los objetivos de la sección O.
6. Establecer la línea base de FPS con GPU real.
7. Actualizar o derogar D.4 en la documentación.

---

## Evidencias

**Capturas reales del producto (nuevas, en `evidencia-fase4b-2-propuesta/ab/`):**
- `ref-1920x1080.png`, `noglow-1920x1080.png`, `nobloom-1920x1080.png`, `norim-1920x1080.png`, `noatmo-1920x1080.png`, `noatmo_nobloom-1920x1080.png`, `noglow_nobloom-1920x1080.png`, `norim_nobloom-1920x1080.png`, `rimlow-1920x1080.png`.
- `ref-390x844.png`, `noatmo-390x844.png`, `noatmo_nobloom-390x844.png`.
- `ref-834x1112.png`, `noatmo-834x1112.png`, `noatmo_nobloom-834x1112.png`.
- `restauracion-1920x1080.png` (escena restaurada, sin banderas).
- `comparativa-ref-vs-noatmo-1920.png`, `ref-1920-recorte.png`, `noatmo-1920-recorte.png`.
- `diferencia-ref-noatmo-x8.png` (diferencia ampliada ×8; evidencia secundaria).
- `mediciones-ab.json`, `capturas-meta.json`.

**Evidencias originales (no sobrescritas):**
- `concepto-alternativa-a-atmosfera-contenida.jpg`, `concepto-alternativa-b-atmosfera-solar.jpg` (estudios de IA, no capturas).
- `diagnostico-halo-actual-1920.png` (recorte del campo de cielo, no del rim).
- `mediciones-halo.json` (medición de 4B-1; su atribución al bloom queda corregida).

---

## Confirmaciones

- **No se implementó** la solución de 4B-2.
- **No se modificó permanentemente** ningún shader, geometría, portal, interfaz, navegación, catálogo, vídeo, `/seccion1` ni `/seccion2`.
- La instrumentación temporal se eliminó y `globe-engine.ts` quedó idéntico al original (`cmp` y `md5sum`).
- No quedan banderas, uniforms, listeners ni recursos experimentales.
- Un canvas y un renderer por montaje (verificado en las capturas: `canvases=1`).
- **Regresión:** `tsc --noEmit` OK, `ng build` OK, `ng test --watch=false` 206/206. Tres advertencias preexistentes (presupuesto de bundle, presupuesto SCSS y `suncalc` CommonJS).
- **No hubo commits, pushes ni despliegues.**

**Se detiene el trabajo y se espera autorización expresa.**
