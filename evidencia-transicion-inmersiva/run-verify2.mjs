import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'evidencia-transicion-inmersiva';
mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:56186/seccion3';
const PORT = 9338;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion2';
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
  if (m.method === 'Runtime.exceptionThrown') log.push({ t: 'exception', text: (m.params.exceptionDetails?.text || '') });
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
await evJS(`window.scrollTo(0,0)`);
await shot('01-globo.png');

// ============ Continuous recording via screencast (Punta Cana full trip) ============
await send('Page.startScreencast', { format: 'png', quality: 80, everyNthFrame: 2 });
const frames = [];
let recording = true;
const frameHandler = (ev) => {
  if (!recording) return;
  const d = ev.params.data;
  frames.push(Buffer.from(d, 'base64'));
  send('Page.screencastFrameAck', { sessionId: ev.params.sessionId }).catch(() => {});
};
ws.addEventListener('message', (ev) => {
  try { const m = JSON.parse(ev.data); if (m.method === 'Page.screencastFrame') frameHandler(m); } catch {}
});
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click(); return !!b;})()`);
await sleep(1200);
results.rec = {};
results.rec.focus = await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); const btn=it?.querySelector('.region-mini:not(.region-mini--play)'); btn?.click(); return !!btn;})()`);
await sleep(4500);
await shot('03-ventana-puntacana.png');
const center = await evJS(`(()=>{const v=document.querySelector('video[data-video-select="1"]'); if(!v) return null; const r=v.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2, w:r.width, h:r.height, pe:getComputedStyle(v).pointerEvents, inView:(r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight)};})()`);
results.rec.winCenter = center;
console.log('WIN1', JSON.stringify(center));
if (center) await clickAt(center.x, center.y);
await sleep(700);
await shot('04a-expansion.png');
await sleep(6000);
await shot('04-inmersiva-puntacana.png');
results.rec.immersion = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); const s=document.querySelector('.immersive'); if(!v||!s) return {found:false}; const r=v.getBoundingClientRect(); const sr=s.getBoundingClientRect();
  return {found:true,title:document.querySelector('.immersive-title')?.textContent?.trim(),paused:v.paused,muted:v.muted,controls:v.controls,readyState:v.readyState,currentTime:v.currentTime,duration:v.duration,vw:v.videoWidth,vh:v.videoHeight,
    rect:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}, rootRect:{x:Math.round(sr.x),y:Math.round(sr.y),w:Math.round(sr.width),h:Math.round(sr.height)}, iw:innerWidth, ih:innerHeight,
    fs:!!document.fullscreenElement, state:document.querySelector('.immersive-state')?.textContent?.trim(), playBtn:document.querySelector('.immersive-play')?.textContent?.trim(), timeLabel:document.querySelector('.immersive-time')?.textContent?.trim()};})()`);
console.log('RECIMM', JSON.stringify(results.rec.immersion));
// pause/resume/sound inside recording flow (short)
await evJS(`document.querySelector('.immersive-play')?.click()`);
await sleep(1000);
results.rec.afterPause = await evJS(`({paused:document.querySelector('.immersive-video')?.paused, t1:document.querySelector('.immersive-video')?.currentTime})`);
await sleep(1000);
results.rec.pauseFrozen = await evJS(`document.querySelector('.immersive-video')?.currentTime`);
results.rec.pauseWorks = Math.abs((results.rec.pauseFrozen ?? -9) - (results.rec.afterPause?.t1 ?? -8)) < 0.06;
await evJS(`document.querySelector('.immersive-play')?.click()`);
await sleep(900);
results.rec.afterResume = await evJS(`({paused:document.querySelector('.immersive-video')?.paused})`);
await evJS(`document.querySelector('.immersive-sound')?.click()`);
await sleep(600);
results.rec.soundOn = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, paused:document.querySelector('.immersive-video')?.paused})`);
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1800);
results.rec.afterClose = await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length, previews:document.querySelectorAll('video[data-video-destino]').length, canvas:!!document.querySelector('canvas')})`);
await shot('05-regreso-puntacana.png');
recording = false;
await send('Page.stopScreencast').catch(() => {});
results.rec.framesCaptured = frames.length;
console.log('REC', JSON.stringify(results.rec));

// re-open via panel for Santo Domingo & Samana (window-click path already proven for PC)
results.destinations = { 'Punta Cana': results.rec };
for (const d of [{ name: 'Santo Domingo', slug: 'santo-domingo' }, { name: 'Samaná', slug: 'samana' }]) {
  const out = {};
  await evJS(`window.scrollTo(0,0)`);
  out.focused = await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(d.name)})); const btn=it?.querySelector('.region-mini:not(.region-mini--play)'); btn?.click(); return !!btn;})()`);
  await sleep(4500);
  await shot(`03-ventana-${d.slug}.png`);
  const c = await evJS(`(()=>{const v=document.querySelector('video[data-video-select]'); if(!v) return null; const r=v.getBoundingClientRect(); return {id:v.dataset.videoSelect, x:r.x+r.width/2, y:r.y+r.height/2};})()`);
  out.winCenter = c;
  if (c) await clickAt(c.x, c.y);
  await sleep(7000);
  await shot(`04-inmersiva-${d.slug}.png`);
  out.immersion = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(!v) return {found:false}; return {found:true,title:document.querySelector('.immersive-title')?.textContent?.trim(),paused:v.paused,muted:v.muted,currentTime:v.currentTime,duration:v.duration};})()`);
  await evJS(`document.querySelector('.immersive-play')?.click()`);
  await sleep(800);
  out.afterPause = await evJS(`({paused:document.querySelector('.immersive-video')?.paused})`);
  await evJS(`document.querySelector('.immersive-play')?.click()`);
  await sleep(700);
  out.afterResume = await evJS(`({paused:document.querySelector('.immersive-video')?.paused})`);
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1600);
  out.afterClose = await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length})`);
  await shot(`05-regreso-${d.slug}.png`);
  results.destinations[d.name] = out;
  console.log('DEST', d.name, JSON.stringify(out).slice(0, 900));
}

// rapid change
await evJS(`window.scrollTo(0,0)`);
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

// ended + sound restart (H-03)
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return !!it;})()`);
await sleep(3000);
await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(v && v.duration>0) v.currentTime=v.duration-0.3; return true;})()`);
await sleep(1600);
results.ended = await evJS(`({ended:document.querySelector('.immersive-video')?.ended, paused:document.querySelector('.immersive-video')?.paused, playBtn:document.querySelector('.immersive-play')?.textContent?.trim(), state:document.querySelector('.immersive-state')?.textContent?.trim()})`);
await evJS(`document.querySelector('.immersive-sound')?.click()`);
await sleep(1100);
results.afterSoundOnEnded = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, paused:document.querySelector('.immersive-video')?.paused, ended:document.querySelector('.immersive-video')?.ended, time:document.querySelector('.immersive-video')?.currentTime})`);
console.log('ENDED', JSON.stringify(results.ended), JSON.stringify(results.afterSoundOnEnded));
await shot('07-sonido-tras-fin.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// 10 cycles: button + Escape alternating
results.cycles = [];
for (let i = 0; i < 10; i++) {
  await evJS(`window.scrollTo(0,0)`);
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
  await sleep(2400);
  if (i % 2 === 0) {
    await evJS(`document.querySelector('.immersive-close')?.click()`);
  } else {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
  }
  await sleep(1300);
  results.cycles.push(await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length, previews:document.querySelectorAll('video[data-video-destino]').length, all:document.querySelectorAll('video').length})`));
}
console.log('CYCLES', JSON.stringify(results.cycles));

// mobile 390
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.reload', { ignoreCache: true });
await sleep(8000);
await shot('11-movil-390-globo.png');
results.mobile390 = {};
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(1000);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini:not(.region-mini--play)')?.click();})()`);
await sleep(4500);
results.mobile390.windows = await evJS(`({n:document.querySelectorAll('video[data-video-destino]').length, ids:[...document.querySelectorAll('video[data-video-destino]')].map(v=>v.dataset.videoDestino), overflowX:document.documentElement.scrollWidth>innerWidth+1})`);
console.log('M390WIN', JSON.stringify(results.mobile390.windows));
await shot('12-movil-390-ventana.png');
const mc = await evJS(`(()=>{const v=document.querySelector('video[data-video-select]'); if(!v) return null; const r=v.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2};})()`);
if (mc) await clickAt(mc.x, mc.y);
await sleep(6000);
results.mobile390.immersive = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); const s=document.querySelector('.immersive'); if(!v||!s) return {found:false}; const r=v.getBoundingClientRect(); return {found:true,paused:v.paused,muted:v.muted,iw:innerWidth,ih:innerHeight,rect:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)},overflowX:document.documentElement.scrollWidth>innerWidth+1,hasPlay:!!document.querySelector('.immersive-play'),hasClose:!!document.querySelector('.immersive-close')};})()`);
console.log('M390IMM', JSON.stringify(results.mobile390.immersive));
await shot('13-movil-390-inmersiva.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// mobile 360
await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });
await send('Page.reload', { ignoreCache: true });
await sleep(8000);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini:not(.region-mini--play)')?.click();})()`);
await sleep(4000);
results.mobile360 = await evJS(`({windows:document.querySelectorAll('video[data-video-destino]').length, overflowX:document.documentElement.scrollWidth>innerWidth+1})`);
console.log('M360', JSON.stringify(results.mobile360));
await shot('14-movil-360.png');

results.consoleLog = log;
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
writeFileSync(`${OUT}/frames.json`, JSON.stringify(frames.map((b) => b.length)));
console.log('FRAMES', frames.length, 'CONSOLE', JSON.stringify(log.slice(-10)));
ws.close(); chrome.kill(); process.exit(0);
