# Sizes that fit together

A model is only right when it fits its neighbors. glTF is in meters, so every file gets its **real final size**. What counts is the final height of the characters: doors, stairs, vehicles, weapons and mounts follow from it.

## 1. Fix the people first
Final height = soles to top of the head, without hair volume or hat.

| | Meters | Remark |
|---|---|---|
| Woman | 1.60 (1.50-1.75) | anime too: long legs change proportions, not the height |
| Man | 1.75 (1.60-1.95) | anime heroes 1.70-1.80, giants up to 2.2 |
| Teenager / child of 8 / child of 4 | 1.50 / 1.25 / 1.0 | |
| Chibi, toy avatar | 1.2 (1.0-1.3), all grown-ups alike; child .95 | either a small person in a normal world, or the measure of its own small world |

**One game, one rule.** Decide for chibi games: *own world* (recommended when everybody is chibi): people 1.2 and everything else times .73. *Mixed world*: chibis keep 1.2, buildings stay normal, and doors look large.

## 2. Everything else follows from the person P

| | Share of P | P = 1.65 | P = 1.2 |
|---|---|---|---|
| Door opening, height | 1.3 | 2.15 | 1.6 |
| Door, width | .64 | 1.05 | .8 |
| Wall, one level | 1.8 | 3.0 | 2.25 |
| Window sill | .6 | 1.0 | .75 |
| Table / seat / counter | .45 / .27 / .62 | .75 / .45 / 1.0 | .55 / .33 / .75 |
| Step of a stair | .11 (at most .15) | .18 | .13 |
| Railing | .62 | 1.0 | .75 |
| Bed length | 1.2 | 2.0 | 1.45 |

Third-person games enlarge interiors for the camera: doors up to 1.5 P, walls up to 2.2 P. Then do it everywhere.

## 3. Fixed real sizes in meters

| Vehicles, length x height | | Animals, shoulder | | Weapons, total | |
|---|---|---|---|---|---|
| bicycle | 1.8 x 1.1 | cat | .30 | dagger | .35 |
| motorcycle | 2.1 x 1.1 | dog | .55 | pistol | .25 |
| sports car | 4.3 x 1.2 | wolf | .80 | sword | 1.0 |
| family car | 4.4 x 1.5 | horse | 1.55 | two-handed sword | 1.6 (fantasy up to 2.0) |
| pickup | 5.2 x 1.9 | lion | 1.1 | axe, one or two hands | 1.0 or 1.4 |
| bus | 11 x 3.1 | elephant | 3.0 | rifle | 1.0 |
| fishing boat | 5-8 long | eagle, body | .5 | spear | 2.2 |
| small spaceship | 7-12 long | dragon | 2-4 | staff | 1.7 |

A driver must fit: seat to roof at least .55 P, a car roof reaches the chest or chin of a standing person.

## 4. In the builders

| Builder | Where the size is set |
|---|---|
| anime, chibi | `meters: 1.6` in the character file |
| realistic body | `--meters 1.75` |
| creature | `meters` = shoulder height |
| vehicles, weapons | parts are drawn in meters; `person: 1.2` shrinks the result for small people |
| building kit | `person: 1.65`: doors, walls and cells follow |

## 5. Check
Every review picture has a view "scale": a gray person of 1.65 m (building kit: your `person`) and a door frame. For a whole set put the files side by side in true size:
```
node scripts/preview.mjs hero.glb lineup.png --with horse.glb,car.glb,my-house/building.glb --views front --cols 1 --size 1400 --style toon
```
YES if: the hero fits through the door with a hand of space, the car roof is between chest and chin, a mount's back is between hip and chest, a weapon in the hand does not reach through the floor.
Never correct a size by scaling the object in the engine: change the value and build again, otherwise line widths, physics and later pieces no longer match.
