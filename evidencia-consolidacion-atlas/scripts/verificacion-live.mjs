/**
 * Verificación en vivo de la consolidación (Chrome headless real, ANGLE/D3D11).
 *
 * 1. Encuadre H-02 en las cinco resoluciones: distancia de cámara, radio
 *    proyectado, desborde respecto del canvas, centro del disco, perfil,
 *    recursos y captura de pantalla.
 * 2. H-21: ciclos de perfil T0↔T3 sobre el mismo montaje (método real
 *    `applyTierChange`), midiendo geometrías, texturas, programas, objetos y
 *    mallas para detectar acumulación tras la reconstrucción de escena.
 * 3. Consola: errores durante todo el recorrido.
 *
 * Requiere `ng serve` en http://127.0.0.1:4311 y Chrome instalado.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9893);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--use-angle=d3d11',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--mute-audio',
    '--js-flags=--expose-gc',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${join(tmpdir(), 'atlas-cons-' + Date.now())}`,
    '--window-size=1920,1080',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

async function target() {
  for (let i = 0; i < 200; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch {
      /* aún no escucha */
    }
    await sleep(250);
  }
  throw new Error('CDP no disponible');
}

const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let seq = 0;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  }
  if (m.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(String(m.params.exceptionDetails?.text || 'exception').slice(0, 200));
  }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    consoleErrors.push(
      m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 200)
    );
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable');
await send('Runtime.enable');

const medir = () =>
  evaluate(`(() => {
  if (typeof window.gc === 'function') window.gc();
  const host = document.querySelector('app-atlas-globe');
  const c = host && window.ng && window.ng.getComponent(host);
  const e = c && c.bridge && c.bridge.engine;
  if (!e || !e.camera) return { error: 'motor ausente' };
  const canvas = e.renderer.domElement;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const rect = canvas.getBoundingClientRect();
  const d = e.camera.position.length();
  const R = (h / 2) * Math.tan(Math.asin(1 / d)) / Math.tan((e.camera.fov * Math.PI) / 360);
  const centro = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  let objetos = 0, mallas = 0;
  if (e.sceneRoot) e.sceneRoot.scene.traverse((o) => { objetos++; if (o.isMesh || o.isLine || o.isLineSegments) mallas++; });
  return {
    tier: e.tier, quality: e.quality && e.quality.id, pr: e.renderer.getPixelRatio(),
    dpr: window.devicePixelRatio,
    canvasCss: { w, h }, buffer: { w: canvas.width, h: canvas.height },
    cameraDistance: +d.toFixed(4), fov: e.camera.fov, aspect: +e.camera.aspect.toFixed(4),
    radioPx: +R.toFixed(2), limitePx: +(Math.min(w, h) / 2).toFixed(2),
    desbordePx: +(R - Math.min(w, h) / 2).toFixed(2),
    diametroPctCorto: +((2 * R * 100) / Math.min(w, h)).toFixed(1),
    centro,
    navLevel: e.navLevel, marcadores: e.destinationDiagnostics ? e.destinationDiagnostics().marker.visible : null,
    geo: e.renderer.info.memory.geometries, tex: e.renderer.info.memory.textures,
    programas: e.renderer.info.programs ? e.renderer.info.programs.length : null,
    objetosEscena: objetos, mallasEscena: mallas,
    canvasCount: document.querySelectorAll('canvas.atlas-canvas').length,
    videos: document.querySelectorAll('video').length,
    etiquetas: document.querySelectorAll('.atlas-label').length,
    etiquetasDiag: c.bridge.labelDiagnostics(),
    nodos: document.getElementsByTagName('*').length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
  };
})()`);

const esperarListo = async () => {
  for (let i = 0; i < 150; i++) {
    if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) return true;
    await sleep(250);
  }
  return false;
};

const out = { fecha: new Date().toISOString(), encuadre: [], ciclos: {}, errores: consoleErrors };
await mkdir(join(OUT, 'capturas'), { recursive: true });

const RESOLUCIONES = [
  { w: 1920, h: 1080, mobile: false }, // T0 (8 núcleos)
  { w: 1366, h: 768, mobile: false }, // T1
  { w: 900, h: 1200, mobile: false }, // T1
  { w: 834, h: 1112, mobile: false }, // T2
  { w: 390, h: 844, mobile: true }, // T3
];

await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

for (const r of RESOLUCIONES) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: r.w,
    height: r.h,
    deviceScaleFactor: 1,
    mobile: r.mobile,
  });
  await send('Page.navigate', { url: `${APP}?v=${r.w}x${r.h}-${Date.now()}` });
  const listo = await esperarListo();
  await sleep(4000);
  const m = await medir();
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const file = join(OUT, 'capturas', `consolidacion-${r.w}x${r.h}.png`);
  await writeFile(file, Buffer.from(shot.data, 'base64'));
  out.encuadre.push({ resolucion: `${r.w}x${r.h}`, listo, ...m, captura: `capturas/consolidacion-${r.w}x${r.h}.png` });
  console.log(
    `ENC ${r.w}x${r.h} tier ${m.tier} calidad ${m.quality} d ${m.cameraDistance} R ${m.radioPx}px ` +
      `desborde ${m.desbordePx}px diam ${m.diametroPctCorto}% pr ${m.pr} geo ${m.geo} tex ${m.tex} etiquetas ${m.etiquetas} listo ${listo}`
  );
}

// --- H-21: ciclos de perfil sobre el montaje de 1920 (T0) ---
await send('Emulation.setDeviceMetricsOverride', {
  width: 1920,
  height: 1080,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url: `${APP}?ciclos=${Date.now()}` });
await esperarListo();
await sleep(2000);
const inicial = await medir();
const pasos = [];
for (let i = 1; i <= 8; i++) {
  const target = i % 2 === 1 ? 'T3' : 'T0';
  await evaluate(`(() => { const h=document.querySelector('app-atlas-globe'); const c=window.ng.getComponent(h); c.bridge.engine.applyTierChange('${target}'); return true; })()`);
  await sleep(900);
  const m = await medir();
  pasos.push({ ciclo: i, objetivo: target, ...m });
  console.log(
    `CICLO ${i} → ${target}: tier ${m.tier} geo ${m.geo} tex ${m.tex} prog ${m.programas} objetos ${m.objetosEscena} mallas ${m.mallasEscena} canvas ${m.canvasCount} heap ${m.heapMB}`
  );
}
out.ciclos = {
  inicial,
  pasos,
  deltas: {
    geo: pasos[pasos.length - 1].geo - inicial.geo,
    tex: pasos[pasos.length - 1].tex - inicial.tex,
    programas: pasos[pasos.length - 1].programas - inicial.programas,
    objetos: pasos[pasos.length - 1].objetosEscena - inicial.objetosEscena,
    nodos: pasos[pasos.length - 1].nodos - inicial.nodos,
    heapMB: +(pasos[pasos.length - 1].heapMB - inicial.heapMB).toFixed(1),
  },
  errores: consoleErrors.slice(),
};
console.log('DELTAS', JSON.stringify(out.ciclos.deltas));

// --- H-21 con selección y navegación activas: el cambio de perfil no debe
// perder el destino seleccionado, el nivel ni el marcador. ---
const antesSel = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  c.bridge.selectDestination(4);
  return { sel: c.bridge.destinationDiagnostics(), nav: c.bridge.navDiagnostics() };
})()`);
await sleep(600);
await evaluate(`(() => { const c=window.ng.getComponent(document.querySelector('app-atlas-globe')); c.bridge.engine.applyTierChange('T3'); return true; })()`);
await sleep(700);
const trasT3 = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  return { sel: c.bridge.destinationDiagnostics(), nav: c.bridge.navDiagnostics(), tier: c.bridge.engine.tier };
})()`);
await evaluate(`(() => { const c=window.ng.getComponent(document.querySelector('app-atlas-globe')); c.bridge.engine.applyTierChange('T0'); return true; })()`);
await sleep(700);
const trasT0 = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  return { sel: c.bridge.destinationDiagnostics(), nav: c.bridge.navDiagnostics(), tier: c.bridge.engine.tier };
})()`);
const dist = await evaluate(`(() => { const c=window.ng.getComponent(document.querySelector('app-atlas-globe')); return c.bridge.engine.camera.position.length(); })()`);
out.seleccion = { antesSel, trasT3, trasT0, distancia: +Number(dist).toFixed(4) };
console.log('SELECCIÓN', JSON.stringify(out.seleccion));

await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(
  join(OUT, 'datos', 'verificacion-live.json'),
  JSON.stringify(out, null, 2)
);
console.log(`Errores de consola: ${consoleErrors.length}`);
for (const e of consoleErrors.slice(0, 10)) console.log(' -', e);

ws.close();
chrome.kill();
