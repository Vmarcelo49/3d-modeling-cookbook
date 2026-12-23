# Hybrids: a person with one part replaced

Mermaid, naga, octopus, centaur, spider woman, ghost, a robot on a wheel, tail, antennae, extra limbs. No builder has a ready one, and none is needed:

**Keep everything the builder does well and replace only the part that does not fit.** Head, face, hair, arms, hands with 34 clips, clothes, skeleton and checks stay. Writing the whole figure anew because of the legs costs all of them; that is the most expensive mistake in this skill.

| The request differs in | Do |
|---|---|
| legs | anime builder with `legs: false` and `limbs` (below) |
| something added: tail, tentacles on the back, antennae, trunk | keep the legs, only add `limbs` |
| something hard that turns: wheel, propeller, turret, mechanical arm | builder plus own mesh and bone, section 4 |
| the head (bull, fish, robot) | body from the builder with `hair: 'none'`; a helmet or mask from `add` / `extra` on the bone `head`, large enough to hide the face |
| almost everything (four legs and an animal head) | `starters/creature`, person's details with its `add` and `extra` |

## 1. Without legs
In your copy of `starters/anime-figure/template.js`:
```
legs: false,                 // no legs, feet, their bones; the hips are closed below
wear: { top: {...}, belt: { y: 4.4, ... } },   // no top = bare skin down to the hips; or bikini. Tights, trousers, shorts, briefs, suit and boots are not possible; skirt, apron, tails are
limbs: [ ... ],              // what grows there instead
```
Heights stay the ones of the guide: crown 7, waist 4.5, hips 3.9, ground 0. `meters` still means ground to crown. The belt at 4.4 hides the change from skin to limb; without one put a hem, fins or scales there.

## 2. `limbs`: tubes with their own bones
```
{ name: 'tail', on: 'hips', points: [[x, y, z], ...], size: [root, ..., tip], color }
```
| Option | Meaning |
|---|---|
| `points` | 4-7 points through the middle, root to tip. **The first lies inside the body.** Head heights, +z front, +x the character's left |
| `size` | half thickness from root to tip, a list spread evenly over the length; an entry may be `[half width, half depth]`. First entry `'body'`: continues the trunk without a step (first point about 4.4 high) |
| `around: 8` | copies in a circle; describe one as if it pointed to the front. The circle is rotated by half a step, so none points straight at the viewer and looks like a leg (`turn`: degrees, to choose it yourself). `vary` (.35) makes them unequal, 0 = exact |
| `mirror: true` | a second one on the other side |
| `curl: { turns: 1.2, size: .3, dir: 'up' }` | rolls up the tip behind the last point; `size` = radius of the first turn; `'side'` lies flat on the ground |
| `suckers: { color, size: .34, rows: 2 }` | raised cups on the lower side |
| `belly` / `tip` / `bands: { color, n }` | color of the lower side / color blended toward the end / rings |
| `cap: { color, from: .9 }` | clean color border and flat end: hoof, sock, metal tip |
| `fin: { width, length, color, notch }` | flat fluke at the end |
| `on` | the bone it hangs on: `hips`, `chest`, `head` ... or a bone of an earlier limb |
| `bones: 5` | how many; called `tail1.1`, `tail1.2` ... (name, number of the copy, number of the bone) |

A limb never sinks below the ground: for a part that lies down write y = 0, thickness is added. The file also gets the clip `limbs|sway`, a gentle idle movement of all limbs; play it together with `move|idle`, `move|attack` or `move|hurt` (`movement.md`).

**Shapes that work.** Take the row as a skeleton and change length, bend, thickness and number for your character:

| Limb | Points | Size | Note |
|---|---|---|---|
| fish tail, standing | belt, straight down to knee height, then a bow back along the ground | `'body'`, .42, .33, .22, .14, .1 | `fin`, `belly`. Lay the last third on the ground, or it floats |
| snake body | the same, then two or three wide bends on the ground, 8-12 long | `'body'`, .45, .42, .38, .3, .1 | `belly`, `bands`; `bones: 9` |
| tentacle | from the hips **outward first** (z .8 still at height 3.75), over a bow to z 1.5 at 2.9, down to the ground at 2-2.8, 1 further along it; meanwhile x swings to .8-1 and back, so all of them swirl | .27, .27, .22, .17, .13, .09, .06 | `around: 5` to `8`, `curl`, `suckers`. Thick roots overlap and look like one body |
| horse body | belt, down to 3.3, then back at 3.05 to z = -3 | `'body'`, .52, .56, .55, .56, .3 | then legs with `on: 'horse1.1'` and `'horse1.4'` |
| foreleg | straight, joint at 1.5, foot slightly forward | .3, .24, .16, .12, .12, .19 | `mirror`, `cap` as hoof |
| hind leg | thigh forward, **heel backward** at 1.2, then straight down | .42, .36, .2, .13, .12, .19 | places of the joints: `../creatures/quadrupeds.md` |
| spider leg | hips, up and out to a knee **above** the root, then down to the ground 2.5 out | .16, .13, .08, .02 | two or three entries with `mirror`, different z |
| spider or wasp abdomen | hips, back at height 3.6, end 2-2.5 behind | .2, .22, .55, .75, .65, .35 | `bones: 2`; narrow at the root, widest after the middle |
| strands of seaweed, tentacle hair | `hair: 'short'` below; 6-8 entries with `on: 'head'`, start .3 from the axis at height 6.85, out to .47 at 6.6, then down in waves, 1.5-2.6 long | flat: [.05, .03], [.12, .028], [.1, .024], [.11, .02], [.02, .01] | different length and wave per strand, a bright `tip`; keep the face free (angle more than 60 degrees from the front) |
| antenna, whisker | start at height 6.9 inside the hair | .03 to .015 | `on: 'head'`, `mirror`, `curl` with `size: .08` |
| ghost | belt, down to 1.2, tip bent aside | `'body'`, .5, .4, .2, .03 | ends above the ground: say so, the check reports it as floating |

What decides the look:
- **Outline:** limbs reach further out than the shoulders, or bend against the line of the body. Straight down like trousers looks like trousers.
- **Color:** the limbs differ clearly from the garment above, in lightness or hue. The same green for top and tentacles reads as trousers.
- **Taper:** the tip has a quarter of the root's thickness or less, the root is as thick as a thigh.
- **Rest:** at least a quarter of the length lies on the ground, so the weight is believable.
- **Unequal:** curls, lengths and bends differ (`vary`, or separate entries).
- **Bridge:** repeat the limb's color in small amounts above the belt (edge, gloves, hair tips, scales from `add`), otherwise it looks like two models glued together.

## 3. Poses: `poses`
The mesh stays in the rest pose with arms at the side, as a game needs it. "Points forward", "raises the staff" are clips:
```
hold: 'L', add: [ ...the staff on hand.L... ],
poses: { command: { L: 'staff', R: { arm: 'forward', hand: 'point' }, head: [0, -15, 0] } },
```
`L`, `R`: `forward up side staff hip chest raise down`, or a point `[x, y, z]` the wrist should reach, or both arm and hand pose as above. A held object is kept upright. Other bones: degrees around x, y, z.
The result is the clip `pose|command`; the review picture shows it. This works for every anime character, with legs too.

## 4. Own mesh and bone next to the finished person
When tubes are not enough, build only the missing part and add it to the builder's result. Complete and tested:
```
// node monowheel.mjs
import { writeFileSync } from 'node:fs';
import K from '<skill>/scripts/sdfkit.js';
import A from '<skill>/starters/anime-figure/figure.js';
import spec from './my-character.js';                        // with legs: false

const r = A.figure(spec);                                    // list of { name, mesh, material, skin }, plus r.bones, r.clips, r.height
const o = [0, 1.5, 0], bones = [...r.bones, { name: 'wheel', parent: 'hips', head: o, tail: [0, 1.5, .5] }]; // new bones at the end of the list
const tire = (x, y, z) => Math.hypot(Math.hypot(y - o[1], z - o[2]) - 1.15, x) - .35;                        // distance, negative inside
const fork = (x, y, z) => K.cap(Math.abs(x), y, z, .5, 1.5, 0, .3, 3.9, 0, .12, .16);                                    // capsule from a to b with two radii
const part = (name, sdf, lo, hi, color, bone) => { const mesh = K.simplify(K.surfaceNets(sdf, { lo, hi, h: .04, color: () => K.rgb(color) }), { tol: .004, sdf });
  r.push({ name, mesh, material: { roughness: .6 }, skin: K.rigid(mesh, bones, bone) }, { name: 'outline-' + name, mesh: K.outline(mesh, .0075), material: { unlit: true }, skin: K.rigid(mesh, bones, bone) }); };
part('tire', tire, [-.45, -.05, -1.6], [.45, 3.1, 1.6], '#3a3f4a', 'wheel');
part('fork', fork, [-.7, 1.3, -.2], [.7, 4.1, .2], '#c9a24a', 'hips');
writeFileSync('monowheel.glb', K.toGLB(r, { bones, scale: 1.62 / r.height, clips: r.clips }));               // 1.62 = height in meters
```
Then `node <skill>/scripts/review.mjs monowheel.glb`. Soft own parts get weights with `K.autoWeights(mesh, bones, { mask })`; the mask must be 0 for arm bones outside the arm, or the hips stretch when the arm moves (the check finds this).
Single pieces: `starters/limbs.js` (`limb`, `skin`), `starters/poses.js` (`reach`, `poseClips`), `starters/hands.js`, `starters/body.js`; each explains itself in its first lines.

## 5. Failures
| Symptom | Cause and fix |
|---|---|
| Head, hands or hair worse than the examples | they were built anew. Go back to the builder, section 1 |
| Gap or edge at the waist | first point too low or too far out; `size: ['body', ...]`, first point 4.4, belt at 4.4 |
| Looks like trousers | tentacles too steep or in the color of the top: outward first, sideways swing, other color, `around` 6 or more |
| Hoses instead of tentacles | equal thickness, flat rings on the ground: stronger taper, `curl` upward |
| Neighbors pass through each other | `around` smaller, `vary: .2`, `curl.size` smaller, or longer reach |
| "floats or sinks" | no limb touches y = 0 |
| Too many triangles | `suckers` with `rows: 1` or larger `size` save the most, then `--quality .7` (fewer rings on limbs and hair), then shorter hair. Eight tentacles with suckers and long hair: 80k-90k is normal, say it |
