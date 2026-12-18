/**
 * Paleta centralizada del entorno planetario (Fase 3B).
 *
 * Única fuente de verdad para los seis colores aprobados. Los shaders y los
 * materiales consumen estos valores; no se duplican literales `vec3`/hex en
 * otros archivos del motor.
 */
export interface PaletteColor {
  hex: string;
  /** Componentes normalizados (0–1) para GLSL/Three. */
  rgb: readonly [number, number, number];
}

export const ADL_PALETTE = {
  abyss: { hex: '#030817', rgb: [0.012, 0.031, 0.09] as const },
  oceanDeep: { hex: '#082C43', rgb: [0.031, 0.173, 0.263] as const },
  oceanEnergy: { hex: '#087E91', rgb: [0.031, 0.494, 0.569] as const },
  bio: { hex: '#39D6D0', rgb: [0.224, 0.839, 0.816] as const },
  ice: { hex: '#A7DCE5', rgb: [0.655, 0.863, 0.898] as const },
  gold: { hex: '#D4A857', rgb: [0.831, 0.659, 0.341] as const },
} as const satisfies Record<string, PaletteColor>;

/** Atajo para construir `vec3(...)` en código GLSL inyectado. */
export function glslVec3(c: PaletteColor): string {
  return `vec3(${c.rgb[0]}, ${c.rgb[1]}, ${c.rgb[2]})`;
}

export const PALETTE = ADL_PALETTE;
