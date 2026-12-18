/**
 * Estabilidad prolongada (cierre final). Un tramo continuo por perfil.
 *
 * Cada 30 s: FPS medio por rAF (3 s) y frame time con p50, p95 y p99;
 * renderer.info.memory (geometrías, texturas, programas); render targets del
 * post-proceso vivos y framebuffers creados/borrados; heap con GC forzado;
 * errores de consola, errores WebGL (getError) y pérdidas de contexto.
 * Append a JSONL para no perder datos si el tramo se corta.
 *
 * Uso: APP_URL=http://localhost:PORT/seccion3 node estabilidad-larga.mjs <T0|T3> <minutos>
 *      (T3 añade --cores 2 / setHardwareConcurrencyOverride 2; ver CORES)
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
const APP = process.env.APP_URL || 'http://localhost:4311/seccion3';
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
// Contadores de WebGL antes de que exista cualquier contexto.
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(function () {
  window.__gl = { errors: 0, lost: 0, restored: 0, fbCreated: 0, fbDeleted: 0 };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C || !C.prototype) continue;
    const ge = C.prototype.getError;
    if (ge) C.prototype.getError = function () { const e = ge.call(this); if (e) window.__gl.errors++; return e; };
    const cf = C.prototype.createFramebuffer;
    if (cf) C.prototype.createFramebuffer = function () { window.__gl.fbCreated++; return cf.apply(this, arguments); };
    const df = C.prototype.deleteFramebuffer;
    if (df) C.prototype.deleteFramebuffer = function () { window.__gl.fbDeleted++; return df.apply(this, arguments); };
  }
  window.addEventListener('webglcontextlost', function () { window.__gl.lost++; }, true);
  window.addEventListener('webglcontextrestored', function () { window.__gl.restored++; }, true);
})();` });
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: CORES });
const NAV = new Date();
await send('Page.navigate', { url: `${APP}?long=${NAV.getTime()}` });
for (let i = 0; i < 200; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2500);

const muestreo = () => evaluate(`new Promise((resolve) => {
  const host = document.querySelector('app-atlas-globe');
  const c = window.ng && window.ng.getComponent(host);
  const e = c && c.bridge && c.bridge.engine;
  if (!e) { resolve({ error: 'motor ausente' }); return; }
  if (typeof window.gc === 'function') window.gc();
  const m = e.renderer.info.memory, r = e.renderer.info.render, gl = window.__gl || {};
  const post = e.post || null;
  const targets = post ? ['sceneTarget', 'bloomA', 'bloomB'].filter((k) => !!post[k]).map((k) => {
    const t = post[k]; const s = t && t.size ? t.size : null;
    return { nombre: k, w: s ? s.x : null, h: s ? s.y : null };
  }) : [];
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
      const pct = (p) => ord[Math.min(ord.length - 1, Math.floor(ord.length * p))];
      const suma = deltas.reduce((a, b) => a + b, 0);
      resolve({ perfiles: e.tier, activo: e.active, buffer: { w: canvas.width, h: canvas.height },
        fps: +(deltas.length / (suma / 1000)).toFixed(1), frameMs: +(suma / deltas.length).toFixed(2),
        p50Ms: +pct(0.5).toFixed(2), p95Ms: +pct(0.95).toFixed(2), p99Ms: +pct(0.99).toFixed(2),
        minMs: +ord[0].toFixed(2), maxMs: +ord[ord.length - 1].toFixed(2),
        memoria: mem, renderTargets: targets, framebuffers: { creados: gl.fbCreated || 0, borrados: gl.fbDeleted || 0, vivos: (gl.fbCreated || 0) - (gl.fbDeleted || 0) },
        webgl: { errores: gl.errors || 0, contextoPerdido: gl.lost || 0, contextoRestaurado: gl.restored || 0, isContextLost: typeof e.renderer.getContext().isContextLost === 'function' ? e.renderer.getContext().isContextLost() : null },
        heapMB: heap, heapTotalMB: performance.memory ? +(performance.memory.totalJSHeapSize / 1048576).toFixed(1) : null,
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
  console.log(`t+${Math.round(fila.ms / 1000)}s`, s.fps ? `${s.fps} fps · ${s.frameMs} ms · p50 ${s.p50Ms} p95 ${s.p95Ms} p99 ${s.p99Ms} · geo ${s.memoria.geo} tex ${s.memoria.tex} prog ${s.memoria.prog} rt ${s.renderTargets.length} fb ${s.framebuffers.vivos} · webgl ${s.webgl.errores}/${s.webgl.contextoPerdido} · heap ${s.heapMB}` : JSON.stringify(s));
  const alta = 30000 - (Date.now() - t);
  if (alta > 0) await sleep(alta);
}
const ok = serie.filter((f) => !f.error);
const est = (arr) => arr.length ? { min: Math.min(...arr), med: +arr[arr.length >> 1].toFixed(2), max: Math.max(...arr) } : null;
const resumen = {
  perfil: PERFIL, cores: CORES, minutos: MINUTOS, inicio: new Date(t0).toISOString(), fin: new Date().toISOString(),
  muestras: serie.length,
  frameMs: est(ok.map((f) => f.frameMs)), p50Ms: est(ok.map((f) => f.p50Ms)), p95Ms: est(ok.map((f) => f.p95Ms)), p99Ms: est(ok.map((f) => f.p99Ms)),
  maxMsPeor: ok.length ? Math.max(...ok.map((f) => f.maxMs)) : null,
  fps: est(ok.map((f) => f.fps)),
  geo: [...new Set(ok.map((f) => f.memoria.geo))], tex: [...new Set(ok.map((f) => f.memoria.tex))], prog: [...new Set(ok.map((f) => f.memoria.prog))],
  renderTargets: ok[0]?.renderTargets ?? [], framebuffersMin: Math.min(...ok.map((f) => f.framebuffers.vivos)), framebuffersMax: Math.max(...ok.map((f) => f.framebuffers.vivos)),
  fbCreados: ok.at(-1)?.framebuffers.creados ?? null, fbBorrados: ok.at(-1)?.framebuffers.borrados ?? null,
  heapMB: est(ok.map((f) => f.heapMB)), nodos: [...new Set(ok.map((f) => f.nodos))], canvases: [...new Set(ok.map((f) => f.canvases))],
  buffer: [...new Set(ok.map((f) => `${f.buffer.w}x${f.buffer.h}`))],
  webglErrores: Math.max(...ok.map((f) => f.webgl.errores)), contextoPerdido: ok.some((f) => f.webgl.contextoPerdido > 0), contextoRestaurado: ok.some((f) => f.webgl.contextoRestaurado > 0),
  errores, serie,
};
await writeFile(join(dirDatos, `estabilidad-${PERFIL}.json`), JSON.stringify(resumen, null, 2));
console.log(`fin ${PERFIL} · ${serie.length} muestras · errores ${errores.length}`);
console.log(`RESUMEN ${PERFIL}: frameMs ${JSON.stringify(resumen.frameMs)} p50 ${JSON.stringify(resumen.p50Ms)} p95 ${JSON.stringify(resumen.p95Ms)} p99 ${JSON.stringify(resumen.p99Ms)} heap ${JSON.stringify(resumen.heapMB)} geo ${resumen.geo} tex ${resumen.tex} prog ${resumen.prog} rt ${JSON.stringify(resumen.renderTargets)} fb[${resumen.framebuffersMin}-${resumen.framebuffersMax}] webglErr ${resumen.webglErrores} lost ${resumen.contextoPerdido}`);
ws.close(); chrome.kill();
