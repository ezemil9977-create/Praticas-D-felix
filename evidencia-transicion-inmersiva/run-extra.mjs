import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const OUT = 'evidencia-transicion-inmersiva';
const URL = 'http://127.0.0.1:56186/seccion3';
const PORT = 9345;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-extra';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, URL,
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
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}`, Buffer.from(r.data, 'base64')); console.log('shot', name);
}
async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(60);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(300);
}
const results = {};
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(4000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(1000);

// --- A: Samaná by its own window (topmost at its center?) ---
{
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Samaná')); it?.querySelector('.region-mini:not(.region-mini--play)')?.click();})()`);
  await sleep(4500);
  const info = await evJS(`(()=>{const list=[...document.querySelectorAll('video[data-video-select]')].map(v=>{const r=v.getBoundingClientRect(); const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return {id:v.dataset.videoSelect, x:Math.round(r.x), y:Math.round(r.y), topId: el&&el.dataset? (el.dataset.videoSelect||el.tagName):null};}); return list;})()`);
  results.samanaWindows = info;
  console.log('SAMWIN', JSON.stringify(info));
  const sam = info.find((w) => w.id === '3');
  if (sam) {
    const r = await evJS(`(()=>{const v=document.querySelector('video[data-video-select="3"]'); const b=v.getBoundingClientRect(); return {x:b.x+b.width/2,y:b.y+b.height/2};})()`);
    await clickAt(r.x, r.y);
    await sleep(7000);
    results.samanaClick = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); return {title:document.querySelector('.immersive-title')?.textContent?.trim(), paused:v?.paused, t:v?.currentTime, d:v?.duration, src:v?.currentSrc?.split('/').slice(-2).join('/')};})()`);
    console.log('SAMCLICK', JSON.stringify(results.samanaClick));
    await shot('15-samana-ventana-propia.png');
    await evJS(`document.querySelector('.immersive-close')?.click()`);
    await sleep(1600);
  }
}

// --- B: rapid change PC -> SD -> SAM via panel play, wait longer, expect SAM ---
{
  await evJS(`window.scrollTo(0,0)`);
  const f = (n) => `(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('${n}')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`;
  await evJS(f('Punta Cana')); await sleep(400);
  await evJS(f('Santo Domingo')); await sleep(400);
  await evJS(f('Samaná'));
  await sleep(9000);
  results.rapidLong = await evJS(`({title:document.querySelector('.immersive-title')?.textContent?.trim(), paused:document.querySelector('.immersive-video')?.paused, t:document.querySelector('.immersive-video')?.currentTime, d:document.querySelector('.immersive-video')?.duration, state:document.querySelector('.immersive-state')?.textContent?.trim(), src:document.querySelector('.immersive-video')?.currentSrc?.split('/').slice(-2).join('/')})`);
  console.log('RAPIDLONG', JSON.stringify(results.rapidLong));
  await shot('16-cambio-rapido-largo.png');
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1600);
}

// --- C: blocked HLS -> error + retry visible, globe alive; then unblock + retry plays ---
{
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  const cdpId = seq + 1;
  // Block via Fetch domain interception is complex; use request interception through Page? Simpler: override fetch? Media loads bypass fetch. Use Network.emulateNetworkConditions with tiny throughput? That slows but not block. Instead: use Fetch.enable pattern.
  await send('Fetch.enable', { patterns: [{ urlPattern: '*immersive*' }] });
  const blockPromise = (async () => {
    let blocked = 0;
    const handler = async (ev) => {
      const m = JSON.parse(ev.data);
      if (m.method === 'Fetch.requestPaused') {
        blocked++;
        if (blocked <= 6) { await send('Fetch.failRequest', { requestId: m.params.requestId, errorReason: 'Failed' }).catch(() => {}); }
        else { await send('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {}); }
      }
    };
    ws.addEventListener('message', handler);
    return () => { ws.removeEventListener('message', handler); return blocked; };
  })();
  await evJS(`window.scrollTo(0,0)`);
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
  await sleep(10000);
  const unblock = await blockPromise;
  results.hlsBlocked = await evJS(`({title:document.querySelector('.immersive-title')?.textContent?.trim(), state:document.querySelector('.immersive-state')?.textContent?.trim(), hasRetry:!!document.querySelector('.immersive-retry'), hasClose:!!document.querySelector('.immersive-close'), canvas:!!document.querySelector('.stage canvas')})`);
  results.hlsBlocked.blockedCount = unblock();
  console.log('BLOCKED', JSON.stringify(results.hlsBlocked));
  await shot('09-error-hls-reintento.png');
  // unblock fully and retry
  await send('Fetch.disable').catch(() => {});
  await evJS(`document.querySelector('.immersive-retry')?.click()`);
  await sleep(9000);
  results.hlsRetry = await evJS(`({title:document.querySelector('.immersive-title')?.textContent?.trim(), paused:document.querySelector('.immersive-video')?.paused, t:document.querySelector('.immersive-video')?.currentTime, d:document.querySelector('.immersive-video')?.duration, state:document.querySelector('.immersive-state')?.textContent?.trim()})`);
  console.log('RETRY', JSON.stringify(results.hlsRetry));
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1600);
}

// --- D: hidden tab during immersion (visibilityState override + event) ---
{
  await evJS(`window.scrollTo(0,0)`);
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
  await sleep(6000);
  const before = await evJS(`({paused:document.querySelector('.immersive-video')?.paused, t:document.querySelector('.immersive-video')?.currentTime})`);
  await evJS(`(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true}); document.dispatchEvent(new Event('visibilitychange')); return document.visibilityState;})()`);
  await sleep(2500);
  const hiddenState = await evJS(`({vis:document.visibilityState, paused:document.querySelector('.immersive-video')?.paused, previews:document.querySelectorAll('video[data-video-destino]').length})`);
  await evJS(`(()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true}); document.dispatchEvent(new Event('visibilitychange')); return document.visibilityState;})()`);
  await sleep(2500);
  const after = await evJS(`({vis:document.visibilityState, paused:document.querySelector('.immersive-video')?.paused, t:document.querySelector('.immersive-video')?.currentTime, previews:document.querySelectorAll('video[data-video-destino]').length})`);
  results.hiddenTab = { before, hiddenState, after };
  console.log('HIDDEN', JSON.stringify(results.hiddenTab));
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1600);
  results.afterHiddenClose = await evJS(`({immersive:!!document.querySelector('.immersive'), previews:document.querySelectorAll('video[data-video-destino]').length, canvas:!!document.querySelector('canvas')})`);
}

// --- E: WebGL context lost/restored ---
{
  const lost = await evJS(`(async()=>{
    const c=document.querySelector('.stage canvas'); if(!c) return {found:false};
    const ext=c.getContext('webgl2')||c.getContext('webgl');
    c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
    await new Promise(r=>setTimeout(r,1500));
    const mid={lost:true, notice:document.querySelector('.notice')?.textContent?.trim()||null, layers:document.querySelectorAll('.atlas-label').length, previews:document.querySelectorAll('video[data-video-destino]').length};
    c.dispatchEvent(new Event('webglcontextrestored'));
    await new Promise(r=>setTimeout(r,3000));
    const after={restored:true, canvas:!!document.querySelector('.stage canvas'), labels:document.querySelectorAll('.atlas-label').length, previews:document.querySelectorAll('video[data-video-destino]').length};
    return {mid, after};
  })()`);
  results.context = lost;
  console.log('CONTEXT', JSON.stringify(lost));
  await shot('10-contexto-restaurado.png');
}

// --- F: mobile 360 immersive ---
{
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.reload', { ignoreCache: true });
  await sleep(8000);
  await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
  await sleep(900);
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
  await sleep(7000);
  results.mobile360imm = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); const s=document.querySelector('.immersive'); if(!v||!s) return {found:false}; const r=v.getBoundingClientRect(); return {found:true,title:document.querySelector('.immersive-title')?.textContent?.trim(),paused:v.paused,t:v.currentTime,d:v.duration,iw:innerWidth,ih:innerHeight,rect:{w:Math.round(r.width),h:Math.round(r.height)},overflowX:document.documentElement.scrollWidth>innerWidth+1,hasPlay:!!document.querySelector('.immersive-play'),hasClose:!!document.querySelector('.immersive-close')};})()`);
  console.log('M360IMM', JSON.stringify(results.mobile360imm));
  await shot('17-movil-360-inmersiva.png');
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1500);
}

writeFileSync(`${OUT}/results-extra.json`, JSON.stringify(results, null, 2));
ws.close(); chrome.kill(); process.exit(0);
