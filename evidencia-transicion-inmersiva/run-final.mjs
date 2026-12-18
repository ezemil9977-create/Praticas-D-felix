import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = 'evidencia-transicion-inmersiva';
const URL = 'http://127.0.0.1:56186/seccion3';
const PORT = 9339;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-transicion-final';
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
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) {
  const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false);
  if (ok) break; await sleep(1000);
}
await sleep(4000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(1000);

async function trip(name, id) {
  const out = {};
  await evJS(`window.scrollTo(0,0)`);
  out.focused = await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(name)})); const btn=it?.querySelector('.region-mini:not(.region-mini--play)'); btn?.click(); return !!btn;})()`);
  await sleep(4500);
  out.windows = await evJS(`({list:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect(); return {id:v.dataset.videoDestino, x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width)}})})`);
  await shot(`f-ventana-${id}.png`);
  const c = await evJS(`(()=>{const v=document.querySelector('video[data-video-select="${id}"]'); if(!v) return null; const r=v.getBoundingClientRect(); const el=document.elementFromPoint(r.x+r.width/2, r.y+r.height/2); return {x:r.x+r.width/2, y:r.y+r.height/2, topId: el&&el.dataset? el.dataset.videoSelect : (el? el.tagName: null)};})()`);
  out.click = c;
  if (c) await clickAt(c.x, c.y);
  await sleep(700);
  await shot(`f-expansion-${id}.png`);
  await sleep(6500);
  await shot(`f-inmersiva-${id}.png`);
  out.immersion = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(!v) return {found:false}; const r=v.getBoundingClientRect(); return {found:true,title:document.querySelector('.immersive-title')?.textContent?.trim(),paused:v.paused,muted:v.muted,t:v.currentTime,d:v.duration,vw:v.videoWidth,vh:v.videoHeight,rect:{w:Math.round(r.width),h:Math.round(r.height)},fs:!!document.fullscreenElement};})()`);
  await evJS(`document.querySelector('.immersive-play')?.click()`);
  await sleep(1000);
  out.paused = await evJS(`({paused:document.querySelector('.immersive-video')?.paused, t:document.querySelector('.immersive-video')?.currentTime, btn:document.querySelector('.immersive-play')?.textContent?.trim()})`);
  await evJS(`document.querySelector('.immersive-play')?.click()`);
  await sleep(1200);
  out.resumed = await evJS(`({paused:document.querySelector('.immersive-video')?.paused, t:document.querySelector('.immersive-video')?.currentTime})`);
  await evJS(`document.querySelector('.immersive-sound')?.click()`);
  await sleep(700);
  out.soundOn = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, paused:document.querySelector('.immersive-video')?.paused})`);
  await evJS(`document.querySelector('.immersive-sound')?.click()`);
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1700);
  out.afterClose = await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length, previews:document.querySelectorAll('video[data-video-destino]').length, fs:!!document.fullscreenElement})`);
  await shot(`f-regreso-${id}.png`);
  return out;
}
results.pc = await trip('Punta Cana', 1);
console.log('PC', JSON.stringify(results.pc).slice(0, 1100));
results.sd = await trip('Santo Domingo', 2);
console.log('SD', JSON.stringify(results.sd).slice(0, 1100));
results.sam = await trip('Samaná', 3);
console.log('SAM', JSON.stringify(results.sam).slice(0, 1100));

// rapid
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(n))?.querySelector('.region-mini--play'); f('Punta Cana')?.click(); return 1;})()`);
await sleep(400);
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(n))?.querySelector('.region-mini--play'); f('Santo Domingo')?.click(); return 1;})()`);
await sleep(400);
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Samaná'))?.querySelector('.region-mini--play')?.click(); return 1;})()`);
await sleep(6000);
results.rapid = await evJS(`({title:document.querySelector('.immersive-title')?.textContent?.trim(), paused:document.querySelector('.immersive-video')?.paused, state:document.querySelector('.immersive-state')?.textContent?.trim(), error:document.querySelector('.immersive-state')?.textContent?.includes('no se pudo'), videos:document.querySelectorAll('video').length})`);
console.log('RAPID', JSON.stringify(results.rapid));
await shot('f-rapido.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// ended -> sound restarts (H-03)
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
await sleep(3200);
await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(v&&v.duration>0) v.currentTime=v.duration-0.2; return true;})()`);
await sleep(1800);
results.ended = await evJS(`({ended:document.querySelector('.immersive-video')?.ended, paused:document.querySelector('.immersive-video')?.paused, state:document.querySelector('.immersive-state')?.textContent?.trim()})`);
await evJS(`document.querySelector('.immersive-sound')?.click()`);
await sleep(1200);
results.afterSound = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, paused:document.querySelector('.immersive-video')?.paused, ended:document.querySelector('.immersive-video')?.ended, t:document.querySelector('.immersive-video')?.currentTime})`);
console.log('ENDED', JSON.stringify(results.ended), JSON.stringify(results.afterSound));
await shot('f-fin-sonido.png');
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// 10 cycles
results.cycles = [];
for (let i = 0; i < 10; i++) {
  await evJS(`window.scrollTo(0,0)`);
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.querySelector('.region-mini--play')?.click(); return 1;})()`);
  await sleep(2200);
  if (i % 2 === 0) await evJS(`document.querySelector('.immersive-close')?.click()`);
  else { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' }); }
  await sleep(1300);
  results.cycles.push(await evJS(`({immersive:!!document.querySelector('.immersive'), immVideos:document.querySelectorAll('.immersive-video').length, previews:document.querySelectorAll('video[data-video-destino]').length})`));
}
console.log('CYCLES', JSON.stringify(results.cycles));
results.log = log;
writeFileSync(`${OUT}/results-final.json`, JSON.stringify(results, null, 2));
ws.close(); chrome.kill(); process.exit(0);
