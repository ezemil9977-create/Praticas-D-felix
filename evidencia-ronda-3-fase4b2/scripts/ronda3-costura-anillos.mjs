/**
 * Ronda 3 — costura radial fina con mediana angular (1 px de paso).
 *
 * Un perfil de un solo rayo cruza etiquetas DOM y el limbo; por eso se mide en
 * anillos: para cada radio (paso 1 px, 0,85 R a 1,30 R) se muestrean 720
 * ángulos y se toma la mediana de luminancia (robusta a etiquetas y a la
 * textura). Una costura (anillo duro) aparecería como un escalón en la mediana
 * entre dos radios consecutivos, repetido en todas las direcciones.
 *
 * Se excluyen los ángulos afectados por la máscara radial CSS del canvas
 * (degrada desde el 76 % de la elipse): con eso el perfil mide el motor, no la
 * máscara. Se informa cuántos ángulos quedaron válidos por radio.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, bilinear, luminance } from '../../evidencia-auditoria-nocturna-fase4b2/scripts/png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const meta = JSON.parse(readFileSync(join(ROOT, 'datos', 'responsive-cromatica.json'), 'utf8'));
const ANGULOS = 720;

const salida = { fecha: new Date().toISOString(), metodo: 'mediana angular por anillo de 1 px', casos: [] };

for (const caso of meta.responsives) {
  const img = decodePng(join(ROOT, caso.archivo));
  const cr = caso.canvas.rect;
  const cx = cr.x + cr.w / 2, cy = cr.y + cr.h / 2, R = caso.globo.Rpx;
  const rx = cr.w / 2, ry = cr.h / 2;
  const anillos = [];
  for (let px = Math.round(0.85 * R); px <= Math.round(1.3 * R); px++) {
    const Ls = [];
    const LsTodos = [];
    for (let k = 0; k < ANGULOS; k++) {
      const th = (k / ANGULOS) * Math.PI * 2;
      const x = cx + Math.cos(th) * px, y = cy + Math.sin(th) * px;
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const L = luminance(bilinear(img, x, y));
      LsTodos.push(L);
      const posMascara = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (posMascara < 0.76) Ls.push(L);
    }
    if (Ls.length < 40) { anillos.push({ px, f: +(px / R).toFixed(4), validos: Ls.length, mediana: null }); continue; }
    Ls.sort((a, b) => a - b);
    LsTodos.sort((a, b) => a - b);
    anillos.push({
      px, f: +(px / R).toFixed(4), validos: Ls.length,
      mediana: +Ls[Math.floor(Ls.length / 2)].toFixed(2),
      p05: +Ls[Math.floor(Ls.length * 0.05)].toFixed(2),
      p95: +Ls[Math.floor(Ls.length * 0.95)].toFixed(2),
      medianaTodos: +LsTodos[Math.floor(LsTodos.length / 2)].toFixed(2),
    });
  }
  const conDatos = anillos.filter((a) => a.mediana !== null);
  let escalon = { d: 0 };
  const escalones = [];
  for (let i = 1; i < conDatos.length; i++) {
    const d = Math.abs(conDatos[i].mediana - conDatos[i - 1].mediana);
    escalones.push(+d.toFixed(2));
    if (d > escalon.d) escalon = { d: +d.toFixed(2), f: conDatos[i].f, antes: conDatos[i - 1].mediana, despues: conDatos[i].mediana };
  }
  const enBorde = (() => {
    const v = conDatos.filter((a) => a.f >= 0.98 && a.f <= 1.10);
    let m = { d: 0 };
    for (let i = 1; i < v.length; i++) {
      const d = Math.abs(v[i].mediana - v[i - 1].mediana);
      if (d > m.d) m = { d: +d.toFixed(2), f: v[i].f, antes: v[i - 1].mediana, despues: v[i].mediana };
    }
    return m;
  })();
  salida.casos.push({ resolucion: caso.nombre, R: +R.toFixed(2), centro: { x: cx, y: cy }, anillos, escalonMaximo: escalon, escalonEnBorde: enBorde, angulos: ANGULOS });
  console.log(caso.nombre, 'escalón máximo', JSON.stringify(escalon), 'en borde', JSON.stringify(enBorde));
  const muestra = conDatos.filter((a) => a.f >= 0.95 && a.f <= 1.08).map((a) => `${a.f}:${a.mediana}`).join(' ');
  console.log('  perfil', muestra);
}

mkdirSync(join(ROOT, 'datos'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'costura-anillos.json'), JSON.stringify(salida, null, 2));

const md = ['# Ronda 3 — costura radial fina en anillos de 1 px (mediana de 720 ángulos)', '',
  'Método: para cada radio se muestrean 720 ángulos y se toma la mediana de luminancia. Se excluyen los ángulos dentro de la zona que la máscara CSS del canvas degrada (< 76 % de la elipse). Una costura real aparecería como un escalón en la mediana entre dos radios consecutivos, en todas las direcciones.', '',
  '| Resolución | Escalón máximo (L) | en R | Antes → después | Escalón en el limbo 0,98–1,10 R | Ángulos válidos |', '|---|---:|---:|---|---:|---:|'];
for (const c of salida.casos) {
  md.push(`| ${c.resolucion} | ${c.escalonMaximo.d} | ${c.escalonMaximo.f ?? '—'} | ${c.escalonMaximo.antes ?? '—'} → ${c.escalonMaximo.despues ?? '—'} | ${c.escalonEnBorde.d} en ${c.escalonEnBorde.f ?? '—'} R | ${c.anillos.find((a) => a.mediana !== null)?.validos ?? 0} |`);
}
md.push('', '## Perfil del limbo', '', '| Resolución | R | Medianas de 0,95 R a 1,08 R |', '|---|---:|---|');
for (const c of salida.casos) {
  const s = c.anillos.filter((a) => a.mediana !== null && a.f >= 0.95 && a.f <= 1.08).map((a) => `${a.f}: ${a.mediana}`).join(' · ');
  md.push(`| ${c.resolucion} | ${c.R} | ${s} |`);
}
mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'tablas', 'costura-anillos.md'), md.join('\n'));
