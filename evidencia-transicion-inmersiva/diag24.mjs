import { spawn } from 'node:child_process';
const PORT = 9362;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag24';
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
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 240000);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
const HLS = 'media/atlas/videos/immersive/puntacana/index.m3u8';
const POSTER = 'media/destinos/puntacana.jpg';
const out = await evJS(`(async()=>{
  const HLS=${JSON.stringify(HLS)}; const POSTER=${JSON.stringify(POSTER)};
  const r={};
  const snap=(v)=>({rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState,poster:v.poster});
  const mkTpl=()=>{
    // clone the real template element (all its attributes) into a fixed overlay
    const tpl=document.createElement('template');
    tpl.innerHTML='<video class="immersive-video" playsinline muted preload="auto"></video>';
    const v=tpl.content.firstElementChild;
    v.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999;background:#000;object-fit:cover;';
    document.body.appendChild(v);
    return v;
  };
  const cleanup=(v)=>{ v.pause(); v.removeAttribute('src'); v.load(); setTimeout(()=>v.remove(),3600); };
  // F1: exact host steps on template clone: release(pause,remove src,remove poster,load) -> poster set -> removeAttr poster -> src -> play
  {
    const v=mkTpl();
    v.pause(); v.removeAttribute('src'); v.removeAttribute('poster'); v.load();
    v.muted=true; v.playsInline=true; v.loop=false;
    v.poster=POSTER;
    v.removeAttribute('poster');
    v.src=HLS;
    v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5500));
    r.F1_exactHostSeq=snap(v);
    cleanup(v);
  }
  await new Promise(res=>setTimeout(res,800));
  // F2: same but WITHOUT the leading release()
  {
    const v=mkTpl();
    v.muted=true; v.playsInline=true; v.loop=false;
    v.poster=POSTER;
    v.removeAttribute('poster');
    v.src=HLS;
    v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5500));
    r.F2_noRelease=snap(v);
    cleanup(v);
  }
  await new Promise(res=>setTimeout(res,800));
  // F3: release + poster left ON (no removeAttribute), then src+play
  {
    const v=mkTpl();
    v.pause(); v.removeAttribute('src'); v.removeAttribute('poster'); v.load();
    v.muted=true; v.playsInline=true; v.loop=false;
    v.poster=POSTER;
    v.src=HLS;
    v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5500));
    r.F3_posterOn=snap(v);
    cleanup(v);
  }
  await new Promise(res=>setTimeout(res,800));
  // F4: minimal: fresh, src, play (baseline with template attrs)
  {
    const v=mkTpl();
    v.src=HLS;
    v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,5500));
    r.F4_minimal=snap(v);
    cleanup(v);
  }
  return r;
})()`);
console.log('HOSTSEQ', JSON.stringify(out, null, 1));
clearTimeout(guard);
done(0);
