/**
 * Sonda de etiquetas de país: comprueba si los nombres llegan a aparecer en
 * móvil (390×844, perfil T3) y en escritorio, con espera larga para descartar
 * un problema de carga de datos.
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:54895/seccion3';
const PORT = 9895;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-lbl-' + Date.now())}`, '--window-size=390,844',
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
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const estados = [];
for (const r of [{ w: 390, h: 844, mobile: true }, { w: 1920, h: 1080, mobile: false }]) {
  await send('Emulation.setDeviceMetricsOverride', { width: r.w, height: r.h, deviceScaleFactor: 1, mobile: r.mobile });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
  await send('Page.navigate', { url: `${APP}?lbl=${r.w}-${Date.now()}` });
  for (let i = 0; i < 120; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`)) break; await sleep(250); }
  await sleep(7000);
  const m = await evaluate(`(() => {
    const host = document.querySelector('app-atlas-globe');
    const c = host && window.ng.getComponent(host);
    const e = c && c.bridge.engine;
    return {
      tier: e && e.tier,
      quality: e && e.quality && e.quality.id,
      labelsTrue: e && e.quality && e.quality.labels,
      maxLabels: e && e.quality && e.quality.maxLabels,
      maxCountryLabels: e && e.quality && e.quality.maxCountryLabels,
      countries: !!(e && e.countries && e.countries.features && e.countries.features.length),
      countryCount: e && e.countries && e.countries.features ? e.countries.features.length : 0,
      domLabels: document.querySelectorAll('.atlas-label').length,
      visibleLabels: [...document.querySelectorAll('.atlas-label')].filter(el => el.style.display !== 'none').length,
      diag: c ? c.bridge.labelDiagnostics() : null,
      navLevel: e && e.navLevel,
      canvas: e && { w: e.renderer.domElement.clientWidth, h: e.renderer.domElement.clientHeight },
      obstaculos: (() => {
        const stage = e && e.container;
        if (!stage) return null;
        const host = stage.closest('app-atlas-globe');
        const base = stage.getBoundingClientRect();
        const out = {};
        for (const sel of ['.navcrumb', '.controldeck', '.atlas-rail']) {
          const el = host && host.querySelector(sel);
          if (!el) { out[sel] = null; continue; }
          const r = el.getBoundingClientRect();
          out[sel] = { visible: el.offsetParent !== null, x0: Math.round(r.left - base.left), y0: Math.round(r.top - base.top), w: Math.round(r.width), h: Math.round(r.height) };
        }
        return out;
      })(),
    };
  })()`);
  estados.push({ resolucion: `${r.w}x${r.h}`, ...m });
  console.log(`${r.w}x${r.h}`, JSON.stringify(m));
}
console.log(JSON.stringify(estados, null, 2));
ws.close(); chrome.kill();
