import { readFileSync, writeFileSync } from 'node:fs';
const mapa = JSON.parse(readFileSync('evidencia-integracion-videos/mapa-correspondencia.json', 'utf8').replace(/^\uFEFF/, ''));
const ver = JSON.parse(readFileSync('evidencia-integracion-videos/verificacion-derivados.json', 'utf8').replace(/^\uFEFF/, ''));
const byId = new Map(ver.filas.map((f) => [f.destinoId, f]));
let md = '## Anexo — Matriz de los 50 destinos y sus archivos\n\n';
md += '| ID | Destino oficial | Continente | Archivo original | Ruta original | Coincidencia | Recurso | Previa | Inmersivo | Verificación |\n';
md += '|---:|---|---|---|---|---|---|---|---|---|\n';
for (const m of mapa) {
  const v = byId.get(m.destinoId);
  const prev = v?.preview ? `${v.preview.w}×${v.preview.h}` : '—';
  const imm = v?.immersive ? `${v.immersive.w}×${v.immersive.h} · ${v.immersive.segments} seg` : '—';
  const ok = v?.preview && v?.immersive && v?.poster && v?.original?.intacto ? 'OK' : 'ERROR';
  const ruta = 'C:/Users/Magnaurys J/Downloads/atlas destino/' + m.rutaRelativaOriginal.split('\\').join('/');
  md += `| ${m.destinoId} | ${m.destinoNombre} | ${m.continente} | \`${m.nombreArchivo}\` | \`${ruta}\` | ${m.coincidencia === 'exacta' ? 'Exacta' : 'Equivalencia aprobada'} | \`${m.recursoId}\` | ${prev} | ${imm} | ${ok} |\n`;
}
writeFileSync('evidencia-integracion-videos/anexo-matriz.md', md);
console.log('filas:', mapa.length, '| errores verificados:', ver.errores.length, '| bytes derivados:', ver.totalBytes);
