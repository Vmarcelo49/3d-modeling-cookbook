# Anime character builder

Turns a short description file into a finished character: body, face, hair, layered clothes, contour, skeleton, weights. You decide the design; the code handles form, overlap and shading.
The parts are neutral. A good result depends on **what you combine and change**, so do not ship the template or a cast member with new colors. The build compares your file with them and prints `MUST FIX design` with every value you have not decided yet.

## Steps
1. Read `../../core/design.md` (one page) and write the short plan it asks for: subject, outline, colors, the one memorable thing.
2. Copy `template.js` to your work folder and fill it in. The file is CommonJS: `module.exports = { ... }`. Build:
   `node <skill>/starters/anime-figure/build.mjs hero.glb hero.js` (about 25 s; it already runs the checks and writes the picture `hero-review.png`, no separate review needed)
3. Open `hero-review.png`. Fix everything under MUST FIX and every "no" of the printed questions. Rebuild. Plan for 3 to 5 rounds: the first shows proportions, the next ones make the design.
4. Anything the options do not cover: `add` (simple shapes), then `extra` (own code). Requested items must be visible, so build them instead of leaving them out.
5. Deliver the `.glb` and a picture. State triangle count and what was not tested.

A misspelled option stops the build and prints the valid names. `node build.mjs --help` lists all of them.

## From the plan to the options
`../../core/design.md` decides *what*; this is *how* in this builder.
- **Silhouette:** something large leaves the body outline: hair, garment, headgear, something carried.
- **Layers:** clothes look made when they lie over each other; how many depends on the person. A swimmer has one, a traveler four.
- **Colors:** one main (60%), one second (30%), one accent (10%). Repeat the accent in a few places, small: `edge`, `lining`, `tieColor`, buckle. Something dark near the ground gives weight.
  Hair contrasts with the clothes next to it. Neighboring layers differ clearly in lightness, also a scarf or cape lining against the garment below it.
- **Edges:** an `edge` finishes a garment. Give it to the pieces that should be seen first.
- **Symmetry:** optional. Break it only when this person has a reason to; many good designs are symmetrical.
- **Face:** shape, eyes, brows and mouth follow age and temper, and differ from person to person. Move `face` for each one.
- **Mood:** cheerful is `round` or `gentle` eyes, `smile` or `open`, light warm colors. Serious is `sharp`, `calm`, `browTilt: .01`. Older or sturdier: `body` type `stocky` or `elder`, `face.taper` 2.5, `face.eyeH` .85.
- **Body:** never leave it at `average`. Even under a coat, shoulders, hips and leg length change the outline.

## From request to options
Values that still read when the whole figure is seen small. Combine and adjust them.

| Request | Options |
|---|---|
| final height | `meters: 1.6` woman, 1.75 man, 1.5 teenager, 1.2 child: soles to top of the head without hair. Doors are 2.15 high, more in `../../core/scale.md` |
| tool, weapon, staff in the hand | **both** `hold: 'R'` (only closes the hand) **and** the object: `add: [{ on: 'hand.R', parts: [...] }]`. Handle .06-.08 thick, heads .3-.5 large, or they vanish |
| thick work gloves | `gloves: { size: .06, cuff: .08, from: 1.35, edge }`, `side` for one hand only. Keep the fingers; `fingers: false` cuts them off |
| gauntlet, bracer | `gloves: { fingers: false, from: 1.3 }` |
| sturdy boots / elegant boots | `loose: .07, heel: .05, top: 1.5, straps: [.6, 1.1]` / `loose: .02, heel: .13, top: 1.9` |
| ponytail, twin tails, bun, topknot | `hair: 'tied'` with `tie: 'high'`, `'twin'`; bun: `tail: false`, topknot: `tie: 'top', tail: false` |
| long coat | `jacket` with `hem: 4.4` plus `skirt: { open: .4, hem: 2, top: 4.45, flare: .4 }` in the same color, `edge`, `lining` |
| dress | `top` and `skirt` in the same color, `belt` at the waist |
| robe | long `skirt` with `hem: .5, flare: .35`, `top: { sleeve: 1.8, flare: .15 }` |
| armor touches | `pauldron`, `gloves` with `fingers: false`, `edge` in metal color, metal boxes or lathes in `add` |
| old | `age: .9` (drawn lines; .4 middle-aged), gray or white hair, `eyes: 'gentle'`, `face: { eyeH: .75 }` |
| beard, mustache | `beard: 'long'`, `'full'`, `'short'`, `'goatee'`, `'mustache'`; `beardColor` |
| grumpy, stern, villain | `mouth: 'frown'`, `eyes: 'sharp'`, `face: { eyeH: .8, brow: 1.8, browTilt: .015 }` |
| colored strand, two-tone hair | `streak: { color, at, width }`: whole locks in another color. `at` is required, in degrees around the head: 0 middle of the forehead, + the character's left, - the right, 90 above the ear, 180 the back or ponytail; `width` in degrees, from one lock to half the head; `mirror: true` both sides; a list for several. `hairTip` colors the ends |
| hair length | `hairLength`: `bob` .5 to .7 (stops there), `long` 1.1 to 2.2, `tied` .8 to 1.8 |
| hair combed back, bald | `bangs: 'none'`; `hair: 'none'` |
| hair behind the ear | `tuck: 'L'`, `'R'` or `'both'` with `long` or `bob`: shows the ear, frees the profile, good place for a clip or earring |
| small or strong chin | `face: { chin: .4 }` soft and set back; `1.6` strong, with `taper: 2.5` for a sturdy man |
| hat, glasses, animal ears, bag, weapon | `add` with simple shapes; places are listed under "Objects" |
| swimmer, surfer, beach | `bikini` + `briefs` + `sarong`, or `suit`; `shorts` with `print` and nothing above. Scene: `../effects/GUIDE.md`, stage `beach` |
| shirtless fighter, sumo, merman | leave out `top`; add belt, wraps, strap, necklace, or the chest stays empty |
| superhero, diver, dancer | `suit` with `sleeve: 1.8, leg: .7, neck: 6, stripe`, then belt, boots, gloves, cape |
| archer | `{ item: 'longbow' }` + `hold: 'L'`, a quiver on the back, one long glove |
| scarf, bandana at the neck | `scarf` in a color that differs from the garment below |
| glowing thing | a part with `glow: true` |
| points forward, raises the staff, arms on the hips | `poses: { command: { L: 'staff', R: { arm: 'forward', hand: 'point' } } }`: a clip, see below |
| tail, tentacles, animal legs, wheel instead of legs | `legs: false` and `limbs`: `../../human/hybrids.md`. Everything else in this guide stays valid |
| tail or antennae besides legs | `limbs` alone (with bones), or a stiff `tube` on `hips` in `add` |

## Body: `body`
Two bases, `male` and `female`, and sliders as in a character editor: `body: { base: 'female', type: 'athletic', hips: 1.1, bust: .8 }`.
1 = normal, .8 clearly less, 1.2 clearly more. Move three to five of them by .1-.3. Clothes, belts and bones follow.

Sliders: `weight muscle shoulders chest bust waist belly hips glutes thighs calves arms neck handSize footSize torsoLength legLength armLength`.
Types (ready sets, your sliders win): `average slim athletic muscular curvy heavy stocky lanky elder teen child`. `teen` and `child` have a fixed neutral trunk; `bust`, `hips` and `glutes` cannot be set there. Recipes per kind of person: `../../human/torso.md` section 0.

## Body without clothes
No garment is required. Below the clothes lies one smooth, closed body, and whatever `wear` leaves open shows skin without a seam. Bare chest: leave out `top`. Barefoot: leave out `boots`.
**To make a garment from scratch, `--bare 1` is useful:** it builds only the body. Then grow the garment on it with `dress` ("Own shapes", below).
`bodyLines: false` removes the drawn lines (collarbone, navel, chest) on bare skin. Types `teen` and `child` always wear a top and trousers, shorts or a skirt.

## Hands: `hands`
`hands: { L: 'open', R: 'fist' }` sets the built-in pose. Poses: `relaxed open flat splay fist grip point peace three four thumb-up ok pinch rock call claw`.
Single fingers, 0 straight to 1 closed: `{ pose: 'fist', index: 0 }`, also `thumb middle ring pinky spread`. `hold: 'R'` closes the hand around a handle.
Every rigged character also carries **all poses as animation clips**: `hand.L|fist`, `hand.R|point` ... In the game play one per hand over the walk or attack. Look at one: `node <skill>/scripts/preview.mjs hero.glb x.png --views "front@hand.R" --clip "hand.R|fist"`. More: `../../human/hands.md` section 7.

## Arm poses: `poses`
The mesh is built with the arms at the side, as a game needs it. A requested gesture becomes a clip and is shown in the review picture:
`poses: { command: { L: 'staff', R: { arm: 'forward', hand: 'point' }, head: [0, -15, 0] } }` makes `pose|command`.
Arms `L`, `R`: `forward up side staff hip chest raise down`, a point `[x, y, z]` for the wrist, or `{ arm, hand }`. What the hand holds stays upright. Other bones take degrees around x, y, z.

## Movements: `moves`
Stand, walk, run, jump, attack, hurt, death are in the file as clips (`move|walk` ...), made for this body. Decide how this person moves:
`moves: { weight: 1.3, posture: -.5, walk: { arms: .6 } }`: `weight` (heavy, light), `posture` (-1 bent, 1 proud), `speed`, `stride`, `width`, `arms`, `sway`, `bounce`; 1 = normal. Examples and use in the game: `../../human/movement.md`.

## Moving face
Every person has shape keys on the mesh `face`, each from 0 to 1, with the names of the VRM standard:
| Group | Keys |
|---|---|
| eyes | `blink` `blinkLeft` `blinkRight` |
| feelings | `happy` `angry` `sad` `relaxed` `surprised` |
| speech | `aa` `ih` `ou` `ee` `oh` |
| direction of the eyes | `lookUp` `lookDown` `lookLeft` `lookRight` |

- Clips for use without code: `face|blink` and `face|talk` (loops), `face|happy` ... (stills). They only touch the face, so they run together with any movement.
- Half strength is a mild feeling (`happy` .4 is a smile with open eyes). One feeling at a time; speech and direction add to it.
- `happy` closes the eyes and `relaxed` half closes them: stop blinking while they are above .3, or the lids go too far.
- Look at them: `node <skill>/scripts/preview.mjs hero.glb x.png --style toon --views "front@head@face|happy,q@head@face|angry*.5,side@head@move|walk~.3+face|aa"`. `*` sets the strength, `+` adds clips or keys.
- **A new expression** is one entry in `FEEL` of `expressions.js`: lids (`up`, `low`), `brow: [inner, outer]`, `mouth` (a shape from `MOUTH`), `jaw`. Start from the nearest one and look at it from front, three-quarter and side.

## Hair and cloth that swing: `swing`
Long hair, ponytails, skirts, coats, capes and hanging panels (`tails`) get their own bones by themselves. The clips `move|...` move them, `swing|breeze` is wind for a standing person or a pose. Short hair, trousers and tops get none.
- `swing: { hair: 1, cloth: 1, breeze: 1 }`: 0 stiff, 1 normal, 2 very loose. Heavy leather or armor cloth `cloth: .4`, silk `cloth: 1.6`. `swing: false`: no extra bones, skirts follow the thighs.
- Own meshes from `extra` join in when their name is `skirt`, `cape` or `tails` and no bone is given to `put`.
- **Animations from elsewhere** (Mixamo ...) do not know these bones: connect spring bones (`../../core/game-ready.md`, Swinging bones) or build with `swing: false`.

## Heights and positions (in head heights)
Crown 7, head center 6.5, chin 6, neck 5.9, shoulder 5.6, chest 5.1, waist 4.5, hips 3.9, crotch 3.5, knee 2, ankle .4. Along the arm: 0 shoulder, 1 elbow, 2 wrist. The character's left is +x, front is +z.

## Wardrobe
All need `color`, none is required. Lengths `hem`, `top`, `y`, `to` are heights from the table above. Two of a kind: add a digit (`belt2`).

| Garment | Main options (default) |
|---|---|
| `top` | `neck` (6.0 high, 5.7 wide open), `sleeve` (none = armhole with the `edge` around it; .5 short, 1.1 elbow, 1.8 long), `flare`, `loose` (.03), `edge`, `stripe` |
| `tights` / `trousers` | trousers: `loose` (.05; .1 baggy), `to` = height where they end. **Leave `to` out with boots**: they tuck in. 2.3 ends at the knee, 2.9 shorts; everything below shows skin |
| `bikini` | `style`: `halter` (tied behind the neck), `band` (no straps), `sport` (wide straps; also a sports bra or crop top), `edge`, `strap` color |
| `briefs` | swim briefs, bottom of a bikini or of armor: `high` (0 short legs, 1 normal, 1.3 high at the side), `top` (upper border), `edge`, `stripe` |
| `suit` | one piece, close to the skin: swimsuit, leotard, wetsuit, hero or space suit. `sleeve` (none; .5, 1.8), `leg` (none = cut like briefs; 2.6 above the knee, .7 long), `neck` (5.45; 6 closed), `back`, `edge`, `stripe` (color of the sides) |
| `shorts` | wide, with room at the hem: `to` (2.72; 3.1 short, 2.1 below the knee), `loose` (.1), `waist`, `hem`, `cord` colors, `print: ['#..', '#..']` flowers all around, or `print: { kind: 'flower', colors, leaves }`, `kind` also `dot`, `star` |
| `sarong` | cloth knotted at the hip, open over one thigh: `hem` (2.12), `side` (`'L'`), `flare`, `edge`, `lining`, `bands` |
| `skirt` | `hem` (2.2, at the knee; .5 = floor), `flare` (.3), `pleats` (0; 14-20, with darker folds), `point` (zigzag hem), `open` (.4 = open front, a coat skirt), `tail` (longer back), `lining`, `edge`, `bands: [[from, to, color]]` |
| `jacket` | `hem` (needed; 4.7 cropped, 4.0 hip: hangs over a closed skirt), `open: [hem, collar]` half gap (.1, .3), `sleeve` (1.8), `flare`, `loose` (.055), `sleeveBand: [from, to, color]`, `lining`, `edge` |
| `collar` | `height` (.3), `gap` (.5), `spread`, `lining`, `edge` |
| `apron` | `hem` (2.6), `width` (1.15; 1.8 wraps the sides), `bib` (true), `bibWidth` (.25), `tie` color, `pockets: [[side -1..1, height 0..1]]`, `over` (.09; raise above a jacket or skirt) |
| `cape` | lies on the shoulders, closed by a clasp: `hem` (2.2), `gap` (1.75 back only; 1.3 reaches the upper arms), `flare`, `over` (.07; .12 above a jacket), `clasp` color or false, `lining`, `edge` |
| `tails` | `list: [[angle, half width, top, length, spread]]`, angle 0 front, 3.14 back |
| `belt` / `strap` | belt: `y` (4.42), `width`, `tilt`, `buckle`, `pouch: [[angle, size]]`, `over` (.05; .1 above skirt or apron). strap: across the chest |
| `gloves` | `side` (both, L, R), `size` (.012; .045 heavy work glove; above .02 neighboring fingers join, fine for a mitten or fist, not for `peace`), `cuff` (0; .06), `from` (1.72; 1.3 long), `fingers: false`, `edge` |
| `boots` | leave the garment out for **bare feet**. `top` (1.7; .8 ankle), `heel` (.1; .05 flat), `loose` (.03; .07 sturdy), `straps: [heights]` with `strapColor`, `cap` toe color, `sole`, `edge` |
| `scarf` | wrapped around the neck with a hanging end: `length` (1), `side` (1 left, -1 right, 0 two ends down the back), `ends: 2`, `edge`, `over` (.03; .1 above a jacket or collar) |
| `bow`, `pauldron` | bow: ribbon on the chest, `y`, `length`, `gem`. pauldron: left shoulder |

Above a skirt or a jacket raise `over` of belt, apron, strap until nothing shows through (typical .1 above a skirt, .12 above a jacket).
`pockets: [[-.45, .3], [.45, .3]]` means: 45% toward each side, starting 30% down from the waist.

Character options besides the template: `shineAmount` (0-1 strength of the hair highlight, .15 for dark hair), `shine: false`, `blush` (soft cheeks and lids; a color, `false`, or `'lines'` for three drawn strokes), `lashes: false` (no points, faint blush), `liner` (colored outer eye corner: `true` = warm red, or a color; off by default), `lash` (lash color), `ears: false`, `arm` (angle of the arms, 36),
`head` (head size, 1.06; 1.15 younger).
`face` defaults: `cheek` 1, `taper` 2, `point` .66, `nose` 1, `eyeX` .181, `eyeY` -.15, `eyeW` 1, `eyeH` 1, `tilt` 0 (degrees), `browY` .155 (above the eye center), `brow` 1 (thickness), `browTilt` 0 (+ stern, - worried, up to .02), `mouthY` -.376, `mouthW` 1, `chin` 1 (forward in profile, .4 to 1.6). Leave positions alone; change sizes by 10-25%.

## Objects: `add`
Build them from simple shapes: `{ on, at, turn, scale, upright, parts: [ { shape, size, at, turn, color, metal, glow, flat }, ... ] }`. Parts are placed in the object's own axes, then the whole object moves. A single shape needs no `parts`.

| Shape | Needs | Good for |
|---|---|---|
| `box` | `size` [width, height, depth], `round` | hammer head, book, bag, badge |
| `ball` | `size` [w, h, d] | knob, gem, pompom, flat plates |
| `cylinder`, `cone` | `size` [diameter, height] | handle, bottle, spike |
| `ring` | `size` [diameter, thickness], lies flat; `turn: [90, 0, 0]` faces front | hat band, bracelet, halo, lens frame |
| `lathe` | `points` [[radius, y], ...] bottom to top; `flatten: .3` | hat, blade, vase, shield |
| `tube` | `points` [[x, y, z], ...], `size` [thickness, at the end] | tail, curved horn, rope, handle, tentacle |

`on` is the bone it follows: `head`, `neck`, `chest`, `spine`, `hips` (origin in the middle of that part, +y up, +z front, +x the character's left), or `hand`, `forearm`, `upperarm`, `thigh`, `shin`, `foot` with `.L` / `.R` (origin at the joint, same axes).
Colors that glow: `glow: true` (exported as emissive; the engine's bloom does the rest). `flat: true` is unlit without glow. `mirror: true` doubles an object on head or trunk.
Sizes to keep in mind: head surface x ±.37, front z +.35, back -.42, top +.5, hair adds about .1. Chest front z about +.4, back -.36 (women) to -.4 (men), side .47 to .57; waist front +.36, back -.2; hips side .6. Each piece must sink about .02 into its neighbor. Body sliders move these surfaces, so look at the side view.

**Where things sit** (`at`, `turn` for `on`): hat `head` [0, .36, -.065], inner radius .48. Ears, horns `head` [±.27, .47, 0], leaning out 16-28 degrees. Lens frames `head` [±.181, -.15, .375], turned ±12. Band around the hair (headband, goggles, crown, blindfold pushed up): one entry on `head` at [0, .2, -.04], `turn: [-14, 0, 0]`, with a `lathe` as the band, inner radius .52 (`tied` hair: .47 and z .01), `points: [[r, -.045], [r + .025, -.045], [r + .025, .045], [r, .045]]`; what sits on it goes into the same `parts`, in front at z = r + .02 (a round lens: `cylinder`, `turn: [90, ±16, 0]`, x ±.16). Backpack `chest` [0, -.12, -.5] for a depth of .3. Quiver `chest` [-.08, -.02, -.46], `turn: [0, 0, -28]`. Side bag `hips` [.66, -.12, -.02], `turn: [0, 80, 0]`. Shield `forearm.L` [.46, -.31, .04], `turn: [0, 0, -54]`, with a peg behind it that reaches the arm: `cylinder` [.12, .22] at [0, -.1, 0]. Tail `hips` from [0, -.02, -.28].
Four worked examples in `items.js`, one for each way an object meets the body: `longbow` (grip in the fist), `lantern` (groups and glow), `straw-hat`, `glasses`. Use them as `{ item: 'lantern', colors: ['#..'] }` or copy the nearest into `parts` and change it.

**Long handles** are gripped near the middle: center of the shaft at y 0 to .6. With the shaft only above the fist, a staff or trident stands far above the head.

**Hands are different:** the origin is the grip and +y leaves the fist on the thumb side. In the rest pose (arms hanging) a sword, staff or hammer therefore points **forward**; that is correct for a game character.
It rises when the elbow bends, so **judge held objects in the walking pose row**. Do not attach them to the hips to make them look upright: they would stay behind. `upright: true` makes an object vertical in the rest pose only, for statues.

## Own shapes: `extra`
```
extra: ({ B, K, put, cloth, panel, band, lathe }) => {
  // put(name, mesh, kind, bone). kind: cloth | metal | skin | flat (unlit) | hair. bone as above
  const over = d => (x, y, z) => B.clothed(x, y, z) - d;          // surface around the dressed trunk: .036 lies on a shirt, .09 on a jacket
  const front = (x, y, d) => K.project(over(d), [x, y, 1.5], [0, 0, -1])[2]; // z of that surface, seen from the front
  // sash: strap through rough points, moved onto the surface
  put('sash', band(over(.036), [[-.3, 5.7, .1], [0, 5.1, .4], [.35, 4.5, .2]], { w: .06, color: '#c8443c' }), 'cloth', 'chest');
},
```
**A garment of your own: `dress`.** It grows a layer on the bare body; `keep` says where it stays (0 or more = cloth). It bends with the body and hides the skin below. Nothing else is needed:
```
wear: {},
extra: ({ dress, print, B }) => {
  // one-shoulder tunic. x, y, z in head heights; arm: 0 on trunk and legs, else the place along the arm (1 elbow, 2 wrist)
  dress('tunic', { over: (x, y, z) => .03 + .1 * Math.max(0, 4.4 - y), low: 2.8, high: 5.95, color: '#7a4a8c', edge: '#e2b04a',
    keep: (x, y, z, arm) => Math.min(y - 3, arm ? .3 - arm : 1, 5.45 + .9 * x - y) });
},
```
`over`: distance from the skin (.022 tight, .06 loose), a number or a function: growing toward the hem makes it swing. `low`, `high`: height range to search. `keep` is the smallest of all borders: `y - 3` hem at 3, `6 - y` neck, `.5 - arm` sleeve length, `Math.abs(x) - .1` open in front (with `z > 0 ? ... : 1`), `x` only the left half. Also `lining`, `thick`, `paint`. Between the legs it follows each leg; for a cloth that hangs across use `skirt` or `sarong`.
`print(field, [[x of the axis, angle, height, radius, number of the color], ...], { colors, kind, leaves })` lays flowers, dots or stars on a surface, for example `print((x, y, z) => B.close(x, y, z) - .022, [[0, 0, 5.1, .15]], { colors: ['#ffc24a'], kind: 'star' })`.

`cloth(field, { lo, hi, keep, color, edge })` grows a garment from `B.clothed` (trunk as cloth lies on it; the bare `B.torso` would sink into the `top`), `B.armF`, `B.legF`, `B.lower`, `B.handF`: see any entry of `WEAR` in `figure.js`. More recipes: `../cookbook.mjs`.
Extra hair locks: `locks: [{ p: [[x, y, z], ...], w: .1 }]` in head space (center 0, chin -.5).

## Problems
| Symptom | Fix |
|---|---|
| Profile without an eye | side locks too far forward: own `locks` stay at z below .17 at eye height |
| Same body as every other character | `body` still average: type plus three sliders |
| Looks like a plain mannequin | no memorable thing, no large shape, nothing lies over anything: back to the plan, `../../core/design.md` |
| `MUST FIX hidden` | an object lies inside clothes, hair or body: move `at` outward until it only sinks in a little, or make it larger |
| `MUST FIX layer` | two garments pass through each other at that height: change `loose`, `flare` or `hem` as the line says |
| `CONSIDER color` | neighbors of nearly the same color melt together: one clearly lighter, or both exactly equal |
| Lower layer shows through | raise `over`, or `loose` of the outer garment |
| Object floats or sits wrong | look closer: `node <skill>/scripts/preview.mjs hero.glb x.png --style toon --views q@hand.R@pose,front@head,side@head` and change `at` by the visible distance (a head is 1) |
| Too many triangles | the budget counts the model without contour (50-80k is usual, 80k the limit). `--quality .8` lowers hair, face and limbs a little; long hair (20k) and suckers cost the most. `--line 0` drops the contour mesh if the engine draws its own |
| "body stretches when ... moves" (own meshes from `extra`) | give the bone as fourth argument of `put`, or keep arm bones away from trunk and hips |
| Eyes sink below the cheek or lids overlap | two keys close the eyes at once: see Moving face |
| Bare skin below a skirt in a jump or fall | add `tights`, or `shorts` with `to: 3.1` and `loose: .03`, below the skirt |
| Leg shows through a skirt in a run | more `flare`, or a slit (`open`); `swing: { cloth: .6 }` calms it |
| Needs real physics in the game | the bones are ready: `../../core/game-ready.md`, Swinging bones |
