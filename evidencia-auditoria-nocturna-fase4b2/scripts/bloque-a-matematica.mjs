/**
 * Bloque A — auditoría matemática del modelo atmosférico (solo lectura).
 * Replica EXACTAMENTE las fórmulas de `globe-material.ts` (superficie y
 * atmósfera) en JS y calcula la tabla de valores, el rango real, el punto de
 * saturación y la continuidad. No modifica el producto.
 *
 * Salida: datos/auditoria-matematica.json y tablas/tabla-matriz-solar.md
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// --- Superficie (SURFACE_FRAGMENT) ---
const superficieDia = (ndl) => smoothstep(-0.08, 0.09, ndl);
const superficieDusk = (ndl) => smoothstep(-0.15, -0.01, ndl) * (1 - smoothstep(0.0, 0.1, ndl));
const superficieLit = (ndl) => Math.pow(Math.max(ndl, 0), 0.82);

// --- Atmósfera (ATMOSPHERE_FRAGMENT) ---
const atmDia = (ndl) => smoothstep(-0.28, 0.42, ndl);
const atmDusk = (ndl) => smoothstep(-0.38, 0.02, ndl) * (1 - smoothstep(0.02, 0.38, ndl));
const solarFactorCrudo = (ndl) => 0.2 + 0.8 * (1 - atmDia(ndl)) + 0.6 * atmDusk(ndl);
const solarFactor = (ndl) => clamp(solarFactorCrudo(ndl), 0, 1.25);
// alpha = halo * uIntensity * solarFactor * (1 + 0.25*back*dusk); halo=1 (máximo del rim)
const alfa = (ndl, back) => clamp(1 * 0.6 * solarFactor(ndl) * (1 + 0.25 * back * atmDusk(ndl)), 0, 1);

const filas = [];
for (let i = -20; i <= 20; i++) {
  const ndl = i / 20;
  filas.push({
    ndl,
    elevacionGrados: +(Math.asin(ndl) * (180 / Math.PI)).toFixed(2),
    supDia: +superficieDia(ndl).toFixed(4),
    supDusk: +superficieDusk(ndl).toFixed(4),
    supLit: +superficieLit(ndl).toFixed(4),
    atmDia: +atmDia(ndl).toFixed(4),
    atmNoche: +(1 - atmDia(ndl)).toFixed(4),
    atmDusk: +atmDusk(ndl).toFixed(4),
    solarFactorCrudo: +solarFactorCrudo(ndl).toFixed(4),
    solarFactor: +solarFactor(ndl).toFixed(4),
    saturado: solarFactorCrudo(ndl) > 1.25,
    alfaBack0: +alfa(ndl, 0).toFixed(4),
    alfaBack1: +alfa(ndl, 1).toFixed(4),
  });
}

// Rango real y saturación
let maxCrudo = { v: -Infinity };
let saturados = 0;
let n = 20001;
for (let i = 0; i < n; i++) {
  const ndl = -1 + (2 * i) / (n - 1);
  const v = solarFactorCrudo(ndl);
  if (v > maxCrudo.v) maxCrudo = { v, ndl };
  if (v > 1.25) saturados++;
}
const maxAlfa = (() => {
  let m = { v: -Infinity };
  for (let i = 0; i < n; i++) {
    const ndl = -1 + (2 * i) / (n - 1);
    for (const back of [0, 1]) {
      const v = 1 * 0.6 * solarFactorCrudo(ndl) * (1 + 0.25 * back * atmDusk(ndl)) * 1; // sin clamp de alpha
      if (v > m.v) m = { v, ndl, back };
    }
  }
  return m;
})();

// Continuidad: máximo salto entre muestras contiguas (paso 1e-4 en ndl)
let maxSalto = 0;
let dondeSalto = 0;
const paso = 1e-4;
let prev = solarFactor(-1);
for (let x = -1 + paso; x <= 1; x += paso) {
  const v = solarFactor(x);
  const d = Math.abs(v - prev);
  if (d > maxSalto) { maxSalto = d; dondeSalto = x; }
  prev = v;
}

// Solapamiento noche/terminador: intersección de noche>0.5 y dusk>0.5
const rangoDusk = [];
for (let x = -1; x <= 1; x += 0.001) if (atmDusk(x) > 0.5) rangoDusk.push(x);
const rangoSaturado = [];
for (let x = -1; x <= 1; x += 0.001) if (solarFactorCrudo(x) > 1.25) rangoSaturado.push(x);

const resumen = {
  formula: 'solarFactor = 0.20 + 0.80*(1 - daySide) + 0.60*dusk, clamp(0, 1.25)',
  rangoCrudo: { min: +Math.min(...filas.map((f) => f.solarFactorCrudo)).toFixed(4), max: +maxCrudo.v.toFixed(4), ndlMax: +maxCrudo.ndl.toFixed(4) },
  rangoClampado: { min: 0.2, max: 1.25 },
  superaUno: maxCrudo.v > 1,
  saturacion: {
    existe: maxCrudo.v > 1.25,
    fraccionMuestrasSaturadas: +(saturados / n).toFixed(4),
    rangoNdlSaturado: rangoSaturado.length ? [ +rangoSaturado[0].toFixed(3), +rangoSaturado[rangoSaturado.length - 1].toFixed(3) ] : null,
    anchoAngularGrados: rangoSaturado.length
      ? +(((Math.asin(rangoSaturado[rangoSaturado.length - 1]) - Math.asin(rangoSaturado[0])) * 180) / Math.PI).toFixed(2)
      : 0,
  },
  alfa: {
    uIntensityT0: 0.6,
    maximoSinClamp: +maxAlfa.v.toFixed(4),
    ndlDelMaximo: +maxAlfa.ndl.toFixed(4),
    backDelMaximo: maxAlfa.back,
    nota: 'halo=1 en el máximo del rim; el valor real de halo es < 1 según rim y edge.',
  },
  continuidad: { maxSaltoPorPaso1e4: +maxSalto.toFixed(6), enNdl: +dondeSalto.toFixed(4), nota: 'saltos > 1e-3 indicarían discontinuidad' },
  solapamientoNocheDusk: {
    rangoDusk50: rangoDusk.length ? [ +rangoDusk[0].toFixed(3), +rangoDusk[rangoDusk.length - 1].toFixed(3) ] : null,
    nota: 'noche y dusk son funciones de ndl, no independientes: dusk>0 exige ndl>-0.38',
  },
  formulasSuperficie: {
    day: 'smoothstep(-0.08, 0.09, ndl)',
    dusk: 'smoothstep(-0.15,-0.01,ndl) * (1 - smoothstep(0,0.10,ndl))',
  },
  formulasAtmosfera: {
    daySide: 'smoothstep(-0.28, 0.42, ndl)',
    dusk: 'smoothstep(-0.38,0.02,ndl) * (1 - smoothstep(0.02,0.38,ndl))',
    back: 'pow(max(dot(away,sun),0),5)',
    alpha: 'halo * uIntensity * solarFactor * (1 + 0.25*back*dusk)',
  },
  desplazamientoTerminador: {
    superficieNdlCincuenta: 0.005,
    atmosferaNdlCincuenta: 0.07,
    nota: 'la atmósfera alcanza el 50 % de día en ndl≈0.07; la superficie en ndl≈0.005',
  },
};

// Tabla markdown
const sel = filas.filter((f) => Math.abs(f.ndl * 100) % 10 === 0);
const md = [
  '# Bloque A — matriz matemática del modelo solar y atmosférico',
  '',
  'Valores calculados replicando las fórmulas reales de `globe-material.ts`.',
  '`ndl` = dot(normal, sol) por fragmento. `elev` = elevación solar local.',
  '',
  '| ndl | elev | Sup. day | Sup. dusk | Atm. daySide | Atm. noche | Atm. dusk | solarFactor crudo | solarFactor | saturado | alpha (back=0) | alpha (back=1) |',
  '|---:|---:|---:|---:|---:|---:|---:|---:|---:|:--:|---:|---:|',
  ...sel.map(
    (f) =>
      `| ${f.ndl.toFixed(2)} | ${f.elevacionGrados}° | ${f.supDia.toFixed(3)} | ${f.supDusk.toFixed(3)} | ${f.atmDia.toFixed(3)} | ${f.atmNoche.toFixed(3)} | ${f.atmDusk.toFixed(3)} | ${f.solarFactorCrudo.toFixed(3)} | ${f.solarFactor.toFixed(3)} | ${f.saturado ? 'sí' : 'no'} | ${f.alfaBack0.toFixed(3)} | ${f.alfaBack1.toFixed(3)} |`
  ),
  '',
  '## Resumen',
  '',
  `- Rango crudo del factor: **${resumen.rangoCrudo.min} … ${resumen.rangoCrudo.max}** (máximo en ndl = ${resumen.rangoCrudo.ndlMax}).`,
  `- Rango tras clamp: **0.20 … 1.25**. Supera 1.0: **${resumen.superaUno ? 'sí' : 'no'}**.`,
  `- Saturación del clamp: **${resumen.saturacion.existe ? 'sí' : 'no'}**, en ndl ∈ [${resumen.saturacion.rangoNdlSaturado?.join(', ')}], anchura angular **${resumen.saturacion.anchoAngularGrados}°** de elevación.`,
  `- Máximo de la cadena de alpha (sin clamp final): **${resumen.alfa.maximoSinClamp}** con ndl=${resumen.alfa.ndlDelMaximo} y back=${resumen.alfa.backDelMaximo}.`,
  `- Continuidad: salto máximo entre muestras contiguas (paso 1e-4) = **${resumen.continuidad.maxSaltoPorPaso1e4}**.`,
  '',
  '## Fórmulas',
  '',
  '```',
  'superficie: day    = smoothstep(-0.08, 0.09, ndl)',
  'superficie: dusk   = smoothstep(-0.15,-0.01,ndl) * (1 - smoothstep(0,0.10,ndl))',
  'atmósfera : daySide= smoothstep(-0.28, 0.42, ndl)',
  'atmósfera : dusk   = smoothstep(-0.38,0.02,ndl) * (1 - smoothstep(0.02,0.38,ndl))',
  'atmósfera : back   = pow(max(dot(away,sun),0),5)',
  'atmósfera : alpha  = halo * uIntensity * solarFactor * (1 + 0.25*back*dusk)',
  'atmósfera : solarFactor = clamp(0.20 + 0.80*(1-daySide) + 0.60*dusk, 0, 1.25)',
  '```',
  '',
].join('\n');

mkdirSync(join(ROOT, 'datos'), { recursive: true });
mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'auditoria-matematica.json'), JSON.stringify({ resumen, filas }, null, 2));
writeFileSync(join(ROOT, 'tablas', 'tabla-matriz-solar.md'), md);
console.log(JSON.stringify(resumen, null, 2));
