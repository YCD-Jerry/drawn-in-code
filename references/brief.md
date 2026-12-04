# The brief: from any prompt to a picture worth drawing

Kevin's one public prompt works because it never names a subject. It gives materials, a bar ("very human-drawn,
not digital, not like an SVG"), a format, and FEELINGS, and forbids drawing the story literally. The model must
invent the picture, which is where the surprise comes from. Do the same with whatever the user gives you.

## 1. Read the prompt for its shape

| the user gives | you do |
|---|---|
| a feeling / memory / story ("the day I got my first console") | keep the feeling, drop the facts. Find an image that carries the same feeling without people or story objects (a window lit late, a kite string pulled taut, a bowl with one last dumpling). |
| a subject ("a fox") | keep the subject, add the feeling it should give (the fox at the first snow, curious and warm). Choose the moment, not the thing. |
| a place / scene | choose the hour, the weather and the ONE thing in it that is alive. |
| a poem / line / title | draw what the line makes you feel, then hide one literal detail from it as a find. |
| a life / journey / process (for films) | a whole life in N seconds: one constant thing, a small protagonist, a big world, a gentle turn at the end. |
| an abstract idea ("hope", "AI") | one object that stands for it (Kevin: a small moon keeping a lit window company; a pen drawing a star of its own). |

If the prompt says nothing about medium, choose it from the feeling (table in `media.md`). If the user names a
medium, era or palette, obey it exactly.

## 2. Write the brief (in the piece file's header comment)

```
feeling   : the emotion in 5-12 words (what the viewer should feel, not what they see)
subject   : what is drawn, the moment, and why it carries the feeling
materials : 3-5 dry tools and what each one does in this picture (ground / form / line / accent)
paper     : which paper and why (cream for warm daylight, navy or ember for night, kraft for the handmade...)
light     : ONE source, where it is, its colour; which side the hatched shadows go
palette   : 5-9 colours from palettes.md; the SAVED colour used only on the focal thing
composition: one sentence (where the subject sits, where the calm area is, horizon height, what leads the eye)
finds     : 1-3 small things rewarded on a close look (a hidden creature, a detail that answers the title)
title     : one or two lowercase words          caption: one quiet lowercase line (an aside, not a description)
```

Films add `beats` (see `story.md`): what happens at each second, on a 10-30 s line, plus what moves and what
holds still.

## 3. Quality of the idea (check before drawing)

- Could someone guess the feeling with the caption hidden? If not, change the subject, not the rendering.
- Is there ONE subject, and one calm place for the eye? Cut everything that does not serve the feeling.
- Is there a small surprise (scale, viewpoint, a gentle twist, a find)? Kevin's twists: the birds outside are
  dinosaurs; the moon has no light of its own; the drawing tool is the hero.
- Is it charming without being babyish? No cute faces on everything; one expressive eye is enough.
- Kevin's bar, said plainly: put your heart into it, use every pixel, make it something people stop for.

## 4. Two worked examples

**Prompt: 「想念外婆家的夏天」**
```
feeling   : long safe afternoons, slightly sad because they are gone
subject   : a bamboo mat and a half-eaten watermelon slice on a tiled floor; a fan's shadow; nobody there
materials : wax crayon (floor, melon), oil pastel (melon flesh coat), blue ballpoint (tile lines, seeds, fan
            shadow hatching), white gel (sweat drops on the melon)
paper     : ivory           light: afternoon sun through a window, top left, yellow; shadows to lower right
palette   : butter, sand, clay, umber, sage, leaf, rose, SAVED: scarlet (melon flesh only)
composition: low view across the floor, melon at the right third, a big warm patch of window light as calm area
finds     : a gecko on the wall in the corner; one seed spat into the light patch
title     : 午后  (or "afternoon")   caption: "someone was just here"
```

**Prompt: "a fox"**
```
feeling   : quiet wonder at the first snow
subject   : a young fox sitting, looking up at the first flakes landing on its nose, at dusk
materials : soft pastel (snow, sky), wax crayon (fox, pines), charcoal (pine shapes), white gel (flakes)
paper     : navy             light: last light from the right, cold; the fox lit on its right side
palette   : navy, dusk, mist, ivory, pine, SAVED: tangerine (the fox)
composition: fox small at lower left third, huge quiet sky, flakes lead the eye down to its nose
finds     : one flake on its nose drawn larger; its tail-tip print in the snow behind it
title     : first     caption: "it has never seen this before"
```
