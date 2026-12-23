# Hands

Hands express as much as faces and are the second place people look. Hand space: 1 = wrist to middle fingertip (about .8 HU, or
hairline to chin). +y to the fingers, +z back of the hand, +x thumb side.

## 1. How much hand?
| Seen | Model |
|---|---|
| Tiny, crowd, chibi | mitten: palm, one finger block, thumb |
| Third person | five fingers, simple nails or none, 1k-2.5k triangles each |
| First person, close-up | nails, knuckles, folds, 4k-10k each |

Three fingers plus thumb is a valid style. Choose once for the whole cast.

## 2. Proportions
- Palm and fingers are each about half the length. On the **back**, fingers look longer, because the knuckle lies lower than the webbing on the palm side.
- Palm: half width .15 at the wrist, .20 at the knuckles; thickness .15-.17, thinner toward the fingers. A curved box, not a flat one.

| Finger | Knuckle (x, y) | Length from knuckle | Radius | Spread |
|---|---|---|---|---|
| Index | .13, .475 | .455 | .046 | +7.5° |
| Middle | .039, .49 | .51 | .048 | +1.5° |
| Ring | -.053, .47 | .475 | .045 | -5° |
| Little | -.138, .425 | .375 | .039 | -12° |

- Segment lengths: 46 / 30 / 24%. Knuckles form an **arc**, and so do the fingertips.
- **Thumb** starts near the wrist at (.085, .10, -.045), joints at (.20, .265, -.075) and (.27, .41, -.09), tip at (.31, .505, -.095). Radius .068 to .04.
  It reaches about the middle of the index finger's first segment, and its nail faces **sideways**, about 60-90° from the others.

## 3. Forms
- Two pads on the palm: a large one at the thumb, a longer one on the little finger side, with a hollow between.
- Fingers are slightly boxy: flat on the back, soft pads below. Thicker at the joints, slimmer between, tapered at the end.
- Webbing: finger bases join in a soft U, at about a third of the first segment.
- Knuckles as low bumps, tendons as faint ridges to the wrist. Too strong reads as old or skeletal.
- Nails: half the length of the last segment, slightly curved and set into the skin.
- Wrist: flat oval, narrower than the palm, with a small bone bump on the little finger side.

## 4. Neutral pose
Never straight and parallel. Slight curl growing from index to little finger (about 8, 9, 11, 13° at the knuckle, then more at each joint), thumb relaxed and rotated toward the palm. That looks alive and
rigs better.

## 5. Order
1. Palm as a loft, with pads and the wrist.
2. Fingers as chained capsules or boxes placed by the table. Check the silhouette from the back.
3. Thumb with its base mass. Check from the palm and from the thumb side.
4. Webbing, knuckles, nails.
5. Attach to the forearm: palm faces the thigh when the arm hangs, thumb forward.

Mesh hands finer than the body: finger radius should cover at least 3-4 grid cells, otherwise fingers fuse. Leave more than 2 cells between fingers.

**Character:** large and broad with thick fingers for strength; long and narrow for elegance; short, tapered with soft backs for children; prominent joints for age. Female average is about 7-10% smaller and slimmer.

**Gloves:** offset .02-.04, remove nails and webbing detail, thicker finger ends, add a cuff and folds at the finger joints and thumb base.

## 6. Rig
Three bones per finger and thumb. Three loops per joint. Test fist, pointing, flat hand and grip on the game's actual weapon or tool. In a fist the fingers converge toward the base of the thumb.
Fingers bend around one axis only, thumbs reach for a point: place the thumb last, where it is seen (across the fingers, beside the hand, up).

## 7. Poses and clips
A game needs few hand states. Both person builders (`starters/human-figure`, `starters/anime-figure`) contain them; nothing has to be animated by hand.

| Pose | Use | Pose | Use |
|---|---|---|---|
| `relaxed` | default, idle, walk | `three`, `four` | counting |
| `open` | wave, stop, cast a spell | `thumb-up` | approval |
| `flat` | salute, push, swim, chop | `ok`, `pinch` | gesture; hold something tiny |
| `splay` | surprise, big magic | `rock`, `call` | gestures |
| `fist` | punch, anger, run | `claw` | monster, threat |
| `grip` | sword, staff, handle, rail | `point`, `peace` | direction, button; photo |

**Built in the model** (what the hand looks like without any animation):
- human figure: `--hands fist` or `--hands L=open,R=point`
- anime figure: `hands: 'fist'`, `hands: { L: 'open', R: 'point' }`; the hand named in `hold` gets `grip` by itself
- single fingers: `hands: { R: { pose: 'fist', index: 0 } }` opens one finger of a fist; `{ pose: 'open', ring: 1, little: .5 }` closes others. 0 = straight, 1 = closed

**With the arm** (point forward, raise the staff): `poses` in the anime builder, `../starters/anime-figure/GUIDE.md`.

**As animation:** every rigged character carries all poses as clips for each hand: `hand.L|fist`, `hand.R|point`, ... plus the movement `hand.R|grab` (reach, open, close, .42 s; play it backwards to let go).
They move finger bones only, so they run **at the same time** as walk, idle or attack:

| Engine | How |
|---|---|
| three.js | `mixer.clipAction(clip).reset().fadeIn(.15).play()` next to the body clip, `fadeOut(.15)` on the old hand clip |
| Godot | second AnimationPlayer or a `Blend2` with a filter on the finger bones, crossfade .15 s |
| Unity | extra Animator layer with an avatar mask for the fingers, `CrossFade("hand.R|fist", .15f)` |
| Unreal | `Layered blend per bone` from each hand bone |
| Blender | the clips are actions; put them on an NLA track above the body action |

Some importers replace the `|` in names. Crossfade .1-.2 s, .05 for a punch. A one-finger change that no clip covers: blend two clips, or turn that finger's three bones as in the table.
Check them without an engine: `node scripts/preview.mjs me.glb hands.png --views "front@hand.R@hand.R|fist,back@hand.R@hand.R|point"`.

**Angles for other tools** (bend of knuckle / middle / end joint, 0 = in line with the palm):
straight 2 / 4 / 3, relaxed 8 / 15 / 11, around a handle 62 / 72 / 48, closed 93 / 121 / 68 (the tips press into the palm; with less there is a hole in the fist). Spread for `open` +6 / +1 / -4 / -10°, for `splay` +16 / +4 / -9 / -22°, 0 when closed.

## 8. Failures
| Symptom | Cause and fix |
|---|---|
| Fork or rake | parallel fingers, knuckles in a line: spread and arc |
| Sausages | no joints or taper |
| Thumb looks like a fifth finger | starts too high, nail faces up: move to the wrist, rotate |
| Paddle | palm flat: pads, hollow, thickness |
| Baby or doll hand | fingers shorter than the palm |
| Claw | same curl everywhere or too strong |
| Spikes at the fingertips | nail not aligned to the finger's direction |
| Fingers fused, or skin like a web between them when one bends | grid too coarse, blend too large or rest pose with fingers touching: spread the rest pose |
| Mitten seam at the wrist | end rings differ: match width and depth, blend over about .1 |
