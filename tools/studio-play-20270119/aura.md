# aura: HEAVY DUTY, six loads against the clock

| file | |
| --- | --- |
| `play/20270204/aura-core.js` | the rules: `STEP`, `LOADS`, `create`, `step`, `result`, points, the clock, how a load leans |
| `play/20270204/aura-course.js` | the works as data: halls, gates, boxes, cones, trucks, the way to a pad |
| `play/20270204/aura-bot.js` | `bot`, and `person`: a player who sees late, on keys that are on or off |
| `play/20270204/aura.js` | the game in the frame: hands, camera, board, the dial, start and end |
| `play/20270204/aura-scene.js`, `-world.js`, `-shade.js` | the building, its light, the doors, the wet floor with its mirror |
| `play/20270204/aura-robot.js`, `-loads.js` | the robot from the published model; the six loads |
| `play/20270204/aura-marks.js`, `-eye.js`, `-sound.js` | arrows on the floor and the light over the pad; the camera; the sounds |
| `tools/studio-play-20270119/aura-robot-bake.mjs` | cuts the robot from the project's package |
| `tools/studio-play-20270119/music/scores/aura.mjs` | the music, "Heavy Lift" |
| `tools/studio-play-20270119/aura-film.cjs` | the film |
| `tools/play-tests/aura-core.test.mjs`, `aura-robot.test.mjs` | the rules; the robot against its source |
| `tools/play-tests/aura-people.mjs` | the table below: `runs=240 who=... clock=...` |
| `tools/play-tests/aura-browser.cjs` | played in the browser at three sizes |

**The game.** Fetch a load, bring it to its pad, six times, before the clock runs out. Every load is heavier than the one before. A load that leans falls if nothing is done: steer
under it, to the side it leans to. A load that falls costs 3 s and has to be fetched again. Doors close, trucks without drivers cross, the floor is wet in places. Risky driving pays a second each.

It is a game. No speed, weight, time or limit in it is a result of the project, and no text on the screen may say so. The page's own figure (about 400 lb, car and driver together) is not in the game.

## What is real and what is made up

- The robot is the project's published model, cut again from its package; `aura-robot.test.mjs` cuts it anew and compares the bytes. Only parts too small to be seen are left out, and
  the meshes are thinned (0.3 to 3 mm). The rear wheels do not steer, as on the real robot.
- The race car is the hall's own car model. It is shown **without a driver**, because no game shows people.
- The other five loads, the works, the yard, the trucks and every number in `aura-core.js` are made up.
- **No sideways crab.** The idea spoke of it, but the real rear wheels are fixed. Instead the robot turns on the spot, swings its nose on the brakes, and a tap on the brake with GO held lets the tail go.

## The hand

Up, down, left, right; mouse; two thumbs; pad. Steered far, the motors ease off by themselves (36 % at full lock), so that whoever never lets go of GO still gets round a corner.

- **The first ten seconds.** `START` in `aura-course.js`: the robot stands straight before the first pad, so GO alone takes the crate (about 2 s, no knock), and the door lies ahead. The old start pointed at a
  column. One line at the left says how to go, then `Follow the arrows`. Both roller doors are 4 m wide (3.2 before).
- **Getting free.** Held against a thing, GO with a key to one side swings the nose off to that side in 0.5 to 0.9 s, empty or loaded, also with the brake held. After backing the robot stands as soon as the key
  is up, so that right is right again. The line at the left says how to back out, and `Turn round` with an arrow when the way lies behind.
- **The save.** Three arrows stand beside a leaning load and point to the key that helps: to a side, up (off the brake, go), down (ease off); amber, then red. They and the line at the left ask `rescue()` in the
  core. `Caught it` is given only while a load is carried, and only if the hand did something; a load that comes back by itself earns nothing.
- **The camera** keeps 0.55 m from walls (`wallAt`), so that it never looks through one. At the end `free` in `aura.js` tries places round the robot, low and, where low things stand about, over them, and takes the one where least of the picture lies behind something; the ways of the trucks and the shutters count. Nothing is thinned out there, unless a truck's way crosses the sight of the robot (`clear`). A load that was falling as the clock ran out falls to its end and is in the picture too.

## Simulated players

240 runs each. They see 0.22 to 0.32 s late, press keys that are on or off, and **know the way**, which a visitor does not. They say how hard the numbers are, and nothing about how it feels: no person has played it yet. Real keys, a mouse and two fingers were driven by a program in true time, 0.22 s late, to the end and again.

| player | all six home | loads brought | spilt | bumps | seconds |
| --- | --- | --- | --- | --- | --- |
| skill 0 | 0 | 2.0 | 1.4 | 4.4 | 71 |
| skill 0.4 | 4 | 2.9 | 1.7 | 4.3 | 89 |
| skill 0.75 | 88 (37 %) | 4.4 | 1.0 | 3.3 | 111 |
| skill 1 | 173 (72 %) | 5.3 | 0.4 | 2.5 | 119 |
| GO never let go | 3 | 2.1 | 1.2 | 13.6 | 77 |
| every key held | 0 | 1.9 | 2.0 | 5.9 | 72 |
| bot, no delay | 209 (87 %) | 5.5 | 0.0 | 1.1 | 107 |

The better start, the wider doors and getting free had made it easier (skill 0.75: 105 homes instead of 86, skill 1: 183 instead of 173). The seconds were shared out anew to take that back: 17, 20, 21, 14, 15
for the first five loads (14, 18, 21, 17, 20 before). It is as hard to win as it was, and a beginner has more time at the front. With 18, 20, 20, 12, 12 only 139 and 51 got home: that is the way to make it harder.

An older state: before the motors eased off in corners the table read 0, 2, 53, 147, 1, 0 and 214 of 240. The setting (0.36, 2.5) was picked out of five by tables of 40 runs, where it showed 32 of 40 for skill 1. That was
luck: tables of 40 move by a fifth from one setting to the next. **Use 240 runs to compare two settings.**

Tried and put back: a stronger pull back to the middle while steering under a load (2.6 for 1.7: players steered too far and lost more); a motor that tips sooner (5.6 for 9.0).

## Measured

One computer with its own graphics card, headless Chrome. Not a phone.

- 1440x900: 20,190 frames of one whole run on keys, 6.9 ms in the middle, 7.5 at most; own work 1.0 ms in the middle, 10.9 at most. That run was made before the last changes; the browser test after them: 18,822 frames, 6.9 ms in the middle, 7.2 at most.
- 390x844 and 844x390, processor four times slower: frames 7 ms in the middle, 14 ms at the 99th of a hundred, one of about 2,000 over 34 ms (69 ms).
- 25 Mbit/s, the better of two loads: playable after 1.6 s, 1.80 MB in 42 requests, 352 ms standing still for shaders. Before the mirror's shaders were made ready in the background (`compile` in `aura.js` names
  its target) and the dial kept the scene's fog, it stood still for 1,147 ms.
- Music: -16 LUFS full, -18.9 base, peak -3.5 dB. Nobody has listened to it.

## In the hall

- Its machine stands in the corner right of the entrance (`hall/halls.md`), the whole robot on its deck, cut from this game's own file (`hall/robot_seven.mjs`).
- Own files: 0.43 MB code and model, 1.74 MB music. The brief's limit of 1.5 MB is read as without music: the sets of the other games are 1.56 to 4.33 MB each.
- `jet-build.js` (shared with `javelin.js` and the `jet-*` files) has one new number, `seeing.uNear`: how far round the eye things go thin. It is 1 for them, as before; this game sets 0.4 and puts 1 back when it closes.
