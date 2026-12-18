/**
 * Verificación final de Atlas de Luz (Chrome headless real, ANGLE/D3D11).
 *
 * Secciones:
 *  1. Encuadre y composición en 6 resoluciones (incluye tablet vertical).
 *  2. Hoja inferior de tablet vertical: estado inicial, apertura, cambio de
 *     pestaña, cierre con X y con Escape, y solape con el disco del planeta.
 *  3. Teclado: orden de foco, foco visible y activación con Enter.
 *  4. prefers-reduced-motion: emulación y comprobación de transiciones.
 *  5. Pérdida de contexto WebGL: alternativa 2D con los 50 destinos.
 *  6. Recorrido Mundo → País → Destino → Portal → Vídeo → ESC → Mundo.
 *
 * Uso: node verificacion-final.mjs  (ng serve en APP_URL)
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:4311/seccion3';
const PORT = Number(process.env.CDP_PORT || 9871);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--use-angle=d3d11',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--js-flags=--expose-gc',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${join(tmpdir(), 'atlas-final-' + Date.now())}`,
    '--window-size=1920,1080',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

async function target() {
  for (let i = 0; i < 200; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = list.find((t) => t.type === 'page');
      if (p) return p;
    } catch {
      /* aún no escucha */
    }
    await sleep(250);
  }
  throw new Error('CDP no disponible');
}

const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});
let seq = 0;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  }
  if (m.method === 'Runtime.exceptionThrown')
    consoleErrors.push(String(m.params.exceptionDetails?.text || 'exception').slice(0, 200));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
    consoleErrors.push(
      m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 200)
    );
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', {
    expression: expr,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval');
  return r.result?.value;
};
await send('Page.enable');
await send('Runtime.enable');

const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, 'capturas', name), Buffer.from(r.data, 'base64'));
  return `capturas/${name}`;
};
const esperarListo = async () => {
  for (let i = 0; i < 160; i++) {
    if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) return true;
    await sleep(250);
  }
  return false;
};

const medir = () =>
  evaluate(`(() => {
  if (typeof window.gc === 'function') window.gc();
  const host = document.querySelector('app-atlas-globe');
  const c = host && window.ng && window.ng.getComponent(host);
  const e = c && c.bridge && c.bridge.engine;
  const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x:+r.x.toFixed(1), y:+r.y.toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1), top:+r.top.toFixed(1), bottom:+r.bottom.toFixed(1), right:+r.right.toFixed(1) }; };
  const base = {
    tier: e ? e.tier : null,
    quality: e && e.quality ? e.quality.id : null,
    pr: e ? e.renderer.getPixelRatio() : null,
    dpr: window.devicePixelRatio,
    etiquetas: document.querySelectorAll('.atlas-label').length,
    deck: box('.controldeck'),
    rail: box('.atlas-rail'),
    navcrumb: box('.navcrumb'),
    fallback: !!document.querySelector('.fallback2d'),
    vw: innerWidth, vh: innerHeight,
    scroll: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight },
  };
  if (!e || !e.camera) return { ...base, motor: false };
  const canvas = e.renderer.domElement;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const rect = canvas.getBoundingClientRect();
  const d = e.camera.position.length();
  const R = (h / 2) * Math.tan(Math.asin(1 / d)) / Math.tan((e.camera.fov * Math.PI) / 360);
  let objetos = 0;
  e.sceneRoot.scene.traverse(() => objetos++);
  const centro = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  return {
    ...base,
    motor: true,
    navLevel: e.navLevel,
    canvasCss: { w, h },
    buffer: { w: canvas.width, h: canvas.height },
    cameraDistance: +d.toFixed(4),
    radioPx: +R.toFixed(2),
    centro,
    disco: { left: +(centro.x - R).toFixed(1), right: +(centro.x + R).toFixed(1), top: +(centro.y - R).toFixed(1), bottom: +(centro.y + R).toFixed(1) },
    desbordePx: +(R - Math.min(w, h) / 2).toFixed(2),
    diametroPctCorto: +((2 * R * 100) / Math.min(w, h)).toFixed(1),
    geo: e.renderer.info.memory.geometries,
    tex: e.renderer.info.memory.textures,
    programas: e.renderer.info.programs ? e.renderer.info.programs.length : null,
    objetosEscena: objetos,
    canvasCount: document.querySelectorAll('canvas.atlas-canvas').length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
  };
})()`);

const out = {
  fecha: new Date().toISOString(),
  app: APP,
  encuadre: [],
  tablet: {},
  teclado: {},
  reducedMotion: {},
  fallback2d: {},
  navegacion: {},
  erroresConsola: consoleErrors,
};
await mkdir(join(OUT, 'capturas'), { recursive: true });
await mkdir(join(OUT, 'datos'), { recursive: true });
await send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 8 });

// ─── 1. Encuadre en seis resoluciones ───────────────────────────────────────
const RES = [
  { w: 1920, h: 1080, mobile: false },
  { w: 1366, h: 768, mobile: false },
  { w: 1024, h: 768, mobile: false },
  { w: 900, h: 1200, mobile: false },
  { w: 834, h: 1112, mobile: false },
  { w: 390, h: 844, mobile: true },
];
for (const r of RES) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: r.w,
    height: r.h,
    deviceScaleFactor: 1,
    mobile: r.mobile,
  });
  await send('Page.navigate', { url: `${APP}?v=${r.w}x${r.h}-${Date.now()}` });
  const listo = await esperarListo();
  await sleep(3500);
  const m = await medir();
  const cap = await shot(`final-${r.w}x${r.h}.png`);
  out.encuadre.push({ resolucion: `${r.w}x${r.h}`, listo, captura: cap, ...m });
  console.log(
    `ENC ${r.w}x${r.h} tier=${m.tier} d=${m.cameraDistance} R=${m.radioPx} desborde=${m.desbordePx} ` +
      `diam=${m.diametroPctCorto}% etiquetas=${m.etiquetas} deck=${m.deck ? 'sí' : 'no'} fallback=${m.fallback}`
  );
}

// ─── 2. Tablet vertical: hoja inferior ─────────────────────────────────────
await send('Emulation.setDeviceMetricsOverride', {
  width: 900,
  height: 1200,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url: `${APP}?tablet=${Date.now()}` });
await esperarListo();
await sleep(2500);
out.tablet.inicial = await medir();
await shot('tablet-vertical-inicial.png');
// Abrir con la pestaña Tiempo (tercera tecla del rail es Mapa; la primera Tiempo).
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[0].click()`);
await sleep(700);
out.tablet.abierto = await medir();
out.tablet.abiertoCaptura = await shot('tablet-vertical-hoja-abierta.png');
out.tablet.solapeDisco = await evaluate(`(() => {
  // Área del disco tapada por la hoja, por muestreo (1440 puntos).
  const host0 = document.querySelector('app-atlas-globe');
  const c0 = window.ng.getComponent(host0); const e0 = c0.bridge.engine;
  const d = document.querySelector('.controldeck');
  const r = d.getBoundingClientRect(); const cv = e0.renderer.domElement.getBoundingClientRect();
  const R = (cv.height / 2) * Math.tan(Math.asin(1 / e0.camera.position.length())) / Math.tan((e0.camera.fov * Math.PI) / 360);
  const cx = cv.left + cv.width / 2, cy = cv.top + cv.height / 2;
  let dentro = 0, tapados = 0;
  const N = 40;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = cx - R + (2 * R * (i + 0.5)) / N;
      const y = cy - R + (2 * R * (j + 0.5)) / N;
      if ((x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
      dentro++;
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) tapados++;
    }
  }
  return { areaDiscoMuestras: dentro, areaTapadaMuestras: tapados, fraccionTapada: +(tapados / Math.max(1, dentro)).toFixed(3) };
})()`);
// Cambio de pestaña a Mapa dentro de la hoja.
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[2].click()`);
await sleep(600);
out.tablet.pestanaMapa = await evaluate(
  `document.querySelector('.deck-title')?.textContent.trim() ?? null`
);
out.tablet.trasCambioPestana = await medir();
// Cierre con la X.
await evaluate(`document.querySelector('.deck-close')?.click()`);
await sleep(600);
out.tablet.cerrado = await medir();
out.tablet.cerradoCaptura = await shot('tablet-vertical-hoja-cerrada.png');
// Cierre con Escape tras reabrir.
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[1].click()`);
await sleep(500);
const reabierto = !!(await evaluate(`document.querySelector('.controldeck')`));
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(400);
out.tablet.escape = {
  reabierto,
  panelTrasEscape: !!(await evaluate(`document.querySelector('.controldeck')`)),
};
// Arrastre: reabrir la hoja y bajarla 240 px desde la cabecera.
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[0].click()`);
await sleep(600);
const asa = await evaluate(`(() => {
  const r = document.querySelector('.deckhead').getBoundingClientRect();
  return { x: Math.round(r.left + Math.min(r.width / 2, 120)), y: Math.round(r.top + r.height / 2), h: Math.round(document.querySelector('.controldeck').getBoundingClientRect().height) };
})()`);
const arrastrar = async (desdeY, hastaY) => {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: asa.x, y: desdeY, button: 'left', clickCount: 1, buttons: 1 });
  for (let i = 1; i <= 8; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: asa.x, y: Math.round(desdeY + ((hastaY - desdeY) * i) / 8), button: 'left', buttons: 1 });
    await sleep(25);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: asa.x, y: hastaY, button: 'left', clickCount: 1, buttons: 0 });
};
// 1) Arrastre corto (40 px): la hoja sigue abierta.
await arrastrar(asa.y, asa.y + 40);
await sleep(350);
const trasCorto = !!(await evaluate(`document.querySelector('.controldeck')`));
// 2) Arrastre largo (240 px): la hoja se pliega.
await arrastrar(asa.y, asa.y + 240);
await sleep(450);
out.tablet.arrastre = {
  asa,
  trasArrastreCortoAbierta: trasCorto,
  trasArrastreLargoAbierta: !!(await evaluate(`document.querySelector('.controldeck')`)),
};
console.log(
  `TABLET inicial deck=${out.tablet.inicial.deck ? 'sí' : 'no'} abierto=${out.tablet.abierto.deck ? 'sí' : 'no'} ` +
    `solapeDiscoPx2=${out.tablet.solapeDisco} pestana=${out.tablet.pestanaMapa} escapeCierra=${!out.tablet.escape.panelTrasEscape}`
);

// ─── 2b. Móvil: cuatro pestañas ───────────────────────────────────────────
await send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await send('Page.navigate', { url: `${APP}?movil=${Date.now()}` });
await esperarListo();
await sleep(2500);
const visibles = `[...document.querySelectorAll('.atlas-rail .rail-btn')].filter((b) => b.offsetParent !== null)`;
out.movil = {};
out.movil.pestanas = await evaluate(
  `${visibles}.map((b) => (b.getAttribute('aria-label') || '').trim())`
);
await evaluate(`document.querySelector('.decktab--capas').click()`);
await sleep(700);
out.movil.capasAbiertas = await evaluate(
  `document.querySelectorAll('.geo-switch').length`
);
out.movil.tituloCapas = await evaluate(
  `document.querySelector('.deck-title')?.textContent.trim() ?? null`
);
// Activar nubes desde el panel: el estado debe cambiar y quedar anunciado.
const nubesAntes = await evaluate(
  `window.ng.getComponent(document.querySelector('app-atlas-globe')).geo().clouds`
);
await evaluate(`document.querySelectorAll('.geo-switch')[0].click()`);
await sleep(500);
out.movil.nubes = {
  antes: nubesAntes,
  despues: await evaluate(
    `window.ng.getComponent(document.querySelector('app-atlas-globe')).geo().clouds`
  ),
  ariaChecked: await evaluate(
    `document.querySelectorAll('.geo-switch')[0].getAttribute('aria-checked')`
  ),
};
out.movil.capturaCapas = await shot('movil-capas.png');
// Cerrar con Escape y comprobar la hoja.
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(500);
out.movil.panelTrasEscape = !!(await evaluate(`document.querySelector('.controldeck')`));
console.log(
  `MOVIL pestanas=${JSON.stringify(out.movil.pestanas)} capas=${out.movil.capasAbiertas} nubes=${out.movil.nubes.antes}->${out.movil.nubes.despues} escapeCierra=${!out.movil.panelTrasEscape}`
);

// ─── 3. Teclado ────────────────────────────────────────────────────────────
await send('Page.navigate', { url: `${APP}?teclado=${Date.now()}` });
await esperarListo();
await sleep(2500);
const tabOrder = [];
const outlineOk = [];
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
for (let i = 0; i < 14; i++) {
  const f = await evaluate(`(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return null;
    const s = getComputedStyle(a);
    return {
      tag: a.tagName.toLowerCase(),
      cls: (a.className || '').toString().slice(0, 44),
      label: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 34),
      focusVisible: a.matches(':focus-visible'),
      outline: s.outlineWidth + ' ' + s.outlineStyle,
      inViewport: (() => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1; })(),
    };
  })()`);
  if (f) {
    tabOrder.push(f);
    outlineOk.push(f.focusVisible ? f.outline.includes('px') && !f.outline.startsWith('0px') : null);
  }
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
}
// Shift+Tab retrocede.
await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
out.teclado.orden = tabOrder;
out.teclado.retroceso = await evaluate(
  `(document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName || '')`
);
// Enter abre el panel del rail enfocado (activación nativa del botón).
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[0].focus()`);
await send('Input.dispatchKeyEvent', {
  type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r',
});
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await sleep(500);
out.teclado.enterAbrePanel = !!(await evaluate(`document.querySelector('.controldeck')`));
out.teclado.focoVisible = outlineOk;
out.teclado.captura = await shot('teclado-foco.png');
console.log(`TECLADO pasos=${tabOrder.length} enterAbre=${out.teclado.enterAbrePanel} retroceso=${out.teclado.retroceso}`);

// ─── 4. prefers-reduced-motion ────────────────────────────────────────────
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});
await send('Page.navigate', { url: `${APP}?reduced=${Date.now()}` });
await esperarListo();
await sleep(3000);
out.reducedMotion = await evaluate(`(() => {
  const host = document.querySelector('app-atlas-globe');
  const c = window.ng.getComponent(host);
  const e = c.bridge.engine;
  const trans = (sel) => { const el = document.querySelector(sel); if (!el) return null; const s = getComputedStyle(el); return { prop: s.transitionProperty, dur: s.transitionDuration, anim: s.animationName }; };
  return {
    mediaMatches: matchMedia('(prefers-reduced-motion: reduce)').matches,
    componenteReduced: c.motion.reduced(),
    dampingCamara: e.controls ? !!e.controls.enableDamping : null,
    railBtn: trans('.rail-btn'),
    modo: trans('.mode'),
    navcrumbBtn: trans('.navcrumb-btn'),
  };
})()`);
// Con movimiento reducido, entrar al país no puede animar la cámara.
out.reducedMotion.navAnimTrasPais = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  c.bridge.enterCountry('Australia');
  return c.bridge.engine.navAnimDurationMs;
})()`);
await sleep(900);
// El portal animado no debe montarse con movimiento reducido.
await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); const d = c.navdestPais ? null : null; const btn = document.querySelector('.selecteddest-btn--play') || document.querySelector('.navdest-play'); return !!btn; })()`);
out.reducedMotion.portal = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const d = c.destinosDelPais()[0];
  if (d) c.openImmersive(d.id, true);
  return { destino: d ? d.nombre : null };
})()`);
await sleep(1200);
out.reducedMotion.portalRig = await evaluate(`(() => {
  const root = document.querySelector('.portal');
  return {
    existe: !!root,
    display: root ? getComputedStyle(root).display : null,
    visible: root ? root.offsetParent !== null && getComputedStyle(root).display !== 'none' : false,
  };
})()`);
out.reducedMotion.portalFase = await evaluate(`window.ng.getComponent(document.querySelector('app-atlas-globe')).immersivePhase()`);
await sleep(2500);
out.reducedMotion.videoEstado = await evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); return { fase: c.immersivePhase(), estado: c.immersiveState() }; })()`);
out.reducedMotion.capturaVideo = await shot('reduced-motion-video.png');
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(1500);
out.reducedMotion.captura = await shot('reduced-motion.png');
await send('Emulation.setEmulatedMedia', { features: [] });
console.log(
  `REDUCED media=${out.reducedMotion.mediaMatches} damping=${out.reducedMotion.dampingCamara} ` +
    `navAnimPais=${out.reducedMotion.navAnimTrasPais}ms portalVisible=${out.reducedMotion.portalRig.visible} video=${out.reducedMotion.videoEstado.fase}/${out.reducedMotion.videoEstado.estado}`
);

// ─── 5. Pérdida de contexto WebGL → alternativa 2D ─────────────────────────
await send('Page.navigate', { url: `${APP}?contexto=${Date.now()}` });
await esperarListo();
await sleep(2500);
out.fallback2d.antes = await medir();
await evaluate(`(() => {
  const cv = document.querySelector('canvas.atlas-canvas');
  const gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl'));
  const ext = gl && gl.getExtension('WEBGL_lose_context');
  if (ext) { window.__atlasLose = ext; ext.loseContext(); return true; }
  return false;
})()`);
await sleep(2500);
out.fallback2d.perdida = await medir();
out.fallback2d.destinosEnLista = await evaluate(
  `document.querySelectorAll('.fallback2d-pick').length`
);
out.fallback2d.regiones = await evaluate(`document.querySelectorAll('.fallback2d-region').length`);
out.fallback2d.conVideo = await evaluate(
  `document.querySelectorAll('.fallback2d-play').length`
);
out.fallback2d.aviso = await evaluate(
  `document.querySelector('.notice')?.textContent.trim() ?? null`
);
out.fallback2d.captura = await shot('fallback-2d.png');
out.fallback2d.etiquetasVisibles = await evaluate(`(() => {
  const l = document.querySelector('.atlas-label');
  if (!l) return null;
  const s = getComputedStyle(l);
  const st = document.querySelector('.stage');
  return { labelVisibility: s.visibility, stageVisibility: st ? getComputedStyle(st).visibility : null };
})()`);
// Recuperación: al volver el contexto, la lista debe retirarse sola.
out.fallback2d.recuperado = await evaluate(`(() => {
  const ext = window.__atlasLose;
  if (!ext) return false;
  ext.restoreContext();
  return true;
})()`);
await sleep(4000);
out.fallback2d.trasRecuperar = await medir();
out.fallback2d.capturaRecuperado = await shot('fallback-recuperado.png');
console.log(
  `FALLBACK visible=${out.fallback2d.perdida.fallback} destinos=${out.fallback2d.destinosEnLista} regiones=${out.fallback2d.regiones} conVideo=${out.fallback2d.conVideo}`
);

// ─── 6. Navegación: Mundo → País → Destino → Portal → Vídeo → ESC ──────────
await send('Page.navigate', { url: `${APP}?nav=${Date.now()}` });
await esperarListo();
await sleep(3000);
out.navegacion.mundo = await medir();
await shot('nav-1-mundo.png');
// Entrar al país desde la búsqueda (ruta real de usuario).
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[1].click()`);
await sleep(500);
await evaluate(`document.querySelector('#atlas-destsearch').focus()`);
await send('Input.insertText', { text: 'Sídney' });
await sleep(700);
await evaluate(`document.querySelector('.destsearch-opt')?.click()`);
await sleep(2600);
out.navegacion.trasBusqueda = await medir();
out.navegacion.migas = await evaluate(
  `document.querySelector('.navcrumb')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`
);
await shot('nav-2-pais.png');
// Abrir el portal y el vídeo inmersivo.
await evaluate(`document.querySelector('.selecteddest-btn--play')?.click()`);
await sleep(1200);
out.navegacion.portal = await evaluate(`(() => ({
  fase: window.ng.getComponent(document.querySelector('app-atlas-globe')).immersivePhase(),
  rig: !!document.querySelector('.portal-rig'),
  nucleo: !!document.querySelector('.portal-core'),
  apertura: !!document.querySelector('.portal-aperture'),
  sello: !!document.querySelector('.portal-seal'),
  rayos: !!document.querySelector('.portal-rays'),
  nodos: document.querySelectorAll('.portal-nodes > *').length,
  particulas: document.querySelectorAll('.portal-particle').length,
}))()`);
out.navegacion.portalCaptura = await shot('nav-3-portal.png');
await sleep(4000);
out.navegacion.inmersivo = await evaluate(`(() => {
  const c = window.ng.getComponent(document.querySelector('app-atlas-globe'));
  const v = document.querySelector('.immersive-video');
  return {
    fase: c.immersivePhase(), estado: c.immersiveState(), titulo: c.immersiveTitle(),
    video: !!v, src: v ? (v.currentSrc || v.src || '').split('/').slice(-2).join('/') : null,
    lista: v ? v.readyState : null,
    decoders: c.bridge.videoDiagnostics(),
    videosDom: document.querySelectorAll('video').length,
  };
})()`);
out.navegacion.inmersivoCaptura = await shot('nav-4-inmersivo.png');
// Cerrar el reproductor con Escape.
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(1800);
out.navegacion.trasPrimerEsc = await medir();
const panelAbierto = await evaluate(`!!document.querySelector('.immersive--open')`);
// Segundo Escape: país → mundo.
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(2200);
out.navegacion.trasSegundoEsc = await medir();
out.navegacion.panelTrasPrimerEsc = panelAbierto;
out.navegacion.migasFinal = await evaluate(
  `document.querySelector('.navcrumb')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`
);
out.navegacion.capturaFinal = await shot('nav-5-regreso-mundo.png');
console.log(
  `NAV pais=${out.navegacion.trasBusqueda.navLevel} inm=${out.navegacion.inmersivo.fase}/${out.navegacion.inmersivo.estado} ` +
    `tras2ESC=${out.navegacion.trasSegundoEsc.navLevel} migas="${out.navegacion.migasFinal}"`
);

out.erroresConsola = consoleErrors;
await writeFile(join(OUT, 'datos', 'verificacion-final.json'), JSON.stringify(out, null, 2));
console.log(`ERRORES CONSOLA: ${consoleErrors.length}`);
ws.close();
chrome.kill();
