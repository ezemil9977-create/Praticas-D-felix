/**
 * Prueba real en Chrome (headless con SwiftShader) de la Fase 2:
 * MUNDO (sin marcadores/ventanas) → doble clic por territorio → PAÍS
 * (solo destinos de ese país) → selección sin vídeo → regreso a MUNDO,
 * navegación repetida, 1920/1366/tableta/móvil y movimiento reducido.
 * El doble clic se despacha como pointerdown/up reales sobre el canvas
 * (mismos handlers del motor) con intervalo <450 ms: en headless lento el
 * doble clic por ratón CDP superaba esa ventana. El punto se toma de una
 * etiqueta visible con desplazamiento, y el motor lo confirma con
 * pointInCountry sobre la geometría real.
 * No sustituye una GPU ni un teléfono: mide el peor caso por software.
 *
 * Uso: APP_URL=http://127.0.0.1:53674/seccion3 node evidencia-fase-2-navegacion/prueba-fase2.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:53674/seccion3';
const PORT = process.env.CDP_PORT || '9399';
const OUT = 'evidencia-fase-2-navegacion';
const SHOTS = join(OUT, 'capturas');
const PROFILE = join(tmpdir(), `atlas-f2-${Date.now()}`);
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
  await evaluate(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center', inline: 'center' })`);
  await sleep(400);
  const rect = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  })()`);
  if (!rect || rect.w < 2) throw new Error(`sin rect: ${sel}`);
  if (!rect.inside) throw new Error(`fuera del viewport: ${sel}`);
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
const jsClick = (sel) => evaluate(`document.querySelector(${JSON.stringify(sel)})?.click()`);
const gotoLugares = async () => {
  await evaluate(`[...document.querySelectorAll('.decktab')].find((b) => b.textContent.trim() === 'Lugares')?.click()`);
  await sleep(450);
};
/** Busca y elige con Enter; captura las opciones vistas. */
const searchAndEnter = async (text) => {
  await gotoLugares();
  await evaluate(`(() => {
    const i = document.querySelector('#atlas-destsearch');
    if (!i) return;
    i.focus();
    i.value = '';
    i.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await sleep(250);
  await typeText(text);
  await sleep(350);
  const opts = await evaluate(`[...document.querySelectorAll('.destsearch-opt')].map((b) => b.textContent.replace(/\\s+/g, ' ').trim())`);
  const focused = await evaluate(`document.activeElement?.id || null`);
  await key('Enter', 'Enter');
  await sleep(2800);
  return { opts, focused };
};
/** Doble clic pointer real sobre el canvas (handlers del motor), <450 ms. */
const dblPointer = async (x, y) => evaluate(`(() => {
  const c = document.querySelector('.stage canvas');
  if (!c) return 'sin-canvas';
  const fire = () => {
    c.dispatchEvent(new PointerEvent('pointerdown', { clientX: ${Math.round(x)}, clientY: ${Math.round(y)}, bubbles: true, pointerId: 1 }));
    c.dispatchEvent(new PointerEvent('pointerup', { clientX: ${Math.round(x)}, clientY: ${Math.round(y)}, bubbles: true, pointerId: 1 }));
  };
  fire();
  setTimeout(fire, 120);
  return 'ok';
})()`);
/** Diagnóstico del componente vía ng.getComponent si está disponible. */
const compDiag = (expr) => evaluate(`(() => {
  try {
    const host = document.querySelector('app-atlas-globe');
    const comp = window.ng?.getComponent ? window.ng.getComponent(host) : null;
    if (!comp) return { error: 'ng.getComponent no disponible' };
    return (${expr});
  } catch (e) { return { error: String(e) }; }
})()`).catch((e) => ({ error: String(e) }));

const DOM_NAV = `(() => {
  const list = document.querySelector('.navdest-list');
  const items = list ? [...list.querySelectorAll('.navdest-item')].map((li) => ({
    text: li.querySelector('.navdest-pick')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    on: li.classList.contains('navdest-item--on'),
    hasPlay: !!li.querySelector('.navdest-play'),
  })) : [];
  const wins = [...document.querySelectorAll('video[data-video-destino]')].map((v) => {
    const r = v.getBoundingClientRect();
    return { id: v.dataset.videoDestino, w: Math.round(r.width), h: Math.round(r.height) };
  }).filter((w) => w.w > 4);
  const marker = document.querySelector('.atlas-destination-marker');
  const labels = [...document.querySelectorAll('.atlas-label')].filter((el) => el.getBoundingClientRect().width > 0)
    .map((el) => { const r = el.getBoundingClientRect(); return { text: el.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height }; });
  return {
    breadcrumb: document.querySelector('.navcrumb-here')?.textContent?.replace(/\\s+/g, ' ').trim() || null,
    hint: document.querySelector('.navcrumb-hint')?.textContent?.trim() || null,
    title: document.querySelector('.navdest-title')?.textContent?.trim() || null,
    items, windows: wins,
    marker: marker ? (() => { const r = marker.getBoundingClientRect(); const cs = getComputedStyle(marker); return { exists: true, w: Math.round(r.width), h: Math.round(r.height), display: cs.display, visibility: cs.visibility, opacity: cs.opacity }; })() : null,
    card: document.querySelector('.selecteddest-name')?.textContent?.trim() || null,
    immersive: !!document.querySelector('.immersive'),
    labels: labels.length, labelTexts: labels.map((l) => l.text),
  };
})()`;

const out = { steps: [], errors: { exceptions, consoleErrors } };
const step = (name, data) => { out.steps.push({ name, ...data }); console.log(name, JSON.stringify(data).slice(0, 600)); };
const markerHidden = (m) => !m || m.display === 'none' || m.visibility === 'hidden' || m.opacity === '0' || m.w === 0;

async function waitGlobe() {
  for (let i = 0; i < 90; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage canvas') || !!document.querySelector('.notice')`).catch(() => false);
    if (ok) break;
    await sleep(400);
  }
  await sleep(2600);
}

try {
  await send('Page.navigate', { url: APP });
  await waitGlobe();
  await evaluate(`window.scrollTo(0,0)`);
  await shot('00-mundo-1920');
  const world = await evaluate(DOM_NAV);
  step('1-mundo-sin-marcadores', { breadcrumb: world.breadcrumb, hint: world.hint, windows: world.windows, marker: world.marker, labels: world.labels });

  // Búsqueda → PAÍS (Brasil) y selección sin vídeo
  const rio = await searchAndEnter('Rio de Janeiro');
  const inBrasil = await evaluate(DOM_NAV);
  step('2-busqueda-brasil', { opts: rio.opts, focused: rio.focused, breadcrumb: inBrasil.breadcrumb, title: inBrasil.title, items: inBrasil.items, windows: inBrasil.windows, card: inBrasil.card });
  await shot('01-pais-via-busqueda');
  if (inBrasil.items.length > 0) {
    await clickSel('.navdest-pick');
    await sleep(1800);
  }
  const selBrasil = await evaluate(DOM_NAV);
  step('3-seleccion-sin-video', { card: selBrasil.card, immersive: selBrasil.immersive, marker: selBrasil.marker, on: selBrasil.items.filter((i) => i.on).map((i) => i.text) });
  await shot('02-destino-seleccionado');

  // Regreso PAÍS → MUNDO (sin ventanas ni marcador visible)
  await jsClick('.navdest-back');
  await sleep(2400);
  const backWorld = await evaluate(DOM_NAV);
  step('4-regreso-mundo', { breadcrumb: backWorld.breadcrumb, hint: backWorld.hint, windows: backWorld.windows, marker: backWorld.marker, markerHidden: markerHidden(backWorld.marker) });
  await shot('03-regreso-mundo');

  // Doble clic sobre territorio: puntos derivados de etiquetas visibles
  await evaluate(`document.querySelector('.stage')?.scrollIntoView({ block: 'center' })`);
  await sleep(700);
  const labelPts = await evaluate(`(() => {
    const c = document.querySelector('.stage canvas'); const cr = c.getBoundingClientRect();
    return [...document.querySelectorAll('.atlas-label')]
      .filter((el) => el.getBoundingClientRect().width > 0)
      .map((el) => { const r = el.getBoundingClientRect(); return { text: el.textContent.trim(), cx: r.x + r.width / 2, cy: r.y + r.height / 2, inside: r.x >= cr.left && r.y >= cr.top && r.x + r.width <= cr.right && r.y + r.height <= cr.bottom }; })
      .filter((l) => l.inside);
  })()`);
  step('labels-visibles', { n: labelPts.length, texts: labelPts.map((l) => l.text) });
  let dbl = null;
  const tries = [];
  for (const l of labelPts) {
    for (const [dx, dy] of [[0, 0], [28, 14], [-28, 14], [0, -24]]) {
      await dblPointer(l.cx + dx, l.cy + dy);
      await sleep(2600);
      const nav = await evaluate(DOM_NAV);
      const pick = await compDiag(`comp.auditDiagnostics ? comp.auditDiagnostics().pick : null`);
      tries.push({ label: l.text, dx, dy, breadcrumb: nav.breadcrumb, pick });
      if (nav.breadcrumb) { dbl = { label: l.text, dx, dy, nav, pick }; break; }
      // navAnimating puede seguir si la animación va lenta: espera extra si hubo pick
      if (pick && pick.found) { await sleep(2000); const nav2 = await evaluate(DOM_NAV); if (nav2.breadcrumb) { dbl = { label: l.text, dx, dy, nav: nav2, pick }; break; } }
    }
    if (dbl) break;
  }
  step('5-doble-clic-territorio', { entered: !!dbl, label: dbl?.label, dx: dbl?.dx, dy: dbl?.dy, breadcrumb: dbl?.nav?.breadcrumb || null, title: dbl?.nav?.title || null, items: dbl?.nav?.items?.map((i) => i.text) || [], pick: dbl?.pick || null, tries: tries.slice(0, 6) });
  await shot('04-pais-doble-clic');
  const dblDiag = await compDiag(`comp.navShellDiagnostics ? comp.navShellDiagnostics() : null`);
  const dblNavDiag = await compDiag(`comp.auditDiagnostics ? comp.auditDiagnostics().nav : null`);
  step('5b-diag-nivel', { shell: dblDiag, engine: dblNavDiag });

  // Regreso y navegación repetida: Australia y luego Francia
  if (dbl) { await jsClick('.navdest-back'); await sleep(2400); }
  const aus = await searchAndEnter('Sidney');
  const inAus = await evaluate(DOM_NAV);
  step('6-repetida-australia', { opts: aus.opts, breadcrumb: inAus.breadcrumb, title: inAus.title, items: inAus.items.map((i) => i.text), windows: inAus.windows, card: inAus.card, immersive: inAus.immersive });
  await shot('05-repetida-australia');
  await jsClick('.navdest-back');
  await sleep(2400);
  const fra = await searchAndEnter('Paris');
  const inFra = await evaluate(DOM_NAV);
  step('7-repetida-francia', { opts: fra.opts, breadcrumb: inFra.breadcrumb, title: inFra.title, items: inFra.items.map((i) => i.text), windows: inFra.windows, card: inFra.card });
  await shot('06-repetida-francia');

  // 1366x768 dentro de Francia
  await setViewport(1366, 768);
  await evaluate(`window.scrollTo(0,0)`);
  await sleep(1400);
  await shot('07-escritorio-1366-pais');
  step('8-1366', await evaluate(`(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, horiz: document.documentElement.scrollWidth > innerWidth + 1 }))()`));

  // Tableta 834
  await setViewport(834, 1112);
  await evaluate(`window.scrollTo(0,0)`);
  await sleep(1400);
  await shot('08-tableta-834-pais');
  step('9-tableta', await evaluate(`(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, horiz: document.documentElement.scrollWidth > innerWidth + 1 }))()`));

  // Móvil: lista del país y regreso a mundo
  await setViewport(390, 844, true);
  await sleep(1000);
  await evaluate(`document.querySelector('.navdest')?.scrollIntoView({ block: 'start' })`);
  await sleep(600);
  await shot('09-movil-390-pais');
  const mobileGeo = await evaluate(`(() => ({
    sw: document.documentElement.scrollWidth, iw: innerWidth,
    horiz: document.documentElement.scrollWidth > innerWidth + 1,
    back: (() => { const b = document.querySelector('.navdest-back'); if (!b) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })(),
    pickHeights: [...document.querySelectorAll('.navdest-pick')].map((b) => Math.round(b.getBoundingClientRect().height)),
  }))()`);
  step('10-movil-pais', mobileGeo);
  await jsClick('.navdest-back');
  await sleep(2200);
  await evaluate(`window.scrollTo(0,0)`);
  await shot('10-movil-390-mundo');
  const mobileWorld = await evaluate(DOM_NAV);
  step('11-movil-mundo', { breadcrumb: mobileWorld.breadcrumb, windows: mobileWorld.windows, marker: mobileWorld.marker, markerHidden: markerHidden(mobileWorld.marker) });

  // Movimiento reducido: recargar con la preferencia activa antes de montar
  await setViewport(1366, 768);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: APP });
  await waitGlobe();
  const rmWorld = await evaluate(DOM_NAV);
  step('12-reducido-mundo', { breadcrumb: rmWorld.breadcrumb, windows: rmWorld.windows, reduce: await evaluate(`matchMedia('(prefers-reduced-motion: reduce)').matches`) });
  const parisRm = await searchAndEnter('Paris');
  const inParisRm = await evaluate(DOM_NAV);
  step('13-reducido-pais', { opts: parisRm.opts, breadcrumb: inParisRm.breadcrumb, title: inParisRm.title, items: inParisRm.items.map((i) => i.text), card: inParisRm.card, immersive: inParisRm.immersive });
  await shot('11-reduced-motion-pais');
  await jsClick('.navdest-back');
  await sleep(2000);
  const rmBack = await evaluate(DOM_NAV);
  step('14-reducido-regreso', { breadcrumb: rmBack.breadcrumb, windows: rmBack.windows });
  await send('Emulation.setEmulatedMedia', { features: [] });

  out.world = { windows: world.windows, marker: world.marker, hint: world.hint, labels: world.labels };
  out.inBrasil = { breadcrumb: inBrasil.breadcrumb, title: inBrasil.title, items: inBrasil.items.map((i) => i.text) };
  out.selBrasil = { card: selBrasil.card, immersive: selBrasil.immersive };
  out.backWorld = { windows: backWorld.windows, markerHidden: markerHidden(backWorld.marker) };
  out.dbl = dbl ? { label: dbl.label, dx: dbl.dx, dy: dbl.dy, breadcrumb: dbl.nav.breadcrumb, title: dbl.nav.title, items: dbl.nav.items.map((i) => i.text), pick: dbl.pick } : null;
  out.dblDiag = { shell: dblDiag, engine: dblNavDiag };
  out.inAus = { breadcrumb: inAus.breadcrumb, title: inAus.title, items: inAus.items.map((i) => i.text), windows: inAus.windows };
  out.inFra = { breadcrumb: inFra.breadcrumb, title: inFra.title, items: inFra.items.map((i) => i.text), windows: inFra.windows };
  out.mobileGeo = mobileGeo;
  out.mobileWorld = { breadcrumb: mobileWorld.breadcrumb, windows: mobileWorld.windows, markerHidden: markerHidden(mobileWorld.marker) };
  out.reduced = { world: rmWorld.breadcrumb, paris: inParisRm.breadcrumb, back: rmBack.breadcrumb };
  out.exceptions = exceptions;
  out.consoleErrors = consoleErrors.filter((e) => !/WebGL|swiftshader|vulkan/i.test(e));
  out.ok =
    world.windows.length === 0 && markerHidden(world.marker) && !!world.hint &&
    !!inBrasil.breadcrumb && inBrasil.items.length > 0 &&
    !!selBrasil.card && !selBrasil.immersive &&
    backWorld.windows.length === 0 && markerHidden(backWorld.marker) &&
    !!dbl &&
    inAus.items.length === 3 && inFra.items.length === 1 &&
    mobileWorld.windows.length === 0 &&
    !!inParisRm.breadcrumb &&
    exceptions.length === 0;
  await writeFile(join(OUT, 'resultado-fase2.json'), JSON.stringify(out, null, 2));
  console.log('OK:', out.ok, 'excepciones:', exceptions.length, 'errores consola (filtrados):', out.consoleErrors.length);
} catch (error) {
  out.error = String(error);
  out.exceptions = exceptions;
  out.consoleErrors = consoleErrors;
  await writeFile(join(OUT, 'resultado-fase2.json'), JSON.stringify(out, null, 2)).catch(() => {});
  console.error('FALLO:', error);
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch { /* noop */ }
  chrome.kill();
  await sleep(500);
  await rm(PROFILE, { recursive: true, force: true }).catch(() => undefined);
}
