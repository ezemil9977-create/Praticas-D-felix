// Nueva York: desbloqueo real + reproducción completa con sonido + audio decodificado.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const PORT = 9371;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-ny';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, 'http://127.0.0.1:58400/seccion3'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(500); }
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { if (await ev(`!!document.querySelector('.stage--ready')`)) break; await sleep(1000); }
await sleep(2500);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(700);
await ev(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Nueva York')); it?.querySelector('.region-mini--play')?.click();})()`);
for (let i = 0; i < 40; i++) { if (await ev(`!!document.querySelector('.immersive-video')`)) break; await sleep(500); }
await sleep(3000);
const estado = `(()=>{const v=document.querySelector('.immersive-video'); return {title:document.querySelector('.immersive-title')?.textContent?.trim(), muted:v?.muted, paused:v?.paused, t:v?Math.round(v.currentTime*10)/10:null, d:v?Math.round((v.duration||0)*10)/10:null, ab:v?.webkitAudioDecodedByteCount, btn:document.querySelector('.immersive-sound')?.textContent?.trim(), state:document.querySelector('.immersive-state')?.textContent?.trim()};})()`;
const out = { antes: await ev(estado) };
const rect = await ev(`(()=>{const b=document.querySelector('.immersive-sound'); const r=b.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', buttons: 1, clickCount: 1 });
await sleep(60);
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', buttons: 0, clickCount: 1 });
await sleep(1500);
out.desbloqueado = await ev(estado);
await ev(`(()=>{const v=document.querySelector('.immersive-video'); if(v) v.playbackRate=4;})()`);
const t0 = Date.now();
while (Date.now() - t0 < 45000) {
  const e = await ev(estado);
  if (e.t >= (e.d ?? 0) - 0.4) break;
  await sleep(1500);
}
out.final = await ev(estado);
await ev(`(()=>{const v=document.querySelector('.immersive-video'); if(v) v.playbackRate=1;})()`);
writeFileSync('evidencia-audio-7/resultado-ny-completa.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
ws.close(); chrome.kill(); process.exit(0);
