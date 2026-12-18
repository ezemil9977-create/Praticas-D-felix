/**
 * Accesibilidad real (árbol AX de Chromium + teclado) y regresión funcional
 * del rediseño de Atlas de Luz, en Chrome headless real.
 * Uso: APP_URL=http://localhost:PUERTO/seccion3 CDP_PORT=9892 node accesibilidad-regresion-rediseno.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://localhost:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9892);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(join(OUT, 'capturas'), { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-axr-' + Date.now())}`,
  '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 200; i++) {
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
  if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.text || '').slice(0, 200));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 200));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
const key = async (k, code = k) => {
  const vk = k === 'Escape' ? 27 : k === 'Tab' ? 9 : k === 'Enter' ? 13 : k === ' ' ? 32 : 0;
  const type = k === 'Enter' || k === ' ' ? 'keyDown' : 'keyDown';
  const text = k === 'Enter' ? '\r' : k === ' ' ? ' ' : undefined;
  await send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(text ? { text } : {}) });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, 'capturas', name), Buffer.from(r.data, 'base64'));
};
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

let docNode = null;
const axOf = async (selector, index = 0) => {
  if (!docNode) docNode = (await send('DOM.getDocument', { depth: 1 })).root.nodeId;
  const { nodeIds } = await send('DOM.querySelectorAll', { nodeId: docNode, selector });
  const nodeId = nodeIds[index];
  if (!nodeId) return null;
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
const waitReady = async () => {
  for (let i = 0; i < 120; i++) {
    if (await evaluate(`!!document.querySelector('.stage--ready') || !!document.querySelector('.fallback2d')`).catch(() => false)) break;
    await sleep(250);
  }
  await sleep(1800);
};
const out = { fecha: new Date().toISOString(), app: APP, escenarios: {}, regresion: {}, teclado: {}, errores: [] };
const abrirTab = async (i) => {
  const nombres = ['Tiempo', 'Lugares', 'Mapa', 'Capas'];
  const abierto = await evaluate(`!!document.querySelector('.controldeck')`);
  const actual = await evaluate(`document.querySelector('.deck-title')?.textContent?.trim()`);
  if (!abierto || actual !== nombres[i]) {
    await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[${i}].click()`);
    await sleep(450);
  }
};

await send('Page.navigate', { url: `${APP}?axr=${Date.now()}` });
await waitReady();

// ── 1. Árbol de accesibilidad: barra, panel TIEMPO ───────────────────────
out.escenarios.mundo = {
  globo: await axOf('.stage'),
  barra: await axList('.atlas-toolbar .decktab'),
  identidad: await axOf('.atlas-brand'),
  nivel: await axOf('.atlas-level'),
  estadoVivo: await axOf('.atlas-live'),
  panel: await axOf('.controldeck'),
  tituloPanel: await axOf('.deck-title'),
  cerrar: await axOf('.deck-close'),
  modosTiempo: await axList('.timemode'),
  slider: await axOf('.slider'),
  fecha: await axOf('.date'),
  ahora: await axOf('.now'),
  zona: await evaluate(`document.querySelector('.time-info')?.textContent?.replace(/\\s+/g,' ').trim().slice(0,160)`),
  regionViva: await axOf('.sr-only[aria-live]'),
};
// Sin presets solares visibles ni en el árbol.
out.escenarios.sinPresetsSolares = await evaluate(`(() => { const t = document.body.innerText; return { amanecer: /Amanecer/i.test(t), atardecer: /Atardecer/i.test(t), noche: /\\bNoche\\b/.test(t) }; })()`);

// ── 2. Teclado: Tab y foco visible ───────────────────────────────────────
await evaluate(`document.body.focus(); document.activeElement?.blur?.();`);
const recorrido = [];
for (let i = 0; i < 18; i++) {
  await key('Tab');
  await sleep(60);
  const info = await evaluate(`(() => { const el = document.activeElement; if (!el) return null; const cs = getComputedStyle(el); return { tag: el.tagName, label: (el.getAttribute('aria-label') || el.textContent || el.id || '').trim().replace(/\\s+/g,' ').slice(0, 40), outline: cs.outlineStyle + ' ' + cs.outlineWidth, outlineColor: cs.outlineColor, visible: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 }; })()`);
  recorrido.push(info);
}
out.teclado.tab = recorrido;
out.teclado.todosFocoVisible = recorrido.filter((x) => x && (x.tag === 'BUTTON' || x.tag === 'INPUT' || x.tag === 'SELECT')).every((x) => x.visible);

// ── 3. Capas: switches, estado fijo de nombres, teclado ─────────────────
await abrirTab(3);
out.escenarios.capas = {
  panel: await axOf('.controldeck'),
  switches: await axList('.geo-switch'),
  fijo: await axOf('.geo-fixed'),
  etiquetaNombres: await evaluate(`document.querySelector('.geo-row--fixed')?.getAttribute('aria-label')`),
  sinCheckbox: await evaluate(`document.querySelectorAll('input[type=checkbox]').length`),
};
const antesNubes = await evaluate(`document.querySelector('.geo-switch[aria-labelledby="capa-nubes"]').getAttribute('aria-checked')`);
await evaluate(`document.querySelector('.geo-switch[aria-labelledby="capa-nubes"]').click()`);
await sleep(250);
const despuesNubes = await evaluate(`document.querySelector('.geo-switch[aria-labelledby="capa-nubes"]').getAttribute('aria-checked')`);
out.regresion.capas = {
  nubesAntes: antesNubes, nubesDespues: despuesNubes,
  anuncio: await evaluate(`document.querySelector('.sr-only[aria-live]')?.textContent?.trim()`),
  labelsSigueActivo: await evaluate(`!!document.querySelector('.geo-fixed')`),
};
// Teclado sobre un interruptor: Enter lo activa.
await evaluate(`document.querySelector('.geo-switch[aria-labelledby="capa-fronteras"]').focus()`);
await sleep(80);
out.regresion.capas.focoAntesEnter = await evaluate(`(document.activeElement?.getAttribute('aria-labelledby') || document.activeElement?.textContent || '').trim().slice(0,40)`);
await key('Enter');
await sleep(250);
out.regresion.capas.fronterasPorTeclado = await evaluate(`document.querySelector('.geo-switch[aria-labelledby="capa-fronteras"]').getAttribute('aria-checked')`);

// ── 4. Mapa: presets de capas y detalle ──────────────────────────────────
await abrirTab(2);
out.escenarios.mapa = {
  panel: await axOf('.controldeck'),
  presets: await axList('.preset'),
  toggleDetalle: await axOf('.geo-toggle'),
};
await evaluate(`document.querySelectorAll('.preset')[1].click()`); // Geográfico
await sleep(250);
await evaluate(`document.querySelector('.geo-toggle').click()`);
await sleep(250);
out.escenarios.mapa.detalle = {
  lineas: await axOf('.geo-lines-detail'),
  pais: await axOf('.geo-selected'),
  nota: await axOf('.geo-note'),
};
await shot('ax-mapa-1440x900.png');

// ── 5. Lugares: búsqueda, selección, país y Escape ───────────────────────
await abrirTab(1);
await evaluate(`document.querySelector('#atlas-destsearch').focus()`);
await send('Input.insertText', { text: 'Sídney' });
await sleep(350);
out.escenarios.busqueda = {
  campo: await axOf('#atlas-destsearch'),
  resultados: await axList('.destsearch-opt'),
  lista: await axOf('.destsearch-results'),
  expanded: await evaluate(`document.querySelector('#atlas-destsearch').getAttribute('aria-expanded')`),
};
await evaluate(`document.querySelector('.destsearch-opt').click()`);
await sleep(1200);
out.regresion.lugares = {
  destino: await evaluate(`document.querySelector('.selecteddest-name')?.textContent?.trim()`),
  tarjeta: await evaluate(`document.querySelector('.selecteddest')?.textContent?.replace(/\\s+/g,' ').trim().slice(0,160)`),
  zonaHoraria: await evaluate(`document.querySelector('.time-info .info-v')?.textContent?.trim()`),
  inmersionAbierta: await evaluate(`!!document.querySelector('.immersive')`),
  migas: await evaluate(`document.querySelector('.navcrumb')?.textContent?.replace(/\\s+/g,' ').trim()`),
  navdestTitulo: await evaluate(`document.querySelector('.navdest-title')?.textContent?.trim()`),
  panelSigue: await evaluate(`document.querySelector('.deck-title')?.textContent?.trim()`),
};
out.escenarios.seleccion = { tarjeta: await axOf('.selecteddest'), migas: await axOf('.navcrumb') };

// Cerrar panel con X: tarjeta y migas siguen visibles; reabrir conserva.
await evaluate(`document.querySelector('.deck-close').click()`);
await sleep(300);
out.regresion.cierre = {
  panelCerrado: await evaluate(`!document.querySelector('.controldeck')`),
  tarjetaVisible: await evaluate(`!!document.querySelector('.selecteddest')`),
  migasVisibles: await evaluate(`!!document.querySelector('.navcrumb')`),
  destinoConservado: await evaluate(`document.querySelector('.selecteddest-name')?.textContent?.trim()`),
};
await abrirTab(1);
out.regresion.cierre.reabierto = await evaluate(`document.querySelector('.deck-title')?.textContent?.trim()`);
out.regresion.cierre.destinoTrasReabrir = await evaluate(`document.querySelector('.selecteddest-name')?.textContent?.trim()`);

// Búsqueda con Escape la cierra (sin cambiar nivel).
await evaluate(`document.querySelector('#atlas-destsearch').focus()`);
await send('Input.insertText', { text: 'París' });
await sleep(300);
const abiertoAntes = await evaluate(`!!document.querySelector('.destsearch-results')`);
await key('Escape');
await sleep(250);
out.regresion.escapeBusqueda = { antes: abiertoAntes, despues: await evaluate(`!!document.querySelector('.destsearch-results')`), nivel: await evaluate(`document.querySelector('.navcrumb-btn--on')?.textContent?.trim()`) };

// ── 6. Tiempo: simulado, edición, Ahora, posición solar ─────────────────
await abrirTab(0);
const vivoAntes = await evaluate(`document.querySelector('.state')?.textContent?.trim()`);
const sliderDeshabilitadoVivo = await evaluate(`document.querySelector('.slider').disabled`);
await evaluate(`document.querySelectorAll('.timemode')[1].click()`);
await sleep(300);
const simDespues = await evaluate(`document.querySelector('.state')?.textContent?.trim()`);
const sliderHabilitado = await evaluate(`!document.querySelector('.slider').disabled`);
await evaluate(`(() => { const s = document.querySelector('.slider'); s.value = '720'; s.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await sleep(300);
const hora12 = await evaluate(`document.querySelector('.clock')?.textContent?.trim()`);
const solarTexto = await evaluate(`document.querySelector('.solar-text')?.textContent?.trim()`);
await evaluate(`document.querySelector('.now').click()`);
await sleep(400);
out.regresion.tiempo = {
  vivoAntes, sliderDeshabilitadoVivo, simDespues, sliderHabilitado, hora12,
  solarTexto, trasAhora: await evaluate(`document.querySelector('.state')?.textContent?.trim()`),
  sliderDeshabilitadoTrasAhora: await evaluate(`document.querySelector('.slider').disabled`),
  fechaDeshabilitadaTrasAhora: await evaluate(`document.querySelector('.date').disabled`),
};

// ── 7. Escape: país → mundo; dos Escape ──────────────────────────────────
await key('Escape'); // cierra panel (si abierto) o país
await sleep(300);
const trasEsc1 = await evaluate(`document.querySelector('.navcrumb-btn--on')?.textContent?.trim()`);
await key('Escape');
await sleep(900);
const trasEsc2 = await evaluate(`document.querySelector('.navcrumb-btn--on')?.textContent?.trim()`);
out.regresion.escapePais = { trasEsc1, trasEsc2 };

// ── 8. Portal/vídeo: abrir y cerrar con Escape ───────────────────────────
await abrirTab(1);
await evaluate(`document.querySelector('#atlas-destsearch').focus()`);
await send('Input.insertText', { text: 'Sídney' });
await sleep(350);
await evaluate(`document.querySelector('.destsearch-opt').click()`);
await sleep(1200);
await evaluate(`document.querySelector('.selecteddest-btn--play').click()`);
await sleep(1200);
out.regresion.inmersion = {
  dialogo: await evaluate(`(() => { const d = document.querySelector('.immersive'); return d ? { role: d.getAttribute('role'), label: d.getAttribute('aria-label'), video: !!d.querySelector('video') } : null; })()`),
};
out.escenarios.inmersion = { dialogo: await axOf('.immersive'), cerrar: await axOf('.immersive-close') };
await shot('ax-inmersion-1440x900.png');
await key('Escape');
await sleep(2600);
out.regresion.inmersion.cerrado = await evaluate(`!document.querySelector('.immersive')`);
out.regresion.inmersion.nivelTrasCerrar = await evaluate(`document.querySelector('.navcrumb')?.textContent?.replace(/\\s+/g,' ').trim()`);

// ── 9. Movimiento reducido ───────────────────────────────────────────────
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.navigate', { url: `${APP}?rm=${Date.now()}` });
await waitReady();
out.regresion.movimientoReducido = {
  reducido: await evaluate(`window.matchMedia('(prefers-reduced-motion: reduce)').matches`),
  transicionRail: await evaluate(`getComputedStyle(document.querySelector('.rail-btn')).transitionDuration`),
  panelAbierto: await evaluate(`!!document.querySelector('.controldeck')`),
  opacidadPanel: await evaluate(`document.querySelector('.controldeck') ? getComputedStyle(document.querySelector('.controldeck')).opacity : null`),
};
await send('Emulation.setEmulatedMedia', { features: [] });

// ── 10. Alternativa 2D sin WebGL desde el arranque (P-04) ────────────────
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { if (typeof type === 'string' && /webgl/i.test(type)) return null; return orig.call(this, type, ...args); }; })();` });
await send('Page.navigate', { url: `${APP}?nowebgl=${Date.now()}` });
await waitReady();
await sleep(1200);
out.escenarios.alternativa2d = {
  visible: await evaluate(`!!document.querySelector('.fallback2d')`),
  destinos: await evaluate(`document.querySelectorAll('.fallback2d-item').length`),
  botonesVideo: await evaluate(`document.querySelectorAll('.fallback2d-play').length`),
  aviso: await evaluate(`document.querySelector('.notice')?.textContent?.trim()`),
};
await shot('ax-sin-webgl-1440x900.png');

out.errores = errores;
await writeFile(join(OUT, 'datos', 'accesibilidad-regresion-rediseno.json'), JSON.stringify(out, null, 2));
console.log('AXR OK', JSON.stringify({ errores: errores.length, tecladoFocoVisible: out.teclado.todosFocoVisible, webgl2d: out.escenarios.alternativa2d }));
chrome.kill();
process.exit(0);
