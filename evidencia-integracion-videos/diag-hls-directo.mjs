import { spawn } from 'node:child_process';
const PORT = 9345;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-diag-hls';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1000,700', `--user-data-dir=${profile}`,
  'about:blank',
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
await send('Page.navigate', { url: 'http://127.0.0.1:56186/' });
await sleep(2500);
console.log('nativeHls:', await evJS(`document.createElement('video').canPlayType('application/vnd.apple.mpegurl')`));
for (const slug of ['punta-cana', 'estambul', 'milford-sound', 'costa-amalfitana', 'santo-domingo', 'samana']) {
  const r = await evJS(`new Promise((resolve)=>{
    const v=document.createElement('video'); v.muted=true; v.src='/media/atlas/videos/${slug}/immersive/index.m3u8';
    document.body.appendChild(v);
    const t0=Date.now();
    const iv=setInterval(()=>{
      if(v.readyState>1 || v.error || Date.now()-t0>7000){
        clearInterval(iv);
        resolve({rs:v.readyState, err:v.error&&v.error.code, d:v.duration, vw:v.videoWidth, ms:Date.now()-t0});
        v.remove();
      }
    },200);
    v.play().catch(()=>{});
  })`);
  console.log(slug, JSON.stringify(r));
}
ws.close(); chrome.kill(); process.exit(0);
