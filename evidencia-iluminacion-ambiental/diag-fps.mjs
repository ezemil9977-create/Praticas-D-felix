// Aísla el coste: ¿dibujo o composición del canvas?
import { spawn } from 'node:child_process';
const PORT = 9375;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-amb-fps';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, 'http://127.0.0.1:58400/seccion3'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(500); }
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
const fps = () => ev(`(async()=>{let n=0;const t0=performance.now();await new Promise(r=>{function f(){n++;if(performance.now()-t0<1500)requestAnimationFrame(f);else r();}requestAnimationFrame(f);});return Math.round(n/((performance.now()-t0)/1000));})()`);
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { if (await ev(`!!document.querySelector('.stage--ready')`)) break; await sleep(1000); }
await sleep(2500);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(600);
await ev(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Nueva York')); it?.querySelector('.region-mini--play')?.click();})()`);
for (let i = 0; i < 40; i++) { if (await ev(`!!document.querySelector('.immersive-frame canvas')`)) break; await sleep(500); }
await sleep(3000);
const out = {};
out.canvas = await ev(`(()=>{const c=document.querySelector('.immersive-frame canvas');return c?{w:c.width,h:c.height,css:getComputedStyle(c).cssText||'',disp:getComputedStyle(c).display}:null})()`);
out.fpsAmbiente = await fps();
await ev(`document.querySelector('.immersive-frame canvas').style.display='none'`);
await sleep(500);
out.fpsCanvasOculto = await fps();
await ev(`document.querySelector('.immersive-frame canvas').style.display=''`);
await ev(`(()=>{const a=document.querySelector('.immersive-ambient'); a.style.display='none';})()`);
await sleep(500);
out.fpsSoloCanvas = await fps();
await ev(`(()=>{const a=document.querySelector('.immersive-ambient'); a.style.display='';})()`);
await sleep(400);
console.log(JSON.stringify(out, null, 2));
ws.close(); chrome.kill(); process.exit(0);
