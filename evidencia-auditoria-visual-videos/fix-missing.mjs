import { readFileSync, existsSync } from 'node:fs';
const rows = JSON.parse(readFileSync('evidencia-videos-reales/inventario-correspondencia.json', 'utf8').replace(/^\uFEFF/, ''));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
for (const r of rows) {
  const cat = r.relPath.split('\\')[1];
  const dir = `evidencia-auditoria-visual-videos/${cat}/${r.destinoId}-${slug(r.destinoNombre)}`;
  if (!existsSync(`${dir}/strip.png`)) console.log(`${r.destinoId}\t${r.relPath}\t${dir}`);
}
