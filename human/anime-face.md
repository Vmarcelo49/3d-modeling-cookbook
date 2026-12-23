# Anime face (sculpted form, drawn features)

Between `face.md` (anatomy) and `drawn-face.md` (flat): a smooth 3D form with **inset eyes** and drawn lines. Head space: origin at mid height, chin -.5, crown +.5, +z front.

## 1. Start in three-quarter view
Players see the three-quarter view most, and front plus profile tracing does not produce a good one. Settle it first; views in between usually follow. Then check front, profile, low and high.
Check there: cheek line, brow-to-eye step, how far the mouth sits back, jaw line, width of the far eye.

## 2. Form
**One continuous shape from cheek to chin.** Do not add a chin ball or a separate jaw: every extra volume becomes a bump in the contour.

| Measure | Value |
|---|---|
| Skull half width / front / back | .366 / .36 / -.42 |
| Cheek half width, at eye level or just below | .33 |
| Front of the face | see the profile table below |
| Jaw | narrows in a smooth curve; underside rises back to the neck |

| Chin | Narrowing | Character |
|---|---|---|
| Small V | cheeks full, last 15% narrows fast | youthful, delicate |
| Soft U | even curve | calm, childlike |
| Wider V | fuller at y -.35, blunt tip | tall, sturdy |

### Profile
A face that is beautiful from the front is often a plain wall from the side. These points lie in the middle plane (x = 0); they move only along z, so the front view does not change.

| Point | y | z |
|---|---|---|
| Forehead, most forward | .12 | .36 |
| Dip between the eyes | -.045 | .335 |
| Bridge, slightly hollow | -.13 | .36 |
| Nose tip, turned up a little | -.18 | .39 |
| Under the nose | -.22 | .34 |
| Upper lip / corner / lower lip | -.30 / -.33 / -.36 | .335 / .33 / .33 |
| Dip under the lip | -.40 | .315 |
| Chin, most forward, round below | -.44 | .305, strong chin .315 |

From the nose down the line runs **back**: chin .03 behind the upper lip. A chin as far forward as the lips makes the jaw look heavy.

- **Contour:** keep the line along the middle strip (|x| below .015) so nose and lips are drawn in profile and in the far edge of the three-quarter view; set it to 0 beside it, so the front stays clean.
- **Eye from the side:** its outer corner is .1 further back than the inner one. Less inset toward the nose (.015 instead of .03) and a light rim there, or a brown strip appears in front of the eye.
- **Hair from the side:** side locks stay behind the outer corner of the eye (z below .17 at eye height). A profile without an eye looks like a doll with a helmet.
- **Ear from the side:** half a head behind the nose, tilted back 15°, with one drawn fold and one curve for the bowl.

### Front and three-quarter
- The widest line of the front view lies **in front of** the jaw line. If the three-quarter face looks too wide or long, narrow the jaw in x. Do not squash the head front to back: that gives a flat mask.
- Cheek line: a full, gentle curve from the outer eye to the chin. Give it its own edge loop.
- Forehead round; flat only near the center.
- **Nose:** a small wedge with soft bridge and flat underside, tip .05-.06 in front of the face. No nostrils; one tiny mark below.
- **Mouth:** almost no lip volume. Pull the corners back so it wraps around the form. For opening mouths, give corners real thickness instead of one shared point.
- Ears: simple plate and bowl, top at brow and lobe at nose height; often under hair.

## 3. Eyes
Layers, from back to front. Do not use a ball, and do not tilt a flat eye plate to fit the face.
1. **Opening** cut in the skin. Center (.165, -.10), .18-.20 wide, .11-.145 high. The outer corner lies further **back** than the inner; that narrows the far eye correctly.
2. **Rim:** short wall going inward, tinted skin color.
3. **White plate** .03 behind the skin, following the face curve, slightly gray-blue; **shadow band** under the upper lid.
4. **Iris:** taller than wide (.11 x .14), its top cut by the lid. Dark at the top, bright below, dark ring, pupil, light crescent at the bottom.
5. **Highlights** slightly in front, one large and one small, on the **same** side in both eyes.
6. **Upper lash:** the thickest line of the face, tapering inward, thick outside with a flick. Thin lid crease above. Lower lash only on the outer half.
7. **Brow** .10 above the eye center; drawn, tapered outward.

Setting iris and white behind the skin gives depth and makes the eyes seem to follow the viewer. Keep the plate from extending toward the nose, or it pokes through there.

| Type | Upper lid | Outer corner | Height |
|---|---|---|---|
| Round | high arch | level | 1 |
| Sharp | flatter | higher than the inner | .75 |
| Gentle | soft arch | lower than the inner | .9 |

## 4. Lines and color
Lines: lash > brow > mouth > crease > nose mark. Colored darks (toward the hair for lashes and brows, toward warm red for mouth and crease), not black.
Mouth .10-.12 wide at y -.33 and a short soft shade below. Optional: three small blush strokes, or a soft red on cheeks and nose tip.
Hair casts a **drawn shadow** on the forehead: the bang shapes shifted down by about .035.

## 5. Topology and expressions
- Loops around eyes and mouth, along the cheek line and jaw; dense at lids and mouth, sparse on skull and forehead.
- Vertices where the shadow border shall run: shadows can only be shaped where vertices exist.
- Expressions: shape keys for brow, upper and lower lid, mouth. Minimum set: blink, happy, angry, sad, surprised, five mouth shapes. The anime builder makes them (`../starters/anime-figure/GUIDE.md`, Moving face; code in `expressions.js`). How they work, for your own faces:
  - **Lid:** a strip of skin folded away at the edge of the opening. The key pulls it over the eye, in front of every eye layer; the lash moves with its edge. Do not shrink the eye: the skin around it would have to stretch.
  - **Blink and laugh differ:** a blink ends low, bent down like a bowl; laughing eyes end in the middle, bent up like an arch.
  - **Mouth:** dark inside, tongue, teeth and two lines lie on one line while it is shut. Every shape has the same points in the same order, so any two can be mixed.
  - **Points keep to the surface:** after moving a point sideways, set its depth again from the face. Otherwise brows and lips sink in or float at the side view.
  - **Brows carry the feeling:** inner end down = angry, inner end up = sad, both up = surprised. The chin drops a little with an open mouth.
  - **Direction:** move iris, pupil and highlights together over the white.
- Stylized faces break at some angles in any case. Small corrective shapes or bones per view are normal practice.

## 6. Failures
| Symptom | Cause and fix |
|---|---|
| Knob on the chin | separate chin volume that leaves the front outline: keep it inside and blend it by its own size |
| Far eye too wide, or white shows in profile | flat or tilted eye: move the outer corner back |
| Staring | iris fully visible, no lid shadow, highlights mirrored |
| Hole or bump beside the nose | bridge detached from the face, or eye plate too wide |
| Contour drawn around the nose in front view | set contour width to 0 beside the middle line, not on it |
| Good front, flat or empty profile | no dip between the eyes, no raised tip, no contour on the middle line: profile table |
| No eye in profile | side locks too far forward |
| Good front, long three-quarter | jaw as wide as the face front: narrow it in x |
| Old or male by accident | long lower face, small eyes, visible lips: lower the eyes, shorten the chin |
