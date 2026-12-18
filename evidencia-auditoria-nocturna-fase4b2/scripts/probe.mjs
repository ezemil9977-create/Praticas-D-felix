/**
 * Sonda de solo lectura del estado vivo del motor (Bloques C, G, H, I).
 * Usa `window.ng` de Angular en modo desarrollo para llegar al componente y
 * leer cámara, uniformes, mallas y `renderer.info`. No escribe ni cambia nada.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9481);
const DATE = '2026-12-13';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROFILE = join(tmpdir(), `atlas-4b2-probe-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--hide-scrollbars', '--mute-audio', '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`, '--window-size=1920,1080', '--no-first-run',
  '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 120; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = list.find((t) => t.type === 'page');
      if (p) return p;
    } catch {}
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const SONDEO = `(() => {
  const host = document.querySelector('app-atlas-globe') || document.querySelector('atlas-globe');
  if (!host || !window.ng || !window.ng.getComponent) return { error: 'sin ng o sin host' };
  const comp = window.ng.getComponent(host);
  if (!comp) return { error: 'sin componente' };
  const bridge = comp.bridge;
  const engine = bridge && bridge.engine;
  if (!engine) return { error: 'sin motor', claves: Object.keys(comp).slice(0, 40) };
  const r = engine.renderer;
  const cam = engine.camera;
  const root = engine.sceneRoot;
  const atm = root && root.atmosphereMaterial;
  const glow = root && root.glowMaterial;
  const sky = root && root.skyMaterial;
  const meshes = [];
  if (root) root.scene.traverse((o) => { if (o.isMesh) meshes.push({ name: o.name, visible: o.visible, type: o.geometry?.type, count: o.geometry?.attributes?.position?.count ?? null }); });
  const canvas = r && r.domElement;
  const rect = canvas ? canvas.getBoundingClientRect() : null;
  return {
    tier: engine.tier,
    qualityId: engine.quality && engine.quality.id,
    distance: engine.controls ? engine.controls.getDistance() : null,
    camera: cam ? { fov: cam.fov, aspect: cam.aspect, near: cam.near, far: cam.far,
      position: { x: cam.position.x, y: cam.position.y, z: cam.position.z },
      matrixWorld: cam.matrixWorld ? cam.matrixWorld.elements.slice() : null } : null,
    canvas: canvas ? { w: canvas.width, h: canvas.height, rect: rect ? { x: rect.x, y: rect.y, w: rect.width, h: rect.height } : null, dpr: window.devicePixelRatio } : null,
    atmosphere: atm ? {
      intensity: atm.uniforms.uIntensity.value,
      power: atm.uniforms.uPower.value,
      sunDir: { x: atm.uniforms.uSunDir.value.x, y: atm.uniforms.uSunDir.value.y, z: atm.uniforms.uSunDir.value.z },
      colorDay: { x: atm.uniforms.uColorDay.value.x, y: atm.uniforms.uColorDay.value.y, z: atm.uniforms.uColorDay.value.z },
      colorNight: { x: atm.uniforms.uColorNight.value.x, y: atm.uniforms.uColorNight.value.y, z: atm.uniforms.uColorNight.value.z },
    } : null,
    atmosphereMesh: meshes.filter((m) => m.name === 'atlas-atmosphere'),
    glow: glow ? { intensity: glow.uniforms.uIntensity.value, power: glow.uniforms.uPower.value,
      sunDir: { x: glow.uniforms.uSunDir.value.x, y: glow.uniforms.uSunDir.value.y, z: glow.uniforms.uSunDir.value.z } } : null,
    glowMesh: meshes.filter((m) => m.name === 'atlas-glow'),
    skyStarDensity: sky ? sky.uniforms.uStarDensity.value : null,
    surfaceSun: root && root.surfaceMaterial ? { x: root.surfaceMaterial.uniforms.uSunDir.value.x, y: root.surfaceMaterial.uniforms.uSunDir.value.y, z: root.surfaceMaterial.uniforms.uSunDir.value.z } : null,
    surfaceRelief: root && root.surfaceMaterial ? root.surfaceMaterial.uniforms.uRelief.value : null,
    cloudVisible: root && root.cloudMesh ? root.cloudMesh.visible : null,
    meshes,
    rendererInfo: r ? { memory: r.info.memory, render: r.info.render, programs: r.info.programs ? r.info.programs.length : null } : null,
    pixelRatio: r ? r.getPixelRatio() : null,
    drawingBuffer: canvas ? { w: canvas.width, h: canvas.height } : null,
    heap: performance.memory ? performance.memory.usedJSHeapSize : null,
  };
})()`;

const TIERS = [
  { tier: 'T0', cores: 8 },
  { tier: 'T1', cores: 6 },
  { tier: 'T2', cores: 4 },
  { tier: 'T3', cores: 2 },
];
const out = { app: APP, fecha: new Date().toISOString(), casos: [] };

for (const t of TIERS) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: t.cores });
  await send('Page.navigate', { url: `${APP}?p=${Date.now()}` });
  for (let i = 0; i < 120; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false);
    if (ok) break;
    await sleep(250);
  }
  await sleep(1500);
  for (const minuto of [720, 1080, 60]) {
    await evaluate(`(() => {
      const d = document.querySelector('input.date');
      if (d) { d.value = '${DATE}'; d.dispatchEvent(new Event('change', { bubbles: true })); }
      const s = document.querySelector('input.slider');
      if (s) { s.value = '${minuto}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
      return true;
    })()`);
    await sleep(800);
    const probe = await evaluate(SONDEO);
    out.casos.push({ perfilEsperado: t.tier, cores: t.cores, minutos: minuto, probe });
    console.log(t.tier, minuto, JSON.stringify({
      tier: probe.tier,
      atmVisible: probe.atmosphereMesh && probe.atmosphereMesh[0] && probe.atmosphereMesh[0].visible,
      intensity: probe.atmosphere && probe.atmosphere.intensity,
      glowIntensity: probe.glow && probe.glow.intensity,
      starDensity: probe.skyStarDensity,
      geo: probe.rendererInfo && probe.rendererInfo.memory,
      calls: probe.rendererInfo && probe.rendererInfo.render,
      dist: probe.distance,
    }));
  }
}

await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'sonda-motor.json'), JSON.stringify(out, null, 2));
console.log('escrito datos/sonda-motor.json');
ws.close(); chrome.kill();
