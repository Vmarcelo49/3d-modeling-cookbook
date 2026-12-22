# Face and head (sculpted)

For anime games use `anime-face.md`. For flat, graphic features on a smooth head (chibi, avatars, cartoons) use `drawn-face.md` instead.

People notice millimeter errors in faces, so spend most of the time here. Head space: origin at mid height, crown +.5, chin -.5 (1 HU tall), +z front.

## 1. Landmarks

| Landmark | y | Rule to remember |
|---|---|---|
| Hairline | +.38 | hairline-brow, brow-nose base, nose base-chin: three equal thirds |
| Brow | +.09 | |
| Eye line | 0 | **half of the head height**; beginners place it too high |
| Nose base, ear lobe | -.2 | ears span brow to nose base |
| Mouth line | -.3 | one third of the way from nose to chin |
| Chin | -.5 | |

| Size | Value |
|---|---|
| Head width / depth with nose | .66 / .93 (from the side the skull is nearly as deep as it is tall) |
| Eye width; eye centers | .13; x = ±.135 (one eye width between the eyes) |
| Nose width | .15, about the inner eye corners |
| Mouth width | .2-.22, about below the inner edge of the irises |
| Eyeball radius; iris radius | .053; .025 |
| Ear | .27 tall, .15 deep, behind the middle of the head, tilted back 10° |

## 2. Forms, large to small
1. **Skull:** ellipsoid (0, .13, -.045), radii .325, .37, .415. Widest above and behind the ears.
2. **Face block:** a loft from chin to forehead, axis at z = .08:

| y | half width | front | back |
|---|---|---|---|
| -.45 | .115 | .27 | .1 |
| -.3 | .222 | .315 | .2 |
| -.18 | .268 | .305 | .25 |
| 0 | .297 | .28 | .3 |
| +.11 | .3 | .3 | .3 |
| +.25 | .28 | .285 | .3 |

3. **Jaw line** from below the ear (.222, -.27, -.03) to the chin; **chin** as its own small mass.
4. **Planes:** front and side of the face meet along brow end, cheekbone, mouth corner, chin. This turn gives structure; without it the face is an egg.
5. **Cheekbone** (.205, -.095, .215), broad and low contrast. **Cheek fill** below it, or the face looks starved.
6. **Eye sockets**, carved before the eyes go in. The brow overhangs the eye.
7. **Mouth mound:** lips sit on a barrel shape, not on a flat plane.

## 3. Eyes
- Eyeball is a separate sphere set back in the socket: its front lies behind the brow and in front of the cheek.
- Lids have **thickness** and wrap the ball: a shell about 1.2x the eyeball radius with an almond opening. Paper-thin lids break up.
- Outer corner slightly higher than the inner. The top curve peaks toward the nose side, the bottom curve toward the outside.
- At rest the upper lid covers the top of the iris and the lower lid touches it. White visible all around means fear.
- Generate lashes from the same opening curve, so they stay attached when the eye changes.
- Add the wet highlight: an eye without reflection looks dead.
- Large stylized eyes: push the ball back or flatten it, otherwise it pokes out at the temple.

## 4. Nose
Wedge first: root between the eyes, bridge, ball, two wings, underside. Root starts at about y = .06, tip reaches z = .48. The wings are lower and further back than the tip.
Nostrils are shallow ovals under the wings, visible mostly from below. Stylized: keep bridge and tip, drop the wings and nostrils.

## 5. Mouth
- Upper lip: "M" shape, tilts downward and appears darker. Lower lip: fuller, catches light, casts a shadow below.
- The line between them matters more than the lip edges. Engrave it so it follows the surface, slightly wavy, with corners tucked in.
- Lips curve around the teeth: corners lie .04-.06 further back than the center.
- For talking or expressions, model the mouth bag, teeth and tongue.
- Stylized: a line plus a soft shadow under it is enough.

## 6. Ear
Tilted plate, outer rim, inner Y ridge, bowl, small flap in front, lobe. It leaves the head at 20-30°, not flat against it. From afar, rim and bowl suffice.

## 7. Variation: the point of a cast
Move two or three of these clearly, not all a little: jaw width, chin length, cheekbone height, eye spacing, tilt and size, brow height, nose length, width and profile, lip fullness, forehead slope, ear size.

| Toward | Changes |
|---|---|
| Feminine average | smaller jaw and chin, softer brow ridge, higher brows, fuller lips, larger-looking eyes |
| Masculine average | wider jaw, stronger brow ridge, straighter lower brows, larger nose, thicker neck |
| Young | larger skull, low eye line (y = -.05 to -.1), short nose, round cheeks, small jaw |
| Old | sagging along the jaw, nose and ears longer, deeper sockets, thinner lips, folds from nose to mouth |

Features differ widely within every population: work from references of actual people rather than one default face with a new skin color. Shift
one brow, mouth corner or the nose slightly at the end, since perfect symmetry looks artificial.

## 8. Topology
Closed loops around each eye and the mouth; a loop from nose wing around the mouth to the chin; poles on the cheek, away from creases. Blend shapes to plan: blink, brows up and down, smile, frown, jaw open, and the visemes the
game needs.

## 9. Failures
| Symptom | Cause and fix |
|---|---|
| "Off" but hard to say why | eye line too high or face too big on the skull: check the thirds and the profile |
| Flat in profile | mouth mound, chin or brow missing; skull not deep enough at the back |
| Starved or skull-like | cheekbone too strong, no cheek fill |
| Staring | iris fully visible: lower the upper lid |
| Eyes bulge or float | ball too far forward, lids without thickness |
| Ragged lid edge | lid thinner than the grid: thicken it or mesh finer |
| Pig nose from below | nostrils too large, or too many blended shapes |
| Painted-on mouth | no groove, no barrel curve |
| Brows, scars or paint float | project them onto the surface |
