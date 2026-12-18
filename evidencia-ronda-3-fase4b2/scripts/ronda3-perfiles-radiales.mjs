/**
 * Ronda 3 — perfiles radiales de luminancia y ΔE76 contra la paleta.
 * Lee las capturas de `capturas/cromatica-*.png` y `datos/responsive-cromatica.json`.
 * Espacio de color: la captura es sRGB. Para ΔE se convierte sRGB → lineal →
 * XYZ (D65) → Lab. No se mezcla el valor lineal de escena con la captura.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, bilinear, luminance } from '../../evidencia-auditoria-nocturna-fase4b2/scripts/png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const meta = JSON.parse(readFileSync(join(ROOT, 'datos', 'responsive-cromatica.json'), 'utf8'));

const PALETA = {
  abismo: '#030817', oceanoProfundo: '#082C43', energiaOceanica: '#087E91',
  bioluminiscencia: '#39D6D0', hielo: '#A7DCE5', doradoSolar: '#D4A857',
};
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
function rgbToLab([r, g, b]) {
  const R = srgbToLinear(r / 255), G = srgbToLinear(g / 255), B = srgbToLinear(b / 255);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const deltaE76 = (a, b) => { const A = rgbToLab(a), B = rgbToLab(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
const croma = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);

const salida = { paleta: {}, casos: [] };

for (const [nombre, hex] of Object.entries(PALETA)) {
  const rgb = hexRgb(hex);
  salida.paleta[nombre] = { hex, rgb, lab: rgbToLab(rgb).map((v) => +v.toFixed(2)) };
}

for (const caso of meta.cromaticas) {
  const img = decodePng(join(ROOT, caso.archivo));
  const cr = caso.canvas.rect;
  const cx = cr.x + cr.w / 2;
  const cy = cr.y + cr.h / 2;
  const R = caso.globo.Rpx;
  const ejes = {
    derecha: [1, 0], izquierda: [-1, 0], arriba: [0, -1], abajo: [0, 1],
  };
  const perfiles = {};
  for (const [n, [dx, dy]] of Object.entries(ejes)) {
    const filas = [];
    for (let f = 0.82; f <= 1.55; f += 0.0025) {
      const p = bilinear(img, cx + dx * f * R, cy + dy * f * R).map(Math.round);
      filas.push({ f: +f.toFixed(4), rgb: p, L: +luminance(p).toFixed(2), croma: croma(p), dentroDelCanvas: cx + dx * f * R >= cr.x && cx + dx * f * R <= cr.x + cr.w && cy + dy * f * R >= cr.y && cy + dy * f * R <= cr.y + cr.h });
    }
    const validas = filas.filter((x) => x.dentroDelCanvas);
    const pico = validas.reduce((a, b) => (b.L > a.L ? b : a), validas[0]);
    perfiles[n] = { pico, filas };
  }
  const centro = bilinear(img, cx, cy).map(Math.round);
  const esquina = bilinear(img, 4, 4).map(Math.round);
  // ΔE del pico del halo contra la paleta (solo el más cercano y el dorado)
  const deltas = {};
  for (const n of Object.keys(perfiles)) {
    const p = perfiles[n].pico.rgb;
    deltas[n] = { pico: p, dE: Object.fromEntries(Object.entries(PALETA).map(([k, hex]) => [k, +deltaE76(p, hexRgb(hex)).toFixed(1)])) };
  }
  salida.casos.push({
    id: caso.id, archivo: caso.archivo, canvas: cr, R: +R.toFixed(2), centro: { x: cx, y: cy },
    colorCentro: centro, colorEsquina: esquina, fondoDocumento: caso.fondoDocumento,
    tier: caso.tier, dpr: caso.dpr,
    perfiles: Object.fromEntries(Object.entries(perfiles).map(([n, v]) => [n, { pico: v.pico, filas: v.filas }])),
    deltas,
  });
  console.log(caso.id, 'centro', centro, 'esquina', esquina);
  for (const n of Object.keys(perfiles)) console.log(' ', n, 'pico', JSON.stringify(deltas[n].pico), 'dE', JSON.stringify(deltas[n].dE));
}

mkdirSync(join(ROOT, 'datos'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'perfiles-radiales.json'), JSON.stringify(salida, null, 2));

// Tabla resumen
const md = ['# Ronda 3 — perfiles radiales y ΔE76 contra la paleta', '',
  'Captura en sRGB (`Page.captureScreenshot`). ΔE76 calculado con conversión sRGB → lineal → XYZ D65 → Lab.', '',
  '| Color | Hex | Lab |', '|---|---|---|'];
for (const [n, v] of Object.entries(salida.paleta)) md.push(`| ${n} | ${v.hex} | L ${v.lab[0]} a ${v.lab[1]} b ${v.lab[2]} |`);
md.push('', '| Caso | Eje | Pico RGB | L | Croma | ΔE dorado | ΔE hielo | ΔE océano profundo | ΔE energía oceánica | ΔE abismo |', '|---|---|---|---:|---:|---:|---:|---:|---:|---:|');
for (const c of salida.casos) {
  for (const [n, d] of Object.entries(c.deltas)) {
    md.push(`| ${c.id} | ${n} | ${d.pico.join(',')} | ${c.perfiles[n].pico.L} | ${c.perfiles[n].pico.croma} | ${d.dE.doradoSolar} | ${d.dE.hielo} | ${d.dE.oceanoProfundo} | ${d.dE.energiaOceanica} | ${d.dE.abismo} |`);
  }
}
md.push('', 'Nota: el borde del canvas lleva una máscara radial CSS (`#000 76%, transparent 92%`), así que los píxeles por fuera del 92 % de la elipse son fondo del documento, no del motor.');
mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'tablas', 'perfiles-radiales-y-deltaE.md'), md.join('\n'));
