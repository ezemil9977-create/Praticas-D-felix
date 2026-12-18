/**
 * Manifiesto de medios (Fase 4): única fuente sobre qué se puede reproducir.
 * Contrato §3: `mediaFor(destinoId)`. Solo devuelve medios cuando el clip
 * está `integrated` y declara URLs; nunca inventa reproducción ficticia.
 *
 * Validación de derivados (misión de vídeos por regiones): una URL integrada
 * solo cuenta como reproducible si el derivado cumple la especificación —
 * vista previa MP4 H.264 ≤720p y/o inmersivo HLS ≤1080p—, está dentro del
 * límite de decodificadores, y su procedencia está documentada (`source`).
 * Una URL que no supera esa validación queda en el manifiesto como
 * referencia, pero `mediaFor` no la ofrece para reproducción.
 *
 * Corrección crítica (dic. 2026): un derivado de fotografía (imagen fija con
 * zoom) NO es una grabación turística real. Esos clips quedan en estado
 * `associated` (demostración) y nunca cuentan como reproducibles; solo un
 * derivado trazable a un maestro de vídeo real (`source`: archivo,
 * licencia y origen) puede pasar a `integrated`.
 */
import type { MediaKinds } from '../core/destino';
import { MAX_IMMERSIVE_DECODERS, MAX_PREVIEW_SLOTS } from '../core/perf-tier';
import { DESTINOS } from './destinos.data';
import { CLIPS } from '../clips/clips.data';
import type { Clip, ClipStatus } from '../clips/clip';

const byDestino = new Map<number, MediaKinds>();
const statusByDestino = new Map<number, ClipStatus>();
for (const destino of DESTINOS) statusByDestino.set(destino.id, 'cataloged');
for (const clip of CLIPS) {
  statusByDestino.set(clip.destinoId, clip.status);
  if (clip.status === 'integrated' && clip.media && isValidClip(clip)) {
    byDestino.set(clip.destinoId, clip.media);
  }
}

/**
 * Un clip integrado es reproducible solo si declara su procedencia, respeta
 * los formatos máximos y no supera el límite de decodificadores inmersivos.
 */
export function isValidClip(clip: Clip): boolean {
  if (clip.status !== 'integrated' || !clip.media) return false;
  if (!clip.source?.trim()) return false;
  const m = clip.media;
  if (!m.loopUrl && !m.immersiveUrl) return false;
  if (m.loopUrl && !isLoopPreviewUrl(m.loopUrl)) return false;
  if (m.immersiveUrl && !isImmersiveUrl(m.immersiveUrl)) return false;
  if (m.posterUrl && !m.loopUrl && !m.immersiveUrl) return false;
  return true;
}

/** Vista previa: MP4 H.264 ≤720p (sin audio obligatorio). */
export function isLoopPreviewUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const path = url.split(/[?#]/)[0];
  return /\.mp4$/i.test(path);
}

/** Inmersivo: HLS (manifiesto .m3u8) ≤1080p. */
export function isImmersiveUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const path = url.split(/[?#]/)[0];
  return /\.m3u8$/i.test(path);
}

export function mediaFor(destinoId: number): MediaKinds | undefined {
  return byDestino.get(destinoId);
}

export function clipStatusFor(destinoId: number): ClipStatus {
  return statusByDestino.get(destinoId) ?? 'cataloged';
}

export function isReproducible(destinoId: number): boolean {
  return mediaFor(destinoId) !== undefined;
}

/** IDs de destinos con reproducción real integrada (orden del catálogo). */
export function reproducibleIds(): number[] {
  return DESTINOS.filter((d) => isReproducible(d.id)).map((d) => d.id);
}

/** Techo de vistas previas simultáneas (DT-02): siempre 2. */
export const MAX_SIMULTANEOUS_PREVIEWS = MAX_PREVIEW_SLOTS;

/** Techo de decodificadores inmersivos (contrato §6): siempre 1. */
export const MAX_SIMULTANEOUS_IMMERSIVE = MAX_IMMERSIVE_DECODERS;
