// Mide los derivados con audio y los compara con los originales.
// Solo lectura sobre originales; escribe un JSON de evidencia.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FF = 'C:\\Users\\Magnaurys J\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe';
const FP = FF.replace(/ffmpeg\.exe$/, 'ffprobe.exe');
const mapa = JSON.parse(readFileSync('evidencia-integracion-videos/mapa-correspondencia.json', 'utf8'));
const IDS = [6, 18, 40, 27, 3, 26, 28];

const run = (bin, args) => {
  try { return execFileSync(bin, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { return (e.stdout || '') + (e.stderr || ''); }
};
const probeJson = (file, args) => JSON.parse(run(FP, ['-v', 'error', ...args, '-of', 'json', file]) || '{}');
const volume = (input, extra = []) => {
  const r = spawnSync(FF, ['-hide_banner', '-nostats', '-v', 'info', ...extra, '-i', input, '-vn', '-af', 'volumedetect,astats=metadata=1:reset=0', '-f', 'null', '-'], { encoding: 'utf8' });
  const out = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
  const num = (re) => { const m = out.match(re); return m ? Number(m[1]) : null; };
  return {
    maxDb: num(/max_volume:\s*(-?[\d.]+) dB/),
    meanDb: num(/mean_volume:\s*(-?[\d.]+) dB/),
    peakLevelDb: num(/Peak level dB:\s*(-?[\d.]+)/),
    rmsLevelDb: num(/RMS level dB:\s*(-?[\d.]+)/),
    flatFactor: num(/Flat factor:\s*([\d.]+)/),
    peakCount: num(/Peak count:\s*(\d+)/),
  };
};

const filas = [];
for (const id of IDS) {
  const m = mapa.find((x) => x.destinoId === id);
  const dir = `public/media/atlas/videos/${m.slug}/immersive`;
  const pl = `${dir}/index.m3u8`;
  const segs = readdirSync(dir).filter((f) => /^seg\d+\.ts$/.test(f)).sort();
  const segDur = [];
  let segErrors = 0;
  let audioBytes = 0;
  for (const s of segs) {
    const p = `${dir}/${s}`;
    const pr = probeJson(p, ['-show_entries', 'format=duration']);
    segDur.push(Number(pr.format?.duration ?? 0));
    const err = run(FF, ['-v', 'error', '-i', p, '-f', 'null', '-']);
    if (err.trim()) segErrors++;
    audioBytes += statSync(p).size;
  }
  const plInfo = probeJson(pl, ['-show_entries', 'format=duration:stream=codec_type,codec_name,channels,sample_rate,duration,start_time']);
  const hlsAudio = volume(pl);
  const orig = `C:\\Users\\Magnaurys J\\Downloads\\atlas destino\\${m.rutaRelativaOriginal}`;
  const origAudio = volume(orig);
  const origInfo = probeJson(orig, ['-select_streams', 'a:0', '-show_entries', 'stream=codec_name,channels,sample_rate,bit_rate,duration']);
  const preview = `public/media/atlas/videos/${m.slug}/preview.mp4`;
  const previewStreams = probeJson(preview, ['-show_entries', 'stream=codec_type']).streams ?? [];

  filas.push({
    destinoId: id,
    destino: m.destinoNombre,
    archivoOriginal: m.nombreArchivo,
    recursoId: m.recursoId,
    slug: m.slug,
    original: { info: origInfo.streams?.[0] ?? null, volumen: origAudio },
    hls: {
      streams: plInfo.streams ?? [],
      duracionPlaylistS: Number(plInfo.format?.duration ?? 0),
      duracionSumaSegmentosS: Number(segDur.reduce((a, b) => a + b, 0).toFixed(3)),
      segmentos: segs.length,
      erroresDecodificacionSegmentos: segErrors,
      bytesSegmentos: audioBytes,
      volumen: hlsAudio,
    },
    preview: { tieneAudio: previewStreams.some((s) => s.codec_type === 'audio'), streams: previewStreams },
  });
}

const resumen = {
  generado: new Date().toISOString(),
  destinos: filas,
};
writeFileSync('evidencia-audio-7/medidas-audio-7.json', JSON.stringify(resumen, null, 2));
for (const f of filas) {
  const a = f.hls.streams.filter((s) => s.codec_type === 'audio');
  console.log(
    `${String(f.destinoId).padStart(2)} ${f.destino.padEnd(20)} segs=${String(f.hls.segmentos).padStart(2)} dur=${f.hls.duracionPlaylistS.toFixed(2)} suma=${f.hls.duracionSumaSegmentosS.toFixed(2)} aud=${a.map((s) => s.codec_name + '/' + s.channels + '/' + s.sample_rate).join(',') || 'NINGUNO'} orig[max=${f.original.volumen.maxDb} rms=${f.original.volumen.rmsLevelDb}] hls[max=${f.hls.volumen.maxDb} rms=${f.hls.volumen.rmsLevelDb}] errs=${f.hls.erroresDecodificacionSegmentos} prevAudio=${f.preview.tieneAudio}`
  );
}
