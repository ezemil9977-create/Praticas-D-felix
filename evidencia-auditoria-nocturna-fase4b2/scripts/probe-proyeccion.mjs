/**
 * Proyección real del globo con la cámara del motor (solo lectura).
 * Devuelve el centro y el radio aparente en píxeles de pantalla y de canvas.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9491);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROFILE = join(tmpdir(), `atlas-proj-${Date.now()}`);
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

const res = [];
for (const [w, h, cores] of [[1920, 1080, 8], [1366, 768, 8], [834, 1112, 8], [390, 844, 8]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: cores });
  await send('Page.navigate', { url: `${APP}?proj=${Date.now()}` });
  for (let i = 0; i < 120; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(1500);
  const r = await evaluate(`(() => {
    const host = document.querySelector('app-atlas-globe');
    const comp = window.ng && window.ng.getComponent(host);
    const engine = comp && comp.bridge && comp.bridge.engine;
    if (!engine) return { error: 'sin motor' };
    const cam = engine.camera, canvas = engine.renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    const V = engine.controls.getViewDirection();
    // Base ortonormal de la cámara
    const up = { x: 0, y: 1, z: 0 };
    const right = { x: V.z, y: 0, z: -V.x };
    const rl = Math.hypot(right.x, right.z); right.x /= rl; right.z /= rl;
    const camUp = {
      x: right.y * V.z - right.z * V.y,
      y: right.z * V.x - right.x * V.z,
      z: right.x * V.y - right.y * V.x,
    };
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    // Punto del limbo: en el plano de la cámara, perpendicular a la vista.
    const D = Math.hypot(cx, cy, cz);
    const t = Math.sqrt(1 - 1 / (D * D)); // cos del semiángulo del limbo
    const proj = (p) => {
      const v = cam.position.clone(); // no usado
      const pt = cam.position.constructor ? new cam.position.constructor(p.x, p.y, p.z) : null;
      pt.project(cam);
      return { x: (pt.x + 1) / 2 * rect.width + rect.left, y: (1 - pt.y) / 2 * rect.height + rect.top };
    };
    const O = { x: 0, y: 0, z: 0 };
    const pO = proj(O);
    // Limbo derecho: centro + 1 * right, retrocediendo t*D hacia la cámara, y
    // el radio aparente se calcula analíticamente con el FOV.
    const fpx = (cam.getFilmHeight ? rect.height : rect.height) / (2 * Math.tan((cam.fov * Math.PI) / 180 / 2));
    const Rpx = fpx * Math.tan(Math.asin(1 / D));
    return {
      canvasRect: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
      buffer: { w: canvas.width, h: canvas.height },
      centroProyectado: pO,
      distancia: D, fov: cam.fov, fpx, Rpx,
      centroCanvas: { x: pO.x - rect.left, y: pO.y - rect.top },
      tier: engine.tier,
    };
  })()`);
  res.push({ resolucion: `${w}x${h}`, ...r });
  console.log(w + 'x' + h, JSON.stringify(r));
}
await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'proyeccion-globo.json'), JSON.stringify({ fecha: new Date().toISOString(), casos: res }, null, 2));
ws.close(); chrome.kill();
