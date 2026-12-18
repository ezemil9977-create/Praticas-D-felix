import { spawn } from 'node:child_process';
const PORT = 9375;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag37';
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
  // S1: NO style change, NO preview release. But stop the ENGINE render by freezing gsap ticker tasks? Can't reach gsap. Instead: remove canvas from DOM briefly (detached), restore at +6s
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,250));
    const stage=document.querySelector('.stage');
    const c=document.querySelector('.stage canvas');
    const next=c?c.nextElementSibling:null;
    if (c) c.remove();
    await new Promise(res=>setTimeout(res,6000));
    const mid=snap(document.querySelector('.immersive-video'));
    if (c && stage) { if (next) stage.insertBefore(c, next); else stage.appendChild(c); }
    await new Promise(res=>setTimeout(res,2500));
    r.runs.push({case:'detachCanvasNoStyle', mid, after:snap(document.querySelector('.immersive-video')), state:document.querySelector('.immersive-state')?.textContent?.trim()});
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,2200));
  }
  // S2: canvas visibility hidden WITHOUT releasing previews (isolates canvas paint from previews)
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,250));
    const c=document.querySelector('.stage canvas');
    const prev=c?c.style.visibility:'';
    if (c) c.style.visibility='hidden';
    await new Promise(res=>setTimeout(res,8000));
    r.runs.push({case:'visHiddenPreviewsAlive', s:snap(document.querySelector('.immersive-video')), state:document.querySelector('.immersive-state')?.textContent?.trim(), prevs:[...document.querySelectorAll('video[data-video-destino]')].map(p=>({id:p.dataset.videoDestino,paused:p.paused,rs:p.readyState}))});
    if (c) c.style.visibility=prev;
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,2200));
  }
  // S3: NO canvas change, NO preview change. Control (expect rs0/error, maybe flaky pass)
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,11000));
    r.runs.push({case:'pureControl', s:snap(document.querySelector('.immersive-video')), state:document.querySelector('.immersive-state')?.textContent?.trim()});
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,2200));
  }
  return r;
})()`);
console.log('ISOLATE', JSON.stringify(out, null, 1));
clearTimeout(guard);
done(0);
