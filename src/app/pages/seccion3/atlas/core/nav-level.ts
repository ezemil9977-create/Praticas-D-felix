/**
 * Nivel jerárquico de navegación (Fase 2): MUNDO → PAÍS → DESTINO.
 *
 * Lógica pura y sin Three/Angular: centro y distancia de acercamiento de un
 * país a partir de su geometría real (más el respaldo por catálogo cuando la
 * geometría 50 m no trae el país, p. ej. Maldivas). El motor consume estos
 * valores con el `focusOn` existente: mismo renderer, mismo bucle único.
 */
import type { Destino } from './destino';

export type NavLevel = 'world' | 'country';

/** Forma mínima de un país para calcular su centro/distancia (compatible con CountryShape). */
export interface NavCountryShape {
  labelLat: number;
  labelLng: number;
  polygons: [number, number][][];
}

/** Distancias de cámara del nivel país (unidades de esfera unitaria). */
export const COUNTRY_MIN_DISTANCE = 1.45;
export const COUNTRY_MAX_DISTANCE = 2.8;

/**
 * Centroide simple de destinos del catálogo (respaldo cuando no hay
 * geometría del país). Media de lat/lon: suficiente como centro de
 * encuadre; no se usa para selección por territorio.
 */
export function catalogCentroid(destinos: readonly Destino[]): { lat: number; lng: number } | null {
  if (destinos.length === 0) return null;
  let lat = 0;
  let lng = 0;
  for (const d of destinos) {
    lat += d.lat;
    lng += d.lon;
  }
  return { lat: lat / destinos.length, lng: lng / destinos.length };
}

/** Ángulo (rad) entre dos puntos lat/lon sobre la esfera unitaria. */
function angularDistanceRad(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  let dLon = (lon2 - lon1) * toRad;
  // Normaliza el salto de antimeridiano a [-π, π].
  while (dLon > Math.PI) dLon -= Math.PI * 2;
  while (dLon < -Math.PI) dLon += Math.PI * 2;
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * Math.asin(Math.min(1, Math.sqrt(Math.max(0, s))));
}

/** Radio angular máximo (rad) del país visto desde su punto de etiqueta. */
export function countryAngularRadius(shape: NavCountryShape): number {
  let max = 0;
  for (const ring of shape.polygons) {
    for (const [lng, lat] of ring) {
      const a = angularDistanceRad(shape.labelLat, shape.labelLng, lat, lng);
      if (a > max) max = a;
    }
  }
  return max;
}

/**
 * Distancia de cámara para presentar el país cómodamente, sin aplastar la
 * esfera. Crece con el radio angular (rad): un país pequeño se acerca al
 * mínimo (1,45) y un territorio extenso se aleja hasta el máximo (2,8).
 * El tramo 0–0,6 rad cubre desde un país pequeño hasta Rusia/Canadá/China;
 * por encima se satura en el máximo. La rueda sigue libre desde ahí.
 */
export function countryDistanceFromRadius(angularRadiusRad: number): number {
  const t = Math.min(1, Math.max(0, angularRadiusRad / 0.6));
  return COUNTRY_MIN_DISTANCE + (COUNTRY_MAX_DISTANCE - COUNTRY_MIN_DISTANCE) * t;
}

/** Distancia de acercamiento a un país desde su geometría real. */
export function countryZoomDistance(shape: NavCountryShape): number {
  return countryDistanceFromRadius(countryAngularRadius(shape));
}

/**
 * Respaldo sin geometría: encuadre desde los destinos oficiales del país
 * (centroide + dispersión máxima), con la misma fórmula de distancia.
 */
export function catalogCountryFrame(
  destinos: readonly Destino[]
): { lat: number; lng: number; distance: number } | null {
  const center = catalogCentroid(destinos);
  if (!center) return null;
  let radius = 0;
  for (const d of destinos) {
    radius = Math.max(radius, angularDistanceRad(center.lat, center.lng, d.lat, d.lon));
  }
  // Al menos el radio de un país pequeño: un solo destino no es un punto.
  radius = Math.max(radius, 0.06);
  return { lat: center.lat, lng: center.lng, distance: countryDistanceFromRadius(radius) };
}
