import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const OUT = 'evidencia-auditoria-audio/captures';
mkdirSync(OUT, { recursive: true });
const PORT = 9351;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audio-13';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--autoplay-policy=user-gesture-required', '--window-size=1280,900',
  `--user-data-dir=${profile}`, 'http://127.0.0.1:58400/seccion3',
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
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
const evJS = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { if (await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
const r1 = await evJS(`({ previews:[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino, muted:v.muted, paused:v.paused})), immVideos:document.querySelectorAll('.immersive-video').length })`);
console.log('ANTES', JSON.stringify(r1));

await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(700);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Samaná')); it?.querySelector('.region-mini--play')?.click();})()`);
await sleep(5000);
const r2 = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); return {found:!!v, muted:v?.muted, paused:v?.paused, t:v?.currentTime, title:document.querySelector('.immersive-title')?.textContent?.trim(), soundBtn:document.querySelector('.immersive-sound')?.textContent?.trim(), state:document.querySelector('.immersive-state')?.textContent?.trim(), previews:document.querySelectorAll('video[data-video-destino]').length};})()`);
console.log('INMERSION', JSON.stringify(r2));
const shot1 = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}/inmersion-sonido.png`, Buffer.from(shot1.data, 'base64'));

// Silenciar y volver a activar con el botón
await evJS(`document.querySelector('.immersive-sound')?.click()`);
await sleep(600);
const r3 = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, btn:document.querySelector('.immersive-sound')?.textContent?.trim()})`);
await evJS(`document.querySelector('.immersive-sound')?.click()`);
await sleep(600);
const r4 = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, btn:document.querySelector('.immersive-sound')?.textContent?.trim()})`);
console.log('BOTON', JSON.stringify(r3), JSON.stringify(r4));

await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1600);
const r5 = await evJS(`({immersive:!!document.querySelector('.immersive'), videos:document.querySelectorAll('video').length})`);
console.log('CIERRE', JSON.stringify(r5));
ws.close(); chrome.kill(); process.exit(0);
