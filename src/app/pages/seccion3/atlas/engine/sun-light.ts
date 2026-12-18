import { Vector3 } from 'three';
import type { Vec3 } from '../core/geo';
import type { ShaderMaterial } from 'three';

/**
 * Escribe el vector solar calculado por `SolarEngine` en los uniforms de
 * superficie, atmósfera, resplandor y nubes. El shader solo representa:
 * no decide la posición del Sol.
 */
export function applySunDirection(
  surface: ShaderMaterial,
  atmosphere: ShaderMaterial,
  direction: Vec3,
  extras?: { glow?: ShaderMaterial | null; clouds?: ShaderMaterial | null }
): void {
  const length = Math.hypot(direction.x, direction.y, direction.z);
  if (!Number.isFinite(length) || length === 0) return;

  const sun = new Vector3(direction.x / length, direction.y / length, direction.z / length);
  surface.uniforms['uSunDir'].value.copy(sun);
  atmosphere.uniforms['uSunDir'].value.copy(sun);
  extras?.glow?.uniforms['uSunDir'].value.copy(sun);
  extras?.clouds?.uniforms['uSunDir'].value.copy(sun);
}
