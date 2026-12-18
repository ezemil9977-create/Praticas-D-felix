# PLAN DE IMPLEMENTACIÓN — CONSOLIDACIÓN DE ATLAS DE LUZ

**Fecha:** 14 de diciembre de 2026  
**Base:** `AUDITORIA_INICIAL_CONSOLIDACION_ATLAS.md`  
**Regla:** cada cambio necesita causa raíz demostrada, una prueba y una evidencia. Nada se cambia
«porque parece mejor».

---

## Etapa A — Auditoría (completada)

Lectura de todos los documentos de fase, del código real del motor y del estado de Git. Resultado:
9 hallazgos heredados, 3 fugas nuevas y 1 regresión que se provocaría con la corrección del
encuadre. Documento: `AUDITORIA_INICIAL_CONSOLIDACION_ATLAS.md`.

## Etapa B — Correcciones críticas (completada)

### B.1 Encuadre del planeta (H-02, decisión K-2 opción C)

**Decisión.** Encuadre adaptativo por aspecto, no reducción fija del planeta.

**Alternativas comparadas**

| Opción | Efecto | Motivo de descarte |
|---|---|---|
| (A) Recorte artístico actual | planeta máximo, sin casquetes polares | Es el defecto: 36 px de desborde en 1920 y hasta 107 px en 390 |
| (B) Distancia 3,0 fija | encaja en horizontal | Sigue desbordando en vertical (390×844 necesita 4,67) y encoge el planeta en escritorio |
| **(C) Distancia de encaje por aspecto** | disco entero, 96 % del lado corto, protagonista | **Elegida** |

**Fórmula.** El radio proyectado del disco (radio 1) a distancia `d` con FOV vertical `f`, en un
canvas `W×H`, es

```
R_px = (H/2) · tan(asin(1/d)) / tan(f/2)
```

Se exige `R_px = (1 − m) · min(W, H)/2` con margen `m = 0,04`, y se despeja

```
d = sqrt(1 + 1 / (tan(f/2) · (1 − m) · min(1, W/H))²)
```

con `f = 42°` (el FOV compartido con las etiquetas DOM) y suelo en la distancia canónica 2,6.

**Comportamiento**

| Canvas | Aspecto | d antes | d ahora | Diámetro |
|---|---:|---:|---:|---:|
| 1728×848 | 2,04 | 2,600 | **2,892** | 96 % del alto |
| 1229×571 | 2,15 | 2,600 | **2,892** | 96 % del alto |
| 810×1003 | 0,81 | 2,754 | **3,506** | 96 % del ancho |
| 751×920 | 0,82 | 2,747 | **3,471** | 96 % del ancho |
| 350×589 | 0,59 | 2,900 | **4,675** | 96 % del ancho |

**Efectos colaterales corregidos en la misma etapa**

1. `exitToWorld()` usaba 2.6 fijo: ahora usa la distancia de encaje vigente.
2. `planet-controls` conserva el zoom del usuario desplazando distancia y objetivo por igual, así
   que al recuperar el tamaño original el encuadre vuelve solo.
3. La máscara radial del canvas (`76 % → 92 %`) apagaba el limbo superior e inferior del disco, que
   ahora ocupa el 96 % del alto. Se movió a `97 % → 100 %`: el borde rectangular sigue invisible y
   el limbo se conserva (verificado en capturas).
4. Las etiquetas de país comparaban la distancia absoluta con `minDistance` ≤ 4,4. Con la cámara a
   4,675 en móvil no aparecía ningún nombre. Se añadió `distanceScale = d_encaje / 2,6` a
   `selectVisibleLabels`.

### B.2 Estabilidad del motor y cambio de perfiles (H-21)

**Hallazgo.** `applyTierChange()` creaba escena y post-proceso nuevos sin liberar los anteriores.

**Corrección**

- `AtlasEngine.sceneRegistry`: registro propio para cielo, esfera, materiales, nubes, atmósfera y
  resplandor. Se vacía antes de reconstruir y al destruir el motor.
- `AtlasPost` es dueño de su `PlaneGeometry` y la libera en `dispose()`.
- El registro compartido (`registry`) queda para texturas, capas geográficas, etiquetas, ventanas de
  vídeo y materiales del post: recursos que se reutilizan entre reconstrucciones.

**Resultado medido:** 8 ciclos T0↔T3 → geometrías 12/15 constantes, texturas 4/6 constantes,
programas 5/9 constantes, objetos 24/26 constantes. **Delta = 0 en todo.**

Se conservan: histéresis de 40 px, estabilidad de 500 ms, cooldown de 60 s y la guarda
`navAnimating`. Con selección de destino activa, el cambio de perfil conserva
`selectedDestinoId 4`, marcador visible y nivel `country`.

### B.3 Fugas de recursos

| Fuga | Corrección | Verificación |
|---|---|---|
| Escena anterior del cambio de perfil | `sceneRegistry.disposeAll()` antes de construir | 8 ciclos, delta 0 |
| Quad del post-proceso por instancia | geometría propia liberada en `dispose()` | ídem |
| Borde de país seleccionado (M.1, ya corregido) | se mantiene | regresión sin acumulación |

### B.4 Atmósfera solar (H-03, decisión K-3 opción conservadora)

**Antes:** `solarFactor = 0,20 + 0,80·noche + 0,60·crepúsculo`, `clamp(…, 1,25)`. La suma alcanza
1,35025 en elevación −3,57°, así que el techo aplanaba el factor en una meseta de **12,79°** de
elevación.

**Ahora:** techo **1,36** (por encima del máximo real). El factor es continuo y estrictamente
monótono a ambos lados del pico; el valor de día (0,20) y de noche (1,00) no cambia y el pico del
crepúsculo sube un 8 %.

| Valor | Día (ndl 0,6) | Terminador (ndl 0) | Crepúsculo (ndl −0,1) | Pico | Meseta |
|---|---:|---:|---:|---:|---:|
| Antes | 0,200 | 1,250 | 1,250 | 1,250 | 12,79° |
| Ahora | 0,200 | 1,314 | 1,339 | 1,350 | **0°** |

**No se tocó** el desfase de terminador de 3,7° (H-08) ni la cáscara de nubes a 1,010 R (H-04):
son decisiones de arte documentadas, sin defecto medible.

### B.5 DPR y rendimiento (H-19)

Se conserva el techo 1,5 en T0/T1 y se **verifica en vivo**:

| Caso | pr efectivo | Buffer | Mpx | FPS medido |
|---|---:|---|---:|---:|
| T0, DPR 1 | 1,0 | 1728×848 | 1,47 | 58,8 |
| T0, DPR 2 | 1,5 | 2592×1272 | **3,30** | 46,8 |
| T3, DPR 2 | 1,0 | 350×589 | 0,21 | 59,5 |

El techo funciona y el buffer queda dentro del presupuesto de 3,5 Mpx. **T0 en HiDPI sigue por
debajo de 60 fps en esta iGPU** (46,8 fps con arrastre continuo): se documenta como limitación, no
se declara resuelto.

## Etapa C — Consolidación visual (completada)

- Cielo: sin cambios en `space.ts`. La calibración C′′ se mantiene (cielo nocturno ΔE 3,3 frente al
  abismo, según la Ronda 3) y no se reintrodujo ninguna conversión de color.
- Atmósfera: único cambio el techo del factor solar.
- Máscara del canvas: 97 %→100 % para no apagar el limbo del planeta encajado.
- Capturas comparables en `capturas/` (1920×1080, 1366×768, 900×1200, 834×1112, 390×844).

## Etapa D — Responsive y accesibilidad (parcial)

Verificado en vivo: escritorio, tablet horizontal, tablet vertical y móvil en cuanto a encuadre,
etiquetas, paneles sin desbordar documento y barra inferior compacta.

**No implementado:** el *bottom sheet* de tablet vertical. La captura 900×1200 muestra el panel de
tiempo flotante abierto sobre el limbo izquierdo del planeta. Es un cambio de composición de
interfaz, no una corrección de defecto, y se deja como pendiente con evidencia.

**No verificado:** `prefers-reduced-motion` real, fallback 2D, navegación por teclado, foco visible y
contraste medido. El código contiene condiciones para todos ellos, pero la misión no los probó.

## Etapa E — Vídeo (verificada, sin cambios)

`scripts/verificar-videos.mjs` comprueba archivo por archivo:

- 50 destinos en el catálogo, 50 entradas en el manifiesto, 50 IDs únicos.
- El nombre del manifiesto coincide con el catálogo en los 50.
- Vista previa e inmersivo salen de la misma carpeta de destino en los 50.
- **150 archivos** (`preview.mp4`, `immersive/index.m3u8`, `poster.jpg`) existen.
- Carpetas en `public/media/atlas/videos` ajenas al manifiesto: `immersive/` y `preview/` (piloto
  antiguo de 3 destinos, no referenciado). No se borran: son archivos del usuario.

**Licencias:** no se declara ninguna. `PROCEDENCIA.md` dice autor, fuente y licencia desconocidos y
publicación no autorizada. La asociación geográfica está confirmada; el permiso de uso, no.

**Audio:** no se inició ni se modificó nada de audio en esta misión.

## Etapa F — Regresión (completada en lo ejecutado)

`ng build` OK, `ng test --watch=false` 211/211, regresión de navegación y portal OK, 0 errores de
consola, 0 cambios en `/seccion1` y `/seccion2`.

## Etapa G — Auditoría final (completada)

Revisión independiente en `AUDITORIA_FINAL_CONSOLIDACION_ATLAS.md`, con veredicto
**APROBADO CON OBSERVACIONES**.
