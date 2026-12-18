/**
 * Medición cuantitativa del halo atmosférico — versión final.
 *
 * 1. Calibración del limbo por imagen: en 180 rayos se busca la caída máxima de
 *    luminancia (derivada negativa más fuerte) en la ventana 0.92R…1.10R
 *    alrededor del radio geométrico. Se toma la mediana con rechazo de valores
 *    atípicos (MAD). Así el limbo se mide en la imagen, no se supone.
 * 2. Centro = centro del canvas (la cámara mira al origen; comprobado con la
 *    sonda del motor: distancia 2.6, FOV 42°).
 * 3. Perfil radial por rayo: 0.96R…1.30R, paso 0.25 px, bilineal. `baseline` =
 *    mediana de 1.24R…1.30R. Exceso = L − baseline.
 * 4. Métricas robustas: mediana y p90 sobre 180 rayos; separación día/noche por
 *    la luminancia de superficie a 0.90R (claro = día).
 *
 * Uso: node measure.mjs datos/capturas-perfiles.json [...]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, bilinear, luminance } from './png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const RAYOS = 180;
const OFFSETS_PX = [1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 26, 34];

const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const percentile = (a, p) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))];
};
const r2 = (v) => (v === null || v === undefined || Number.isNaN(v) ? null : +v.toFixed(2));

// Proyección real medida con la cámara del motor (datos/proyeccion-globo.json):
// centro y radio aparente por resolución. Sin esto, 834 y 390 usan otra
// distancia de cámara (2.89 y 3.20) y el radio geométrico sería erróneo.
let PROY = {};
try {
  const j = JSON.parse(readFileSync(join(ROOT, 'datos', 'proyeccion-globo.json'), 'utf8'));
  for (const c of j.casos) PROY[c.resolucion] = c;
} catch { /* sin sonda: se usa la geometría */ }

function geometria(rect, resolucion) {
  const p = PROY[resolucion];
  if (p) {
    return { cx: rect.x + p.centroCanvas.x, cy: rect.y + p.centroCanvas.y, Rg: p.Rpx, f: p.fpx, d: p.distancia, fuente: 'proyeccion-real' };
  }
  const d = 2.6;
  const f = rect.h / 2 / Math.tan((21 * Math.PI) / 180);
  return { cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, Rg: f * Math.tan(Math.asin(1 / d)), f, d, fuente: 'geometria' };
}

/** Verificación empírica del limbo: radio de la caída máxima en 8 direcciones. */
function verificarLimbo(image, cx, cy, R) {
  const out = {};
  for (const [n, deg] of Object.entries({ derecha: 0, arriba: 90, izquierda: 180, abajo: 270 })) {
    const th = (deg * Math.PI) / 180;
    const ls = [];
    const rs = [];
    for (let r = 0.94 * R; r <= 1.06 * R; r += 0.5) {
      rs.push(r);
      ls.push(luminance(bilinear(image, cx + Math.cos(th) * r, cy + Math.sin(th) * r)));
    }
    let best = -1;
    let bestG = 0;
    for (let k = 2; k < ls.length - 2; k++) {
      const g = ls[k - 2] - ls[k + 2];
      if (g > bestG) { bestG = g; best = k; }
    }
    out[n] = best > 0 ? { r: r2(rs[best]), deltaPx: r2(rs[best] - R), caida: r2(bestG) } : null;
  }
  return out;
}

function calibrarLimbo(image, cx, cy, Rg) {
  const radios = [];
  for (let i = 0; i < RAYOS; i++) {
    const th = (i / RAYOS) * 2 * Math.PI;
    const dx = Math.cos(th);
    const dy = Math.sin(th);
    const ls = [];
    const rs = [];
    for (let r = 0.92 * Rg; r <= 1.10 * Rg; r += 0.5) {
      rs.push(r);
      ls.push(luminance(bilinear(image, cx + dx * r, cy + dy * r)));
    }
    let best = -1;
    let bestG = 0;
    for (let k = 2; k < ls.length - 2; k++) {
      const g = ls[k - 2] - ls[k + 2]; // caída hacia fuera
      if (g > bestG) {
        bestG = g;
        best = k;
      }
    }
    if (best > 0 && bestG > 12) radios.push(rs[best]);
  }
  if (radios.length < 20) return { R: Rg, n: radios.length, sd: null, calibrado: false };
  let R = median(radios);
  const mad = median(radios.map((r) => Math.abs(r - R))) || 1;
  const filtrados = radios.filter((r) => Math.abs(r - R) < 3 * mad);
  if (filtrados.length >= 20) R = median(filtrados);
  const sd = Math.sqrt(filtrados.reduce((a, r) => a + (r - R) ** 2, 0) / filtrados.length);
  return { R, n: filtrados.length, nTotal: radios.length, sd: r2(sd), calibrado: true };
}

function rayo(image, cx, cy, R, deg, rect) {
  const th = (deg * Math.PI) / 180;
  const dx = Math.cos(th);
  const dy = Math.sin(th);
  const dentro = (x, y) => x >= rect.x + 1 && x <= rect.x + rect.w - 1 && y >= rect.y + 1 && y <= rect.y + rect.h - 1;
  const m = [];
  let valido = true;
  for (let r = 0.96 * R; r <= 1.3 * R; r += 0.25) {
    const x = cx + dx * r;
    const y = cy + dy * r;
    const ok = dentro(x, y);
    if (!ok) valido = false;
    const p = bilinear(image, x, y);
    m.push({ r, L: luminance(p), rgb: p.map(Math.round), ok });
  }
  const base = median(m.filter((s) => s.r >= 1.24 * R).map((s) => s.L));
  const at = (px) => m.reduce((a, b) => (Math.abs(b.r - (R + px)) < Math.abs(a.r - (R + px)) ? b : a), m[0]);
  const superficie = at(-0.1 * R).L;
  let pico = m[m.length - 1];
  for (const s of m) if (s.r >= R + 0.5 && s.L > pico.L) pico = s;
  const exceso = pico.L - base;
  const mitad = base + exceso / 2;
  let iL = -1;
  let iR = -1;
  for (let i = 1; i < m.length; i++) {
    if (m[i - 1].L < mitad && m[i].L >= mitad && m[i].r <= pico.r) iL = i;
    if (m[i - 1].L >= mitad && m[i].L < mitad && m[i].r > pico.r) {
      iR = i;
      break;
    }
  }
  const fwhm = iL >= 0 && iR >= 0 ? m[iR].r - m[iL].r : null;
  const umbral10 = base + 0.1 * exceso;
  let ext = null;
  for (const s of m) if (s.r > pico.r && s.L <= umbral10) { ext = s.r - pico.r; break; }
  let integral = 0;
  for (let i = 1; i < m.length; i++) {
    if (m[i].r >= R) integral += Math.max(0, (m[i].L - base) * (m[i].r - m[i - 1].r));
  }
  return {
    deg,
    valido,
    base,
    superficie,
    picoL: pico.L,
    picoPx: pico.r - R,
    picoRGB: pico.rgb,
    exceso,
    fwhmPx: fwhm,
    extPx: ext,
    integral,
    cromaRB: pico.rgb[0] - pico.rgb[2],
    perfil: m.filter((s) => s.r >= R - 4).map((s) => ({ dr: +(s.r - R).toFixed(2), e: +(s.L - base).toFixed(2), rgb: s.rgb })),
  };
}

const casos = [];
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  for (const c of j.casos) if (c.rect) casos.push(c);
}

const out = { protocolo: { rayos: RAYOS, ventana: '0.96R-1.30R', pasoPx: 0.25, offsetsPx: OFFSETS_PX, baseline: '1.24R-1.30R' }, casos: [] };
const cache = new Map();
for (const caso of casos) {
  const image = decodePng(join(ROOT, caso.archivo));
  const k = `${caso.resolucion}|${caso.rect.w}|${caso.rect.h}`;
  if (!cache.has(k)) {
    const g = geometria(caso.rect, caso.resolucion);
    cache.set(k, g);
  }
  const cal = cache.get(k);
  const R = cal.Rg;
  const verificacion = verificarLimbo(image, cal.cx, cal.cy, R);
  const perfiles = [];
  for (let i = 0; i < RAYOS; i++) perfiles.push(rayo(image, cal.cx, cal.cy, R, (i * 360) / RAYOS, caso.rect));
  const validos = perfiles.filter((p) => p.valido);
  const noche = validos.filter((p) => p.superficie < 25);
  const dia = validos.filter((p) => p.superficie >= 25);
  const ex = validos.map((p) => p.exceso);
  const agg = {
    R_geometrico: r2(R),
    verificacionLimbo: verificacion,
    rayosTotales: RAYOS,
    rayosValidos: validos.length,
    // Recorte del disco por el canvas
    recorteSuperiorPx: r2(Math.max(0, caso.rect.y - (cal.cy - R))),
    recorteInferiorPx: r2(Math.max(0, cal.cy + R - (caso.rect.y + caso.rect.h))),
    diametroSobreCanvas: r2((2 * R) / caso.rect.h),
    excesoMediana: r2(median(ex)),
    excesoP90: r2(percentile(ex, 0.9)),
    excesoMax: r2(Math.max(...ex)),
    excesoDiaMediana: dia.length >= 10 ? r2(median(dia.map((p) => p.exceso))) : null,
    excesoNocheMediana: noche.length >= 10 ? r2(median(noche.map((p) => p.exceso))) : null,
    rayosDia: dia.length,
    rayosNoche: noche.length,
    picoMedianoPx: r2(median(validos.map((p) => p.picoPx))),
    picoMedianoR: r2(median(validos.map((p) => p.picoPx / R))),
    fwhmMedianaPx: r2(median(validos.filter((p) => p.fwhmPx !== null).map((p) => p.fwhmPx))),
    extensionMedianaPx: r2(median(validos.filter((p) => p.extPx !== null).map((p) => p.extPx))),
    integralMedianaBPx: r2(median(validos.map((p) => p.integral))),
    baseMediana: r2(median(validos.map((p) => p.base))),
    picoMedianaL: r2(median(validos.map((p) => p.picoL))),
    cromaRBMedianaPico: r2(median(validos.map((p) => p.cromaRB))),
    excesoPorOffset: OFFSETS_PX.map((px) => {
      const vals = validos.map((p) => {
        const s = p.perfil.reduce((a, b) => (Math.abs(b.dr - px) < Math.abs(a.dr - px) ? b : a), p.perfil[0]);
        return s.e;
      });
      return { px, fraccionR: r2(px / R), mediana: r2(median(vals)), p90: r2(percentile(vals, 0.9)) };
    }),
  };
  out.casos.push({
    id: caso.id, archivo: caso.archivo, resolucion: caso.resolucion, perfil: caso.perfil ?? null,
    minutosUtc: caso.minutosUtc, estado: caso.estadoSolar,
    disco: { cx: r2(cal.cx), cy: r2(cal.cy), R: r2(R) },
    agregado: agg,
    cardinales: Object.fromEntries(
      ['derecha', 'supder', 'arriba', 'supizq', 'izquierda', 'infizq', 'abajo', 'infder'].map((n, i) => {
        const p = perfiles[Math.round([0, 45, 90, 135, 180, 225, 270, 315][i] / 2) % RAYOS];
        return [n, { valido: p.valido, exceso: r2(p.exceso), picoPx: r2(p.picoPx), fwhmPx: r2(p.fwhmPx), extPx: r2(p.extPx), superficie: r2(p.superficie), cromaRB: p.cromaRB, base: r2(p.base), picoL: r2(p.picoL), picoRGB: p.picoRGB }];
      })
    ),
    perfilMedio: (() => {
      const n = perfiles[0].perfil.length;
      const res = [];
      for (let i = 0; i < n; i++) {
        const dr = perfiles[0].perfil[i].dr;
        res.push({ dr, eMediana: r2(median(perfiles.map((p) => p.perfil[i].e))) });
      }
      return res;
    })(),
    perfiles: perfiles.map((p) => ({
      deg: p.deg, exceso: r2(p.exceso), picoPx: r2(p.picoPx), fwhmPx: r2(p.fwhmPx), extPx: r2(p.extPx),
      integralBPx: r2(p.integral), cromaRB: p.cromaRB, superficie: r2(p.superficie), base: r2(p.base), picoL: r2(p.picoL),
    })),
  });
  console.log(caso.id, 'R', r2(R), '| exceso p50', agg.excesoMediana, 'p90', agg.excesoP90, '| dia', agg.excesoDiaMediana, 'noche', agg.excesoNocheMediana, '| fwhm', agg.fwhmMedianaPx);
}

mkdirSync(join(ROOT, 'datos'), { recursive: true });
const destino = join(ROOT, 'datos', process.env.MED_OUT || 'mediciones-halo.json');
writeFileSync(destino, JSON.stringify(out, null, 2));
console.log('escrito', destino);
