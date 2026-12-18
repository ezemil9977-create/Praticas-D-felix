/**
 * Ronda 3 — sonda de H-20: qué geometría aparece con el primer resize a
 * vertical. Compara nombre/uuid de geometría de todos los objetos de la escena
 * antes y después del cambio de tamaño. Solo lectura.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9892);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars',
  '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-g20p-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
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
let seq = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Page.navigate', { url: `${APP}?p=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);

const inventario = () => evaluate(`(() => {
  const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine;
  const lista = [];
  e.sceneRoot.scene.traverse((o) => lista.push({
    tipo: o.type, nombre: o.name || null,
    geometria: o.geometry ? (o.geometry.uuid + '/' + o.geometry.type + '/' + (o.geometry.parameters ? JSON.stringify(o.geometry.parameters) : '')) : null,
    visible: o.visible,
  }));
  const geoUnicas = [...new Set(lista.filter((x) => x.geometria).map((x) => x.geometria))];
  return { objetos: lista.length, geometriasUnicas: geoUnicas, lista, info: e.renderer.info.memory };
})()`);

const antes = await inventario();
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(1200);
const despues = await inventario();
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await sleep(1200);
const vuelta = await inventario();

const nuevas = despues.geometriasUnicas.filter((g) => !antes.geometriasUnicas.includes(g));
const out = {
  fecha: new Date().toISOString(),
  antes: { objetos: antes.objetos, info: antes.info, geometrias: antes.geometriasUnicas.length },
  despues: { objetos: despues.objetos, info: despues.info, geometrias: despues.geometriasUnicas.length },
  vuelta: { objetos: vuelta.objetos, info: vuelta.info, geometrias: vuelta.geometriasUnicas.length },
  geometriasNuevas: nuevas,
  objetosNuevos: despues.lista.filter((x) => !antes.lista.some((y) => y.nombre === x.nombre && y.tipo === x.tipo && y.geometria === x.geometria)),
};
await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'h20-probe.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ antes: out.antes, despues: out.despues, vuelta: out.vuelta, nuevas }, null, 2));
console.log('objetos nuevos:', JSON.stringify(out.objetosNuevos, null, 2));
ws.close(); chrome.kill();
