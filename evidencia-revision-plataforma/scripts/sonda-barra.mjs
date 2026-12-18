/** Sonda rápida de la barra superior en varios tamaños (solo lectura del DOM). */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const APP = 'http://127.0.0.1:4200/seccion3';
const PORT = 9898;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-probe-' + Date.now())}`,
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
let seq = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (e) => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval'); return r.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
const sizes = [[1920, 1080, 1, false], [1366, 768, 1, false], [900, 1200, 1, false], [390, 844, 1, true], [360, 800, 1, false], [195, 422, 2, true], [960, 540, 2, false]];
for (const [w, h, dpr, mobile] of sizes) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await send('Page.navigate', { url: `${APP}?p=${w}=${Date.now()}` });
  for (let i = 0; i < 120; i++) { if (await evaluate(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(1500);
  const r = await evaluate(`(() => {
    const vis = (el) => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const R = (sel) => { const el = document.querySelector(sel); if (!el || !vis(el)) return null; const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
    const top = document.querySelector('.atlas-topbar');
    const kids = [...top.children].filter(vis).map((el) => ({ c: String(el.className).split(' ')[0], ...(() => { const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; })() }));
    const btns = [...document.querySelectorAll('.atlas-topbar button, .atlas-toolbar .decktab')].filter(vis).map((b) => ({ n: (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 24), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height), dis: b.disabled || false }));
    const sol = kids.some((a, i) => kids.some((b, j) => j > i && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t - 1));
    return { topbar: R('.atlas-topbar'), head: R('.atlas-headstack'), toolbar: R('.atlas-toolbar'), kids, solape: sol, btns, scrollW: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), vw: innerWidth, panel: R('.controldeck'), brandText: vis(document.querySelector('.brand-text')), brandVis: vis(document.querySelector('.brand-title')) };
  })()`);
  console.log(`\n=== ${w}x${h}${dpr === 2 ? ' dpr2' : ''} ===`);
  console.log(JSON.stringify(r));
}
chrome.kill(); process.exit(0);
