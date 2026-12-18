/**
 * Prueba real en Chrome (headless con SwiftShader) de la Fase 1: pestañas,
 * búsqueda con teclado, selección sin abrir el vídeo, etiquetas sin solapes
 * con las ventanas, 4 resoluciones, zoom y movimiento reducido.
 * No sustituye una GPU ni un teléfono: mide el peor caso por software.
 *
 * Uso: APP_URL=http://127.0.0.1:53674/seccion3 node evidencia-fase-1-claridad/prueba-fase1.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:53674/seccion3';
const PORT = process.env.CDP_PORT || '9394';
const OUT = 'evidencia-fase-1-claridad';
const SHOTS = join(OUT, 'capturas');
const PROFILE = join(tmpdir(), `atlas-f1-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await mkdir(SHOTS, { recursive: true });
if (!existsSync(CHROME)) { console.error('Chrome no encontrado'); process.exit(1); }

const chrome = spawn(CHROME, [
  '--headless=new', '--hide-scrollbars', '--mute-audio',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function cdpTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* aún arrancando */ }
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}

const target = await cdpTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');

const exceptions = [];
const consoleErrors = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.method === 'Runtime.exceptionThrown') {
    exceptions.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args?.map((a) => a.value ?? a.description).join(' ') || '');
  }
});

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || JSON.stringify(r.exceptionDetails));
  return r.result?.value;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(SHOTS, `${name}.png`), Buffer.from(r.data, 'base64'));
};
const setViewport = async (w, h, mobile = false) => {
  await send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile,
    screenWidth: w, screenHeight: h,
  });
  await sleep(900);
};
const clickAt = async (x, y) => {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
};
const clickSel = async (sel) => {
  // Asegura que el elemento esté dentro del viewport antes de medir.
  await evaluate(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center', inline: 'center' })`);
  await sleep(400);
  const rect = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  })()`);
  if (!rect || rect.w < 2) throw new Error(`sin rect: ${sel}`);
  if (!rect.inside) {
    await evaluate(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center', inline: 'center' })`);
    await sleep(500);
    const rect2 = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(sel)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
    })()`);
    if (!rect2 || !rect2.inside) throw new Error(`fuera del viewport: ${sel}`);
    await clickAt(rect2.x, rect2.y);
    return rect2;
  }
  await clickAt(rect.x, rect.y);
  return rect;
};
const typeText = async (text) => {
  for (const ch of text) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch, key: ch });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch });
    await sleep(60);
  }
  await sleep(500);
};
const key = async (k, code) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: 0 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: 0 });
  await sleep(350);
};

const out = { steps: [], errors: { exceptions, consoleErrors } };
const step = (name, data) => { out.steps.push({ name, ...data }); console.log(name, JSON.stringify(data).slice(0, 400)); };

try {
  await send('Page.navigate', { url: APP });
  for (let i = 0; i < 90; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage canvas') || !!document.querySelector('.notice')`).catch(() => false);
    if (ok) break;
    await sleep(400);
  }
  await sleep(2200);
  await evaluate(`window.scrollTo(0,0)`);
  await shot('00-globo-1920');
  const labels1 = await evaluate(`(() => {
    const labels = [...document.querySelectorAll('.atlas-label')]
      .filter((el) => el.style.display !== 'none' && el.offsetParent !== null || getComputedStyle(el).opacity !== '0')
      .map((el) => { const r = el.getBoundingClientRect(); return { text: el.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height }; });
    const visible = labels.filter((l) => l.w > 0);
    let overlaps = 0;
    for (let i = 0; i < visible.length; i++) for (let j = i + 1; j < visible.length; j++) {
      const a = visible[i], b = visible[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) overlaps++;
    }
    const wins = [...document.querySelectorAll('video[data-video-destino]')].map((v) => {
      const r = v.getBoundingClientRect();
      return { id: v.dataset.videoDestino, x: r.x, y: r.y, w: r.width, h: r.height };
    });
    let labelWindowHits = 0;
    for (const l of visible) for (const w of wins) {
      if (l.x < w.x + w.w && w.x < l.x + l.w && l.y < w.y + w.h && w.y < l.y + l.h) labelWindowHits++;
    }
    return { labels: visible.length, overlaps, labelWindowHits, windows: wins,
      texts: visible.map((l) => l.text),
      scrollX: document.documentElement.scrollWidth > innerWidth + 1,
      viewport: innerWidth + 'x' + innerHeight };
  })()`);
  step('etiquetas-iniciales', labels1);

  // Pestaña Lugares + búsqueda por teclado
  await evaluate(`window.scrollTo(0,0)`);
  await clickSel('.decktab:nth-of-type(2)').catch(async () => {
    await evaluate(`[...document.querySelectorAll('.decktab')].find((b) => b.textContent.trim() === 'Lugares')?.click()`);
  });
  await sleep(500);
  await clickSel('#atlas-destsearch');
  await typeText('Sidney');
  await sleep(400);
  await shot('01-busqueda-resultados');
  const search1 = await evaluate(`(() => ({
    opts: [...document.querySelectorAll('.destsearch-opt')].map((b) => b.textContent.trim()),
    input: document.querySelector('#atlas-destsearch')?.value,
    active: document.querySelector('#atlas-destsearch')?.getAttribute('aria-activedescendant'),
    activeClass: !!document.querySelector('.destsearch-opt--active'),
  }))()`);
  step('busqueda-sidney', search1);

  // Estado vacío + limpiar (antes de elegir nada: el input conserva el texto)
  await clickSel('#atlas-destsearch');
  await typeText('zzzzinexistente');
  await sleep(400);
  const empty1 = await evaluate(`(() => ({
    empty: document.querySelector('.destsearch-empty')?.textContent?.trim() || null,
    clear: !!document.querySelector('.destsearch-clear'),
  }))()`);
  step('busqueda-vacia', empty1);
  await shot('03-busqueda-vacia');
  await clickSel('.destsearch-clear');
  await sleep(400);
  const cleared = await evaluate(`(() => ({
    value: document.querySelector('#atlas-destsearch')?.value,
    focusHere: document.activeElement?.id === 'atlas-destsearch',
  }))()`);
  step('busqueda-limpiar', cleared);

  // Ahora sí: escribir «Sidney», ir con teclado y elegir (sin abrir el vídeo)
  await typeText('Sidney');
  await sleep(300);
  await key('Enter', 'Enter');
  await sleep(1800);
  const sel1 = await evaluate(`(() => ({
    immersive: !!document.querySelector('.immersive'),
    card: document.querySelector('.selecteddest')?.textContent?.trim() || null,
    marker: document.querySelector('.atlas-destination-marker')?.className || null,
    markerVisible: (() => { const m = document.querySelector('.atlas-destination-marker'); return m ? getComputedStyle(m).opacity !== '0' && m.style.transform !== '' : false; })(),
    previews: document.querySelectorAll('video[data-video-destino]').length,
  }))()`);
  step('seleccion-sidney', sel1);
  await shot('02-seleccion-sidney');

  // Buscar por país con flechas
  await typeText('australia');
  await sleep(300);
  await key('ArrowDown', 'ArrowDown');
  await key('Enter', 'Enter');
  await sleep(1500);
  const byCountry = await evaluate(`(() => ({
    card: document.querySelector('.selecteddest-name')?.textContent?.trim() || null,
    immersive: !!document.querySelector('.immersive'),
  }))()`);
  step('busqueda-por-pais', byCountry);

  // Pestaña Mapa: interruptores
  await evaluate(`[...document.querySelectorAll('.decktab')].find((b) => b.textContent.trim() === 'Mapa')?.click()`);
  await sleep(300);
  await evaluate(`document.querySelector('.geo-toggle')?.click()`);
  await sleep(400);
  const geo1 = await evaluate(`(() => ({
    switches: [...document.querySelectorAll('[role="switch"]')].map((s) => s.getAttribute('aria-checked')),
    fixed: document.querySelector('.geo-fixed')?.textContent?.trim() || null,
    labelsStill: document.querySelectorAll('.atlas-label').length,
  }))()`);
  step('panel-mapa', geo1);
  await shot('04-panel-mapa');

  // Pestaña Tiempo
  await evaluate(`[...document.querySelectorAll('.decktab')].find((b) => b.textContent.trim() === 'Tiempo')?.click()`);
  await sleep(300);
  await evaluate(`document.querySelectorAll('.mode')[2]?.click()`);
  await sleep(3500);
  await shot('05-tiempo-atardecer');
  step('tiempo', await evaluate(`(() => ({ clock: document.querySelector('.clock')?.textContent?.trim(), on: [...document.querySelectorAll('.mode--on')].map((b) => b.textContent.trim()) }))()`));

  // Zoom con rueda sobre el canvas (densidad de etiquetas por zoom)
  await evaluate(`document.querySelector('.stage')?.scrollIntoView({ block: 'center' })`);
  await sleep(500);
  const center = await evaluate(`(() => { const c = document.querySelector('.stage canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (center) {
    for (let i = 0; i < 6; i++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: center.x, y: center.y, deltaX: 0, deltaY: -240 });
      await sleep(180);
    }
    await sleep(1600);
  }
  const zoomed = await evaluate(`(() => {
    const labels = [...document.querySelectorAll('.atlas-label')].filter((el) => el.getBoundingClientRect().width > 0);
    return { labels: labels.length, texts: labels.slice(0, 8).map((l) => l.textContent.trim()) };
  })()`);
  step('zoom-in', zoomed);
  await shot('06-zoom');

  // Abrir la inmersión desde la tarjeta sigue funcionando (regresión portal)
  await evaluate(`window.scrollTo(0,0)`);
  await evaluate(`document.querySelector('.selecteddest-btn--play')?.scrollIntoView({ block: 'center' })`);
  await sleep(400);
  const playBtn = await evaluate(`!!document.querySelector('.selecteddest-btn--play')`);
  step('tarjeta-con-video', { playBtn });
  if (playBtn) {
    await clickSel('.selecteddest-btn--play');
    await sleep(6000);
    const imm = await evaluate(`(() => {
      const v = document.querySelector('.immersive-video');
      return {
        immersive: !!document.querySelector('.immersive'),
        title: document.querySelector('.immersive-title')?.textContent?.trim() || null,
        ready: v?.readyState ?? null, paused: v?.paused ?? null,
        w: v?.videoWidth ?? 0, h: v?.videoHeight ?? 0,
      };
    })()`);
    step('inmersion-desde-tarjeta', imm);
    await shot('07-inmersion-sidney');
    await evaluate(`document.querySelector('.immersive-close')?.click()`);
    await sleep(2600);
    step('inmersion-cerrada', await evaluate(`(() => ({ immersive: !!document.querySelector('.immersive') }))()`));
  }

  // 1366x768
  await setViewport(1366, 768);
  await evaluate(`window.scrollTo(0,0)`);
  await sleep(1200);
  await shot('08-escritorio-1366');
  step('1366', await evaluate(`(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, horiz: document.documentElement.scrollWidth > innerWidth + 1 }))()`));

  // Tableta intermedia
  await setViewport(834, 1112);
  await evaluate(`window.scrollTo(0,0)`);
  await sleep(1200);
  await shot('09-tableta-834');
  step('tableta', await evaluate(`(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, horiz: document.documentElement.scrollWidth > innerWidth + 1 }))()`));

  // Móvil 390x844: pestaña Lugares (la búsqueda no debe romper el layout)
  await setViewport(390, 844, true);
  await sleep(900);
  await evaluate(`[...document.querySelectorAll('.decktab')].find((b) => b.textContent.trim() === 'Lugares')?.click()`);
  await sleep(100);
  await evaluate(`document.querySelector('.controldeck')?.scrollIntoView({ block: 'start' })`);
  await sleep(500);
  await shot('10-movil-390-lugares');
  const mobileGeo = await evaluate(`(() => {
    const deck = document.querySelector('.controldeck')?.getBoundingClientRect();
    const input = document.querySelector('#atlas-destsearch')?.getBoundingClientRect();
    return {
      sw: document.documentElement.scrollWidth, iw: innerWidth,
      horiz: document.documentElement.scrollWidth > innerWidth + 1,
      deck: deck ? { x: deck.x, w: deck.width } : null,
      input: input ? { x: input.x, w: input.width } : null,
      tabs: [...document.querySelectorAll('.decktab')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) }; }),
    };
  })()`);
  step('movil-390', mobileGeo);

  // Móvil con resultados abiertos
  await clickSel('#atlas-destsearch').catch(() => {});
  await typeText('paris');
  await sleep(400);
  await shot('11-movil-busqueda');
  step('movil-busqueda', await evaluate(`(() => ({ opts: document.querySelectorAll('.destsearch-opt').length, horiz: document.documentElement.scrollWidth > innerWidth + 1 }))()`));

  // Movimiento reducido: sin portales ni ramps; el globo no debe lanzar errores
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await setViewport(1366, 768);
  await evaluate(`window.scrollTo(0,0)`);
  await sleep(1000);
  step('reduced-motion', await evaluate(`(() => ({ reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }))()`));
  await shot('12-reduced-motion');
  await send('Emulation.setEmulatedMedia', { features: [] });

  out.ok =
    labels1.labels >= 3 && labels1.overlaps === 0 &&
    !sel1.immersive && !!sel1.card &&
    search1.opts.length >= 1 &&
    !empty1.empty === false &&
    cleared.value === '' &&
    geo1.switches.length === 3 &&
    mobileGeo.horiz === false &&
    exceptions.length === 0;
  out.labelsInitial = labels1;
  out.exceptions = exceptions;
  out.consoleErrors = consoleErrors.filter((e) => !/WebGL|swiftshader|vulkan/i.test(e));
  await writeFile(join(OUT, 'resultado-fase1.json'), JSON.stringify(out, null, 2));
  console.log('OK:', out.ok, 'excepciones:', exceptions.length, 'errores consola (filtrados):', out.consoleErrors.length);
} catch (error) {
  out.error = String(error);
  out.exceptions = exceptions;
  out.consoleErrors = consoleErrors;
  await writeFile(join(OUT, 'resultado-fase1.json'), JSON.stringify(out, null, 2)).catch(() => {});
  console.error('FALLO:', error);
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch { /* noop */ }
  chrome.kill();
  await sleep(500);
  await rm(PROFILE, { recursive: true, force: true }).catch(() => undefined);
}
