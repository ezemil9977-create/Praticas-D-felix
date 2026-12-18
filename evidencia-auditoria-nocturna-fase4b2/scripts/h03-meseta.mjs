/**
 * Profundización de H-03: mapa fino (1° de elevación) de la meseta saturada del
 * factor solar, y valores exactos de `noche` y `terminador` en los extremos.
 * Replica las fórmulas de `globe-material.ts`. Solo lectura.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

const atmDia = (ndl) => ss(-0.28, 0.42, ndl);
const atmDusk = (ndl) => ss(-0.38, 0.02, ndl) * (1 - ss(0.02, 0.38, ndl));
const crudo = (ndl) => 0.2 + 0.8 * (1 - atmDia(ndl)) + 0.6 * atmDusk(ndl);
const final = (ndl) => clamp(crudo(ndl), 0, 1.25);

// Mapa cada 1° de elevación solar (-90 a 90)
const filas = [];
for (let deg = -90; deg <= 90; deg++) {
  const ndl = Math.sin((deg * Math.PI) / 180);
  filas.push({
    elev: deg,
    ndl: +ndl.toFixed(5),
    noche: +(1 - atmDia(ndl)).toFixed(4),
    terminador: +atmDusk(ndl).toFixed(4),
    crudo: +crudo(ndl).toFixed(4),
    final: +final(ndl).toFixed(4),
    saturado: crudo(ndl) > 1.25,
  });
}
const saturados = filas.filter((f) => f.saturado);
// Bordes exactos de la meseta buscando la raíz de crudo(ndl) = 1.25
let lo = -0.5, hi = 0;
for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (crudo(m) > 1.25) hi = m; else lo = m; }
const ndlIzq = (lo + hi) / 2;
let a = 0, b = 0.5;
for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (crudo(m) > 1.25) a = m; else b = m; }
const ndlDer = (a + b) / 2;
const deg = (ndl) => +((Math.asin(ndl) * 180) / Math.PI).toFixed(3);

// Máximo crudo exacto
let max = { v: -1 };
for (let i = 0; i <= 2000000; i++) {
  const ndl = -1 + (2 * i) / 2000000;
  const v = crudo(ndl);
  if (v > max.v) max = { v, ndl };
}

const resumen = {
  formula: '0.20 + 0.80*(1-daySide) + 0.60*dusk, clamp 0..1.25',
  maximoCrudo: +max.v.toFixed(5),
  elevacionDelMaximo: deg(max.ndl),
  ndlDelMaximo: +max.ndl.toFixed(5),
  meseta: {
    ndlIzquierda: +ndlIzq.toFixed(5),
    ndlDerecha: +ndlDer.toFixed(5),
    elevacionIzquierda: deg(ndlIzq),
    elevacionDerecha: deg(ndlDer),
    anchoGrados: +(deg(ndlDer) - deg(ndlIzq)).toFixed(2),
    filasDe1Grado: saturados.length,
    primeraFila: saturados[0],
    ultimaFila: saturados[saturados.length - 1],
  },
  valoresEnLaMeseta: {
    noche: { min: +Math.min(...saturados.map((f) => f.noche)).toFixed(4), max: +Math.max(...saturados.map((f) => f.noche)).toFixed(4) },
    terminador: { min: +Math.min(...saturados.map((f) => f.terminador)).toFixed(4), max: +Math.max(...saturados.map((f) => f.terminador)).toFixed(4) },
  },
  nota: 'Toda la meseta tiene el mismo alpha: el delta de exposición no cambia dentro de 12,7° de elevación.',
};

mkdirSync(join(ROOT, 'datos'), { recursive: true });
mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'h03-meseta-saturada.json'), JSON.stringify({ resumen, filas }, null, 2));

const md = [
  '# H-03 — mapa fino de la meseta saturada del factor solar',
  '',
  `Fórmula cruda en la meseta: **${resumen.maximoCrudo}** (máximo en elevación ${resumen.elevacionDelMaximo}°), recortada a **1,25**.`,
  '',
  `- Borde izquierdo: ndl = ${resumen.meseta.ndlIzquierda} → elevación **${resumen.meseta.elevacionIzquierda}°**.`,
  `- Borde derecho: ndl = ${resumen.meseta.ndlDerecha} → elevación **${resumen.meseta.elevacionDerecha}°**.`,
  `- Ancho: **${resumen.meseta.anchoGrados}°** de elevación solar.`,
  `- Dentro de la meseta: \`noche\` ∈ [${resumen.valoresEnLaMeseta.noche.min}, ${resumen.valoresEnLaMeseta.noche.max}], \`terminador\` ∈ [${resumen.valoresEnLaMeseta.terminador.min}, ${resumen.valoresEnLaMeseta.terminador.max}].`,
  '',
  '| Elevación | ndl | noche | terminador | crudo | final | saturado |',
  '|---:|---:|---:|---:|---:|---:|:--:|',
  ...filas.filter((f) => f.elev >= -14 && f.elev <= 8).map(
    (f) => `| ${f.elev}° | ${f.ndl} | ${f.noche} | ${f.terminador} | ${f.crudo} | ${f.final} | ${f.saturado ? '**sí**' : 'no'} |`
  ),
  '',
  `Filas de 1° saturadas: ${resumen.meseta.filasDe1Grado}.`,
].join('\n');
writeFileSync(join(ROOT, 'tablas', 'h03-meseta-saturada.md'), md);
console.log(JSON.stringify(resumen, null, 2));
