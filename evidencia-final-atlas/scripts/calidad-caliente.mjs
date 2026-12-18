/**
 * K-7 / H-21: reevaluación del perfil de calidad en caliente.
 *
 * Con Chrome real (8 núcleos, 1920×1080 → T0), dentro de Australia con un
 * destino seleccionado:
 *  - resize dentro del mismo nivel: sin reconstrucción ni cambio de cámara;
 *  - resize a T1: se aplica solo (estabilidad 500 ms), conserva cámara,
 *    país, nivel y destino, y reconstruye una sola vez;
 *  - cambios inmediatos posteriores: el cooldown de 60 s los retiene y la
 *    comprobación programada los aplica al cumplirse;
 *  - T2 (800), T3 (520), cambio de orientación (1080×520), cambio de
 *    capacidad (núcleos 8→2→8) y vuelta a T1.
 *
 * Uso: APP_URL=http://localhost:PORT/seccion3 CDP_PORT=9886 node calidad-caliente.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://localhost:61142/seccion3';
const PORT = Number(process.env.CDP_PORT || 9886);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-caliente-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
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

const estado = () => evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const e = c.bridge.engine;
  if (!e || !e.camera) return { motor: false };
  if (e.sceneRoot && e.sceneRoot !== window.__ro) { window.__ro = e.sceneRoot; window.__rid = (window.__rid || 0) + 1; }
  const p = e.camera.position;
  const s = e.controls.snapshot();
  const cv = e.renderer.domElement;
  return {
    tier: e.tier, tierAnfitrion: c.tier || null, escena: window.__rid || 0,
    d: +Math.hypot(p.x, p.y, p.z).toFixed(4),
    yaw: +s.yaw.toFixed(5), pitch: +s.pitch.toFixed(5), targetYaw: +s.targetYaw.toFixed(5), targetPitch: +s.targetPitch.toFixed(5), targetDistance: +s.targetDistance.toFixed(4),
    encuadre: e.frameDiagnostics(),
    nav: { nivel: c.navLevel(), pais: c.navCountry(), destino: c.selectedDestinoId() },
    buffer: { w: cv.width, h: cv.height, cssW: cv.clientWidth, cssH: cv.clientHeight },
    memoria: (() => { const m = e.renderer.info.memory; return { geo: m.geometries, tex: m.textures, prog: e.renderer.info.programs ? e.renderer.info.programs.length : null }; })(),
    nodos: document.getElementsByTagName('*').length, canvases: document.querySelectorAll('canvas').length,
  };
})()`);

const resize = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const esperarTier = async (esperado, maxMs) => {
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < maxMs) {
    last = await estado();
    if (last.tier === esperado) return { aplicado: true, ms: Date.now() - t0, estado: last };
    await sleep(150);
  }
  return { aplicado: false, ms: Date.now() - t0, estado: last };
};

const out = { fecha: new Date().toISOString(), pasos: {}, errores: [] };
await resize(1920, 1080);
await send('Page.navigate', { url: `${APP}?caliente=${Date.now()}` });
for (let i = 0; i < 160; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2500);

// Entrar en Australia y seleccionar un destino (ruta real: pestaña Lugares + búsqueda).
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[1].click()`);
await sleep(500);
await evaluate(`document.querySelector('#atlas-destsearch').focus()`);
await send('Input.insertText', { text: 'Sídney' });
await sleep(800);
await evaluate(`document.querySelector('.destsearch-opt')?.click()`);
await sleep(2600);
const picks = await evaluate(`document.querySelectorAll('.navdest-pick').length`);
if (picks > 0) { await evaluate(`document.querySelectorAll('.navdest-pick')[0].click()`); await sleep(1600); }
out.contexto = await estado();
out.contextoPick = picks;
console.log(`inicio: tier=${out.contexto.tier} anfitrion=${out.contexto.tierAnfitrion} escena=${out.contexto.escena} nav=${JSON.stringify(out.contexto.nav)} d=${out.contexto.d}`);
await evaluate(`document.querySelector('.deck-close')?.click()`);
await sleep(700);
const base = await estado();

// 1. Resize dentro del mismo nivel (T0: 1920 → 1700).
await resize(1700, 1080);
await sleep(1400);
out.pasos.mismoNivel = { antes: base, despues: await estado() };
// 2. Resize a T1 (1200): debe aplicarse solo tras la estabilidad.
await resize(1200, 1080);
out.pasos.aT1 = await esperarTier('T1', 4000);
await sleep(1200);
out.pasos.aT1.sereno = await estado();
// 3. Inmediato a T2 (800): retenido por cooldown y aplicado al cumplirse.
await resize(800, 1080);
await sleep(2500);
out.pasos.duranteCooldownT2 = await estado();
out.pasos.aT2 = await esperarTier('T2', 70000);
await sleep(1000);
out.pasos.aT2.sereno = await estado();
// 4. Inmediato a T3 (520).
await resize(520, 1080);
out.pasos.aT3 = await esperarTier('T3', 70000);
await sleep(1000);
out.pasos.aT3.sereno = await estado();
// 5. Orientación: 520×1080 → 1080×520 (ancho 1080 ⇒ T1).
await resize(1080, 520);
out.pasos.orientacion = await esperarTier('T1', 70000);
await sleep(1000);
out.pasos.orientacion.sereno = await estado();
// 6. Capacidad gráfica: núcleos 8 → 2 (sin cambiar viewport: evento resize).
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 2 });
await evaluate(`window.dispatchEvent(new Event('resize'))`);
out.pasos.capacidad2 = await esperarTier('T3', 70000);
await sleep(1000);
out.pasos.capacidad2.sereno = await estado();
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await evaluate(`window.dispatchEvent(new Event('resize'))`);
out.pasos.capacidad8 = await esperarTier('T1', 70000);
await sleep(1000);
out.pasos.capacidad8.sereno = await estado();

out.errores = errores;
await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(join(OUT, 'datos', 'calidad-caliente.json'), JSON.stringify(out, null, 2));

const rev = (e) => e ? `tier=${e.tier} esc=${e.escena} d=${e.d} yaw=${e.yaw} pitch=${e.pitch} nav=${e.nav.nivel}/${e.nav.pais}/dest${e.nav.destino} buf=${e.buffer.w}x${e.buffer.h} geo=${e.memoria.geo} tex=${e.memoria.tex} prog=${e.memoria.prog} canv=${e.canvases}` : 'sin motor';
const p = out.pasos;
console.log(`mismoNivel: antes[${rev(p.mismoNivel.antes)}] despues[${rev(p.mismoNivel.despues)}]`);
for (const k of ['aT1', 'aT2', 'aT3', 'orientacion', 'capacidad2', 'capacidad8']) {
  const x = p[k];
  console.log(`${k}: aplicado=${x.aplicado} ms=${x.ms} sereno[${rev(x.sereno)}] anfitrion=${x.sereno?.tierAnfitrion}`);
}
console.log(`duranteCooldownT2: tier=${p.duranteCooldownT2.tier}`);
console.log(`ERRORES: ${errores.length} ${errores.slice(0, 3).join(' | ')}`);
ws.close(); chrome.kill();
