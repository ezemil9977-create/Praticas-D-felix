// Rampa de luz por fases + audio intacto (desbloqueo con clic real).
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const PORT = 9383;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-amb-ramp';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`, 'http://127.0.0.1:58400/seccion3'], { stdio: 'ignore' });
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
const waitFor = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(200); } return false; };
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await waitFor(`!!document.querySelector('.stage--ready')`, 60000);
await sleep(2500);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(600);
const lectura = `(()=>{const v=document.querySelector('.immersive-video'); const a=document.querySelector('.immersive-ambient'); return {fase:document.querySelector('.immersive-state')?.textContent?.trim(), luz:Number(getComputedStyle(a).opacity), t:v?Math.round(v.currentTime*10)/10:null, muted:v?.muted, audio:v?.webkitAudioDecodedByteCount ?? null, canvas:!!document.querySelector('.immersive-frame canvas')};})()`;
const out = { rampa: [], };
await ev(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Sídney')); it?.querySelector('.region-mini--play')?.click();})()`);
// Muestreo rápido de la entrada.
const t0 = Date.now();
while (Date.now() - t0 < 2600) {
  out.rampa.push({ ms: Date.now() - t0, ...(await ev(lectura)) });
  await sleep(120);
}
await sleep(2500);
out.reposo = await ev(lectura);
// Audio con clic real sobre «Activar sonido» si está bloqueado.
if (out.reposo.muted) {
  const rect = await ev(`(()=>{const b=document.querySelector('.immersive-sound'); const r=b.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', buttons: 1, clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(2000);
}
out.conAudio = await ev(lectura);
// Salida: la luz baja y desaparece.
await ev(`document.querySelector('.immersive-close')?.click()`);
await sleep(300);
out.salidaMedia = await ev(`({luz:Number(getComputedStyle(document.querySelector('.immersive-ambient')).opacity), fase:document.querySelector('.immersive-state')?.textContent?.trim()})`).catch(() => null);
await sleep(2000);
out.salida = await ev(`({immersive:!!document.querySelector('.immersive'), canvasEnEscenario:!!document.querySelector('.stage canvas'), canvasEnFrame:!!document.querySelector('.immersive-frame canvas')})`);
out.errores = errors;
writeFileSync('evidencia-iluminacion-ambiental/resultado-transicion.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
ws.close(); chrome.kill(); process.exit(0);
