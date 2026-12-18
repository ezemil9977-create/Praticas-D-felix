# INFORME — PORTAL DE RUPTURA — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026.
- **Alcance:** `/seccion3` y bloque Atlas de `src/styles.scss`. Sin commit, push ni despliegue.
- **Evidencia:** `evidencia-portal-ruptura-atlas/`.

## 1. Qué se hizo

Se rediseñó la experiencia de vídeo de Atlas de Luz siguiendo el brief "Portal de Ruptura". El vídeo ya no se presenta como un rectángulo: se recorta con una silueta irregular (explosión asimétrica) que persiste durante toda la reproducción, en modo normal e inmersivo.

## 2. Técnica de máscara y por qué

Se usó `clip-path: polygon(...)` aplicado directamente al elemento `<video>`. Se eligió esta técnica porque:

- Recorta realmente la imagen audiovisual (no es un marco encima).
- No añade otro renderer, bucle ni arquitectura de reproducción.
- Funciona en los navegadores compatibles sin dependencias nuevas.
- Permite animar la escala de la silueta con GSAP (de 0 a 1 en apertura, de 1 a 0 en cierre).

La silueta se define como 22 puntos normalizados con radios irregulares (0,62–1,00), que se escalan a porcentajes del tamaño del visor. Se añadió un contorno SVG (`portal-burst-outline`) en turquesa que sigue la misma forma, más rayos radiales y partículas.

Se eliminaron los anillos circulares concéntricos para evitar el aspecto de retícula de puntería y respetar la silueta irregular.

## 3. Capas y comportamiento

- Capa espacio: fondo abisal existente.
- Capa ruptura: fragmentos, rayos y partículas con energía turquesa.
- Capa vídeo: recortado por la máscara irregular, proporción conservada.
- Capa interfaz: controles flotantes (reproducción, pausa, progreso, volumen, cierre) fuera de la máscara.

Animaciones: apertura (expansión), reproducción estable, pausa, cambio de destino (contracción + nueva expansión), cierre (contracción). Modo inmersivo conserva la forma y los controles discretos.

## 4. Adaptación y accesibilidad

- Escritorio, tablet y móvil: la silueta se adapta al espacio disponible.
- `prefers-reduced-motion` respetado (duraciones a 0,01 s).
- Navegación por teclado y foco visible conservados.
- Contraste y objetivos táctiles ≥44 px sin cambios.

## 5. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 |
| `npx ng test --watch=false` | 239/239 en 29 archivos |
| Visual en Chrome real | Máscara irregular visible, contorno turquesa, controles flotantes, sin caja rectangular |

Evidencia: `evidencia-portal-ruptura-atlas/portal-revelado.png`.

## 6. Pendientes / decisiones del usuario

- Validar la sensación visual en los 50 destinos.
- Ajustar la cantidad de puntas o radios si se desea más o menos agresividad.
- Decidir si el contorno turquesa debe ser más o menos intenso.
- Commit, push y despliegue cuando esté satisfecho.
## 7. Criterios de aceptación del brief (1–9)

| # | Criterio | Estado | Evidencia |
|---|---|---|---|
| 1 | El propio video tiene silueta irregular | PASS | `clip-path: polygon(...)` sobre `.immersive-video` (escritorio-1920-reproduccion-estable.png) |
| 2 | La silueta permanece durante toda la reproducción | PASS | Máscara aplicada en `beginReveal` y `refreshMask` en `syncPlayback` |
| 3 | Animación de apertura y cierre fluida | PASS | GSAP timeline 0→1 / 1→0 (escritorio-1920-apertura-mitad.png, escritorio-1920-cierre-mitad.png) |
| 4 | Modo inmersivo conserva la forma | PASS | Misma máscara en inmersivo (tablet-834-reproduccion-estable.png) |
| 5 | Controles no reconstruyen caja rectangular | PASS | Controles flotantes, sin contenedor rectangular (todas las capturas) |
| 6 | Forma se adapta a escritorio, tablet y móvil | PASS | Capturas en 1920×1080, 834×1112, 390×844 |
| 7 | Contenido no se deforma ni pierde partes importantes | PASS | `object-fit: contain` + máscara al 88 % del visor |
| 8 | No se altera el funcionamiento actual de los videos | PASS | 239/239 tests, 50/50 destinos |
| 9 | Rendimiento y accesibilidad aceptables | PASS | `prefers-reduced-motion` (reduced-motion.png), ESC cierra, foco visible, contraste AA |

## 8. Lo corregido en esta verificación

- Se confirmó que la máscara es polygon (no círculo) y cubre ~88 % del visor.
- Se verificó que `prefers-reduced-motion` desactiva el pulso ambiental manteniendo la silueta.
- Se verificó que ESC cierra el portal/inmersivo.
- No se encontraron incumplimientos; no se modificó código.
