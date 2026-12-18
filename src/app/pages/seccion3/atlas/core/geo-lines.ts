/**
 * Líneas de referencia geográfica (Misión 10.2 §5).
 * Valores centrales: trópicos ±23.44°, círculos polares ±66.56° (apartados
 * documentados ahí; aquí solo se definen y se reutilizan).
 * Puro: sin Three, sin Angular, sin DOM. Usa geo.ts (latLngToVec3).
 */
import { latLngToVec3 } from './geo';
import type { Vec3 } from './geo';

/** Latitud del Trópico de Cáncer (aproximada, documentada). */
export const TROPIC_OF_CANCER_LAT = 23.44;
/** Latitud del Trópico de Capricornio (aproximada, documentada). */
export const TROPIC_OF_CAPRICORN_LAT = -23.44;
/** Latitud del Círculo Polar Ártico (aproximada, documentada). */
export const ARCTIC_CIRCLE_LAT = 66.56;
/** Latitud del Círculo Polar Antártico (aproximada, documentada). */
export const ANTARCTIC_CIRCLE_LAT = -66.56;
/** Ecuador: latitud 0. */
export const EQUATOR_LAT = 0;
/** Meridiano de Greenwich: longitud 0. */
export const GREENWICH_LNG = 0;
/** Antimeridiano: longitud 180. */
export const ANTIMERIDIAN_LNG = 180;

export type GeoLineId =
  | 'equator'
  | 'cancer'
  | 'capricorn'
  | 'arctic'
  | 'antarctic'
  | 'greenwich'
  | 'antimeridian';

export interface GeoLineDef {
  id: GeoLineId;
  /** Nombre visible en español. */
  name: string;
  /** Etiqueta con el valor, p. ej. «23.44° N». */
  valueLabel: string;
  /** Coordenada fija (latitud o longitud). */
  value: number;
  /** kind: parallel = latitud constante; meridian = longitud constante. */
  kind: 'parallel' | 'meridian';
  /** Longitud de anclaje de la etiqueta (para paralelos). */
  labelLng: number;
  /** Latitud de anclaje de la etiqueta (para meridianos). */
  labelLat: number;
}

export const GEO_LINES: readonly GeoLineDef[] = [
  { id: 'equator', name: 'Ecuador', valueLabel: '0°', value: EQUATOR_LAT, kind: 'parallel', labelLng: 0, labelLat: 0 },
  { id: 'cancer', name: 'Trópico de Cáncer', valueLabel: '23.44° N', value: TROPIC_OF_CANCER_LAT, kind: 'parallel', labelLng: -30, labelLat: TROPIC_OF_CANCER_LAT },
  { id: 'capricorn', name: 'Trópico de Capricornio', valueLabel: '23.44° S', value: TROPIC_OF_CAPRICORN_LAT, kind: 'parallel', labelLng: 120, labelLat: TROPIC_OF_CAPRICORN_LAT },
  { id: 'arctic', name: 'Círculo Polar Ártico', valueLabel: '66.56° N', value: ARCTIC_CIRCLE_LAT, kind: 'parallel', labelLng: -60, labelLat: ARCTIC_CIRCLE_LAT },
  { id: 'antarctic', name: 'Círculo Polar Antártico', valueLabel: '66.56° S', value: ANTARCTIC_CIRCLE_LAT, kind: 'parallel', labelLng: 60, labelLat: ANTARCTIC_CIRCLE_LAT },
  { id: 'greenwich', name: 'Meridiano de Greenwich', valueLabel: '0°', value: GREENWICH_LNG, kind: 'meridian', labelLng: GREENWICH_LNG, labelLat: 20 },
  { id: 'antimeridian', name: 'Antimeridiano', valueLabel: '180°', value: ANTIMERIDIAN_LNG, kind: 'meridian', labelLng: ANTIMERIDIAN_LNG, labelLat: -20 },
];

export function geoLineById(id: GeoLineId): GeoLineDef {
  return GEO_LINES.find((l) => l.id === id) ?? GEO_LINES[0];
}

/** Longitudes de los meridianos de grilla para un intervalo dado. */
export function gridMeridians(stepDeg: number): number[] {
  const step = stepDeg > 0 ? stepDeg : 30;
  const out: number[] = [];
  for (let lng = -180 + step; lng < 180; lng += step) {
    if (lng === 0 || lng === 180 || lng === -180) continue;
    out.push(lng);
  }
  return out;
}

/** Latitudes de los paralelos de grilla para un intervalo dado (sin 0). */
export function gridParallels(stepDeg: number): number[] {
  const step = stepDeg > 0 ? stepDeg : 30;
  const out: number[] = [];
  for (let lat = -90 + step; lat < 90; lat += step) {
    if (lat === 0) continue;
    out.push(lat);
  }
  return out;
}

/**
 * Puntos 3D (radio dado) de una línea, con subdivisión para que siga la
 * curvatura de la esfera. Sin saltos: una sola vuelta completa.
 */
export function sampleGeoLine(def: GeoLineDef, radius = 1, segments = 180): Vec3[] {
  const pts: Vec3[] = [];
  if (def.kind === 'parallel') {
    for (let i = 0; i <= segments; i++) {
      const lng = -180 + (360 * i) / segments;
      pts.push(latLngToVec3(def.value, lng, radius));
    }
  } else {
    for (let i = 0; i <= segments; i++) {
      const lat = -90 + (180 * i) / segments;
      pts.push(latLngToVec3(lat, def.value, radius));
    }
  }
  return pts;
}

/** Puntos 3D de un meridiano de grilla (longitud constante). */
export function sampleMeridian(lng: number, radius = 1, segments = 120): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= segments; i++) {
    const lat = -90 + (180 * i) / segments;
    pts.push(latLngToVec3(lat, lng, radius));
  }
  return pts;
}

/** Puntos 3D de un paralelo de grilla (latitud constante). */
export function sampleParallel(lat: number, radius = 1, segments = 180): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= segments; i++) {
    const lng = -180 + (360 * i) / segments;
    pts.push(latLngToVec3(lat, lng, radius));
  }
  return pts;
}

/** Posición 3D de la etiqueta de una línea principal. */
export function geoLineLabelAnchor(def: GeoLineDef, radius = 1): Vec3 {
  if (def.kind === 'parallel') return latLngToVec3(def.value, def.labelLng, radius);
  return latLngToVec3(def.labelLat, def.value, radius);
}

/** Polos geográficos. */
export const NORTH_POLE = { id: 'north-pole' as const, name: 'Polo Norte', lat: 90, lng: 0 };
export const SOUTH_POLE = { id: 'south-pole' as const, name: 'Polo Sur', lat: -90, lng: 0 };
