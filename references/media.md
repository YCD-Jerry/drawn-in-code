# Media, papers and recipes

All sizes in millimetres. `S.tool(kind, opts)` returns a tool; every tool can `stroke / line / loop / ellipse /
contour / hatch / cross / fill / scumble / stipple / scribble / fillWith` (see `api.md`).

## Choosing tools from the feeling

| feeling / genre | tools (3-5) | paper |
|---|---|---|
| warm childhood, storybook, sunny | wax crayon + oil pastel + blue ballpoint | cream / ivory |
| quiet, tender, intimate | colour pencil + graphite + a little soft pastel | hotpress / sketch |
| night, mystery, awe | soft pastel + white gel + pastel pencil (pale colours) | navy / night / ember |
| storm, grief, weight | charcoal (side) + graphite 6B + one colour crayon | grey / toned-warm |
| design sheet, technical, nostalgic engineering | colerase (non-photo blue) + graphite + red pencil + fineliner | graph / vellum |
| collage, folk, handmade | crayon (side) + marker + ballpoint | kraft / newsprint |
| a child's drawing (deliberately) | wax crayon only, heavy pressure, big shapes, scribble fills | cartridge / lined |
| scientific / natural history | fineliner stipple + colour pencil + graphite | hotpress / ivory |

Kevin's signature combination: **wax crayon for everything big + blue ballpoint for the story**, cream paper.

## The tools

| kind | look | key options (defaults) | use for |
|---|---|---|---|
| `crayon` | waxy, lanes and ragged edges, paper sparkles through | `color`, `width` (~3.8), `side`, `sideWidth` (11), `rag`, `need`, `soft` | big areas, layered colour, grass, skies |
| `oilpastel` | creamier, more opaque, fills tooth faster | `color`, `width` (~5.2), `side` | coats, bright accents, a sun, highlights on dark |
| `pastel` | powdery chalk, soft edges with dust | `color`, `width` (~4.8), `side`, `sideWidth` (12) | skies, light beams, haze, night |
| `charcoal` | dark, grainy at light pressure | `width`, `side`, `sideWidth` (9) | storms, trees as masses, weight |
| `graphite` | grey sheen, grade softness | `grade` '2H'..'6B', `side`, `sideWidth` | construction, tone, quiet pieces |
| `pencil` | colour pencil: fine, waxy, burnishes | `color`, `point` ('blunt'), `side` | tender colour, detail, hatching |
| `colerase` | erasable blue/red pencil, light | `color` | construction lines, design sheets |
| `pastelpencil` | opaque chalky point | `color` | pale detail on dark paper |
| `ballpoint` | blue/black ink: swell at start, skips, blobs, layers darken | `color` ('blue','black','red' or hex), `nib` (0.48) | the story line, eyes, hatched shadow |
| `fineliner` | even technical ink | `nib` (0.3), `kind: 'technical'` | stipple, diagrams, clean contours |
| `gel` | opaque white (or colour) ink | `color` ('#ffffff'), `nib` | stars, rain, highlights on dark paper |
| `marker` | felt, streaky, chisel | `color`, `tip` ('chisel'/'bullet'), `width`, `angle` | flat graphic areas, collage |

Common options on any tool: `pressure` (0..1.15), `opacity`, `hand` (wobble amount, 1 = normal), `boil` (film
line tremble multiplier).

Per-stroke options: `pressure`, `profile` ('taper' 'hatch' 'swell' 'flick' 'rise' 'heavy' 'even'), `speed`,
`smooth`, `tremor`, `bow` (curve a straight line), `hand`, `boil`, `wmul` (width multiplier), `closed`, `exact`
(no hand follower: exact geometry).

## Papers

`cream` (#F4EEDF, Kevin's default) · `cartridge` (white) · `sketch` · `ivory` (warm) · `hotpress` (smooth, fine
grain: pencil, ink) · `newsprint` (grey, flecks) · `kraft` (brown, very toothy) · `toned-warm` · `grey` · `pink`
· `sage` · `sky-blue` · `butter` · dark: `night`, `navy`, `ember` (warm black), `black`, `teal`, `forest` ·
special: `graph` (grid), `lined`, `vellum` (smooth, cloudy), `animation` (punched) · or `'#hex'` / `{ base:[r,g,b],
depth, fibre, tone }`.

On dark paper: blue ballpoint vanishes; use `gel` white, `pastelpencil`, pale crayons and pastels; dark paper
showing through is your shadow colour.

## Recipes

**One object** (Kevin's recipe): opaque coat in its lightest colour -> colour following the form -> pen line
-> hatching in the shadow.
```js
kit.coat(S, body, BOX.ivory);                                          // makes it sit OVER a busy ground
S.tool('crayon', { color: BOX.tangerine, width: 3 }).fill(body, { angle: 70, pressure: .6 });
S.tool('crayon', { color: BOX.vermilion, width: 2.5 }).fill(shadowSide, { angle: 20, pressure: .5 });
pen.loop(body, { pressure: .62 });                                     // closed loop: overshoots or gaps
pen.hatch(shadowSide, { angle: 60, pitch: 1.0, pressure: .45 });
```
**Big area, layered**: `kit.lay(S, poly, [dark, mid, light], { angle, turn: 28, width: 5, ps: [.8,.55,.35] })`.
Three layers in turning directions; first colour heaviest.
**Sky**: `kit.glow` (rings around the light source) or `kit.bands` (horizontal rows, pale -> deep). Add `cloud`.
**Water**: `kit.bands` with lagoon/teal/navy, then short horizontal crayon glints of the sky colour, then a few
broken pen ripples.
**Ground / field**: `lay` with 3 greens, then `kit.grass` along the near edge, a few pen blades.
**Trees**: a charcoal or crayon `scumble` canopy (loops), darker scumble on the shadow side, pen trunk with
broken contour, hatched shadow on the ground.
**Night sky**: navy paper, pastel `bands` of dusk/navy at low pressure, `kit.stars(gelTool, area, n)`, moon with
oil pastel `scumble` + pastel halo `glow`.
**Glow without a gradient**: concentric crayon arcs via `kit.glow` with `mix` 16+ so rings blend; never a canvas
gradient.
**Shadow on the ground**: pen hatch in a flat ellipse offset away from the light, pitch 0.9-1.3, pressure .4.
**Highlight**: last, small, in oil pastel ivory or gel white; one per object at most.
**Eyes**: one ink ellipse, filled with ballpoint `scribble` or a dense crayon dot, plus one gel or paper-white
highlight dot.
**Text in the picture** (only when deliberate): `S.text(str, x, y, { size, kind: 'ballpoint' })` (browser only);
otherwise captions live in the page.

## Pressure guide

0.25-0.4 light, grain shows (haze, far things, first layer of a glaze) · 0.5-0.7 normal colouring · 0.8-1.0
heavy, wax fills tooth (foreground, focal, coats) · >1 burnish (rare, highlights on top).
