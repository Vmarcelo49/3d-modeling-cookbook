# Effects builder: water, wind, rain, auras

Moving effects as shaders and particles, all in one file, `fx.js`, for three.js (tested with r128 and r180). They cannot be stored in a `.glb`: the model stays a `.glb`, the effect is code that runs in the game.
`build.mjs` puts them on a test stage, photographs six moments and writes a page that moves.

## Steps
1. Say in one line what the player should understand at once: "this hero is poisoned", "the sea is calm and warm".
2. Quick look with your model: `node <skill>/starters/effects/build.mjs hero-fire.html fire --model hero.glb`
   Own scene: `node <skill>/starters/effects/build.mjs --copy anime-beach my-scene.js`, change it, then `node <skill>/starters/effects/build.mjs scene.html my-scene.js`
   Examples: `beach-day`, `anime-beach`, `real-lake`, `mirror-pond`, `storm-sea`, `toxic-swamp`, `lava-lake`, `snow-field`, `windy-meadow`, `rainy-yard`, `fire`, `ice`, `electric`, `poison`.
3. Open `scene-review.png`, fix every MUST FIX and every "no", build again. Two rounds are usual.
4. Give the user the `.html` (drag to turn, wheel to zoom, slider for the strength of an aura) and, for a game, `fx.js` with the lines from "In the game".

`--help` lists all options with their normal values. `--bench 1` measures what each effect costs on this computer.

## Scene file
```js
module.exports = {
  stage: 'shore',            // beach (sand, the sea behind the people, sun in their faces) | shore (grass bank, rocks, jetty; seen from the water) | sea (open water) | swamp (shallow water, islets, bare trees) | meadow | yard (hut, road, crates) | plain (empty floor, for characters)
  look: 'anime',             // anime | real: applies to every effect and to the light
  sky: 'day',                // day | sunset | overcast | night, or own: ['#07130f', '#2f5a3c', '#b9f5c0', [-.35, .6, -.4]] = top, horizon (also the fog), color of the light, where it comes from
  fog: [14, 60],             // begins and ends, meters; good with rain
  wind: { angle: 20, strength: .4 },   // one wind for everything. 0 still, .4 breeze, .7 strong, 1 storm
  water: { }, grass: { }, windLines: true, leaves: { kind: 'petal' }, rain: { amount: .6 }, wet: { puddles: .5 },
  actors: [{ model: 'hero.glb', at: [0, 0], turn: 30, aura: 'poison', options: { colors: ['#5fd63a', '#c9ff5a', '#ffffff'] } }],
  shots: [['eye', 3], ['close', 5]],   // optional: view and second. With `grow` the first two pictures show the aura on its way. plain: front, three-quarter, side, back; other stages: eye, low, high, close, and with actors also front ... back
};
```
Positions `at: [x, z]` are meters; +z points toward the camera. `turn` is in degrees: at 0 the model faces the camera (when it was built facing +z). Models are relative to the scene file. Leave out what is not needed.
`ground: '#6e5a22'` colors the ground of the stage (without it: the `root` color of the grass), `trees: ['#d9731f', '#c9a02a']` colors its trees, `trees: false` removes them, `props: false` removes rocks and jetty. Autumn, snow, desert are made this way. `actors` also takes `y` (height), `scale`, `tilt: [180, 0, 0]` (degrees; here point down) with `sink: .25` (meters into the ground, for a sword that is stuck), `pose` ("upperarm.L:0,0,-40"), `sway: { amount: .3 }` (tree, flag; not for models with a skeleton), `floats: true` (boat rides the waves; `y: -.4` puts the hull 40 cm into the water),
`amount: .5` (aura has reached half the body), `grow: 2` (seconds the aura needs from the feet to the head), `start`.

## People and things in a scene
```js
module.exports = { stage: 'beach', look: 'anime',          // sky, water, clouds, island and gulls are set already; props: false removes the background
  actors: [
    { model: 'mara.glb', clip: 'hello', at: [-.6, 0], turn: 5 },                       // clip: a pose from `poses` of the character file
    { model: 'teo.glb', clip: ['pose|shaka', 'hand.L|open'], at: [.5, -.1] },           // several: a later one wins; 'limbs|sway' keeps moving; 'face|happy', 'face|blink' move the face
    { prop: 'surfboard', at: [1.2, -.2] }, { prop: 'palm', at: [-3.2, -.9], scale: .7 }, { prop: 'umbrella', at: [2.9, -1.9], colors: ['#3a6ea5', '#ffffff'] },
  ] };
```
- **Pose:** write `poses` in the character file (`../anime-figure/GUIDE.md`), build it, name it in `clip`. `pose: "bone:x,y,z;..."` is only for models without clips. Feet are put on the ground by themselves; give `y` for a jump.
- **Touching:** the build prints where the wrists are (`hands teo.glb: wrist L [.89, 1.63, 0]`). Put the board, table or partner there, or move the wrist with a point in `poses`.
- **Clips repeat** on the page, also an attack or a fall: the page shows a moment, it is no game. In `shots` the second counts from the start of the clip: `move|attack` with its `hit` at .34 s gives the blow at `[['hero', .34]]`. `--picture shot.png` saves the first shot alone in 1600 x 900.
- **Composition:** the first picture (`eye`) looks at [0, 1.5, 0] from the front. Lead people at x -.7 to .7, tall things beside and behind them, small ones in front; nothing in front of a face. Own camera: `views: { hero: [x, y, z, look-at x, y, z, lens angle] }, shots: [['hero', 3], ...]`.
- **Props:** `palm umbrella surfboard sailboat`, background `clouds island gulls`. Colors in the order of `--help`. `lie: true` tilts a flat thing with the ground. They are worked examples, not a catalog: build anything else for your scene with the machine builder and add it as `model`.
- Start: `--copy beach-day my-scene.js`, then put the people first in `actors`.

## Options that matter
| Effect | Option | Meaning |
|---|---|---|
| `water` | `shallow`, `deep` | colors. Shallow light and greenish, deep darker and bluer; keep both in one family |
| | `clear` | meters until the bottom disappears: 1 lake, 1.6 anime sea, 4 clear pool |
| | `waves`, `ripple` | wave height in meters (pond .01, lake .05, sea .15-.4, storm 1.2-2 with `wind.strength` .9, which also brings white crests and foam streaks); small ripples 0-.6 |
| | `foam`, `cells`, `light` | amount of foam; density of the light net (2 = finer); strength of light net and glints |
| | `glow` | 0-1: light of its own, also at night: toxic, magic, lava (.8) |
| | `crust`, `crustColor` | 0-1: plates drifting on the surface: cooled lava, ice floes (`'#e8f4ff'`), algae |
| | `flow: [x, z]` | meters per second: river |
| | `see: false` | no bending of what lies below: almost free, for phones and big lakes seen from afar |
| | `mirror: true` | true reflection, draws the scene twice. Only calm water in the center of attention |
| | `size`, `at`, `level` | area, center and height of the water |
| `grass` | `area`, `count`, `height` | about 13 tufts per square meter near the path. Half the count costs nearly half |
| | `root`, `tip`, `gustColor` | `root` = color of the ground, otherwise bald spots show |
| | `above` | grows only above this height (beach) |
| `windLines` | `count`, `length`, `curl` | long white lines with a loop: only in anime look, few (6-16) |
| `leaves` | `kind` | everything that flies: `leaf`, `petal`, `dust`, `ember` (rises), `snow`; `fall` meters per second, negative = rises; `colors` takes three; `size` in meters, normal .11, .065, .03, .045, .03; next to small models also a small `box`: [4, 3, 4] |
| `rain` | `amount` | 0-1: drizzle .3, rain .6, storm .9 with `wind.strength` .7. No rain: leave `rain` out |
| `wet` | `puddles` | 0-1, share of flat ground under water. `wet: false` switches it off |
| `aura` | `colors: [main, second, bright]` | the same effect in another color: green poison, blue fire, red lightning |
| | `density`, `size`, `cover` | more or fewer particles; their size; strength of the pattern on the body |
| | `tint` | 0-1: colors the whole body, .35 = golden, stone or cursed body |
| | `pulse`, `beat` | 0-1: brightens and dims like a heart; beats per second |
| | `skin: false` | particles only |

`skin: { tint, pulse }` inside a recipe are only the normal values of that recipe; `options` win. All aura options go into `options`, next to `aura`, also with an own recipe.

Auras: `fire`, `ice`, `electric`, `poison`, `power` (golden energy), `heal`, `holy` (gold, tinted body), `blood` (curse with heartbeat), `stone` (petrified), `wind` (spirit), `shadow`. Meaning and design: `../../effects/auras.md`.

## Own aura
`aura` also takes a recipe instead of a name:
```js
aura: { colors: ['#5a6a3a', '#a8c46a', '#f2ffd0'], skin: { pattern: 'glow', tint: .3 },
  parts: [['floor', { style: 'glow', size: .5 }], ['orbit', { count: 6, size: .012, rate: .5 }], ['glint', { count: 20, size: .05, rise: .3 }]] },
options: { density: .8 }
```
- `pattern` on the body: `ember` (cracks that glow), `frost` (ice with cracks and snow on top), `shock` (crawling lines), `ooze` (pulsing blobs that run down), `glow` (rim and rising light).
- parts: `flame`, `mist`, `bubble`, `glint` (star), `spark` (flies off), `orbit` (trail circling the body; `jag: 1` = jagged), `arc` (lightning between two points of the body), `crystal`, `floor` (`style`: `glow`, `frost`, `puddle`, `crackle`).
- `size` is a share of the body height: orbit .008-.015, spark .005-.01, bubble .02-.03, glint .04-.06, flame .1-.2, mist .1-.2. Larger ones look like paper cuttings.
- part options: `count`, `size`, `rise` (up, negative = down), `reach` (shares of the body height), `rate` (lives per second), `fall` (negative = rises), `where` (`all`, `low`, `high`, `up` = surfaces facing up, `ground` = ring around the feet), `thin`, `dark: 1` (dark flames).

## In the game
Copy `fx.js` into the folder of the game, next to its own code (it must be delivered with the game). Nothing else is needed.
```js
import * as THREE from 'three';
import { createFX } from './fx.js';
const fx = createFX(THREE, { sky: 'day', wind: { angle: 20, strength: .4 } });
scene.add(fx.sky(), fx.water({ look: 'anime', size: [80, 80], level: 0 }), fx.grass({ ground: terrainMesh, area: [40, 40] }));
fx.sway(tree, { amount: .15 });                 // existing model bends with the same wind
scene.add(fx.rain({ amount: .6 })); fx.wet(scene);   // wet() after the scenery is in the scene

const status = fx.status(hero);                 // hero = gltf.scene; follows skeleton and animation by itself
status.set('fire');                             // creeps up the body in .5 s
status.set('poison', { density: .8 });          // next hit: replaces the fire
status.clear(1.5);                              // cured: fades and is deleted. status.name tells the current one

function frame(ms) { fx.update(ms / 1000, camera, renderer, scene); renderer.render(scene, camera); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
```
- `fx.update` with all four arguments, before `renderer.render`. Without `renderer, scene` there is no foam, no shelter from rain and no grass.
- Several auras at once, or full control: `const a = fx.aura(hero, 'ice', options)`, `a.amount = .5`, `a.to(1, .6)`, `a.to(0, 1, () => a.remove())`. A new `to` replaces the one before, including its last function.
- Scenery moved or added: `fx.rescan()`. Characters are not part of that picture of the ground; for boats and other moving things without skeleton call `fx.ignore(boat)` once.
- Frozen means motionless: stop the animation too (`mixer.timeScale = 0`), half a second after `status.set('ice')`.
- Boat: `water.float(boat, { draft: .4, turn: heading })` every frame (rides and leans; heading in radians). Single points: `water.heightAt(x, z)`. Feet in the grass: `grass.push(0, hero.position)` every frame (0-3).
- Weather change: `fx.setWind({...})`, `rain.setAmount(.3)`, `fx.setWet(.5)`, `fx.setSky('overcast')`. The lights of the scene are yours to change.
- `sway` and `wet` need the standard materials of three.js (Standard, Physical, Toon, Lambert, Phong), not a custom ShaderMaterial. With post-processing on a multisampled target use `water({ see: false })`.
- Test pictures without a window: Chrome with `--headless=new --screenshot`; effects advance at most .1 s per frame, so at a low frame rate they run slower than the clock.
- Materials written for WebGLRenderer; WebGPURenderer needs a rewrite in TSL.

## Cost
Measured at 1920 x 1080 on a laptop with integrated graphics (Intel Iris Xe), where 60 frames per second leave 16.6 ms for everything:
rain with splashes .5 ms, wind lines and leaves under .1, aura 1-2 ms (it draws the body once more), water 4 ms (`see: false`: 1 ms), grass 3 ms for a strip and 10 ms for a full meadow of 28-34 thousand tufts.
Too slow: fewer tufts of grass, then `water.see: false`, then `skin: false` for all but the main characters, then `renderer.setPixelRatio(1)`.

## Other engines
The recipe carries over, the file does not. Layers and numbers: `../../environment/water.md`, `../../environment/wind-rain.md`, `../../effects/auras.md`.

| Here | Unity (URP) | Unreal | Godot 4 |
|---|---|---|---|
| second skin of an aura | extra material on the renderer, or Render Objects feature | Overlay Material | `material_overlay` |
| particles on the skeleton | VFX Graph, sample skinned mesh | Niagara, Skeletal Mesh Location | GPUParticles3D with emission points |
| picture from above | orthographic camera into a render texture, once | Scene Capture 2D, once | SubViewport with Camera3D, once |
| what lies under water | Scene Color + Scene Depth nodes | Single Layer Water, SceneColor | `hint_screen_texture`, `hint_depth_texture` |
| shared wind | global shader property | Material Parameter Collection | global shader uniform |
| grass | instanced draw, or terrain details | Foliage tool, Grass type | MultiMesh |

## Common faults
| Fault | Fix |
|---|---|
| Aura hides the character | `density: .6`, `size: .8`, `cover: .6`; the face must stay readable |
| Effect invisible in daylight | light only adds up on dark places. Choose a darker, saturated main color; bright yellow and white need a dark background |
| Sword or staff vanishes in its flames | `options: { density: .5, size: .7 }` |
| Everything glows equally | one bright color, small; the main color is mid-dark |
| Water looks like blue plastic | `clear` too small, or `shallow` and `deep` too alike |
| No foam at the shore | terrain ends at the water: it must continue below the surface |
| Water stripes repeat in the distance | larger `ripple`, fog, camera lower |
| Rain falls through a roof | roof is a skinned or transparent mesh, or was added later: `fx.rescan()` |
| White crests on a calm lake | `wind.strength` below .5, `waves` below .12 |
| Puddle or floor ring sinks into a slope | floor parts are flat: leave out `floor` on steep ground |
