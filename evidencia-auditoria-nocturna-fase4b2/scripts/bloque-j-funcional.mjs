/**
 * Bloque J (cierre) + comprobación del aumento de distancia en portrait.
 * Se ejecuta con GPU real (D3D11) y en el perfil T3 (2 núcleos), donde la
 * ronda anterior sí reprodujo el doble clic.
 *
 * Pruebas: doble clic → PAÍS, ventanas de vídeo, selección de destino,
 * portal inmersivo (openImmersive), ESC → MUNDO, cámara canónica.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9741);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROFILE = join(tmpdir(), `atlas-j-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--window-size=1920,1080',
  '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });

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
  if (m.method === 'Runtime.exceptionThrown') errores.push((m.params.exceptionDetails?.text || 'exception').slice(0, 200));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const comp = `window.ng.getComponent(document.querySelector('app-atlas-globe'))`;

const estado = () => evaluate(`(() => {
  const c = ${comp};
  const e = c.bridge.engine;
  const cam = e.camera;
  return {
    tier: e.tier,
    nav: c.bridge.navDiagnostics(),
    video: c.bridge.videoDiagnostics(),
    marcador: c.bridge.destinationDiagnostics(),
    camara: { yaw: +c.controlsSnapshot ? 0 : 0, distancia: +e.controls.getDistance().toFixed(3) },
    faseInmersiva: c.immersivePhase ? c.immersivePhase() : null,
    abierto: c.immersiveOpen ? c.immersiveOpen() : null,
    canvas: document.querySelectorAll('canvas').length,
    etiquetas: c.bridge.labelDiagnostics(),
  };
})()`);

const proyectar = (lat, lng) => evaluate(`(() => {
  const e = ${comp}.bridge.engine;
  const cam = e.camera;
  const la = ${lat} * Math.PI / 180, lo = ${lng} * Math.PI / 180;
  const p = cam.position.clone();
  p.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
  p.project(cam);
  const r = e.renderer.domElement.getBoundingClientRect();
  return { x: (p.x + 1) / 2 * r.width + r.left, y: (1 - p.y) / 2 * r.height + r.top };
})()`);

const click = async (x, y, veces = 1, espera = 700) => {
  for (let i = 0; i < veces; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: i + 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: i + 1 });
    if (i + 1 < veces) await sleep(180);
  }
  await sleep(espera);
};
const shot = async (n) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await mkdir(join(ROOT, 'capturas', 'regresion-gpu'), { recursive: true });
  await writeFile(join(ROOT, 'capturas', 'regresion-gpu', `${n}.png`), Buffer.from(r.data, 'base64'));
};

const out = { fecha: new Date().toISOString(), gpu: 'AMD Radeon 780M · ANGLE D3D11', pruebas: {} };

// ---------- 1. Distancia en portrait al montar (posible aumento obsoleto) ----------
await send('Emulation.setDeviceMetricsOverride', { width: 834, height: 1112, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Page.navigate', { url: `${APP}?j1=${Date.now()}` });
const lecturas = [];
for (const espera of [500, 1200, 2000, 3500, 5000]) {
  await sleep(espera === 500 ? 500 : espera - 500);
  const l = await evaluate(`(() => {
    const e = ${comp}.bridge.engine;
    const r = e.renderer.domElement.getBoundingClientRect();
    return { t: Math.round(performance.now()), distancia: +e.controls.getDistance().toFixed(3),
      boost: +e.controls.getDistanceBoost().toFixed(3), aspect: +e.camera.aspect.toFixed(4),
      rect: { w: Math.round(r.width), h: Math.round(r.height) } };
  })()`).catch(() => null);
  if (l) lecturas.push(l);
}
out.pruebas.portraitAlMontar = lecturas;
console.log('portrait:', JSON.stringify(lecturas));

// ---------- 2. Doble clic en T3 con GPU real ----------
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 2 });
await send('Page.navigate', { url: `${APP}?j2=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);
const t0 = await estado();
console.log('inicial T3', JSON.stringify({ tier: t0.tier, nav: t0.nav }));

const brasil = await proyectar(-10, -55);
await click(brasil.x, brasil.y, 2, 1200);
const trasDoble = await estado();
out.pruebas.dobleClic = { punto: brasil, trasDoble };
await shot('j-doble-clic-pais');
console.log('doble clic', JSON.stringify({ nav: trasDoble.nav, video: trasDoble.video, fase: trasDoble.faseInmersiva }));

// ---------- 3. Ventanas de vídeo y selección de destino ----------
const destinos = await evaluate(`(() => {
  const e = ${comp}.bridge.engine;
  const paises = e.navCountry ? [e.navCountry.nameEs] : [];
  return { pais: paises[0] || null };
})()`);
const seleccion = await evaluate(`(() => {
  const c = ${comp};
  // API pública del puente usada por la interfaz (no modifica nada).
  const ids = c.bridge && c.bridge.focusDestination ? true : false;
  return { apiDisponible: ids };
})()`);
const primerDestino = await evaluate(`(() => {
  const c = ${comp};
  const lista = c.destinos ? c.destinos() : (c.destinosVisibles ? c.destinosVisibles() : null);
  if (Array.isArray(lista) && lista.length) return { id: lista[0].id, nombre: lista[0].nombre || lista[0].nameEs };
  return null;
})()`).catch(() => null);

let trasSeleccion = null;
let trasPortal = null;
let trasCerrar = null;
if (primerDestino && primerDestino.id != null) {
  await evaluate(`(() => { ${comp}.bridge.selectDestination(${primerDestino.id}); return true; })()`);
  await sleep(1500);
  trasSeleccion = await estado();
  await shot('j-destino-seleccionado');
  // Portal inmersivo: método público del componente, el mismo que usa el botón "Ver vídeo".
  try {
    await evaluate(`(() => { ${comp}.openImmersive(${primerDestino.id}, true); return true; })()`);
    await sleep(3500);
    trasPortal = await estado();
    await shot('j-portal-inmersivo');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(2500);
    trasCerrar = await estado();
    await shot('j-tras-cerrar-portal');
  } catch (e) {
    out.pruebas.errorPortal = String(e.message).slice(0, 200);
  }
}
out.pruebas.seleccion = { pais: destinos.pais, primerDestino, api: seleccion, trasSeleccion, trasPortal, trasCerrar };
console.log('seleccion', JSON.stringify({ destino: primerDestino, marcador: trasSeleccion && trasSeleccion.marcador }));
console.log('portal', JSON.stringify({ fase: trasPortal && trasPortal.faseInmersiva, abierto: trasPortal && trasPortal.abierto, canvas: trasPortal && trasPortal.canvas }));
console.log('tras cerrar', JSON.stringify({ fase: trasCerrar && trasCerrar.faseInmersiva, nav: trasCerrar && trasCerrar.nav, dist: trasCerrar && trasCerrar.camara }));

// ---------- 4. ESC → MUNDO y cámara canónica ----------
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(2500);
const final = await evaluate(`(() => {
  const c = ${comp};
  const e = c.bridge.engine;
  const v = e.controls.getViewDirection();
  return {
    nav: c.bridge.navDiagnostics(),
    distancia: +e.controls.getDistance().toFixed(3),
    direccion: { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) },
    marcador: c.bridge.destinationDiagnostics(),
    video: c.bridge.videoDiagnostics(),
    canvas: document.querySelectorAll('canvas').length,
  };
})()`);
out.pruebas.final = final;
await shot('j-final-mundo');
console.log('final', JSON.stringify(final));

out.erroresConsola = errores;
await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'regresion-gpu.json'), JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
