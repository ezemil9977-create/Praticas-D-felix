/**
 * Evento real `visibilitychange` (cambio de pestaña real, no simulado).
 *
 * Abre una segunda pestaña, activa la otra pestaña (Atlas queda oculta de
 * verdad), comprueba suspensión del render, liberación de decodificadores,
 * pausa del vídeo inmersivo, y al volver: reanudación sin bucles duplicados
 * y recuperación de previews y animaciones.
 *
 * Uso: APP_URL=http://localhost:PORT/seccion3 CDP_PORT=9887 node visibilidad-real.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://localhost:61142/seccion3';
const PORT = Number(process.env.CDP_PORT || 9887);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-visib-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

const json = async (path) => (await fetch(`http://127.0.0.1:${PORT}${path}`)).json();
async function target() {
  for (let i = 0; i < 160; i++) {
    try { const l = await json('/json/list'); const p = l.find((t) => t.type === 'page'); if (p) return p; } catch { /* espera */ }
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
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

const out = { fecha: new Date().toISOString(), pasos: {}, errores: [] };

// Registro propio de eventos reales de visibilidad en la página.
const instrumentar = () => evaluate(`(() => {
  window.__vis = [];
  if (!window.__visHook) {
    window.__visHook = true;
    document.addEventListener('visibilitychange', () => window.__vis.push({ estado: document.visibilityState, t: Math.round(performance.now()) }));
  }
  return document.visibilityState;
})()`);

const fpsMedir = (ms = 2000) => evaluate(`new Promise((resolve) => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const e = c.bridge.engine;
  const f0 = e.renderer.info.render.frame;
  const t0 = performance.now();
  const c0 = e.renderer.info.render.calls;
  setTimeout(() => {
    const dt = (performance.now() - t0) / 1000;
    resolve({
      renders: e.renderer.info.render.frame - f0,
      rendersPorS: +((e.renderer.info.render.frame - f0) / dt).toFixed(1),
      llamadas: e.renderer.info.render.calls - c0,
      activo: e.active, tier: e.tier, visibilidad: document.visibilityState,
      videos: c.bridge.videoDiagnostics(),
      videoInmersivo: (() => { const v = document.querySelector('.immersive-video'); return v ? { paused: v.paused, t: +v.currentTime.toFixed(2), readyState: v.readyState } : null; })(),
      fase: c.immersivePhase(),
      portal: !!document.querySelector('.portal-rig'),
      etiquetas: document.querySelectorAll('.atlas-label').length,
    });
  }, ${ms});
})`);

await send('Page.navigate', { url: `${APP}?visib=${Date.now()}` });
for (let i = 0; i < 160; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2500);
await instrumentar();
out.pasos.inicio = await fpsMedir();

// Entrar en Australia y seleccionar un destino (así hay previews de vídeo).
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[1].click()`);
await sleep(500);
await evaluate(`document.querySelector('#atlas-destsearch').focus()`);
await send('Input.insertText', { text: 'Sídney' });
await sleep(800);
await evaluate(`document.querySelector('.destsearch-opt')?.click()`);
await sleep(3200);
const picks = await evaluate(`document.querySelectorAll('.navdest-pick').length`);
if (picks > 0) { await evaluate(`document.querySelectorAll('.navdest-pick')[0].click()`); await sleep(2500); }
await evaluate(`document.querySelector('.deck-close')?.click()`);
await sleep(1800);
out.pasos.paisVisible = await fpsMedir();

// ── Cambio real de pestaña ────────────────────────────────────────────────
const cs = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
const bws = new WebSocket(cs.webSocketDebuggerUrl);
await new Promise((r, j) => { bws.onopen = r; bws.onerror = j; });
let bseq = 0; const bpending = new Map();
bws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && bpending.has(m.id)) { const p = bpending.get(m.id); bpending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const bsend = (method, params = {}) => new Promise((resolve, reject) => { const id = ++bseq; bpending.set(id, { resolve, reject }); bws.send(JSON.stringify({ id, method, params })); });
const pageA = page.id;

// Segunda pestaña real.
const nueva = await bsend('Target.createTarget', { url: 'about:blank', background: false });
const pageB = nueva.targetId;
await sleep(400);
await bsend('Target.activateTarget', { targetId: pageB });
await sleep(700);
let vis = await evaluate('document.visibilityState');
if (vis !== 'hidden') {
  // Segundo intento por HTTP (/json/activate).
  await fetch(`http://127.0.0.1:${PORT}/json/activate/${pageB}`).catch(() => {});
  await sleep(700);
  vis = await evaluate('document.visibilityState');
}
out.metodoOcultar = vis === 'hidden' ? 'Target.activateTarget (segunda pestaña real)' : 'no disponible';
out.pasos.alOcultar = await fpsMedir(1500);
out.pasos.oculta5s = await sleep(5000).then(() => fpsMedir(1500));
out.pasos.oculta10s = await sleep(3000).then(() => fpsMedir(1500));

// Volver a mostrar la pestaña de Atlas.
await bsend('Target.activateTarget', { targetId: pageA });
await sleep(600);
vis = await evaluate('document.visibilityState');
if (vis !== 'visible') {
  await fetch(`http://127.0.0.1:${PORT}/json/activate/${pageA}`).catch(() => {});
  await sleep(600);
  vis = await evaluate('document.visibilityState');
}
out.pasos.alMostrar = await fpsMedir(2000);
out.pasos.mostrada3s = await sleep(1500).then(() => fpsMedir(2000));
out.pasos.eventos = await evaluate('window.__vis || []');
await bsend('Target.closeTarget', { targetId: pageB });

// ── Vídeo inmersivo: ocultar pausa, mostrar NO reanuda solo ───────────────
await evaluate(`document.querySelector('.selecteddest-btn--play')?.click()`);
await sleep(5500);
out.pasos.inmersivoVisible = await fpsMedir(1500);
const segunda = await bsend('Target.createTarget', { url: 'about:blank', background: false });
await bsend('Target.activateTarget', { targetId: segunda.targetId });
await sleep(1800);
out.pasos.inmersivoOculto = await fpsMedir(1500);
await bsend('Target.activateTarget', { targetId: pageA });
await sleep(1200);
out.pasos.inmersivoMostrado = await fpsMedir(1500);
// Reanudar manualmente (botón de reproducción del panel inmersivo).
const boton = await evaluate(`(() => { const b = document.querySelector('.immersive__resume, .immersive button[aria-label*="Reanudar"], .immersive button[aria-label*="Reproducir"], .immersive-video + button'); return b ? (b.getAttribute('aria-label') || b.textContent || 'boton') : null; })()`);
if (boton) await evaluate(`document.querySelector('.immersive__resume, .immersive button[aria-label*="Reanudar"], .immersive button[aria-label*="Reproducir"], .immersive-video + button').click()`);
await sleep(1500);
out.pasos.inmersivoReanudado = await fpsMedir(1500);
out.pasos.botonReanudar = boton;
out.pasos.eventosFinal = await evaluate('window.__vis || []');
await bsend('Target.closeTarget', { targetId: segunda.targetId });

out.errores = errores;
await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(join(OUT, 'datos', 'visibilidad-real.json'), JSON.stringify(out, null, 2));
const r = (x) => x ? `vis=${x.visibilidad} activo=${x.activo} renders/s=${x.rendersPorS} videos=${JSON.stringify(x.videos)} inm=${x.videoInmersivo ? x.videoInmersivo.paused + '@' + x.videoInmersivo.t : 'no'} fase=${x.fase} portal=${x.portal}` : 'null';
for (const k of ['inicio', 'paisVisible', 'alOcultar', 'oculta5s', 'oculta10s', 'alMostrar', 'mostrada3s', 'inmersivoVisible', 'inmersivoOculto', 'inmersivoMostrado', 'inmersivoReanudado']) console.log(`${k}: ${r(out.pasos[k])}`);
console.log(`metodoOcultar=${out.metodoOcultar} botonReanudar=${out.pasos.botonReanudar}`);
console.log(`eventos=${JSON.stringify(out.pasos.eventos)} errores=${errores.length}`);
ws.close(); bws.close(); chrome.kill();
