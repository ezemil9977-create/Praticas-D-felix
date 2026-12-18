/**
 * Clasificación de fase solar local por elevación (Fase 3).
 * Pura: sin relojes, sin Angular, sin Three. Contrato §2.
 */
import type { LightPhase } from './destino';
import { SOLAR_THRESHOLDS } from './solar-config';

/**
 * Fase local de un punto según la elevación real del Sol y su tendencia.
 * `rising` = la elevación está aumentando (ángulo horario negativo).
 * Nunca usa la hora del reloj ni el terminador visual.
 */
export function classifyLight(altitudeDeg: number, rising: boolean): LightPhase {
  if (!Number.isFinite(altitudeDeg)) return 'night';
  if (altitudeDeg < SOLAR_THRESHOLDS.nightMax) return 'night';
  if (altitudeDeg < SOLAR_THRESHOLDS.blueMax) return 'blue-hour';
  if (altitudeDeg < SOLAR_THRESHOLDS.horizonMax) return rising ? 'sunrise' : 'sunset';
  if (altitudeDeg < SOLAR_THRESHOLDS.goldenMax) return 'golden-hour';
  return 'day';
}

/** Bandera fotográfica −4°…+6° (no sustituye a `classifyLight`). */
export function isGoldenAltitude(altitudeDeg: number): boolean {
  return (
    Number.isFinite(altitudeDeg) &&
    altitudeDeg >= SOLAR_THRESHOLDS.blueMax &&
    altitudeDeg <= SOLAR_THRESHOLDS.goldenMax
  );
}
