---
name: drawn-in-code
description: Turn any prompt (a subject, a feeling, a memory, a story, a line of poetry) into artwork where every mark is drawn by JavaScript and looks hand-made with real dry media (wax crayon, oil pastel, blue ballpoint, pencil, colour pencil, charcoal, soft pastel, gel pen on paper), as a still or a short hand-drawn animated film, in the manner Kevin T. Ngo (@kevin_t_ngo) developed with Claude. Use whenever the user wants a drawing, illustration, storybook page, poster, card, crayon/pencil/ballpoint/hand-drawn look, "画一幅/画一张/手绘感/蜡笔/圆珠笔/彩铅", generative art made with code, or a short hand-drawn animation, and whenever they hand over a prompt and expect a picture without image models. No image files, no image AI, no SVG look.
---

# drawn-in-code

Every mark is made by code: a simulated hand pushes simulated crayon, ink and graphite into simulated paper tooth.
The output must look like a person drew it with real tools. Not digital. Not like an SVG. Not babyish.
The engine makes the texture; your job is the idea, shapes, colour, composition and restraint.

What a request becomes:

| prompt shape | default output |
|---|---|
| a subject ("a lighthouse"), a scene, a feeling, a memory, a poem | **still**: 16:9 sheet 240 x 135 mm, one HTML page that draws itself + PNG |
| "animate / 动起来 / 短片 / a life of / a journey" | **film**: 8-30 s, on twos, MP4 + HTML that plays; 16:9 (or 1:1 / 9:16 when asked) |
| "a series / 一组" | 3-6 stills that share one constant and vary one thing |

## Files

- `engine/drawkit.js` the media engine (UMD: `DrawKit` in a browser, `require` in Node). Adapted from Kevin T.
  Ngo's MIT statechart-art kit, see `engine/LICENSE-kit.txt`. Do not edit it per piece.
- `templates/still.js`, `templates/film.js` working examples of a piece. Copy one, never start from blank.
- `examples/afternoon.js` a finished piece (prompt 「想念外婆家的夏天」, 8 proof rounds) with its PNG: read it to
  see the level of detail a finished still needs (perspective helper, coat->colour->pen->hatch, finds).
- `scripts/render.mjs` Node renderer: still -> PNG, film -> MP4 or proof frames + contact sheet. No browser.
- `scripts/build.mjs` bundles a piece into ONE self-contained HTML that draws itself live (or plays the film).
- `references/brief.md` (read first, every time) · `media.md` (tools, papers, recipes) · `story.md` (story
  devices, films, motion) · `qa.md` (proof checklist) · `api.md` (full engine API) · `palettes.md` ·
  `source-notes.md` (what was learned from Kevin's work, with links).

## Workflow (do all of it; the proof loop is where the quality comes from)

1. **Brief.** Read `references/brief.md`. Turn the prompt into a filled brief at the top of the piece file:
   feeling, the invented subject (evoke, don't illustrate: if the prompt is a feeling or a memory, nothing from
   the story is drawn literally), 3-5 dry tools, paper, ONE light source, a limited palette with one saved
   colour for the focal thing, the composition in one sentence, 1-3 small things worth finding, a one-or-two-word
   lowercase title and a one-line lowercase caption. For films add the beats (`references/story.md`).
2. **Set up.** Work in the session folder: `work/<slug>.js` copied from `templates/still.js` or `film.js`.
   Engine path: `~/.claude/skills/drawn-in-code`. Scripts need only Node; MP4 needs ffmpeg.
3. **Block in** big areas only (ground, sky, the big masses, the subject as a coat). Render small and LOOK:
   `node ~/.claude/skills/drawn-in-code/scripts/render.mjs work/<slug>.js --ppm 3`, then open the PNG with the
   Read tool. Judge it as a thumbnail: reads in one second? one clear subject, a calm place for the eye, value
   structure (light vs dark masses) and colour right? Fix now, before detail.
4. **Build** in the order a person would draw it (this is also the order the page draws itself):
   ground colour in broad strokes -> second and third colour in other directions -> colour following form ->
   subjects (coat -> colour -> pen line -> hatched shadow) -> pen accents, small finds -> last highlights.
5. **Proof loop: at least 6 rounds for a still, more for a film.** Each round: render (full `ppm` 7-8 for the
   last rounds), open the PNG, crop the focal area at full size (`ffmpeg -i in.png -vf crop=W:H:X:Y crop.png`)
   and open it too, go through `references/qa.md`, write the 2-4 worst problems, fix them, repeat. Be hard on
   the picture. Typical fixes: muddy colour, wire-like pen, floating objects, flat fills, crayon outside an
   outline that should be clean, a busy area competing with the subject, nothing to find up close.
   Films: proof with `--times` at 6+ moments and look at the contact sheet before rendering the MP4.
6. **Deliver.**
   - still: `node .../scripts/build.mjs work/<slug>.js` -> `work/out/<slug>.html` (self-contained, ~100 KB, the
     picture draws itself in ~9 s, click to redraw) and `render.mjs` -> PNG. Publish the HTML as the deliverable
     (as an artifact page or wherever the user wants links), show the PNG in chat.
   - film: `render.mjs work/<slug>.js` -> MP4 (1920x1080 at ppm 8). Follow the user's own video delivery rules
     (e.g. a page with only the video and a save button, plus the MP4 sent in chat). The HTML from build.mjs
     is a bonus: the same film computed live.
   - Say in one line what it is, the tools used and the caption. Never claim it is a real hand drawing.

## Hard rules (from Kevin's practice)

- Every mark in code; no images, no fonts inside the picture, no canvas gradients, shadows, blur or filters.
  Glow and gradients are made of crayon strokes (`kit.glow`, `kit.bands`).
- Deterministic: only seeded randomness (`S.rng(...)`, the engine's own); never `Math.random` or the clock.
- Fill the sheet edge to edge (paper only sparkles through the grain) unless bare paper is a deliberate part
  of the idea (a quiet piece, negative space, a vignette).
- Layer crayon in different directions; never one flat pass. Distance paler and bluer; foreground darker and
  richer. One light source; cast shadows are hatched, on the side away from it.
- The strongest, most saturated colour is saved for the focal object.
- The pen draws the story: subjects, eyes, small detail, hatched shadow. On scenery the pen is sparse and
  broken (`contour`), never a wire outline around everything.
- Things obey physics: they stand on the ground, hang from something, cast a shadow, overlap correctly.
- Creatures: read by silhouette, one key feature, one expressive eye with a highlight; charming not babyish (no
  blush everywhere, no dot eyes on scenery), anatomy right in the large.
- No letters or words inside the drawing unless the idea needs a deliberate hand-lettered element.
- Captions and titles live outside the picture: lowercase, one short line, a quiet aside.
- Occam's razor: every element is done well or cut. One idea per picture.
- Films: on twos (12 drawings/s), lines boil, the camera never moves, near subjects act in place, nothing
  strobes (a bright thing appears and leaves over >= 0.5 s, at most once every 6 s), gentle: nothing dies on
  screen.

## Engine in one screen (full API in `references/api.md`)

```js
module.exports = { title, caption, sign, kind: 'still', sheet: { w: 240, h: 135, ppm: 7, paper: 'cream', seed: 'x' },
  draw(S) {
    const DK = DrawKit, { geom: G, kit, BOX } = DK, R = S.rng('layout');      // units are millimetres
    kit.glow(S, [150, 78], [{ r: 9, color: BOX.butter }, { r: 60, color: BOX.rose }, { r: 190, color: BOX.dusk }], { a0: Math.PI, a1: 2 * Math.PI });
    kit.bands(S, 0, 240, [{ y0: 80, y1: 135, color: BOX.teal, p: .75 }]);    // horizontal crayon bands
    kit.lay(S, poly, [BOX.umber, BOX.bark, BOX.clay], { angle: 30 });         // 3 crayon layers, turning
    kit.coat(S, poly, BOX.ivory);                                             // opaque underlayer
    const pen = S.tool('ballpoint', { color: 'blue' });
    pen.loop(poly); pen.contour(pts, { run: 14, gap: 4 }); pen.hatch(shadowPoly, { angle: 70, pitch: 1.1 });
    S.tool('crayon', { color: BOX.scarlet, width: 3 }).fill(poly, { angle: 10 });
  } };
```

Tools: `graphite` (grade 2H-6B), `pencil` (colour), `colerase`, `pastelpencil`, `ballpoint`, `fineliner`,
`gel` (white ink on dark), `marker`, `crayon`, `oilpastel`, `pastel`, `charcoal`. Papers: cream, cartridge,
sketch, ivory, hotpress, newsprint, kraft, toned-warm, grey, pink, sage, sky-blue, butter, night, navy, ember,
black, teal, forest, graph, lined, vellum, animation, or any `'#hex'`.

Speed: a full 1680x945 still takes 2-5 s in Node. In films wrap everything static in `S.cached('key', fn)`
FIRST in the frame (then a frame costs ~0.1-0.5 s). Use `S.drawOn(key, progress, fn)` to draw a thing on
stroke by stroke over time.
