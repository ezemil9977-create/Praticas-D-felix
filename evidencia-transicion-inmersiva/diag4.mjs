import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const PORT = 9342;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag4';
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
let seq = 0; const pending = new Map(); const log = [];
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') log.push('EXC ' + (m.params.exceptionDetails?.text || ''));
  if (m.method === 'Runtime.consoleAPICalled') log.push('CON ' + m.params.type + ' ' + (m.params.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,200));
  if (m.method === 'Network.loadingFailed') log.push('NETFAIL ' + m.params.errorText + ' ' + m.params.type);
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
const out = await evJS(`(async()=>{
  const url='media/atlas/videos/immersive/puntacana/index.m3u8';
  const res=await fetch(url); const text=await res.text();
  const base=url.slice(0,url.lastIndexOf('/')+1);
  const segs=text.split(/\\r?\\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'));
  const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.style.cssText='position:fixed;inset:0;width:100%;height:100%;background:#000;z-index:999;';
  document.body.appendChild(v);
  const ms=new MediaSource(); v.src=URL.createObjectURL(ms);
  await new Promise((res2,rej)=>{ms.addEventListener('sourceopen',()=>res2(true),{once:true}); ms.addEventListener('error',()=>rej('ms-error'),{once:true}); setTimeout(()=>rej('timeout'),8000);});
  const mime='video/mp2t; codecs="avc1.640028, mp4a.40.2"';
  const sb=ms.addSourceBuffer(mime); sb.mode='sequence';
  const log=[];
  const pr=async()=>{ for(const s of segs){ const r=await fetch(base+s); if(!r.ok) throw new Error('seg '+r.status); const b=await r.arrayBuffer();
    await new Promise((a,b2)=>{ const u=()=>{sb.removeEventListener('updateend',u); a();}; const e2=()=>b2(new Error('sb')); sb.addEventListener('updateend',u,{once:true}); sb.addEventListener('error',e2,{once:true}); try{sb.appendBuffer(b);}catch(err){b2(err);} });
    log.push('appended '+s+' buffered='+sb.buffered.length); }
    if(ms.readyState==='open') ms.endOfStream(); log.push('eos'); };
  const pump=pr().catch(e=>log.push('pumpERR '+e.message));
  let playErr='';
  try{ await v.play(); log.push('play ok'); }catch(e){ playErr=e.name+': '+e.message; log.push('playERR '+playErr); }
  await new Promise(r=>setTimeout(r,4000));
  const st={rs:v.readyState,paused:v.paused,t:v.currentTime,d:v.duration,vw:v.videoWidth,vh:v.videoHeight,mode:v.canPlayType('application/vnd.apple.mpegurl')};
  return {segs:segs.length, playErr, st, log:log.slice(0,12)};
})()`);
console.log('ISO', JSON.stringify(out, null, 1));
console.log('PAGELOG', JSON.stringify(log.slice(-15)));
ws.close(); chrome.kill(); process.exit(0);
