/**
 * Hoja inferior en tablet vertical y móvil: reencuadre del planeta.
 *
 * Mide, con Chrome real (ANGLE/D3D11):
 *  - Disco antes de abrir la hoja (centro y radio proyectados con la ventana
 *    de proyección real de la cámara).
 *  - Al abrir: solape disco ∩ hoja (muestreo), si el disco queda entero encima,
 *    y si el movimiento es suave (muestras cada 60 ms).
 *  - Al plegar: restauración exacta (mismo centro, radio y distancia).
 *  - Pestaña Lugares, cambio de orientación ida y vuelta, arrastre.
 *  - Móvil 390×844.
 *
 * Uso: CDP_PORT=9884 APP_URL=http://localhost:56115/seccion3 node hoja-inferior.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://localhost:56115/seccion3';
const PORT = Number(process.env.CDP_PORT || 9884);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-hoja-' + Date.now())}`,
  '--window-size=1200,1400', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 160; i++) {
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
  if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.text || '').slice(0, 160));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 160));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, 'capturas', name), Buffer.from(r.data, 'base64'));
  return `capturas/${name}`;
};
const esperarListo = async () => {
  for (let i = 0; i < 160; i++) {
    if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) return true;
    await sleep(250);
  }
  return false;
};

/** Disco proyectado con la ventana real de la cámara (setViewOffset). */
const medir = () => evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const e = c.bridge.engine;
  if (!e || !e.camera) return { motor: false };
  const cv = e.renderer.domElement;
  const rect = cv.getBoundingClientRect();
  const W = cv.clientWidth, H = cv.clientHeight;
  const v = e.camera.view && e.camera.view.enabled ? e.camera.view : null;
  const fullH = v ? v.fullHeight : H;
  const d = e.camera.position.length();
  const fov = e.camera.fov;
  const R = (fullH / 2) * Math.tan(Math.asin(1 / d)) / Math.tan((fov * Math.PI) / 360);
  const centroY = rect.top + (v ? (v.offsetY + H / 2) - fullH / 2 + 0 : H / 2) * 1;
  // El centro óptico de la ventana virtual está en (fullH/2); la ventana
  // empieza en offsetY. En coordenadas del canvas: fullH/2 - offsetY.
  const cy = rect.top + fullH / 2 - (v ? v.offsetY : 0);
  const cx = rect.left + W / 2;
  const deckEl = document.querySelector('.controldeck');
  const dr = deckEl ? deckEl.getBoundingClientRect() : null;
  const deck = dr ? { top: +dr.top.toFixed(1), bottom: +dr.bottom.toFixed(1), height: +dr.height.toFixed(1), left: +dr.left.toFixed(1), right: +dr.right.toFixed(1) } : null;
  // Solape por muestreo sobre el disco.
  let dentro = 0, tapados = 0;
  const N = 44;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = cx - R + (2 * R * (i + 0.5)) / N, y = cy - R + (2 * R * (j + 0.5)) / N;
    if ((x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
    dentro++;
    if (deck && x >= deck.left && x <= deck.right && y >= deck.top && y <= deck.bottom) tapados++;
  }
  const canvasBottom = rect.bottom;
  return {
    motor: true, tier: e.tier, d: +d.toFixed(4), R: +R.toFixed(2), centro: { x: +cx.toFixed(1), y: +cy.toFixed(1) },
    disco: { top: +(cy - R).toFixed(1), bottom: +(cy + R).toFixed(1), left: +(cx - R).toFixed(1), right: +(cx + R).toFixed(1) },
    canvas: { top: +rect.top.toFixed(1), bottom: +canvasBottom.toFixed(1), w: W, h: H },
    deck, frame: c.bridge.frameDiagnostics(), inset: c.bridge.frameDiagnostics() ? c.bridge.frameDiagnostics().bottomInset : null,
    dentroHoja: +(tapados / Math.max(1, dentro)).toFixed(3),
    etiquetas: document.querySelectorAll('.atlas-label').length,
    debajoDeHoja: deck ? [...document.querySelectorAll('.atlas-label')].filter((el) => { const b = el.getBoundingClientRect(); return b.bottom > deck.top && b.top < deck.bottom && b.right > deck.left && b.left < deck.right; }).length : 0,
  };
})()`);

const out = { fecha: new Date().toISOString(), tablet: {}, movil: {}, errores: [] };
await mkdir(join(OUT, 'capturas'), { recursive: true });
await mkdir(join(OUT, 'datos'), { recursive: true });

// ── Tablet vertical 900×1200 ──────────────────────────────────────────────
await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1200, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${APP}?hoja=${Date.now()}` });
await esperarListo();
await sleep(3000);
out.tablet.cerrada = await medir();
out.tablet.capturaCerrada = await shot('hoja-tablet-cerrada.png');

// Abrir y muestrear la transición cada 60 ms.
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[0].click()`);
const serie = [];
for (let i = 0; i < 14; i++) {
  await sleep(60);
  const m = await medir();
  serie.push({ ms: (i + 1) * 60, y: m.centro.y, R: m.R, d: m.d, inset: m.inset });
}
out.tablet.transicion = serie;
await sleep(900);
out.tablet.abierta = await medir();
out.tablet.capturaAbierta = await shot('hoja-tablet-abierta.png');

// Pestaña Lugares (hoja de otra altura) y vuelta a Tiempo.
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[1].click()`);
await sleep(1100);
out.tablet.lugares = await medir();
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[0].click()`);
await sleep(1100);
out.tablet.vueltaTiempo = await medir();

// Cambio de orientación ida y vuelta con la hoja abierta.
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(1400);
out.tablet.horizontal = await medir();
await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1200, deviceScaleFactor: 1, mobile: false });
await sleep(1600);
out.tablet.deVueltaVertical = await medir();

// Arrastre corto (no cierra) y arrastre largo (cierra y restaura).
const asa = await evaluate(`(() => { const r = document.querySelector('.deckhead').getBoundingClientRect(); return { x: Math.round(r.left + Math.min(r.width / 2, 120)), y: Math.round(r.top + r.height / 2) }; })()`);
const arrastrar = async (px) => {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: asa.x, y: asa.y, button: 'left', clickCount: 1, buttons: 1 });
  for (let i = 1; i <= 8; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: asa.x, y: Math.round(asa.y + (px * i) / 8), button: 'left', buttons: 1 });
    await sleep(20);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: asa.x, y: asa.y + px, button: 'left', clickCount: 1, buttons: 0 });
};
await arrastrar(40);
await sleep(800);
out.tablet.trasArrastreCorto = await medir();
await arrastrar(260);
await sleep(1300);
out.tablet.trasArrastreLargo = await medir();
out.tablet.capturaRestaurada = await shot('hoja-tablet-restaurada.png');

// Restauración exacta (comparación con la medida inicial).
out.tablet.restauracion = {
  deltaCentroY: +(out.tablet.trasArrastreLargo.centro.y - out.tablet.cerrada.centro.y).toFixed(2),
  deltaR: +(out.tablet.trasArrastreLargo.R - out.tablet.cerrada.R).toFixed(2),
  deltaD: +(out.tablet.trasArrastreLargo.d - out.tablet.cerrada.d).toFixed(4),
  viewOffsetAlCerrar: out.tablet.trasArrastreLargo.frame.viewOffset,
  insetAlCerrar: out.tablet.trasArrastreLargo.inset,
};

// ── Móvil 390×844 ─────────────────────────────────────────────────────────
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: `${APP}?hojaMovil=${Date.now()}` });
await esperarListo();
await sleep(2600);
out.movil.cerrada = await medir();
await evaluate(`document.querySelector('.decktab--capas').click()`);
await sleep(1300);
out.movil.capasAbierta = await medir();
out.movil.captura = await shot('hoja-movil-capas.png');
await evaluate(`document.querySelector('.deck-close').click()`);
await sleep(1200);
out.movil.cerradaOtraVez = await medir();
out.movil.restauracion = {
  deltaCentroY: +(out.movil.cerradaOtraVez.centro.y - out.movil.cerrada.centro.y).toFixed(2),
  deltaR: +(out.movil.cerradaOtraVez.R - out.movil.cerrada.R).toFixed(2),
  deltaD: +(out.movil.cerradaOtraVez.d - out.movil.cerrada.d).toFixed(4),
};

out.errores = errores;
await writeFile(join(OUT, 'datos', 'hoja-inferior.json'), JSON.stringify(out, null, 2));
const t = out.tablet;
console.log(`TABLET cerrada: y=${t.cerrada.centro.y} R=${t.cerrada.R} d=${t.cerrada.d}`);
console.log(`TABLET abierta: y=${t.abierta.centro.y} R=${t.abierta.R} d=${t.abierta.d} inset=${t.abierta.inset} dentroHoja=${t.abierta.dentroHoja} discoBottom=${t.abierta.disco.bottom} hojaTop=${t.abierta.deck?.top} etiquetasDebajo=${t.abierta.debajoDeHoja}`);
console.log(`TRANSICION y: ${serie.map((s) => s.y.toFixed(0)).join(' ')}`);
console.log(`LUGARES: y=${t.lugares.centro.y} R=${t.lugares.R} dentroHoja=${t.lugares.dentroHoja} | vueltaTiempo y=${t.vueltaTiempo.centro.y} R=${t.vueltaTiempo.R} dentroHoja=${t.vueltaTiempo.dentroHoja}`);
console.log(`HORIZONTAL: y=${t.horizontal.centro.y} R=${t.horizontal.R} inset=${t.horizontal.inset} dentroHoja=${t.horizontal.dentroHoja} | vertical de vuelta: y=${t.deVueltaVertical.centro.y} R=${t.deVueltaVertical.R} inset=${t.deVueltaVertical.inset} dentroHoja=${t.deVueltaVertical.dentroHoja}`);
console.log(`ARRASTRE corto abierta=${!!t.trasArrastreCorto.deck} largo abierta=${!!t.trasArrastreLargo.deck} restauracion=${JSON.stringify(t.restauracion)}`);
console.log(`MOVIL cerrada y=${out.movil.cerrada.centro.y} R=${out.movil.cerrada.R} | capas y=${out.movil.capasAbierta.centro.y} R=${out.movil.capasAbierta.R} dentroHoja=${out.movil.capasAbierta.dentroHoja} | restauracion=${JSON.stringify(out.movil.restauracion)}`);
console.log(`ERRORES: ${errores.length}`);
ws.close(); chrome.kill();
