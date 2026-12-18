import { describe, expect, it } from 'vitest';
import { latLngToVec3 } from './geo';
import { localSun, solarEphemeris, subsolarPoint, sunDirectionForInstant, sunTimes } from './solar-engine';

const MIN = 60_000;
const utc = (iso: string): Date => new Date(iso);

/** Diferencia en minutos entre dos instantes (absoluta). */
function minutesBetween(a: Date | null, b: Date): number {
  expect(a).not.toBeNull();
  return Math.abs((a as Date).getTime() - b.getTime()) / MIN;
}

/**
 * Referencias independientes obtenidas de la API de sunrise-sunset.org
 * (implementación NOAA, no SunCalc), consultada el 2026-12-09:
 * https://api.sunrise-sunset.org/json?lat=…&lng=…&date=…&formatted=0
 */
const REFERENCES = [
  {
    name: 'Santo Domingo, solsticio de junio',
    lat: 18.466,
    lng: -69.9,
    date: '2026-06-21T12:00:00Z',
    sunrise: utc('2026-06-21T10:04:14Z'),
    sunset: utc('2026-06-21T23:18:41Z'),
    noon: utc('2026-06-21T16:41:28Z'),
  },
  {
    name: 'Ciudad del Cabo, solsticio de diciembre',
    lat: -33.925,
    lng: 18.424,
    date: '2026-12-21T12:00:00Z',
    sunrise: utc('2026-12-21T03:31:49Z'),
    sunset: utc('2026-12-21T17:56:51Z'),
    noon: utc('2026-12-21T10:44:20Z'),
  },
  {
    name: 'Quito, equinoccio de marzo',
    lat: 0,
    lng: -78.5,
    date: '2026-03-20T12:00:00Z',
    sunrise: utc('2026-03-20T11:17:59Z'),
    sunset: utc('2026-03-20T23:24:47Z'),
    noon: utc('2026-03-20T17:21:23Z'),
  },
];

describe('solarEphemeris / subsolarPoint', () => {
  it('coloca el punto subsolar en el trópico en los solsticios', () => {
    expect(subsolarPoint(utc('2026-06-21T12:00:00Z')).lat).toBeCloseTo(23.44, 1);
    expect(subsolarPoint(utc('2026-12-21T12:00:00Z')).lat).toBeCloseTo(-23.44, 1);
  });

  it('coloca el punto subsolar cerca del ecuador en el equinoccio', () => {
    const point = subsolarPoint(utc('2026-03-20T12:00:00Z'));
    expect(Math.abs(point.lat)).toBeLessThan(0.4);
  });

  it('pone el cenit solar cerca de Greenwich a las 12:00 UTC', () => {
    const june = subsolarPoint(utc('2026-06-21T12:00:00Z'));
    const december = subsolarPoint(utc('2026-12-21T12:00:00Z'));
    expect(Math.abs(june.lng)).toBeLessThan(1.5);
    expect(Math.abs(december.lng)).toBeLessThan(1.5);
  });

  it('reproduce la ecuación del tiempo en sus extremos anuales', () => {
    // 3 de noviembre ≈ +16,4 min; 11 de febrero ≈ −14,2 min (valores NOAA).
    expect(solarEphemeris(utc('2026-11-03T12:00:00Z')).equationOfTimeMin).toBeCloseTo(16.4, 0);
    expect(solarEphemeris(utc('2026-02-11T12:00:00Z')).equationOfTimeMin).toBeCloseTo(-14.2, 0);
  });

  it('es determinista y avanza el subsolar hacia el oeste', () => {
    const a = subsolarPoint(utc('2026-08-01T00:00:00Z'));
    const b = subsolarPoint(utc('2026-08-01T00:00:00Z'));
    expect(a).toEqual(b);
    // Una hora más tarde el Sol está 15° más al oeste (con el salto ±180°).
    const later = subsolarPoint(utc('2026-08-01T01:00:00Z'));
    const delta = ((later.lng - a.lng + 540) % 360) - 180;
    expect(delta).toBeCloseTo(-15, 0);
  });
});

describe('sunDirectionForInstant', () => {
  it('coincide con la altitud local de SunCalc en puntos repartidos', () => {
    const points = [
      [0, 0],
      [18.47, -69.9],
      [48.85, 2.35],
      [35.68, 139.7],
      [-33.92, 18.42],
      [64.15, -21.94],
      [68.2, 14.4],
      [1.35, 103.8],
      [-54.8, -68.3],
      [51.5, -0.12],
    ];

    for (const instant of [
      utc('2026-03-20T09:00:00Z'),
      utc('2026-06-21T18:00:00Z'),
      utc('2026-09-23T03:00:00Z'),
      utc('2026-12-21T23:00:00Z'),
    ]) {
      const dir = sunDirectionForInstant(instant);
      for (const [lat, lng] of points) {
        const sun = localSun(instant, lat, lng);
        const dot =
          latLngToVec3(lat, lng).x * dir.x +
          latLngToVec3(lat, lng).y * dir.y +
          latLngToVec3(lat, lng).z * dir.z;
        // Tolerancia del contrato: ±0,01 en el seno (≈ ±0,57° de altitud).
        expect(Math.abs(dot - Math.sin((sun.altitudeDeg * Math.PI) / 180))).toBeLessThan(0.01);
      }
    }
  });

  it('da un vector unitario', () => {
    const dir = sunDirectionForInstant(utc('2026-05-05T05:05:05Z'));
    expect(Math.hypot(dir.x, dir.y, dir.z)).toBeCloseTo(1, 10);
  });
});

describe('sunTimes contra referencias NOAA independientes', () => {
  for (const ref of REFERENCES) {
    it(`${ref.name}: salida, puesta y mediodía dentro de 2 min`, () => {
      const times = sunTimes(utc(ref.date), ref.lat, ref.lng);
      expect(minutesBetween(times.sunrise, ref.sunrise)).toBeLessThan(2);
      expect(minutesBetween(times.sunset, ref.sunset)).toBeLessThan(2);
      expect(minutesBetween(times.solarNoon, ref.noon)).toBeLessThan(2);
    });
  }

  for (const ref of REFERENCES) {
    it(`${ref.name}: el terminador pasa por −0,833° en la salida y la puesta`, () => {
      const edge = Math.sin((-0.833 * Math.PI) / 180);
      for (const instant of [ref.sunrise, ref.sunset]) {
        const sun = localSun(instant, ref.lat, ref.lng);
        const dir = sunDirectionForInstant(instant);
        const point = latLngToVec3(ref.lat, ref.lng);
        const dot = point.x * dir.x + point.y * dir.y + point.z * dir.z;
        // Tolerancia del criterio AC-08: ±0,5° de altitud ⇒ ±0,009 en el seno.
        expect(Math.abs(sun.altitudeDeg - -0.833)).toBeLessThan(0.5);
        expect(Math.abs(dot - edge)).toBeLessThan(0.009);
      }
    });
  }

  it('detecta día polar en Lofoten el 21 de junio', () => {
    const times = sunTimes(utc('2026-06-21T12:00:00Z'), 68.2, 14.4);
    expect(times.sunrise).toBeNull();
    expect(times.sunset).toBeNull();
    expect(times.alwaysUp).toBe(true);
    expect(times.alwaysDown).toBe(false);
  });

  it('detecta noche polar en Lofoten el 21 de diciembre', () => {
    const times = sunTimes(utc('2026-12-21T12:00:00Z'), 68.2, 14.4);
    expect(times.sunrise).toBeNull();
    expect(times.sunset).toBeNull();
    expect(times.alwaysDown).toBe(true);
  });
});

describe('localSun: fases reales', () => {
  it('Lofoten nunca es noche con sol de medianoche', () => {
    const midnight = localSun(utc('2026-06-21T22:50:00Z'), 68.2, 14.4);
    expect(midnight.altitudeDeg).toBeGreaterThan(0);
    expect(midnight.phase).not.toBe('night');
  });

  it('marca el amanecer de Quito como sunrise y el atardecer como sunset', () => {
    // 2 min tras la salida y 2 min antes de la puesta (referencia NOAA).
    const dawn = localSun(utc('2026-03-20T11:20:00Z'), 0, -78.5);
    expect(dawn.rising).toBe(true);
    expect(dawn.phase).toBe('sunrise');

    const dusk = localSun(utc('2026-03-20T23:23:00Z'), 0, -78.5);
    expect(dusk.rising).toBe(false);
    expect(dusk.phase).toBe('sunset');
  });

  it('normaliza el azimut a norte = 0°', () => {
    const sun = localSun(utc('2026-06-21T12:00:00Z'), 18.466, -69.9);
    expect(sun.azimuthDeg).toBeGreaterThanOrEqual(0);
    expect(sun.azimuthDeg).toBeLessThan(360);
    // A las 08:00 locales en junio el Sol está al este (0°–180°).
    expect(sun.azimuthDeg).toBeLessThan(180);
  });
});
