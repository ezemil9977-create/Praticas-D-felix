import { spawn } from 'node:child_process';
const PORT = 9366;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag28';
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
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 260000);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
const HLS = 'media/atlas/videos/immersive/puntacana/index.m3u8';
const out = await evJS(`(async()=>{
  const HLS=${JSON.stringify(HLS)};
  const r={};
  const snap=(v)=>({rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState});
  const mkTpl=()=>{
    const tpl=document.createElement('template');
    tpl.innerHTML='<video class="immersive-video" playsinline muted preload="auto"></video>';
    const v=tpl.content.firstElementChild;
    document.body.appendChild(v); return v;
  };
  // I1: template clone, NO inline size (class size .immersive-video 100%x100% of tiny parent?) -> parent default block in body with auto height 0? give parent fixed size
  {
    const wrap=document.createElement('div');
    wrap.style.cssText='position:fixed;inset:0;z-index:996;background:#000;';
    const v=mkTpl(); wrap.appendChild(v); document.body.appendChild(wrap);
    v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,6000));
    r.I1_classSize=snap(v);
    v.pause(); wrap.remove();
  }
  await new Promise(res=>setTimeout(res,800));
  // I2: clone appended to BODY directly, class .immersive-video (width/height 100% of html?) - html height auto
  {
    const v=mkTpl();
    v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,6000));
    r.I2_bodyDirect=snap(v);
    v.pause(); v.remove();
  }
  await new Promise(res=>setTimeout(res,800));
  // I3: REAL immersive-frame structure rebuilt quickly (assets): section.immersive > div.immersive-frame > video
  {
    const sec=document.createElement('section'); sec.className='immersive immersive--open';
    const fr=document.createElement('div'); fr.className='immersive-frame';
    const v=mkTpl(); fr.appendChild(v); sec.appendChild(fr); document.body.appendChild(sec);
    v.src=HLS; v.play().catch(()=>{});
    await new Promise(res=>setTimeout(res,6000));
    r.I3_realStructure=snap(v);
    v.pause(); sec.remove();
  }
  return r;
})()`);
console.log('SIZES', JSON.stringify(out, null, 1));
clearTimeout(guard);
done(0);
