# Anime face (sculpted form, drawn features)

Between `face.md` (anatomy) and `drawn-face.md` (flat): a smooth 3D form with **inset eyes** and drawn lines. Head space: origin at mid height, chin -.5, crown +.5, +z front.

## 1. Start in three-quarter view
Players see the three-quarter view most, and front plus profile tracing does not produce a good one. Settle it first; views in between usually follow. Then check front, profile, low and high.
Check there: cheek line, brow-to-eye step, how far the mouth sits back, jaw line, width of the far eye. The far eye must stay readable at 30° and still show at 45°.

## 2. Form
**One continuous shape from cheek to chin.** Do not add a chin ball or a separate jaw: every extra volume becomes a bump in the contour.

| Measure | Value |
|---|---|
| Skull half width (widest at y .08) / front / back | .385 / .40 / -.49 |
| Half width at y 0 / -.15 / -.25 / -.34 / -.42 / -.48 | .377 / .34 / .31 / .26 / .18 / .08 |
| Middle of the eyes | y -.15: two thirds of the way down |
| Front of the face | see the profile table below |
| Jaw | full cheeks down to mouth height, then one even curve around a small, round chin; underside rises back to the neck |
| Face from above | flat between the eyes, turning back only outside them: .06 deeper at x .25 than in the middle |

| Chin | Narrowing | Character |
|---|---|---|
| Small V | cheeks full, last 15% narrows fast; straight lines from the cheek to a sharp tip look thin from the front | youthful, delicate |
| Soft U | even curve | calm, childlike |
| Wider V | fuller at y -.35, blunt tip | tall, sturdy |

### Profile
A face that is beautiful from the front is often a plain wall from the side. These points lie in the middle plane (x = 0); they move only along z, so the front view does not change.

| Point | y | z |
|---|---|---|
| Forehead, most forward | .10 | .395 |
| Brow | 0 | .375 |
| Dip between the eyes | -.13 | .325 |
| Bridge, hollow | -.20 | .35 |
| Nose tip, turned up a little | -.27 | .425 |
| Under the nose | -.32 | .385 |
| Upper lip / corner / lower lip | -.35 / -.376 / -.40 | .385 / .37 / .36 |
| Dip under the lip | -.44 | .315 |
| Chin, round below | -.47 | .30, strong chin .315 |

From the nose down the line runs **back**: chin .08 behind the upper lip. A chin as far forward as the lips makes the jaw look heavy.

- **Forehead and eyes:** the forehead stands only .05-.08 in front of the line between the eyes, and the bridge between the eyes almost not at all. More, and forehead and bridge hide the far eye in three-quarter view.
- **Contour:** keep the line along the middle strip (|x| below .015) so nose and lips are drawn in profile and in the far edge of the three-quarter view; set it to 0 beside it, so the front stays clean.
- **Eye from the side:** its outer corner is .1 further back than the inner one. Less inset toward the nose (.015 instead of .03) and a light rim there, or a brown strip appears in front of the eye.
- **Hair from the side:** side locks stay behind the outer corner of the eye (z below .17 at eye height). A profile without an eye looks like a doll with a helmet.
- **Ear from the side:** half a head behind the nose, tilted back 15°, with one drawn fold and one curve for the bowl.

### Front and three-quarter
- The widest line of the front view lies **in front of** the jaw line. If the three-quarter face looks too wide or long, narrow the jaw in x. Do not squash the head front to back: that gives a flat mask.
- Cheek line: a full, gentle curve from the outer eye to the chin. Give it its own edge loop.
- Forehead round; flat only near the center.
- **Nose:** a small wedge with soft bridge and flat underside, tip .10-.12 in front of the face. No nostrils; one small soft diamond of shade below.
- **Mouth:** almost no lip volume. Pull the corners back so it wraps around the form. For opening mouths, give corners real thickness instead of one shared point.
- Ears: simple plate and bowl, top between brow and eye, lobe at nose height, standing off toward the back (x .40); often under hair.

## 3. Eyes
Layers, from back to front. Do not use a ball, and do not tilt a flat eye plate to fit the face.
1. **Opening** cut in the skin. Center (.181, -.15), .18-.19 wide, .08 (calm) to .13 (round) high. The outer corner lies further **back** than the inner; that narrows the far eye correctly.
2. **Rim:** short wall going inward, tinted skin color.
3. **White plate** .02 behind the skin, following the face curve, slightly gray-blue; **shadow band** under the upper lid.
4. **Iris:** taller than wide (.112 x .124), its top cut by the lid. Almost black under the lid, the color in the middle, a light spot at the bottom, dark edge: a smooth gradient, so do not simplify this piece. The pupil is one filled dark ellipse; a ring looks like a target.
5. **Highlights** slightly in front, on the **same** side in both eyes: a large one near the lid beside the pupil, a small one low on the other side. Smaller in narrow eyes, or they cover the pupil.
6. **Upper lash:** the thickest line of the face, one band .02-.025 high, a fine tip at the inner corner, two or three slim points that bend up at the outer end. A warm red wedge at the outer corner is optional, not for children. Thin lid crease above. Lower lash only on the outer half.
7. **Brow** .155 above the eye center: one thin, almost level arc (.008), a little lower outside. A strong arch looks worried.

Setting iris and white behind the skin gives depth and makes the eyes seem to follow the viewer. Keep the plate from extending toward the nose, or it pokes through there.

| Type | Upper lid | Outer corner | Height |
|---|---|---|---|
| Round | high arch | level | 1 |
| Sharp | flatter | higher than the inner | .75 |
| Gentle | soft arch | lower than the inner | .9 |

## 4. Lines and color
Lines: lash > brow > mouth > crease > nose mark. Colored darks (toward the hair for lashes and brows, toward warm red for mouth and crease), not black.
Mouth .09-.12 wide at y -.376 and a short soft shade below. Blush: a soft gradient in the vertex colors below the eyes and on the lids, half strength or less; three drawn strokes are the comic version.
Hair casts a **drawn shadow** on the forehead: the bang shapes shifted down by about .035.

## 5. Topology and expressions
- Loops around eyes and mouth, along the cheek line and jaw; dense at lids and mouth, sparse on skull and forehead.
- Vertices where the shadow border shall run: shadows can only be shaped where vertices exist.
- Expressions: shape keys for brow, upper and lower lid, mouth. Minimum set: blink, happy, angry, sad, surprised, five mouth shapes. The anime builder makes them (`../starters/anime-figure/GUIDE.md`, Moving face; code in `expressions.js`). How they work, for your own faces:
  - **Lid:** a strip of skin folded away at the edge of the opening. The key pulls it over the eye, in front of every eye layer; the lash moves with its edge. Do not shrink the eye: the skin around it would have to stretch. Its fixed edge laps .004-.016 onto the skin, or white slivers show in the corners; color and shade it as it lies when closed.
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
| Far eye gone in three-quarter view | forehead or bridge too far forward, or face round instead of flat between the eyes: tables in section 2 |
| Far eye too wide, or white shows in profile | flat or tilted eye: move the outer corner back |
| Staring | iris fully visible, no lid shadow, highlights mirrored |
| Hole or bump beside the nose | bridge detached from the face, or eye plate too wide |
| Contour drawn around the nose in front view | set contour width to 0 beside the middle line, not on it |
| Good front, flat or empty profile | no dip between the eyes, no raised tip, no contour on the middle line: profile table |
| No eye in profile | side locks too far forward |
| Head too thin below, seen from the front | cheeks lose width too early: keep .31 at y -.25 and .26 at y -.34 |
| Good front, long three-quarter | jaw as wide as the face front: narrow it in x |
| Old or male by accident | long lower face, small eyes, visible lips: lower the eyes, shorten the chin |
