# DrawKit API (engine/drawkit.js)

Units are millimetres on the sheet, origin top-left, y down. Points are `[x, y]`; a polygon is an array of
points (or an array of rings for holes). Angles in tool options are DEGREES; geometry helpers use radians.

## The sheet

```js
const S = DrawKit.sheet({ w: 240, h: 135, ppm: 7, paper: 'cream', seed: 'name' });  // in a piece, S is given
S.W, S.H                       // pixel size (w*ppm, h*ppm)
S.rng('key', ...more)          // seeded generator: R() in [0,1), R.range(a,b), R.int(a,b), R.gauss(m,s), R.pick(arr), R.fork()
S.tool(kind, opts)             // a drawing tool (below)
S.cached('key', fn)            // films: draw fn once per boil key, restore afterwards (use FIRST in a frame)
S.drawOn('key', progress, fn)  // draw fn's marks up to progress 0..1 in the order made (draw-on reveal)
S.count(fn)                    // how many marks fn makes
S.erase(poly, { amount })      // lift medium (an eraser pass)
S.smudge(poly, { amount })     // blend dry media inside poly (finger/stump)
S.text(str, x, y, { size, kind, color, align, jitter, spacing })   // single-stroke handwriting, browser only
S.save('file.png')             // Node only; render.mjs does this for you
S.reset(), S.snapshot(), S.restore(snap)
```

## Tools: `const T = S.tool(kind, { color, width, pressure, opacity, hand, boil, ... })`

kinds: `crayon`, `oilpastel`, `pastel`, `charcoal`, `graphite` (`grade`), `pencil`, `colerase`, `pastelpencil`,
`ballpoint` (`nib`), `fineliner` (`nib`, `kind:'technical'`), `gel` (`nib`), `marker` (`tip`, `width`, `angle`).
Dry sticks take `side: true` (+ `sideWidth`) to draw with the side of the stick. See `media.md`.

Lines:
```js
T.stroke(pts, o)               // a freehand stroke through pts (the hand follower smooths and wobbles it)
T.line(a, b, o)                // a straight-ish freehand line
T.dot(p, { size })
T.ruled(a, b, o), T.ruledPoly(pts, closed, o), T.frame(x, y, w, h, o)   // ruler-straight lines
T.poly(pts, closed, o)         // separate strokes per side, slight overshoot at corners
T.loop(pts, o)                 // closed outline in one go; overshoots or stops short ({ gap } to force)
T.circle(c, r, o), T.ellipse(c, rx, ry, rotRad, o)   // hand circles (o.start, o.dir, o.gap, o.spiral)
T.compass(c, r, a0, a1, o)     // a compass-true arc
T.contour(pts, { run: 12, gap: 3, closed })          // broken line: scenery edges that never read as wire
```
Stroke options `o`: `pressure` (0..1.15), `profile` ('taper' 'hatch' 'swell' 'flick' 'rise' 'heavy' 'even'),
`speed`, `smooth`, `tremor`, `bow`, `hand`, `boil`, `wmul`, `closed`, `exact`.

Area marks:
```js
T.fill(poly, { angle: 18, pitch, rows: 9, register: .45, inset: .45, coverage: 1, pressure })
       // crayon colouring: back-and-forth chains, slightly off register like a hand; inset < 0 keeps ends inside
T.hatch(poly, { angle: 45, pitch: 1.0, length: 14, over: .55, curve: .022, drift: 1, cross: 0, coverage: 1, pressure })
T.cross(poly, { ...hatch, cross: 1 })                 // cross-hatching (cross: 2..5 adds more sets)
T.tone(poly, { value: .5, angle })                    // pencil tone: as many hatch sets as the value needs
T.scumble(poly, { loop, pitch, advance: .7, squash: .85, angle, pressure })   // small loops: foliage, fur, clouds, suns
T.stipple(poly, { density: 2, size: 1, clump: .08, tone: (x, y) => 0..1, pressure })
T.scribble(poly, { pitch: 1.1, angle, pressure })     // one continuous zigzag (a child's colouring, quick shading)
T.fillWith(poly, { angle, overlap, pressure })        // straight rows of the full nib (markers, stick side)
```

## kit (scene helpers built from the tools)

```js
const { kit } = DrawKit;
kit.lay(S, poly, [c1, c2, c3], { angle: 14, turn: 28, width: 4.5, ps: [p1, p2, p3], cover: [..], register, kind: 'crayon', side })
kit.coat(S, poly, color, { width, angle: 20, pressure: 1, kind: 'oilpastel' })      // opaque underlayer, kept inside
kit.glow(S, centre, [{ r, color, p }, ...], { a0, a1, r0, r1, w: 6, mix: 16, len: 40, pitch: .6, squash, kind })
kit.bands(S, x0, x1, [{ y0, y1, color, p, w, len, sag, tilt }, ...], { kind, boil })
kit.rays(tool, centre, r0, r1, n, { turn, alternate, pressure })
kit.grass(S, pathPts, { colors: ['leaf','fern'], h: 3, density: .8, lean, pen: 'blue', w: 1.2 })
kit.cloud(S, centre, size, { color: 'ivory', shade, line: 'blue', n: 4, p })
kit.stars(tool, areaPolyOrBox, n, { size: 1.6 })
```

## geom (radians)

```js
const G = DrawKit.geom;
G.rect(x, y, w, h)                    G.ellipse(c, rx, ry = rx, n = 48, rot = 0)      G.circle(c, r, n)
G.arc(c, r, a0, a1, n = 24, ry = r)   G.blob(c, rx, ry, R, { n: 36, wob: .12 })     G.spiral(c, r, turns, o)
G.rotate(pts, ang, c)  G.translate(pts, dx, dy)  G.scale(pts, k | [kx, ky], c)  G.offset(ring, d)  // d<0 shrinks
G.spline(pts, step = 1, closed)  G.resample(pts, step)  G.along(pts, t) -> { p, tan }  G.length(pts)
G.catenary(a, b, sag, n)  G.inside(p, poly)  G.bbox(poly)  G.centroid(ring)  G.area(poly)  G.clipLine(...)
DrawKit.persp.onePoint(vp, f)(x, y, z)   DrawKit.persp.iso(k, ang)(x, y, z)   DrawKit.persp.intersect(a1, a2, b1, b2)
```

## colour and maths

`DrawKit.BOX` (40 crayon colours, see palettes.md), `DrawKit.NAMED` (blue, black, red, white, gold...),
`mixColor(a, b, t)`, `hexToRgb`, `rgbToHex`, `clamp`, `lerp`, `smooth(e0, e1, x)`, `noise(seed).n2(x, y)`,
`wander(R, lamMin, lamMax, n)` (smooth 1-D drift), `TAU`, `DEG`.

## film

```js
// a film piece: module.exports = { kind: 'film', sheet, duration, fps: 24, boil: .6, twos: true, draw(S, f) }
// f = { t (quantised to twos), step, boilKey, raw, fps, duration, DK }
DrawKit.ease.{ linear, in, out, inOut, sine, outBack, bump }    DrawKit.seg(t, a, b, ease) -> 0..1
```
`render.mjs` drives the clock; `S.boilKey` changes every drawing so boiling lines tremble; `S.cached` is keyed
by boil key, so a static background still boils (3 keys by default).

## The piece file

```js
module.exports = {
  title: 'one word', caption: 'one quiet line', sign: 'claude',     // shown under the picture on the page
  kind: 'still' | 'film',
  sheet: { w: 240, h: 135, ppm: 7, paper: 'cream', seed: 'slug' },
  drawSeconds: 9,                                                    // still page: how long the live draw takes
  page: { background: '#efe9dc', ink: '#5b5348' },                   // optional page colours around the sheet
  duration: 12, fps: 24, boil: .6,                                   // films
  draw(S, f) { const DK = DrawKit; /* ... */ },
};
```
Use the global `DrawKit` inside `draw` (it exists in Node via render.mjs and in the browser page). Never
`require` anything in a piece; it must run unchanged in both places.
