/**
 * Ronda 3 — regresión funcional y arquitectónica (solo lectura).
 * Usa solo la API pública del componente y del puente (los mismos métodos que
 * invocan los botones). Comprueba:
 *   1. un renderer, un canvas, una instancia del componente
 *   2. seleccionar destino NO inicia la reproducción
 *   3. ESC cierra primero el portal y un segundo ESC vuelve al mundo
 *   4. volver al mundo deja 0 marcadores de destino
 *   5. previews ≤ 2 y el portal inmersivo libera sus decodificadores
 *   6. salir a /seccion1 y volver no acumula canvas ni motores
 *   7. cámara canónica al volver (d = 2,600; yaw 0,35; pitch 0,12)
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9901);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-r3j-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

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
let seq = 0; const pending = new Map(); const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.text || 'exception').slice(0, 160));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errores.push(String(m.params.entry.text || '').slice(0, 160));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
const C = `window.ng.getComponent(document.querySelector('app-atlas-globe'))`;

const cargar = async (url) => {
  await send('Page.navigate', { url });
  for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(1500);
};

await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await cargar(`${APP}?r3j=${Date.now()}`);

const snap = () => evaluate(`(() => {
  const c = ${C};
  const e = c.bridge.engine;
  const vids = [...document.querySelectorAll('video')];
  return {
    tier: e.tier,
    nav: c.bridge.navDiagnostics(),
    video: c.bridge.videoDiagnostics(),
    marc: c.bridge.destinationDiagnostics(),
    fase: c.immersivePhase(), abierto: c.immersiveOpen(),
    canvas: document.querySelectorAll('canvas').length,
    atlasCanvas: document.querySelectorAll('canvas.atlas-canvas').length,
    componentes: document.querySelectorAll('app-atlas-globe').length,
    overlays: document.querySelectorAll('.immersive').length,
    videos: vids.length,
    videosReproduciendo: vids.filter((v) => !v.paused && !v.ended).length,
    distancia: +e.controls.getDistance().toFixed(3),
    geo: e.renderer.info.memory.geometries,
    tex: e.renderer.info.memory.textures,
    canvasBuffer: { w: e.renderer.domElement.width, h: e.renderer.domElement.height },
  };
})()`);

const out = { fecha: new Date().toISOString(), app: APP, pruebas: {}, errores };
out.pruebas.inicial = await snap();
console.log('inicial', JSON.stringify(out.pruebas.inicial));

// 1) Doble clic real en Brasil
const p = await evaluate(`(() => {
  const e = ${C}.bridge.engine; const cam = e.camera;
  const la = -10 * Math.PI / 180, lo = -55 * Math.PI / 180;
  const v = new cam.position.constructor(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
  v.project(cam);
  const r = e.renderer.domElement.getBoundingClientRect();
  return { x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top };
})()`);
for (let i = 0; i < 2; i++) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: i + 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: i + 1 });
  await sleep(200);
}
await sleep(2400);
out.pruebas.trasDobleClic = await snap();
console.log('tras doble clic', JSON.stringify(out.pruebas.trasDobleClic.nav), 'canvas', out.pruebas.trasDobleClic.canvas);

const destinos = await evaluate(`(() => { const c = ${C}; return (c.destinosDelPais ? c.destinosDelPais() : []).map((d) => d.id); })()`);
out.pruebas.destinosDelPais = destinos;

// 2) Seleccionar destino: no debe iniciar la reproducción
if (destinos.length) {
  await evaluate(`(() => { ${C}.bridge.selectDestination(${destinos[0]}); return true; })()`);
  await sleep(2000);
  out.pruebas.trasSeleccion = await snap();
  out.pruebas.autoplayTrasSeleccion = out.pruebas.trasSeleccion.videosReproduciendo > 0;
  console.log('tras selección', JSON.stringify({ video: out.pruebas.trasSeleccion.video, rep: out.pruebas.trasSeleccion.videosReproduciendo, marc: out.pruebas.trasSeleccion.marc }));
}

// 3) Portal inmersivo y ESC por etapas
if (destinos.length) {
  await evaluate(`(() => { ${C}.openImmersive(${destinos[0]}, true); return true; })()`);
  await sleep(5000);
  out.pruebas.trasPortal = await snap();
  console.log('portal abierto', JSON.stringify({ fase: out.pruebas.trasPortal.fase, canvas: out.pruebas.trasPortal.canvas, abierto: out.pruebas.trasPortal.abierto, vids: out.pruebas.trasPortal.videosReproduciendo }));
}
const esc = async () => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(3500);
};
await esc();
out.pruebas.trasPrimerEsc = await snap();
await esc();
out.pruebas.trasSegundoEsc = await snap();
console.log('tras 1 ESC', JSON.stringify({ fase: out.pruebas.trasPrimerEsc.fase, nav: out.pruebas.trasPrimerEsc.nav.level, marc: out.pruebas.trasPrimerEsc.marc }));
console.log('tras 2 ESC', JSON.stringify({ fase: out.pruebas.trasSegundoEsc.fase, nav: out.pruebas.trasSegundoEsc.nav.level, marc: out.pruebas.trasSegundoEsc.marc, dist: out.pruebas.trasSegundoEsc.distancia }));

// 4) Cámara canónica y marcadores
out.pruebas.camaraCanonica = await evaluate(`(() => {
  const e = ${C}.bridge.engine; const v = e.controls.getViewDirection();
  return { distancia: +e.controls.getDistance().toFixed(3), dir: { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) },
    marcadoresDom: document.querySelectorAll('.atlas-destination-marker').length };
})()`);
console.log('cámara canónica', JSON.stringify(out.pruebas.camaraCanonica));

// 5) Salir y volver: sin acumulación
await send('Page.navigate', { url: 'http://127.0.0.1:4311/seccion1?r3=1' });
await sleep(2500);
out.pruebas.fueraDeSeccion3 = await evaluate(`(() => ({ canvas: document.querySelectorAll('canvas').length, componentes: document.querySelectorAll('app-atlas-globe').length }))()`);
await cargar(`${APP}?r3v=${Date.now()}`);
out.pruebas.alVolver = await snap();
console.log('salir', JSON.stringify(out.pruebas.fueraDeSeccion3), 'volver', JSON.stringify({ canvas: out.pruebas.alVolver.canvas, comp: out.pruebas.alVolver.componentes, geo: out.pruebas.alVolver.geo }));

// 6) Dos ciclos de portal y vuelta para detectar acumulación de canvas
for (let k = 0; k < 2; k++) {
  await evaluate(`(() => { ${C}.bridge.selectDestination(${destinos[0] ?? 4}); return true; })()`);
  await sleep(1200);
  await evaluate(`(() => { ${C}.openImmersive(${destinos[0] ?? 4}, true); return true; })()`);
  await sleep(3500);
  await esc();
  await esc();
  await sleep(800);
}
out.pruebas.trasCiclosPortal = await snap();
console.log('tras 2 ciclos de portal', JSON.stringify({ canvas: out.pruebas.trasCiclosPortal.canvas, comp: out.pruebas.trasCiclosPortal.componentes, geo: out.pruebas.trasCiclosPortal.geo, fase: out.pruebas.trasCiclosPortal.fase }));

await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'regresion-ronda3.json'), JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
