# Feet

For bare feet, sandals or as the base of a shoe. Always hidden in shoes? Skip this, use `shoes.md` and delete the foot. Foot space:
1 = heel to longest toe (1.12 HU, about the forearm length without the hand). Origin under the back of the heel, +y up, +z toes, +x **outer** side.

## 1. Ring table (heel to ball)
| z | Level | half width | top | note |
|---|---|---|---|---|
| .035 | back of heel | .085 | .19 | round |
| .11 | heel | .12 | .25 | |
| .24 | ankle axis | .13 | .34 | leg enters here, not at the end |
| .40 | instep | .145 | .255 | slope down to the toes |
| .56 | middle | .17 | .18 | |
| .70 | ball, widest | .188 | .13 | slightly further forward on the inner side |
| .79 | toe base | .165 | .095 | |

| Toe | Tip z | x at tip | Radius |
|---|---|---|---|
| Big | .99 | -.115 | .056 |
| 2nd | .985 | -.028 | .040 |
| 3rd | .945 | .043 | .037 |
| 4th | .895 | .105 | .034 |
| Little | .835 | .158 | .032 |

## 2. Forms
- From the side a **wedge**: high at the ankle, low at the toes, heel protruding behind the leg.
- From above asymmetrical: the inner edge is fairly straight, the outer one curved; toe tips form an oblique arc.
- **Arch** on the inner side only: raised off the ground from z .3 to .6. The outer edge touches the ground.
- **Ankle bones:** inner one higher and further forward (y .31), outer lower and further back (y .27).
- Achilles tendon: narrow vertical ridge down to the heel, with hollows on both sides.
- Toes: the big toe is about twice as thick and points straight or slightly up. The small ones arch and press their tips down. Nails are short and wide.
- Contact areas are flat: heel, outer edge, ball, toe pads.

## 3. Order
1. Wedge from the rings, leg at z = .24. Check from the side.
2. Outline from above, then the arch.
3. Ankle bones and tendon.
4. Toes: one block for distant views, separate for close ones. Blend at the base; leave small gaps between tips.
5. Flat cut at y = 0, toes turned out 5-10°.

**Variation:** children have short, plump feet with little arch; elders have stronger joints and tendons; stylized feet may be 10-30% larger for stability and as few as one toe block plus big toe.

## 4. Rig
Foot bone from ankle to ball, toe bone from ball to tip. Three loops across the ball for the push-off, three around the ankle. Test on tiptoe, on the heel, and flat on a slope.

## 5. Failures
| Symptom | Cause and fix |
|---|---|
| Golf club | leg at the end of the foot: move it to z = .24, add the heel |
| Flipper | too flat at the instep, too wide at the toes |
| Symmetrical, "left equals right" | outline and arch need an inner and outer side |
| Peas on a plate | toes without base segments: extend them into the foot and arch them |
| Floats | sole curved: cut flat |
| Ankle like a pipe | no bones or tendon |
