import { spawn } from 'node:child_process';
const PORT = 9348;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag10';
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
await sleep(4000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(1000);
const out = await evJS(`(async()=>{
  const r={};
  const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
  it?.querySelector('.region-mini--play')?.click();
  await new Promise(res=>setTimeout(res,2500));
  const v=document.querySelector('.immersive-video');
  r.before = v ? {rs:v.readyState,t:v.currentTime,paused:v.paused} : null;
  if (v) {
    // A: play() directo sobre el elemento de la plantilla
    let errA='';
    try{ await v.play(); }catch(e){ errA=e.name; }
    await new Promise(res=>setTimeout(res,2500));
    r.playDirect = {errA, rs:v.readyState, t:v.currentTime, d:v.duration, vw:v.videoWidth};
    // B: elemento nuevo clonado con mismos atributos, en el mismo visor
    const v2=document.createElement('video');
    v2.className='immersive-video'; v2.muted=true; v2.playsInline=true; v2.preload='auto';
    v2.style.cssText='position:absolute;inset:0;width:100%;height:100%;background:#000;';
    v.parentElement.appendChild(v2);
    v2.src='media/atlas/videos/immersive/puntacana/index.m3u8';
    let errB='';
    try{ await v2.play(); }catch(e){ errB=e.name; }
    await new Promise(res=>setTimeout(res,2500));
    r.clone={errB, rs:v2.readyState, t:v2.currentTime, d:v2.duration, vw:v2.videoWidth};
    // C: el elemento de la plantilla con src reasignado tras load()
    v.pause(); v.removeAttribute('src'); v.load();
    await new Promise(res=>setTimeout(res,300));
    v.src='media/atlas/videos/immersive/puntacana/index.m3u8';
    let errC='';
    try{ await v.play(); }catch(e){ errC=e.name; }
    await new Promise(res=>setTimeout(res,2500));
    r.reassign={errC, rs:v.readyState, t:v.currentTime, d:v.duration, vw:v.videoWidth};
  }
  return r;
})()`);
console.log('AB', JSON.stringify(out, null, 1));
console.log('LOG', JSON.stringify(log.slice(-12)));
ws.close(); chrome.kill(); process.exit(0);
