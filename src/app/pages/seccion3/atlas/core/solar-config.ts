/**
 * Umbrales solares VERSIONADOS (D-02/DEC-031, Fase 3).
 * Fuente: CONTRATOS_DE_INTEGRACION_DEFINITIVOS.md §2 y DISENO_MOTOR_SOLAR.md §3.
 *
 * Partición exclusiva de fases (resuelve C-03):
 *   noche < −6° · hora azul −6°…−4° · horizonte −4°…+2° (amanecer/atardecer
 *   según la tendencia) · hora dorada +2°…+6° · día > +6°.
 * `isGolden` conserva la definición fotográfica −4°…+6°.
 *
 * Cambiar estos valores exige una decisión nueva (no se toca sin registro).
 */
export const SOLAR_CONFIG_VERSION = '2026-12-09/f3.1';

export interface SolarThresholds {
  /** Por debajo de esta elevación es noche. */
  nightMax: number;
  /** Por debajo de esta elevación es hora azul. */
  blueMax: number;
  /** Desde esta elevación el horizonte pasa a hora dorada. */
  horizonMax: number;
  /** Por encima de esta elevación es día. */
  goldenMax: number;
  /** Salida/puesta aparente convencional (D-04); configurable, no regla del shader. */
  sunEdgeDeg: number;
}

export const SOLAR_THRESHOLDS: Readonly<SolarThresholds> = Object.freeze({
  nightMax: -6,
  blueMax: -4,
  horizonMax: 2,
  goldenMax: 6,
  sunEdgeDeg: -0.833,
});

/** Bandera fotográfica de hora dorada (D-02): −4°…+6°. */
export const GOLDEN_RANGE: readonly [number, number] = Object.freeze([
  SOLAR_THRESHOLDS.blueMax,
  SOLAR_THRESHOLDS.goldenMax,
]);

/** Margen de histéresis pedido por 03b §3 (se aplica en usos continuos, F5). */
export const LIGHT_HYSTERESIS_DEG = 0.3;
