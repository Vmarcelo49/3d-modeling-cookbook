# Building kit

You draw a floor plan as text. The builder places finished modular pieces on a grid: walls, corners, floors, stairs and roofs follow from the plan.
It **enforces** modularity: there are no free positions, every piece is checked against the contract of its kind, and the build stops with a reason if one does not fit or repeat.

## Steps
1. One line each: use of the building, look, what makes the outline interesting (wing, tower, second level).
2. Copy the nearest example: `node <skill>/starters/building-kit/build.mjs --copy cottage my-house.js`. Examples are not looks: `look` is set inside the file
   `cottage` (L shape, gable), `townhouse` (three levels, shop fronts), `keep` (castle with towers), `cabin` (smallest), `outpost` (sci-fi, terraces).
3. **Draw your own plan**, then look, colors, openings.
4. `node <skill>/starters/building-kit/build.mjs my-house my-house.js` (about 15 s). The first argument is a **folder**. Run it from any folder; nothing is copied or written into the skill.
5. Open `my-house/building-review.png`, `building-open.png`, `kit.png`. Fix MUST FIX and every "no". Two or three rounds.

Deliver the folder: `pieces/*.glb` (one file per piece, ready to snap), `building.glb` (assembled, repeated pieces share one mesh), `kit.json` (grid and all placements).

## Size: who walks through the doors?
`person: 1.65` (top level) is the final height of the game's characters in meters. The whole kit follows: door 1.3 times that height, walls 1.8 times, cells 1.2 times.
Default: door 1.05 x 2.15, wall 3, cell 2 m. For chibi characters of 1.2 m write `person: 1.2`: door .79 x 1.61, wall 2.25, cell 1.5. Give the same value to every building of one game: use the average height of the characters. It works in steps (about 1.45, 1.65, 1.85), so that cells stay on round numbers; the build prints the real sizes.
All sizes you write yourself (own pieces, holes) stay in the default measure for 1.65 and are scaled along.

## Where each option goes
```
module.exports = {
  look: 'cottage', person: 1.65, chimney: true,                 // top level
  style: { accent: '#b8473c', surface: 'plaster', emblem: 'bread', flowers: true },   // colors and materials
  modules: { 'my-lamp': { kind: 'object', parts: [ ... ] } },   // own pieces, optional
  levels: [                                                     // one entry per floor, with everything that has a place
    { plan: ['AAA', 'AAA'], doors: [[1, 1, 'front']], windows: 'all',
      place: [{ piece: 'porch', cell: [1, 1], side: 'front' }, { piece: 'my-lamp', cell: [0, 0] }] },
  ],
};
```

## The plan
```
levels: [
  { plan: ['AAAB',        // back row
           'AAAB',
           '..CC'],       // last row = front, faces the viewer
    doors:  [[1, 1, 'front'], [3, 0, 'left']],   // [column, row, side], counted from 0 at the left and at the back
    arches: [[2, 1, 'front']],
    windows: 'all', roof: 'gable' },
  { plan: ['AA..', 'AA..', '....'] },            // next level, same size of plan
]
```
- Letter = room, `.` = outside. Different letters get an inner wall between them, equal letters stay open. Every inner room needs a door or arch.
- Sides are as in the picture: `front` (down in the plan), `back`, `left`, `right`.
- One cell is 2 x 2 m: a room of 2 x 2 cells is small, 3 x 3 comfortable. Houses 3-5 cells wide look best.
- A level may only stand on cells of the level below. Cells without a level above get a roof automatically, also over the entrance: let the upper plan cover the door if you want a flat front. A wing of one or two cells beside a higher part gets a single slope leaning against it.

| Level option | Values |
|---|---|
| `windows` | `'all'`, `'second'`, `'none'` or a list like doors |
| `doors`, `arches`, `open` | lists of places: door with leaf, wide opening, no wall at all |
| `walls` | a special wall at a place: `[[0, 1, 'front', 'wall-shop']]`. Ready: `wall-shop` (large window with striped awning); own ones in `modules` |
| `stairs` | `[[0, 2, 'back']]`: starts in this cell, climbs over the next one in that direction; both in one room. The opening above is made automatically |
| `roof` | `'gable'`, `'flat'`, `'none'`. Default: gable on top, flat for terraces |
| `ridge` | `'x'` or `'z'` to turn the gable roof |
| `edge` | border of flat roofs: `'parapet'`, `'battlement'`, `'railing'`, `'none'` |
| `repeat` | `3` stacks the same level three times (towers, blocks) |
| `place` | `[{ piece: 'my-lamp', cell: [1, 2], side: 'front', turn: 1 }]`: a piece in a cell; with `side` it hangs on that wall (origin = bottom middle of the wall, outside = +z, wall surface at z .1). Ready for the cell of the door, `side` as the door: `board` (wide shop sign above it), `sign` (hangs on a bracket at its right), `lantern` (at its left), `awning`, `porch` (deck, posts, railing and small roof, one cell wide); also `chimney`, `step` |

## Look
`look`: `cottage`, `town`, `castle`, `cabin`, `scifi`. Change it with `style`:
`wall`, `base`, `trim`, `accent` (door, shutters), `roof`, `floor`, `glass`, `light` (color of lit windows, for night) as colors; `shutters`, `flowers` true or false;
`surface`: plaster, timber, brick, stone, planks, panels; `floorType`: planks, tiles, stone, panels; `roofType`: tiles, shingles, planks, panels.
Top level: `chimney: true`, `grid` (2), `height` (3), `rise` (height of the roof per cell, 1.5; steep 2, flat .8).

`style.emblem` = picture on `board` and `sign`: bread, cake, cup, beer, bed, sword, potion, fish, coin, flower, star, heart. Awnings and signs use `accent`. `board` and `awning` at the door disappear behind a `porch`: then put `sign` or `board` on the wall of the next cell.

## Own pieces
```
modules: {
  'wall-wide': { kind: 'wall', hole: { w: 1.4, h: 1.9, y: .5, fill: 'glass' },       // width, height, sill; fill glass | none | door
                 add: [{ shape: 'box', size: [1.9, .08, .8], at: [0, 2.6, .5], turn: [18, 0, 0], color: '#c8443c' }] },
  'lamp': { kind: 'object', parts: [{ shape: 'cylinder', size: [.08, 1.6], at: [0, .8, 0], color: '#333a44' }, { shape: 'ball', size: [.3], at: [0, 1.7, 0], color: '#ffe08a', glow: true }] },
}
```
Shapes: `box` [w, h, d], `ball`, `cylinder` and `cone` [diameter, height], `ring`, `lathe` with `points` [[radius, y], ...], `tube` with `points` and `size`.
Axes of a piece: x along the wall, +y up, +z outside, y = 0 at the floor. Walls and edges are 2 long: `x` must stay between -1 and 1.
Kinds and what is checked: `wall` (length, height, equal ends; the body always comes from the kit), `low` (length, equal ends), `floor` (fills the cell, surface at 0), `post`, `object` (stays in its cell).

## Recipes
| Request | Plan and look |
|---|---|
| village house | `cottage`, L or T shape, `flowers: true` |
| tavern, large house | two levels, one-level wing beside it with `open` front (stable), `place: [{ piece: 'sign', cell, side }]` with cell and side of the door, `lantern` |
| tower | 2 x 2 or 3 x 3, `repeat: 3`, `roof: 'flat'`, `edge: 'battlement'`; wizard tower: `rise: 2.5` with gable |
| castle | ring of rooms around `.` as courtyard, corner cells one level higher, `open` or arch as gate |
| shop, bakery, smithy, inn | `town` or `cottage`, door in the middle of the front, `wall-shop` left and right of it in `walls`, `place`: `board` over the door plus `sign`, matching `emblem`. The upper level covers the whole front, otherwise a terrace or porch roof appears over the shop |
| barn, stable | `cabin`, 3 x 4, `windows: 'none'`, own wall with a hole 1.5 x 2.3, `fill: 'none'` |
| dungeon, interior | `castle`, many letters, `roof: 'none'`, `windows: 'none'`, arches; judge `building-open.png` |
| space base | `scifi`, several levels of different size, `edge: 'railing'` |
| ruin | `roof: 'none'`, some places in `open` |
| night | `light: '#ffd27a'`, darker `wall` and `roof` |

## Problems
| Symptom | Fix |
|---|---|
| "there is no wall at ..." | the side leads to the same letter; use another side or another letter |
| "hangs in the air" | the level below has `.` there |
| Boring box | add a wing in the plan, a smaller second level, `chimney`, another `ridge` |
| Too many windows | `'second'` or a list |
| Roof very high | building deeper than 5 cells: flat roof, or split into main house and wing |

Background for any tool: `../../environment/architecture.md`.
Not included: furniture, terrain, round towers, curved walls, opening windows. Door leaves are own pieces with the origin at the hinge.
