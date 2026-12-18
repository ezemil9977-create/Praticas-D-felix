import { describe, expect, it } from 'vitest';
import { buscarDestinos, normalizarBusqueda } from './busqueda';
import { CATALOGO } from './catalogo';

describe('búsqueda de destinos (Fase 1)', () => {
  it('busca por nombre exacto sin importar tildes ni mayúsculas', () => {
    expect(buscarDestinos('SIDNEY').map((d) => d.id)).toEqual([40]);
    expect(buscarDestinos('sídney').map((d) => d.id)).toEqual([40]);
    expect(buscarDestinos('Paris').map((d) => d.id)).toEqual([15]);
  });

  it('admite coincidencias parciales del nombre', () => {
    expect(buscarDestinos('cana').map((d) => d.id)).toContain(1);
    expect(buscarDestinos('san').map((d) => d.nombre)).toContain('Santorini');
    expect(buscarDestinos('rio').map((d) => d.id)).toEqual(expect.arrayContaining([4]));
  });

  it('busca por país y distingue destinos con el mismo país', () => {
    const islandia = buscarDestinos('islandia');
    expect(islandia.length).toBeGreaterThanOrEqual(2);
    expect(islandia.every((d) => d.pais === 'Islandia')).toBe(true);
    const dominicana = buscarDestinos('republica dominicana');
    expect(dominicana.map((d) => d.id)).toEqual(expect.arrayContaining([1, 2, 3]));
    expect(dominicana.every((d) => d.pais === 'República Dominicana')).toBe(true);
  });

  it('combinar nombre y país estrecha el resultado', () => {
    expect(buscarDestinos('domingo republica').map((d) => d.id)).toEqual([2]);
    expect(buscarDestinos('  paris   francia ').map((d) => d.id)).toEqual([15]);
  });

  it('devuelve vacío cuando no hay coincidencias', () => {
    expect(buscarDestinos('zzzzinexistente')).toEqual([]);
    expect(buscarDestinos('punta tango imposible')).toEqual([]);
  });

  it('la consulta vacía devuelve el catálogo completo en su orden', () => {
    const todos = buscarDestinos('');
    expect(todos.length).toBe(50);
    expect(todos.map((d) => d.id)).toEqual(CATALOGO.map((d) => d.id));
    expect(buscarDestinos('   ').length).toBe(50);
  });

  it('respeta el límite de resultados y usa solo el catálogo oficial', () => {
    expect(buscarDestinos('a', 3).length).toBeLessThanOrEqual(3);
    expect(buscarDestinos('a', 0)).toEqual([]);
    for (const d of buscarDestinos('a')) {
      expect(CATALOGO.some((c) => c.id === d.id && c.nombre === d.nombre && c.pais === d.pais)).toBe(true);
    }
  });

  it('normaliza tildes, mayúsculas y espacios', () => {
    expect(normalizarBusqueda('  SÍDNEY  ')).toBe('sidney');
    expect(normalizarBusqueda('República   Dominicana')).toBe('republica dominicana');
    expect(normalizarBusqueda('SKÓGAR')).toBe('skogar');
  });
});
