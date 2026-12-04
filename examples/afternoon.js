// ── piece: afternoon (prompt: 「想念外婆家的夏天」) ─────────────────────────────────────────────────────
// feeling   : long safe afternoons, a little sad because they are gone
// subject   : a low view across a tiled floor: a bamboo mat, a plate with a half-eaten watermelon slice and
//             one eaten rind, a long patch of window light. Nobody is there.
// materials : wax crayon (wall, floor, mat), oil pastel (coats, light, melon flesh), blue ballpoint (subject
//             lines, seeds, hatched shadows, a few joints), white gel (one wet glint)
// paper     : ivory           light: afternoon sun from a window out of frame, top left, warm yellow
// palette   : butter, lemon, sand, clay, ochre, sage, mint, fern, umber   SAVED: scarlet (melon flesh)
// composition: low camera; plate big at the right third; the window light on the left is the calm area
// finds     : a gecko on the green dado; one seed spat into the light
// title     : afternoon    caption: someone was just here
module.exports = {
  title: 'afternoon',
  caption: 'someone was just here',
  sign: 'claude',
  kind: 'still',
  sheet: { w: 240, h: 135, ppm: 7, paper: 'ivory', seed: 'afternoon' },
  drawSeconds: 10,
  draw(S) {
    const DK = DrawKit, { geom: G, kit, BOX } = DK, R = S.rng('layout');
    // low camera: floor point (X, Z) -> sheet. Wall base at Z = 100 (y = 42), horizon y = 34.
    const HY = 34, VX = 150, FH = 800, F = 120, WALL_Y = 42;
    const P = (X, Z) => [VX + (F * X) / Z, HY + FH / Z];
    const quad = (x0, z0, x1, z1, n = 8) => { const o = []; for (let i = 0; i <= n; i++) o.push(P(x0 + ((x1 - x0) * i) / n, z0)); for (let i = 1; i <= n; i++) o.push(P(x1, z0 + ((z1 - z0) * i) / n)); for (let i = 1; i <= n; i++) o.push(P(x1 - ((x1 - x0) * i) / n, z1)); for (let i = 1; i < n; i++) o.push(P(x0, z1 - ((z1 - z0) * i) / n)); return o; };
    const pen = S.tool('ballpoint', { color: 'blue' }), ink = S.tool('ballpoint', { color: '#1d1a2e' });

    // 1 floor: terracotta tiles, deeper toward us; a few broken joints only
    kit.lay(S, G.rect(-3, WALL_Y - .3, 246, 140 - WALL_Y), [BOX.clay, BOX.sand, BOX.peach], { angle: 3, width: 6, ps: [.68, .55, .3], register: 0 });
    kit.bands(S, -3, 243, [{ y0: 112, y1: 124, color: BOX.umber, p: .3, w: 6 }, { y0: 124, y1: 138, color: BOX.bark, p: .42, w: 7 }]);
    for (let X = -150; X <= 150; X += 26) pen.contour([P(X, 100), P(X, 9)], { run: 18, gap: 9, pressure: .28 });
    for (const Z of [100, 60, 38, 26]) { const y = HY + FH / Z; pen.contour([[-2, y], [242, y]], { run: 26, gap: 12, pressure: .26 }); }

    // 2 wall (over the floor edge): warm plaster above, the old green dado below; the paint edge is a crayon line, not a pen wire
    kit.lay(S, G.rect(-3, -3, 246, 17), [BOX.butter, BOX.ivory, BOX.sand], { angle: 6, width: 5.5, ps: [.55, .5, .22] });
    kit.lay(S, G.rect(-3, 12.5, 246, WALL_Y - 12), [BOX.sage, BOX.mint, BOX.moss], { angle: -5, width: 5, ps: [.72, .5, .2] });
    S.tool('crayon', { color: BOX.fern, width: 1.5 }).stroke([[-2, 13], [90, 12.6], [170, 13.3], [242, 12.8]], { pressure: .55 });
    S.tool('crayon', { color: BOX.fern, width: 2.4 }).stroke([[-2, WALL_Y - 1], [242, WALL_Y - 1.2]], { pressure: .7 });

    // 3 the mat, turned on the floor: straw coat, slats along its length, a dark cloth binding
    const mc = [1, 18.5], ma = 0.32, hw = 11, hd = 8.5;
    const MP = (u, v) => P(mc[0] + u * Math.cos(ma) - v * Math.sin(ma), mc[1] + u * Math.sin(ma) + v * Math.cos(ma));
    const edge = (u0, v0, u1, v1, n = 10) => Array.from({ length: n + 1 }, (_, i) => MP(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n));
    const mat = [...edge(-hw, -hd, hw, -hd), ...edge(hw, -hd, hw, hd).slice(1), ...edge(hw, hd, -hw, hd).slice(1), ...edge(-hw, hd, -hw, -hd).slice(1, -1)];
    kit.coat(S, mat, BOX.lemon, { width: 3, pressure: .7 });
    kit.lay(S, mat, [BOX.sand, BOX.ochre], { angle: 0, width: 3, ps: [.42, .2], register: 0 });
    const slat = S.tool('crayon', { color: BOX.ochre, width: 1 });
    for (let v = -hd + .9, i = 0; v < hd - .5; v += 1.25, i++) { const ln = edge(-hw + 1, v, hw - 1, v, 6); slat.stroke(ln, { pressure: .4 + .2 * R() }); if (i % 4 === 1) pen.contour(ln, { run: 10, gap: 5, pressure: .26 }); }
    const bind = S.tool('crayon', { color: BOX.bark, width: 1.8 });
    for (const e of [edge(-hw, -hd, hw, -hd), edge(hw, -hd, hw, hd, 3), edge(hw, hd, -hw, hd), edge(-hw, hd, -hw, -hd, 3)]) bind.stroke(e, { pressure: .7 });
    pen.loop(mat, { pressure: .5 });
    // contact shadow along the mat's front edge (away from the light)
    pen.hatch([...edge(-hw, hd, hw, hd, 6), ...edge(hw, hd + 1.2, -hw, hd + 1.2, 6)], { angle: 70, pitch: .7, pressure: .3 });

    // 4 window light, over floor and mat alike: four panes, the mullions are the gaps
    const Lq = [[28, 46], [62, 46], [128, 126], [90, 126]];
    const L0 = (u, v) => { const [a, b, c, d] = Lq, t = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], bt = [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u]; return [t[0] + (bt[0] - t[0]) * v, t[1] + (bt[1] - t[1]) * v]; };
    const pane = (u0, u1, v0, v1) => [L0(u0, v0), L0(u1, v0), L0(u1, v1), L0(u0, v1)];
    const lightA = S.tool('pastel', { color: BOX.butter, width: 4.4 }), lightB = S.tool('pastel', { color: BOX.lemon, width: 3 }), lightC = S.tool('pastel', { color: BOX.white, width: 2.6 });
    const panes = [];
    for (const [u0, u1] of [[0, .45], [.55, 1]]) for (const [v0, v1] of [[0, .46], [.54, 1]]) panes.push(pane(u0, u1, v0, v1));
    for (const pp of panes) { lightA.fill(pp, { angle: -38, pressure: .72, register: .05 }); lightB.fill(G.offset(pp, -1), { angle: 52, pressure: .5, register: .05 }); lightC.fill(G.offset(pp, -3.6), { angle: 10, pressure: .2, register: 0, coverage: .55 }); }

    // 5 the plate on the mat, its shadow to the lower right (away from the window)
    const PC = [168, 88], prx = 38, pry = 14;
    pen.hatch(G.ellipse([PC[0] + 9, PC[1] + 5.5], prx * .98, pry * .95), { angle: 18, pitch: 1.0, pressure: .42 });
    kit.coat(S, G.ellipse(PC, prx, pry), BOX.white, { width: 1.8 });
    S.tool('crayon', { color: BOX.mist, width: 2.2 }).fill(G.ellipse([PC[0] + 2, PC[1] + 1.5], prx * .7, pry * .6), { angle: 4, pressure: .5 });
    S.tool('crayon', { color: BOX.cornflower, width: 1.4 }).ellipse(PC, prx * .87, pry * .8, 0, { pressure: .6 });
    pen.ellipse(PC, prx, pry, 0, { pressure: .62 });

    // 6 an eaten rind lying on the plate (left)
    const rc = [PC[0] - 15, PC[1] + 2];
    const rindOut = G.arc(rc, 17, Math.PI * 0.06, Math.PI * 0.94, 18, 5.6), rindIn = G.arc([rc[0], rc[1] - 1.3], 14.4, Math.PI * 0.94, Math.PI * 0.06, 18, 3.6);
    const rind = [...rindOut, ...rindIn];
    kit.coat(S, rind, BOX.mint, { width: 1.6 });
    S.tool('crayon', { color: BOX.fern, width: 2 }).stroke(G.arc(rc, 16.4, Math.PI * 0.1, Math.PI * 0.9, 16, 5.1), { pressure: .85 });
    S.tool('crayon', { color: BOX.blush, width: 1.4 }).stroke(G.arc([rc[0], rc[1] - 1.5], 14.6, Math.PI * 0.16, Math.PI * 0.84, 14, 3.6), { pressure: .6 });
    pen.stroke(rindOut, { pressure: .55 }); pen.contour(rindIn, { run: 8, gap: 2.5, pressure: .4 });

    // 7 the half-eaten slice standing on its rind (right): rind, pale band, flesh, bitten top
    const sc = [PC[0] + 12, PC[1] + 1], arcC = [sc[0], sc[1] - 22];
    const bitePts = [[sc[0] + 19, sc[1] - 8], [sc[0] + 14, sc[1] - 13], [sc[0] + 9, sc[1] - 14], [sc[0] + 5, sc[1] - 20], [sc[0] - 1, sc[1] - 21], [sc[0] - 5, sc[1] - 28], [sc[0] - 10, sc[1] - 27], [sc[0] - 15, sc[1] - 17], [sc[0] - 19, sc[1] - 8]];
    const top = []; for (let i = 0; i < bitePts.length - 1; i++) { const a = bitePts[i], b = bitePts[i + 1], up = i === 5 || i === 6; top.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (up ? -.6 : 2.2)]); } top.push(bitePts[bitePts.length - 1]);
    const shape = [...G.arc(arcC, 20, Math.PI * 0.75, Math.PI * 0.25, 18, 22), ...top];
    const flesh = [...G.arc(arcC, 17.6, Math.PI * 0.73, Math.PI * 0.27, 18, 19.4), ...top.map(([x, y]) => [x + (x - sc[0]) * -0.04, y + 1])];
    pen.hatch([[sc[0] - 6, sc[1] + 1.8], [sc[0] + 20, sc[1] - 3], [sc[0] + 32, sc[1] + 2], [sc[0] + 6, sc[1] + 5.5]], { angle: 28, pitch: .8, pressure: .48 });
    kit.coat(S, shape, BOX.white, { width: 2 });
    const band = [...G.arc(arcC, 20.2, Math.PI * 0.75, Math.PI * 0.25, 18, 22.2), ...G.arc(arcC, 18.4, Math.PI * 0.26, Math.PI * 0.74, 18, 20.2)];
    S.tool('crayon', { color: BOX.fern, width: 1.6 }).fill(band, { angle: 0, pressure: .9, register: 0, rows: 1 });
    S.tool('crayon', { color: BOX.pine, width: 1.1 }).stroke(G.arc(arcC, 20.4, Math.PI * 0.7, Math.PI * 0.3, 14, 22.4), { pressure: .6 });
    S.tool('oilpastel', { color: BOX.ivory, width: 1.3 }).stroke(G.arc(arcC, 18.2, Math.PI * 0.72, Math.PI * 0.28, 14, 20), { pressure: .9 });
    kit.coat(S, flesh, BOX.blush, { width: 1.4 });
    S.tool('oilpastel', { color: BOX.scarlet, width: 3 }).fill(flesh, { angle: 72, pressure: .85, register: 0, inset: -.1 });
    S.tool('crayon', { color: BOX.vermilion, width: 2.2 }).fill([[sc[0] + 3, sc[1] - 6], [sc[0] + 15, sc[1] - 7], [sc[0] + 10, sc[1] - 13], [sc[0] + 4, sc[1] - 16]], { angle: 20, pressure: .55 });
    S.tool('crayon', { color: BOX.rose, width: 2 }).stroke([[sc[0] - 10, sc[1] - 24], [sc[0] - 14, sc[1] - 14]], { pressure: .55 });
    pen.stroke([...shape, shape[0], shape[1]], { pressure: .64, smooth: .2 });
    pen.contour(G.arc(arcC, 17.8, Math.PI * 0.73, Math.PI * 0.27, 14, 19.6), { run: 7, gap: 2, pressure: .36 });
    const seed = (x, y, k = 1) => ink.stroke([[x, y - 1.3 * k], [x + .6 * k, y], [x, y + .7 * k], [x - .6 * k, y], [x, y - 1.3 * k]], { pressure: 1, wmul: 1.8 });
    for (const [dx, dy] of [[-8, -16], [-3, -14], [2, -11], [-11, -10], [7, -9], [-5, -8], [12, -7.5]]) seed(sc[0] + dx, sc[1] + dy);
    S.tool('gel', { color: '#ffffff', nib: 0.6 }).stroke([[sc[0] - 7.5, sc[1] - 22.5], [sc[0] - 5.6, sc[1] - 23.6]], { pressure: .85 });

    // 8 finds: one seed spat into the light; a gecko on the dado
    const sx = L0(.3, .62); seed(sx[0], sx[1], 1.1);
    pen.hatch([[sx[0] + .3, sx[1] + .8], [sx[0] + 2.4, sx[1] + 1.2], [sx[0] + 1.6, sx[1] + 1.9]], { angle: 20, pitch: .4, pressure: .3 });
    const gx = 206, gy = 27, gk = S.tool('crayon', { color: BOX.ochre, width: 2 });
    const spine = [[gx - 9, gy + 1.5], [gx - 4, gy + .2], [gx + 1, gy - .6], [gx + 5.5, gy - 1.5]];
    gk.stroke(spine, { pressure: .95, wmul: 1.3 });
    gk.stroke([[gx - 9, gy + 1.5], [gx - 13, gy + 4.5], [gx - 17, gy + 3.5], [gx - 19, gy]], { pressure: .8, profile: 'taper' });
    pen.stroke([[gx - 9, gy + .4], [gx - 4, gy - .9], [gx + 1, gy - 1.8], [gx + 5.2, gy - 2.8], [gx + 8, gy - 1.9], [gx + 5.6, gy - .2], [gx + 1, gy + .8], [gx - 4, gy + 1.5], [gx - 9, gy + 2.6], [gx - 13, gy + 5.4], [gx - 17.5, gy + 4.3], [gx - 19.4, gy - .4]], { pressure: .5 });
    const leg = (x, y, dx, dy) => { pen.stroke([[x, y], [x + dx * .6, y + dy], [x + dx, y + dy * 1.1]], { pressure: .48 }); for (const s of [-1, 0, 1]) pen.line([x + dx, y + dy * 1.1], [x + dx + dx * .25 + s * .5, y + dy * 1.1 + Math.sign(dy) * .7 + s * .3], { pressure: .4 }); };
    leg(gx + 2.5, gy - 1.6, 2.2, -2.6); leg(gx + 2.5, gy + .6, 2, 2.6); leg(gx - 6, gy + .2, -2.2, -2.6); leg(gx - 6, gy + 2, -2.4, 2.4);
    ink.dot([gx + 5.8, gy - 2], { size: .7 });
  },
};
