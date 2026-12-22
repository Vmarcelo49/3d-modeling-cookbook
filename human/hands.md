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
| Index | .128, .475 | .455 | .047 | +5° |
| Middle | .038, .49 | .51 | .049 | +1° |
| Ring | -.052, .47 | .475 | .046 | -3° |
| Little | -.136, .425 | .375 | .040 | -8° |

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

## 7. Failures
| Symptom | Cause and fix |
|---|---|
| Fork or rake | parallel fingers, knuckles in a line: spread and arc |
| Sausages | no joints or taper |
| Thumb looks like a fifth finger | starts too high, nail faces up: move to the wrist, rotate |
| Paddle | palm flat: pads, hollow, thickness |
| Baby or doll hand | fingers shorter than the palm |
| Claw | same curl everywhere or too strong |
| Spikes at the fingertips | nail not aligned to the finger's direction |
| Fingers fused | grid too coarse or blend too large |
| Mitten seam at the wrist | end rings differ: match width and depth, blend over about .1 |
