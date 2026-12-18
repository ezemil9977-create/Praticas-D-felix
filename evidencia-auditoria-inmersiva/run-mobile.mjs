import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = 'evidencia-auditoria-inmersiva';
mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:57731/seccion3';
const PORT = 9335;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions', '--mute-audio',
  '--window-size=390,844', '--user-data-dir=C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audit-mobile', URL,
], { stdio: 'ignore' });
async function getWs() { for (let i=0;i<60;i++){ try{ const l=await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p=l.find(t=>t.type==='page'); if(p?.webSocketDebuggerUrl) return p.webSocketDebuggerUrl;}catch{} await sleep(500);} throw new Error('sin CDP'); }
const ws = new WebSocket(await getWs());
await new Promise((res,rej)=>{ws.addEventListener('open',res); ws.addEventListener('error',rej);});
let seq=0; const pending=new Map(); const log=[];
ws.addEventListener('message',(ev)=>{ const m=JSON.parse(ev.data);
  if(m.id&&pending.has(m.id)){const{res,rej}=pending.get(m.id);pending.delete(m.id); m.error?rej(new Error(JSON.stringify(m.error))):res(m.result); return;}
  if(m.method==='Runtime.consoleAPICalled') log.push({t:'console',type:m.params.type,args:(m.params.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,400)});
  if(m.method==='Runtime.exceptionThrown') log.push({t:'exception',text:(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails?.text||'').slice(0,400)});
  if(m.method==='Network.loadingFailed') log.push({t:'netfail',err:m.params.errorText,type:m.params.type});
  if(m.method==='Network.responseReceived'&&m.params.response?.status>=400) log.push({t:'net'+m.params.response.status,url:m.params.response.url.slice(0,160)});
});
const send=(method,params={})=>{const id=++seq;ws.send(JSON.stringify({id,method,params}));return new Promise((res,rej)=>pending.set(id,{res,rej}));};
async function evJS(x){const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0,800)); return r.result?.value;}
async function shot(n){const r=await send('Page.captureScreenshot',{format:'png'}); writeFileSync(`${OUT}/${n}`,Buffer.from(r.data,'base64')); console.log('shot',n);}
async function mouse(x,y,type='mousePressed',btn='left',clicks=1){ await send('Input.dispatchMouseEvent',{type,x,y,button:btn,buttons:type==='mousePressed'?1:0,clickCount:clicks}); }
const R={};
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send('Page.reload',{ignoreCache:false});
let ready=false; for(let i=0;i<60;i++){ ready=await evJS(`!!document.querySelector('.stage--ready')&&!!document.querySelector('canvas')`).catch(()=>false); if(ready)break; await sleep(1000);}
await sleep(4000);
await shot('08-movil-390-globo.png');
R.m390_initial=await evJS(`({canvas:!!document.querySelector('canvas'),labels:document.querySelectorAll('.atlas-label').length,videos:document.querySelectorAll('video').length,scrollW:document.documentElement.scrollWidth,clientW:document.documentElement.clientWidth,overflowX:document.documentElement.scrollWidth>document.documentElement.clientWidth})`);
// open regions, focus Punta Cana (real click via JS), measure window size
await evJS(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Regiones'))?.click()`);
await sleep(1000);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.scrollIntoView({block:'center'}); it?.querySelector('.region-mini:not(.region-mini--play)')?.click(); return true;})()`);
await sleep(4500);
R.m390_window=await evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,w:r.width,h:r.height,x:r.x,y:r.y,paused:v.paused}}), labels:[...document.querySelectorAll('.atlas-video-label')].map(e=>e.textContent), overflowX:document.documentElement.scrollWidth>document.documentElement.clientWidth})`);
await shot('09-movil-390-ventana.png');
// REAL mouse click at window center (user path)
if(R.m390_window.videos.length){
  const v=R.m390_window.videos.find(x=>x.id==='1')||R.m390_window.videos[0];
  const cx=v.x+v.w/2, cy=v.y+v.h/2+ (await evJS(`window.scrollY`));
  // coordinates in viewport for Input dispatch: use rect (viewport) directly
  await mouse(v.x+v.w/2, v.y+v.h/2,'mousePressed'); await sleep(120); await mouse(v.x+v.w/2, v.y+v.h/2,'mouseReleased');
  await sleep(2500);
  R.m390_realClickWindow=await evJS(`({immersive:!!document.querySelector('.immersive'), clickedCenter:{x:${v.x+v.w/2},y:${v.y+v.h/2}}, selected:document.querySelector('.geo-selected')?.textContent?.trim()||null, videos:document.querySelectorAll('video').length})`);
  console.log('REAL CLICK',JSON.stringify(R.m390_realClickWindow));
}
// open immersive on mobile
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.scrollIntoView({block:'center'}); it?.querySelector('.region-mini--play')?.click(); return true;})()`);
await sleep(5000);
R.m390_immersive=await evJS(`(()=>{const v=document.querySelector('.immersive-video'); const s=document.querySelector('.immersive'); if(!v||!s)return{found:false}; const r=s.getBoundingClientRect(); const b=document.querySelector('.immersive-close')?.getBoundingClientRect(); const sb=document.querySelector('.immersive-sound')?.getBoundingClientRect(); return{found:true,title:document.querySelector('.immersive-title')?.textContent,rect:{x:r.x,y:r.y,w:r.width,h:r.height},paused:v.paused,muted:v.muted,controls:v.controls,closeBtn:b?{x:b.x,y:b.y,w:b.width,h:b.height}:null,soundBtn:sb?{x:sb.x,y:sb.y,w:sb.width,h:sb.height}:null,overflowX:document.documentElement.scrollWidth>document.documentElement.clientWidth,scrollY:window.scrollY,emailVisible:r.y>=0&&r.y<844};})()`);
await shot('10-movil-390-inmersiva.png');
console.log('M390 IMM',JSON.stringify(R.m390_immersive));
await evJS(`document.querySelector('.immersive-close')?.click()`); await sleep(1200);
// 360x800
await send('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:2,mobile:true});
await sleep(1500);
R.m360=await evJS(`({overflowX:document.documentElement.scrollWidth>document.documentElement.clientWidth, scrollW:document.documentElement.scrollWidth, clientW:document.documentElement.clientWidth, videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,w:r.width}}), labels:[...document.querySelectorAll('.atlas-video-label')].map(e=>({t:e.textContent,w:e.getBoundingClientRect().width}))})`);
await shot('11-movil-360.png');
console.log('M360',JSON.stringify(R.m360));
// drag rotate test on desktop size back
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
await sleep(2000);
const beforeDrag=await evJS(`[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,x:r.x,y:r.y,paused:v.paused}})`);
await mouse(640,300,'mousePressed'); for(let i=1;i<=8;i++){ await mouse(640+i*25,300,'mouseMoved'); await sleep(60);} await mouse(840,300,'mouseReleased');
await sleep(2500);
R.drag=await evJS(`({before:${JSON.stringify(beforeDrag)}, after:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,x:r.x,y:r.y,paused:v.paused}})})`);
console.log('DRAG',JSON.stringify(R.drag));
await shot('12-tras-girar.png');
// wheel zoom in
await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:640,y:300,deltaX:0,deltaY:-600});
await sleep(2500);
R.zoomIn=await evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,w:r.width,h:r.height,paused:v.paused}})})`);
console.log('ZOOMIN',JSON.stringify(R.zoomIn));
await shot('13-acercar.png');
// real click on window at desktop after focus Punta Cana again
await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.scrollIntoView({block:'center'}); it?.querySelector('.region-mini:not(.region-mini--play)')?.click(); return true;})()`);
await sleep(4000);
const win=await evJS(`{const v=[...document.querySelectorAll('video[data-video-destino]')].find(x=>x.dataset.videoDestino==='1'); if(!v)return null; const r=v.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width};}`);
R.desktopRealClick={windowCenter:win};
if(win){ await mouse(win.x,win.y,'mousePressed'); await sleep(120); await mouse(win.x,win.y,'mouseReleased'); await sleep(2500);
  R.desktopRealClick.result=await evJS(`({immersive:!!document.querySelector('.immersive'), selected:document.querySelector('.geo-selected')?.textContent?.trim()||null, geoOpen:!!document.querySelector('.geo-body')})`);
  console.log('DESK CLICK',JSON.stringify(R.desktopRealClick)); }
R.log=log;
writeFileSync(`${OUT}/results-mobile.json`,JSON.stringify(R,null,2));
ws.close(); chrome.kill(); process.exit(0);
