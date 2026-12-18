/**
 * SolarEngine (Fase 3): motor astronómico propio.
 *
 * - Posición local, azimut y eventos: SunCalc (D-03/DEC-018), siempre detrás
 *   de esta interfaz; ningún componente ni shader lo usa directamente.
 * - Punto subsolar y vector `sunDir`: ecuaciones NOAA (DISENO_MOTOR_SOLAR §4),
 *   resueltas en los MISMOS ejes que `geo.ts` (+Y norte, 0,0 → +Z, 90°E → +X).
 * - Sin red, sin API externa y sin leer el reloj: todo depende de `instant`.
 */
import * as SunCalc from 'suncalc';
import type { LightPhase, SolarState } from './destino';
import { latLngToVec3, type Vec3 } from './geo';
import { classifyLight, isGoldenAltitude } from './light-classifier';
import { SOLAR_THRESHOLDS } from './solar-config';

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const MS_PER_DAY = 86_400_000;

export interface SubsolarPoint {
  /** Declinación solar en grados (+ norte). */
  lat: number;
  /** Longitud del punto subsolar en grados (+ este), −180…180. */
  lng: number;
}

export interface SolarEphemeris extends SubsolarPoint {
  /** Ecuación del tiempo en minutos. */
  equationOfTimeMin: number;
  /** Ascensión recta solar en grados. */
  rightAscensionDeg: number;
  /** Tiempo sidéreo medio de Greenwich en grados. */
  gmstDeg: number;
}

export interface SunTimes {
  sunrise: Date | null;
  sunset: Date | null;
  solarNoon: Date | null;
  /** Sol siempre sobre el horizonte (día polar) cuando no hay salida/puesta. */
  alwaysUp: boolean;
  /** Sol siempre bajo el horizonte (noche polar). */
  alwaysDown: boolean;
}

export interface LocalSun {
  altitudeDeg: number;
  azimuthDeg: number;
  rising: boolean;
  phase: LightPhase;
  isGolden: boolean;
}

function norm360(value: number): number {
  return ((value % 360) + 360) % 360;
}

function norm180(value: number): number {
  const v = norm360(value);
  return v > 180 ? v - 360 : v;
}

/** Día juliano a partir de un instante UTC. */
function julianDay(instant: Date): number {
  return instant.getTime() / MS_PER_DAY + 2440587.5;
}

/**
 * Efemérides aproximadas NOAA (precisión de visualización, ~0,01° en la
 * declinación). No se adopta SPA (D-13).
 */
export function solarEphemeris(instant: Date): SolarEphemeris {
  const n = julianDay(instant) - 2451545.0;

  // Declinación y ecuación del tiempo (NOAA, año fraccionario).
  const startOfYear = Date.UTC(instant.getUTCFullYear(), 0, 1);
  const dayOfYear = (instant.getTime() - startOfYear) / MS_PER_DAY;
  const gamma =
    ((2 * Math.PI) / 365) *
    (dayOfYear + (instant.getUTCHours() - 12) / 24 + instant.getUTCMinutes() / 1440);

  const declRad =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);
  const equationOfTimeMin =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const utcHours =
    instant.getUTCHours() +
    instant.getUTCMinutes() / 60 +
    instant.getUTCSeconds() / 3600 +
    instant.getUTCMilliseconds() / 3_600_000;

  const lng = norm180(15 * (12 - utcHours) - equationOfTimeMin / 4);

  // Ascensión recta y GMST, solo para saber si el Sol sube o baja.
  const meanLong = norm360(280.46 + 0.9856474 * n);
  const meanAnomaly = norm360(357.528 + 0.9856003 * n);
  const eclipticLong =
    meanLong + 1.915 * Math.sin(meanAnomaly * DEG) + 0.02 * Math.sin(2 * meanAnomaly * DEG);
  const obliquity = 23.439 - 0.0000004 * n;
  const raDeg = norm360(
    Math.atan2(
      Math.cos(obliquity * DEG) * Math.sin(eclipticLong * DEG),
      Math.cos(eclipticLong * DEG)
    ) * RAD
  );
  const gmstDeg = norm360(280.46061837 + 360.98564736629 * n);

  return {
    lat: declRad * RAD,
    lng,
    equationOfTimeMin,
    rightAscensionDeg: raDeg,
    gmstDeg,
  };
}

/** Punto subsolar del instante (lat = declinación, lng = meridiano del cenit solar). */
export function subsolarPoint(instant: Date): SubsolarPoint {
  const eph = solarEphemeris(instant);
  return { lat: eph.lat, lng: eph.lng };
}

/**
 * Vector solar global para el shader y la cámara, en el sistema de `geo.ts`.
 * Es unitario: `dot(latLngToVec3(lat,lng), sunDir) = sin(elevación)`.
 */
export function sunDirectionForInstant(instant: Date): Vec3 {
  const point = subsolarPoint(instant);
  return latLngToVec3(point.lat, point.lng, 1);
}

/** Ángulo horario local en grados (−180…180): negativo = el Sol sube. */
export function localHourAngleDeg(instant: Date, lngDeg: number): number {
  const eph = solarEphemeris(instant);
  return norm180(eph.gmstDeg + lngDeg - eph.rightAscensionDeg);
}

/** Posición solar real de un punto: altitud, azimut (norte = 0°), tendencia y fase. */
export function localSun(instant: Date, latDeg: number, lngDeg: number): LocalSun {
  const position = SunCalc.getPosition(instant, latDeg, lngDeg);
  const altitudeDeg = position.altitude * RAD;
  // SunCalc mide el azimut desde el sur hacia el oeste; se normaliza a norte = 0°.
  const azimuthDeg = norm360(position.azimuth * RAD + 180);
  const rising = localHourAngleDeg(instant, lngDeg) < 0;

  return {
    altitudeDeg,
    azimuthDeg,
    rising,
    phase: classifyLight(altitudeDeg, rising),
    isGolden: isGoldenAltitude(altitudeDeg),
  };
}

/**
 * Estado solar del contrato §2: `solarPosition(lat, lon, tz, instant)`.
 * `tz` no interviene en el cálculo astronómico (solo en etiquetas locales).
 */
export function solarPosition(
  latDeg: number,
  lngDeg: number,
  _tz: string,
  instant: Date
): SolarState {
  const sun = localSun(instant, latDeg, lngDeg);
  return {
    altitudeDeg: sun.altitudeDeg,
    azimuthDeg: sun.azimuthDeg,
    sunDir: sunDirectionForInstant(instant),
    phase: sun.phase,
  };
}

function validDate(value: Date | undefined): Date | null {
  return value instanceof Date && !Number.isNaN(value.getTime()) ? value : null;
}

/**
 * Salida y puesta aparentes del Sol para un punto y un día.
 * SunCalc usa −0,833° para el borde solar (refracción + semidiámetro),
 * coherente con `SOLAR_THRESHOLDS.sunEdgeDeg`.
 */
export function sunTimes(instant: Date, latDeg: number, lngDeg: number): SunTimes {
  const times = SunCalc.getTimes(instant, latDeg, lngDeg);
  const sunrise = validDate(times.sunrise);
  const sunset = validDate(times.sunset);
  const solarNoon = validDate(times.solarNoon);

  if (sunrise && sunset) {
    return { sunrise, sunset, solarNoon, alwaysUp: false, alwaysDown: false };
  }

  const noonAltitude = solarNoon
    ? localSun(solarNoon, latDeg, lngDeg).altitudeDeg
    : localSun(instant, latDeg, lngDeg).altitudeDeg;

  return {
    sunrise: null,
    sunset: null,
    solarNoon,
    alwaysUp: noonAltitude > SOLAR_THRESHOLDS.sunEdgeDeg,
    alwaysDown: noonAltitude <= SOLAR_THRESHOLDS.sunEdgeDeg,
  };
}

/** Etiqueta de hora local con zona IANA; nunca usa la zona del dispositivo. */
export function localTimeLabel(instant: Date, timeZone: string, locale = 'es-ES'): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(instant);
}

/** Etiqueta corta de la fecha en la zona indicada. */
export function localDateLabel(instant: Date, timeZone: string, locale = 'es-ES'): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(instant);
}

/** Objeto `SolarEngine` con la misma API, para inyección o uso explícito. */
export const SolarEngine = {
  solarEphemeris,
  subsolarPoint,
  sunDirectionForInstant,
  localHourAngleDeg,
  localSun,
  solarPosition,
  sunTimes,
  localTimeLabel,
  localDateLabel,
};
