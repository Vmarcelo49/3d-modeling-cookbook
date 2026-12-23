# Character editor

Turning any parametric character into a creator with sliders, swappable parts and saving. Read the guides for the
parts involved first: an editor multiplies the flaws of its base model.

**A working body to copy:** `starters/body.js` is an editor body in one file: two bases, 18 sliders with tested limits (`SLIDERS`), ready types (`TYPES`), clear errors. `starters/hands.js` does the same for hand poses.
Build the interface from these lists instead of writing a second set of names.

## 1. State
- One object of defaults and one of current values. Merge saved data over defaults, so old saves survive new options.
- Express parameters as **multipliers or offsets from the base** (jaw 1.0, chin +.02), not absolute coordinates.
- Anything attached must read the same parameter as its base: lids, lashes and brows follow eye spacing, otherwise parts drift.
- Find limits by testing both ends of every slider, alone and combined. Clamp to where it still looks good.

## 2. Two ways to vary a shape
| Way | Good for | Cost |
|---|---|---|
| Rebuild from parameters (SDF, procedural) | wide variety, browser tools | time per change |
| Blend shapes / morph targets on a fixed mesh | games, animation, shared rig | authoring each target |

For a game prefer morph targets plus bone scaling: the same skeleton, clothes and animations keep working.

## 3. Rebuild only what changed
| Changed | Redo |
|---|---|
| Bone structure or proportions | that mesh, then whatever sits on it |
| Eyes, brows, mouth lines, hairstyle | only those parts |
| Colors | materials or vertex colors |
| Background, light | nothing on the model |

Keep groups separate, dispose of replaced GPU resources, but not of shared ones.

## 4. Interface
- Generate controls from a list of `{key, label, type, min, max}`, grouped by topic, labels in the user's language.
- Expensive changes apply on release, or show a coarse version while dragging. Say that it is updating.
- Move the camera to the part being edited. Side panel on desktop, bottom sheet on phones.
- Randomize inside the middle 70% of each range and from curated palettes. Offer undo, reset, and locking a section.
- Give body type, features, hair and clothes as independent choices, with a full range of skin tones and hair textures.

## 5. Save and export
Versioned JSON; localStorage inside try/catch; short share code; PNG portrait; GLB for the engine.

## 6. Test
Each slider at both ends; each hairstyle with the widest and narrowest head; long hair against shoulders and clothes; darkest and
lightest skin under the scene light; phone width.
