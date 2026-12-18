import { spawn } from 'node:child_process';
const PORT = 9363;
const URL = 'http://127.0.0.1:56186/seccion3';
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag25';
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
const out = await evJS(`(async()=>{
  const HLS=${JSON.stringify(HLS)};
  const r={};
  const snap=(v)=>v?{rs:v.readyState,t:+v.currentTime.toFixed(2),d:v.duration,vw:v.videoWidth,paused:v.paused,net:v.networkState}:null;
  const mkTpl=()=>{
    const tpl=document.createElement('template');
    tpl.innerHTML='<video class="immersive-video" playsinline muted preload="auto"></video>';
    const v=tpl.content.firstElementChild;
    v.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:998;background:#000;object-fit:cover;';
    document.body.appendChild(v); return v;
  };
  // G1: template clone + GSAP scale tween on parent while playing (real travel: scale .135 -> 1 over .9s)
  {
    const wrap=document.createElement('div');
    wrap.style.cssText='position:fixed;inset:0;z-index:997;background:#000;';
    document.body.appendChild(wrap);
    const v=mkTpl(); v.style.cssText='display:block;width:100%;height:100%;object-fit:cover;background:#000;';
    wrap.appendChild(v);
    wrap.style.transform='scale(0.135)';
    wrap.style.transformOrigin='center center';
    v.src=HLS; v.play().catch(()=>{});
    const t0=performance.now();
    const tick=()=>{
      const k=Math.min(1,(performance.now()-t0)/900);
      const s=0.135+(1-0.135)*k;
      wrap.style.transform='scale('+s+')';
      if (k<1) requestAnimationFrame(tick);
      else { wrap.style.transform=''; }
    };
    requestAnimationFrame(tick);
    await new Promise(res=>setTimeout(res,6000));
    r.G1_gsapLike=snap(v);
    v.pause(); wrap.remove();
  }
  await new Promise(res=>setTimeout(res,800));
  // G2: template clone + continuous reflow/layout reads loop (engine-like) while playing
  {
    const v=mkTpl();
    v.src=HLS; v.play().catch(()=>{});
    let stop=false;
    const loop=()=>{ if(stop) return; void document.body.offsetHeight; void v.offsetWidth; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    await new Promise(res=>setTimeout(res,6000));
    r.G2_reflowLoop=snap(v);
    stop=true; v.pause(); v.remove();
  }
  await new Promise(res=>setTimeout(res,800));
  // G3: REAL open, but pause GSAP ticker right after src set; resume at +5s
  {
    const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
    it?.querySelector('.region-mini--play')?.click();
    await new Promise(res=>setTimeout(res,1200));
    const v=document.querySelector('.immersive-video');
    r.G3_beforeTickerPause=snap(v);
    // find gsap via any known global? The app bundles gsap privately; try window handles
    r.gsapGlobals={wGsap: typeof window.gsap, ticker: !!(window.gsap&&window.gsap.ticker)};
  }
  return r;
})()`);
console.log('ANIM', JSON.stringify(out, null, 1));
clearTimeout(guard);
done(0);
