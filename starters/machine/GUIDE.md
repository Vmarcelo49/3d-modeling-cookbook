# Machine builder: vehicles, weapons, devices

Turns a list of parts into a clean hard-surface model with painted panels, lights, contour and separately movable parts (wheels, trigger, propeller).
The main part is a **blueprint**: you give two or three outlines, the builder carves the solid that fits all of them.

## Steps
1. Write one line each: which outline makes the object recognizable, which feature you exaggerate, three colors.
2. Start from the nearest finished example and make it your own file:
   `node <skill>/starters/machine/build.mjs --copy car my-car.js`
   Vehicles: `car`, `pickup`, `boat`, `spaceship`. Weapons: `sword`, `greatsword`, `axe`, `pistol`, `blaster`.
3. **Redraw the outlines of the main part first.** Changing only colors gives the same model again.
4. `node <skill>/starters/machine/build.mjs my-car.glb my-car.js` (5-20 s, from any folder; runs the checks, writes `my-car-review.png`)
5. Open the picture, judge the outline, then fix MUST FIX and every "no". Two to four rounds.

## Size
Real meters: car 4.3 long and 1.2-1.5 high, pickup 5.2 x 1.9, sword 1.0. More in `../../core/scale.md`. The view "scale" shows the model beside a gray person and a door.
Top level `person: 1.2` shrinks the finished model for characters of that height (chibi); write all parts as for 1.65.

## Axes
Meters. **+z front** (hood, bow, muzzle), +y up, left is +x. Vehicles are put on the ground automatically.
Weapons: the origin is the middle of the grip. Melee: blade toward +y, edge toward +z. Firearms: muzzle toward +z.

| Outline | Points | Remember |
|---|---|---|
| `side` | `[z, y]` | whole outline, in order around the shape |
| `top` | `[z, x]` | only the left half, x >= 0, from nose to tail; mirrored |
| `front` | `[x, y]` | only the left half, x >= 0; mirrored |

A third number in a point is its own corner radius: `[2.1, .5, .2]`. `r` is the radius for all others: .1 for soft cars, .02 for tools.
An outline cuts everywhere along its axis. A cabin on a body is therefore a second outline in `join`, not a bump in `front`.

## Parts
Every part: `type`, `name`, `color`, `at: [x, y, z]`, `turn: [x, y, z]` degrees, `scale`, `mirror: true` (second copy on the other side), one of `metal`, `glass`, `glow`, `flat`.
`group: 'wheel-front', pivot: [x, y, z]` makes a separate part that an engine can turn around the pivot; with `mirror` it becomes `.L` and `.R`.

| Type | Use | Options |
|---|---|---|
| `hull` | bodies, cabins, wings, stocks, guards | at least two of `side`, `top`, `front`, or one plus `width`; `r`; `round` (softness of edges); `join: [{ outlines, blend }]` adds; `cut: [{ outlines }]` or `cut: [{ wheel: [z, y, radius], from: x }]` removes (`from` = distance from the middle, so that the wheel arch only bites the outer sides); `hollow: { wall: .1, floor: .97, from: -2.5, to: -.7 }` digs out the inside from above, down to height `floor`, only between z `from` and `to` (truck bed, boat, open cockpit); `paint`; `marks` |
| `blade` | blades, fins, flags, plates | `side`, `thick`, `bevel` (width of the ground edge), `edge` (its color), `blunt: true`, `marks` |
| `wheel` | wheels | `radius`, `width`, `rim` (.68), `spokes`, `color` (rim), `tire`. `at` = wheel center |
| `box` `ball` `cylinder` `cone` | details | `size` [w, h, d]; cylinder and cone [diameter, height], standing |
| `ring` | wraps, buoys, nozzles | `size` [diameter, thickness], lying flat |
| `lathe` | barrels, engines, grips, pommels | `points` [[radius, y], ...] bottom to top. `turn: [90, 0, 0]` makes +y point to the front. A `cone` points up, `turn: [180, 0, 0]` makes an ice cream cone. Open muzzle or pipe: let the outline come back inside: `[.05, .3], [.04, .3], [.03, .1]` |
| `tube` | rails, legs, handles, cables | `points` [[x, y, z], ...], `size` [start, end thickness] |

**`paint`** colors the surface itself (no new geometry): `{ view: 'side', shape: [[z, y], ...], color }`. Without a limit it goes through the whole body, both sides included. `x: [.5, 3]` = left side only. Limit it with `x: [from, to]`, `y`, `z`, or `facing: 'up' | 'out' | 'front' | 'back'`. Use it for windows, stripes, lower body, wing tips. Later entries cover earlier ones.
**`marks`** lie on top: lights, panel gaps, handles, plates. `shape`, `circle: [a, b, radius]` or `line: [[a, b], ...]` with `w`; `glow: true` for lights. `view: 'side' | 'front' | 'back' | 'top'`; they appear on both sides by themselves (no `mirror`), `one: true` for a single one, for shapes across the middle too.

## Design rules
- **Large, medium, small** about 70 / 25 / 5 percent of the surface. One clear main body, a few attached parts, small details only near points of interest.
- **Exaggerate one thing**: wheels +20%, a longer nose, a broader blade, a thicker barrel.
- **Slope the lines.** Nothing of a sports car, ship or plane is exactly horizontal or vertical; tractors and trucks may be boxy.
- **Dark base, light top.** Dark underside, glass and rubber give weight. Glass: dark blue-gray with rounded corners, a little smaller than the body around it.
- Every attached part needs a foot, arm or bracket that sinks into the body.
- Cartoon firearms: chunky, wide bodies, large muzzle, rounded corners, bright colors, few details. No real models or brands.

## Recipes
| Object | Start and changes |
|---|---|
| van, truck, bus | `car`: `side` as a box with a short hood, `r: .15`, cabin as `join` with nearly upright windshield; pickup: start from `pickup` |
| off-road car | `pickup`: wheel radius .5 and everything else .1 higher, shorter bed or closed back, spare wheel at the back (`turn: [0, 90, 0]`), bumper boxes |
| race car | `car`: height .9, narrow nose in `top`, open wheels outside the body, front and rear wing as `hull` with `width` |
| motorcycle | two `wheel` at x = 0 (no mirror, `axle: 0`), frame from `tube`, tank and seat as small `hull`, handlebar `tube` |
| tractor, tank | rear wheels twice the front / two long `hull` tracks with wheels as `marks` circles, turret as `group: 'turret'` |
| speedboat, sailboat, ship | `boat` without cabin, lower `side`, pointed `top` / mast plus `blade` sails (`blunt: true, metal: false`) / longer hull, several `join` decks |
| plane, helicopter | `spaceship`: round `front`, straight wing `hull`, propeller `group` / short body, tail as `join`, rotor blades as thin boxes in one `group` |
| cargo ship in space, flying saucer | boxy `hull` with containers / one `lathe` body, glass `ball` dome |
| dagger, katana, rapier | `sword`: scale the blade; one-sided curve in `side`; `bevel` .01 and a ring guard |
| pirate or fantasy gun | `blaster` or `pistol`: funnel muzzle as open `lathe`, curved wooden `hull` stock, brass `ring` bands, no magazine |
| serving hatch, open window | a `box` cut: `cut: [{ side: [[z, y], ...], from: .8 }]` makes a real recess on both sides; dark `paint` with `x: [.5, 3]` is enough for one side. Counter and awning are thin `box` parts that sink into the wall |
| hammer, mace, spear | `axe`: head as `hull` with `width` .16-.25, so heavy that it is a third of the total length / `ball` with cones / long `tube` and small `blade` |
| shotgun, revolver, cannon | `blaster`: longer `lathe` barrel, wooden `hull` stock / `pistol` with a drum `cylinder` / large `lathe` on a frame with `wheel` |

## Problems
| Symptom | Fix |
|---|---|
| "outlines do not overlap" | two views disagree: the `side` and `top` must share the same z range, `side` and `front` the same y range |
| Body is a plain box | `front` is a rectangle: narrow it toward the top and bottom; round `top` at nose and tail |
| Wheel shows through the hood | the body above the wheel must be higher than wheel center y + cut radius |
| Window or stripe missing | shape outside the body in that view, or `x`, `y`, `z` limits too tight |
| Paint appears on a wrong surface too | add a limit: `facing`, or `x: [.5, 2]` for side windows |
| Crumbs, broken tips | outline thinner than 3 grid cells there: thicken it or set `cell` smaller |
| Too many triangles | `--quality .8`, fewer rings, larger `cell` on small parts |

Background and measurements for any tool: `../../objects/vehicles.md`, `../../objects/weapons.md`.
To put a weapon into the hand of a figure: attach the file to the bone `hand.R` in the engine; the origin already lies in the grip.
Not included: physics, suspension, cockpit interiors, damage states.
