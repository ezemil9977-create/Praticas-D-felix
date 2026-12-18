/**
 * Zoom del navegador al 200 % (escritorio y móvil).
 *
 * El zoom de página refluye el layout: un viewport físico de W×H al 200 %
 * equivale a un viewport CSS de (W/2)×(H/2) con deviceScaleFactor 2.
 * Se comprueba: sin desbordamiento horizontal ni contenido fuera de pantalla,
 * controles visibles y pulsables, texto legible, sin solapamientos críticos
 * entre controles y navegación funcional (Lugares → búsqueda → país → vídeo).
 *
 * Uso: APP_URL=http://localhost:PORT/seccion3 CDP_PORT=9889 node zoom-200.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://localhost:61142/seccion3';
const PORT = Number(process.env.CDP_PORT || 9889);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-zoom-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 160; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page');
      if (p) return p;
    } catch { /* espera */ }
    await sleep(250);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errores = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.text || '').slice(0, 160));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 160));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');

const out = { fecha: new Date().toISOString(), casos: {}, errores: [] };

/** Mide dentro de la página. */
const medir = () => evaluate(`(() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const vis = (el) => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const root = document.documentElement;
  const scrollH = Math.max(root.scrollWidth, document.body.scrollWidth);
  const docH = Math.max(root.scrollHeight, document.body.scrollHeight);
  const stageEl = document.querySelector('.stage');
  const ignorar = (el) => el.closest('.stage') || el.classList.contains('stage') || el.classList.contains('atlas-canvas--ambient') || el.closest('.sr-only') || el.closest('svg') || el.classList.contains('skip-link') || el.classList.contains('sc') || el.classList.contains('scroll-indicator');
  // Recorte horizontal: inalcanzable aunque se desplace la página.
  const fueraHorizontal = [...document.querySelectorAll('body *')].filter((el) => {
    if (!vis(el) || ignorar(el)) return false;
    const r = el.getBoundingClientRect();
    return r.right > vw + 1.5 || r.left < -1.5;
  }).map((el) => ({ clase: String(el.className).slice(0, 50), texto: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), r: (() => { const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right) }; })() })).slice(0, 10);
  // Recorte vertical sin posibilidad de scroll: fuera del documento.
  const fueraVertical = [...document.querySelectorAll('button, input, a, [role="switch"]')].filter((el) => {
    if (!vis(el) || ignorar(el)) return false;
    const r = el.getBoundingClientRect();
    return r.bottom + window.scrollY > docH + 1.5 || r.top + window.scrollY < -1.5;
  }).map((el) => ({ texto: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24) })).slice(0, 10);
  const fuera = fueraHorizontal;
  // Rect visible tras recortar por antepasados con scroll/overflow.
  const clipRect = (el) => {
    const r = el.getBoundingClientRect();
    const box = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflow + cs.overflowX + cs.overflowY)) {
        const pr = p.getBoundingClientRect();
        box.l = Math.max(box.l, pr.left); box.t = Math.max(box.t, pr.top);
        box.r = Math.min(box.r, pr.right); box.b = Math.min(box.b, pr.bottom);
      }
    }
    return box;
  };
  const enScroll = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX)) return true; } return false; };
  // Controles interactivos visibles y su tamaño.
  const controles = [...document.querySelectorAll('button, input, [role="switch"], [role="tab"]')].filter(vis);
  const pequenos = controles.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 20 || r.height < 20; }).map((el) => ({ texto: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }));
  // Recortado = inalcanzable (fuera en horizontal o fuera del documento), sin
  // contar lo que vive dentro de un contenedor con scroll propio.
  const recortados = controles.filter((el) => {
    if (enScroll(el)) return false;
    const r = el.getBoundingClientRect();
    const x = r.left < -1 || r.right > vw + 1;
    const y = r.bottom + window.scrollY > docH + 1 || r.top + window.scrollY < -1;
    return x || y;
  }).map((el) => (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30));
  const enScrollInterno = controles.filter((el) => enScroll(el)).length;
  const bajoDemanda = controles.filter((el) => { const r = el.getBoundingClientRect(); return !(r.left < -1 || r.right > vw + 1) && (r.bottom > vh || r.top < 0) && !enScroll(el); }).length;
  // Solapamientos críticos: pares de controles visibles cuyo rect visible
  // (recortado por sus contenedores) se cruza > 25 % del menor.
  const solapes = [];
  const visBox = controles.map((el) => clipRect(el));
  for (let i = 0; i < controles.length; i++) for (let j = i + 1; j < controles.length; j++) {
    const a = controles[i], b = controles[j];
    if (a.contains(b) || b.contains(a)) continue;
    const ra = visBox[i], rb = visBox[j];
    const wa = Math.max(0, ra.r - ra.l), ha = Math.max(0, ra.b - ra.t);
    const wb = Math.max(0, rb.r - rb.l), hb = Math.max(0, rb.b - rb.t);
    if (wa * ha < 4 || wb * hb < 4) continue;
    const ix = Math.min(ra.r, rb.r) - Math.max(ra.l, rb.l);
    const iy = Math.min(ra.b, rb.b) - Math.max(ra.t, rb.t);
    if (ix > 0 && iy > 0) {
      const area = ix * iy, min = Math.min(wa * ha, wb * hb);
      if (area / min > 0.25) solapes.push({ a: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 24), b: (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 24), frac: +(area / min).toFixed(2) });
    }
  }
  // Texto: tamaño mínimo de texto visible real.
  const textos = [...document.querySelectorAll('p, span, label, button, h1, h2, h3, li, a, output')].filter((el) => vis(el) && el.children.length === 0 && (el.textContent || '').trim().length > 0);
  const fs = textos.map((el) => parseFloat(getComputedStyle(el).fontSize));
  const minFont = fs.length ? Math.min(...fs) : null;
  const tiny = textos.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 10).map((el) => ({ t: el.textContent.trim().slice(0, 24), fs: parseFloat(getComputedStyle(el).fontSize) })).slice(0, 8);
  const deck = document.querySelector('.controldeck');
  const dr = deck && vis(deck) ? deck.getBoundingClientRect() : null;
  const fallback = !!document.querySelector('.fallback2d');
  return {
    vw, vh, dpr: window.devicePixelRatio, scrollW: scrollH, docH, desbordaX: scrollH > vw + 1,
    fueraDePantalla: fuera, fueraHorizontal, fueraVertical, bajoDemanda, enScrollInterno, controlesVisibles: controles.length, pequenos, recortados, solapes,
    minFont, tiny,
    hoja: dr ? { top: Math.round(dr.top), bottom: Math.round(dr.bottom), left: Math.round(dr.left), right: Math.round(dr.right), dentro: dr.top >= -1 && dr.bottom <= vh + 1 && dr.left >= -1 && dr.right <= vw + 1, enDocumento: dr.bottom + window.scrollY <= docH + 1 && dr.left >= -1 && dr.right <= vw + 1 } : null,
    pestañas: !!document.querySelector('.atlas-rail'), fallback2d: fallback,
    tier: window.ng?.getComponent(document.querySelector('app-atlas-globe'))?.bridge?.engine?.tier ?? null,
    canvas: (() => { const c = document.querySelector('.stage canvas'); return c ? { w: c.clientWidth, h: c.clientHeight } : null; })(),
  };
})()`);

const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, 'capturas', name), Buffer.from(r.data, 'base64'));
  return `capturas/${name}`;
};

const casos = [
  { id: 'escritorio-1920', w: 960, h: 540, dsf: 2, movil: false },
  { id: 'escritorio-1366', w: 683, h: 384, dsf: 2, movil: false },
  { id: 'movil-390', w: 195, h: 422, dsf: 2, movil: true },
];

for (const c of casos) {
  await send('Emulation.setDeviceMetricsOverride', { width: c.w, height: c.h, deviceScaleFactor: c.dsf, mobile: c.movil });
  if (!c.movil) await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });
  await send('Page.navigate', { url: `${APP}?zoom=${c.id}-${Date.now()}` });
  for (let i = 0; i < 160; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(2800);
  const r = { inicio: await medir() };
  r.capturaInicio = await shot(`zoom-${c.id}-inicio.png`);

  // Navegación funcional: abrir Lugares, buscar, entrar al país, abrir vídeo.
  const abrirLugares = await evaluate(`(() => { const b = [...document.querySelectorAll('.atlas-rail .decktab')].find((x) => (x.getAttribute('aria-label') || '').toLowerCase().includes('lugares')); if (b) { b.click(); return true; } return false; })()`);
  await sleep(700);
  r.lugaresAbierto = await medir();
  await evaluate(`document.querySelector('#atlas-destsearch')?.focus()`);
  await send('Input.insertText', { text: 'Sídney' });
  await sleep(800);
  r.resultados = await evaluate(`document.querySelectorAll('.destsearch-opt').length`);
  await evaluate(`document.querySelector('.destsearch-opt')?.click()`);
  await sleep(2600);
  r.pais = await evaluate(`({ pais: window.ng.getComponent(document.querySelector('app-atlas-globe')).navCountry(), nivel: window.ng.getComponent(document.querySelector('app-atlas-globe')).navLevel(), migas: document.querySelector('.navcrumb')?.textContent.replace(/\\s+/g, ' ').trim() ?? null, seleccionado: document.querySelector('.selecteddest-name')?.textContent.trim() ?? null })`);
  // Desplaza la página hasta el atlas (como haría el usuario) y mide allí.
  await evaluate(`document.querySelector('app-atlas-globe')?.scrollIntoView({ block: 'start' })`);
  await sleep(1200);
  r.scrollAtlas = await evaluate(`window.scrollY`);
  r.enPais = await medir();
  r.capturaPais = await shot(`zoom-${c.id}-pais.png`);

  // Abrir vídeo (portal/inmersivo) y comprobar que el diálogo cabe.
  await evaluate(`document.querySelector('.selecteddest-btn--play')?.click()`);
  await sleep(4200);
  r.inmersivo = await evaluate(`(() => { const d = document.querySelector('.immersive'); if (!d) return { abierto: false }; const r = d.getBoundingClientRect(); const v = document.querySelector('.immersive-video'); const vr = v ? v.getBoundingClientRect() : null; const ctrls = [...d.querySelectorAll('.immersive-controls button, .immersive-controls input')].map((el) => { const b = el.getBoundingClientRect(); return { n: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 22), dentro: b.left >= -1 && b.right <= window.innerWidth + 1 && b.top >= -1 && b.bottom <= window.innerHeight + 1, w: Math.round(b.width), h: Math.round(b.height) }; }); return { abierto: true, dialog: { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }, video: vr ? { w: Math.round(vr.width), h: Math.round(vr.height) } : null, ctrls, fase: window.ng.getComponent(document.querySelector('app-atlas-globe')).immersivePhase() }; })()`);
  r.capturaInmersivo = await shot(`zoom-${c.id}-inmersivo.png`);
  r.abrirLugares = abrirLugares;
  out.casos[c.id] = r;
  console.log(`[${c.id}] ${c.w}×${c.h}@${c.dsf} tier=${r.inicio.tier} docH=${r.inicio.docH} vh=${r.inicio.vh} desbordaX=${r.inicio.desbordaX} fueraH=${r.inicio.fueraHorizontal.length} fueraV=${r.inicio.fueraVertical.length} bajoDemanda=${r.inicio.bajoDemanda} pequeños=${r.inicio.pequenos.length} recortados=${r.inicio.recortados.length} solapes=${r.inicio.solapes.length} minFont=${r.inicio.minFont} hoja=${JSON.stringify(r.inicio.hoja)}`);
  console.log(`   navegar: lugares=${abrirLugares} resultados=${r.resultados} pais=${JSON.stringify(r.pais)} enPais{desbordaX=${r.enPais.desbordaX}, fueraH=${r.enPais.fueraHorizontal.length}, fueraV=${r.enPais.fueraVertical.length}, recortados=${r.enPais.recortados.length}, solapes=${r.enPais.solapes.length}}`);
  console.log(`   inmersivo: ${JSON.stringify(r.inmersivo)}`);
  if (r.inicio.fueraHorizontal.length) console.log('   fueraH:', JSON.stringify(r.inicio.fueraHorizontal.slice(0, 5)));
  if (r.enPais.fueraHorizontal.length) console.log('   enPais fueraH:', JSON.stringify(r.enPais.fueraHorizontal.slice(0, 5)));
  if (r.inicio.solapes.length) console.log('   solapes:', JSON.stringify(r.inicio.solapes.slice(0, 6)));
  if (r.enPais.solapes.length) console.log('   enPais solapes:', JSON.stringify(r.enPais.solapes.slice(0, 6)));
  if (r.inicio.recortados.length) console.log('   recortados:', JSON.stringify(r.inicio.recortados));
  if (r.enPais.recortados.length) console.log('   enPais recortados:', JSON.stringify(r.enPais.recortados));
  if (r.inicio.tiny.length) console.log('   texto<10px:', JSON.stringify(r.inicio.tiny));
}

out.errores = errores;
await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(join(OUT, 'datos', 'zoom-200.json'), JSON.stringify(out, null, 2));
console.log(`ERRORES: ${errores.length}`);
ws.close(); chrome.kill();
