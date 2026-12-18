import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';

const OUT = 'evidencia-transicion-inmersiva';
mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:57731/seccion3';
const PORT = 9336;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion';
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
let seq = 0; const pending = new Map(); const log = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') log.push({ t: 'exception', text: (m.params.exceptionDetails?.text || '') + ' ' + (m.params.exceptionDetails?.exception?.description || '').slice(0, 300) });
  if (m.method === 'Network.loadingFailed') log.push({ t: 'netfail', err: m.params.errorText, type: m.params.type });
  if (m.method === 'Network.responseReceived' && m.params.response?.status >= 400) log.push({ t: 'net' + m.params.response.status, url: m.params.response.url });
});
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
async function drag(x1, y1, x2, y2) {
  const steps = 24;
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', buttons: 1, clickCount: 1 });
  for (let i = 1; i <= steps; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x1 + (x2 - x1) * (i / steps)), y: Math.round(y1 + (y2 - y1) * (i / steps)), button: 'left', buttons: 1 });
    await sleep(40);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(600);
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
let ready = false;
for (let i = 0; i < 60; i++) {
  ready = await evJS(`!!document.querySelector('.stage--ready') && !!document.querySelector('canvas')`).catch(() => false);
  if (ready) break; await sleep(1000);
}
console.log('GLOBE_READY', ready);
await sleep(4000);
await shot('01-globo.png');
results.entry = await evJS(`({videos:document.querySelectorAll('video').length, canvas:!!document.querySelector('canvas')})`);

// ---- B: focus Punta Cana via panel, check window position + clickability
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click(); return !!b;})()`);
await sleep(1000);
await shot('02-panel.png');
async function focusDestino(name) {
  return evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(name)})); const btn=it?.querySelector('.region-mini:not(.region-mini--play)'); btn?.scrollIntoView({block:'center'}); btn?.click(); return !!btn;})()`);
}
results.destinations = {};
for (const d of [{ name: 'Punta Cana', slug: 'puntacana' }, { name: 'Santo Domingo', slug: 'santo-domingo' }, { name: 'Samaná', slug: 'samana' }]) {
  const out = {};
  out.focused = await focusDestino(d.name);
  await sleep(4500);
  out.preview = await evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect(); return {id:v.dataset.videoDestino,paused:v.paused,muted:v.muted,rect:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}, inStage:(r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight), select:!!document.querySelector('video[data-video-select]')}}), immersive:document.querySelectorAll('.immersive-video').length})`);
  await shot(`03-ventana-${d.slug}.png`);
  // real click on the window center
  const center = await evJS(`(()=>{const v=document.querySelector('video[data-video-select]'); if(!v) return null; const r=v.getBoundingClientRect(); return {id:v.dataset.videoSelect, x:r.x+r.width/2, y:r.y+r.height/2, w:r.width, h:r.height, pe:getComputedStyle(v).pointerEvents};})()`);
  out.winCenter = center;
  if (center) await clickAt(center.x, center.y);
  await sleep(900);
  out.afterWindowClick = await evJS(`({immersive:!!document.querySelector('.immersive'), title:document.querySelector('.immersive-title')?.textContent?.trim(), phaseState:document.querySelector('.immersive-state')?.textContent?.trim()})`);
  await sleep(6500);
  await shot(`04-inmersiva-${d.slug}.png`);
  out.immersion = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); const s=document.querySelector('.immersive'); if(!v||!s) return {found:false}; const r=v.getBoundingClientRect(); const sr=s.getBoundingClientRect();
    return {found:true,title:document.querySelector('.immersive-title')?.textContent?.trim(),paused:v.paused,muted:v.muted,controls:v.controls,readyState:v.readyState,currentTime:v.currentTime,duration:v.duration,vw:v.videoWidth,vh:v.videoHeight,
      rect:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}, rootRect:{x:Math.round(sr.x),y:Math.round(sr.y),w:Math.round(sr.width),h:Math.round(sr.height)}, vh:innerHeight, vw2:innerWidth,
      fs:!!document.fullscreenElement, state:document.querySelector('.immersive-state')?.textContent?.trim(),
      playBtn:document.querySelector('.immersive-play')?.textContent?.trim(), progressLabel:document.querySelector('.immersive-time')?.textContent?.trim(),
      decoders:document.querySelectorAll('.immersive-video').length};})()`);
  // pause via button
  await evJS(`document.querySelector('.immersive-play')?.click()`);
  await sleep(1000);
  out.afterPause = await evJS(`({paused:document.querySelector('.immersive-video')?.paused, btn:document.querySelector('.immersive-play')?.textContent?.trim(), time:document.querySelector('.immersive-video')?.currentTime})`);
  const tPaused = out.afterPause.time;
  await sleep(1200);
  out.pauseFrozen = await evJS(`document.querySelector('.immersive-video')?.currentTime`);
  out.pauseWorks = Math.abs((out.pauseFrozen ?? -1) - (tPaused ?? -2)) < 0.05;
  // resume via button
  await evJS(`document.querySelector('.immersive-play')?.click()`);
  await sleep(900);
  out.afterResume = await evJS(`({paused:document.querySelector('.immersive-video')?.paused, btn:document.querySelector('.immersive-play')?.textContent?.trim()})`);
  // sound on while playing
  await evJS(`document.querySelector('.immersive-sound')?.click()`);
  await sleep(700);
  out.soundOn = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, btn:document.querySelector('.immersive-sound')?.textContent?.trim(), paused:document.querySelector('.immersive-video')?.paused})`);
  await evJS(`document.querySelector('.immersive-sound')?.click()`);
  await sleep(500);
  out.soundOff = await evJS(`({muted:document.querySelector('.immersive-video')?.muted})`);
  // close, verify camera returns: rotate globe after close and re-check windows
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1600);
  out.afterClose = await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length, allVideos:document.querySelectorAll('video').length, preview:document.querySelectorAll('video[data-video-destino]').length, canvas:!!document.querySelector('canvas')})`);
  await shot(`05-regreso-${d.slug}.png`);
  results.destinations[d.name] = out;
  console.log('DEST', d.name, JSON.stringify(out).slice(0, 1200));
}

// ---- H-04 rapid change (click panel play buttons fast)
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(n))?.querySelector('.region-mini--play'); f('Punta Cana')?.click(); return 1;})()`);
await sleep(400);
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(n))?.querySelector('.region-mini--play'); f('Santo Domingo')?.click(); return 1;})()`);
await sleep(400);
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Samaná'))?.querySelector('.region-mini--play')?.click(); return 1;})()`);
await sleep(6000);
results.rapid = await evJS(`({title:document.querySelector('.immersive-title')?.textContent?.trim(), paused:document.querySelector('.immersive-video')?.paused, state:document.querySelector('.immersive-state')?.textContent?.trim(), videos:document.querySelectorAll('video').length, error:document.querySelector('.immersive-state')?.textContent?.includes('no se pudo')})`);
console.log('RAPID', JSON.stringify(results.rapid));
await shot('06-cambio-rapido.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// ---- H-03 sound after ended
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return !!it;})()`);
await sleep(3500);
await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(v) v.currentTime = Math.max(0,(v.duration||10)-0.3); return true;})()`);
await sleep(1500);
results.endedState = await evJS(`({ended:document.querySelector('.immersive-video')?.ended, paused:document.querySelector('.immersive-video')?.paused, btn:document.querySelector('.immersive-play')?.textContent?.trim(), soundBtn:document.querySelector('.immersive-sound')?.textContent?.trim()})`);
await evJS(`document.querySelector('.immersive-sound')?.click()`);
await sleep(1000);
results.afterSoundOnEnded = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, paused:document.querySelector('.immersive-video')?.paused, ended:document.querySelector('.immersive-video')?.ended, time:document.querySelector('.immersive-video')?.currentTime, playing:document.querySelector('.immersive-video') && !document.querySelector('.immersive-video').paused && !document.querySelector('.immersive-video').ended})`);
console.log('ENDED', JSON.stringify(results.endedState), JSON.stringify(results.afterSoundOnEnded));
await shot('07-sonido-tras-fin.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// ---- 10 cycles
results.cycles = [];
for (let i = 0; i < 10; i++) {
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
  await sleep(2200);
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1200);
  const st = await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length, previews:document.querySelectorAll('video[data-video-destino]').length, all:document.querySelectorAll('video').length})`);
  results.cycles.push(st);
}
console.log('CYCLES', JSON.stringify(results.cycles));
await shot('08-ciclos.png');

// ---- Escape close
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Santo Domingo')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
await sleep(2500);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
await sleep(1500);
results.escape = await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length})`);
console.log('ESCAPE', JSON.stringify(results.escape));

// ---- HLS error via Fetch CDP (block m3u8 + ts)
await send('Fetch.enable', { patterns: [{ urlPattern: '*immersive*' }] });
let fetching = true;
const fetchHandler = async (ev) => {
  if (!fetching) return;
  await send('Fetch.failRequest', { requestId: ev.params.requestId, errorReason: 'Failed' }).catch(() => {});
};
ws.addEventListener('message', (ev) => {
  try { const m = JSON.parse(ev.data); if (m.method === 'Fetch.requestPaused') fetchHandler(m); } catch {}
});
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
await sleep(5000);
results.hlsError = await evJS(`({title:document.querySelector('.immersive-title')?.textContent?.trim(), state:document.querySelector('.immersive-state')?.textContent?.trim(), immersive:!!document.querySelector('.immersive'), canvas:!!document.querySelector('canvas'), retry:!!document.querySelector('.immersive-retry')})`);
console.log('HLSERR', JSON.stringify(results.hlsError));
await shot('09-error-hls.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1300);
fetching = false;
await send('Fetch.disable').catch(() => {});
results.afterHlsErrorClose = await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length})`);

// ---- context loss
results.context = {};
const ctxLoss = await evJS(`(()=>{const c=document.querySelector('canvas'); if(!c) return 'no-canvas'; const ext=c.getContext('webgl2')||c.getContext('webgl'); ext?.getExtension('WEBGL_lose_context')?.loseContext(); return 'lose-called';})()`);
await sleep(2500);
results.context.lost = await evJS(`({canvas:!!document.querySelector('canvas'), videos:document.querySelectorAll('video').length, labels:document.querySelectorAll('.atlas-label').length})`);
console.log('CTX', ctxLoss, JSON.stringify(results.context.lost));
await shot('10-contexto.png');
await evJS(`(()=>{const c=document.querySelector('canvas'); const ext=c?.getContext('webgl2')||c?.getContext('webgl'); ext?.getExtension('WEBGL_lose_context')?.restoreContext(); return true;})()`);
await sleep(3000);
results.context.restored = await evJS(`({canvas:!!document.querySelector('canvas'), labels:document.querySelectorAll('.atlas-label').length})`);
console.log('RESTORED', JSON.stringify(results.context.restored));

// ---- mobile 390x844
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.reload', { ignoreCache: true });
await sleep(7000);
let mReady = await evJS(`!!document.querySelector('canvas')`).catch(() => false);
results.mobile390 = { ready: mReady };
await shot('11-movil-390-globo.png');
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click(); return !!b;})()`);
await sleep(1000);
await focusDestino('Punta Cana');
await sleep(4500);
results.mobile390.windows = await evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino,paused:v.paused,select:!!document.querySelector('video[data-video-select]')})), overflowX:(document.documentElement.scrollWidth>innerWidth+1)})`);
console.log('M390WIN', JSON.stringify(results.mobile390.windows));
await shot('12-movil-390-ventana.png');
const mCenter = await evJS(`(()=>{const v=document.querySelector('video[data-video-select]'); if(!v) return null; const r=v.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2};})()`);
if (mCenter) await clickAt(mCenter.x, mCenter.y);
await sleep(5000);
results.mobile390.immersive = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); const s=document.querySelector('.immersive'); if(!v||!s) return {found:false}; const r=v.getBoundingClientRect(); return {found:true, paused:v.paused, muted:v.muted, rect:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}, iw:innerWidth, ih:innerHeight, overflowX:(document.documentElement.scrollWidth>innerWidth+1), controls:!!document.querySelector('.immersive-play'), closeVisible:!!document.querySelector('.immersive-close')};})()`);
console.log('M390IMM', JSON.stringify(results.mobile390.immersive));
await shot('13-movil-390-inmersiva.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// ---- mobile 360x800
await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });
await send('Page.reload', { ignoreCache: true });
await sleep(7000);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click(); return !!b;})()`);
await sleep(800);
await focusDestino('Punta Cana');
await sleep(4000);
results.mobile360 = await evJS(`({windows:document.querySelectorAll('video[data-video-destino]').length, overflowX:(document.documentElement.scrollWidth>innerWidth+1)})`);
console.log('M360', JSON.stringify(results.mobile360));
await shot('14-movil-360.png');

results.consoleLog = log.filter((x) => x.t !== 'netfail' || x.type !== 'Media');
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
console.log('CONSOLE', JSON.stringify(results.consoleLog.slice(-15)));
ws.close(); chrome.kill(); process.exit(0);
