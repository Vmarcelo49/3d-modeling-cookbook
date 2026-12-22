# Auras and status effects

Burning, frozen, electrified, poisoned, powered up, healed, cursed. For any engine; in three.js start with `starters/effects/GUIDE.md`, where these exist ready-made.

## What must be right
1. **Recognized in half a second**, also small and in motion. Color and direction of movement do this, not detail.
2. **The character stays readable**: outline, face, main colors. The effect is dense at the rim, below and behind, thin in front of the face and chest.
3. **It belongs to the body**: starts on the surface, follows the bones, lags a little when the character runs.
4. **It has a beginning and an end**: spreads from the feet or from the hit, dies out. Popping on and off looks broken.

## Four layers
| Layer | Task |
|---|---|
| Second skin | the model once more, a hair larger, with a pattern: tint, cracks, rim light. Carries the state from every angle |
| Particles | start at points spread evenly over the surface, move typically for the element |
| Floor | glow, frost, puddle: connects the character with the ground |
| Light (optional) | one weak point light in the main color for the surroundings |

## Vocabulary
| Effect | Colors | Moves | Skin | Particles | Rhythm |
|---|---|---|---|---|---|
| Fire | red-orange, orange, pale yellow | up, licking | dark patches, glowing cracks, hot rim | flames, embers | fast, irregular |
| Ice | sky blue, pale blue, white | hardly | ice over 60-80 %, cracks, snow on top faces | crystals from the floor, cold mist sinking, star glints | still; the animation stops |
| Electric | blue, light blue, white (or violet, yellow) | jumps from point to point | thin crawling lines, flickering rim | arcs between two points of the body, sparks flying off, jagged trails circling | 10-15 new shapes per second, with pauses |
| Poison | violet with acid green (or green with yellow) | drips down, bubbles up | blobs that run down, wave of light from the feet to the head | bubbles that pop, low mist | slow pulse, one every 2 s |
| Power | gold, light yellow, white | straight up, fast | rim light, rising bands | tall thin flames, rising sparks | steady rush |
| Heal | green, mint, cream | gently up, circling | soft rim | stars, two or three smooth trails | calm, short |
| Holy | gold, cream, white | slow, circling | whole body tinted gold, rim light | few stars, thin halo trails | calm |
| Blood curse | dark red, red, pale red | drips down | red blobs over half the body | drops, faint mist | heartbeat: short bright, long dim |
| Petrified | two warm grays, close together | nothing, from the feet up | whole body gray, pale cracks | a little dust at the feet | still; the animation stops |
| Wind | teal, pale blue, white | circling, fast | faint tint, light rim | thin trails around the body, few glints; leaves and wind lines in the scene | gusty |
| Shadow | near black, violet, bright violet | slow, up and outward | dark blobs with a bright edge | dark flames with a light rim | slow |

Change the color and keep the movement: still the same element. Change the movement: another element. For new ones (sleep, wet, sand, sound) fill in one row of this table first.

## Craft
- **Three colors with clear distance**: main mid-dark, second lighter, bright only for the smallest part. A single glowing color becomes a white blot.
- **Covering and glowing in one blend**: color multiplied by opacity, then `result = effect + background x (1 - opacity)`. Low opacity glows, high opacity covers. Pure additive light disappears in daylight.
- **Anime flames**: hard edges in three colors. Draw all outer shapes first, then all middle, then all inner ones: single tongues melt into one fire.
- **Noise breaks the shape**: flame = drop shape minus noise that scrolls upward. Never a plain sprite that moves.
- **Lightning is redrawn, not moved**: new random shape 10-15 times a second, a third of the arcs visible at a time, white core with colored glow.
- **Pattern in the rest pose of the model**, not in screen or world space, or it swims over the body.
- **Spread by distance, not by surface**: hair with many layers otherwise attracts most of the particles.
- **Fewer particles in front**: shrink those whose surface faces the camera, most of all at the head.
- Sizes in shares of the body height, so that the same effect fits a cat and a dragon.

## In the game
- Two effects at once: keep both particles, show only the skin of the stronger one.
- Enemies in crowds: skin and floor only; particles for the player, bosses and whoever is near.
- Never rely on red against green alone: movement and shape must differ too. Avoid flashing the whole screen more than three times a second.

## Failures
| Symptom | Fix |
|---|---|
| Character disappears | fewer and smaller particles, more at rim and floor |
| White blot | bright color too large, or color space applied to color times opacity: convert first, then multiply |
| Particles stay behind or float | not bound to the skeleton, or the origin is the model's center |
| Skin flickers against the model | push it out by .2 % of the height, depth offset |
| Looks like stickers | hard sprites without noise, all with the same phase and size |
| Pattern stretched or seams | pattern from texture coordinates: project from the sides instead |
| Dark contour of the model spoils the glow | exclude the contour mesh from the second skin |
