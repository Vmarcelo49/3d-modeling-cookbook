# Movements for people: stand, walk, run, jump, attack, get hurt, die

Every rigged person of `anime-figure`, `human-figure` and `toy-avatar` already carries these clips. They are calculated for its own legs, arms and weight,
so a short heavy ogre and a tall thin thief do not walk alike, and standing feet stay where they are. Do not animate bone by bone: change settings.

| Clip | Loop | Notes |
|---|---|---|
| `move\|idle` | yes | breathing, the weight moves from side to side |
| `move\|walk`, `move\|run` | yes | on the spot; `extras.speed` = meters per second the game has to move the character |
| `move\|jump-start`, `move\|jump-air`, `move\|jump-land` | air | crouch and push off, fall, land. The feet leave the ground at `extras.leave` seconds; the game moves the character up and down |
| `move\|attack` | no | a blow with the hand that holds something (`hold`), without `hold` a punch. It hits at `extras.hit` seconds |
| `move\|hurt` | no | starts with the blow |
| `move\|death` | no | falls on the back; the last moment is the resting pose |

Animals have their own (idle, walk, run, flight; no attack, hurt or death yet): `../starters/creature/GUIDE.md`, Movements.
Without legs (`legs: false`) there are only idle, attack and hurt, and the limbs have `limbs|sway`.

Hair, skirts and capes of the anime builder swing along in every clip (`swing`, `../starters/anime-figure/GUIDE.md`).

## 1. Settings
In the character file. A setting holds for all movements, or for one of them:
```
moves: { weight: 1.3, posture: -.5, walk: { arms: .6, sway: 1.5 }, attack: { style: 'punch' }, jump: false }
```
| Setting | Range | Effect |
|---|---|---|
| `weight` | .5 to 2.5 | heavy: slow, wide, rocking. Light: quick, narrow. Starts from the body slider `weight` |
| `posture` | -1 to 1 | -1 bent forward, 0 upright, 1 chest out |
| `speed` | .4 to 2 | faster steps and longer strides |
| `stride` | .5 to 1.4 | length of the steps |
| `width` | .3 to 2.5 | distance between the feet |
| `arms`, `sway`, `bounce` | 0 to 2 / 2.5 | swing of the arms, hips from side to side, up and down |
| `attack: { style }` | `slash`, `punch` | |

`false` leaves a movement out; `jump` means all three parts. `moves: false`: none. `human-figure`: `--moves '{"weight":1.4}'`.

Decide it like the body, from who the person is:

| Person | Settings |
|---|---|
| ogre, armored giant | `weight: 1.8, posture: -.6` |
| thief, scout | `weight: .7, speed: 1.15` |
| proud noble, officer | `posture: .5, walk: { sway: .5, bounce: .6 }` |
| old or tired | `speed: .6, posture: -.7, stride: .7, arms: .5` |
| cheerful child | `weight: .7, walk: { bounce: 1.8, arms: 1.4 }` |
| sneaking | `walk: { speed: .6, posture: -.8, arms: .3, width: 1.4 }` |

## 2. Check
The build stops nothing here, so read the lines of the check: a loop that jumps, a standing foot that slides, a body that sinks into the ground are `MUST FIX`.
The review picture has a row with movements. More moments, `~` = part of the length:
```
node <skill>/scripts/check.mjs hero.glb --moves 1
node <skill>/scripts/preview.mjs hero.glb walk.png --views "side@move|walk~0,side@move|walk~.12,side@move|walk~.25,side@move|walk~.37,front@move|walk~.1"
```
Look for cloth stretched between the legs, legs through a skirt, arms through the trunk, held objects through the body. Causes are in the garment or the object, not in the movement: more `flare`, a slit (`open`), a smaller object.

## 3. In the game
- Move the character with `extras.speed` (three.js: `gltf.parser.json.animations[i].extras`). Faster character: play the clip faster by the same factor, or the feet slide.
- Crossfade .15-.25 s between idle, walk and run; walk to run with the same phase (both start with the left heel). .05 s into `hurt`.
- Jump: `jump-start` once, from `leave` on move up, `jump-air` until the ground is near, `jump-land` once.
- Fingers are never in these clips. Play `hand.L|fist` and `hand.R|fist` with a punch (`hands.md` section 7).
- Long hair (up to about a tenth of a meter), hanging cloth and hats may go below the ground in `death` (`extras.soft`, in meters); let a hat fall off or lay the body on soft ground if it shows.
- A gesture while walking: `pose|...` as a layer for the arms only.

## 4. A movement that is missing
`starters/moves.js`: a movement is a function from time to a state (hips, trunk, head, arms, feet; listed at `REST`), and `solve` finds the bones for any body. Add it to `MOVES` and `NAMES`, start from a similar one,
and name only what changes. Order for good motion: feet first, then hips, then trunk, arms last. Anticipation before a blow, a short hold at its end, a slower way back.

Known limits: hair, skirts and capes swing by a calculated curve, they do not react to the ground or to each other; one style per movement; no turning, climbing or swimming.
The curves of trunk and arms (`moves-data.js`) were measured on the Universal Animation Library by Quaternius (CC0).
