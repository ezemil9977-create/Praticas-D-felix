/**
 * Sonda de DPR: comprueba el techo de `devicePixelRatio` por perfil y mide
 * FPS con rAF durante 3 s a DPR 1 y DPR 2 (emulado con CDP) en T0 y T3.
 * No sustituye a una matriz de rendimiento completa: mide el efecto del techo.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:54895/seccion3';
const PORT = 9897;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-dpr-' + Date.now())}`, '--window-size=1920,1080',
  '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 200; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch { /* esperando */ }
    await sleep(250);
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

async function medirFps(ms = 3000) {
  return evaluate(`new Promise((resolve) => {
    const t = [];
    let last = performance.now();
    const fin = last + ${ms};
    function paso(now) {
      t.push(now - last);
      last = now;
      if (now < fin) requestAnimationFrame(paso);
      else {
        const valid = t.slice(1).sort((a, b) => a - b);
        const media = valid.reduce((s, v) => s + v, 0) / valid.length;
        resolve({ fps: +(1000 / media).toFixed(1), p95: +valid[Math.floor(valid.length * 0.95)].toFixed(2), muestras: valid.length });
      }
    }
    requestAnimationFrame(paso);
  })`);
}

const casos = [];
for (const dpr of [1, 2]) {
  for (const perf of [
    { w: 1920, h: 1080, mobile: false, esperado: 'T0' },
    { w: 390, h: 844, mobile: true, esperado: 'T3' },
  ]) {
    await send('Emulation.setDeviceMetricsOverride', { width: perf.w, height: perf.h, deviceScaleFactor: dpr, mobile: perf.mobile });
    await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
    await send('Page.navigate', { url: `${APP}?dpr=${dpr}-${perf.w}-${Date.now()}` });
    for (let i = 0; i < 120; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
    await sleep(2500);
    const base = await evaluate(`(() => {
      const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
      const e = c.bridge.engine; const cv = e.renderer.domElement;
      return { tier: e.tier, cap: e.quality.pixelRatioCap, pr: e.renderer.getPixelRatio(), dpr: window.devicePixelRatio,
        css: { w: cv.clientWidth, h: cv.clientHeight }, buffer: { w: cv.width, h: cv.height } };
    })()`);
    // Arrastre suave continuo para que el bucle no se duerma.
    await evaluate(`(() => { const cv = document.querySelector('canvas.atlas-canvas');
      const opts = { pointerId: 1, clientX: 600, clientY: 400, bubbles: true, cancelable: true };
      cv.dispatchEvent(new PointerEvent('pointerdown', opts));
      let x = 600; window.__drag = setInterval(() => { x += 12; cv.dispatchEvent(new PointerEvent('pointermove', { ...opts, clientX: x % 1000, clientY: 400 + (x % 60) })); }, 16);
      return true; })()`);
    const fps = await medirFps(3000);
    await evaluate(`(() => { clearInterval(window.__drag); const cv = document.querySelector('canvas.atlas-canvas');
      cv.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 600, clientY: 400, bubbles: true })); return true; })()`);
    const fila = { dprPedido: dpr, resolucion: `${perf.w}x${perf.h}`, ...base, mpx: +((base.buffer.w * base.buffer.h) / 1e6).toFixed(2), ...fps };
    casos.push(fila);
    console.log(`DPR ${dpr} ${perf.w}x${perf.h} tier ${base.tier} cap ${base.cap} pr ${base.pr} buffer ${base.buffer.w}x${base.buffer.h} (${fila.mpx} Mpx) fps ${fps.fps} p95 ${fps.p95}ms`);
  }
}
await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(join(OUT, 'datos', 'dpr.json'), JSON.stringify({ fecha: new Date().toISOString(), casos }, null, 2));
ws.close(); chrome.kill();
