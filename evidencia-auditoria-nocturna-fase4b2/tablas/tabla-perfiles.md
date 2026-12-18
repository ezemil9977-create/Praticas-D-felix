# Bloque C — comparación cuantitativa T0 / T1 / T2 / T3 (1920×1080)

Medición: 180 rayos por captura (se descartan los que salen del canvas), perfil radial bilineal,
exceso de luminancia sobre el cielo local. `uIntensidad` leída del motor en vivo.

| Perfil | uIntensidad | Glow | Estado solar | Exceso mediana | Exceso p90 | Exceso día | Exceso noche | Pico (px tras el limbo) | FWHM (px) | L base cielo |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| T0 | 0.6 | 0.05 | dia-pleno | 90.91 | 191.21 | 60.27 | 100.84 | 5.33 | 16.25 | 15.24 |
| T0 | 0.6 | 0.05 | terminador | 50.7 | 178.49 | 57.12 | 46.71 | 8.96 | 15.5 | 15.24 |
| T0 | 0.6 | 0.05 | noche | 59.02 | 168.68 | 76.05 | 55.77 | 9.96 | 16.88 | 15.24 |
| T1 | 0.51 | 0.0425 | dia-pleno | 75.29 | 187.1 | 56.61 | 89.6 | 4.83 | 16.25 | 15.24 |
| T1 | 0.51 | 0.0425 | terminador | 46.05 | 179.62 | 47.73 | 42.79 | 8.83 | 16.75 | 15.24 |
| T1 | 0.51 | 0.0425 | noche | 60.42 | 170.64 | 65.02 | 58.94 | 8.58 | 17 | 15.24 |
| T2 | 0.27 | — | dia-pleno | 65.86 | 177.74 | 68.7 | 64.46 | 3.71 | 13.63 | 15.24 |
| T2 | 0.27 | — | terminador | 35.69 | 177.84 | 88.56 | 33.56 | 9.08 | 5.88 | 15.24 |
| T2 | 0.27 | — | noche | 43.02 | 162.96 | 89.22 | 38.75 | 6.83 | 9.75 | 15.24 |
| T3 | 0 | — | dia-pleno | 18.43 | 153.52 | 26.42 | 17.21 | 13.33 | 3.5 | 15.24 |
| T3 | 0 | — | terminador | 18.43 | 175.36 | — | 17.33 | 13.33 | 3.5 | 15.24 |
| T3 | 0 | — | noche | 18.43 | 153.52 | 0.76 | 20.9 | 13.33 | 3.5 | 15.24 |

R = radio aparente del planeta en píxeles (proyección real de la cámara).
- T0: R = 460.42 px; rayos válidos 90/180; recorte superior 36.25 px, inferior 32.25 px.
- T1: R = 460.42 px; rayos válidos 90/180; recorte superior 36.25 px, inferior 36.25 px.
- T2: R = 460.42 px; rayos válidos 90/180; recorte superior 36.25 px, inferior 36.25 px.
- T3: R = 460.42 px; rayos válidos 90/180; recorte superior 36.25 px, inferior 36.25 px.