/**
 * Auditoría de accesibilidad con el árbol de accesibilidad real de Chromium
 * (el mismo que consumen los lectores de pantalla vía UIA/IA2 en Windows) y
 * recorrido completo con teclado.
 *
 * Cubre: navegación geográfica (país/destinos), botones, pestañas, hoja
 * inferior, diálogo inmersivo, estados activos (aria-pressed/checked/expanded),
 * controles de vídeo y alternativa 2D.
 *
 * Uso: APP_URL=http://localhost:PORT/seccion3 CDP_PORT=9888 node accesibilidad-ax.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://localhost:61142/seccion3';
const PORT = Number(process.env.CDP_PORT || 9888);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-ax-' + Date.now())}`,
  '--window-size=1200,900', '--no-first-run', '--no-default-browser-check', 'about:blank',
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
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

const out = { fecha: new Date().toISOString(), escenarios: {}, errores: [] };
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
const axFocused = async () => {
  const obj = await send('Runtime.evaluate', { expression: 'document.activeElement' });
  if (!obj.result?.objectId) return null;
  const { node } = await send('DOM.describeNode', { objectId: obj.result.objectId });
  if (!node?.backendNodeId) return null;
  const { nodes } = await send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
  const n = nodes[0]; if (!n) return null;
  const props = {}; for (const p of n.properties || []) props[p.name] = p.value?.value;
  return { role: n.role?.value ?? null, name: n.name?.value ?? '', props, clase: await evaluate(`document.activeElement.className || document.activeElement.tagName`) };
};

await send('Page.navigate', { url: `${APP}?ax=${Date.now()}` });
for (let i = 0; i < 160; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2500);

// A. Mundo: globo, barra de herramientas y hoja inferior.
if (!(await evaluate(`!!document.querySelector('.controldeck')`))) {
  await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[0].click()`);
  await sleep(700);
}
out.escenarios.mundo = {
  globo: await axOf('.stage'),
  rail: await axList('.atlas-rail .decktab'),
  interruptores: await axList('.atlas-rail .rail-layer'),
  hoja: await axOf('.controldeck'),
  tituloHoja: await axOf('.deck-title'),
  cerrarHoja: await axOf('.deck-close'),
  modos: await axList('.modes .mode'),
  slider: await axOf('.slider'),
  fecha: await axOf('.date'),
  ahora: await axOf('.now'),
  regionViva: await axOf('.sr-only[aria-live]'),
};

// B. Lugares: búsqueda y resultados.
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[1].click()`);
await sleep(600);
out.escenarios.busqueda = {
  campo: await axOf('#atlas-destsearch'),
  etiqueta: await axOf('label[for="atlas-destsearch"]'),
};
await evaluate(`document.querySelector('#atlas-destsearch').focus()`);
await send('Input.insertText', { text: 'Sídney' });
await sleep(800);
out.escenarios.busqueda.resultados = await axList('.destsearch-opt');
out.escenarios.busqueda.lista = await axOf('.destsearch-results');
out.escenarios.busqueda.activoDescendiente = await evaluate(`(() => { const i = document.querySelector('#atlas-destsearch'); return { expanded: i.getAttribute('aria-expanded'), activedescendant: i.getAttribute('aria-activedescendant'), seleccionada: document.querySelector('[role=option][aria-selected="true"]')?.id || null }; })()`);

// C. Entrar al país: migas, destinos, selección.
await evaluate(`document.querySelector('.destsearch-opt')?.click()`);
await sleep(2600);
const picks = await evaluate(`document.querySelectorAll('.navdest-pick').length`);
if (picks > 0) { await evaluate(`document.querySelectorAll('.navdest-pick')[0].click()`); await sleep(1500); }
out.escenarios.pais = {
  migas: await axOf('.navcrumb'),
  paisActual: await axOf('.navcrumb-here'),
  regionDestinos: await axOf('.navdest'),
  tituloDestinos: await axOf('.navdest-title'),
  volver: await axOf('.navdest-back'),
  destinos: await axList('.navdest-pick'),
  jugar: await axList('.navdest-play'),
  seleccionado: await axOf('.selecteddest'),
  acciones: await axList('.selecteddest-btn'),
};
// Activar el interruptor de una capa desde la hoja Capas y comprobar estado.
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[3].click()`);
await sleep(600);
const antes = await axList('.geo-switch');
await evaluate(`document.querySelectorAll('.geo-switch')[0].click()`);
await sleep(400);
const despues = await axList('.geo-switch');
out.escenarios.capas = { antes, despues, titulo: await axOf('.geopanel') };

// D. Diálogo inmersivo y controles de vídeo.
await evaluate(`document.querySelector('.selecteddest-btn--play')?.click()`);
await sleep(4500);
out.escenarios.inmersivo = {
  dialogo: await axOf('.immersive'),
  titulo: await axOf('.immersive-title'),
  cerrar: await axOf('.immersive-close'),
  estado: await axOf('.immersive-state'),
  play: await axOf('.immersive-play'),
  progreso: await axOf('.immersive-progress'),
  sonido: await axOf('.immersive-sound'),
  ambiente: await axOf('.immersive-ambient-toggle'),
  video: await axOf('.immersive-video'),
};
await evaluate(`document.querySelector('.immersive-play')?.click()`);
await sleep(700);
out.escenarios.inmersivo.playTrasPausar = await axOf('.immersive-play');
await evaluate(`document.querySelector('.immersive-sound')?.click()`);
await sleep(400);
out.escenarios.inmersivo.sonidoTrasClic = await axOf('.immersive-sound');
await evaluate(`document.querySelector('.immersive-ambient-toggle')?.click()`);
await sleep(400);
out.escenarios.inmersivo.ambienteTrasClic = await axOf('.immersive-ambient-toggle');
await evaluate(`document.querySelector('.immersive-close')?.click()`);
await sleep(1500);

// E. Recorrido con teclado desde el inicio (paradas y orden de lectura).
await evaluate(`document.activeElement?.blur(); document.body.focus()`);
const paradas = [];
for (let i = 0; i < 38; i++) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(120);
  const f = await axFocused();
  paradas.push(f);
  if (i > 3 && f?.name === paradas[0]?.name) break;
}
out.escenarios.teclado = paradas;

// F. Alternativa 2D: pérdida real de contexto WebGL.
await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); const gl = c.bridge.engine?.renderer.getContext(); const ext = gl && gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); return !!ext; })()`);
await sleep(1800);
out.escenarios.fallback2d = {
  activo: await evaluate(`!!document.querySelector('.fallback2d')`),
  region: await axOf('.fallback2d'),
  titulos: await axList('.fallback2d-title'),
  destinos: await axList('.fallback2d-pick'),
  videos: await axList('.fallback2d-play'),
};

// G. Móvil: pestaña Capas y hoja inferior (cabecera con asa, botón cerrar y 3 interruptores).
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: `${APP}?axMovil=${Date.now()}` });
for (let i = 0; i < 160; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
await sleep(2500);
docNode = null;
await evaluate(`document.querySelector('.decktab--capas')?.click()`);
await sleep(700);
out.escenarios.movil = {
  rail: await axList('.atlas-rail .decktab'),
  hoja: await axOf('.controldeck'),
  tituloHoja: await axOf('.deck-title'),
  cerrarHoja: await axOf('.deck-close'),
  asa: await axOf('.deck-grip'),
  capas: await axList('.geo-switch'),
};

out.errores = errores;
await mkdir(join(OUT, 'datos'), { recursive: true });
await writeFile(join(OUT, 'datos', 'accesibilidad-ax.json'), JSON.stringify(out, null, 2));
const fmt = (n) => n ? `${n.role} "${n.name}"${n.props?.pressed !== undefined ? ' pressed=' + n.props.pressed : ''}${n.props?.checked !== undefined ? ' checked=' + n.props.checked : ''}${n.props?.expanded !== undefined ? ' expanded=' + n.props.expanded : ''}` : 'null';
const e = out.escenarios;
console.log('MUNDO globo:', fmt(e.mundo.globo));
console.log('  rail:', e.mundo.rail.map(fmt).join(' | '));
console.log('  switches:', e.mundo.interruptores.map(fmt).join(' | '));
console.log('  hoja:', fmt(e.mundo.hoja), '| titulo:', fmt(e.mundo.tituloHoja), '| cerrar:', fmt(e.mundo.cerrarHoja));
console.log('  modos:', e.mundo.modos.map(fmt).join(' | '));
console.log('  slider:', fmt(e.mundo.slider), '| fecha:', fmt(e.mundo.fecha), '| ahora:', fmt(e.mundo.ahora));
console.log('BUSQUEDA:', fmt(e.busqueda.campo), '| resultados:', e.busqueda.resultados.map(fmt).join(' | '), '|', JSON.stringify(e.busqueda.activoDescendiente));
console.log('PAIS migas:', fmt(e.pais.migas), '| pais:', fmt(e.pais.paisActual), '| titulo:', fmt(e.pais.tituloDestinos), '| destinos:', e.pais.destinos.slice(0, 4).map(fmt).join(' | '));
console.log('  seleccionado:', fmt(e.pais.seleccionado), '| acciones:', e.pais.acciones.map(fmt).join(' | '));
console.log('CAPAS antes:', e.capas.antes.map(fmt).join(' | '), '→ despues:', e.capas.despues.map(fmt).join(' | '));
console.log('INMERSIVO dialogo:', fmt(e.inmersivo.dialogo));
console.log('  titulo:', fmt(e.inmersivo.titulo), '| cerrar:', fmt(e.inmersivo.cerrar), '| estado:', fmt(e.inmersivo.estado));
console.log('  play:', fmt(e.inmersivo.play), '→', fmt(e.inmersivo.playTrasPausar), '| progreso:', fmt(e.inmersivo.progreso));
console.log('  sonido:', fmt(e.inmersivo.sonido), '→', fmt(e.inmersivo.sonidoTrasClic), '| ambiente:', fmt(e.inmersivo.ambienteTrasClic));
console.log('  video:', fmt(e.inmersivo.video));
console.log('TECLADO:', e.teclado.map((f) => f ? `${f.role}:${f.name}` : 'null').join(' → '));
console.log('FALLBACK2D:', e.fallback2d.activo, '| region:', fmt(e.fallback2d.region), '| titulos:', e.fallback2d.titulos.map(fmt).join(', '), '| destinos:', e.fallback2d.destinos.length, '| videos:', e.fallback2d.videos.length);
console.log('MOVIL rail:', e.movil.rail.map(fmt).join(' | '));
console.log('  hoja:', fmt(e.movil.hoja), '| titulo:', fmt(e.movil.tituloHoja), '| cerrar:', fmt(e.movil.cerrarHoja), '| capas:', e.movil.capas.map(fmt).join(' | '));
console.log('ERRORES:', errores.length);
ws.close(); chrome.kill();
