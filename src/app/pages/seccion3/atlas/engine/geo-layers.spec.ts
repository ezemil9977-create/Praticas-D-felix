import { describe, expect, it } from 'vitest';
import { applyGeoVisibility, visibleGeoLineIds } from './geo-layers';
import { GEO_STATE_DEFAULT } from '../core/geo-state';
import type { GeoLayerState } from '../core/geo-state';

function stateWith(patch: Partial<GeoLayerState>): GeoLayerState {
  return { ...GEO_STATE_DEFAULT, ...patch };
}

describe('visibilidad de líneas y fronteras (actualización de menú)', () => {
  it('con las líneas apagadas no queda ninguna línea principal visible', () => {
    expect(visibleGeoLineIds(stateWith({ lines: false }))).toEqual([]);
  });

  it('con las líneas encendidas aparecen las referencias principales', () => {
    const ids = visibleGeoLineIds(
      stateWith({ lines: true, equator: true, tropics: true, polarCircles: true, greenwich: true, antimeridian: true })
    );
    expect(ids).toContain('equator');
    expect(ids).toContain('cancer');
    expect(ids).toContain('capricorn');
    expect(ids).toContain('arctic');
    expect(ids).toContain('antarctic');
    expect(ids).toContain('greenwich');
    expect(ids).toContain('antimeridian');
  });

  it('las fronteras son independientes de las líneas', () => {
    expect(stateWith({ lines: false, borders: true }).borders).toBe(true);
    expect(stateWith({ lines: true, borders: false }).borders).toBe(false);
  });

  it('applyGeoVisibility oculta las líneas y respeta las fronteras', () => {
    const visibility = new Map<string, boolean>();
    const layers = {
      borders: { visible: true },
      group: {
        traverse(cb: (obj: { name: string; visible?: boolean }) => void) {
          for (const name of [
            'atlas-line-group-equator',
            'atlas-line-group-greenwich',
            'atlas-line-group-antimeridian',
          ]) {
            const obj = { name, visible: true };
            cb(obj);
            visibility.set(name, !!obj.visible);
          }
        },
      },
      polesGroup: { visible: true },
      gridGroup: { visible: true },
      selectedBorders: null,
      lineGroups: {},
      materials: new Map(),
    } as never;

    applyGeoVisibility(
      layers,
      stateWith({ lines: false, borders: true, poles: false, grid: false })
    );
    expect(visibility.get('atlas-line-group-equator')).toBe(false);
    expect(visibility.get('atlas-line-group-greenwich')).toBe(false);
    expect(visibility.get('atlas-line-group-antimeridian')).toBe(false);
    expect((layers as { borders: { visible: boolean } }).borders.visible).toBe(true);

    applyGeoVisibility(
      layers,
      stateWith({ lines: true, borders: false, poles: true, grid: true })
    );
    expect(visibility.get('atlas-line-group-equator')).toBe(true);
    expect((layers as { borders: { visible: boolean } }).borders.visible).toBe(false);
  });
});
