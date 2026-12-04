// ── piece: keeper ─────────────────────────────────────────────────────────────────────────────────────────
// BRIEF (fill this in before drawing; see references/brief.md)
//   feeling   : someone stays up so others get home safely; warm, a little lonely, proud
//   subject   : a lighthouse on a rock at sundown, its beam already on although the sky is still bright
//   materials : wax crayon (big areas), oil pastel (opaque coats, sun), soft pastel (beam), blue ballpoint (pen)
//   paper     : cream          light: low sun, centre right          saved colour: scarlet (only the stripes)
//   finds     : five gulls; one is going the other way
// Every mark is made by code. No images, no gradients, no blur, no Math.random.
module.exports = {
  title: 'keeper',
  caption: 'someone has to stay up',
  sign: 'claude',
  kind: 'still',
  sheet: { w: 240, h: 135, ppm: 7, paper: 'cream', seed: 'keeper' },   // millimetres; 16:9; ppm = pixels per mm
  drawSeconds: 9,
  draw(S) {
    const DK = DrawKit, { geom: G, kit, BOX } = DK, R = S.rng('layout');
    const SUN = [150, 78];

    // 1 ground: the sky as concentric crayon arcs around the light source, the sea as bands
    kit.glow(S, SUN, [{ r: 9, color: BOX.butter, p: .95 }, { r: 20, color: BOX.peach, p: .85 }, { r: 40, color: BOX.rose, p: .7 },
      { r: 62, color: BOX.blush, p: .6 }, { r: 90, color: BOX.mist, p: .75 }, { r: 140, color: BOX.sky, p: .8 }, { r: 190, color: BOX.dusk, p: .8 }],
      { a0: Math.PI, a1: 2 * Math.PI, r0: 9, r1: 185, w: 6 });
    S.tool('oilpastel', { color: BOX.marigold, width: 4 }).scumble(G.circle(SUN, 8.5), { pressure: .9 });
    kit.bands(S, 0, 240, [{ y0: 80, y1: 92, color: BOX.lagoon, p: .7, w: 5 }, { y0: 92, y1: 112, color: BOX.teal, p: .75, w: 6 }, { y0: 112, y1: 136, color: BOX.navy, p: .7, w: 7 }]);
    const glint = S.tool('crayon', { color: BOX.butter, width: 2.2 });
    for (let i = 0; i < 14; i++) { const y = 82 + i * 2.6, hw = 3 + i * 1.4 * (0.7 + 0.5 * R()); glint.stroke([[SUN[0] - hw, y], [SUN[0] + hw * 0.8, y + 0.4]], { pressure: .8 - i * .03 }); }

    // 2 the rock: three crayon layers in turning directions, sparse broken pen
    const rock = [[0, 136], [0, 92], [18, 86], [40, 84], [62, 90], [80, 100], [92, 112], [98, 136]];
    kit.lay(S, rock, [BOX.umber, BOX.bark, BOX.clay], { angle: 30, width: 5 });
    const pen = S.tool('ballpoint', { color: 'blue' });
    pen.contour(rock.slice(1, 7), { run: 14, gap: 4 });

    // 3 the subject: coat -> colour -> pen -> hatched shadow on the side away from the sun
    const tower = [[30, 86], [33, 40], [45, 40], [48, 86]];
    kit.coat(S, tower, BOX.ivory, { width: 4 });
    const red = S.tool('crayon', { color: BOX.scarlet, width: 3.2 });
    for (const y of [48, 62, 76]) red.fill([[32.3, y], [45.7, y], [46.3, y + 6], [31.7, y + 6]], { angle: 10, register: .3 });
    pen.loop(tower, { pressure: .6 });
    pen.hatch([[41, 41], [45, 41], [48, 85], [42, 85]], { angle: 70, pitch: 1.1, pressure: .5 });
    const cap = [[29, 40], [39, 30], [49, 40]];
    S.tool('crayon', { color: BOX.bark, width: 3 }).fill(cap, { angle: -10 });
    pen.loop(cap, { pressure: .65 });
    S.tool('oilpastel', { color: BOX.butter, width: 3 }).scumble(G.rect(35, 33, 8, 6), { pressure: 1 });

    // 4 accents: the beam (soft pastel, light pressure) and the gulls (pen), one flying the other way
    const beam = S.tool('pastel', { color: BOX.lemon, width: 5 });
    beam.stroke([[44, 35], [120, 24]], { pressure: .35 }); beam.stroke([[44, 37], [118, 44]], { pressure: .3 });
    for (let i = 0; i < 5; i++) {
      const x = 90 + i * 14 + R() * 6, y = 30 + R() * 14, s = 2 + R(), d = i === 3 ? -1 : 1;
      pen.stroke([[x - s * d, y - s * .5], [x - s * .3 * d, y], [x, y - s * .2], [x + s * .3 * d, y], [x + s * d, y - s * .55]], { pressure: .6 });
    }
  },
};
