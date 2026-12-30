# The landscape of the racing games

`play/20270119/race-scenery.js` builds a bright landscape in late afternoon light round any course: road with rubber and shine, kerbs, verge,
barriers, tyre walls, stand with people, tents, flags, arch, balloons, trees, fields, hills, clouds, sun. It is made for FULL THROTTLE, HOT LAP and
CONE RUSH. Lab page: `tools/studio-play-20270119/scenery-lab.html`. Tests: `node --test tools/play-tests/race-scenery.test.mjs`.

## Use

```js
import * as scenery from './race-scenery.js';
const pictures = await scenery.loadScenery({ signal: ctx.signal, simple: ctx.lowTier });
const world = scenery.createScenery({ renderer, textures, pictures, course, simple: ctx.lowTier, scene: stage.scene });
// textures: createTextures() of race-material.js, the same the car uses
const car = createRaceCar({ textures, simple, shade: await loadCarShade(), sky: { texture: world.environment.texture, strength: 1 } });
camera.far = 9000; camera.updateProjectionMatrix();         // the hills stand up to 6 km away; race-camera.js sets 1200
// every frame, after the camera has moved and before drawing:
world.update({ x, z, heading, height, contacts }, camera, dt, others);
// at the end:
world.dispose(); pictures.dispose();
```

`contacts` are the four tyres on the ground (`{ x, z }`), for the dark under them. `others` are up to five more cars (`{ x, z, heading }`), each with
the dark under it and a computed shade away from the sun. The live shadow covers 16 x 16 m round the visitor's car; near it the two change over. `hidden: true` in the state takes the car's shade away. `world.heightAt(x, z)` and `world.normalAt(x, z, out, reach)` lay a car
on the ground. Metres, y up, heading 0 looks along +z, left is positive.

| course | call |
| --- | --- |
| FULL THROTTLE | `fromTrack(track)` with `import * as track from './drive-track.js'`; reads its line, height, bank, kerbs, room up to the barrier |
| HOT LAP | `fromLine(line(), { half: HALF, kind: 'brake', cones: field().cones })` from `brake-course.js`; the game's own paint goes in as `extra: roadPaint(roadMap(field().zones))`, its boards are added to `world.group` |
| CONE RUSH | `groundCourse()` of `steering-look.js`: `fromLine(...)` of its road with `half: 5, kind: 'open'`, its cones, `finish` and `apron`, see below |
| anything else | `fromLine(line, { half, kerbs, kerb, room, start, grid, gravel, cones, height })`, or `testCourse()` (about 750 m) |

### An autocross ground (`apron`)

`fromLine(line, { half: 5, kind: 'open', start, finish, apron: { reach, close, before, after, arms } })` lays one wide sheet of tarmac instead of a ribbon
(`race-scenery-apron.js`): everything within `reach` metres of the course, of its straight ends made longer by `before` and `after`, and of the lines `arms`
(`[[x0, z0, x1, z1]]`, for a paddock); gaps narrower than twice `close` are filled. `course.apron.out(x, z)` is how far a point lies outside it (negative on it,
null where nothing is known). The road's shader then draws chalk at `half`, a chequered start and finish, the rubber of the driving line, joints and a painted run-off; grass is kept
short for 23 m, trees, flags, tents and the stand follow the rim, an arch stands at the start and one at the finish. Three limits: the sheet is flat; the live edge of the
sheet is known to a metre; one apron a course.

### In steps

`buildWorld({ renderer, textures, pictures, course: () => course, extra, simple, scene, breathe, plan, shine })` of `race-scenery-steps.js` makes the same landscape in about
fifteen steps and waits for `breathe(share)` after each, so that the page goes on moving. `drive-world.js` hands it FULL THROTTLE's track, `steering.js` its ground.

### Together with race-world.js

HOT LAP and CONE RUSH keep the cones, their shadows, smoke and tyre marks of `race-world.js`. Its night must go: ground, sky, lamps, lights, fog.

```js
const night = createRaceWorld({ renderer, textures, simple, scene: new THREE.Scene(), course: { ...course, rubber: false } });
world.group.add(scenery.borrow(night));   // moves only what is wanted, and lights the smoke for daytime
// each frame: world.update(state, camera, dt); night.update(state, camera, dt); then night.hitCone, night.mark and night.smokeAt as before
// at the end: world.dispose(); night.dispose();
```

`borrow` knows the order in which `race-world.js` adds its things; a test reads that file and fails if the order changes. Shown in the lab with
`?course=brake&night=1` and `?course=cones&night=1`. No game file was changed.

### Options of `createScenery`

- `look`: `'golden'` or an object like `LOOKS.golden` (sun, sky, air, colours, height of the hills). There is one look; a blue hour was not made.
- `simple`: the step for phones, see below.
- `extra`: a game's own paint on the road, the shape `roadPaint` gives. `plain: false` leaves out the edge lines.
- `props`: switches, all on: `barrier, arch, stand, tents, flags, banners, boards, village, balloons`. FULL THROTTLE may want `{ boards: false }` if it sets its own.

### What the page around it needs

- The renderer of the frame as it is: ACES, exposure 1.05, PCF shadows. HOT LAP sets exposure 1.3 for its night; with this world it must stay 1.05.
- `vercel.json` has a rule for `/assets/play/20270119/` only. **The new folder `/assets/play/20270121/` needs its own immutable rule.** Not done here.
- Three inner names of three.js 0.185 are used (`shadow.map.depthTexture` as a comparing texture). Check them when three.js is changed.

## Budgets and what was measured

28 December 2026, one Windows computer with an RTX 5080, headless Chrome, while other work kept its processor at 99 to 100 %.

| world without cars, chase camera round the whole course | most triangles | mean | draw calls |
| --- | --- | --- | --- |
| limit asked for | 110,000 | | 45 |
| FULL THROTTLE | 97,865 | 71,543 | 13 |
| HOT LAP | 93,387 | 71,108 | 12 |
| HOT LAP with the cones of race-world.js | 111,988 | 88,894 | 18 |
| CONE RUSH (its road of that day; since 29 December it has the wide tarmac, whole pictures are counted in steering.md) | 73,978 | 61,363 | 12 |
| phone step: FULL THROTTLE / HOT LAP / CONE RUSH | 60,654 / 46,630 / 40,570 | 37,923 / 33,921 / 29,769 | 13 / 12 / 10 |

| frames a second, driving, with one real car | mean | 95 % of frames under | frames over 34 ms |
| --- | --- | --- | --- |
| 1440x900, FULL THROTTLE | 165 | 6.2 ms | 0 of 992 |
| 1440x900, HOT LAP with cones | 160 | 6.2 ms | 2 of 977 |
| 390x844, phone step, processor slowed 4x, FULL THROTTLE | 165 (74 to 150 in earlier runs) | 6 ms (12 to 24) | 0 of 1,320 |
| 390x844, same, HOT LAP with cones | 162 (61 and 130 in earlier runs) | 6 ms (18 to 36) | 0 of 1,299 |
| 390x844, same, CONE RUSH with cones | 141 (99 in an earlier run) | 12 to 24 ms | 2 of 845 |

The screen refreshes 165 times a second, so 165 is the ceiling; the earlier runs shared the processor with more work.
An earlier run of FULL THROTTLE at the phone size, before the sorting of the trees was made cheaper, gave 24 frames a second with the computer busy.
The slowdown acts on the processor only. **The graphics part was not tested on a phone or a small laptop.** The world took roughly 1 to 1.5 ms at
2880x1800 on the RTX 5080, which is close to the noise of that measurement.

- Pictures: 950 KB together (limit 1.6 MB): `assets/play/20270121/scenery/`.
- Building it: 1.7 to 2.9 s on this computer, 2.2 to 4.3 s with the processor slowed 4x (phone step). It is one long piece of work: show the loading picture first.
- Leaving: no geometry and no texture of the landscape stays behind (11 and 19 before, 0 and 0 after). In the lab 9 geometries and 5 textures of HOT LAP stay: its boards and paint map,
  which the lab does not release and the game must. With race-world.js beside it one texture stayed; where it comes from was not found.
- Six cars at full detail on the grid are 863,024 triangles and 66 draw calls with the landscape and shadows. **The rivals need a plainer model**; that is not part of the landscape.
- Ground against the height FULL THROTTLE's own rules use, up to the barrier: tested to be under 3 cm. HOT LAP is flat.

The phone step (`simple`) has smaller ground and field maps, 1,600 rows of grass instead of 7,400, 1,300 trees at most instead of 4,400, near trees up
to 34 to 46 m instead of 58 to 72 m, and a smaller shadow.

## The light all three races share (29 December 2026)

`LOOKS.golden` in `race-scenery.js` holds it: sky, haze (`air`), light of the sky in the shade (`fill`), road, grass, and `film`, what the picture is made on (`light-film.js`). A game returns `film: LOOKS.golden.film`
(CONE RUSH and FULL THROTTLE a little brighter, `white: 1.14` and `1.16`: they drive away from the sun and under trees more often) and draws its small dial with `film(renderer, number)` before the picture.
What a game builds while it loads it builds inside `withFilm(renderer, look, work)`: a shader is bound to the curve, and one built under the old curve is built again when the race begins (the browser tests look for that).

- The air is clearer (the far hills are blue and darker than the sky), warm only towards the sun; the glow round the sun is pale gold and held below white (`c /= ...` in the sky's shader).
- Clouds have a lit top and a grey underside. The road is a shade darker, its stone a little bluish, so that it stays grey under the gold sun (with neutral stone it looked brown); its shine is gold, its roughness changes from length to length. The mown grass is greener than in the target pictures on purpose: no brown grass. No lilac between the glow and the blue: the last step of the sky's shader keeps green at least a third of the way from red to blue.
- The car: `race-car-light.js` lights it less from behind the camera and more from ahead, and `MIRROR` lets it mirror the sky and the land. Its own colours are not touched: where one walks round it (start, result) the sun's lamp on the car burns at half strength (`key`), or its blue looks pale.
- Measured at twelve places of the three games: white (the brightest hundredth) 207 to 242 of 255, middle 65 (all in the shade of trees) to 151, 0.1 to 1.6 % darker than 16, 0 to 0.8 % brighter than 250 (the sun itself).
- Trees, bushes, hedges (`race-trees-cards.js`) and the grass (`grass-mown`, `grass-meadow`) are AI generated pictures (Nano Banana 3 through Higgsfield, December 2026), prepared by hand-written code; nobody's photograph, no real place.
  They come from `assets/play/20270129/`, shared with the other games. The trees grown here before, with `leaves.webp`, `leaves-facing.webp` and `turf.webp`, are gone.
- Cost against the state before, both pages open side by side (a picture, before and now): 1440 x 900 HOT LAP 3.1 and 2.8 ms, CONE RUSH 1.9 and 2.4, FULL THROTTLE 2.7 and 2.5; phone size, processor four times slower: 8.5 and 8.5, 10.9 and 11.6, 9.0 and 10.0 ms.
  To fetch: 543 KB more on a computer, 265 KB less on a phone.

## How it is made

- Sky: a small table of light scattered in air, one picture of clouds, and a sun. The same table lights the haze, the environment of the car and the fill light.
- Shade: the trees and buildings throw their shade once, at the start, into a map of the ground. The car has a live shadow, and a soft dark under body and tyres.
- Trees: one picture each, turned to the camera, lit by the game's own sun through a second small picture that says which way each mass of leaves looks (`light-plants.js`).
- Grass: turf in the ground, and near the camera low rows of real blades. The verge is mown, the rest is higher, with some flowers.
- Land colours: `createLandMap(course, land, look, { later: true })` returns the map empty, with `fill(from, to)` for some rows at a time, so that a game can build it without holding the page (`drive-world.js` does).
- Clouds: `scenery-clouds.html/.cjs` computes them. Blades of grass and people: `scenery-plants.py` in Blender (it also makes leaves and turf, which are not used any more). `scenery-pack.py` makes the small files.

## What is invented

Everything but the car: hills, fields, village, stand, tents, people, flags, arch, balloons, the colours of the panels. No place, event or company is
meant; there is no writing anywhere. The people are sixteen made-up figures. The weather and the position of the sun are chosen for the picture. The kerbs
of FULL THROTTLE are drawn in whole stripes, so an end may lie up to 0.75 m from the one in its rules. HOT LAP and CONE RUSH had no landscape before; nothing
in their rules has changed.

## Lab

`scenery-lab.html?course=drive|test|brake|cones` with `&live=1` (drives), `&view=chase|start|low`, `&s=120` (metres), `&simple=1`, `&car=0`, `&night=1`
(with race-world.js). `scenery-shoot.cjs <folder> <plan.json>` takes pictures and measures (`sweep`, `gpu`, `leave`, `time`).
