// ── film: puddle ──────────────────────────────────────────────────────────────────────────────────────────
// BRIEF (see references/brief.md and references/motion.md)
//   feeling   : a small brave thing; the rain is not against you, it just is
//   story     : a paper boat sits in a puddle; rain rings arrive; the boat rocks, turns a little, and holds
//   materials : wax crayon (ground, puddle), oil pastel (boat coat), blue ballpoint (pen), white gel (rain)
//   motion    : on twos (12 drawings a second), every line boils; the camera never moves
//   beats     : 0-2 s still water · 2-6 s rain rings, boat rocks · 6-8 s a ring reaches the boat, it turns · 8-10 s calm
module.exports = {
  title: 'puddle',
  caption: 'it holds',
  kind: 'film',
  sheet: { w: 240, h: 135, ppm: 8, paper: 'cream', seed: 'puddle' },   // 1920 x 1080
  duration: 10, fps: 24, boil: 0.7,
  draw(S, f) {
    const DK = DrawKit, { geom: G, kit, BOX, ease, seg } = DK, t = f.t;

    // 1 everything that does not move, drawn once per boil key and restored (fast)
    S.cached('ground', () => {
      kit.lay(S, G.rect(-4, -4, 248, 143), [BOX.sand, BOX.clay, BOX.moss], { angle: 12, width: 6, ps: [.75, .45, .3] });
      const pond = G.ellipse([120, 80], 92, 36);
      kit.lay(S, pond, [BOX.slate, BOX.lagoon, BOX.mist], { angle: -8, width: 5, ps: [.8, .55, .35] });
      S.tool('ballpoint', { color: 'blue' }).contour(pond, { run: 22, gap: 6, closed: true });
    });

    // 2 rain rings: each born at a seeded time and place, drawn on and taken back (never a flash)
    const R = S.rng('rings'), ring = S.tool('gel', { color: '#ffffff', nib: 0.5 });
    for (let i = 0; i < 26; i++) {
      const born = 2 + R() * 6, x = 120 + (R() - 0.5) * 150, y = 80 + (R() - 0.5) * 54, age = t - born;
      if (age < 0 || age > 1.6 || ((x - 120) / 88) ** 2 + ((y - 80) / 32) ** 2 > 1) continue;
      const r = 1 + age * 7, a = 1 - seg(age, 0.6, 1.6);
      ring.ellipse([x, y], r, r * 0.38, 0, { pressure: 0.35 + 0.4 * a });
    }

    // 3 the boat: acts in place (rocks, then turns when the big ring arrives); coat -> colour -> pen -> hatch
    const rock = Math.sin(t * 2.4) * (2 + 4 * seg(t, 2, 6)) * (1 - 0.7 * seg(t, 8, 10)), turn = 8 * ease.inOut(seg(t, 6, 8));
    const c = [118 + turn * 0.4, 74], a = (rock + turn) * DK.DEG;
    const rot = (p) => [c[0] + (p[0] * Math.cos(a) - p[1] * Math.sin(a)), c[1] + (p[0] * Math.sin(a) + p[1] * Math.cos(a))];
    const hull = [[-16, 0], [16, 0], [11, 7], [-11, 7]].map(rot), sail = [[-2, 0], [-2, -17], [11, 0]].map(rot);
    kit.coat(S, hull, BOX.ivory, { width: 2.5 });
    kit.coat(S, sail, BOX.ivory, { width: 2.5 });
    S.tool('crayon', { color: BOX.tangerine, width: 2.4 }).fill(sail, { angle: 70, pressure: .55 });
    const pen = S.tool('ballpoint', { color: 'blue', boil: 1.3 });
    pen.loop(hull, { pressure: .62 }); pen.loop(sail, { pressure: .62 });
    pen.hatch([rot([4, 1.5]), rot([14, 1.5]), rot([10, 6.2]), rot([4, 6.2])], { angle: 60, pitch: 0.9, pressure: .45 });
    // its reflection: a few broken crayon pulls under it
    const refl = S.tool('crayon', { color: BOX.tangerine, width: 1.6 });
    for (let k = 0; k < 3; k++) refl.stroke([rot([-6 + k * 3, 11 + k * 2]), rot([4 + k * 2, 11.4 + k * 2])], { pressure: .3 });
  },
};
