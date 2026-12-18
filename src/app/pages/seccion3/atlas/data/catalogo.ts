/**
 * Acceso centralizado y consultas del catálogo oficial (Fase 4).
 * Capa pura (sin Angular, sin Three): usa la conversión geográfica y el
 * motor solar ya existentes para resolver posición, zona y contexto de luz.
 */
import type { Destino, SolarState } from '../core/destino';
import type { Vec3 } from '../core/geo';
import { latLngToVec3 } from '../core/geo';
import { solarPosition } from '../core/solar-engine';
import { DESTINOS } from './destinos.data';
import { mediaFor } from './media-manifest.data';

const byId = new Map<number, Destino>();
for (const d of DESTINOS) byId.set(d.id, d);

/** Los 50 destinos oficiales, en el orden del XLSX. */
export const CATALOGO: readonly Destino[] = DESTINOS;

/** Resuelve un destino por su ID oficial (1..50); `undefined` si no existe. */
export function getDestino(id: number): Destino | undefined {
  return byId.get(id);
}

/** Posición sobre la esfera con la conversión compartida aprobada. */
export function destinoPosition(id: number, radius = 1): Vec3 | undefined {
  const d = byId.get(id);
  return d ? latLngToVec3(d.lat, d.lon, radius) : undefined;
}

/** Zona horaria IANA del destino. */
export function destinoTimeZone(id: number): string | undefined {
  return byId.get(id)?.tz;
}

/** Contexto solar del destino en un instante, con el motor solar existente. */
export function destinoSolarState(id: number, instant: Date): SolarState | undefined {
  const d = byId.get(id);
  return d ? solarPosition(d.lat, d.lon, d.tz, instant) : undefined;
}

/** Destinos de una región oficial (América, Europa, África, Asia, Oceanía). */
export function destinosByRegion(region: string): readonly Destino[] {
  return DESTINOS.filter((d) => d.region === region);
}

/** Destinos sin reproducción real integrada (catalogados solo). */
export function destinosSinVideo(): readonly Destino[] {
  return DESTINOS.filter((d) => mediaFor(d.id) === undefined);
}

/**
 * Fase 2: destinos oficiales de un país (campo `pais` del catálogo, coincidencia exacta).
 * Fuente de verdad del nivel PAÍS: nunca inventa destinos ni coordenadas.
 */
export function destinosByPais(pais: string): readonly Destino[] {
  return DESTINOS.filter((d) => d.pais === pais);
}
