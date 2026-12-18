import { QUALITY_PROFILES } from './quality';

describe('perfiles y luz ambiental', () => {
  it('T0, T1 y T2 encienden el pase; T3 usa el respaldo estático', () => {
    expect(QUALITY_PROFILES.T0.ambient).toBe(true);
    expect(QUALITY_PROFILES.T1.ambient).toBe(true);
    expect(QUALITY_PROFILES.T2.ambient).toBe(true);
    expect(QUALITY_PROFILES.T3.ambient).toBe(false);
  });
});
