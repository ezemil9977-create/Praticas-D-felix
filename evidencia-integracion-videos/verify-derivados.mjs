import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const FF = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffprobe.exe';
const mapa = JSON.parse(readFileSync('evidencia-integracion-videos/mapa-correspondencia.json', 'utf8').replace(/^\uFEFF/, ''));
const inv = JSON.parse(readFileSync('evidencia-videos-reales/inventario-originales.json', 'utf8').replace(/^\uFEFF/, ''));
const invBy = new Map(inv.map((r) => [r.relPath, r]));
const root = 'C:\\Users\\Magnaurys J\\Downloads\\atlas destino\\';
const errs = [];
const filas = [];
const probe = (p) => JSON.parse(execFileSync(FF, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,codec_name', '-show_entries', 'format=duration', '-of', 'json', p], { encoding: 'utf8' }));

for (const m of mapa) {
  const dir = `public/media/atlas/videos/${m.slug}`;
  const preview = `${dir}/preview.mp4`;
  const poster = `${dir}/poster.jpg`;
  const playlist = `${dir}/immersive/index.m3u8`;
  const row = { destinoId: m.destinoId, destino: m.destinoNombre, slug: m.slug, carpeta: dir };
  if (!existsSync(preview)) { errs.push(`${m.destinoId}: falta previa`); row.preview = null; }
  else {
    const p = probe(preview);
    row.preview = { w: p.streams[0].width, h: p.streams[0].height, codec: p.streams[0].codec_name, bytes: statSync(preview).size };
    if (p.streams[0].width > 960 || p.streams[0].height > 540) errs.push(`${m.destinoId}: previa fuera de límite`);
    if (p.streams[0].codec_name !== 'h264') errs.push(`${m.destinoId}: previa no es H.264`);
  }
  if (!existsSync(poster)) { errs.push(`${m.destinoId}: falta póster`); row.poster = null; }
  else row.poster = { bytes: statSync(poster).size };
  if (!existsSync(playlist)) { errs.push(`${m.destinoId}: falta HLS`); row.immersive = null; }
  else {
    const txt = readFileSync(playlist, 'utf8');
    const segs = txt.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    const segOk = segs.every((s) => existsSync(`${dir}/immersive/${s}`));
    const segBytes = segs.reduce((a, s) => a + (existsSync(`${dir}/immersive/${s}`) ? statSync(`${dir}/immersive/${s}`).size : 0), 0);
    const p = probe(`${dir}/immersive/${segs[0]}`);
    row.immersive = { segments: segs.length, segOk, w: p.streams[0].width, h: p.streams[0].height, codec: p.streams[0].codec_name, bytes: segBytes };
    if (!segOk) errs.push(`${m.destinoId}: segmento HLS ausente`);
    if (p.streams[0].width > 1280 || p.streams[0].height > 720) errs.push(`${m.destinoId}: inmersivo fuera de límite`);
  }
  // Original intacto: mismo tamaño que el inventario.
  const orig = root + m.rutaRelativaOriginal;
  const base = invBy.get(m.rutaRelativaOriginal);
  const nowBytes = existsSync(orig) ? statSync(orig).size : -1;
  row.original = { bytes: nowBytes, esperado: base?.bytes ?? null, intacto: nowBytes === base?.bytes };
  if (!row.original.intacto) errs.push(`${m.destinoId}: el original cambió de tamaño`);
  filas.push(row);
}

const total = filas.reduce((a, r) => a + (r.preview?.bytes ?? 0) + (r.immersive?.bytes ?? 0) + (r.poster?.bytes ?? 0), 0);
writeFileSync('evidencia-integracion-videos/verificacion-derivados.json', JSON.stringify({ destinos: filas.length, errores: errs, totalBytes: total, filas }, null, 2) + '\n');
console.log('destinos:', filas.length, '| errores:', errs.length, '| bytes derivados:', total);
for (const e of errs) console.log('ERR', e);
