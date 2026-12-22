# Drawn faces

Flat graphic features on a smooth head: for chibi, toy avatars, simple mascots, low poly and many cartoon styles. Here you design **marks**, not anatomy.
Head space as in `face.md`: origin at mid height, chin -.5, crown +.5.

## 1. How to put them on the head
| Method | When |
|---|---|
| Texture (atlas of eyes, brows, mouths) | many characters, animated expressions; the default in engines |
| Thin meshes draped on the surface (`S2` + `decal` in the kit) | crisp at any zoom, no textures, easily parametric |
| Shader drawing | full control, custom shader needed |

Project straight from the front, so the drawing does not distort. Stack layers with a tiny gap each (.0016) and use unlit material. Keep features within
|x| < .3: beyond that they stretch around the side. Large areas that wrap around (full beard, face paint) are painted on the head instead.

## 2. Layout
| Feature | Position | Size |
|---|---|---|
| Eyes | x ±.165, y -.03 | .15 wide |
| Brows | .115 above the eyes | .16 wide |
| Nose | y -.135 | .05-.1 |
| Mouth | y -.265 | .1-.24 wide |
| Blush | .085 outside and .13 below the eyes | .12 x .09 |

Move the block to change age: **lower and closer to the nose = younger and cuter**, higher and longer = older. Children: eyes at -.06, 5% larger. Distances
change the character more than shapes do, so try three layouts before redrawing.

## 3. Line quality
- One line family: main lines .02-.027 thick in total, details half of that. Round ends, slight taper.
- Near-black, tinted toward the hair or skin, not pure black. Brows in a darkened hair color.
- Curves with one clear direction. Wobbly or evenly rounded curves look weak.
- Slight asymmetry gives life: one brow higher, mouth pulled to one side.

## 4. Building blocks
| Part | Variants |
|---|---|
| Eyes | arc up (happy), arc down (calm), line, vertical dot + highlight, almond with iris, large dark oval with stars |
| Lashes | thicker upper line plus 1-3 short strokes outside |
| Brows | soft arc, thick, flat, angled, thin, worried |
| Nose | short hook, "u", dot, none |
| Mouth | arc, small arc, one-sided smile, open with teeth and tongue, o, cat, frown |
| Marks | blush, freckles, mole, wrinkle at mouth or eyes, beard, glasses |

**Iris eyes:** white, iris (darker at the top), pupil, one highlight at the top on the light side in both eyes, upper lid line. The lid cuts the top of the iris.
**Open mouth:** dark outline, dark red inside, white teeth as one band, tongue as a light arc at the bottom. Never separate teeth.
**Beard:** one shape in hair color with an opening for the mouth, connected to the hairline if it is a full beard.
**Age:** two short lines beside the mouth or eyes are enough. More looks dirty.

## 5. Expressions
Combine three parts. The brows decide more than the eyes.

| Emotion | Brows | Eyes | Mouth |
|---|---|---|---|
| Joy | soft, slightly raised | arc up | open |
| Content | thin | arc down | small arc |
| Anger | angled down to the nose | dot | frown |
| Sad, tired | worried (inner ends up) | line or half closed | frown |
| Surprise | thin, high | large | o |
| Playful | one raised | wink | one-sided |
| Focus | flat, low | dot | short line |
| Love, awe | raised | stars | smile |

Blinking: open, line, open, in about 0.15 s every 2-6 s. Talking: three mouths (closed, half, open) suffice. Support the expression with a head tilt and the arms.

## 6. Order
Eyes and mouth as black shapes; fix the spacing; brows; nose; color and highlights; blush and marks last. Mirror it and look at it small: imbalance shows immediately.

## 7. Failures
| Symptom | Cause and fix |
|---|---|
| Empty stare | no highlight, or iris fully visible: let the lid cut it |
| Accidentally angry | inner brow ends too low or too thick |
| Cross-eyed or drifting | highlights mirrored: keep them on the same side; check iris position |
| Mouth floats | too low or too small for the head |
| Dirty cheeks | freckles and blush overlap |
| Flickering | layers too close together or no gap to the skin |
| Stretched from the side | feature too far out: move it inward |
| Face lost at a distance | lines too thin, too many details |
