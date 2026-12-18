/**
 * Ciclo de vida y fugas — Atlas de Luz (cierre final).
 *
 * 1. 20 ciclos de perfil T0↔T3 sobre el mismo montaje.
 * 2. 10 cambios de tamaño/orientación con navegación y regreso.
 * 3. 8 cambios de visibilidad de pestaña (oculta ↔ visible).
 * 4. 5 salidas y regresos de ruta (/seccion3 → /seccion1 → /seccion3).
 *
 * Mide geometrías, texturas, programas, objetos, nodos, canvas, etiquetas,
 * decodificadores y errores de consola. Uso:
 *   CDP_PORT=9891 APP_URL=http://localhost:58816 node ciclos-vida.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const ORIGIN = (process.env.APP_URL || 'http://localhost:4311').replace(/\/seccion3\/?$/, '');
const PORT = Number(process.env.CDP_PORT || 9891);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars',
    '--mute-audio', '--js-flags=--expose-gc', `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${join(tmpdir(), 'atlas-vida-' + Date.now())}`,
    '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
  ],
  { stdio: 'ignore' }
);

async function target() {
  for (let i = 0; i < 200; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch { /* aún no escucha */ }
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
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errores.push(m.params.entry.text.slice(0, 160));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

const medir = () => evaluate(`(() => {
  if (typeof window.gc === 'function') window.gc();
  const host = document.querySelector('app-atlas-globe');
  const c = host && window.ng && window.ng.getComponent(host);
  const e = c && c.bridge && c.bridge.engine;
  const base = {
    motor: !!e, tier: e ? e.tier : null,
    canvas: document.querySelectorAll('canvas').length,
    videos: document.querySelectorAll('video').length,
    etiquetas: document.querySelectorAll('.atlas-label').length,
    nodos: document.getElementsByTagName('*').length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    decoders: c && c.bridge ? c.bridge.videoDiagnostics() : null,
  };
  if (!e) return base;
  let objetos = 0;
  e.sceneRoot.scene.traverse(() => objetos++);
  return { ...base,
    geo: e.renderer.info.memory.geometries, tex: e.renderer.info.memory.textures,
    prog: e.renderer.info.programs ? e.renderer.info.programs.length : null,
    objetos, cam: +e.camera.position.length().toFixed(3), nav: e.navLevel,
  };
})()`);

const esperarListo = async () => {
  for (let i = 0; i < 200; i++) {
    if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) return true;
    await sleep(250);
  }
  return false;
};
const irA = async (ruta) => {
  await send('Page.navigate', { url: `${ORIGIN}${ruta}?t=${Date.now()}` });
  await sleep(1200);
};

const out = { fecha: new Date().toISOString(), origen: ORIGIN, ciclosPerfil: [], resizes: [], visibilidad: [], rutas: [], errores: errores };

await send('Page.navigate', { url: `${ORIGIN}/seccion3?vida=${Date.now()}` });
await esperarListo();
await sleep(3000);

// 1. 20 ciclos de perfil
out.ciclosPerfil.push({ ciclo: 0, objetivo: 'inicial', ...(await medir()) });
for (let i = 1; i <= 20; i++) {
  const t = i % 2 === 1 ? 'T3' : 'T0';
  await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.bridge.engine.applyTierChange('${t}'); return true; })()`);
  await sleep(850);
  const m = await medir();
  out.ciclosPerfil.push({ ciclo: i, objetivo: t, ...m });
  console.log(`CICLO ${i} → ${t}: tier ${m.tier} geo ${m.geo} tex ${m.tex} prog ${m.prog} objetos ${m.objetos} canvas ${m.canvas} nodos ${m.nodos} heap ${m.heapMB}`);
}

// 2. Resize y orientación con navegación y regreso
const tamanos = [
  [1366, 768], [1920, 1080], [900, 1200], [1920, 1080], [834, 1112], [1024, 768],
  [1920, 1080], [390, 844], [1920, 1080], [1440, 900],
];
for (const [w, h] of tamanos) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w <= 640 });
  await sleep(900);
  // Navegar a un país y volver al mundo entre cambios de tamaño.
  await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.bridge.enterCountry('Australia'); return true; })()`);
  await sleep(1400);
  const enPais = await medir();
  await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.goToWorld(); return true; })()`);
  await sleep(1500);
  const enMundo = await medir();
  out.resizes.push({ tamano: `${w}x${h}`, enPais, enMundo });
  console.log(`RESIZE ${w}x${h}: pais ${enPais.nav} geo ${enPais.geo} tex ${enPais.tex} | mundo ${enMundo.nav} cam ${enMundo.cam} etiquetas ${enMundo.etiquetas} canvas ${enMundo.canvas}`);
}
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await sleep(800);

// 3. Visibilidad de pestaña
const marcos = () => evaluate(`new Promise((res) => { let n = 0; const t0 = performance.now(); const paso = () => { n++; if (performance.now() - t0 < 1200) requestAnimationFrame(paso); else res(n); }; requestAnimationFrame(paso); })`);
let soporta = true;
for (let i = 1; i <= 4 && soporta; i++) {
  try {
    await send('Emulation.setPageVisibilityOverride', { visibility: 'hidden' });
  } catch { soporta = false; break; }
  await sleep(600);
  const ocultoHidden = await evaluate(`document.visibilityState`);
  const marcosOculto = await marcos();
  const motorOculto = await medir();
  await send('Emulation.setPageVisibilityOverride', { visibility: 'visible' });
  await sleep(700);
  const visible = await evaluate(`document.visibilityState`);
  const marcosVisible = await marcos();
  const motorVisible = await medir();
  out.visibilidad.push({ vuelta: i, ocultoHidden, marcosOculto, visible, marcosVisible, motorOculto, motorVisible });
  console.log(`VIS ${i}: ${ocultoHidden} marcos ${marcosOculto} → ${visible} marcos ${marcosVisible} canvas ${motorVisible.canvas} geo ${motorVisible.geo}`);
}

// 4. Salir y volver de ruta
for (let i = 1; i <= 5; i++) {
  await irA('/seccion1');
  const fuera = await evaluate(`({ canvas: document.querySelectorAll('canvas').length, atlas: !!document.querySelector('app-atlas-globe') })`);
  await irA('/seccion3');
  await esperarListo();
  await sleep(2500);
  const dentro = await medir();
  out.rutas.push({ vuelta: i, fuera, dentro });
  console.log(`RUTA ${i}: fuera canvas=${fuera.canvas} atlas=${fuera.atlas} → dentro motor=${dentro.motor} canvas=${dentro.canvas} geo=${dentro.geo} tex=${dentro.tex} etiquetas=${dentro.etiquetas}`);
}

// 5. Portal: abrir → cerrar → reabrir → cerrar; y previews antes/después.
const abrirPortal = (id) => evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.openImmersive(${id}, true); return true; })()`);
const cerrarPortal = async () => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
};
const estadoVisor = () => evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  return {
    fase: c.immersivePhase(), abierto: c.immersiveOpen(), estado: c.immersiveState(),
    videos: document.querySelectorAll('video').length,
    portal: !!document.querySelector('.portal'),
    decoders: c.bridge.videoDiagnostics(),
    titulo: c.immersiveTitle(),
  };
})()`);
out.portal = { ciclos: [] };
await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.bridge.enterCountry('Australia'); return true; })()`);
await sleep(1600);
out.portal.previewsAntes = await evaluate(
  `window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.videoDiagnostics()`
);
for (let i = 1; i <= 2; i++) {
  await abrirPortal(40);
  await sleep(4500);
  const abierto = await estadoVisor();
  await cerrarPortal();
  await sleep(2200);
  const cerrado = await estadoVisor();
  out.portal.ciclos.push({ vuelta: i, abierto, cerrado });
  console.log(
    `PORTAL ${i}: abierto ${abierto.fase}/${abierto.estado} videos ${abierto.videos} dec ${JSON.stringify(abierto.decoders)} → ` +
      `cerrado ${cerrado.fase} videos ${cerrado.videos} portal ${cerrado.portal}`
  );
}
out.portal.previewsDespues = await evaluate(
  `window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.videoDiagnostics()`
);
await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.goToWorld(); return true; })()`);
await sleep(1800);

out.errores = errores;
await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(join(OUT, 'datos', 'ciclos-vida.json'), JSON.stringify(out, null, 2));
console.log(`ERRORES CONSOLA: ${errores.length}`);
ws.close();
chrome.kill();
