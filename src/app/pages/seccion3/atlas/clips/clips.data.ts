/**
 * Clips de grabación REAL — 50 destinos (Misión 13, certificación del propietario).
 *
 * Cada clip nace del manifiesto único `videos-reales.data.ts` (generado desde
 * el mapa de correspondencia aprobado uno a uno). La vista previa y la
 * inmersión de un destino proceden del MISMO MP4 original.
 *
 * Procedencia: el propietario certifica la aptitud visual de los 50 vídeos.
 * Autor, fuente y licencia NO están documentados en los archivos originales;
 * la publicación sigue pendiente de resolver los derechos de uso. Por eso el
 * campo `source` lo dice de forma explícita y no inventa atribución alguna.
 *
 * Los antiguos derivados fotográficos (foto fija con zoom) ya no forman parte
 * de la lista de clips: el contenido final es siempre grabación real.
 */
import type { Clip } from './clip';
import { VIDEOS_REALES } from '../data/videos-reales.data';

const procedencia = (archivo: string, carpeta: string): string =>
  `Grabación original «${carpeta}/${archivo}» (carpeta del propietario); ` +
  'aptitud visual certificada por el propietario (dic. 2026); ' +
  'autor, fuente y licencia NO documentados — publicación pendiente de derechos de uso';

export const CLIPS: readonly Clip[] = VIDEOS_REALES.map((v) => ({
  id: `clip-${v.recursoId}`,
  destinoId: v.destinoId,
  title: v.destinoNombre,
  status: 'integrated',
  source: procedencia(v.archivoOriginal, v.carpetaOriginal),
  media: v.media,
}));
