/**
 * Bloque J — regresión funcional con la atmósfera activa (solo lectura).
 * Usa eventos reales de ratón (CDP) sobre el canvas y lee el estado del motor
 * por `bridge.navDiagnostics()` / `bridge.pickDiagnostic()`.
 * Verifica: selección de país, doble clic → PAÍS, ESC → MUNDO, y que el estado
 * solar (día/noche) no cambia el resultado de la selección.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9497);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROFILE = join(tmpdir(), `atlas-func-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--mute-audio', '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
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
  if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails?.text || 'exception');
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const proyectar = (lat, lng) => evaluate(`(() => {
  const host = document.querySelector('app-atlas-globe');
  const comp = window.ng && window.ng.getComponent(host);
  const engine = comp && comp.bridge && comp.bridge.engine;
  if (!engine) return null;
  const cam = engine.camera;
  const lat = ${lat} * Math.PI / 180, lng = ${lng} * Math.PI / 180;
  const p = cam.position.clone();
  p.set(Math.cos(lat) * Math.sin(lng), Math.sin(lat), Math.cos(lat) * Math.cos(lng));
  p.project(cam);
  const r = engine.renderer.domElement.getBoundingClientRect();
  return { x: (p.x + 1) / 2 * r.width + r.left, y: (1 - p.y) / 2 * r.height + r.top };
})()`);

const estado = () => evaluate(`(() => {
  const host = document.querySelector('app-atlas-globe');
  const comp = window.ng.getComponent(host);
  const b = comp.bridge;
  const nav = b.navDiagnostics();
  const pick = b.pickDiagnostic();
  const marcador = b.destinationDiagnostics();
  const etiquetas = b.labelDiagnostics();
  return { nav, pick, marcador, etiquetas,
    textoSeleccion: (document.querySelector('.navcrumb')?.textContent || '').trim().slice(0, 80),
    canvas: document.querySelectorAll('canvas.atlas-canvas').length,
    totalCanvas: document.querySelectorAll('canvas').length };
})()`);

const click = async (x, y, doble = false) => {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  if (doble) {
    // Dos pointerup suaves y cercanos (<450 ms, <48 px) = doble clic del motor.
    await sleep(150);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 2 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 2 });
  }
  await sleep(700);
};

const setTime = async (m) => {
  await evaluate(`(() => {
    const d = document.querySelector('input.date');
    if (d) { d.value = '2026-12-13'; d.dispatchEvent(new Event('change', { bubbles: true })); }
    const s = document.querySelector('input.slider');
    if (s) { s.value = '${m}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
    return true;
  })()`);
  await sleep(900);
};
const shot = async (n) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await mkdir(join(ROOT, 'capturas', 'regresion'), { recursive: true });
  await writeFile(join(ROOT, 'capturas', 'regresion', `${n}.png`), Buffer.from(r.data, 'base64'));
};

const out = { fecha: new Date().toISOString(), app: APP, pruebas: [] };
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Page.navigate', { url: `${APP}?f=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);

const objetivos = [
  { nombre: 'Brasil', lat: -10, lng: -55 },
  { nombre: 'Egipto', lat: 27, lng: 30 },
  { nombre: 'India', lat: 22, lng: 79 },
];

for (const min of [720, 60]) {
  await setTime(min);
  for (const o of objetivos) {
    const p = await proyectar(o.lat, o.lng);
    if (!p || p.x < 0 || p.y < 0 || p.x > 1920 || p.y > 1080) { out.pruebas.push({ hora: min, objetivo: o.nombre, error: 'fuera de pantalla', p }); continue; }
    await click(p.x, p.y, false);
    const st = await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); return c.selectedPais ? c.selectedPais() : (c.seleccion ? c.seleccion() : null); })()`).catch(() => null);
    const e = await estado();
    out.pruebas.push({ hora: min, objetivo: o.nombre, punto: p, pick: e.pick, nav: e.nav, texto: e.textoSeleccion, estadoUi: st });
    console.log(min, o.nombre, JSON.stringify({ pick: e.pick, texto: e.textoSeleccion }));
  }
}

// Doble clic → nivel PAÍS, luego ESC → MUNDO
await setTime(720);
const brazil = await proyectar(-10, -55);
await click(brazil.x, brazil.y, true);
const trasDoble = await estado();
await shot('tras-doble-clic-brasil');
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(1800);
const trasEsc = await estado();
await shot('tras-esc-mundo');
out.dobleClic = { trasDoble, trasEsc };
console.log('doble clic', JSON.stringify(trasDoble.nav), '-> ESC', JSON.stringify(trasEsc.nav));

// Marcadores y ventanas tras volver al mundo
out.limpieza = await estado();
out.erroresConsola = errores;
await writeFile(join(ROOT, 'datos', 'regresion-funcional.json'), JSON.stringify(out, null, 2));
console.log('errores:', errores.length);
ws.close(); chrome.kill();
