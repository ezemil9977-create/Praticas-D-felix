// Pruebas de la iluminación ambiental en Chrome headless.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = 'evidencia-iluminacion-ambiental/captures';
mkdirSync(OUT, { recursive: true });
const PORT = 9373;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-ambient';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--mute-audio',
  '--window-size=1280,900', `--user-data-dir=${profile}`,
  'http://127.0.0.1:58400/seccion3',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 80; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page'); if (p?.webSocketDebuggerUrl) return p.webSocketDebuggerUrl; } catch {}
    await sleep(500);
  } throw new Error('sin CDP');
}
const ws = new WebSocket(await getWs());
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0; const pending = new Map(); const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + (m.params.exceptionDetails?.text ?? ''));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG ' + m.params.entry.text);
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
const waitFor = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(300); } return false; };
const openByName = async (nombre) => {
  if (!(await ev(`document.querySelectorAll('.region-item').length > 0`))) {
    await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
  }
  await sleep(600);
  await ev(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(nombre)})); it?.querySelector('.region-mini--play')?.click();})()`);
  await waitFor(`!!document.querySelector('.immersive-video')`);
  await waitFor(`document.querySelector('.immersive-state')?.textContent?.includes('Reproduciendo')`, 15000);
  await sleep(2500);
};
const estado = `(()=>{
  const v=document.querySelector('.immersive-video');
  const frame=document.querySelector('.immersive-frame');
  const amb=document.querySelector('.immersive-ambient');
  const canvas=document.querySelector('.immersive-frame canvas.atlas-canvas--ambient');
  const stageCanvas=document.querySelector('.stage canvas');
  return {
    videoFit:v?getComputedStyle(v).objectFit:null,
    videoMuted:v?.muted, t:v?Math.round(v.currentTime*10)/10:null,
    ambientCssOpacity:amb?Number(getComputedStyle(amb).opacity):null,
    ambientBg:amb?getComputedStyle(amb).backgroundImage.slice(0,60):null,
    canvasInFrame:!!canvas,
    canvasSize:canvas?{w:canvas.width,h:canvas.height,cw:canvas.clientWidth,ch:canvas.clientHeight}:null,
    stageCanvasVisible:stageCanvas?getComputedStyle(stageCanvas).visibility:null,
    toggle:document.querySelector('.immersive-ambient-toggle')?.textContent?.trim(),
    panel:!!document.querySelector('.immersive-ambient-ui'),
    state:document.querySelector('.immersive-state')?.textContent?.trim(),
  };
})()`;
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(s.data, 'base64'));
};
const fps = async () => ev(`(async()=>{let n=0;const t0=performance.now();await new Promise(r=>{function f(){n++;if(performance.now()-t0<1500)requestAnimationFrame(f);else r();}requestAnimationFrame(f);});return Math.round(n/((performance.now()-t0)/1000));})()`);

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await waitFor(`!!document.querySelector('.stage--ready')`, 60000);
await sleep(3000);

const out = { escritorio: {}, movil: {}, controles: {}, cierre: {}, errores: [] };

await openByName('Sídney');
out.escritorio.sydney = await ev(estado);
out.escritorio.fpsConAmbiente = await fps();
await shot('escritorio-sidney-ambiente');

await ev(`document.querySelector('.immersive-ambient-toggle')?.click()`);
await sleep(1200);
out.controles.apagado = await ev(estado);
out.controles.fpsSinAmbiente = await fps();
await shot('escritorio-sidney-apagado');

await ev(`document.querySelector('.immersive-ambient-toggle')?.click()`);
await sleep(1500);
out.controles.encendido = await ev(estado);
out.controles.panelAbierto = await ev(`!!document.querySelector('.immersive-ambient-ui')`);

// Slider de intensidad al 20 % y de vuelta al 55 %.
await ev(`(()=>{const i=document.querySelectorAll('.immersive-ambient-ui input[type=range]')[0]; const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'20'); i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await sleep(800);
out.controles.intensidad20 = await ev(`document.querySelectorAll('.immersive-ambient-ui input[type=range]')[0]?.value`);
await ev(`(()=>{const i=document.querySelectorAll('.immersive-ambient-ui input[type=range]')[0]; const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'55'); i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await sleep(600);

await ev(`document.querySelector('.immersive-close')?.click()`);
await sleep(1800);
out.cierre = await ev(`({immersive:!!document.querySelector('.immersive'), canvasEnEscenario:!!document.querySelector('.stage canvas:not(.atlas-canvas--ambient)'), canvasEnFrame:!!document.querySelector('.immersive-frame canvas')})`);

// Móvil 390×844.
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await sleep(1200);
await openByName('Guiza');
out.movil.guiza = await ev(estado);
out.movil.fps = await fps();
await shot('movil-guiza-ambiente');
await ev(`document.querySelector('.immersive-close')?.click()`);
await sleep(1800);

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await sleep(800);
await openByName('Serengeti');
out.escritorio.serengeti = await ev(estado);
await shot('escritorio-serengeti-ambiente');
await ev(`document.querySelector('.immersive-close')?.click()`);
await sleep(1800);

out.errores = errors;
writeFileSync('evidencia-iluminacion-ambiental/resultados-navegador.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
ws.close(); chrome.kill(); process.exit(0);
