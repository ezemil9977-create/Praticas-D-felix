# FASE 4 — PROPUESTA DE EXPERIENCIA SOLAR
## ATLAS DE LUZ · `/seccion3`

**Fecha:** 12 de diciembre de 2026  
**Ruta:** `/seccion3` (Atlas de Luz)  
**Tipo:** investigación, diagnóstico, diseño y planificación. **No se ha modificado ningún archivo del producto.**  
**Base:** Fases 1, 2, 3A, 3B cerradas; `REAUDITORIA_CIERRE_FASE_3B_ATLAS.md`; código de `src/app/pages/seccion3`.  
**Estado:** propuesta a la espera de revisión y aprobación expresa del responsable del proyecto. No autoriza implementación.

---

## A. Objetivo y visión artística

### A.1 Objetivo

Diseñar y documentar la propuesta técnica, visual y funcional de la Fase 4 de Atlas de Luz: EXPERIENCIA SOLAR. El objetivo es convertir Amanecer, Atardecer y Anochecer en tres experiencias planetarias visualmente diferenciadas, coherentes con la identidad artística aprobada en las Fases 2 y 3.

### A.2 Visión artística

La luz solar es el elemento narrativo central. El planeta no cambia de forma; cambia de luz. Cada modo debe transmitir una sensación distinta:

- **Amanecer:** el nacimiento de la luz. Oscuridad que se retira, resplandor que aparece, horizonte que se enciende.
- **Atardecer:** la retirada de la luz. Luz dorada que se alarga, sombras que crecen, noche que emerge.
- **Anochecer:** la noche como protagonista. Oscuridad profunda, ciudades que brillan, atmósfera fría, espacio cercano.

La experiencia debe sentirse como un fenómeno planetario, no como un filtro de color sobre la misma imagen. Los tres modos deben reconocerse visualmente sin depender de leer su nombre.

### A.3 Lo que no se quiere

- Una simple modificación de saturación o temperatura de color.
- Un filtro azul uniforme sobre el planeta.
- Una esfera completamente negra en modo noche.
- Efectos visuales que oculten defectos técnicos.
- Recuperar la estética de Explora RD o convertir Atlas en agencia turística.

### A.4 Identidad que se conserva

Espacio profundo abisal `#030817`, océano profundo `#082C43`, energía oceánica `#087E91`, bioluminiscencia `#39D6D0`, hielo `#A7DCE5`, dorado solar `#D4A857`, Tierra como protagonista, Space Grotesk, interfaz minimalista y elegante.

---

## B. Estado actual de la experiencia solar

### B.1 Lo que existe hoy

- **Motor astronómico propio** (`solar-engine.ts`): NOAA + SunCalc, detrás de una interfaz. Calcula `sunDir` global y fase local por punto. Sin red ni reloj propio: todo depende de `instant`.
- **Un único reloj** (`TimeController`): `simTime` en UTC, `mode` de afinidad de luz, `isLive`. Un ticker GSAP en el shell.
- **Modos de luz** (`LightMode`): `live`, `sunrise`, `sunset`, `night`. Cuatro botones en la interfaz.
- **Clasificador de fase** (`light-classifier.ts`): `night`, `blue-hour`, `sunrise`, `golden-hour`, `day`, `sunset` según elevación solar real y tendencia (rising).
- **Puente** (`AtlasBridgeService`): `setSimTime` escribe `sunDir` en el motor; `setMode` solo guarda la afinidad, no altera el Sol.
- **Shaders** (`globe-material.ts`, `cloud-layer.ts`): responden a `uSunDir`. Terminador suave, crepúsculo cálido, specular oceánico, luces urbanas, bioluminiscencia, energía oceánica, hielo atmosférico. `uNightIntensity` fijo en 1.35.
- **Postprocesado** (`post-processing.ts`): ACES, bloom, viñeta, exposición/saturación/contraste fijos.
- **Espacio** (`space.ts`): estrellas discretas, sin uniforms.

### B.2 Lo que NO existe hoy

- No hay uniforms de "modo" ni de "experiencia" en los shaders.
- No hay parámetros que varíen por modo (tintes, intensidades, post).
- No hay animación de transición entre modos: al cambiar de modo solo cambia la afinidad y, si se sale de "En vivo", se congela el instante actual.
- No hay un instante representativo por modo (amanecer/atardecer/noche) calculado para el destino activo.
- El terminador sigue siempre al `simTime` real o congelado; no se interpola al cambiar de modo.
- No hay indicador visual de modo activo más allá del botón resaltado.

### B.3 Diagnóstico clave

Los modos actuales son **afinidades de luz**, no experiencias visuales diferenciadas. El shader no sabe qué modo está activo. La diferencia visual entre "Amanecer" y "Atardecer" hoy solo existe si el `simTime` congelado cae naturalmente en esa fase solar. Por tanto, la Fase 4 debe añadir una capa de **parámetros de experiencia** que se interpolan según el modo, sin romper el modelo astronómico.

---

## C. Auditoría de la iluminación existente

### C.1 Iluminación solar

| Elemento | Estado | Archivo |
|---|---|---|
| Vector solar global (`sunDir`) | Implementado, único | `solar-engine.ts` → `sunDirectionForInstant` |
| Escritura en uniforms | Implementado | `sun-light.ts` → `applySunDirection` (surface, atmosphere, glow, clouds) |
| Fase local por punto | Implementado | `light-classifier.ts` |
| Altitud/azimut locales | Implementado | `solar-engine.ts` → `localSun` (SunCalc) |
| Salida/puesta | Implementado | `solar-engine.ts` → `sunTimes` |
| Hora local con zona IANA | Implementado | `solar-engine.ts` → `localTimeLabel` |

### C.2 Superficie terrestre

| Elemento | Estado | Detalle |
|---|---|---|
| Máscara océano | Implementado | Derivada del color diurno |
| Relieve sutil | Implementado | `uRelief`, solo en T0/T1 |
| Terminador suave | Implementado | `smoothstep(-0.08, 0.09, ndl)` |
| Banda de crepúsculo | Implementado | `dusk` |
| Iluminación difusa | Implementado | `lit = pow(diffuse, 0.82)` |
| Energía oceánica diurna | Implementado (Fase 3B) | `dayCol += oceanEnergy * ocean * ...` |
| Limb darkening | Implementado (Fase 3B) | `0.85 + 0.15 * pow(...)` |
| Especular oceánico (Blinn-Phong) | Implementado | Dorado solar |
| Base nocturna | Implementado | `vec3(0.005, 0.008, 0.016)` + luces |
| Luces urbanas | Implementado | `nightTex * 0.20 + nightTex * nightTex * uNightIntensity` |
| Bioluminiscencia | Implementado (Fase 3B) | Costas, selectiva, solo de noche |
| Energía oceánica crepuscular | Implementado (Fase 3B) | `dusk * 0.10` |

### C.3 Atmósfera

| Elemento | Estado | Detalle |
|---|---|---|
| Rim atmosférico | Implementado | `uPower`, `uIntensity` |
| Mezcla día/noche | Implementado | `daySide = smoothstep(-0.28, 0.42, ndl)` |
| Crepúsculo atmosférico | Implementado | `dusk` cálido |
| Dispersión hacia adelante (back) | Implementado | Dorado solar |
| Energía oceánica (crepúsculo) | Implementado (Fase 3B) | `dusk * 0.20` |
| Bioluminiscencia (borde nocturno) | Implementado (Fase 3B) | `pow(rim,3)*(1-daySide)*0.12` |
| Haze diurno (hielo) | Implementado (Fase 3B) | `pow(rim,2)*daySide*0.08` |
| Alpha dependiente del día | Implementado | `0.04 + 0.96*daySide + 0.30*back*dusk` |

### C.4 Nubes

| Elemento | Estado | Detalle |
|---|---|---|
| Cobertura suave | Implementado | `smoothstep(0.50, 0.82, c)` |
| Iluminación solar | Implementado | `day = smoothstep(-0.18, 0.30, ndl)` |
| Tinte crepuscular | Implementado | `dawn = ...`, color cálido |
| Alpha por día | Implementado | `cover * uOpacity * (0.08 + 0.92*day)` |
| Rotación lenta | Implementado (Fase 3B) | `uLngOffset += speed` en T0/T1, sin reduced motion |

### C.5 Espacio, post y otros

| Elemento | Estado | Detalle |
|---|---|---|
| Fondo estelar | Implementado | `space.ts`, estrellas discretas |
| Bloom | Implementado | `AtlasPost`, solo T0/T1 |
| Viñeta | Implementado | `uVignette = 0.28` |
| Exposición/saturación/contraste | Implementado | Fijos (1.08, 1.07, 1.05) |
| Iluminación ambiental (visor) | Implementado | `ambient-light.ts`, independiente |

### C.6 Conclusión de la auditoría

La iluminación solar funciona y es físicamente coherente. El terminador, la atmósfera y las nubes reaccionan al `sunDir`. Lo que falta es una **capa de experiencia por modo** que module estos elementos más allá de la posición del Sol. No se requiere rediseñar los shaders; se requiere añadir parámetros y un interpolador.

---

## D. Diagnóstico del terminador

### D.1 Estado actual

El terminador se define en el shader de superficie:

- `day = smoothstep(-0.08, 0.09, ndl)` — máscara día/noche.
- `dusk = smoothstep(-0.15, -0.01, ndl) * (1.0 - smoothstep(0.0, 0.10, ndl))` — banda de crepúsculo.
- En nubes: `dawn = smoothstep(-0.20, -0.02, ndl) * (1.0 - smoothstep(-0.02, 0.28, ndl))`.
- En atmósfera: `daySide = smoothstep(-0.28, 0.42, ndl)` y `dusk = smoothstep(-0.38, 0.02, ndl) * (1.0 - smoothstep(0.02, 0.38, ndl))`.

El terminador es una banda suave, no una línea dura. Funciona y es visualmente natural.

### D.2 Lo que necesita la Fase 4

- El terminador debe poder **intensificarse o atenuarse** según el modo (amanecer: banda más visible y cálida; noche: terminador casi invisible).
- La posición del Sol debe poder **interpolarse** al cambiar de modo, para que el terminador se mueva de forma cinematográfica en lugar de saltar.
- La banda de crepúsculo debe poder **cambiar de color** (amanecer: rosado-dorado; atardecer: dorado-naranja; noche: sin banda).

### D.3 Propuesta técnica

Añadir un uniform `uTerminatorStrength` (0–1) y `uTwilightTint` (vec3) al shader de superficie y de nubes. El interpolador de experiencia los anima junto con el resto de parámetros. La posición del Sol (`uSunDir`) se interpola por separado con una duración propia (ver sección I).

---

## E. Propuesta Amanecer

### E.1 Sensación visual

El nacimiento de la luz. La oscuridad se retira, el resplandor aparece, el horizonte se enciende. Debe sentirse como un amanecer real, no como un filtro cálido.

### E.2 Parámetros de experiencia

| Parámetro | Valor propuesto | Justificación |
|---|---|---|
| Posición del Sol | Elevación −2° a +2°, rising | Sol justo en el horizonte, subiendo |
| `uNightIntensity` | 0.9 (más bajo que día) | Luces urbanas tenues, aún visibles |
| Tinte de superficie diurna | `dayTex * (0.10 + 1.00*lit)` sin cambio | Iluminación natural |
| Brillo crepuscular | `vec3(1.0, 0.55, 0.30) * dusk * 0.14` | Más cálido y visible que el día |
| Atmósfera día | Hielo `#A7DCE5` + energía `#087E91` | Fresco, frío |
| Atmósfera crepúsculo | `vec3(1.0, 0.60, 0.30) * dusk * 0.55` | Horizonte encendido |
| Dispersión hacia adelante | Dorado solar, intensidad 0.65 | Resplandor solar emergente |
| Nubes | Tinte `vec3(1.0, 0.70, 0.45)` en dawn, alpha `0.10 + 0.90*day` | Nubes rosadas en el horizonte |
| Ocean energy | `ocean * (0.06 + 0.04*(1-lit))` | Profundidad visible en penumbra |
| Bioluminiscencia | `bioAmt * 0.6` | Aún visible, pero retrocediendo |
| Post: exposición | 1.05 | Ligeramente más oscuro |
| Post: saturación | 1.05 | Colores contenidos |
| Post: viñeta | 0.30 | Marcos más oscuros, foco en el horizonte |
| Estrellas | Intensidad 0.7 | Aún visibles, pero desvaneciéndose |

### E.3 Comportamiento del terminador

El terminador está en el horizonte y se mueve lentamente hacia el este (el Sol sube). La banda de crepúsculo es ancha y cálida. El lado nocturno aún muestra luces urbanas y bioluminiscencia. El lado diurno apenas iluminado, con colores fríos.

### E.4 Lo que debe sentirse

Un planeta que despierta. La luz no inunda; aparece. El horizonte es el protagonista. El contraste entre el lado oscuro (con luces) y el lado que se enciende es alto.

---

## F. Propuesta Atardecer

### F.1 Sensación visual

La retirada de la luz. Luz dorada que se alarga, sombras que crecen, noche que emerge. Debe distinguirse claramente del amanecer en composición y comportamiento lumínico.

### F.2 Parámetros de experiencia

| Parámetro | Valor propuesto | Justificación |
|---|---|---|
| Posición del Sol | Elevación +2° a −2°, setting | Sol justo en el horizonte, bajando |
| `uNightIntensity` | 1.1 | Luces urbanas emergiendo |
| Brillo crepuscular | `vec3(1.0, 0.42, 0.16) * dusk * 0.12` | Más intenso y anaranjado que amanecer |
| Atmósfera día | Hielo, pero más cálido | Luz dorada |
| Atmósfera crepúsculo | `vec3(1.0, 0.50, 0.20) * dusk * 0.60` | Horizonte dorado-naranja |
| Dispersión hacia adelante | Dorado solar, intensidad 0.55 | Resplandor solar que se aleja |
| Nubes | Tinte `vec3(1.0, 0.55, 0.30)` en dawn, alpha `0.08 + 0.92*day` | Nubes doradas |
| Ocean energy | `ocean * (0.05 + 0.03*(1-lit))` | Como el día |
| Bioluminiscencia | `bioAmt * 0.8` | Crece hacia la noche |
| Post: exposición | 1.10 | Más luminoso (luz rasante) |
| Post: saturación | 1.10 | Colores cálidos intensos |
| Post: viñeta | 0.26 | Menos viñeta, luz se expande |
| Estrellas | Intensidad 0.4 | Aún no visibles |

### F.3 Comportamiento del terminador

El terminador está en el horizonte y se mueve hacia el oeste (el Sol baja). La banda de crepúsculo es ancha y dorada-naranja. El lado nocturno empieza a mostrar luces urbanas. El lado diurno tiene luz rasante, sombras largas, colores cálidos.

### F.4 Diferenciación respecto al amanecer

| Aspecto | Amanecer | Atardecer |
|---|---|---|
| Dirección del terminador | Se mueve hacia el este (Sol sube) | Se mueve hacia el oeste (Sol baja) |
| Color del crepúsculo | Rosado-dorado, fresco | Dorado-naranja, cálido |
| Luz rasante | Aparece (emergente) | Se retira (alargada) |
| Luces urbanas | Tenues, retrocediendo | Emergentes, creciendo |
| Bioluminiscencia | Retrocede | Crece |
| Exposición | 1.05 (más oscuro) | 1.10 (más luminoso) |
| Estrellas | Desvaneciéndose | Aún no visibles |
| Sensación | Despertar, frescura | Despedida, calidez |

### F.5 Lo que debe sentirse

Un planeta que se despide de la luz. La luz se alarga y se vuelve dorada. Las sombras crecen. La noche no llega de golpe; se instala. El contraste entre el lado iluminado (cálido) y el lado oscuro (con luces emergentes) es alto.

---

## G. Propuesta Anochecer

### G.1 Sensación visual

La noche como protagonista. Oscuridad profunda, ciudades que brillan, atmósfera fría, espacio cercano. No es una esfera negra ni un filtro azul uniforme.

### G.2 Parámetros de experiencia

| Parámetro | Valor propuesto | Justificación |
|---|---|---|
| Posición del Sol | Elevación −15° a −30° | Sol bajo el horizonte, noche profunda |
| `uNightIntensity` | 1.6 (más alto) | Luces urbanas brillantes y definidas |
| Brillo crepuscular | `0` (sin banda) | No hay crepúsculo |
| Atmósfera día | No aplica (daySide ≈ 0) | — |
| Atmósfera noche | Océano profundo `#082C43` | Oscuro, profundo |
| Atmósfera borde | Bioluminiscencia `#39D6D0` * 0.15 | Acento nocturno |
| Dispersión hacia adelante | Dorado solar, intensidad 0.30 | Mínima, solo resplandor residual |
| Nubes | Alpha `0.08 + 0.92*day` → ≈ 0.08 | Casi invisibles, solo siluetas |
| Ocean energy | `ocean * 0.02` | Mínima |
| Bioluminiscencia | `bioAmt * 1.0` | Protagonista nocturno |
| Post: exposición | 0.95 | Más oscuro, contraste alto |
| Post: saturación | 0.95 | Colores contenidos, luces cálidas destacan |
| Post: viñeta | 0.32 | Marcos oscuros, profundidad |
| Estrellas | Intensidad 1.0 | Protagonistas, espacio cercano |

### G.3 Comportamiento del terminador

El terminador está fuera de la vista (Sol bajo el horizonte). No hay banda de crepúsculo. El planeta se ve casi todo en penumbra/noche. Las luces urbanas definen los continentes. La bioluminiscencia marca las costas. El espacio (estrellas) es parte de la composición.

### G.4 Lo que debe sentirse

Un planeta dormido que brilla por dentro. Las ciudades son las constelaciones de la Tierra. El océano es abismo. El espacio es cercano. La bioluminiscencia conecta el océano con las ciudades. El contraste entre continentes oscuros y luces urbanas es el elemento central.

### G.5 Equilibrio bioluminiscencia / luces urbanas

- Las luces urbanas son cálidas (`vec3(1.0, 0.84, 0.62)`), definidas, con `uNightIntensity = 1.6`.
- La bioluminiscencia es fría (`#39D6D0`), selectiva (costas), con intensidad moderada (`bioAmt * 1.0`).
- No compiten: las luces urbanas dominan el interior de los continentes; la bioluminiscencia marca los bordes costeros y el borde atmosférico.
- La proporción sigue la jerarquía aprobada: bioluminiscencia ≤ 5 % de superficie.

---

## H. Matriz comparativa de los tres modos

| Aspecto | Amanecer | Atardecer | Anochecer |
|---|---|---|---|
| Superficie terrestre | Iluminación emergente, colores fríos, luces urbanas tenues | Luz rasante dorada, sombras largas, luces emergentes | Oscuridad profunda, luces urbanas definidas |
| Iluminación solar | Baja, en el horizonte, subiendo | Baja, en el horizonte, bajando | Ausente (Sol bajo horizonte) |
| Terminador | Visible, banda cálida ancha, se mueve al este | Visible, banda dorada-naranja ancha, se mueve al oeste | Fuera de vista, sin banda |
| Atmósfera | Fresca (hielo + energía), resplandor emergente | Cálida (dorado), resplandor que se aleja | Océano profundo, borde bioluminiscente |
| Nubes | Rosadas en el horizonte, translúcidas | Doradas, alpha alto | Casi invisibles, siluetas |
| Sombras | Cortas, suaves | Largas, marcadas | Sin sombras solares (luz difusa mínima) |
| Luces urbanas | Tenues, retrocediendo | Emergentes, creciendo | Protagonistas, definidas |
| Contraste | Alto (oscuro vs. encendido) | Alto (cálido vs. oscuro) | Muy alto (negro vs. luces) |
| Color dominante | Rosado-dorado + frío | Dorado-naranja + cálido | Abismo + dorado (luces) + cian (bio) |
| Sensación visual | Despertar, frescura, esperanza | Despedida, calidez, nostalgia | Inmensidad, misterio, conexión |
| Transiciones | Entrada desde la noche | Salida hacia la noche | Estabilidad nocturna |
| Estado activo de controles | Botón "Amanecer" resaltado, slider congelado | Botón "Atardecer" resaltado, slider congelado | Botón "Noche" resaltado, slider congelado |

---

## I. Sistema de transiciones

### I.1 Principios

- Una sola fuente de tiempo: `simTime`. No se añaden relojes.
- Un solo bucle: el frame task existente. No se añaden loops.
- La interpolación se consume en `tick()` o mediante un tween GSAP (ya usado en el proyecto).
- Las transiciones deben sentirse naturales y cinematográficas, sin animaciones gratuitas.
- Prevenir saltos visuales: interpolar `uSunDir` y los parámetros de experiencia en paralelo.

### I.2 Estado inicial y final

Al activar un modo, el sistema calcula un **instante representativo** para el destino activo (o para el último destino seleccionado, o para una posición por defecto si no hay destino):

- **Amanecer:** próximo amanecer del destino (`sunTimes.sunrise`).
- **Atardecer:** próximo atardecer del destino (`sunTimes.sunset`).
- **Noche:** medianoche UTC del día actual (o el instante de noche profunda más cercano).
- **En vivo:** hora real (`Date.now()`).

### I.3 Parámetros que evolucionan

Durante la transición (duración propuesta: 1200 ms, con `prefers-reduced-motion`: 0 ms):

1. `uSunDir`: interpolación esférica (slerp) del vector solar anterior al nuevo.
2. `simTime`: se actualiza al instante representativo al final de la transición (no se interpola el tiempo, solo el vector).
3. Parámetros de experiencia: interpolación lineal de cada uniform (nightIntensity, tintes, post, etc.).
4. Cámara: no se toca (H-05). La cámara permanece donde estaba.

### I.4 Curvas de transición

- `uSunDir`: ease-in-out cúbico (`power2.inOut`), duración 1200 ms.
- Parámetros de experiencia: ease-out (`power1.out`), duración 900 ms (ligeramente más rápida, para que los tintes se asienten antes de que el Sol llegue).
- Desfase: los tintes empiezan 150 ms antes que el Sol, para que el color cambie mientras el terminador se mueve.

### I.5 Interrupción y cambio de modo durante una transición

- Si el usuario cambia de modo durante una transición, la transición actual se cancela y se inicia una nueva desde el estado visual actual (no desde el estado inicial).
- Se guarda el estado visual actual (vector solar interpolado + parámetros interpolados) como punto de partida.
- No se acumulan transiciones: solo una activa a la vez.

### I.6 Prevención de saltos visuales

- El vector solar se interpola con slerp, no con lerp lineal, para que el terminador se mueva por el globo de forma natural.
- Los parámetros de experiencia se interpolan de forma independiente, para que los tintes no salten.
- Al final de la transición, `simTime` se sincroniza con el instante representativo, y `uSunDir` se recalcula desde `simTime` para garantizar coherencia.

### I.7 Conservación del rendimiento

- La interpolación añade ~10 operaciones float por frame (slerp + lerp de ~15 parámetros). Despreciable.
- No se crean nuevos render targets ni passes.
- La transición se desactiva en `prefers-reduced-motion` (salto instantáneo).

---

## J. Controles y estados activos

### J.1 Controles existentes

Los cuatro botones de modo (`En vivo`, `Amanecer`, `Atardecer`, `Noche`) ya existen en el panel de Tiempo. El estado activo se gestiona con `isModeActive()`.

### J.2 Cambios propuestos (solo propuesta, no implementación)

- Mantener los cuatro botones, pero mejorar el feedback visual del modo activo (ya existe: botón dorado resaltado).
- Añadir un indicador de texto bajo el reloj: "Modo: Amanecer (congelado)" o "Modo: En vivo".
- Cuando un modo congelado está activo, el deslizador de hora se deshabilita visualmente (opacidad reducida, `disabled`), para evitar confusión.
- El botón "Ahora" vuelve a "En vivo" (ya existe).
- Accesibilidad: `aria-pressed` ya presente; añadir `aria-live` para anunciar el cambio de modo (ya existe `announcement`).

### J.3 Lo que no cambia

- No se añaden nuevos controles ni paneles.
- No se cambia la navegación mundo/país.
- No se cambia el portal inmersivo.
- La jerarquía ESC se mantiene.

---

## K. Arquitectura técnica

### K.1 Respeto a la arquitectura existente

| Restricción | Cumplimiento |
|---|---|
| Three.js solo en `atlas/engine/` | Sí: los cambios son en shaders y uniforms del motor |
| Angular comunica mediante `AtlasBridgeService` | Sí: `setMode` se amplía, no se bypassa |
| Un único `simTime` | Sí: se reutiliza, se fija al instante representativo |
| Un ticker GSAP en el shell | Sí: la interpolación se consume en el frame task existente |
| Un renderer por montaje | Sí: sin nuevos renderers |
| Un render loop | Sí: sin nuevos bucles |
| Destrucción limpia al abandonar `/seccion3` | Sí: los nuevos uniforms se liberan con el material |
| `VisibilityService` centralizado | Sí: sin cambios |
| Compatibilidad T0–T3 | Sí: los parámetros se aplican en todos los perfiles |
| Fallback 2D | Sí: sin cambios (el fallback no usa shaders) |
| `prefers-reduced-motion` | Sí: transiciones instantáneas |

### K.2 Cambios propuestos por archivo

| Archivo | Cambio | Riesgo |
|---|---|---|
| `globe-material.ts` | Añadir uniforms `uNightIntensity` (ya existe, ahora variable), `uTerminatorStrength`, `uTwilightTint`, `uExperienceMix`. Modificar fórmulas para usarlos. | Medio: toca shaders |
| `cloud-layer.ts` | Añadir uniform `uTwilightTint` y `uCloudDayBias`. Modificar tinte crepuscular. | Bajo |
| `post-processing.ts` | Permitir actualizar `uExposure`, `uSaturation`, `uContrast`, `uVignette` en runtime (ya son uniforms). | Bajo |
| `space.ts` | Añadir uniform `uStarIntensity` (opcional). | Bajo |
| `planet-controls.ts` | Sin cambios. | — |
| `globe-engine.ts` | Añadir `setExperienceMode(mode, durationMs)`, interpolador en `tick()`, guardar estado visual anterior. | Medio |
| `atlas-bridge.service.ts` | Ampliar `setMode` para calcular instante representativo y llamar `setExperienceMode` en el motor. | Medio |
| `time-controller.ts` | Añadir `freezeAtRepresentative(mode, destino)` o calcular en el puente. | Bajo |
| `atlas-globe.ts` (UI) | Añadir indicador de modo, deshabilitar slider en modo congelado. | Bajo |

### K.3 Nuevo concepto: `ExperienceParams`

Se propone un objeto `ExperienceParams` en TypeScript (en `globe-engine.ts` o en un nuevo archivo `experience-params.ts` en `atlas/engine/`), con los valores por modo:

```ts
interface ExperienceParams {
  nightIntensity: number;      // uNightIntensity
  twilightTint: [number, number, number]; // tinte del crepúsculo
  terminatorStrength: number;  // intensidad del terminador
  dayBrightness: number;       // multiplicador de dayCol
  bioIntensity: number;        // multiplicador de bioluminiscencia
  oceanEnergy: number;         // multiplicador de energía oceánica
  cloudDayBias: number;        // bias de alpha de nubes
  cloudTwilightTint: [number, number, number];
  atmosphereDay: [number, number, number];
  atmosphereNight: [number, number, number];
  atmosphereDusk: number;      // intensidad del crepúsculo atmosférico
  forwardScatter: number;      // dispersión hacia adelante
  starIntensity: number;
  postExposure: number;
  postSaturation: number;
  postContrast: number;
  postVignette: number;
}
```

Se definen tres presets (`EXPERIENCE_SUNRISE`, `EXPERIENCE_SUNSET`, `EXPERIENCE_NIGHT`) y uno por defecto (`EXPERIENCE_LIVE`, derivado del sol real sin modificación). El motor interpola entre el preset actual y el nuevo.

### K.4 Flujo de datos

1. Usuario pulsa "Amanecer".
2. `AtlasGlobe.onMode('sunrise')` → `clock.setMode('sunrise')` + `bridge.setMode('sunrise')`.
3. El puente calcula el instante representativo (próximo amanecer del destino activo).
4. El puente llama `engine.setExperienceMode('sunrise', 1200)` y `clock.setSimTime(instante)`.
5. El motor guarda el estado visual actual (sunDir + params).
6. En cada frame, `tick()` interpola `uSunDir` (slerp) y los params (lerp) hacia los valores objetivo.
7. Al final de la transición, `uSunDir` se recalcula desde `simTime` para garantizar coherencia.

---

## L. Rendimiento y compatibilidad

### L.1 Costo de los efectos propuestos

| Métrica | Impacto | Mitigación |
|---|---|---|
| Uniforms adicionales | +6 floats + 3 vec3 por material | Despreciable (memoria GPU) |
| Interpolación por frame | ~10 slerp/lerp en CPU | Despreciable (< 0.1 ms) |
| Shaders | Sin nuevas texturas ni passes | Sin cambio |
| Memoria GPU | Sin nuevos render targets | Sin cambio |
| Tiempo de carga | Sin cambios | — |
| FPS | Sin degradación esperada | Medir antes/después |

### L.2 Compatibilidad con perfiles T0–T3

Los parámetros de experiencia se aplican en todos los perfiles. En T2/T3 (sin bloom), el postprocesado no tiene bloom, pero los uniforms de exposición/saturación/contraste/viñeta siguen funcionando (el composite pass siempre se ejecuta). En T3 (sin nubes, sin estrellas, sin outer glow), los parámetros de nubes y estrellas se ignoran.

### L.3 Fallback 2D

El fallback 2D (sin WebGL) no usa shaders. La experiencia solar en fallback se limita a la interfaz (botones de modo, reloj). No se propone cambiar el fallback.

### L.4 `prefers-reduced-motion`

- Transiciones de 0 ms (salto instantáneo).
- La interpolación de `uSunDir` se desactiva (salto directo).
- Las transiciones CSS de botones ya respetan `prefers-reduced-motion` (Fase 2).

### L.5 Medición de FPS

Pendiente. Se recomienda medir con el profiler del navegador antes y después de la implementación, en las cuatro resoluciones, en T0 y T3.

---

## M. Diseño responsive

### M.1 Percepción por resolución

| Resolución | Amanecer | Atardecer | Anochecer |
|---|---|---|---|
| 1920 × 1080 | Planeta centrado, terminador vertical, horizonte visible en el centro-derecha, panel derecho flotante, rail izquierdo | Planeta centrado, terminador vertical, horizonte visible en el centro-izquierda, luz rasante | Planeta centrado, noche profunda, luces urbanas definidas, estrellas visibles |
| 1366 × 768 | Igual que 1920, panel compacto, terminador ligeramente más horizontal | Igual, luz rasante más pronunciada | Igual, menos estrellas visibles (T2) |
| 834 × 1112 | Planeta en los 2/3 superiores, terminador horizontal, horizonte en el centro, panel overlay inferior | Planeta en los 2/3 superiores, terminador horizontal, luz rasante en el borde inferior | Planeta en los 2/3 superiores, noche profunda, luces urbanas |
| 390 × 844 | Planeta en los 2/3 superiores, terminador horizontal, horizonte en el centro, bottom sheet compacto | Planeta en los 2/3 superiores, terminador horizontal, luz rasante | Planeta en los 2/3 superiores, noche profunda, luces urbanas |

### M.2 Planeta protagonista

El planeta ocupa el 35 %–55 % del ancho visible en todas las resoluciones. Los controles no tapan el globo. En portrait, la distancia de cámara aumenta (0.8*(1-aspect), tope 0.3) para que el planeta se vea completo.

### M.3 Controles

- En escritorio: rail vertical izquierdo + panel flotante derecho.
- En tablet: panel como overlay.
- En móvil: bottom sheet compacto (< 40 % de la pantalla) + rail horizontal inferior.
- Los botones de modo mantienen su tamaño mínimo de toque (2.75 rem).
- El estado activo se comunica con color (dorado) y `aria-pressed`.

---

## N. Mockups y referencias visuales

Los mockups son imágenes conceptuales generadas. Representan propuestas específicas de Atlas de Luz, no capturas de la aplicación. No son la implementación final.

### N.1 Amanecer — Escritorio 1920 × 1080

![Mockup Amanecer escritorio](evidencia-fase4-propuesta/mockup-amanecer-escritorio-1920x1080.jpg)

Planeta dominante en espacio abisal, terminador vertical, lado nocturno con luces urbanas tenues, lado diurno emergente con colores fríos, atmósfera de hielo y energía oceánica, resplandor dorado emergente en el horizonte, nubes rosadas, estrellas desvaneciéndose, interfaz minimalista con rail y panel glass.

### N.2 Atardecer — Escritorio 1920 × 1080

![Mockup Atardecer escritorio](evidencia-fase4-propuesta/mockup-atardecer-escritorio-1920x1080.jpg)

Planeta dominante, terminador vertical, luz rasante dorada-naranja, sombras largas, luces urbanas emergentes, atmósfera cálida, nubes doradas, estrellas aún no visibles, interfaz minimalista.

### N.3 Anochecer — Escritorio 1920 × 1080

![Mockup Anochecer escritorio](evidencia-fase4-propuesta/mockup-anochecer-escritorio-1920x1080.jpg)

Planeta dominante, noche profunda, océano abisal, luces urbanas definidas formando continentes, bioluminiscencia en costas, atmósfera de océano profundo con borde bioluminiscente, estrellas discretas, espacio cercano.

### N.4 Amanecer — Móvil 390 × 844

![Mockup Amanecer móvil](evidencia-fase4-propuesta/mockup-amanecer-movil-390x844.jpg)

Planeta en los 2/3 superiores, terminador horizontal, horizonte en el centro, bottom sheet compacto, rail horizontal inferior.

### N.5 Atardecer — Móvil 390 × 844

![Mockup Atardecer móvil](evidencia-fase4-propuesta/mockup-atardecer-movil-390x844.jpg)

Planeta en los 2/3 superiores, terminador horizontal, luz rasante en el borde inferior, bottom sheet compacto.

### N.6 Anochecer — Móvil 390 × 844

![Mockup Anochecer móvil](evidencia-fase4-propuesta/mockup-anochecer-movil-390x844.jpg)

Planeta en los 2/3 superiores, noche profunda, luces urbanas, bottom sheet compacto.

### N.7 Detalle de iluminación en el terminador

![Mockup detalle iluminación](evidencia-fase4-propuesta/mockup-detalle-iluminacion-terminador.jpg)

Primer plano de la curvatura del planeta en hora dorada: océano profundo con energía oceánica, especular dorado, atmósfera de hielo, bioluminiscencia en costas, nubes translúcidas con bordes dorados, terminador suave, espacio abisal con estrellas.

---

## O. Riesgos y dependencias

### O.1 Riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Los parámetros de experiencia no se distinguen visualmente | Media | Alto | Validación visual obligatoria en las 4 resoluciones antes de aprobar cada subfase |
| La interpolación de `uSunDir` produce un terminador que se mueve de forma no natural | Media | Medio | Usar slerp, no lerp lineal; validar con capturas |
| El modo "Noche" oscurece demasiado y pierde el planeta | Media | Medio | Mantener `uNightIntensity = 1.6` y luces urbanas definidas; validar contraste |
| La bioluminiscencia compite con las luces urbanas | Baja | Medio | Mantener la jerarquía (bio ≤ 5 %); bio solo en costas |
| El cambio de modo rompe la cámara guardada (H-05) | Baja | Alto | No tocar la cámara durante la transición; probar save/restore |
| El bundle size crece (H-17) | Baja | Medio | No añadir dependencias; solo uniforms y parámetros |
| `prefers-reduced-motion` no se respeta | Baja | Medio | Transiciones de 0 ms; validar manualmente |
| Inconsistencia entre mockups y código | Baja | Medio | Los mockups son referencia; validar en implementación |

### O.2 Dependencias con pendientes heredados

| Pendiente | Condiciona Fase 4 | Detalle |
|---|---|---|
| H-05 (save/restore cámara) | Sí, parcialmente | Las transiciones de modo no deben romper la cámara guardada al entrar/salir del visor inmersivo |
| H-10/H-11 (Ambient Light) | Sí, parcialmente | La experiencia nocturna debe coexistir con la luz ambiental del visor; no competir |
| H-12 (panel flotante escritorio) | No | Solo afecta composición, no iluminación |
| H-13 (indicador de scroll) | No | Solo afecta composición |
| H-14 (densidad de etiquetas) | No | Solo afecta etiquetas |
| H-15 (modos solares) | Sí, directamente | Es el objeto de esta fase; el diagnóstico de B es la base |
| H-17 (presupuesto de bundle) | Sí, parcialmente | No añadir dependencias; mantener el tamaño |

---

## P. Pendientes heredados

Se conservan los pendientes documentados en las auditorías anteriores. No se marcan como resueltos.

| ID | Estado | Comprobado en esta propuesta | Pendiente |
|---|---|---|---|
| H-05 | Conservado | No (fuera de alcance) | Sí |
| H-10 | Conservado | No (fuera de alcance) | Sí |
| H-11 | Conservado | No (fuera de alcance) | Sí |
| H-12 | Conservado | No (fuera de alcance) | Sí |
| H-13 | Conservado | No (fuera de alcance) | Sí |
| H-14 | Conservado | No (fuera de alcance) | Sí |
| H-15 | Conservado | Sí (diagnóstico en sección B) | Sí (se resuelve en Fase 4) |
| H-17 | Conservado | Sí (restricción de no dependencias) | Sí |

Además, las limitaciones no verificadas de la reauditoría se mantienen:

- FPS: no medido.
- `prefers-reduced-motion`: verificado solo por inspección de código.
- Fallback 2D: verificado solo por inspección de código.

---

## Q. Criterios de aceptación

La Fase 4 solo se considera completa cuando:

- [ ] Los tres modos (Amanecer, Atardecer, Anochecer) son visualmente reconocibles sin leer su nombre.
- [ ] El amanecer transmite nacimiento de la luz (no un filtro cálido).
- [ ] El atardecer transmite retirada de la luz y se distingue del amanecer.
- [ ] El anochecer tiene la noche como protagonista (luces urbanas definidas, bioluminiscencia, estrellas).
- [ ] No hay esfera completamente negra ni filtro azul uniforme.
- [ ] Las transiciones entre modos son suaves (sin saltos visuales).
- [ ] El terminador se interpola (no salta) al cambiar de modo.
- [ ] La cámara no se altera al cambiar de modo (H-05).
- [ ] Los controles muestran el estado activo correctamente.
- [ ] El slider se deshabilita en modo congelado.
- [ ] `prefers-reduced-motion` se respeta (transiciones instantáneas).
- [ ] `tsc --noEmit` sin errores.
- [ ] `ng build` exit 0 (advertencias preexistentes aceptables).
- [ ] `ng test` 206/206 pasan.
- [ ] FPS no inferior a la línea base en T0/T1/T2/T3.
- [ ] Sin regresión en `/seccion1` ni `/seccion2`.
- [ ] Sin nuevas dependencias.
- [ ] Sin nuevos renderers, tickers ni bucles.
- [ ] Observaciones heredadas (H-05, H-10, H-11, H-12, H-13, H-14, H-15, H-17) mantienen su estado.

---

## R. Plan de implementación por subfases

### R.1 Subfase 4B-1: Sistema solar y parámetros compartidos

**Objetivo:** Añadir la infraestructura de parámetros de experiencia y el interpolador, sin cambiar la apariencia visual.

**Entregables:**
- `ExperienceParams` interface y presets por modo.
- `AtlasEngine.setExperienceMode(mode, durationMs)`.
- Interpolador en `tick()`.
- `AtlasBridgeService.setMode` ampliado para calcular el instante representativo.
- `TimeController` con método para fijar el instante representativo.

**Dependencias:** ninguna (base).

**Criterios de aceptación:**
- `tsc --noEmit` sin errores.
- `ng build` exit 0.
- `ng test` 206/206 pasan.
- Sin cambio visual (los presets iniciales son equivalentes al estado actual).

### R.2 Subfase 4B-2: Experiencia Amanecer

**Objetivo:** Implementar los parámetros de experiencia para el modo Amanecer.

**Entregables:**
- Uniforms `uTwilightTint`, `uTerminatorStrength` en superficie y nubes.
- Preset `EXPERIENCE_SUNRISE` con los valores de la sección E.
- Validación visual en las 4 resoluciones.

**Dependencias:** 4B-1.

**Criterios de aceptación:**
- El amanecer se reconoce visualmente.
- Transición suave desde En vivo.
- Sin regresión técnica.

### R.3 Subfase 4B-3: Experiencia Atardecer

**Objetivo:** Implementar los parámetros de experiencia para el modo Atardecer.

**Entregables:**
- Preset `EXPERIENCE_SUNSET` con los valores de la sección F.
- Validación de diferenciación respecto al amanecer.

**Dependencias:** 4B-1 (puede paralelizarse con 4B-2).

**Criterios de aceptación:**
- El atardecer se reconoce visualmente y se distingue del amanecer.
- Transición suave.

### R.4 Subfase 4B-4: Experiencia Anochecer

**Objetivo:** Implementar los parámetros de experiencia para el modo Noche.

**Entregables:**
- Preset `EXPERIENCE_NIGHT` con los valores de la sección G.
- Ajuste de `uNightIntensity` variable.
- Validación de contraste (luces urbanas vs. continentes).

**Dependencias:** 4B-1.

**Criterios de aceptación:**
- La noche es protagonista.
- No hay esfera negra ni filtro azul uniforme.
- Luces urbanas definidas.

### R.5 Subfase 4B-5: Transiciones y controles

**Objetivo:** Implementar las transiciones entre modos y mejorar los controles.

**Entregables:**
- Interpolación de `uSunDir` (slerp) con curva ease-in-out.
- Desfase de tintes (150 ms).
- Cancelación de transición al cambiar de modo.
- Indicador de modo en la UI.
- Deshabilitación del slider en modo congelado.
- Respeto a `prefers-reduced-motion`.

**Dependencias:** 4B-2, 4B-3, 4B-4.

**Criterios de aceptación:**
- Transiciones suaves sin saltos.
- Cancelación funciona.
- Accesibilidad mantenida.

### R.6 Subfase 4B-6: Integración y regresión

**Objetivo:** Validar la integración completa y detectar regresiones.

**Entregables:**
- Pruebas en las 4 resoluciones.
- Medición de FPS (T0 y T3).
- Validación de `prefers-reduced-motion`.
- Validación de fallback 2D.
- Validación de H-05 (cámara).
- Validación de H-10/H-11 (Ambient Light con modo noche).

**Dependencias:** 4B-5.

**Criterios de aceptación:**
- Todos los criterios de la sección Q cumplidos.

---

## S. Recomendación final

La propuesta define una Fase 4 acotada y coherente con la identidad aprobada. No requiere nuevas dependencias ni cambios en la arquitectura. Los cambios se limitan a uniforms adicionales en los shaders existentes y a un interpolador en el bucle único del motor.

**Se recomienda:**

1. Revisar esta propuesta y los mockups de la sección N.
2. Si se aprueba, autorizar la subfase 4B-1 como primer paso.
3. No iniciar 4B-2 ni posteriores hasta validar 4B-1.
4. Mantener los pendientes heredados (H-05, H-10, H-11, H-12, H-13, H-14, H-15, H-17) documentados.

**La propuesta no autoriza la implementación. La autorización de Fase 4B corresponde exclusivamente al responsable del proyecto.**

---

*Fin de la propuesta — Fase 4 (Experiencia Solar).*

*No se ha modificado ningún archivo del producto. No se han realizado commits, pushes ni despliegues.*
