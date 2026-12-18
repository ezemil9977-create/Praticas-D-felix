import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP='http://127.0.0.1:4200/seccion3';
const PORT=9907;
const OUT=join(dirname(fileURLToPath(import.meta.url)),'..');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await mkdir(join(OUT,'datos'),{recursive:true});
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--use-angle=d3d11','--ignore-gpu-blocklist',
  '--remote-debugging-port='+PORT,
  '--user-data-dir='+tmpdir()+'/perf-'+Date.now(),
  '--window-size=1440,900','--no-first-run','about:blank',
],{stdio:'ignore'});
async function target(){for(let i=0;i<200;i++){try{const list=await (await fetch('http://127.0.0.1:'+PORT+'/json/list')).json();const p=list.find(t=>t.type==='page');if(p)return p;}catch{}await sleep(250);}throw new Error('no cdp');}
const page=await target();const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,rr)=>{ws.onopen=r;ws.onerror=rr;});
let seq=0;const pending=new Map();const send=(m,p={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});ws.send(JSON.stringify({id,method:m,params:p}));});
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const x=pending.get(m.id);pending.delete(m.id);m.error?x.rej(new Error(m.error.message)):x.res(m.result);}};
await send('Page.enable');await send('Runtime.enable');await send('Performance.enable');
const t0=Date.now();
await send('Page.navigate',{url:APP});
// wait interactive
for(let i=0;i<60;i++){const ok=await send('Runtime.evaluate',{expression:'!!document.querySelector(".atlas-a11y-btn")',returnByValue:true}).then(r=>r.result&&r.result.value);if(ok)break;await sleep(200);}
const tInteractive=Date.now()-t0;
await sleep(1000);
const tReady=Date.now()-t0;
const perfMetrics=await send('Performance.getMetrics');
const metrics=Object.fromEntries(perfMetrics.metrics.map(m=>[m.name,m.value]));
// resource transfer sizes
const resources=await send('Runtime.evaluate',{expression:`performance.getEntriesByType('resource').map(r=>({name:r.name.split('/').pop(),type:r.initiatorType,transfer:r.transferSize,duration:Math.round(r.duration)}))`,returnByValue:true}).then(r=>r.result&&r.result.value);
const totalTransfer=resources.reduce((a,r)=>a+(r.transfer||0),0);
const byType={};
for(const r of resources){ byType[r.type]=(byType[r.type]||0)+ (r.transfer||0); }

// FPS recorder helper
const startFps=`(()=>{window.__fps=[];window.__fpsRunning=true;let last=performance.now();function tick(){if(!window.__fpsRunning)return;const now=performance.now();window.__fps.push(now-last);last=now;requestAnimationFrame(tick);}requestAnimationFrame(tick);})()`;
const stopFps=`(()=>{window.__fpsRunning=false;const a=window.__fps.slice();window.__fps=[];a.sort((x,y)=>x-y);const med=a[Math.floor(a.length/2)]||0;const p95=a[Math.floor(a.length*0.95)]||0;const max=Math.max(...a,0);const long=a.filter(x=>x>50).length;return {frames:a.length,median:Math.round(med*100)/100,p95:Math.round(p95*100)/100,max:Math.round(max*100)/100,long};})()`;

async function measureInteraction(name, actions) {
  await send('Runtime.evaluate',{expression:startFps});
  await actions();
  await sleep(300);
  const stats=await send('Runtime.evaluate',{expression:stopFps,returnByValue:true}).then(r=>r.result&&r.result.value);
  return {name, ...stats};
}

const interactions=[];
// drag globe (simulate mouse drag)
interactions.push(await measureInteraction('Arrastrar globo', async()=>{
  // find canvas center
  const rect=await send('Runtime.evaluate',{expression:`(()=>{const c=document.querySelector('canvas');const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`,returnByValue:true}).then(r=>r.result&&r.result.value);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:rect.x,y:rect.y,button:'left',clickCount:1});
  for(let i=0;i<20;i++){ await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:rect.x+i*5,y:rect.y}); await sleep(16); }
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:rect.x+100,y:rect.y,button:'left',clickCount:1});
}));
// zoom
interactions.push(await measureInteraction('Zoom globo', async()=>{
  const rect=await send('Runtime.evaluate',{expression:`(()=>{const c=document.querySelector('canvas');const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`,returnByValue:true}).then(r=>r.result&&r.result.value);
  for(let i=0;i<10;i++){ await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:rect.x,y:rect.y,deltaX:0,deltaY:-120}); await sleep(50); }
}));
// tabs
for(const tab of ['Tiempo','Lugares','Mapa']){
  interactions.push(await measureInteraction('Pestaña '+tab, async()=>{
    await send('Runtime.evaluate',{expression:`document.querySelector('button[aria-label="${tab}"]').click()`});
    await sleep(400);
  }));
}
// search
interactions.push(await measureInteraction('Búsqueda', async()=>{
  await send('Runtime.evaluate',{expression:`(()=>{const i=document.querySelector('input');if(i){i.focus();i.value='a';i.dispatchEvent(new Event('input',{bubbles:true}));}})()`});
  await sleep(400);
}));
// country
interactions.push(await measureInteraction('Nivel País (Chile)', async()=>{
  await send('Runtime.evaluate',{expression:`ng.getComponent(document.querySelector('app-atlas-globe')).goToCountry('Chile')`});
  await sleep(600);
}));
// immersion
interactions.push(await measureInteraction('Inmersión abrir/cerrar', async()=>{
  await send('Runtime.evaluate',{expression:`ng.getComponent(document.querySelector('app-atlas-globe')).openImmersive(10)`});
  await sleep(1200);
  await send('Runtime.evaluate',{expression:`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`});
  await sleep(800);
}));
// a11y panel + sliders
interactions.push(await measureInteraction('Panel accesibilidad + sliders', async()=>{
  await send('Runtime.evaluate',{expression:`document.querySelector('.atlas-a11y-btn').click()`});
  await sleep(400);
  const sl=await send('Runtime.evaluate',{expression:`document.querySelector('.audio-slider')` ,returnByValue:false}).then(r=>r&&r.result&&r.result.objectId);
  // move slider via evaluate
  await send('Runtime.evaluate',{expression:`(()=>{const s=document.querySelector('.audio-slider'); if(s){s.value=0.5;s.dispatchEvent(new Event('input',{bubbles:true}));}})()`});
  await sleep(200);
}));

// memory
const mem=await send('Runtime.evaluate',{expression:`(performance.memory?{usedJSHeapSize:performance.memory.usedJSHeapSize,totalJSHeapSize:performance.memory.totalJSHeapSize}:null)`,returnByValue:true}).then(r=>r.result&&r.result.value);

const out={
  fecha:new Date().toISOString(),
  viewport:'1440x900',
  carga:{tInteractiveMs:tInteractive,tReadyMs:tReady,metrics,resourcesCount:resources.length,totalTransferBytes:totalTransfer,transferByType:byType},
  interacciones:interactions,
  memoria:mem,
  recursosPesados:resources.filter(r=>r.transfer>50000).sort((a,b)=>b.transfer-a.transfer).slice(0,15),
};
await writeFile(join(OUT,'datos','perf-1440x900.json'),JSON.stringify(out,null,2));
console.log('saved', 'interactive', tInteractive, 'ready', tReady, 'transferKB', Math.round(totalTransfer/1024));
ws.close(); chrome.kill(); process.exit(0);
EOF
