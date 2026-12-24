# Torso, neck and shoulders

The torso is two solid masses, **rib cage and pelvis**, joined by a flexible waist. Model those and the muscles almost place
themselves. **There are only two torsos, male and female.** This guide holds the male base; `torso-female.md` lists only the differences.
A style (realistic, anime) is not another torso with other rules: anime has slimmer limbs, longer legs, less anatomy and its own ring table (`FULL` in `body.js`), so the trunk stays full while the limbs get thin. Every body type is one of the two bases plus sliders.

## 0. In code: do not model it, set it
`starters/body.js` holds both bases. The anime and human builders use it, and so can your own code. Work as in a character editor:
```
body: { base: 'female', type: 'athletic', hips: 1.1, bust: .8, shoulders: 1.08 }     // 1 = the base as it is, .8 clearly less, 1.2 clearly more
```
| Slider | Range | Changes |
|---|---|---|
| `weight` | .6-2 | fat at belly, waist, hips, thighs, upper arms |
| `muscle` | .4-2.2 | chest, back, shoulders, arms, thighs, calves |
| `shoulders` / `chest` | .75-1.4 / .8-1.35 | shoulder width / rib cage |
| `bust` | 0-2 | breasts; 0 = flat, the male base starts there |
| `waist` / `belly` | .75-1.6 / .6-2 | waist width / belly forward and down |
| `hips` / `glutes` | .8-1.35 / .5-1.8 | hip width / buttocks |
| `thighs` / `calves` / `arms` / `neck` | .75-1.4 or more | thickness |
| `torsoLength` / `legLength` / `armLength` | .7-1.2 | lengths |
| `handSize` / `footSize` | .8-1.4 | hands, feet |

`type` is a ready set of sliders: `average slim athletic muscular curvy heavy stocky lanky elder teen child`. A slider you write wins over the type. `teen` and `child` keep a neutral trunk; `bust`, `hips` and `glutes` are fixed there.
- Move **three to five** sliders, by .1-.3 each. One slider at 1.5 looks like a mistake; several at 1.15 look like a person.
- Let neighbors follow: larger `glutes` with `thighs`, `muscle` with `neck`, `weight` with `belly`.
- Clothes follow the body by themselves. Look at front, side and back after every change.

| Person | Sliders |
|---|---|
| Swimmer | `athletic`, `shoulders: 1.15, hips: .95, armLength: 1.04` |
| Dancer | `slim`, `muscle: 1.1, legLength: 1.06, neck: .92, glutes: 1.05` |
| Blacksmith | male, `muscular`, `weight: 1.2, belly: 1.15, handSize: 1.15, arms: 1.15` |
| Motherly cook | female, `weight: 1.4, bust: 1.3, hips: 1.12, belly: 1.15` |
| Runner | `slim`, `muscle: 1.15, calves: 1.12, legLength: 1.05` |
| Old wizard | male, `elder`, `weight: .8, shoulders: .9` |
| Dwarf | male, `stocky`, `weight: 1.35, legLength: .74` |

From here on: how the form itself works, for modeling by hand or for changing `body.js`.

## 1. Ring table (adult, average male build, HU at 7.5 heads)
Axis vertical through the body. `w` half width without arms, `f` / `b` front and back depth from the ring center, `z` the center's offset.

| Height | Level | w | f | b | z |
|---|---|---|---|---|---|
| 6.18 | neck base | .40 | .18 | .22 | -.11 |
| 6.00 | collarbone | .58 | .26 | .29 | -.09 |
| 5.78 | armpit | .70 | .37 | .38 | -.06 |
| 5.48 | chest, deepest | .71 | .44 | .41 | -.03 |
| 5.08 | lower ribs | .63 | .41 | .35 | -.01 |
| 4.68 | waist, narrowest | .55 | .34 | .27 | +.01 |
| 4.30 | navel, top of pelvis | .62 | .34 | .31 | 0 |
| 3.98 | hips | .68 | .34 | .40 | -.02 |
| 3.72 | widest, glutes | .69 | .30 | .43 | -.03 |
| 3.52 | crotch | .50 | .20 | .24 | -.05 |

Sections are rounded boxes (superellipse 2.2-2.4), not ellipses: front and back are flatter than the sides. For other heights scale as in `overview.md`.

## 2. Secondary forms
| Form | Where | Note |
|---|---|---|
| Collarbones | from the pit of the neck to the shoulder point, slightly rising, S-shaped | thin; soften the outer half |
| Trapezius | neck to outer shoulder | the slope that connects neck and arms; no slope looks like a doll |
| Deltoid | caps the shoulder joint, wraps front, side and back | see arms-legs |
| Chest | two broad plates from breastbone to armpit | fan into the arm; lower edge near 5.3 |
| Shoulder blades | 5.2-6.0, tilted planes | break up the flat back |
| Latissimus | armpit to waist | creates the V shape |
| Spine | groove from neck to lower back, deepest at the waist | |
| Rib arch and belly | inverted V below the chest, then a soft oval | define muscles only for lean characters |
| Pelvis | bony points at the front (.45, 4.2) | belts and waistbands sit here |
| Glutes | two masses behind and below the hip joint | fold line at about 3.45 |

**Neck:** a cylinder leaning forward, not vertical: base at z -.15, top at -.07, radius .25. The two muscles from behind the ear to the pit of the neck
form a V and matter more than the throat. The back of the neck starts higher than the front.

## 3. Order
1. Rings of rib cage and pelvis, then the waist. Check the side view: chest forward, lower back in, glutes back.
2. Trapezius, shoulders and neck. Check the back view.
3. Chest and shoulder blades, then collarbones, glutes and spine.
4. Carve or add definition only as far as the style and body fat justify.

## 4. Builds
In code these are the types of section 0. By hand:

| Build | Change |
|---|---|
| Slim | all depths -10-15%; ribs, collarbones and pelvis points show |
| Athletic | shoulder and back width +5-10%, waist unchanged |
| Muscular | chest and back depth +15%, larger trapezius and deltoids, joints unchanged |
| Heavy | belly forward and down, waist wider than ribs, soft folds at the sides, chest softer |
| Child | nearly straight sides, round belly, no muscle definition, narrow shoulders |
| Elder | rounded upper back, chest flatter, belly lower |

## 5. Deformation and clothes
Loops around the armpit and shoulder, at the waist (3 or more) and at the hip crease. Raising the arm lifts collarbone and shoulder blade, so give the clavicle a bone.
Under clothes model only the large masses. Shirts hang from shoulders and chest and bridge the hollows; they do not follow every muscle.

## 6. Failures
| Symptom | Cause and fix |
|---|---|
| Refrigerator | equal rings: narrow the waist, vary depth |
| Pancake in profile | depth too small: chest depth is about 60% of its width |
| Straight back | missing z offsets and S-curve |
| Coat-hanger shoulders | shoulder point too high or no trapezius |
| Arms stuck to the sides | no deltoid cap; blend radius too small |
| Column neck | not leaning, no V muscles, too thick |
| Shelf across the upper back | rings shrink abruptly near the top: add one and blend in shoulder blades |
| Action-figure abs | definition too deep: use broad planes, few grooves |
