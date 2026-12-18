/**
 * Cálculo del encuadre del planeta antes y después de la corrección H-02.
 * Fórmula del radio proyectado (auditoría profunda Fase 4B-2, §B.2):
 *   R_px = (H/2) · tan(asin(1/d)) / tan(FOV/2)
 * FOV vertical 42° (LABEL_FOV_DEG, compartido con las etiquetas DOM).
 * Escribe JSON y tabla Markdown en evidencia-consolidacion-atlas/datos.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FOV = 42;
const CANONICAL = 2.6;
const MARGIN = 0.04;
const OUTPUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'datos');

/** Canvas CSS medido en la auditoría (viewport → canvas real). */
const CASES = [
  { viewport: '1920×1080', canvas: [1728, 848], tier: 'T0' },
  { viewport: '1366×768', canvas: [1229, 571], tier: 'T1' },
  { viewport: '900×1200', canvas: [810, 1003], tier: 'T1' },
  { viewport: '834×1112', canvas: [751, 920], tier: 'T2' },
  { viewport: '390×844', canvas: [350, 589], tier: 'T3' },
];

function radiusPx(width, height, distance) {
  const half = height / 2;
  return (half * Math.tan(Math.asin(1 / distance))) / Math.tan((FOV * Math.PI) / 360);
}

function fitDistance(aspect) {
  const tanHalf = Math.tan((FOV * Math.PI) / 360);
  const shortSide = (1 - MARGIN) * Math.min(1, aspect);
  return Math.sqrt(1 + 1 / Math.pow(tanHalf * shortSide, 2));
}

function portraitBoost(aspect) {
  if (aspect >= 1) return 0;
  return Math.max(0, Math.min(0.3, 0.8 * (1 - aspect)));
}

const rows = CASES.map(({ viewport, canvas, tier }) => {
  const [w, h] = canvas;
  const aspect = w / h;
  const oldDistance = CANONICAL + portraitBoost(aspect);
  const newDistance = Math.max(CANONICAL, fitDistance(aspect));
  const oldRadius = radiusPx(w, h, oldDistance);
  const newRadius = radiusPx(w, h, newDistance);
  const limit = Math.min(w, h) / 2;
  return {
    viewport,
    tier,
    canvasCss: `${w}×${h}`,
    aspect: Number(aspect.toFixed(4)),
    oldDistance: Number(oldDistance.toFixed(4)),
    newDistance: Number(newDistance.toFixed(4)),
    oldRadiusPx: Number(oldRadius.toFixed(2)),
    newRadiusPx: Number(newRadius.toFixed(2)),
    // Desborde del disco respecto del canvas (px). > 0 = se recorta.
    oldOverflowShortPx: Number((oldRadius - limit).toFixed(2)),
    newOverflowShortPx: Number((newRadius - limit).toFixed(2)),
    oldDiameterPctShort: Number(((2 * oldRadius * 100) / Math.min(w, h)).toFixed(1)),
    newDiameterPctShort: Number(((2 * newRadius * 100) / Math.min(w, h)).toFixed(1)),
  };
});

mkdirSync(OUTPUT, { recursive: true });
writeFileSync(join(OUTPUT, 'encuadre.json'), JSON.stringify({ fov: FOV, margin: MARGIN, rows }, null, 2));

const table = [
  '| Viewport | Perfil | Canvas CSS | Aspecto | d antes | d ahora | R antes (px) | R ahora (px) | Desborde antes | Desborde ahora | Diámetro antes | Diámetro ahora |',
  '|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...rows.map(
    (r) =>
      `| ${r.viewport} | ${r.tier} | ${r.canvasCss} | ${r.aspect} | ${r.oldDistance} | ${r.newDistance} | ${r.oldRadiusPx} | ${r.newRadiusPx} | ${r.oldOverflowShortPx} | ${r.newOverflowShortPx} | ${r.oldDiameterPctShort} % | ${r.newDiameterPctShort} % |`
  ),
];
writeFileSync(join(OUTPUT, 'encuadre.md'), `${table.join('\n')}\n`);

const worstOld = Math.max(...rows.map((r) => r.oldOverflowShortPx));
const worstNew = Math.max(...rows.map((r) => r.newOverflowShortPx));
console.log(table.join('\n'));
console.log(`\nPeor desborde antes: ${worstOld.toFixed(2)} px · ahora: ${worstNew.toFixed(2)} px`);
console.log(worstNew <= 0 ? 'OK: el disco cabe en las cinco resoluciones.' : 'FALLO: sigue habiendo desborde.');
