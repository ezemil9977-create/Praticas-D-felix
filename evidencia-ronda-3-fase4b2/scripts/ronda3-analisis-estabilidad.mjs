/**
 * Ronda 3 — análisis de los dos tramos de estabilidad (T0 y T3).
 * Deriva de FPS, dispersión, memoria, recursos y errores. Sin GPU: solo lee JSON.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const perfiles = ['T0', 'T3'];
const out = { fecha: new Date().toISOString(), tramos: {} };

const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const pendiente = (xs, ys) => {
  const mx = media(xs), my = media(ys);
  const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return den ? num / den : 0;
};

for (const p of perfiles) {
  const archivo = join(ROOT, 'datos', `estabilidad-${p}.json`);
  if (!existsSync(archivo)) { console.log(`(${p} todavía no tiene tramo cerrado)`); continue; }
  const d = JSON.parse(readFileSync(archivo, 'utf8'));
  const s = d.serie.filter((x) => typeof x.fps === 'number');
  const fps = s.map((x) => x.fps);
  const heap = s.map((x) => x.heapMB).filter((x) => typeof x === 'number');
  const minutos = s.map((x) => x.ms / 60000);
  const primero = fps.slice(0, 10), ultimo = fps.slice(-10);
  out.tramos[p] = {
    perfil: d.perfil, cores: d.cores, minutosPedidos: d.minutos,
    inicio: d.inicio, fin: d.fin, muestras: s.length,
    duracionMin: +((new Date(d.fin) - new Date(d.inicio)) / 60000).toFixed(1),
    fps: {
      medio: +media(fps).toFixed(1), mediana: +pct(fps, 0.5).toFixed(1),
      p05: +pct(fps, 0.05).toFixed(1), p95: +pct(fps, 0.95).toFixed(1),
      minimo: Math.min(...fps), maximo: Math.max(...fps),
      primeros10: +media(primero).toFixed(1), ultimos10: +media(ultimo).toFixed(1),
      derivaPorcentual: +(((media(ultimo) - media(primero)) / media(primero)) * 100).toFixed(1),
      pendienteFpsPorMinuto: +pendiente(minutos, fps).toFixed(3),
    },
    frameMs: { medio: +media(s.map((x) => x.frameMs)).toFixed(2), p95Medio: +media(s.map((x) => x.p95Ms)).toFixed(2), maximo: Math.max(...s.map((x) => x.maxMs)) },
    memoria: {
      heapInicioMB: heap[0], heapFinMB: heap[heap.length - 1],
      heapMinMB: Math.min(...heap), heapMaxMB: Math.max(...heap),
      pendienteMBPorHora: +(pendiente(minutos, heap) * 60).toFixed(2),
      geometrias: [...new Set(s.map((x) => x.memoria.geo))],
      texturas: [...new Set(s.map((x) => x.memoria.tex))],
      programas: [...new Set(s.map((x) => x.memoria.prog))],
      nodosDom: [...new Set(s.map((x) => x.nodos))],
      canvases: [...new Set(s.map((x) => x.canvases))],
    },
    buffer: [...new Set(s.map((x) => `${x.buffer.w}x${x.buffer.h}`))],
    errores: d.errores.length,
    erroresMuestra: d.errores.slice(0, 5),
  };
  const t = out.tramos[p];
  console.log(`\n${p} · ${t.duracionMin} min · ${t.muestras} muestras · ${t.fps.medio} fps (p05 ${t.fps.p05}, mín ${t.fps.minimo}) · deriva ${t.fps.derivaPorcentual}% · pendiente ${t.fps.pendienteFpsPorMinuto} fps/min`);
  console.log(`  heap ${t.memoria.heapInicioMB} → ${t.memoria.heapFinMB} MB (máx ${t.memoria.heapMaxMB}) · pendiente ${t.memoria.pendienteMBPorHora} MB/h · geo ${t.memoria.geometrias} · tex ${t.memoria.texturas} · nodos ${t.memoria.nodosDom} · errores ${t.errores}`);
}

mkdirSync(join(ROOT, 'datos'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'estabilidad-resumen.json'), JSON.stringify(out, null, 2));

const md = ['# Ronda 3 — estabilidad de una hora por perfil', '',
  'Muestreo cada 30 s: FPS por rAF (3 s), frame time p95, `renderer.info.memory`, heap con GC forzado, nodos del DOM y errores de consola. Mismo Chrome headless con GPU real, ventana 1920×1080.', '',
  '| Tramo | Duración real | Muestras | FPS medio | p05 | Mínimo | Primeros 10 | Últimos 10 | Deriva | Pendiente |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|'];
for (const p of perfiles) {
  const t = out.tramos[p];
  if (!t) continue;
  md.push(`| ${p} | ${t.duracionMin} min | ${t.muestras} | **${t.fps.medio}** | ${t.fps.p05} | ${t.fps.minimo} | ${t.fps.primeros10} | ${t.fps.ultimos10} | ${t.fps.derivaPorcentual} % | ${t.fps.pendienteFpsPorMinuto} fps/min |`);
}
md.push('', '| Tramo | Heap inicio → fin | Heap máx | Pendiente | Geometrías | Texturas | Programas | Nodos DOM | Canvas | Errores |',
  '|---|---|---:|---:|---|---|---|---:|---:|---:|');
for (const p of perfiles) {
  const t = out.tramos[p];
  if (!t) continue;
  md.push(`| ${p} | ${t.memoria.heapInicioMB} → ${t.memoria.heapFinMB} MB | ${t.memoria.heapMaxMB} MB | ${t.memoria.pendienteMBPorHora} MB/h | ${t.memoria.geometrias.join(', ')} | ${t.memoria.texturas.join(', ')} | ${t.memoria.programas.join(', ')} | ${t.memoria.nodosDom.join(', ')} | ${t.memoria.canvases.join(', ')} | ${t.errores} |`);
}
mkdirSync(join(ROOT, 'tablas'), { recursive: true });
writeFileSync(join(ROOT, 'tablas', 'estabilidad.md'), md.join('\n'));
