# Creature builder

Turns a short data file into a finished animal or fantasy creature with coat, drawn eyes, contour, skeleton and weights. One engine covers four-legged animals, birds and dragons.

## Steps
1. Pick the species with the **nearest body plan**, not the nearest name:
   `cat` (short face, bent legs: lion, tiger, panther, raccoon, rabbit), `dog` (long face: fox, wolf, goat, pig, cow, deer), `bear` (heavy, thick legs, short tail: panda, polar bear, badger, hippo, boar), `horse` (long legs, hooves: donkey, zebra, unicorn, giraffe, stag), `bird` (owl, parrot, chick, duck, eagle), `dragon` (four legs + skin wings: wyvern, griffin, dinosaur without wings).
2. Write three lines: which **three features** make this animal recognizable (ears, muzzle, tail, neck, pattern), colors, one accessory or oddity.
3. Give the body its own character with the `build` sliders **before** colors: a base animal with new colors still looks like the base animal.
   Copy `template.js`, change everything. It is CommonJS. Build:
   `node <skill>/starters/creature/build.mjs fox.glb fox.js` (about 20 s, from any folder; runs the checks and writes `fox-review.png`)
   The build also checks the order of the leg joints and prints MUST FIX with the wrong joint.
4. Open the picture, compare the three features first, then fix MUST FIX and every "no". Two to four rounds; short of time: one round for MUST FIX and the largest "no", and name the rest to the user.

`cast.js` holds five finished examples, `--help` all names. Anything you give replaces the value of the species; `false` removes a part (`wings: false`).

## Size
`meters` = height at the shoulder, for birds about the body length: mouse .04, rabbit .2, cat .3, fox .4, dog .55, wolf .8, lion 1.1, horse 1.55, dragon 2-4; songbird .15, owl .3, eagle .5, phoenix .8. The build prints the size of the whole model, and the view "scale" shows it beside a gray person of 1.65.
Mounts: the back must reach the rider's hip to chest: `meters` = .6 to .95 of the rider's height (rider 1.6: pony or bear 1.0-1.2, horse 1.5). In a chibi game (people 1.2) multiply by .73.

## Design rules
- **Outline first.** Recognition comes from ears, muzzle length, neck, tail and leg length. Exaggerate them by 10-30%; `build` and `ears`, `tail` do most of it.
- **Weight tells the character:** runner: `chest: 1.15, belly: .85, legs: 1.1`; strong: `chest: 1.25, haunch: 1.2, neck: .9, paws: 1.2`; round pet: `belly: 1.3, legs: .7, head: 1.2`; jumper (rabbit, frog-like creature): `haunch: 1.35, legs: .6`; long and low (dachshund, marten): `body: 1.3, legs: .7`.
- **Cute:** `build: { head: 1.15-1.35, legs: .75 }`, big `round` eyes low and wide apart, short muzzle. **Noble or wild:** head .9, legs 1.1, neck 1.1, `almond` eyes. **Dangerous:** `fierce` eyes, `slit` pupil, horns, `spikes`.
- **Two coat colors plus one dark or bright accent.** Light belly, chest and muzzle look right on nearly every animal.
- Paws, hooves and snout tip in a clearly different value.

## Options
All lengths in shoulder heights: feet y = 0, back about .95, +z front, the animal's left +x.

| Group | Options |
|---|---|
| `build` | sliders, 1 = unchanged, .6-1.6 works. Lengths: `legs body neck tail`. Sizes: `width` (whole trunk), `chest` (rib cage), `belly`, `haunch` (thighs and rump), `head`, `paws` |
| `coat` | `color`; `marks: [[where, color, amount]]` in painting order; `stripes: { color, n, width }`; `spots: { color, size, step }`; `patches: [[z, y, radius, color, side]]` (cow, side 1 left, -1 right, 0 both); `rings: { color, n, width }` around the tail (`width` = colored share, .5 is even); `plates` color (dragon belly) |
| marks | `belly chest under` (whole underside up to the chin, for birds) `back muzzle blaze` (stripe on the face) `mask` (dark band across the eyes) `head socks legs tail` (tip) `points` (feet and face) |
| `eyes` | `style: round almond fierce bead`; `size` (.05-.09); `iris`; `pupil: round wide slit bar`; `tilt` (.15 lifts the outer corner); `yaw` degrees to the side: hunters 15-25, prey 45-70 |
| `ears` | `type: point round flop long`; `length`, `width`, `lean` (outward), `inner`, `tip`, `at: [x, y, z]` from the head center |
| `head` | `muzzle: { len, w, h, tip, tipH, y }`, `pitch` (nose down, degrees), `skull: [w, h, d]`, `scale` |
| `nose` | `w`, `h`, `color`; `whiskers: true` or color; `mouth: false` |
| `tail` | `path: [[z, y, half width, half height], ...]` starting at the rump (z about -.46, y .85); or `hair: { at: [z, y], length, color }` (horse); `fan: { length, n, spread, color, tip, fork }` (bird); `spade` |
| `mane` | `color, length, n, w`; default falls to one side; `both: true`; `style: 'up'` (zebra, punk); `style: 'ruff'` around the face (lion); `forelock: false` |
| `horns` | `{ path: [[x, y, z], ...], w, color }` in head axes, mirrored when x is not 0; a list for several pairs |
| `spikes`, `crest`, `tufts` | row along the back `{ n, size, color }`; feathers on the head `{ n, length, w, color }`; hair tufts `[{ at, dir, n, length, spread, color, mirror }]` |
| `legs` | `front`, `hind`: `size` of the foot, `color` (hoof or bird leg), `foot: hoof talon flat` (`flat` = walks on the whole sole, as a bear), `claws: true`, `path` with `joints` (only if the sliders cannot do it; keep the order of `../../creatures/quadrupeds.md`) |
| `wings` | `type: 'feather'`: `span` (1.15), `chord` (width), `color`, `cover`, `tip`, `rise`; `pose: 'folded'` + `fold` length. `type: 'skin'`: `span`, `fingers`, `skin`, `lining`, `rise`. `at: [x, y, z]` shoulder |
| extras | `collar: { color, bell, tag }`; `collar: { color, scarf: true, edge }` = bandana, `saddle: { color, blanket, at }` (`at` = shift along the back, .05 forward), `beak: { length, w, hook, color }` |
| `moves` | how it walks, runs, flies: section Movements |
| `add` | objects from simple shapes on `head`, `neck`, `chest`, `spine`, `hips`, as in the other builders: `{ on: 'head', parts: [{ shape: 'lathe', points: [[.2, 0], [.1, .15], [0, .16]], at: [0, .2, 0], color: '#c8443c' }] }` |

## Movements: `moves`
Every animal already carries `move|idle`, `move|walk`, `move|run`, with open wings also `move|fly` and `move|glide`: loops, calculated for its own legs. Paws neither slide nor sink. Decide how it moves, like the body:
`moves: { weight: 1.4, head: -.6, run: { gait: 'trot' } }`: a setting holds for all movements, or for one of them; `false` leaves one out.

| Setting | Range | Effect |
|---|---|---|
| `weight` | .5 to 2.5 | heavy: slow, low paws, long contact with the ground; light: quick and springy |
| `speed`, `stride` | .4 to 2, .5 to 1.4 | faster; longer steps |
| `lift`, `bounce` | up to 2.5 | height of the paws; up and down of the trunk |
| `spine` | 0 to 2.5 | bending of the back in the gallop: hunters 1.5, horses .5 |
| `head` | -1 to 1 | -1 low, stalking; 1 carried high |
| `tail`, `beat` | up to 2.5, 1.6 | swing of the tail; size of the wing beat |
| `walk`, `run`: `gait` | `walk trot gallop bound hop` | `trot` diagonal pairs; `gallop` is the normal run of four legs; `bound` hind legs together (rabbit, marten); `hop` both legs together (small birds) |

Stalking cat `walk: { head: -.8, speed: .6, lift: .7 }`; proud horse `head: .5, run: { gait: 'trot', lift: 1.5 }`; rabbit `walk: { gait: 'bound', speed: .5 }, run: { gait: 'bound' }`; old bear `weight: 2, speed: .7`; sparrow `walk: { gait: 'hop' }`.
In the game: walk and run stay in place, `extras.speed` in the clip is the speed in meters per second the game has to give the animal (three.js: `gltf.parser.json.animations[i].extras`). Crossfade .2 s. `fly` and `glide` stay at the height of the ground; the game lifts the animal.
A bird that walks with folded wings and also flies: build it twice, once with `wings: { pose: 'folded' }`, and exchange the model at takeoff.
Numbers of the check: `node <skill>/scripts/check.mjs fox.glb --moves 1`. Any moment, `~` = part of the length: `node <skill>/scripts/preview.mjs fox.glb x.png --views "side@move|walk~.25,back@move|walk~.25"`.

## Recipes
| Animal | Start and changes |
|---|---|
| fox | `dog`, legs .8, width .9, thin muzzle `w: .078, tip: .045`, long pointed ears with dark `tip`, thick tail path (half width .15), dark `socks`, light tail tip |
| wolf | `dog`, `point` ears .18, straight tail hanging down, gray with light `under`-parts, `almond` eyes |
| lion / lioness | `cat`, chest 1.25, width 1.15, haunch 1.1, paws 1.25, `round` ears .13, `mane: { style: 'ruff' }`, tail with a thick dark end |
| raccoon | `cat`, width 1.3, head 1.2, legs .7, gray coat, marks `belly` and `muzzle` pale, `mask` and `socks` dark, `round` ears .14, thick tail path (.13-.15), `rings` dark with `width: .5` |
| red panda | like raccoon, coat red-brown, `under` and `socks` dark, no `mask`, `rings` light |
| bear, cub, panda | `bear`; cub: `meters: .4`, `build: { legs: .8, body: .85, head: 1.3 }`; panda: white coat, black `legs`, `ears.color`, `patches` over the shoulders |
| rabbit | `cat`, legs .6, haunch 1.35, belly 1.15, `long` ears .5, ball tail (short path, half width .1), `prey` eyes yaw 45 |
| cow | `dog`, width 1.4, belly 1.15, body 1.15, legs .8, `foot: 'hoof'` on both legs, `patches`, small `horns`, `flop` ears, wide muzzle, pink `points` |
| deer | `horse`, neck .85, head .9, `horns` with 3-4 path points and a second pair as branch, `spots`, short tail path, `mane: false` |
| unicorn / zebra | `horse` + one `horns` with x = 0 / `stripes` + `mane: { style: 'up' }` |
| owl | `bird`, head 1.35, `round` eyes yaw 12 size .085, short hooked beak, `wings: { pose: 'folded' }` |
| chick, duck | `bird`, legs .6, no `crest`, wing span .5 or folded, flat wide beak `w: .08, hook: 0` |
| phoenix, parrot | `bird`, neck 1.2, `fan` 1.2-1.6 long with `tip` in gold, span 1.6, chord wide, `crest` 5-7 feathers, wings `color`, `cover`, `tip` from dark to light, `almond` or `fierce` eyes |
| eagle | `bird`, body 1.2, span 1.7, `head` mark white, `hook: .7`, `fierce` eyes |
| wyvern | `dragon` with `legs: { front: null }`; griffin: `dragon` with `wings: { type: 'feather', chord: .5 }`, `beak`, no `spikes` |

## Problems
| Symptom | Fix |
|---|---|
| Looks like another animal | the three key features are too weak: change muzzle length, ears and tail before anything else |
| Animal looks like the base with other colors | `build` was left at 1: change `chest`, `belly`, `haunch`, `legs`, `neck` |
| MUST FIX legs.hind | a joint of your own `path` is in the wrong place; the message names it and gives its z. Without a reason of your own, delete `path` and use `build` |
| Uncanny face | eyes too big for the skull or too far forward: `size` down, `yaw` up |
| Eye or horn floats or sinks | its `at` or first point must lie near the surface of `skull`: half sizes w, h, d |
| Pattern too busy | fewer, larger: stripes `n` 5-6, spots `step` .25 |
| Knee or paw comes through the trunk in the run | very short legs or a deep belly: `moves: { run: { lift: .6, stride: .8 } }` |
| Wings hide the animal in the picture | normal for spread wings; judge the wing beat in the pose row, use `pose: 'folded'` for a sitting bird |

Bones: hips, spine, chest, neck, neck2, head, tail1-3, shoulder / foreleg / forepaw / foretoe, thigh / shin / hindpaw / hindtoe, wing1-3, each with .L and .R.
Not included: opening mouth, blinking, attack, folding of open wings, fur strands. Background knowledge: `../../creatures/quadrupeds.md`, `../../creatures/flying.md`.
