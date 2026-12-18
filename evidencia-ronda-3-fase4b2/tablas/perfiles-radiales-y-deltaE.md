# Ronda 3 — perfiles radiales y ΔE76 contra la paleta

Captura en sRGB (`Page.captureScreenshot`). ΔE76 calculado con conversión sRGB → lineal → XYZ D65 → Lab.

| Color | Hex | Lab |
|---|---|---|
| abismo | #030817 | L 2.3 a 1.51 b -8.12 |
| oceanoProfundo | #082C43 | L 16.79 a -2.97 b -18.02 |
| energiaOceanica | #087E91 | L 48.28 a -21.65 b -18.44 |
| bioluminiscencia | #39D6D0 | L 78.18 a -40.47 b -8.62 |
| hielo | #A7DCE5 | L 84.51 a -14.9 b -9.95 |
| doradoSolar | #D4A857 | L 71.34 a 6.98 b 47.31 |

| Caso | Eje | Pico RGB | L | Croma | ΔE dorado | ΔE hielo | ΔE océano profundo | ΔE energía oceánica | ΔE abismo |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| T0-dia | derecha | 197,198,200 | 197.93 | 3 | 49.7 | 18 | 65.4 | 42 | 77.9 |
| T0-dia | izquierda | 189,189,192 | 189.22 | 3 | 49.5 | 19.3 | 62.2 | 39.8 | 74.7 |
| T0-dia | arriba | 35,41,53 | 40.59 | 18 | 78.6 | 69.8 | 10.1 | 40.1 | 14.2 |
| T0-dia | abajo | 72,75,86 | 75.16 | 14 | 67.2 | 55.1 | 19.3 | 30.5 | 29.7 |
| T0-noche | derecha | 129,134,136 | 133.08 | 7 | 52.2 | 33 | 42.1 | 27.2 | 53.7 |
| T0-noche | izquierda | 160,165,168 | 164.15 | 8 | 50.3 | 23.2 | 53.1 | 32.4 | 65.5 |
| T0-noche | arriba | 16,17,29 | 17.65 | 13 | 86.2 | 81.1 | 16.1 | 50.4 | 3.3 |
| T0-noche | abajo | 73,76,87 | 76.16 | 14 | 67 | 54.7 | 19.7 | 30.3 | 30.1 |
| T3-dia | derecha | 99,45,0 | 53.23 | 99 | 49.7 | 83.3 | 59.8 | 73.2 | 53.6 |
| T3-dia | izquierda | 160,165,168 | 164.15 | 8 | 50.3 | 23.2 | 53.1 | 32.4 | 65.5 |
| T3-dia | arriba | 5,13,21 | 11.88 | 16 | 86.2 | 82.5 | 18.8 | 51.4 | 3.8 |
| T3-dia | abajo | 71,74,85 | 74.16 | 14 | 67.5 | 55.5 | 19 | 30.7 | 29.3 |

Nota: el borde del canvas lleva una máscara radial CSS (`#000 76%, transparent 92%`), así que los píxeles por fuera del 92 % de la elipse son fondo del documento, no del motor.