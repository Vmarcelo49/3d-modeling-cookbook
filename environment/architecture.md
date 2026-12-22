# Buildings and modular sets

For any tool. In code, start with `starters/building-kit/GUIDE.md`, which enforces everything below.

## Why modular
A house modeled in one piece is one house. Twelve pieces that fit together are a hundred houses, load faster (a repeated piece is stored once) and can be changed by level designers without a modeler.
So design the **grid and the joints first**, the beauty of single pieces second.

## The contract
Decide these before modeling the first piece, write them down, and never break them for one piece.

| | Typical | Rule |
|---|---|---|
| Cell | 2 x 2 m (interiors 1, large halls 4) | every length a whole multiple, never "about 2" |
| Level | 3 m (cozy 2.75, castles 4) | top of the wall = floor of the next level |
| Wall thickness | .2 m | the wall stands centered on the grid line |
| Walking surface | y = 0 of the piece | thickness goes down |
| Origin | walls: middle of the bottom edge. Floors: middle of the cell. Posts: the grid corner | the same for all pieces of a kind |
| Direction | outside faces +z | rotation only in quarter turns, no mirroring, no scaling |
| Joint | both ends of a wall have exactly the same section | nothing crosses the seam except roof overhangs |

Openings: door 1.0-1.1 x 2.1-2.2, window sill .9-1.0, stairs 2 cells long for one level, corridor at least 1 cell.

## The smallest set
floor, wall, wall with window, wall with door, corner post, roof slope, eave, ridge, gable triangle, flat roof, parapet. Eleven pieces make most houses.
Then add one or two focal pieces (shop front, gate, balcony), used rarely.

## Hide the joints
- Pattern runs across the seam: half stones at both ends, boards at the same height, rows of tiles with the same pitch.
- Bands at the bottom and top of each wall tie the row together.
- Posts cover every corner, T and free end. That way walls never need mitered special versions.
- No light-dark gradient, stain or unique crack within a repeated piece: the eye finds it at once. Put variety into loose objects, plants, decals.
- No faces inside joints: they flicker and cost triangles.

## Design
1. Silhouette from volumes: main body, then a wing, tower or second roof height. Rule of three heights.
2. Rhythm: windows every cell or every second cell, aligned between levels.
3. A clear entrance: door in the accent color, step, canopy or a larger opening.
4. Three values: walls light, roof middle, base and trim dark, or reversed at night.
5. Stylized: thicker frames, posts and tiles (1.5 times), fewer and larger stones, roof steeper and wider than real.

| Style | Walls | Roof | Marks |
|---|---|---|---|
| Fairy-tale village | light plaster, dark timber | steep, red or thatch, wide overhang | shutters, flower boxes, chimney |
| Town | brick, light trim | dark slate, several levels | shop fronts, awnings |
| Castle | large stones | flat with battlements | few openings, thick posts, flags |
| Forest cabin | horizontal boards | shingles in green or brown | stone base, porch |
| Space station | panels with gaps | flat, technical | light strips, orange or yellow accent |

## Check
1. Place three copies of every wall, floor and roof next to each other: no line may betray where one ends.
2. Turn a wall by 90 degrees at a corner: post covers it, nothing sticks out.
3. Stack two levels: no gap, no doubled edge.
4. Count: each piece should be used at least 3-5 times on average.
5. Walk through: doors at least 1 m wide in the clear, no dead rooms, stairs with free height above.

## In the engine
Import single pieces, snap the editor to the grid size, use instancing. Simple box colliders per piece. Merge distant buildings into one mesh.
