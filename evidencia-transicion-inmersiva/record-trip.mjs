import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
const OUT = 'evidencia-transicion-inmersiva';
const FRAMES = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\atlas-trip-frames';
const URL = 'http://127.0.0.1:56186/seccion3';
const PORT = 9346;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-record';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, URL,
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });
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
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(60);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(300);
}
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(4000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(1000);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini:not(.region-mini--play)')?.click();})()`);
await sleep(4500);
const c = await evJS(`(()=>{const v=document.querySelector('video[data-video-select="1"]'); if(!v) return null; const r=v.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2};})()`);
console.log('CLICK', JSON.stringify(c));
await send('Page.startScreencast', { format: 'png', quality: 80, everyNthFrame: 1 });
let n = 0;
const started = Date.now();
ws.addEventListener('message', (ev) => {
  try { const m = JSON.parse(ev.data);
    if (m.method === 'Page.screencastFrame') {
      n++;
      writeFileSync(`${FRAMES}\\f${String(n).padStart(5, '0')}.png`, Buffer.from(m.params.data, 'base64'));
      send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
    } } catch {}
});
if (c) await clickAt(c.x, c.y);
// Wait until the immersive video is clearly playing (t>2) then tease pause/resume quickly, then close.
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  const st = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); return v?{paused:v.paused,t:v.currentTime}:{found:false};})()`).catch(() => null);
  console.log('POLL', JSON.stringify(st));
  if (st && st.t > 3) break;
}
await evJS(`document.querySelector('.immersive-play')?.click()`);
await sleep(1600);
await evJS(`document.querySelector('.immersive-play')?.click()`);
await sleep(1800);
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(2600);
await send('Page.stopScreencast').catch(() => {});
await sleep(500);
console.log('FRAMES', n, 'elapsed', Date.now() - started);
writeFileSync(`${OUT}/grabacion-frames.json`, JSON.stringify({ frames: n }));
ws.close(); chrome.kill(); process.exit(0);
