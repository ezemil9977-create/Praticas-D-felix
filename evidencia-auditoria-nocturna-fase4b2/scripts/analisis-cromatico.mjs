/**
 * Bloque E (integración cromática) y Bloque C (preservación en T3).
 * - Color del halo en el pico, por estado solar y perfil.
 * - Conteo de estrellas fuera del disco (T0 vs T3) para comprobar si T3 las
 *   conserva.
 * - Campo del cielo (B) para comprobar la calibración C'' en las capturas nuevas.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, bilinear, luminance } from './png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const perfiles = JSON.parse(readFileSync(join(ROOT, 'datos', 'mediciones-halo.json'), 'utf8'));
const proy = JSON.parse(readFileSync(join(ROOT, 'datos', 'proyeccion-globo.json'), 'utf8'));
const meta = JSON.parse(readFileSync(join(ROOT, 'datos', 'capturas-perfiles.json'), 'utf8'));

const caso = (id) => meta.casos.find((c) => c.id === id);
const P = (res) => proy.casos.find((c) => c.resolucion === res);

const resultado = { halo: [], cielo: {}, estrellas: {} };

// 1) Color del halo en el pico, 4 direcciones cardinales válidas
for (const c of perfiles.casos) {
  const fila = { id: c.id, perfil: c.perfil, estado: c.estado, direcciones: {} };
  for (const [n, v] of Object.entries(c.cardinales)) {
    if (v && v.valido) fila.direcciones[n] = { picoRGB: v.picoRGB, cromaRB: v.cromaRB, picoL: v.picoL, base: v.base };
  }
  resultado.halo.push(fila);
}

// 2) Campo del cielo: B a 1.25R en el lado derecho (fuera de la atmósfera)
for (const id of ['perfil-T0-dia-pleno-1920x1080', 'perfil-T3-dia-pleno-1920x1080', 'perfil-T0-noche-1920x1080']) {
  const c = caso(id);
  const img = decodePng(join(ROOT, c.archivo));
  const p = P(c.resolucion);
  const cx = c.rect.x + p.centroCanvas.x;
  const cy = c.rect.y + p.centroCanvas.y;
  const muestras = [];
  for (const deg of [0, 30, 330, 150, 210]) {
    const th = (deg * Math.PI) / 180;
    const rgb = bilinear(img, cx + Math.cos(th) * 1.25 * p.Rpx, cy + Math.sin(th) * 1.25 * p.Rpx).map(Math.round);
    muestras.push({ deg, rgb });
  }
  const bMediana = muestras.map((m) => m.rgb[2]).sort((a, b) => a - b)[2];
  resultado.cielo[id] = { muestras, bMediana };
}

// 3) Estrellas fuera del disco: píxeles con L>60 a más de 1.15R del centro
for (const id of ['perfil-T0-dia-pleno-1920x1080', 'perfil-T1-dia-pleno-1920x1080', 'perfil-T2-dia-pleno-1920x1080', 'perfil-T3-dia-pleno-1920x1080']) {
  const c = caso(id);
  const img = decodePng(join(ROOT, c.archivo));
  const p = P(c.resolucion);
  const cx = c.rect.x + p.centroCanvas.x;
  const cy = c.rect.y + p.centroCanvas.y;
  let n = 0;
  for (let y = Math.round(c.rect.y); y < c.rect.y + c.rect.h; y += 1) {
    for (let x = Math.round(c.rect.x); x < c.rect.x + c.rect.w; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (Math.hypot(dx, dy) < 1.15 * p.Rpx) continue;
      const d = (y * img.width + x) * 4;
      const L = 0.2126 * img.data[d] + 0.7152 * img.data[d + 1] + 0.0722 * img.data[d + 2];
      if (L > 60) n++;
    }
  }
  resultado.estrellas[id] = { pixelesBrillantesFueraDelDisco: n };
}

writeFileSync(join(ROOT, 'datos', 'analisis-cromatico.json'), JSON.stringify(resultado, null, 2));
console.log(JSON.stringify(resultado.estrellas, null, 2));
console.log(JSON.stringify(resultado.cielo, null, 2));
for (const h of resultado.halo) {
  const d = h.direcciones;
  console.log(h.id, JSON.stringify({ derecha: d.derecha?.picoRGB, izquierda: d.izquierda?.picoRGB }));
}
