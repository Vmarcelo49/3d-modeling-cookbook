# 3D Modeling Cookbook

Guides and ready-made builders for good-looking 3D assets for games and the web — any tool
(Blender, code, three.js, engines), any style (realistic, anime, low poly, chibi). A skill
for AI agents, made for difficult models and complex parts: a decision map, focused guides for humans and their parts, chibi and
anime characters, animals, vehicles, weapons, modular buildings, water/wind/grass/rain and auras,
plus working builders that turn a short description file into a finished `.glb`.

![Effects grid: water styles, weather, swamps, lava, auras](previews/efeitos.png)

## What the builders make

Creatures, vehicles, weapons and modular buildings come out of the same kits: change the data
file, change the look. A whole scene with posed characters is one command away.

![Made with the builders: quadrupeds and flying creatures, vehicles and weapons, modular buildings](previews/temas-novos.png)

![Beach scene with two posed characters](previews/beach-duo.png)

The three files behind this picture are in `examples/beach-duo/`.

## What is in the box

| Path | What it is |
|---|---|
| `SKILL.md` | the decision map: reads which guide a task needs, then builds |
| `core/` | design (how to avoid the generic look), techniques, styles, scale, game-ready pass, character editor, anime shading |
| `human/` `creatures/` `objects/` `environment/` `effects/` | focused guides: bodies and parts, hybrids, animals, vehicles/weapons, architecture/water/weather, auras |
| `starters/` | working builders: anime figure (with blinking, speech and expressions), toy avatar, creature, machine (vehicles/weapons), building kit, effects, human figure, cookbook recipes; shared parts: `body.js` (two bases with sliders), `hands.js` (16 poses as clips), `moves.js` (walk, run, jump, attack, hurt, death for any body), `gaits.js` (walk, gallop, trot, flight for any animal), `swing.js` (bones and movement for hair, skirts, capes), `limbs.js` (tentacles, tails, animal legs), `poses.js` (arm poses as clips), `effects/props.js` (worked examples for the beach stage) |
| `scripts/` | `spark.mjs` (random starting points for vague requests), `preview.mjs` (contact sheets, any GLB), `review.mjs` (checks + one picture), `check.mjs` (loose pieces, weights, hands, face, size, sliding feet), `fresh.mjs` (tells when a file is still the example), `sdfkit.js` (shapes, lofts, meshing, GLB export) |
| `examples/` | filled-in character and scene files you can copy and rewrite |
| `previews/` | renders made with the builders |

## Use it as an agent skill

Point your agent at this folder (or clone it into a skills directory, e.g.
`~/.dsh/skills/3d-modeling`). The agent reads `SKILL.md`, follows the decision map and runs the
builders; you ask in plain language, including Portuguese ("modelo 3D", "água", "aura de fogo").

## Quick start

```bash
# a character: copy a starter template, rewrite it, build
node starters/anime-figure/build.mjs hero.glb my-character.js     # writes hero.glb + hero-review.png

# a scene: water, wind, rain, auras — plus any .glb as an actor
node starters/effects/build.mjs --copy anime-beach my-scene.js
node starters/effects/build.mjs scene.html my-scene.js            # moving page + review picture
node starters/effects/build.mjs --copy beach-day my-beach.js      # sand, sea, palm, umbrella; add people with a pose

# inspect any GLB you have
node scripts/review.mjs model.glb review.png
```

Builders are plain Node, no dependencies. Reviews are rendered headless; any Chromium works
(`--browser <path>` or `CHROME_PATH`). A browser without GPU/WebGL (Brave with GPU acceleration
off, for instance) will not render the pictures.

## One body, many characters

There are two bodies, male and female, shared by the anime and the realistic builder. Everything else is a slider,
as in a character editor. Hands carry their poses as animation clips, and when only a part of the person does not fit
the idea, only that part is replaced:

```js
body: { base: 'female', type: 'athletic', shoulders: 1.15, hips: 1.1 },          // 11 types, 18 sliders
hands: { L: 'open', R: 'fist' },                                                 // plus clips such as "hand.R|point"
poses: { command: { L: 'staff', R: { arm: 'forward', hand: 'point' } } },        // clip "pose|command"
legs: false,                                                                     // mermaid, octopus, centaur, spider ...
limbs: [{ name: 'tail', points: [[0, 4.4, 0], [0, 2.1, .05], [0, .1, -.9], [0, .25, -1.9]], size: ['body', .33, .14, .06], color: '#2f8c96', fin: {} }],
```

No garment is required: below the clothes lies one smooth, closed body. To make a garment from scratch, `--bare 1` is
useful, it builds only the body:

```bash
node starters/anime-figure/build.mjs body.glb my-character.js --bare 1
```

```js
wear: { shorts: { color: '#1d3f73', print: ['#ff6a50', '#fff1cf'] } },     // 21 garments, from bikini and suit to coat and cape
extra: ({ dress }) => dress('vest', { over: .04, low: 4.2, color: '#7a4a8c', // a layer grown from the body; keep says where it stays
  keep: (x, y, z, arm) => Math.min(y - 4.3, 5.8 - y, arm ? -1 : 1, z > 0 ? Math.abs(x) - .08 : 1) }),
```

Sliders: `human/torso.md`. Garments and `dress`: `starters/anime-figure/GUIDE.md`. Hands: `human/hands.md`. Hybrids: `human/hybrids.md`.

## The loop that decides quality

Build, open the review picture, name the largest fault, fix it, rebuild. The picture holds every
view, a walking pose, head close-ups and the checks, so one glance says what to fix next. The
first version is never the final one; seeing a fault and leaving it is the most common reason for
poor results.

![Review sheet: whole body, walking pose, head close-ups, scale](previews/boy-review.png)

## Effects, weather and auras

The grid at the top of this page is the same kit in action: calm anime seas, realistic water,
mirror lakes, storms, rain with puddles, swamps, lava crust and auras that climb a body from the
feet. They are shaders and particles, not meshes, so they live in code
(`starters/effects/fx.js`) and travel with the game, not the `.glb`.

## Scale

Files are in meters at the height you set (woman 1.60 m, man 1.75 m by default), so models fit
together in the engine; the same kit rebuilds a whole world in chibi scale when the game needs it.

![Scale chart: normal world versus chibi world, with real dimensions](previews/tamanhos.png)

## Notes

- Models are exported rigged (A-pose, skeleton, weights) in meters at the height you set.
- For a game, copy `fx.js` next to your code and follow the few lines in the effects guide;
  `fx.status(model)` puts an aura on any skinned model.
- Designs are original: a style reference is never a request to copy an existing character.

![Anime cast](previews/anime-dupla.png) ![Chibi cast](previews/elenco-chibi.png)

Made by agents from this kit: ![agent-made renders](previews/feitos-por-agentes.png)

## Credits

The body movement curves in `starters/moves-data.js` were measured on the
[Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) by Quaternius (CC0 1.0).
Leg order, trunk and wing beat in `starters/gaits.js` follow his animated horse, cat and eagle (CC0 1.0).
