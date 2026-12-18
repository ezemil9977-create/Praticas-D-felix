/**
 * Prueba de emulación móvil (390×844, DPR 2) y de movimiento reducido.
 * No es un teléfono físico: mide lo que el navegador emula.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:50062/seccion3';
const OUT = 'evidencia-ejecucion-nocturna/capturas';
const PROFILE = join(tmpdir(), `atlas-mobile-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--hide-scrollbars', '--mute-audio',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
  '--remote-debugging-port=9393', `--user-data-dir=${PROFILE}`,
  '--window-size=390,844', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function pageTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:9393/json/list')).json();
      const p = list.find((t) => t.type === 'page');
      if (p) return p;
    } catch { /* arrancando */ }
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}
const target = await pageTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id); pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    errors.push(m.params.exceptionDetails?.text || 'exception');
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push(m.params.args?.map((a) => a.value ?? a.description).join(' '));
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id; pending.set(n, { resolve, reject });
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evaljs = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval');
  return r.result?.value;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
};
const state = () => evaljs(`(() => {
  const root = document.querySelector('.immersive');
  const vid = document.querySelector('.immersive-video');
  const amb = document.querySelector('.immersive-ambient');
  const portal = document.querySelector('.portal');
  const cs = (el) => el ? getComputedStyle(el) : null;
  return {
    w: innerWidth, h: innerHeight, dpr: devicePixelRatio,
    immersive: !!root,
    intro: root ? root.classList.contains('immersive--intro') : false,
    portal: !!portal,
    rings: document.querySelectorAll('.portal-ring').length,
    parts: document.querySelectorAll('.portal-particle').length,
    ambient: amb ? Number(cs(amb).opacity) : null,
    canvasInFrame: !!(document.querySelector('.immersive-frame')?.querySelector('.atlas-canvas')),
    video: vid ? {
      ready: vid.readyState, paused: vid.paused, t: +vid.currentTime.toFixed(2),
      w: vid.videoWidth, h: vid.videoHeight, muted: vid.muted,
      clip: vid.style.clipPath || '',
    } : null,
    previews: document.querySelectorAll('video[data-video-destino]').length,
  };
})()`);

async function openFirst() {
  // Abre el panel y pulsa el primer «Ver vídeo»; no depende de audio.
  await evaljs(`document.querySelector('.regions-toggle')?.click()`);
  await sleep(300);
  const ok = await evaljs(`(() => {
    const b = document.querySelector('.region-mini--play');
    if (!b) return false;
    b.click();
    return true;
  })()`);
  return ok;
}

const results = { mobile: [], reduced: [], errors };
try {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
  });
  await send('Page.navigate', { url: APP });
  await sleep(2000);
  for (let i = 0; i < 60; i++) {
    if (await evaljs(`!!document.querySelector('.stage canvas') || !!document.querySelector('.notice')`)) break;
    await sleep(250);
  }
  await sleep(1200);
  await shot('20-movil-globo');
  await openFirst();
  const start = Date.now();
  for (const mark of [0.6, 1.6, 3.0, 4.2, 5.2]) {
    const left = mark * 1000 - (Date.now() - start);
    if (left > 0) await sleep(left);
    results.mobile.push({ mark, ...(await state()) });
  }
  await shot('21-movil-inmersivo');
  results.mobileFps = await evaljs(`new Promise((res) => {
    let n = 0; const s = performance.now();
    const step = () => { n++; if (performance.now() - s < 1500) requestAnimationFrame(step); else res(Math.round(n * 1000 / (performance.now() - s))); };
    requestAnimationFrame(step);
  })`);
  await evaljs(`document.querySelector('.immersive-close')?.click()`);
  await sleep(2600);

  // Movimiento reducido: sin portal, transición discreta.
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await send('Page.reload');
  await sleep(2500);
  for (let i = 0; i < 60; i++) {
    if (await evaljs(`!!document.querySelector('.stage canvas') || !!document.querySelector('.notice')`)) break;
    await sleep(250);
  }
  await openFirst();
  await sleep(900);
  results.reduced.push({ at: '0.9s', ...(await state()) });
  await shot('22-reduced');
  await sleep(2200);
  results.reduced.push({ at: '3.1s', ...(await state()) });
  results.reducedFps = await evaljs(`new Promise((res) => {
    let n = 0; const s = performance.now();
    const step = () => { n++; if (performance.now() - s < 1000) requestAnimationFrame(step); else res(Math.round(n * 1000 / (performance.now() - s))); };
    requestAnimationFrame(step);
  })`);
  await evaljs(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1800);

  await writeFile('evidencia-ejecucion-nocturna/resultado-movil.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
} catch (e) {
  console.error('FALLO:', e);
  await writeFile('evidencia-ejecucion-nocturna/resultado-movil.json', JSON.stringify({ ...results, error: String(e) }, null, 2));
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch { /* noop */ }
  chrome.kill();
  await sleep(400);
  await rm(PROFILE, { recursive: true, force: true }).catch(() => undefined);
}
