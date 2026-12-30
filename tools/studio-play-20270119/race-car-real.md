# The race pair's modelled car

`play/20270119/race-car-real.js` carries the same functions as `race-car.js`. A game changes one line:

    import { createRaceCar, loadCarShade } from './race-car-real.js';

`race-insets.js` has its own colours of a hot disc and asks neither module. Once nobody uses the old car, `race-car.js`,
`race-car-shapes.js` and `car-shade.bin.gz` can go.

## What a game calls

- `sky: { texture, strength }` in `createRaceCar` gives the car a stronger sky of its own (Hot Lap at dusk: 2.8). Without it nothing changes.
- `loadCarShade({ signal })` fetches the chase level. Hand the answer to `createRaceCar({ textures, shade, simple })`. Without it the car
  fetches the file itself and appears when it is there.
- `fitBrakes`, `update(state, dt)`, `contacts`, `setDetail`, `reset`, `dispose`: as before. `state.bump`, four wheel heights in metres
  (front left, front right, rear left, rear right), may be added; it comes on top of the springs' own movement.
- `setDetail(true)` fetches the close-up the first time it is asked for; until it is there, and if it never comes, the car stays as it is.
  `distance < 4.4` fits the open lot. Hot Lap's own world leaves less room: with the close-up its start screen draws 280,031 triangles
  (269,628 with the former car; the limit is 250,000), with the chase level 158,494 and nearly the same picture. Keep the chase level there.
- `ready` tells when the car can be seen (`false`: its file did not come). `close()` fetches the close-up and waits for it; the bench uses it.

## Its light

`race-car-light.js`, the same for the three races: `const light = createCarLight(car, { flap })`, add `light.root` to the scene, and once a frame
`light.update(camera, { sun, way, behind })` (`sun`: how much sun reaches the car, 0 to 1; `way`: where the sun stands; `behind`: false while the
camera walks round the car). Black carbon seen from behind, often against a low sun, is a black hole without it. A light behind the camera, one
from below behind it (the tarmac throws the sun up) and one from ahead shine on the car only and follow the sun: in the deep shade of trees
about as much as with the sun behind the camera (less, and the back was not readable on a dark road), up to twice as much against the light. `dress()` in the same file lifts the black parts a little above dark tarmac and paints the wing's upper flap: blue in
CONE RUSH and HOT LAP, yellow in FULL THROTTLE (there yellow means the visitor's own car).

## Files

| file | holds | on the wire |
| --- | --- | --- |
| `assets/play/20270119/race/car-far.glb.gz` | chase level, 62,749 triangles, and the shadow's shape, 15,721 | 517 kB |
| `assets/play/20270119/race/car-near.17998ab3f8dc4186.glb.gz` | close-up, 111,996 triangles | 863 kB |

The close-up had 184,102 triangles; `race-car-thin.cjs` left out what is never seen from outside (26,000: 120 pictures from all round, one colour
a triangle) and joined the finest of the rest. Pictures of both at 2880 x 1800 look the same. The start screen of FULL THROTTLE went from
249,773 to 177,667 triangles, its result from 258,625 to 186,519. The full file is in the history of the repository (commit 201bc2aa).

They hold the left half, the middle, one wheel and one set of spokes; the module mirrors and repeats them. Positions are 16-bit
(`KHR_mesh_quantization`, which GLTFLoader reads by itself, no decoder). `_KIND` is a byte each for material, baked sky light, bone and the
share of the next bone. The whole car is one drawing with 45 bones; spokes, their blur, discs and calipers are drawn apart.

## Colours

All materials are the list `STUFF` in the module. The blue of the stripe and of all side plates is the one line `const BLUE`.

## Looking at it

`race-car-bench.html?course=brake|slalom&view=...&day=1&old=1` is the look bench with this car (`old=1`: the former one, `day=1`: a plain
daylight that only the bench has). Pictures: `node race-car-shoot.cjs <out folder> <plan.json>`; an entry with `"call": "sweep"` counts
triangles and calls along the course, `"call": "leave"` shows what is left after leaving.
