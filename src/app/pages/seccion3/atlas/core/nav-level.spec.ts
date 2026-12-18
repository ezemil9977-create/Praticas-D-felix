import { DESTINOS } from '../data/destinos.data';
import {
  COUNTRY_MAX_DISTANCE,
  COUNTRY_MIN_DISTANCE,
  catalogCentroid,
  catalogCountryFrame,
  countryDistanceFromRadius,
  countryZoomDistance,
} from './nav-level';

describe('Fase 2 · encuadre de país (nav-level)', () => {
  const square = (half: number): [number, number][][] => [
    [
      [-half, -half],
      [half, -half],
      [half, half],
      [-half, half],
    ],
  ];

  it('un país grande se encuadra más lejos que uno pequeño', () => {
    const big = countryZoomDistance({ labelLat: 0, labelLng: 0, polygons: square(30) });
    const small = countryZoomDistance({ labelLat: 0, labelLng: 0, polygons: square(2) });
    expect(big).toBeGreaterThan(small);
    expect(big).toBeLessThanOrEqual(COUNTRY_MAX_DISTANCE);
    expect(small).toBeGreaterThanOrEqual(COUNTRY_MIN_DISTANCE);
  });

  it('acota la distancia al rango del nivel país', () => {
    expect(countryDistanceFromRadius(0)).toBe(COUNTRY_MIN_DISTANCE);
    expect(countryDistanceFromRadius(3)).toBe(COUNTRY_MAX_DISTANCE);
  });

  it('el centroide del catálogo coincide con la media de coordenadas oficiales', () => {
    const españa = DESTINOS.filter((d) => d.pais === 'España');
    const c = catalogCentroid(españa);
    expect(c).toEqual({ lat: españa[0].lat, lng: españa[0].lon });
  });

  it('el respaldo por catálogo devuelve centro y distancia dentro del rango', () => {
    const maldivas = DESTINOS.filter((d) => d.pais === 'Maldivas');
    const frame = catalogCountryFrame(maldivas);
    expect(frame).not.toBeNull();
    expect(frame!.distance).toBeGreaterThanOrEqual(COUNTRY_MIN_DISTANCE);
    expect(frame!.distance).toBeLessThanOrEqual(COUNTRY_MAX_DISTANCE);
    expect(catalogCountryFrame([])).toBeNull();
  });
});
