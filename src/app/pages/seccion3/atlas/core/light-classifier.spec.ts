import { describe, expect, it } from 'vitest';
import { classifyLight, isGoldenAltitude } from './light-classifier';
import { SOLAR_THRESHOLDS } from './solar-config';

describe('classifyLight (Fase 3)', () => {
  it('usa la partición exclusiva de los umbrales versionados', () => {
    expect(classifyLight(-20, true)).toBe('night');
    expect(classifyLight(-6.01, false)).toBe('night');
    expect(classifyLight(-6, true)).toBe('blue-hour');
    expect(classifyLight(-5, false)).toBe('blue-hour');
    expect(classifyLight(-4, true)).toBe('sunrise');
    expect(classifyLight(0, false)).toBe('sunset');
    expect(classifyLight(1.99, true)).toBe('sunrise');
    expect(classifyLight(2, true)).toBe('golden-hour');
    expect(classifyLight(5.99, false)).toBe('golden-hour');
    expect(classifyLight(6, true)).toBe('day');
    expect(classifyLight(60, false)).toBe('day');
  });

  it('distingue amanecer y atardecer por la tendencia, no por la hora', () => {
    // Misma elevación, tendencia opuesta.
    expect(classifyLight(0.5, true)).toBe('sunrise');
    expect(classifyLight(0.5, false)).toBe('sunset');
    // En el horizonte, la hora azul matinal y vespertina son la misma fase base.
    expect(classifyLight(-5, true)).toBe('blue-hour');
    expect(classifyLight(-5, false)).toBe('blue-hour');
  });

  it('respeta el borde del sol de medianoche (Lofoten en junio)', () => {
    // Altitud mínima geométrica ≈ +1,6°: nunca night, se queda en el horizonte.
    expect(classifyLight(1.6, false)).not.toBe('night');
    expect(classifyLight(1.6, false)).toBe('sunset');
  });

  it('trata valores no finitos como noche, sin lanzar', () => {
    expect(classifyLight(Number.NaN, true)).toBe('night');
    expect(classifyLight(Number.POSITIVE_INFINITY, true)).toBe('night');
  });

  it('mantiene la bandera fotográfica −4°…+6°', () => {
    expect(isGoldenAltitude(-4)).toBe(true);
    expect(isGoldenAltitude(6)).toBe(true);
    expect(isGoldenAltitude(-4.1)).toBe(false);
    expect(isGoldenAltitude(6.1)).toBe(false);
    expect(isGoldenAltitude(Number.NaN)).toBe(false);
  });

  it('coincide con los umbrales publicados', () => {
    expect(SOLAR_THRESHOLDS).toMatchObject({
      nightMax: -6,
      blueMax: -4,
      goldenMax: 6,
      sunEdgeDeg: -0.833,
    });
  });
});
