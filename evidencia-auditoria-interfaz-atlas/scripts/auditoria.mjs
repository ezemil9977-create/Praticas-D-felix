import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = 'http://127.0.0.1:4200/seccion3';
const PORT = 9901;
const W = Number(process.env.W || 1440);
const H = Number(process.env.H || 900);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(join(OUT, 'datos'), { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-audit-' + Date.now())}`,
  `--window-size=${W},${H}`, '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() { for (let i=0;i<200;i++){ try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const page = list.find(t=>t.type==='page'); if(page) return page;}catch{} await sleep(250);} throw new Error('no cdp');}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r,rr)=>{ws.onopen=r;ws.onerror=rr;});
let seq=0; const pending=new Map();
const send=(m,p={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});ws.send(JSON.stringify({id,method:m,params:p}));});
ws.onmessage=(ev)=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const x=pending.get(m.id);pending.delete(m.id);m.error?x.rej(new Error(m.error.message)):x.res(m.result);}};
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate',{url:APP});
for (let i=0;i<40;i++){ const ok=await send('Runtime.evaluate',{expression:`!!document.querySelector('.atlas-a11y-btn')`,returnByValue:true}).then(r=>r.result?.value); if(ok) break; await sleep(500); }
await sleep(1500);

const evaluate = (expr) => send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true}).then(r=>r.result?.value);

const measure = `(() => {
  const vis=(el)=>{if(!el)return false;const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0;};
  const overflow=[], smallText=[], noAria=[], touch=[], brokenImg=[];
  for(const el of document.querySelectorAll('*')){
    if(!vis(el)) continue;
    const r=el.getBoundingClientRect();
    if(r.width<=0||r.height<=0) continue;
    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1){
      if(el.textContent&&el.textContent.trim().length>0&&el.children.length===0) overflow.push({tag:el.tagName, cls:String(el.className).slice(0,50), text:el.textContent.trim().slice(0,40), sw:el.scrollWidth, cw:el.clientWidth, sh:el.scrollHeight, ch:el.clientHeight});
    }
    const cs=getComputedStyle(el);
    const fs=parseFloat(cs.fontSize);
    if(fs<12 && el.textContent&&el.textContent.trim().length>0 && el.children.length===0) smallText.push({tag:el.tagName, cls:String(el.className).slice(0,50), text:el.textContent.trim().slice(0,30), fontSize:cs.fontSize});
  }
  for(const btn of document.querySelectorAll('button')){
    if(!vis(btn)) continue;
    const hasText=btn.textContent.trim().length>0;
    const hasAria=btn.getAttribute('aria-label')||btn.getAttribute('aria-labelledby');
    if(!hasText&&!hasAria) noAria.push({cls:String(btn.className).slice(0,50)});
    const r=btn.getBoundingClientRect();
    if(r.width<44||r.height<44) touch.push({cls:String(btn.className).slice(0,50), w:Math.round(r.width), h:Math.round(r.height)});
  }
  for(const img of document.querySelectorAll('img')){ if(!vis(img)) continue; if(!img.complete||img.naturalWidth===0) brokenImg.push(img.src); }
  return { hScroll: document.documentElement.scrollWidth > innerWidth, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, overflow: overflow.slice(0,40), smallText: smallText.slice(0,40), noAria: noAria.slice(0,40), touch: touch.slice(0,40), brokenImg };
})();`

const estados = [
  { nombre: 'Mundo', accion: async () => {} },
  { nombre: 'Tiempo', accion: async () => { await evaluate(`document.querySelector('button[aria-label="Tiempo"]').click()`); await sleep(400); } },
  { nombre: 'Lugares', accion: async () => { await evaluate(`document.querySelector('button[aria-label="Lugares"]').click()`); await sleep(400); } },
  { nombre: 'Mapa', accion: async () => { await evaluate(`document.querySelector('button[aria-label="Mapa"]').click()`); await sleep(400); } },
  { nombre: 'Busqueda con texto', accion: async () => { await evaluate(`(()=>{const i=document.querySelector('input[type="search"], input[placeholder*="busc"], input[aria-label*="busc"]'); if(i){i.focus(); i.value='a'; i.dispatchEvent(new Event('input',{bubbles:true}));}})()`); await sleep(500); } },
  { nombre: 'Busqueda sin resultados', accion: async () => { await evaluate(`(()=>{const i=document.querySelector('input[type="search"], input[placeholder*="busc"], input[aria-label*="busc"]'); if(i){i.focus(); i.value='zzzzzz'; i.dispatchEvent(new Event('input',{bubbles:true}));}})()`); await sleep(500); } },
  { nombre: 'Pais Chile', accion: async () => { await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).goToCountry('Chile')`); await sleep(800); } },
  { nombre: 'Destino seleccionado', accion: async () => { await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).focusDestino(10)`); await sleep(700); } },
  { nombre: 'Inmersion', accion: async () => { await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).openImmersive(10)`); await sleep(2000); } },
  { nombre: 'Panel accesibilidad', accion: async () => { await evaluate(`document.querySelector('.atlas-a11y-btn').click()`); await sleep(600); } },
];

const salida = { viewport: `${W}x${H}`, fecha: new Date().toISOString(), estados: [] };
for (const e of estados) {
  try { await e.accion(); } catch(err) { console.log('accion error', e.nombre, err.message); }
  const raw = await send('Runtime.evaluate',{expression:measure,awaitPromise:true,returnByValue:true});
  if (raw.exceptionDetails) console.log('EXC', e.nombre, JSON.stringify(raw.exceptionDetails).slice(0,300));
  const m = raw.result?.value;
  salida.estados.push({ estado: e.nombre, medicion: m });
  console.log(e.nombre, 'overflow', m.overflow.length, 'smallText', m.smallText.length, 'noAria', m.noAria.length, 'touch', m.touch.length, 'hScroll', m.hScroll);
  // close immersion if open
  if (e.nombre === 'Inmersion') { await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`); await sleep(800); }
}

await writeFile(join(OUT, 'datos', `auditoria-${W}x${H}.json`), JSON.stringify(salida, null, 2));
console.log('saved');
ws.close(); chrome.kill(); process.exit(0);
EOF
