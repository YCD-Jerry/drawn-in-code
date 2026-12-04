# Proof checklist (run on EVERY proof; at least 6 rounds; be hard on the picture)

Open the full PNG, then a full-size crop of the focal area. Write down the 2-4 worst problems, fix those,
render again. Stop only when a round finds nothing that matters.

## At thumbnail size (the first second)
- [ ] Reads in one second, small: one clear subject, a calm place for the eye.
- [ ] Value structure: big light and dark masses are clear; the subject has the strongest contrast.
- [ ] The saved colour appears only on the focal thing; nothing else competes in saturation.
- [ ] One light source; every shadow and highlight agrees with it.
- [ ] Composition: nothing important on the exact centre line or touching the edge by accident; horizon not
      at the middle unless meant; the eye is led to the subject.
- [ ] The feeling in the brief comes through without the caption.

## At full size (the close look)
- [ ] Looks drawn with real tools: layered strokes in different directions, paper tooth showing, no flat
      digital fills, no perfect geometry, no uniform line weight everywhere.
- [ ] No wire: scenery contours are broken; only subjects get a full pen line.
- [ ] Nothing floats: objects sit on the ground with contact shadow, hang from something, overlap correctly.
- [ ] Clean where it should be: coats and subject colour stay inside their outline (a little registration
      overshoot is charm, a blob outside is a bug).
- [ ] Nothing muddy: no more than 3 layers of crayon where colours fight; dark colours under light ones only
      when meant. On dark paper, pale media only.
- [ ] Edges of the sheet are covered (or deliberately bare); no stray strokes past the edges creating an
      unintended frame.
- [ ] Fine drawing where the viewer looks closest (eyes, hands, the focal object); broad where they don't.
- [ ] Small things worth finding exist and are findable.
- [ ] Creatures: right silhouette, one key feature, one eye with a highlight, not babyish.
- [ ] No accidental letters, no text inside the drawing unless intended.

## Films (contact sheet of 6+ moments, then the MP4)
- [ ] Every frame of the sheet is a good picture on its own.
- [ ] Something is alive in every part at every moment (boil, breathing, small motion), nothing jitters badly.
- [ ] The camera never moves; no strobing; holds after each beat.
- [ ] Timing feels gentle; the story reads with the sound off; the ending lands and holds.
- [ ] Watch the MP4 at least once start to finish (grab frames with ffmpeg if you cannot play it).

## Common faults and fixes
| fault | fix |
|---|---|
| looks like an SVG / clip art | more layers in turning directions, lower pressure first layer, broken contours, `hand` up, no `exact` |
| crayon looks like marker | lower pressure (0.5-0.7), narrower width, add a second colour across |
| muddy colour | fewer layers, lighter colour last, keep complementary colours apart |
| busy everywhere | calm one large area (one colour, low pressure), remove finds near the subject |
| subject does not pop | coat it, raise its pressure, give it the saved colour, darken around it |
| flat, no depth | distance paler and bluer, overlap, a darker foreground band, cast shadows |
| coat blobs past the outline | coat the poly slightly inset (`DrawKit.geom.offset(poly, -0.6)`), smaller `width` |
| pen everywhere | delete pen from scenery, keep it on subjects and shadows |
