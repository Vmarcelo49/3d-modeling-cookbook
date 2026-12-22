# Vehicles

For any tool. In code, start with `starters/machine/GUIDE.md`.

## Method
1. Side outline first: it decides the type. Then front (how wide and how round), then top (nose and tail narrower than the middle).
2. Carve the main body from these views. Then cabin, wheels or engines, then attached parts, then painted panels and lights.
3. Judge the solid black side view before any detail.

## Wheels are the ruler of a car
Wheel diameter = 1.

| | Sports car | Family car | Off-road | Truck | Toy style |
|---|---|---|---|---|---|
| Length | 6.3-6.8 | 6.5-7 | 5.5-6 | 7-10 | 3-4 |
| Height | 1.7-1.9 | 2.2-2.4 | 2.4-2.6 | 3+ | 2-2.5 |
| Wheelbase | 3.8-4 | 4 | 3.5 | 4.5-6 | 2-2.4 |
| Ground gap | .2 | .3 | .5 | .5 | .25 |

Windows take a third of the height on normal cars, a quarter on sports cars. Cabin narrower than the body: side windows lean inward 15-25 degrees.
Front lights look like eyes and the grille like a mouth: slanted and thin = aggressive, round and large = friendly.
Wheels stand nearly flush with the body, turned part inside a wheel arch slightly larger than the tire (5-10%).

## Boats
Bow high and pointed, stern lower and cut off; the upper edge sweeps in a curve. The cross-section is a V in front and flat behind.
Two-color hull with a stripe at the waterline explains at once where the water is. Rails, rub strip and a small cabin give scale.

## Air and space
- Plane: wings at a third of the length, span about equal to the length; tail fins a quarter of the wing.
- Fighter ship: pointed nose, everything sweeps backward, engines at the back, larger than seems necessary, with glow.
- Freighter: blocks, visible containers, small cockpit. Small windows make a ship look huge, one large window makes it small.
- Give it a cockpit or window: it tells where front is and how large it is.

## Rebuild for the game
- Wheels, propellers, turrets, doors: separate objects with the pivot in the axle, left and right named.
- Origin on the ground between the wheels, +z or the engine's forward axis to the front, real size in meters.
- Collision from 2-5 boxes, never the visible mesh.
- Triangles: far 1-3k, normal 8-20k, hero 25-60k.

## Failures
| Looks like | Cause and fix |
|---|---|
| Bar of soap | no edges, no change in width: sharper shoulder line, narrower cabin, wheel arches |
| Shoe box | front view is a rectangle: slope the windshield and sides |
| Toy although realistic wanted | wheels too large, overhangs too short |
| Heavy vehicle floats | ground gap too large or tires too thin |
| Everything equally busy | details spread evenly: collect them at front, rear and wheels |
