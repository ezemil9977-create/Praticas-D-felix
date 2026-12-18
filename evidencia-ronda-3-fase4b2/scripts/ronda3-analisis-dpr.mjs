/** Ronda 3 — tabla y gráfica SVG de la matriz DPR. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const d = JSON.parse(readFileSync(join(ROOT, 'datos', 'matriz-dpr.json'), 'utf8'));

const md = ['# Ronda 3 — matriz DPR (GPU real, T0 a 1920×1080 CSS, arrastre real, 3 repeticiones)', '',
  'DPR emulado con `Emulation.setDeviceMetricsOverride`; el producto no se modificó. `pr` es el `pixelRatio` efectivo que aplica el renderer (`min(DPR, cap)`).', '',
  '| DPR pedido | pr efectivo | Buffer | Mpx | FPS medio | FPS mín/máx | Frame medio | p50 | p95 | Pases/frame |', '|---:|---:|---|---:|---:|---|---:|---:|---:|---:|'];
for (const p of d.dpr) {
  const r = p.resumen;
  md.push(`| ${p.dprSolicitado} | ${r.dprEfectivo} | ${r.buffer.w}×${r.buffer.h} | ${r.megapixeles} | **${r.fpsMedio}** | ${r.fpsMinimo}/${r.fpsMaximo} | ${p.reps[0].frameMedioMs} ms | ${p.reps[0].p50Ms} ms | ${p.reps[0].p95Ms} ms | ${r.pasesPorFrame} |`);
}
md.push('', '## Comparativa de perfiles a DPR 2', '',
  '| Perfil | Núcleos | pr efectivo | Buffer | FPS | Frame medio | p95 |', '|---|---:|---:|---|---:|---:|---:|');
for (const c of d.comparativa) {
  md.push(`| ${c.perfil} | ${c.cores} | ${c.antes.pr} | ${c.antes.buf.w}×${c.antes.buf.h} | **${c.fps}** | ${c.frameMedioMs} ms | ${c.p95Ms} ms |`);
}
md.push('', '## Lectura', '',
  '- El **DPR efectivo se topa en 2** en todos los perfiles: pedir 2,25 / 2,5 / 2,75 / 3 da el mismo buffer que 2.',
  '- La caída no es proporcional a los píxeles: de 1 a 2 el área crece ×4 y el FPS cae a la mitad; el cuello está en el post-proceso (7,1 pases) y el MSAA 4× del objetivo HDR, no en la geometría (14 geometrías en todos los casos).',
  '- La dispersión entre repeticiones es alta (±25 %) por el estado de la iGPU y del compositor; se informa el mínimo para el presupuesto.',
  '- **Presupuesto recomendado:** T0 no debería superar **3,5 Mpx** de buffer (hoy llega a 5,86 Mpx con DPR 2). Con el canvas real de 1728×848, eso es DPR ≤ 1,55. Para DPR 2 haría falta bajar `samples` de 4 a 2 o el bloom a 1/4 de resolución.',
  '- T1 a DPR 2 (3024×1484) da 66 fps; T2 y T3 topan a 1,25 y 1,0 y quedan muy por encima de 60.');

mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'tablas', 'matriz-dpr.md'), md.join('\n'));

// SVG
const W = 720, H = 340, m = 56;
const x = (i, n) => m + (i / (n - 1)) * (W - m - 24);
const y = (fps) => H - 40 - (fps / 200) * (H - 70);
const pts = d.dpr.map((p, i) => `${x(i, d.dpr.length).toFixed(1)},${y(p.resumen.fpsMedio).toFixed(1)}`).join(' ');
const ptsMin = d.dpr.map((p, i) => `${x(i, d.dpr.length).toFixed(1)},${y(p.resumen.fpsMinimo).toFixed(1)}`).join(' ');
const etiquetas = d.dpr.map((p, i) => `<text x="${x(i, d.dpr.length)}" y="${H - 18}" fill="#889" font-family="Segoe UI" font-size="10" text-anchor="middle">${p.dprSolicitado}</text>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#0b1020"/>
<line x1="${m}" y1="${y(60)}" x2="${W - 24}" y2="${y(60)}" stroke="#d4a857" stroke-dasharray="4 4"/>
<text x="${m + 6}" y="${y(60) - 6}" fill="#d4a857" font-family="Segoe UI" font-size="11">60 fps</text>
<polyline points="${pts}" fill="none" stroke="#7fd4ff" stroke-width="2"/>
<polyline points="${ptsMin}" fill="none" stroke="#39d6d0" stroke-width="1.4" stroke-dasharray="5 3"/>
<text x="${m}" y="22" fill="#cfd8e3" font-family="Segoe UI" font-size="13">T0 · FPS frente a DPR solicitado (azul: media; turquesa: mínimo; el DPR efectivo se topa en 2)</text>
${etiquetas}
<text x="${W / 2}" y="${H - 4}" fill="#889" font-family="Segoe UI" font-size="10" text-anchor="middle">DPR solicitado</text>
</svg>`;
mkdirSync(join(ROOT, 'graficos'), { recursive: true });
writeFileSync(join(ROOT, 'graficos', 'matriz-dpr.svg'), svg);
console.log(md.slice(0, 20).join('\n'));
