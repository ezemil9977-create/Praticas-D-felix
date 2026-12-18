import { describe, expect, it } from 'vitest';
import {
  parseCountrySet,
  pointInCountry,
  ringToVec3,
  shortLabel,
  type CountryShape,
} from './geo-data';

const SAMPLE = {
  source: 'ne_50m',
  feats: [
    {
      n: 'República Dominicana',
      a: 'Dominican Rep.',
      iso: 'DOM',
      lx: -70.654,
      ly: 19.104,
      r: 3,
      sr: 0,
      p: [
        [
          [-71.8, 19.9],
          [-68.7, 18.5],
          [-69.9, 18.4],
          [-71.8, 19.9],
        ],
      ],
    },
    {
      n: 'Sin geometría útil',
      a: 'Broken',
      iso: null,
      lx: 0,
      ly: 0,
      r: 9,
      sr: 9,
      p: [[[0, 91], [1, 92]]],
    },
  ],
};

describe('parseCountrySet (Misión 10.2)', () => {
  it('conserva nombre en español, nombre original, ISO y ancla de la fuente', () => {
    const set = parseCountrySet(SAMPLE);
    expect(set).not.toBeNull();
    expect(set!.features.length).toBe(1);
    const rd = set!.features[0];
    expect(rd.nameEs).toBe('República Dominicana');
    expect(rd.name).toBe('Dominican Rep.');
    expect(rd.iso).toBe('DOM');
    expect(rd.labelLng).toBeCloseTo(-70.654);
    expect(rd.labelLat).toBeCloseTo(19.104);
    expect(set!.points).toBeGreaterThan(0);
  });

  it('descarta geometrías inválidas y JSON sin estructura', () => {
    expect(parseCountrySet(null)).toBeNull();
    expect(parseCountrySet({ feats: 'no' })).toBeNull();
    expect(parseCountrySet({ feats: [] })).toBeNull();
  });
});

describe('ringToVec3: curvatura sin saltos por océanos', () => {
  it('subdivide saltos largos y mantiene el radio', () => {
    const ring: [number, number][] = [
      [0, 0],
      [40, 0],
      [40, 10],
    ];
    const pts = ringToVec3(ring, 1.02);
    expect(pts.length).toBeGreaterThan(3);
    for (const p of pts) {
      expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1.02, 9);
    }
    // El salto de 40° debe quedar subdividido (~< 8° entre puntos).
    let maxGap = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const cos = (a.x * b.x + a.y * b.y + a.z * b.z) / 1.02 ** 2;
      const ang = Math.acos(Math.min(1, Math.max(-1, cos)));
      maxGap = Math.max(maxGap, ang);
    }
    expect(maxGap).toBeLessThan((9 * Math.PI) / 180);
  });
});

describe('pointInCountry / shortLabel', () => {
  const rd: CountryShape = {
    nameEs: 'República Dominicana',
    name: 'Dominican Rep.',
    iso: 'DOM',
    labelLng: -70.654,
    labelLat: 19.104,
    labelRank: 3,
    scaleRank: 0,
    polygons: [
      [
        [-71.8, 19.9],
        [-68.7, 18.5],
        [-69.9, 18.4],
        [-71.8, 19.9],
      ],
    ],
  };

  it('reconoce un punto dentro y uno fuera', () => {
    expect(pointInCountry(-70.6, 19.0, rd)).toBe(true);
    expect(pointInCountry(-60, 10, rd)).toBe(false);
  });

  it('abrevia nombres largos sin perder el sentido', () => {
    expect(shortLabel('República Dominicana')).toBe('Rep. Dominicana');
    expect(shortLabel('Francia')).toBe('Francia');
    expect(shortLabel('Estados Unidos de América', 10).length).toBeLessThanOrEqual(11);
  });
});
