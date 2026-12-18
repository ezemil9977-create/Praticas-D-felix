// Pruebas de navegador para la integración de audio de los 7 destinos.
// Chrome headless con CDP. Clics "reales" vía Input.dispatchMouseEvent (confiables).
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = 'evidencia-audio-7/captures';
mkdirSync(OUT, { recursive: true });
const PORT = 9361;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audio-7';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--window-size=1280,900', `--user-data-dir=${profile}`,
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
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + (m.params.exceptionDetails?.text ?? ''));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG ' + m.params.entry.text);
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
const evJS = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return { __error: r.exceptionDetails.text };
  return r.result?.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await evJS(expr)) return true; await sleep(300); } return false; };
const trustedClick = async (finder) => {
  await evJS(`(()=>{const el=${finder}; if(!el) return; const r=el.getBoundingClientRect(); window.scrollTo(0, Math.max(0, r.top + window.scrollY - 300));})()`);
  await sleep(250);
  const rect = await evJS(`(()=>{const el=${finder}; if(!el) return null; const r=el.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2), w:innerWidth, h:innerHeight};})()`);
  if (!rect || rect.x < 0 || rect.y < 0 || rect.x > rect.w || rect.y > rect.h) return false;
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(50);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', buttons: 0, clickCount: 1 });
  return true;
};
const findItem = (nombre) => `[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(${JSON.stringify(nombre)}))?.querySelector('.region-mini--play')`;
const openByName = async (nombre, trusted) => {
  if (!(await evJS(`document.querySelectorAll('.region-item').length > 0`))) {
    await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
  }
  await sleep(600);
  await evJS(`window.scrollTo(0,0)`);
  if (trusted) {
    const ok = await trustedClick(findItem(nombre));
    if (!ok) await evJS(`(${findItem(nombre)})?.click()`);
  } else {
    await evJS(`(${findItem(nombre)})?.click()`);
  }
  await waitFor(`!!document.querySelector('.immersive-video')`, 15000);
};
const estado = `(()=>{const v=document.querySelector('.immersive-video'); const vids=[...document.querySelectorAll('video')]; return {found:!!v, title:document.querySelector('.immersive-title')?.textContent?.trim(), t:v?Math.round(v.currentTime*10)/10:null, d:v?Math.round((v.duration||0)*10)/10:null, paused:v?.paused, muted:v?.muted, audioBytes:v?.webkitAudioDecodedByteCount ?? null, btn:document.querySelector('.immersive-sound')?.textContent?.trim(), state:document.querySelector('.immersive-state')?.textContent?.trim(), videos:vids.length, playing:vids.filter(x=>!x.paused).length};})()`;
const cerrar = async () => { await evJS(`document.querySelector('.immersive-close')?.click()`); await sleep(1600); };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await waitFor(`!!document.querySelector('.stage--ready')`, 60000);
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);

const resultados = { inicio: {}, siete: [], rapidos: [], sinAudio: [], ocultar: {}, cierre: {}, salida: {}, errores: errors };

resultados.inicio.previews = await evJS(`[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino, muted:v.muted, paused:v.paused}))`);
resultados.inicio.videos = await evJS(`document.querySelectorAll('video').length`);

const SIETE = [
  { nombre: 'Nueva York', id: 6 },
  { nombre: 'Skógafoss', id: 18 },
  { nombre: 'Sídney', id: 40 },
  { nombre: 'Cataratas Victoria', id: 27 },
  { nombre: 'Samaná', id: 3 },
  { nombre: 'Serengeti', id: 26 },
  { nombre: 'Guiza', id: 28 },
];

let primerAbierto = false;
for (const d of SIETE) {
  const errsAntes = errors.length;
  await openByName(d.nombre, !primerAbierto);
  const primer = !primerAbierto;
  primerAbierto = true;
  await sleep(3500);
  const inicial = await evJS(estado);
  // Reproducción completa acelerada (4x) o hasta 45 s de reloj.
  await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(v) v.playbackRate=4;})()`);
  const t0 = Date.now();
  let fin = null;
  while (Date.now() - t0 < 60000) {
    fin = await evJS(estado);
    if (!fin || fin.found === false) break;
    if (fin.t >= (fin.d ?? 0) - 0.4) break;
    await sleep(1200);
  }
  const tras = await evJS(estado);
  await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(v) v.playbackRate=1;})()`);
  resultados.siete.push({ destino: d.nombre, id: d.id, clicConfiadoInicial: primer, inicial, tras: fin ?? tras, erroresNuevos: errors.slice(errsAntes) });
  await cerrar();
}

// Cambio rápido entre dos destinos con audio.
await openByName('Nueva York', false);
await sleep(2500);
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(300);
await openByName('Samaná', false);
await sleep(2500);
resultados.rapidos.push(await evJS(estado));
await openByName('Serengeti', false);
await sleep(2500);
resultados.rapidos.push(await evJS(estado));
await cerrar();

// Destinos sin audio (incluye dos con pista en silencio digital).
for (const d of [{ nombre: 'Punta Cana', id: 1 }, { nombre: 'Río de Janeiro', id: 4 }, { nombre: 'Santorini', id: 14 }, { nombre: 'Bali', id: 32 }, { nombre: 'Diamond Beach', id: 21 }, { nombre: 'Uluru', id: 44 }]) {
  await openByName(d.nombre, false);
  await sleep(5000);
  const e = await evJS(estado);
  resultados.sinAudio.push({ destino: d.nombre, id: d.id, ...e });
  await cerrar();
}

// Pestaña oculta y regreso.
await openByName('Nueva York', false);
await sleep(3000);
await evJS(`(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));})()`);
await sleep(1200);
resultados.ocultar.oculta = await evJS(estado);
await evJS(`(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'});document.dispatchEvent(new Event('visibilitychange'));})()`);
await sleep(1200);
resultados.ocultar.regreso = await evJS(estado);

// Desbloqueo con clic físico real (CDP) sobre «Activar sonido».
const bloqueado = await evJS(estado);
resultados.desbloqueo = { antes: bloqueado };
if (bloqueado?.btn && bloqueado.btn.includes('Activar')) {
  const ok = await trustedClick(`document.querySelector('.immersive-sound')`);
  await sleep(2000);
  resultados.desbloqueo.clicConfiado = ok;
  resultados.desbloqueo.despues = await evJS(estado);
}
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}/audio-guiza-o-ultimo.png`, Buffer.from(shot.data, 'base64'));
await cerrar();

// Cierre: no queda vídeo ni audio.
resultados.cierre = await evJS(`({immersive:!!document.querySelector('.immersive'), videos:[...document.querySelectorAll('video')].map(v=>({muted:v.muted,paused:v.paused})), audiosSonando:[...document.querySelectorAll('video')].filter(v=>!v.paused&&!v.muted).length})`);

// Salida de /seccion3 (enlace del menú).
await evJS(`(()=>{const a=[...document.querySelectorAll('a')].find(x=>x.getAttribute('href')==='/seccion1'); a?.click();})()`);
await sleep(2500);
resultados.salida = await evJS(`({url:location.pathname, videos:document.querySelectorAll('video').length, sonando:[...document.querySelectorAll('video')].filter(v=>!v.paused).length})`);

resultados.errores = errors;
writeFileSync('evidencia-audio-7/resultados-navegador.json', JSON.stringify(resultados, null, 2));
console.log(JSON.stringify(resultados, null, 2));
ws.close(); chrome.kill(); process.exit(0);
