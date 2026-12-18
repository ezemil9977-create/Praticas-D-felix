/**
 * Estabilidad prolongada (ronda 3). Un tramo continuo por perfil.
 * Cada 30 s: FPS medio por rAF (3 s), frame time p95, renderer.info.memory,
 * renderer.info.render, performance.memory con GC forzado, errores de consola.
 * Append a JSONL para no perder datos si el tramo se corta.
 *
 * Uso: node estabilidad-larga.mjs <T0|T3> <minutos>
 */
import { spawn } from 'node:child_process';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const PERFIL = process.argv[2] || 'T0';
const MINUTOS = Number(process.argv[3] || 60);
const CORES = PERFIL === 'T3' ? 2 : 8;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9811);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', '--js-flags=--expose-gc',
  '--disable-gpu-vsync', '--disable-frame-rate-limit',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-long-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 180; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch {}
    await sleep(250);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push({ t: Date.now(), texto: (m.params.exceptionDetails?.text || 'exception').slice(0, 160) });
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errores.push({ t: Date.now(), texto: m.params.entry.text.slice(0, 160) });
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: CORES });
await send('Page.navigate', { url: `${APP}?long=${Date.now()}` });
for (let i = 0; i < 200; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2500);

const muestreo = () => evaluate(`new Promise((resolve) => {
  const host = document.querySelector('app-atlas-globe');
  const c = window.ng && window.ng.getComponent(host);
  const e = c && c.bridge && c.bridge.engine;
  if (!e) { resolve({ error: 'motor ausente' }); return; }
  if (typeof window.gc === 'function') window.gc();
  const m = e.renderer.info.memory, r = e.renderer.info.render;
  const mem = { geo: m.geometries, tex: m.textures, prog: e.renderer.info.programs ? e.renderer.info.programs.length : null,
    calls: r.calls, tris: r.triangles, frame: r.frame };
  const canvas = e.renderer.domElement;
  const heap = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
  const deltas = []; let last = performance.now(); const t0 = last;
  const paso = (t) => {
    deltas.push(t - last); last = t;
    if (t - t0 < 3000) requestAnimationFrame(paso);
    else {
      deltas.shift();
      const ord = [...deltas].sort((a, b) => a - b);
      const p95 = ord[Math.floor(ord.length * 0.95)];
      const suma = deltas.reduce((a, b) => a + b, 0);
      resolve({ perfiles: e.tier, activo: e.active, buffer: { w: canvas.width, h: canvas.height },
        fps: +(deltas.length / (suma / 1000)).toFixed(1), frameMs: +(suma / deltas.length).toFixed(2),
        p95Ms: +p95.toFixed(2), minMs: +ord[0].toFixed(2), maxMs: +ord[ord.length - 1].toFixed(2),
        memoria: mem, heapMB: heap, heapTotalMB: performance.memory ? +(performance.memory.totalJSHeapSize / 1048576).toFixed(1) : null,
        nodos: document.getElementsByTagName('*').length, canvases: document.querySelectorAll('canvas').length });
    }
  };
  requestAnimationFrame(paso);
})`);

const dirDatos = join(ROOT, 'datos');
await mkdir(dirDatos, { recursive: true });
const archivo = join(dirDatos, `estabilidad-${PERFIL}.jsonl`);
await writeFile(archivo, '');
const serie = [];
const t0 = Date.now();
console.log(`tramo ${PERFIL} · ${MINUTOS} min · ${CORES} núcleos · inicio ${new Date(t0).toISOString()}`);
while (Date.now() - t0 < MINUTOS * 60000) {
  const t = Date.now();
  const s = await muestreo().catch((e) => ({ error: String(e.message) }));
  const fila = { ms: t - t0, iso: new Date(t).toISOString(), ...s };
  serie.push(fila);
  await appendFile(archivo, JSON.stringify(fila) + '\n');
  console.log(`t+${Math.round(fila.ms / 1000)}s`, s.fps ? `${s.fps} fps · ${s.frameMs} ms · p95 ${s.p95Ms} · geo ${s.memoria.geo} · tex ${s.memoria.tex} · heap ${s.heapMB}` : JSON.stringify(s));
  const falta = 30000 - (Date.now() - t);
  if (falta > 0) await sleep(falta);
}
await writeFile(join(dirDatos, `estabilidad-${PERFIL}.json`), JSON.stringify({
  perfil: PERFIL, cores: CORES, minutos: MINUTOS, inicio: new Date(t0).toISOString(),
  fin: new Date().toISOString(), muestras: serie.length, errores, serie }, null, 2));
console.log(`fin ${PERFIL} · ${serie.length} muestras · errores ${errores.length}`);
ws.close(); chrome.kill();
