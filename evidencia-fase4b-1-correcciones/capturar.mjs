import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4200/seccion3';
const PORT = process.env.CDP_PORT || '9441';
const OUT = dirname(fileURLToPath(import.meta.url));
const PROFILE = join(tmpdir(), `atlas-4b1-fix-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--hide-scrollbars', '--mute-audio',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* arrancando */ }
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval');
  return r.result?.value;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
};
const errors = [];
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text || 'exception');
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
    const t = m.params.entry.text || '';
    if (!/SwiftShader|WebGL|GPU stall/i.test(t)) errors.push(t);
  }
});

async function waitReady() {
  for (let i = 0; i < 80; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false);
    if (ok) return true;
    await sleep(250);
  }
  return false;
}

async function waitTitleDone() {
  for (let i = 0; i < 60; i++) {
    const done = await evaluate(`(() => {
      const cs = [...document.querySelectorAll('.section-title .char')];
      if (!cs.length) return false;
      return cs.every((c) => {
        const s = getComputedStyle(c);
        if (parseFloat(s.opacity) < 0.99) return false;
        const m = s.transform;
        return m === 'none' || (m.startsWith('matrix') && Math.abs(parseFloat(m.split(',')[5])) < 0.5);
      });
    })()`).catch(() => false);
    if (done) return true;
    await sleep(400);
  }
  return false;
}

async function load(w, h, cores) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile: false,
  });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: cores });
  await send('Page.navigate', { url: `${APP}?v=${Date.now()}` });
  const ready = await waitReady();
  const titleDone = await waitTitleDone();
  // Margen para que el cursor termine de asentarse tras la última letra.
  await sleep(600);
  const info = await evaluate(`(() => {
    const stage = document.querySelector('.stage')?.getBoundingClientRect();
    const canvas = document.querySelector('canvas.atlas-canvas');
    const title = document.querySelector('.section-title')?.textContent?.replace(/\\s+/g, ' ').trim();
    return {
      vw: innerWidth, vh: innerHeight, cores: navigator.hardwareConcurrency,
      title,
      stage: stage ? { x: stage.x, y: stage.y, w: stage.width, h: stage.height } : null,
      canvas: canvas ? { w: canvas.clientWidth, h: canvas.clientHeight } : null,
      scrollW: document.documentElement.scrollWidth,
      scrollH: document.documentElement.scrollHeight,
    };
  })()`);
  return { ...info, ready, titleDone };
}

const results = [];
const sizes = [
  { name: 'vista-planetaria-1920x1080', w: 1920, h: 1080, cores: 8 },
  { name: 'vista-planetaria-1366x768', w: 1366, h: 768, cores: 8 },
  { name: 'vista-planetaria-834x1112', w: 834, h: 1112, cores: 8 },
  { name: 'vista-planetaria-390x844', w: 390, h: 844, cores: 8 },
];
for (const s of sizes) {
  const info = await load(s.w, s.h, s.cores);
  await shot(s.name);
  results.push({ name: s.name, ...info });
  console.log(s.name, JSON.stringify({ vw: info.vw, vh: info.vh, cores: info.cores, title: info.title, ready: info.ready, tituloCompleto: info.titleDone }));
}

// Comparación de densidad con viewport y cámara idénticos (1600x900).
const perfiles = [
  { name: 'densidad-t0-1600x900', cores: 8 },
  { name: 'densidad-t1-1600x900', cores: 6 },
  { name: 'densidad-t2-1600x900', cores: 4 },
  { name: 'ambiente-t3-1600x900', cores: 2 },
];
for (const p of perfiles) {
  const info = await load(1600, 900, p.cores);
  await shot(p.name);
  results.push({ name: p.name, ...info });
  console.log(p.name, JSON.stringify({ cores: info.cores, ready: info.ready, tituloCompleto: info.titleDone }));
}

// T3 en escritorio (ancho grande, dos núcleos): conserva ambiente sin estrellas.
{
  const info = await load(1366, 768, 2);
  await shot('ambiente-t3-escritorio-1366x768');
  results.push({ name: 'ambiente-t3-escritorio-1366x768', ...info });
  console.log('ambiente-t3', JSON.stringify({ cores: info.cores, ready: info.ready }));
}

// Ciclos de montaje/desmontaje: montos de heap tras cada ciclo.
const heapCycles = [];
for (let i = 0; i < 5; i++) {
  await load(1366, 768, 8);
  const heap = await send('Runtime.getHeapUsage').catch(() => null);
  heapCycles.push(heap ? Math.round(heap.usedSize / 1024) : null);
}
await writeFile(
  join(OUT, 'resultados.json'),
  JSON.stringify({ app: APP, fecha: new Date().toISOString(), sizes: results, heapCyclesKb: heapCycles, errors }, null, 2)
);
console.log('heap ciclos (kB):', heapCycles.join(', '));
console.log('errores de consola:', errors.length);
ws.close();
chrome.kill();
