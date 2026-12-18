import {
  AMBIENT_DEFAULTS,
  ambientFrameIntervalMs,
  ambientSampleSize,
  clampAmbientParams,
  videoFrameUv,
} from './ambient-light';

describe('iluminación ambiental: perfiles y controles', () => {
  it('el análisis nunca llega a resolución completa', () => {
    for (const tier of ['T0', 'T1', 'T2', 'T3'] as const) {
      const size = ambientSampleSize(tier);
      expect(size.width).toBeLessThanOrEqual(192);
      expect(size.height).toBeLessThanOrEqual(108);
    }
  });

  it('baja la frecuencia con el perfil y T3 no analiza', () => {
    expect(ambientFrameIntervalMs('T0')).toBe(0);
    expect(ambientFrameIntervalMs('T1')).toBeGreaterThan(ambientFrameIntervalMs('T0'));
    expect(ambientFrameIntervalMs('T2')).toBeGreaterThan(ambientFrameIntervalMs('T1'));
    expect(ambientFrameIntervalMs('T3')).toBe(0);
  });

  it('los controles respetan los valores aprobados por el dueño', () => {
    expect(AMBIENT_DEFAULTS).toEqual({ intensity: 55, blur: 72, saturation: 115, diffusion: 60 });
  });

  it('normaliza intensidad, desenfoque y saturación', () => {
    expect(clampAmbientParams({ intensity: 300, blur: -20, saturation: 999 })).toEqual({
      intensity: 100,
      blur: 0,
      saturation: 150,
      diffusion: 60,
    });
    expect(clampAmbientParams({})).toEqual(AMBIENT_DEFAULTS);
    expect(clampAmbientParams({ intensity: Number.NaN })).toEqual(AMBIENT_DEFAULTS);
  });
});

describe('encuadre del vídeo para la extensión de la luz', () => {
  it('cubre todo el canvas cuando coinciden las proporciones', () => {
    expect(videoFrameUv(1600, 900, 1920, 1080)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });

  it('deja franjas horizontales en un canvas 16:10', () => {
    const f = videoFrameUv(1600, 1000, 1920, 1080);
    expect(f.w).toBeCloseTo(1, 5);
    expect(f.h).toBeCloseTo(0.9, 3);
    expect(f.y).toBeCloseTo(0.05, 3);
  });

  it('deja franjas arriba y abajo en un canvas vertical', () => {
    const f = videoFrameUv(390, 844, 1920, 1080);
    expect(f.w).toBeCloseTo(1, 5);
    expect(f.h).toBeLessThan(0.3);
    expect(f.y).toBeGreaterThan(0.35);
  });

  it('sin datos todavía cubre todo (la luz no inventa un marco)', () => {
    expect(videoFrameUv(0, 0, 0, 0)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    expect(videoFrameUv(800, 600, 0, 0)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });
});
