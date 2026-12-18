/**
 * Ronda 3 — costura radial fina (paso de 1 px) sobre las capturas T0 día de
 * `capturas/resp-*.png`. 8 direcciones: 4 cardinales y 4 diagonales.
 * Mide salto máximo entre píxeles consecutivos y su posición en R, para
 * detectar un anillo duro (costura) en el borde del disco o del halo.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, bilinear, luminance } from '../../evidencia-auditoria-nocturna-fase4b2/scripts/png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const meta = JSON.parse(readFileSync(join(ROOT, 'datos', 'responsive-cromatica.json'), 'utf8'));
const DIRS = {
  derecha: [1, 0], izquierda: [-1, 0], arriba: [0, -1], abajo: [0, 1],
  diagonalNE: [Math.SQRT1_2, -Math.SQRT1_2], diagonalNO: [-Math.SQRT1_2, -Math.SQRT1_2],
  diagonalSE: [Math.SQRT1_2, Math.SQRT1_2], diagonalSO: [-Math.SQRT1_2, Math.SQRT1_2],
};

const salida = { fecha: new Date().toISOString(), umbralSalto: 2.0, casos: [] };

for (const caso of meta.responsives) {
  const img = decodePng(join(ROOT, caso.archivo));
  const cr = caso.canvas.rect;
  const cx = cr.x + cr.w / 2, cy = cr.y + cr.h / 2, R = caso.globo.Rpx;
  const filas = [];
  for (const [nombre, [dx, dy]] of Object.entries(DIRS)) {
    const puntos = [];
    let fuera = false;
    const dentroCanvas = (x, y) => x >= cr.x + 1 && x <= cr.x + cr.w - 1 && y >= cr.y + 1 && y <= cr.y + cr.h - 1;
    for (let px = Math.round(0.88 * R); px <= Math.round(1.22 * R); px++) {
      const x = cx + dx * px, y = cy + dy * px;
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) { fuera = true; break; }
      if (!dentroCanvas(x, y)) { fuera = true; break; }
      puntos.push({ px, f: +(px / R).toFixed(4), rgb: bilinear(img, x, y).map(Math.round) });
    }
    if (puntos.length < 12) {
      filas.push({ direccion: nombre, medible: false, motivo: 'el disco o el halo salen del canvas capturado' });
      continue;
    }
    const conL = puntos.map((p) => ({ ...p, L: +luminance(p.rgb).toFixed(2) }));
    let saltoMax = { d: 0 };
    const saltos = [];
    for (let i = 1; i < conL.length; i++) {
      const d = Math.abs(conL[i].L - conL[i - 1].L);
      saltos.push(+d.toFixed(2));
      if (d > saltoMax.d) saltoMax = { d: +d.toFixed(2), px: conL[i].px, f: conL[i].f, antes: conL[i - 1].L, despues: conL[i].L };
    }
    // Salto dentro de la ventana del limbo (0,98–1,10 R): donde aparecería
    // una costura de disco o de atmósfera.
    const borde = conL.filter((p) => p.f >= 0.98 && p.f <= 1.1);
    let saltoBorde = { d: 0 };
    for (let i = 1; i < borde.length; i++) {
      const d = Math.abs(borde[i].L - borde[i - 1].L);
      if (d > saltoBorde.d) saltoBorde = { d: +d.toFixed(2), f: borde[i].f, antes: borde[i - 1].L, despues: borde[i].L };
    }
    filas.push({
      direccion: nombre, medible: true, truncada: fuera,
      muestras: conL.length, primerPx: conL[0].px, ultimoPx: conL[conL.length - 1].px,
      saltoMaximo: saltoMax, saltoEnBorde: saltoBorde, saltosSobreUmbral: saltos.filter((s) => s > 2).length,
      perfil: conL.map((p) => ({ px: p.px, f: p.f, L: p.L })),
    });
  }
  salida.casos.push({ resolucion: caso.nombre, R: +R.toFixed(2), centro: { x: cx, y: cy }, direcciones: filas });
  console.log(caso.nombre, 'R', R.toFixed(1));
  for (const f of filas) console.log('  ', f.direccion, f.medible ? `borde ${f.saltoEnBorde.d} L en ${f.saltoEnBorde.f}R · máx ${f.saltoMaximo.d} en ${f.saltoMaximo.f}R · truncada ${f.truncada}` : 'NO MEDIBLE (' + f.motivo + ')');
}

mkdirSync(join(ROOT, 'datos'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'costura-fina.json'), JSON.stringify(salida, null, 2));

const md = ['# Ronda 3 — costura radial con paso de 1 px', '',
  'Perfil desde 0,88 R hasta 1,22 R en 8 direcciones. Un anillo duro aparecería como un salto de luminancia aislado y repetido a la misma fracción de R.', '',
  '| Resolución | Dirección | Salto en el limbo (L) | en R | Antes → después | Salto máximo del perfil | Truncada por el canvas |', '|---|---|---:|---:|---|---:|---|'];
for (const c of salida.casos) {
  for (const d of c.direcciones) {
    if (!d.medible) { md.push(`| ${c.resolucion} | ${d.direccion} | — | — | — | — | sí (${d.motivo}) |`); continue; }
    md.push(`| ${c.resolucion} | ${d.direccion} | ${d.saltoEnBorde.d} | ${d.saltoEnBorde.f} | ${d.saltoEnBorde.antes} → ${d.saltoEnBorde.despues} | ${d.saltoMaximo.d} en ${d.saltoMaximo.f}R | ${d.truncada ? 'sí' : 'no'} |`);
  }
}
mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'tablas', 'costura-fina.md'), md.join('\n'));
