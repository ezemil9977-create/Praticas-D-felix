/**
 * Verificación archivo por archivo del catálogo audiovisual (50 destinos).
 * No genera asociaciones: solo comprueba las que ya declara el manifiesto.
 *   1. Los 50 IDs oficiales aparecen exactamente una vez.
 *   2. El nombre del destino del manifiesto coincide con el catálogo.
 *   3. La vista previa y el inmersivo salen de la MISMA carpeta del destino.
 *   4. Los tres archivos (preview.mp4, immersive/index.m3u8, poster.jpg) existen.
 *   5. Cada destino del catálogo tiene carpeta de vídeo en public/.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const destinosSource = read('src/app/pages/seccion3/atlas/data/destinos.data.ts');
const videosSource = read('src/app/pages/seccion3/atlas/data/videos-reales.data.ts');

const destinos = [...destinosSource.matchAll(/\{ id: (\d+), region: '[^']+', nombre: '([^']+)'/g)].map(
  (m) => ({ id: Number(m[1]), nombre: m[2] })
);

const videos = [
  ...videosSource.matchAll(
    /destinoId: (\d+),\s*destinoNombre: "([^"]+)",[\s\S]*?loopUrl: "([^"]+)",\s*immersiveUrl: "([^"]+)",\s*posterUrl: "([^"]+)"/g
  ),
].map((m) => ({
  id: Number(m[1]),
  nombre: m[2],
  loopUrl: m[3],
  immersiveUrl: m[4],
  posterUrl: m[5],
}));

const porId = new Map(destinos.map((d) => [d.id, d.nombre]));
const vistos = new Map();
const problemas = [];
const filas = [];

for (const v of videos) {
  if (vistos.has(v.id)) problemas.push(`ID ${v.id} repetido en el manifiesto (${vistos.get(v.id)} y ${v.nombre})`);
  vistos.set(v.id, v.nombre);

  const folder = v.loopUrl.replace(/^media\/atlas\/videos\//, '').replace(/\/preview\.mp4$/, '');
  const immersiveFolder = v.immersiveUrl.replace(/^media\/atlas\/videos\//, '').replace(/\/immersive\/index\.m3u8$/, '');
  if (folder !== immersiveFolder) {
    problemas.push(`ID ${v.id}: preview y inmersivo en carpetas distintas (${folder} / ${immersiveFolder})`);
  }
  if (porId.get(v.id) !== v.nombre) {
    problemas.push(`ID ${v.id}: nombre del manifiesto "${v.nombre}" ≠ catálogo "${porId.get(v.id) ?? 'ausente'}"`);
  }
  const files = [v.loopUrl, v.immersiveUrl, v.posterUrl];
  const missing = files.filter((f) => !existsSync(join(root, 'public', f)));
  if (missing.length) problemas.push(`ID ${v.id}: faltan ${missing.join(', ')}`);
  filas.push({
    id: v.id,
    destino: v.nombre,
    carpeta: folder,
    archivos: files.length - missing.length,
    estado: missing.length ? 'FALTAN ARCHIVOS' : 'OK',
  });
}

const idsCatalog = destinos.map((d) => d.id);
const sinVideo = idsCatalog.filter((id) => !vistos.has(id));
const idsExtra = [...vistos.keys()].filter((id) => !porId.has(id));

const carpetas = readdirSync(join(root, 'public/media/atlas/videos'), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);
const carpetasDestino = new Set(videos.map((v) => v.loopUrl.replace(/^media\/atlas\/videos\//, '').replace(/\/preview\.mp4$/, '')));
const carpetasSinDestino = carpetas.filter((c) => !carpetasDestino.has(c));

if (sinVideo.length) problemas.push(`Destinos sin vídeo: ${sinVideo.join(', ')}`);
if (idsExtra.length) problemas.push(`IDs del manifiesto fuera del catálogo: ${idsExtra.join(', ')}`);

const resumen = {
  destinosCatalogo: destinos.length,
  entradasManifiesto: videos.length,
  idsUnicos: vistos.size,
  destinosSinVideo: sinVideo,
  idsFueraDeCatalogo: idsExtra,
  archivosVerificados: videos.length * 3,
  carpetasSinDestino: carpetasSinDestino,
  problemas,
  veredicto:
    problemas.length === 0 && videos.length === 50 && vistos.size === 50
      ? 'ASOCIACIÓN COMPLETA Y ARCHIVOS PRESENTES'
      : 'REVISAR',
};

mkdirSync(join(root, 'evidencia-consolidacion-atlas/datos'), { recursive: true });
writeFileSync(
  join(root, 'evidencia-consolidacion-atlas/datos/videos-verificacion.json'),
  JSON.stringify({ resumen, filas }, null, 2)
);

console.log(`Destinos: ${resumen.destinosCatalogo} · manifiesto: ${resumen.entradasManifiesto} · únicos: ${resumen.idsUnicos}`);
console.log(`Archivos comprobados: ${resumen.archivosVerificados}`);
console.log(`Carpetas sin destino en public: ${carpetasSinDestino.join(', ') || 'ninguna'}`);
if (problemas.length) {
  console.log('\nPROBLEMAS:');
  for (const p of problemas) console.log(`- ${p}`);
} else {
  console.log('\nSin problemas: 50 asociaciones, 150 archivos presentes.');
}
console.log(`Veredicto: ${resumen.veredicto}`);
