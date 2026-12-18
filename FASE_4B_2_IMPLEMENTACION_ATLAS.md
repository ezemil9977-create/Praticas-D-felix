# FASE 4B-2 — IMPLEMENTACIÓN CONTROLADA
## Atlas de Luz — Corrección del halo atmosférico (C + B)

**Fecha:** 13 de diciembre de 2026
**Ruta:** `/seccion3`
**Tipo:** Implementación de la etapa 1 (cielo) y detención documentada.
**Estado:** ETAPA 1 NO VALIDADA. ETAPA 2 NO INICIADA. PENDIENTE DE AUTORIZACIÓN.

---

## A. Resumen de la entrega

Se autorizó la dirección **C + B**: corregir el degradado central del cielo (C) y refinar la atmósfera por perfil (B).

**Resultado:** C se aplicó en el rango autorizado (`centerGlow` 0.15 → 0.03), pero **no alcanza los criterios de aceptación**. La causa es otra: el campo azul no lo produce `centerGlow`. Lo produce el **color base del cielo**, que está escrito en sRGB y se usa como lineal. La medición lo demuestra: al bajar `centerGlow` a 0 el campo sigue en B=99 de 116 iniciales, y sin la máscara CSS el cielo entero mide B≈91–103.

Según el apartado 2 de la autorización («si no se alcanzan los criterios, detenerse y documentar la causa antes de modificar otros parámetros»), **no se tocó ningún otro parámetro**. Por tanto la etapa 2 (atmósfera) no se inició: la autorización la condiciona a validar la etapa 1.

---

## B. Estado original

| Elemento | Valor antes de la implementación |
|---|---|
| `centerGlow` (peso) | `0.15` en `space.ts` |
| Cielo | `mix(#030817, #082C43, centerGlow * 0.15)` |
| Fondo azul medido (1920, T0) | pico B=116; meseta 182 px; extensión 323 px (0.70 R); `r90` 310 px |
| Borde atmosférico | pico B=171; anchura 15 px (0.033 R) |
| Atmósfera | `uIntensity` 0.60, alfa diurno 0.96 / nocturno 0.04, activa en T3 |
| Glow exterior | escala 1.08, `uIntensity` 0.05 |

Referencia de esta tabla: `evidencia-fase4b-2-propuesta/ab/ref-1920x1080.png` (captura real anterior, no sobrescrita).

---

## C. Cambio aplicado (etapa 1)

`src/app/pages/seccion3/atlas/engine/space.ts`:

```glsl
float centerGlow = smoothstep(1.20, 0.0, centerDist);
vec3 col = mix(abismo, oceanDeep, centerGlow * 0.03);   // antes 0.15
```

Se añadió un comentario que explica el peso bajo y su motivo. No se tocaron:

- el gradiente abisal ni su radio (`smoothstep(1.20, 0.0, ...)`);
- la nebulosa (opacidad máxima 0.075);
- la distribución, cantidad y brillo de las estrellas;
- el bloom, el post-proceso, la atmósfera, el glow, la geometría y la interfaz.

---

## D. Mediciones antes / después

Protocolo exacto de la propuesta (B.3): canal azul sobre y=624, limbo fijo x=1420, fondo mediano en x=1804–1917, pico desde el limbo, extensión como última x con B > fondo+5, `r90` como primera x tras el pico con B ≤ fondo + 10 % del exceso, meseta como píxeles con B ≥ 90 % del pico, campo como máximo y meseta en x=1500–1750. Captura estática, cámara inicial, 1920×1080, perfil T0, fecha 2026-12-13, 00:16 UTC.

| Métrica | Referencia (0.15) | Implementado (0.03) | Diagnóstico (0.00) | Objetivo |
|---|---:|---:|---:|---:|
| Pico del campo (B) | 116 | 103 | 99 | ≤70 |
| Meseta del campo (px) | 182 | 133 | 133 | ≤40 |
| Extensión (px) | 323 | 321 | 321 | ≤160 (0.35 R) |
| `r90` (px) | 310 | 307 | 306 | ≤140 |
| Pico del borde (B) | 171 | 166 | 164 | 120–150 |
| Anchura del borde (px) | 15 | 15 | 15 | ≤0.05 R |

**Lectura:** el peso 0.15 → 0.03 baja el campo 13 B (116 → 103). Llevarlo a 0 lo baja 17 B más, hasta 99. Es decir, `centerGlow` aporta como máximo **17 de los 116 B**. Los otros 99 B son el resto del cielo.

**Ningún criterio 1–4 se cumple.** Extensión y `r90` no cambian porque los marca la máscara CSS del canvas, no el shader.

---

## E. Causa comprobada

### E.1 El color base del cielo está en sRGB pero se usa como lineal

`abismo = vec3(0.0118, 0.0314, 0.0902)` son los componentes de `#030817` divididos por 255. En un `ShaderMaterial` esos números son **lineales**. Tras ACES y la codificación sRGB del pase final, el B lineal 0.0902 se muestra alrededor de B=99, no en B=23. El comentario del shader dice `#030817`, pero el resultado en pantalla es un azul bastante más claro.

### E.2 El campo es uniforme en todo el cielo

Prueba: se quitó temporalmente la máscara CSS del canvas y se capturó la escena (1920×1080, T0, 00:16 UTC, `centerGlow` 0.03). Resultado:

| Punto | x, y | B medido |
|---|---|---:|
| Arriba del planeta | 1450, 300 | 98 |
| Abajo del planeta | 1450, 900 | 95 |
| Esquina superior derecha | 1700, 400 | 94 |
| Esquina inferior derecha | 1700, 850 | 91 |
| Limbo derecho | 1500, 540 | 103 |
| Borde del canvas | 1700, 540 | 102 |

El cielo es un campo casi uniforme de B≈95. La forma de «disco con halo» la crea la **máscara radial CSS** (`radial-gradient(50% 50%, #000 76%, transparent 92%)`), que funde el canvas hacia el fondo de la página. El canvas mide 1728×848 en x=96, y=199.66.

Evidencia: `diagnostico-sin-mascara-css-1920x1080.png`.

### E.3 Consecuencia

El halo ancho no se corrige con `centerGlow`. Se corrige bajando el valor lineal del abismo (o convirtiendo la paleta del cielo de sRGB a lineal). Eso es «otro parámetro» y la autorización prohíbe tocarlo sin detenerse y documentar.

La atribución de la propuesta («el halo es el degradado central») queda **corregida por la medición**: el halo es el color base del cielo. La atribución anterior de 4B-1 («bloom + glow») ya estaba descartada y sigue descartada.

---

## F. Cambio atmosférico (etapa 2)

**No ejecutado.** La autorización dice: «Solo después de validar la etapa 1». La etapa 1 no se validó.

Por tanto, los parámetros de atmósfera **siguen como estaban**:

| Parámetro | Valor actual |
|---|---|
| `uIntensity` rim | 0.60 |
| `uPower` | 6.0 |
| Alfa | `halo * uIntensity * (0.04 + 0.96 * daySide + 0.30 * back * dusk)` |
| T0–T3 | sin fuerza por perfil; el rim está activo en T3 |
| Glow | escala 1.08, intensidad 0.05 |
| `ATMOSPHERE_SCALE` | 1.035 |

No se modificaron `globe-material.ts`, `scene-builder.ts` ni `quality.ts`.

---

## G. Comparación día / atardecer / noche (estado actual)

Capturas reales, 1920×1080, T0, fecha 2026-12-13, `centerGlow` 0.03. Medición en el limbo derecho (y=624, limbo x=1420).

| Modo | Hora UTC | Pico del borde (B) | Anchura del borde | Pico del campo (B) | Lectura |
|---|---:|---:|---:|---:|---|
| Día | 12:00 | 157 | 2 px | 103 | Borde presente; campo azul sin cambios. |
| Atardecer | 21:30 | 104 | 210 px | 103 | El borde casi desaparece: pico igual al cielo. |
| Noche | 04:00 | 183 | 7 px | 103 | Borde más visible que de día. |

Observaciones:

- El campo azul es **idéntico en los tres modos** (103 B, meseta 133 px). Es cielo, no iluminación.
- El borde atmosférico **no responde como pide la dirección**: en el atardecer es casi invisible y de noche es más fuerte que de día. La asimetría depende de la geometría del limbo frente al Sol, no de una regla artística.
- El rim sigue activo en T3 porque `quality.ts` no lo apaga.

Capturas: `dia-1920x1080.png`, `atardecer-1920x1080.png`, `noche-1920x1080.png`.

---

## H. Resultados responsive

**No ejecutados.** Son parte de la etapa 3, que sigue a la validación de la etapa 1. Solo se capturó 1920×1080.

Pendiente cuando se autorice: 1366×768 (T1), 834×1112 (T2), 390×844 (T3), resize, montaje y desmontaje, un canvas por montaje y consola sin errores.

---

## I. Regresión técnica

| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit` | OK (`TSC_EXIT=0`) |
| `npx ng build` | OK (`BUILD_EXIT=0`) |
| `npx ng test --watch=false` | OK (`TEST_EXIT=0`), 28 archivos y 206/206 pruebas |

Advertencias del build: las tres preexistentes (presupuesto inicial de bundle 514.92/500 kB, presupuesto SCSS del componente `atlas-globe.ts` 7.63/4 kB y `suncalc` CommonJS). Ninguna es nueva.

En las capturas: `canvases=1`, `atlasCanvases=1`, `ready=true`, consola sin errores (`consola.json` vacío).

---

## J. Riesgos y limitaciones

1. **Corrección incompleta:** la etapa 1 autorizada no resuelve el halo ancho. El campo queda en 103 B y la extensión en 321 px.
2. **Criterios no alcanzables con el parámetro autorizado:** el mínimo posible de `centerGlow` (0) deja el campo en 99 B, por encima del objetivo de 70.
3. **Atmósfera sin cambios:** sigue el comportamiento contrario a la dirección (más visible de día, activa en T3, débil en el atardecer).
4. **Medición dependiente de la máscara CSS:** el «fondo» de la medida (B=23) es la página fuera del canvas, no el cielo. Cualquier criterio basado en ese fondo mide también la máscara.
5. **FPS con GPU real:** no medible en este entorno.
6. **Perfil T0:** se obtuvo con 16 núcleos y 1920 px. En máquinas con menos núcleos el mismo ancho cae a T1.

---

## K. Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/app/pages/seccion3/atlas/engine/space.ts` | Peso de `centerGlow` 0.15 → 0.03 y comentario del motivo. |

Añadidos (documentación y evidencias), sin tocar código:

- `FASE_4B_2_IMPLEMENTACION_ATLAS.md`
- `evidencia-fase4b-2-implementacion/` con las capturas y mediciones.

**No se modificaron:** geometría, texturas, geografía, fronteras, marcadores, catálogo, vídeos, portal, vista previa, interfaz, navegación, `/seccion1`, `/seccion2`, `globe-material.ts`, `scene-builder.ts`, `quality.ts`, `post-processing.ts`.

---

## L. Evidencias

Carpeta: `evidencia-fase4b-2-implementacion/`

| Archivo | Qué muestra |
|---|---|
| `cielo-003-1920x1080.png` | Estado implementado (0.03), 00:16 UTC. |
| `diagnostico-cielo-000-1920x1080.png` | Diagnóstico con `centerGlow` = 0: el campo sigue en 99 B. |
| `diagnostico-sin-mascara-css-1920x1080.png` | Cielo sin máscara CSS: campo uniforme B≈95. Prueba de la causa. |
| `comparativa-ref-015-vs-003-limbo.png` | Recorte del limbo derecho: antes (0.15) a la izquierda, después (0.03) a la derecha. |
| `dia-1920x1080.png`, `atardecer-1920x1080.png`, `noche-1920x1080.png` | Los tres modos de luz con el cambio aplicado. |
| `mediciones-etapa1.json` | Mediciones completas (fondo, pico, extensión, `r90`, meseta, campo, 8 sectores). |
| `capturas-meta.json`, `consola.json` | Condiciones de captura, un canvas, consola sin errores. |

Las capturas originales de la propuesta no se sobrescribieron.

---

## M. Confirmaciones

- Se modificó **un solo** parámetro de producto: el peso de `centerGlow` (0.15 → 0.03), dentro del rango autorizado.
- No se modificó ningún otro parámetro, archivo de motor, geometría, interfaz, navegación, catálogo, vídeo, portal, `/seccion1` ni `/seccion2`.
- No se creó ningún renderer, render loop ni ticker.
- No se inició la etapa 2 ni las fases 4B-3 o 4B-4.
- No hubo commits, pushes ni despliegues.
- No se declara la fase aprobada.

---

## N. Decisión que se solicita

Para cumplir los criterios 1–4 hace falta autorizar un cambio distinto del peso de `centerGlow`. La opción con evidencia es:

**C′ — paleta del cielo en lineal.** Convertir los literales de `space.ts` de sRGB a lineal (abismo, océano profundo, tinte de nebulosa y tintes de estrellas). Mantiene el gradiente, el fondo, la nebulosa y las estrellas, y devuelve el abismo a su `#030817` previsto (B≈25 en pantalla). Con eso, el campo, la extensión y el `r90` deberían bajar muy por debajo de los objetivos; se medirá con el mismo protocolo.

Alternativa más conservadora: bajar solo el valor lineal del abismo hasta que el campo quede en ≤70 B, sin tocar el resto de la paleta.

Después de validar C′ se podría autorizar la etapa 2 (atmósfera por perfil y T3 apagado), que hoy sigue pendiente.

**Se detiene el trabajo y se espera la auditoría y la autorización expresa.**
