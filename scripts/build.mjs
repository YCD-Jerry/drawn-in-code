#!/usr/bin/env node
// Bundle a piece into ONE self-contained HTML file: the engine + the piece + a small player. No images, no
// network: every mark is made by the script when the page opens.
//
//   node build.mjs piece.js [--out dir] [--seconds 9]
//
// still: the picture draws itself stroke by stroke in the order it was made (default 9 s), click to redraw.
//        ?render  -> draw at once (for screenshots), ?ppm=4 -> lighter page.
// film:  plays in a loop at 12 drawings a second (as fast as the device allows), ?t=3.5 freezes one moment.
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--') && /\.c?js$/.test(a));
if (!file) { console.error('usage: node build.mjs piece.js [--out dir] [--seconds n]'); process.exit(1); }
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const require = createRequire(import.meta.url);
globalThis.DrawKit = require(path.join(here, '..', 'engine', 'drawkit.js'));
const piece = require(path.resolve(file));
const name = path.basename(file).replace(/\.c?js$/, '');
const out = path.resolve(arg('out', path.join(path.dirname(path.resolve(file)), 'out')));
fs.mkdirSync(out, { recursive: true });

// inline safely: a '</script' inside the code would end the script tag early
const safe = (code) => code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const engine = safe(fs.readFileSync(path.join(here, '..', 'engine', 'drawkit.js'), 'utf8'));
const src = safe(fs.readFileSync(path.resolve(file), 'utf8'));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const title = piece.title || name, caption = piece.caption || '', sign = piece.sign || '';
const paperBg = piece.page?.background || '#efe9dc', ink = piece.page?.ink || '#5b5348';

const player = `
(function () {
  var P = window.PIECE, DK = window.DrawKit, cv = document.getElementById('c'), q = new URLSearchParams(location.search);
  var cfg = Object.assign({}, P.sheet); if (q.get('ppm')) cfg.ppm = +q.get('ppm');
  var raf = window.requestAnimationFrame.bind(window);
  if (P.kind !== 'film') {
    var drawSeconds = +(q.get('seconds') || ${+arg('seconds', 0) || 'P.drawSeconds || 9'}), gen = 0;
    var start = function () {
      var my = ++gen, S = DK.sheet(cfg);
      if (q.has('render')) { P.draw(S, { DK: DK }); S.toCanvas(cv, { full: true }); window.__ready = true; return; }
      S.toCanvas(cv, { full: true });
      S.live = true; P.draw(S, { DK: DK }); S.live = false;
      var total = S.queue.length, done = 0, t0 = performance.now();
      var tick = function () {
        if (my !== gen) return;
        var k = Math.min(1, (performance.now() - t0) / (drawSeconds * 1000));
        var want = Math.ceil(total * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2));
        S.drainCount(Math.max(1, want - done)); done = Math.max(want, done + 1);
        S.toCanvas(cv);
        if (S.queue.length) raf(tick); else window.__ready = true;
      };
      raf(tick);
    };
    cv.addEventListener('click', start);
    start();
  } else {
    var F = DK.film(Object.assign({}, cfg, { fps: P.fps || 24, duration: P.duration || 10, boil: P.boil == null ? 0.6 : P.boil, twos: P.twos !== false }));
    var last = -1, t0 = performance.now(), frozen = q.has('t');
    var tick = function () {
      var t = frozen ? +q.get('t') : ((performance.now() - t0) / 1000) % F.duration, s = F.step(t);
      if (s !== last) { F.draw(t, function (S, f) { f.DK = DK; P.draw(S, f); }); F.S.toCanvas(cv, { full: true }); last = s; }
      if (frozen) window.__ready = true; else raf(tick);
    };
    raf(tick);
  }
})();`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
  html,body{margin:0;height:100%;background:${paperBg};color:${ink}}
  body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:3vmin;box-sizing:border-box}
  canvas{display:block;max-width:100%;max-height:calc(100vh - 90px);width:auto;height:auto;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,.12),0 12px 36px rgba(60,40,20,.16)}
  .cap{font:italic 15px/1.4 Georgia,"Times New Roman",serif;letter-spacing:.02em;text-transform:lowercase;text-align:center;opacity:.85}
  .cap b{font-weight:normal;opacity:1}.cap span{opacity:.7}
</style></head>
<body>
<canvas id="c" aria-label="${esc(title)}"></canvas>
<div class="cap"><b>${esc(title)}</b>${caption ? ' &nbsp;&middot;&nbsp; <span>' + esc(caption) + '</span>' : ''}${sign ? ' &nbsp;&middot;&nbsp; <span>' + esc(sign) + '</span>' : ''}</div>
<script>
${engine}
</script>
<script>
var module = { exports: {} };
${src}
window.PIECE = module.exports;
</script>
<script>${player}</script>
</body></html>
`;
const f = path.join(out, name + '.html');
fs.writeFileSync(f, html);
console.log(`${f}  ${(html.length / 1024).toFixed(0)} KB`);
