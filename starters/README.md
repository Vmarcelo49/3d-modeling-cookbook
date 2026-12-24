# Starters

Working code to build on: the **base** of a model, not the model. Choose by the wanted style, copy the data file, decide every value anew, and add something of your own.
All builders share one kit (`../scripts/sdfkit.js`), unit, axes and bone names, so parts can be combined. Run them from any folder with their full path.

| Folder or file | Makes | Your file starts from | Read |
|---|---|---|---|
| `anime-figure/` | anime or stylized game character, about 7 heads | `template.js` | `anime-figure/GUIDE.md` |
| `toy-avatar/` | chibi, toy character, about 2 heads | `template.js` | `toy-avatar/GUIDE.md` |
| `human-figure/` | neutral realistic body, any body type | command line options | below |
| `creature/` | four-legged animals, birds, dragons | `template.js` | `creature/GUIDE.md` |
| `machine/` | vehicles, weapons, hard objects | `--copy car my.js` | `machine/GUIDE.md` |
| `building-kit/` | modular buildings from a floor plan | `--copy keep my.js` | `building-kit/GUIDE.md` |
| `effects/` | water, weather, grass, auras (three.js page) | `--copy rainy-yard my.js` | `effects/GUIDE.md` |
| `body.js` | **the** body of all persons: two bases and sliders | - | `../human/torso.md` section 0 |
| `hands.js` | hand shape, finger bones, 16 poses, clips | - | `../human/hands.md` section 7 |
| `limbs.js` | tentacles, tails, animal legs: tubes with their own bones, instead of legs or added | - | `../human/hybrids.md` |
| `poses.js` | arm and body poses as clips | - | `../human/hybrids.md` section 3 |
| `moves.js` | walk, run, jump, attack ... for any person, as clips with settings | - | `../human/movement.md` |
| `swing.js` | bones for long hair, skirts, capes and panels, and their swing in every movement | - | `anime-figure/GUIDE.md`, `swing` |
| `gaits.js` | walk, run, trot, gallop, flight for any animal, as clips with settings | - | `creature/GUIDE.md`, Movements |
| `parts.js` | simple shapes for added objects | - | the builder's guide, `add` |
| `cookbook.mjs` | short runnable recipes: limb, garment, skirt, ponytail, eyes, strap; and the mistakes that cost the most time | - | the file itself |
| `anime-bust/` | one web page with a character editor | - | below |

What every builder with a data file does: stops at misspelled options and prints the valid ones, checks the result (`MUST FIX`, `CONSIDER`), writes a review picture with questions, and **compares your file with the examples**.
`MUST FIX design: 70% of this file is still the example ...` lists the values nobody has decided yet.

## The body: `body.js`
There are two torsos, **male** and **female**, for every style. Anime is not a separate torso; it is the same one with slimmer limbs, a full trunk and less anatomy. Everything else is a slider, as in a character editor:
```
body: { base: 'female', type: 'curvy', shoulders: 1.08, glutes: 1.2, legLength: 1.04 }
```
Sliders: `weight muscle shoulders chest bust waist belly hips glutes thighs calves arms neck handSize footSize torsoLength legLength armLength`; 1 = the base, .8 clearly less, 1.2 clearly more.
Types: `average slim athletic muscular curvy heavy stocky lanky elder teen child`. `teen` and `child` keep a neutral trunk (`bust`, `hips`, `glutes` are fixed).
`toy-avatar` has its own simple body: at two heads tall there is no torso to shape.

## The hands: `hands.js`
Poses: `relaxed open flat splay fist grip point peace three four thumb-up ok pinch rock call claw`. Single fingers: `{ pose: 'fist', index: 0 }` (0 straight, 1 closed).
Rigged characters of `anime-figure` and `human-figure` carry each pose as a clip per hand (`hand.R|fist`) plus the movement `hand.R|grab`. The clips move finger bones only, so they run together with walk or attack.
```
node human-figure/build.mjs hands.glb --part hands                                       # all poses side by side
node ../scripts/preview.mjs hero.glb x.png --views "front@hand.R@hand.R|fist,side@hand.L@hand.L|point"
```

## Only part of it fits: `limbs.js`, `poses.js`
Mermaid, octopus, centaur, spider, ghost: the anime builder makes the person, `legs: false` leaves out the legs, `limbs` grows something else there. Keep the rest; do not rebuild head, hands or body.
```
legs: false,
limbs: [{ name: 'tentacle', around: 6, points: [[0, 3.95, .1], [0, 3.75, .8], [.3, 2.9, 1.5], [.7, 1.4, 1.8], [.8, 0, 2.6], [.1, 0, 3.4]], size: [.28, .2, .07], curl: { turns: 1.2 }, color: '#b0483c', suckers: { color: '#f6dcc8' } }],
poses: { command: { L: 'staff', R: { arm: 'forward', hand: 'point' } } },     // clip "pose|command", works with legs too
```
Bones per limb, weights and the idle clip `limbs|sway` are included. Shapes for other bodies, a wheel instead of legs and the use of single pieces in own code: `../human/hybrids.md`.
Known limits: a limb is a round tube with a smooth surface (scales, fur, hooves with a cleft need `extra`); no walking or swimming loop; only `anime-figure` has `legs: false`.

## human-figure
Neutral realistic body with clothes painted on, skeleton, hand clips and movements (`--moves`). Good for body studies, as a base for own garments and for testing sliders.
```
node human-figure/build.mjs out.glb                                                      # male, average, 7.5 heads
node human-figure/build.mjs out.glb --base female --type athletic --hips 1.1 --hair long
node human-figure/build.mjs out.glb --base male --type heavy --hands fist --quality .7   # lighter mesh
node human-figure/build.mjs out.glb --heads 6 --eye 1.4 --nose .7                        # stylized proportions
node human-figure/build.mjs out.glb --part hand                                          # hand, foot, shoe or head alone
node human-figure/build.mjs --help                                                       # sliders with limits, types, poses
```
Known limits: 120k-200k triangles at normal quality, about 90k with `--quality .6`; garment borders are vertex colors; eyelid rims and lips need `--quality 1.4` for close-ups;
hair is one simple recipe; a `child` gets child proportions but still a rather grown-up face; even triangles. Toes have no bones.

## anime-figure
Inset eyes, lock hair, layered garments, bare feet or boots, other limbs instead of legs, props, skeleton, hand clips, movements, own arm poses. No garment is required: below lies a smooth closed body. 3 eye shapes, 4 hairstyles (tied in 4 ways or a bun, tucked behind the ear, colored strands), 21 garments, blinking, speech and feelings as shape keys. `cast.js` shows two finished characters as data; `head.js`, `hair.js`, `figure.js` hold the parts.
```
node anime-figure/build.mjs hero.glb my-character.js                                     # builds, checks, writes hero-review.png
node anime-figure/build.mjs body.glb my-character.js --bare 1                             # only the body, useful for making a garment from scratch
node anime-figure/build.mjs lume.glb lume                                                # a demonstration character
node anime-figure/build.mjs test.glb caio --hair long --hairColor "#a03a3a" --review 0   # one with changes
```
Known limits: 50-80k triangles plus contour (`--line 0` removes it); hair and cloth swing in the clips, real physics is up to the engine (`../core/game-ready.md`, Swinging bones); gloves thicker than `size: .02` join neighboring fingers.

## toy-avatar
Drawn faces, slab hair, simple clothes, apron, carried objects, skeleton, movements. `cast.js` shows six characters, `items.js` four examples of attached objects.
```
node toy-avatar/build.mjs hero.glb my-character.js                                       # with skeleton, checks, hero-review.png
node toy-avatar/build.mjs all.glb all                                                    # the whole cast, posed
node toy-avatar/build.mjs one.glb bo --eyes sparkle --mouth o --hair curly               # one character with changes
```
Known limits: patterned clothes and curly hair cost the most triangles (20k-40k per character, doubled by the contour); expressions are chosen when building; mitten hands without finger clips.

## creature
Six body plans (`cat dog bear horse bird dragon`) plus `build` sliders (`legs body width chest belly haunch neck head tail paws`), coat, ears, eyes, tail, mane, horns, wings. Rigged: three bones per leg, tail, wings.
The build checks the joints of the hind legs and prints `MUST FIX legs...` when knee, heel or paw stand in the wrong place. The tested positions are in `../creatures/quadrupeds.md`.
```
node creature/build.mjs fox.glb fox.js                                                   # your animal
node creature/build.mjs dog.glb tobi                                                     # examples: mimo cat, tobi dog, brisa horse, azul bird, verdan dragon
```

## machine
Solids carved from side, top and front outlines, ground blades, wheels, painted panels, separate moving parts.
```
node machine/build.mjs --copy car my-car.js                                              # also pickup, boat, spaceship, sword, greatsword, axe, pistol, blaster
node machine/build.mjs my-car.glb my-car.js
```

## building-kit
A floor plan drawn as text, grid positions only; every piece is checked for equal joints. Writes single pieces, the assembled building and a placement list.
```
node building-kit/build.mjs --copy keep my-castle.js                                     # also cottage, townhouse, cabin, outpost
node building-kit/build.mjs my-castle my-castle.js                                       # the first argument is a folder
```

## effects
Moving effects for three.js in one file, `fx.js`: anime and realistic water, sky, grass, wind lines, leaves, rain with splashes and wet ground, and auras that follow the skeleton (`fire ice electric poison power heal shadow`, or your own recipe).
```
node effects/build.mjs hero-fire.html fire --model hero.glb
node effects/build.mjs --copy rainy-yard my-scene.js
node effects/build.mjs --copy beach-day my-scene.js                                      # beach with palm, umbrella ...; add people as actors with a clip
```
The result is a page and a picture with six moments, not a `.glb`.

## anime-bust
`character-editor.html`: one anime bust with sliders, colors and five hairstyles in a single page (three.js from a CDN). Useful to see an editor's structure (`../core/character-editor.md`), toon shader and outline (`../core/styles.md`).
It uses its own head units (about 2 per head). For bodies use `body.js`.

## Needs
Node 18 or newer. Pictures also need Chrome, Edge, Chromium or Brave; copies downloaded by Playwright or Puppeteer are found too, others with `--browser <path>`. Without a browser the models are still built and checked, but nobody has seen them: say so.
