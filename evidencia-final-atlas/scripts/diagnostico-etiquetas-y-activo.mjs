/**
 * Diagnóstico puntual:
 *  A) Etiquetas DOM: ¿crecen sin límite al entrar y salir de países?
 *  B) Suspensión del motor (setActive, lo que usa VisibilityService):
 *     ¿se detiene el render y se reanuda sin duplicar bucles?
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const ORIGIN = (process.env.APP_URL || 'http://localhost:56115').replace(/\/seccion3\/?$/, '');
const PORT = Number(process.env.CDP_PORT || 9894);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-diag-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 160; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch { /* espera */ }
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
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${ORIGIN}/seccion3?diag=${Date.now()}` });
for (let i = 0; i < 160; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(3000);

const etiquetas = () => evaluate(`(() => {
  const all = [...document.querySelectorAll('.atlas-label')];
  const ocultas = all.filter((e) => e.style.display === 'none');
  const pref = {};
  for (const e of ocultas) { const id = e.dataset.labelId || ''; const k = id.replace(/[-_]?\\d+.*$/, '') || '(sin prefijo)'; pref[k] = (pref[k] || 0) + 1; }
  return { total: all.length, visibles: all.length - ocultas.length, ocultas: ocultas.length, prefijosOcultas: pref, ejemplo: all.slice(0, 8).map((e) => e.dataset.labelId) };
})()`);

const out = { fecha: new Date().toISOString(), etiquetas: [], activo: {} };
out.etiquetas.push({ fase: 'inicial', ...(await etiquetas()) });
for (let i = 1; i <= 6; i++) {
  await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.bridge.enterCountry('Australia'); return true; })()`);
  await sleep(1300);
  const pais = await etiquetas();
  await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.goToWorld(); return true; })()`);
  await sleep(1300);
  const mundo = await etiquetas();
  out.etiquetas.push({ vuelta: i, pais: pais.total, mundo: mundo.total, visiblesMundo: mundo.visibles, ocultasMundo: mundo.ocultas });
  if (i === 1 || i === 6) out.etiquetas.push({ vuelta: i, detalleMundo: mundo });
  console.log(`ETIQUETAS ${i}: país ${pais.total} → mundo ${mundo.total} (visibles ${mundo.visibles}, ocultas ${mundo.ocultas})`);
}

// B) Suspensión real del render con el mismo método que usa VisibilityService.
const frame = () => evaluate(`window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine.renderer.info.render.frame`);
const f0 = await frame();
await sleep(1000);
const f1 = await frame();
await evaluate(`window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.setActive(false)`);
await sleep(300);
const g0 = await frame();
await sleep(1200);
const g1 = await frame();
await evaluate(`window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.setActive(true)`);
await sleep(300);
const h0 = await frame();
await sleep(1200);
const h1 = await frame();
out.activo = { activoAntes: f1 - f0, inactivo: g1 - g0, reactivado: h1 - h0, canvas: await evaluate(`document.querySelectorAll('canvas.atlas-canvas').length`) };
console.log(`ACTIVO: frames/1s activo ${f1 - f0} · inactivo ${g1 - g0} · reactivado ${h1 - h0}`);

await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(join(OUT, 'datos', 'diagnostico-etiquetas-activo.json'), JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
