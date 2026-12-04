#!/usr/bin/env node
// Render a drawn-in-code piece in Node: no browser, no download.
//
//   node render.mjs piece.js                      still -> out/<name>.png ; film -> out/<name>.mp4
//   node render.mjs piece.js --ppm 4              quick proof at lower resolution (pixels per mm)
//   node render.mjs piece.js --times 0,2,4.5,8    film: one PNG per time + a contact sheet (<name>-sheet.png)
//   node render.mjs piece.js --from 3 --to 6      film: only that stretch
//   node render.mjs piece.js --out somewhere      output folder (default: ./out next to the piece)
//
// A piece is a CommonJS file that sets module.exports = { title, kind: 'still'|'film', sheet, duration?, fps?,
// boil?, draw(S, f) }. The engine is available as the global DrawKit (same as in the browser).
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { spawn, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const DK = require(path.join(here, '..', 'engine', 'drawkit.js'));
globalThis.DrawKit = DK;

const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--') && /\.c?js$/.test(a));
if (!file) { console.error('usage: node render.mjs piece.js [--ppm n] [--times a,b,c] [--from s --to s] [--out dir]'); process.exit(1); }
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const piece = require(path.resolve(file));
const name = path.basename(file).replace(/\.c?js$/, '');
const out = path.resolve(arg('out', path.join(path.dirname(path.resolve(file)), 'out')));
fs.mkdirSync(out, { recursive: true });
const cfg = { ...piece.sheet };
if (arg('ppm')) cfg.ppm = +arg('ppm');
const sec = (t0) => ((Date.now() - t0) / 1000).toFixed(1) + ' s';

function toRGB(S) {
  const n = S.W * S.H * 3, b = Buffer.allocUnsafe(n), rgb = S.rgb;
  for (let i = 0; i < n; i++) { const v = rgb[i]; b[i] = v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0; }
  return b;
}

if (piece.kind !== 'film') {
  const t0 = Date.now(), S = DK.sheet(cfg);
  piece.draw(S, { DK });
  const f = path.join(out, name + '.png');
  S.save(f);
  console.log(`${f}  ${S.W}x${S.H}  ${S.marks} marks  ${sec(t0)}`);
} else {
  const fps = piece.fps ?? 24, duration = piece.duration ?? 10;
  const F = DK.film({ ...cfg, fps, duration, boil: piece.boil ?? 0.6, twos: piece.twos ?? true });
  const frame = (t) => F.draw(t, (S, f) => piece.draw(S, { ...f, DK }));
  const times = arg('times');
  if (times) {
    const ts = times.split(',').map(Number), files = [];
    for (const t of ts) {
      const t0 = Date.now(), S = frame(t), f = path.join(out, `${name}-t${t.toFixed(2)}.png`);
      S.save(f); files.push(f);
      console.log(`${f}  ${sec(t0)}`);
    }
    // contact sheet: up to 4 across, each frame at 480 px wide
    const cols = Math.min(4, files.length), rows = Math.ceil(files.length / cols);
    const inputs = files.flatMap((f) => ['-i', f]);
    const lay = files.map((_, i) => `${(i % cols) * 480}_${Math.floor(i / cols) * Math.round((480 * F.S.H) / F.S.W)}`).join('|');
    const scaled = files.map((_, i) => `[${i}:v]scale=480:-2[s${i}]`).join(';');
    if (files.length < 2) process.exit(0);
    const sheetFile = path.join(out, `${name}-sheet.png`);
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', `${scaled};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${lay}:fill=0x222222`, '-frames:v', '1', sheetFile], { stdio: 'inherit' });
    if (files.length > 1 && r.status === 0) console.log(sheetFile + `  (${cols}x${rows})`);
  } else {
    const from = +arg('from', 0), to = +arg('to', duration), n = Math.round((to - from) * fps);
    const f = path.join(out, name + '.mp4'), t0 = Date.now();
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${F.S.W}x${F.S.H}`, '-r', String(fps), '-i', '-',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'slow', '-movflags', '+faststart', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    let last = -1, buf = null;
    for (let i = 0; i < n; i++) {
      const t = from + i / fps, step = F.step(t);
      if (step !== last) { buf = toRGB(frame(t)); last = step; }
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % fps === 0) process.stdout.write(`\r${(t).toFixed(1)} / ${to} s  (${sec(t0)})   `);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log(`\n${f}  ${F.S.W}x${F.S.H}  ${n} frames  ${sec(t0)}`);
  }
}
