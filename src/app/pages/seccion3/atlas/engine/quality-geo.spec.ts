import { describe, expect, it } from 'vitest';
import { QUALITY_PROFILES } from './quality';

describe('perfiles geográficos por nivel (Misión 10.2 §10 + regla de nombres)', () => {
  it('T0 usa detalle 10m, T1/T2 usan 50m y T3 no carga fronteras', () => {
    expect(QUALITY_PROFILES.T0.borderDetail).toBe('10m');
    expect(QUALITY_PROFILES.T1.borderDetail).toBe('50m');
    expect(QUALITY_PROFILES.T2.borderDetail).toBe('50m');
    expect(QUALITY_PROFILES.T3.borderDetail).toBeNull();
  });

  it('los cuatro perfiles mantienen los nombres activos; T3 usa una solución ligera', () => {
    for (const tier of ['T0', 'T1', 'T2', 'T3'] as const) {
      expect(QUALITY_PROFILES[tier].labels).toBe(true);
      expect(QUALITY_PROFILES[tier].maxCountryLabels).toBeGreaterThan(0);
      expect(QUALITY_PROFILES[tier].maxLabels).toBeGreaterThanOrEqual(
        QUALITY_PROFILES[tier].maxCountryLabels
      );
    }
    // Densidad decreciente al bajar el nivel: T3 es ligero, no apagado.
    expect(QUALITY_PROFILES.T0.maxCountryLabels).toBeGreaterThan(QUALITY_PROFILES.T1.maxCountryLabels);
    expect(QUALITY_PROFILES.T1.maxCountryLabels).toBeGreaterThan(QUALITY_PROFILES.T2.maxCountryLabels);
    expect(QUALITY_PROFILES.T2.maxCountryLabels).toBeGreaterThan(QUALITY_PROFILES.T3.maxCountryLabels);
    expect(QUALITY_PROFILES.T3.maxCountryLabels).toBe(16);
  });

  it('reduce etiquetas y grilla al bajar el nivel', () => {
    expect(QUALITY_PROFILES.T0.maxLabels).toBeGreaterThan(QUALITY_PROFILES.T1.maxLabels);
    expect(QUALITY_PROFILES.T1.maxLabels).toBeGreaterThan(QUALITY_PROFILES.T2.maxLabels);
    expect(QUALITY_PROFILES.T2.grid).toBe(false);
  });
});
