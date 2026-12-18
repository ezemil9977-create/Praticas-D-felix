import { describe, expect, it } from 'vitest';
import { QUALITY_PROFILES, qualityFor } from './quality';
import { POST_DEFAULTS, scaledSize } from './post-processing';
import { resolvePerfTier } from '../core/perf-tier';

describe('perfiles de calidad por nivel (Misión 10.1)', () => {
  it('devuelve un perfil válido para cada nivel', () => {
    for (const tier of ['T0', 'T1', 'T2', 'T3'] as const) {
      const p = qualityFor(tier);
      expect(p.id).toBe(tier);
      expect(p.pixelRatioCap).toBeGreaterThan(0);
      expect(p.pixelRatioCap).toBeLessThanOrEqual(2);
      expect(p.anisotropy).toBeGreaterThan(0);
      expect(p.segments.width).toBeGreaterThanOrEqual(32);
      expect(p.segments.height).toBeGreaterThanOrEqual(16);
    }
  });

  it('reduce efectos al bajar el nivel', () => {
    expect(QUALITY_PROFILES.T0.bloom).toBe(true);
    expect(QUALITY_PROFILES.T1.bloom).toBe(true);
    expect(QUALITY_PROFILES.T2.bloom).toBe(false);
    expect(QUALITY_PROFILES.T3.bloom).toBe(false);
    expect(QUALITY_PROFILES.T3.clouds).toBe(false);
    expect(QUALITY_PROFILES.T2.relief).toBe(0);
    expect(QUALITY_PROFILES.T3.outerGlow).toBe(false);
  });

  it('nunca deja el píxel ratio por encima del nivel T0', () => {
    const caps = (['T0', 'T1', 'T2', 'T3'] as const).map((t) => QUALITY_PROFILES[t].pixelRatioCap);
    for (let i = 1; i < caps.length; i++) {
      expect(caps[i]).toBeLessThanOrEqual(caps[i - 1]);
    }
  });

  it('resolvePerfTier separa los cuatro niveles de forma provisional', () => {
    expect(resolvePerfTier(500, 2)).toBe('T3');
    expect(resolvePerfTier(800, 4)).toBe('T2');
    expect(resolvePerfTier(1100, 4)).toBe('T2');
    expect(resolvePerfTier(1200, 8)).toBe('T1');
    expect(resolvePerfTier(1600, 8)).toBe('T0');
  });
});

describe('post-processing: tamaño de bloom y ajustes', () => {
  it('divide con techo y nunca devuelve cero', () => {
    expect(scaledSize(1294, 549, 2)).toEqual({ width: 647, height: 275 });
    expect(scaledSize(1, 1, 4)).toEqual({ width: 1, height: 1 });
    expect(scaledSize(100, 50, 0)).toEqual({ width: 100, height: 50 });
  });

  it('mantiene exposición, bloom y viñeta dentro de rangos sobrios', () => {
    expect(POST_DEFAULTS.exposure).toBeGreaterThanOrEqual(0.9);
    expect(POST_DEFAULTS.exposure).toBeLessThanOrEqual(1.3);
    expect(POST_DEFAULTS.bloomStrength).toBeGreaterThan(0);
    expect(POST_DEFAULTS.bloomStrength).toBeLessThanOrEqual(0.9);
    expect(POST_DEFAULTS.bloomThreshold).toBeGreaterThanOrEqual(0.3);
    expect(POST_DEFAULTS.bloomThreshold).toBeLessThanOrEqual(1.0);
    expect(POST_DEFAULTS.vignette).toBeGreaterThanOrEqual(0);
    expect(POST_DEFAULTS.vignette).toBeLessThanOrEqual(0.6);
    expect(POST_DEFAULTS.saturation).toBeGreaterThanOrEqual(0.9);
    expect(POST_DEFAULTS.saturation).toBeLessThanOrEqual(1.25);
    expect(POST_DEFAULTS.contrast).toBeGreaterThanOrEqual(0.9);
    expect(POST_DEFAULTS.contrast).toBeLessThanOrEqual(1.2);
  });
});
