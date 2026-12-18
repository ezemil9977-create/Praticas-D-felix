import { spawn } from 'node:child_process';
const PORT = 9358;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag20';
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
const guard = setTimeout(() => { console.log('TIMEOUT-GLOBAL'); done(3); }, 285000);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 40; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);

const URL_HLS = 'media/atlas/videos/immersive/puntacana/index.m3u8';
const out = await evJS(`(async()=>{
  const HLS=${JSON.stringify(URL_HLS)};
  const r={};
  const snap=(v)=>({rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState,conn:v.isConnected});
  const test=async(label, make)=>{
    const v=make();
    let note='pending'; v.play().then(()=>note='ok').catch(e=>note='err:'+e.name);
    await new Promise(res=>setTimeout(res,5000));
    r[label]={...snap(v), note};
    v.pause(); v.removeAttribute('src'); v.load(); v.remove();
  };
  const base=(v)=>{ v.muted=true; v.playsInline=true; v.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999;background:#000;'; return v; };
  // A body control
  await test('A_body', ()=>{ const v=base(document.createElement('video')); document.body.appendChild(v); v.src=HLS; return v; });
  // B inside a fixed wrapper with scale transform (gsap-start-like)
  await test('B_scaledWrap', ()=>{
    const w=document.createElement('div');
    w.style.cssText='position:fixed;inset:0;z-index:998;transform:scale(0.135);transform-origin:center center;background:#000;';
    const v=document.createElement('video'); v.muted=true; v.playsInline=true;
    v.style.cssText='width:100%;height:100%;object-fit:cover;background:#000;';
    w.appendChild(v); document.body.appendChild(w); v.src=HLS;
    setTimeout(()=>{ w.style.transform='scale(1)'; }, 900);
    const origRemove=v.remove.bind(v);
    v.remove=()=>{ w.remove(); origRemove(); };
    return v;
  });
  // C inside component DOM but outside immersive: append to atlas-globe host parent chain (stage parent)
  await test('C_inHost', ()=>{
    const host=document.querySelector('app-atlas-globe')||document.body;
    const wrap=document.createElement('div');
    wrap.style.cssText='position:fixed;inset:0;z-index:997;background:#000;';
    const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.preload='auto';
    v.style.cssText='width:100%;height:100%;object-fit:cover;background:#000;';
    wrap.appendChild(v); host.appendChild(wrap); v.src=HLS;
    const origRemove=v.remove.bind(v);
    v.remove=()=>{ wrap.remove(); origRemove(); };
    return v;
  });
  return r;
})()`);
console.log('MATRIX', JSON.stringify(out, null, 1));

// D/E: template element during real open, with event logging installed first
const out2 = await evJS(`(async()=>{
  const HLS=${JSON.stringify(URL_HLS)};
  const r={};
  const snap=(v)=>v?{rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState,conn:v.isConnected}:null;
  // install logger on template element as soon as it appears
  window.__evlog=[];
  const attach=(v)=>{
    if (v.__logged) return; v.__logged=true;
    ['loadstart','loadedmetadata','loadeddata','canplay','playing','stalled','suspend','abort','emptied','error','waiting','pause','play'].forEach(n=>{
      v.addEventListener(n,()=>window.__evlog.push(n+'@'+Math.round(performance.now())));
    });
  };
  const mo=new MutationObserver(()=>{ const v=document.querySelector('.immersive-video'); if(v) attach(v); });
  mo.observe(document.documentElement,{subtree:true,childList:true});
  const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();
  await new Promise(res=>setTimeout(res,700));
  const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
  it?.querySelector('.region-mini--play')?.click();
  await new Promise(res=>setTimeout(res,9000));
  mo.disconnect();
  const v=document.querySelector('.immersive-video');
  r.duringFlow=snap(v);
  r.events=window.__evlog.slice(0,40);
  r.state=document.querySelector('.immersive-state')?.textContent?.trim();
  // D: same element, clean manual start AFTER error (stable), no other actors expected
  if (v) {
    let note='pending';
    v.src=HLS;
    v.play().then(()=>note='ok').catch(e=>note='err:'+e.name);
    await new Promise(res=>setTimeout(res,5000));
    r.D_sameElement={...snap(v), note};
    // E: replace with fresh element in same frame
    v.pause();
    const nv=document.createElement('video');
    nv.className='immersive-video'; nv.muted=true; nv.playsInline=true; nv.preload='auto';
    nv.style.cssText='display:block;width:100%;height:100%;object-fit:cover;background:#000;';
    v.replaceWith(nv);
    let note2='pending';
    nv.src=HLS;
    nv.play().then(()=>note2='ok').catch(e=>note2='err:'+e.name);
    await new Promise(res=>setTimeout(res,5000));
    r.E_freshInFrame={...snap(nv), note:note2};
  }
  return r;
})()`).catch((e) => ({ scriptError: String(e).slice(0, 500) }));
console.log('FLOW', JSON.stringify(out2, null, 1));
clearTimeout(guard);
done(0);
