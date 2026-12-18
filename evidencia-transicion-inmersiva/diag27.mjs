import { spawn } from 'node:child_process';
const PORT = 9365;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag27';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, URL,
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
function done(code) { try { ws?.close(); } catch {} chrome.kill(); process.exit(code); }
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
const net = [];
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Network.requestWillBeSent') {
    const rq = m.params.request; const u = rq.url;
    if (u.includes('.m3u8') || u.includes('.ts') || u.includes('preview')) net.push({ev:'REQ', at:Math.round(m.params.timestamp*1000)%100000000, url:u.split('/media/')[1]||u, type:rq.resourceType, redir:m.params.redirectResponse?.status||null});
  }
  if (m.method === 'Network.responseReceived') { const u = m.params.response.url;
    if (u.includes('.m3u8') || u.includes('.ts') || u.includes('preview')) net.push({ev:'RES', status:m.params.response.status, type:m.params.type, url:u.split('/media/')[1]||u}); }
  if (m.method === 'Network.loadingFinished') { /* noop */ }
  if (m.method === 'Network.loadingFailed') net.push({ev:'FAIL', err:m.params.errorText, type:m.params.type, canceled:m.params.canceled});
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 200000);
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
net.length = 0;
const out = await evJS(`(async()=>{
  const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
  it?.querySelector('.region-mini--play')?.click();
  await new Promise(res=>setTimeout(res,13000));
  const v=document.querySelector('.immersive-video');
  return v?{rs:v.readyState,t:v.currentTime,d:v.duration,paused:v.paused,net:v.networkState,state:document.querySelector('.immersive-state')?.textContent?.trim()}:null;
})()`);
console.log('FLOW', JSON.stringify(out));
console.log('NET', JSON.stringify(net, null, 1));
clearTimeout(guard);
done(0);
