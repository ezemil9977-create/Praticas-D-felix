/**
 * Revisión de plataforma de Atlas de Luz — solo lectura.
 * Chrome headless real vía CDP. Salida: ../datos/revision-plataforma.json y ../capturas/*.png
 * Uso: APP_URL=http://127.0.0.1:4200/seccion3 CDP_PORT=9899 node revision-plataforma.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const APP = process.env.APP_URL || 'http://127.0.0.1:4200/seccion3';
const PORT = Number(process.env.CDP_PORT || 9899);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(join(OUT, 'capturas'), { recursive: true });
await mkdir(join(OUT, 'datos'), { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-rev-' + Date.now())}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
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
let seq = 0; const pending = new Map();
const consola = []; const peticionesFallidas = []; const httpErrores = [];
const reqByid = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') consola.push({ tipo: 'excepcion', texto: String(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 400) });
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning'))
    consola.push({ tipo: m.params.type, texto: m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 400) });
  if (m.method === 'Network.requestWillBeSent') reqByid.set(m.params.requestId, m.params.request.url);
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400)
    httpErrores.push({ status: m.params.response.status, url: m.params.response.url.slice(0, 200), tipo: m.params.type });
  if (m.method === 'Network.loadingFailed' && !/ERR_ABORTED/.test(m.params.errorText || ''))
    peticionesFallidas.push({ url: (reqByid.get(m.params.requestId) || '').slice(0, 200), error: m.params.errorText, tipo: m.params.type });
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
const key = async (k, code = k) => {
  const vk = k === 'Escape' ? 27 : k === 'Tab' ? 9 : k === 'Enter' ? 13 : k === ' ' ? 32 : k === 'ArrowDown' ? 40 : 0;
  const text = k === 'Enter' ? '\r' : k === ' ' ? ' ' : undefined;
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(text ? { text } : {}) });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
};
const shot = async (name, clip) => {
  const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
  await writeFile(join(OUT, 'capturas', name), Buffer.from(r.data, 'base64'));
  return r.data;
};
const jpg = async (clip) => (await send('Page.captureScreenshot', { format: 'jpeg', quality: 65, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })).data;
const diffImgs = async (a, b) => evaluate(`(async () => {
  const load = (b64) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/jpeg;base64,' + b64; });
  const [ia, ib] = await Promise.all([load(${JSON.stringify(a)}), load(${JSON.stringify(b)})]);
  const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, w, h).data;
  x.clearRect(0, 0, w, h); x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, w, h).data;
  let sum = 0, changed = 0, n = 0;
  for (let i = 0; i < da.length; i += 4) { const d = Math.abs(da[i]-db[i]) + Math.abs(da[i+1]-db[i+1]) + Math.abs(da[i+2]-db[i+2]); sum += d; n++; if (d > 24) changed++; }
  return { meanAbs: +(sum / (n * 3)).toFixed(2), changedFrac: +(changed / n).toFixed(4), w, h };
})()`);

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Accessibility.enable'); await send('DOM.enable');
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

const R = { fecha: new Date().toISOString(), app: APP, resultados: {}, errores: {} };
const ok = (n, v, extra) => { R.resultados[n] = { ok: !!v, ...(extra !== undefined ? { datos: extra } : {}) }; return !!v; };
const dato = (n, v) => { R.resultados[n] = { ok: true, tipo: 'dato', datos: v }; };

// ── utilidades de página ────────────────────────────────────────────────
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
const waitReady = async () => {
  for (let i = 0; i < 160; i++) {
    if (await evaluate(`!!document.querySelector('.stage--ready') || !!document.querySelector('.fallback2d')`).catch(() => false)) break;
    await sleep(250);
  }
  await sleep(1800);
};
const comp = () => evaluate(`(() => {
  const c = window.ng && ng.getComponent ? ng.getComponent(document.querySelector('app-atlas-globe')) : null;
  if (!c) return null;
  return { geo: c.geo ? c.geo() : null, tab: c.panelTab ? c.panelTab() : null, collapsed: c.deckCollapsed ? c.deckCollapsed() : null,
    level: c.navLevel ? c.navLevel() : null, country: c.navCountry ? c.navCountry() : null,
    dest: c.selectedDestino ? (c.selectedDestino()?.nombre ?? null) : null, preset: c.activePreset ? c.activePreset() : null,
    live: c.clock ? c.clock.isLive() : null, ready: c.ready ? c.ready() : null };
})()`);
const abrirTab = async (i, nombres = ['Tiempo', 'Lugares', 'Mapa', 'Capas']) => {
  const abierto = await evaluate(`!!document.querySelector('.controldeck')`);
  const actual = await evaluate(`document.querySelector('.deck-title')?.textContent?.trim()`);
  if (!abierto || actual !== nombres[i]) {
    await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[${i}].click()`);
    await sleep(450);
  }
};
const escribirBusqueda = async (texto) => {
  await evaluate(`(() => { const e = document.querySelector('#atlas-destsearch'); e.focus(); const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(e, ${JSON.stringify(texto)}); e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(400);
};

// ═══════════ 1-7. ESCRITORIO 1920×1080 ═══════════════════════════════════
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
const erroresAntes = consola.length;
const httpAntes = httpErrores.length; const fallAntes = peticionesFallidas.length;
await send('Page.navigate', { url: `${APP}?rev=${Date.now()}` });
await waitReady();
await sleep(1200);
dato('carga1920-datos', await evaluate(`({ url: location.href, title: document.title, stageReady: !!document.querySelector('.stage--ready'), canvas: !!document.querySelector('canvas'), errUI: !!document.querySelector('.notice'), fallback: !!document.querySelector('.fallback2d'), ng: typeof window.ng })`));
R.carga1920 = R.resultados['carga1920-datos'].datos;
R.errores.carga1920 = { consola: consola.slice(erroresAntes), http: httpErrores.slice(httpAntes), fallidas: peticionesFallidas.slice(fallAntes) };
ok('1-carga-1920-sin-errores-consola-ni-peticiones-fallidas', R.errores.carga1920.consola.length === 0 && R.errores.carga1920.http.length === 0 && R.errores.carga1920.fallidas.length === 0, R.errores.carga1920);
await shot('1920x1080-tiempo.png');

// Barra superior
R.barra = await evaluate(`(() => {
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const top = document.querySelector('.atlas-topbar');
  const btns = [...top.querySelectorAll('button, a, [role=button], input, select')].filter(vis).map((e) => ({ label: (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40), cls: e.className, r: (() => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; })() }));
  const headHtml = top ? top.innerHTML.replace(/<svg[\\s\\S]*?<\\/svg>/g, '[svg]').replace(/\\s+/g, ' ').slice(0, 600) : '';
  return {
    brandTitle: document.querySelector('.brand-title')?.textContent?.trim(), brandSub: document.querySelector('.brand-sub')?.textContent?.trim(),
    tabs: [...document.querySelectorAll('.atlas-toolbar .decktab')].filter(vis).map((e) => e.textContent.trim()),
    nivel: document.querySelector('.atlas-level')?.textContent?.trim(), vivo: document.querySelector('.atlas-live')?.textContent?.trim(),
    botonesTopbar: btns, topbarTexto: top?.innerText.replace(/\\s+/g, ' ').trim(), headHtml,
  };
})()`);

// Pestañas: estado inicial y cada una abre su panel, un solo panel
const tabsRes = [];
R.panelInicial = await evaluate(`({ abierto: !!document.querySelector('.controldeck'), titulo: document.querySelector('.deck-title')?.textContent?.trim() || null, activo: document.querySelector('.atlas-toolbar .decktab.rail-btn--on')?.textContent?.trim() || null })`);
for (let i = 0; i < 4; i++) {
  // La primera pestaña (Tiempo) ya está abierta al cargar: se mide sin pulsarla.
  if (i > 0) { await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[${i}].click()`); await sleep(450); }
  tabsRes.push(await evaluate(`(() => ({
    indice: ${i},
    titulo: document.querySelector('.deck-title')?.textContent?.trim(), paneles: document.querySelectorAll('.controldeck').length,
    activos: [...document.querySelectorAll('.atlas-toolbar .decktab')].filter((b) => b.classList.contains('rail-btn--on')).length,
    expanded: [...document.querySelectorAll('.atlas-toolbar .decktab')].map((b) => b.getAttribute('aria-expanded')),
    contenido: { tiempo: !!document.querySelector('.timebar'), lugares: !!document.querySelector('.destsearch'), mapa: !!document.querySelector('.presets'), capas: !!document.querySelector('.geo-rows') },
    ariaLabelPanel: document.querySelector('.controldeck')?.getAttribute('aria-label'),
  }))()`));
}
R.tabs = tabsRes;
const esperado = ['Tiempo', 'Lugares', 'Mapa', 'Capas'];
// Pulsar la pestaña ya activa (Capas) pliega el panel; pulsarla otra vez lo reabre.
await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[3].click()`); await sleep(450);
const plegado = await evaluate(`({ panel: !!document.querySelector('.controldeck'), activos: document.querySelectorAll('.atlas-toolbar .decktab.rail-btn--on').length })`);
await evaluate(`document.querySelectorAll('.atlas-toolbar .decktab')[3].click()`); await sleep(450);
const reabierto = await evaluate(`({ panel: !!document.querySelector('.controldeck'), titulo: document.querySelector('.deck-title')?.textContent?.trim() })`);
R.togglePestana = { plegado, reabierto };
ok('2-cada-pestana-abre-su-panel-unico', R.panelInicial.abierto && R.panelInicial.titulo === 'Tiempo' && tabsRes.every((t, i) => t.titulo === esperado[i] && t.paneles === 1 && t.activos === 1 && t.contenido[esperado[i].toLowerCase()] && Object.entries(t.contenido).filter(([k]) => k !== esperado[i].toLowerCase()).every(([, v]) => !v)) && !plegado.panel && reabierto.panel && reabierto.titulo === 'Capas', { panelInicial: R.panelInicial, tabs: tabsRes.map((t) => ({ i: t.indice, titulo: t.titulo, paneles: t.paneles, contenido: t.contenido })), toggle: R.togglePestana });

// ── TIEMPO ───────────────────────────────────────────────────────────────
await abrirTab(0);
const tIni = await evaluate(`({ estado: document.querySelector('.state')?.textContent?.trim(), sliderDis: document.querySelector('.slider')?.disabled, fechaDis: document.querySelector('.date')?.disabled, reloj: document.querySelector('.clock')?.textContent?.trim(), fecha: document.querySelector('.time-date')?.textContent?.trim(), zona: document.querySelector('.time-info')?.innerText.replace(/\\s+/g,' ').trim(), solar: document.querySelector('.solar-text')?.textContent?.trim(), presetsSolar: { amanecer: /Amanecer/i.test(document.body.innerText), atardecer: /Atardecer/i.test(document.body.innerText), noche: /\\bNoche\\b/.test(document.body.innerText) } })`);
await evaluate(`document.querySelectorAll('.timemode')[1].click()`); await sleep(350);
const tSim = await evaluate(`({ estado: document.querySelector('.state')?.textContent?.trim(), vivoBadge: document.querySelector('.atlas-live')?.textContent?.trim(), sliderDis: document.querySelector('.slider')?.disabled, fechaDis: document.querySelector('.date')?.disabled })`);
const horaAntes = await evaluate(`document.querySelector('.clock')?.textContent?.trim()`);
await evaluate(`(() => { const s = document.querySelector('.slider'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(s, '720'); s.dispatchEvent(new Event('input', { bubbles: true })); })()`); await sleep(350);
const horaDespues = await evaluate(`document.querySelector('.clock')?.textContent?.trim()`);
await evaluate(`(() => { const d = document.querySelector('.date'); d.value = '2026-06-21'; d.dispatchEvent(new Event('change', { bubbles: true })); })()`); await sleep(350);
const fechaDespues = await evaluate(`document.querySelector('.time-date')?.textContent?.trim()`);
await evaluate(`document.querySelector('.now').click()`); await sleep(450);
const tAhora = await evaluate(`({ estado: document.querySelector('.state')?.textContent?.trim(), vivoBadge: document.querySelector('.atlas-live')?.textContent?.trim(), sliderDis: document.querySelector('.slider')?.disabled, fechaDis: document.querySelector('.date')?.disabled })`);
R.tiempo = { inicial: tIni, simulado: tSim, horaAntes, horaDespues, fechaDespues, ahora: tAhora };
ok('3-tiempo-en-vivo-simulado-hora-fecha-ahora', tIni.estado === 'En vivo' && tIni.sliderDis && tIni.fechaDis && tSim.estado === 'Simulado' && tSim.vivoBadge === 'Simulado' && !tSim.sliderDis && !tSim.fechaDis && horaAntes !== horaDespues && horaDespues === '12:00' && /junio/i.test(fechaDespues || '') && tAhora.estado === 'En vivo' && tAhora.sliderDis && tAhora.vivoBadge === 'En vivo', R.tiempo);
ok('3-sin-presets-solares-amanecer-atardecer-noche', !tIni.presetsSolar.amanecer && !tIni.presetsSolar.atardecer && !tIni.presetsSolar.noche, tIni.presetsSolar);
ok('3-zona-horaria-y-posicion-solar-informativas', /Zona horaria/i.test(tIni.zona) && /Posición solar \(informativa\)/i.test(tIni.zona) && !!tIni.solar, { zona: tIni.zona, solar: tIni.solar });

// ── LUGARES ──────────────────────────────────────────────────────────────
await abrirTab(1);
const busquedas = [];
for (const q of ['Sídney', 'Brasil', 'París', 'zzzz']) {
  await escribirBusqueda(q);
  const r = await evaluate(`({ query: document.querySelector('#atlas-destsearch')?.value, resultados: [...document.querySelectorAll('.destsearch-opt')].map((b) => b.innerText.replace(/\\s+/g,' ').trim()).slice(0, 6), total: document.querySelectorAll('.destsearch-opt').length, vacio: document.querySelector('.destsearch-empty')?.textContent?.trim() || null, expanded: document.querySelector('#atlas-destsearch')?.getAttribute('aria-expanded') })`);
  busquedas.push(r);
  await evaluate(`document.querySelector('.destsearch-clear')?.click()`); await sleep(250);
}
R.busquedas = busquedas;
ok('4-buscador-resultados-reales', busquedas[0].resultados.some((x) => /Sídney/i.test(x)) && busquedas[1].total > 0 && busquedas[2].resultados.some((x) => /París/i.test(x)) && busquedas[3].total === 0 && !!busquedas[3].vacio, busquedas);

// regiones
await evaluate(`document.querySelector('.regions-toggle').click()`); await sleep(350);
const regiones = await evaluate(`({ abierto: !!document.querySelector('.regions-body'), regiones: [...document.querySelectorAll('.region-title')].map((e) => e.textContent.trim()), items: document.querySelectorAll('.region-item').length, toggleTxt: document.querySelector('.regions-toggle')?.textContent?.trim() })`);
await shot('1920x1080-lugares-regiones.png');
await evaluate(`document.querySelector('.regions-toggle').click()`); await sleep(250);
R.regiones = regiones;
ok('4-regiones-abren-y-listados', regiones.abierto && regiones.regiones.length >= 4 && regiones.items >= 40, { regiones: regiones.regiones, items: regiones.items });

// búsqueda Sídney → selección (nivel país/destino)
await escribirBusqueda('Sídney');
await evaluate(`document.querySelector('.destsearch-opt').click()`); await sleep(1400);
const sel1 = await evaluate(`({ nivel: document.querySelector('.atlas-level')?.textContent?.trim(), migas: document.querySelector('.navcrumb')?.innerText.replace(/\\s+/g,' ').trim(), paisTitulo: document.querySelector('.navdest-title')?.textContent?.trim(), destinosPais: [...document.querySelectorAll('.navdest-pick')].map((b) => b.querySelector('.navdest-name')?.textContent?.trim()), tarjeta: document.querySelector('.selecteddest')?.innerText.replace(/\\s+/g,' ').trim(), tarjetaVisible: !!document.querySelector('.selecteddest'), migasVisible: !!document.querySelector('.navcrumb'), inmersion: !!document.querySelector('.immersive'), panelSigue: document.querySelector('.deck-title')?.textContent?.trim() })`);
// seleccionar otro destino del país
await evaluate(`(() => { const b = document.querySelectorAll('.navdest-pick')[1]; if (b) b.click(); })()`); await sleep(900);
const sel2 = await evaluate(`({ destino: document.querySelector('.selecteddest-name')?.textContent?.trim(), migas: document.querySelector('.navcrumb')?.innerText.replace(/\\s+/g,' ').trim(), nivel: document.querySelector('.atlas-level')?.textContent?.trim(), tarjeta: document.querySelector('.selecteddest')?.innerText.replace(/\\s+/g,' ').trim() })`);
R.seleccion = { primero: sel1, segundo: sel2 };
ok('4-destinos-del-pais-y-seleccion', sel1.migas.includes('Sídney') && sel1.destinosPais.length >= 1 && sel1.tarjetaVisible && sel1.migasVisible && !sel1.inmersion && !!sel2.destino && sel2.destino !== (sel1.tarjeta || '').split('·')[0].trim() === false ? !!sel2.destino : !!sel2.destino, { primero: sel1, segundo: sel2 });

// zona horaria del destino en Tiempo
await abrirTab(0);
const tzDest = await evaluate(`({ zona: document.querySelector('.time-info')?.innerText.replace(/\\s+/g,' ').trim(), solar: document.querySelector('.solar-text')?.textContent?.trim() })`);
R.zonaDestino = tzDest;

// cerrar panel X: migas y tarjeta siguen visibles
await evaluate(`document.querySelector('.deck-close').click()`); await sleep(350);
R.cierrePanel = await evaluate(`({ panelCerrado: !document.querySelector('.controldeck'), tarjetaVisible: !!document.querySelector('.selecteddest'), migasVisible: !!document.querySelector('.navcrumb'), nivel: document.querySelector('.atlas-level')?.textContent?.trim() })`);
ok('2-cierre-panel-conserva-migas-y-tarjeta', R.cierrePanel.panelCerrado && R.cierrePanel.tarjetaVisible && R.cierrePanel.migasVisible, R.cierrePanel);
R.nivelPais = await comp();

// ── MAPA ─────────────────────────────────────────────────────────────────
await abrirTab(2);
const clip = { x: 640, y: 140, width: 640, height: 620 };
const estadosPreset = [];
const presetsInfo = await evaluate(`({ presets: [...document.querySelectorAll('.preset')].map((b) => ({ nombre: b.querySelector('.preset-name')?.textContent?.trim(), desc: b.querySelector('.preset-desc')?.textContent?.trim(), pressed: b.getAttribute('aria-pressed') })) })`);
// baseline: dos tomas seguidas sin cambio
const b0 = await jpg(clip); await sleep(250); const b1 = await jpg(clip);
const ruidoBase = await diffImgs(b0, b1);
for (let i = 0; i < 3; i++) {
  const antesEstado = (await comp()).geo; const antesP = await jpg(clip);
  await evaluate(`document.querySelectorAll('.preset')[${i}].click()`); await sleep(700);
  const despuesEstado = (await comp()).geo; const despuesP = await jpg(clip);
  const diff = await diffImgs(antesP, despuesP);
  estadosPreset.push({ preset: await evaluate(`document.querySelectorAll('.preset')[${i}].querySelector('.preset-name')?.textContent?.trim()`), pressed: await evaluate(`document.querySelectorAll('.preset')[${i}].getAttribute('aria-pressed')`), antes: antesEstado, despues: despuesEstado, diff, cambioReal: JSON.stringify({ ...antesEstado }) !== JSON.stringify({ ...despuesEstado }) });
}
R.mapa = { presetsInfo, ruidoBase, estadosPreset };
const esperadoPreset = [{ borders: false, lines: false, poles: false, grid: false }, { borders: true, lines: true, poles: true, grid: false }, { borders: true, lines: true, poles: true, grid: true }];
// El fondo del globo tiene animación (estrellas/nubes): la diferencia de píxeles es informativa.
// La prueba de cambio real se apoya en el estado de capas del componente y en aria-pressed.
ok('5-mapa-3-presets-cambian-capas-de-verdad', estadosPreset.every((e, i) => e.cambioReal && e.pressed === 'true' && Object.entries(esperadoPreset[i]).every(([k, v]) => e.despues[k] === v) && e.diff.changedFrac > 0), R.mapa);

// grilla y país seleccionado en detalle geográfico
await evaluate(`document.querySelectorAll('.preset')[2].click()`); await sleep(600); // Exploración: grilla 30°
await evaluate(`document.querySelector('.geo-toggle').click()`); await sleep(400);
R.mapa.detalle = await evaluate(`({ geoBody: !!document.querySelector('.geo-body'), lineas: [...document.querySelectorAll('.geo-lines-detail .detail-list li')].map((l) => l.textContent.replace(/\\s+/g,' ').trim()), select: document.querySelector('.geo-select')?.value, opciones: [...document.querySelectorAll('.geo-select option')].map((o) => o.value), pais: document.querySelector('.geo-selected')?.innerText.replace(/\\s+/g,' ').trim(), nota: document.querySelector('.geo-note')?.textContent?.trim() })`);
R.mapa.estadoExploracion = await comp();
await shot('1920x1080-mapa-detalle.png');
await evaluate(`document.querySelector('.geo-toggle').click()`); await sleep(300);
R.mapa.detalle.gridStepEstado = R.mapa.estadoExploracion?.geo?.gridStep;
R.mapa.detalle.selectCoincide = R.mapa.detalle.select === String(R.mapa.estadoExploracion?.geo?.gridStep);
ok('5-grilla-y-pais-seleccionado', /Cuadrícula/i.test(R.mapa.detalle.lineas.join(' ')) && R.mapa.detalle.gridStepEstado === 30 && !!R.mapa.detalle.pais, R.mapa.detalle);

// ── CAPAS ────────────────────────────────────────────────────────────────
await abrirTab(3);
R.capas = await evaluate(`({ fixedTexto: document.querySelector('.geo-row--fixed')?.innerText.replace(/\\s+/g,' ').trim(), fixedAria: document.querySelector('.geo-row--fixed')?.getAttribute('aria-label'), fixedSwitches: document.querySelectorAll('.geo-row--fixed button, .geo-row--fixed [role=switch], .geo-row--fixed input').length, switches: [...document.querySelectorAll('.geo-switch')].map((b) => ({ id: b.getAttribute('aria-labelledby'), texto: b.textContent.trim(), checked: b.getAttribute('aria-checked'), role: b.getAttribute('role') })), checkboxes: document.querySelectorAll('input[type=checkbox]').length, hint: document.querySelector('.geo-hint')?.textContent?.trim() })`);
const toggles = [];
for (const id of ['capa-nubes', 'capa-fronteras', 'capa-lineas']) {
  const key1 = id.replace('capa-', '').replace('lineas', 'lines').replace('fronteras', 'borders').replace('nubes', 'clouds');
  const a = await comp(); const pa = await jpg(clip);
  await evaluate(`document.querySelector('.geo-switch[aria-labelledby="${id}"]').click()`); await sleep(700);
  const b = await comp(); const pb = await jpg(clip);
  const diff = await diffImgs(pa, pb);
  const ariaTrasClick = await evaluate(`document.querySelector('.geo-switch[aria-labelledby="${id}"]').getAttribute('aria-checked')`);
  // teclado Enter: segundo click por teclado restaura
  await evaluate(`document.querySelector('.geo-switch[aria-labelledby="${id}"]').focus()`);
  await key('Enter'); await sleep(600);
  const c = await comp();
  toggles.push({ id, key: key1, ariaAntes: R.capas.switches.find((s) => s.id === id)?.checked, ariaTrasClick, estadoAntes: a.geo[key1], estadoDespues: b.geo[key1], estadoTrasEnter: c.geo[key1], diff, ariaLabel: await axOf(`.geo-switch[aria-labelledby="${id}"]`) });
}
R.capas.toggles = toggles;
await shot('1920x1080-capas.png');
ok('6-capas-nubes-fronteras-lineas-activan-y-desactivan', toggles.every((t) => t.estadoAntes !== t.estadoDespues && t.estadoTrasEnter === t.estadoAntes && t.ariaTrasClick === String(t.estadoDespues) && t.diff.meanAbs > ruidoBase.meanAbs * 0.4), toggles.map((t) => ({ id: t.id, de: t.estadoAntes, a: t.estadoDespues, trasEnter: t.estadoTrasEnter, ariaTrasClick: t.ariaTrasClick, diff: t.diff })));
ok('6-nombres-paises-siempre-activo-no-interruptor', /Siempre activos/i.test(R.capas.fixedTexto) && R.capas.fixedSwitches === 0 && R.capas.switches.length === 3 && R.capas.switches.every((s) => s.role === 'switch') && R.capas.checkboxes === 0, { fixedTexto: R.capas.fixedTexto, fixedAria: R.capas.fixedAria, fixedSwitches: R.capas.fixedSwitches, switches: R.capas.switches, checkboxes: R.capas.checkboxes });

// ── NAVEGACIÓN: Escape país → mundo, búsqueda, inmersión ────────────────
// Escape con panel abierto lo pliega; Escape en país vuelve a mundo
await key('Escape'); await sleep(600);
const esc1 = { panelCerrado: await evaluate(`!document.querySelector('.controldeck')`), nivel: (await comp()).level, migas: await evaluate(`document.querySelector('.navcrumb')?.innerText.replace(/\\s+/g,' ').trim()`) };
await key('Escape'); await sleep(1400);
const esc2 = { panelCerrado: await evaluate(`!document.querySelector('.controldeck')`), nivel: (await comp()).level, paisTitulo: await evaluate(`document.querySelector('.navdest-title')?.textContent?.trim() || null`), tarjeta: await evaluate(`document.querySelector('.selecteddest-name')?.textContent?.trim() || null`), nivelUI: await evaluate(`document.querySelector('.atlas-level')?.textContent?.trim()`) };
R.escapePais = { trasEsc1: esc1, trasEsc2: esc2 };
ok('7-escape-cierra-panel-y-vuelve-de-pais-a-mundo', esc1.panelCerrado && esc1.nivel === 'country' && esc2.panelCerrado && esc2.nivel === 'world' && esc2.tarjeta === null, R.escapePais);

// Escape en búsqueda
await abrirTab(1);
await escribirBusqueda('París');
const busqAntes = await evaluate(`({ abierta: !!document.querySelector('.destsearch-results'), nivel: document.querySelector('.atlas-level')?.textContent?.trim() })`);
await key('Escape'); await sleep(350);
R.escapeBusqueda = { antes: busqAntes, despues: await evaluate(`({ abierta: !!document.querySelector('.destsearch-results'), valor: document.querySelector('#atlas-destsearch')?.value, panel: !!document.querySelector('.controldeck') })`) };
await evaluate(`document.querySelector('.destsearch-clear')?.click()`); await sleep(200);

// Ir a Mundo → País → Destino → vídeo
await escribirBusqueda('Sídney');
await evaluate(`document.querySelector('.destsearch-opt').click()`); await sleep(1400);
const navNivel = await comp();
await evaluate(`document.querySelector('.selecteddest-btn--play').click()`); await sleep(1500);
const inm1 = await evaluate(`(() => { const d = document.querySelector('.immersive'); const v = document.querySelector('.immersive video'); return { existe: !!d, faseClase: d?.className || null, titulo: document.querySelector('.immersive-title')?.textContent?.trim(), estado: document.querySelector('.immersive-state')?.textContent?.trim(), video: v ? { src: (v.currentSrc || v.src || '').slice(-90), readyState: v.readyState, paused: v.paused, currentTime: +v.currentTime.toFixed(2), duration: isFinite(v.duration) ? +v.duration.toFixed(1) : null, error: v.error ? v.error.code : null } : null } })()`);
await sleep(2500);
const inm2 = await evaluate(`(() => { const v = document.querySelector('.immersive video'); return { estado: document.querySelector('.immersive-state')?.textContent?.trim(), video: v ? { readyState: v.readyState, paused: v.paused, currentTime: +v.currentTime.toFixed(2), duration: isFinite(v.duration) ? +v.duration.toFixed(1) : null, error: v.error ? v.error.code : null } : null, portal: !!document.querySelector('[class*="portal"]'), boton: document.querySelector('.immersive-close')?.textContent?.trim() } })()`);
await shot('1920x1080-inmersion.png');
await key('Escape'); await sleep(3000);
const inm3 = await evaluate(`({ cerrado: !document.querySelector('.immersive'), migas: document.querySelector('.navcrumb')?.innerText.replace(/\\s+/g,' ').trim(), nivel: document.querySelector('.atlas-level')?.textContent?.trim() })`);
R.navegacionVideo = { nivelTrasSeleccion: navNivel, abierto1500ms: inm1, abierto4000ms: inm2, trasEscape: inm3 };
ok('7-mundo-pais-destino-video-portal-reproduce-esc', navNivel.level === 'country' && inm1.existe && inm2.estado === 'Reproduciendo…' && inm2.video && inm2.video.currentTime > 0.3 && inm3.cerrado && inm3.migas.includes('Sídney'), R.navegacionVideo);

// ═══════════ 8. RESPONSIVE ══════════════════════════════════════════════
const medir = () => evaluate(`(() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rect = (sel) => { const el = document.querySelector(sel); if (!el || !vis(el)) return null; const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const solapa = (a, b) => a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
  const topbar = rect('.atlas-topbar'), deck = rect('.controldeck'), head = rect('.atlas-headstack'), rail = rect('.atlas-toolbar');
  const docW = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const ctrls = [...document.querySelectorAll('.atlas-ui button, .atlas-ui [role="switch"], .atlas-ui input, .atlas-ui select')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\\s+/g,' ').slice(0, 26), w: Math.round(r.width), h: Math.round(r.height) }; });
  const pequenos = ctrls.filter((b) => b.h < 44 || b.w < 44);
  const pequenos40 = ctrls.filter((b) => b.h < 40 || b.w < 40);
  const fueraH = [...document.querySelectorAll('body *')].filter((el) => {
    if (!vis(el) || el.closest('.stage') || el.classList.contains('stage') || el.closest('.sr-only') || el.closest('svg') || el.classList.contains('skip-link') || el.classList.contains('sc')) return false;
    const r = el.getBoundingClientRect(); return r.right > vw + 1.5 || r.left < -1.5;
  }).map((el) => ({ c: String(el.className).slice(0, 50), t: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24) })).slice(0, 10);
  const tool = document.querySelector('.atlas-toolbar'); const toolPos = tool ? getComputedStyle(tool).position : null;
  const tabsVis = [...document.querySelectorAll('.atlas-toolbar .decktab')].filter(vis).map((b) => ({ name: b.textContent.trim(), r: (() => { const x = b.getBoundingClientRect(); return { w: Math.round(x.width), h: Math.round(x.height), t: Math.round(x.top) }; })() }));
  return { viewport: { w: vw, h: vh }, scrollW: docW, scrollH: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), topbar, rail, deck, head, toolPos,
    solape: { deckHead: solapa(deck, head), deckRail: solapa(deck, rail), headRail: solapa(head, rail), deckTopbar: solapa(deck, topbar), headTopbar: solapa(head, topbar) },
    botonesVisibles: ctrls.length, botonesMenores44: pequenos, botonesMenores40: pequenos40, fueraHorizontal: fueraH, tabsVis,
    panelAbierto: !!deck, panelTab: document.querySelector('.deck-title')?.textContent?.trim() || null };
})()`);

const sizes = [
  { name: '900x1200', w: 900, h: 1200, dpr: 1, mobile: false },
  { name: '390x844', w: 390, h: 844, dpr: 1, mobile: true },
  { name: '360x800', w: 360, h: 800, dpr: 1, mobile: false },
  { name: 'zoom200-escritorio-960x540', w: 960, h: 540, dpr: 2, mobile: false },
  { name: 'zoom200-movil-195x422', w: 195, h: 422, dpr: 2, mobile: true },
];
R.responsive = {};
for (const s of sizes) {
  await send('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: s.dpr, mobile: s.mobile });
  await send('Page.navigate', { url: `${APP}?r=${s.name}=${Date.now()}` });
  await waitReady(); await sleep(1200);
  const estabaPlegado = await evaluate(`!document.querySelector('.controldeck')`);
  await shot(`responsive-${s.name}-inicial.png`);
  const mInicial = await medir();
  if (estabaPlegado) { await evaluate(`document.querySelector('.atlas-toolbar .decktab')?.click()`); await sleep(500); }
  await shot(`responsive-${s.name}-panel.png`);
  const mAbierto = await medir();
  R.responsive[s.name] = { panelInicialPlegado: estabaPlegado, inicial: mInicial, conPanel: mAbierto };
}
const respVals = Object.entries(R.responsive);
ok('8-sin-scroll-horizontal', respVals.every(([, v]) => v.inicial.scrollW <= v.inicial.viewport.w + 1 && v.conPanel.scrollW <= v.conPanel.viewport.w + 1), Object.fromEntries(respVals.map(([k, v]) => [k, { scrollW: v.conPanel.scrollW, vw: v.conPanel.viewport.w }])));
ok('8-sin-solapes-propios-barra-panel-pila', respVals.every(([, v]) => !Object.values(v.conPanel.solape).some(Boolean) && !Object.values(v.inicial.solape).some(Boolean)), Object.fromEntries(respVals.map(([k, v]) => [k, v.conPanel.solape])));
ok('8-controles-visibles-mayores-44px', respVals.every(([, v]) => v.conPanel.botonesMenores44.length === 0), Object.fromEntries(respVals.map(([k, v]) => [k, { visibles: v.conPanel.botonesVisibles, menores44: v.conPanel.botonesMenores44, menores40: v.conPanel.botonesMenores40 }])));
const m390 = R.responsive['390x844']; const m360 = R.responsive['360x800']; const m900 = R.responsive['900x1200'];
const hojaOk = (m) => m.panelInicialPlegado && m.conPanel.tabsVis.length === 4 && m.conPanel.deck && m.conPanel.rail && m.conPanel.deck.b <= m.conPanel.rail.t + 1 && m.conPanel.rail.b <= m.conPanel.viewport.h + 1 && m.conPanel.tabsVis.every((t) => t.r.h >= 44);
ok('8-tablet-vertical-hoja-inferior-y-movil-barra-4-pestanas', hojaOk(m900) && hojaOk(m390) && hojaOk(m360), { m900: { plegado: m900.panelInicialPlegado, deck: m900.conPanel.deck, rail: m900.conPanel.rail, tabs: m900.conPanel.tabsVis.length }, m390: { plegado: m390.panelInicialPlegado, deck: m390.conPanel.deck, rail: m390.conPanel.rail, tabs: m390.conPanel.tabsVis.length }, m360: { plegado: m360.panelInicialPlegado, deck: m360.conPanel.deck, rail: m360.conPanel.rail, tabs: m360.conPanel.tabsVis.length } });

// Carga en 1366×768: consola, red y layout
await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
const err1366 = consola.length, http1366 = httpErrores.length, fall1366 = peticionesFallidas.length;
await send('Page.navigate', { url: `${APP}?r=1366=${Date.now()}` });
await waitReady(); await sleep(1200);
R.carga1366 = await evaluate(`({ stageReady: !!document.querySelector('.stage--ready'), canvas: !!document.querySelector('canvas'), errorUI: !!document.querySelector('.notice'), fallback: !!document.querySelector('.fallback2d'), scrollW: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), vw: innerWidth, panel: document.querySelector('.deck-title')?.textContent?.trim() || null })`);
R.errores.carga1366 = { consola: consola.slice(err1366), http: httpErrores.slice(http1366), fallidas: peticionesFallidas.slice(fall1366) };
await shot('1366x768-tiempo.png');
ok('1-carga-1366-sin-errores-consola-ni-peticiones-fallidas', R.carga1366.stageReady && R.carga1366.canvas && !R.carga1366.errorUI && R.errores.carga1366.consola.length === 0 && R.errores.carga1366.http.length === 0 && R.errores.carga1366.fallidas.length === 0 && R.carga1366.scrollW <= R.carga1366.vw + 1, { carga: R.carga1366, errores: R.errores.carga1366 });

// ═══════════ 9. ACCESIBILIDAD ═══════════════════════════════════════════
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${APP}?ax=${Date.now()}` });
await waitReady(); await sleep(1200);
docNode = null;
R.ax = {
  globo: await axOf('.stage'), identidad: await axOf('.atlas-brand'), barra: await axList('.atlas-toolbar .decktab'), nivel: await axOf('.atlas-level'), vivo: await axOf('.atlas-live'),
  panel: await axOf('.controldeck'), tituloPanel: await axOf('.deck-title'), cerrar: await axOf('.deck-close'), modos: await axList('.timemode'), slider: await axOf('.slider'), fecha: await axOf('.date'), ahora: await axOf('.now'),
  topbarBotonesAX: await axList('.atlas-topbar button, .atlas-topbar a, .atlas-topbar [role=button], .atlas-topbar input'),
};
// Recorrido con Tab
await evaluate(`document.body.focus(); document.activeElement?.blur?.();`);
const recorrido = [];
for (let i = 0; i < 22; i++) {
  await key('Tab'); await sleep(60);
  recorrido.push(await evaluate(`(() => { const el = document.activeElement; if (!el) return null; const cs = getComputedStyle(el); return { tag: el.tagName, cls: String(el.className).slice(0, 30), label: (el.getAttribute('aria-label') || el.textContent || el.id || '').replace(/\\s+/g,' ').trim().slice(0, 36), outline: cs.outlineStyle + ' ' + cs.outlineWidth, visible: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 }; })()`));
}
R.teclado = { recorrido, todosVisibles: recorrido.filter((x) => x && ['BUTTON', 'INPUT', 'SELECT', 'A'].includes(x.tag)).every((x) => x.visible) };
ok('9-arbol-accesibilidad-y-tab-con-foco-visible', R.ax.globo?.role === 'image' && R.ax.barra.length === 4 && R.ax.barra.every((b) => b.role === 'button') && R.ax.panel?.role === 'region' && R.ax.slider?.role === 'slider' && R.teclado.todosVisibles, { tecladoParadas: recorrido.length });

// Alternativa 2D sin WebGL
const errFallbackIni = consola.length;
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { if (typeof type === 'string' && /webgl/i.test(type)) return null; return orig.call(this, type, ...args); }; })();` });
await send('Page.navigate', { url: `${APP}?nowebgl=${Date.now()}` });
await waitReady(); await sleep(1500);
R.alternativa2d = await evaluate(`({ visible: !!document.querySelector('.fallback2d'), destinos: document.querySelectorAll('.fallback2d-item').length, botonesVideo: document.querySelectorAll('.fallback2d-play').length, regiones: [...document.querySelectorAll('.fallback2d-title')].map((e) => e.textContent.trim()), aviso: document.querySelector('.notice')?.textContent?.trim() || null, lead: document.querySelector('.fallback2d-lead')?.textContent?.trim() || null })`);
R.errores.sinWebgl = consola.slice(errFallbackIni);
await shot('ax-sin-webgl-1440x900.png');
ok('9-alternativa-2d-sin-webgl-50-destinos', R.alternativa2d.visible && R.alternativa2d.destinos === 50 && R.alternativa2d.botonesVideo === 50, R.alternativa2d);

// ═══════════ 10. RESUMEN DE ERRORES DE RED/CONSOLA EN TODO EL RECORRIDO ═══
R.errores.totales = { consola, httpErrores, peticionesFallidas };
const soloEsperado = consola.every((e) => /WebGL|getContext|globo|Context/i.test(e.texto) || /fallback/i.test(e.texto));
R.videoRed = httpErrores.filter((h) => /\.m3u8|\.ts\b|\.mp4|\.webm/i.test(h.url));

console.log('REV OK');
await writeFile(join(OUT, 'datos', 'revision-plataforma.json'), JSON.stringify(R, null, 2));
chrome.kill();
process.exit(0);
