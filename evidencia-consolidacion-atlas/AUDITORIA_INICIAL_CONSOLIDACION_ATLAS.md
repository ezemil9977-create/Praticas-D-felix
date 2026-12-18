# AUDITORÍA INICIAL DE CONSOLIDACIÓN — ATLAS DE LUZ

**Fecha:** 14 de diciembre de 2026  
**Alcance:** `/seccion3` (Atlas de Luz) y sus dependencias directas dentro de `src/app/pages/seccion3/atlas/` y `src/app/shared/`.  
**Modalidad:** auditoría de solo lectura antes de tocar código; después, corrección controlada de los hallazgos autorizados por esta misión.  
**Restricciones respetadas:** sin commits, sin push, sin despliegue, sin cambios en `/seccion1` ni `/seccion2`, sin borrar archivos del usuario, sin cambiar los 50 identificadores ni las asociaciones audiovisuales aprobadas.

---

## 1. Raíz real del proyecto

`C:\Users\Magnaurys J\praticas-d-felix` — rama `main`, HEAD `9c21ceb50ebaefbff8eb094455b2c73e1883a26a`.

- Angular 22 (standalone), Three.js 0.187, GSAP, `suncalc`, pruebas con Vitest + jsdom (`ng test --watch=false`).
- El motor Three vive en `src/app/pages/seccion3/atlas/engine/`; la interfaz en `seccion3/atlas/atlas-globe.ts`; el puente Angular ↔ motor es `atlas/bridge/atlas-bridge.service.ts`.
- Activos: `public/media/atlas/geo/` (países 10m/50m), `public/media/atlas/texturas/` (día, noche, nubes) y `public/media/atlas/videos/<slug>/` (50 destinos).

## 2. Documentación leída

| Documento | Uso en esta misión |
|---|---|
| `FASE_1_AUDITORIA_DIAGNOSTICO_VISUAL_ATLAS.md` | estado de partida y hallazgos visuales |
| `FASE_2_PROPUESTA_IDENTIDAD_VISUAL_ATLAS.md`, `FASE_2B_IMPLEMENTACION_IDENTIDAD_ATLAS.md` | identidad «El Abismo Vivo», paleta, Space Grotesk |
| `FASE_3A_REVISION_DIRECCION_ARTISTICA_Y_PALETA_ATLAS.md`, `FASE_3_PROPUESTA_ENTORNO_PLANETARIO_ATLAS.md`, `FASE_3B_*` | planeta, iluminación solar, atmósfera |
| `FASE_4A_R1_REFINAMIENTO_FINAL_DIRECCION_ARTISTICA_ATLAS.md` | dirección de arte aprobada |
| `FASE_4B_1_*`, `FASE_4B_2_*` | cielo, atmósfera, calibración C′′ y perfiles T0–T3 |
| `AUDITORIA_PROFUNDA_NOCTURNA_FASE_4B_2_ATLAS.md` (900 líneas) | hallazgos H-01…H-22 medidos |
| `RONDA_3_CONTINUACION_AUDITORIA_FASE_4B_2_ATLAS.md` (640 líneas) | causa raíz, matriz DPR, ciclo solar, decisiones K-1…K-10, correcciones de emergencia M.1 y M.7 |
| `AUDITORIA_AUDIO_50_VIDEOS_ATLAS.md`, `AUDITORIA_CORRESPONDENCIA_VIDEOS_REALES_ATLAS.md`, `public/media/atlas/videos/PROCEDENCIA.md` | catálogo audiovisual y estado de derechos |

**K-1 a K-10 no tienen un documento propio.** Están definidas como tabla de decisiones en
`RONDA_3_CONTINUACION_AUDITORIA_FASE_4B_2_ATLAS.md` §K. Esta misión **no inventa** su contenido: usa
esa tabla tal como está escrita y registra en el plan qué opción se adopta y por qué.

## 3. Estado de Git al empezar

| Dato | Valor |
|---|---|
| Rama | `main` |
| HEAD | `9c21ceb50ebaefbff8eb094455b2c73e1883a26a` |
| Archivos `M` preexistentes | **17**, todos del usuario y ajenos a esta misión |
| Archivos sin seguimiento | **95** documentos de fases anteriores, carpetas de evidencia y el árbol `src/app/pages/seccion3/atlas/` (no versionado todavía) |
| Cambios staged | ninguno |

Los 17 archivos `M` (`angular.json`, `package*.json`, `app*.ts`, `navbar.*`, `swarm-intro.ts`,
`seccion1.ts`, `seccion2.ts`, `seccion3.html`, `seccion3.scss`, `seccion3.ts`, `swarm.service*.ts`,
`styles.scss`) **no se tocaron**. Todo el motor de Atlas está sin seguimiento, así que `git diff` no
refleja los cambios de esta misión: se documentan con hashes MD5 en el registro de cambios.

## 4. Hallazgos abiertos al empezar y su causa raíz real

| # | Hallazgo | Causa raíz comprobada | Estado al empezar |
|---|---|---|---|
| H-01 | T3 sin estrellas | `starDensity 0.0` en `scene-builder.ts:66` → `starChance = 0` en `space.ts`; abismo y nebulosa no dependen de ese uniforme | Decisión de 4B-1, documentada |
| H-02 | El globo desborda el canvas | `globe-engine.ts:249` cámara FOV 42° fijo + distancia 2,6; `planet-controls.ts` solo sumaba `portraitBoost` ≤0,3. Disco = 108,5 % del lado corto en horizontal y 161 % de la anchura en 390×844 | **Defecto de composición** |
| H-03 | Meseta del factor solar | `globe-material.ts`: suma de tres términos hasta 1,35025 con `clamp` a 1,25 → banda plana de 12,79° de elevación | **Defecto de shader** |
| H-04 | Cáscara de nubes en el limbo | `cloud-layer.ts:58` esfera a 1,010 R (4,6 px a 1920) | Observación (intencional) |
| H-08 | Terminador atmosférico 3,7° desplazado | ventanas distintas en superficie (`-0.08…0.09`) y atmósfera (`-0.28…0.42`) | Observación (dirección de arte) |
| H-19 | DPR 2 hunde T0 | `pixelRatioCap 2`, MSAA 4× y 7,1 pases/frame → buffer 5,86 Mpx | Corregido parcialmente en emergencia (cap 1,5), **sin verificar en vivo** |
| H-20 | «+1 geometría al pasar a vertical» | artefacto de contador; confirmado 20 ciclos sin acumulación | Retirado |
| H-21 | El perfil no se reevalúa al cambiar tamaño | tier resuelto una vez en `ngAfterViewInit` | Implementado en emergencia, **con fuga al reconstruir** |
| H-22 | El dither impide contar estrellas | `post-processing.ts` añade ±0,5 LSB después del tone mapping | Limitación de medición |
| M.1 | Fuga de geometría del borde de país | `rebuildSelectedBorder()` no liberaba la geometría anterior | Corregido en emergencia |

### 4.1 Fugas encontradas en esta auditoría (no estaban catalogadas)

1. **`applyTierChange()` reconstruía la escena sin liberar la anterior.** `buildScene()` registraba
   cielo, esfera, materiales, atmósfera, resplandor y nubes en el `ResourceRegistry` compartido, que
   solo se vacía al destruir el motor. Cada cambio de perfil dejaba esas geometrías y materiales en
   GPU. Medido: **+2 geometrías por ciclo T0↔T3** (8 ciclos → +8).
2. **El quad del post-proceso se registraba en el registro compartido.** `AtlasPost` crea un
   `PlaneGeometry(2,2)` por instancia y `dispose()` no lo liberaba. Cada cambio de perfil creaba un
   `AtlasPost` nuevo: **+1 geometría por cambio**.
3. **`exitToWorld()` fijaba la distancia 2.6.** Con el encuadre adaptativo, volver al mundo dejaba
   la cámara en una distancia que ya no encaja el planeta (en vertical volvía a desbordar).

### 4.2 Regresión inducida por el encuadre (detectada y corregida en la misma misión)

Al alejar la cámara en vertical (4,675 en 390×844), los umbrales de lectura de etiquetas
(`labelMaxDistance` ≤ 4,4) quedaban por debajo de la distancia canónica: **0 nombres de país en
móvil**. Medido en vivo con 220 candidatas y 0 colocadas. Se corrigió normalizando la distancia por
la escala de encaje.

## 5. Funcionalidades verificadas al empezar (sin cambios de esta misión)

- Mundo → País (doble clic) → Destino; ESC en dos etapas (portal → país → mundo).
- Sin marcadores turísticos ni autoplay inmersivo al seleccionar destino.
- Un solo canvas, un componente, un renderer y un bucle (regresión de la Ronda 3).
- Al salir de `/seccion3` el canvas y el componente desaparecen y al volver se reconstruyen.

## 6. Funcionalidades no verificadas al empezar

- Estabilidad de 60 min por perfil en esta sesión (la Ronda 3 la cerró; esta misión no la repite).
- `prefers-reduced-motion` en el navegador real, fallback 2D y navegación por teclado.
- Tablet vertical como *bottom sheet* (la captura muestra panel flotante).
- Licencias de los 50 vídeos (siguen sin documentar en `PROCEDENCIA.md`).

## 7. Riesgos de regresión identificados

| Riesgo | Mitigación |
|---|---|
| Cambiar el encuadre altera zooms de país y encuadres de destino | Se probó el ciclo completo con doble clic y ESC; la cámara de país usa `focusOn` con distancia propia |
| El encuadre aleja la cámara y rompe las etiquetas | Se detectó en vivo y se corrigió con escala de distancia + prueba unitaria |
| Liberar recursos de escena puede liberar recursos compartidos (texturas, capas geográficas) | Registro de escena separado del registro de vida del montaje; los ciclos midieron 0 deltas |
| Subir el techo atmosférico cambia la identidad del crepúsculo | Solo +8 % en el pico, sin cambios en día ni noche; verificado por fórmula |
| `applyTierChange` durante portal o animación de país | Se mantiene la guarda `navAnimating` y el cooldown de 60 s; con inmersión activa `resize()` sale temprano |

## 8. Plan de implementación

1. Encuadre adaptativo por aspecto (H-02 / K-2 opción C) con fórmula y pruebas.
2. Eliminar la meseta solar (H-03 / K-3 opción conservadora).
3. Cerrar las fugas de recursos del cambio de perfil (H-21) y verificar con ciclos medidos.
4. Restaurar los nombres de país en vertical (regresión inducida).
5. Verificar DPR y perfiles en GPU real.
6. Verificar archivo por archivo las 50 asociaciones audiovisuales.
7. Matriz de regresión y auditoría final.

## 9. Matriz de objetivos y criterios de aceptación

| Objetivo | Criterio | Estado al cerrar |
|---|---|---|
| Planeta encuadrado en 5 resoluciones | desborde ≤ 0 px y diámetro ≥ 90 % del lado corto | **Cumple** (96 %, −7 a −17 px) |
| Atmósfera sin meseta | 0 muestras por encima del techo y monotónica | **Cumple** |
| Perfiles T0–T3 funcionales | tier correcto por resolución y sin acumulación de recursos | **Cumple** (0 deltas en 8 ciclos) |
| DPR controlado | buffer ≤ 3,5 Mpx en HiDPI | **Cumple** (3,30 Mpx) |
| Etiquetas de país en todos los perfiles | > 0 nombres en 390×844 T3 | **Cumple** (14) |
| Navegación y portal | dos etapas de ESC, sin autoplay inmersivo, sin decoders huérfanos | **Cumple** |
| Catálogo audiovisual | 50 IDs, 150 archivos, preview e inmersivo de la misma carpeta | **Cumple** |
| Licencias | separadas de la asociación | **No verificado** (sigue sin datos) |
| Accesibilidad y fallback 2D | comportamiento real probado | **No verificado** |
| Estabilidad 60 min | sin fuga ni caída | **No repetido en esta misión** |

## 10. Decisión de alcance

Esta misión corrige lo que tiene causa raíz demostrada y criterio objetivo (encuadre, meseta,
fugas, etiquetas, DPR, catálogo). **No** se implementó el rediseño de tablet vertical a *bottom
sheet* ni se tocó la dirección de arte de H-04 y H-08: no hay evidencia de defecto y el cambio
alteraría la identidad aprobada. Queda documentado en `PENDIENTES_Y_LIMITACIONES_ATLAS.md`.
