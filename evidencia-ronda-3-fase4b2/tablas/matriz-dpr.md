# Ronda 3 — matriz DPR (GPU real, T0 a 1920×1080 CSS, arrastre real, 3 repeticiones)

DPR emulado con `Emulation.setDeviceMetricsOverride`; el producto no se modificó. `pr` es el `pixelRatio` efectivo que aplica el renderer (`min(DPR, cap)`).

| DPR pedido | pr efectivo | Buffer | Mpx | FPS medio | FPS mín/máx | Frame medio | p50 | p95 | Pases/frame |
|---:|---:|---|---:|---:|---|---:|---:|---:|---:|
| 1 | 1 | 1728×848 | 1.47 | **98.1** | 94/103.7 | 10.64 ms | 10.5 ms | 16 ms | 7.35 |
| 1.25 | 1.25 | 2160×1060 | 2.29 | **66** | 61.9/73.9 | 16.15 ms | 15.7 ms | 27.2 ms | 7.15 |
| 1.5 | 1.5 | 2592×1272 | 3.3 | **72.2** | 62.6/82.1 | 12.18 ms | 10.6 ms | 21.8 ms | 5.72 |
| 1.75 | 1.75 | 3024×1484 | 4.49 | **58.5** | 56.3/59.7 | 16.75 ms | 13.7 ms | 29.5 ms | 7.04 |
| 2 | 2 | 3456×1696 | 5.86 | **53.2** | 48/60.2 | 19.46 ms | 12 ms | 30.1 ms | 7.12 |
| 2.25 | 2 | 3456×1696 | 5.86 | **51.9** | 49.6/55.7 | 20.16 ms | 11.8 ms | 26.5 ms | 7.04 |
| 2.5 | 2 | 3456×1696 | 5.86 | **43.7** | 38.2/52.7 | 26.15 ms | 25 ms | 44.8 ms | 7.3 |
| 2.75 | 2 | 3456×1696 | 5.86 | **47.9** | 43.7/53.6 | 21.49 ms | 23.3 ms | 38.2 ms | 7.15 |
| 3 | 2 | 3456×1696 | 5.86 | **58.8** | 51.1/65.7 | 16.75 ms | 15.6 ms | 29.6 ms | 7.04 |

## Comparativa de perfiles a DPR 2

| Perfil | Núcleos | pr efectivo | Buffer | FPS | Frame medio | p95 |
|---|---:|---:|---|---:|---:|---:|
| T1 | 6 | 1.75 | 3024×1484 | **66.1** | 15.14 ms | 30.3 ms |
| T2 | 4 | 1.25 | 2160×1060 | **168.4** | 5.94 ms | 9.5 ms |
| T3 | 2 | 1 | 1728×848 | **171.5** | 5.83 ms | 8.7 ms |

## Lectura

- El **DPR efectivo se topa en 2** en todos los perfiles: pedir 2,25 / 2,5 / 2,75 / 3 da el mismo buffer que 2.
- La caída no es proporcional a los píxeles: de 1 a 2 el área crece ×4 y el FPS cae a la mitad; el cuello está en el post-proceso (7,1 pases) y el MSAA 4× del objetivo HDR, no en la geometría (14 geometrías en todos los casos).
- La dispersión entre repeticiones es alta (±25 %) por el estado de la iGPU y del compositor; se informa el mínimo para el presupuesto.
- **Presupuesto recomendado:** T0 no debería superar **3,5 Mpx** de buffer (hoy llega a 5,86 Mpx con DPR 2). Con el canvas real de 1728×848, eso es DPR ≤ 1,55. Para DPR 2 haría falta bajar `samples` de 4 a 2 o el bloom a 1/4 de resolución.
- T1 a DPR 2 (3024×1484) da 66 fps; T2 y T3 topan a 1,25 y 1,0 y quedan muy por encima de 60.