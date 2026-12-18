/**
 * Diagnóstico del doble clic (solo lectura): comprueba si el motor registra los
 * dos pointerup y por qué puede no entrar al nivel PAÍS con eventos sintéticos.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = 'http://127.0.0.1:4311/seccion3';
const PORT = 9501;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--mute-audio', '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-dbl-' + Date.now())}`, '--window-size=1920,1080', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 150; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch {}
    await sleep(200);
  }
  throw new Error('sin CDP');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval'); return r.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
const W = Number(process.env.WIDTH || 1920);
const H = Number(process.env.HEIGHT || 1080);
const CORES = Number(process.env.CORES || 8);
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: CORES });
await send('Page.navigate', { url: `${APP}?d=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);

// Contador de eventos en el canvas (no modifica el producto: solo escucha)
await evaluate(`(() => {
  const c = document.querySelector('canvas.atlas-canvas');
  window.__ev = { down: 0, up: 0, dbl: 0 };
  c.addEventListener('pointerdown', () => window.__ev.down++);
  c.addEventListener('pointerup', () => window.__ev.up++);
  c.addEventListener('dblclick', () => window.__ev.dbl++);
  return true;
})()`);

const proj = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const cam = c.bridge.engine.camera;
  const lat = -10 * Math.PI / 180, lng = -55 * Math.PI / 180;
  const p = cam.position.clone();
  p.set(Math.cos(lat) * Math.sin(lng), Math.sin(lat), Math.cos(lat) * Math.cos(lng));
  p.project(cam);
  const r = c.bridge.engine.renderer.domElement.getBoundingClientRect();
  return { x: (p.x + 1) / 2 * r.width + r.left, y: (1 - p.y) / 2 * r.height + r.top };
})()`);

for (let i = 0; i < 2; i++) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: proj.x, y: proj.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: proj.x, y: proj.y, button: 'left', clickCount: i + 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: proj.x, y: proj.y, button: 'left', clickCount: i + 1 });
  await sleep(180);
}

const st = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const e = c.bridge.engine;
  return {
    eventos: window.__ev,
    navLastDblClickMs: e.navLastDblClickMs,
    navLastDblCountry: e.navLastDblCountry,
    navAnimating: e.navAnimating,
    navLevel: e.navLevel,
    navCountry: e.navCountry,
    pick: c.bridge.pickDiagnostic(),
    ultimoPickMs: e.lastPickMs || null,
  };
})()`);
if (process.env.ESC === '1') {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(2000);
  const tras = await evaluate(`(() => { const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine; return { navLevel: e.navLevel, navCountry: e.navCountry, navAnimating: e.navAnimating }; })()`);
  console.log('tras ESC:', JSON.stringify(tras));
}
console.log(JSON.stringify({ W, H, CORES, tier: await evaluate(`window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine.tier`), ...st }, null, 2));
ws.close(); chrome.kill();
