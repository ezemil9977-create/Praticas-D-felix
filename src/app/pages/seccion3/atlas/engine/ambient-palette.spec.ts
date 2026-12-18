import { averageBlock, paletteBackground, rgbToCss } from './ambient-palette';

describe('paleta de respaldo de la iluminación ambiental', () => {
  it('rgbToCss redondea y respeta el alfa', () => {
    expect(rgbToCss({ r: 10.4, g: 200.6, b: -3 })).toBe('rgb(10,201,0)');
    expect(rgbToCss({ r: 255, g: 0, b: 128 }, 0.5)).toBe('rgba(255,0,128,0.5)');
  });

  it('sin una cuadrícula completa no inventa fondo', () => {
    expect(paletteBackground([])).toBe('none');
  });

  it('genera capas radiales, lineales, foco y viñeta con los colores muestreados', () => {
    const colors = Array.from({ length: 9 }, (_, i) => ({ r: i * 10, g: 50, b: 100 }));
    const css = paletteBackground(colors);
    // Foco + 4 bordes + viñeta.
    expect(css.split('radial-gradient').length - 1).toBe(6);
    // Reflejo inferior + degradado vertical.
    expect(css.split('linear-gradient').length - 1).toBe(2);
    // Base translúcida: la miniatura del póster va debajo.
    expect(css).toContain('rgba(10,50,100,0.34)');
    expect(css).toContain('rgba(70,50,100,0.34)');
    expect(css).toContain('rgba(30,50,100,0.5)');
    expect(css).toContain('rgba(50,50,100,0.5)');
    // El foco usa la zona más luminosa (índice 8, esquina inferior derecha).
    expect(css).toContain('rgba(80,50,100,0.5)');
    expect(css).toContain('rgba(2,3,6,0.55)');
  });

  it('averageBlock promedia solo el bloque pedido', () => {
    // 4×4: mitad izquierda roja, mitad derecha azul.
    const data = new Uint8ClampedArray(4 * 4 * 4);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const i = (y * 4 + x) * 4;
        data[i] = x < 2 ? 200 : 0;
        data[i + 2] = x < 2 ? 0 : 200;
        data[i + 3] = 255;
      }
    }
    expect(averageBlock(data, 4, 0, 0, 2, 4)).toEqual({ r: 200, g: 0, b: 0 });
    expect(averageBlock(data, 4, 2, 0, 4, 4)).toEqual({ r: 0, g: 0, b: 200 });
  });
});
