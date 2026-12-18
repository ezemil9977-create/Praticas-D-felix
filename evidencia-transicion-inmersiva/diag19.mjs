import { spawn } from 'node:child_process';
const PORT = 9357;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag19';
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
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 175000);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);

// CONTROL: fresh element in body, HLS native (diag6-style), no await on play promise handling beyond catch
const control = await evJS(`(async()=>{
  const v=document.createElement('video'); v.muted=true; v.playsInline=true;
  v.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999;background:#000;';
  document.body.appendChild(v);
  v.src='media/atlas/videos/immersive/puntacana/index.m3u8';
  let note='pending'; v.play().then(()=>note='ok').catch(e=>note='err:'+e.name);
  await new Promise(r=>setTimeout(r,5000));
  const s={rs:v.readyState,t:v.currentTime,d:v.duration,vw:v.videoWidth,paused:v.paused,note};
  v.remove(); return s;
})()`);
console.log('CONTROL', JSON.stringify(control));

await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
const out = await evJS(`(async()=>{
  const r={};
  const snap=(v)=>v?{rs:v.readyState,t:v.currentTime,d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState}:null;
  const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
  it?.querySelector('.region-mini--play')?.click();
  await new Promise(res=>setTimeout(res,1200));
  // pause previews now (after expansion started)
  document.querySelectorAll('video[data-video-destino]').forEach(p=>p.pause());
  const v=document.querySelector('.immersive-video');
  r.flowAt12=snap(v);
  // manual reassign + play on the SAME template element, fire-and-forget with note
  let note='pending';
  if (v) {
    v.pause(); v.removeAttribute('src'); v.load();
    v.src='media/atlas/videos/immersive/puntacana/index.m3u8';
    v.play().then(()=>note='ok').catch(e=>note='err:'+e.name);
  }
  await new Promise(res=>setTimeout(res,4000));
  r.afterManual=snap(v); r.manualNote=note;
  r.state=document.querySelector('.immersive-state')?.textContent?.trim();
  return r;
})()`);
console.log('FLOW+MANUAL', JSON.stringify(out, null, 1));

// Retry button path (same element after watchdog cycle)
const retry = await evJS(`(async()=>{
  const snap=(v)=>v?{rs:v.readyState,t:v.currentTime,d:v.duration,vw:v.videoWidth,paused:v.paused}:null;
  const btn=document.querySelector('.immersive-retry');
  const had=!!btn; btn?.click();
  await new Promise(res=>setTimeout(res,6000));
  const v=document.querySelector('.immersive-video');
  return {hadRetry:had, after:snap(v), state:document.querySelector('.immersive-state')?.textContent?.trim()};
})()`);
console.log('RETRY', JSON.stringify(retry, null, 1));
clearTimeout(guard);
done(0);
