# Source notes: what Kevin T. Ngo's work teaches

Research done 2026-12-02 from his X account, his site and his public GitHub. Everything below is a
paraphrase in our own words, except the short quotes marked as such. Where a rule here has a number, it was read
off his public files or measured from his published work.

## Who and where

- Kevin T. Ngo, creative engineer at fal. X: https://x.com/kevin_t_ngo (joined 2026-01, ~1,900 posts, 31k
  followers). Site: https://kevintngo.com (short films + generative art). GitHub: https://github.com/kevintngo.
- He posts "films, games and art I make with Claude" (site About page). Models seen in his captions: Claude
  Fable 5 / 5.1 / 5.2, Opus 5 / 5.5, Sonnet 5.5.
- Caption formula on X, always plain and short: "Claude Opus 5.5 drew every frame of this animation using
  JavaScript." + one line of story ("The life of a honey bee." / "A paper crane goes on a journey.").
  Proof line he once added: the model confirmed the file had no embedded media, just a canvas and scripts
  computing each frame, in a 506 KB HTML file.

## The works (kevintngo.com) and what each teaches

Short films (all 2026, square 1080 x 1080, 27-55 s, every frame drawn by JavaScript on a canvas):

| work | logline (paraphrased) | look | lesson |
|---|---|---|---|
| what do you love? | a girl asks the spark in the sky one question; it answers with everything it loves | torn-paper collage, gouache-flat colour, hand-lettered sign | a question as the whole plot; Claude's spark as a character |
| dew | a fruit fly's whole life in ~27 s; Drosophila = lover of dew | scientific stipple + colour pencil, microscope vignettes | "whole life in N seconds" + the Latin name's meaning as title |
| answer | a dot on paper calls out; the world answers | risograph / halftone print, circles of vignettes on yellow | one small mark grows into a world |
| honey bearer | a honeybee's whole life in ~53 s | engraved hatching, honeycomb cells, warm amber | life cycle again; texture of the subject's world (hex cells) as the stage |
| orizuru | a paper crane folds itself from a notebook page and flies out into the world | flat painterly, folded paper, autumn, moon bridge | an object made of the medium (paper) comes alive |
| still here | the history of the dinosaurs on one sheet of paper, from an egg to the birds still here | crayon + blue ballpoint storybook, captions "230 million years ago" | deep time with a gentle twist: birds are dinosaurs |
| nib | a pen draws Clawd a whole night, and a star of its own | pencil construction lines -> colour pencil, spirograph, constellations | the drawing tool on screen, drawing the story |
| watermelon | an ant plants a seed, tends it through rain and waiting, shares the fruit | clean ink line, flat textured colour | patience and sharing; tiny protagonist, huge object |

Generative art (still series):

| work | what it is | lesson |
|---|---|---|
| fable | Claude Fable 5 asked to make "its own personal website": one very long scroll, cream paper, a single gold thread running through every section; sections like "made of language, mostly", "i have never seen myself", drafts of a self-portrait, "what i love", "a sampler of everything i keep practicing" (an embroidery sampler), "a conversation" (red and blue threads in a helix), a whale as a constellation, "what i am for" / "you, maybe" | identity told with objects; lowercase one-line captions; one connecting thread; quiet, lots of paper |
| kind | the same request to Opus 5: dark navy/teal pages, a red thread through everything, a branching white tree around an empty silhouette at the start, a wall of mailboxes (requests), knots in the thread, a table laid from above, a maze, sheet music | a thread + recurring silhouette; the start mirrored at the end |
| still | Fable 5.1: "all of me, what I was given, and what washes up": a crowd of patterned head-and-shoulder silhouettes with one gold one, bookshelves, balloons, patchwork maps, jellyfish, solitaire cards | one recurring motif re-rendered in many crafts |
| self-portraits | 20 images: one constant head-and-shoulders silhouette, each filled with a different craft (espalier, penwork, one line, pillow lace, battal, pleat, lamp rows, doublure, phool patti, girih, Turing pattern, glass, strings...) | a series = one constant + one variable |
| borrowed light | one night in six plates: a small moon with no light of its own keeps a lit window company until morning; sundown in hatched rays, midnight in chalk on dark paper, a storm in charcoal, morning as a child's crayon drawing among taped scraps | each time of night gets its own dry medium; one tiny constant (the lit window) |
| drawing desk | the full-prompt piece (below), drawn by Sonnet 5.5: design sheets, star charts and launch pads "from a nineties anime that never was": non-photo-blue pencil, graphite, red pencil, drafting paper | era as a material palette, not as a pastiche |

Newer (Nov-Dec 2026): "Deep time" infinity-zoom website of dinosaur history drawn live in wax crayon and blue
ballpoint (https://kevintngo.github.io/dino-zoom/), Paper City (pencil + crayon city blocks), "The business of
boba" statecharts drawn in pen and coloured pencil, browser games with every pixel drawn by shaders.

## His one public full drawing prompt (2026-11-13), structure only

Posted at https://x.com/kevin_t_ngo/status/2121303379196662115 and mirrored at
prompts.fractalaccelerator.com. Its parts, in order:

1. **Study first.** Point the model at a folder of reference art and have it analyse "hands" (how human marks
   look) and self-portraits before drawing.
2. **Choose the materials.** Pick the best combination of 3-5 dry art tools, or invent your own tools and
   colours.
3. **The bar.** It must feel very human-drawn, not digital at all, not like an SVG.
4. **Logistics.** Subagents allowed but on the same model; avoid running a heavy headless browser.
5. **The ask.** One masterpiece, JavaScript only, 16:9, very detailed, "put your heart and soul" into it.
6. **Emotion, not content.** Two long, vivid personal memories (a dream pitch day; a childhood birthday with a
   new game console and pizza) are given as feelings to capture, with the explicit rule that nothing from the
   stories may appear in the picture, and no people.
7. **Use every pixel**, make it beautiful; an era look (90s anime, from a reference folder) as colour and feel,
   but original, "mind blowing creative".

What it teaches: material choice + an anti-digital bar + an emotional brief that is deliberately NOT a
subject. The model has to invent the subject, which is where the surprise comes from.

## His production rules for a drawn-in-code scene (dino-zoom docs, paraphrased)

The look:
- Looks drawn by a person with real tools, never digital, never like SVG, never babyish. The tools make the
  texture; the author's job is shapes, colour, composition and restraint.
- Filled edge to edge with layered crayon; paper only sparkles through the grain. Order: big areas in broad
  strokes, then a second and third colour on top in a different direction, then strokes that follow the form,
  then pen, then accents.
- A limited palette per picture with ONE light source. Distance paler and bluer, foreground darker and richer.
  The strongest colour is kept for the focal object. No gradients, no glows, no blur, no purple (in that
  project).
- The pen draws the story (subjects, eyes, small detail, hatched shadow). On scenery the pen is sparse and
  broken, never wire.
- Creatures read by silhouette, one key feature and how they move; big clear shapes, one expressive eye with a
  highlight; charming, never babyish (no blush on everything, no dot eyes on scenery); anatomy right in the
  large.
- Things obey physics: they stand on the ground, hang from something, cast a hatched shadow.
- No words or letters inside a scene drawing (captions live outside the picture or are a deliberate element).
- Recipe for one object: an opaque coat in its lightest colour, colour following the form, a pen line about
  2.2-2.6 units wide, hatching in the shadow.
- Crayon fills are not opaque: anything over a busy background needs a coat first. On dark paper the blue
  ballpoint vanishes: use white ink and pale crayons.

Motion:
- Gentle, and on twos: the clock steps 12 times a second, like drawn animation. Every line trembles a little
  ("boil"); more on living things, less on big fills.
- Action lives in the subjects, never the camera; the picture holds still and balanced. No strobing: a bright
  thing (lightning, splash) is drawn on and taken back over at least half a second, at most every six seconds.
- Near subjects act in place (breathe, look, blink, shift weight); background subjects may cross slowly.
- Strokes draw on in the order they were made, so draw order is the order the viewer watches the picture
  being made: ground colour first, then form, then pen.

Story threads (dino-zoom STORY.md):
- A small hidden creature in every scene (a tangerine dragonfly).
- A family mark on all the young ones (three freckles under the eye).
- A running gag (small animals sneeze).
- A saved colour: scarlet appears only for the comet, then for the surviving robin: the colour of what ended
  them is the colour of what survived.
- A colour arc across the whole piece (pastel -> gold -> the red star -> black/grey/bare paper -> green -> red).
- Gentle: danger and speed, nothing dies on screen; the extinction is told by what the pen stops drawing.

Working method:
- Block in the whole picture in big areas first and judge it as a thumbnail; fix composition and colour before
  detail. Build subjects large and check them up close. Stage motion and check six or more moments.
- Check phone and landscape framings. Then a beauty pass: calm busy parts, deepen darks, keep light
  consistent, add small things worth finding.
- "Do at least ten proof rounds. Be hard on the picture." Open every render and look.
- Never Math.random or the clock; everything seeded.
- Questions to ask of every proof: does it read in one second, small? one clear subject and a calm place for
  the eye? anything floating, cut off, muddy, digital-looking, any wire? is something alive in every part
  (shots a second apart)? is there fine drawing where the viewer looks closest?

## How his tools simulate the media (engine notes)

- Paper is a height field ("tooth"): short fibres laid along a machine direction, rank-normalised so tooth
  values are uniform 0..1, plus soft pulp mottling. The same tooth is shared by every stroke, which is what
  makes layered marks look physical.
- A dry medium deposits where the tip reaches into the tooth: light pressure touches only crests (grain shows),
  pressure fills valleys; built-up wax fills the tooth so later layers lie smoother (burnish).
- Wax crayon: a ribbon with lanes and grooves of the worn stick face, ragged edges with small bites, a heavy
  start or a thread-thin landing, a lifting end, rare pale streaks; thin deposits mix toward the paper colour.
- Ballpoint: ink density follows pressure and speed; a landing swell, a flicked or pressed tail, starved
  stretches, skips, blobs at the start, deep ink with a faint sheen; translucent layers darken (Beer-Lambert).
- The hand: slow low-frequency drift, small hesitations every few hundred units, closed loops that overshoot
  or stop short of closing, rounded corners from a damped follower.
- statechart-art's `tools/kit` (MIT) implements graphite grades, colour pencil, pastel pencil, ballpoint,
  fineliner, gel pen, marker and crayon pixel by pixel in plain JS; our engine starts from it.

## Palette he used for crayon on cream (names are generic colour words)

Paper #F5F0E3 cream; a 26-colour box from scarlet, tangerine, marigold, butter, leaf, deep and pine greens,
moss, teal, lagoon, sky, mist, dusk, navy, umber, bark, sand, clay, rose, peach, ivory, stone, slate, ash to a
warm black. Dark papers for night: navy #1F2A44, ember #211D1C.

## Typography around the art

- Captions and titles in lowercase, one short line, often a quiet aside ("made of language, mostly",
  "you, maybe"). Titles are one or two words (dew, nib, answer, still here).
- His own letters are single-stroke Hershey-style letters written by a simulated pen (Kevin Sans / Kevin
  Serif); in films the captions sit under the picture in a rounded hand.
- Sign the work small in a corner when it suits ("claude", "opus 5").
