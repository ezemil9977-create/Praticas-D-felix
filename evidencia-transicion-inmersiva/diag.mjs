import { spawn } from 'node:child_process';
const PORT = 9337;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, 'http://127.0.0.1:57731/seccion3',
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
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) {
  const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false);
  if (ok) break; await sleep(1000);
}
await sleep(3000);
const before = await evJS(`(()=>{const s=document.querySelector('.stage'); const r=s.getBoundingClientRect(); const c=document.querySelector('canvas'); const cr=c.getBoundingClientRect();
  const body=document.body.getBoundingClientRect();
  return {stage:{x:r.x,y:r.y,w:r.width,h:r.height}, canvas:{w:cr.width,h:cr.height}, scrollY:window.scrollY, inner:{w:innerWidth,h:innerHeight}}})()`);
console.log('BEFORE', JSON.stringify(before));
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(1000);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini:not(.region-mini--play)')?.click();})()`);
await sleep(4500);
const after = await evJS(`(()=>{const s=document.querySelector('.stage'); const r=s.getBoundingClientRect();
  const vids=[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const vr=v.getBoundingClientRect(); return {id:v.dataset.videoDestino, rect:{x:Math.round(vr.x),y:Math.round(vr.y),w:Math.round(vr.width),h:Math.round(vr.height)}, transform:v.style.transform};});
  const lab=[...document.querySelectorAll('.atlas-video-label')].map(e=>e.textContent);
  return {stage:{x:r.x,y:r.y,w:r.width,h:r.height}, scrollY:window.scrollY, vids, lab};})()`);
console.log('AFTER', JSON.stringify(after, null, 1));
ws.close(); chrome.kill(); process.exit(0);
