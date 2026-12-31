# The race pair's look: car, world, cameras, insets

Scene modules for the two driving plays (`steering`: autocross, `brakeSim`: braking). They show things; they hold no rules, no score, no
text, no sound and no input. A play owns the renderer, the loop and the rules, and hands the car's state over every frame.

Files: `play/20270203/race-*.js`, one asset `assets/play/20270119/race/car-shade.bin.gz` (85 KB). About 62 KB of gzipped code. The
insets and the car's discs come from two published room models (`brakeSim` 119 KB, `steering` 366 KB).

## Setting up

```js
renderer: SRGBColorSpace, ACESFilmicToneMapping, exposure 1.3, shadowMap.enabled = true, shadowMap.type = PCFShadowMap
const textures = createTextures();                                   // race-material.js; shared by everything below
const course = brakeCourse();            // or slalomCourse()        // race-look-course.js
const world = createRaceWorld({ renderer, textures, course, simple }); // race-world.js; simple: phones
const shade = await loadCarShade();      // optional, the car works without it
const car = createRaceCar({ textures, shade, simple }); world.scene.add(car.root);
const brake = await loadBrakeParts(); car.fitBrakes(brake);          // race-insets.js
const eye = createRaceCamera(camera, { calm });                      // calm: prefers-reduced-motion
const disc = createDiscInset({ brake, textures, environment: world.environment.texture });
const rack = createSteeringInset({ steering: await loadSteeringParts(), textures, environment: world.environment.texture });
```

Every frame, in this order:

```js
car.update(state, dt); state.contacts = car.contacts(state.contacts);
eye.chase(state, road, dt); camera.updateMatrixWorld();
car.setDetail(camera.position.distanceTo(car.root.position) < 4.4);
world.update(state, camera, dt);
renderer.render(world.scene, camera);
disc.set({ heat, turn }); disc.render(renderer, { x, y, width, height }); // CSS pixels from the top left
```

Leaving: `dispose()` on both insets, the car, the world, the textures and both part sets.

## The state (metres, seconds, radians)

| field | meaning |
|---|---|
| `x`, `z`, `heading` | the car's middle on the ground; heading 0 is along +Z, positive to the left |
| `speed`, `distance` | m/s; metres driven (turns the wheels) |
| `steer`, `handWheel` | road wheels and hand wheel, positive to the left. Two numbers on purpose: the free play sits between them |
| `ax`, `ay` | m/s², speeding up positive, to the left positive: body roll and pitch, dampers, the driver's head |
| `heat` | 0 to 1, glow of the front discs. Not a temperature |
| `stop` | 0 to 1, stop lamp |
| `vx`, `vz`, `scrub[4]`, `contacts[4]` | world velocity; how hard each tyre slides, 0 to 1 (front left, front right, rear left, rear right): marks above 0.03, smoke above 0.45; where the tyres touch |
| `look`, `height`, `hidden` | optional: the driver's head, height, no contact darkness |

Same state, same picture: unevenness of the road follows the distance; nothing uses `Math.random`. With `dt` 0 the body takes its pose
at once (seek); marks, smoke and rolling cones only move with `dt` above 0.

## Functions

- `createRaceCar` -> `root, body, wheels, state, detail, update, contacts, setDetail(close), fitBrakes(parts), reset(), dispose()`
- `glow(heat, color)` the one scale for hot metal, used by the car and the disc inset.
- `createRaceWorld` -> `scene, key, ground, environment, cones, poles, update, hitCone(index, vx, vz), mark, smokeAt, reset(), dispose()`.
  `cones[k]` has `x, z, down`; the play decides that a cone was hit and calls `hitCone` once; the world lets it fly, tumble and rest.
- `createRaceCamera` -> `chase(state, road, dt, { close })`, `start(state, t, dt)`, `finish(state, gate, dt, { side })`, `near(...)`, `cut()`,
  `flight` (seconds of a change of camera), `calm`. `road(d)` gives `{ x, z }` of the road `d` metres ahead; the camera leans towards it.
  `finish` stands outside the gate; choose the side away from other cones.
- `brakeCourse()`, `slalomCourse(...)` -> `kind, line, half, cones, gates`. `line.sample(s, aside, out)` gives `x, z, heading, bend`.
- `createDiscInset.set({ heat, turn })`; `createSteeringInset.set({ hand, out })`: `hand` is the wheel, `out` what reaches the lower shaft
  and the rack, so the inset can show the free play too.

**For the rules of the braking game:** the drawn road and the rules' road are one: line and width come from race-course.js (6 m, 3 m either side
of the middle), through brake-course.js; `brakeCourse()` returns them. The paint lies on the edge, the cones stand just outside it.
`tools/play-tests/brakeSim-course.test.mjs` holds them together. See brakeSim.md.

## Looking at it

- `tools/studio-play-20270119/race-look.html?course=brake|slalom&live=1&insets=1` drives a made-up run. More: `view=`, `heat=`, `slide=1`,
  `stop=1`, `simple=1`, `calm=1`. Without `live=1` it waits for `window.__bench.shot({ view, t, insets, hit })`.
- Pictures, and the counts: `node race-look-shoot.cjs <out folder> <plan.json>` (needs `PLAYWRIGHT_MODULE`); `"call": "sweep"` gives the
  heaviest picture of every view around the course, `"call": "leave"` what the renderer still holds after `dispose()`.
- `node --import ./tools/studio-play-20270119/three-in-node.mjs tools/studio-play-20270119/race-look-check.mjs`: faces, course, rack, cameras.
- After any change to the body in `race-car-shapes.js` run `race-shade-bake.mjs` the same way (about 30 s), or the car leaves the baked
  shade out and says so in the console. `steering-groups.mjs` rebuilds the table of the steering model's moving parts.

## Budget, as counted (shadow pass included, 96 places around the course)

| | triangles | draw calls |
|---|---|---|
| chase with both insets, 1440x900 | 164,340 | 51 |
| heaviest close view, 1440x900 | 241,594 | 42 |
| chase with both insets, 390x844 `simple` | 155,760 | 51 |

The limit is 250,000 and 120. Close views leave about 8,000 triangles: do not draw both insets (35,000) over a close view.
**Not measured:** frames a second, 4x CPU slowdown, real phones. The bench prints its own set-up times: the CPU textures took 12 to 20 ms;
building the world took 1.0 to 1.3 s the first time in a fresh browser and about 0.05 s after that, the car 0.13 to 0.2 s. The first
number holds the ground's textures drawn by the graphics card, the light map and the shaders, not split up. **So "all textures in under
400 ms" is not shown**: it holds for the CPU's share, and is probably missed by the whole on a first visit. Build it behind the start screen.

## Invented or chosen by us

- The whole car: our own design, 1.60 m wheelbase, not taken from the team's CAD. No name, number or logo. The closed tail does not say
  what drives it; the drive shafts end in it. Its suspension is a drawing that moves believably, not a computed one.
- The disc, hub, pins and caliper are the project's published model, fitted into our wheel.
- The glow: 0 to 1 from grey through dull red to orange, brighter than real iron at the published target band. It says "hotter", not a
  number.
- The hand wheel turns 4.2 times as far as the road wheels when a play gives no `handWheel`.
- The rack in the inset moves 4 in for one turn of the pinion, the published figure, in the sense of the site's own rig.
- The place: a made-up car park at dusk; lamps, lines, cracks, old marks, trees. The braking course's outline is the published
  drawing's; that it is evened out, its width and where its cones stand are ours, and so is the whole slalom.
- Cones 0.46 m high; how they fly is a small stiff body with made-up mass and friction.
- The body's shade is baked for the car at rest; it does not follow the suspension or the steered wheels.
