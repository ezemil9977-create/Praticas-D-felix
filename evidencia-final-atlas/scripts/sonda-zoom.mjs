import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const APP = process.env.APP_URL;
const PORT = 9892;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'atlas-probe2-' + Date.now())}`, '--window-size=1200,900', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let page; for (let i = 0; i < 120; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); page = l.find((t) => t.type === 'page'); if (page) break; } catch {} await sleep(250); }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
for (const [w, h, movil] of [[960, 540, false], [683, 384, false], [195, 422, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: movil });
  await send('Page.navigate', { url: `${APP}?probe2=${w}-${Date.now()}` });
  for (let i = 0; i < 160; i++) { if (await ev(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(250); }
  await sleep(2500);
  await ev(`(() => { const c = window.ng.getComponent(document.querySelector('app-atlas-globe')); c.bridge.enterCountry('Australia'); c.focusDestino(40); return true; })()`);
  await sleep(2200);
  const m = await ev(`(() => {
    const R = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right), mh: cs.maxHeight, ov: cs.overflowY, pos: cs.position }; };
    return { inner: [innerWidth, innerHeight], docH: document.documentElement.scrollHeight, scrollY, host: R('app-atlas-globe'), ui: R('.atlas-ui'), stack: (() => { const el = document.querySelector('.atlas-headstack'); if (!el) return 'NO EXISTE'; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height), mh: cs.maxHeight, ov: cs.overflowY, disp: cs.display, n: el.children.length }; })(), nav: R('.navcrumb'), navdest: R('.navdest'), list: R('.navdest-list'), sel: R('.selecteddest'), deck: R('.controldeck') };
  })()`);
  console.log(`\n=== ${w}×${h} ===\n` + JSON.stringify(m, null, 1));
}
ws.close(); chrome.kill();
