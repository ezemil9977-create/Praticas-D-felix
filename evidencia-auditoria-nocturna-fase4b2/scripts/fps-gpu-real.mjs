/**
 * Bloque G — FPS con GPU REAL (AMD Radeon 780M vía ANGLE D3D11, headless).
 *
 * Método:
 *  1. Cargar /seccion3 con el perfil forzado por emulación (ancho + núcleos).
 *  2. Medir en reposo: el motor solo dibuja cuando hay cambios (dirty).
 *  3. Medir en movimiento: se arrastra el globo de forma continua con eventos
 *     reales de ratón (CDP). Cada movimiento marca `dirty` y fuerza un dibujo,
 *     así que `renderer.info.render.frame` mide dibujos reales del motor.
 *  4. Se registran los intervalos de requestAnimationFrame y el incremento de
 *     `renderer.info.render.frame` para obtener FPS efectivos, frame time
 *     medio/p95/mín/máx.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9711);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROFILE = join(tmpdir(), `atlas-fps-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new',
  '--use-angle=d3d11',
  '--ignore-gpu-blocklist',
  '--enable-gpu-rasterization',
  // Sin tope de vsync: rAF mide la tasa real alcanzable, no 60 fps fijos.
  '--disable-gpu-vsync',
  '--disable-frame-rate-limit',
  '--hide-scrollbars',
  '--mute-audio',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  '--window-size=1920,1080',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank',
], { stdio: 'ignore' });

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
const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails?.text || 'exception');
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const GPU = await evaluate(`(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
  return gl ? {
    vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
    renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    version: gl.getParameter(gl.VERSION),
    maxTexture: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    timerQuery: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
  } : null;
})()`);

const TIERS = [
  { tier: 'T0', cores: 8 },
  { tier: 'T1', cores: 6 },
  { tier: 'T2', cores: 4 },
  { tier: 'T3', cores: 2 },
];

const setTime = async (m) => {
  await evaluate(`(() => {
    const d = document.querySelector('input.date');
    if (d) { d.value = '2026-12-13'; d.dispatchEvent(new Event('change', { bubbles: true })); }
    const s = document.querySelector('input.slider');
    if (s) { s.value = '${m}'; s.dispatchEvent(new Event('input', { bubbles: true })); }
    return true;
  })()`);
  await sleep(600);
};

const marco = () => evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const e = c.bridge.engine;
  return {
    frame: e.renderer.info.render.frame,
    calls: e.renderer.info.render.calls,
    triangles: e.renderer.info.render.triangles,
    geometries: e.renderer.info.memory.geometries,
    textures: e.renderer.info.memory.textures,
    programs: e.renderer.info.programs ? e.renderer.info.programs.length : null,
    pixelRatio: e.renderer.getPixelRatio(),
    buffer: { w: e.renderer.domElement.width, h: e.renderer.domElement.height },
  };
})()`);

/**
 * Mide N ms con arrastre continuo. Devuelve el ritmo real de fotogramas (rAF)
 * y los pases de render por fotograma (`info.render.frame`), que revela la
 * estructura del pipeline: escena + pases de bloom + composite.
 */
async function medirMovimiento(ms = 4000) {
  const centro = await evaluate(`(() => {
    const r = document.querySelector('canvas.atlas-canvas').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  })()`);
  const radio = Math.min(centro.w, centro.h) * 0.18;
  const antes = await marco();
  await evaluate(`(() => {
    window.__fps = { f0: window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine.renderer.info.render.frame, t0: performance.now(), d: [], last: 0 };
    const tick = (now) => {
      if (window.__fps.last) window.__fps.d.push(now - window.__fps.last);
      window.__fps.last = now;
      if (now - window.__fps.t0 < ${ms}) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: centro.x, y: centro.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: centro.x, y: centro.y, button: 'left', clickCount: 1 });
  const t0 = Date.now();
  let k = 0;
  while (Date.now() - t0 < ms) {
    const a = (k / 40) * Math.PI * 2;
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: centro.x + Math.cos(a) * radio,
      y: centro.y + Math.sin(a) * radio,
      button: 'left',
      buttons: 1,
    });
    k++;
    await sleep(16);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: centro.x, y: centro.y, button: 'left', clickCount: 1 });
  const despues = await marco();
  const medido = await evaluate(`(() => {
    const f = window.__fps;
    const e = window.ng.getComponent(document.querySelector('app-atlas-globe')).bridge.engine;
    const d = f.d.slice().sort((a, b) => a - b);
    const sum = d.reduce((a, b) => a + b, 0);
    return {
      muestras: d.length,
      duracionMs: Math.round(performance.now() - f.t0),
      medioMs: +(sum / d.length).toFixed(2),
      p95Ms: +d[Math.min(d.length - 1, Math.floor(d.length * 0.95))].toFixed(2),
      minMs: +d[0].toFixed(2),
      maxMs: +d[d.length - 1].toFixed(2),
      pases: e.renderer.info.render.frame - f.f0,
    };
  })()`);
  const nav = await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); return c.bridge.navDiagnostics(); })()`);
  const fps = 1000 / medido.medioMs;
  return {
    fpsMedio: +fps.toFixed(1),
    fpsMax: +(1000 / medido.minMs).toFixed(1),
    fpsMin: +(1000 / medido.maxMs).toFixed(1),
    frameTimeMedioMs: medido.medioMs,
    frameTimeP95Ms: medido.p95Ms,
    frameTimeMinMs: medido.minMs,
    frameTimeMaxMs: medido.maxMs,
    fotogramas: medido.muestras,
    pasesRender: medido.pases,
    pasesPorFotograma: +(medido.pases / Math.max(1, medido.muestras)).toFixed(2),
    duracionMs: medido.duracionMs,
    eventosRaton: k,
    antes: { calls: antes.calls, triangles: antes.triangles, geometries: antes.geometries, textures: antes.textures, pixelRatio: antes.pixelRatio, buffer: antes.buffer },
    despues: { calls: despues.calls, triangles: despues.triangles, geometries: despues.geometries, textures: despues.textures },
    navTrasArrastre: nav,
  };
}

/** Distribución de intervalos de rAF durante N ms (ritmo del compositor). */
async function medirRaf(ms = 2500) {
  return evaluate(`new Promise((resolve) => {
    const t = []; const t0 = performance.now();
    function f(now) {
      t.push(now);
      if (now - t0 < ${ms}) requestAnimationFrame(f);
      else {
        const d = [];
        for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]);
        d.sort((a, b) => a - b);
        const sum = d.reduce((a, b) => a + b, 0);
        resolve({
          muestras: d.length,
          medioMs: +(sum / d.length).toFixed(2),
          p95Ms: +d[Math.min(d.length - 1, Math.floor(d.length * 0.95))].toFixed(2),
          minMs: +d[0].toFixed(2),
          maxMs: +d[d.length - 1].toFixed(2),
          fps: +(1000 / (sum / d.length)).toFixed(1),
        });
      }
    }
    requestAnimationFrame(f);
  })`);
}

const out = { fecha: new Date().toISOString(), app: APP, gpu: GPU, metodo: 'arrastre continuo + renderer.info.render.frame', casos: [] };

for (const t of TIERS) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: t.cores });
  await send('Page.navigate', { url: `${APP}?g=${Date.now()}` });
  for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(1500);
  await setTime(720);
  const reposo = await medirRaf(2500);
  const movimiento = await medirMovimiento(4000);
  const info = await marco();
  out.casos.push({ perfil: t.tier, cores: t.cores, resolucion: '1920x1080', dpr: 1, estadoSolar: 'dia 12:00 UTC', reposo, movimiento, rendererInfo: info });
  console.log(t.tier, 'fps', movimiento.fpsMedio, '| frame medio', movimiento.frameTimeMedioMs, 'ms | p95', movimiento.frameTimeP95Ms, '| min', movimiento.fpsMin, '| pases/frame', movimiento.pasesPorFotograma);
}

// T0 de noche, para comparar el coste del halo nocturno
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Page.navigate', { url: `${APP}?g=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(1500);
await setTime(60);
const noche = await medirMovimiento(4000);
out.casos.push({ perfil: 'T0', cores: 8, resolucion: '1920x1080', dpr: 1, estadoSolar: 'noche 01:00 UTC', movimiento: noche });
console.log('T0 noche fps', noche.fpsMedio);

// T0 a DPR 2 (3456x1704 px de buffer): mide el margen de la GPU.
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: `${APP}?g=${Date.now()}` });
for (let i = 0; i < 150; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2000);
await setTime(720);
const dpr2 = await medirMovimiento(4000);
out.casos.push({ perfil: 'T0', cores: 8, resolucion: '1920x1080', dpr: 2, estadoSolar: 'dia 12:00 UTC', movimiento: dpr2, rendererInfo: await marco() });
console.log('T0 DPR2 fps', dpr2.fpsMedio, '| buffer', JSON.stringify(dpr2.antes.buffer));

out.erroresConsola = errores;
await mkdir(join(ROOT, 'datos'), { recursive: true });
await writeFile(join(ROOT, 'datos', 'fps-gpu-real.json'), JSON.stringify(out, null, 2));
console.log('GPU:', JSON.stringify(GPU));
ws.close(); chrome.kill();
