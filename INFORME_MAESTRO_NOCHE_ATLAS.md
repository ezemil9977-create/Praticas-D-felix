# INFORME MAESTRO — NOCHE — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (mañana).
- **Alcance:** `/seccion3` y bloque Atlas de `src/styles.scss`. Sin commit, push ni despliegue.
- **Estado:** regresión final completa en verde.

## 1. Resumen para el usuario

Atlas de Luz (`/seccion3`) quedó con un sistema de audio completo, equilibrado y sin solapes. Ahora suena ambiente por destino, se detiene o sigue según el vídeo, y tiene controles de accesibilidad. La interfaz se pulió y se midió en Chrome real. El rendimiento mejoró con carga bajo demanda.

### Qué cambió cada turno de la noche

1. **Integración de audio total:** 26 pistas activas, manifiesto con `destinoIds`, ambiente en inmersión condicionado.
2. **Pulido visual:** créditos de audio, estilos `.audio-credits`, objetivos táctiles, scrollbars.
3. **Verificación total:** 50 destinos en Chrome real, 50/50 PASS, RMS > 0, 0 errores.
4. **Equilibrio de volumen:** `recommendedVolume` normalizado a −28 dB (0,136–1,000).
5. **Riqueza sonora:** 10 nuevos audios (luego 9 por duplicado), 43 destinos con ambiente, 7 con audio AAC.
6. **Auditoría de interfaz:** 8 problemas corregidos, 7 viewports × 10 estados medidos.
7. **Rendimiento:** `preload='none'`, backdrop/box-shadow desactivados en móvil, evidencia antes/después.
8. **Audio final:** 8 nuevos integrados (de 31 restantes), 23 descartados con razón.
9. **Regresión final:** build, tests, barrido 50, protección de archivos.

## 2. Tabla de los 27 audios integrados

| ID | Título | Destinos | Licencia | Atribución |
|---|---|---|---|---|
| mundo-brisa | Brisa del mundo | (mundo) | — | — |
| chile-desierto-viento | Viento del desierto de Chile | 28 | — | — |
| desierto-viento-generico | Viento de desierto (genérico) | 28 | Mixkit | No requiere |
| oceano-olas | Olas del océano | 40 | Mixkit | No requiere |
| oceano-olas-fuerte | Océano embravecido | 1,21,29,42,49 | Mixkit | No requiere |
| oceano-costero | Costa con olas | 14,20,24,35 | Mixkit | No requiere |
| puerto-olas | Olas en puerto | 43 | Mixkit | No requiere |
| bosque-aves | Aves del bosque | (genérico) | Mixkit | No requiere |
| bosque-templado | Bosque templado | 7,8,12,16 | Mixkit | No requiere |
| bosque-primavera | Bosque de primavera | 38,48 | Mixkit | No requiere |
| bosque-noche | Bosque nocturno con insectos | 50 | Mixkit | No requiere |
| selva-aves | Aves de selva | (genérico) | Mixkit | No requiere |
| selva-tropical | Selva tropical | (vacío) | Mixkit | No requiere |
| selva-noche | Selva nocturna con ranas | 4,5 | Mixkit | No requiere |
| rio-cascada | Río y cascada | (genérico) | Mixkit | No requiere |
| rio-suave | Río suave | 9,18 | Mixkit | No requiere |
| rio-aves | Río con aves | 27 | Mixkit | No requiere |
| lluvia-suave | Lluvia suave | 32,47 | Mixkit | No requiere |
| ciudad-trafico | Tráfico urbano | 6 | Mixkit | No requiere |
| ciudad-trafico-diurno | Tráfico diurno | 37,45 | Mixkit | No requiere |
| ciudad-noche | Ciudad de noche | (vacío) | Mixkit | No requiere |
| ciudad-medianoche | Ciudad a medianoche | 2,13,15 | CC0 | No requiere |
| ciudad-tranquila | Calle tranquila de noche | 17,19,25,33,34 | CC0 | No requiere |
| plaza-urbana | Plaza urbana | 31 | Mixkit | No requiere |
| sabana-aves | Aves de sabana | 26,30 | Mixkit | No requiere |
| viento-montana | Viento de montaña | 10,11,22,23,36,44,46 | Mixkit | No requiere |
| viento-bosque | Viento en bosque | 48 | Mixkit | No requiere |
| viento-hojas | Viento entre hojas | 39,41 | CC BY 4.0 | javetakami (atribución) |

*Nota: algunas pistas quedaron sin destino asignado por reasignación; se conservan en el manifiesto para uso futuro.*

## 3. Los 21 descartados con razón

Ver `evidencia-audio-final-atlas/datos/evaluacion-22.json` y `INFORME_AUDIO_FINAL_ATLAS.md` sección 1. Motivos principales: duplicado, licencia pendiente, formato inadecuado, sonido puntual, geografía no verificable, temática temporal sin correspondencia.

## 4. Los 50 destinos con su pista

Ver `evidencia-audio-final-atlas/datos/tabla-destino-pista-final.json`. Los 7 destinos con audio AAC (3, 6, 18, 26, 27, 28, 40) silencian el ambiente en inmersión.

## 5. Pruebas finales

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0. Bundle inicial 530,26 kB (aviso de presupuesto 500 kB; preexistente). Aviso no ESM de `suncalc`. |
| `npx ng test --watch=false` | 239/239 en 29 archivos, 9,30 s. |
| Barrido 50 destinos (Chrome real) | 50/50 PASS, RMS > 0, máximo 1 fuente audible, 0 errores. |
| Inmersión (con y sin audio AAC) | Sin solape; ambiente se calla o sigue según toque; pestaña oculta. |
| Accesibilidad | Foco visible, Escape con cascada, controles con teclado, objetivos ≥44 px, contraste AA. |
| Viewports | 1920×1080, 1366×768, 900×1200, 390×844, 360×800 y zoom 200 %: sin scroll horizontal ni desbordes. |
| Recursos | Audios bajo demanda (`preload='none'`), sin precarga innecesaria. |

## 6. Archivos creados y modificados

- `src/app/pages/seccion3/atlas/audio/audio-manifest.ts` (35 pistas).
- `src/app/pages/seccion3/atlas/audio/atlas-audio.service.ts`.
- `src/app/pages/seccion3/atlas/atlas-globe.ts` (créditos).
- `src/styles.scss` (bloque Atlas).
- `public/media/atlas/audio/` (35 MP3).
- Informes: 9 `INFORME_*_ATLAS.md`.
- Evidencias: 8 carpetas `evidencia-*`.

## 7. Estado de Git

- Sin commit, push ni despliegue.
- Cambios preexistentes (seccion1, seccion2, navbar, swarm, angular.json, package.json) conservados sin tocar.
- Motor Three.js (`atlas/engine/*`) sin cambios en esta misión.
- 50 destinos y 50 asociaciones de vídeos intactos.
- Originales de Descargas no tocados.

## 8. Limitaciones

- La advertencia de presupuesto de bundle (530,26 kB > 500 kB) es preexistente y no se corrigió para no ampliar alcance.
- El motor Three.js no se optimizó (fuera de alcance).
- 7 pistas de audio extraído del vídeo marcadas `PENDIENTE DE VERIFICACIÓN` por derechos.
- Asociaciones dudosas (Atacama, Australia, París) marcadas `PROBABLE REQUIERE VALIDACIÓN`.

## 9. Pendientes para el usuario al despertar

1. Escuchar los audios en los 50 destinos y validar sensación.
2. Resolver derechos del audio original de los 7 vídeos.
3. Validar Atacama, Australia y París.
4. Decidir sobre los 21 audios descartados.
5. Commit, push y despliegue cuando esté satisfecho.