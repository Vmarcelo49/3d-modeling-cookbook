# Water

For any tool or engine. In three.js start with `starters/effects/GUIDE.md`, where all of this exists.

## Decide first
| | Anime | Realistic |
|---|---|---|
| Carried by | color bands and drawn lines | reflection, bending, color lost with depth |
| Foam | hard white rim plus one line that rolls in | clumps with holes that come and go |
| Light on the bottom | clear net of thick lines | faint net, only in shallow water |
| Sun | few hard glints | glittering path toward the sun |
| Waves | low, calm: .02-.08 m | as the weather: pond .01, lake .05, sea .2-.5, storm 1.2-2 |
| Surface detail | large lazy lines in patches | two layers of ripples in different directions and speeds |

## Order of layers (add one, look, add the next)
1. **Depth.** Everything depends on it: color, clearness, foam. Vertical depth (surface height minus ground height) stays the same when the camera moves; screen depth is easier to get but changes with the angle. Best for a fixed terrain: photograph the ground from above once.
2. **Color by depth**, never one color. `seen = exp(-depth / clear)`. Realistic: each color channel fades at its own speed, red first; that alone turns shallow water green and deep water blue.
3. **What lies below**, shifted sideways by the ripples. The shift goes to zero at the shore, otherwise the edge tears.
4. **Reflection by angle**: looking down you see the bottom, looking along you see the sky (`.02 + .98 * (1 - n.v)^5`). A two-color sky is enough; a true mirror only for calm water that is the star of the scene.
5. **Ripples**: two scrolling normal maps. One alone visibly slides. Weaker with distance, or it flickers.
6. **Foam** where land is near, around posts and rocks too, and on wave crests only from about .15 m. Storm: broad torn crests plus thin streaks along the wind; foam cover tells wind strength better than wave height does.
7. **Waves**: sum of 3-4 sharp-crested (Gerstner) waves with unequal lengths and directions within 90 degrees of the wind, smaller in shallow water.
8. **Glints** toward the sun, last and sparse.

## Colors
| Place | Shallow | Deep |
|---|---|---|
| Tropical, anime beach | `#4fd8d6` | `#1766b8` |
| Lake | `#3f9a8f` | `#0b3a4a` |
| Swamp | `#7a8a3a` | `#2c3a1c` |
| Night | `#2f6a8f` | `#0a1a38` |
| Poison, magic | `#b6ff5a` | `#4a1a7a` |

Glowing water (toxic, magic, lava) needs dark surroundings: near-black ground and trees, sky and fog in a dull version of the water color. Then hold back reflection, or the sky washes the color out.
Terrain must cut through the surface at a clear angle. Nearly flat ground at water height gives flat patches with hard edges: lower it by 30 cm or raise it to islets.

Water takes over the mood of the sky. Orange evening sky over noon-blue water looks pasted on.

## Performance
- Calculate no noise per pixel: one small texture with four noises, read a few times.
- One plane, one draw. Dense mesh only near the camera or when waves are high.
- The copy of the background costs more than the whole water shader on weak graphics: make it optional.
- True mirror = the scene again. Half size, without shadows, without small things.

## Failures
| Symptom | Cause | Fix |
|---|---|---|
| Blue plastic sheet | one color, no depth | layers 1 and 2 |
| Foam floats in open water | depth map mirrored or shifted | show the depth as gray first |
| Foam jagged | depth map too coarse | 8 pixels per meter or more |
| Hard cut at the shore | terrain not continued under water | extend it 1-3 m down |
| Pattern slides like a carpet | one layer, one direction | second layer, other angle, other speed |
| Looks like a miniature | ripples or foam too large | ripples 5-30 cm, foam rim .1-.4 m |
| Boat hovers or dives | height taken from another moment or without the sideways shift of the waves | same time and same formula as the shader; average over the hull |
| Too busy | lines everywhere | lines in patches, large calm areas |
