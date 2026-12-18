import { spawn } from 'node:child_process';
const PORT = 9353;
const profile = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Temp\\chrome-audio-gesture';
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1',
  '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
  '--mute-audio', '--autoplay-policy=user-gesture-required', '--window-size=1280,900',
  `--user-data-dir=${profile}`, 'http://127.0.0.1:58400/seccion3',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = l.find((t) => t.type === 'page'); if (p?.webSocketDebuggerUrl) return p.webSocketDebuggerUrl; } catch {}
    await sleep(500);
  } throw new Error('sin CDP');
}
const ws = new WebSocket(await getWs());
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
let seq = 0; const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
});
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej })); };
const evJS = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
const click = async (x, y) => {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(60);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(250);
};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
for (let i = 0; i < 60; i++) { if (await evJS(`!!document.querySelector('.stage--ready')`).catch(() => false)) break; await sleep(1000); }
await sleep(3000);
await evJS(`window.scrollTo(0,0)`);
await evJS(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Regiones')); b?.click();})()`);
await sleep(700);
const rp = await evJS(`(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Samaná')); const b=it?.querySelector('.region-mini--play'); if(!b) return null; b.scrollIntoView({block:'center'}); const r0=b.getBoundingClientRect(); const r=b.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2};})()`);
console.log('play rect', JSON.stringify(rp));
await evJS("(()=>{const it=[...document.querySelectorAll('.region-item')].find(x=>x.textContent.includes('Samaná')); const b=it?.querySelector('.region-mini--play'); b?.focus(); return !!b;})()");
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
await sleep(5200);
const out = await evJS(`(()=>{const v=document.querySelector('.immersive-video'); return {muted:v?.muted, paused:v?.paused, t:v?.currentTime, vw:v?.videoWidth, state:document.querySelector('.immersive-state')?.textContent?.trim(), btn:document.querySelector('.immersive-sound')?.textContent?.trim()};})()`);
console.log('CON GESTO REAL', JSON.stringify(out));
ws.close(); chrome.kill(); process.exit(0);
