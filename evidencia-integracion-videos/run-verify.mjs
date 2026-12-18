import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = 'evidencia-integracion-videos/captures';
mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:58400/seccion3';
const PORT = 9341;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-integracion-13';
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
  if (m.method === 'Runtime.exceptionThrown') log.push((m.params.exceptionDetails?.text || '').slice(0, 300));
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evJS(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result?.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}`, Buffer.from(r.data, 'base64'));
}
const results = {};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { const ok = await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false); if (ok) break; await sleep(1000); }
await sleep(3500);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(800);
results.panel = await evJS(`({items:document.querySelectorAll('.region-item').length, play:document.querySelectorAll('.region-mini--play').length, noVideo:document.querySelectorAll('.region-novideo').length})`);
await shot('panel-50.png');
console.log('PANEL', JSON.stringify(results.panel));

async function trip(nombre, id, etiqueta) {
  const out = {};
  await evJS(`window.scrollTo(0,0)`);
  const found = await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(nombre)})); const btn=it?.querySelector('.region-mini--play'); return !!btn;})()`);
  out.found = found;
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(nombre)})); it?.querySelector('.region-mini--play')?.click();})()`);
  await sleep(5000);
  out.immersion = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(!v) return {found:false}; return {title:document.querySelector('.immersive-title')?.textContent?.trim(), paused:v.paused, t:Math.round(v.currentTime*10)/10, d:v.duration, vw:v.videoWidth, vh:v.videoHeight, src:(v.currentSrc||v.src).split('/media/')[1]};})()`);
  await shot(`inmersion-${id}.png`);
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1500);
  out.afterClose = await evJS(`({immersive:!!document.querySelector('.immersive'), videos:document.querySelectorAll('video').length})`);
  console.log(etiqueta, JSON.stringify(out.immersion));
  return out;
}
results.trips = {};
for (const [n, id] of [['Punta Cana', 1], ['Santo Domingo', 2], ['Samaná', 3], ['Estambul', 45], ['Milford Sound', 41], ['Costa Amalfitana', 20]]) {
  results.trips[id] = await trip(n, id, n.toUpperCase());
}

// Cambio rápido: 1 → 2 → 3
await evJS(`window.scrollTo(0,0)`);
for (const n of ['Punta Cana', 'Santo Domingo', 'Samaná']) {
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(n)})); it?.querySelector('.region-mini--play')?.click();})()`);
  await sleep(350);
}
await sleep(5500);
results.rapid = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); return {title:document.querySelector('.immersive-title')?.textContent?.trim(), paused:v?.paused, src:(v?.currentSrc||'').split('/media/')[1], state:document.querySelector('.immersive-state')?.textContent?.trim(), videos:document.querySelectorAll('video').length};})()`);
await shot('rapido-samana.png');
console.log('RAPID', JSON.stringify(results.rapid));
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// Móvil 390x844
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await sleep(800);
await evJS(`window.scrollTo(0,0)`);
results.mobile = await evJS(`({overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, play: document.querySelectorAll('.region-mini--play').length})`);
await shot('movil-390x844.png');
console.log('MOBILE', JSON.stringify(results.mobile));
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(600);
results.log = log;
writeFileSync('evidencia-integracion-videos/resultados-verificacion.json', JSON.stringify(results, null, 2));
ws.close(); chrome.kill(); process.exit(0);
