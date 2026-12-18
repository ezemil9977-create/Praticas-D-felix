/**
 * Ronda 3 — análisis del ciclo solar de 360 muestras y gráficas SVG.
 * Calcula meseta, saltos, simetría mañana/tarde y coherencia con la medición
 * real de luminancia del centro del disco. Escribe JSON, tabla MD y SVG.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const datos = JSON.parse(readFileSync(join(ROOT, 'datos', 'ciclo360-T0.json'), 'utf8'));
const f = datos.filas;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const atmDia = (ndl) => ss(-0.28, 0.42, ndl);
const atmDusk = (ndl) => ss(-0.38, 0.02, ndl) * (1 - ss(0.02, 0.38, ndl));
const crudo = (ndl) => 0.2 + 0.8 * (1 - atmDia(ndl)) + 0.6 * atmDusk(ndl);

const saturados = f.filter((x) => x.saturado);
const elevaciones = f.map((x) => x.elevacion);
let saltoMax = { d: 0 };
for (let i = 1; i < f.length; i++) {
  const d = Math.abs(f[i].factorCrudo - f[i - 1].factorCrudo);
  if (d > saltoMax.d) saltoMax = { d: +d.toFixed(5), paso: f[i].paso, hora: f[i].horaUtc, de: f[i - 1].factorCrudo, a: f[i].factorCrudo, elevDe: f[i - 1].elevacion, elevA: f[i].elevacion };
}
let saltoLuz = { d: 0 };
for (let i = 1; i < f.length; i++) {
  const d = Math.abs(f[i].centroL - f[i - 1].centroL);
  if (d > saltoLuz.d) saltoLuz = { d: +d.toFixed(2), paso: f[i].paso, hora: f[i].horaUtc, de: f[i - 1].centroL, a: f[i].centroL };
}

// Simetría: mismo |elevación| en la mañana y en la tarde (interpolación lineal)
const interp = (e) => {
  const s = [...f].sort((a, b) => a.elevacion - b.elevacion);
  for (let i = 1; i < s.length; i++) {
    if ((s[i - 1].elevacion <= e && e <= s[i].elevacion)) {
      const t = (e - s[i - 1].elevacion) / (s[i].elevacion - s[i - 1].elevacion || 1);
      return s[i - 1].factorCrudo + t * (s[i].factorCrudo - s[i - 1].factorCrudo);
    }
  }
  return null;
};
const simetria = [];
for (const e of [-60, -40, -20, -12, -5, 0, 5, 12, 20, 40, 60]) {
  const s = [...f].sort((a, b) => a.elevacion - b.elevacion);
  const subiendo = s.filter((x) => x.horaUtc < '12:00' && Math.abs(x.elevacion - e) < 3);
  const bajando = s.filter((x) => x.horaUtc > '12:00' && Math.abs(x.elevacion - e) < 3);
  const v = interp(e);
  simetria.push({ elevacion: e, factor: v === null ? null : +v.toFixed(4), muestrasCerca: subiendo.length + bajando.length });
}

// Meseta en elevación, con los extremos reales del ciclo
const meseta = saturados.length ? {
  pasos: saturados.length,
  primeraHora: saturados[0].horaUtc, ultimaHora: saturados[saturados.length - 1].horaUtc,
  elevacionMinima: Math.min(...saturados.map((x) => x.elevacion)),
  elevacionMaxima: Math.max(...saturados.map((x) => x.elevacion)),
  anchoGrados: +(Math.max(...saturados.map((x) => x.elevacion)) - Math.min(...saturados.map((x) => x.elevacion))).toFixed(2),
  factorFinalConstante: [...new Set(saturados.map((x) => x.factorFinal))],
} : null;

// Máximo crudo sobre ndl continuo (no solo las 360 muestras)
let max = { v: -1 };
for (let i = 0; i <= 200000; i++) { const ndl = -1 + (2 * i) / 200000; const v = crudo(ndl); if (v > max.v) max = { v, ndl }; }
const elevMax = +((Math.asin(max.ndl) * 180) / Math.PI).toFixed(2);

// Coherencia: correlación entre factor y luminancia del centro
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const fx = f.map((x) => x.factorCrudo), ly = f.map((x) => x.centroL);
const mx = media(fx), my = media(ly);
const cov = fx.reduce((a, v, i) => a + (v - mx) * (ly[i] - my), 0);
const r = cov / Math.sqrt(fx.reduce((a, v) => a + (v - mx) ** 2, 0) * ly.reduce((a, v) => a + (v - my) ** 2, 0));

const resumen = {
  muestras: f.length, fechaSim: datos.fechaSim, duracionS: datos.duracionS,
  rangoElevacion: { min: Math.min(...elevaciones), max: Math.max(...elevaciones) },
  rangoFactorCrudo: { min: Math.min(...f.map((x) => x.factorCrudo)), max: Math.max(...f.map((x) => x.factorCrudo)) },
  maximoCrudoContinuo: { valor: +max.v.toFixed(5), elevacion: elevMax },
  meseta,
  saltoMaximoFactor: saltoMax,
  saltoMaximoLuminanciaCentro: saltoLuz,
  simetria,
  correlacionFactorLuminanciaCentro: +r.toFixed(3),
  intensidades: { rim: [...new Set(f.map((x) => x.intensidadRim))], glow: [...new Set(f.map((x) => x.intensidadGlow))], atmosferaVisible: [...new Set(f.map((x) => x.atmVisible))] },
};
mkdirSync(join(ROOT, 'datos'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'ciclo360-resumen.json'), JSON.stringify({ resumen, filas: f }, null, 2));

// --- Tabla MD ---
const md = ['# Ronda 3 — ciclo solar de 360 muestras (T0, 13 dic 2026, 4 min UTC)', '',
  `Elevación real del Sol en el punto del disco que mira a la cámara: de **${resumen.rangoElevacion.min}°** a **${resumen.rangoElevacion.max}°**.`,
  `Factor solar crudo: **${resumen.rangoFactorCrudo.min} – ${resumen.rangoFactorCrudo.max}**. Máximo continuo **${resumen.maximoCrudoContinuo.valor}** en elevación **${elevMax}°**.`,
  meseta ? `Meseta saturada (factor limitado 1,25): **${meseta.pasos} muestras**, de ${meseta.primeraHora} a ${meseta.ultimaHora}, elevación ${meseta.elevacionMinima}° a ${meseta.elevacionMaxima}° (**${meseta.anchoGrados}°**).` : 'Sin meseta saturada en este ciclo.',
  `Salto máximo entre muestras consecutivas: **${saltoMax.d}** (${saltoMax.hora}, elevación ${saltoMax.elevDe}° → ${saltoMax.elevA}°).`,
  `Correlación factor ↔ luminancia del centro del disco: **r = ${resumen.correlacionFactorLuminanciaCentro}**.`,
  '', '| Hora UTC | Elevación | ndl | Día | Crepúsculo | Factor crudo | Factor final | Saturado | L centro |', '|---|---:|---:|---:|---:|---:|---:|:--:|---:|',
  ...f.filter((_, i) => i % 6 === 0).map((x) => `| ${x.horaUtc} | ${x.elevacion}° | ${x.ndl} | ${x.dia} | ${x.dusk} | ${x.factorCrudo} | ${x.factorFinal} | ${x.saturado ? 'sí' : 'no'} | ${x.centroL} |`),
  '', 'La tabla completa (360 filas) está en `datos/ciclo360-T0.json`.',
];
mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'tablas', 'ciclo360.md'), md.join('\n'));

// --- SVG: factor y elevación ---
const W = 900, H = 320, m = 44;
const x = (i) => m + (i / (f.length - 1)) * (W - m - 16);
const yF = (v) => H - 24 - (v / 1.4) * (H - 56);
const pts = f.map((p, i) => `${x(i).toFixed(1)},${yF(p.factorCrudo).toFixed(1)}`).join(' ');
const ptsL = f.map((p, i) => `${x(i).toFixed(1)},${yF(p.factorFinal).toFixed(1)}`).join(' ');
const yE = (v) => H - 24 - ((v + 90) / 180) * (H - 56);
const ptsE = f.map((p, i) => `${x(i).toFixed(1)},${yE(p.elevacion).toFixed(1)}`).join(' ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#0b1020"/>
<line x1="${m}" y1="${yF(1.25)}" x2="${W - 16}" y2="${yF(1.25)}" stroke="#d4a857" stroke-dasharray="4 4"/>
<line x1="${m}" y1="${yF(1.0)}" x2="${W - 16}" y2="${yF(1.0)}" stroke="#334" />
<line x1="${m}" y1="${yF(0.2)}" x2="${W - 16}" y2="${yF(0.2)}" stroke="#334" />
<polyline points="${pts}" fill="none" stroke="#7fd4ff" stroke-width="2"/>
<polyline points="${ptsL}" fill="none" stroke="#39d6d0" stroke-width="2" stroke-dasharray="6 3"/>
<polyline points="${ptsE}" fill="none" stroke="#888" stroke-width="1"/>
<text x="${m}" y="20" fill="#cfd8e3" font-family="Segoe UI" font-size="13">Factor solar crudo (azul) y limitado (turquesa) · elevación (gris) · ciclo de 24 h</text>
<text x="${W - 200}" y="${yF(1.25) - 6}" fill="#d4a857" font-family="Segoe UI" font-size="11">límite 1.25</text>
${[0, 6, 12, 18, 24].map((h) => { const i = Math.round((h / 24) * (f.length - 1)); return `<text x="${x(i)}" y="${H - 6}" fill="#889" font-family="Segoe UI" font-size="10" text-anchor="middle">${String(h).padStart(2, '0')}:00</text>`; }).join('')}
</svg>`;
mkdirSync(join(ROOT, 'graficos'), { recursive: true });
writeFileSync(join(ROOT, 'graficos', 'ciclo360-factor.svg'), svg);
console.log(JSON.stringify(resumen, null, 2));
