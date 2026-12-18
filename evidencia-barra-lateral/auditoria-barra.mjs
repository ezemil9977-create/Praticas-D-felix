import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP = process.env.APP_URL || 'http://127.0.0.1:49337/seccion3';
const PORT = process.env.CDP_PORT || '9421';
const OUT = '/tmp/scratchpad/shots3';
const PROFILE = join(tmpdir(), `atlas-rail-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--hide-scrollbars', '--mute-audio',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* arrancando */ }
    await sleep(200);
  }
  throw new Error('CDP no disponible');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval');
  return r.result?.value;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
};
const errors = [];
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text || 'exception');
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
});

const metrics = () => evaluate(`(() => {
  const box = (sel) => { const el = document.querySelector(sel); if (!el) return null;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      sh: el.scrollHeight, ch: el.clientHeight, display: cs.display }; };
  const labels = [...document.querySelectorAll('.atlas-label')].filter((el) => el.style.display !== 'none')
    .map((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
  const over = (r) => labels.filter((l) => r && l.x < r.x + r.w && l.x + l.w > r.x && l.y < r.y + r.h && l.y + l.h > r.y).length;
  const stage = document.querySelector('.stage')?.getBoundingClientRect();
  const rail = document.querySelector('.atlas-rail')?.getBoundingClientRect();
  const deck = document.querySelector('.controldeck')?.getBoundingClientRect();
  const btns = [...document.querySelectorAll('.atlas-rail .rail-btn')].map((b) => {
    const r = b.getBoundingClientRect(); const ico = b.querySelector('.rail-ico')?.getBoundingClientRect();
    return { label: b.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height),
      ico: ico ? Math.round(ico.width) : 0, on: b.classList.contains('rail-btn--on'),
      checked: b.getAttribute('aria-checked') };
  });
  return {
    vw: innerWidth, vh: innerHeight, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight,
    stage: box('.stage'), nav: box('.navcrumb'), rail: box('.atlas-rail'), deck: box('.controldeck'),
    panelTitle: document.querySelector('.deck-title')?.textContent?.trim() ?? null,
    tabs: btns.length, btns, labels: labels.length,
    labelsUnderRail: over(rail), labelsUnderDeck: over(deck),
    pageScrollY: window.scrollY,
  };
})()`);

const sizes = [[1920, 1080], [1366, 768], [834, 1112], [390, 844]];
const all = {};
for (const [w, h] of sizes) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700, screenWidth: w, screenHeight: h });
  await send('Page.navigate', { url: APP });
  for (let i = 0; i < 100; i++) {
    const ok = await evaluate(`!!document.querySelector('.stage canvas')`).catch(() => false);
    if (ok) break;
    await sleep(300);
  }
  await sleep(2500);
  await evaluate('window.scrollTo(0,0)');
  await sleep(400);
  all[`${w}x${h}`] = await metrics();
  await shot(`rail_${w}x${h}`);
  console.log(w + 'x' + h, JSON.stringify(all[`${w}x${h}`]));
  if (w === 390) {
    all['390x844-open'] = await (async () => {
      await evaluate(`document.querySelector('.atlas-rail .decktab')?.click()`);
      await sleep(900);
      const m = await metrics();
      await shot('rail_390x844_open');
      return m;
    })();
    console.log('390-open', JSON.stringify(all['390x844-open']));
  }
}

// 1366: tooltip + pestaña Mapa + interruptor de nubes.
await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false, screenWidth: 1366, screenHeight: 768 });
await send('Page.navigate', { url: APP });
for (let i = 0; i < 100; i++) {
  const ok = await evaluate(`!!document.querySelector('.stage canvas')`).catch(() => false);
  if (ok) break;
  await sleep(300);
}
await sleep(2200);
const firstBtn = await evaluate(`(() => { const r = document.querySelector('.atlas-rail .rail-btn').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: firstBtn.x, y: firstBtn.y });
await sleep(400);
all.tooltip = await evaluate(`(() => { const t = document.querySelector('.rail-tip'); const cs = getComputedStyle(t); const r = t.getBoundingClientRect(); return { display: cs.display, text: t.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) }; })()`);
await shot('rail_1366_tooltip');
await evaluate(`document.querySelectorAll('.atlas-rail .decktab')[2]?.click()`);
await sleep(800);
all.mapa = await metrics();
await shot('rail_1366_mapa');
await evaluate(`document.querySelectorAll('.atlas-rail .rail-btn[role="switch"]')[0]?.click()`);
await sleep(700);
all.clouds = await evaluate(`(() => { const b = document.querySelector('.atlas-rail .rail-btn[role="switch"]'); return { checked: b.getAttribute('aria-checked'), on: b.classList.contains('rail-btn--on') }; })()`);
await shot('rail_1366_clouds');
all.errors = errors;
await writeFile(join(OUT, 'metrics-rail.json'), JSON.stringify(all, null, 2));
console.log('TOOLTIP', JSON.stringify(all.tooltip));
console.log('MAPA', JSON.stringify(all.mapa).slice(0, 900));
console.log('CLOUDS', JSON.stringify(all.clouds));
console.log('ERRORS', JSON.stringify(errors));
ws.close();
chrome.kill();
process.exit(0);
