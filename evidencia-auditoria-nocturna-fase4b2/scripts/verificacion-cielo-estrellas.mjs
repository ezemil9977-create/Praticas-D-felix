/**
 * Verificación de la calibración C'' en las capturas nuevas (campo del cielo)
 * y conteo de estrellas por perfil en una región sin planeta ni halo.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng } from './png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const meta = JSON.parse(readFileSync(join(ROOT, 'datos', 'capturas-perfiles.json'), 'utf8'));
const L = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

function caja(img, x0, y0, w = 40, h = 40) {
  const r = [], g = [], b = [];
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const i = (y * img.width + x) * 4;
      r.push(img.data[i]); g.push(img.data[i + 1]); b.push(img.data[i + 2]);
    }
  }
  const med = (a) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)];
  return { rgb: [med(r), med(g), med(b)], B: med(b) };
}

function estrellas(img, x0, y0, w, h, umbral = 45) {
  let n = 0;
  for (let y = y0 + 1; y < y0 + h - 1; y++) {
    for (let x = x0 + 1; x < x0 + w - 1; x++) {
      const i = (y * img.width + x) * 4;
      const v = L(img.data, i);
      if (v < umbral) continue;
      let max = true;
      for (let dy = -1; dy <= 1 && max; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const j = ((y + dy) * img.width + (x + dx)) * 4;
          if (L(img.data, j) > v) { max = false; break; }
        }
      }
      if (max) n++;
    }
  }
  return n;
}

const casos = ['T0', 'T1', 'T2', 'T3'].flatMap((t) => [
  `perfil-${t}-dia-pleno-1920x1080`,
  `perfil-${t}-noche-1920x1080`,
]);
const out = { campo: {}, estrellas: {}, regionEstrellas: 'x 1450-1810, y 230-420 (esquina superior derecha, sin planeta)' };

for (const id of casos) {
  const c = meta.casos.find((x) => x.id === id);
  const img = decodePng(join(ROOT, c.archivo));
  out.campo[id] = {
    caja1600_602: caja(img, 1600, 602),
    caja1690_500: caja(img, 1690, 500),
    caja1200_850: caja(img, 1200, 850),
  };
  out.estrellas[id] = estrellas(img, 1450, 230, 360, 190);
}

writeFileSync(join(ROOT, 'datos', 'cielo-estrellas.json'), JSON.stringify(out, null, 2));
for (const id of casos) {
  console.log(id, 'B(1600,602)=', out.campo[id].caja1600_602.B, 'B(1690,500)=', out.campo[id].caja1690_500.B, 'estrellas=', out.estrellas[id]);
}
