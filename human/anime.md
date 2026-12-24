# Anime game characters

The look of current anime action RPGs and arena fighters: slim simplified body, drawn-looking face, hair in large locks, rich layered clothing, two-tone shading.
Simpler than realism in anatomy, harder than chibi in **design, layers and shading control**. Most of the visible quality comes from face, hair, clothes and shader, not from muscles.
Companions: `anime-face.md` for the head, `../core/anime-shading.md` for normals, shadows and contour. Unit: 1 HU = chin to crown, without hair.

## 1. Choose the direction
| Direction | Heads tall | Eyes | Forms | Shading |
|---|---|---|---|---|
| Soft fantasy | 6.3-7 | large, round | smooth, slender | soft step, warm shadows |
| Urban, graphic | 6.5-7.5 | medium, sharp | angular folds, big shoes and accessories | hard step, strong accents |
| Cinematic, semi-real | 7-7.8 | medium | more nose, lips, fabric detail | anime skin, realistic materials |
| Fighting game | 7-8.5 | small to medium | visible muscles, hard planes | fully art-directed, hard step |

Fix a **body type set** first (child, slim, tall slim, broad). Studios reuse a few bases and make identity through head, hair and outfit; so can you.
The torso is the common one of `torso.md`, male or female with the same sliders; the style only makes it slimmer, lengthens the legs and leaves out anatomy.
A change of about 5% in head size already shifts the apparent age.

## 2. Order of work
1. Silhouette with primitive volumes, including hair and clothes. Pose it early: limb lengths are hard to judge in a T- or A-pose.
2. Head in three-quarter view, then hair masses, then body.
3. Garments from the inside out, then accessories.
4. Colors, shadow color, contour. Only then folds and small parts.
5. Skeleton and an extreme pose before finishing details: it exposes fused legs, stray pieces and wrong weights that the bind pose hides.

A design sheet is a guide, not a tracing target. Prefer references without strong perspective.

## 3. Body
| Landmark (7 HU) | y |
|---|---|
| Chin / shoulder joint | 6.0 / 5.6 |
| Chest / waist / widest hip | 5.1 / 4.5 / 3.8 |
| Crotch / knee / ankle | 3.5 / 2.05 / .4 |

| Half width | Female base | Male base |
|---|---|---|
| Neck | .15 | .19 |
| Shoulder joint x | .48 | .61 |
| Rib cage | .46 | .56 |
| Waist | .39 | .47 |
| Hip, widest at the top of the thigh | .62 | .59 |
| Thigh / knee / calf / ankle | .29 / .155 / .175 / .10 | .27 / .165 / .19 / .11 |
| Upper arm / wrist | .115 / .073 | .15 / .098 |

| Depth, side view (front / back of the axis) | Female base | Male base |
|---|---|---|
| Chest | .43 / -.33 | .43 / -.39 |
| Waist | .36 / -.19 | .37 / -.25 |
| Hip | .32 / -.38 | .32 / -.40 |
| Top of the thigh | .30 / -.30 | .30 / -.31 |
| Calf (axis .1 behind the hip) | .13 / -.26 | .14 / -.275 |

- **The trunk is about as deep as three quarters of its width.** Slim limbs, full trunk: a trunk scaled as thin as the limbs looks like a board from the side.
- The front runs in one soft line from the chest over a slightly forward belly; the small of the back is hollow, seat and shoulder blades go back.
- Short neck: shoulder joint .42 below the chin, the chest starts right at the pit of the neck.
- **Hip and thigh are one curve:** from the waist it swells to the top of the thigh, then tapers to the knee. A pelvis that ends in a straight edge with thin legs below it is the most common fault.
- Legs are half the height or more. High waist, thin wrists.
- Suggest only: clavicle, knee, calf curve, shoulder. Leave out muscle borders, veins, sternum. More planes only for the fighting direction.
- S-curve in side view: chest forward, lower back in, thigh swelling forward, calves back. Straight columns look like dolls.
- Hands follow `hands.md` with slimmer fingers; poses and clips are in its section 7; feet almost always become shoes, about .75 HU long.
- **Keep a gap between the legs** and between arm and torso. Touching parts fuse in SDF, remesh or auto weights.

## 4. Hair
Built from **locks**, not strands and not one mass.
1. **Cap** close to the skull in a darker tone. It closes every gap.
2. **Bangs:** 4-6 large locks from the whorl to the brow, unequal in width, tips ending at different heights, one between the eyes. Add 1-3 thin ones on top.
3. **Side locks** in front of the ears frame the face and hide the cheek-to-ear transition. They change the face width more than the jaw does. Keep them behind the outer corner of the eye, or the profile has no eye.
4. **Back:** 2-3 layers of wide locks. The outer layer is the longest and calmest; inner ones fill the gaps.
5. **Accents:** ahoge, braid, ribbon, clip. One is enough.

- Cross-section: a flat lens with a ridge outside. Profile: narrow root, full belly, long point.
- Proportion large : medium : small locks about 1 : 2 : 2. Equal locks look like a comb.
- **Layers like roof tiles:** every second lock lies clearly higher (.03 or more) and neighbors swing together. Locks of equal height that cross give ragged patches instead of lines.
- **Hairline** without bangs: high in the middle, soft corner at the temple, down to the ear. A straight cut looks like a cap. Combed-back locks start as thin wisps on this line.
- **Tied hair** lies flat on the skull and the tie touches it; a tie that stands off the head and thick locks at the nape make a second bun. Shade a tail around its own middle, not around the head.
- Long hair falls behind the arm or in front of it, never through the sleeve.
- Paths follow the skull, then gravity. Push them outside head, shoulders and back, and smooth between pushes, or they kink at the shoulder.
- Inside of long hair: darker tone. Root-to-tip gradient or a second color gives depth cheaply.
- Shine: one highlight per lock at a common height, together a broken ring. Weak on dark hair.
- 5-13k triangles. Bones: 2-4 chains of 3-4 bones for bangs, sides, back.

## 5. Clothing
**A garment is an offset of the body part it covers, cut with crisp lines, given thickness and edged.** Four steps, with any tool:
1. Offset: tight .01-.02, shirt .03, jacket .05-.07, plus flare toward the openings.
2. Cut hem, front opening, neckline, cuffs. The cut line is design: straight, curved, pointed, slanted.
3. Thickness .02-.03, lining in a contrasting color. Seen in sleeves, collars, coat tails.
4. Edge trim .03-.05 wide, one metal or accent color for the entire outfit.

Hanging pieces (skirt, coat tail, cape, ribbon) are **sheets**: a grid from waist to hem that flares, with pleats or a slight wave, and enough clearance from the layer below.

- Layer plan: base layer, main garment, one long moving element, something that holds it together, one memorable piece. Which ones: `../core/design.md`.
- **60-30-10:** main color, second, accent. Repeat the accent in at least three places: bow, lining, sleeve band.
- Detail in clusters: chest, waist, cuffs, boots. Leave quiet areas between.
- Folds only at elbow, armpit, waist, knee and boot shaft; 2-4 broad ones. No fine wrinkles: they become dirt under two-tone light.
- Shoes: clear sole, heel, toe cap, one strap or edge. Slightly large works better than small.
- Metal, leather, fabric differ through highlight shape, not noise.
- Remove hidden skin and hidden inner layers, but keep a margin near openings.

## 6. Technical targets
| Part | Triangles |
|---|---|
| Face with eyes and lines | 5-9k |
| Hair | 5-13k |
| Body and hands | 4-10k |
| Clothes, accessories | 12-30k |
| **Total without contour** | **25-60k**, 10-15k for mobile crowds |

Fan-listed models of popular titles are about 28-39k and a studio report gives about 40k for a fighting-game character; treat these as orientation, not official limits.
Materials: skin, hair, cloth, metal, unlit face drawings, contour. Skeleton: humanoid base plus chains for hair, skirt, tails, chest accessories; facial bones or blend shapes.
SDF or sculpt meshes are fine for prototypes and static use. For close-up animation, retopologize face, shoulders, elbows, knees into quads with loops (`../core/game-ready.md`).

## 7. Failures
| Symptom | Cause and fix |
|---|---|
| Looks like a doll or mannequin | equal locks, straight limbs, no idea behind the outfit: vary sizes, add curves, `../core/design.md` |
| Looks realistic with big eyes | nose, lips, eyelid folds too modeled: `anime-face.md` |
| Paper-thin clothes | no thickness, lining or trim |
| Lower layer pokes through | too little clearance, or hidden parts not removed |
| Costume is noisy | detail everywhere: group it, enlarge it, reduce colors |
| Legs tear while walking | meshes fused at the middle: add a gap before meshing |
| Piece of jacket moves with the wrong limb | regions assigned by a plane; decide by nearest body part instead |
| Hair like a helmet | no gaps, no overlap, all tips at one height |
| Dirty shadows | normals not edited: `../core/anime-shading.md` |

In code, use the builder `../starters/anime-figure/` (`GUIDE.md`) instead of starting from basic shapes: it already follows these tables.
