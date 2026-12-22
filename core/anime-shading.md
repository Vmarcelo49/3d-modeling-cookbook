# Anime shading

How to get clean two-tone light on a 3D model. Half of it is modeling work (normals, contour data), half is the shader. Basics of toon rendering: `styles.md`.

## 1. Normals decide the shadow
Two-tone light turns every small dent into a stain. Separate **shading** from **shape** by editing the normals.

| Method | Use | Limit |
|---|---|---|
| Vertices placed next to an edge | garment borders, hair tips | costs triangles |
| Transfer from a simple proxy (ball, egg, cylinder) | hair, foliage, whole face | no fine control |
| By hand, per vertex | shadow shapes on the face | needs matching topology; not for the whole body |

Starting values: face 85-90% toward an egg, hair 50% toward a ball, clothes their own normals. Kit: `bendNormals`. Blender: Data Transfer or Normal Edit modifier.
Edited normals must be exported (custom normals) and **not recalculated on import**. Subdivision discards them, and strong facial bones rotate them.
Contours need the true surface direction: store averaged normals separately, for example in the tangent or a UV channel. Vertex color does not follow the bones.

## 2. Light in two tones
```
half   = dot(N, L) * 0.5 + 0.5
lit    = smoothstep(edge - soft, edge + soft, half * ao)   // soft .01-.05
color  = lerp(base * ramp(materialId, half), base, lit)
```
- Shadow colors come from a **ramp texture**, one row per material (skin, fabric, metal, leather...), optionally a second set for night. Skin shadow goes to orange-red, white cloth to lavender or blue-gray.
- Typical control map (varies by game): one channel for highlight strength, one for permanent shadow (folds, under collar), one for highlight mask, one for material ID. Define your own and document it.
- Light direction per character, often flattened in height, so faces stay readable. A little received scene shadow, not all of it.

## 3. Face shadow map
Normals alone rarely give good face shadows while the light turns. The usual solution is a gradient texture:
1. Paint 7-9 black-white shadow shapes for light from front to side (0-90° and beyond), each growing out of the previous one. Include the light triangle on the far cheek.
2. Turn each into a distance field and blend them into **one gray map**: each pixel stores the angle at which it becomes dark.
3. In the shader, with the light flattened to the head's horizontal plane:
```
f = dot(headForward, Lxz);  r = dot(headRight, Lxz)
map = sample(faceMap, r > 0 ? uv : float2(1 - uv.x, uv.y))    // mirror for the other side
lit = map > threshold(acos(f) / PI)                           // sign depends on how the map was painted
```
Pass the head bone's directions every frame. Import the map as linear, not sRGB, uncompressed if banding shows. UVs of the face must be symmetrical.

## 4. Contour
**Inverted hull:** second pass, vertices pushed outward, only back faces drawn. Controllable per vertex; does not draw lines where meshes intersect. Screen-space edges do, but give less control. Both combine well.
- Width in vertex color: 0 at nose, inner mouth, deep folds; thin on hair and small parts; thicker on large forms.
- Width by distance: one studio reports about 1-3 mm for close-ups and 7-10 mm in long shots. Scale with camera distance and `tan(fov / 2)`, with limits.
- Color: dark, saturated version of the material, not black.
- Push the hull away from the camera where inner lines disturb (hair, lashes): only the outer contour remains.
- Exported as mesh (kit `outline`), it works in every engine but doubles the triangles. Prefer the shader for final use.

## 5. Finishing
| Effect | How |
|---|---|
| Rim light | compare depth with a point offset toward the light: even width, unlike Fresnel. Fresnel times N·L as the simple version |
| Hair highlight | painted shapes or a mask, shown when lit; or anisotropic with a hard threshold |
| Metal | matcap or banded ramp from the view-space normal, over base color |
| Hair shadow on the face | draw hair shifted along the light in screen space with stencil; static: paint it |
| Eyes and brows through hair | redraw them half transparent where hair covers them (stencil) |
| Stockings, sheer cloth | darker toward the silhouette with Fresnel |
| Bloom, tone mapping | little bloom, by mask. Filmic curves gray out flat colors: use a neutral or custom one |

## 6. Order and checks
Flat base colors; normals; one hard shadow; ramp; face map; contour; highlights; rim. Rotate the light 360° around the head and look at every 30°. View without contour and without texture as well.

| Symptom | Cause |
|---|---|
| Stains on the face | normals recalculated on import, or not edited |
| Contour gaps at hard edges | hull uses split normals: average them |
| Shadow jumps between left and right | wrong sign, or asymmetric UVs |
| Plastic look | highlight without threshold, gray shadows |
| Contour too heavy far away | fixed world width without limits |

## Sources
Arc System Works Academy slides on anime modeling and contour control (docswell.com/s/ASW_Academy, 5D2VY6 and 5LVY67); GAME Watch report on the GDC 2015 talk; community breakdowns of
Genshin-like shaders (juejin.cn 7206577654933569596 and 7207631397094948920, tianc377.github.io). The last group is reverse engineering, not official documentation; channel layouts differ by game and version.
