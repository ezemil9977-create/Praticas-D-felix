import { describe, expect, it } from 'vitest';
import { DESTINOS } from './destinos.data';
import { VIDEOS_REALES, idsConVideoReal, videoRealFor } from './videos-reales.data';
import { CLIPS } from '../clips/clips.data';
import { clipStatusFor, isReproducible, mediaFor, reproducibleIds } from './media-manifest.data';
import { destinosSinVideo, getDestino } from './catalogo';

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = (s: string) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

describe('Misión 13 — correspondencia quirúrgica de los 50 vídeos reales', () => {
  it('el manifiesto tiene 50 entradas con IDs 1..50 únicos y en orden', () => {
    expect(VIDEOS_REALES.length).toBe(50);
    expect(idsConVideoReal()).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });

  it('cada nombre oficial coincide EXACTAMENTE con el catálogo (sin tocar IDs ni nombres)', () => {
    for (const v of VIDEOS_REALES) {
      const d = getDestino(v.destinoId);
      expect(d, `ID ${v.destinoId}`).toBeDefined();
      expect(v.destinoNombre).toBe(d!.nombre);
      expect(v.continente).toBe(d!.region);
    }
    expect(VIDEOS_REALES.map((v) => v.destinoNombre).sort()).toEqual(DESTINOS.map((d) => d.nombre).sort());
  });

  it('ningún archivo original se asigna a dos destinos ni dos veces al mismo', () => {
    const archivos = VIDEOS_REALES.map((v) => `${v.carpetaOriginal}/${v.archivoOriginal}`);
    expect(new Set(archivos).size).toBe(50);
    const recursos = VIDEOS_REALES.map((v) => v.recursoId);
    expect(new Set(recursos).size).toBe(50);
  });

  it('ningún destino queda sin recurso ni con recurso de otro destino', () => {
    expect(destinosSinVideo().length).toBe(0);
    expect(reproducibleIds()).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    for (const v of VIDEOS_REALES) {
      const media = mediaFor(v.destinoId);
      expect(media, `ID ${v.destinoId}`).toBeDefined();
      // Previa e inmersión viven en la carpeta del MISMO original.
      const carpeta = `media/atlas/videos/${slug(v.destinoNombre)}/`;
      expect(media!.loopUrl).toBe(`${carpeta}preview.mp4`);
      expect(media!.immersiveUrl).toBe(`${carpeta}immersive/index.m3u8`);
      expect(media!.posterUrl).toBe(`${carpeta}poster.jpg`);
    }
  });

  it('todos los clips están integrados y declaran procedencia sin inventar licencia', () => {
    expect(CLIPS.length).toBe(50);
    for (const clip of CLIPS) {
      expect(clip.status).toBe('integrated');
      expect(clip.source?.trim().length).toBeGreaterThan(0);
      expect(clip.source).toContain('NO documentados');
      expect(clipStatusFor(clip.destinoId)).toBe('integrated');
      expect(isReproducible(clip.destinoId)).toBe(true);
    }
  });

  it('resuelve por ID las equivalencias de nombre aprobadas (nunca por aproximación)', () => {
    const casos: Array<[number, string, string, 'exacta' | 'equivalencia']> = [
      [1, 'punta cana.mp4', 'america', 'exacta'],
      [2, 'Santo domingo.mp4', 'america', 'exacta'],
      [3, 'samana.mp4', 'america', 'exacta'],
      [5, 'machu pichu.mp4', 'america', 'equivalencia'],
      [20, 'costa de amalfitana.mp4', 'europa', 'equivalencia'],
      [21, 'diamond beach.mp4', 'europa', 'equivalencia'],
      [30, 'avenida de baobabs.mp4', 'africa', 'equivalencia'],
      [40, 'sidney.mp4', 'oceania', 'exacta'], // coincide al quitar la tilde de «Sídney»
      [41, 'milford sounds.mp4', 'oceania', 'equivalencia'],
      [43, 'gran arrecife de coral.mp4', 'oceania', 'equivalencia'],
      [45, 'estanbul.mp4', 'europa', 'equivalencia'],
      [50, 'parque nacional del yosemite.mp4', 'america', 'equivalencia'],
    ];
    for (const [id, archivo, carpeta, coincidencia] of casos) {
      const v = videoRealFor(id);
      expect(v, `ID ${id}`).toBeDefined();
      expect(v!.archivoOriginal).toBe(archivo);
      expect(v!.carpetaOriginal).toBe(carpeta);
      expect(v!.coincidencia).toBe(coincidencia);
    }
  });

  it('la errata estanbul.mp4 se resuelve solo hacia Estambul (ID 45)', () => {
    const conEstanbul = VIDEOS_REALES.filter((v) => fold(v.archivoOriginal).includes('estanbul'));
    expect(conEstanbul.map((v) => v.destinoId)).toEqual([45]);
    expect(conEstanbul[0].destinoNombre).toBe('Estambul');
    // Ningún otro destino usa ese archivo ni la misma carpeta derivada.
    const usos = VIDEOS_REALES.filter((v) => v.media.loopUrl === conEstanbul[0].media.loopUrl);
    expect(usos.length).toBe(1);
  });

  it('los seis destinos caribeños y los revisados conservan su propia grabación', () => {
    for (const id of [1, 2, 3, 4, 5, 45, 41]) {
      const v = videoRealFor(id)!;
      const d = getDestino(id)!;
      expect(v.destinoNombre).toBe(d.nombre);
      // Solo Estambul usa la errata «estanbul.mp4».
      if (id !== 45) expect(v.archivoOriginal).not.toBe('estanbul.mp4');
      expect(v.duracionS).toBeGreaterThan(0);
    }
    expect(videoRealFor(4)!.archivoOriginal).toBe('rio de janeiro.mp4');
    expect(videoRealFor(3)!.archivoOriginal).toBe('samana.mp4');
  });

  it('cada entrada declara los campos obligatorios del manifiesto', () => {
    for (const v of VIDEOS_REALES) {
      expect(v.destinoId).toBeGreaterThanOrEqual(1);
      expect(v.destinoId).toBeLessThanOrEqual(50);
      expect(v.destinoNombre.trim().length).toBeGreaterThan(0);
      expect(['América', 'Europa', 'África', 'Asia', 'Oceanía']).toContain(v.continente);
      expect(v.archivoOriginal.toLowerCase().endsWith('.mp4')).toBe(true);
      expect(['africa', 'america', 'asia', 'europa', 'oceania']).toContain(v.carpetaOriginal);
      expect(v.recursoId.startsWith(`atlas-${String(v.destinoId).padStart(2, '0')}-`)).toBe(true);
      expect(['exacta', 'equivalencia']).toContain(v.coincidencia);
      expect(v.estado).toBe('integrated');
      expect(v.duracionS).toBeGreaterThan(0);
    }
  });
});
