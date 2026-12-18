import { spawn } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const mapa = JSON.parse(readFileSync('evidencia-integracion-videos/mapa-correspondencia.json', 'utf8').replace(/^\uFEFF/, ''));
const PORT = 9347;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-diag-hls2';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1000,700', `--user-data-dir=${profile}`, 'about:blank',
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
await send('Page.navigate', { url: 'http://127.0.0.1:58400/' });
await sleep(2500);
const filas = [];
for (const m of mapa) {
  const dir = `public/media/atlas/videos/${m.slug}/immersive`;
  const segs = readdirSync(dir).filter((f) => f.endsWith('.ts')).length;
  const r = await evJS(`new Promise((resolve)=>{
    const v=document.createElement('video'); v.muted=true; v.src='/media/atlas/videos/${m.slug}/immersive/index.m3u8';
    document.body.appendChild(v);
    const t0=Date.now();
    const iv=setInterval(()=>{
      if(v.readyState>1 || v.error || Date.now()-t0>6000){
        clearInterval(iv);
        resolve({ok: v.readyState>1, err: v.error&&v.error.code, d:v.duration, ms:Date.now()-t0});
        v.remove();
      }
    },150);
    v.play().catch(()=>{});
  })`);
  filas.push({ id: m.destinoId, slug: m.slug, segs, ...r });
  console.log(m.destinoId, m.slug, 'segs=' + segs, r.ok ? 'OK' : 'FALLA err=' + r.err);
}
writeFileSync('evidencia-integracion-videos/diag-hls-todos.json', JSON.stringify(filas, null, 2));
ws.close(); chrome.kill(); process.exit(0);
