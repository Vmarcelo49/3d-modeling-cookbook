# Arms and legs

Limbs are tapered forms with **offset curves**: the highest point of the outer contour never faces the highest point of the inner one. Straight,
symmetrical tubes are the main reason limbs look fake.

## 1. Lengths (HU at 7.5 heads)
Upper arm 1.36, forearm 1.1, hand .8. Thigh 1.65, shin 1.8 from knee to ankle, foot height .3.
Elbow at the waist, wrist at the crotch, fingertips at mid thigh. Joint centers: shoulder (.8, 5.93), hip (.36, 3.72), knee (.30, 2.08), ankle (.26, .30).

## 2. Ring tables
`t` runs from upper to lower joint. `w` half width (seen from the front), `f` / `b` depth to front and back.

**Upper arm**
| t | Level | w | f | b |
|---|---|---|---|---|
| 0 | shoulder | .19 | .20 | .20 |
| .16 | deltoid | .22 | .22 | .22 |
| .36 | deltoid ends | .19 | .20 | .20 |
| .6 | biceps, triceps | .17 | .20 | .18 |
| .85 | above elbow | .15 | .15 | .15 |
| 1 | elbow | .14 | .135 | .15 |

**Forearm**
| t | Level | w | f | b |
|---|---|---|---|---|
| .2 | thickest | .175 | .165 | .15 |
| .45 | | .155 | .14 | .13 |
| .75 | tendons | .117 | .10 | .10 |
| 1 | wrist, flat oval | .115 | .08 | .08 |

**Thigh**
| t | Level | w | f | b |
|---|---|---|---|---|
| 0-.16 | top | .35 | .34 | .35 |
| .45 | middle | .30 | .33 | .29 |
| .75 | | .235 | .25 | .23 |
| 1 | knee | .21 | .22 | .19 |

**Shin**
| t | Level | w | f | b |
|---|---|---|---|---|
| .08 | below knee | .20 | .20 | .20 |
| .3 | calf, thickest | .22 | .165 | .275 |
| .5 | | .19 | .15 | .225 |
| .8 | tendon | .125 | .12 | .13 |
| 1 | ankle | .12 | .125 | .13 |

These are the realistic rings. Anime legs have their own table (`LEGS` in `body.js`, sizes in `anime.md` section 3): fuller thigh and calf, slim knee and ankle.

Average female build: arms about 82% as thick, legs 95-98%, shoulder joint at x = .69, knee at x = .27.

## 3. Forms that sell it
**Arm:** the deltoid is a teardrop that inserts on the outside, a third of the way down. Biceps in front sit lower than the triceps bulge behind. The forearm is thickest just below the elbow, and its muscles start *above* it on the
outside. The elbow has a bony point at the back. The section turns from round to flat toward the wrist, and the forearm twists with the hand.
With relaxed arms the forearm angles outward 5-15°.

**Leg:** seen from the front, the outer thigh curves high, the inner bulge above the knee sits low. Outer calf peaks higher than the inner. From the side, the thigh bows forward and the lower leg
sits back, giving a soft S. The shin edge is straight and near the surface.

**Knee:** a rounded box, not a ball: kneecap in front, small pads below, two tendons and a hollow behind. The knee is narrower than the thigh and the
calf, and wider than the tendon area.

## 4. Order
1. Joint points for the pose, then lofts between them, slightly overlapping at the joint.
2. Blend segments (about 40% of the joint radius); add deltoid and glute masses that tie limb to torso.
3. Shift bulges to break symmetry. Check from front and side: both contours need alternating curves.
4. Kneecap, elbow, ankle bones and tendons last.

**Builds:** muscle thickens the middle, joints stay. Fat thickens the upper parts most. Thin characters show joints wider than the limb. Children have soft, short limbs with little taper. Stylized limbs may taper strongly (thin at the top, large forearm or boot) if the entire cast does.

## 5. Deformation
- Knee and elbow: 3 loops, close together on the outer side; the middle one passes through the joint.
- Bend to 120°: the outside should stay round, the inside folds. If it collapses, spread weights over the three loops or add a corrective shape.
- Twist: use one or two twist bones in forearm and upper arm.
- Shoulder: test arms up, forward and down. Loops run around the armpit, not straight through it.

## 6. Failures
| Symptom | Cause and fix |
|---|---|
| Sausages or pipes | constant radius: use the rings and offset the bulges |
| Balls at the joints | overlapping domes too thick: match end rings, blend wider |
| Stick legs in profile | calf not behind the axis: more back depth at t = .3 |
| Bowed or knock-kneed | check that hip, knee and ankle lie nearly on one line from the front |
| Arm emerges from the ribs | shoulder joint too low or too close; missing deltoid |
| Elbow bends the wrong way in the engine | model a 3-5° bend, check bone roll |
| One leg pulls the other | weights bleed across: mask by side |
