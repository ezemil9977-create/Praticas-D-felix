import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const OUT='evidencia-auditoria-inmersiva';
const URL='http://127.0.0.1:57731/seccion3';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function launch(port,profile,extra=[]){
  const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    ['--headless=new',`--remote-debugging-port=${port}`,'--remote-debugging-address=127.0.0.1','--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-extensions','--mute-audio','--window-size=1280,900',`--user-data-dir=${profile}`,...extra,URL],{stdio:'ignore'});
  let wsUrl=null;
  for(let i=0;i<60;i++){ try{const l=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p=l.find(t=>t.type==='page'); if(p?.webSocketDebuggerUrl){wsUrl=p.webSocketDebuggerUrl;break;}}catch{} await sleep(500);}
  const ws=new WebSocket(wsUrl); await new Promise((res,rej)=>{ws.addEventListener('open',res);ws.addEventListener('error',rej);});
  let seq=0; const pending=new Map(); const log=[]; const pausedReqs=new Map();
  const handlers=[];
  ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);
    if(m.id&&pending.has(m.id)){const{res,rej}=pending.get(m.id);pending.delete(m.id); m.error?res({__error:m.error}):res(m.result); return;}
    if(m.method==='Runtime.consoleAPICalled') log.push({type:m.params.type,args:(m.params.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,400)});
    if(m.method==='Runtime.exceptionThrown') log.push({type:'exception',text:(m.params.exceptionDetails?.exception?.description||'').slice(0,400)});
    if(m.method==='Fetch.requestPaused'){ pausedReqs.set(m.params.requestId,m.params); handlers.forEach(h=>h(m.params)); }
  });
  const send=(method,params={})=>{const id=++seq;ws.send(JSON.stringify({id,method,params}));return new Promise(res=>pending.set(id,{res,rej:res}));};
  const evJS=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true}); if(r?.exceptionDetails||r?.__error) throw new Error(JSON.stringify(r).slice(0,600)); return r.result?.value;};
  const shot=async n=>{const r=await send('Page.captureScreenshot',{format:'png'}); writeFileSync(`${OUT}/${n}`,Buffer.from(r.data,'base64')); console.log('shot',n);};
  const mouse=async(x,y,type='mousePressed')=>{await send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});};
  return {chrome,ws,send,evJS,shot,mouse,log,handlers,pausedReqs:()=>pausedReqs};
}
const R={};
// ---- Desktop real click / drag / zoom
{
  const s=await launch(9336,'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audit-extra');
  await s.send('Page.enable'); await s.send('Runtime.enable');
  await s.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  let ready=false; for(let i=0;i<60;i++){ready=await s.evJS(`!!document.querySelector('.stage--ready')&&!!document.querySelector('canvas')`).catch(()=>false); if(ready)break; await sleep(1000);}
  await sleep(4000);
  await s.evJS(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Regiones'))?.click()`);
  await sleep(1000);
  await s.evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.scrollIntoView({block:'center'}); it?.querySelector('.region-mini:not(.region-mini--play)')?.click(); return true;})()`);
  await sleep(4500);
  R.deskWindow=await s.evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,x:r.x,y:r.y,w:r.width,h:r.height,paused:v.paused}}),labels:[...document.querySelectorAll('.atlas-video-label')].map(e=>e.textContent)})`);
  console.log('DESK WIN',JSON.stringify(R.deskWindow));
  const w=R.deskWindow.videos.find(v=>v.id==='1');
  if(w){ const cx=w.x+w.w/2, cy=w.y+w.h/2;
    await s.mouse(cx,cy,'mousePressed'); await sleep(120); await s.mouse(cx,cy,'mouseReleased'); await sleep(2500);
    R.deskRealClick=await s.evJS(`({immersive:!!document.querySelector('.immersive'),selected:document.querySelector('.geo-selected')?.textContent?.trim()||null,elementAtClick:(()=>{const el=document.elementFromPoint(${cx},${cy}); return el?el.tagName+'.'+(el.className||''):null;})()})`);
    console.log('DESK REAL CLICK',JSON.stringify(R.deskRealClick));
  }
  // drag rotate right
  const before=await s.evJS(`[...document.querySelectorAll('video[data-video-destino]')].map(v=>({id:v.dataset.videoDestino}))`);
  await s.mouse(640,300,'mousePressed'); for(let i=1;i<=8;i++){await s.mouse(640+i*30,300,'mouseMoved'); await sleep(70);} await s.mouse(880,300,'mouseReleased');
  await sleep(2500);
  R.afterDrag=await s.evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,x:r.x,y:r.y,w:r.width,paused:v.paused}}),labels:[...document.querySelectorAll('.atlas-video-label')].map(e=>e.textContent)})`);
  console.log('AFTER DRAG',JSON.stringify(R.afterDrag));
  await s.shot('12-tras-girar.png');
  // wheel zoom in
  await s.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:640,y:300,deltaX:0,deltaY:-800});
  await sleep(2500);
  R.zoomIn=await s.evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,w:r.width,h:r.height,paused:v.paused}})})`);
  console.log('ZOOMIN',JSON.stringify(R.zoomIn));
  await s.shot('13-acercar.png');
  // canvas click on globe center (country select)
  await s.mouse(640,300,'mousePressed'); await sleep(100); await s.mouse(640,300,'mouseReleased');
  await sleep(1500);
  R.canvasClick=await s.evJS(`({selected:document.querySelector('.geo-selected')?.textContent?.trim()||null, geoBody:!!document.querySelector('.geo-body')})`);
  console.log('CANVAS CLICK',JSON.stringify(R.canvasClick));
  // error case: block HLS manifest via Fetch
  await s.send('Fetch.enable',{patterns:[{urlPattern:'*immersive/puntacana/index.m3u8*'}]});
  const failHandler=async(req)=>{ await s.send('Fetch.failRequest',{requestId:req.requestId,errorReason:'Failed'}); };
  s.handlers.push(failHandler);
  await s.evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.scrollIntoView({block:'center'}); it?.querySelector('.region-mini--play')?.click(); return true;})()`);
  await sleep(6000);
  R.hlsBlocked=await s.evJS(`({immersive:!!document.querySelector('.immersive'),state:document.querySelector('.immersive-state')?.textContent?.trim(),paused:document.querySelector('.immersive-video')?.paused,canvas:!!document.querySelector('canvas'),videos:document.querySelectorAll('video').length})`);
  console.log('HLS BLOCKED',JSON.stringify(R.hlsBlocked));
  await s.shot('14-error-hls-bloqueado.png');
  await s.send('Fetch.disable').catch(()=>{});
  await s.evJS(`document.querySelector('.immersive-close')?.click()`); await sleep(1200);
  R.afterHlsErrorClose=await s.evJS(`({immersive:!!document.querySelector('.immersive'),videos:document.querySelectorAll('video').length})`);
  R.deskLog=s.log;
  s.ws.close(); s.chrome.kill();
}
// ---- Mobile focus recheck 390
{
  const s=await launch(9337,'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audit-extra-m');
  await s.send('Page.enable'); await s.send('Runtime.enable');
  await s.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await s.send('Page.reload');
  let ready=false; for(let i=0;i<60;i++){ready=await s.evJS(`!!document.querySelector('.stage--ready')&&!!document.querySelector('canvas')`).catch(()=>false); if(ready)break; await sleep(1000);}
  await sleep(4000);
  await s.evJS(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Regiones'))?.click()`);
  await sleep(1000);
  await s.evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Punta Cana')); it?.scrollIntoView({block:'center'}); it?.querySelector('.region-mini:not(.region-mini--play)')?.click(); return true;})()`);
  await sleep(5000);
  R.mobile390Focus=await s.evJS(`({videos:[...document.querySelectorAll('video[data-video-destino]')].map(v=>{const r=v.getBoundingClientRect();return{id:v.dataset.videoDestino,x:r.x,y:r.y,w:r.width,h:r.height,paused:v.paused,insideViewport:r.x+r.width>0&&r.x<390&&r.y+r.height>0&&r.y<844}}),labels:[...document.querySelectorAll('.atlas-video-label')].map(e=>{const r=e.getBoundingClientRect();return{text:e.textContent,x:r.x,y:r.y,w:r.width}}),overflowX:document.documentElement.scrollWidth>390})`);
  console.log('M390 FOCUS',JSON.stringify(R.mobile390Focus));
  await s.shot('09b-movil-390-ventana.png');
  // real tap on window if present
  const v=R.mobile390Focus.videos[0];
  if(v){ const cx=v.x+v.w/2, cy=v.y+v.h/2; await s.mouse(cx,cy,'mousePressed'); await sleep(120); await s.mouse(cx,cy,'mouseReleased'); await sleep(2500);
    R.mobileRealTap=await s.evJS(`({immersive:!!document.querySelector('.immersive')})`); console.log('M TAP',JSON.stringify(R.mobileRealTap)); }
  s.ws.close(); s.chrome.kill();
}
// ---- WebGL disabled
{
  const s=await launch(9338,'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audit-nogl',['--disable-webgl','--disable-webgl2']);
  await s.send('Page.enable'); await s.send('Runtime.enable');
  await sleep(8000);
  R.noWebgl=await s.evJS(`({canvas:!!document.querySelector('canvas'),notice:document.querySelector('.notice')?.textContent?.trim()||null,stageReady:!!document.querySelector('.stage--ready'),videos:document.querySelectorAll('video').length})`);
  console.log('NO WEBGL',JSON.stringify(R.noWebgl));
  await s.shot('15-sin-webgl.png');
  R.noWebglLog=s.log;
  s.ws.close(); s.chrome.kill();
}
writeFileSync(`${OUT}/results-extra.json`,JSON.stringify(R,null,2));
process.exit(0);
