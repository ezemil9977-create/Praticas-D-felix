import { describe, expect, it } from 'vitest';
import { DESTINOS } from './destinos.data';
import {
  CATALOGO,
  destinoPosition,
  destinoSolarState,
  destinoTimeZone,
  destinosByRegion,
  destinosSinVideo,
  getDestino,
} from './catalogo';
import { clipStatusFor, isReproducible, mediaFor, reproducibleIds } from './media-manifest.data';
import { CLIPS } from '../clips/clips.data';
import { latLngToVec3 } from '../core/geo';

function isValidIana(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

describe('catálogo oficial de 50 destinos (Fase 4)', () => {
  it('contiene exactamente 50 destinos con IDs 1..50 únicos y en orden', () => {
    expect(DESTINOS.length).toBe(50);
    expect(CATALOGO).toBe(DESTINOS);
    const ids = DESTINOS.map((d) => d.id);
    expect(new Set(ids).size).toBe(50);
    expect(ids).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });

  it('toda coordenada es válida y ningún campo obligatorio está vacío', () => {
    for (const d of DESTINOS) {
      expect(d.lat).toBeGreaterThanOrEqual(-90);
      expect(d.lat).toBeLessThanOrEqual(90);
      expect(d.lon).toBeGreaterThanOrEqual(-180);
      expect(d.lon).toBeLessThanOrEqual(180);
      expect(Number.isFinite(d.lat)).toBe(true);
      expect(Number.isFinite(d.lon)).toBe(true);
      expect(d.nombre.trim().length).toBeGreaterThan(0);
      expect(d.pais.trim().length).toBeGreaterThan(0);
      expect(d.punto.trim().length).toBeGreaterThan(0);
      expect(d.region.trim().length).toBeGreaterThan(0);
      expect(d.descripcion.trim().length).toBeGreaterThan(0);
      expect(d.fuente.trim().length).toBeGreaterThan(0);
      expect(Number.isFinite(d.altitudM)).toBe(true);
      expect(d.altitudM).toBeGreaterThanOrEqual(0);
    }
  });

  it('todas las zonas horarias son IANA válidas', () => {
    for (const d of DESTINOS) expect(isValidIana(d.tz), `${d.id} ${d.tz}`).toBe(true);
  });

  it('conserva las correcciones aprobadas (ID 22 y ID 30)', () => {
    const capadocia = getDestino(22);
    expect(capadocia?.nombre).toBe('Capadocia');
    expect(capadocia?.punto).toContain('Göreme');
    expect(capadocia?.tz).toBe('Europe/Istanbul');

    const baobabs = getDestino(30);
    expect(baobabs?.nombre).toBe('Avenida de los Baobabs');
    expect(baobabs?.tz).toBe('Indian/Antananarivo');
    expect(baobabs?.tz).not.toBe('Africa/Nairobi');
  });

  it('la búsqueda por ID funciona y rechaza IDs inexistentes', () => {
    expect(getDestino(1)?.nombre).toBe('Punta Cana');
    expect(getDestino(50)?.nombre).toBe('Parque Nacional de Yosemite');
    expect(getDestino(0)).toBeUndefined();
    expect(getDestino(51)).toBeUndefined();
    expect(destinoTimeZone(2)).toBe('America/Santo_Domingo');
    expect(destinoTimeZone(999)).toBeUndefined();
  });

  it('la conversión geográfica usa la función compartida y produce el radio pedido', () => {
    for (const d of DESTINOS) {
      const expected = latLngToVec3(d.lat, d.lon, 1.02);
      const actual = destinoPosition(d.id, 1.02);
      expect(actual).toEqual(expected);
      const len = Math.hypot(actual!.x, actual!.y, actual!.z);
      expect(len).toBeCloseTo(1.02, 9);
    }
    expect(destinoPosition(999)).toBeUndefined();
  });

  it('el contexto solar se resuelve con el motor solar existente', () => {
    const instant = new Date('2026-06-21T12:00:00Z');
    for (const d of DESTINOS) {
      const state = destinoSolarState(d.id, instant);
      expect(state).toBeDefined();
      expect(Number.isFinite(state!.altitudeDeg)).toBe(true);
      expect(Number.isFinite(state!.azimuthDeg)).toBe(true);
      expect(['night', 'blue-hour', 'sunrise', 'golden-hour', 'day', 'sunset']).toContain(state!.phase);
      const len = Math.hypot(state!.sunDir.x, state!.sunDir.y, state!.sunDir.z);
      expect(len).toBeCloseTo(1, 6);
    }
    expect(destinoSolarState(999, instant)).toBeUndefined();
    // Caso polar del catálogo: Lofoten de día en julio nunca es noche.
    const lofoten = destinoSolarState(48, new Date('2026-07-01T12:00:00Z'));
    expect(lofoten?.phase).not.toBe('night');
  });

  it('los 50 destinos tienen grabación real integrada (Misión 13, certificación del propietario)', () => {
    // Integración quirúrgica: cada destino recibe su propio MP4 original y sus
    // derivados (previa + inmersivo) salen de ese mismo archivo.
    expect(CLIPS.length).toBe(50);
    expect(reproducibleIds()).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(destinosSinVideo().length).toBe(0);
    for (const d of DESTINOS) {
      expect(isReproducible(d.id), `${d.id}`).toBe(true);
      expect(mediaFor(d.id), `${d.id}`).toBeDefined();
      expect(clipStatusFor(d.id)).toBe('integrated');
    }
  });

  it('no existen referencias a destinos inexistentes en los clips', () => {
    const ids = new Set(DESTINOS.map((d) => d.id));
    for (const clip of CLIPS) expect(ids.has(clip.destinoId)).toBe(true);
  });

  it('la distribución por región coincide con el XLSX oficial', () => {
    expect(destinosByRegion('América').length).toBe(13);
    expect(destinosByRegion('Europa').length).toBe(12);
    expect(destinosByRegion('África').length).toBe(8);
    expect(destinosByRegion('Asia').length).toBe(12);
    expect(destinosByRegion('Oceanía').length).toBe(5);
  });

  it('la clasificación en siete regiones geográficas cubre los 50 sin duplicar ni perder destinos', async () => {
    const { GEO_REGIONS, destinosByGeoRegion, geoRegionOf } = await import('./regiones');
    expect(GEO_REGIONS.map((r) => r.id)).toEqual([
      'america-norte',
      'america-central-caribe',
      'america-sur',
      'europa',
      'africa',
      'asia',
      'oceania',
    ]);
    const all = GEO_REGIONS.flatMap((r) => destinosByGeoRegion(r.id));
    expect(all.length).toBe(50);
    expect(new Set(all.map((d) => d.id)).size).toBe(50);
    expect(all.map((d) => d.id).sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(destinosByGeoRegion('america-norte').map((d) => d.id)).toEqual([6, 7, 50]);
    expect(destinosByGeoRegion('america-central-caribe').map((d) => d.id)).toEqual([1, 2, 3]);
    expect(destinosByGeoRegion('america-sur').map((d) => d.id)).toEqual([4, 5, 8, 9, 10, 11, 12]);
    expect(destinosByGeoRegion('europa').length).toBe(12);
    expect(destinosByGeoRegion('africa').length).toBe(8);
    expect(destinosByGeoRegion('asia').length).toBe(12);
    expect(destinosByGeoRegion('oceania').length).toBe(5);
    // RD queda en Central/Caribe; la clasificación no modifica el catálogo.
    expect(geoRegionOf(getDestino(1)!)).toBe('america-central-caribe');
    expect(getDestino(1)?.region).toBe('América');
    expect(getDestino(1)?.lat).toBe(18.5601);
  });

  it('un clip integrado solo es reproducible con procedencia y formato válidos', async () => {
    const { isValidClip } = await import('./media-manifest.data');
    const base = { id: 'c1', destinoId: 1, title: 'Punta Cana', status: 'integrated' as const };
    expect(isValidClip({ ...base, media: { loopUrl: 'media/atlas/videos/punta-cana-loop.mp4' } })).toBe(false);
    expect(
      isValidClip({
        ...base,
        source: 'maestro: punta-cana-original.mp4 (CC BY 4.0, Wikimedia Commons)',
        media: { loopUrl: 'media/atlas/videos/punta-cana-loop.mp4' },
      }),
    ).toBe(true);
    expect(
      isValidClip({
        ...base,
        source: 'maestro documentado',
        media: { loopUrl: 'media/atlas/videos/punta-cana-loop.webm' },
      }),
    ).toBe(false);
    expect(
      isValidClip({
        ...base,
        source: 'maestro documentado',
        media: { immersiveUrl: 'media/atlas/videos/punta-cana/index.m3u8' },
      }),
    ).toBe(true);
  });
});
