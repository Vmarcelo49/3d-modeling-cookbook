# Wind and rain

For any tool or engine. In three.js start with `starters/effects/GUIDE.md`, where all of this exists.

## Wind
Wind is invisible: it is told by things that react. **One wind for the whole scene** (direction, strength, gusts), read by everything.

| Layer | How | Amount |
|---|---|---|
| Gusts | large soft noise pushed across the ground in wind direction; neighbors bend together, a light band runs over the meadow | 10-30 m wide, 2-6 m/s |
| Own swing | each plant with its own phase | a tenth of the gust |
| Flutter | fast, small, only tips, leaves, flags | 3-5 per second |
| Flying things | leaves, petals, dust | 30-250 in view |
| Drawn lines (anime) | long white ribbons, thin at both ends, some with a loop | 6-16, visible one second each |

- Bend grows with height squared: zero at the root. Rotate the blade, do not push the tip sideways, or it gets longer.
- Grass: 3 blades per tuft, 3 triangles per blade. Dark at the root (= color of the ground), light at the tip, tip lighter inside a gust. Turn blades halfway to the camera, that doubles the visible area.
- Trees: crowns move as a whole a little (2-5 % of height), leaves flutter. The trunk hardly moves.
- Flags and capes: weight along the cloth from the fixed edge, wave runs outward.
- Hair and clothes of characters should lean the same way.

## Rain
Four parts sell rain; the drops are the least important one.

| Part | How |
|---|---|
| Streaks | thin quads in a box around the camera that wraps: same drops forever. 1500-6000, .4-.7 m long, 10-15 m/s, slanted by the wind. A second, wider box for distant drops |
| Splashes | small crowns where the drops land, 150-500 around the camera, .3 s each |
| Wet ground | 30-40 % darker, smoother, puddles in low flat places with rings and the sky in them |
| Air | overcast sky, softer light, fog from 15 m. Without it the rain looks like scratches on the picture |

- Shelter: photograph the scene from above once; a drop below that height is not drawn. No rain under roofs, bridges and trees, dry ground there.
- No drops closer than .6 m to the lens.
- Amount: drizzle .3 (short, hardly visible), rain .6, storm .9 (long streaks, strong slant, gusts, darker).
- Anime: fewer, longer, lighter streaks, clear crowns and rings. Realistic: many thin faint streaks; the wet ground does the work.

## Snow and embers
Same box around the camera as rain. Snow: 1000-2000 soft dots, 3 cm, .9 m/s, swaying sideways; white-blue ground, shadows blue instead of gray, snow only on top of things, haze from 10 m. Embers: 500-1000, rising .7 m/s, pale core and orange rim, dark surroundings.

## Performance
- No particle list in program code: position = start + speed x time, wrapped, all in the vertex shader. One draw for thousands of drops.
- Grass: tiles of about 9 m, skip those behind the camera, draw fewer and wider blades with distance, nearest tiles first.
- Wet ground is a change to existing materials, not a second layer.

## Failures
| Symptom | Fix |
|---|---|
| Meadow wobbles like jelly | everything in one phase: add gusts that travel, and own phases |
| Things lean in different directions | separate winds: use one |
| Bald ground between blades | root color = ground color, tufts instead of single blades |
| Rain indoors | shelter picture missing, or not renewed after building |
| Rain invisible | sky too bright: overcast, darker background, fog |
| Rain moves with the camera | box follows without wrapping the start positions |
| Wind lines look like hair on the lens | too many or too close: fewer, .7 m above ground, 3 m from the camera |
