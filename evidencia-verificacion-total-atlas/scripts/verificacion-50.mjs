import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://127.0.0.1:4200/seccion3';
const PORT = Number(process.env.CDP_PORT || 9898);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(join(OUT, 'datos'), { recursive: true });
await mkdir(join(OUT, 'capturas'), { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars',
  '--autoplay-policy=document-user-activation-required',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-verify-' + Date.now())}`,
  '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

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
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let seq = 0; const pending = new Map();
const consola = [];
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consola.push(m.params.args.map(a=>String(a.value??a.description??'')).join(' ').slice(0,200));
  if (m.method === 'Log.entryAdded' && ['error','warning'].includes(m.params.entry.level)) consola.push(String(m.params.entry.text||'').slice(0,200));
};
await send('Page.enable'); await send('Runtime.enable'); await send('Console.enable');
import { readFile } from 'node:fs/promises';
const prevScript = await readFile('C:/Users/Magnaurys J/praticas-d-felix/evidencia-audio-total-atlas/scripts/pruebas-audio-chrome.mjs', 'utf8');
const mInstr = prevScript.match(/const INSTRUMENT = `([\s\S]*?)`;\n/);
const INSTRUMENT = mInstr ? mInstr[1] : '';
await send('Page.enable'); await send('Runtime.enable'); await send('Console.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
const evaluate = (expr) => send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }).then(r => r.result?.value);
await send('Page.navigate', { url: APP });
for (let i=0;i<40;i++){ const ok=await evaluate(`!!document.querySelector('.atlas-a11y-btn')`); if(ok) break; await sleep(500); }
await sleep(1500);

const rectOf = async (selector, index = 0) => evaluate(`(() => { const els = document.querySelectorAll(${JSON.stringify(selector)}); const el = els[${index}]; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2, w: r.width, h: r.height }; })()`);
const realClick = async (selector, index = 0) => {
  const r = await rectOf(selector, index);
  if (!r) throw new Error('No existe ' + selector);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
};
await realClick('.atlas-a11y-btn');
await sleep(2000);

const resultados = [];
for (let i = 1; i <= 50; i++) {
  const antes = consola.length;
  await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).focusDestino(${i})`);
  await sleep(900);
  const estado = await evaluate(`(() => {
    const c = ng.getComponent(document.querySelector('app-atlas-globe'));
    const a = c.audio;
    return { enabled: a.enabled(), playing: a.playing(), stopped: a.stopped(), blocked: a.blocked(), currentTrackId: a.currentTrackId(), context: a.context ? a.context() : null };
  })()`);
  const rms = await evaluate(`window.__measureActive()`);
  const nuevosErrores = consola.slice(antes);
  const ok = !!(estado && estado.playing && estado.currentTrackId && rms && rms.active && (rms.rms||0) > 0.0001 && nuevosErrores.length === 0);
  resultados.push({ destino: i, track: estado?.currentTrackId, playing: estado?.playing, rms: rms?.rms, errores: nuevosErrores, ok });
  if (!ok) console.log('FALLO destino', i, JSON.stringify({estado,rms,nuevosErrores}));
}

const resumen = { total: 50, ok: resultados.filter(r=>r.ok).length, fallos: resultados.filter(r=>!r.ok).map(r=>r.destino) };
await writeFile(join(OUT,'datos','verificacion-50-destinos.json'), JSON.stringify({ resumen, resultados }, null, 2));
console.log(JSON.stringify(resumen));
// cerrar
ws.close(); chrome.kill();
process.exit(0);
