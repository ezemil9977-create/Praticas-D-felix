# Ronda 3 — costura radial con paso de 1 px

Perfil desde 0,88 R hasta 1,22 R en 8 direcciones. Un anillo duro aparecería como un salto de luminancia aislado y repetido a la misma fracción de R.

| Resolución | Dirección | Salto en el limbo (L) | en R | Antes → después | Salto máximo del perfil | Truncada por el canvas |
|---|---|---:|---:|---|---:|---|
| 1920x1080 | derecha | 147.06 | 0.993 | 147.06 → 0 | 186.14 en 0.9647R | no |
| 1920x1080 | izquierda | 125.26 | 1.0125 | 176.86 → 51.6 | 125.26 en 1.0125R | no |
| 1920x1080 | arriba | 0 | undefined | undefined → undefined | 0.86 en 0.9061R | sí |
| 1920x1080 | abajo | 0 | undefined | undefined → undefined | 49.07 en 0.9169R | sí |
| 1920x1080 | diagonalNE | 17.51 | 1.0017 | 14.25 → 31.76 | 25.99 en 0.9495R | no |
| 1920x1080 | diagonalNO | 59.15 | 0.9952 | 22.01 → 81.16 | 99.22 en 0.943R | no |
| 1920x1080 | diagonalSE | 24.87 | 0.9995 | 11.59 → 36.46 | 139.7 en 0.8909R | no |
| 1920x1080 | diagonalSO | 12.58 | 1.0017 | 9.73 → 22.31 | 141.35 en 0.8887R | no |
| 1366x768 | derecha | 19 | 1.081 | 54.24 → 73.24 | 26.07 en 0.9777R | no |
| 1366x768 | izquierda | 0.71 | 1.0713 | 17.95 → 17.24 | 1 en 0.9035R | no |
| 1366x768 | arriba | 0 | undefined | undefined → undefined | 0.79 en 0.8971R | sí |
| 1366x768 | abajo | 0 | undefined | undefined → undefined | 0.72 en 0.8874R | sí |
| 1366x768 | diagonalNE | 21.85 | 0.9842 | 57.9 → 36.05 | 53.99 en 0.8842R | no |
| 1366x768 | diagonalNO | 96.2 | 0.9971 | 191.2 → 95 | 96.2 en 0.9971R | no |
| 1366x768 | diagonalSE | 17.58 | 1.0003 | 20.45 → 38.03 | 135.48 en 0.8842R | no |
| 1366x768 | diagonalSO | 10.01 | 1.0035 | 12.73 → 22.74 | 88.89 en 0.8906R | no |
| 834x1112 | derecha | — | — | — | — | sí (el disco o el halo salen del canvas capturado) |
| 834x1112 | izquierda | — | — | — | — | sí (el disco o el halo salen del canvas capturado) |
| 834x1112 | arriba | 1.44 | 1.0379 | 8.74 → 7.3 | 5.93 en 0.9178R | sí |
| 834x1112 | abajo | 0.79 | 1.0017 | 8.09 → 7.3 | 35.65 en 0.9178R | sí |
| 834x1112 | diagonalNE | 1.07 | 0.9994 | 8.3 → 7.23 | 1.07 en 0.9994R | sí |
| 834x1112 | diagonalNO | 1.07 | 0.9994 | 8.3 → 7.23 | 1.72 en 1.115R | sí |
| 834x1112 | diagonalSE | 1 | 1.0696 | 8.81 → 7.81 | 1.07 en 0.9223R | sí |
| 834x1112 | diagonalSO | 1.72 | 0.9994 | 8.81 → 7.09 | 1.72 en 0.9994R | sí |
| 900x1200 | derecha | — | — | — | — | sí (el disco o el halo salen del canvas capturado) |
| 900x1200 | izquierda | — | — | — | — | sí (el disco o el halo salen del canvas capturado) |
| 900x1200 | arriba | 44.79 | 0.9886 | 9.87 → 54.66 | 136.41 en 0.9635R | sí |
| 900x1200 | abajo | 1 | 1.0429 | 8.02 → 9.02 | 52.86 en 0.8841R | sí |
| 900x1200 | diagonalNE | 0.93 | 1.0931 | 8.74 → 7.81 | 1 en 1.1098R | sí |
| 900x1200 | diagonalNO | 1 | 1.0492 | 7.02 → 8.02 | 1 en 1.0492R | sí |
| 900x1200 | diagonalSE | 1 | 1.0722 | 7.81 → 8.81 | 126.13 en 0.9029R | sí |
| 900x1200 | diagonalSO | 1 | 1.0722 | 7.81 → 8.81 | 1 en 1.0722R | sí |
| 390x844 | derecha | — | — | — | — | sí (el disco o el halo salen del canvas capturado) |
| 390x844 | izquierda | — | — | — | — | sí (el disco o el halo salen del canvas capturado) |
| 390x844 | arriba | 66.21 | 1.0024 | 80.59 → 14.38 | 67 en 0.9668R | sí |
| 390x844 | abajo | 1 | 1.0817 | 18.87 → 17.87 | 22.57 en 0.9113R | sí |
| 390x844 | diagonalNE | 0 | undefined | undefined → undefined | 0.72 en 0.9232R | sí |
| 390x844 | diagonalNO | 0 | undefined | undefined → undefined | 19.92 en 0.9034R | sí |
| 390x844 | diagonalSE | 0 | undefined | undefined → undefined | 1 en 0.9747R | sí |
| 390x844 | diagonalSO | 0 | undefined | undefined → undefined | 1 en 0.9747R | sí |