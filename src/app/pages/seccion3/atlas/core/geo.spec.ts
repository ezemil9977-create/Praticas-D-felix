import '../../../../../test-setup';

import { isValidLatLng, latLngToVec3 } from './geo';

describe('latLngToVec3', () => {
  it('maps (0,0) to +Z', () => {
    const v = latLngToVec3(0, 0);
    expect(v.x).toBeCloseTo(0, 6);
    expect(v.y).toBeCloseTo(0, 6);
    expect(v.z).toBeCloseTo(1, 6);
  });

  it('maps 90E to +X', () => {
    const v = latLngToVec3(0, 90);
    expect(v.x).toBeCloseTo(1, 6);
    expect(v.y).toBeCloseTo(0, 6);
    expect(v.z).toBeCloseTo(0, 6);
  });

  it('maps 90N to +Y without NaN', () => {
    const v = latLngToVec3(90, 0);
    expect(v.x).toBeCloseTo(0, 6);
    expect(v.y).toBeCloseTo(1, 6);
    expect(v.z).toBeCloseTo(0, 6);
    expect(Number.isNaN(v.x + v.y + v.z)).toBe(false);
  });

  it('maps the antipode of 90E to -X', () => {
    const v = latLngToVec3(0, -90);
    expect(v.x).toBeCloseTo(-1, 6);
    expect(v.z).toBeCloseTo(0, 6);
  });

  it('keeps the radius', () => {
    const v = latLngToVec3(18.47, -69.9, 2);
    expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(2, 6);
  });

  it('validates coordinate ranges', () => {
    expect(isValidLatLng(18.47, -69.9)).toBe(true);
    expect(isValidLatLng(0, 180)).toBe(true);
    expect(isValidLatLng(91, 0)).toBe(false);
    expect(isValidLatLng(0, -181)).toBe(false);
    expect(isValidLatLng(Number.NaN, 0)).toBe(false);
  });
});
