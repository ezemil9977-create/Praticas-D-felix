/**
 * Comprobaciones en Chrome real de las correcciones H-01, H-02 y H-03.
 * Salida: ../datos/correcciones-revision.json y ../capturas-correcciones/*.png
 * Uso: node correcciones-revision.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://127.0.0.1:4200/seccion3';
const PORT = Number(process.env.CDP_PORT || 9897);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAPS = join(OUT, 'capturas-correcciones');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(CAPS, { recursive: true });
await mkdir(join(OUT, 'datos'), { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-cor-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 200; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) return p; } catch {}
    await sleep(250);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const consola = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') consola.push(String(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 300));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consola.push(m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 300));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval'); return r.result?.value; };
const key = async (k) => {
  const vk = k === 'Escape' ? 27 : k === 'Tab' ? 9 : k === 'Enter' ? 13 : 0;
  const text = k === 'Enter' ? '\r' : undefined;
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(text ? { text } : {}) });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
};
const shot = async (dir, name, clip) => {
  const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
  await writeFile(join(dir, name), Buffer.from(r.data, 'base64'));
};
const waitReady = async () => {
  for (let i = 0; i < 160; i++) { if (await evaluate(`!!document.querySelector('.stage--ready') || !!document.querySelector('.fallback2d')`).catch(() => false)) break; await sleep(250); }
  await sleep(1800);
};
let docNode = null;
const axOf = async (selector, index = 0) => {
  if (!docNode) docNode = (await send('DOM.getDocument', { depth: 1 })).root.nodeId;
  const { nodeIds } = await send('DOM.querySelectorAll', { nodeId: docNode, selector });
  const nodeId = nodeIds[index]; if (!nodeId) return null;
  const { node } = await send('DOM.describeNode', { nodeId });
  const { nodes } = await send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
  const n = nodes[0]; if (!n) return null;
  const props = {}; for (const p of n.properties || []) props[p.name] = p.value?.value;
  return { role: n.role?.value ?? null, name: n.name?.value ?? '', props, ignored: !!n.ignored };
};
const axList = async (selector) => {
  if (!docNode) docNode = (await send('DOM.getDocument', { depth: 1 })).root.nodeId;
  const { nodeIds } = await send('DOM.querySelectorAll', { nodeId: docNode, selector });
  const r = [];
  for (const nodeId of nodeIds) {
    const { node } = await send('DOM.describeNode', { nodeId });
    const { nodes } = await send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
    const n = nodes[0]; if (!n) continue;
    const props = {}; for (const p of n.properties || []) props[p.name] = p.value?.value;
    r.push({ role: n.role?.value ?? null, name: n.name?.value ?? '', props, ignored: !!n.ignored });
  }
  return r;
};
const comp = () => evaluate(`(() => { const c = ng.getComponent(document.querySelector('app-atlas-globe')); return {
  geo: c.geo(), tab: c.panelTab(), collapsed: c.deckCollapsed(), level: c.navLevel(), country: c.navCountry(),
  dest: c.selectedDestino()?.nombre ?? null, reduced: c.reducedMotion(), scaleIdx: c.textScaleIndex(), a11y: c.a11yOpen(),
  canGrow: c.canGrowText(), canShrink: c.canShrinkText() }; })()`);
const medir = () => evaluate(`(() => {
  const vw = innerWidth, vh = innerHeight;
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rect = (sel) => { const el = document.querySelector(sel); if (!el || !vis(el)) return null; const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const solapa = (a, b) => a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
  const topbar = rect('.atlas-topbar'), deck = rect('.controldeck'), head = rect('.atlas-headstack'), rail = rect('.atlas-toolbar');
  const kids = [...document.querySelectorAll('.atlas-topbar > *')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { c: String(el.className).split(' ')[0], l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) }; });
  const kidsSolape = kids.some((a, i) => kids.some((b, j) => j > i && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1));
  const ctrls = [...document.querySelectorAll('.atlas-ui button, .atlas-ui [role="switch"], .atlas-ui input, .atlas-ui select')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\\s+/g,' ').slice(0, 26), w: Math.round(r.width), h: Math.round(r.height), dis: !!el.disabled }; });
  const fueraList = (root) => [...root.querySelectorAll('*')].filter((el) => { if (!vis(el) || el.closest('.stage') || el.classList.contains('stage') || el.closest('.sr-only') || el.closest('svg') || el.classList.contains('skip-link') || el.classList.contains('sc')) return false; const r = el.getBoundingClientRect(); return r.right > vw + 1.5 || r.left < -1.5; }).map((el) => (el.tagName + '.' + String(el.className)).slice(0, 48)).slice(0, 6);
  const fueraH = fueraList(document.querySelector('.atlas-ui') || document.body);
  const shellH = [...document.querySelectorAll('header, nav, footer, .page-dots, .page-dot, .navbar, main')].length ? [...document.querySelectorAll('body *')].filter((el) => { if (!vis(el) || el.closest('.atlas-ui') || el.closest('.skip-link')) return false; const r = el.getBoundingClientRect(); return r.right > vw + 1.5 || r.left < -1.5; }).map((el) => (el.tagName + '.' + String(el.className)).slice(0, 40)).slice(0, 6) : [];
  return { vw, vh, scrollW: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), topbar, deck, head, rail, kids, kidsSolape,
    solape: { deckHead: solapa(deck, head), deckRail: solapa(deck, rail), headRail: solapa(head, rail), deckTopbar: solapa(deck, topbar), headTopbar: solapa(head, topbar) },
    botones: ctrls, menores44: ctrls.filter((b) => b.w < 44 || b.h < 44), fueraH, shellH,
    rootFontSize: getComputedStyle(document.documentElement).fontSize,
    brandVis: vis(document.querySelector('.brand-title')), fontSizeRootInline: document.documentElement.style.fontSize };
})()`);

await send('Page.enable'); await send('Runtime.enable'); await send('Accessibility.enable'); await send('DOM.enable');
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

const R = { fecha: new Date().toISOString(), app: APP, resultados: {} };
const ok = (n, v, extra) => { R.resultados[n] = { ok: !!v, datos: extra }; return !!v; };

// ═══ A. H-01: selector de grilla ════════════════════════════════════════
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${APP}?cor=${Date.now()}` });
await waitReady(); await sleep(1000);
await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[2].click()`); await sleep(500);
await evaluate(`document.querySelector('.geo-toggle').click()`); await sleep(400);
const leerSelect = () => evaluate(`(() => { const s = document.querySelector('.geo-select'); return s ? { value: s.value, texto: s.selectedOptions[0]?.textContent?.trim() } : null; })()`);
const h01 = { inicial: { select: await leerSelect(), estado: (await comp()).geo.gridStep } };
for (const step of ['15', '45', '90', '30']) {
  await evaluate(`(() => { const s = document.querySelector('.geo-select'); s.value = '${step}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(350);
  h01['cambio' + step] = { select: await leerSelect(), estado: (await comp()).geo.gridStep };
}
// Preset Exploración: 30° aplicado y mostrado.
await evaluate(`document.querySelectorAll('.preset')[2].click()`); await sleep(500);
h01.exploracion = { select: await leerSelect(), estado: (await comp()).geo.gridStep };
await shot(CAPS, 'h01-selector-30.png', { x: 0, y: 100, width: 420, height: 480 });
R.h01 = h01;
ok('H-01-selector-muestra-valor-real', h01.inicial.select?.value === '30' && h01.inicial.select?.texto === '30°' && h01.inicial.estado === 30 && ['15', '45', '90', '30'].every((s) => h01['cambio' + s].select.value === s && h01['cambio' + s].select.texto === s + '°' && h01['cambio' + s].estado === Number(s)) && h01.exploracion.select?.value === '30' && h01.exploracion.estado === 30, h01);

// ═══ B. H-02: tamaño de texto y accesibilidad (1920) ════════════════════
const kb = { x: 0, y: 64, width: 1920, height: 76 };
await shot(CAPS, 'barra-1920x1080.png', kb);
await evaluate(`document.querySelector('.atlas-a11y-btn').click()`); await sleep(400);
const axA11y = { botones: await axList('.atlas-topbar button'), panel: await axOf('#atlas-a11y-panel'), switch: await axOf('.a11y-switch') };
await shot(CAPS, 'barra-1920x1080-accesibilidad.png', { x: 1200, y: 64, width: 720, height: 300 });
const accion = { ax: axA11y, antes: await medir() };
// Aumentar dos veces → 125 %
await evaluate(`document.querySelector('[aria-label="Aumentar tamaño de texto"]').click()`); await sleep(300);
accion.tras1 = { rootFontSize: await evaluate(`getComputedStyle(document.documentElement).fontSize`), comp: await comp() };
await evaluate(`document.querySelector('[aria-label="Aumentar tamaño de texto"]').click()`); await sleep(400);
accion.tras2 = { rootFontSize: await evaluate(`getComputedStyle(document.documentElement).fontSize`), comp: await comp(), layout: await medir(), sesion: await evaluate(`sessionStorage.getItem('atlas-tamano-texto')`) };
await shot(CAPS, 'barra-1920x1080-texto-125.png', kb);
// Recargar: se recuerda en la sesión
await send('Page.navigate', { url: `${APP}?cor2=${Date.now()}` });
await waitReady(); await sleep(800);
accion.trasRecarga = { rootFontSize: await evaluate(`getComputedStyle(document.documentElement).fontSize`), inline: await evaluate(`document.documentElement.style.fontSize`), comp: await comp() };
// A− dos veces → vuelve a 100 %; límite inferior
await evaluate(`document.querySelector('[aria-label="Reducir tamaño de texto"]').click()`); await sleep(250);
await evaluate(`document.querySelector('[aria-label="Reducir tamaño de texto"]').click()`); await sleep(300);
accion.vuelta = { rootFontSize: await evaluate(`getComputedStyle(document.documentElement).fontSize`), comp: await comp(), menosDis: await evaluate(`document.querySelector('[aria-label="Reducir tamaño de texto"]').disabled`), sesion: await evaluate(`sessionStorage.getItem('atlas-tamano-texto')`) };
// Panel de accesibilidad: interruptor de movimiento reducido real
await evaluate(`document.querySelector('.atlas-a11y-btn').click()`); await sleep(350);
const swAntes = await evaluate(`({ panel: !!document.querySelector('#atlas-a11y-panel'), checked: document.querySelector('.a11y-switch')?.getAttribute('aria-checked'), texto: document.querySelector('.a11y-switch')?.textContent?.trim(), reduced: ng.getComponent(document.querySelector('app-atlas-globe')).reducedMotion() })`);
await evaluate(`document.querySelector('.a11y-switch').click()`); await sleep(300);
const swDespues = await evaluate(`({ checked: document.querySelector('.a11y-switch')?.getAttribute('aria-checked'), texto: document.querySelector('.a11y-switch')?.textContent?.trim(), reduced: ng.getComponent(document.querySelector('app-atlas-globe')).reducedMotion(), sesion: sessionStorage.getItem('atlas-movimiento-reducido'), transicionRail: getComputedStyle(document.querySelector('.rail-btn')).transitionDuration })`);
await shot(CAPS, 'barra-1920x1080-accesibilidad-activa.png', { x: 1200, y: 64, width: 720, height: 300 });
// Escape cierra el panel de accesibilidad antes que el panel principal
await key('Escape'); await sleep(400);
const escA11y = await evaluate(`({ a11y: ng.getComponent(document.querySelector('app-atlas-globe')).a11yOpen(), panelPrincipal: !document.querySelector('.controldeck') })`);
await evaluate(`document.querySelector('.atlas-a11y-btn').click()`); await sleep(300);
await evaluate(`document.querySelector('.a11y-switch').click()`); await sleep(300); // restaurar movimiento normal
accion.accesibilidad = { swAntes, swDespues, escA11y, restaurado: await comp() };
R.h02 = accion;
ok('H-02-texto-cambia-de-verdad-con-limites-y-sesion', accion.tras1.rootFontSize === '18px' && accion.tras2.rootFontSize === '20px' && accion.tras2.comp.canGrow === false && accion.tras2.sesion === '1.25' && accion.trasRecarga.rootFontSize === '20px' && accion.trasRecarga.comp.scaleIdx === 2 && accion.vuelta.rootFontSize === '16px' && accion.vuelta.menosDis === true && accion.vuelta.sesion === '1', accion);
ok('H-02-accesibilidad-panel-y-movimiento-reducido', swAntes.panel === true && swAntes.checked === 'false' && swDespues.checked === 'true' && swDespues.reduced === true && swDespues.sesion === '1' && swAntes.reduced === false && accion.accesibilidad.restaurado.reduced === false, { swAntes, swDespues, escA11y });
ok('H-02-botones-barra-nombres-y-44px', axA11y.botones.some((b) => b.name === 'Reducir tamaño de texto') && axA11y.botones.some((b) => b.name === 'Aumentar tamaño de texto') && axA11y.botones.some((b) => b.name === 'Accesibilidad' && b.props.expanded === true) && accion.antes.menores44.length === 0 && accion.tras2.layout.menores44.length === 0, { botones: axA11y.botones, menores44base: accion.antes.menores44, menores44_125: accion.tras2.layout.menores44 });

// ═══ C. H-03: cascada de Escape ═════════════════════════════════════════
await send('Page.navigate', { url: `${APP}?cor3=${Date.now()}` });
await waitReady(); await sleep(900);
// Ir a país: búsqueda «Sídney»
await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[1].click()`); await sleep(450);
await evaluate(`(() => { const e = document.querySelector('#atlas-destsearch'); e.focus(); const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(e, 'Sídney'); e.dispatchEvent(new Event('input', { bubbles: true })); })()`); await sleep(400);
await evaluate(`document.querySelector('.destsearch-opt').click()`); await sleep(1400);
const cIni = await comp();
await key('Escape'); await sleep(600);
const cEsc1 = await comp();
const cEsc1ui = await evaluate(`({ panel: !!document.querySelector('.controldeck'), tarjeta: document.querySelector('.selecteddest-name')?.textContent?.trim(), migas: document.querySelector('.navcrumb')?.innerText.replace(/\\s+/g,' ').trim() })`);
await key('Escape'); await sleep(1500);
const cEsc2 = await comp();
const cEsc2ui = await evaluate(`({ panel: !!document.querySelector('.controldeck'), migas: document.querySelector('.navcrumb')?.innerText.replace(/\\s+/g,' ').trim(), nivelUI: document.querySelector('.atlas-level')?.textContent?.trim() })`);
R.h03 = { inicial: { level: cIni.level, country: cIni.country, collapsed: cIni.collapsed }, trasEsc1: { ...cEsc1, ui: cEsc1ui }, trasEsc2: { ...cEsc2, ui: cEsc2ui } };
ok('H-03-escape-cierra-panel-luego-vuelve-a-mundo', cIni.level === 'country' && cIni.collapsed === false && cEsc1.collapsed === true && cEsc1.level === 'country' && cEsc2.level === 'world' && cEsc2.collapsed === true, R.h03);

// ═══ D. Responsive de la barra (capturas + medidas) ════════════════════
const sizes = [
  { name: '1920x1080', w: 1920, h: 1080, dpr: 1, mobile: false },
  { name: '1366x768', w: 1366, h: 768, dpr: 1, mobile: false },
  { name: '900x1200', w: 900, h: 1200, dpr: 1, mobile: false },
  { name: '390x844', w: 390, h: 844, dpr: 1, mobile: true },
  { name: '360x800', w: 360, h: 800, dpr: 1, mobile: false },
  { name: 'zoom200-escritorio-960x540', w: 960, h: 540, dpr: 2, mobile: false },
  { name: 'zoom200-movil-195x422', w: 195, h: 422, dpr: 2, mobile: true },
];
R.responsive = {};
for (const s of sizes) {
  await send('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: s.dpr, mobile: s.mobile });
  await send('Page.navigate', { url: `${APP}?cor-r=${s.name}=${Date.now()}` });
  await waitReady(); await sleep(1100);
  const m = await medir();
  await shot(CAPS, `barra-${s.name}.png`);
  await shot(CAPS, `barra-${s.name}-recorte.png`, { x: 0, y: 64, width: s.w, height: Math.min(140, m.topbar?.h + 60 || 140) });
  R.responsive[s.name] = m;
}
const rv = Object.entries(R.responsive);
ok('H-02-barra-sin-solapes-ni-scroll-horizontal-en-todos-los-tamanos', rv.every(([, m]) => m.scrollW <= m.vw + 1 && !m.kidsSolape && !Object.values(m.solape).some(Boolean) && m.menores44.length === 0 && m.fueraH.length === 0), Object.fromEntries(rv.map(([k, m]) => [k, { scrollW: m.scrollW, vw: m.vw, kidsSolape: m.kidsSolape, solape: m.solape, menores44: m.menores44, fueraH: m.fueraH, shellH: m.shellH, topbar: m.topbar, head: m.head }])));

// Con texto al 125 % en 390 y 360: sin scroll horizontal ni solapes.
R.texto125 = {};
for (const [w, h, mobile] of [[390, 844, true], [360, 800, false], [1366, 768, false]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: `${APP}?cor-t=${w}=${Date.now()}` });
  await waitReady(); await sleep(900);
  await evaluate(`sessionStorage.setItem('atlas-tamano-texto', '1.25')`);
  await send('Page.navigate', { url: `${APP}?cor-t2=${w}=${Date.now()}` });
  await waitReady(); await sleep(900);
  const m = await medir();
  R.texto125[`${w}x${h}`] = m;
  await shot(CAPS, `barra-${w}x${h}-texto-125.png`, { x: 0, y: 64, width: w, height: Math.min(170, m.topbar?.h + 70 || 170) });
}
await evaluate(`sessionStorage.removeItem('atlas-tamano-texto')`);
ok('H-02-texto-125-sin-scroll-ni-solapes', Object.values(R.texto125).every((m) => m.rootFontSize === '20px' && m.scrollW <= m.vw + 1 && !m.kidsSolape && !Object.values(m.solape).some(Boolean) && m.menores44.length === 0), Object.fromEntries(Object.entries(R.texto125).map(([k, m]) => [k, { root: m.rootFontSize, scrollW: m.scrollW, vw: m.vw, kidsSolape: m.kidsSolape, solape: m.solape, menores44: m.menores44 }])));

// ═══ E. AX en 1440 con los botones nuevos y Enter en el interruptor ═════
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${APP}?cor-ax=${Date.now()}` });
await waitReady(); await sleep(1000);
docNode = null;
R.ax = { topbar: await axList('.atlas-topbar button'), tools: await axList('.atlas-tools button') };
await evaluate(`document.querySelector('.atlas-a11y-btn').click()`); await sleep(300);
R.ax.topbarAbierto = await axList('.atlas-topbar button');
R.ax.panel = await axOf('#atlas-a11y-panel');
R.ax.switch = await axOf('.a11y-switch');
await evaluate(`document.querySelector('.a11y-switch').focus()`);
await key('Enter'); await sleep(300);
R.ax.switchTrasEnter = await axOf('.a11y-switch');
R.ax.reducedTrasEnter = (await comp()).reduced;
ok('H-02-arbol-ax-y-enter-en-interruptor', R.ax.topbar.some((b) => b.role === 'button' && b.name === 'Reducir tamaño de texto') && R.ax.topbar.some((b) => b.role === 'button' && b.name === 'Aumentar tamaño de texto') && R.ax.topbar.some((b) => b.role === 'button' && b.name === 'Accesibilidad') && R.ax.topbarAbierto.some((b) => b.role === 'button' && b.name === 'Accesibilidad' && b.props.expanded === true) && R.ax.panel?.role === 'group' && R.ax.switch?.role === 'switch' && String(R.ax.switchTrasEnter?.props?.checked) === 'true' && R.ax.reducedTrasEnter === true, R.ax);

R.consola = consola;
console.log('CORRECCIONES OK');
await writeFile(join(OUT, 'datos', 'correcciones-revision.json'), JSON.stringify(R, null, 2));
chrome.kill();
process.exit(0);
