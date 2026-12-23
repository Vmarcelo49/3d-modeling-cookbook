# Chibi and toy character builder

Turns a short data file into a finished toy character: big head, drawn face, slab hair, small body, clothes, objects, contour, skeleton. You decide the design.

## Steps
1. Write three lines: who, the one shape people remember (hat, buns, tail, afro), three colors.
2. Copy `template.js` to your work folder, change everything. It is CommonJS: `module.exports = { ... }`. Build:
   `node <skill>/starters/toy-avatar/build.mjs hero.glb hero.js` (about 15 s; it already runs the checks and writes `hero-review.png`)
3. Open the picture, fix MUST FIX and every "no", build again. Two or three rounds.

A misspelled option stops the build and lists the valid names. `--help` lists all.

## What makes it pretty
- **Few, large, clean shapes.** One hair mass, one garment color block, one or two objects. Leave out folds, belts, seams.
- **Three or four colors.** A warm light one, one strong one, one dark one for hair or shoes; repeat the accent (`accent`, `collar`, `sole`, apron `tie`).
- **Face:** two eyes, a tiny nose, a small mouth, blush. Eyes sit at or below the middle of the head. `dot`, `happy`, `sparkle` are cuter than `bright`.
- **One memorable feature** that leaves the outline: hat, buns, ears, held object. Objects are oversized: at least hand-sized twice over.

## Options
| Part | Values |
|---|---|
| `head` | `round oval square heart pear` |
| `eyes` | `dot happy sleepy line bright sparkle`; `iris` colors `bright`; `wink: true` |
| `brows`, `nose`, `mouth` | `soft thick flat thin worried angry none`; `hook u dot none`; `smile small open smirk cat o frown` |
| face extras | `blush` color or false, `freckles`, `beard: 'goatee'` or `'full'`, `glasses: 'round'` or `'big'` + `glassesColor`, `earrings` color, `clip` color |
| `hair` | `bowl short part long curly afro buns bun ponytail sides none`; `hairColor`, `hairTip`; `accent` colors hair ties. Buns and ponytail move down by themselves under a hat |
| `window` | shape of the fringe: `swept bangs center high round frame` |
| `top` color | `sleeve` (1 long, .7 short), `collar`, `rib`, `stripes: [colors]`, `dots`, `buttons`, `placket`, `pocket`, `emblem` (colors) |
| lower body | `legs: 'pants' 'shorts' 'skirt' 'bare'` in `bottom` color; `legFlare`; `dress: true` + `flare` (.5-1) makes `top` a dress (use `legs: 'bare'`); `socks`, `shoes`, `sole`, `boots: true` |
| `apron` | color or `{ color, tie, pocket, hem (.33), top (.95) }`; `tie` and `pocket` are colors, `pocket: false` = none; has bib, waist band, bow at the back |
| final height | `meters: 1.2`, soles to top of the head; hair and hat come on top (a chef hat adds .3). The same value for all grown-ups of a game, child about .95. A house or car for them: `person: 1.2` in its file (`../../core/scale.md`) |
| build | `size` (.85 child: smaller, with `meters` given that value wins), `width` (.9-1.2), `face: { eyeY, eyeX, eyeS, browY, noseY, mouthY, mouthS }` for small shifts (eyeY -.03, eyeS 1) |
| `pose` | `'carry'` both hands in front, `'hold'` right hand raised, `'hold.L'`; leave out for relaxed arms |
| `moves` | how the figure walks, runs, attacks: `{ weight: .7, walk: { bounce: 1.8 } }`, see `../../human/movement.md`; with `pose: 'carry'` the arms keep holding |

## Objects: `add`
Build them from simple shapes: `{ on, at, turn, scale, parts: [ { shape, size, at, turn, color }, ... ] }` with `on` = `head`, `chest`, `hips`, `hand.L`, `hand.R` or `carry` (between both hands).
Shapes: `box` [w, h, d] + `round`; `ball` [w, h, d]; `cylinder`, `cone` [diameter, height]; `ring` [diameter, thickness]; `lathe` with `points` [[radius, y], ...]; `tube` with `points` [[x, y, z], ...] and `size` [thickness, at the end]. `glow: true` lights up.
Both hands: `on: 'carry'` with `pose: 'carry'`. One hand: `on: 'hand.R'` with `pose: 'hold'`. **A hat needs `hat: true`**, then buns and ponytail move below it; it starts at about [0, .24, -.03] with radius .5.
Four worked examples in `items.js`, one for each way to attach something: `straw-hat`, `basket` (both hands), `net` (one hand), `backpack` (straps). Use them as `{ item: 'basket', colors: ['#..'] }` or copy the nearest into `parts` and change it. Sizes in head heights: head surface .47 to the sides, crown +.5, hair .55; body .16 deep, .18 half wide.
Added objects follow their bone automatically, so nothing needs weights.

## Limits
Hands are mittens, the face does not move, no hair or cloth physics. For a new hairstyle or garment read `../../human/chibi.md` and edit a copy of `avatar.js`.
