import { spawn } from 'node:child_process';
const PORT = 9345;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-diag7';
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
  if (m.method === 'Network.loadingFailed') log.push('NETFAIL ' + m.params.errorText + ' ' + m.params.type + ' ' + (m.params.requestId||''));
  if (m.method === 'Network.responseReceivedForDataURL') return;
  if (m.method === 'Network.responseReceived' && m.params.response?.url?.includes('/media/')) log.push('NET ' + m.params.response.status + ' ' + m.params.response.url.split('/').slice(-2).join('/'));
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
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click();})()`);
await sleep(1500);
const probe = `(()=>{const v=document.querySelector('.immersive-video'); if(!v) return {found:false}; const r=v.getBoundingClientRect(); return {found:true,rs:v.readyState,net:v.networkState,paused:v.paused,t:v.currentTime,d:v.duration,vw:v.videoWidth,src:(v.currentSrc||'').slice(0,90),rect:{w:Math.round(r.width),h:Math.round(r.height)},style:getComputedStyle(v).display+'/'+getComputedStyle(v).visibility+'/'+getComputedStyle(v).opacity,state:document.querySelector('.immersive-state')?.textContent?.trim()};})()`;
console.log('PANEL+1.5', JSON.stringify(await evJS(probe)));
// Ahora: mismo elemento, play manual tras quitar póster
const manual = await evJS(`(async()=>{
  const v=document.querySelector('.immersive-video');
  v.removeAttribute('poster');
  let err='';
  try{ await v.play(); }catch(e){ err=e.name+': '+e.message; }
  await new Promise(r=>setTimeout(r,3500));
  return {err, rs:v.readyState, net:v.networkState, paused:v.paused, t:v.currentTime, d:v.duration, vw:v.videoWidth, errCode:v.error?.code, errMsg:v.error?.message};
})()`);
console.log('MANUAL', JSON.stringify(manual));
console.log('PROBE2', JSON.stringify(await evJS(probe)));
console.log('LOG', JSON.stringify(log.slice(-20)));
ws.close(); chrome.kill(); process.exit(0);
