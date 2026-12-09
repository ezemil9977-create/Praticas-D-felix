import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RAW = path.join(ROOT, 'raw-videos');
const OUT = path.join(ROOT, 'public', 'assets', 'media', 'destinos');
mkdirSync(OUT, { recursive: true });

const grade = 'eq=contrast=1.08:saturation=1.25:brightness=0.02,colorbalance=rs=.04:bs=-.04,vignette=PI/4';
const scaleCrop = 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720';

function dur(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file], { encoding: 'utf8' });
  return parseFloat(out.trim());
}

function run(args) {
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
}

const names = ['punta-cana', 'samana', 'santo-domingo', 'puerto-plata'];
const files = {
  'punta-cana': 'punta-cana.mp4',
  'samana': 'samana.mp4',
  'santo-domingo': 'santo-domingo.mp4',
  'puerto-plata': 'puerto-plata.mp4',
};

for (const name of names) {
  const input = path.join(RAW, files[name]);
  const output = path.join(OUT, `${name}.mp4`);
  const poster = path.join(OUT, `${name}.jpg`);
  const D = dur(input);
  console.log(name, 'duration', D);

  if (D < 8) {
    // single segment recut to duration
    const segDur = D - 0.5 > 0 ? D - 0.5 : D;
    const fadeOutStart = Math.max(0, segDur - 0.4);
    const filter = `${scaleCrop},${grade},zoompan=z='min(1+0.08*on/${Math.round(segDur*30)},1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:fps=30:s=1280x720,fade=t=in:st=0:d=0.4,fade=t=out:st=${fadeOutStart}:d=0.4,format=yuv420p`;
    run(['-y', '-i', input, '-t', String(segDur), '-vf', filter, '-r', '30', '-an', '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', '-pix_fmt', 'yuv420p', output]);
  } else {
    const start1 = 1;
    const start2 = Math.max(1, D - 5.5);
    const segDur = 4.5;
    const xfadeOffset = segDur - 0.5;
    const totalDur = segDur * 2 - 0.5;
    const fadeOutStart = totalDur - 0.4;
    const filterComplex = [
      `[0:v]trim=start=${start1}:duration=${segDur},setpts=PTS-STARTPTS,${scaleCrop}[a];`,
      `[0:v]trim=start=${start2}:duration=${segDur},setpts=PTS-STARTPTS,${scaleCrop}[b];`,
      `[a][b]xfade=transition=fade:duration=0.5:offset=${xfadeOffset}[v];`,
      `[v]${grade},zoompan=z='min(1+0.08*on/${Math.round(totalDur*30)},1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:fps=30:s=1280x720,fade=t=in:st=0:d=0.4,fade=t=out:st=${fadeOutStart}:d=0.4,format=yuv420p[out]`,
    ].join('');
    run(['-y', '-i', input, '-filter_complex', filterComplex, '-map', '[out]', '-r', '30', '-an', '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', '-pix_fmt', 'yuv420p', output]);
  }

  // poster at second 1
  run(['-y', '-ss', '1', '-i', output, '-frames:v', '1', '-update', '1', '-q:v', '3', poster]);
}

// Reel
const reel = path.join(ROOT, 'public', 'assets', 'media', 'explora-reel.mp4');
const reelPoster = path.join(ROOT, 'public', 'assets', 'media', 'explora-reel.jpg');
const music = path.join(RAW, 'music.mp3');
const hasMusic = existsSync(music);

// build concat with xfade chain
let fc = '';
const inputs = names.map((n) => path.join(OUT, `${n}.mp4`));
// Each edit ~9 or less. Use xfade between each.
// We'll generate filter chain dynamically.
const segs = names.map((_, i) => `[${i}:v]`);
// durations
const ds = names.map((n) => dur(path.join(OUT, `${n}.mp4`)));
// cumulative offsets
let offsets = [];
let cum = 0;
for (let i = 0; i < ds.length - 1; i++) {
  cum += ds[i] - 0.5;
  offsets.push(cum);
}
// chain
let prev = '0:v';
let chain = '';
for (let i = 1; i < names.length; i++) {
  const outLabel = i === names.length - 1 ? 'v' : `v${i}`;
  chain += `[${prev}][${i}:v]xfade=transition=fade:duration=0.5:offset=${offsets[i-1].toFixed(2)}[${outLabel}];`;
  prev = outLabel;
}
// final grade/fade maybe already in edits; just ensure format
const finalFilter = chain + (chain ? '' : '') + `[v]format=yuv420p[out]`;
const args = ['-y'];
for (const inp of inputs) args.push('-i', inp);
if (hasMusic) args.push('-i', music);
args.push('-filter_complex', finalFilter.replace('[v]format=yuv420p[out]', '[v]format=yuv420p[out]'));
args.push('-map', '[out]');
if (hasMusic) {
  // mix audio with volume and fades
  const audioDur = ds.reduce((a,b)=>a+b,0) - (names.length-1)*0.5;
  args.push('-map', `${names.length}:a`);
  args.push('-filter:a', `volume=0.6,afade=t=in:st=0:d=1,afade=t=out:st=${(audioDur-2).toFixed(2)}:d=2`);
}
args.push('-r', '30', '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', '-pix_fmt', 'yuv420p');
if (!hasMusic) args.push('-an');
args.push(reel);
run(args);

run(['-y', '-ss', '1', '-i', reel, '-frames:v', '1', '-update', '1', '-q:v', '3', reelPoster]);

console.log('DONE');
for (const f of [...names.map(n=>path.join(OUT,`${n}.mp4`)), reel]) {
  console.log(f, (statSync(f).size/1024/1024).toFixed(2), 'MB');
}