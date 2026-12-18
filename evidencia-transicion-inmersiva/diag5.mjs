import { spawn } from 'node:child_process';
const PORT = 9343;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag5';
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
  const mimes=['video/mp2t; codecs="avc1.640028, mp4a.40.2"','video/mp2t','video/mp2t; codecs="avc1.64001f"','video/mp2t; codecs="avc1.42E01E"'];
  const results={};
  for(const mime of mimes){
    results[mime]=MediaSource.isTypeSupported(mime);
  }
  const url='media/atlas/videos/immersive/puntacana/index.m3u8';
  const res=await fetch(url); const text=await res.text();
  const base=url.slice(0,url.lastIndexOf('/')+1);
  const seg=text.split(/\\r?\\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'))[0];
  const buf=await (await fetch(base+seg)).arrayBuffer();
  const bytes=[...new Uint8Array(buf.slice(0,16))].map(b=>b.toString(16).padStart(2,'0')).join(' ');
  // intenta append real con el primer mime soportado
  let appen=''; let play='';
  try{
    const v=document.createElement('video'); v.muted=true; v.playsInline=true;
    v.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999;background:#000;';
    document.body.appendChild(v);
    const ms=new MediaSource(); v.src=URL.createObjectURL(ms);
    await new Promise((r2,j2)=>{ms.addEventListener('sourceopen',()=>r2(true),{once:true}); setTimeout(()=>j2('t/o'),8000);});
    const mime=mimes.find(m=>MediaSource.isTypeSupported(m));
    const sb=ms.addSourceBuffer(mime); sb.mode='sequence';
    await new Promise((a,b2)=>{ const u=()=>{sb.removeEventListener('updateend',u); a();}; const e2=()=>b2(new Error('sb-err')); sb.addEventListener('updateend',u,{once:true}); sb.addEventListener('error',e2,{once:true}); try{sb.appendBuffer(buf);}catch(err){b2(err);} });
    appen='append ok buffered='+sb.buffered.length;
    try{ await v.play(); play='play ok t='+v.currentTime; }catch(e){ play='playERR '+e.name; }
    await new Promise(r=>setTimeout(r,2500));
    appen+=' st rs='+v.readyState+' t='+v.currentTime+' d='+v.duration+' vw='+v.videoWidth;
    v.remove();
  }catch(e){ appen='ERR '+e.message; }
  return {results, seg, bytes, appen, play};
})()`);
console.log('MIME', JSON.stringify(out, null, 1));
ws.close(); chrome.kill(); process.exit(0);
