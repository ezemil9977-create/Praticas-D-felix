import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'evidencia-videos-atlas';
mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:57731/seccion3';
const PORT = 9333;

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader',
  '--no-first-run',
  '--disable-extensions',
  '--mute-audio',
  '--window-size=1280,900',
  '--user-data-dir=C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audit-videos',
  URL,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(500);
  }
  throw new Error('sin CDP');
}

const wsUrl = await getWsUrl();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) rej(new Error(JSON.stringify(msg.error))); else res(msg.result);
  }
});
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result?.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}`, Buffer.from(r.data, 'base64'));
  console.log('shot', name);
}

await send('Page.enable');
await send('Runtime.enable');

// Espera al globo listo.
let ready = false;
for (let i = 0; i < 60; i++) {
  ready = await evalJs(`!!document.querySelector('.stage--ready') && !!document.querySelector('canvas')`).catch(() => false);
  if (ready) break;
  await sleep(1000);
}
console.log('GLOBE_READY', ready);
await sleep(5000);
await shot('01-globo-inicial.png');
console.log('PREVIEW_INITIAL', await evalJs(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino,paused:v.paused,src:v.currentSrc||v.getAttribute('src'),readyState:v.readyState,currentTime:v.currentTime,dur:v.duration}))})`));

// Abre el panel de regiones y enfoca Punta Cana.
await evalJs(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Regiones')); b?.scrollIntoView({block:'center'}); b?.click(); return !!b;})()`);
await sleep(1200);
await shot('02-panel-regiones.png');
console.log('REGIONS', await evalJs(`({items:document.querySelectorAll('.region-item').length, play:document.querySelectorAll('.region-mini--play').length, titles:[...document.querySelectorAll('.region-title')].map(e=>e.textContent)})`));
await evalJs(`(()=>{const b=document.querySelector('.region-mini'); b?.scrollIntoView({block:'center'}); b?.click(); return !!b;})()`);
await sleep(4500);
await shot('03-foco-puntacana-ventana.png');
console.log('PREVIEW_FOCUS', await evalJs(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino,paused:v.paused,muted:v.muted,loop:v.loop,src:v.currentSrc||v.getAttribute('src'),readyState:v.readyState,currentTime:v.currentTime,dur:v.duration,vw:v.videoWidth,vh:v.videoHeight})), labels:[...document.querySelectorAll('.atlas-video-label')].filter(e=>e.style.display!=='none').map(e=>e.textContent)})`));

// Abre la inmersión de Punta Cana (primer botón Ver vídeo).
await evalJs(`(()=>{const b=document.querySelector('.region-mini--play'); b?.scrollIntoView({block:'center'}); b?.click(); return !!b;})()`);
await sleep(6000);
await shot('04-inmersiva-puntacana.png');
console.log('IMMERSIVE', await evalJs(`(()=>{const v=document.querySelector('.immersive-video'); if(!v) return {found:false}; return {found:true,title:document.querySelector('.immersive-title')?.textContent,state:document.querySelector('.immersive-state')?.textContent?.trim(),paused:v.paused,muted:v.muted,readyState:v.readyState,currentTime:v.currentTime,duration:v.duration,vw:v.videoWidth,vh:v.videoHeight,src:(v.currentSrc||v.getAttribute('src')||'').slice(0,160),poster:v.poster};})()`));

// Cierra y comprueba liberación.
await evalJs(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Volver al globo')); b?.click(); return !!b;})()`);
await sleep(1500);
console.log('AFTER_CLOSE', await evalJs(`({immersive:!!document.querySelector('.immersive'), immersiveVideo:!!document.querySelector('.immersive-video'), previewVideos:document.querySelectorAll('video[data-video-destino]').length, allVideos:document.querySelectorAll('video').length})`));
await shot('05-tras-cerrar-inmersion.png');

// Fallback sin WebGL ya cubierto por tests jsdom; aquí se comprueba error sin romper: cierra panel.
await evalJs(`document.querySelector('.regions-toggle')?.click()`);
await sleep(800);
console.log('FINAL', await evalJs(`({canvas:!!document.querySelector('canvas'), labels:document.querySelectorAll('.atlas-label').length})`));

ws.close();
chrome.kill();
process.exit(0);
