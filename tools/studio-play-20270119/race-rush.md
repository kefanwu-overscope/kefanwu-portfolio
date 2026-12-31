# The feeling of speed, for the three races

`play/20270203/race-rush.js` holds what makes a race look and sound fast; `tools/studio-play-20270119/rush-measure.cjs` measures it. HOT LAP and FULL THROTTLE use all of it.
CONE RUSH has settings and does not ask for them yet.

## Why 60 to 80 km/h looked slow

Speed is seen by how far the picture of the road moves from one frame to the next (1/60 s), and by how much there is on the road that can be followed. Measured in the
three games as they were, along a run of their own bots. The figures are CSS pixels a frame, of the ground's own point under a fixed place of the screen: on the road some way ahead,
beside the car, at the lower edge.

| game | 1440 x 900 | speed | lens | eye | ahead | beside | lower edge |
|---|---|---|---|---|---|---|---|
| HOT LAP | computer | 48 to 72 km/h | 47° | 2.25 m | 1 to 2 | 12 to 19 | 29 to 47 |
| CONE RUSH | computer | 46 to 54 km/h | 45° | 2.46 m | 1 to 6 | 10 to 14 | 24 to 31 |
| FULL THROTTLE | computer | 75 to 128 km/h | 51 to 58° | 2.0 m and more | 3 to 6 | 29 to 52 | 66 to 132 |
| HOT LAP | phone, 390 x 844 | 48 to 72 km/h | 64° | 4.0 m | 2 to 4 | 9 to 14 | 12 to 19 |
| CONE RUSH | phone | 46 to 54 km/h | 62° | 3.64 m | 3 to 4 | 8 to 10 | 11 to 14 |
| FULL THROTTLE | phone | 76 to 128 km/h | 62 to 68° | 3.05 m and more | 4 to 5 | 16 to 24 | 23 to 37 |

1. **The eye stood too high.** Ground right under a camera moves with speed / height. At 2.25 m it moved two thirds as far as at 1.5 m; on a phone, at 4 m, less than half.
2. **The lens was narrow and stood still.** 45 to 47° cut off the near ground, the only part that moves fast, and did not open with speed: 50 and 100 km/h looked the same.
3. **The road showed nothing to follow.** At the middle distance the brightness of a patch changed by 3 to 13 of 255 from one frame to the next (HOT LAP, computer): plain asphalt slides by unseen.
4. **Nothing beat time.** Nothing stood beside the road at an even, short step, and a step repeated every few metres is what tells a speed.
5. **The camera was bolted to the car.** No being left behind, no running up, no shake: neither the push nor the brakes could be felt.
6. **The sound hardly changed with speed.** A motor note and a low rumble of the road, and no wind.
7. **The road itself was slow.** Twenty metres a second is 0.33 m a frame. No lens makes much of that, which is why HOT LAP's course is now drawn larger (below).

## The parts

Each can be had alone, and all are off until a game asks.

| part | what it does | how a game takes it |
|---|---|---|
| `createLens(set, { calm })` | camera behind the car: low, close, left behind under power, up on the tail under braking, its nose dipping; the lens opens with speed; a fine shake | `const o = lens.step({ speed, ax }, dt, { tall, rough })` gives `back, up, reach, aim, fov, quick`; the game places its camera by them and calls `lens.shake(camera, cssHeight)` after `lookAt`; `lens.reset()` at a cut |
| `createSweep(renderer, set, { calm, simple, low, wall })` | the edges of the picture drawn soft along the way they really move | after the game's own `render`: `sweep.draw(camera, { x, y, z, heading, speed }, { quick })`; warm its shader with `sweep.scene, sweep.camera` |
| `createPosts(places)` | slim posts at an even step beside the road, drawn only near the camera; the car knocks them over | add `posts.root` to the scene; `pack(camera)` for every picture, `touch(car, size)`, `update(dt)`, `reset()` |
| `createWind({ full })` | wind and tyres on the road, no pitch. Not together with `race-motor.js`, which brings its own (HOT LAP uses that one) | inside the game's `audio.voice`: `wind.set({ speed, slip, rough })`, `{ rest: true }` for silence |
| `paintRoad(land, set, speed, { calm })` | seams across the road at an even step, and grit that draws out into streaks | for every picture; `land` is what `buildWorld()` gave |

What it never does: white lines over the picture, a smeared car (the car and the middle of the picture are left out of the sweep), soft words (the interface is not in the
canvas), a horizon that rolls. The road ahead stays sharp, since the sweep begins halfway from the middle to the edge (`from`).

**Reduced motion:** the lens stands at `rest`; no shake, no sweep, no being left behind; seams and grit stand still.
**Weak devices:** no sweep in the low tier, and it switches itself off for good after 1.5 s of frames under 40 a second.

## Settings

`RUSH.brakeSim`, `RUSH.steering`, `RUSH.drive`. `full` is the speed at which all of it is there, in metres a second of the ground **as drawn**.

| | full | computer: back, up, lens | upright phone: back, up, lens | shake | seams |
|---|---|---|---|---|---|
| HOT LAP | 46 m/s | 3.95 m, 1.54 m, 52 to 72° | 5.7 m, 2.40 m, 66 to 81° | 1.5 px | 6 m |
| CONE RUSH | 38 m/s | 4.1 m, 1.58 m, 52 to 71° | 5.8 m, 2.45 m, 66 to 80° | 1.2 px | 5 m |
| FULL THROTTLE | 30 m/s | 4.0 m, 1.56 m, 62 to 82° | 4.4 m, 1.44 m, 72 to 90° | 1.6 px | 4 m |

An upright phone's 81° is measured from top to bottom; from side to side that is 43°. FULL THROTTLE's lens opens further than the others' because its course is at true size and its car at 110 km/h at most: nothing but the picture can make it look fast (an upright phone's 90° is 50° from side to side). CONE RUSH's numbers are a proposal; they are changed here, not in the game.

## Two speeds: over the drawn ground, and on the dial

`race-course.js` draws the course `LARGER` = 1.5 times its true size, for HOT LAP. The car crosses the drawn ground as many times faster, so the lap takes as long as at true size and half as
much road again goes by in every frame. Two rules follow:

- **Everything drawn** (camera, sweep, wind, seams) goes by the speed over the drawn ground, up to 165 km/h.
- **Everything said** (dial, results, words) goes by true size: that speed divided by the drawing's scale. `dial(speed)` in `brake-core.js` is the only place it is worked out.

**No dial of a race shows more than 110 km/h.** A game that draws its course at true size, as FULL THROTTLE does, has to be fast by other means: the low eye, walls, rails, posts and
trees close beside the road, kerbs, sound, other cars near by. This is a rule for the games and no result of a project.

## What it came to

HOT LAP, the same 13 places of the lap (`SHARES`), first version with these parts (course at true size) against the present one:

| | ground a frame | beside the car | lower edge |
|---|---|---|---|
| computer | 1.55 times (0.23 to 0.56 m, now 0.32 to 0.75 m) | 22.3 to 39.5 px, 1.77 times | 70.8 to 146 px, 2.1 times |
| phone | the same | 18.7 to 31.8 px, 1.70 times | 28.1 to 50.5 px, 1.80 times |

Least gain at a single place: 1.31 times the ground, at the end of the long straight, where the car stands at its limit either way. Against the game before all this: 15.6 to 39.5 px beside the car, 38 to 146
at the edge; phone 11.2 to 31.8 and 15.8 to 50.5.

    PLAYWRIGHT_MODULE=... SHARES=0.12,0.17,0.21,0.41,0.45,0.5,0.6,0.75,0.785,0.8,0.9,0.94,0.97 node tools/studio-play-20270119/rush-measure.cjs out.json brakeSim
    ROOT=<another checkout> ... measures that one with the same places
    node --test tools/play-tests/race-rush.test.mjs
