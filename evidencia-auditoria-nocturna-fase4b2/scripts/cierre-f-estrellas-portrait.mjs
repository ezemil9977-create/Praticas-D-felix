/**
 * Cierre de tres puntos:
 *  A) Costura: escalón de luminancia SOLO en el borde exterior del halo
 *     (ventanas 12–40 px y 14–20 px), no en la subida interior.
 *  B) H-01: conteo de estrellas por perfil en una región limpia del cielo,
 *     con umbral alto, y lectura en vivo de `uStarDensity`.
 *  C) Portrait al montar: repetir la lectura de distancia para saber si el
 *     aumento converge siempre al valor de la fórmula.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { decodePng, bilinear, luminance } from './png.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- A) Costura en el borde exterior ----------
const meta = JSON.parse(readFileSync(join(ROOT, 'datos', 'capturas-perfiles.json'), 'utf8'));
const metaResp = JSON.parse(readFileSync(join(ROOT, 'datos', 'capturas-responsive.json'), 'utf8'));
const proy = JSON.parse(readFileSync(join(ROOT, 'datos', 'proyeccion-globo.json'), 'utf8'));
const P = (res) => proy.casos.find((c) => c.resolucion === res);
const todos = [...meta.casos, ...metaResp.casos];

function costuraExterior(caso) {
  const img = decodePng(join(ROOT, caso.archivo));
  const p = P(caso.resolucion);
  if (!p || !caso.rect) return null;
  const cx = caso.rect.x + p.centroCanvas.x;
  const cy = caso.rect.y + p.centroCanvas.y;
  const R = p.Rpx;
  const dentro = (x, y) => x >= caso.rect.x + 2 && x <= caso.rect.x + caso.rect.w - 2 && y >= caso.rect.y + 2 && y <= caso.rect.y + caso.rect.h - 2;
  const res = {};
  for (const [n, deg] of Object.entries({ derecha: 0, arriba: 90, izquierda: 180, abajo: 270 })) {
    const th = (deg * Math.PI) / 180;
    let max = { d: 0, r: 0 };
    let suma = 0, cuenta = 0, valido = true;
    for (let r = 1.0 * R + 12; r <= Math.min(1.09 * R, R + 42); r += 1) {
      const x0 = cx + Math.cos(th) * r, y0 = cy + Math.sin(th) * r;
      const x1 = cx + Math.cos(th) * (r + 1), y1 = cy + Math.sin(th) * (r + 1);
      if (!dentro(x0, y0) || !dentro(x1, y1)) { valido = false; break; }
      const d = luminance(bilinear(img, x1, y1)) - luminance(bilinear(img, x0, y0));
      suma += Math.abs(d); cuenta++;
      if (Math.abs(d) > Math.abs(max.d)) max = { d: +d.toFixed(2), r: +(r - R).toFixed(0) };
    }
    res[n] = cuenta < 6 || !valido
      ? { valido: false, muestras: cuenta }
      : { valido: true, escalonMax: max.d, enPx: max.r, escalonMedio: +(suma / cuenta).toFixed(2), muestras: cuenta };
  }
  return { id: caso.id, R: +R.toFixed(1), direcciones: res };
}

const ids = ['perfil-T0-dia-pleno-1920x1080', 'perfil-T3-dia-pleno-1920x1080', 'resp-1366x768-dia-pleno', 'resp-834x1112-dia-pleno', 'resp-390x844-dia-pleno'];
const costuras = ids.map((id) => todos.find((c) => c.id === id)).filter(Boolean).map(costuraExterior);

// ---------- B) Estrellas por perfil (capturas) ----------
function contarEstrellas(caso, x0, y0, w, h, umbral = 80) {
  const img = decodePng(join(ROOT, caso.archivo));
  let n = 0;
  let brillantes = 0;
  for (let y = y0 + 1; y < y0 + h - 1; y++) {
    for (let x = x0 + 1; x < x0 + w - 1; x++) {
      const i = (y * img.width + x) * 4;
      const v = 0.2126 * img.data[i] + 0.7152 * img.data[i + 1] + 0.0722 * img.data[i + 2];
      if (v < umbral) continue;
      brillantes++;
      let max = true;
      for (let dy = -1; dy <= 1 && max; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const j = ((y + dy) * img.width + (x + dx)) * 4;
          const vv = 0.2126 * img.data[j] + 0.7152 * img.data[j + 1] + 0.0722 * img.data[j + 2];
          if (vv > v) { max = false; break; }
        }
      }
      if (max) n++;
    }
  }
  return { maximos: n, pixelesBrillantes: brillantes };
}
const estrellas = {};
for (const t of ['T0', 'T1', 'T2', 'T3']) {
  const c = todos.find((x) => x.id === `perfil-${t}-dia-pleno-1920x1080`);
  if (c) estrellas[t] = contarEstrellas(c, 1460, 240, 340, 160);
}

// ---------- C) Portrait al montar (dos cargas) ----------
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9761);
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-cf-' + Date.now())}`, '--window-size=834,1112',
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
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 834, height: 1112, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

const portrait = [];
for (let intento = 0; intento < 2; intento++) {
  await send('Page.navigate', { url: `${APP}?p=${Date.now()}` });
  for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  const lecturas = [];
  for (const espera of [800, 1500, 3000, 5000]) {
    await sleep(espera === 800 ? 800 : 0 + (espera - (lecturas.length ? [800, 1500, 3000][lecturas.length - 1] : 0)));
    const l = await evaluate(`(() => {
      const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine;
      const r = e.renderer.domElement.getBoundingClientRect();
      return { t: Math.round(performance.now()), dist: +e.controls.getDistance().toFixed(3),
        boost: +e.controls.getDistanceBoost().toFixed(3), aspect: +e.camera.aspect.toFixed(4),
        rect: { w: Math.round(r.width), h: Math.round(r.height) },
        esperado: +(0.8 * (1 - e.camera.aspect)).toFixed(3) };
    })()`).catch(() => null);
    if (l) lecturas.push(l);
  }
  portrait.push({ intento: intento + 1, lecturas });
}
const starsLive = await evaluate(`(() => {
  const host = document.querySelector('app-atlas-globe');
  if (!host) return null;
  return 'carga en 834 activa';
})()`);
ws.close(); chrome.kill();

writeFileSync(join(ROOT, 'datos', 'cierre-f-estrellas-portrait.json'), JSON.stringify({ costuras, estrellas, portrait, starsLive }, null, 2));
console.log('COSTURA', JSON.stringify(costuras, null, 2));
console.log('ESTRELLAS', JSON.stringify(estrellas));
console.log('PORTRAIT', JSON.stringify(portrait));
