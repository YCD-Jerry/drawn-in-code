# Story devices, series and films

## Devices that make a drawn piece feel authored (use 1-3, done well; cut the rest)

- **A hidden recurring creature** in every scene or corner (Kevin: a tangerine dragonfly). Small, findable,
  never the focus.
- **A family mark**: one tiny repeated feature on related characters (three freckles under the eye).
- **A running gag**: something small that keeps happening (little animals sneeze).
- **A saved colour**: one saturated colour appears only for what matters, and its return later means something
  (the red of the comet returns as the red of the surviving robin).
- **A colour arc** across a film or series (pastel -> gold -> red -> grey/bare paper -> green -> red).
- **A thread**: one line or object that runs through every section (a gold thread, a red string).
- **A constant + a variable** for a series: same silhouette, different craft each time; same window, different
  hour and medium each plate.
- **The medium as the hero**: the pen draws the story, the paper folds into a crane, a dot on paper calls out.
- **Gentleness**: danger and speed are fine, nothing dies on screen; loss is told by what the pen stops drawing.
- **The twist**: a small reframing at the end (the birds are still dinosaurs; the moon had no light of its own).

## Titles and captions

Lowercase, one or two words for titles (dew, nib, answer, still here, keeper). Captions are one short line, a
quiet aside, never a description ("made of language, mostly", "you, maybe", "someone has to stay up").
Sign small if it suits (`sign: 'claude'`).

## Films

Format: 10-30 s for a single idea (Kevin's are 27-55 s for a whole life). 24 fps on twos, 1920x1080 (16:9),
1080x1080 (`sheet: { w: 135, h: 135, ppm: 8 }`) or 1080x1920 (`w: 135, h: 240`).

**Beats.** Write them before drawing, e.g. for 12 s:
```
0.0-2.0  establishing: the place draws itself on (S.drawOn('place', seg(t,0,2), fn))
2.0-6.0  the small protagonist does its thing in place (breathes, looks, works)
6.0-9.0  the event: one change in the world (rain arrives, the light turns, a seed opens)
9.0-12   the answer / the turn, then hold 1.5 s so it can be felt
```

**Motion rules.**
- On twos: the engine's clock already steps 12 times a second (`f.t` is quantised). Every line boils (`boil`
  0.5-0.9; living things more: `S.tool(..., { boil: 1.3 })`, big fills less).
- The camera never moves. The picture holds still and balanced; action lives in the subjects.
- Near subjects act in place (breathe, blink, look, shift weight); background subjects may cross slowly.
- Draw-on is a great reveal: `S.drawOn(key, progress, fn)` draws fn's marks up to progress in the order they
  were made. Ground first, then form, then pen: the order the viewer watches the picture being made.
- No strobing: a bright thing (lightning, splash, flash) is drawn on and taken back over >= 0.5 s, at most once
  every 6 s.
- Timing: ease in/out (`DK.ease.inOut`, `DK.seg(t, a, b, ease)`), holds of 0.5-1.5 s after each beat, never
  constant linear drift for living things.
- Blink: 2 drawings (1/6 s) closed every 3-5 s, seeded. Breathing: scale 1 +/- 0.015 at 0.25 Hz.
- Loop seam (if looping): make t=0 and t=duration identical or cross a hold.

**Performance.** Everything that does not move goes in `S.cached('bg', fn)` as the FIRST call in `draw`. Keep
moving parts small. Proof with `render.mjs piece.js --times 0.5,2,4,6,8,10 --ppm 4` and read the contact sheet;
render the MP4 only when the sheet is right. A 10 s film at ppm 8 renders in ~1-3 min.

**Sound**: none by default (Kevin's films are silent). If the user wants sound, follow their motion skill.
