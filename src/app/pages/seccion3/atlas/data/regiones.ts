/**
 * Clasificación geográfica de los 50 destinos en siete regiones.
 *
 * El campo `region` del catálogo oficial se conserva intacto (América,
 * Europa, África, Asia, Oceanía). Esta clasificación derivada separa
 * América en Norte, Central/Caribe y Sur según la posición real de cada
 * destino (coordenadas del catálogo, sin modificarlas); el resto coincide
 * con la región oficial. No altera IDs, nombres, coordenadas ni zonas
 * horarias: solo agrupa para la experiencia por regiones.
 */
import { DESTINOS } from './destinos.data';
import type { Destino } from '../core/destino';

export type GeoRegionId =
  | 'america-norte'
  | 'america-central-caribe'
  | 'america-sur'
  | 'europa'
  | 'africa'
  | 'asia'
  | 'oceania';

export interface GeoRegion {
  id: GeoRegionId;
  /** Nombre visible usado por la experiencia (no sustituye al catálogo). */
  label: string;
}

export const GEO_REGIONS: readonly GeoRegion[] = [
  { id: 'america-norte', label: 'América del Norte' },
  { id: 'america-central-caribe', label: 'América Central y el Caribe' },
  { id: 'america-sur', label: 'América del Sur' },
  { id: 'europa', label: 'Europa' },
  { id: 'africa', label: 'África' },
  { id: 'asia', label: 'Asia' },
  { id: 'oceania', label: 'Oceanía' },
] as const;

/**
 * Región geográfica de un destino, derivada de su región oficial y de su
 * posición. En América: el Caribe (República Dominicana) va a Central/Caribe;
 * México y el istmo quedan en Central; Canadá/Estados Unidos en Norte; el
 * resto al sur del ecuador americano, en Sur.
 */
export function geoRegionOf(destino: Destino): GeoRegionId {
  if (destino.region !== 'América') {
    return destino.region.toLowerCase() === 'europa'
      ? 'europa'
      : destino.region.toLowerCase() === 'áfrica' || destino.region.toLowerCase() === 'africa'
        ? 'africa'
        : destino.region.toLowerCase() === 'asia'
          ? 'asia'
          : 'oceania';
  }
  if (destino.pais === 'República Dominicana') return 'america-central-caribe';
  if (destino.lat >= 23.5) return 'america-norte';
  if (destino.lat >= 7) return 'america-central-caribe';
  return 'america-sur';
}

const byRegion = new Map<GeoRegionId, Destino[]>();
for (const d of DESTINOS) {
  const id = geoRegionOf(d);
  const list = byRegion.get(id) ?? [];
  list.push(d);
  byRegion.set(id, list);
}

/** Destinos de una región geográfica, en el orden del catálogo oficial. */
export function destinosByGeoRegion(id: GeoRegionId): readonly Destino[] {
  return byRegion.get(id) ?? [];
}

/** Las siete regiones con su etiqueta y su lista de destinos. */
export function allGeoRegionsWithDestinations(): readonly { region: GeoRegion; destinos: readonly Destino[] }[] {
  return GEO_REGIONS.map((region) => ({ region, destinos: destinosByGeoRegion(region.id) }));
}
