# 3D Modeling Cookbook

A skill for AI agents that make 3D assets for games and the web. Guides for the hard parts, and builders that turn
a short description file into a finished `.glb` in real-world size; people and animals come rigged and animated.
It is written so that small, cheap models get good results too.

![Beach scene: two posed characters, palm, surfboard, sea and clouds](previews/beach-duo.webp)

Every picture on this page was made with the current version of the builders. No downloaded models, no textures painted by hand.

## Gallery

### Characters

<table><tr>
<td align="center" width="25%"><img src="previews/lume.webp" width="200" alt="Courier with long lilac hair, white jacket and pleated skirt"><br><sub>courier <code>lume</code></sub></td>
<td align="center" width="25%"><img src="previews/caio.webp" width="200" alt="Ranger with a long dark coat and a steel pauldron"><br><sub>ranger <code>caio</code></sub></td>
<td align="center" width="25%"><img src="previews/duelist.webp" width="200" alt="Duelist with red hair, teal coat and a short sword"><br><sub>duelist (Sonnet agent)</sub></td>
<td align="center" width="25%"><img src="previews/mechanic.webp" width="200" alt="Boat mechanic with apron and wrench"><br><sub>mechanic (Haiku agent)</sub></td>
</tr></table>

**Other legs, same person.** Head, hands, clothes and skeleton stay; only the lower part is replaced.

<table><tr>
<td align="center" width="25%"><img src="previews/mermaid.webp" width="200" alt="Mermaid"><br><sub>mermaid</sub></td>
<td align="center" width="25%"><img src="previews/octopus.webp" width="200" alt="Octopus woman with suckers"><br><sub>octopus</sub></td>
<td align="center" width="25%"><img src="previews/spider.webp" width="200" alt="Spider woman"><br><sub>spider</sub></td>
<td align="center" width="25%"><img src="previews/centaur.webp" width="200" alt="Centaur with a bow"><br><sub>centaur</sub></td>
</tr></table>

**Chibi and toy avatars**

![Six chibi characters](previews/chibi.webp)

### Movement and faces

Every person comes with clips: idle, walk, run, jump, attack, hurt, death, 16 hand poses, blinking, speech and expressions.
Hair, skirts and capes move along.

![Walk, run, jump and attack](previews/movement.webp)
![Happy, angry, surprised](previews/faces.webp)

### Animals and creatures

<table><tr>
<td align="center" width="25%"><img src="previews/cat.webp" width="200" alt="Striped cat"><br><sub>cat</sub></td>
<td align="center" width="25%"><img src="previews/dog.webp" width="200" alt="Dog with collar"><br><sub>dog</sub></td>
<td align="center" width="25%"><img src="previews/horse.webp" width="200" alt="Horse with saddle"><br><sub>horse</sub></td>
<td align="center" width="25%"><img src="previews/dragon.webp" width="200" alt="Green dragon"><br><sub>dragon</sub></td>
</tr></table>

### Vehicles and weapons

<table><tr>
<td align="center" width="25%"><img src="previews/car.webp" width="200" alt="Red sports car"><br><sub>car</sub></td>
<td align="center" width="25%"><img src="previews/boat.webp" width="200" alt="Fishing boat"><br><sub>boat</sub></td>
<td align="center" width="25%"><img src="previews/spaceship.webp" width="200" alt="Spaceship"><br><sub>spaceship</sub></td>
<td align="center" width="25%"><img src="previews/greatsword.webp" width="200" alt="Greatsword"><br><sub>greatsword</sub></td>
</tr></table>

### Buildings

Made of modular pieces, exported both assembled and one by one.

<table><tr>
<td align="center" width="25%"><img src="previews/cottage.webp" width="200" alt="Cottage"><br><sub>cottage</sub></td>
<td align="center" width="25%"><img src="previews/townhouse.webp" width="200" alt="Town house with shop"><br><sub>town house</sub></td>
<td align="center" width="25%"><img src="previews/keep.webp" width="200" alt="Stone keep"><br><sub>keep</sub></td>
<td align="center" width="25%"><img src="previews/outpost.webp" width="200" alt="Space outpost"><br><sub>outpost</sub></td>
</tr></table>

### Water, weather and auras

Shaders and particles that run live in the browser. An aura works on any model.

<table><tr>
<td align="center" width="33%"><img src="previews/sea.webp" width="270" alt="Calm anime sea"><br><sub><code>anime-beach</code></sub></td>
<td align="center" width="33%"><img src="previews/lake.webp" width="270" alt="Realistic lake at sunset"><br><sub><code>real-lake</code></sub></td>
<td align="center" width="33%"><img src="previews/storm.webp" width="270" alt="Storm at sea"><br><sub><code>storm-sea</code></sub></td>
</tr></table>
<table><tr>
<td align="center" width="33%"><img src="previews/meadow.webp" width="270" alt="Meadow in the wind"><br><sub><code>windy-meadow</code></sub></td>
<td align="center" width="33%"><img src="previews/swamp.webp" width="270" alt="Glowing swamp"><br><sub><code>toxic-swamp</code></sub></td>
<td align="center" width="33%"><img src="previews/lava.webp" width="270" alt="Lava with crust"><br><sub><code>lava-lake</code></sub></td>
</tr></table>
<table><tr>
<td align="center" width="25%"><img src="previews/aura-fire.webp" width="200" alt="Burning character"><br><sub><code>fire</code></sub></td>
<td align="center" width="25%"><img src="previews/aura-ice.webp" width="200" alt="Frozen character"><br><sub><code>ice</code></sub></td>
<td align="center" width="25%"><img src="previews/aura-electric.webp" width="200" alt="Electrified character"><br><sub><code>electric</code></sub></td>
<td align="center" width="25%"><img src="previews/aura-poison.webp" width="200" alt="Poisoned character"><br><sub><code>poison</code></sub></td>
</tr></table>

### Everything fits together

Files are in meters, so a person fits through the door of the house.

![Man, woman, chibi, dog, cat, horse, car and cottage side by side in true size](previews/scale.webp)

## What to expect

The boat mechanic is a real test. A Haiku agent got this skill and one vague sentence in Portuguese, *"hi, make me an anime character for my game"*,
and nobody helped. It chose the person, the clothes and the tool, built twice in about a minute, and delivered a file with 58,000 triangles,
a skeleton and 51 clips:

![The boat mechanic from the front, side and back, her face, running and attacking](previews/one-build.webp)

It is not perfect: the apron has the color of the trousers, and the wrench looks a bit like a hammer. The builder now warns about the first one.

| You can expect | You still have to do |
|---|---|
| clean shapes, hands with five fingers, faces with expressions | say what you want, or accept what the agent invents |
| a rigged, animated `.glb` in the right size | load it in your engine and test it there |
| checks for parts that collide, hide, float or blend into each other | look at the review picture: checks do not judge taste |
| a usable first draft in one or two builds | ask for more rounds when it should be special |

Good for stylized, anime, chibi and toon games. The realistic body is a neutral base, not a finished realistic character.

## What is in the box

| Path | What it is |
|---|---|
| `SKILL.md` | the decision map: reads which guide a task needs, then builds |
| `core/` | design (how to avoid the generic look), techniques, styles, scale, game-ready pass, character editor, anime shading |
| `human/` `creatures/` `objects/` `environment/` `effects/` | focused guides: bodies and parts, hybrids, animals, vehicles/weapons, architecture/water/weather, auras |
| `starters/` | working builders: anime figure (with blinking, speech and expressions), toy avatar, creature, machine (vehicles/weapons), building kit, effects, human figure, cookbook recipes; shared parts: `body.js` (two bases with sliders), `hands.js` (16 poses as clips), `moves.js` (walk, run, jump, attack, hurt, death for any body), `gaits.js` (walk, gallop, trot, flight for any animal), `swing.js` (bones and movement for hair, skirts, capes), `limbs.js` (tentacles, tails, animal legs), `poses.js` (arm poses as clips), `effects/props.js` (worked examples for the beach stage) |
| `scripts/` | `spark.mjs` (random starting points for vague requests), `preview.mjs` (contact sheets, any GLB), `review.mjs` (checks + one picture), `check.mjs` (loose pieces, weights, hands, face, size, sliding feet), `fresh.mjs` (tells when a file is still the example), `sdfkit.js` (shapes, lofts, meshing, GLB export) |
| `examples/` | filled-in character and scene files you can copy and rewrite |
| `previews/` | the pictures on this page |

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

Build, open the review picture, name the largest fault, fix it, build again. The picture shows every side, movements, face and hands,
and the builder prints what must be fixed. The first version is never the final one; seeing a fault and leaving it is the most common
reason for poor results.

When the request leaves the subject open, `node scripts/spark.mjs person` draws random starting points, so that two vague requests
do not end as the same character. `core/design.md` explains the rest.

## Notes

- Models are exported rigged (A-pose, skeleton, weights) at the height you set: woman 1.60 m, man 1.75 m by default.
- Effects are code, not meshes. For a game, copy `starters/effects/fx.js` next to your code and follow the effects guide;
  `fx.status(model)` puts an aura on any skinned model.
- Designs are original: a style reference is never a request to copy an existing character.

## Credits

The body movement curves in `starters/moves-data.js` were measured on the
[Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) by Quaternius (CC0 1.0).
Leg order, trunk and wing beat in `starters/gaits.js` follow his animated horse, cat and eagle (CC0 1.0).
