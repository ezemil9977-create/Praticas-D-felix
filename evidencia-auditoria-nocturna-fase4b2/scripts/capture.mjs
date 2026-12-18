/**
 * Capturas de la auditoría nocturna 4B-2 (solo lectura del producto).
 * Uso: node capture.mjs [grupo]
 *   grupos: perfiles | responsive | ciclo | tiercheck | recursos | todo
 * El producto no se modifica: se usan los controles reales de la UI
 * (`input.slider`, `input.date`) y la emulación de hardware de CDP.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9471);
const DATE = process.env.SIM_DATE || '2026-12-13';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROFILE = join(tmpdir(), `atlas-4b2-noc-${Date.now()}`);
const group = process.argv[2] || 'todo';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--hide-scrollbars',
    '--mute-audio',
    '--use-gl=swiftshader',
    '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--window-size=1920,1080',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

async function target() {
  for (let i = 0; i < 120; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch {}
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});
let seq = 0;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(m.error.message));
    else resolve(m.result);
  }
  if (m.method === 'Runtime.exceptionThrown') {
    consoleErrors.push({ kind: 'exception', text: m.params.exceptionDetails?.text || 'exception' });
  }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
    const t = m.params.entry.text || '';
    if (!/SwiftShader|GPU stall|Automatic fallback/i.test(t)) {
      consoleErrors.push({ kind: 'log', text: t.slice(0, 300) });
    }
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval');
  return r.result?.value;
};
const shot = async (file) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(r.data, 'base64'));
};
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');

const STATE_INFO = await (async () => {
  try {
    return await evaluate(`(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return null;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        version: gl.getParameter(gl.VERSION),
      };
    })()`);
  } catch {
    return null;
  }
})();

async function load(w, h, cores, dpr = 1) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: w,
    height: h,
    deviceScaleFactor: dpr,
    mobile: w < 500,
  });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: cores });
  await send('Page.navigate', { url: `${APP}?a=${Date.now()}` });
  for (let i = 0; i < 120; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false);
    if (ok) break;
    await sleep(250);
  }
  await sleep(1200);
  return evaluate(`(() => {
    const c = document.querySelector('canvas.atlas-canvas');
    const r = c ? c.getBoundingClientRect() : null;
    const css = getComputedStyle(document.body);
    return {
      canvases: document.querySelectorAll('canvas').length,
      atlasCanvases: document.querySelectorAll('canvas.atlas-canvas').length,
      rect: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null,
      buffer: c ? { w: c.width, h: c.height } : null,
      dpr: window.devicePixelRatio,
      cores: navigator.hardwareConcurrency,
      innerWidth: window.innerWidth,
      bodyBg: css.backgroundColor,
      heap: performance.memory ? performance.memory.usedJSHeapSize : null,
    };
  })()`);
}

async function setTime(minutes) {
  await evaluate(`(() => {
    const d = document.querySelector('input.date');
    if (d) { d.value = '${DATE}'; d.dispatchEvent(new Event('change', { bubbles: true })); }
    const s = document.querySelector('input.slider');
    if (s) { s.value = '${minutes}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
    return true;
  })()`);
  await sleep(900);
}

/** FPS del compositor de la página durante `ms` (no es GPU real). */
async function fps(ms = 2500) {
  return evaluate(`new Promise((resolve) => {
    const t = []; const t0 = performance.now();
    function f(now) { t.push(now); if (now - t0 < ${ms}) requestAnimationFrame(f); else {
      const d = []; for (let i = 1; i < t.length; i++) d.push(t[i] - t[i-1]);
      d.sort((a,b) => a-b);
      const sum = d.reduce((a,b) => a+b, 0);
      resolve({ frames: t.length, meanMs: sum / d.length,
        p95Ms: d[Math.min(d.length-1, Math.floor(d.length * 0.95))],
        minMs: d[0], maxMs: d[d.length-1] });
    } }
    requestAnimationFrame(f);
  })`);
}

const meta = { app: APP, fechaCaptura: new Date().toISOString(), dateSim: DATE, gpu: STATE_INFO, casos: [] };
const minutesName = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`;
const TIERS = [
  { tier: 'T0', cores: 8 },
  { tier: 'T1', cores: 6 },
  { tier: 'T2', cores: 4 },
  { tier: 'T3', cores: 2 },
];

async function caso({ id, dir, w, h, cores, dpr = 1, minutes, label, extra = {} }) {
  const info = await load(w, h, cores, dpr);
  if (minutes !== undefined) await setTime(minutes);
  const file = join(ROOT, dir, `${id}.png`);
  await shot(file);
  const entry = {
    id,
    archivo: `${dir}/${id}.png`,
    resolucion: `${w}x${h}`,
    dpr,
    cores,
    minutosUtc: minutes ?? null,
    horaUtc: minutes !== undefined ? `${minutesName(minutes)}` : null,
    estadoSolar: label,
    ...info,
    ...extra,
  };
  meta.casos.push(entry);
  console.log(id, JSON.stringify({ canvases: entry.canvases, rect: entry.rect, buffer: entry.buffer }));
  return entry;
}

const PERF_STATES = [
  { minutes: 720, label: 'dia-pleno' },
  { minutes: 1080, label: 'terminador' },
  { minutes: 60, label: 'noche' },
];

if (group === 'perfiles' || group === 'todo') {
  for (const t of TIERS) {
    for (const s of PERF_STATES) {
      await caso({
        id: `perfil-${t.tier}-${s.label}-1920x1080`,
        dir: 'capturas/perfiles',
        w: 1920,
        h: 1080,
        cores: t.cores,
        minutes: s.minutes,
        label: s.label,
        extra: { perfil: t.tier },
      });
    }
  }
}

if (group === 'responsive' || group === 'todo') {
  const sizes = [
    { w: 1366, h: 768, name: '1366x768', cores: 8 },
    { w: 834, h: 1112, name: '834x1112', cores: 8 },
    { w: 390, h: 844, name: '390x844', cores: 8 },
  ];
  for (const s of sizes) {
    for (const st of PERF_STATES) {
      await caso({
        id: `resp-${s.name}-${st.label}`,
        dir: 'capturas/responsive',
        w: s.w,
        h: s.h,
        cores: s.cores,
        minutes: st.minutes,
        label: st.label,
      });
    }
  }
}

if (group === 'ciclo' || group === 'todo') {
  for (let m = 0; m < 1440; m += 60) {
    await caso({
      id: `ciclo-${minutesName(m)}`,
      dir: 'capturas/ciclo-solar',
      w: 1920,
      h: 1080,
      cores: 8,
      minutes: m,
      label: 'ciclo-horario',
      extra: { perfil: 'T0' },
    });
  }
}

if (group === 'detalle2') {
  // Detalle fino de 00:00 a 02:00 (el mayor salto horario medido).
  for (let m = 0; m <= 120; m += 7) {
    await caso({
      id: `detalle2-${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`,
      dir: 'capturas/detalle-solar-2',
      w: 1920, h: 1080, cores: 8, minutes: m, label: 'detalle-ciclo', extra: { perfil: 'T0' },
    });
  }
}

if (group === 'detalle' || group === 'todo') {
  // Detalle fino del tramo donde el halo cambia más rápido (22:00-23:59).
  for (let m = 1320; m <= 1439; m += 7) {
    await caso({
      id: `detalle-${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`,
      dir: 'capturas/detalle-solar',
      w: 1920,
      h: 1080,
      cores: 8,
      minutes: m,
      label: 'detalle-ciclo',
      extra: { perfil: 'T0' },
    });
  }
}

if (group === 'tiercheck' || group === 'todo') {
  for (const t of TIERS) {
    const info = await load(1920, 1080, t.cores, 2);
    const ratio = info.buffer && info.rect ? info.buffer.w / info.rect.w : null;
    meta.casos.push({
      id: `tiercheck-${t.tier}`,
      tipo: 'deteccion-perfil-dpr2',
      cores: t.cores,
      pixelRatioObservado: ratio,
      buffer: info.buffer,
      rect: info.rect,
      gpu: info.gpu,
    });
    console.log('tiercheck', t.tier, 'ratio', ratio);
  }
}

if (group === 'recursos' || group === 'todo') {
  // Montaje/desmontaje repetido de /seccion3 con navegación de ruta real.
  const ciclos = [];
  await load(1920, 1080, 8, 1);
  const base = await evaluate(`(() => ({
    canvases: document.querySelectorAll('canvas').length,
    heap: performance.memory ? performance.memory.usedJSHeapSize : null,
    contexts: performance.memory ? null : null,
  }))()`);
  for (let i = 0; i < 5; i++) {
    await send('Page.navigate', { url: `${APP.replace('/seccion3', '/seccion1')}?r=${i}` });
    await sleep(1800);
    await send('Page.navigate', { url: `${APP}?r=${i}` });
    for (let k = 0; k < 60; k++) {
      const ok = await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false);
      if (ok) break;
      await sleep(250);
    }
    await sleep(1500);
    const st = await evaluate(`(() => ({
      canvases: document.querySelectorAll('canvas').length,
      atlasCanvases: document.querySelectorAll('canvas.atlas-canvas').length,
      heap: performance.memory ? performance.memory.usedJSHeapSize : null,
      nodes: document.getElementsByTagName('*').length,
    }))()`);
    ciclos.push({ ciclo: i + 1, ...st });
    console.log('recurso ciclo', i + 1, JSON.stringify(st));
  }
  meta.casos.push({ id: 'recursos-ciclos', tipo: 'montaje-desmontaje', base, ciclos });

  // Cambio de perfil no aplica en caliente (se resuelve al montar). Resize.
  await load(1920, 1080, 8, 1);
  const resizes = [];
  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
    [900, 1200],
    [1920, 1080],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await sleep(900);
    const st = await evaluate(`(() => {
      const c = document.querySelector('canvas.atlas-canvas');
      const r = c.getBoundingClientRect();
      return { canvases: document.querySelectorAll('canvas').length,
        rect: { w: r.width, h: r.height }, buffer: { w: c.width, h: c.height },
        heap: performance.memory ? performance.memory.usedJSHeapSize : null };
    })()`);
    resizes.push({ w, h, ...st });
  }
  meta.casos.push({ id: 'recursos-resize', tipo: 'resize', resizes });

  // Visibilidad de pestaña: este Chrome no expone Emulation.setPageVisibilityOverride.
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  let visibilidad = { soportado: false };
  try {
    await send('Emulation.setPageVisibilityOverride', { hidden: true, visibilityState: 'hidden' });
    await sleep(1500);
    const hidden = await evaluate(`(() => ({ vis: document.visibilityState, canvases: document.querySelectorAll('canvas').length }))()`);
    await send('Emulation.setPageVisibilityOverride', { hidden: false, visibilityState: 'visible' });
    await sleep(1500);
    const visible = await evaluate(`(() => ({ vis: document.visibilityState, canvases: document.querySelectorAll('canvas').length }))()`);
    visibilidad = { soportado: true, hidden, visible };
  } catch (e) {
    visibilidad = { soportado: false, error: String(e.message).slice(0, 120) };
  }
  meta.casos.push({ id: 'recursos-visibilidad', ...visibilidad });

  // FPS por perfil (SwiftShader: NO es GPU real).
  for (const t of TIERS) {
    await load(1920, 1080, t.cores, 1);
    await setTime(720);
    const f = await fps(2500);
    meta.casos.push({ id: `fps-${t.tier}`, tipo: 'fps-swiftshader', perfil: t.tier, ...f });
    console.log('fps', t.tier, JSON.stringify(f));
  }
}

meta.consolaErrores = consoleErrors;
await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', `capturas-${group}.json`), JSON.stringify(meta, null, 2));
console.log('errores de consola:', consoleErrors.length);
ws.close();
chrome.kill();
