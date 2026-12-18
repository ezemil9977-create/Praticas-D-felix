// Comprueba: 43 destinos sin audio, 50 vistas previas sin audio,
// 7 derivados con audio y tamaños de los originales intactos.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const FP = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffprobe.exe';
const CON_AUDIO = new Set([6, 18, 40, 27, 3, 26, 28]);
const mapa = JSON.parse(readFileSync('evidencia-integracion-videos/mapa-correspondencia.json', 'utf8'));
const probe = (file, args) => {
  try { return JSON.parse(execFileSync(FP, ['-v', 'error', ...args, '-of', 'json', file], { encoding: 'utf8' }) || '{}'); }
  catch { return {}; }
};
const tipos = (file) => (probe(file, ['-show_entries', 'stream=codec_type']).streams ?? []).map((s) => s.codec_type);

const problemas = [];
let conAudio = 0;
let sinAudio = 0;
for (const m of mapa) {
  const base = `public/media/atlas/videos/${m.slug}`;
  const hls = tipos(`${base}/immersive/index.m3u8`);
  const prev = tipos(`${base}/preview.mp4`);
  const esperaAudio = CON_AUDIO.has(m.destinoId);
  if (hls.includes('audio') !== esperaAudio) problemas.push(`HLS ${m.destinoId} ${m.slug}: audio=${hls.includes('audio')} esperado=${esperaAudio}`);
  if (prev.includes('audio')) problemas.push(`preview ${m.destinoId} ${m.slug}: tiene audio`);
  if (esperaAudio) conAudio++; else sinAudio++;
  const orig = `C:\\Users\\Magnaurys J\\Downloads\\atlas destino\\${m.rutaRelativaOriginal}`;
  const size = statSync(orig).size;
  if (size !== m.bytes) problemas.push(`original ${m.destinoId} ${m.slug}: bytes ${size} != ${m.bytes}`);
}
console.log(JSON.stringify({ conAudio, sinAudio, total: mapa.length, problemas }, null, 2));
