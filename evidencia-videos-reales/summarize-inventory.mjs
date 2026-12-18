import { readFileSync, writeFileSync } from 'node:fs';
const base = 'evidencia-videos-reales';
const inv = JSON.parse(readFileSync(`${base}/inventario-originales.json`, 'utf8').replace(/^\uFEFF/, ''));
const mot = JSON.parse(readFileSync(`${base}/motion-check.json`, 'utf8').replace(/^\uFEFF/, ''));
const byPath = new Map(inv.map((r) => [r.relPath, r]));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const fileBase = (p) => norm(p.split('\\').pop().replace(/\.mp4$/i, ''));
const aliases = new Map([
  ['diamond beach', 'islandia diamond beach'],
  ['milford sounds', 'milford sound'],
  ['sidney', 'sidney'],
  ['paris', 'paris'],
  ['costa de amalfitana', 'costa amalfitana'],
  ['avenida de baobabs', 'avenida de los baobabs'],
  ['gran arrecife de coral', 'gran barrera de coral'],
  ['machu pichu', 'machu picchu'],
  ['parque nacional del yosemite', 'parque nacional de yosemite'],
  ['estanbul', 'estambul'],
]);
const catalog = [
  [1,'Punta Cana'],[2,'Santo Domingo'],[3,'Samaná'],[4,'Río de Janeiro'],[5,'Machu Picchu'],
  [6,'Nueva York'],[7,'Banff'],[8,'Patagonia'],[9,'Cataratas del Iguazú'],[10,'Desierto de Atacama'],
  [11,'Salar de Uyuni'],[12,'Torres del Paine'],[13,'Roma'],[14,'Santorini'],[15,'París'],
  [16,'Alpes suizos'],[17,'Venecia'],[18,'Skógafoss'],[19,'Barcelona'],[20,'Costa Amalfitana'],
  [21,'Islandia – Diamond Beach'],[22,'Capadocia'],[23,'Sossusvlei'],[24,'Ciudad del Cabo'],
  [25,'Marrakech'],[26,'Serengeti'],[27,'Cataratas Victoria'],[28,'Guiza'],[29,'Zanzíbar'],
  [30,'Avenida de los Baobabs'],[31,'Kioto'],[32,'Bali'],[33,'Dubái'],[34,'Taj Mahal'],
  [35,'Bahía de Ha Long'],[36,'Petra'],[37,'Tokio'],[38,'Monte Fuji'],[39,'Gran Muralla China'],
  [40,'Sídney'],[41,'Milford Sound'],[42,'Bora Bora'],[43,'Gran Barrera de Coral'],[44,'Uluru'],
  [45,'Estambul'],[46,'Wadi Rum'],[47,'Angkor Wat'],[48,'Islas Lofoten'],[49,'Maldivas'],
  [50,'Parque Nacional de Yosemite'],
];
const keyOf = (nombre) => norm(nombre.replace('–', ' '));
const destByKey = new Map(catalog.map(([id, nombre]) => [keyOf(nombre), { id, nombre }]));
const rows = [];
const used = new Set();
for (const r of inv) {
  const keyRaw = fileBase(r.relPath);
  const key = aliases.get(keyRaw) ?? keyRaw;
  const dest = destByKey.get(key);
  const m = mot.find((x) => x.relPath === r.relPath);
  rows.push({ relPath: r.relPath, keyRaw, key, destinoId: dest?.id ?? null, destinoNombre: dest?.nombre ?? null, ...r, frameDiffYAVG: m?.frameDiffYAVG ?? null, formatTags: m?.formatTags ?? '' });
  if (dest) used.add(dest.id);
}
const missing = catalog.filter(([id]) => !used.has(id));
const unmatched = rows.filter((r) => r.destinoId === null);
const dupDest = rows.filter((r, i, a) => r.destinoId !== null && a.findIndex((x) => x.destinoId === r.destinoId) !== i);
console.log('files:', inv.length);
console.log('matched destinations:', used.size, 'missing:', missing.map(([id, n]) => `${id} ${n}`).join(' | ') || 'none');
console.log('unmatched files:', unmatched.map((r) => r.relPath).join(' | ') || 'none');
console.log('dup destinations:', dupDest.map((r) => r.destinoId).join(',') || 'none');
const sizes = new Map();
for (const r of inv) { if (!sizes.has(r.bytes)) sizes.set(r.bytes, r.relPath); }
console.log('unique sizes:', sizes.size);
const ct = {};
for (const r of mot) { const mm = r.formatTags.match(/creation_time=([^;]+)/); const y = mm ? mm[1].slice(0, 4) : 'none'; ct[y] = (ct[y] || 0) + 1; }
console.log('creation years:', JSON.stringify(ct));
console.log('with audio:', inv.filter((r) => r.audioCodec).length, '/ 50');
const uhd = inv.filter((r) => r.height >= 2160);
console.log('UHD:', uhd.length, uhd.map((r) => r.relPath.split('\\').pop()).join(' | '));
const total = inv.reduce((a, r) => a + r.bytes, 0);
console.log('total bytes:', total, (total / 1073741824).toFixed(2), 'GiB');
const sorted = [...mot].sort((a, b) => (a.frameDiffYAVG ?? 999) - (b.frameDiffYAVG ?? 999));
console.log('lowest diffs:', sorted.slice(0, 5).map((r) => `${r.frameDiffYAVG} ${r.relPath.split('\\').pop()}`).join(' | '));
for (const n of ['punta cana.mp4', 'Santo domingo.mp4', 'samana.mp4']) {
  const r = rows.find((x) => x.relPath.endsWith(n));
  console.log(n, JSON.stringify({ diff: r?.frameDiffYAVG, dur: r?.formatDurationS, res: `${r?.width}x${r?.height}`, tags: r?.formatTags }));
}
writeFileSync(`${base}/inventario-correspondencia.json`, JSON.stringify(rows, null, 2));
