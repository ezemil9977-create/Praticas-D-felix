/**
 * Ronda 3 — matriz DPR en GPU real (AMD Radeon 780M vía ANGLE/D3D11).
 * DPR 1.0 a 3.0 en T0 (1920×1080 CSS), 3 repeticiones por punto, arrastre real
 * con eventos de ratón. Muestras comparativas T1–T3 a DPR 2.
 * No se cambia el DPR del producto: se emula en CDP y se lee el DPR efectivo.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9871);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DPSS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3];
const REPS = 3;

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--enable-gpu-rasterization', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--hide-scrollbars',
  '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-dpr-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 200; i++) {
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

const gpu = await evaluate(`(() => {
  const c = document.createElement('canvas'); const gl = c.getContext('webgl2');
  const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
  return gl ? { vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : '', renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '', version: gl.getParameter(gl.VERSION) } : null;
})()`);

const setTime = async (m) => {
  await evaluate(`(() => {
    const d = document.querySelector('input.date');
    if (d) { d.value = '2026-12-13'; d.dispatchEvent(new Event('change', { bubbles: true })); }
    const s = document.querySelector('input.slider');
    if (s) { s.value = '${m}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
  })()`);
  await sleep(500);
};

async function medir(ms = 3000) {
  const rect = await evaluate(`(() => { const r = document.querySelector('canvas.atlas-canvas').getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2, w: r.width, h: r.height }; })()`);
  const radio = Math.min(rect.w, rect.h) * 0.18;
  const antes = await evaluate(`(() => { const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine; const r = e.renderer; return { frame: r.info.render.frame, calls: r.info.render.calls, tris: r.info.render.triangles, geo: r.info.memory.geometries, tex: r.info.memory.textures, pr: r.getPixelRatio(), buf: { w: r.domElement.width, h: r.domElement.height }, css: { w: r.domElement.clientWidth, h: r.domElement.clientHeight }, dpr: window.devicePixelRatio, heap: performance.memory ? +(performance.memory.usedJSHeapSize/1048576).toFixed(1) : null }; })()`);
  await evaluate(`(() => { window.__d = { f0: window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine.renderer.info.render.frame, t0: performance.now(), d: [], last: 0 };
    const tk = (now) => { if (window.__d.last) window.__d.d.push(now - window.__d.last); window.__d.last = now; if (now - window.__d.t0 < ${ms}) requestAnimationFrame(tk); };
    requestAnimationFrame(tk); })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
  const t0 = Date.now(); let k = 0;
  while (Date.now() - t0 < ms) {
    const a = (k / 40) * Math.PI * 2;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x + Math.cos(a) * radio, y: rect.y + Math.sin(a) * radio, button: 'left', buttons: 1 });
    k++; await sleep(16);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
  const m = await evaluate(`(() => { const f = window.__d; const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine;
    const d = f.d.slice().sort((a,b) => a-b); const sum = d.reduce((a,b)=>a+b,0);
    return { muestras: d.length, medioMs: +(sum/d.length).toFixed(2), p50Ms: +d[Math.floor(d.length*0.5)].toFixed(2), p95Ms: +d[Math.min(d.length-1, Math.floor(d.length*0.95))].toFixed(2), minMs: +d[0].toFixed(2), maxMs: +d[d.length-1].toFixed(2), pases: e.renderer.info.render.frame - f.f0, heap: performance.memory ? +(performance.memory.usedJSHeapSize/1048576).toFixed(1) : null }; })()`);
  return {
    fps: +(1000 / m.medioMs).toFixed(1), fpsMin: +(1000 / m.maxMs).toFixed(1),
    frameMedioMs: m.medioMs, p50Ms: m.p50Ms, p95Ms: m.p95Ms, frameMinMs: m.minMs, frameMaxMs: m.maxMs,
    pasesPorFrame: +(m.pases / Math.max(1, m.muestras)).toFixed(2), muestraFrame: m.muestras, heapMB: m.heap,
    antes,
  };
}

const out = { fecha: new Date().toISOString(), app: APP, gpu, metodo: 'DPR emulado en CDP, arrastre real 3 s, 3 repeticiones', dpr: [], comparativa: [] };

for (const dpr of DPSS) {
  const punto = { dprSolicitado: dpr, reps: [] };
  for (let rep = 0; rep < REPS; rep++) {
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: dpr, mobile: false });
    await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
    await send('Page.navigate', { url: `${APP}?dpr=${dpr}&r=${rep}&t=${Date.now()}` });
    for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
    await sleep(1800);
    await setTime(720);
    const r = await medir(3000);
    punto.reps.push(r);
    console.log(`DPR ${dpr} rep ${rep + 1}: ${r.fps} fps · ${r.frameMedioMs} ms · p95 ${r.p95Ms} · buffer ${r.antes.buf.w}x${r.antes.buf.h} · pr ${r.antes.pr} · pases/frame ${r.pasesPorFrame}`);
  }
  const fps = punto.reps.map((r) => r.fps);
  punto.resumen = {
    fpsMedio: +(fps.reduce((a, b) => a + b, 0) / fps.length).toFixed(1),
    fpsMinimo: Math.min(...fps), fpsMaximo: Math.max(...fps),
    dprEfectivo: punto.reps[0].antes.pr,
    buffer: punto.reps[0].antes.buf,
    css: punto.reps[0].antes.css,
    megapixeles: +((punto.reps[0].antes.buf.w * punto.reps[0].antes.buf.h) / 1e6).toFixed(2),
    pasesPorFrame: punto.reps[0].pasesPorFrame,
    memoriaGrafica: { geometrias: punto.reps[0].antes.geo, texturas: punto.reps[0].antes.tex },
  };
  out.dpr.push(punto);
}

for (const t of [{ tier: 'T1', cores: 6 }, { tier: 'T2', cores: 4 }, { tier: 'T3', cores: 2 }]) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 2, mobile: false });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: t.cores });
  await send('Page.navigate', { url: `${APP}?t=${t.tier}&x=${Date.now()}` });
  for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(1800);
  await setTime(720);
  const r = await medir(3000);
  out.comparativa.push({ perfil: t.tier, cores: t.cores, dprSolicitado: 2, ...r });
  console.log(`${t.tier} DPR 2: ${r.fps} fps · pr ${r.antes.pr} · buffer ${r.antes.buf.w}x${r.antes.buf.h}`);
}

out.erroresConsola = errores;
await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'matriz-dpr.json'), JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
