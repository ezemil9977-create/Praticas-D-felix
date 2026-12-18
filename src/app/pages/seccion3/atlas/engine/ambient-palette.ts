/**
 * Paleta de respaldo de la iluminación ambiental.
 *
 * El pase WebGL pinta la luz dinámica. Esta paleta es la base estática:
 * - respaldo si el motor no dibuja (T3, WebGL caído, primeros milisegundos),
 * - y fondo bajo el vídeo para que nunca se vea negro puro.
 *
 * Se calcula UNA vez por destino desde el póster (mismo origen) y se convierte
 * en degradados CSS. Sin desenfoque de pantalla completa: el desenfoque de
 * `filter: blur()` sobre todo el visor es caro en equipos lentos.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Cuadrícula de muestreo del póster: 3 columnas × 3 filas. */
export const PALETTE_GRID = 3;

export function rgbToCss(c: Rgb, alpha = 1): string {
  const clamp = (v: number): number => Math.min(255, Math.max(0, Math.round(v)));
  return alpha >= 1
    ? `rgb(${clamp(c.r)},${clamp(c.g)},${clamp(c.b)})`
    : `rgba(${clamp(c.r)},${clamp(c.g)},${clamp(c.b)},${alpha})`;
}

/**
 * Degradados suaves a partir de los colores de la cuadrícula.
 * Índice = fila * 3 + columna (arriba → abajo, izquierda → derecha).
 */
export function paletteBackground(colors: readonly Rgb[]): string {
  if (colors.length < 9) return 'none';
  const at = (row: number, col: number): Rgb => colors[row * PALETTE_GRID + col];

  // Zona más luminosa: el foco se coloca en el borde más cercano, nunca en
  // el centro (el centro lo ocupa el vídeo). Cambia con cada póster.
  const luma = (c: Rgb): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
  let best = 4;
  for (let i = 0; i < 9; i++) if (luma(colors[i]) > luma(colors[best])) best = i;
  const row = Math.floor(best / PALETTE_GRID);
  const col = best % PALETTE_GRID;
  const x = [17, 50, 83][col];
  const y = row === 0 ? 0 : row === 2 ? 100 : col === 0 ? 0 : 100;
  const hot = colors[best];

  const layers = [
    // Foco de la zona luminosa.
    `radial-gradient(ellipse 55% 42% at ${x}% ${y}%, ${rgbToCss(hot, 0.5)} 0%, ${rgbToCss(hot, 0)} 70%)`,
    // Reflejo del borde inferior.
    `linear-gradient(0deg, ${rgbToCss(at(2, 1), 0.45)} 0%, ${rgbToCss(at(2, 1), 0)} 34%)`,
    `radial-gradient(ellipse 95% 60% at 50% 0%, ${rgbToCss(at(0, 1), 0.55)} 0%, ${rgbToCss(at(0, 1), 0)} 72%)`,
    `radial-gradient(ellipse 95% 60% at 50% 100%, ${rgbToCss(at(2, 1), 0.55)} 0%, ${rgbToCss(at(2, 1), 0)} 72%)`,
    `radial-gradient(ellipse 60% 115% at 0% 50%, ${rgbToCss(at(1, 0), 0.5)} 0%, ${rgbToCss(at(1, 0), 0)} 70%)`,
    `radial-gradient(ellipse 60% 115% at 100% 50%, ${rgbToCss(at(1, 2), 0.5)} 0%, ${rgbToCss(at(1, 2), 0)} 70%)`,
    // Base translúcida: deja ver la miniatura real del póster que va debajo.
    `linear-gradient(180deg, ${rgbToCss(at(0, 1), 0.34)} 0%, ${rgbToCss(at(1, 1), 0.26)} 55%, ${rgbToCss(at(2, 1), 0.34)} 100%)`,
    // Viñeta: evita un marco luminoso artificial en el borde de la pantalla.
    `radial-gradient(ellipse 90% 80% at 50% 50%, rgba(0,0,0,0) 58%, rgba(2,3,6,0.55) 100%)`,
  ];
  return layers.join(', ');
}

/** Media de color de un bloque de píxeles RGBA. */
export function averageBlock(
  data: Uint8ClampedArray,
  width: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): Rgb {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
  }
  if (n === 0) return { r: 0, g: 0, b: 0 };
  return { r: r / n, g: g / n, b: b / n };
}

/**
 * Miniatura del póster para el respaldo estático (T3 y arranque).
 *
 * Se reduce a 32×18 y el navegador la escala con interpolación: el resultado
 * es una mancha suave CON estructura (cielo arriba, suelo abajo), sin
 * `filter: blur()` de pantalla completa, que en móvil bajaba a 10–12 fps.
 * Se devuelve como data URL para no añadir peticiones ni tocar el póster.
 */
export function paletteImage(image: CanvasImageSource, width = 32, height = 18): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.round(width));
    canvas.height = Math.max(2, Math.round(height));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return '';
    ctx.filter = 'saturate(1.35) brightness(0.82) contrast(1.05)';
    // Recorte tipo cover: conserva la proporción y llena la miniatura.
    const iw = (image as HTMLImageElement).naturalWidth || canvas.width;
    const ih = (image as HTMLImageElement).naturalHeight || canvas.height;
    const scale = Math.max(canvas.width / iw, canvas.height / ih);
    const sw = canvas.width / scale;
    const sh = canvas.height / scale;
    ctx.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch {
    return '';
  }
}

/**
 * Lee una imagen pequeña y devuelve 9 colores. Solo se llama una vez por
 * apertura; no hay lectura de píxeles por fotograma.
 */
export function samplePalette(image: CanvasImageSource, size = 48): Rgb[] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return [];
  ctx.drawImage(image, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  const cell = size / PALETTE_GRID;
  const out: Rgb[] = [];
  for (let row = 0; row < PALETTE_GRID; row++) {
    for (let col = 0; col < PALETTE_GRID; col++) {
      out.push(
        averageBlock(
          data,
          size,
          Math.floor(col * cell),
          Math.floor(row * cell),
          Math.floor((col + 1) * cell),
          Math.floor((row + 1) * cell)
        )
      );
    }
  }
  return out;
}
