/*!
 * drawkit.js : dry media laid down pixel by pixel, for art that is drawn in code.
 * Part of the drawn-in-code skill (https://github.com/YCD-Jerry/drawn-in-code).
 *
 * The paper, hand, media and rasteriser models are adapted from Kevin T. Ngo's statechart-art `tools/kit`
 * (https://github.com/kevintngo/statechart-art), MIT License, Copyright (c) 2026 Kevin T. Ngo; see
 * LICENSE-kit.txt next to this file. Changed here: one file for browser and Node; randomness seeded per call so a
 * drawing can boil, draw itself on and be fast-forwarded; crayon width, ragged edges and side-of-the-stick; oil
 * pastel, soft pastel and charcoal; crayon fills (fill, scumble) and broken contours; text; snapshots and caching;
 * live drawing; a scene kit; a film clock; PNG output in Node.
 *
 * Units are millimetres, origin top-left, y down. A sheet is w x h mm at ppm pixels per mm.
 * Browser: <script src="drawkit.js"></script> gives window.DrawKit.  Node: const DK = require('./drawkit.js').
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DrawKit = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ================================================================ numbers
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

  function hashStr(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  function mix(a, b) {
    let h = ((a >>> 0) ^ 0x9e3779b9) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = (h + (((b >>> 0) ^ 0x7f4a7c15) >>> 0) + (h << 6) + (h >>> 2)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }
  const seedOf = (s) => (typeof s === 'number' ? (Math.floor(s) >>> 0) : hashStr(String(s)));

  // seeded generator (mulberry32). rng('a', 3, 'b') mixes every key. Never use Math.random in a drawing.
  function rng(...keys) {
    let a = 0x2f6e2b1;
    for (const k of keys) a = mix(a, seedOf(k));
    const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < 4; i++) R();
    R.range = (lo, hi) => lo + R() * (hi - lo);
    R.int = (lo, hi) => Math.floor(lo + R() * (hi - lo + 1));
    R.pick = (arr) => arr[Math.floor(R() * arr.length)];
    R.chance = (p) => R() < p;
    R.sign = () => (R() < 0.5 ? -1 : 1);
    R.gauss = (m = 0, sd = 1) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
    R.around = (v, spread) => v + (R() * 2 - 1) * spread;
    R.shuffle = (arr) => { const o = arr.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = o[i]; o[i] = o[j]; o[j] = t; } return o; };
    R.fork = (tag = 0) => rng((R() * 4294967296) >>> 0, tag);
    return R;
  }

  // band-limited 1-D wander: a few incommensurate sinusoids, about [-0.7, 0.7]
  function wander(R, lamMin, lamMax, n = 4) {
    const A = [], L = [], P = [];
    let norm = 0;
    for (let i = 0; i < n; i++) {
      const lam = lamMin * Math.pow(lamMax / lamMin, (i + R() * 0.8) / n);
      const amp = Math.pow(lam / lamMax, 0.35) * (0.6 + 0.8 * R());
      A.push(amp); L.push(TAU / lam); P.push(R() * TAU); norm += amp * amp;
    }
    norm = 1 / Math.sqrt(norm / 2);
    return (s) => { let v = 0; for (let i = 0; i < n; i++) v += A[i] * Math.sin(s * L[i] + P[i]); return v * norm * 0.5; };
  }

  // value noise: n1(x), n2(x, y) in [-1, 1]; fbm(x, y, octaves)
  function noise(seed = 0) {
    const s = seedOf(seed);
    const lat = (i) => mix(i | 0, s) / 2147483648 - 1;
    const lat2 = (i, j) => mix(mix(i | 0, s), j | 0) / 2147483648 - 1;
    const n1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = lat(i); return a + (lat(i + 1) - a) * u; };
    const n2 = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      const a = lat2(i, j), b = lat2(i + 1, j), c = lat2(i, j + 1), d = lat2(i + 1, j + 1);
      return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
    };
    const fbm = (x, y, oct = 4) => { let v = 0, amp = 1, f = 1, n = 0; for (let k = 0; k < oct; k++) { v += amp * n2(x * f + k * 17.3, y * f - k * 9.1); n += amp; amp *= 0.5; f *= 2; } return v / n; };
    return { n1, n2, fbm };
  }

  function hexToRgb(h) {
    if (Array.isArray(h)) return h;
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgbToHex = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mixColor = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]); };

  // Catmull-Rom through pts (mm), sampled about every `step`
  function catmull(pts, step, closed = false) {
    const n = pts.length;
    if (n === 1) return [pts[0].slice()];
    if (closed && n > 2) {
      const P = [pts[n - 1], ...pts, pts[0], pts[1]];
      const out = [];
      for (let i = 1; i <= n; i++) segment(P[i - 1], P[i], P[i + 1], P[i + 2], step, out);
      out.push(pts[0].slice());
      return out;
    }
    if (n === 2) {
      const d = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), m = Math.max(2, Math.ceil(d / step));
      const o = []; for (let i = 0; i <= m; i++) { const t = i / m; o.push([pts[0][0] + (pts[1][0] - pts[0][0]) * t, pts[0][1] + (pts[1][1] - pts[0][1]) * t]); }
      return o;
    }
    const P = [pts[0].map((v, i) => 2 * v - pts[1][i]), ...pts, pts[n - 1].map((v, i) => 2 * v - pts[n - 2][i])];
    const out = [];
    for (let i = 1; i < P.length - 2; i++) segment(P[i - 1], P[i], P[i + 1], P[i + 2], step, out);
    out.push(pts[n - 1].slice());
    return out;
  }
  function segment(p0, p1, p2, p3, step, out) {
    const seg = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(1, Math.ceil(seg / step));
    for (let k = 0; k < m; k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  function resample(pts, ds) {
    if (pts.length < 2) return pts.map((p) => p.slice());
    const out = [pts[0].slice()];
    let need = ds;
    for (let i = 1; i < pts.length; i++) {
      let x0 = pts[i - 1][0], y0 = pts[i - 1][1];
      const x1 = pts[i][0], y1 = pts[i][1];
      let d = Math.hypot(x1 - x0, y1 - y0);
      while (d >= need && d > 0) { const t = need / d; x0 += (x1 - x0) * t; y0 += (y1 - y0) * t; out.push([x0, y0]); d = Math.hypot(x1 - x0, y1 - y0); need = ds; }
      need -= d;
    }
    const l = pts[pts.length - 1], e = out[out.length - 1];
    if (Math.hypot(l[0] - e[0], l[1] - e[1]) > ds * 0.3) out.push(l.slice());
    return out;
  }

  // ================================================================ geometry (rings: [[x,y],...]; a polygon may be an array of rings)
  const isRings = (p) => Array.isArray(p[0]) && Array.isArray(p[0][0]);
  const ringsOf = (p) => (isRings(p) ? p : [p]);
  function signedArea(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function centroid(r) { let a = 0, cx = 0, cy = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], f = p[0] * q[1] - q[0] * p[1]; a += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f; } if (Math.abs(a) < 1e-9) return r[0].slice(); return [cx / (3 * a), cy / (3 * a)]; }
  function bbox(poly) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of ringsOf(poly)) for (const p of r) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }
  function inside(p, poly) { let c = false; for (const r of ringsOf(poly)) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function offset(r, d) { // grow (d > 0) or shrink a gentle ring along its miters
    const n = r.length, sgn = signedArea(r) >= 0 ? 1 : -1, out = [];
    for (let i = 0; i < n; i++) {
      const p0 = r[(i + n - 1) % n], p1 = r[i], p2 = r[(i + 1) % n];
      let e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e2x = p2[0] - p1[0], e2y = p2[1] - p1[1];
      const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1; e1x /= l1; e1y /= l1; e2x /= l2; e2y /= l2;
      const n1 = [e1y * sgn, -e1x * sgn], n2 = [e2y * sgn, -e2x * sgn];
      let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
      const k = 1 / Math.max(0.35, mx * n1[0] + my * n1[1]);
      out.push([p1[0] + mx * d * k, p1[1] + my * d * k]);
    }
    return out;
  }
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const ellipsePts = (c, rx, ry = rx, n = 48, rot = 0, start = 0) => Array.from({ length: n }, (_, i) => { const a = start + (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)]; });
  const circle = (c, r, n = 48) => ellipsePts(c, r, r, n);
  function arc(c, r, a0, a1, n = 24, ry = r) { const out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); out.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * ry]); } return out; }
  function rotate(pts, ang, c = [0, 0]) { const ca = Math.cos(ang), sa = Math.sin(ang); return pts.map((p) => [c[0] + (p[0] - c[0]) * ca - (p[1] - c[1]) * sa, c[1] + (p[0] - c[0]) * sa + (p[1] - c[1]) * ca]); }
  const translate = (pts, dx, dy) => pts.map((p) => [p[0] + dx, p[1] + dy]);
  const scale = (pts, k, c = [0, 0]) => pts.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * (Array.isArray(k) ? k[1] : k)].map((v, i) => (i === 0 && Array.isArray(k) ? c[0] + (p[0] - c[0]) * k[0] : v)));
  // an organic closed shape: an ellipse whose radius wanders
  function blob(c, rx, ry, R, o = {}) {
    const n = o.n ?? 36, wob = o.wob ?? 0.12, w = wander(R || rng('blob', c[0], c[1]), 0.6, 3, 3), ph = (R ? R() : 0.3) * TAU;
    return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = 1 + wob * 2 * w(a * 1.7 + ph); return [c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k]; });
  }
  function spiral(c, r, turns, o = {}) {
    const n = Math.round(turns * (o.per ?? 18)), core = o.core ?? 0.06, out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, rr = r * (o.inward ? 1 - t * (1 - core) : core + t * (1 - core)), a = (o.start ?? 0) + t * turns * TAU * (o.dir ?? 1);
      out.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * (o.squash ?? 1)]);
    }
    return out;
  }
  function catenary(a, b, sag, n = 24) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)]); } return pts; }
  function clipLine(a, b, poly) { // parts of segment a-b inside poly
    const ts = [0, 1], dx = b[0] - a[0], dy = b[1] - a[1];
    for (const r of ringsOf(poly)) for (let i = 0; i < r.length; i++) {
      const c = r[i], d = r[(i + 1) % r.length], ex = d[0] - c[0], ey = d[1] - c[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / den, u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / den;
      if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
    }
    ts.sort((p, q) => p - q);
    const out = [];
    for (let i = 0; i + 1 < ts.length; i++) {
      if (ts[i + 1] - ts[i] < 1e-6) continue;
      const m = [a[0] + dx * (ts[i] + ts[i + 1]) / 2, a[1] + dy * (ts[i] + ts[i + 1]) / 2];
      if (inside(m, poly)) out.push([[a[0] + dx * ts[i], a[1] + dy * ts[i]], [a[0] + dx * ts[i + 1], a[1] + dy * ts[i + 1]]]);
    }
    return out;
  }
  function pathLength(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
  function along(pts, t) { // point at fraction t of a polyline, and its unit tangent
    const L = pathLength(pts) * clamp(t);
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (acc + d >= L || i === pts.length - 1) { const u = d > 0 ? (L - acc) / d : 0; return { p: [lerp(pts[i - 1][0], pts[i][0], clamp(u)), lerp(pts[i - 1][1], pts[i][1], clamp(u))], d: d > 0 ? [(pts[i][0] - pts[i - 1][0]) / d, (pts[i][1] - pts[i - 1][1]) / d] : [1, 0] }; }
      acc += d;
    }
    return { p: pts[0].slice(), d: [1, 0] };
  }
  const geom = { area: (p) => ringsOf(p).reduce((s, r, i) => s + (i === 0 ? 1 : -1) * Math.abs(signedArea(r)), 0), centroid, bbox, inside, offset, rect, ellipse: ellipsePts, circle, arc, rotate, translate, scale, blob, spiral, catenary, clipLine, spline: (pts, step = 1, closed = false) => resample(catmull(pts, step / 2, closed), step), resample, length: pathLength, along, signedArea };

  // projections
  const persp = {
    onePoint(vp, f = 100) { return (x, y, z = 0) => { const k = f / (f + z); return [vp[0] + (x - vp[0]) * k, vp[1] + (y - vp[1]) * k]; }; },
    intersect(a1, a2, b1, b2) { const d = (a2[0] - a1[0]) * (b2[1] - b1[1]) - (a2[1] - a1[1]) * (b2[0] - b1[0]); if (Math.abs(d) < 1e-9) return null; const t = ((b1[0] - a1[0]) * (b2[1] - b1[1]) - (b1[1] - a1[1]) * (b2[0] - b1[0])) / d; return [a1[0] + (a2[0] - a1[0]) * t, a1[1] + (a2[1] - a1[1]) * t]; },
    iso(k = 1, ang = Math.PI / 6) { const c = Math.cos(ang), s = Math.sin(ang); return (x, y, z = 0) => [(x - y) * c * k, (x + y) * s * k - z * k]; },
  };

  // ================================================================ colour
  const NAMED = {
    blue: [24, 52, 150], black: [24, 24, 28], red: [200, 42, 36], white: [246, 245, 238], gold: [204, 168, 84], silver: [200, 204, 210],
    green: [40, 128, 76], orange: [238, 128, 30], yellow: [244, 206, 60], grey: [110, 112, 112], cyan: [30, 150, 190],
    navy: [28, 36, 78], sepia: [104, 66, 44], graphite: [72, 70, 74], brown: [98, 64, 42], violet: [96, 66, 140],
  };
  // a crayon box that sits well on cream paper (pick 4-7 per picture)
  const BOX = {
    paper: '#F4EEDF', ivory: '#F2E9D2', white: '#FBF8F0', lemon: '#EFE08A', butter: '#F5D776', marigold: '#F2B331', ochre: '#C99A3E',
    tangerine: '#EC7B26', vermilion: '#E0502F', scarlet: '#CC2F2A', coral: '#E4735E', rose: '#E7958B', blush: '#F0B9A9', peach: '#F3BA8F',
    sand: '#E1C28C', clay: '#C8784B', umber: '#8A5B3D', bark: '#5D3E2C', cocoa: '#3E2A22',
    lime: '#B8C95A', leaf: '#71A44B', moss: '#8B9B46', fern: '#4E8A47', pine: '#2D5B41', sage: '#A8B98F',
    mint: '#A9D3BF', lagoon: '#62B2AC', teal: '#2E8A88', sky: '#8DBAD9', mist: '#C9DCE3', cornflower: '#5D86C6', dusk: '#5F7EA6', navy: '#29396A', ink: '#1F2850',
    lilac: '#B7A3C9', plum: '#7D4B6E', stone: '#A9A294', slate: '#6F7B85', ash: '#8E8983', charcoal: '#2E2B29', black: '#24211F',
  };
  const col = (c, dflt) => (c === undefined || c === null ? dflt : Array.isArray(c) ? c : NAMED[c] ? NAMED[c] : BOX[c] ? hexToRgb(BOX[c]) : hexToRgb(c));
  const absorb = (c, strength = 1) => c.map((v) => -Math.log(Math.max(0.035, v / 255)) * strength);

  // ================================================================ paper
  // tooth: Float32 0..1 (1 = fibre crest, 0 = pit). Three bands of pulp noise plus short fibres along a machine
  // direction. tone: base colour + mottle + the tooth catching the light a hair.
  const PAPERS = {
    cream: { base: [244, 238, 223], depth: 0.55, fibre: 0.55, tone: 2.6 },
    cartridge: { base: [247, 245, 239], depth: 0.55, fibre: 0.55, tone: 2.6 },
    sketch: { base: [249, 247, 241], depth: 0.5, fibre: 0.5, tone: 2.2 },
    ivory: { base: [240, 231, 208], depth: 0.52, fibre: 0.55, tone: 2.6 },
    hotpress: { base: [245, 241, 231], depth: 0.26, fibre: 0.4, tone: 1.6, fine: 0.7 },
    newsprint: { base: [229, 223, 207], depth: 0.62, fibre: 0.85, tone: 3.4, flecks: 0.35 },
    kraft: { base: [178, 141, 99], depth: 0.75, fibre: 0.9, tone: 4.2, flecks: 1 },
    'toned-warm': { base: [197, 187, 172], depth: 0.6, fibre: 0.65, tone: 3.2 },
    grey: { base: [158, 160, 158], depth: 0.6, fibre: 0.65, tone: 3.4 },
    pink: { base: [236, 217, 208], depth: 0.55, fibre: 0.55, tone: 2.6 },
    sage: { base: [214, 222, 205], depth: 0.55, fibre: 0.55, tone: 2.6 },
    'sky-blue': { base: [206, 222, 232], depth: 0.55, fibre: 0.55, tone: 2.6 },
    butter: { base: [246, 229, 170], depth: 0.55, fibre: 0.55, tone: 2.6 },
    night: { base: [31, 42, 68], depth: 0.55, fibre: 0.55, tone: 2.6 },
    navy: { base: [25, 37, 68], depth: 0.55, fibre: 0.55, tone: 2.6 },
    ember: { base: [33, 29, 28], depth: 0.55, fibre: 0.55, tone: 2.2 },
    black: { base: [21, 21, 23], depth: 0.55, fibre: 0.55, tone: 2.2 },
    teal: { base: [15, 46, 50], depth: 0.55, fibre: 0.55, tone: 2.4 },
    forest: { base: [28, 52, 40], depth: 0.55, fibre: 0.55, tone: 2.4 },
    graph: { base: [241, 245, 241], depth: 0.45, fibre: 0.45, tone: 2.0, grid: true },
    lined: { base: [248, 246, 238], depth: 0.45, fibre: 0.45, tone: 2.0, lines: true },
    vellum: { base: [231, 235, 235], depth: 0.2, fibre: 0.3, tone: 1.4, fine: 0.6, cloud: 1 },
    animation: { base: [243, 241, 232], depth: 0.42, fibre: 0.45, tone: 2.0, punched: true },
  };

  function boxH(src, dst, W, H, r) {
    const k = 1 / (2 * r + 1);
    for (let y = 0; y < H; y++) {
      const o = y * W; let acc = 0;
      for (let x = -r; x <= r; x++) acc += src[o + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) { dst[o + x] = acc * k; acc += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
    }
  }
  function boxV(src, dst, W, H, r) {
    const k = 1 / (2 * r + 1);
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += src[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) { dst[y * W + x] = acc * k; acc += src[Math.min(H - 1, y + r + 1) * W + x] - src[Math.max(0, y - r) * W + x]; }
    }
  }
  function stats(f) {
    const n = f.length; let m = 0, c = 0;
    for (let i = 0; i < n; i += 7) { m += f[i]; c++; }
    m /= c; let v = 0;
    for (let i = 0; i < n; i += 7) v += (f[i] - m) * (f[i] - m);
    return [m, Math.sqrt(v / c) || 1];
  }
  function coarseInto(out, W, H, cell, amp, R) {
    cell = Math.max(2, cell);
    const gw = Math.ceil(W / cell) + 3, gh = Math.ceil(H / cell) + 3;
    const g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = R() * 2 - 1;
    const inv = 1 / cell;
    for (let y = 0; y < H; y++) {
      const fy = y * inv, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < W; x++) {
        const fx = x * inv, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1];
        const top = a + (b - a) * sx, bot = c + (d - c) * sx;
        out[y * W + x] += amp * (top + (bot - top) * sy);
      }
    }
  }
  function resolvePaper(spec) {
    if (spec && typeof spec === 'object') return { name: spec.name || 'custom', base: hexToRgb(spec.base || '#F4EEDF'), depth: spec.tooth ?? spec.depth ?? 0.55, fibre: spec.fibre ?? 0.55, tone: spec.tone ?? 2.5, flecks: spec.flecks, grid: spec.grid, lines: spec.lines };
    if (typeof spec === 'string' && spec[0] === '#') return { name: 'custom' + spec, base: hexToRgb(spec), depth: 0.55, fibre: 0.55, tone: 2.5 };
    const p = PAPERS[spec || 'cream'];
    if (!p) throw new Error('unknown paper "' + spec + '". Papers: ' + Object.keys(PAPERS).join(', ') + ", or '#rrggbb', or {base, tooth, fibre}");
    return { name: spec || 'cream', ...p };
  }

  function buildPaper(S, specIn) {
    const spec = resolvePaper(specIn);
    const { W, H, ppm } = S, N = W * H;
    const R = rng(S.seed, 'paper', spec.name);
    const t = new Float32Array(N), tmp = new Float32Array(N);
    for (let i = 0; i < N; i++) t[i] = R();
    for (let pass = 0; pass < 2; pass++) { boxH(t, tmp, W, H, 1); boxV(tmp, t, W, H, 1); }
    let [m, sd] = stats(t);
    const kf = 1 / sd;
    for (let i = 0; i < N; i++) t[i] = (t[i] - m) * kf * (spec.fine ? 0.45 : 0.62);
    coarseInto(t, W, H, Math.max(3, Math.round(0.5 * ppm)), 0.42, R);
    coarseInto(t, W, H, Math.max(8, Math.round(2.6 * ppm)), 0.3, R);
    coarseInto(t, W, H, Math.round(9 * ppm), 0.16, R);
    const area = S.w * S.h, nFib = Math.round(area * 0.75 * spec.fibre * (spec.fine ? 0.5 : 1)), main = R() * 0.5 - 0.25;
    const fibre = (x, y, a, len, da, amp) => {
      const steps = Math.max(2, Math.ceil(len * ppm * 1.4));
      for (let s = 0; s < steps; s++) {
        const q = s / steps, env = Math.pow(Math.sin(Math.PI * q), 0.6) * amp;
        const xi = Math.floor(x), yi = Math.floor(y);
        if (xi >= 0 && yi >= 0 && xi < W - 1 && yi < H - 1) {
          const fx = x - xi, fy = y - yi, i = yi * W + xi;
          t[i] += env * (1 - fx) * (1 - fy); t[i + 1] += env * fx * (1 - fy); t[i + W] += env * (1 - fx) * fy; t[i + W + 1] += env * fx * fy;
        }
        x += Math.cos(a) * 0.7; y += Math.sin(a) * 0.7; a += da;
      }
    };
    for (let k = 0; k < nFib; k++) {
      const raised = R() < 0.62, len = Math.exp(R.gauss(Math.log(1.6), 0.55)), a = main + R.gauss(0, 0.75) + (R() < 0.15 ? (R() - 0.5) * 3 : 0);
      fibre(R() * W, R() * H, a, Math.min(9, len), R.gauss(0, 0.05), (raised ? 1 : -0.8) * (0.55 + R() * 0.6));
    }
    const nCh = Math.round((area / 9000) * spec.fibre);
    for (let k = 0; k < nCh; k++) fibre(R() * W, R() * H, main + R.gauss(0, 0.4), 6 + R() * 12, R.gauss(0, 0.012), -0.5 * (0.5 + R()));
    [m, sd] = stats(t);
    const kk = 0.21 / sd;
    for (let i = 0; i < N; i++) { const v = 0.5 + (t[i] - m) * kk; t[i] = v < 0 ? 0 : v > 1 ? 1 : v; }

    const rgb = new Float32Array(N * 3), mot = new Float32Array(N);
    coarseInto(mot, W, H, Math.round(45 * ppm), 0.55, R);
    coarseInto(mot, W, H, Math.round(11 * ppm), 0.5, R);
    const lum = (spec.base[0] * 0.3 + spec.base[1] * 0.59 + spec.base[2] * 0.11) / 255;
    const tscale = spec.tone * (0.55 + 0.45 * lum), mscale = (spec.mottle ?? 1.0) * (0.5 + 0.9 * lum);
    for (let i = 0; i < N; i++) {
      const d = (t[i] - 0.5) * tscale + mot[i] * mscale;
      rgb[3 * i] = spec.base[0] + d; rgb[3 * i + 1] = spec.base[1] + d * 0.97; rgb[3 * i + 2] = spec.base[2] + d * 0.92;
    }
    S.tooth = t; S.rgb = rgb; S.depth = spec.depth; S.paperSpec = spec;
    if (spec.flecks) {
      const nf = Math.round(area * 0.05 * spec.flecks);
      for (let k = 0; k < nf; k++) {
        const dark = R() < 0.6, c = dark ? [98, 68, 42] : [214, 184, 146], len = 0.8 + R() * 2.6, alpha = dark ? 0.1 + R() * 0.14 : 0.12 + R() * 0.16;
        let x = R() * W, y = R() * H, a = R() * TAU;
        const steps = Math.ceil(len * ppm);
        for (let s = 0; s < steps; s++) {
          const xi = x | 0, yi = y | 0;
          if (xi > 0 && yi > 0 && xi < W - 1 && yi < H - 1) { const j = 3 * (yi * W + xi); for (let q = 0; q < 3; q++) rgb[j + q] += (c[q] - rgb[j + q]) * alpha; }
          x += Math.cos(a) * 0.8; y += Math.sin(a) * 0.8; a += R.gauss(0, 0.06);
        }
      }
    }
    if (spec.cloud) {
      const cl = new Float32Array(N); coarseInto(cl, W, H, Math.round(6 * ppm), 1.0, R); coarseInto(cl, W, H, Math.round(20 * ppm), 1.0, R);
      for (let i = 0; i < N; i++) { const d = cl[i] * 1.3; rgb[3 * i] += d * 0.9; rgb[3 * i + 1] += d; rgb[3 * i + 2] += d * 1.1; }
    }
    if (spec.grid) printGrid(S, rgb, t);
    if (spec.lines) printLines(S, rgb, t);
    if (spec.punched) punch(S, rgb);
    S.paper0 = new Uint8ClampedArray(N * 3); for (let i = 0; i < N * 3; i++) S.paper0[i] = rgb[i];
    return spec;
  }
  function band(S, rgb, t, px, horizontal, width, dens, ink) {
    const { W, H } = S, p0 = Math.floor(px - width / 2 - 1), p1 = Math.ceil(px + width / 2 + 1);
    for (let p = p0; p <= p1; p++) {
      const cov = Math.max(0, Math.min(1, width / 2 + 0.5 - Math.abs(p + 0.5 - px)));
      if (cov <= 0) continue;
      const lim = horizontal ? H : W, len = horizontal ? W : H;
      if (p < 0 || p >= lim) continue;
      for (let q = 0; q < len; q++) {
        const i = horizontal ? p * W + q : q * W + p, a = cov * dens * (0.55 + 0.9 * t[i]), j = 3 * i;
        rgb[j] += (ink[0] - rgb[j]) * a; rgb[j + 1] += (ink[1] - rgb[j + 1]) * a; rgb[j + 2] += (ink[2] - rgb[j + 2]) * a;
      }
    }
  }
  function printGrid(S, rgb, t) {
    const { W, H, ppm } = S, ink = [128, 178, 176], ox = (S.w % 5) / 2, oy = (S.h % 5) / 2;
    for (let mm = 0, k = 0; mm * ppm < W; mm += 1, k++) band(S, rgb, t, (mm + ox) * ppm, false, k % 5 === 0 ? 0.24 * ppm : 0.11 * ppm, k % 5 === 0 ? 0.55 : 0.26, ink);
    for (let mm = 0, k = 0; mm * ppm < H; mm += 1, k++) band(S, rgb, t, (mm + oy) * ppm, true, k % 5 === 0 ? 0.24 * ppm : 0.11 * ppm, k % 5 === 0 ? 0.55 : 0.26, ink);
  }
  function printLines(S, rgb, t) { // notebook: pale blue rules every 7 mm, a red margin
    const { ppm } = S;
    for (let y = 16; y < S.h - 4; y += 7) band(S, rgb, t, y * ppm, true, 0.16 * ppm, 0.42, [120, 160, 205]);
    band(S, rgb, t, 22 * ppm, false, 0.18 * ppm, 0.5, [214, 96, 96]);
  }
  function punch(S, rgb) {
    const { W, H, ppm } = S, cy = (S.h - 9) * ppm, cx = (S.w / 2) * ppm, off = Math.min(S.w * 0.32, 88.9) * ppm;
    const holes = [[cx, cy, 3.2 * ppm, 3.2 * ppm], [cx - off, cy, 5.5 * ppm, 2.4 * ppm], [cx + off, cy, 5.5 * ppm, 2.4 * ppm]], lid = [58, 58, 60];
    for (const [hx, hy, rx, ry] of holes) {
      for (let y = Math.floor(hy - ry - 3); y <= Math.ceil(hy + ry + 3); y++) for (let x = Math.floor(hx - rx - 3); x <= Math.ceil(hx + rx + 3); x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const ex = Math.max(0, Math.abs(x + 0.5 - hx) - (rx - ry)), ey = y + 0.5 - hy, d = Math.hypot(ex, ey) - ry, i = 3 * (y * W + x);
        if (d < 0.5) { const a = Math.min(1, 0.5 - d); for (let q = 0; q < 3; q++) rgb[i + q] += (lid[q] - rgb[i + q]) * a; }
        else if (d < 0.32 * ppm) { const a = 0.12 * (1 - d / (0.32 * ppm)); for (let q = 0; q < 3; q++) rgb[i + q] -= rgb[i + q] * a; }
      }
    }
  }

  // ================================================================ media
  // Each medium: a footprint (radius r0 mm, how radius grows with pressure), a deposit rule `amount` (how much it
  // leaves at a pixel given pressure p, distance d from the centre line, radius r, lateral -1..1 v, arc length s px,
  // paper height h 0..1, ink flow fl) and how it composites (comp 0 dry pigment, 1 translucent ink, 2 opaque).
  const GRADES = {
    '2H': { r0: 0.15, opac: 0.58, col: [104, 104, 112], reachB: 0.26, reachK: 0.86, sheen: 0.16, fillRate: 30 },
    HB: { r0: 0.17, opac: 0.74, col: [78, 78, 84], reachB: 0.3, reachK: 0.9, sheen: 0.2, fillRate: 38 },
    '2B': { r0: 0.2, opac: 0.84, col: [62, 62, 68], reachB: 0.32, reachK: 0.92, sheen: 0.22, fillRate: 44 },
    '4B': { r0: 0.26, opac: 0.92, col: [46, 46, 52], reachB: 0.34, reachK: 0.94, sheen: 0.24, fillRate: 52 },
    '6B': { r0: 0.32, opac: 0.97, col: [36, 36, 42], reachB: 0.36, reachK: 0.96, sheen: 0.26, fillRate: 60 },
  };
  const MEDIA = ['graphite', 'pencil', 'colerase', 'pastelpencil', 'ballpoint', 'fineliner', 'gel', 'marker', 'crayon', 'oilpastel', 'pastel', 'charcoal'];
  const DEF_PROFILE = { graphite: 'taper', pencil: 'taper', colerase: 'taper', pastelpencil: 'taper', crayon: 'taper', oilpastel: 'taper', pastel: 'taper', charcoal: 'taper', ballpoint: 'even', fineliner: 'even', gel: 'even', marker: 'even' };

  // contact model for dry media: the paper's height h against how far the tip reaches into the tooth
  function contactAmount(P) {
    const { reachB, reachK, edgeReach, soft, film = 0, ft = 1, dep = 1 } = P;
    return (p, d, r, v, s, h, fl) => {
      let cov = r + 0.5 - d; if (cov <= 0) return 0; if (cov > 1) cov = 1;
      const q = d / r, rch = (reachB + reachK * p) * (1 - edgeReach * (q > 1 ? 1 : q * q));
      let c = (h - (1 - rch)) / soft + 0.5; c = c < 0 ? 0 : c > 1 ? 1 : c;
      if (film) { let tt = rch > 0.02 ? (1 - ft) + ft * (h > 0.85 ? 1 : h * 1.18) : 0; tt = tt > 1 ? 1 : tt; c = film * tt + (1 - film) * c; }
      return cov * c * dep * fl;
    };
  }
  const normLane = (n, R, lamMin, lamMax, nw, step) => { const a = new Float32Array(n), w = wander(R, lamMin, lamMax, nw); let m = 1e-6; for (let i = 0; i < n; i++) { a[i] = w(i * step); m = Math.max(m, Math.abs(a[i])); } for (let i = 0; i < n; i++) a[i] /= m; return a; };

  function makeMedium(S, kind, o = {}) {
    const depth = S.depth, ppm = S.ppm;
    const R = rng(S.seed, 'medium', kind, String(o.color ?? ''), o.grade || '', o.kind || '');
    const M = { kind, mode: 'sweep', p0: 0.5, rp0: 0.85, rp1: 0.3, smooth: 0.35, tremor: 1, dry: false, flowKind: 'none', sheen: 0, fillRate: 0, opac: 1, over: 0, opts: o };
    switch (kind) {
      case 'graphite': {
        const g = GRADES[o.grade || 'HB'] || GRADES.HB;
        Object.assign(M, { comp: 0, dry: true, r0: g.r0, opac: g.opac, col: g.col, sheen: g.sheen, sheenCol: [128, 132, 142], fillRate: g.fillRate, fillCap: 0.84, p0: 0.45, rp0: 0.72, rp1: 0.55, tremor: 1.0 });
        M.amount = contactAmount({ reachB: g.reachB, reachK: g.reachK, edgeReach: 0.32, soft: 0.4, film: 0.34, ft: 0.9 });
        if (o.side) { M.mode = 'stamp'; M.nibW = o.sideWidth || 5.5; M.nibH = 0.9; M.p0 = 0.32; M.opac *= 0.8; M.wick = 1.8; M.amount = contactAmount({ reachB: 0.05, reachK: 1.15, edgeReach: 0.5, soft: 0.3, film: 0.28, ft: 0.9 }); }
        break;
      }
      case 'pencil': case 'colerase': case 'pastelpencil': {
        const isCE = kind === 'colerase', isPP = kind === 'pastelpencil';
        const c = col(o.color, isCE ? [60, 110, 200] : [60, 60, 60]), point = o.point === 'blunt' ? 1.6 : 1;
        const lighten = (k) => c.map((v) => Math.min(255, v + (255 - v) * k));
        Object.assign(M, { comp: isPP ? 2 : 0, dry: true, r0: (isCE ? 0.3 : isPP ? 0.45 : 0.22) * point, opac: isPP ? 0.92 : isCE ? 0.66 : 0.86, col: c, fillRate: isPP ? 50 : isCE ? 26 : 30, fillCap: isPP ? 0.7 : 0.58, sheen: isPP ? 0 : 0.14, sheenCol: lighten(0.38), p0: 0.5, rp0: 0.75, rp1: 0.5 });
        M.amount = contactAmount(isPP ? { reachB: 0.08, reachK: 1.0, edgeReach: 0.6, soft: 0.28, film: 0.2, ft: 0.8 } : isCE ? { reachB: 0.24, reachK: 0.95, edgeReach: 0.5, soft: 0.3, film: 0.22, ft: 0.8 } : { reachB: 0.28, reachK: 0.95, edgeReach: 0.45, soft: 0.3, film: 0.3, ft: 0.8 });
        if (o.side) { M.mode = 'stamp'; M.nibW = o.sideWidth || 4.4; M.nibH = 1.1; M.p0 = 0.34; M.wick = 1.8; M.amount = contactAmount({ reachB: 0.05, reachK: 1.1, edgeReach: 0.55, soft: 0.3, film: 0.25, ft: 0.9 }); }
        break;
      }
      case 'ballpoint': {
        const c = col(o.color, NAMED.blue);
        Object.assign(M, { comp: 1, r0: o.nib ? o.nib / 2 : 0.24, k: absorb(c, 1.0), p0: 0.55, rp0: 0.9, rp1: 0.22, smooth: 0.3, tremor: 0.9, flowKind: 'ballpoint', pvar: 0.4 });
        M.amount = (p, d, r, v, s, h, fl) => {
          const cv = r + 0.5 - d + (h - 0.5) * 0.9; if (cv <= 0) return 0;
          const q = d / r;
          let a = (cv > 1 ? 1 : cv) * fl * (0.22 + 0.98 * p) * (0.86 + 0.24 * q * q);
          a *= 1 - 0.5 * Math.max(0, 0.62 - p) * (1 - h) * 1.6;
          return a;
        };
        break;
      }
      case 'fineliner': {
        const c = col(o.color, NAMED.black), nib = o.nib || 0.3, technical = o.kind === 'technical', soft = technical ? 0.6 : 1.5;
        Object.assign(M, { comp: 1, r0: nib / 2, k: absorb(c, 1.05), p0: 0.6, rp0: 0.97, rp1: 0.06, smooth: 0.25, tremor: 0.7, flowKind: technical ? 'technical' : 'felt', swell: true, pvar: 0.06 });
        M.amount = (p, d, r, v, s, h, fl) => {
          const cv = (r + soft * 0.62 - d + (h - 0.5) * (technical ? 0.85 : 1.9)) / soft; if (cv <= 0) return 0;
          return (cv > 1 ? 1 : cv) * fl * (0.86 + 0.14 * p) * (1 - 0.1 * (1 - h) * (1 - p));
        };
        break;
      }
      case 'gel': {
        const c = col(o.color, NAMED.white), nib = o.nib || 0.7;
        Object.assign(M, { comp: 2, r0: nib / 2, col: c, opac: 0.985, p0: 0.6, rp0: 0.95, rp1: 0.1, smooth: 0.3, tremor: 0.8, flowKind: 'gel', pvar: 0.2, fillRate: 0 });
        const lane = normLane(512, R, 1.5, 40, 4, 0.1);
        M.lane = lane; M.laneShift = 0;
        M.amount = (p, d, r, v, s, h, fl) => {
          let cv = r + 0.5 - d + (h - 0.5) * 0.7; if (cv <= 0) return 0; cv = cv > 1 ? 1 : cv;
          const q = d / r, reach = 1.02 - 0.28 * q * q - 0.35 * Math.max(0, 0.55 - p);
          let c2 = (h - (1 - reach)) / 0.1 + 0.5; c2 = c2 < 0 ? 0 : c2 > 1 ? 1 : c2;
          const ln = lane[((((v * 0.5 + 0.5) * 60 + M.laneShift + s * 0.03) | 0) % 512 + 512) % 512];
          const side = 1 - 0.07 * (v > 0.35 ? (v - 0.35) / 0.65 : 0);
          return cv * c2 * (fl > 1 ? 1 : fl) * side * (0.93 + 0.07 * ln) * (0.9 + 0.1 * p);
        };
        break;
      }
      case 'marker': {
        const c = col(o.color, NAMED.black), tip = o.tip || 'chisel', width = o.width || (tip === 'chisel' ? 4 : 1.2);
        Object.assign(M, { comp: 1, k: absorb(c, c[0] + c[1] + c[2] < 160 ? 1.5 : 1.0), p0: 0.6, smooth: 0.5, tremor: 1.1, flowKind: 'marker' });
        if (tip === 'chisel') { M.mode = 'stamp'; M.nibW = width; M.nibH = Math.max(0.5, width * 0.17); M.nibAng = (o.angle ?? 40) * DEG; M.r0 = width / 2; M.rp0 = 1; M.rp1 = 0; M.wick = 2.4; M.nibRot = 0.05; }
        else { M.r0 = width / 2; M.rp0 = 0.95; M.rp1 = 0.1; }
        const laneC = normLane(512, R, 2, 60, 5, 0.12), laneF = normLane(512, R, 0.4, 5, 4, 0.05);
        M.lane = laneC; M.laneShift = 0;
        M.amount = (p, d, r, v, s, h, fl) => {
          const av = v < 0 ? -v : v; if (av > 1.04) return 0;
          const idx = ((v * 0.5 + 0.5) * 300 + M.laneShift + s * 0.04) | 0, m = ((idx % 512) + 512) % 512;
          const lc = laneC[m], lf = laneF[(m * 3 + (M.laneShift >> 2)) % 512];
          const rim = 1 + 0.42 * smooth(0.6, 1.0, av), L = M.L || 1e9;
          const ends = 1 + 0.42 * Math.exp(-s / 10) + 0.55 * Math.exp(-(L - s) / 8);
          const starve = smooth(0.25, 0.85, -lf * (0.45 + 2.6 * (1 - fl)) - 0.3 + 0.35 * (1 - p));
          let a = 0.7 * (0.82 + 0.3 * lc + 0.14 * lf) * rim * ends * (0.8 + 0.2 * p) * fl * (1 - 0.8 * starve);
          a *= 1 - 0.28 * (1 - h) * (1 - p);
          if (av > 0.9) a *= Math.min(1, 0.84 + 0.32 * h);
          return a;
        };
        break;
      }
      case 'crayon': case 'oilpastel': {
        // wax on tooth: lanes and grooves of the worn stick face, ragged edges with small bites, need vs load
        const oil = kind === 'oilpastel', c = col(o.color, [200, 60, 40]);
        Object.assign(M, { comp: 2, dry: true, r0: oil ? 2.6 : 1.9, col: c, opac: oil ? 0.93 : 0.9, fillRate: oil ? 60 : 38, p0: oil ? 0.7 : 0.6, rp0: 0.74, rp1: 0.4, smooth: 0.8, tremor: 1.4, pvar: 0.25, over: 0.2 });
        const lane = normLane(512, R, 2, 70, 5, 0.2), edgeL = normLane(512, R, 0.5, 7, 4, 0.22), edgeR = normLane(512, R, 0.5, 7, 4, 0.22);
        const bites = new Float32Array(512); for (let i = 0; i < 512; i++) bites[i] = R() < 0.06 ? 0.25 + 0.5 * R() : 0;
        M.lane = lane; M.laneShift = 0;
        const rag = o.rag ?? (oil ? 0.09 : 0.13), need0 = o.need ?? (oil ? 1.35 : 1.75), gain = oil ? 2.1 : 1.9, soft = o.soft ?? (oil ? 0.5 : 0.62);
        M.amount = (p, d, r, v, s, h, fl) => {
          const sm = s / ppm, k = ((sm * 2.6) | 0) & 511;
          const e0 = v >= 0 ? edgeR[(k + M.laneShift) & 511] : edgeL[(k + M.laneShift) & 511];
          const bite = (v >= 0 ? bites[(k + 131 + M.laneShift) & 511] : bites[(k + 377 + M.laneShift) & 511]);
          const rr = r * (1 + rag * e0 - bite * 0.3);
          const q = d / rr; const e = 1 - q * q * q; if (e <= 0) return 0;
          const ln = lane[((((v * 0.5 + 0.5) * 90 + M.laneShift + s * 0.02) | 0) % 512 + 512) % 512];
          const load = p * Math.sqrt(e) * (0.8 + 0.46 * ln), need = need0 * depth * (1 - h);
          const a = (load * gain - need) / soft; if (a <= 0) return 0;
          return (a > 1 ? 1 : a) * Math.pow(e, 0.15) * fl * (0.8 + 0.2 * h + 0.06 * ln);
        };
        if (o.side) { M.mode = 'stamp'; M.nibW = o.sideWidth || (oil ? 14 : 11); M.nibH = o.sideThick || 2.4; M.wick = 1.6; M.nibRot = 0.08; M.p0 = oil ? 0.65 : 0.55; }
        break;
      }
      case 'pastel': {
        // soft pastel / chalk: opaque, powdery, sits on the crests, fills fast under pressure
        const c = col(o.color, [244, 240, 226]);
        Object.assign(M, { comp: 2, dry: true, r0: 2.4, col: c, opac: 0.92, fillRate: 62, fillCap: 0.8, p0: 0.55, rp0: 0.8, rp1: 0.35, smooth: 0.9, tremor: 1.3, pvar: 0.3, over: 0.25 });
        const edge = normLane(512, R, 0.4, 5, 4, 0.2), dust = rng(S.seed, 'dust', String(o.color ?? ''));
        const speck = new Float32Array(4096); for (let i = 0; i < 4096; i++) speck[i] = dust();
        const base = contactAmount({ reachB: 0.1, reachK: 0.95, edgeReach: 0.7, soft: 0.22, film: 0.12, ft: 0.95 });
        M.amount = (p, d, r, v, s, h, fl, i) => {
          const sm = s / ppm, k = ((sm * 3) | 0) & 511, rr = r * (1 + 0.16 * edge[k]);
          if (d > rr) { const out = (d - rr) / (r * 0.25); if (out > 1) return 0; return speck[i & 4095] > 0.93 + 0.06 * out ? 0.5 * h : 0; }
          return base(p, d, rr, v, s, h, fl);
        };
        if (o.side) { M.mode = 'stamp'; M.nibW = o.sideWidth || 12; M.nibH = o.sideThick || 3; M.wick = 1.8; M.nibRot = 0.1; }
        break;
      }
      case 'charcoal': {
        // vine/compressed charcoal: dark, soft, very grainy at light pressure, smears
        const c = col(o.color, [40, 36, 35]);
        Object.assign(M, { comp: 0, dry: true, r0: 0.9, col: c, opac: 0.96, sheen: 0.05, sheenCol: [70, 70, 74], fillRate: 46, fillCap: 0.78, p0: 0.5, rp0: 0.8, rp1: 0.45, smooth: 0.6, tremor: 1.25, pvar: 0.3, over: 0.15 });
        const edge = normLane(512, R, 0.4, 6, 4, 0.2), base = contactAmount({ reachB: 0.12, reachK: 1.0, edgeReach: 0.6, soft: 0.28, film: 0.14, ft: 0.95 });
        M.amount = (p, d, r, v, s, h, fl) => { const k = (((s / ppm) * 3) | 0) & 511; return base(p, d, r * (1 + 0.12 * edge[k]), v, s, h, fl); };
        if (o.side) { M.mode = 'stamp'; M.nibW = o.sideWidth || 9; M.nibH = 1.6; M.wick = 1.9; M.nibRot = 0.1; M.p0 = 0.4; }
        break;
      }
      default: throw new Error('unknown medium "' + kind + '". Media: ' + MEDIA.join(', '));
    }
    M.rp = (p) => M.rp0 + M.rp1 * p;
    if (o.width && M.mode === 'sweep' && kind !== 'marker') M.r0 = o.width / 2 / M.rp(M.p0);
    if (o.pressure !== undefined) M.p0 = o.pressure;
    if (o.opacity !== undefined) M.opac = o.opacity;
    M.ppm = ppm;
    return M;
  }

  // ================================================================ the hand
  function follow(tgt, L, ds, zeta) { // damped-spring follower: lag, rounded corners, a little overshoot at the end
    const m = tgt.length; if (m < 3 || L <= 0) return tgt;
    const w = Math.min(0.5, ds / L), k = w * w, c = 2 * zeta * w, lag = Math.max(0, Math.round((2 * zeta) / w));
    let x = tgt[0][0], y = tgt[0][1], vx = tgt[1][0] - tgt[0][0], vy = tgt[1][1] - tgt[0][1];
    const out = [[x, y]], total = m - 1 + lag + Math.round(0.35 / w);
    for (let i = 1; i <= total; i++) {
      const tar = tgt[Math.min(m - 1, i + lag - 1)];
      vx += k * (tar[0] - x) - c * vx; vy += k * (tar[1] - y) - c * vy;
      x += vx; y += vy; out.push([x, y]);
    }
    return out;
  }
  const ramp = (x, len) => (len <= 0 ? 1 : smooth(0, len, x));
  function profileAt(kind, sMm, Lmm, j0, j1) {
    switch (kind) {
      case 'taper': { const a = Math.min(4, 0.3 * Lmm), b = Math.min(8, 0.5 * Lmm); return 0.12 + 0.88 * Math.min(ramp(sMm, a), ramp(Lmm - sMm, b)); }
      case 'hatch': { const a = j0 ? 0 : Math.min(2, 0.25 * Lmm), b = j1 ? 0 : Math.min(5, 0.4 * Lmm); return 0.24 + 0.76 * Math.min(ramp(sMm, a), ramp(Lmm - sMm, b)); }
      case 'swell': { const q = sMm / Lmm; return 0.25 + 0.75 * Math.pow(Math.sin(Math.PI * q), 0.7); }
      case 'flick': { const b = Lmm * 0.9; return 0.06 + 0.94 * Math.min(ramp(sMm, 0.4), ramp(Lmm - sMm, b)); }
      case 'rise': { const a = Lmm * 0.85; return 0.15 + 0.85 * Math.min(ramp(sMm, a), ramp(Lmm - sMm, 0.4)); }
      case 'heavy': { const b = Math.min(6, 0.4 * Lmm); return 0.75 + 0.25 * ramp(Lmm - sMm, b) + 0.15 * Math.exp(-sMm / 1.5); }
      default: return 0.55 + 0.45 * Math.min(ramp(sMm, 0.5), ramp(Lmm - sMm, 0.6));
    }
  }
  const SPEED = { slow: { p: 1.06, drop: 0.25, trem: 1.25 }, normal: { p: 1, drop: 1, trem: 1 }, fast: { p: 0.86, drop: 4.2, trem: 0.8 } };

  function makeFlow(T, M, Lmm, o, sp, R) { // ink flow along a stroke: s (mm) -> {flow, rmul}
    const k = M.flowKind;
    if (k === 'none') return () => ({ flow: 1, rmul: 1 });
    if (k === 'felt' || k === 'technical') {
      const w = wander(R, 3, 30, 3), tech = k === 'technical';
      return (s) => ({ flow: clamp(1 + (tech ? 0.02 : 0.05) * w(s), 0.85, 1.05), rmul: 1 + (tech ? 0.012 : 0.04) * w(s * 1.7 + 9) });
    }
    if (k === 'marker') { const w = wander(R, 8, 50, 3), fast = o.speed === 'fast' ? 0.16 : 0; return (s) => ({ flow: clamp(0.93 + 0.13 * w(s) - fast, 0.45, 1.06), rmul: 1 }); }
    const gel = k === 'gel';
    const rate = (gel ? 0.035 : 0.055) * sp.drop * (o.skips ?? 1) * (1 + 1.6 * Math.max(0, 0.55 - (o.pressure ?? M.p0)));
    const drops = [];
    { let x = (-Math.log(1 - R()) / rate) * 0.6; while (x < Lmm) { const len = (gel ? 0.2 + R() * 0.7 : 0.1 + R() * 0.6) * (sp.drop > 2 ? 1.8 : 1); drops.push([x, x + len, R() * (gel ? 0.35 : 0.3)]); x += len + -Math.log(1 - R()) / rate; } }
    const startSkip = R() < (gel ? 0.32 : 0.36) * (o.skips ?? 1) ? [0.15 + R() * (gel ? 0.9 : 0.55)] : null;
    const blobStart = R() < (o.blob ?? (gel ? 0.2 : 0.32) * (Lmm < 6 ? 1.7 : 1)), blobEnd = R() < (o.blob ?? 0.14) * 0.6;
    T.blobEnd = blobEnd;
    const base = clamp(T.flow, 0.6, 1.05), wF = wander(R, 2.2, 26, 4);
    return (s) => {
      let f = base * (1 + (gel ? 0.1 : 0.16) * wF(s)), rm = 1;
      for (const d of drops) {
        if (s > d[0] - 0.12 && s < d[1] + 0.35) {
          const ins = smooth(d[0] - 0.12, d[0] + 0.05, s) * (1 - smooth(d[1] - 0.05, d[1] + 0.1, s));
          f *= 1 - ins * (1 - d[2]);
          if (s > d[1] + 0.05) f *= 1 + 0.16 * Math.exp(-(s - d[1]) / 0.35);
        }
      }
      if (startSkip) f *= 0.2 + 0.8 * smooth(0, startSkip[0], s);
      if (blobStart) { const b = Math.exp(-s / (gel ? 0.22 : 0.2)); rm *= 1 + (gel ? 0.24 : 0.4) * b; f *= 1 + 0.35 * b; }
      if (blobEnd) { const b = Math.exp(-(Lmm - s) / 0.18); rm *= 1 + 0.35 * b; f *= 1 + 0.3 * b; }
      return { flow: clamp(f, 0, 1.45), rmul: rm };
    };
  }

  // "the points the hand aimed at" -> what the hand did: nodes with position, radius, pressure, arc length, flow (px)
  function buildPath(S, T, pts, o, R, markSeed, frac) {
    const M = T.med, ppm = S.ppm, sp = SPEED[o.speed || 'normal'] || SPEED.normal;
    const smoothL = o.smooth ?? M.smooth, ds = Math.max(0.05, Math.min(0.25, smoothL / 5));
    let tgt = pts.length === 1 ? [pts[0].slice(), [pts[0][0] + 0.01, pts[0][1]]] : resample(catmull(pts, ds, !!o.closed), ds);
    if (tgt.length < 2) tgt = [tgt[0], [tgt[0][0] + 0.02, tgt[0][1]]];
    if (o.exact !== true) tgt = follow(tgt, smoothL, ds, 0.72);
    const m0 = tgt.length, cum = new Float32Array(m0);
    for (let i = 1; i < m0; i++) cum[i] = cum[i - 1] + Math.hypot(tgt[i][0] - tgt[i - 1][0], tgt[i][1] - tgt[i - 1][1]);
    const Lmm = cum[m0 - 1] || 0.001;
    const hand = o.hand ?? 1;
    const trem = (o.tremor ?? 1) * M.tremor * sp.trem * T.tremorMul * hand;
    const wBow = wander(R, Math.max(6, Lmm * 0.9), Math.max(20, Lmm * 3.5), 2), wMid = wander(R, 2.5, 14, 3), wHi = wander(R, 0.5, 2.6, 3);
    const bowAmp = Math.min(1.6, Lmm * 0.0042) * trem * (o.bow ?? 1), midAmp = 0.07 * trem, hiAmp = 0.02 * trem;
    const stepPx = M.mode === 'stamp' ? 1.0 : clamp(0.7 * M.r0 * ppm, 1.1, 4.5), stepMm = stepPx / ppm;
    const nCount = Math.max(2, Math.floor(Lmm / stepMm) + 1);
    const xs = new Float32Array(nCount + 1), ys = new Float32Array(nCount + 1), ss = new Float32Array(nCount + 1);
    let cnt = 0, seg = 0;
    for (let q = 0; q <= nCount; q++) {
      const target = Math.min(Lmm, q * stepMm);
      while (seg < m0 - 2 && cum[seg + 1] < target) seg++;
      const span = cum[seg + 1] - cum[seg] || 1e-6, u = clamp((target - cum[seg]) / span);
      const px = tgt[seg][0] + (tgt[seg + 1][0] - tgt[seg][0]) * u, py = tgt[seg][1] + (tgt[seg + 1][1] - tgt[seg][1]) * u;
      const a = tgt[Math.max(0, seg - 1)], b = tgt[Math.min(m0 - 1, seg + 2)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const off = bowAmp * wBow(target) + midAmp * wMid(target) + hiAmp * wHi(target);
      xs[cnt] = (px - dy * off) * ppm; ys[cnt] = (py + dx * off) * ppm; ss[cnt] = target * ppm; cnt++;
      if (target >= Lmm) break;
    }
    let n = cnt;
    // boil: the same stroke traced again, a little off, keyed by the frame's boil key
    const boil = S.boilAmp * (o.boil ?? T.boil ?? 1);
    if (boil > 0) {
      const Rb = rng(markSeed, 'boil', S.boilKey), bamp = boil * (o.boilMm ?? 0.2) * ppm;
      const w1 = wander(Rb, 2.5, 14, 3), w2 = wander(Rb, 0.7, 3, 2), w3 = wander(Rb, 3, 18, 2);
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
        let dx = xs[b] - xs[a], dy = ys[b] - ys[a]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const sm = ss[i] / ppm, off = bamp * (0.85 * w1(sm) + 0.3 * w2(sm)), slip = bamp * 0.6 * w3(sm);
        xs[i] += -dy * off + dx * slip; ys[i] += dx * off + dy * slip;
      }
    }
    if (frac < 1) { const lim = frac * ss[n - 1]; let k = 1; while (k < n && ss[k] <= lim) k++; n = Math.max(1, k); }
    const P = { n, x: xs.subarray(0, n), y: ys.subarray(0, n), s: ss.subarray(0, n), r: new Float32Array(n), p: new Float32Array(n), flow: new Float32Array(n), Lpx: Lmm * ppm, Lmm };
    P.angMean = Math.atan2(tgt[m0 - 1][1] - tgt[0][1], tgt[m0 - 1][0] - tgt[0][0]);
    const prof = o.profile || M.defProfile || 'even';
    const pBase = (o.pressure ?? M.p0) * sp.p * T.pbias;
    const wP = wander(R, 5, 40, 3), wR = wander(R, 1.5, 12, 3), flowFn = makeFlow(T, M, Lmm, o, sp, R);
    const wscale = (o.wmul ?? 1) * T.wmul;
    for (let i = 0; i < n; i++) {
      const s = ss[i] / ppm;
      let p = pBase * profileAt(prof, s, Lmm, o.joinStart, o.joinEnd) * (1 + (M.pvar ?? 0.16) * (o.pwalk ?? 1) * wP(s));
      p = clamp(p, 0.02, 1.15);
      P.p[i] = p;
      let r = M.r0 * M.rp(Math.min(1, p)) * (1 + 0.045 * wR(s)) * wscale;
      const f = flowFn(s);
      if (M.swell) r *= 1 + 0.28 * Math.exp(-s / 0.45) + (T.blobEnd ? 0.25 * Math.exp(-(Lmm - s) / 0.4) : 0);
      r *= f.rmul;
      P.r[i] = Math.max(0.55, r * ppm); P.flow[i] = f.flow;
    }
    return P;
  }

  // ================================================================ rasteriser
  function compose(S, med, x0, y0, x1, y1) {
    const { W, cov, rgb, fill } = S, mode = med.comp;
    for (let y = y0; y <= y1; y++) {
      let i = y * W + x0;
      for (let x = x0; x <= x1; x++, i++) {
        const c = cov[i]; if (c <= 0) continue; cov[i] = 0;
        const j = 3 * i;
        if (mode === 0) { // dry pigment: lerp toward the pigment; heavy build-up gets a cool sheen (graphite)
          const f = fill[i], al = c * med.opac;
          let cr = med.col[0], cg = med.col[1], cb = med.col[2];
          if (med.sheen) { const b = Math.min(1, f / 255) * med.sheen; cr += (med.sheenCol[0] - cr) * b; cg += (med.sheenCol[1] - cg) * b; cb += (med.sheenCol[2] - cb) * b; }
          rgb[j] += (cr - rgb[j]) * al; rgb[j + 1] += (cg - rgb[j + 1]) * al; rgb[j + 2] += (cb - rgb[j + 2]) * al;
          const nf = f + c * med.fillRate; fill[i] = nf > 255 ? 255 : nf;
        } else if (mode === 1) { // translucent ink: Beer-Lambert, layers deepen
          rgb[j] *= Math.exp(-med.k[0] * c); rgb[j + 1] *= Math.exp(-med.k[1] * c); rgb[j + 2] *= Math.exp(-med.k[2] * c);
        } else { // opaque (gel, pastel, crayon): lerp, and fills the tooth
          const f = fill[i], al = (c > 1 ? 1 : c) * med.opac;
          rgb[j] += (med.col[0] - rgb[j]) * al; rgb[j + 1] += (med.col[1] - rgb[j + 1]) * al; rgb[j + 2] += (med.col[2] - rgb[j + 2]) * al;
          if (med.fillRate) { const nf = f + c * med.fillRate; fill[i] = nf > 255 ? 255 : nf; }
        }
      }
    }
    const d = S.dirty;
    if (x0 < d.x0) d.x0 = x0; if (y0 < d.y0) d.y0 = y0; if (x1 > d.x1) d.x1 = x1; if (y1 > d.y1) d.y1 = y1;
  }

  function sweep(S, P, med) { // a round tip swept along the nodes
    const { W, H, tooth, fill, cov } = S;
    const n = P.n, X = P.x, Y = P.y, RR = P.r, PP = P.p, SS = P.s, FL = P.flow, amount = med.amount, dry = med.dry, cap = med.fillCap ?? 0.84, ov = 1 + (med.over || 0);
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    const segs = n === 1 ? 1 : n - 1;
    for (let k = 0; k < segs; k++) {
      const k1 = n === 1 ? 0 : k + 1;
      const ax = X[k], ay = Y[k], bx = X[k1], by = Y[k1], ra = RR[k], rb = RR[k1];
      const rmax = Math.max(ra, rb) * ov + 1.5;
      const xa = Math.max(0, Math.floor(Math.min(ax, bx) - rmax)), xb = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + rmax));
      const ya = Math.max(0, Math.floor(Math.min(ay, by) - rmax)), yb = Math.min(H - 1, Math.ceil(Math.max(ay, by) + rmax));
      if (xa > xb || ya > yb) continue;
      if (xa < bx0) bx0 = xa; if (xb > bx1) bx1 = xb; if (ya < by0) by0 = ya; if (yb > by1) by1 = yb;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, il2 = l2 > 0 ? 1 / l2 : 0, il = Math.sqrt(il2);
      const pa = PP[k], pb = PP[k1], sa = SS[k], sb = SS[k1], fa = FL[k], fb = FL[k1];
      for (let y = ya; y <= yb; y++) {
        const py = y + 0.5 - ay; let i = y * W + xa;
        for (let x = xa; x <= xb; x++, i++) {
          const px = x + 0.5 - ax;
          let t = (px * dx + py * dy) * il2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const cx = px - t * dx, cy = py - t * dy, d = Math.sqrt(cx * cx + cy * cy), r = ra + (rb - ra) * t;
          if (d > r * ov + 1) continue;
          let h = tooth[i]; if (dry) { const f = fill[i] * 0.0033; h = h + (1 - h) * (f > cap ? cap : f); }
          const v = (dx * cy - dy * cx) * il >= 0 ? d / r : -d / r;
          const a = amount(pa + (pb - pa) * t, d, r, v, sa + (sb - sa) * t, h, fa + (fb - fa) * t, i);
          if (a > cov[i]) cov[i] = a;
        }
      }
    }
    if (bx1 >= 0) compose(S, med, bx0, by0, bx1, by1);
  }

  function stamp(S, P, med, nib) { // a flat nib (chisel marker, side of a crayon or stick) stamped along the nodes
    const { W, H, tooth, fill, cov } = S;
    const n = P.n, X = P.x, Y = P.y, PP = P.p, SS = P.s, FL = P.flow, amount = med.amount, dry = med.dry, cap = med.fillCap ?? 0.84;
    const hw = nib.hw, hh = nib.hh, rotK = nib.rot || 0, wick = nib.wick ?? 1.4, ext = Math.hypot(hw, hh) + 1.5;
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    for (let k = 0; k < n; k++) {
      const cx = X[k], cy = Y[k], p = PP[k], s = SS[k], fl = FL[k];
      const an = nib.ang + (n > 1 ? rotK * (k / (n - 1) - 0.5) : 0), ca = Math.cos(an), sa = Math.sin(an);
      const xa = Math.max(0, Math.floor(cx - ext)), xb = Math.min(W - 1, Math.ceil(cx + ext)), ya = Math.max(0, Math.floor(cy - ext)), yb = Math.min(H - 1, Math.ceil(cy + ext));
      if (xa > xb || ya > yb) continue;
      if (xa < bx0) bx0 = xa; if (xb > bx1) bx1 = xb; if (ya < by0) by0 = ya; if (yb > by1) by1 = yb;
      const hwk = hw * (P.r[k] / (P.r0px || P.r[k] || 1));
      for (let y = ya; y <= yb; y++) {
        const py = y + 0.5 - cy; let i = y * W + xa;
        for (let x = xa; x <= xb; x++, i++) {
          const px = x + 0.5 - cx, u = px * ca + py * sa, w = -px * sa + py * ca;
          const hj = (tooth[i] - 0.5) * wick, cu = hwk + 0.5 - Math.abs(u) + hj, cw = hh + 0.5 - Math.abs(w) + hj * 0.5;
          if (cu <= 0 || cw <= 0) continue;
          const cover = (cu > 1 ? 1 : cu) * (cw > 1 ? 1 : cw);
          let h = tooth[i]; if (dry) { const f = fill[i] * 0.0033; h = h + (1 - h) * (f > cap ? cap : f); }
          const a = amount(p, Math.abs(u), hwk, u / hwk, s, h, fl, i, w / hh) * cover;
          if (a > cov[i]) cov[i] = a;
        }
      }
    }
    if (bx1 >= 0) compose(S, med, bx0, by0, bx1, by1);
  }

  // ================================================================ tools
  class Tool {
    constructor(S, kind, opts = {}) {
      this.S = S; this.kind = kind; this.opts = opts;
      this.med = makeMedium(S, kind, opts);
      this.med.defProfile = DEF_PROFILE[kind] || 'even';
      this.boil = opts.boil ?? 1;
      this.tremorMul = opts.hand ?? 1;
      this.pbias = 1; this.wmul = 1; this.flow = 0.95; this.blobEnd = false;
    }
    _R(tag) { const S = this.S; S.calls++; return rng(S.seedN, 'call', S.calls, tag); }
    // one mark: counted, possibly skipped (fast-forward), cut short (draw-on), queued (live) or painted now
    _mark(pts, o, R) {
      const S = this.S, idx = S.marks++;
      if (S.counting || idx < S.skip) return null;
      let frac = 1;
      const rv = S.reveal;
      if (rv) { const rel = idx - rv.base; if (rel > rv.count) return null; if (rel === rv.count) { frac = rv.frac; if (frac <= 0.002) return null; } }
      this.pbias = clamp(1 + R.gauss(0, 0.06), 0.85, 1.15); this.wmul = clamp(1 + R.gauss(0, 0.035), 0.9, 1.12); this.flow = clamp(0.93 + R.gauss(0, 0.04), 0.8, 1.02);
      const markSeed = mix(S.seedN, idx);
      if (!pts || !pts.length) return null;
      const P = pts.length === 1 && !o.closed ? this._dotPath(pts[0], o, R) : buildPath(S, this, pts, o, R, markSeed, frac);
      this._paint(P, o, R);
      return P;
    }
    _dotPath(p, o, R) {
      const S = this.S, M = this.med, ppm = S.ppm, k = o.size ?? 1;
      const r = M.r0 * (M.kind === 'ballpoint' || M.kind === 'gel' ? 1.35 : M.kind === 'fineliner' ? 1.5 : 1.1) * this.wmul * k * ppm * (1 + R.gauss(0, 0.08));
      const pr = clamp((o.pressure ?? M.p0) * 1.05, 0.05, 1);
      const P = { n: 1, x: Float32Array.of(p[0] * ppm), y: Float32Array.of(p[1] * ppm), r: Float32Array.of(Math.max(0.7, r)), p: Float32Array.of(pr), s: Float32Array.of(0), flow: Float32Array.of(M.flowKind === 'none' ? 1 : 1.15), Lpx: 1, angMean: R() * TAU };
      if (M.mode === 'stamp') { P.n = 2; P.x = Float32Array.of(P.x[0], P.x[0] + 0.01); P.y = Float32Array.of(P.y[0], P.y[0]); P.r = Float32Array.of(r, r); P.p = Float32Array.of(pr, pr); P.s = Float32Array.of(0, 0.1); P.flow = Float32Array.of(1, 1); }
      return P;
    }
    _paint(P, o, R) {
      const S = this.S, M = this.med;
      const shift = (R() * 512) | 0;
      let nib = null;
      if (M.mode === 'stamp') {
        const ppm = S.ppm, hw = M.nibW * 0.5 * ppm * (o.wmul ?? 1), hh = M.nibH * 0.5 * ppm;
        const ang = M.nibAng !== undefined ? M.nibAng + (o.nibJitter ?? R.gauss(0, 0.05)) : (o.nibAngle !== undefined ? o.nibAngle * DEG : P.angMean + Math.PI / 2 + R.gauss(0, 0.18));
        P.r0px = M.r0 * M.rp(M.p0) * ppm;
        nib = { hw, hh, ang, wick: M.wick, rot: (M.nibRot || 0) * R.gauss(0, 1) };
      }
      const job = () => { M.L = P.Lpx; M.laneShift = shift; if (nib) stamp(S, P, M, nib); else sweep(S, P, M); };
      if (S.live) S.queue.push(job); else job();
    }

    // ---- marks (points in mm)
    stroke(pts, o = {}) { return this._mark(pts, o, this._R('stroke')); }
    line(a, b, o = {}) { return this._mark([a, b], o, this._R('line')); }
    dot(p, o = {}) { const R = this._R('dot'); return this._mark([p], o, R); }
    ruled(a, b, o = {}) { const R = this._R('ruled'); return this._ruled(a, b, o, R); }
    _ruled(a, b, o, R) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.05) return;
      const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = -uy, ny = ux;
      const lean0 = R.gauss(0, 0.04), lean1 = R.gauss(0, 0.05);
      const over0 = Math.max(-0.3, R.gauss(0.05, 0.22)), over1 = Math.max(-0.3, R.gauss(0.28, 0.3)) * (o.overshoot ?? 1);
      const A = [a[0] - ux * over0 + nx * lean0, a[1] - uy * over0 + ny * lean0], B = [b[0] + ux * over1 + nx * lean1, b[1] + uy * over1 + ny * lean1];
      const oo = { tremor: 0.3, bow: 0.06, smooth: 0.12, ...o };
      const splitP = len > 45 ? Math.min(0.5, 0.12 + len / 800) : 0;
      if (R() < splitP) {
        const t = 0.35 + R() * 0.3, M0 = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], sh = R.gauss(0, 0.07), ov = 0.6 + R() * 2.2;
        this._mark([A, [M0[0] + ux * ov * 0.2, M0[1] + uy * ov * 0.2]], oo, R.fork(1));
        this._mark([[M0[0] - ux * ov + nx * sh, M0[1] - uy * ov + ny * sh], B], oo, R.fork(2));
      } else { R.fork(1); this._mark([A, B], oo, R.fork(2)); }
    }
    poly(pts, closed = false, o = {}) {
      const R = this._R('poly'), n = pts.length, m = closed ? n : n - 1;
      for (let i = 0; i < m; i++) {
        const a = pts[i], b = pts[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
        const e0 = R.gauss(0.05, 0.3), e1 = R.gauss(0.1, 0.32);
        this._mark([[a[0] - ux * e0, a[1] - uy * e0], [b[0] + ux * e1, b[1] + uy * e1]], o, R.fork());
      }
    }
    ruledPoly(pts, closed = false, o = {}) { const R = this._R('ruledPoly'), n = pts.length, m = closed ? n : n - 1; for (let i = 0; i < m; i++) this._ruled(pts[i], pts[(i + 1) % n], o, R.fork()); }
    frame(x, y, w, h, o = {}) { const R = this._R('frame'), L = [[[x, y], [x + w, y]], [[x + w, y], [x + w, y + h]], [[x + w, y + h], [x, y + h]], [[x, y + h], [x, y]]]; for (const [a, b] of L) this._ruled(a, b, o, R.fork()); }
    // a closed outline drawn in one go: it overshoots its start or stops a little short
    loop(pts, o = {}) {
      const R = this._R('loop'), n = pts.length; if (n < 3) return;
      const L = pathLength([...pts, pts[0]]), turn = o.gap !== undefined ? -o.gap : R.range(-0.03, 0.07), start = R.int(0, n - 1);
      const ring = []; for (let i = 0; i <= n; i++) ring.push(pts[(start + i) % n]);
      const dense = resample(catmull(ring, 0.5), 0.5), extra = Math.round((turn * L) / 0.5);
      const out = extra >= 0 ? dense.concat(dense.slice(1, 1 + extra).map((p, i) => { const k = (i + 1) / Math.max(1, extra); return [p[0] + R.gauss(0, 0.05) * k, p[1] + R.gauss(0, 0.05) * k]; })) : dense.slice(0, Math.max(3, dense.length + extra));
      return this._mark(out, { smooth: 0.3, ...o }, R.fork());
    }
    circle(c, r, o = {}) { return this.ellipse(c, r, r, 0, o); }
    ellipse(c, rx, ry, rot = 0, o = {}) {
      const R = this._R('ellipse'), rmax = Math.max(rx, ry);
      const start = o.start ?? R() * TAU, dir = o.dir ?? (R() < 0.78 ? -1 : 1);
      const turn = 1 + (o.gap !== undefined ? -o.gap : R.range(-0.025, 0.09)), spir = R.gauss(0, 0.012) + (o.spiral || 0);
      const wb = wander(R, 0.6, 3.2, 3), sq = 1 + R.gauss(0, 0.02), tilt = R() * Math.PI;
      const n = Math.max(14, Math.ceil((turn * TAU * rmax) / 1.8)), pts = [];
      for (let i = 0; i <= n; i++) {
        const q = (i / n) * turn, th = start + dir * q * TAU, k = 1 + spir * q + 0.012 * wb(q * TAU * rmax * 0.5);
        let x = Math.cos(th) * rx * k, y = Math.sin(th) * ry * k;
        const xe = x * Math.cos(tilt) + y * Math.sin(tilt), ye = -x * Math.sin(tilt) + y * Math.cos(tilt);
        x = xe * sq; y = ye / sq;
        const xr = x * Math.cos(-tilt) + y * Math.sin(-tilt), yr = -x * Math.sin(-tilt) + y * Math.cos(-tilt);
        pts.push([c[0] + xr * Math.cos(rot) - yr * Math.sin(rot), c[1] + xr * Math.sin(rot) + yr * Math.cos(rot)]);
      }
      return this._mark(pts, { smooth: Math.min(0.35, rmax * 0.12), ...o }, R.fork());
    }
    compass(c, r, a0, a1, o = {}) {
      const R = this._R('compass'), span = a1 - a0, n = Math.max(6, Math.ceil((Math.abs(span) * r) / 1.5)), pts = [], rr = r + R.gauss(0, 0.03);
      for (let i = 0; i <= n; i++) { const th = a0 + (span * i) / n; pts.push([c[0] + Math.cos(th) * rr, c[1] + Math.sin(th) * rr]); }
      return this._mark(pts, { tremor: 0.22, bow: 0, smooth: 0.15, profile: 'even', ...o }, R.fork());
    }
    // a line broken into runs with gaps (scenery contours that never read as wire)
    contour(pts, o = {}) {
      const R = this._R('contour'), path = resample(catmull(pts, 0.4, !!o.closed), 0.5), run = o.run ?? 12, gap = o.gap ?? 3;
      let i = Math.floor(R() * 3);
      while (i < path.length - 2) {
        const nrun = Math.max(3, Math.round((run * (0.5 + R())) / 0.5)), seg = path.slice(i, Math.min(path.length, i + nrun + 1));
        if (seg.length > 2) this._mark(seg, { ...o, closed: false, pressure: (o.pressure ?? this.med.p0) * (0.8 + 0.35 * R()) }, R.fork());
        i += nrun + Math.max(1, Math.round((gap * (0.4 + R())) / 0.5));
      }
    }

    // ---- regions (polygon = ring [[x,y],...] or array of rings, even-odd)
    _rot(poly, ang) { const c = Math.cos(ang), s = Math.sin(ang), f = (r) => r.map((p) => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]); return ringsOf(poly).map(f); }
    _unrot(pt, ang) { const c = Math.cos(ang), s = Math.sin(ang); return [pt[0] * c - pt[1] * s, pt[0] * s + pt[1] * c]; }
    _rows(rings, y) { const xs = []; for (const poly of rings) { const n = poly.length; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); } } xs.sort((p, q) => p - q); const iv = []; for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.05) iv.push([xs[i], xs[i + 1]]); return iv; }
    _yrange(rings) { let ymin = 1e9, ymax = -1e9; for (const r of rings) for (const p of r) { if (p[1] < ymin) ymin = p[1]; if (p[1] > ymax) ymax = p[1]; } return [ymin, ymax]; }
    _width(o) { const M = this.med; if (M.mode === 'stamp') return M.nibW * (o.wmul ?? 1); return 2 * M.r0 * M.rp(Math.min(1, o.pressure ?? M.p0)) * (o.wmul ?? 1); }

    // parallel strokes: pitch mm apart, at most `length` mm each, a little overshoot, bundles that drift
    hatch(polygon, o = {}) { return this._hatch(polygon, o, this._R('hatch')); }
    cross(polygon, o = {}) { return this._hatch(polygon, { ...o, cross: o.cross ?? 1 }, this._R('cross')); }
    _hatch(polygon, o, R) {
      const M = this.med, sets = 1 + Math.round(o.cross || 0), pitch0 = o.pitch ?? 1.0, drift = o.drift ?? 1, over = o.over ?? 0.55, lenMax = o.length ?? 14;
      const a0 = o.angle ?? 45, angles = [a0, a0 + 62 + R.gauss(0, 4), a0 + 118 + R.gauss(0, 5), a0 - 28 + R.gauss(0, 4), a0 + 90 + R.gauss(0, 3), a0 + 150 + R.gauss(0, 4)];
      const curve0 = (o.curve ?? 0.022) * (R() < 0.5 ? 1 : -1), vary = o.vary ?? 1, cover = o.coverage ?? 1;
      for (let k = 0; k < sets; k++) {
        const ang = angles[k] * DEG, rings = this._rot(polygon, ang), [ymin, ymax] = this._yrange(rings);
        let y = ymin + R() * pitch0 * 0.6, w = 0, aw = 0, pw = 0, up = true;
        const dirFlip = R() < 0.5, pr0 = (o.pressure ?? M.p0) * (k === 0 ? 1 : 0.92);
        while (y < ymax) {
          const ivs = this._rows(rings, y);
          pw = clamp(0.85 * pw + R.gauss(0, 0.06) * drift, -0.3, 0.3);
          for (const [xa, xb] of ivs) {
            const skip = R() > cover;
            const xs = xa - Math.max(-0.5, R.gauss(0.1, 0.4)) * over, xe = xb + Math.max(-0.5, R.gauss(0.15, 0.4)) * over;
            let pos = xs, first = true;
            while (pos < xe - 0.15) {
              const remain = xe - pos, last = remain <= lenMax * 1.25, cl = last ? remain : lenMax * (0.55 + R() * 0.7);
              const x0 = pos, x1 = pos + cl, sag = (curve0 + R.gauss(0, 0.012)) * cl, slope = Math.tan(aw + R.gauss(0, 0.012 * drift)) * cl;
              const pts = [[x0, y], [x0 + cl * 0.5, y - sag + slope * 0.5], [x1, y + slope]];
              if (R() < 0.045) pts.push([x1 + R.gauss(0, 0.3), y + slope + (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.5)]);
              const flip = dirFlip !== up, arr = (flip ? pts.slice().reverse() : pts).map((q) => this._unrot(q, ang));
              let pm = 1 + 0.13 * vary * R.gauss(0, 1); const rr = R(); if (rr < 0.05) pm *= 1.32; else if (rr < 0.12) pm *= 0.7;
              const jS = !first, jE = !last, Rm = R.fork();
              const keep = !skip && (!o.tone || R() < o.tone(arr[0][0], arr[0][1]));
              if (keep) this._mark(arr, { ...o.stroke, pressure: clamp(pr0 * (1 + pw) * pm, 0.05, 1), wmul: clamp(0.94 + 0.1 * (pm - 1) * 4 * vary, 0.82, 1.3) * (o.wmul ?? 1), profile: o.profile || (M.dry ? 'hatch' : 'taper'), speed: R() < (o.fast ?? 0.22) ? 'fast' : 'normal', tremor: o.tremor, hand: o.hand, boil: o.boil, joinStart: flip ? jE : jS, joinEnd: flip ? jS : jE }, Rm);
              first = false;
              if (last) break;
              pos = x1 - (0.9 + R() * 1.2);
            }
          }
          y += pitch0 * (1 + w);
          w = clamp(0.9 * w + R.gauss(0, 0.07) * drift, -0.4, 0.4);
          aw = clamp(0.92 * aw + R.gauss(0, 0.012) * drift, -0.12, 0.12);
          if (R() < 0.35) up = !up; else if (o.zig) up = !up;
        }
      }
    }
    // value 0..1 as layered hatch sets (the sum of marks, never a flat fill)
    tone(polygon, o = {}) {
      const R = this._R('tone'), M = this.med, v = clamp(o.value ?? 0.5); if (v < 0.02) return;
      const lw = this._width(o), a0 = o.angle ?? 40 + R.gauss(0, 5), angs = [a0, a0 + 62, a0 + 118, a0 - 28, a0 + 90, a0 + 150];
      const sets = clamp(Math.ceil(v * 4.2), 1, 6);
      for (let k = 0; k < sets; k++) {
        const pitch = o.pitch ?? lw * (3.2 - 1.9 * v) * (1 + 0.18 * k);
        this._hatch(polygon, { ...o, cross: 0, angle: angs[k] + R.gauss(0, 3), pitch, pressure: (o.pressure ?? M.p0) * (0.7 + 0.45 * v) * (k ? 0.92 : 1) }, R.fork(k));
      }
    }
    // back-and-forth crayon colouring in short chains, a little off its outline (register) like a hand colouring in
    fill(polygon, o = {}) {
      const R = this._R('fill'), M = this.med, w = this._width(o), pitch = o.pitch ?? w * 0.5, ang = (o.angle ?? 18) * DEG;
      const rows = o.rows ?? 9, cover = o.coverage ?? 1, inset = o.inset ?? 0.45 /* higher = chain ends overshoot the outline more; negative pulls them inside */, reg = o.register ?? 0.45;
      const ra = R() * TAU, rd = reg * w * (0.25 + 0.5 * R()), off = [Math.cos(ra) * rd, Math.sin(ra) * rd];
      const rings = this._rot(polygon, ang), [vmin, vmax] = this._yrange(rings);
      const chains = [], open = [];
      let v = vmin + w * 0.12 + pitch * 0.3 * R(), row = 0;
      while (v < vmax + w * 0.1) {
        const ivs = this._rows(rings, clamp(v, vmin + 0.01, vmax - 0.01)), used = new Set();
        if (R() <= cover) for (const [a0, b0] of ivs) {
          if (b0 - a0 < w * (inset < 0 ? 0.9 : 0.2)) continue;
          let ch = null;
          for (const c of open) if (!used.has(c) && c.last === row - 1 && Math.min(c.hi, b0) - Math.max(c.lo, a0) > 0.3 * (b0 - a0)) { ch = c; break; }
          if (!ch) { ch = { pts: [], dir: R() < 0.5 ? 1 : -1, lo: a0, hi: b0, rows: 0, max: Math.max(rows <= 1 ? 1 : 2, Math.round(rows * (0.45 + 0.55 * R()))), last: row }; open.push(ch); }
          used.add(ch);
          const pull = Math.min(rows <= 1 ? w * 0.3 + 0.3 : w * 0.38 + 0.45, (b0 - a0) * 0.3), a = a0 + pull + (R() - inset) * w * 0.5, b = b0 - pull - (R() - inset) * w * 0.5, vv = v + (R() - 0.5) * pitch * 0.35;
          const pa = [a, vv + R.gauss(0, 0.12)], pb = [b, vv + R.gauss(0, 0.12)];
          if (ch.dir > 0) ch.pts.push(pa, pb); else ch.pts.push(pb, pa);
          ch.dir = -ch.dir; ch.lo = a0; ch.hi = b0; ch.rows++; ch.last = row;
          if (b0 - a0 > w * 10) ch.rows = ch.max; // long rows: lift the stick each row (a U-turn this long overshoots the outline)
        }
        for (let i = open.length - 1; i >= 0; i--) { const c = open[i]; if (c.last < row || c.rows >= c.max) { if (c.pts.length >= 2) chains.push(c); open.splice(i, 1); } }
        v += pitch * (0.8 + 0.4 * R()); row++;
      }
      for (const c of open) if (c.pts.length >= 2) chains.push(c);
      const p0 = o.pressure ?? M.p0;
      for (const c of chains) {
        const pts = c.pts.map((q) => { const u = this._unrot(q, ang); return [u[0] + off[0], u[1] + off[1]]; });
        this._mark(pts, { smooth: o.smooth ?? Math.max(0.6, w * 0.22), profile: o.profile || 'even', hand: o.hand, boil: o.boil, wmul: o.wmul, pressure: clamp(p0 + (R() - 0.5) * (o.pj ?? 0.16), 0.06, 1.15) }, R.fork());
      }
    }
    // little overlapping loops travelling in rows: the dense crayon fill of a child's drawing
    scumble(polygon, o = {}) {
      const R = this._R('scumble'), M = this.med, w = this._width(o), r = o.loop ?? w * 0.95, pitch = o.pitch ?? r * 1.25, ang = (o.angle ?? 0) * DEG;
      const rings = this._rot(polygon, ang), [vmin, vmax] = this._yrange(rings), p0 = o.pressure ?? M.p0, adv = r * (o.advance ?? 0.7), maxPts = o.chain ?? 70;
      const flush = (pts) => { if (pts.length > 3) this._mark(pts.map((q) => this._unrot(q, ang)), { smooth: Math.max(0.3, r * 0.3), profile: 'even', hand: o.hand ?? 0.6, boil: o.boil, wmul: o.wmul, pressure: clamp(p0 + (R() - 0.5) * 0.14, 0.06, 1.15) }, R.fork()); };
      for (let v = vmin + r * 0.6 + pitch * 0.3 * R(); v < vmax - r * 0.3; v += pitch * (0.85 + 0.3 * R())) {
        for (const [a0, b0] of this._rows(rings, v)) {
          let u = a0 + r * 0.5, th = R() * TAU, pts = [];
          const per = 6 + Math.floor(R() * 3);
          while (u < b0 - r * 0.4) {
            th += (TAU / per) * (0.85 + 0.3 * R()); u += adv / per;
            const rr = r * (0.7 + 0.5 * R());
            pts.push([u + Math.cos(th) * rr, v + Math.sin(th) * rr * (o.squash ?? 0.85)]);
            if (pts.length >= maxPts) { flush(pts); pts = [pts[pts.length - 1]]; }
          }
          flush(pts);
        }
      }
    }
    // dots scattered inside a polygon, density per mm², clumped by a noise field
    stipple(polygon, o = {}) {
      const R = this._R('stipple'), rings = ringsOf(polygon), [ymin, ymax] = this._yrange(rings);
      let xmin = 1e9, xmax = -1e9; for (const r of rings) for (const p of r) { if (p[0] < xmin) xmin = p[0]; if (p[0] > xmax) xmax = p[0]; }
      const dens = o.density ?? 2, n = Math.round((xmax - xmin) * (ymax - ymin) * dens * 1.6), nz = noise(this.S.seed + ':st'), sc = o.clump ?? 0.08;
      for (let i = 0; i < n; i++) {
        const x = xmin + R() * (xmax - xmin), y = ymin + R() * (ymax - ymin), Rm = R.fork();
        if (!inside([x, y], polygon)) continue;
        if (o.clump !== 0 && R() > 0.5 + 0.55 * nz.n2(x * sc, y * sc)) continue;
        if (R() > 0.62) continue;
        if (o.tone && R() > o.tone(x, y)) continue;
        this._mark([[x, y]], { size: (o.size ?? 1) * (0.7 + 0.7 * R()), pressure: (o.pressure ?? this.med.p0) * (0.7 + 0.5 * R()) }, Rm);
      }
    }
    // one continuous pencil zigzag through the largest span of each row
    scribble(polygon, o = {}) {
      const R = this._R('scribble'), pitch = o.pitch ?? 1.1, ang = (o.angle ?? 30 + R.gauss(0, 8)) * DEG, poly = this._rot(polygon, ang), [ymin, ymax] = this._yrange(poly);
      let y = ymin + R() * pitch, dir = 1, pts = [], lastIv = null, w = 0;
      const flush = () => { if (pts.length > 2) this._mark(pts.map((q) => this._unrot(q, ang)), { smooth: o.smooth ?? 0.5, pressure: o.pressure, profile: 'even', tremor: 1.2, hand: o.hand, boil: o.boil }, R.fork()); pts = []; };
      while (y < ymax) {
        const ivs = this._rows(poly, y);
        if (!ivs.length) { flush(); y += pitch; continue; }
        const iv = ivs.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
        if (lastIv && (iv[1] < lastIv[0] || iv[0] > lastIv[1])) flush();
        const xa = iv[0] - R() * 0.4, xb = iv[1] + R() * 0.4, yy = y + R.gauss(0, 0.15);
        if (dir > 0) pts.push([xa, yy], [xb, yy + pitch * 0.5]); else pts.push([xb, yy], [xa, yy + pitch * 0.5]);
        dir = -dir; lastIv = iv; w = 0.85 * w + R.gauss(0, 0.08); y += pitch * clamp(1 + w, 0.6, 1.5);
      }
      flush();
    }
    // straight rows of the full nib (markers, the side of a stick)
    fillWith(polygon, o = {}) {
      const R = this._R('fillWith'), M = this.med, ang = (o.angle ?? 0) * DEG, poly = this._rot(polygon, ang);
      let eff;
      if (M.mode === 'stamp') { const na = M.nibAng ?? 0; eff = M.nibW * Math.abs(Math.sin(ang - na)) + M.nibH * Math.abs(Math.cos(ang - na)); eff = Math.max(eff, M.nibH); }
      else eff = M.r0 * 2;
      const pitch = o.pitch ?? eff * (o.overlap === undefined ? 0.82 : 1 - o.overlap), [ymin, ymax] = this._yrange(poly);
      let y = ymin + pitch * 0.4, dir = R() < 0.5 ? 1 : -1, w = 0;
      while (y < ymax + pitch * 0.4) {
        for (const [xa, xb] of this._rows(poly, clamp(y, ymin + 0.01, ymax - 0.01))) {
          const jx = M.mode === 'stamp' || M.r0 > 1 ? 1.6 : 0.6, a = xa - R.range(-jx * 0.6, jx), b = xb + R.range(-jx * 0.6, jx), yy = y + R.gauss(0, 0.04 * pitch);
          const pts = dir > 0 ? [[a, yy], [(a + b) / 2, yy + R.gauss(0, 0.05)], [b, yy]] : [[b, yy], [(a + b) / 2, yy + R.gauss(0, 0.05)], [a, yy]];
          this._mark(pts.map((q) => this._unrot(q, ang)), { profile: o.profile || (M.dry ? 'hatch' : 'even'), pressure: o.pressure, speed: o.speed, tremor: 0.6, hand: o.hand, boil: o.boil, nibAngle: o.nibAngle }, R.fork());
        }
        dir = o.zig === false ? dir : -dir; w = 0.85 * w + R.gauss(0, 0.06); y += pitch * clamp(1 + w, 0.7, 1.35);
      }
    }
    smudge(polygon, o = {}) { this.S.smudge(polygon, o); }
  }

  // ================================================================ the sheet
  function sheet(cfg = {}) {
    const { w = 240, h = 135, ppm = 8, paper = 'cream', seed = 'sheet' } = cfg;
    const W = Math.round(w * ppm), H = Math.round(h * ppm);
    if (W * H > 26e6) throw new Error('sheet too big: ' + W + 'x' + H + ' px; lower ppm');
    const S = { w, h, ppm, W, H, seed: String(seed), seedN: seedOf(seed), calls: 0, marks: 0, skip: 0, reveal: null, counting: false, live: false, queue: [], boilKey: 0, boilAmp: 0 };
    buildPaper(S, paper);
    S.fill = new Uint8Array(W * H); S.cov = new Float32Array(W * H);
    S.paperRGB = Float32Array.from(S.rgb);
    S.dirty = { x0: W, y0: H, x1: -1, y1: -1 };
    S.tool = (kind, opts) => new Tool(S, kind, opts);
    S.px = (mm) => mm * ppm;
    S.mm = (px) => px / ppm;
    S.rng = (...k) => rng(S.seed, 'design', ...k);
    S.reset = () => { S.rgb.set(S.paperRGB); S.fill.fill(0); S.calls = 0; S.marks = 0; S.queue.length = 0; S.reveal = null; S.skip = 0; S.dirty = { x0: 0, y0: 0, x1: W - 1, y1: H - 1 }; return S; };
    S.snapshot = () => ({ rgb: Float32Array.from(S.rgb), fill: Uint8Array.from(S.fill), calls: S.calls, marks: S.marks });
    S.restore = (s) => { S.rgb.set(s.rgb); S.fill.set(s.fill); S.calls = s.calls; S.marks = s.marks; S.dirty = { x0: 0, y0: 0, x1: W - 1, y1: H - 1 }; return S; };
    S.cache = new Map();
    // draw once per boil key, then restore: use it FIRST in a frame for everything that does not move
    S.cached = (key, fn) => {
      const k = key + '|' + S.boilKey + '|' + S.calls + '|' + S.marks, hit = S.cache.get(k);
      if (hit) { S.restore(hit); return S; }
      const rv = S.reveal; S.reveal = null; fn(S); S.reveal = rv;
      S.cache.set(k, S.snapshot());
      return S;
    };
    // count the marks fn makes without painting anything (and without moving the counters)
    S.count = (fn) => { const c0 = S.calls, m0 = S.marks, was = S.counting; S.counting = true; fn(S); const n = S.marks - m0; S.counting = was; S.calls = c0; S.marks = m0; return n; };
    // draw the marks fn makes up to `progress` (0..1) of them, in the order they are made, the last one partly
    S.totals = new Map();
    S.drawOn = (key, progress, fn) => {
      let total = S.totals.get(key);
      if (total === undefined) { total = S.count(fn); S.totals.set(key, total); }
      const pos = clamp(progress) * total, count = Math.floor(pos);
      if (progress >= 1) { fn(S); return S; }
      const prev = S.reveal; S.reveal = { base: S.marks, count, frac: pos - count }; fn(S); S.reveal = prev;
      return S;
    };
    S.erase = (polygon, o = {}) => S._do(() => erase(S, polygon, o));
    S.smudge = (polygon, o = {}) => S._do(() => smudgeRegion(S, polygon, o));
    S._do = (job) => { if (S.counting) return; if (S.live) S.queue.push(job); else job(); };
    // live: queue every mark, then paint the queue a little each animation frame (a drawing that draws itself)
    S.drain = (ms = 12) => { const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()); const t0 = now(); let k = 0; while (S.queue.length && now() - t0 < ms) { S.queue.shift()(); k++; } return k; };
    S.drainCount = (n) => { let k = 0; while (S.queue.length && k < n) { S.queue.shift()(); k++; } return k; };
    S.text = (str, x, y, o = {}) => writeText(S, str, x, y, o);
    S.measure = (str, o = {}) => measureText(S, str, o);
    S.rgba = () => { const N = W * H, out = new Uint8ClampedArray(N * 4), rgb = S.rgb; for (let i = 0; i < N; i++) { out[4 * i] = rgb[3 * i]; out[4 * i + 1] = rgb[3 * i + 1]; out[4 * i + 2] = rgb[3 * i + 2]; out[4 * i + 3] = 255; } return out; };
    // browser: paint the sheet (or only what changed) into a canvas
    S.toCanvas = (canvas, o = {}) => {
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; S.dirty = { x0: 0, y0: 0, x1: W - 1, y1: H - 1 }; }
      const ctx = canvas.getContext('2d'), d = o.full ? { x0: 0, y0: 0, x1: W - 1, y1: H - 1 } : S.dirty;
      if (d.x1 < d.x0) return canvas;
      const w = d.x1 - d.x0 + 1, h = d.y1 - d.y0 + 1, img = ctx.createImageData(w, h), px = img.data, rgb = S.rgb;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (d.y0 + y) * W + d.x0 + x, o4 = 4 * (y * w + x); px[o4] = rgb[3 * i]; px[o4 + 1] = rgb[3 * i + 1]; px[o4 + 2] = rgb[3 * i + 2]; px[o4 + 3] = 255; }
      ctx.putImageData(img, d.x0, d.y0);
      S.dirty = { x0: W, y0: H, x1: -1, y1: -1 };
      return canvas;
    };
    S.toPNG = () => pngEncode(S.rgb, W, H);
    S.save = (file) => { const fs = nodeRequire('fs'), path = nodeRequire('path'); fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, S.toPNG()); return file; };
    return S;
  }

  function polyMask(S, poly, fn) {
    const ppm = S.ppm, rings = ringsOf(poly).map((r) => r.map((p) => [p[0] * ppm, p[1] * ppm]));
    let y0 = 1e9, y1 = -1e9;
    for (const r of rings) for (const p of r) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(S.H - 1, Math.ceil(y1)); y++) {
      const yc = y + 0.5, xs = [];
      for (const P of rings) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(S.W - 1, Math.floor(xs[k + 1] - 0.5)); x++) fn(x, y, y * S.W + x);
    }
  }
  function raggedPoly(S, poly, amp, R) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)), w = wander(R, 3, 20, 3);
      for (let k = 0; k < n; k++) { const t = k / n, d = w(i * 40 + k * 2) * amp; out.push([a[0] + (b[0] - a[0]) * t + d * 0.7, a[1] + (b[1] - a[1]) * t + d]); }
    }
    return out;
  }
  function erase(S, poly, o) {
    const R = rng(S.seed, 'erase', S.calls++), k = o.strength ?? 0.85;
    polyMask(S, raggedPoly(S, ringsOf(poly)[0], o.ragged ?? 1.0, R), (x, y, i) => {
      const j = 3 * i, kk = k * (0.85 + 0.3 * S.tooth[i]);
      for (let c = 0; c < 3; c++) S.rgb[j + c] += (S.paper0[j + c] - S.rgb[j + c]) * kk;
      S.fill[i] = S.fill[i] * (1 - kk);
    });
    S.dirty = { x0: 0, y0: 0, x1: S.W - 1, y1: S.H - 1 };
  }
  function smudgeRegion(S, poly, o) {
    const R = rng(S.seed, 'smudge', S.calls++), ppm = S.ppm, len = Math.round((o.length ?? 5) * ppm), ang = o.angle ?? -0.3, dx = Math.cos(ang), dy = Math.sin(ang), amt = o.amount ?? 0.6;
    const idx = []; polyMask(S, raggedPoly(S, ringsOf(poly)[0], o.ragged ?? 1.6, R), (x, y, i) => idx.push(i));
    const snap = new Float32Array(idx.length * 3), W = S.W, H = S.H;
    for (let n = 0; n < idx.length; n++) {
      const i = idx[n], x = i % W, y = (i / W) | 0; let a0 = 0, a1 = 0, a2 = 0, cnt = 0;
      for (let t = -len; t <= len; t += 2) { const xx = Math.round(x + dx * t), yy = Math.round(y + dy * t); if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = 3 * (yy * W + xx); a0 += S.paper0[j] - S.rgb[j]; a1 += S.paper0[j + 1] - S.rgb[j + 1]; a2 += S.paper0[j + 2] - S.rgb[j + 2]; cnt++; }
      snap[3 * n] = a0 / cnt; snap[3 * n + 1] = a1 / cnt; snap[3 * n + 2] = a2 / cnt;
    }
    for (let n = 0; n < idx.length; n++) { const j = 3 * idx[n]; for (let c = 0; c < 3; c++) { const cur = S.paper0[j + c] - S.rgb[j + c]; S.rgb[j + c] = S.paper0[j + c] - (cur + (snap[3 * n + c] - cur) * amt) * 0.9; } }
    S.dirty = { x0: 0, y0: 0, x1: S.W - 1, y1: S.H - 1 };
  }

  // ================================================================ text (browser): letters set in a font, then laid down by a medium
  const HAND = '"Patrick Hand", "Gaegu", "Kalam", "LXGW WenKai", "Ma Shan Zheng", "Comic Sans MS", cursive';
  function canvas2d(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') { const c = new OffscreenCanvas(w, h); return c.getContext('2d', { willReadFrequently: true }); }
    if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); }
    throw new Error('S.text needs a browser canvas (render the drawing in a page)');
  }
  function measureText(S, str, o = {}) {
    const ctx = canvas2d(8, 8), px = (o.size ?? 5) * S.ppm;
    ctx.font = (o.weight || 400) + ' ' + px + 'px ' + (o.font || HAND);
    return (ctx.measureText(str).width + (o.spacing ?? 0) * S.ppm * Math.max(0, [...str].length - 1)) / S.ppm;
  }
  function writeText(S, str, x, y, o = {}) {
    const R = rng(S.seedN, 'text', S.calls++, str), idx = S.marks++;
    if (S.counting || idx < S.skip) return;
    if (S.reveal) { const rel = idx - S.reveal.base; if (rel > S.reveal.count) return; }
    const ppm = S.ppm, px = (o.size ?? 5) * ppm, font = (o.weight || 400) + ' ' + px + 'px ' + (o.font || HAND);
    const T = o.tool || new Tool(S, o.kind || 'ballpoint', { color: o.color });
    const med = T.med, pressure = o.pressure ?? med.p0, jit = o.jitter ?? 1;
    const chars = [...str], spacing = (o.spacing ?? 0) * ppm;
    const probe = canvas2d(8, 8); probe.font = font;
    const widths = chars.map((c) => probe.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
    const align = o.align || 'left', x0px = x * ppm - (align === 'center' ? total / 2 : align === 'right' ? total : 0), ybase = y * ppm;
    const pad = Math.ceil(px * 0.6), cw = Math.ceil(total + pad * 2), ch = Math.ceil(px * 1.9);
    const ctx = canvas2d(cw, ch);
    ctx.font = font; ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    let cx = pad;
    const by = Math.round(px * 1.3);
    for (let k = 0; k < chars.length; k++) {
      ctx.save();
      ctx.translate(cx + widths[k] / 2, by + R.gauss(0, 0.035 * px * jit));
      ctx.rotate(R.gauss(0, 2.2 * jit) * DEG);
      const sc = 1 + R.gauss(0, 0.03 * jit); ctx.scale(sc, sc);
      ctx.fillText(chars[k], -widths[k] / 2, 0);
      ctx.restore();
      cx += widths[k] + spacing;
    }
    const data = ctx.getImageData(0, 0, cw, ch).data, ox = Math.round(x0px - pad), oy = Math.round(ybase - by);
    const { W, H, tooth, cov } = S;
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    const reach = (med.dry ? 0.3 + 0.85 * pressure : 1), ink = med.comp === 1;
    for (let yy = 0; yy < ch; yy++) {
      const Y = oy + yy; if (Y < 0 || Y >= H) continue;
      for (let xx = 0; xx < cw; xx++) {
        const a = data[4 * (yy * cw + xx) + 3]; if (!a) continue;
        const X = ox + xx; if (X < 0 || X >= W) continue;
        const i = Y * W + X, h = tooth[i];
        let c = a / 255;
        if (med.dry) { let g = (h - (1 - reach)) / 0.3 + 0.5; g = g < 0 ? 0 : g > 1 ? 1 : g; c *= g; }
        else if (ink) c *= (0.7 + 0.5 * h) * (0.55 + 0.6 * pressure);
        else c *= 0.85 + 0.3 * h;
        if (c > cov[i]) cov[i] = c;
        if (X < bx0) bx0 = X; if (X > bx1) bx1 = X; if (Y < by0) by0 = Y; if (Y > by1) by1 = Y;
      }
    }
    const job = () => { if (bx1 >= 0) compose(S, med, bx0, by0, bx1, by1); };
    if (S.live) { const saved = []; for (let Y = by0; Y <= by1; Y++) for (let X = bx0; X <= bx1; X++) { const i = Y * W + X; if (cov[i] > 0) { saved.push(i, cov[i]); cov[i] = 0; } } S.queue.push(() => { for (let k = 0; k < saved.length; k += 2) cov[saved[k]] = saved[k + 1]; job(); }); }
    else job();
    return total / ppm;
  }

  // ================================================================ PNG (Node)
  function nodeRequire(name) { if (typeof require === 'function') return require(name); if (typeof process !== 'undefined' && process.getBuiltinModule) return process.getBuiltinModule(name); throw new Error('Node only'); }
  let CRC = null;
  function crc32(buf) { if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } } let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function pngEncode(rgb, W, H) {
    const zlib = nodeRequire('zlib'), stride = W * 3 + 1, raw = Buffer.alloc(stride * H);
    for (let y = 0; y < H; y++) {
      const o = y * stride; raw[o] = 1; // Sub filter
      let pr = 0, pg = 0, pb = 0;
      for (let x = 0; x < W; x++) {
        const i = 3 * (y * W + x), r = clamp(Math.round(rgb[i]), 0, 255), g = clamp(Math.round(rgb[i + 1]), 0, 255), b = clamp(Math.round(rgb[i + 2]), 0, 255), q = o + 1 + 3 * x;
        raw[q] = (r - pr) & 255; raw[q + 1] = (g - pg) & 255; raw[q + 2] = (b - pb) & 255; pr = r; pg = g; pb = b;
      }
    }
    const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
  }

  // ================================================================ scene kit (built only from the tools above)
  const kit = {
    // a region laid in with 2-3 colours, each pass at its own angle, later passes lighter: the base of every area
    lay(S, poly, colors, o = {}) {
      const kind = o.kind || 'crayon';
      colors.forEach((c, i) => {
        const T = S.tool(kind, { color: c, width: o.widths?.[i] ?? o.width ?? (o.side ? undefined : 4.5), side: o.side, hand: o.hand, boil: o.boil });
        T.fill(poly, { angle: (o.angle ?? 14) + (o.turn ?? 28) * i * (i % 2 ? 1 : -1), pressure: o.ps?.[i] ?? (i === 0 ? o.pressure ?? 0.72 : (o.pressure ?? 0.72) * 0.7), register: o.register ?? 0.3, coverage: o.cover?.[i] ?? 1, rows: o.rows ?? 4, pitch: o.pitch });
      });
    },
    // an opaque underlayer in a thing's lightest colour, so it can sit over a busy background
    coat(S, poly, color, o = {}) {
      const b = bbox(poly), w = o.width ?? clamp(Math.min(b.w, b.h) * 0.22, 1.5, 5), T = S.tool(o.kind || 'oilpastel', { color, width: w });
      if (!isRings(poly) && Math.min(b.w, b.h) > w * 2) poly = offset(poly, -w * 0.3);
      T.fill(poly, { angle: o.angle ?? 20, pressure: o.pressure ?? 1.0, register: 0.1, inset: -0.35, rows: o.rows ?? 1, pitch: o.pitch });
      T.fill(poly, { angle: (o.angle ?? 20) + 75, pressure: (o.pressure ?? 1.0) * 0.9, register: 0.1, inset: -0.35, rows: o.rows ?? 1, pitch: o.pitch });
    },
    // a sky or halo as concentric crayon arcs whose colour steps through the stops (never a digital gradient)
    glow(S, c, stops, o = {}) {
      const R = S.rng('glow', c[0], c[1], stops.length), a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, kind = o.kind || 'crayon', w = o.w ?? 6, tools = new Map();
      const tool = (color) => { if (!tools.has(color)) tools.set(color, S.tool(kind, { color, width: w, hand: o.hand ?? 1, boil: o.boil })); return tools.get(color); };
      const colorAt = (r) => { if (r <= stops[0].r) return stops[0]; for (let i = 1; i < stops.length; i++) if (r < stops[i].r) { const t = (r - stops[i - 1].r) / (stops[i].r - stops[i - 1].r); return R() < t ? stops[i] : stops[i - 1]; } return stops[stops.length - 1]; };
      let r = o.r0 ?? stops[0].r;
      const r1 = o.r1 ?? stops[stops.length - 1].r;
      while (r < r1) {
        const reach = (o.len ?? 40) * (0.8 + r / 150);
        let a = a0 - R() * 0.3;
        while (a < a1) {
          const span = (reach / r) * (0.55 + 0.9 * R()), b = Math.min(a1 + 0.08, a + span), rr = r + (R() - 0.5) * w * 0.5, st = colorAt(rr + (R() - 0.5) * (o.mix ?? 16) * 2);
          const pts = arc(c, rr, a, b, Math.max(5, Math.round(((b - a) * rr) / 4)), rr * (o.squash ?? 1));
          if (R() < 0.5) pts.reverse();
          tool(st.color).stroke(pts, { pressure: clamp((st.p ?? o.p ?? 0.8) + (R() - 0.5) * 0.16, 0.15, 1.1) });
          a = b - span * 0.14 * R();
        }
        r += w * (o.pitch ?? 0.6);
      }
    },
    // horizontal crayon bands, each row {y0, y1, color, p, w}: skies, water, fields
    bands(S, x0, x1, rows, o = {}) {
      const R = S.rng('bands', x0, rows.length);
      for (const row of rows) {
        const w = row.w ?? 6, n = row.n ?? Math.max(1, Math.round((row.y1 - row.y0) / (w * 0.62))), T = S.tool(o.kind || 'crayon', { color: row.color, width: w, boil: o.boil });
        for (let i = 0; i < n; i++) {
          const y = lerp(row.y0, row.y1, (i + 0.5) / n) + (R() - 0.5) * w * 0.25;
          let x = x0 - R() * 8;
          while (x < x1) {
            const len = (row.len ?? 60) * (0.6 + 0.8 * R()), e = Math.min(x1 + 6, x + len), sag = (R() - 0.5) * (row.sag ?? 2), tilt = (R() - 0.5) * (row.tilt ?? 1.4);
            const pts = [[x, y - tilt], [(x + e) / 2, y + sag], [e, y + tilt]];
            if (R() < 0.5) pts.reverse();
            T.stroke(pts, { pressure: clamp((row.p ?? 0.65) + (R() - 0.5) * 0.14, 0.12, 1.1) });
            x = e - len * 0.1 * R();
          }
        }
      }
    },
    // rays around a centre: crayon (default) or pen
    rays(T, c, r0, r1, n, o = {}) { const R = T.S.rng('rays', c[0], c[1], n); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (R() - 0.5) * 0.12 + (o.turn ?? 0), a0 = r0 * (1 + (R() - 0.5) * 0.08), a1 = r1 * (0.8 + 0.4 * R()) * (o.alternate && i % 2 ? 0.72 : 1); T.stroke([[c[0] + Math.cos(a) * a0, c[1] + Math.sin(a) * a0], [c[0] + Math.cos(a) * a1, c[1] + Math.sin(a) * a1]], { pressure: o.pressure }); } },
    // grass blades along a path
    grass(S, pts, o = {}) {
      const R = S.rng('grass', pts[0][0], pts[0][1]), path = geom.spline(pts, o.step ?? 1.4), colors = o.colors ?? ['leaf', 'fern'], tools = colors.map((c) => S.tool(o.kind || 'crayon', { color: c, width: o.w ?? 1.2, hand: 0.5, boil: o.boil }));
      const pen = o.pen ? S.tool('ballpoint', { color: o.pen }) : null;
      for (const p of path) {
        if (R() > (o.density ?? 0.8)) continue;
        const hgt = (o.h ?? 3) * (0.5 + R()), lean = (R() - 0.5) * hgt * 0.9 + (o.lean ?? 0) * hgt, base = [p[0] + (R() - 0.5), p[1] + (R() - 0.5) * 0.5], tip = [base[0] + lean, base[1] - hgt], mid = [base[0] + lean * 0.3, base[1] - hgt * 0.6];
        if (pen && R() < 0.16) pen.stroke([base, mid, tip], { pressure: 0.45, hand: 0.4 }); else R.pick(tools).stroke([base, mid, tip], { pressure: 0.5 + 0.4 * R(), profile: 'flick' });
      }
    },
    // a soft cloud: puffs coloured in, a shade underneath, an optional broken pen line
    cloud(S, c, size, o = {}) {
      const R = S.rng('cloud', c[0], c[1]), n = o.n ?? 4, T = S.tool(o.kind || 'crayon', { color: o.color ?? 'ivory', width: Math.max(2.5, size * 0.12), boil: o.boil }), puffs = [];
      for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, px = c[0] + (t - 0.5) * size * 2.2, pr = size * (0.42 + 0.3 * Math.sin(t * Math.PI) + 0.12 * R()); puffs.push([px, c[1] - pr * 0.35, pr]); }
      for (const [px, py, pr] of puffs) T.fill(blob([px, py], pr, pr * 0.72, R, { wob: 0.1 }), { angle: -8 + R() * 16, register: 0.25, pressure: o.p ?? 0.8 });
      if (o.shade) { const Sh = S.tool(o.kind || 'crayon', { color: o.shade, width: Math.max(2, size * 0.1) }); for (const [px, py, pr] of puffs) Sh.stroke(arc([px, py + pr * 0.25], pr * 0.8, 0.3, 2.6, 8, pr * 0.3), { pressure: 0.4 }); }
      if (o.line) { const L = S.tool('ballpoint', { color: o.line }), pts = []; for (const [px, py, pr] of puffs) for (const q of arc([px, py], pr * 0.95, Math.PI * 1.05, Math.PI * 1.95, 6, pr * 0.72)) pts.push(q); L.contour(pts, { pressure: 0.45, run: size * 0.8 }); }
    },
    // little stars: crosses, dots and four-point sparkles
    stars(T, area, n, o = {}) {
      const R = T.S.rng('stars', area.x0 ?? area[0], n), b = Array.isArray(area) ? bbox(area) : area;
      for (let i = 0; i < n; i++) {
        const x = b.x0 + R() * (b.x1 - b.x0), y = b.y0 + R() * (b.y1 - b.y0), s = (o.size ?? 1.6) * (0.5 + R());
        if (Array.isArray(area) && !inside([x, y], area)) continue;
        const k = R();
        if (k < 0.45) T.dot([x, y], { size: 0.8 + R() }); else if (k < 0.8) { T.line([x - s, y], [x + s, y], { hand: 0.4 }); T.line([x, y - s], [x, y + s], { hand: 0.4 }); }
        else { for (let j = 0; j < 4; j++) { const a = (j / 4) * TAU + 0.3; T.line([x, y], [x + Math.cos(a) * s * 1.4, y + Math.sin(a) * s * 1.4], { hand: 0.3, profile: 'flick' }); } }
      }
    },
  };

  // ================================================================ time: films on twos
  const ease = {
    linear: (t) => clamp(t), in: (t) => Math.pow(clamp(t), 3), out: (t) => 1 - Math.pow(1 - clamp(t), 3), inOut: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t)), outBack: (t, k = 1.7) => { t = clamp(t); return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); }, bump: (t) => Math.sin(Math.PI * clamp(t)),
  };
  const seg = (t, a, b, fn = ease.linear) => fn(clamp((t - a) / (b - a)));
  // a film: one sheet reused for every drawing; the clock steps on twos (12 drawings a second at 24 fps)
  function film(cfg = {}) {
    const fps = cfg.fps ?? 24, twos = cfg.twos ?? true, keys = cfg.boilKeys ?? 3;
    const S = sheet(cfg);
    const F = { S, fps, twos, boil: cfg.boil ?? 0.6, keys, duration: cfg.duration ?? 10 };
    F.step = (t) => (twos ? Math.floor((t * fps) / 2 + 1e-6) : Math.floor(t * fps + 1e-6));
    F.time = (t) => (twos ? (F.step(t) * 2) / fps : F.step(t) / fps);
    F.draw = (t, fn) => {
      const step = F.step(t), tq = F.time(t);
      S.reset(); S.boilKey = step % keys; S.boilAmp = F.boil;
      fn(S, { t: tq, step, boilKey: S.boilKey, raw: t, fps, duration: F.duration });
      return S;
    };
    return F;
  }

  return { version: '1.0.0', sheet, film, Tool, rng, noise, wander, geom, persp, kit, ease, seg, clamp, lerp, smooth, mixColor, hexToRgb, rgbToHex, PAPERS, MEDIA, BOX, NAMED, TAU, DEG };
});
