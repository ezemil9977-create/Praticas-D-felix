/**
 * Herramientas de imagen para la auditoría (sin dependencias):
 *   node imgtool.mjs resize <src> <dst> <ancho>
 *   node imgtool.mjs crop <src> <dst> <x> <y> <w> <h> [zoom]
 */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { decodePng, bilinear } from './png.mjs';

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c;
    }
    return t;
  })());
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

export function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const [, , cmd, src, dst, ...rest] = process.argv;
const img = decodePng(src);

if (cmd === 'resize') {
  const target = Number(rest[0]);
  const scale = target / img.width;
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = bilinear(img, (x + 0.5) / scale - 0.5, (y + 0.5) / scale - 0.5);
      const d = (y * w + x) * 4;
      out[d] = p[0];
      out[d + 1] = p[1];
      out[d + 2] = p[2];
      out[d + 3] = 255;
    }
  }
  writeFileSync(dst, encodePng(w, h, out));
  console.log(`resize ${w}x${h}`);
} else if (cmd === 'crop') {
  const [x0, y0, cw, ch, zoomRaw] = rest.map(Number);
  const zoom = zoomRaw || 1;
  const w = Math.round(cw * zoom);
  const h = Math.round(ch * zoom);
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = bilinear(img, x0 + (x + 0.5) / zoom - 0.5, y0 + (y + 0.5) / zoom - 0.5);
      const d = (y * w + x) * 4;
      out[d] = p[0];
      out[d + 1] = p[1];
      out[d + 2] = p[2];
      out[d + 3] = 255;
    }
  }
  writeFileSync(dst, encodePng(w, h, out));
  console.log(`crop ${w}x${h}`);
} else {
  console.log('uso: resize|crop');
}
