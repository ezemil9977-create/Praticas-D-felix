import { spawn } from 'node:child_process';
const PORT = 9347;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag9';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--headless=new',
  `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--window-size=1280,900', `--user-data-dir=${profile}`, 'http://127.0.0.1:57731/seccion3',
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
const tracked = await evJS(`(async ()=>{
  const out = {samples: [], playOutcome: 'pendiente'};
  const it = [...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana'));
  it?.querySelector('.region-mini--play')?.click();
  const t0 = Date.now();
  // envuelve play() del elemento real en cuanto aparezca
  let wrapped = false;
  while (Date.now() - t0 < 9000) {
    const v = document.querySelector('.immersive-video');
    if (v && !wrapped) {
      wrapped = true;
      const origPlay = v.play.bind(v);
      v.play = function(){ const p = origPlay(); p.then(()=>{ out.playOutcome='resuelta @'+((Date.now()-t0)/1000).toFixed(1); }, (e)=>{ out.playOutcome='rechazada '+e.name+' @'+((Date.now()-t0)/1000).toFixed(1); }); return p; };
      // nota: la llamada original de open() ya ocurrió antes de envolver;
      // registramos estado del elemento
    }
    if (v) {
      const r = v.getBoundingClientRect();
      out.samples.push('@'+((Date.now()-t0)/1000).toFixed(1)+' rs='+v.readyState+' net='+v.networkState+' paused='+v.paused+' t='+(v.currentTime||0)+' rect='+Math.round(r.width)+'x'+Math.round(r.height)+' auto='+(v.autoplay)+' preload='+v.preload);
    }
    await new Promise(r=>setTimeout(r,600));
  }
  return out;
})()`);
console.log('OUT', JSON.stringify(tracked, null, 1));
console.log('LOG', JSON.stringify(log.slice(-12)));
ws.close(); chrome.kill(); process.exit(0);
