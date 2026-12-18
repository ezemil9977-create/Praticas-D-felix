import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = 'http://127.0.0.1:4200/seccion3';
const PORT = 9899;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(join(OUT, 'datos'), { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'atlas-contrast-' + Date.now())}`,
  '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() { for (let i=0;i<200;i++){ try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const page = list.find(t=>t.type==='page'); if(page) return page;}catch{} await sleep(250);} throw new Error('no cdp');}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r,rr)=>{ws.onopen=r;ws.onerror=rr;});
let seq=0; const pending=new Map();
const send=(m,p={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});ws.send(JSON.stringify({id,method:m,params:p}));});
ws.onmessage=(ev)=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const x=pending.get(m.id);pending.delete(m.id);m.error?x.rej(new Error(m.error.message)):x.res(m.result);}};
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate',{url:APP}); await sleep(4000);

const evaluate = (expr) => send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true}).then(r=>r.result?.value);
const rectOf = async (selector,index=0) => evaluate(`(() => { const els=document.querySelectorAll(${JSON.stringify(selector)}); const el=els[${index}]; if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}; })()`);
const realClick = async (selector,index=0) => { const r=await rectOf(selector,index); if(!r) throw new Error('no '+selector); await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:r.x,y:r.y}); await send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1}); await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1}); };

const contrastFn = `(() => {
  const parse = (s) => { const m = s.match(/rgba?\\(([^)]+)\\)/); if(!m) return null; const parts = m[1].split(',').map(x=>parseFloat(x.trim())); return {r:parts[0],g:parts[1],b:parts[2],a: parts[3]!==undefined?parts[3]:1}; };
  const lum = (c) => { const toLin = (v) => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*toLin(c.r)+0.7152*toLin(c.g)+0.0722*toLin(c.b); };
  const effBg = (el) => { let cur = el; let r=null,g=null,b=null; while(cur && cur !== document.documentElement) { const cs=getComputedStyle(cur); const bg=parse(cs.backgroundColor); if(bg && bg.a>0){ r=bg.r;g=bg.g;b=bg.b; break; } cur=cur.parentElement; } if(r===null){ const cs=getComputedStyle(document.body); const bg=parse(cs.backgroundColor); if(bg){r=bg.r;g=bg.g;b=bg.b;} else {r=3;g=8;b=23;} } return {r,g,b}; };
  const isLarge = (cs) => { const size=parseFloat(cs.fontSize); const bold=/bold|[6-9]00/.test(cs.fontWeight); return size>=24 || (bold && size>=18.66); };
  const results = [];
  const seen = new Set();
  const walk = (el) => {
    if(!el || el.nodeType!==1) return;
    const cs = getComputedStyle(el);
    if(cs.display==='none' || cs.visibility==='hidden' || +cs.opacity===0) return;
    const r = el.getBoundingClientRect();
    if(r.width<=0 || r.height<=0) return;
    // only leaf-ish text nodes
    const text = (el.textContent||'').trim();
    const hasDirectText = [...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim().length>0);
    if(hasDirectText && text.length>0 && text.length<200){
      const col = parse(cs.color);
      const bg = effBg(el);
      if(col){
        const L1 = lum(col), L2 = lum(bg);
        const ratio = (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
        const large = isLarge(cs);
        const threshold = large ? 3 : 4.5;
        if(ratio < threshold){
          const key = text.slice(0,40)+'|'+cs.color+'|'+JSON.stringify(bg);
          if(!seen.has(key)){ seen.add(key); results.push({ selector: el.tagName.toLowerCase() + (el.className? '.'+String(el.className).trim().split(/\s+/).join('.') : ''), text: text.slice(0,60), color: cs.color, bg: 'rgb('+bg.r+','+bg.g+','+bg.b+')', fontSize: cs.fontSize, fontWeight: cs.fontWeight, large, ratio: Number(ratio.toFixed(2)), threshold }); }
        }
      }
    }
    for(const c of el.children) walk(c);
  };
  walk(document.body);
  return results;
})()`;

const estados = [];
// estado 1: Tiempo (inicial)
estados.push({ nombre: 'Tiempo (inicial)', accion: async () => {} });
// Lugares
estados.push({ nombre: 'Lugares', accion: async () => { await evaluate(`document.querySelector('button[aria-label="Lugares"]').click()`); await sleep(500); } });
// Mapa
estados.push({ nombre: 'Mapa', accion: async () => { await evaluate(`document.querySelector('button[aria-label="Mapa"]').click()`); await sleep(500); } });
// Panel accesibilidad
estados.push({ nombre: 'Panel accesibilidad', accion: async () => { await evaluate(`document.querySelector('.atlas-a11y-btn').click()`); await sleep(600); } });
// Destino seleccionado (Chile 10)
estados.push({ nombre: 'Destino seleccionado', accion: async () => { await evaluate(`ng.getComponent(document.querySelector('app-atlas-globe')).focusDestino(10)`); await sleep(700); } });
// Sonido detenido (deshabilitado)
estados.push({ nombre: 'Sonido deshabilitado', accion: async () => { await evaluate(`document.querySelector('.audio-switch').click()`); await sleep(400); } });

const salida = { fecha: new Date().toISOString(), estados: [] };
for (const e of estados) {
  await e.accion();
  const malos = await evaluate(contrastFn);
  salida.estados.push({ estado: e.nombre, paresInsuficientes: malos, cantidad: (malos||[]).length });
  if (malos && malos.length) console.log(e.nombre, malos.length, JSON.stringify(malos.slice(0,3)));
}

await writeFile(join(OUT,'datos','contraste-aa.json'), JSON.stringify(salida, null, 2));
console.log('estados:', salida.estados.map(s=>s.estado+':'+s.cantidad).join(', '));
ws.close(); chrome.kill(); process.exit(0);
