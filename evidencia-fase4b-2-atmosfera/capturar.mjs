import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://localhost:50210/seccion3';
const PORT = process.env.CDP_PORT || '9447';
const OUT = dirname(fileURLToPath(import.meta.url));
const PROFILE = join(tmpdir(), `atlas-4b2-atmo-${Date.now()}`);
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

async function setTime(minutes, dateIso = '2026-12-13') {
  await evaluate(`(() => {
    const s = document.querySelector('input.slider');
    const d = document.querySelector('input.date');
    if (s) { s.value = '${minutes}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
    if (d) { d.value = '${dateIso}'; d.dispatchEvent(new Event('change', { bubbles: true })); }
    return true;
  })()`);
  await sleep(800);
}

async function load(w, h, cores) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: cores });
  await send('Page.navigate', { url: `${APP}?v=${Date.now()}` });
  const ready = await waitReady();
  await sleep(700);
  const info = await evaluate(`(() => {
    const canvas = document.querySelector('canvas.atlas-canvas');
    const canvases = document.querySelectorAll('canvas').length;
    const atlasCanvases = document.querySelectorAll('canvas.atlas-canvas').length;
    return { canvases, atlasCanvases, hasCanvas: !!canvas };
  })()`);
  return { ...info, ready };
}

const results = [];
const sizes = [
  { name: '1920x1080', w: 1920, h: 1080, cores: 8 },
  { name: '1366x768', w: 1366, h: 768, cores: 8 },
  { name: '834x1112', w: 834, h: 1112, cores: 8 },
  { name: '390x844', w: 390, h: 844, cores: 8 },
];
const modes = [
  { name: 'dia', minutes: 720 },
  { name: 'transicion', minutes: 1290 },
  { name: 'noche', minutes: 240 },
];
for (const s of sizes) {
  const info = await load(s.w, s.h, s.cores);
  for (const m of modes) {
    await setTime(m.minutes);
    await shot(`atmosfera-${s.name}-${m.name}`);
  }
  results.push({ size: s.name, ...info });
  console.log(s.name, JSON.stringify(info));
}

// T3 profile check (2 cores => T3 on mobile-ish? Actually tier by cores: let's also test 2 cores at 1366)
{
  const info = await load(1366, 768, 2);
  await setTime(720);
  await shot('atmosfera-1366x768-t3-dia');
  await setTime(240);
  await shot('atmosfera-1366x768-t3-noche');
  results.push({ size: '1366x768-t3', ...info });
  console.log('t3', JSON.stringify(info));
}

await writeFile(join(OUT, 'capturas-meta.json'), JSON.stringify({ app: APP, fecha: new Date().toISOString(), sizes: results, errors }, null, 2));
await writeFile(join(OUT, 'consola.json'), JSON.stringify(errors, null, 2));
console.log('errores de consola:', errors.length);
ws.close();
chrome.kill();
