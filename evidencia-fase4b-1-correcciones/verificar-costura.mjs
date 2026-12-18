import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const OUT = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(OUT, 'resultados.json'), 'utf8'));
const report = [];

for (const item of data.sizes) {
  const png = join(OUT, `${item.name}.png`);
  if (!existsSync(png) || !item.stage) continue;
  const { width, height } = { width: item.vw, height: item.vh };
  const raw = join(tmpdir(), `${item.name}.rgb`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-f', 'rawvideo', '-pix_fmt', 'rgb24', raw]);
  const b = readFileSync(raw);
  const px = (x, y) => {
    const i = (Math.round(y) * width + Math.round(x)) * 3;
    return [b[i], b[i + 1], b[i + 2]];
  };
  const s = item.stage;
  const midY = s.y + s.h / 2;
  const midX = s.x + s.w / 2;
  const edge = {
    name: item.name,
    vw: item.vw,
    vh: item.vh,
    stage: { x: Math.round(s.x), y: Math.round(s.y), w: Math.round(s.w), h: Math.round(s.h) },
    left: {
      fuera: px(s.x - 2, midY),
      dentro2: px(s.x + 2, midY),
      dentro20: px(s.x + 20, midY),
      dentro60: px(s.x + 60, midY),
    },
    bottom: {
      fuera: px(midX, s.y + s.h + 2),
      dentro2: px(midX, s.y + s.h - 2),
      dentro20: px(midX, s.y + s.h - 20),
      dentro60: px(midX, s.y + s.h - 60),
    },
    right: {
      fuera: px(s.x + s.w + 2, midY),
      dentro2: px(s.x + s.w - 2, midY),
      dentro20: px(s.x + s.w - 20, midY),
    },
  };
  report.push(edge);
}
writeFileSync(join(OUT, 'verificacion-costura.json'), JSON.stringify(report, null, 2));
for (const e of report) {
  console.log(e.name);
  console.log('  left   ', JSON.stringify(e.left));
  console.log('  bottom ', JSON.stringify(e.bottom));
  console.log('  right  ', JSON.stringify(e.right));
}
