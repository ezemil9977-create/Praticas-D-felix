import { latLngToVec3 } from '../core/geo';
import type { Vec3 } from '../core/geo';

/**
 * Datos cartográficos procesados (Misión 10.2 §3-4).
 * Fuente: Natural Earth Admin 0 Countries (10m y 50m), procesados offline.
 * Ver INFORME_MISION_10_2 §2-4 para versión, licencia y criterios.
 * Formato compacto: { n (es), a (original), iso, lx, ly, r (labelrank), sr (scalerank), p: polígonos [ [lng,lat], ... ] }.
 * Cada polígono es el anillo exterior; los huecos (lagos) no se representan
 * como frontera (no son fronteras internacionales).
 */
export interface CountryShape {
  /** Nombre en español (NAME_ES de Natural Earth). */
  nameEs: string;
  /** Nombre original de la fuente (NAME). */
  name: string;
  /** Código ISO A3 cuando existe. */
  iso: string | null;
  /** Coordenada de etiqueta de la fuente (LABEL_X, LABEL_Y). */
  labelLng: number;
  labelLat: number;
  /** Rango de etiqueta de la fuente (menor = más importante). */
  labelRank: number;
  /** Rango de escala de la fuente. */
  scaleRank: number;
  /** Anillos exteriores por polígono (coordenadas [lng, lat]). */
  polygons: [number, number][][];
}

export interface CountrySet {
  source: string;
  features: CountryShape[];
  /** Puntos totales de frontera (coste medido). */
  points: number;
}

interface RawFeature {
  n?: string;
  a?: string;
  iso?: string | null;
  lx?: number;
  ly?: number;
  r?: number;
  sr?: number;
  p?: [number, number][][];
}

/** Valida y normaliza el JSON compacto; descarta entradas sin geometría válida. */
export function parseCountrySet(json: unknown): CountrySet | null {
  if (!json || typeof json !== 'object') return null;
  const raw = json as { source?: unknown; feats?: unknown };
  if (!Array.isArray(raw.feats)) return null;
  const features: CountryShape[] = [];
  let points = 0;
  for (const item of raw.feats as RawFeature[]) {
    if (!item || typeof item !== 'object') continue;
    const nameEs = typeof item.n === 'string' && item.n ? item.n : null;
    const name = typeof item.a === 'string' && item.a ? item.a : nameEs;
    if (!nameEs || !name) continue;
    const lx = Number(item.lx ?? 0);
    const ly = Number(item.ly ?? 0);
    if (!Number.isFinite(lx) || !Number.isFinite(ly)) continue;
    if (!Array.isArray(item.p) || item.p.length === 0) continue;
    const polygons: [number, number][][] = [];
    for (const ring of item.p) {
      if (!Array.isArray(ring) || ring.length < 3) continue;
      const clean: [number, number][] = [];
      for (const pt of ring) {
        if (!Array.isArray(pt) || pt.length < 2) continue;
        const lng = Number(pt[0]);
        const lat = Number(pt[1]);
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
        // Fuera de rango = dato inválido; se descarta el punto, no el país.
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
        clean.push([lng, lat]);
      }
      if (clean.length >= 3) {
        polygons.push(clean);
        points += clean.length;
      }
    }
    if (polygons.length === 0) continue;
    features.push({
      nameEs,
      name,
      iso: typeof item.iso === 'string' && item.iso && item.iso !== '-99' ? item.iso : null,
      labelLng: lx,
      labelLat: ly,
      labelRank: Number.isFinite(Number(item.r)) ? Number(item.r) : 9,
      scaleRank: Number.isFinite(Number(item.sr)) ? Number(item.sr) : 9,
      polygons,
    });
  }
  if (features.length === 0) return null;
  return {
    source: typeof raw.source === 'string' ? raw.source : 'natural-earth',
    features,
    points,
  };
}

/** Puntos 3D de un anillo a un radio dado, subdivididos si un salto supera ~4°. */
export function ringToVec3(ring: [number, number][], radius: number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i < ring.length; i++) {
    const [lng, lat] = ring[i];
    const [lng2, lat2] = ring[(i + 1) % ring.length];
    out.push(latLngToVec3(lat, lng, radius));
    // Subdivisión angular para que la cuerda no corte la esfera ni cruce océanos.
    let dlng = lng2 - lng;
    if (dlng > 180) dlng -= 360;
    if (dlng < -180) dlng += 360;
    const dlat = lat2 - lat;
    const steps = Math.max(0, Math.ceil(Math.max(Math.abs(dlng), Math.abs(dlat)) / 4));
    for (let s = 1; s <= steps; s++) {
      const t = s / (steps + 1);
      out.push(latLngToVec3(lat + dlat * t, lng + dlng * t, radius));
    }
  }
  return out;
}

/**
 * Prueba de punto en polígono (ray casting sobre lng/lat, anillo exterior).
 * Suficiente para selección básica por clic; no es un motor GIS.
 * Maneja huecos no: solo el anillo exterior (los lagos no cambian el país).
 */
export function pointInCountry(lng: number, lat: number, country: CountryShape): boolean {
  for (const ring of country.polygons) {
    if (pointInRing(lng, lat, ring)) return true;
  }
  return false;
}

function pointInRing(lng: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Foto corta para la etiqueta larga: abrevia sin perder el nombre completo guardado. */
export function shortLabel(name: string, max = 18): string {
  if (name.length <= max) return name;
  const words = name.split(/\s+/);
  // Abreviaturas geográficas habituales en español.
  const abbrev: Record<string, string> = {
    República: 'Rep.',
    Estados: 'EE.',
    Unidos: 'UU.',
    Democrática: 'Dem.',
    Popular: 'Pop.',
    Federación: 'Fed.',
    Estado: 'Edo.',
  };
  const mapped = words.map((w) => abbrev[w] ?? w);
  const joined = mapped.join(' ');
  if (joined.length <= max + 4) return joined;
  return `${joined.slice(0, max - 1).trim()}…`;
}
