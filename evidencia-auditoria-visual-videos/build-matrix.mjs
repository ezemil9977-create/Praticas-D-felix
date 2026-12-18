import { readFileSync, writeFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync('evidencia-videos-reales/inventario-correspondencia.json', 'utf8').replace(/^\uFEFF/, ''));
const mot = JSON.parse(readFileSync('evidencia-videos-reales/motion-check.json', 'utf8').replace(/^\uFEFF/, ''));
const motBy = new Map(mot.map((m) => [m.relPath, m]));
// Inspección visual (hecha por el agente mirando las 5 muestras de cada vídeo):
// [id]: [correspondencia, calidad, previa, inmersiva, categoría, observación]
const V = {
 1:['Probable alta','Alta','Sí','Sí','APTO','Vista aérea de costa con resort y palmeras; avance de dron entre muestras. 4K→derivar a 1080p.'],
 2:['Probable alta','Alta','Sí','Sí','APTO','Alcázar de Colón y plaza con personas; alejamiento claro. 4K→derivar.'],
 3:['Probable alta','Alta','Sí','Sí','APTO','Playa tropical coherente; primeros segundos casi fijos, luego cambio de escena (dif. máx. de los 50). 66 s: recortar/segmentar.'],
 4:['Probable alta','Alta','Sí','Sí','APTO','Cristo Redentor y bahía de Guanabara reconocibles. 4K→derivar.'],
 5:['Probable alta','Alta','Sí','Sí','APTO','Ciudadela inca en terraplén andino reconocible. Solo 7,6 s. 4K→derivar.'],
 6:['Probable alta','Alta','Sí','Sí','APTO CON OBSERVACIONES','Manhattan/Times Square de noche con tráfico real. 60 s: recortar.'],
 7:['Probable alta','Alta','Sí','Sí','APTO','Lago turquesa, píceas y picos nevados (Banff/Louise).'],
 8:['Probable media','Media','Sí','Sí','APTO CON OBSERVACIONES','Valle andino con río; muestras algo lavadas/pálidas. Sin icono inequívoco (no se ve Fitz Roy).'],
 9:['Probable alta','Alta','Sí','Sí','APTO','Cascadas con arcoíris y pasarela; coherente con Iguazú.'],
 10:['Probable alta','Alta','Sí','Sí','APTO','Desierto salino y formaciones rojas de Atacama.'],
 11:['Probable media','Alta','Sí','Sí','APTO CON OBSERVACIONES','Desierto de sal con vehículo y persona; sin reflejo espejo. Coherente con Uyuni, genérico.'],
 12:['Probable alta','Alta','Sí','Sí','APTO','Torres de granito y lago patagónico reconocibles.'],
 13:['Probable alta','Alta','Sí','Sí','APTO','Coliseo y Foro Romano; paneo de cámara entre muestras.'],
 14:['Probable alta','Media','Sí','Sí','APTO CON OBSERVACIONES','Casas blancas y cúpulas azules de Oia al atardecer. Solo 720p: en inmersivo se notará menos nitidez.'],
 15:['Probable alta','Alta','Sí','Sí','APTO','Torre Eiffel entre tejados parisinos.'],
 16:['Probable alta','Alta','Sí','Sí','APTO','Picos nevados y glaciar alpino (Hintereisferner).'],
 17:['Probable alta','Alta','Sí','Sí','APTO','Góndolas y Gran Canal; avance real entre muestras.'],
 18:['Probable alta','Alta','Sí','Sí','APTO','Cascada de Skógafoss con visitantes; coherente.'],
 19:['Probable alta','Alta','Sí','Sí','APTO CON OBSERVACIONES','Sagrada Familia reconocible. Ancho 1922 px (no estándar): normalizar al derivar.'],
 20:['Probable alta','Alta','Sí','Sí','APTO','Pueblo costero en acantilado (Positano).'],
 21:['Probable media','Alta','Sí','Sí','APTO CON OBSERVACIONES','Playa de cantos con icebergs varados; coherente con Diamond Beach. Sin cartel ni señal inequívoca.'],
 22:['Probable alta','Alta','Sí','Sí','APTO','Globos sobre chimeneas de hadas de Capadocia.'],
 23:['Probable alta','Alta','Sí','Sí','APTO','Dunas rojas de Sossusvlei con sombras largas.'],
 24:['Probable alta','Alta','Sí','Sí','APTO CON OBSERVACIONES','Table Mountain sobre la ciudad. Negro de 0,30 s al final (21,45–21,76 s): recortar el cierre.'],
 25:['Probable media','Alta','Sí','Sí','APTO CON OBSERVACIONES','Mezquita palaciega con jardín y fuente; morisco, coherente con Marrakech. Sin icono inequívoco.'],
 26:['Probable alta','Alta','Sí','Sí','APTO','Leones en sabana al atardecer; fauna real en movimiento.'],
 27:['Probable alta','Alta','Sí','Sí','APTO','Cataratas Victoria desde balneario con barcos; coherente.'],
 28:['Probable alta','Alta','Sí','Sí','APTO','Pirámides de Guiza con camellos; reconocible.'],
 29:['Probable alta','Alta','Sí','Sí','APTO CON OBSERVACIONES','Playa tropical con palmeras y hamacas; coherente con Zanzíbar. Bitrate muy alto (21,7 Mbps): derivar.'],
 30:['Probable media','Alta','Sí','Sí','APTO CON OBSERVACIONES','Baobabs al atardecer en sabana; coherente. Dif. baja: plano casi fijo salvo la luz.'],
 31:['Probable alta','Alta','Sí','Sí','APTO','Templo/pagoda de Kioto con cerezos y visitante.'],
 32:['Probable alta','Alta','Sí','Sí','APTO','Templos balineses junto al agua (Ulun Danu).'],
 33:['Probable alta','Alta','Sí','Sí','APTO','Burj Khalifa y skyline de Dubái.'],
 34:['Probable alta','Alta','Sí','Sí','APTO','Taj Mahal frontal, reconocible.'],
 35:['Probable alta','Alta','Sí','Sí','APTO','Karsts de Ha Long con barco; coherente.'],
 36:['Probable alta','Alta','Sí','Sí','APTO','El Tesoro de Petra en el cañón; curva de cámara entre muestras.'],
 37:['Probable alta','Alta','Sí','Sí','APTO CON OBSERVACIONES','Calle de Tokio con letreros japoneses y tráfico. Recorte 1620×1080 (3:2): normalizar al derivar. Dif. baja (plano fijo con tráfico).'],
 38:['Probable media','Media','Sí','Sí','APTO CON OBSERVACIONES','Monte nevado tras nubes; coherente con Fuji, sin icono inequívoco. Muestra final casi tapada por nubes. Dif. más baja de los 50 (7,38).'],
 39:['Probable alta','Alta','Sí','Sí','APTO','Gran Muralla sobre lomas verdes; movimiento de cámara.'],
 40:['Probable alta','Alta','Sí','Sí','APTO','Ópera de Sídney y Harbour Bridge con sendero y gente.'],
 41:['Probable media','Alta','Sí','Sí','APTO CON OBSERVACIONES','Fiordo con montañas boscosas y agua; coherente con Milford Sound. Cielo cubierto en las muestras.'],
 42:['Probable alta','Alta','Sí','Sí','APTO','Playa tropical con palmeras sobre la orilla; coherente con Bora Bora.'],
 43:['Probable alta','Media','Sí','Sí','APTO CON OBSERVACIONES','Arrecife submarino con corales y peces de colores. Tono verdoso/oscuro propio del agua.'],
 44:['Probable alta','Alta','Sí','Sí','APTO','Uluru al fondo con carretera y vehículo en movimiento.'],
 45:['Probable alta','Alta','Sí','Sí','APTO','Skyline de Estambul con Torre Gálata y ferry en movimiento.'],
 46:['Probable alta','Alta','Sí','Sí','APTO','Desfiladeros rojizos de Wadi Rum con arriero y camellos.'],
 47:['Probable alta','Alta','Sí','Sí','APTO','Torres de Angkor Wat sobre el lago al atardecer.'],
 48:['Probable alta','Alta','Sí','Sí','APTO','Pueblo costero nevado con secaderos de pescado (Reine/Lofoten).'],
 49:['Probable alta','Alta','Sí','Sí','APTO','Atolón con resort y muelle sobre laguna turquesa.'],
 50:['Probable alta','Alta','Sí','Sí','APTO','Valle de Yosemite con El Capitán y el río Merced.'],
};
const mb = (b) => (b / 1048576).toFixed(1);
const fpsNum = (fps) => { if (!fps) return 's/d'; const [n, d] = String(fps).split('/').map(Number); if (!d || !n) return String(fps); const v = n / d; return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, ''); };
const orient = (w, h) => (w > h ? 'Horizontal 16:9' : w === h ? 'Cuadrada' : 'Vertical');
rows.sort((a, b) => a.destinoId - b.destinoId);
let md = '## Anexo — Matriz de los 50 destinos\n\n';
md += '| ID | Destino | Archivo | Dur. | Resolución (orient.) | fps | Tam. | Audio | Movim. | Correspondencia visual | Calidad | Previa | Inmersión | Categoría | Observaciones |\n';
md += '|---:|---|---|---:|---|---:|---:|:---:|---:|---|---|:---:|:---:|---|---|\n';
const counts = {};
for (const r of rows) {
  const v = V[r.destinoId];
  if (!v) throw new Error('falta inspección visual: ' + r.destinoId);
  counts[v[4]] = (counts[v[4]] || 0) + 1;
  const m = motBy.get(r.relPath);
  md += `| ${r.destinoId} | ${r.destinoNombre} | \`${r.relPath.split('\\').pop()}\` (${r.relPath.split('\\')[1]}) | ${r.formatDurationS} s | ${r.width}×${r.height} (${orient(r.width, r.height)}) | ${fpsNum(r.fps)} | ${mb(r.bytes)} MB | ${r.audioCodec ?? '—'} | ${m?.frameDiffYAVG ?? 's/d'} | ${v[0]} | ${v[1]} | ${v[2]} | ${v[3]} | **${v[4]}** | ${v[5]} |\n`;
}
console.log('conteos:', JSON.stringify(counts), 'total:', Object.values(counts).reduce((a, b) => a + b, 0));
writeFileSync('evidencia-auditoria-visual-videos/anexo-matriz.md', md);
