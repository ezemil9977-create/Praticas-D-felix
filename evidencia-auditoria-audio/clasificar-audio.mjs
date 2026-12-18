import { readFileSync, writeFileSync } from 'node:fs';
const inv = JSON.parse(readFileSync('evidencia-auditoria-audio/audio-inventario.json', 'utf8').replace(/^\uFEFF/, ''));
const det = JSON.parse(readFileSync('evidencia-auditoria-audio/audio-detalle.json', 'utf8').replace(/^\uFEFF/, ''));
const detBy = new Map(det.map((d) => [d.destinoId, d]));

// Corrección de lectura: «-» = −∞ dB (silencio digital).
for (const d of det) {
  const vals = String(d.rmsDb).split('/').map((v) => v.trim());
  d.silencioDigital = vals.every((v) => v === '-' || v === '-inf');
  d.rmsDb = d.rmsDb.replace(/(^|\/)-($|\/)/g, '$1-inf$2');
  d.peakDb = String(d.peakDb).replace(/(^|\/)-($|\/)/g, '$1-inf$2');
}

const filas = [];
for (const r of inv) {
  const d = detBy.get(r.destinoId);
  let categoria;
  let motivo;
  if (!r.tieneAudio) {
    categoria = 'AUDIO AUSENTE';
    motivo = 'El archivo no contiene ninguna pista de audio.';
  } else if (d?.silencioDigital) {
    categoria = 'SILENCIO O AUDIO DEFECTUOSO';
    motivo = 'Tiene pista AAC, pero es silencio digital (RMS y pico −∞ dB en todo el archivo).';
  } else if (r.destinoId === 3) {
    categoria = 'AUDIO CON OBSERVACIONES';
    motivo = 'Sonido real con pico a −0,06 dB: riesgo de saturación en la mezcla.';
  } else if (r.destinoId === 28) {
    categoria = 'AUDIO CON OBSERVACIONES';
    motivo = 'Sonido real pero muy bajo (RMS −32 dB, pico −13,4 dB): habrá que subir el nivel.';
  } else {
    categoria = 'AUDIO APROVECHABLE';
    motivo = 'Sonido real, sin tramos de silencio de 1 s o más por debajo de −40 dB.';
  }
  filas.push({ ...r, ...(d ? { rmsDb: d.rmsDb, peakDb: d.peakDb, silencioDigital: d.silencioDigital } : {}), categoria, motivo });
}

const cuenta = {};
for (const f of filas) cuenta[f.categoria] = (cuenta[f.categoria] ?? 0) + 1;
writeFileSync('evidencia-auditoria-audio/audio-clasificado.json', JSON.stringify({ total: filas.length, cuenta, filas }, null, 2) + '\n');

// Anexo markdown
let md = '## Anexo — Inventario técnico individual de los 50 vídeos\n\n';
md += '| ID | Destino | Archivo | ¿Audio? | Códec | Dur. audio | Muestreo | Canales | Bitrate | RMS / Pico | Categoría | Observaciones |\n';
md += '|---:|---|---|:---:|---|---:|---:|---:|---:|---|---|---|\n';
for (const f of filas) {
  const audio = f.tieneAudio ? 'Sí' : 'No';
  const codec = f.codec ?? '—';
  const dur = f.duracionAudioS ? `${Number(f.duracionAudioS).toFixed(2)} s` : '—';
  const sr = f.sampleRate ? `${(f.sampleRate / 1000).toFixed(1)} kHz` : '—';
  const ch = f.canales ? `${f.canales} (estéreo)` : '—';
  const br = f.bitrateAudio ? `${Math.round(f.bitrateAudio / 1000)} kbps` : '—';
  const fmt = (v) => { const a=String(v).split('/').map(x=>x.trim())[0]; return a==='-'||a==='-inf' ? '−∞' : Number(a).toFixed(1); };
  const nivel = f.tieneAudio ? `${fmt(f.rmsDb)} / ${fmt(f.peakDb)} dB` : '—';
  md += `| ${f.destinoId} | ${f.destino} | \`${f.archivo}\` | ${audio} | ${codec} | ${dur} | ${sr} | ${ch} | ${br} | ${nivel} | **${f.categoria}** | ${f.motivo} |\n`;
}
writeFileSync('evidencia-auditoria-audio/anexo-inventario-audio.md', md);
console.log('filas:', filas.length, JSON.stringify(cuenta));
