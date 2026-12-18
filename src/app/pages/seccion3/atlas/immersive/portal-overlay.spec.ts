import { portalProfile } from './portal-overlay';

describe('perfil del portal de luz', () => {
  it('reduce partículas y rayos con el nivel de rendimiento', () => {
    const t0 = portalProfile('T0');
    const t1 = portalProfile('T1');
    const t2 = portalProfile('T2');
    const t3 = portalProfile('T3');
    expect(t0.particles).toBeGreaterThan(t1.particles);
    expect(t1.particles).toBeGreaterThan(t2.particles);
    expect(t2.particles).toBeGreaterThan(t3.particles);
    expect(t0.rays).toBeGreaterThan(t2.rays);
    expect(t2.rays).toBeGreaterThan(t3.rays);
  });

  it('mantiene anillos en todos los perfiles, con menos en T2/T3', () => {
    expect(portalProfile('T0').rings).toBe(3);
    expect(portalProfile('T1').rings).toBe(3);
    expect(portalProfile('T2').rings).toBe(2);
    expect(portalProfile('T3').rings).toBe(2);
  });

  it('T3 conserva un prólogo breve y acotado', () => {
    expect(portalProfile('T3').intro).toBeLessThanOrEqual(2);
    expect(portalProfile('T3').intro).toBeGreaterThan(1);
  });
});
