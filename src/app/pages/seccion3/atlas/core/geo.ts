/**
 * Conversión única lat/lng → vector 3D (contrato §2, Misión 07).
 * +Y norte · lat 0 / lon 0 → +Z · 90°E → +X.
 * Pura: sin Three, sin Angular, sin DOM.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG = Math.PI / 180;

/** `true` si lat/lng están en rango y son finitos. */
export function isValidLatLng(latDeg: number, lonDeg: number): boolean {
  return (
    Number.isFinite(latDeg) &&
    Number.isFinite(lonDeg) &&
    latDeg >= -90 &&
    latDeg <= 90 &&
    lonDeg >= -180 &&
    lonDeg <= 180
  );
}

/** Vector unitario (o de radio `radius`) para unas coordenadas geográficas. */
export function latLngToVec3(latDeg: number, lonDeg: number, radius = 1): Vec3 {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.sin(lon) * radius,
    y: Math.sin(lat) * radius,
    z: cosLat * Math.cos(lon) * radius,
  };
}
