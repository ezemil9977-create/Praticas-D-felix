import { describe, expect, it } from 'vitest';
import { latLngToVec3 } from './geo';
import {
  ANTIMERIDIAN_LNG,
  ANTARCTIC_CIRCLE_LAT,
  ARCTIC_CIRCLE_LAT,
  EQUATOR_LAT,
  GEO_LINES,
  GREENWICH_LNG,
  TROPIC_OF_CANCER_LAT,
  TROPIC_OF_CAPRICORN_LAT,
  geoLineById,
  geoLineLabelAnchor,
  gridMeridians,
  gridParallels,
  sampleGeoLine,
  sampleMeridian,
  sampleParallel,
} from './geo-lines';

function len(v: { x: number; y: number; z: number }): number {
  return Math.hypot(v.x, v.y, v.z);
}

describe('constantes geográficas documentadas (Misión 10.2 §5)', () => {
  it('define los valores centrales sin dispersarlos', () => {
    expect(EQUATOR_LAT).toBe(0);
    expect(TROPIC_OF_CANCER_LAT).toBe(23.44);
    expect(TROPIC_OF_CAPRICORN_LAT).toBe(-23.44);
    expect(ARCTIC_CIRCLE_LAT).toBe(66.56);
    expect(ANTARCTIC_CIRCLE_LAT).toBe(-66.56);
    expect(GREENWICH_LNG).toBe(0);
    expect(ANTIMERIDIAN_LNG).toBe(180);
  });

  it('incluye las siete líneas principales con nombre en español', () => {
    expect(GEO_LINES.map((l) => l.id)).toEqual([
      'equator',
      'cancer',
      'capricorn',
      'arctic',
      'antarctic',
      'greenwich',
      'antimeridian',
    ]);
    for (const l of GEO_LINES) {
      expect(l.name.length).toBeGreaterThan(2);
      expect(l.valueLabel).toContain('°');
    }
    expect(geoLineById('cancer').name).toContain('Cáncer');
    expect(geoLineById('equator').valueLabel).toBe('0°');
  });
});

describe('muestreo sobre la esfera (misma transformación que el globo)', () => {
  it('el Ecuador recorre el plano y = 0 y el radio dado', () => {
    const pts = sampleGeoLine(geoLineById('equator'), 1.02, 72);
    expect(pts.length).toBe(73);
    for (const p of pts) {
      expect(Math.abs(p.y)).toBeLessThan(1e-9);
      expect(len(p)).toBeCloseTo(1.02, 9);
    }
  });

  it('los trópicos y círculos polares tienen la latitud pedida en cada punto', () => {
    const cases = [
      ['cancer', 23.44],
      ['capricorn', -23.44],
      ['arctic', 66.56],
      ['antarctic', -66.56],
    ] as const;
    for (const [id, lat] of cases) {
      const pts = sampleGeoLine(geoLineById(id), 1, 90);
      const expectedY = Math.sin((lat * Math.PI) / 180);
      for (const p of pts) {
        expect(p.y).toBeCloseTo(expectedY, 9);
        expect(len(p)).toBeCloseTo(1, 9);
      }
    }
  });

  it('Greenwich y el antimeridiano son meridianos completos polo a polo', () => {
    const gw = sampleGeoLine(geoLineById('greenwich'), 1, 90);
    expect(gw[0].y).toBeCloseTo(-1, 6);
    expect(gw[gw.length - 1].y).toBeCloseTo(1, 6);
    // Longitud 0: x ≈ 0 con z ≥ 0 en todo el recorrido.
    for (const p of gw) {
      expect(Math.abs(p.x)).toBeLessThan(1e-9);
      expect(p.z).toBeGreaterThanOrEqual(-1e-9);
    }
    const am = sampleGeoLine(geoLineById('antimeridian'), 1, 90);
    for (const p of am) expect(p.z).toBeLessThanOrEqual(1e-9);
  });

  it('las anclas de etiqueta coinciden con latLngToVec3', () => {
    const eq = geoLineLabelAnchor(geoLineById('equator'), 1.05);
    const expected = latLngToVec3(0, 0, 1.05);
    expect(eq.x).toBeCloseTo(expected.x, 9);
    expect(eq.y).toBeCloseTo(expected.y, 9);
    expect(eq.z).toBeCloseTo(expected.z, 9);
  });
});

describe('grilla adicional', () => {
  it('genera meridianos cada 15/30/45/90 sin duplicar 0 ni 180', () => {
    expect(gridMeridians(15).length).toBe(22);
    expect(gridMeridians(30)).toEqual([-150, -120, -90, -60, -30, 30, 60, 90, 120, 150]);
    expect(gridMeridians(45).length).toBe(6);
    expect(gridMeridians(90)).toEqual([-90, 90]);
    for (const m of gridMeridians(15)) {
      expect(m).not.toBe(0);
      expect(Math.abs(m)).toBeLessThan(180);
    }
  });

  it('genera paralelos cada 30 sin el Ecuador', () => {
    expect(gridParallels(30)).toEqual([-60, -30, 30, 60]);
    expect(gridParallels(15)).not.toContain(0);
  });

  it('muestrea un meridiano y un paralelo de grilla sobre la esfera', () => {
    for (const p of sampleMeridian(45, 1.01, 45)) {
      expect(len(p)).toBeCloseTo(1.01, 9);
      const lon = (Math.atan2(p.x, p.z) * 180) / Math.PI;
      expect(lon).toBeCloseTo(45, 6);
    }
    for (const p of sampleParallel(-30, 1.01, 60)) {
      expect(p.y).toBeCloseTo(Math.sin((-30 * Math.PI) / 180) * 1.01, 9);
    }
  });
});
