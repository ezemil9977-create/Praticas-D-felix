/**
 * Ronda 3 — responsive y capturas cromáticas (solo lectura).
 * 1) Cinco resoluciones: métricas de layout (desbordes, recortes, paneles,
 *    etiquetas) y captura completa.
 * 2) Capturas 1920×1080 para perfiles radiales: T0 día, T0 noche, T3 día.
 * Uso: node ronda3-responsive-cromatica.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9881);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars',
  '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-resp-' + Date.now())}`,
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
let seq = 0; const pending = new Map(); const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.text || 'exception').slice(0, 160));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const setTime = async (m) => {
  await evaluate(`(() => {
    const d = document.querySelector('input.date');
    if (d) { d.value = '2026-12-13'; d.dispatchEvent(new Event('change', { bubbles: true })); }
    const s = document.querySelector('input.slider');
    if (s) { s.value = '${m}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
  })()`);
  await sleep(700);
};

async function cargar(w, h, cores, dpr = 1) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: w < 500 });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: cores });
  await send('Page.navigate', { url: `${APP}?r=${w}x${h}&t=${Date.now()}` });
  for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(1800);
}

const METRICAS = `(() => {
  const rect = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
  const c = document.querySelector('canvas.atlas-canvas');
  const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine;
  const cam = e.camera;
  const v = cam.position.length();
  const vh = c ? c.clientHeight : 1;
  const fovTan = Math.tan((cam.fov * Math.PI / 180) / 2);
  const Rp = (1 / Math.sqrt(v * v - 1)) / fovTan * (vh / 2);
  const cr = c.getBoundingClientRect();
  const etiquetas = [...document.querySelectorAll('.atlas-label')];
  const visibles = etiquetas.filter((el) => el.style.display !== 'none' && el.offsetParent !== null && el.getBoundingClientRect().width > 0);
  const marcadores = document.querySelectorAll('.atlas-destination-marker').length;
  const paneles = [...document.querySelectorAll('.atlas-ui > *, .atlas-rail')].map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, cls: el.className, rect: { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) } }; });
  const doc = document.documentElement;
  return {
    resolucionCss: { w: innerWidth, h: innerHeight }, dpr: devicePixelRatio,
    canvas: { rect: { x: +cr.x.toFixed(1), y: +cr.y.toFixed(1), w: +cr.width.toFixed(1), h: +cr.height.toFixed(1) }, buffer: { w: c.width, h: c.height }, ratio: +(c.width / cr.width).toFixed(3) },
    camara: { distancia: +v.toFixed(3), fov: cam.fov, aspecto: +cam.aspect.toFixed(4) },
    globo: { Rpx: +Rp.toFixed(2),
      desbordeVerticalPx: +(Rp - vh / 2).toFixed(2),
      desbordeHorizontalPx: +(Rp - cr.width / 2).toFixed(2),
      desbordeSuperior: +(cr.y + vh / 2 - Rp).toFixed(2),
      desbordeInferior: +(cr.y + vh / 2 + Rp - innerHeight).toFixed(2),
      diametroSobreAlto: +((2 * Rp) / vh).toFixed(4) },
    desbordeDocumento: { scrollW: doc.scrollWidth, scrollH: doc.scrollHeight, overflowX: doc.scrollWidth > innerWidth + 1, overflowY: doc.scrollHeight > innerHeight + 1 },
    etiquetas: { total: etiquetas.length, visibles: visibles.length, muestra: visibles.slice(0, 6).map((el) => el.textContent.trim().slice(0, 26)) },
    marcadoresDestino: marcadores,
    paneles,
    tier: e.tier, bufferPixelRatio: e.renderer.getPixelRatio(),
    fondoDocumento: getComputedStyle(document.body).backgroundColor,
    nodos: document.getElementsByTagName('*').length,
  };
})()`;

const RESP = [
  { w: 1920, h: 1080, nombre: '1920x1080', cores: 8 },
  { w: 1366, h: 768, nombre: '1366x768', cores: 8 },
  { w: 834, h: 1112, nombre: '834x1112', cores: 8 },
  { w: 900, h: 1200, nombre: '900x1200', cores: 8 },
  { w: 390, h: 844, nombre: '390x844', cores: 8 },
];

const out = { fecha: new Date().toISOString(), app: APP, metrica: 'geometría de cámara + layout DOM', responsives: [], cromaticas: [] };

for (const r of RESP) {
  await cargar(r.w, r.h, r.cores, 1);
  await setTime(720);
  const m = await evaluate(METRICAS);
  const file = join(ROOT, 'capturas', `resp-${r.nombre}.png`);
  await mkdir(join(ROOT, 'capturas'), { recursive: true });
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(file, Buffer.from(shot.data, 'base64'));
  out.responsives.push({ nombre: r.nombre, archivo: `capturas/resp-${r.nombre}.png`, ...m });
  console.log(r.nombre, JSON.stringify({ globo: m.globo, canvas: m.canvas.rect, etiquetas: m.etiquetas.visibles, overflow: m.desbordeDocumento }));
}

for (const c of [
  { id: 'T0-dia', cores: 8, minutos: 720 },
  { id: 'T0-noche', cores: 8, minutos: 60 },
  { id: 'T3-dia', cores: 2, minutos: 720 },
]) {
  await cargar(1920, 1080, c.cores, 1);
  await setTime(c.minutos);
  const m = await evaluate(METRICAS);
  const file = join(ROOT, 'capturas', `cromatica-${c.id}.png`);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(file, Buffer.from(shot.data, 'base64'));
  out.cromaticas.push({ id: c.id, archivo: `capturas/cromatica-${c.id}.png`, minutos: c.minutos, ...m });
  console.log(c.id, 'R', m.globo.Rpx, 'canvas', m.canvas.rect, 'pr', m.bufferPixelRatio);
}

out.erroresConsola = errores;
await writeFile(join(ROOT, 'datos', 'responsive-cromatica.json'), JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
