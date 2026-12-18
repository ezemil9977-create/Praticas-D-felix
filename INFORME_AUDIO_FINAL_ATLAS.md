# INFORME — AUDIO FINAL — ATLAS DE LUZ

- **Fecha:** 17 de diciembre de 2026 (octava parte de la noche)
- **Alcance:** `/seccion3`. Sin commits, push ni despliegue.
- **Evidencia:** `evidencia-audio-final-atlas/`.

## 1. Inventario completo (48) y destino final

De las 48 entradas del inventario, 19 se integraron en fases anteriores y 8 en esta fase. Las 21 restantes se descartaron con razón concreta. Total integrado: 35 pistas (26 previas + 8 nuevas + 1 pista duplicada retirada).

### Integradas en esta fase (8)

| ID final | Original | Destinos | Licencia | Crédito |
|---|---|---|---|---|
| bosque-primavera | mixkit-birds-in-the-spring-forest-1234.wav | 38, 48 | Mixkit | No requiere |
| rio-aves | mixkit-sounds-of-the-river-and-birds-2453.wav | 27 | Mixkit | No requiere |
| lluvia-suave | mixkit-light-rain-atmosphere-2474.wav | 32, 47 | Mixkit | No requiere |
| selva-noche | mixkit-forest-ambience-with-croaking-frogs-1241.wav | 4, 5 | Mixkit | No requiere |
| bosque-noche | mixkit-night-forest-with-insects-2414.wav | 50 | Mixkit | No requiere |
| ciudad-trafico-diurno | mixkit-road-traffic-sound-2463.wav | 37, 45 | Mixkit | No requiere |
| ciudad-medianoche | 871591__brunoboselli__medium-night-city-traffic-1.wav | 2, 13, 15 | CC0 | No requiere |
| ciudad-tranquila | 403489__lamamakesmusic__atmo_quiet_street_night.wav | 17, 19, 25, 33, 34 | CC0 | No requiere |
| viento-hojas | 195174__javetakami__wind-rustling-01.wav | 39, 41 | CC BY 4.0 | javetakami (atribución) |

### Descartadas (21)

| ID | Razón |
|---|---|
| audio-02 | Duplicado de sabana-aves (aves matutinas). |
| audio-03 | Búho nocturno sin destino nocturno; duplica bosque-aves. |
| audio-11 | Invierno con aves/viento; duplica bosque-templado y viento-montana. |
| audio-13 | Lluvia en bucle; duplica lluvia-suave. |
| audio-14 | Lluvia con truenos; duplica lluvia-suave. |
| audio-21 | Duplicado exacto de desierto-viento-generico. |
| audio-25 | Ambiente de puerto; duplica puerto-olas. |
| audio-26 | Sonido puntual (tren), no ambiente continuo. |
| audio-27 | Paseo urbano en Manila; geográfico no verificable. |
| audio-28 | Mercado nocturno en Ramallah; geográfico no verificable. |
| audio-29 | Ciudad a medianoche en m4a; duplica ciudad-medianoche. |
| audio-32 | Licencia pendiente de verificación. |
| audio-33 | Amanecer urbano; duplica ciudad-noche. |
| audio-34 | Ciudad y pasto en Países Bajos; geográfico no verificable. |
| audio-35 | Hora azul; temática temporal, sin correspondencia con destino. |
| audio-36 | Entorno natural remoto en m4a; duplica mundo-brisa. |
| audio-37 | Mañana suburbana en Brisbane; geográfico no verificable. |
| audio-39 | Grillo y tráfico; duplica bosque-noche y ciudad-trafico-diurno. |
| audio-41 | Ciudad lejana; duplica ciudad-noche. |
| audio-42 | Cantos de aves; duplica bosque-templado. |
| audio-45 | Hojas secas; duplica viento-hojas. |
| audio-46 | Grillos nocturnos; duplica bosque-noche. |
| audio-47 | Olas con guijarros; duplica puerto-olas. |
| audio-48 | Viento sintético; duplica viento-montana. |

## 2. Tabla destino por destino

Ver `evidencia-audio-final-atlas/datos/tabla-destino-pista-final.json` (50 destinos, 1 pista cada uno, máximo 1 fuente audible).

## 3. Créditos visibles

Panel de accesibilidad actualizado con Mixkit, CC0, CC BY (KVV_Audio, javetakami) y CC BY-NC (Geoff-Bremner-Audio).

## 4. Pruebas

| Comprobación | Resultado |
|---|---|
| `npx ng build` | EXIT 0 |
| `npx ng test --watch=false` | 239/239 en 29 archivos |
| Barrido 50 destinos (Chrome real) | 50/50 PASS, RMS > 0, 1 fuente audible, 0 errores de consola |
| Inmersión en 7 destinos con audio AAC | Sin solape |

## 5. Pendiente para el usuario

- Resolver derechos del audio original de los 7 vídeos.
- Validar asociaciones dudosas (Atacama, Australia, París).
- Revisar si conviene integrar alguno de los 21 descartados en el futuro.