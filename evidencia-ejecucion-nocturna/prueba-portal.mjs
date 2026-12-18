/**
 * Prueba real en Chrome (headless con SwiftShader) del portal y la luz v2.
 * No sustituye una GPU ni un teléfono: mide el peor caso por software.
 *
 * Uso: node evidencia-ejecucion-nocturna/prueba-portal.mjs
 */
import { spawn } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:58410/seccion3';
const PORT = 9391;
const OUT = 'evidencia-ejecucion-nocturna';
const SHOTS = join(OUT, 'capturas');
const PROFILE = join(tmpdir(), `atlas-cdp-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await mkdir(SHOTS, { recursive: true });
if (!existsSync(CHROME)) {
  console.error('Chrome no encontrado');
  process.exit(1);
}

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--hide-scrollbars',
    '--mute-audio',
    '--use-gl=swiftshader',
    '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--window-size=1280,800',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

async function cdpTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch {
      /* aún arrancando */
    }
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}

const target = await cdpTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});
let seq = 0;
const pending = new Map();
const events = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(`${msg.error.message}`));
    else resolve(msg.result);
  } else if (msg.method) {
    events.push(msg);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

await send('Runtime.enable');
await send('Page.enable');
await send('Log.enable');

const exceptions = [];
const consoleErrors = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.method === 'Runtime.exceptionThrown') {
    exceptions.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
  }
  if (msg.method === 'Runtime.consoleAPICalled') {
    const text = msg.params.args?.map((a) => a.value ?? a.description).join(' ') || '';
    if (msg.params.type === 'error') consoleErrors.push(text);
    if (text.includes('[portal]')) console.log('APP', text);
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    consoleErrors.push(msg.params.entry.text);
  }
});

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval error');
  return r.result?.value;
};

const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(SHOTS, `${name}.png`), Buffer.from(r.data, 'base64'));
};

async function clickSelector(selector) {
  // Asegura que el elemento esté dentro del viewport antes de medir.
  await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    el?.scrollIntoView({ block: 'center', inline: 'center' });
  })()`);
  await sleep(300);
  const rect = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const inside = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight;
    return { x, y, w: r.width, h: r.height, inside, vh: innerHeight };
  })()`);
  if (!rect || rect.w < 2) throw new Error(`sin rect para ${selector}`);
  if (!rect.inside) throw new Error(`fuera del viewport: ${selector} (${rect.x},${rect.y} / ${rect.vh})`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  });
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  });
  return rect;
}

async function playDestination(name) {
  const found = await evaluate(`(() => {
    const item = [...document.querySelectorAll('.region-item')]
      .find((li) => li.textContent.includes(${JSON.stringify(name)}));
    const btn = item?.querySelector('.region-mini--play');
    if (!btn) return false;
    document.querySelectorAll('[data-cdp-target]').forEach((b) => b.removeAttribute('data-cdp-target'));
    btn.setAttribute('data-cdp-target', '1');
    btn.scrollIntoView({ block: 'center', inline: 'center' });
    return true;
  })()`);
  if (!found) throw new Error(`destino no encontrado: ${name}`);
  await sleep(350);
  return clickSelector('[data-cdp-target="1"]');
}

async function state() {
  return evaluate(`(() => {
    const root = document.querySelector('.immersive');
    const frame = document.querySelector('.immersive-frame');
    const video = document.querySelector('.immersive-video');
    const canvas = document.querySelector('.atlas-canvas');
    const portal = document.querySelector('.portal');
    const rings = document.querySelectorAll('.portal-ring').length;
    const parts = document.querySelectorAll('.portal-particle').length;
    const rays = document.querySelectorAll('.portal-rays line').length;
    const head = document.querySelector('.immersive-head');
    const controls = document.querySelector('.immersive-controls');
    const style = (el) => el ? getComputedStyle(el) : null;
    return {
      t: performance.now() / 1000,
      immersive: !!root,
      intro: root ? root.classList.contains('immersive--intro') : false,
      closing: root ? root.classList.contains('immersive--closing') : false,
      title: document.querySelector('.immersive-title')?.textContent?.trim() || null,
      phaseText: document.querySelector('.immersive-state')?.textContent?.trim() || null,
      portal: portal ? { display: style(portal).display, opacity: style(portal).opacity } : null,
      rings, parts, rays,
      ambientOpacity: document.querySelector('.immersive-ambient')
        ? Number(style(document.querySelector('.immersive-ambient')).opacity) : null,
      canvasInFrame: !!(frame && canvas && frame.contains(canvas)),
      canvasVisibility: canvas ? style(canvas).visibility : null,
      headOpacity: head ? Number(style(head).opacity) : null,
      controlsOpacity: controls ? Number(style(controls).opacity) : null,
      video: video ? {
        ready: video.readyState,
        paused: video.paused,
        ended: video.ended,
        time: +video.currentTime.toFixed(2),
        duration: +video.duration.toFixed(2) || 0,
        muted: video.muted,
        audioBytes: video.webkitAudioDecodedByteCount ?? null,
        w: video.videoWidth,
        h: video.videoHeight,
        clip: video.style.clipPath || '',
      } : null,
      previews: document.querySelectorAll('video[data-video-destino]').length,
      images: document.querySelectorAll('.portal-window').length,
      navZ: style(document.querySelector('.navbar'))?.zIndex || null,
      immersiveZ: root ? style(root).zIndex : null,
    };
  })()`);
}

/**
 * Estadística de una captura PNG (media y desviación de luminancia). Sirve
 * para demostrar que el canvas vuelve a pintar algo con contraste y no un
 * rectángulo negro tras restaurar el contexto.
 */
function pngStats(buf) {
  let off = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8) return null;
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!channels) return null;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  let p = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[p++];
    const rowIn = raw.subarray(p, p + stride);
    p += stride;
    const rowOut = out.subarray(y * stride, (y + 1) * stride);
    const prev = y ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? rowOut[x - channels] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= channels ? prev[x - channels] : 0;
      let v = rowIn[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const pa = Math.abs(b - c);
        const pb = Math.abs(a - c);
        const pc = Math.abs(a + b - 2 * c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) return null;
      rowOut[x] = v & 255;
    }
  }
  let n = 0;
  let sum = 0;
  let sum2 = 0;
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      const i = y * stride + x * channels;
      const l = 0.2126 * out[i] + 0.7152 * out[i + 1] + 0.0722 * out[i + 2];
      n++;
      sum += l;
      sum2 += l * l;
    }
  }
  const mean = sum / n;
  const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  return { width, height, mean: +mean.toFixed(2), std: +std.toFixed(2) };
}

/** Captura solo el canvas del globo y devuelve su estadística de luminancia. */
async function canvasStats(name) {
  const rect = await evaluate(`(() => {
    const c = document.querySelector('.stage canvas');
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.max(1, r.width), height: Math.max(1, r.height) };
  })()`);
  if (!rect) return null;
  const r = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { ...rect, scale: 1 },
    captureBeyondViewport: false,
  });
  const buf = Buffer.from(r.data, 'base64');
  await writeFile(join(SHOTS, `${name}.png`), buf);
  return { bytes: buf.length, ...pngStats(buf) };
}

/**
 * Un ciclo real de pérdida y restauración con WEBGL_lose_context: no se
 * simula el evento, lo provoca el propio controlador WebGL.
 */
async function contextCycle(tag) {
  const before = await canvasStats(`${tag}-antes`);
  const fpsBefore = await fps(1200);
  const setup = await evaluate(`(() => {
    const c = document.querySelector('.atlas-canvas');
    if (!c) return { ok: false, reason: 'sin canvas' };
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { ok: false, reason: 'sin contexto' };
    const ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) return { ok: false, reason: 'sin WEBGL_lose_context' };
    window.__atlasGl = gl;
    window.__atlasLoseExt = ext;
    window.__atlasCtxEvents = [];
    if (!window.__atlasCtxListeners) {
      window.__atlasCtxListeners = true;
      c.addEventListener('webglcontextlost', () => window.__atlasCtxEvents.push('lost'));
      c.addEventListener('webglcontextrestored', () => window.__atlasCtxEvents.push('restored'));
    }
    ext.loseContext();
    return { ok: true, version: gl.getParameter(gl.VERSION) };
  })()`);
  if (!setup?.ok) return { tag, setup, ok: false };

  const readState = () =>
    evaluate(`(() => {
      const c = document.querySelector('.atlas-canvas');
      const gl = window.__atlasGl;
      return {
        contextLost: gl ? gl.isContextLost() : null,
        canvases: document.querySelectorAll('canvas').length,
        atlasCanvases: document.querySelectorAll('.atlas-canvas').length,
        labels: document.querySelectorAll('.atlas-label').length,
        notice: document.querySelector('.notice')?.textContent?.trim() || null,
        events: window.__atlasCtxEvents.slice(),
      };
    })()`);

  let lostState = null;
  for (let i = 0; i < 25; i++) {
    await sleep(150);
    lostState = await readState();
    if (lostState.contextLost) break;
  }
  const lostShot = await snap(`${tag}-perdido`);
  await shot(`${tag}-perdido`);

  const restoreCall = await evaluate(`(() => {
    try { window.__atlasLoseExt.restoreContext(); return 'restore-called'; }
    catch (e) { return 'error: ' + String(e); }
  })()`);

  let restoredState = null;
  for (let i = 0; i < 60; i++) {
    await sleep(200);
    restoredState = await readState();
    if (restoredState.contextLost === false && restoredState.events.includes('restored')) break;
  }
  await sleep(1500);
  const after = await canvasStats(`${tag}-recuperado`);
  const fpsAfter = await fps(1200);
  const finalState = await readState();
  await shot(`${tag}-recuperado`);
  const finalSnap = await snap(`${tag}-recuperado`);

  return {
    tag,
    setup,
    before,
    fpsBefore,
    lost: { state: lostState, snapshot: lostShot },
    restoreCall,
    restored: restoredState,
    after,
    fpsAfter,
    final: finalState,
    finalSnapshot: finalSnap,
    // El canvas debe volver a pintar con contraste y no quedar negro.
    rendersAgain: !!after && after.mean > 3 && after.std > 8,
    ok:
      lostState?.contextLost === true &&
      lostState.events.includes('lost') &&
      restoreCall === 'restore-called' &&
      restoredState?.contextLost === false &&
      restoredState.events.includes('restored') &&
      finalState.canvases === 1 &&
      finalState.atlasCanvases === 1 &&
      finalState.labels > 0 &&
      !!after &&
      after.mean > 3 &&
      after.std > 8,
  };
}

async function fps(ms = 1200) {
  return evaluate(`new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();
    const step = () => {
      frames++;
      if (performance.now() - start < ${ms}) requestAnimationFrame(step);
      else resolve(Math.round((frames * 1000) / (performance.now() - start)));
    };
    requestAnimationFrame(step);
  })`);
}

const log = [];
const snap = async (label) => {
  const s = await state();
  log.push({ label, ...s });
  console.log(label.padEnd(22), JSON.stringify(s));
  return s;
};

try {
  await send('Page.navigate', { url: APP });
  await sleep(1500);
  for (let i = 0; i < 80; i++) {
    const ready = await evaluate(`!!document.querySelector('.stage canvas') || !!document.querySelector('.notice')`);
    if (ready) break;
    await sleep(250);
  }
  await sleep(1200);
  await shot('00-globo');
  await snap('globo');

  // Contar los 50 destinos con botón de vídeo.
  await evaluate(`document.querySelector('.regions-toggle')?.click()`);
  await sleep(300);
  const buttons = await evaluate(`document.querySelectorAll('.region-mini--play').length`);
  console.log('botones de vídeo:', buttons);
  // Cerrar el panel y volver arriba: las ventanas están en el escenario.
  await evaluate(`document.querySelector('.regions-toggle')?.click()`);
  await evaluate(`window.scrollTo(0, 0)`);
  await sleep(500);

  // Clic real en la primera ventana de vista previa del globo. Conserva el
  // gesto del usuario que exige la política de autoplay.
  const previewIds = await evaluate(`[...document.querySelectorAll('video[data-video-destino]')].map((v) => v.dataset.videoDestino)`);
  console.log('previews visibles:', JSON.stringify(previewIds));
  const previewSel = `video[data-video-destino="${previewIds[0]}"]`;
  const preRect = await evaluate(`(() => {
    const v = document.querySelector(${JSON.stringify(previewSel)});
    if (!v) return null;
    const r = v.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { x: r.x, y: r.y, w: r.width, h: r.height, top: el ? el.tagName + '.' + el.className : null, scroll: scrollY };
  })()`);
  console.log('preview rect:', JSON.stringify(preRect));
  const start = Date.now();
  await clickSelector(previewSel);
  await sleep(120);
  const dbg = await evaluate(`(() => ({
    immersive: !!document.querySelector('.immersive'),
    title: document.querySelector('.immersive-title')?.textContent?.trim() || null,
  }))()`);
  console.log('DBG apertura:', JSON.stringify(dbg), 'errores:', JSON.stringify(consoleErrors.slice(-3)), JSON.stringify(exceptions.slice(-3)));
  if (!dbg.immersive) throw new Error('la inmersión no abrió con la ventana de vista previa');

  const marks = [0.45, 1.2, 2.0, 2.8, 3.7, 4.6, 5.6];
  const names = ['01-nucleo', '02-sello', '03-manifestacion', '04-revelacion', '05-revelado', '06-material', '07-inmersivo'];
  for (let i = 0; i < marks.length; i++) {
    const wait = marks[i] * 1000 - (Date.now() - start);
    if (wait > 0) await sleep(wait);
    await snap(names[i]);
    await shot(names[i]);
  }
  const fpsPortal = await fps(1200);
  const mid = await snap('inmersivo');
  await shot('08-inmersivo-luz');

  // Cierre: primero se comprueba quién recibe el clic en el botón.
  const closeProbe = await evaluate(`(() => {
    const b = document.querySelector('.immersive-close');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { x: r.x, y: r.y, w: r.width, h: r.height, at: el ? el.tagName + '.' + el.className : null };
  })()`);
  console.log('close probe:', JSON.stringify(closeProbe));
  await clickSelector('.immersive-close');
  await sleep(500);
  await snap('09-cierre-500ms');
  await shot('09-cierre-500ms');
  await sleep(1800);
  const closed = await snap('10-cerrado');
  await shot('10-cerrado');
  await sleep(600);
  const after = await snap('11-globo-restaurado');

  // Ciclos cortos: abrir y cerrar a mitad del portal, con la misma ventana.
  for (let i = 0; i < 4; i++) {
    const win = await evaluate(`!!document.querySelector(${JSON.stringify(previewSel)})`);
    if (!win) await sleep(900);
    await clickSelector(previewSel);
    await sleep(500);
    await evaluate(`document.querySelector('.immersive-close')?.click()`);
    await sleep(1600);
  }
  await sleep(1800);
  const cycles = await snap('12-tras-4-ciclos');
  await shot('12-tras-4-ciclos');

  // Visibilidad: ocultar pestaña durante la reproducción.
  await clickSelector(previewSel);
  await sleep(3000);
  await evaluate(`(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  await sleep(400);
  const hidden = await snap('13-pestana-oculta');
  await evaluate(`(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  await sleep(450);
  await snap('14-pestana-visible');
  await evaluate(`document.querySelector('.immersive-close')?.click()`);
  await sleep(2400);

  // Audio real: Sídney está entre los siete destinos con pista. Se abre con
  // clic programático sobre su botón (la activación ya existe por el clic real
  // anterior) y se comprueban pista, tiempo y desbloqueo.
  if (!(await evaluate(`!!document.querySelector('.regions-body')`))) {
    await evaluate(`document.querySelector('.regions-toggle')?.click()`);
    await sleep(200);
  }
  await evaluate(`(() => {
    const item = [...document.querySelectorAll('.region-item')].find((li) => li.textContent.includes('Sídney'));
    item?.querySelector('.region-mini--play')?.click();
  })()`);
  await sleep(4200);
  const audio = await snap('16-audio-sidney');
  if (audio.video && audio.video.muted) {
    await evaluate(`document.querySelector('.immersive-sound')?.click()`);
    await sleep(900);
    await snap('17-audio-desbloqueado');
  }
  await shot('16-audio-sidney');
  await evaluate(`document.querySelector('.immersive-close')?.click()`);
  await sleep(2400);

  // Pérdida y restauración REALES del contexto WebGL con WEBGL_lose_context.
  // Dos ciclos seguidos: demuestra que no funciona solo la primera vez.
  await evaluate(`window.scrollTo(0, 0)`);
  await sleep(1200);
  const webglCycle1 = await contextCycle('15-contexto-ciclo1');
  await sleep(1000);
  const webglCycle2 = await contextCycle('15-contexto-ciclo2');
  const webgl = { cycle1: webglCycle1, cycle2: webglCycle2, ok: webglCycle1.ok && webglCycle2.ok };
  console.log('WEBGL', JSON.stringify({
    ok: webgl.ok,
    c1: { lost: webglCycle1.lost.state?.contextLost, restored: webglCycle1.restored?.contextLost, rendersAgain: webglCycle1.rendersAgain, fpsBefore: webglCycle1.fpsBefore, fpsAfter: webglCycle1.fpsAfter, canvases: webglCycle1.final?.canvases },
    c2: { lost: webglCycle2.lost.state?.contextLost, restored: webglCycle2.restored?.contextLost, rendersAgain: webglCycle2.rendersAgain, fpsBefore: webglCycle2.fpsBefore, fpsAfter: webglCycle2.fpsAfter, canvases: webglCycle2.final?.canvases },
  }));
  const lost = webglCycle1.lost.snapshot;

  const result = {
    ok:
      buttons === 50 &&
      mid.immersive &&
      !!mid.title &&
      mid.video?.paused === false &&
      mid.canvasInFrame &&
      mid.controlsOpacity > 0.5 &&
      after.immersive === false &&
      after.previews >= 1 &&
      cycles.immersive === false &&
      hidden.video?.paused === true &&
      webgl.ok &&
      exceptions.length === 0 &&
      consoleErrors.length === 0,
    buttons,
    fpsPortal,
    exceptions,
    consoleErrors,
    snapshots: log,
    hidden,
    lost,
    webgl,
  };
  await writeFile(join(OUT, 'resultado-portal.json'), JSON.stringify(result, null, 2));
  console.log('\nRESUMEN:', JSON.stringify({ ok: result.ok, buttons, fpsPortal, exceptions, consoleErrors }, null, 2));
} catch (error) {
  console.error('FALLO:', error);
  await writeFile(join(OUT, 'resultado-portal.json'), JSON.stringify({ error: String(error), exceptions, consoleErrors, snapshots: log }, null, 2));
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch { /* noop */ }
  chrome.kill();
  await sleep(500);
  await rm(PROFILE, { recursive: true, force: true }).catch(() => undefined);
}
