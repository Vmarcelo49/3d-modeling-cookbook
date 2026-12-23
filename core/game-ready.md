# Game ready

A beautiful mesh that cannot bend or load is not finished. Confirm engine and platform, then work through this.

## Triangle budgets (whole character, starting points)
| Use | Triangles |
|---|---|
| Crowd or mobile background | 1k-5k |
| Mobile or web main character | 8k-25k |
| PC or console main character | 30k-100k |
| Cinematic close-up | 100k+ |

Rough split: head and hair 35-45%, hands 10-15%, the rest on body and clothes. Draw calls often cost more than triangles:
merge parts that share a material.

SDF meshes spread triangles evenly, which wastes them on flat areas. Run `simplify` from the kit (often 50-70% fewer), raise `h`, or mesh parts separately.
For other files use Blender Decimate or `gltf-transform simplify`. Busy patterns belong in a texture: every painted border costs triangles. For animated heroes, retopologize.

**LODs:** about 100%, 50%, 25%, 10%. Remove fingers, laces and inner mouth early; keep the silhouette.

## Splits
Separate meshes for what is swapped or shaded differently: body, head, eyes, hair, each garment, shoes. Under
opaque clothes, delete the hidden skin; it otherwise pokes through when moving.

## Pose and skeleton
- Model in **A-pose** (arms 35-50° away from the body), or T-pose if the animation library needs it. Fingers slightly bent, knees and
  elbows bent 3-5° so IK knows the direction.
- Hands: the person builders export five fingers with 14 bones per hand and 17 clips per side (`hand.R|fist` ...). Play them as an additive or masked layer over the body animation; see `../human/hands.md` section 7.
- Faces of the anime builder have shape keys (`blink`, `happy`, `aa` ...) on the mesh `face`: blend shapes in Unity and Godot, morph targets in Unreal and three.js. Set them by name, or play `face|blink` as a second layer; see `../starters/anime-figure/GUIDE.md`, Moving face.
- Movements (`move|walk`, `move|attack` ...) are in every person of the builders: `../human/movement.md`.
- Minimum bones: hips, spine, chest, neck, head; per side clavicle, upper arm, forearm, hand, thigh, shin, foot. Add toes, fingers and
  twist bones when visible. Match names and hierarchy to the target (Mixamo, Unity Humanoid, Unreal Mannequin) before weighting.
- Joint centers sit inside the flesh: knee slightly behind the middle, shoulder inside the deltoid.
- A mesh and a bone must not share a name. Loaders look bones up by name and may rename or animate the wrong one.

## Weights
- `sdfkit.autoWeights` or Blender automatic weights give a first pass. At most 4 bones per vertex, sum 1.
- **Limit reach:** left-leg bones must not touch the right leg (`mask` option). Same for arm against ribs and between fingers.
- Head is 100% head bone from the jaw up, or the rigid eyes drift out of their sockets.
- Eyes, teeth, helmets, shoes' soles: one bone each, weight 1.
- Three loops around elbow, knee and finger joints; more around shoulder and hip.

**Test poses** (use `--pose` in the preview): arm overhead, elbow 120°, knee 120°, thigh forward 90°, head turned 60°, fist. Look for collapse, candy-wrapper twist and parts left behind.

## UVs and textures
Seams in hidden places: inner arm and leg, back of the head, sole. Give the face more texture space than its area suggests. Mirrored
halves may share UVs if nothing is asymmetrical. Usual size: 1k-2k per character, 512 on mobile.

## Export
- glTF/GLB for Godot, three.js, Unity (with a glTF package) and Unreal; FBX if the pipeline expects it.
- Meters, +y up in glTF, character facing +z, origin on the ground between the feet, transforms applied, scale 1.
- Colors: glTF vertex colors are linear; `toGLB` converts from sRGB.
- Unity and Unreal use other axes: let the importer convert, do not rotate the mesh by hand.

## Final checks
- [ ] No inside-out parts and no unplanned holes (`sdfkit.stats` reports open edges)
- [ ] Triangles, materials and bones within budget
- [ ] Feet on the ground, real-world height correct
- [ ] Test poses hold up
- [ ] File loaded in the target engine, or stated as not tested
