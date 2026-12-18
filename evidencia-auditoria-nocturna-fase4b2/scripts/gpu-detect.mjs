/**
 * Detecta qué renderer WebGL usa Chrome según las banderas de arranque.
 * Prueba varias configuraciones y reporta el renderer real (sin suponer).
 * Uso: node gpu-detect.mjs
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CONFIGS = [
  { nombre: 'headless + swiftshader', flags: ['--headless=new', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] },
  { nombre: 'headless + angle d3d11', flags: ['--headless=new', '--use-angle=d3d11'] },
  { nombre: 'headless + angle d3d11 + ignore-blocklist', flags: ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] },
  { nombre: 'headful + angle d3d11', flags: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--window-position=0,0', '--window-size=1280,720'] },
];

async function probar(cfg, basePort) {
  const port = basePort;
  const chrome = spawn(CHROME, [
    ...cfg.flags,
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${join(tmpdir(), 'atlas-gpu-' + Date.now())}`,
    '--no-first-run', '--no-default-browser-check', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' });
  let page = null;
  for (let i = 0; i < 100; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      page = l.find((t) => t.type === 'page');
      if (page) break;
    } catch {}
    await sleep(200);
  }
  if (!page) { chrome.kill(); return { config: cfg.nombre, error: 'sin CDP' }; }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (e) => {
    const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
    return r.result?.value;
  };
  await send('Runtime.enable');
  await sleep(500);
  const info = await evaluate(`(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return { error: 'sin webgl2' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      version: gl.getParameter(gl.VERSION),
      maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      extTimer: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
    };
  })()`);
  ws.close();
  chrome.kill();
  return { config: cfg.nombre, ...info };
}

const out = [];
for (let i = 0; i < CONFIGS.length; i++) {
  try {
    const r = await probar(CONFIGS[i], 9700 + i);
    out.push(r);
    console.log(JSON.stringify(r));
  } catch (e) {
    out.push({ config: CONFIGS[i].nombre, error: String(e.message).slice(0, 120) });
    console.log(CONFIGS[i].nombre, 'ERROR', e.message);
  }
  await sleep(800);
}
console.log(JSON.stringify(out, null, 2));
