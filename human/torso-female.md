# Female torso

Read `torso.md` first. This guide only lists what changes for an average adult female build. Individual variation is larger than the average
difference, so start from the character, not from a stereotype. In code: `body: { base: 'female', ... }` with the sliders of `torso.md` section 0 (`bust`, `waist`, `hips`, `glutes`, `thighs` ...). Children and young teens use the neutral base in `torso.md`.

## 1. Ring table (adult, HU at 7.5 heads)
| Height | Level | w | f | b | z |
|---|---|---|---|---|---|
| 6.18 | neck base | .33 | .18 | .22 | -.11 |
| 6.00 | collarbone | .48 | .26 | .29 | -.09 |
| 5.78 | armpit | .58 | .32 | .33 | -.06 |
| 5.48 | chest (rib cage only) | .58 | .38 | .35 | -.03 |
| 5.08 | lower ribs | .53 | .35 | .30 | -.01 |
| 4.68 | waist | .48 | .30 | .24 | +.01 |
| 4.30 | navel | .60 | .34 | .31 | 0 |
| 3.98 | hips | .71 | .34 | .44 | -.02 |
| 3.72 | widest | .73 | .30 | .47 | -.03 |
| 3.52 | crotch | .54 | .20 | .24 | -.05 |

## 2. What actually differs
- **Rib cage** narrower and shallower; **shoulders** narrower with smaller deltoids; **neck** about 20% slimmer.
- **Pelvis** relatively wider and tilted a little more forward, so the lower back curves more.
- **Waist to hip** transition longer and smoother. Average waist is about 65-75% of hip width; 50% is a caricature and breaks when the body bends.
- **Hips** widest near the top of the thigh, not at the waist. A slight dip between is normal.
- Collarbones finer, trapezius lower, muscles softer. An athlete or warrior should visibly have shoulders, back and legs that fit her role.

## 3. Chest
Build the complete rib cage first. The breasts rest **on** it.
- Teardrop, not a sphere: starts softly near 5.8, fullest in the lower half, center near (±.27, 5.42), radius about .21 for an average build.
- They point slightly outward (10-20°), follow the curve of the ribs and leave a flat breastbone between them.
- The upper side is nearly straight or slightly concave; the lower side is round and meets the ribs in a soft crease.
- Size changes volume and how low the mass sits, not just radius. Larger means heavier, therefore lower and wider.
- With the arm raised the mass lifts and flattens.
- For base meshes, keep the surface smooth and include a simple base layer (sports top, bodysuit).

**Under clothes** the shape changes. Fabric stretches from high point to high point and bridges the gap in between; it is not painted onto each side.
Tension folds run from the chest to the armpit, and loose shirts fall from the fullest point. Armor is one shared chest plate with a gentle outward curve:
two separate cups look unprotected and guide blows to the center.

## 4. Design
Clothing, posture and build should tell role and personality. Give the cast the same range of builds, ages and practical outfits
as everyone else in the game. Hips and shoulders tilt in opposite directions in a relaxed pose; use it for life, not in every asset.

## 5. Deformation
Chest weights go mainly to the chest bone, with a little falloff to clavicle and upper arm at the top. Optional soft-body bones need low amplitude and strong damping. Extra loops at
hip and groin, since wider hips crease more when sitting.

## 6. Failures
| Symptom | Cause and fix |
|---|---|
| Balloons stuck on | spheres on a flat chest: teardrop, fade upward, larger blend above than below |
| Too high or too close together | center near 5.42, clear breastbone gap |
| Male body with a chest added | rib cage, shoulders, neck and pelvis not changed |
| Wasp waist | waist below 60% of the hips |
| Hips like a shelf | widest point too high: lower it to about 3.75 |
| Broken spine from the side | lower back curve exaggerated |
| Shirt looks vacuum-packed | bridge the fabric between high points |

Demonstration: `node starters/human-figure/build.mjs out.glb --base female --bust .7 --hips 1.1`.
