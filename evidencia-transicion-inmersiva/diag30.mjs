import { spawn } from 'node:child_process';
const PORT = 9368;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag30';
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
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 280000);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
const HLS = 'media/atlas/videos/immersive/puntacana/index.m3u8';
const out = await evJS(`(async()=>{
  const HLS=${JSON.stringify(HLS)};
  const r={};
  const snap=(v)=>v?{rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState}:null;
  // K: real open; at +3000 (after GSAP travel 0.9s done) manual reassign+play
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,3000));
    const v=document.querySelector('.immersive-video');
    r.K_at3=snap(v);
    r.K_transform=document.querySelector('.immersive')?.style.transform;
    v.pause(); v.removeAttribute('src'); v.load(); v.src=HLS;
    let note='pending'; v.play().then(()=>note='ok').catch(e=>note='err:'+e.name);
    await new Promise(res=>setTimeout(res,5500));
    r.K_afterManualAt3={...snap(v), note};
    r.K_state=document.querySelector('.immersive-state')?.textContent?.trim();
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,1800));
  }
  // L: real open; wait until error state (~7.5s), then manual reassign+play (diag20 D worked at ~9s)
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,8000));
    const v=document.querySelector('.immersive-video');
    r.L_at8=snap(v);
    r.L_stateBefore=document.querySelector('.immersive-state')?.textContent?.trim();
    v.pause(); v.removeAttribute('src'); v.load(); v.src=HLS;
    let note='pending'; v.play().then(()=>note='ok').catch(e=>note='err:'+e.name);
    await new Promise(res=>setTimeout(res,5500));
    r.L_afterManualAt8={...snap(v), note};
    document.querySelector('.immersive-close')?.click();
    await new Promise(res=>setTimeout(res,1800));
  }
  return r;
})()`);
console.log('LATE', JSON.stringify(out, null, 1));
clearTimeout(guard);
done(0);
