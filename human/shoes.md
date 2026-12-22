# Shoes

A shoe is built around a **last** (an idealized foot form), not by inflating a foot: no toes, one smooth toe box, firm sole. Same space as `feet.md`: 1 = foot length, origin
under the heel, +z toes, +x outer side.

## 1. Last: ring table
| z | Level | half width | height | toward inner side |
|---|---|---|---|---|
| -.03 | back | .10 | .30 | |
| .06 | heel | .142 | .35 | |
| .20 | ankle opening | .152 | .39 | |
| .34 | throat | .155 | .34 | |
| .50 | laces | .172 | .245 | |
| .68 | ball | .20 | .185 | .004 |
| .84 | toe box | .19 | .162 | .012 |
| .96 | | .155 | .15 | .024 |
| 1.05 | tip | .105 | .125 | .034 |

Room to spare: .03-.05 at the tip, .02 at the sides. Shoes are about 5-10% longer than the foot.

## 2. Parts, from large to small
1. **Sole:** outline from the last plus .015-.03, thickness .06 at the front and .09 at the heel. Rounded edges. The tip lifts by .03-.05 (**toe spring**), otherwise the shoe looks like a block.
2. **Upper:** the last, resting on the sole.
3. **Opening:** hollow it out around the ankle with visible wall thickness (.015-.02). The edge dips below the ankle bones and rises at the heel and tongue.
4. **Tongue and throat:** sits between the lace rows and extends above the opening.
5. **Panels:** toe cap, heel counter, side panel, eyelet strip. Raise by .005-.01 or engrave the seam.
6. **Closure:** laces projected on the surface, then lifted; straps, zipper, buckle. Four to six rows are enough.
7. **Tread and stitching:** normal map or a few large grooves.

Separate materials for sole, upper, laces and metal give more quality than extra polygons.

## 3. Types
| Type | Change from the base |
|---|---|
| Sneaker | thick sole (.08-.12), wider at the back, rounded tip, bulky tongue |
| Dress shoe | thin sole, separate heel block (.08-.1), slimmer, longer tip, low opening |
| Boot | shaft up to mid calf or knee, 10-20% wider than the leg; folds at the ankle; heel and heavier sole |
| Sandal | sole and straps only: requires a finished foot; straps press in slightly |
| High heel | foot itself pitched up at the heel, weight on the ball: change the foot pose first |
| Slipper, moccasin | soft, thin sole, no toe spring, creases |
| Fantasy or armored | overlapping plates that can slide at ankle and ball |
| Stylized | enlarge 10-30%, simplify to sole + upper + one accent |

## 4. Wear and life
Creases across the ball, slightly compressed heel, worn sole edge, asymmetrical laces. Mirror the pair, then vary laces and dirt.

## 5. Attaching and rig
- Trousers overlap the opening or are tucked in. The leg ends inside the shaft: delete the hidden foot.
- Raise the body by the sole thickness so the sole stands at y = 0.
- Rigid shoe: foot bone only. Flexible: toe bone from the ball, two or three loops there. Boots: soft weights at the ankle.

## 6. Failures
| Symptom | Cause and fix |
|---|---|
| Brick | no toe spring, no narrowing at the arch, sharp edges |
| Sock with a sole | no wall thickness, panels or opening edge |
| Pointed like a duck bill | toe box too low: keep .12-.15 height up to the end |
| Same left and right | tip must lean toward the inner side |
| Jagged sole edge | hard edge finer than the grid: round it or model it as a separate extrusion |
| Laces float or sink | project them on the surface |
| Leg pokes through | delete the hidden foot, widen the shaft |

Demonstration: `../starters/human-figure/` with `--part shoe`.
