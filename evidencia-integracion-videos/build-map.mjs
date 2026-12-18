import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// Mapa de correspondencia QUIRÚRGICO: destino oficial ↔ archivo original.
// Se construye desde el inventario (nombre de archivo + carpeta continental)
// y una tabla EXPLÍCITA de equivalencias de nombre. Nada se asigna por orden.

const CATALOGO = JSON.parse(readFileSync('evidencia-videos-reales/inventario-correspondencia.json', 'utf8').replace(/^\uFEFF/, ''));

const CONTINENTE = { africa: 'África', america: 'América', asia: 'Asia', europa: 'Europa', oceania: 'Oceanía' };

// Equivalencias explícitas y documentadas (archivo → ID oficial).
// El nombre del archivo NO se convierte automáticamente en el destino:
// cada una de estas entradas se aprueba aquí, una a una.
const EQUIVALENCIAS = {
  'atlas destino\\america\\punta cana.mp4': 1,
  'atlas destino\\america\\Santo domingo.mp4': 2,
  'atlas destino\\america\\samana.mp4': 3,
  'atlas destino\\america\\rio de janeiro.mp4': 4,
  'atlas destino\\america\\machu pichu.mp4': 5,
  'atlas destino\\america\\nueva york.mp4': 6,
  'atlas destino\\america\\banff.mp4': 7,
  'atlas destino\\america\\patagonia.mp4': 8,
  'atlas destino\\america\\cataratas del iguazu.mp4': 9,
  'atlas destino\\america\\desierto de atacama.mp4': 10,
  'atlas destino\\america\\salar de uyuni.mp4': 11,
  'atlas destino\\america\\torres del paine.mp4': 12,
  'atlas destino\\europa\\roma.mp4': 13,
  'atlas destino\\europa\\santorini.mp4': 14,
  'atlas destino\\europa\\paris.mp4': 15,
  'atlas destino\\europa\\alpes suizos.mp4': 16,
  'atlas destino\\europa\\venecia.mp4': 17,
  'atlas destino\\europa\\skogafoss.mp4': 18,
  'atlas destino\\europa\\barcelona.mp4': 19,
  'atlas destino\\europa\\costa de amalfitana.mp4': 20, // «Costa de Amalfitana» → Costa Amalfitana
  'atlas destino\\europa\\diamond beach.mp4': 21, // Islandia – Diamond Beach
  'atlas destino\\europa\\capadocia.mp4': 22,
  'atlas destino\\africa\\sossusvlei.mp4': 23,
  'atlas destino\\africa\\ciudad del cabo.mp4': 24,
  'atlas destino\\africa\\marrakech.mp4': 25,
  'atlas destino\\africa\\serengeti.mp4': 26,
  'atlas destino\\africa\\cataratas victoria.mp4': 27,
  'atlas destino\\africa\\guiza.mp4': 28,
  'atlas destino\\africa\\zanzibar.mp4': 29,
  'atlas destino\\africa\\avenida de baobabs.mp4': 30, // → Avenida de los Baobabs
  'atlas destino\\asia\\kioto.mp4': 31,
  'atlas destino\\asia\\bali.mp4': 32,
  'atlas destino\\asia\\dubai.mp4': 33,
  'atlas destino\\asia\\taj mahal.mp4': 34,
  'atlas destino\\asia\\bahia de ha long.mp4': 35,
  'atlas destino\\asia\\petra.mp4': 36,
  'atlas destino\\asia\\tokio.mp4': 37,
  'atlas destino\\asia\\monte fuji.mp4': 38,
  'atlas destino\\asia\\gran muralla china.mp4': 39,
  'atlas destino\\oceania\\sidney.mp4': 40, // → Sídney
  'atlas destino\\oceania\\milford sounds.mp4': 41, // → Milford Sound
  'atlas destino\\oceania\\bora bora.mp4': 42,
  'atlas destino\\oceania\\gran arrecife de coral.mp4': 43, // → Gran Barrera de Coral
  'atlas destino\\oceania\\uluru.mp4': 44,
  'atlas destino\\europa\\estanbul.mp4': 45, // ERRATA del archivo → Estambul
  'atlas destino\\asia\\wadi rum.mp4': 46,
  'atlas destino\\asia\\angkor wat.mp4': 47,
  'atlas destino\\europa\\islas lofoten.mp4': 48,
  'atlas destino\\asia\\maldivas.mp4': 49,
  'atlas destino\\america\\parque nacional del yosemite.mp4': 50, // → Parque Nacional de Yosemite
};

const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = (s) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

if (Object.keys(EQUIVALENCIAS).length !== 50) throw new Error('la tabla debe tener 50 entradas');
const usados = new Map();
const mapa = [];
for (const [rel, id] of Object.entries(EQUIVALENCIAS)) {
  const inv = CATALOGO.find((r) => r.relPath === rel);
  if (!inv) throw new Error('archivo no presente en el inventario: ' + rel);
  if (inv.destinoId !== id) throw new Error(`el inventario asigna ${rel} a ${inv.destinoId}, la tabla dice ${id}`);
  if (usados.has(id)) throw new Error('destino duplicado: ' + id);
  usados.set(id, rel);
  const nombreArchivo = rel.split('\\').pop();
  const base = fold(nombreArchivo.replace(/\.mp4$/i, ''));
  const nombreFold = fold(inv.destinoNombre);
  const coincidencia = base === nombreFold ? 'exacta' : 'equivalencia';
  const continente = CONTINENTE[rel.split('\\')[1]];
  if (!continente) throw new Error('continente desconocido en ' + rel);
  mapa.push({
    destinoId: id,
    destinoNombre: inv.destinoNombre,
    continente,
    carpetaOriginal: rel.split('\\')[1],
    nombreArchivo,
    rutaOriginal: 'C:\\Users\\Magnaurys J\\Downloads\\atlas destino\\' + rel,
    rutaRelativaOriginal: rel,
    recursoId: `atlas-${String(id).padStart(2, '0')}-${slug(inv.destinoNombre)}`,
    slug: slug(inv.destinoNombre),
    coincidencia,
    duracionS: inv.formatDurationS,
    ancho: inv.width,
    alto: inv.height,
    dps: inv.fps,
    bytes: inv.bytes,
    audio: inv.audioCodec ?? null,
  });
}
mapa.sort((a, b) => a.destinoId - b.destinoId);
if (mapa.length !== 50) throw new Error('faltan destinos');
if (new Set(mapa.map((m) => m.destinoNombre)).size !== 50) throw new Error('nombres repetidos');
if (new Set(mapa.map((m) => m.nombreArchivo)).size !== 50) throw new Error('archivos repetidos');

mkdirSync('evidencia-integracion-videos', { recursive: true });
writeFileSync('evidencia-integracion-videos/mapa-correspondencia.json', JSON.stringify(mapa, null, 2) + '\n');

const cabecera = `/**
 * MANIFIESTO ÚNICO DE VÍDEOS REALES — Atlas de Luz (Misión 13).
 *
 * ARCHIVO GENERADO por \`evidencia-integracion-videos/build-map.mjs\`.
 * No editar a mano: cambia el mapa y vuelve a generarlo.
 *
 * Cada fila une un ID oficial del catálogo con UN archivo original concreto
 * (nombre exacto y carpeta continental). La vista previa y la inmersión de un
 * destino se generan SIEMPRE del mismo original. No hay búsquedas por nombre
 * aproximado en tiempo de ejecución: el motor consulta este manifiesto por ID.
 *
 * Las equivalencias de nombre (errata \`estanbul.mp4\`, «Costa de Amalfitana»,
 * «milford sounds», etc.) están aprobadas una a una en el mapa fuente.
 *
 * Procedencia: el propietario certifica la aptitud visual (dic. 2026). Autor,
 * fuente y licencia NO están documentados en los archivos; la publicación
 * sigue pendiente de resolver los derechos de uso.
 *
 * Estado: \`integrated\` = derivados generados y reproducibles en local.
 */
import type { MediaKinds } from '../core/destino';

export type CoincidenciaNombre = 'exacta' | 'equivalencia';
export type EstadoProcesamiento = 'pendiente' | 'derivado' | 'integrated';

export interface VideoRealEntry {
  /** ID oficial del catálogo (1..50). */
  readonly destinoId: number;
  /** Nombre oficial exacto del destino. */
  readonly destinoNombre: string;
  /** Continente oficial. */
  readonly continente: 'América' | 'Europa' | 'África' | 'Asia' | 'Oceanía';
  /** Nombre exacto del MP4 original (sin ruta). */
  readonly archivoOriginal: string;
  /** Carpeta continental del original (africa, america, asia, europa, oceania). */
  readonly carpetaOriginal: string;
  /** Identificador estable del recurso. */
  readonly recursoId: string;
  /** Cómo se aprobó la correspondencia archivo → destino. */
  readonly coincidencia: CoincidenciaNombre;
  /** Duración del original en segundos. */
  readonly duracionS: number;
  /** Estado del procesamiento de derivados. */
  readonly estado: EstadoProcesamiento;
  /** Rutas de los derivados (ambos proceden del mismo original). */
  readonly media: MediaKinds;
}

export const VIDEOS_REALES: readonly VideoRealEntry[] = [
`;

const filas = mapa
  .map((m) => {
    const base = `media/atlas/videos/${m.slug}`;
    return `  {
    destinoId: ${m.destinoId},
    destinoNombre: ${JSON.stringify(m.destinoNombre)},
    continente: ${JSON.stringify(m.continente)},
    archivoOriginal: ${JSON.stringify(m.nombreArchivo)},
    carpetaOriginal: ${JSON.stringify(m.carpetaOriginal)},
    recursoId: ${JSON.stringify(m.recursoId)},
    coincidencia: ${JSON.stringify(m.coincidencia)},
    duracionS: ${m.duracionS},
    estado: 'integrated',
    media: {
      loopUrl: ${JSON.stringify(base + '/preview.mp4')},
      immersiveUrl: ${JSON.stringify(base + '/immersive/index.m3u8')},
      posterUrl: ${JSON.stringify(base + '/poster.jpg')},
      durationS: ${m.duracionS},
    },
  },`;
  })
  .join('\n');

const pie = `];

const byId = new Map<number, VideoRealEntry>(VIDEOS_REALES.map((v) => [v.destinoId, v]));

/** Única vía de asociación ID oficial → vídeo real. */
export function videoRealFor(destinoId: number): VideoRealEntry | undefined {
  return byId.get(destinoId);
}

/** IDs con vídeo real en orden de catálogo. */
export function idsConVideoReal(): number[] {
  return VIDEOS_REALES.map((v) => v.destinoId);
}
`;

writeFileSync('src/app/pages/seccion3/atlas/data/videos-reales.data.ts', cabecera + filas + '\n' + pie);
console.log('mapa:', mapa.length, '| exactas:', mapa.filter((m) => m.coincidencia === 'exacta').length, '| equivalencias:', mapa.filter((m) => m.coincidencia === 'equivalencia').length);
