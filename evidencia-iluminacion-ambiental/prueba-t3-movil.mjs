// T3 real (ventana 390 px desde el arranque) y reduced motion.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const MODE = process.argv[2] === 'reduced' ? 'reduced' : 't3';
const PORT = MODE === 'reduced' ? 9379 : 9377;
const profile = `C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-amb-${MODE}`;
const args = [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--mute-audio',
  '--window-size=390,844', `--user-data-dir=${profile}`, 'http://127.0.0.1:58400/seccion3',
];
if (MODE === 'reduced') args.splice(6, 0, '--force-prefers-reduced-motion');
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args, { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(500); }
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0; const pending = new Map(); const errors = [];
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text ?? '');
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
const waitFor = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(300); } return false; };
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await waitFor(`!!document.querySelector('.stage--ready')`, 60000);
await sleep(2500);
const out = { modo: MODE, reducido: await ev(`matchMedia('(prefers-reduced-motion: reduce)').matches`) };
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(600);
await ev(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Guiza')); it?.querySelector('.region-mini--play')?.click();})()`);
await waitFor(`!!document.querySelector('.immersive-video')`);
await sleep(3500);
out.estado = await ev(`(()=>{const v=document.querySelector('.immersive-video'); const a=document.querySelector('.immersive-ambient'); return {
  videoFit:v?getComputedStyle(v).objectFit:null, t:v?Math.round(v.currentTime*10)/10:null, paused:v?.paused,
  ambientOpacity:a?Number(getComputedStyle(a).opacity):null,
  ambientBg:a?getComputedStyle(a).backgroundImage.slice(0,50):null,
  canvasInFrame:!!document.querySelector('.immersive-frame canvas'),
  canvasEnEscenario:!!document.querySelector('.stage canvas'),
  toggle:document.querySelector('.immersive-ambient-toggle')?.textContent?.trim(),
  state:document.querySelector('.immersive-state')?.textContent?.trim()
};})()`);
out.fps = await ev(`(async()=>{let n=0;const t0=performance.now();await new Promise(r=>{function f(){n++;if(performance.now()-t0<1200)requestAnimationFrame(f);else r();}requestAnimationFrame(f);});return Math.round(n/((performance.now()-t0)/1000));})()`);
const s = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(`evidencia-iluminacion-ambiental/captures/${MODE}-guiza.png`, Buffer.from(s.data, 'base64'));

// Pausa: la luz se congela y no se analiza.
await ev(`document.querySelector('.immersive-play')?.click()`);
await sleep(1200);
out.pausa = await ev(`(()=>{const v=document.querySelector('.immersive-video'); const a=document.querySelector('.immersive-ambient'); return {paused:v?.paused, t:v?Math.round(v.currentTime*10)/10:null, ambientOpacity:Number(getComputedStyle(a).opacity)};})()`);

// Pestaña oculta: el vídeo se pausa y no hay trabajo.
await ev(`(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));})()`);
await sleep(1000);
out.oculta = await ev(`(()=>{const v=document.querySelector('.immersive-video'); return {paused:v?.paused};})()`);
out.errores = errors;
writeFileSync(`evidencia-iluminacion-ambiental/resultado-${MODE}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
ws.close(); chrome.kill(); process.exit(0);
