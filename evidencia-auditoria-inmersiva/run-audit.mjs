import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'evidencia-auditoria-inmersiva';
mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:57731/seccion3';
const PORT = 9334;

const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audit-inmersiva';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
  '--no-first-run', '--disable-extensions', '--mute-audio',
  '--window-size=1280,900', `--user-data-dir=${profile}`, URL,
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
  if (m.method === 'Runtime.consoleAPICalled') {
    log.push({ t: 'console', type: m.params.type, args: (m.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 500) });
  }
  if (m.method === 'Runtime.exceptionThrown') {
    log.push({ t: 'exception', text: (m.params.exceptionDetails?.text || '') + ' ' + (m.params.exceptionDetails?.exception?.description || '').slice(0, 400) });
  }
  if (m.method === 'Network.loadingFailed') {
    log.push({ t: 'netfail', url: m.params.requestId, err: m.params.errorText, type: m.params.type });
  }
  if (m.method === 'Network.responseReceived' && m.params.response?.status >= 400) {
    log.push({ t: 'net' + m.params.response.status, url: m.params.response.url });
  }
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
const results = {};
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

let ready = false;
for (let i = 0; i < 60; i++) {
  ready = await evJS(`!!document.querySelector('.stage--ready') && !!document.querySelector('canvas')`).catch(() => false);
  if (ready) break; await sleep(1000);
}
console.log('GLOBE_READY', ready);
await sleep(5000);
await shot('01-globo-inicial.png');
results.A = await evJS(`(()=>{const vids=[...document.querySelectorAll('video')].map(v=>({src:(v.currentSrc||v.getAttribute('src')||'').slice(0,120),paused:v.paused})); 
 return {canvas:!!document.querySelector('canvas'), labels:document.querySelectorAll('.atlas-label').length, videos:url(vids), urls:vids, url:location.href}; function url(a){return a.length}})()`).catch(async()=>({err:'eval fail'}));
// geo menu check
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Visualización geográfica')); b?.click(); return !!b;})()`);
await sleep(1000);
results.A_geo = await evJS(`({body:!!document.querySelector('.geo-body'), switches:document.querySelectorAll('.switch').length, toggles:[...document.querySelectorAll('.geo-toggle')].map(b=>b.textContent.trim())})`);
await shot('01b-menu-geografico.png');
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Visualización geográfica')); b?.click();})()`);
results.console_after_A = log.filter(x=>x.t!=='netfail').slice(-20);

// ---- B/C: panel regiones, foco cada destino, ventana, inmersion, controles, regreso
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Regiones')); b?.click(); return !!b;})()`);
await sleep(1200);
await shot('02-panel-regiones.png');
results.panel = await evJS(`({items:document.querySelectorAll('.region-item').length, titles:[...document.querySelectorAll('.region-title')].map(e=>e.textContent), playButtons:document.querySelectorAll('.region-mini--play').length, novideo:document.querySelectorAll('.region-novideo').length})`);

const dests = [
  { name: 'Punta Cana', slug: 'puntacana' },
  { name: 'Santo Domingo', slug: 'santo-domingo' },
  { name: 'Samaná', slug: 'samana' },
];
results.destinations = {};
for (const d of dests) {
  const out = {};
  // click "Ver en el globo" for this destino: find row containing name
  const clickedFocus = await evJS(`(()=>{const items=[...document.querySelectorAll('.region-item')]; const it=items.find(x=>x.textContent.includes('${d.name}')); const btn=it?.querySelector('.region-mini:not(.region-mini--play)'); btn?.scrollIntoView({block:'center'}); btn?.click(); return !!btn;})()`);
  out.focusClicked = clickedFocus;
  await sleep(4500);
  await shot(`03-ventana-${d.slug}.png`);
  out.preview = await evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino,paused:v.paused,muted:v.muted,loop:v.loop,src:(v.currentSrc||v.getAttribute('src')||'').slice(-60),readyState:v.readyState,currentTime:v.currentTime,dur:v.duration,vw:v.videoWidth,vh:v.videoHeight,w:v.getBoundingClientRect().width,h:v.getBoundingClientRect().height})), labels:[...document.querySelectorAll('.atlas-video-label')].filter(e=>e.style.display!=='none').map(e=>e.textContent)})`);
  // click on canvas at window center? try: does clicking window do anything? record element at window center
  out.elementAtWindowCenter = await evJS(`(()=>{const v=document.querySelector('video[data-video-destino]'); if(!v) return null; const r=v.getBoundingClientRect(); const el=document.elementFromPoint(r.x+r.width/2, r.y+r.height/2); return el? (el.tagName+'.'+(el.className||'')) : null;})()`);
  // Immersion via "Ver vídeo"
  const clickedPlay = await evJS(`(()=>{const items=[...document.querySelectorAll('.region-item')]; const it=items.find(x=>x.textContent.includes('${d.name}')); const btn=it?.querySelector('.region-mini--play'); btn?.scrollIntoView({block:'center'}); btn?.click(); return !!btn;})()`);
  out.playClicked = clickedPlay;
  await sleep(350);
  await shot(`04a-transicion-${d.slug}.png`);
  const immAtOpen = await evJS(`(()=>{const s=document.querySelector('.immersive'); if(!s) return {found:false}; const r=s.getBoundingClientRect(); const v=document.querySelector('.immersive-video'); return {found:true,title:document.querySelector('.immersive-title')?.textContent,rect:{x:r.x,y:r.y,w:r.width,h:r.height}, scrollY:window.scrollY, videoPaused:v?.paused, state:document.querySelector('.immersive-state')?.textContent?.trim()};})()`);
  out.immersionAtOpen = immAtOpen;
  await sleep(6000);
  await shot(`04-inmersiva-${d.slug}.png`);
  out.immersion = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); if(!v) return {found:false}; const r=v.getBoundingClientRect(); const head=document.querySelector('.immersive-head'); const hr=head?.getBoundingClientRect();
    return {found:true,title:document.querySelector('.immersive-title')?.textContent,stateText:document.querySelector('.immersive-state')?.textContent?.trim(),paused:v.paused,muted:v.muted,controls:v.controls,readyState:v.readyState,currentTime:v.currentTime,duration:v.duration,vw:v.videoWidth,vh:v.videoHeight,src:(v.currentSrc||v.getAttribute('src')||'').slice(0,140),poster:(v.poster||'').slice(-60),rect:{x:r.x,y:r.y,w:r.width,h:r.height},headRect:hr?{x:hr.x,y:hr.y,w:hr.width,h:hr.height}:null, soundBtn:document.querySelector('.immersive-sound')?.textContent?.trim(), closeBtn:document.querySelector('.immersive-close')?.textContent?.trim(), nativeControls:v.controls, hasPauseButton:!![...document.querySelectorAll('button')].find(b=>/pausar|reanudar|play|pause/i.test(b.textContent))};})()`);
  // Does pressing Space / clicking video pause?
  const before = await evJS(`document.querySelector('.immersive-video')?.currentTime`);
  await evJS(`document.querySelector('.immersive-video')?.click()`);
  await sleep(1200);
  out.afterClickVideo = await evJS(`({paused:document.querySelector('.immersive-video')?.paused, currentTime:document.querySelector('.immersive-video')?.currentTime, before:${before||0}})`);
  // sound toggle
  await evJS(`document.querySelector('.immersive-sound')?.click()`);
  await sleep(800);
  out.afterSoundOn = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, btn:document.querySelector('.immersive-sound')?.textContent?.trim(), paused:document.querySelector('.immersive-video')?.paused})`);
  await evJS(`document.querySelector('.immersive-sound')?.click()`);
  await sleep(500);
  out.afterSoundOff = await evJS(`({muted:document.querySelector('.immersive-video')?.muted, btn:document.querySelector('.immersive-sound')?.textContent?.trim()})`);
  // close with button first time, Escape second time tested later
  await evJS(`document.querySelector('.immersive-close')?.click()`);
  await sleep(1500);
  out.afterCloseButton = await evJS(`({immersive:!!document.querySelector('.immersive'), videos:document.querySelectorAll('video').length, previewVideos:document.querySelectorAll('video[data-video-destino]').length, canvas:!!document.querySelector('canvas')})`);
  await shot(`05-regreso-${d.slug}.png`);
  results.destinations[d.name] = out;
  console.log('DEST', d.name, JSON.stringify(out).slice(0, 900));
}

// ---- D: repeated entry/exit + Escape + rapid change
results.D = {};
for (let i = 0; i < 2; i++) {
  await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); const b=it?.querySelector('.region-mini--play'); b?.scrollIntoView({block:'center'}); b?.click(); return !!b;})()`);
  await sleep(3000);
  await evJS(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
  await sleep(1200);
  const st = await evJS(`({immersive:!!document.querySelector('.immersive'), videos:document.querySelectorAll('video').length})`);
  results.D['escape' + i] = st; console.log('ESCAPE', i, st);
}
// rapid change: open PC then immediately SD then Samana
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(n))?.querySelector('.region-mini--play'); f('Punta Cana')?.click(); return 1;})()`);
await sleep(400);
await evJS(`(()=>{const f=n=>[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes(n))?.querySelector('.region-mini--play'); f('Santo Domingo')?.click(); return 1;})()`);
await sleep(400);
const rapid = await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Samaná')); const b=it?.querySelector('.region-mini--play'); b?.scrollIntoView({block:'center'}); b?.click(); return !!b;})()`);
await sleep(5000);
results.D.rapid = { clicked: rapid, state: await evJS(`({title:document.querySelector('.immersive-title')?.textContent, videos:document.querySelectorAll('video').length, immersiveVideos:document.querySelectorAll('.immersive-video').length, paused:document.querySelector('.immersive-video')?.paused, stateText:document.querySelector('.immersive-state')?.textContent?.trim()})`) };
await shot('06-cambio-rapido-samana.png');
console.log('RAPID', JSON.stringify(results.D.rapid));
await evJS(`document.querySelector('.immersive-close')?.click()`);
await sleep(1200);

// ---- E: tab visibility (simulate hidden via CDP page visibility override not available; emulate by dispatch)
results.E = {};
results.E.visBefore = await evJS(`document.visibilityState`);
await evJS(`Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true}); document.dispatchEvent(new Event('visibilitychange'))`);
await sleep(1500);
results.E.afterHiddenDispatch = await evJS(`({videos:document.querySelectorAll('video[data-video-destino]').length, canvas:!!document.querySelector('canvas')})`);
await evJS(`Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true}); document.dispatchEvent(new Event('visibilitychange'))`);
await sleep(3000);
results.E.afterVisibleDispatch = await evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino,paused:v.paused}))})`);
console.log('VIS', JSON.stringify(results.E));

// ---- E: WebGL context loss
await evJS(`(()=>{const c=document.querySelector('canvas'); const ext=c?.getContext('webgl2')||c?.getContext('webgl'); return {hasCanvas:!!c};})()`);
const ctxLoss = await evJS(`(()=>{const c=document.querySelector('canvas'); if(!c) return 'no-canvas'; const ext=c.getContext('webgl2')||c.getContext('webgl'); if(!ext) return 'no-ext-separate'; ext.getExtension('WEBGL_lose_context')?.loseContext(); return 'lose-called';})()`);
await sleep(3000);
results.E.contextLostAfter = await evJS(`({canvas:!!document.querySelector('canvas'), notice:document.querySelector('.notice')?.textContent?.trim(), videos:document.querySelectorAll('video').length})`);
await shot('07-contexto-webgl-perdido.png');
results.E.contextLostCall = ctxLoss;
console.log('CTX', ctxLoss, JSON.stringify(results.E.contextLostAfter));
const restored = await evJS(`(()=>{const c=document.querySelector('canvas'); const ext=c?.getContext('webgl2')||c?.getContext('webgl'); ext?.getExtension('WEBGL_lose_context')?.restoreContext(); return true;})()`);
await sleep(3000);
results.E.contextRestoredAfter = await evJS(`({canvas:!!document.querySelector('canvas'), notice:document.querySelector('.notice')?.textContent?.trim(), labels:document.querySelectorAll('.atlas-label').length})`);
console.log('RESTORED', JSON.stringify(results.E.contextRestoredAfter));

// ---- E: load error simulation (route abort a video file) then open immersion
await send('Fetch.enable', { patterns: [{ urlPattern: '*puntacana-loop.mp4*' }] });
let fetchHandler = (ev) => {};
// simple: use Fetch.requestPaused handling inline via listener registration is complex; instead navigate with blocked file via evaluating fetch
results.E.badFileFetch = await evJS(`fetch('media/atlas/videos/immersive/puntacana/index.m3u8').then(r=>({status:r.status})).catch(e=>({err:String(e)})).then(x=>window.__f=x).then(()=>window.__f)`);
await send('Fetch.disable').catch(()=>{});
results.console_log = log;
writeFileSync(`${OUT}/results-desktop.json`, JSON.stringify(results, null, 2));
console.log('LOG_SNAPSHOT', JSON.stringify(log.slice(-30)));
ws.close(); chrome.kill(); process.exit(0);
