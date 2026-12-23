# Whole human

Sets the proportions and pose that every other body guide depends on. Unit: 1 HU = crown to chin.

## 1. Who is it?
Decide age, build, posture, role and mood before any geometry. They must read in the silhouette: a tired guard and a young thief should
differ as black shapes. Real bodies vary far more than any table, so treat "male" and "female" columns as two starting points.
In code both are ready in `starters/body.js`: choose a base and move its sliders (`torso.md` section 0). There is no separate torso for a style.

## 2. Landmarks (adult, 7.5 HU tall)

| Landmark | Height (HU) | % of height |
|---|---|---|
| Crown | 7.5 | 100 |
| Chin | 6.5 | 87 |
| Shoulder point | 6.1 | 81 |
| Chest line | 5.45 | 73 |
| Waist (narrowest), elbow | 4.7 | 63 |
| Hip widest | 3.7-3.9 | 50 |
| Crotch, wrist | 3.55 | 47 |
| Fingertips | 2.75 | 37 |
| Knee | 2.1 | 28 |
| Ankle | 0.3 | 4 |

| Width or length (HU) | Male average | Female average |
|---|---|---|
| Shoulders with deltoids | 2.0 | 1.75 |
| Rib cage | 1.4 | 1.17 |
| Waist | 1.1 | 0.95 |
| Hips | 1.42 | 1.45 |
| Hand length | 0.8 | 0.74 |
| Foot length | 1.12 | 1.04 |
| Neck thickness | 0.5 | 0.4 |

## 3. Changing the proportions

| Type | Heads tall | Also change |
|---|---|---|
| Heroic | 8-8.5 | wider shoulders, longer legs, smaller head reads as bigger body |
| Realistic adult | 7-7.8 | - |
| Stylized | 5.5-7 | bigger hands, feet and features |
| Anime game | 6.3-8 | `anime.md`: slim, long legs, layers over anatomy |
| Chibi | 2-4 | different approach, not a scaled body: `chibi.md` |
| Teen / child 10 / child 5 / toddler | 7 / 6.5 / 5.5 / 4.5 | shorter legs, rounder skull, small jaw, straight torso without adult curves |
| Elder | 7 | forward head, rounded upper back, narrower shoulders, thinner limbs, larger ears and nose |

Shrinking the body evenly makes limbs too thin. Use `S = (heads - 1) / 6.5` for lengths and `S^0.6` for thickness:
at 5 heads limbs become 62% as long but 75% as thick, which stays readable. At 4 heads or less switch to `chibi.md`.

**Build.** Weight gathers at belly, hips, thighs, upper arm, cheeks and under the chin; hands, feet, shins and skull barely change. Muscle grows at shoulder, chest, back, thigh and calf, while joints stay the same size.
So never scale the whole body in x and z.

**Non-human.** Keep the skeleton logic and move landmarks: orc (wide jaw and shoulders, forward head, long arms), elf (narrow, long limbs and ears), dwarf (4.5-5 heads, full-width torso, short limbs).

## 4. Posture
- From the side the spine is an S: neck forward, upper back out, lower back in, pelvis tilted. The ear sits over the shoulder, hip and just in front of
  the ankle. A straight stack is the most common reason for a "mannequin" look.
- Legs lean slightly inward from hip to knee; feet turn out 5-10°.
- Limbs are gentle alternating curves, never cylinders: outer and inner bulges sit at different heights.
- Model in A-pose. For a beauty shot pose it: weight on one leg, hips and shoulders tilted in opposite directions, head turned.

## 5. Order
1. Ribs, pelvis and skull as three masses, joined by spine and neck. Check front and side silhouettes.
2. Limbs with correct joint heights. Check again.
3. Torso, then arms and legs, using their guides.
4. Head with plain eye, nose and mouth positions, then the full face.
5. Hands, feet or shoes.
6. Hair, clothes, accessories. Base meshes get simple neutral underwear or a base layer as part of the model.

Clothing: offset .02-.04 HU from the skin for fitted garments, more where it hangs. Folds start at tension points
(shoulder, elbow, crotch, knee) and compress on the inner side of bends. A few large folds beat many small ones.

## 6. Joining parts
Neck, wrist and ankle rings must match on both sides in size, vertex count (if welded) and normals. If parts stay separate,
hide the joint under hair, collar, cuff or shoe, or overlap two parts cut from the same surface.

## 7. Failures
| Symptom | Cause and fix |
|---|---|
| Stiff mannequin | straight spine, parallel limbs: add the S-curve and lean |
| Looks like a child or doll by accident | head too big, legs too short: check heads tall and crotch height |
| Gorilla arms | fingertips below mid thigh: wrist belongs at crotch height |
| Boxy | same width at ribs, waist and hips: see torso rings |
| Arms glued on | no deltoid or trapezius: see torso and arms-legs |
| Floats or sinks | soles not at y = 0 |
| Fine alone, wrong in the game | scale or style mismatch: place it beside existing assets |

Demonstration of these numbers: `../starters/human-figure/` (`--base female --type athletic --hips 1.1 --hands fist --heads 7`).
