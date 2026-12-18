/**
 * Capturas visuales reales y comprobaciones de layout del rediseño de Atlas.
 * Tamaños pedidos: 1920x1080, 1366x768, 1024x768, 900x1200, 390x844, 360x800.
 * Zoom 200 %: escritorio 960x540 (dpr 2) y móvil 195x422 (dpr 2).
 * Uso: APP_URL=http://localhost:PUERTO/seccion3 CDP_PORT=9891 node capturas-rediseno.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://localhost:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9891);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(join(OUT, 'capturas'), { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-cap-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 200; i++) {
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
let seq = 0; const pending = new Map(); const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.text || '').slice(0, 200));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 200));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, 'capturas', name), Buffer.from(r.data, 'base64'));
};

const medir = () => evaluate(`(() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rect = (sel) => { const el = document.querySelector(sel); if (!el || !vis(el)) return null; const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const solapa = (a, b) => a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
  const topbar = rect('.atlas-topbar'), deck = rect('.controldeck'), head = rect('.atlas-headstack'), rail = rect('.atlas-toolbar');
  const docW = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const botones = [...document.querySelectorAll('button, [role="switch"], input')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; });
  const pequenos = botones.filter((b) => b.h < 40 || b.w < 40);
  const fueraH = [...document.querySelectorAll('body *')].filter((el) => {
    if (!vis(el) || el.closest('.stage') || el.classList.contains('stage') || el.closest('.sr-only') || el.closest('svg') || el.classList.contains('skip-link') || el.classList.contains('sc')) return false;
    const r = el.getBoundingClientRect();
    return r.right > vw + 1.5 || r.left < -1.5;
  }).map((el) => ({ c: String(el.className).slice(0, 40), t: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24) })).slice(0, 8);
  return {
    viewport: { w: vw, h: vh }, scrollW: docW, scrollH: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    topbar, rail, deck, head,
    solape: { deckHead: solapa(deck, head), deckRail: solapa(deck, rail), headRail: solapa(head, rail), deckTopbar: solapa(deck, topbar), headTopbar: solapa(head, topbar) },
    botonesVisibles: botones.length, botonesPequenos: pequenos,
    fueraHorizontal: fueraH,
    texto: { brand: document.querySelector('.brand-title')?.textContent || '', sub: document.querySelector('.brand-sub')?.textContent || '', tabs: [...document.querySelectorAll('.atlas-toolbar .rail-name')].filter(vis).map((e) => e.textContent.trim()), switch: document.querySelectorAll('[role=switch]').length },
    panelAbierto: !!deck, panelTab: document.querySelector('.deck-title')?.textContent.trim() || null,
  };
})()`);

const sizes = [
  { name: '1920x1080', w: 1920, h: 1080, dpr: 1, mobile: false },
  { name: '1366x768', w: 1366, h: 768, dpr: 1, mobile: false },
  { name: '1024x768', w: 1024, h: 768, dpr: 1, mobile: false },
  { name: '900x1200', w: 900, h: 1200, dpr: 1, mobile: false },
  { name: '390x844', w: 390, h: 844, dpr: 1, mobile: true },
  { name: '360x800', w: 360, h: 800, dpr: 1, mobile: false },
];
const zoomCases = [
  { name: 'zoom200-escritorio-960x540', w: 960, h: 540, dpr: 2, mobile: false },
  { name: 'zoom200-movil-195x422', w: 195, h: 422, dpr: 2, mobile: true },
];

const out = { fecha: new Date().toISOString(), app: APP, capturas: [], medidas: {}, errores: [] };

const cargar = async (w, h, dpr, mobile) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await send('Page.navigate', { url: `${APP}?cap=${Date.now()}` });
  for (let i = 0; i < 120; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage--ready') || !!document.querySelector('.fallback2d')`).catch(() => false);
    if (ok) break;
    await sleep(250);
  }
  await sleep(2200);
};

for (const s of sizes) {
  await cargar(s.w, s.h, s.dpr, s.mobile);
  const estabaPlegado = await evaluate(`!document.querySelector('.controldeck')`);
  if (estabaPlegado) {
    await evaluate(`document.querySelector('.atlas-toolbar .decktab')?.click(); true`);
    await sleep(450);
  }
  await shot(`${s.name}-tiempo.png`);
  out.capturas.push(`${s.name}-tiempo.png`);
  out.medidas[s.name] = { ...(await medir()), via: estabaPlegado ? 'abierto-por-click' : 'abierto-al-cargar' };
  if (!s.mobile && s.w >= 1024) {
    await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[1]?.click()`);
    await sleep(350);
    await shot(`${s.name}-lugares.png`);
    await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[2]?.click()`);
    await sleep(350);
    await shot(`${s.name}-mapa.png`);
    await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[3]?.click()`);
    await sleep(350);
    await shot(`${s.name}-capas.png`);
    out.capturas.push(`${s.name}-lugares.png`, `${s.name}-mapa.png`, `${s.name}-capas.png`);
  }
}

for (const z of zoomCases) {
  await cargar(z.w, z.h, z.dpr, z.mobile);
  if (await evaluate(`!document.querySelector('.controldeck')`)) {
    await evaluate(`document.querySelector('.atlas-toolbar .decktab')?.click()`);
    await sleep(450);
  }
  await shot(`${z.name}.png`);
  out.capturas.push(`${z.name}.png`);
  out.medidas[z.name] = await medir();
}

await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${APP}?cap=final` });
await sleep(1500);
out.errores = errores;
await writeFile(join(OUT, 'datos', 'capturas-rediseno.json'), JSON.stringify(out, null, 2));
console.log('CAPTURAS OK', out.capturas.length, 'errores consola:', errores.length);
chrome.kill();
process.exit(0);
