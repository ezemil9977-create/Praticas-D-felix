import { spawn } from 'node:child_process';
const PORT = 9344;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag6';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, 'http://127.0.0.1:57731/seccion3',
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
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(6000);
const out = await evJS(`(async()=>{
  const mk=()=>{ const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999;background:#000;'; document.body.appendChild(v); return v; };
  const waitState=(v,label,ms)=>new Promise(r=>setTimeout(()=>r({label,rs:v.readyState,paused:v.paused,t:v.currentTime,d:v.duration,vw:v.videoWidth}),ms));
  // 1) MP4 preview directo
  const v1=mk(); v1.src='media/atlas/videos/preview/puntacana-loop.mp4'; v1.loop=true;
  let e1=''; try{ await v1.play(); }catch(e){ e1=e.name; }
  const s1=await waitState(v1,'mp4',3000); s1.playErr=e1; v1.remove();
  // 2) HLS nativo con espera de canplay
  const v2=mk(); v2.src='media/atlas/videos/immersive/puntacana/index.m3u8';
  let e2=''; try{ await v2.play(); }catch(e){ e2=e.name; }
  const s2=await waitState(v2,'hls',4000); s2.playErr=e2; v2.remove();
  return {mp4:s1, hls:s2};
})()`);
console.log('VIA', JSON.stringify(out, null, 1));
ws.close(); chrome.kill(); process.exit(0);
