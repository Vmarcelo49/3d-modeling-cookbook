# Hair

Think **big shape, then clumps, then strays**. Hair fails when it starts from strands. Finish the head first.

## 1. Choose the technique
| Technique | Suits | Triangles | Watch out |
|---|---|---|---|
| One sculpted mass | chibi (recipe in `chibi.md`), low poly, background | 200-5k | needs a clear silhouette |
| Sculpted clumps or locks (tubes) | stylized, anime | 3k-20k | even spacing looks like a hedgehog |
| Hair cards (textured strips) | realistic, real time | 5k-30k | transparency sorting, needs textures |
| Strands | cinematic, high end | very many | engine support and cost |
| Painted scalp | shaved, buzz cut, base layer | 0 | always use under the others |

## 2. Structure
1. **Scalp:** color the hair region in the hair color, so gaps never show skin. Hairline: y about +.38 at the forehead center, receding at the temples, down in front of the ear,
   around it, to the nape at about -.2. A slightly irregular edge looks natural.
2. **Volume:** hair stands off the skull: .03-.05 HU when short, up to .15 when thick or curly. The hair silhouette is larger than the skull, mostly at top and back.
3. **Flow:** draw arrows from the **whorl** (high on the back of the head, slightly off center) or from the parting. Every clump follows them.
4. **Clumps, three sizes:** a few large ones make the silhouette, medium ones overlap them, a few thin strays break the outline. About 60 / 30 / 10.
5. **Ends:** taper to points or soft wedges, at different lengths.

## 3. Building a lock
- Curve of 5-8 points: leave the scalp, rise, bend, fall. Project the first part onto the head and lift it, so it never sinks in.
- Section is a flattened ellipse, about 3:1. Width profile: narrow root, full middle, pointed end, e.g. `(.55 + .45 * smooth(0, .3, t)) * sqrt(1 - t^3)`.
- Keep the thickness axis pointing away from the head, or locks twist edge-on.
- Vary length, width, twist and tone per lock (±10-15%). Work in 2-3 layers, the lower ones longer.
- Hanging hair falls straight down once it leaves the head: rest it on shoulders and back, do not let it pass through.

## 4. Styles
| Style | Key points |
|---|---|
| Short | clumps end around the brow, above the ears and at the nape; show direction at the whorl |
| Buzz or fade | painted scalp, small displacement, density fading downward |
| Bob or long | split into front, sides and back; tuck behind an ear; ends gather into groups |
| Ponytail or bun | all flow lines run to the tie; tension there, looseness after it; add the tie and a few short hairs |
| Braid | three strands crossing as a repeating unit along a curve, tapering |
| Curly | corkscrew clumps of varied radius; the silhouette is a volume, not a surface |
| Afro and coils | rounded mass with fine surface texture, soft edge, natural hairline; not a smooth ball |
| Locs, cornrows, twists | many tapered tubes from a clear scalp grid; cornrows hug the head along partings |
| Spiky | large cones grouped by direction, varied size, never evenly radial |
| Beard, brows, lashes | same rules, smaller; follow cheek and jaw flow, thin toward the edges; hairs in a brow fan outward |

## 5. Shading
Darker at roots and between clumps, lighter at the ends. Highlight as a band across the flow, not a spot. Realistic hair needs an anisotropic
shader; toon hair one crisp band. Avoid pure black and pure yellow.

## 6. In a game
Skin short hair to the head bone. Give long hair, ponytails and long braids 2-5 extra bones for physics. Check helmets and hats: provide a flattened
variant. Card textures: put opaque strips at the scalp, transparent ones outside.

## 7. Failures
| Symptom | Cause and fix |
|---|---|
| Helmet | one smooth shell: add clumps, a broken outline and visible direction |
| Hedgehog or artichoke | equal spacing and size: group and vary |
| Bald gaps | color the scalp; offset the layers |
| Locks sink into the head | project onto the surface, then lift |
| Dent or bun at the crown | lift differs from root to middle: keep it nearly constant near the whorl |
| Hair across eyes | raise the front ends or part it |
| Clips shoulders | move the side sections back, end above, or drape |
| Wig | hairline too straight or low, no temple recession |
