import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const OUT = 'evidencia-integracion-videos/captures';
mkdirSync(OUT, { recursive: true });
const PORT = 9349;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-diag-preview';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, 'http://127.0.0.1:58400/seccion3',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page'); if (p?.webSocketDebuggerUrl) return p.webSocketDebuggerUrl; } catch {}
    await sleep(500);
  } throw new Error('sin CDP');
}
const ws = new WebSocket(await getWs());
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0; const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
const evJS = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { if (await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(1000); }
await sleep(9000);
const out = await evJS(`({previews:[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino, src:(v.currentSrc||v.src).split('/media/')[1], rs:v.readyState, paused:v.paused, t:Math.round(v.currentTime*10)/10, muted:v.muted})), count:document.querySelectorAll('video[data-video-destino]').length})`);
console.log(JSON.stringify(out));
const r = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}/globo-previa.png`, Buffer.from(r.data, 'base64'));
ws.close(); chrome.kill(); process.exit(0);
