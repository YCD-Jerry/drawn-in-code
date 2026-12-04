# drawn-in-code

A [Claude Code](https://claude.com/claude-code) skill that turns any prompt into artwork where **every mark is
drawn by JavaScript** and looks hand-made with real dry media: wax crayon, oil pastel, blue ballpoint, pencil,
colour pencil, charcoal, soft pastel and gel pen on paper. It makes stills and short hand-drawn animated films.
It uses no image files, no image models and nothing that looks like SVG.

一个 Claude Code skill：给它任何一段提示词（一个东西、一种情绪、一段回忆、一句诗），它都会用代码一笔一笔画出
像真蜡笔、圆珠笔、彩铅画的作品。可以出静态画，也可以出手绘短片。不用图片，不用生图模型。

![afternoon: a watermelon slice on a bamboo mat, drawn in code](examples/afternoon.png)

*afternoon (prompt: 「想念外婆家的夏天」), drawn by Claude with this skill: 2,041 marks, no images.*

## Install

```sh
git clone https://github.com/YCD-Jerry/drawn-in-code ~/.claude/skills/drawn-in-code
```

On Windows (PowerShell):

```powershell
git clone https://github.com/YCD-Jerry/drawn-in-code "$HOME\.claude\skills\drawn-in-code"
```

Requirements: [Node.js](https://nodejs.org) 18+ to render. [ffmpeg](https://ffmpeg.org) is only needed for MP4
films and contact sheets. There is nothing to `npm install`.

Then ask Claude for a drawing, for example "画一幅：想念外婆家的夏天", "draw a fox seeing its first snow", or
"make a 12-second hand-drawn film of a seed's life". The skill also triggers on its own.

## What is inside

| path | what it is |
|---|---|
| `SKILL.md` | the workflow Claude follows: brief -> block-in -> build -> at least 6 proof rounds -> deliver |
| `engine/drawkit.js` | the media engine: paper tooth, the hand, 12 tools, 23 papers, a scene kit, a film clock (browser + Node, one file) |
| `templates/` | a working still and a working film, to copy for each new piece |
| `scripts/render.mjs` | `node render.mjs piece.js` makes a PNG; for a film it makes an MP4, or proof frames and a contact sheet |
| `scripts/build.mjs` | bundles a piece into one self-contained HTML page that draws itself stroke by stroke |
| `references/` | the brief template, media guide, story and motion rules, proof checklist, full API, palettes, research notes |
| `examples/` | a finished piece with its source |

## Use it without Claude

```sh
cp ~/.claude/skills/drawn-in-code/templates/still.js mypiece.js
node ~/.claude/skills/drawn-in-code/scripts/render.mjs mypiece.js            # -> out/mypiece.png
node ~/.claude/skills/drawn-in-code/scripts/build.mjs mypiece.js             # -> out/mypiece.html
node ~/.claude/skills/drawn-in-code/scripts/render.mjs ~/.claude/skills/drawn-in-code/templates/film.js   # -> MP4
```

## Credits

The method comes from studying the work of [Kevin T. Ngo](https://x.com/kevin_t_ngo)
([kevintngo.com](https://kevintngo.com)), who makes films and art drawn entirely in code with Claude.
`references/source-notes.md` sums up what was learned from his public work, in our own words.

The paper, hand, media and rasteriser models in `engine/drawkit.js` are adapted from his
[statechart-art](https://github.com/kevintngo/statechart-art) `tools/kit`, MIT License, Copyright (c) 2026
Kevin T. Ngo (full text in `engine/LICENSE-kit.txt`). This is an independent project, not made or endorsed by him.

## License

MIT, see [LICENSE](LICENSE). The adapted parts of the engine also stay under the original MIT notice in
`engine/LICENSE-kit.txt`.
