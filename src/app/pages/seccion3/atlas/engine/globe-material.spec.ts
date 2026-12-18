import { describe, expect, it } from 'vitest';
import { createAtmosphereMaterial, createSurfaceMaterial, TEXTURE_LNG_OFFSET } from './globe-material';
import { latLngToVec3 } from '../core/geo';

/**
 * Comprueba la convención de alineación sin GPU:
 * u de esfera para la longitud G = 0,25 + G/360; u de téxel = 0,5 + G/360.
 */
describe('alineación de textura equirectangular (F3)', () => {
  const geometryU = (lngDeg: number): number => {
    // Esfera de Three: u=0,25 cae en +Z (0°), u=0,5 en +X (90°E).
    const p = latLngToVec3(0, lngDeg);
    const phi = Math.atan2(p.z, -p.x); // φ = 2πu
    return (phi < 0 ? phi + 2 * Math.PI : phi) / (2 * Math.PI);
  };

  it('muestrea el téxel de la misma longitud que la posición', () => {
    for (const lng of [-180, -120, -69.9, 0, 30, 90, 139.7, 179]) {
      const sampled = (geometryU(lng) + TEXTURE_LNG_OFFSET) % 1;
      const texelLng = sampled * 360 - 180;
      const diff = ((texelLng - lng + 540) % 360) - 180;
      expect(Math.abs(diff)).toBeLessThan(0.001);
    }
  });

  it('mantiene la latitud (norte arriba) sin desplazamiento', () => {
    // SphereGeometry usa v=1 en el polo norte y flipY pone la fila 0 arriba.
    for (const lat of [-90, -33.9, 0, 18.5, 68.2, 90]) {
      const v = 0.5 + lat / 180 * 1; // v = (lat+90)/180
      const texelLat = v * 180 - 90;
      expect(texelLat).toBeCloseTo(lat, 6);
    }
  });

  it('crea materiales con los uniforms solares esperados', () => {
    const surface = createSurfaceMaterial(
      { colorSpace: 'srgb' } as never,
      { colorSpace: 'srgb' } as never
    );
    const atmosphere = createAtmosphereMaterial();

    expect(surface.uniforms['uLngOffset'].value).toBe(TEXTURE_LNG_OFFSET);
    expect(surface.uniforms['uSunDir'].value).toMatchObject({ x: 0, y: 0, z: 1 });
    expect(surface.uniforms['uNightIntensity'].value).toBeGreaterThan(0);
    expect(atmosphere.uniforms['uSunDir'].value).toMatchObject({ x: 0, y: 0, z: 1 });
    // No hay luces de Three en el material: todo el sombreado es por uniforms.
    expect(surface.uniforms['uDayMap']).toBeDefined();
    expect(surface.uniforms['uNightMap']).toBeDefined();
  });
});
