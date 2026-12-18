import { describe, expect, it } from 'vitest';
import { TimeController } from './time-controller';

describe('TimeController (reloj único, Fase 3)', () => {
  it('arranca en vivo y publica cambios', () => {
    const clock = new TimeController();
    const seen: number[] = [];
    const off = clock.subscribe((ms) => seen.push(ms));

    expect(clock.isLive()).toBe(true);
    clock.setSimTime(Date.UTC(2026, 5, 21, 16, 41, 0));
    expect(clock.isLive()).toBe(false);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen[seen.length - 1]).toBe(Date.UTC(2026, 5, 21, 16, 41, 0));

    off();
    clock.setSimTime(Date.UTC(2026, 5, 22, 1, 0, 0));
    expect(seen[seen.length - 1]).toBe(Date.UTC(2026, 5, 21, 16, 41, 0));
  });

  it('mueve el deslizador dentro de las 24 h de la fecha base', () => {
    const clock = new TimeController();
    clock.setSimTime(Date.UTC(2026, 11, 21, 10, 44, 0));
    expect(clock.sliderMinutes()).toBe(10 * 60 + 44);

    clock.setSliderMinutes(0);
    expect(clock.sliderMinutes()).toBe(0);
    expect(new Date(clock.simTime()).toISOString()).toBe('2026-12-21T00:00:00.000Z');
    expect(clock.isLive()).toBe(false);

    clock.setSliderMinutes(1439);
    expect(new Date(clock.simTime()).toISOString()).toBe('2026-12-21T23:59:00.000Z');

    clock.setSliderMinutes(5000);
    expect(clock.sliderMinutes()).toBe(1439);
    clock.setSliderMinutes(-40);
    expect(clock.sliderMinutes()).toBe(0);
  });

  it('cambia la fecha conservando la hora simulada', () => {
    const clock = new TimeController();
    clock.setSimTime(Date.UTC(2026, 5, 21, 18, 30, 0));
    clock.setDate('2026-12-21');
    expect(clock.dateIso()).toBe('2026-12-21');
    expect(new Date(clock.simTime()).toISOString()).toBe('2026-12-21T18:30:00.000Z');
    expect(clock.isLive()).toBe(false);
  });

  it('ignora fechas no válidas', () => {
    const clock = new TimeController();
    clock.setSimTime(Date.UTC(2026, 5, 21, 12, 0, 0));
    const before = clock.simTime();
    clock.setDate('not-a-date');
    expect(clock.simTime()).toBe(before);
  });

  it('el tiempo simulado congela el instante y En vivo recupera la hora real', () => {
    const clock = new TimeController();
    clock.setSimTime(Date.UTC(2026, 0, 1, 8, 0, 0));
    expect(clock.isLive()).toBe(false);
    expect(new Date(clock.simTime()).toISOString()).toBe('2026-01-01T08:00:00.000Z');

    const before = Date.now();
    clock.goLive();
    expect(clock.isLive()).toBe(true);
    expect(clock.simTime()).toBeGreaterThanOrEqual(before);
  });

  it('goLive vuelve al reloj real y reinicia la fecha base', () => {
    const clock = new TimeController();
    clock.setSimTime(Date.UTC(2020, 0, 1, 0, 0, 0));
    clock.goLive();
    expect(clock.isLive()).toBe(true);
    expect(clock.dateIso()).toBe(new Date().toISOString().slice(0, 10));
  });

  it('start/stop no lanzan ni duplican el ticker', () => {
    const clock = new TimeController();
    expect(() => {
      clock.start();
      clock.start();
      clock.stop();
      clock.stop();
    }).not.toThrow();
  });
});
