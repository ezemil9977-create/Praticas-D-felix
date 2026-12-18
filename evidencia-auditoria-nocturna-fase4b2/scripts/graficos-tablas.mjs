/**
 * Genera gráficos SVG (perfiles radiales) y tablas Markdown/CSV a partir de
 * datos/mediciones-*.json. Sin dependencias.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const leer = (n) => JSON.parse(readFileSync(join(ROOT, 'datos', n), 'utf8'));
const perfiles = leer('mediciones-halo.json');
const responsive = leer('mediciones-responsive.json');
const ciclo = leer('mediciones-ciclo.json');
mkdirSync(join(ROOT, 'graficos'), { recursive: true });
mkdirSync(join(ROOT, 'tablas'), { recursive: true });

const color = { 'T0': '#39D6D0', 'T1': '#087E91', 'T2': '#D4A857', 'T3': '#A7DCE5' };

function linea(perfil, { w = 760, h = 340, xmin = -8, xmax = 90, ymin = 0, ymax = 120, color: c = '#39D6D0', grosor = 2 } = {}) {
  const X = (dr) => 50 + ((dr - xmin) / (xmax - xmin)) * (w - 70);
  const Y = (e) => h - 40 - ((e - ymin) / (ymax - ymin)) * (h - 70);
  const pts = perfil.map((p) => `${X(p.dr).toFixed(1)},${Y(p.eMediana).toFixed(1)}`).join(' ');
  return { pts, X, Y };
}

function graficoPerfil(series, titulo, archivo, { ymax = 140 } = {}) {
  const w = 760;
  const h = 340;
  const xmin = -8;
  const xmax = 90;
  const box = (e) => (e / ymax) * (h - 70);
  const X = (dr) => 50 + ((dr - xmin) / (xmax - xmin)) * (w - 70);
  const Y = (e) => h - 40 - box(e);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Segoe UI, Arial" font-size="11">`;
  svg += `<rect width="${w}" height="${h}" fill="#ffffff"/>`;
  // rejilla
  for (let e = 0; e <= ymax; e += ymax / 7) {
    svg += `<line x1="50" y1="${Y(e).toFixed(1)}" x2="${w - 20}" y2="${Y(e).toFixed(1)}" stroke="#e3e3e3"/>`;
    svg += `<text x="44" y="${(Y(e) + 3).toFixed(1)}" text-anchor="end" fill="#666">${e.toFixed(0)}</text>`;
  }
  for (let dr = -8; dr <= 90; dr += 10) {
    svg += `<line x1="${X(dr).toFixed(1)}" y1="40" x2="${X(dr).toFixed(1)}" y2="${h - 40}" stroke="#f0f0f0"/>`;
    svg += `<text x="${X(dr).toFixed(1)}" y="${h - 22}" text-anchor="middle" fill="#666">${dr}</text>`;
  }
  svg += `<line x1="${X(0).toFixed(1)}" y1="40" x2="${X(0).toFixed(1)}" y2="${h - 40}" stroke="#888" stroke-dasharray="4,3"/>`;
  svg += `<text x="${X(0) + 4}" y="52" fill="#888">limbo (R)</text>`;
  for (const s of series) {
    const pts = s.perfil.map((p) => `${X(p.dr).toFixed(1)},${Y(p.eMediana).toFixed(1)}`).join(' ');
    svg += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="${s.grosor || 2.2}"/>`;
  }
  let lx = 60;
  for (const s of series) {
    svg += `<rect x="${lx}" y="${h - 14}" width="12" height="3" fill="${s.color}"/><text x="${lx + 17}" y="${h - 9}" fill="#333">${s.nombre}</text>`;
    lx += 30 + s.nombre.length * 6.2;
  }
  svg += `<text x="${w / 2}" y="18" text-anchor="middle" font-size="12" fill="#222">${titulo}</text>`;
  svg += `<text x="${w / 2}" y="${h - 2}" text-anchor="middle" fill="#666">distancia al limbo (px) · eje Y: exceso de luminancia sobre el cielo (0-255)</text>`;
  svg += '</svg>';
  writeFileSync(join(ROOT, 'graficos', archivo), svg);
}

// 1) Perfiles T0-T3 en día y noche
for (const [estado, sufijo] of [['dia-pleno', 'dia'], ['terminador', 'terminador'], ['noche', 'noche']]) {
  const series = ['T0', 'T1', 'T2', 'T3'].map((t) => {
    const c = perfiles.casos.find((x) => x.id === `perfil-${t}-${estado}-1920x1080`);
    return { nombre: `${t} (uIntensidad ${c ? (t === 'T0' ? 0.6 : t === 'T1' ? 0.51 : t === 'T2' ? 0.27 : 0) : '?'})`, perfil: c.perfilMedio, color: color[t] };
  });
  graficoPerfil(series, `Halo radial por perfil · ${estado} · 1920x1080`, `halo-perfiles-${sufijo}.svg`, { ymax: 140 });
}

// 2) Ciclo solar: exceso y FWHM por hora
{
  const w = 760, h = 340;
  const X = (m) => 50 + (m / 1380) * (w - 70);
  const Y = (v) => h - 40 - (v / 130) * (h - 70);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Segoe UI, Arial" font-size="11"><rect width="${w}" height="${h}" fill="#fff"/>`;
  for (let v = 0; v <= 130; v += 20) {
    svg += `<line x1="50" y1="${Y(v).toFixed(1)}" x2="${w - 20}" y2="${Y(v).toFixed(1)}" stroke="#eee"/>`;
    svg += `<text x="44" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" fill="#666">${v}</text>`;
  }
  for (let m = 0; m <= 1380; m += 180) {
    svg += `<text x="${X(m).toFixed(1)}" y="${h - 22}" text-anchor="middle" fill="#666">${String(Math.floor(m / 60)).padStart(2, '0')}h</text>`;
  }
  const pts = ciclo.casos.map((c) => `${X(c.minutosUtc).toFixed(1)},${Y(c.agregado.excesoMediana).toFixed(1)}`).join(' ');
  svg += `<polyline points="${pts}" fill="none" stroke="#39D6D0" stroke-width="2.4"/>`;
  for (const c of ciclo.casos) {
    svg += `<circle cx="${X(c.minutosUtc).toFixed(1)}" cy="${Y(c.agregado.excesoMediana).toFixed(1)}" r="2.6" fill="#087E91"/>`;
  }
  svg += `<text x="${w / 2}" y="18" text-anchor="middle" font-size="12">Exceso mediano del halo por hora UTC · T0 · 2026-12-13</text>`;
  svg += `<text x="${w / 2}" y="${h - 2}" text-anchor="middle" fill="#666">hora UTC · eje Y: exceso mediano sobre el cielo (0-255)</text>`;
  svg += '</svg>';
  writeFileSync(join(ROOT, 'graficos', 'halo-ciclo-solar.svg'), svg);
}

// --- Tablas ---
const tablaPerfiles = [
  '# Bloque C — comparación cuantitativa T0 / T1 / T2 / T3 (1920×1080)',
  '',
  'Medición: 180 rayos por captura (se descartan los que salen del canvas), perfil radial bilineal,',
  'exceso de luminancia sobre el cielo local. `uIntensidad` leída del motor en vivo.',
  '',
  '| Perfil | uIntensidad | Glow | Estado solar | Exceso mediana | Exceso p90 | Exceso día | Exceso noche | Pico (px tras el limbo) | FWHM (px) | L base cielo |',
  '|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|',
];
const intensidad = { T0: 0.6, T1: 0.51, T2: 0.27, T3: 0 };
const glow = { T0: 0.05, T1: 0.0425, T2: null, T3: null };
for (const t of ['T0', 'T1', 'T2', 'T3']) {
  for (const est of ['dia-pleno', 'terminador', 'noche']) {
    const c = perfiles.casos.find((x) => x.id === `perfil-${t}-${est}-1920x1080`);
    if (!c) continue;
    const a = c.agregado;
    tablaPerfiles.push(
      `| ${t} | ${intensidad[t]} | ${glow[t] ?? '—'} | ${est} | ${a.excesoMediana ?? '—'} | ${a.excesoP90 ?? '—'} | ${a.excesoDiaMediana ?? '—'} | ${a.excesoNocheMediana ?? '—'} | ${a.picoMedianoPx ?? '—'} | ${a.fwhmMedianaPx ?? '—'} | ${a.baseMediana ?? '—'} |`
    );
  }
}
tablaPerfiles.push('', 'R = radio aparente del planeta en píxeles (proyección real de la cámara).');
for (const t of ['T0', 'T1', 'T2', 'T3']) {
  const c = perfiles.casos.find((x) => x.id === `perfil-${t}-dia-pleno-1920x1080`);
  if (c) tablaPerfiles.push(`- ${t}: R = ${c.disco.R} px; rayos válidos ${c.agregado.rayosValidos}/${c.agregado.rayosTotales}; recorte superior ${c.agregado.recorteSuperiorPx} px, inferior ${c.agregado.recorteInferiorPx} px.`);
}
writeFileSync(join(ROOT, 'tablas', 'tabla-perfiles.md'), tablaPerfiles.join('\n'));

const tablaDir = [
  '# Bloque B — halo por dirección cardinal (1920×1080)',
  '',
  '| Caso | Dirección | Exceso | Pico (px) | FWHM (px) | Extensión 10 % (px) | Integral (B·px) | Croma R−B en el pico | L superficie 0.90R |',
  '|---|---|---:|---:|---:|---:|---:|---:|---:|',
];
for (const c of perfiles.casos) {
  for (const [n, v] of Object.entries(c.cardinales)) {
    if (!v) continue;
    tablaDir.push(
      `| ${c.id.replace('perfil-', '')} | ${n} | ${v.valido ? v.exceso : 'fuera de canvas'} | ${v.valido ? v.picoPx : '—'} | ${v.valido ? (v.fwhmPx ?? '—') : '—'} | ${v.valido ? (v.extPx ?? '—') : '—'} | ${v.valido ? (c.perfiles.find((p) => p.deg === 0) ? '—' : '—') : '—'} | ${v.valido ? v.cromaRB : '—'} | ${v.superficie ?? '—'} |`
    );
  }
}
writeFileSync(join(ROOT, 'tablas', 'tabla-direcciones.md'), tablaDir.join('\n'));

const tablaCiclo = [
  '# Bloque D — ciclo solar completo (T0, 2026-12-13, 1920×1080)',
  '',
  '| Hora UTC | Exceso mediana | Exceso p90 | Día | Noche | FWHM (px) | Pico (px) | L cielo |',
  '|---|---:|---:|---:|---:|---:|---:|---:|',
];
for (const c of ciclo.casos) {
  const a = c.agregado;
  tablaCiclo.push(`| ${String(Math.floor(c.minutosUtc / 60)).padStart(2, '0')}:00 | ${a.excesoMediana} | ${a.excesoP90} | ${a.excesoDiaMediana ?? '—'} | ${a.excesoNocheMediana ?? '—'} | ${a.fwhmMedianaPx} | ${a.picoMedianoPx} | ${a.baseMediana} |`);
}
writeFileSync(join(ROOT, 'tablas', 'tabla-ciclo-solar.md'), tablaCiclo.join('\n'));

const tablaResp = [
  '# Bloque F — responsive: geometría y halo',
  '',
  '| Resolución | Perfil (por ancho/núcleos) | Canvas (px) | R planeta (px) | Diámetro / alto canvas | Recorte sup./inf. (px) | Exceso mediana | FWHM (px) | Nota |',
  '|---|---|---|---:|---:|---|---:|---:|---|',
];
const nota = {
  '1920x1080': 'globo recortado arriba y abajo por el canvas',
  '1366x768': 'globo recortado arriba y abajo',
  '834x1112': 'globo recortado a izquierda y derecha; perfil vertical nocturno',
  '390x844': 'T3: sin atmósfera; globo recortado a izquierda y derecha',
};
const tier = { '1920x1080': 'T0', '1366x768': 'T1', '834x1112': 'T2', '390x844': 'T3' };
for (const c of responsive.casos.filter((x) => x.estado === 'dia-pleno')) {
  const a = c.agregado;
  const p = JSON.parse(readFileSync(join(ROOT, 'datos', 'proyeccion-globo.json'), 'utf8')).casos.find((z) => z.resolucion === c.resolucion);
  tablaResp.push(
    `| ${c.resolucion} | ${tier[c.resolucion]} | ${Math.round(p.canvasRect.w)}×${Math.round(p.canvasRect.h)} | ${Math.round(p.Rpx)} | ${(2 * p.Rpx / p.canvasRect.h).toFixed(2)} | ${a.recorteSuperiorPx} / ${a.recorteInferiorPx} | ${a.excesoMediana ?? '—'} | ${a.fwhmMedianaPx ?? '—'} | ${nota[c.resolucion]} |`
  );
}
writeFileSync(join(ROOT, 'tablas', 'tabla-responsive.md'), tablaResp.join('\n'));

console.log('gráficos y tablas escritos');
