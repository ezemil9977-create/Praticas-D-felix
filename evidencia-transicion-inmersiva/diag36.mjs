import { spawn } from 'node:child_process';
const PORT = 9374;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag36';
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
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 300000);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
const out = await evJS(`(async()=>{
  const r={runs:[]};
  const snap=(v)=>v?{rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState}:null;
  const releasePreviews=()=>document.querySelectorAll('video[data-video-destino]').forEach(p=>{ p.pause(); p.removeAttribute('src'); p.load(); });
  // R1: release previews + canvas to 1x1 CSS size (still rendered, tiny)
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,250));
    releasePreviews();
    const c=document.querySelector('.stage canvas');
    const prev=c?{w:c.style.width,h:c.style.height}:'';
    if (c) { c.style.width='1px'; c.style.height='1px'; }
    await new Promise(res=>setTimeout(res,8000));
    r.runs.push({case:'canvas1px', s:snap(document.querySelector('.immersive-video')), state:document.querySelector('.immersive-state')?.textContent?.trim()});
    if (c) { c.style.width=prev.w; c.style.height=prev.h; }
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,2200));
  }
  // R2: release previews + canvas visibility:hidden (layout kept, not painted)
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,250));
    releasePreviews();
    const c=document.querySelector('.stage canvas');
    const prev=c?c.style.visibility:'';
    if (c) c.style.visibility='hidden';
    await new Promise(res=>setTimeout(res,8000));
    r.runs.push({case:'canvasVisibilityHidden', s:snap(document.querySelector('.immersive-video')), state:document.querySelector('.immersive-state')?.textContent?.trim()});
    if (c) c.style.visibility=prev;
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,2200));
  }
  // R3: release previews + canvas opacity 0
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,250));
    releasePreviews();
    const c=document.querySelector('.stage canvas');
    const prev=c?c.style.opacity:'';
    if (c) c.style.opacity='0';
    await new Promise(res=>setTimeout(res,8000));
    r.runs.push({case:'canvasOpacity0', s:snap(document.querySelector('.immersive-video')), state:document.querySelector('.immersive-state')?.textContent?.trim()});
    if (c) c.style.opacity=prev;
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,2200));
  }
  return r;
})()`);
console.log('FORMS', JSON.stringify(out, null, 1));
clearTimeout(guard);
done(0);
