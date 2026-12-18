# AUDITORÍA DE PALETA CROMÁTICA — ATLAS DE LUZ

**Fecha:** 12 de diciembre de 2026  
**Ruta auditada:** `/seccion3` (Atlas de Luz)  
**Tipo:** auditoría de lectura y verificación. No se modificó ningún archivo del producto.  
**Paleta de referencia (propuesta del encargo):** Abismo `#030817`, Océano profundo `#082C43`, Energía oceánica `#087E91`, Bioluminiscencia `#39D6D0`, Hielo `#A7DCE5`, Dorado solar `#D4A857`.

---

## 1. Resumen ejecutivo

La paleta cromática inspirada en Atlas de Mobile Legends: Bang Bang **no está implementada** en el producto. Solo uno de sus seis colores (`#D4A857`, dorado solar) aparece en el código, y lo hace como parte de la identidad ya aprobada en la Fase 2B (azul noche + dorado), no como una nueva dirección cromática. Los otros cinco colores (`#030817`, `#082C43`, `#087E91`, `#39D6D0`, `#A7DCE5`) no aparecen en ningún archivo de código, estilo, shader o documentación del proyecto. Tampoco aparecen en los cinco mockups de la Fase 3A, que usan el azul noche y dorado existentes.

Los mockups y el producto comparten una dirección visual de "azul profundo + dorado", pero no la paleta oceánica/bioluminiscente propuesta. No se detectan colores cian ni turquesa en `src/`.

## 2. Estado real de implementación

**NO IMPLEMENTADA.** Solo está documentada como referencia en el encargo del usuario. No existe en la documentación del proyecto, ni en los mockups, ni en el código.

## 3. Archivos inspeccionados

- `FASE_3_PROPUESTA_ENTORNO_PLANETARIO_ATLAS.md` (sección C.3 "Paleta del entorno planetario").
- `FASE_2_PROPUESTA_IDENTIDAD_VISUAL_ATLAS.md` (sección C "Paleta cromática").
- `FASE_2B_IMPLEMENTACION_IDENTIDAD_ATLAS.md`.
- `AUDITORIA_FINAL_CIERRE_FASES_1_Y_2.md`.
- `src/styles.scss` (tokens `:root` y estilos globales).
- `src/app/pages/seccion3/seccion3.scss`.
- `src/app/pages/seccion3/atlas/atlas-globe.ts` (estilos embebidos).
- `src/app/pages/seccion3/atlas/engine/globe-material.ts` (shaders de superficie y atmósfera).
- `src/app/pages/seccion3/atlas/engine/cloud-layer.ts` (shader de nubes).
- `src/app/pages/seccion3/atlas/engine/space.ts` (shader del espacio).
- `src/app/pages/seccion3/atlas/engine/ambient-palette.ts`, `ambient-light.ts`, `post-processing.ts`.
- `src/app/core/navbar/navbar.ts`.
- Los cinco mockups en `evidencia-fase3-propuesta/` (vistos a escala reducida).

## 4. Tabla de colores documentados frente a colores utilizados

| Color de referencia (MLBB) | Hex | ¿Aparece en documentación del proyecto? | ¿Aparece en mockups? | ¿Aparece en código (CSS/TS/GLSL)? | Veredicto |
|---|---|---|---|---|---|
| Abismo | `#030817` | No (la identidad usa `#05091a`) | No (espacio `#0b0b14`/`#0c102b`) | No | Ausente |
| Océano profundo | `#082C43` | No | No | No | Ausente |
| Energía oceánica | `#087E91` | No | No | No | Ausente |
| Bioluminiscencia | `#39D6D0` | No | No | No | Ausente |
| Hielo | `#A7DCE5` | No | No | No | Ausente |
| Dorado solar | `#D4A857` | Sí (`--adl-gold`) | Sí (acentos dorados) | Sí (extensivo) | Presente (identidad aprobada) |

Colores cercanos que sí existen pero no coinciden con la referencia:
- Espacio: `--adl-space-0: #05091a` (vs. Abismo `#030817`).
- Atmósfera día (shader): `vec3(0.30, 0.56, 0.98)` ≈ `#4d8ff9` (vs. Energía oceánica `#087E91` / Bioluminiscencia `#39D6D0`).
- Atmósfera noche (shader): `vec3(0.08, 0.15, 0.33)` ≈ `#142654`.
- Espacio (shader): `vec3(0.0035, 0.0055, 0.011)` ≈ `#010103`.

No se encontró ningún color cian ni turquesa en `src/` (búsqueda de "cyan", "turquoise", "teal", "aqua": 0 resultados).

## 5. Análisis de los cinco mockups

Los cinco mockups usan la misma dirección visual que el producto actual:
- Fondo espacial azul noche muy oscuro (`#0b0b14`, `#0c102b`, `#0d1117`), cercano a `#05091a` pero no a `#030817`.
- Acentos dorados (`#d4a857`) en bordes, iconos, botones y panel seleccionado.
- Halo atmosférico azul (no cian/turquesa).
- Océanos azul profundo realistas (textura de la Tierra), no el azul `#082C43` propuesto.
- Nubes blancas, sin tinte bioluminiscente.

Conclusión: los mockups **no representan** la paleta MLBB propuesta. Representan la identidad aprobada (azul noche + dorado).

## 6. Análisis del planeta, atmósfera, nubes y espacio

- **Planeta (superficie):** texturas reales de la Tierra (día/noche). Océanos azules naturales, continentes verdes/marrones. Sin tinte oceánico `#082C43` ni `#087E91`. El especular oceánico es blanco cálido `vec3(1.0, 0.95, 0.86)`.
- **Atmósfera:** azul día `vec3(0.30, 0.56, 0.98)`, azul noche `vec3(0.08, 0.15, 0.33)`, crepúsculo cálido `vec3(1.0, 0.50, 0.22)`. No hay bioluminiscencia cian.
- **Nubes:** blancas `vec3(0.98, 0.99, 1.0)`, con tinte cálido en crepúsculo. Sin `#39D6D0`.
- **Espacio:** azul noche muy oscuro, estrellas blancas/azuladas/cálidas. Sin nebulosa cian/turquesa.

Los colores son físicamente integrados (derivados de texturas y del vector solar), no capas superpuestas de la paleta propuesta.

## 7. Análisis de interfaz

- La interfaz usa los tokens `--adl-*` (azul noche `#05091a`…`#141a2e` + dorado `#d4a857`). Consistente con la identidad aprobada.
- El dorado funciona como acento (botones activos, foco, sliders, bordes seleccionados) y no compite con los tonos oceánicos del planeta (la interfaz es translúcida y el planeta es opaco).
- **Inconsistencia:** el naranja legacy `#f4631e` / `#ff7d38` / `#ffb287` sigue presente en `src/styles.scss` (hover de `.destsearch-clear`, `.navdest-back`, `.navdest-pick`, `.rail-btn`, `.deck-close`, `.regions-toggle`...) y en `portal-overlay.ts` (anillos dorado-naranja `#f6c46a`, `#ffe7b8`). Esto contradice la dirección dorada y es una observación pendiente de la Fase 2.
- Contraste de texto: `--adl-text: #eaf0fa` sobre superficies glass oscuras; suficiente. Textos suaves `#9aa6bd` / `#6b7590` pueden ser límite en móvil (observación pendiente).
- Estados activos/hover: activo = dorado sólido; hover = naranja residual (inconsistente).

## 8. Resultados por resolución

Evaluación basada en los media queries de `src/styles.scss` y `seccion3.scss` (no se realizaron pruebas interactivas por el bloqueo de `document.visibilityState`).

| Resolución | Paleta visible | Jerarquía visual | Observaciones |
|---|---|---|---|
| 1920×1080 | Azul noche + dorado (identidad actual) | Consistente | Panel flota a la derecha; rail a la izquierda. Sin colores MLBB. |
| 1366×768 | Azul noche + dorado | Consistente | Panel compacto (18rem). Sin colores MLBB. |
| 834×1112 | Azul noche + dorado | Consistente | Panel como overlay. Sin colores MLBB. |
| 390×844 | Azul noche + dorado | Consistente | Bottom sheet. Sin colores MLBB. |

La paleta no cambia por resolución en el código (no hay variación cromática por breakpoint). La jerarquía azul+dorado se mantiene en todos los tamaños.

## 9. Inconsistencias encontradas

1. **La paleta MLBB propuesta no está documentada en el proyecto.** La Fase 3A define su propia "Paleta del entorno planetario" (sección C.3) con valores `vec3` distintos de la referencia MLBB. Solo el dorado solar coincide.
2. **La paleta MLBB no está representada en los mockups.** Los mockups usan azul noche + dorado + azul atmosférico, sin cian/turquesa.
3. **La paleta MLBB no está implementada en el código.** Solo `#D4A857` aparece, y como identidad aprobada previa.
4. **Naranja legacy residual** (`#f4631e`, `#ff7d38`, `#ffb287`, `#f6c46a`) en hover/bordes/anillos, contradictorio con la dirección dorada.
5. **Los colores del planeta se resuelven en GLSL con `vec3` literales**, no con tokens CSS. No hay un único punto de verdad cromático para el entorno 3D.
6. **El espacio usa `#05091a` (aprox.) en lugar del Abismo propuesto `#030817`.** Diferencia pequeña pero verificable.

## 10. Capturas o evidencias disponibles

- `evidencia-fase3-propuesta/mockup-planeta-mundial.jpg`
- `evidencia-fase3-propuesta/mockup-atmosfera-nubes.jpg`
- `evidencia-fase3-propuesta/mockup-vista-pais.jpg`
- `evidencia-fase3-propuesta/mockup-composicion-escritorio.jpg`
- `evidencia-fase3-propuesta/mockup-composicion-movil.jpg`

Los cinco mockups fueron inspeccionados (a escala reducida) y muestran azul noche + dorado, sin la paleta MLBB.

## 11. Correcciones recomendadas (sin ejecutar)

1. Si se desea adoptar la paleta MLBB, documentarla primero en la propuesta (reemplazar o ampliar la sección C.3 de `FASE_3_PROPUESTA_ENTORNO_PLANETARIO_ATLAS.md`) con los seis valores hex y su correspondencia en GLSL/CSS.
2. Generar nuevos mockups que muestren la paleta MLBB (especialmente el cian bioluminiscente controlado) antes de implementar.
3. Eliminar el naranja legacy residual (`#f4631e`, `#ff7d38`, `#ffb287`, `#f6c46a`) de `styles.scss` y `portal-overlay.ts`, sustituyéndolo por dorado `#d4a857` (observación pendiente de Fase 2).
4. Centralizar los colores del entorno 3D en constantes TypeScript exportadas (en lugar de `vec3` literales en GLSL) para mantener un único punto de verdad.
5. Decidir si el Abismo del espacio debe ser `#030817` (más profundo) en lugar de `#05091a`.
6. Verificar contraste de textos suaves (`#9aa6bd`, `#6b7590`) en móvil.

## 12. Veredicto final

**NO IMPLEMENTADA.** La paleta cromática inspirada en Atlas de Mobile Legends: Bang Bang solo existe como referencia en el encargo del usuario. No está documentada en el proyecto, no está representada en los mockups y no está implementada en el código. Únicamente el dorado solar `#D4A857` coincide, y lo hace por ser la identidad aprobada en la Fase 2B, no por una implementación de la paleta MLBB.

---

**Confirmación expresa:** No se modificó ningún archivo del producto. Esta auditoría es exclusivamente de lectura y verificación. No se realizaron commits, pushes ni despliegues.