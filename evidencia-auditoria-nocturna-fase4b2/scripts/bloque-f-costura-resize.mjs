/**
 * Bloque F (cierre) — costura del halo contra el cielo y comportamiento del
 * resize en vivo.
 *
 * A) Costura: en cada captura se busca el escalón máximo de luminancia entre
 *    píxeles contiguos al cruzar el borde exterior del halo (1,00R–1,20R), en
 *    las cuatro direcciones cardinales. Un borde duro daría un escalón grande.
 * B) Resize en vivo: sin recargar, se cambia el tamaño de 1920 a 390 y vuelta,
 *    midiendo centro y radio aparentes con la cámara real del motor.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { decodePng, bilinear, luminance } from './png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- A) Costura sobre capturas existentes ----------
const meta = JSON.parse(readFileSync(join(ROOT, 'datos', 'capturas-perfiles.json'), 'utf8'));
const metaResp = JSON.parse(readFileSync(join(ROOT, 'datos', 'capturas-responsive.json'), 'utf8'));
const proy = JSON.parse(readFileSync(join(ROOT, 'datos', 'proyeccion-globo.json'), 'utf8'));
const P = (res) => proy.casos.find((c) => c.resolucion === res);
const todos = [...meta.casos, ...metaResp.casos];

function costura(caso) {
  const img = decodePng(join(ROOT, caso.archivo));
  const p = P(caso.resolucion);
  if (!p || !caso.rect) return null;
  const cx = caso.rect.x + p.centroCanvas.x;
  const cy = caso.rect.y + p.centroCanvas.y;
  const R = p.Rpx;
  const dentro = (x, y) => x >= caso.rect.x + 2 && x <= caso.rect.x + caso.rect.w - 2 && y >= caso.rect.y + 2 && y <= caso.rect.y + caso.rect.h - 2;
  const dirs = { derecha: 0, arriba: 90, izquierda: 180, abajo: 270 };
  const res = {};
  for (const [n, deg] of Object.entries(dirs)) {
    const th = (deg * Math.PI) / 180;
    const pasos = [];
    let fuera = false;
    for (let r = 1.0 * R; r <= 1.2 * R; r += 1) {
      const x0 = cx + Math.cos(th) * r;
      const y0 = cy + Math.sin(th) * r;
      const x1 = cx + Math.cos(th) * (r + 1);
      const y1 = cy + Math.sin(th) * (r + 1);
      if (!dentro(x0, y0) || !dentro(x1, y1)) { fuera = true; break; }
      const L0 = luminance(bilinear(img, x0, y0));
      const L1 = luminance(bilinear(img, x1, y1));
      pasos.push({ r: r - R, d: +(L1 - L0).toFixed(2) });
    }
    if (fuera && pasos.length < 5) { res[n] = null; continue; }
    let max = { d: 0, r: 0 };
    for (const s of pasos) if (Math.abs(s.d) > Math.abs(max.d)) max = s;
    const medios = pasos.map((s) => Math.abs(s.d));
    res[n] = {
      escalonMax: max.d,
      enPxTrasLimbo: +max.r.toFixed(0),
      escalonMedio: +(medios.reduce((a, b) => a + b, 0) / medios.length).toFixed(2),
      muestras: pasos.length,
      trunco: fuera,
    };
  }
  return { id: caso.id, resolucion: caso.resolucion, perfil: caso.perfil ?? null, R: +p.Rpx.toFixed(1), direcciones: res };
}

const capturasCostura = [
  ...['T0', 'T3'].map((t) => todos.find((c) => c.id === `perfil-${t}-dia-pleno-1920x1080`)),
  todos.find((c) => c.id === 'resp-1366x768-dia-pleno'),
  todos.find((c) => c.id === 'resp-834x1112-dia-pleno'),
  todos.find((c) => c.id === 'resp-390x844-dia-pleno'),
].filter(Boolean);
const costuras = capturasCostura.map(costura).filter(Boolean);

// ---------- B) Resize en vivo ----------
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9731);
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-f-' + Date.now())}`, '--window-size=1920,1080',
  '--no-first-run', 'about:blank'], { stdio: 'ignore' });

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

const medir = () => evaluate(`(() => {
  const host = document.querySelector('app-atlas-globe');
  const comp = window.ng.getComponent(host);
  const e = comp.bridge.engine;
  const cam = e.camera, canvas = e.renderer.domElement, rect = canvas.getBoundingClientRect();
  const p = cam.position.clone(); p.set(0, 0, 0); p.project(cam);
  const f = rect.height / (2 * Math.tan((cam.fov * Math.PI) / 180 / 2));
  const d = e.controls.getDistance();
  return {
    tier: e.tier,
    rect: { w: Math.round(rect.width), h: Math.round(rect.height) },
    buffer: { w: canvas.width, h: canvas.height },
    centro: { x: +((p.x + 1) / 2 * rect.width + rect.left).toFixed(2), y: +((1 - p.y) / 2 * rect.height + rect.top).toFixed(2) },
    distancia: +d.toFixed(3),
    boost: e.controls.getDistanceBoost ? +e.controls.getDistanceBoost().toFixed(3) : null,
    R: +(f * Math.tan(Math.asin(1 / d))).toFixed(2),
    aspect: +cam.aspect.toFixed(4),
  };
})()`);

const resize = [];
const pasosResize = [[1920, 1080], [1366, 768], [900, 1200], [390, 844], [1920, 1080], [390, 844], [1920, 1080]];
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Page.navigate', { url: `${APP}?f=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);
for (const [w, h] of pasosResize) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await sleep(1400);
  const m = await medir();
  const rel = m.centro.x - m.rect.w / 2;
  resize.push({ solicitado: `${w}x${h}`, ...m, desvioCentroXPx: +rel.toFixed(2), desvioCentroY_px: +(m.centro.y - (m.rect.h / 2 + (m.centro.y - m.centro.y))).toFixed(2) });
  console.log('resize', w + 'x' + h, JSON.stringify({ rect: m.rect, centro: m.centro, R: m.R, dist: m.distancia, boost: m.boost, tier: m.tier }));
}
ws.close(); chrome.kill();

mkdirSync(join(ROOT, 'datos'), { recursive: true });
writeFileSync(join(ROOT, 'datos', 'costura-resize.json'), JSON.stringify({ costuras, resize }, null, 2));
console.log(JSON.stringify(costuras, null, 2));
