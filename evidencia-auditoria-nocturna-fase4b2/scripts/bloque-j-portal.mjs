/**
 * Bloque J — portal inmersivo, selección de destino y vídeo preview (T3, GPU real).
 * Usa solo la API pública del componente y del puente (los mismos métodos que
 * invocan los botones de la interfaz). No modifica nada.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9751);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-jp-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 150; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch {}
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push((m.params.exceptionDetails?.text || 'exception').slice(0, 160));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');
const C = `window.ng.getComponent(document.querySelector('app-atlas-globe'))`;

await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 2 });
await send('Page.navigate', { url: `${APP}?jp=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);

const snap = () => evaluate(`(() => {
  const c = ${C};
  const e = c.bridge.engine;
  return {
    tier: e.tier,
    nav: c.bridge.navDiagnostics(),
    video: c.bridge.videoDiagnostics(),
    marc: c.bridge.destinationDiagnostics(),
    fase: c.immersivePhase(), abierto: c.immersiveOpen(),
    canvas: document.querySelectorAll('canvas').length,
    canvasVis: [...document.querySelectorAll('canvas')].map((x) => x.style.visibility || 'visible'),
    overlays: document.querySelectorAll('.immersive').length,
    dist: +e.controls.getDistance().toFixed(3),
  };
})()`);

const shot = async (n) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await mkdir(join(ROOT, 'capturas', 'regresion-gpu'), { recursive: true });
  await writeFile(join(ROOT, 'capturas', 'regresion-gpu', `${n}.png`), Buffer.from(r.data, 'base64'));
};

const out = { fecha: new Date().toISOString(), pruebas: {} };

// Entrar a Brasil (doble clic con eventos reales)
const p = await evaluate(`(() => {
  const e = ${C}.bridge.engine; const cam = e.camera;
  const la = -10 * Math.PI/180, lo = -55 * Math.PI/180;
  const v = cam.position.clone(); v.set(Math.cos(la)*Math.sin(lo), Math.sin(la), Math.cos(la)*Math.cos(lo)); v.project(cam);
  const r = e.renderer.domElement.getBoundingClientRect();
  return { x: (v.x + 1)/2*r.width + r.left, y: (1 - v.y)/2*r.height + r.top };
})()`);
for (let i = 0; i < 2; i++) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: i + 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: i + 1 });
  await sleep(200);
}
await sleep(2200);
out.pruebas.trasDobleClic = await snap();
console.log('tras doble clic', JSON.stringify(out.pruebas.trasDobleClic));

const destinos = await evaluate(`(() => {
  const c = ${C};
  const lista = c.destinosDelPais ? c.destinosDelPais() : [];
  return lista.map((d) => ({ id: d.id, nombre: d.nombre || d.nameEs || d.pais }));
})()`);
out.pruebas.destinosDelPais = destinos;

let trasSeleccion = null;
if (destinos.length) {
  await evaluate(`(() => { ${C}.bridge.selectDestination(${destinos[0].id}); return true; })()`);
  await sleep(1800);
  trasSeleccion = await snap();
  await shot('j-destino-seleccionado');
}
out.pruebas.trasSeleccion = trasSeleccion;

let trasPortal = null;
if (destinos.length) {
  await evaluate(`(() => { ${C}.openImmersive(${destinos[0].id}, true); return true; })()`);
  await sleep(5000);
  trasPortal = await snap();
  await shot('j-portal-abierto');
}
out.pruebas.trasPortal = trasPortal;

// Cerrar con ESC
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(3500);
out.pruebas.trasCerrarPortal = await snap();
await shot('j-portal-cerrado');

// Volver al mundo
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(3000);
out.pruebas.finalMundo = await evaluate(`(() => {
  const c = ${C}; const e = c.bridge.engine; const v = e.controls.getViewDirection();
  return { nav: c.bridge.navDiagnostics(), dist: +e.controls.getDistance().toFixed(3),
    dir: { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) },
    marc: c.bridge.destinationDiagnostics(), video: c.bridge.videoDiagnostics(),
    canvas: document.querySelectorAll('canvas').length, fase: c.immersivePhase() };
})()`);
await shot('j-final-mundo');
out.erroresConsola = errores;
console.log('portal', JSON.stringify(out.pruebas.trasPortal));
console.log('cerrado', JSON.stringify(out.pruebas.trasCerrarPortal));
console.log('final', JSON.stringify(out.pruebas.finalMundo));
await writeFile(join(ROOT, 'datos', 'regresion-portal.json'), JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
