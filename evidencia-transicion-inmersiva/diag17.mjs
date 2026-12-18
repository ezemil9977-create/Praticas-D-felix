import { spawn } from 'node:child_process';
const PORT = 9355;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag17';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, URL,
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];
let ws;
function done(code) { console.log('LOG', JSON.stringify(log.slice(-20))); try { ws?.close(); } catch {} chrome.kill(); process.exit(code); }
async function getWs() {
  for (let i = 0; i < 40; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page'); if (p?.webSocketDebuggerUrl) return p.webSocketDebuggerUrl; } catch {}
    await sleep(500);
  } throw new Error('sin CDP');
}
try { ws = new WebSocket(await getWs()); } catch (e) { console.log('ERR', String(e)); chrome.kill(); process.exit(2); }
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0; const pending = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') log.push('EXC ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
  if (m.method === 'Network.loadingFailed') log.push('NETFAIL ' + m.params.errorText + ' ' + m.params.type);
  if (m.method === 'Network.requestWillBeSent') { const u = m.params.request.url; if (u.includes('.m3u8') || u.includes('.ts')) log.push('REQ ' + u.split('/').slice(-2).join('/')); }
  if (m.method === 'Network.responseReceived') { const u = m.params.response.url; if (u.includes('.m3u8') || u.includes('.ts')) log.push('RES ' + m.params.response.status + ' ' + u.split('/').slice(-2).join('/')); }
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 160000);
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
// Open via panel play; do NOT await play() promises in-page after this point.
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
const snap = `(()=>{const v=document.querySelector('.immersive-video'); const prev=[...document.querySelectorAll('video[data-video-destino]')].map(p=>({id:p.dataset.videoDestino,rs:p.readyState,paused:p.paused,t:p.currentTime,net:p.networkState})); return v?{rs:v.readyState,t:v.currentTime,d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState,poster:v.poster,src:v.currentSrc||v.src,state:document.querySelector('.immersive-state')?.textContent?.trim(),prev}:null;})()`;
for (let i = 0; i < 8; i++) { await sleep(2000); console.log('SNAP' + i, JSON.stringify(await evJS(snap).catch((e) => 'ERR ' + String(e).slice(0, 200)))); }
// Actions without awaiting play(): remove poster, then direct play (fire and forget)
const act = await evJS(`(async()=>{
  const v=document.querySelector('.immersive-video'); if(!v) return {found:false};
  const before={rs:v.readyState,t:v.currentTime,paused:v.paused};
  v.removeAttribute('poster');
  await new Promise(r=>setTimeout(r,2500));
  const afterPoster={rs:v.readyState,t:v.currentTime,d:v.duration,vw:v.videoWidth,paused:v.paused};
  let note='';
  if (v.readyState===0) { v.play().then(()=>{note='play-ok';}).catch(e=>{note='play-err:'+e.name;}); await new Promise(r=>setTimeout(r,3000)); }
  return {before, afterPoster, note, after:{rs:v.readyState,t:v.currentTime,d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState}};
})()`);
console.log('ACT', JSON.stringify(act, null, 1));
clearTimeout(guard);
done(0);
