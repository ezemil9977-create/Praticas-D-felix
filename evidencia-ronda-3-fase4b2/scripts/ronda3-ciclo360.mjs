/**
 * Ronda 3 — ciclo solar de 360 muestras con el motor real (solo lectura).
 *
 * Método:
 *  - 360 instantes del día: minutos UTC 0..1436 en pasos de 4 min, fijados con
 *    los controles reales (`input.date`, `input.slider`).
 *  - Por instante se leen del motor: `sunDir` real, `uIntensity` de atmósfera y
 *    glow, y la hora simulada.
 *  - Se captura una franja horizontal (centro del disco, 60 px de alto) y se
 *    mide la luminancia real del limbo izquierdo y derecho y del disco.
 *  - Después se calculan las funciones del shader (daySide, dusk, solarFactor
 *    crudo y limitado) con el `sunDir` real.
 *
 * Uso: node ronda3-ciclo360.mjs [T0|T3]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { decodePng, sample, luminance } from '../../evidencia-auditoria-nocturna-fase4b2/scripts/png.mjs';

const PERFIL = process.argv[2] || 'T0';
const CORES = PERFIL === 'T3' ? 2 : 8;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9861);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const TMP = join(tmpdir(), `atlas-ciclo360-${Date.now()}`);
const DATE = '2026-12-13';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist',
  '--hide-scrollbars', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-c360-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 200; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch {}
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
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: CORES });
await send('Page.navigate', { url: `${APP}?c360=${Date.now()}` });
for (let i = 0; i < 200; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2500);

const geo = await evaluate(`(() => {
  const r = document.querySelector('canvas.atlas-canvas').getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
})()`);
const clip = { x: Math.round(geo.x), y: Math.round(geo.y + geo.h / 2 - 30), width: Math.round(geo.w), height: 60, scale: 1 };

const setMinute = (m) => evaluate(`(() => {
  const d = document.querySelector('input.date');
  if (d) { d.value = '${DATE}'; d.dispatchEvent(new Event('change', { bubbles: true })); }
  const s = document.querySelector('input.slider');
  if (s) { s.value = '${m}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
  return true;
})()`);

const leer = () => evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const e = c.bridge.engine;
  const s = e.sceneRoot;
  const cam = e.camera;
  return {
    tier: e.tier,
    sun: { x: e.sunDir.x, y: e.sunDir.y, z: e.sunDir.z },
    intensidadRim: s && s.atmosphereMaterial ? s.atmosphereMaterial.uniforms.uIntensity.value : null,
    intensidadGlow: s && s.glowMaterial ? s.glowMaterial.uniforms.uIntensity.value : null,
    atmVisible: !!(s && s.scene.getObjectByName('atlas-atmosphere')?.visible),
    camPos: cam ? { x: cam.position.x, y: cam.position.y, z: cam.position.z } : null,
    hora: (document.querySelector('.clock, [class*=clock]') || {}).textContent || null,
    padding: e.renderer.getPixelRatio(),
  };
})()`);

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const atmDia = (ndl) => ss(-0.28, 0.42, ndl);
const atmDusk = (ndl) => ss(-0.38, 0.02, ndl) * (1 - ss(0.02, 0.38, ndl));

await mkdir(TMP, { recursive: true });
const filas = [];
const t0 = Date.now();
for (let k = 0; k < 360; k++) {
  const m = k * 4;
  await setMinute(m);
  await sleep(140);
  const st = await leer();
  const shot = await send('Page.captureScreenshot', { format: 'png', clip });
  const file = join(TMP, `strip-${String(k).padStart(3, '0')}.png`);
  await writeFile(file, Buffer.from(shot.data, 'base64'));
  const img = decodePng(file);
  const cy = Math.floor(img.height / 2);
  // Limbo izquierdo y derecho: primer/último píxel del buffer de la franja.
  const L = [], R = [];
  for (let x = 2; x < 26; x++) L.push(luminance(sample(img, x, cy)));
  for (let x = img.width - 26; x < img.width - 2; x++) R.push(luminance(sample(img, x, cy)));
  const cx = Math.floor(img.width / 2);
  const centro = [];
  for (let x = cx - 8; x <= cx + 8; x += 2) centro.push(luminance(sample(img, x, cy)));
  await rm(file, { force: true });
  const { sun, camPos } = st;
  // Punto de la esfera que mira a la cámara (centro de pantalla). Su normal es
  // la dirección de la cámara normalizada; ndl en ese punto es la elevación
  // solar real que atraviesa el ciclo diario.
  const cl = Math.hypot(camPos.x, camPos.y, camPos.z) || 1;
  const n = { x: camPos.x / cl, y: camPos.y / cl, z: camPos.z / cl };
  const ndl = +(n.x * sun.x + n.y * sun.y + n.z * sun.z).toFixed(5);
  const elev = +((Math.asin(clamp(ndl, -1, 1)) * 180) / Math.PI).toFixed(3);
  const azim = +(Math.atan2(sun.x, sun.z) * 180 / Math.PI).toFixed(3);
  const dia = atmDia(ndl), dusk = atmDusk(ndl);
  const crudo = 0.20 + 0.80 * (1 - dia) + 0.60 * dusk;
  const limitado = clamp(crudo, 0, 1.25);
  const rim = st.intensidadRim ?? 0;
  const maxL = Math.max(...L), maxR = Math.max(...R);
  filas.push({
    paso: k, minutosUtc: m, horaUtc: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
    elevacion: elev, azimut: azim, ndl, sun, tier: st.tier,
    intensidadRim: st.intensidadRim, intensidadGlow: st.intensidadGlow, atmVisible: st.atmVisible,
    dia: +dia.toFixed(4), dusk: +dusk.toFixed(4),
    factorCrudo: +crudo.toFixed(4), factorFinal: +limitado.toFixed(4), saturado: crudo > 1.25,
    alphaBase: +(rim * limitado).toFixed(4),
    limboIzqL: +maxL.toFixed(1), limboDerL: +maxR.toFixed(1),
    limboIzqMedioL: +(L.reduce((a, b) => a + b, 0) / L.length).toFixed(1),
    limboDerMedioL: +(R.reduce((a, b) => a + b, 0) / R.length).toFixed(1),
    centroL: +(centro.reduce((a, b) => a + b, 0) / centro.length).toFixed(1),
  });
  if (k % 30 === 0) console.log(`paso ${k} · ${filas[filas.length - 1].horaUtc} · elev ${elev}° · factor ${crudo.toFixed(3)}/${limitado.toFixed(3)} · limbo ${maxL.toFixed(0)}/${maxR.toFixed(0)} · centro ${filas[filas.length - 1].centroL}`);
}
await rm(TMP, { recursive: true, force: true });

await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', `ciclo360-${PERFIL}.json`), JSON.stringify({
  perfil: PERFIL, cores: CORES, fechaSim: DATE, metodo: '360 instantes (4 min UTC), sunDir real, franja de 60 px medida en PNG',
  inicio: new Date(t0).toISOString(), fin: new Date().toISOString(), duracionS: Math.round((Date.now() - t0) / 1000),
  clip, errores, filas,
}, null, 2));
console.log(`fin ${PERFIL} · ${filas.length} filas · errores ${errores.length}`);
ws.close(); chrome.kill();
