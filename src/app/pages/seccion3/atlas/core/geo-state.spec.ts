import { describe, expect, it } from 'vitest';
import { GEO_STATE_DEFAULT, applyGeoPreset, normalizeGeoState } from './geo-state';

describe('estado geográfico y presets (Misión 10.2 + actualización de menú)', () => {
  it('los valores por defecto son el globo cinematográfico con nombres siempre activos', () => {
    expect(GEO_STATE_DEFAULT.clouds).toBe(true);
    expect(GEO_STATE_DEFAULT.borders).toBe(false);
    expect(GEO_STATE_DEFAULT.labels).toBe(true);
    expect(GEO_STATE_DEFAULT.lines).toBe(true);
    expect(GEO_STATE_DEFAULT.equator).toBe(true);
  });

  it('el preset Cinemático apaga fronteras y líneas pero conserva las nubes del usuario y los nombres', () => {
    const withCloudsOff = { ...GEO_STATE_DEFAULT, clouds: false, borders: true, labels: false };
    const next = applyGeoPreset('cinematic', withCloudsOff);
    expect(next.clouds).toBe(false);
    expect(next.borders).toBe(false);
    expect(next.labels).toBe(true);
    expect(next.lines).toBe(false);
    expect(next.grid).toBe(false);
    expect(next.poles).toBe(false);
  });

  it('el preset Geográfico enciende fronteras, líneas y referencias principales, con nombres', () => {
    const next = applyGeoPreset('geographic', GEO_STATE_DEFAULT);
    expect(next.borders).toBe(true);
    expect(next.labels).toBe(true);
    expect(next.equator).toBe(true);
    expect(next.tropics).toBe(true);
    expect(next.greenwich).toBe(true);
    expect(next.antimeridian).toBe(true);
    expect(next.grid).toBe(false);
  });

  it('el preset Exploración añade la grilla configurable y mantiene los nombres', () => {
    const next = applyGeoPreset('exploration', GEO_STATE_DEFAULT);
    expect(next.borders).toBe(true);
    expect(next.labels).toBe(true);
    expect(next.grid).toBe(true);
    expect(next.gridStep).toBeGreaterThan(0);
  });

  it('los presets no bloquean el ajuste fino: se puede volver a apagar cada capa configurable', () => {
    const geo = applyGeoPreset('geographic', GEO_STATE_DEFAULT);
    const tuned = { ...geo, borders: false };
    expect(tuned.borders).toBe(false);
    expect(tuned.labels).toBe(true);
    const noLines = { ...geo, lines: false };
    expect(noLines.lines).toBe(false);
    expect(noLines.labels).toBe(true);
  });

  it('normalizeGeoState repone los nombres ante cualquier estado con labels apagado', () => {
    const off = { ...GEO_STATE_DEFAULT, labels: false, clouds: false, lines: false };
    const fixed = normalizeGeoState(off);
    expect(fixed.labels).toBe(true);
    expect(fixed.clouds).toBe(false);
    expect(fixed.lines).toBe(false);
  });

  it('ningún preset apaga los nombres, partan de labels apagado o encendido', () => {
    for (const preset of ['cinematic', 'geographic', 'exploration'] as const) {
      expect(applyGeoPreset(preset, { ...GEO_STATE_DEFAULT, labels: false }).labels).toBe(true);
      expect(applyGeoPreset(preset, GEO_STATE_DEFAULT).labels).toBe(true);
    }
  });
});
