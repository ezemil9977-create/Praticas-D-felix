/**
 * Bloque H — recursos y memoria con GPU real (AMD 780M, D3D11, headless).
 *
 * 1. 10 ciclos de montaje/desmontaje de /seccion3 (ida y vuelta a /seccion1).
 *    Antes y después de cada ciclo: renderer.info.memory (geometrías, texturas),
 *    renderer.info.render (llamadas, triángulos), canvas, nodos DOM y heap.
 * 2. Cambio de perfil T0 → T3 → T0 (requiere remontar: el perfil se resuelve
 *    una sola vez en ngAfterViewInit).
 * 3. Resize en vivo (1920 → 390 → 1920) con info tras cada paso.
 * 4. Pestaña oculta: se sustituye `document.visibilityState` en memoria y se
 *    dispara `visibilitychange`. No se toca ningún archivo del producto.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.APP_URL || 'http://127.0.0.1:4311';
const PORT = Number(process.env.CDP_PORT || 9721);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROFILE = join(tmpdir(), `atlas-mem-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization',
  '--hide-scrollbars', '--mute-audio', '--js-flags=--expose-gc',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 150; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch {}
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const info = () => evaluate(`(() => {
  const host = document.querySelector('app-atlas-globe');
  const comp = host && window.ng && window.ng.getComponent(host);
  const e = comp && comp.bridge && comp.bridge.engine;
  const gc = typeof window.gc === 'function';
  if (gc) window.gc();
  return {
    tier: e ? e.tier : null,
    activo: e ? e.active : null,
    pausadoInmersivo: e ? e.immersiveSuspended : null,
    memoria: e ? { geometrias: e.renderer.info.memory.geometries, texturas: e.renderer.info.memory.textures } : null,
    render: e ? { frame: e.renderer.info.render.frame, calls: e.renderer.info.render.calls, triangulos: e.renderer.info.render.triangles } : null,
    programas: e && e.renderer.info.programs ? e.renderer.info.programs.length : null,
    canvas: document.querySelectorAll('canvas').length,
    canvasAtlas: document.querySelectorAll('canvas.atlas-canvas').length,
    nodos: document.getElementsByTagName('*').length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    gcDisponible: gc,
  };
})()`);

async function cargar(ruta, w = 1920, h = 1080, cores = 8) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: cores });
  await send('Page.navigate', { url: `${BASE}${ruta}?m=${Date.now()}` });
  await sleep(1200);
  if (ruta.includes('seccion3')) {
    for (let i = 0; i < 120; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  }
  await sleep(1800);
}

const out = { fecha: new Date().toISOString(), base: BASE, ciclos: [], perfiles: [], resize: [], visibilidad: null };

// --- 1. 10 ciclos montar / desmontar ---
await cargar('/seccion3');
out.inicial = await info();
for (let i = 1; i <= 10; i++) {
  await cargar('/seccion1');
  await cargar('/seccion3');
  const st = await info();
  out.ciclos.push({ ciclo: i, ...st });
  console.log('ciclo', i, JSON.stringify({ geo: st.memoria, tex: st.memoria && st.memoria.texturas, heap: st.heapMB, canvas: st.canvas, nodos: st.nodos }));
}

// --- 2. T0 -> T3 -> T0 ---
for (const [tier, cores] of [['T3', 2], ['T0', 8]]) {
  await cargar('/seccion3', 1920, 1080, cores);
  const st = await info();
  out.perfiles.push({ paso: `remontaje a ${tier}`, cores, ...st });
  console.log('perfil', tier, JSON.stringify({ tier: st.tier, geo: st.memoria, prog: st.programas, heap: st.heapMB }));
}
const tras = await info();
out.perfiles.push({ paso: 'vuelta a T0 (final)', ...tras });

// --- 3. Resize en vivo ---
const pasos = [[1920, 1080], [1366, 768], [900, 1200], [390, 844], [1920, 1080]];
for (const [w, h] of pasos) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await sleep(1200);
  const st = await evaluate(`(() => {
    const c = document.querySelector('canvas.atlas-canvas');
    const host = document.querySelector('app-atlas-globe');
    const comp = window.ng.getComponent(host);
    const e = comp.bridge.engine;
    const r = c.getBoundingClientRect();
    return { rect: { w: Math.round(r.width), h: Math.round(r.height) }, buffer: { w: c.width, h: c.height },
      tier: e.tier, geos: e.renderer.info.memory.geometries, tex: e.renderer.info.memory.textures,
      canvas: document.querySelectorAll('canvas').length,
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
  })()`);
  out.resize.push({ solicitado: `${w}x${h}`, tierAntesDelResize: 'T0', ...st });
  console.log('resize', w + 'x' + h, JSON.stringify(st));
}

// --- 4. Pestaña oculta (sustitución en memoria, sin tocar archivos) ---
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await sleep(800);
const medirPases = (ms) => evaluate(`new Promise((resolve) => {
  const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine;
  const f0 = e.renderer.info.render.frame; const t0 = performance.now();
  setTimeout(() => resolve({ pases: e.renderer.info.render.frame - f0, ms: Math.round(performance.now() - t0), activo: e.active }), ${ms});
})`);
const ocultar = await evaluate(`(() => {
  try {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    return true;
  } catch (e) { return String(e.message); }
})()`);
await sleep(600);
const enOculto = await medirPases(1500);
const mostrar = await evaluate(`(() => {
  try {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    return true;
  } catch (e) { return String(e.message); }
})()`);
await sleep(600);
const enVisible = await medirPases(1500);
const estadoVis = await evaluate(`(() => { const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine; return { activo: e.active, canvasVisible: e.renderer.domElement.style.visibility }; })()`);
out.visibilidad = { ocultar, enOculto, mostrar, enVisible, estadoVis };
console.log('visibilidad', JSON.stringify(out.visibilidad));

await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'memoria-ciclos.json'), JSON.stringify(out, null, 2));
console.log('escrito datos/memoria-ciclos.json');
ws.close(); chrome.kill();
