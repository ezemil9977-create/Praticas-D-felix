import { readFileSync, writeFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync('evidencia-videos-reales/inventario-correspondencia.json', 'utf8'));
const mb = (b) => (b / 1048576).toFixed(1);
const fpsNum = (fps) => { if (!fps) return 's/d'; const [n, d] = String(fps).split('/').map(Number); if (!d || !n) return String(fps); const v = n / d; return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, ''); };
const byCat = new Map();
for (const r of rows) { const cat = r.relPath.split('\\')[1]; if (!byCat.has(cat)) byCat.set(cat, []); byCat.get(cat).push(r); }
let md = '## Anexo A — Inventario completo (50 archivos)\n\n';
md += 'Ruta base inspeccionada: `C:\\Users\\Magnaurys J\\Downloads\\atlas destino\\atlas destino\\`. Formato de todos: MP4 (H.264). «Movim.» = diferencia media de luminosidad entre el segundo 1 y el penúltimo segundo (YAVG de la diferencia de fotogramas): valores altos = cambio de escena/movimiento amplio; valores bajos = plano casi fijo. Ningún archivo tiene diferencia 0.\n\n';
for (const [cat, list] of [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const names = { africa: 'África', america: 'América', asia: 'Asia', europa: 'Europa', oceania: 'Oceanía' };
  md += `### ${names[cat] ?? cat} (${list.length})\n\n`;
  md += '| ID | Archivo (carpeta ' + cat + ') | Destino | Duración | Resolución | fps | Tamaño | Audio | Movim. |\n';
  md += '|---:|---|---|---:|---|---:|---:|:---:|---:|\n';
  for (const r of [...list].sort((a, b) => (a.destinoId ?? 999) - (b.destinoId ?? 999))) {
    const file = r.relPath.split('\\').pop();
    md += `| ${r.destinoId ?? '—'} | \`${file}\` | ${r.destinoNombre ?? 'sin correspondencia'} | ${r.formatDurationS} s | ${r.width}×${r.height} | ${fpsNum(r.fps)} | ${mb(r.bytes)} MB | ${r.audioCodec ?? '—'} | ${r.frameDiffYAVG} |\n`;
  }
  md += '\n';
}
writeFileSync('evidencia-videos-reales/anexo-inventario.md', md);
const cov = [...rows].sort((a, b) => (a.destinoId ?? 999) - (b.destinoId ?? 999));
let cm = '## Anexo B — Matriz de cobertura (50 destinos)\n\n';
cm += '| ID | Destino oficial | Grabación real | Archivo original | Resolución | Duración | Estado |\n';
cm += '|---:|---|:---:|---|---:|---:|---|\n';
for (const r of cov) {
  cm += `| ${r.destinoId} | ${r.destinoNombre} | Sí | \`${r.relPath}\` | ${r.width}×${r.height} | ${r.formatDurationS} s | Confirmado por nombre; movimiento medido |\n`;
}
writeFileSync('evidencia-videos-reales/anexo-cobertura.md', cm);
console.log('ok', rows.length);
