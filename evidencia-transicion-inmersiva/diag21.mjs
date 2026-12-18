import { spawn } from 'node:child_process';
const PORT = 9359;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag21';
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
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 200000);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(7000);
const HLS = 'media/atlas/videos/immersive/puntacana/index.m3u8';
const out = await evJS(`(async()=>{
  const HLS=${JSON.stringify(HLS)};
  const r={};
  const snap=(v)=>({rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState});
  const mk=()=>{ const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.preload='auto';
    v.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999;background:#000;';
    document.body.appendChild(v); return v; };
  const cleanup=(v)=>{ v.pause(); v.removeAttribute('src'); v.load(); setTimeout(()=>v.remove(),3500); };
  // V1: exact watchdog sequence (pause, removeAttr, load, src, play same tick)
  {
    const v=mk(); v.poster='media/destinos/puntacana.jpg'; v.removeAttribute('poster');
    v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,3000));
    const before=snap(v);
    v.pause(); v.removeAttribute('src'); v.load(); v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5000));
    r.V1_watchdogSeq={before, after:snap(v)};
    cleanup(v);
  }
  await new Promise(res=>setTimeout(res,1000));
  // V2: no load() in between: pause, removeAttr, src, play
  {
    const v=mk(); v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,3000));
    const before=snap(v);
    v.pause(); v.removeAttribute('src'); v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5000));
    r.V2_noLoad={before, after:snap(v)};
    cleanup(v);
  }
  await new Promise(res=>setTimeout(res,1000));
  // V3: just set src again + play (no pause/remove)
  {
    const v=mk(); v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,3000));
    const before=snap(v);
    v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5000));
    r.V3_srcAgain={before, after:snap(v)};
    cleanup(v);
  }
  await new Promise(res=>setTimeout(res,1000));
  // V4: watchdog seq but with 300ms gap after load()
  {
    const v=mk(); v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,3000));
    const before=snap(v);
    v.pause(); v.removeAttribute('src'); v.load();
    await new Promise(res=>setTimeout(res,300));
    v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5000));
    r.V4_gap300={before, after:snap(v)};
    cleanup(v);
  }
  return r;
})()`);
console.log('SEQS', JSON.stringify(out, null, 1));
clearTimeout(guard);
done(0);
