/**
 * Pruebas de la integración de audio de Atlas de Luz en Chrome real (CDP).
 * Salida: ../datos/pruebas-audio-chrome.json y ../capturas/*.png
 * Uso: node pruebas-audio-chrome.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://127.0.0.1:4200/seccion3';
const PORT = Number(process.env.CDP_PORT || 9896);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAPS = join(OUT, 'capturas');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(CAPS, { recursive: true });
await mkdir(join(OUT, 'datos'), { recursive: true });

const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--use-angle=d3d11',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--mute-audio',
    '--autoplay-policy=document-user-activation-required',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${join(tmpdir(), 'atlas-audio-' + Date.now())}`,
    '--window-size=1440,900',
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
    } catch {}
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
const consola = [];
const redFallos = [];
let faultMode = null;

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  }
  if (m.method === 'Runtime.exceptionThrown') {
    consola.push({
      tipo: 'exception',
      texto: String(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 300),
    });
  }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    consola.push({
      tipo: 'console.error',
      texto: m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 300),
    });
  }
  if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) {
    consola.push({
      tipo: `log.${m.params.entry.level}`,
      texto: String(m.params.entry.text || '').slice(0, 300),
      fuente: m.params.entry.url || '',
    });
  }
  if (m.method === 'Network.loadingFailed') {
    redFallos.push({ url: m.params.requestId, error: m.params.errorText, bloqueado: !!m.params.blockedReason });
  }
  if (m.method === 'Fetch.requestPaused') {
    const id = m.params.requestId;
    if (faultMode === '404') {
      void send('Fetch.fulfillRequest', {
        requestId: id,
        responseCode: 404,
        responseHeaders: [{ name: 'Content-Type', value: 'text/plain' }],
        body: Buffer.from('no encontrado').toString('base64'),
      }).catch(() => {});
    } else if (faultMode === 'formato') {
      void send('Fetch.fulfillRequest', {
        requestId: id,
        responseCode: 200,
        responseHeaders: [{ name: 'Content-Type', value: 'audio/mpeg' }],
        body: Buffer.from('esto no es un archivo de audio valido').toString('base64'),
      }).catch(() => {});
    } else {
      void send('Fetch.continueRequest', { requestId: id }).catch(() => {});
    }
  }
};

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'eval');
  return r.result?.value;
};

const key = async (k, code, vk, text) => {
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: k,
    code: code || k,
    windowsVirtualKeyCode: vk,
    nativeVirtualKeyCode: vk,
    ...(text ? { text } : {}),
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: k,
    code: code || k,
    windowsVirtualKeyCode: vk,
    nativeVirtualKeyCode: vk,
  });
};

const pressKey = async (name) => {
  if (name === 'Escape') return key('Escape', 'Escape', 27);
  if (name === 'Enter') return key('Enter', 'Enter', 13, '\r');
  if (name === 'Space') return key(' ', 'Space', 32, ' ');
  if (name === 'ArrowLeft') return key('ArrowLeft', 'ArrowLeft', 37);
  if (name === 'ArrowRight') return key('ArrowRight', 'ArrowRight', 39);
  throw new Error('tecla no soportada ' + name);
};

const rectOf = (selector, index = 0) =>
  evaluate(`(() => {
    const el = document.querySelectorAll(${JSON.stringify(selector)})[${index}];
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  })()`);

const realClick = async (selector, index = 0) => {
  const r = await rectOf(selector, index);
  if (!r) throw new Error('No existe ' + selector);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  return r;
};

const realTap = async (selector, index = 0) => {
  const r = await rectOf(selector, index);
  if (!r) throw new Error('No existe ' + selector);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return r;
};

const shot = async (name, clip) => {
  const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
  await writeFile(join(CAPS, name), Buffer.from(r.data, 'base64'));
};

const waitReady = async () => {
  for (let i = 0; i < 200; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage--ready') || !!document.querySelector('.fallback2d')`).catch(() => false);
    if (ok) break;
    await sleep(250);
  }
  await sleep(1300);
};

const waitFor = async (expression, timeoutMs = 8000, stepMs = 120) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const v = await evaluate(expression).catch(() => null);
    if (v) return v;
    await sleep(stepMs);
  }
  return null;
};

let docNode = null;
const axList = async (selector) => {
  if (!docNode) docNode = (await send('DOM.getDocument', { depth: 1 })).root.nodeId;
  const { nodeIds } = await send('DOM.querySelectorAll', { nodeId: docNode, selector });
  const result = [];
  for (const nodeId of nodeIds) {
    const { node } = await send('DOM.describeNode', { nodeId });
    const { nodes } = await send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
    const n = nodes[0];
    if (!n) continue;
    const props = {};
    for (const p of n.properties || []) props[p.name] = p.value?.value;
    result.push({ role: n.role?.value ?? null, name: n.name?.value ?? '', props, ignored: !!n.ignored });
  }
  return result;
};

const measureUi = () =>
  evaluate(`(() => {
    const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const rect = (sel) => { const el = document.querySelector(sel); if (!el || !vis(el)) return null; const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
    const solapa = (a, b) => a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
    const topbar = rect('.atlas-topbar');
    const panel = rect('#atlas-a11y-panel');
    const buttons = [...document.querySelectorAll('.atlas-topbar button')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { label: el.getAttribute('aria-label') || el.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) }; });
    const controls = [...document.querySelectorAll('#atlas-a11y-panel button, #atlas-a11y-panel input')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, name: el.getAttribute('aria-label') || el.textContent.trim().replace(/\\\\s+/g, ' ').slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; });
    const panelControlsOverflow = panel ? controls.filter((c) => c.l < panel.l - 1 || c.r > panel.r + 1 || c.t < panel.t - 1 || c.b > panel.b + 1).map((c) => c.name) : [];
    return {
      vw: innerWidth, vh: innerHeight, scrollW: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      topbar, panel,
      panelFits: panel ? panel.l >= 0 && panel.r <= innerWidth && panel.t >= 0 && panel.b <= innerHeight : false,
      panelControlsOverflow,
      botonesBarra: buttons,
      barraSolapa: buttons.some((a, i) => buttons.some((b, j) => j > i && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1)),
      controlesSonido: controls,
      menores44: controls.filter((c) => c.w < 44 || c.h < 44),
      panelSolapaBarra: solapa(panel, topbar),
      brandVisible: vis(document.querySelector('.brand-title')),
    };
  })()`);

// ── Instrumentación inyectada antes de cargar la aplicación ───────────────
const INSTRUMENT = `(() => {
  const Probe = { created: [], maxSimultaneous: 0, maxOverlapAmbienteVideo: 0 };
  window.__atlasAudioProbe = Probe;
  const RealAudio = window.Audio;
  function WrappedAudio(src) {
    const el = new RealAudio(src);
    Probe.created.push({ index: Probe.created.length, createdSrc: src, el });
    return el;
  }
  WrappedAudio.prototype = RealAudio.prototype;
  window.Audio = WrappedAudio;

  window.__snap = () => {
    const c = window.ng && ng.getComponent(document.querySelector('app-atlas-globe'));
    const els = Probe.created.map((r) => {
      const e = r.el;
      return {
        i: r.index, createdSrc: r.createdSrc, src: e.src, paused: e.paused, ended: e.ended,
        muted: e.muted, volume: Number(e.volume.toFixed(4)), currentTime: Number(e.currentTime.toFixed(2)),
        readyState: e.readyState, networkState: e.networkState, loop: e.loop,
        error: e.error ? e.error.code : null, decoded: typeof e.webkitAudioDecodedByteCount === 'number' ? e.webkitAudioDecodedByteCount : null,
      };
    });
    const active = els.filter((e) => !e.paused && !e.muted && e.volume > 0 && !e.ended);
    const diag = c ? c.audio.diagnostics() : null;
    return {
      path: location.pathname,
      diag,
      status: c ? c.audioStatusLabel() : null,
      error: c ? c.audio.error() : null,
      created: els.length,
      active,
      els,
      maxSimultaneous: Probe.maxSimultaneous,
      maxOverlapAmbienteVideo: Probe.maxOverlapAmbienteVideo,
    };
  };

  window.__measureActive = async () => {
    const rec = Probe.created.filter((r) => !r.el.paused && !r.el.muted && r.el.volume > 0 && !r.el.ended).pop();
    if (!rec) return { active: false };
    const el = rec.el;
    const before = {
      src: el.src, volume: Number(el.volume.toFixed(4)), paused: el.paused,
      currentTime: Number(el.currentTime.toFixed(2)),
      decoded: typeof el.webkitAudioDecodedByteCount === 'number' ? el.webkitAudioDecodedByteCount : null,
      readyState: el.readyState,
    };
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!window.__atlasCtx) window.__atlasCtx = new Ctx();
      await window.__atlasCtx.resume();
      if (!window.__atlasAnalysers) { window.__atlasAnalysers = new WeakMap(); window.__atlasSources = new WeakMap(); }
      let an = window.__atlasAnalysers.get(el);
      if (!an) {
        let src = window.__atlasSources.get(el);
        if (!src) { src = window.__atlasCtx.createMediaElementSource(el); window.__atlasSources.set(el, src); }
        an = window.__atlasCtx.createAnalyser();
        an.fftSize = 2048;
        an.smoothingTimeConstant = 0;
        src.connect(an);
        an.connect(window.__atlasCtx.destination);
        window.__atlasAnalysers.set(el, an);
      }
      await new Promise((r) => setTimeout(r, 500));
      const buf = new Float32Array(an.fftSize);
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      let peak = 0;
      for (const v of buf) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
      return {
        active: true, ctxState: window.__atlasCtx.state,
        rms: Number(Math.sqrt(sum / buf.length).toFixed(6)), peak: Number(peak.toFixed(6)),
        before,
        after: { currentTime: Number(el.currentTime.toFixed(2)), decoded: typeof el.webkitAudioDecodedByteCount === 'number' ? el.webkitAudioDecodedByteCount : null, paused: el.paused },
      };
    } catch (err) {
      await new Promise((r) => setTimeout(r, 500));
      return {
        active: true, analyserError: String(err), before,
        after: { currentTime: Number(el.currentTime.toFixed(2)), decoded: typeof el.webkitAudioDecodedByteCount === 'number' ? el.webkitAudioDecodedByteCount : null, paused: el.paused },
      };
    }
  };

  setInterval(() => {
    let ambient = 0;
    for (const r of Probe.created) {
      const e = r.el;
      if (!e.paused && !e.muted && e.volume > 0 && !e.ended) ambient++;
    }
    if (ambient > Probe.maxSimultaneous) Probe.maxSimultaneous = ambient;
    let video = 0;
    for (const v of document.querySelectorAll('video')) {
      if (!v.paused && !v.muted && v.volume > 0 && !v.ended) video++;
    }
    if (ambient > 0 && video > 0) Probe.maxOverlapAmbienteVideo = Math.max(Probe.maxOverlapAmbienteVideo, 1);
  }, 40);
})();`;

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
await send('Accessibility.enable');
await send('DOM.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const R = { fecha: new Date().toISOString(), app: APP, navegador: 'Chrome headless con audio silenciado (--mute-audio), política de autoplay real', resultados: {} };
const ok = (name, pass, data) => {
  R.resultados[name] = { ok: !!pass, datos: data };
  return !!pass;
};
const reload = async (tag) => {
  await send('Page.navigate', { url: `${APP}?audio=${tag}-${Date.now()}` });
  await waitReady();
};
const snap = () => evaluate('window.__snap()');
const diag = () => evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return c ? c.audio.diagnostics() : null; })()`);
const status = () => evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return c ? c.audioStatusLabel() : null; })()`);
const audioUrlOk = (e) => e.src.includes('/media/atlas/audio/');

// ═══ 1. Sin gesto no suena nada; primer gesto válido activa el Mundo ═══════
await reload('inicio');
const inicial = await snap();
ok('sin-gesto-no-suena', inicial.created === 0 && inicial.diag && !inicial.diag.playing && inicial.status.includes('Pulsa en la página'), inicial);

// Gesto real sobre el globo (centro del canvas, lejos de controles).
const canvasRect = await rectOf('.stage canvas');
if (!canvasRect) throw new Error('No hay canvas del globo');
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: canvasRect.x, y: canvasRect.y });
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: canvasRect.x, y: canvasRect.y, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: canvasRect.x, y: canvasRect.y, button: 'left', clickCount: 1 });
await waitFor(`window.__snap().diag && window.__snap().diag.playing`, 5000);
await sleep(1200);
const activado = await snap();
const medicionMundo = await evaluate('window.__measureActive()');
ok(
  'activacion-manual-primer-gesto',
  activado.created === 1 &&
    activado.diag.playing &&
    activado.diag.currentTrackId === 'mundo-brisa' &&
    activado.active.length === 1 &&
    audioUrlOk(activado.active[0]) &&
    activado.active[0].loop === true &&
    Math.abs(activado.active[0].volume - 0.216) < 0.01 &&
    activado.active[0].readyState >= 2 &&
    (medicionMundo.rms > 0 || (medicionMundo.after && medicionMundo.after.currentTime > medicionMundo.before.currentTime)),
  { activado, medicionMundo }
);
await shot('01-mundo-activo-escritorio.png');

// ═══ 2. Panel de sonido: controles, accesibilidad y tamaños ═══════════════
await realClick('.atlas-a11y-btn');
await sleep(500);
const panelAbierto = await evaluate(`({ abierto: !!document.querySelector('#atlas-a11y-panel'), titulo: document.querySelector('.atlas-a11y-panel .a11y-panel-title')?.textContent?.trim(), texto: document.querySelector('.audio-section')?.textContent?.replace(/\\s+/g,' ').trim().slice(0,240), switchRole: document.querySelector('.audio-switch')?.getAttribute('role'), switchChecked: document.querySelector('.audio-switch')?.getAttribute('aria-checked'), switchLabelledby: document.querySelector('.audio-switch')?.getAttribute('aria-labelledby'), masterLabel: document.querySelector('#atlas-audio-master')?.getAttribute('aria-label'), ambientLabel: document.querySelector('#atlas-audio-ambient')?.getAttribute('aria-label'), stopText: document.querySelector('.audio-stop')?.textContent?.trim() })`);
const axPanel = await axList('#atlas-a11y-panel button, #atlas-a11y-panel input');
const uiEscritorio = await measureUi();
ok(
  'panel-controles-y-accesibilidad',
  panelAbierto.abierto &&
    panelAbierto.switchRole === 'switch' &&
    panelAbierto.switchChecked === 'true' &&
    panelAbierto.masterLabel === 'Volumen general' &&
    panelAbierto.ambientLabel === 'Volumen ambiental' &&
    panelAbierto.stopText === 'Detener sonido' &&
    axPanel.some((x) => x.role === 'switch' && x.name === 'Sonido ambiental' && x.props.checked === 'true') &&
    axPanel.some((x) => x.name === 'Volumen general') &&
    axPanel.some((x) => x.name === 'Volumen ambiental') &&
    axPanel.some((x) => x.role === 'button' && x.name === 'Detener sonido') &&
    uiEscritorio.panelFits &&
    uiEscritorio.panelControlsOverflow.length === 0 &&
    uiEscritorio.menores44.length === 0 &&
    !uiEscritorio.panelSolapaBarra,
  { panelAbierto, axPanel, uiEscritorio }
);
await shot('02-panel-sonido-escritorio.png', { x: 880, y: 0, width: 560, height: 640 });

// ═══ 3. Volumen general y ambiental sin reiniciar ══════════════════════════
const antesVol = await snap();
await evaluate(`(() => { const m = document.querySelector('#atlas-audio-master'); m.value = '50'; m.dispatchEvent(new Event('input', { bubbles: true })); const a = document.querySelector('#atlas-audio-ambient'); a.value = '40'; a.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await sleep(500);
const trasVol = await snap();
const guardadoVol = await evaluate(`({ master: sessionStorage.getItem('atlas-audio-volumen-general'), ambient: sessionStorage.getItem('atlas-audio-volumen-ambiental'), masterVal: document.querySelector('#atlas-audio-master')?.value, ambientVal: document.querySelector('#atlas-audio-ambient')?.value })`);
ok(
  'ajuste-volumen-sin-reiniciar',
  trasVol.diag.masterVolume === 0.5 &&
    trasVol.diag.ambientVolume === 0.4 &&
    trasVol.created === antesVol.created &&
    Math.abs(trasVol.active[0].volume - 0.5 * 0.4 * 0.45) < 0.01 &&
    guardadoVol.master === '0.5' &&
    guardadoVol.ambient === '0.4',
  { antes: antesVol.diag, despues: trasVol.diag, volumenElemento: trasVol.active[0]?.volume, guardadoVol }
);

// ═══ 4. Silencio global y reactivación ════════════════════════════════════
await realClick('.audio-switch');
await sleep(900);
const silencio = await snap();
const estadoSilencio = await evaluate(`({ checked: document.querySelector('.audio-switch')?.getAttribute('aria-checked'), texto: document.querySelector('.audio-switch')?.textContent?.trim(), sesion: sessionStorage.getItem('atlas-audio-activo'), status: document.querySelector('.audio-status')?.textContent?.trim() })`);
ok(
  'silencio-global',
  !silencio.diag.playing &&
    silencio.diag.enabled === false &&
    silencio.active.length === 0 &&
    silencio.els[0].paused === true &&
    silencio.els[0].src === '' &&
    estadoSilencio.checked === 'false' &&
    estadoSilencio.sesion === '0' &&
    estadoSilencio.status.includes('Sonido desactivado'),
  { silencio, estadoSilencio }
);
await realClick('.audio-switch');
await waitFor(`window.__snap().diag && window.__snap().diag.playing`, 4000);
await sleep(1300);
const reactivado = await snap();
ok(
  'reactivacion-manual',
  reactivado.diag.enabled === true &&
    reactivado.diag.playing &&
    reactivado.active.length === 1 &&
    reactivado.active[0].src.includes('mundo-brisa') &&
    Math.abs(reactivado.active[0].volume - 0.5 * 0.4 * 0.45) < 0.01 &&
    reactivado.maxSimultaneous <= 1,
  { reactivado }
);

// ═══ 5. Cambio de ambiente Mundo → País Chile (fundido y liberación) ══════
const antesChile = await snap();
await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).goToCountry('Chile')`);
await waitFor(`window.__snap().diag && window.__snap().diag.currentTrackId === 'chile-desierto-viento' && window.__snap().diag.playing`, 5000);
await sleep(1400);
const chile = await snap();
const medicionChile = await evaluate('window.__measureActive()');
const oldChile = chile.els[antesChile.created - 1];
ok(
  'cambio-ambiente-mundo-chile',
  chile.diag.currentTrackId === 'chile-desierto-viento' &&
    chile.status.includes('Reproduciendo: Viento del desierto de Chile') &&
    chile.created === antesChile.created + 1 &&
    oldChile && oldChile.paused && oldChile.src === '' &&
    chile.active.length === 1 &&
    chile.active[0].src.includes('chile-desierto-viento') &&
    Math.abs(chile.active[0].volume - 0.5 * 0.4 * 0.5) < 0.01 &&
    chile.maxSimultaneous <= 1 &&
    medicionChile.active &&
    (medicionChile.rms > 0 || (medicionChile.after && medicionChile.after.currentTime > medicionChile.before.currentTime)),
  { antes: antesChile.diag, chile: chile.diag, creados: chile.created, oldChile, activos: chile.active, maxSimultaneo: chile.maxSimultaneous, medicionChile }
);
await shot('03-pais-chile-sonido.png', { x: 860, y: 0, width: 580, height: 640 });

// ═══ 6. Cambio de destino (mismo país, no reinicia) y de país sin pista ═══
const antesDestino = await snap();
await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).focusDestino(10)`);
await sleep(700);
const destino = await snap();
const destinoMismo = destino.created === antesDestino.created && destino.diag.currentTrackId === 'chile-desierto-viento' && destino.diag.playing;
await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).goToCountry('Australia')`);
await waitFor(`window.__snap().diag && window.__snap().diag.currentTrackId === 'mundo-brisa' && window.__snap().diag.playing`, 5000);
await sleep(1300);
const australia = await snap();
const oldChile2 = australia.els[destino.created - 1];
ok(
  'cambio-destino-y-pais-sin-pista',
  destinoMismo &&
    australia.diag.currentTrackId === 'mundo-brisa' &&
    australia.created === destino.created + 1 &&
    oldChile2 && oldChile2.paused && oldChile2.src === '' &&
    australia.active.length === 1 &&
    australia.active[0].src.includes('mundo-brisa') &&
    australia.maxSimultaneous <= 1,
  { destino: destino.diag, creadoTrasDestino: destino.created, australia: australia.diag, creados: australia.created, oldChile2, activos: australia.active, maxSimultaneo: australia.maxSimultaneous }
);

// ═══ 7. Navegación con ESC (panel, país → mundo) sin romper el audio ═══════
const panelAntesEsc = await evaluate(`!!document.querySelector('#atlas-a11y-panel')`);
await pressKey('Escape');
await sleep(400);
const panelTrasEsc = await evaluate(`({ panel: !!document.querySelector('#atlas-a11y-panel'), a11y: ng.getComponent(document.querySelector('app-atlas-globe')).a11yOpen() })`);
const audioTrasEscPanel = await diag();
// Ir a país con panel abierto y usar Escape dos veces.
await evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); c.goToCountry('Chile'); c.setPanelTab('lugares'); })()`);
await sleep(300);
await pressKey('Escape');
await sleep(300);
const trasPrimerEsc = await evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return { level: c.navLevel(), deck: c.deckCollapsed() }; })()`);
await pressKey('Escape');
await sleep(300);
const trasSegundoEsc = await evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return { level: c.navLevel(), country: c.navCountry() }; })()`);
await waitFor(`window.__snap().diag && window.__snap().diag.currentTrackId === 'mundo-brisa' && window.__snap().diag.playing`, 5000);
await sleep(1300);
const audioTrasEscPais = await snap();
ok(
  'navegacion-esc',
  panelAntesEsc &&
    !panelTrasEsc.panel &&
    !panelTrasEsc.a11y &&
    audioTrasEscPanel.playing &&
    trasPrimerEsc.level === 'country' &&
    trasPrimerEsc.deck === true &&
    trasSegundoEsc.level === 'world' &&
    audioTrasEscPais.diag.currentTrackId === 'mundo-brisa' &&
    audioTrasEscPais.active.length === 1,
  { panelAntesEsc, panelTrasEsc, audioTrasEscPanel, trasPrimerEsc, trasSegundoEsc, audioTrasEscPais: audioTrasEscPais.diag }
);

// ═══ 8. Pestaña oculta y visible ══════════════════════════════════════════
await evaluate(`(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); })()`);
await sleep(500);
const oculta = await snap();
const ocultaVideo = await evaluate(`(() => { const e = window.__atlasAudioProbe.created.at(-1).el; return { paused: e.paused, src: e.src, volume: e.volume }; })()`);
await evaluate(`(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); })()`);
await waitFor(`window.__snap().diag && window.__snap().diag.playing`, 5000);
await sleep(1300);
const visible = await snap();
ok(
  'pestana-oculta-y-visible',
  !oculta.diag.playing &&
    oculta.active.length === 0 &&
    ocultaVideo.paused === true &&
    ocultaVideo.src === '' &&
    oculta.diag.totalElements === 0 &&
    visible.diag.playing &&
    visible.active.length === 1 &&
    visible.diag.currentTrackId === 'mundo-brisa' &&
    visible.maxSimultaneous <= 1,
  { oculta: oculta.diag, ocultaVideo, visible: visible.diag, activosVisibles: visible.active, maxSimultaneo: visible.maxSimultaneous }
);

// ═══ 9. Reproducción repetida (varios ciclos sin duplicar) ═════════════════
const antesCiclos = await snap();
for (let i = 0; i < 3; i++) {
  await realClick('.atlas-a11y-btn');
  await sleep(150);
  await realClick('.audio-switch');
  await sleep(120);
  await realClick('.audio-switch');
  await sleep(150);
  await realClick('.atlas-a11y-btn');
  await sleep(100);
}
await waitFor(`window.__snap().diag && window.__snap().diag.playing`, 4000);
await sleep(1500);
const trasCiclos = await snap();
ok(
  'reproduccion-repetida-sin-duplicados',
  trasCiclos.diag.playing &&
    trasCiclos.active.length === 1 &&
    trasCiclos.maxSimultaneous <= 1 &&
    trasCiclos.created >= antesCiclos.created,
  { antes: antesCiclos.diag, tras: trasCiclos.diag, creados: trasCiclos.created, maxSimultaneo: trasCiclos.maxSimultaneous }
);

// ═══ 10. Portal inmersivo: entrada, vídeo con su audio, fin y salida ══════
const antesInmersion = await snap();
await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).focusDestino(40)`);
await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).focusSelectedDestino()`);
await sleep(600);
await realClick('.selecteddest-btn--play');
await waitFor(`!!document.querySelector('.immersive-video') && !document.querySelector('.immersive-video').paused`, 15000);
await sleep(800);
// Si el navegador dejó el vídeo silenciado, desbloquear con clic real en su botón.
const videoMuted = await evaluate(`document.querySelector('.immersive-video')?.muted`);
if (videoMuted) {
  await realClick('.immersive-sound');
  await sleep(900);
}
const enInmersion = await snap();
const videoState = () =>
  evaluate(`(() => { const v = document.querySelector('.immersive-video'); if (!v) return null; return { paused: v.paused, muted: v.muted, ended: v.ended, currentTime: Number(v.currentTime.toFixed(2)), duration: Number.isFinite(v.duration) ? Number(v.duration.toFixed(2)) : null, readyState: v.readyState, decoded: typeof v.webkitAudioDecodedByteCount === 'number' ? v.webkitAudioDecodedByteCount : null, error: v.error ? v.error.code : null, videosEnDom: document.querySelectorAll('video').length }; })()`);
const videoAlInicio = await videoState();
await shot('04-inmersivo-ambiente-apartado.png');
const finVideo = await waitFor(`(() => { const v = document.querySelector('.immersive-video'); return v && v.ended ? true : null; })()`, 30000);
await sleep(500);
const videoAlFinal = await videoState();
const enInmersionFinal = await snap();
await pressKey('Escape');
await waitFor(`!document.querySelector('.immersive') && window.__snap().diag && window.__snap().diag.playing`, 12000);
await sleep(1400);
const trasCerrar = await snap();
const videoTrasCerrar = await videoState();
ok(
  'portal-inmersivo-coordinacion',
  antesInmersion.diag.playing &&
    enInmersion.diag.playing === false &&
    enInmersion.active.length === 0 &&
    enInmersion.diag.totalElements === 0 &&
    videoAlInicio &&
    !videoAlInicio.paused &&
    videoAlInicio.muted === false &&
    videoAlInicio.videosEnDom === 1 &&
    !!finVideo &&
    videoAlFinal &&
    videoAlFinal.ended === true &&
    enInmersionFinal.diag.playing === false &&
    trasCerrar.diag.playing === true &&
    trasCerrar.active.length === 1 &&
    trasCerrar.active[0].src.includes('mundo-brisa') &&
    trasCerrar.created > antesInmersion.created &&
    videoTrasCerrar === null &&
    trasCerrar.maxSimultaneous <= 1 &&
    trasCerrar.maxOverlapAmbienteVideo === 0,
  {
    antes: antesInmersion.diag,
    enInmersion: enInmersion.diag,
    activosEnInmersion: enInmersion.active,
    videoAlInicio,
    finVideo: !!finVideo,
    videoAlFinal,
    enInmersionFinal: enInmersionFinal.diag,
    trasCerrar: trasCerrar.diag,
    activosTrasCerrar: trasCerrar.active,
    videoTrasCerrar,
    maxSimultaneo: trasCerrar.maxSimultaneous,
    maxSolapeAmbienteVideo: trasCerrar.maxOverlapAmbienteVideo,
  }
);

// ═══ 11. Cambio de ruta: salir de /seccion3 libera todo ═══════════════════
const antesRuta = await snap();
await evaluate(`document.querySelector('a.logo').click()`);
await waitFor(`location.pathname !== '/seccion3'`, 6000);
await sleep(800);
const trasRuta = await evaluate(`(() => { const p = window.__atlasAudioProbe; const host = document.querySelector('app-atlas-globe'); const c = host ? window.ng.getComponent(host) : null; const els = p.created.map((r) => ({ src: r.el.src, paused: r.el.paused, volume: r.el.volume })); return { path: location.pathname, comp: !!c, created: els.length, activos: p.created.filter((r) => !r.el.paused && r.el.volume > 0).length, todosPausadosYLiberados: els.every((e) => e.paused && e.src === ''), els }; })()`);
ok(
  'cambio-ruta-liberacion',
  trasRuta.path !== '/seccion3' && !trasRuta.comp && trasRuta.activos === 0 && trasRuta.todosPausadosYLiberados,
  { antes: antesRuta.diag, trasRuta }
);

// ═══ 12. Teclado: abrir panel, interruptor y sliders; Escape cierra ═══════
await reload('teclado');
await evaluate(`document.querySelector('.atlas-a11y-btn').focus()`);
await pressKey('Enter');
await sleep(500);
const panelTeclado = await evaluate(`!!document.querySelector('#atlas-a11y-panel')`);
await evaluate(`document.querySelector('.audio-switch').focus()`);
await pressKey('Space');
await sleep(700);
const trasEspacio1 = await evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return { enabled: c.audio.enabled(), checked: document.querySelector('.audio-switch')?.getAttribute('aria-checked'), playing: c.audio.playing() }; })()`);
await pressKey('Space');
await waitFor(`window.__snap().diag && window.__snap().diag.playing`, 4000);
await sleep(400);
const trasEspacio2 = await evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return { enabled: c.audio.enabled(), checked: document.querySelector('.audio-switch')?.getAttribute('aria-checked'), playing: c.audio.playing() }; })()`);
await evaluate(`document.querySelector('#atlas-audio-master').focus()`);
const masterAntes = await evaluate(`Number(document.querySelector('#atlas-audio-master').value)`);
await pressKey('ArrowLeft');
await pressKey('ArrowLeft');
await sleep(300);
const masterDespues = await evaluate(`({ valor: Number(document.querySelector('#atlas-audio-master').value), volumen: ng.getComponent(document.querySelector('app-atlas-globe')).audio.masterVolume(), sesion: sessionStorage.getItem('atlas-audio-volumen-general') })`);
await evaluate(`document.querySelector('#atlas-audio-ambient').focus()`);
const ambientAntes = await evaluate(`Number(document.querySelector('#atlas-audio-ambient').value)`);
await pressKey('ArrowRight');
await sleep(300);
const ambientDespues = await evaluate(`({ valor: Number(document.querySelector('#atlas-audio-ambient').value), volumen: ng.getComponent(document.querySelector('app-atlas-globe')).audio.ambientVolume(), sesion: sessionStorage.getItem('atlas-audio-volumen-ambiental') })`);
await pressKey('Escape');
await sleep(300);
const panelTrasEscTeclado = await evaluate(`({ panel: !!document.querySelector('#atlas-a11y-panel'), playing: ng.getComponent(document.querySelector('app-atlas-globe')).audio.playing() })`);
ok(
  'navegacion-teclado',
  panelTeclado &&
    trasEspacio1.enabled === false &&
    trasEspacio1.checked === 'false' &&
    !trasEspacio1.playing &&
    trasEspacio2.enabled === true &&
    trasEspacio2.playing &&
    masterDespues.valor === masterAntes - 10 &&
    Math.abs(masterDespues.volumen - (masterAntes - 10) / 100) < 0.001 &&
    masterDespues.sesion === String(masterDespues.volumen) &&
    ambientDespues.valor === ambientAntes + 5 &&
    Math.abs(ambientDespues.volumen - (ambientAntes + 5) / 100) < 0.001 &&
    !panelTrasEscTeclado.panel &&
    panelTrasEscTeclado.playing,
  { panelTeclado, trasEspacio1, trasEspacio2, masterAntes, masterDespues, ambientAntes, ambientDespues, panelTrasEscTeclado }
);

// ═══ 13. Móvil (390×844): activación táctil, panel y tamaños ══════════════
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await reload('movil');
const movilInicial = await snap();
await realTap('.atlas-a11y-btn');
await sleep(600);
const panelMovil = await evaluate(`({ abierto: !!document.querySelector('#atlas-a11y-panel') })`);
const uiMovil = await measureUi();
await shot('05-movil-panel-sonido.png');
const enMovil = await snap();
await realTap('.audio-switch');
await sleep(800);
const movilOff = await evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return { enabled: c.audio.enabled(), playing: c.audio.playing(), activos: window.__snap().active.length }; })()`);
await realTap('.audio-switch');
await waitFor(`window.__snap().diag && window.__snap().diag.playing`, 4000);
await sleep(1300);
const movilOn = await snap();
const movilMedicion = await evaluate('window.__measureActive()');
ok(
  'navegacion-movil',
  movilInicial.created === 0 &&
    panelMovil.abierto &&
    uiMovil.vw === 390 &&
    uiMovil.scrollW <= 391 &&
    uiMovil.panelFits &&
    uiMovil.panelControlsOverflow.length === 0 &&
    uiMovil.menores44.length === 0 &&
    !uiMovil.barraSolapa &&
    enMovil.diag &&
    enMovil.diag.playing &&
    movilOff.enabled === false &&
    !movilOff.playing &&
    movilOff.activos === 0 &&
    movilOn.diag.playing &&
    movilOn.active.length === 1 &&
    movilOn.active[0].src.includes('mundo-brisa') &&
    movilOn.maxSimultaneous <= 1 &&
    movilMedicion.active &&
    (movilMedicion.rms > 0 || (movilMedicion.after && movilMedicion.after.currentTime > movilMedicion.before.currentTime)),
  { movilInicial: movilInicial.diag, panelMovil, uiMovil, enMovil: enMovil.diag, movilOff, movilOn: movilOn.diag, activos: movilOn.active, maxSimultaneo: movilOn.maxSimultaneous, movilMedicion }
);
await send('Emulation.setTouchEmulationEnabled', { enabled: false });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

// ═══ 14. Fallos de carga: 404 (audio inexistente) y formato no compatible ═
const consolaAntesFallos = consola.length;
const faultTest = async (mode, pattern, tag) => {
  await send('Fetch.enable', { patterns: [{ urlPattern: pattern, requestStage: 'Request' }] });
  faultMode = mode;
  await reload('fallo-' + tag);
  const canvas = await rectOf('.stage canvas');
  if (canvas) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: canvas.x, y: canvas.y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: canvas.x, y: canvas.y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: canvas.x, y: canvas.y, button: 'left', clickCount: 1 });
  }
  if (mode === '404') {
    await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).goToCountry('Chile')`);
  }
  await sleep(2200);
  const s = await snap();
  const st = await status();
  const compOk = await evaluate(`!!ng.getComponent(document.querySelector('app-atlas-globe'))`);
  faultMode = null;
  await send('Fetch.disable');
  return { s, st, compOk };
};
const fallo404 = await faultTest('404', '*chile-desierto-viento.mp3*', '404');
ok(
  'fallo-audio-inexistente-404',
  fallo404.s.diag &&
    fallo404.s.diag.unavailable === true &&
    fallo404.s.diag.playing === false &&
    fallo404.s.error === 'No se pudo cargar el sonido.' &&
    fallo404.s.active.length === 0 &&
    fallo404.st.includes('No se pudo cargar el sonido') &&
    fallo404.compOk === true,
  { diag: fallo404.s.diag, error: fallo404.s.error, status: fallo404.st, elementos: fallo404.s.els }
);
const falloFormato = await faultTest('formato', '*mundo-brisa.mp3*', 'formato');
ok(
  'fallo-formato-no-compatible',
  falloFormato.s.diag &&
    falloFormato.s.diag.unavailable === true &&
    falloFormato.s.diag.playing === false &&
    falloFormato.s.error === 'No se pudo cargar el sonido.' &&
    falloFormato.s.active.length === 0 &&
    falloFormato.st.includes('No se pudo cargar el sonido') &&
    falloFormato.compOk === true,
  { diag: falloFormato.s.diag, error: falloFormato.s.error, status: falloFormato.st, elementos: falloFormato.s.els }
);
await reload('final');
const finalLimpio = await snap();
ok(
  'recuperacion-tras-fallos',
  finalLimpio.diag && finalLimpio.diag.enabled && finalLimpio.diag.unavailable === false && !finalLimpio.diag.playing,
  { diag: finalLimpio.diag }
);

// Consola: los fallos inducidos 404/formato pueden registrar errores de red esperados.
const erroresRedEsperados = consola.slice(consolaAntesFallos).filter((c) => /404|Failed to load resource|NotSupportedError|DEMUXER|FFmpeg|media resource|audio/i.test(c.texto));
const erroresNoEsperados = consola.filter((c) => !erroresRedEsperados.includes(c));
R.consola = {
  total: consola.length,
  erroresNoEsperados,
  erroresRedEsperadosDuranteFallos: erroresRedEsperados,
};
const fallos = Object.entries(R.resultados).filter(([, v]) => !v.ok).map(([k]) => k);
R.resumen = { total: Object.keys(R.resultados).length, ok: Object.keys(R.resultados).length - fallos.length, fallos, consolaNoEsperada: erroresNoEsperados.length };
await writeFile(join(OUT, 'datos', 'pruebas-audio-chrome.json'), JSON.stringify(R, null, 2) + '\n');
console.log(JSON.stringify(R.resumen, null, 2));
if (erroresNoEsperados.length) console.log('CONSOLA NO ESPERADA:', erroresNoEsperados.slice(0, 5));
for (const f of fallos) console.log('FALLO:', f, JSON.stringify(R.resultados[f].datos).slice(0, 700));
try { ws.close(); } catch {}
chrome.kill();
process.exit(fallos.length === 0 ? 0 : 1);
