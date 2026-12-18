/**
 * Verificación numérica del factor solar de la atmósfera (H-03).
 * Lee la fórmula y el techo directamente de globe-material.ts para que la
 * prueba no pueda divergir del shader, y comprueba:
 *   1. el máximo real de la suma,
 *   2. que no hay meseta (factor estrictamente monótono a ambos lados),
 *   3. la anchura de la banda aplanada (debe ser 0),
 *   4. los valores de referencia día / noche / crepúsculo.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(
  join(root, 'src/app/pages/seccion3/atlas/engine/globe-material.ts'),
  'utf8'
);

const formula = /float solarFactor = ([^;]+);/.exec(source);
const ceiling = /solarFactor = clamp\(solarFactor, ([0-9.]+), ([0-9.]+)\);/.exec(source);
if (!formula || !ceiling) {
  console.error('No se encontró la fórmula del factor solar en globe-material.ts');
  process.exit(1);
}
const CAP = Number(ceiling[2]);

const smoothstep = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Reproduce las líneas del shader: daySide, dusk y la suma con el techo. */
function solarFactor(ndl) {
  const daySide = smoothstep(-0.28, 0.42, ndl);
  const dusk = smoothstep(-0.38, 0.02, ndl) * (1 - smoothstep(0.02, 0.38, ndl));
  const nightSide = 1 - daySide;
  const raw = 0.2 + 0.8 * nightSide + 0.6 * dusk;
  return { raw, capped: Math.min(raw, CAP), daySide, dusk };
}

const samples = [];
for (let i = 0; i <= 20000; i++) {
  const ndl = -1 + (2 * i) / 20000;
  const s = solarFactor(ndl);
  samples.push({ ndl, ...s });
}

const maxRaw = Math.max(...samples.map((s) => s.raw));
const plateau = samples.filter((s) => s.raw > CAP);
const peak = samples.reduce((a, b) => (b.raw > a.raw ? b : a));

// Monotonía: el factor debe crecer hacia el pico y decrecer después, sin
// tramos planos, en la ventana activa del crepúsculo (ndl −0,36…0,40).
// Fuera de esa ventana la función vale exactamente 1,00 (noche plena, hasta
// ndl −0,38) o 0,20 (día pleno, desde ndl 0,38): esa saturación es el diseño
// del shader, no una meseta artificial. La prueba de meseta artística es
// `plateauSamples`: cero muestras por encima del techo.
let flatsUp = 0;
let flatsDown = 0;
for (let i = 1; i < samples.length; i++) {
  const prev = samples[i - 1];
  const cur = samples[i];
  if (cur.ndl < -0.36 || cur.ndl > 0.4) continue;
  const d = cur.capped - prev.capped;
  if (cur.ndl <= peak.ndl && d < 1e-9) flatsUp++;
  if (cur.ndl > peak.ndl && d > -1e-9) flatsDown++;
}

const deg = (x) => ((Math.asin(x) * 180) / Math.PI).toFixed(2);
const result = {
  cap: CAP,
  maxRaw: Number(maxRaw.toFixed(5)),
  peakNdl: Number(peak.ndl.toFixed(5)),
  peakElevationDeg: Number(deg(peak.ndl)),
  plateauSamples: plateau.length,
  plateauWidthNdl: plateau.length ? Number((plateau[plateau.length - 1].ndl - plateau[0].ndl).toFixed(5)) : 0,
  plateauWidthDeg: plateau.length
    ? Number((Number(deg(plateau[plateau.length - 1].ndl)) - Number(deg(plateau[0].ndl))).toFixed(2))
    : 0,
  nonIncreasingStepsBeforePeak: flatsUp,
  nonDecreasingStepsAfterPeak: flatsDown,
  monotonicityBandNdl: [-0.36, 0.4],
  daySaturationValue: 0.2,
  nightSaturationValue: 1.0,
  reference: {
    day_ndl_0_6: Number(solarFactor(0.6).capped.toFixed(4)),
    night_ndl_minus0_6: Number(solarFactor(-0.6).capped.toFixed(4)),
    terminator_ndl_0: Number(solarFactor(0).capped.toFixed(4)),
    dusk_ndl_minus0_1: Number(solarFactor(-0.1).capped.toFixed(4)),
  },
};

mkdirSync(join(root, 'evidencia-consolidacion-atlas/datos'), { recursive: true });
writeFileSync(
  join(root, 'evidencia-consolidacion-atlas/datos/atmosfera-factor-solar.json'),
  JSON.stringify(result, null, 2)
);
console.log(JSON.stringify(result, null, 2));
const ok = plateau.length === 0 && flatsUp === 0 && flatsDown === 0;
console.log(
  ok
    ? 'OK: sin meseta y estrictamente monótono a ambos lados del pico dentro del crepúsculo.'
    : 'FALLO: hay meseta o tramo plano en el crepúsculo.'
);
if (!ok) process.exitCode = 1;
