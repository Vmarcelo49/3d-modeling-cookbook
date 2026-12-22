# Techniques

Choose per part, not per project: one character normally mixes three or four of these.

| Shape | In code | In Blender or similar |
|---|---|---|
| Continuous organic mass (body, head) | SDF, then surface nets | box model + subdivision, or sculpt + retopology |
| Long form with changing section (limb, torso, foot) | `loft` from a ring table | cylinder with one edge loop per ring |
| Thin tapered form (lock, brow, lash, lace, horn) | `tube` along a curve | curve with bevel and taper |
| Very fine hair | hair cards or merged strands | hair curves converted to cards |
| Hard, regular form (sole, buckle, helmet) | primitives, or SDF with rounded edges | box model with bevels |
| Flat graphic marks (drawn face, emblem, pocket) | `S2` shape + `decal` | texture, or knife-projected faces |
| Independent movers (eyes, teeth, accessories) | separate mesh | separate object |

**Which tool?** Follow the project. With Blender available, prefer it when hand-editable topology or sculpting
matters; Claude can drive it with `blender --background --python script.py`. Use code when the result must be parametric, live in a browser, or no 3D
app is installed. Scans or purchased bases suit photorealism: neither code nor box modeling reaches it alone, so say so early.

## Code: signed distance fields
A function returns the distance to the surface, negative inside. `scripts/sdfkit.js` has tested helpers:

- Shapes: `ell` (ellipsoid), `cap` (capsule with two radii), `box` (rounded), `loft` (ring table).
- Combine: `uni` (smooth union), `sub` (carve), `int` (intersect), each with a blend radius `k`.
- More shapes: `egg` (one smooth stylized head or body, safe to enlarge for hair or helmets), `rod` (bent, tapering chain).
- Garments and sheets: `trim` (clean cut), `cull` (remove hidden parts), `thicken` (sheet to solid with lining), `sheet` (grid from a formula: skirts, capes, ribbons).
- Shading: `bendNormals` (lean normals toward a simple form).
- Surface: `project`, `tube`, `decal` (drape a 2D shape), `paint` (recolor with a clean border), `outline` (contour mesh).
- Output: `surfaceNets`, `simplify`, `merge`, `mirrorX`, `stats`, `autoWeights`, `toGLB`.

```js
const K = require('./scripts/sdfkit.js');
const arm = K.loft({ a: [0, 1, 0], b: [0, 0, 0], side: [-1, 0, 0], rings: [
  { t: 0, w: .12, f: .12, k: .12 }, { t: .4, w: .10, f: .12, k: .10 }, { t: 1, w: .06, f: .05, k: .05 }] });
const sdf = (x, y, z) => K.uni(arm(x, y, z), K.ell(x, y, z, 0, 1, 0, .15, .16, .15), .08);
const mesh = K.surfaceNets(sdf, { lo: [-.4, -.3, -.4], hi: [.4, 1.4, .4], h: .015, color: () => [.8, .6, .5] });
require('fs').writeFileSync('arm.glb', K.toGLB([{ name: 'arm', mesh }]));
```
In `loft`, front = side × axis. For an axis pointing down, use side `[-1,0,0]` so that front stays +z.

**Blend radius**, relative to the smaller of the two shapes: 40-60% between big masses, 20-35% for features, 10%
for creases. Too large melts forms together; too small looks like glued balls.

**Few shapes, well placed.** If an area needs more than about five blended blobs, replace them with one loft. Piles of blobs
look lumpy, especially from below.

**Grid step `h`.** Nothing thinner than 1.5 h survives, and hard edges narrower than that turn jagged. So:
- thicken thin shells (eyelids, shoe collars) or mesh that region finer;
- round hard edges by at least 1.5 h with `int` / `sub`;
- mesh head, hands and body from the same field in separate boxes with different `h`. Let neighbors overlap by a
  cell or two: equal field gives equal normals, so the seam does not show.

**Lines that follow a surface.** Engrave a groove by adding `depth * exp(-(distance/width)^2)` to the field. For raised
lines, find the surface with `project` and lay a `tube` on it. Never guess the depth.

Working examples of these calls, ready to copy: `../starters/cookbook.mjs`.

**Order of finishing:** mesh, `trim`, fine patterns with `paint`, `simplify` (pass the same `sdf` to keep exact normals), broad bands with `paint`, `thicken`, `bendNormals`, `outline`, weights.
Fine patterns painted after simplifying break; a band wider than the triangles works, painted as two half-space cuts.

**Enlarging a shape** (hair shell, armor) only works if its distance is good away from the surface. `ell`, `cap`, `egg` are fine; a `loft` with a flat end grows a brim.

**Normals** come from the field gradient, not from triangles. **Separate shells** (an eyeball in its socket) should
overlap by clearly more than the grid error, or the surfaces flicker through each other.

**Performance.** Test with a coarse `h`, finish fine. Halving `h` gives 4x the triangles and up to 8x the time.

## Box modeling
1. Start with a low cylinder or cube and place one loop per ring in the table, matching width and depth.
2. Keep quads, with loops running around eyes, mouth and every joint.
3. Add a loop only when the silhouette needs it. Subdivide at the end.
4. Bevel hard edges so they catch light.

## Sculpting
Block out with the same rings, remesh, sculpt large to small, then retopologize for animation. A raw sculpt is not
a game mesh: bake its detail into a normal map.

## Colors
Vertex colors are fine for broad zones and only as sharp as the mesh. For crisp borders (clothes, lips, logos) use
`paint` or `decal`, a separate mesh or material, or a texture.
