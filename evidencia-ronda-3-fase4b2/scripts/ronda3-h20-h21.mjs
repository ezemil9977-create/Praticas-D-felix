/**
 * Ronda 3 — H-20 (geometrías vivas en ciclos de resize) y H-21 (perfil que no
 * se reevalúa al cambiar dimensiones). Solo lectura.
 *
 * H-20: 20 ciclos 1920×1080 ↔ 390×844 con el mismo montaje; se registra
 * `renderer.info.memory` en cada paso. Un salto constante por ciclo = fuga;
 * un salto único que se estabiliza = residuo estable.
 * H-21: tras montar en T0 (1920, 8 núcleos) se reduce la ventana a móvil y se
 * comparan tier resuelto, perfil de calidad y pixel ratio antes/después.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9891);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars',
  '--mute-audio', '--js-flags=--expose-gc', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-g20-' + Date.now())}`, '--window-size=1920,1080',
  '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 200; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) return p; } catch {}
    await sleep(250);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.text || 'exception').slice(0, 160));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const estado = () => evaluate(`(() => {
  if (typeof window.gc === 'function') window.gc();
  const host = document.querySelector('app-atlas-globe');
  const c = host && window.ng.getComponent(host);
  const e = c && c.bridge && c.bridge.engine;
  if (!e) return { error: 'motor ausente' };
  const escena = e.sceneRoot ? e.sceneRoot.scene : null;
  let mallas = 0, objetos = 0;
  if (escena) escena.traverse((o) => { objetos++; if (o.isMesh || o.isLine || o.isLineSegments) mallas++; });
  return {
    tier: e.tier, quality: e.quality && e.quality.id,
    pr: e.renderer.getPixelRatio(), dpr: window.devicePixelRatio,
    geo: e.renderer.info.memory.geometries, tex: e.renderer.info.memory.textures,
    programs: e.renderer.info.programs ? e.renderer.info.programs.length : null,
    calls: e.renderer.info.render.calls, tris: e.renderer.info.render.triangles,
    objetosEscena: objetos, mallasEscena: mallas,
    canvas: document.querySelectorAll('canvas.atlas-canvas').length,
    imagenes: document.querySelectorAll('img').length,
    videos: document.querySelectorAll('video').length,
    etiquetas: document.querySelectorAll('.atlas-label').length,
    nodos: document.getElementsByTagName('*').length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    buffer: { w: e.renderer.domElement.width, h: e.renderer.domElement.height },
    canvasCss: { w: e.renderer.domElement.clientWidth, h: e.renderer.domElement.clientHeight },
  };
})()`);

const resize = async (w, h, mobile) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile });
  await sleep(650);
};

const out = { fecha: new Date().toISOString(), h20: {}, h21: {}, errores };

// --- H-21 primero: montar en T0 grande y reducir a móvil ---
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Page.navigate', { url: `${APP}?h21=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);
out.h21.inicial = await estado();
const pasos = [];
for (const [w, h, mobile] of [[1366, 768, false], [900, 1200, false], [834, 1112, false], [390, 844, true], [1920, 1080, false]]) {
  await resize(w, h, mobile);
  pasos.push({ resolucion: `${w}x${h}`, ...(await estado()) });
}
out.h21.pasos = pasos;
console.log('H-21 inicial', JSON.stringify({ tier: out.h21.inicial.tier, quality: out.h21.inicial.quality, pr: out.h21.inicial.pr }));
for (const p of pasos) console.log('H-21', p.resolucion, 'tier', p.tier, 'quality', p.quality, 'pr', p.pr, 'geo', p.geo, 'etiquetas', p.etiquetas);

// --- H-20: ciclos de resize en el mismo montaje ---
const ciclos = [];
for (let i = 1; i <= 20; i++) {
  await resize(390, 844, true);
  await resize(1920, 1080, false);
  const e = await estado();
  ciclos.push({ ciclo: i, ...e });
  if (i <= 3 || i % 5 === 0) console.log(`H-20 ciclo ${i}: geo ${e.geo} tex ${e.tex} prog ${e.programs} objetos ${e.objetosEscena} mallas ${e.mallasEscena} canvas ${e.canvas} heap ${e.heapMB}`);
}
const base = out.h21.inicial;
out.h20 = {
  montajeInicial: base,
  ciclos,
  deltas: {
    geometrias: ciclos[ciclos.length - 1].geo - base.geo,
    texturas: ciclos[ciclos.length - 1].tex - base.tex,
    programas: (ciclos[ciclos.length - 1].programs ?? 0) - (base.programs ?? 0),
    objetosEscena: ciclos[ciclos.length - 1].objetosEscena - base.objetosEscena,
    mallasEscena: ciclos[ciclos.length - 1].mallasEscena - base.mallasEscena,
    heapMB: +(ciclos[ciclos.length - 1].heapMB - base.heapMB).toFixed(1),
  },
  porCiclo: {
    geometrias: +((ciclos[ciclos.length - 1].geo - ciclos[0].geo) / 19).toFixed(3),
  },
};
console.log('H-20 deltas', JSON.stringify(out.h20.deltas));

await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'h20-h21-ciclos.json'), JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
