# POINT CLOUD NINE: rules, picture, choices

The play of the LiDAR scanner (key `scanner`). In `play/20270204/`: `scan-core.js` (rules), `scan-hall.js` and `scan-rig-file.js` (made by scripts), `scanner.js` (scene, hands, interface),
`scan-cloud.js` (hall and points), `scan-rig.js` (the scanner), `scan-sound.js`. Files: `assets/play/20270204/scanner/` (the hall, its distances, the nine things; the cards and the scanner's own model
stay in `20270119`). Here: `scan-again.cjs` (the hall and the things anew, one command) with `scan-bake.py`, `scan_things.py` and `scan-pack.py`, `scan-rig.mjs`, `scan-film.cjs` with
`scan-film-plan.cjs`, `scan-speed.cjs`. Tests: `tools/play-tests/scan-core.test.mjs`, `scan-people.mjs` (written players), `scan-hand.cjs` (they play with a real mouse, finger or keys), `scan-browser.cjs`.

## Why it was made anew (2026-12-30)

The owner: too easy. It was one round in which everything one had seen stayed for good and nothing pushed back. Now there are nine rounds, each with one new idea on top of the last:

| | new in it | wanted | charge with the beam on |
|---|---|---|---|
| 1 Lights out | hold and sweep, click what is asked for | 7 | 34 s (the first thing at half price) |
| 2 Right size only | two copies of a thing, much larger or smaller: the green ring is as large as the true one, at the distance the cloud has there | 7 | 44 s |
| 3 You are not alone | a robot drives up in the dark; heard, seen only where the beam meets it, turned away by half a second of beam | 8 | 42 s |
| 4 Points fade | two thirds of the light go in 6 s | 8 | 43 s |
| 5 Mirrors lie | three mirrors: a scanner sees a frame, and the room behind the glass as far away as the light had to go, with things in it that are not there | 7 | 26 s |
| 6 It took one | the robot carries three of the eight things | 8 | 26 s |
| 7 One axis stuck | the head turns from end to end by itself; one only tilts, and clicks | 8 | 25 s |
| 8 Two of them | two robots | 8 | 25 s |
| 9 Point Cloud Nine | all nine things, copies, mirrors, a robot that has one | 9 | 22 s |

## The rules

- **One charge a round.** It goes with the beam, and slowly by itself (140 to 150 s alone). A find gives 5 % back, a wrong mark costs 10 %, a mark where nothing shows 3 % (the same answer whether something stands there in
  the dark or not), a robot that hits the scanner 30 % and nearly all points. Empty: the go is over. The next go may begin at the round one came to (kept by the browser).
- **Points.** A find, more for little beam; a find with less than 3 s of beam raises the factor by one, up to five. A round and its charge left; a robot turned.
- **Things are dealt anew** each round on the free floor of the hall and in its air, never one behind another; a copy is 1.6 times larger or smaller in round 2, down to 1.35 times in the last, a reflection lies inside its glass.
- What shows less than a quarter cannot be marked. Knowing the hall by heart does not help, nor does marking everywhere.
- A second click on a thing already found costs nothing.
- The robot takes the way round the machines, never through them, and is never walled in; 2.75 m from the scanner's eye it has hit the stand. It is a robot of ours (the four-wheeled one with the gripper), no person, no monster.

## Hands

| | scan | mark |
|---|---|---|
| mouse | hold and move; the picture turns with the pointer | click |
| finger | hold or drag; the beam stands 62 px above the finger, at the edge the picture turns | tap the thing itself |
| keys | arrows or W A S D aim, Space | Enter |
| the buttons | hold Scan: the beam works where it was led last | Mark, at the same place |

The interface is version A of the arcade's (`interface.md`), layout `k-scan`: the Find card with the charge, Scan and Mark, the points, the round, and on the glass what the next find would count. A round's name
comes for two seconds, then one sentence. The nine pictures of the card lie in one file, upright. Card and figure let through what the beam finds behind them.

## The picture

- **The hall is one lit panorama with its distances**, seen from one eye point; a point is a direction and its turn, and shows as soon as enough light has met it. The baked hall is empty. The things (pictures and
  shapes from three heights), the mirrors and what is in them are laid into it when a round begins, while it is dark. One draw call for 452,000 points (260,000 on a weak device).
- **What moves is a second cloud** (30,000 points): points of the robot's surface that face the scanner, lie in the beam and are not behind anything, left where the beam met them. So a robot that drives smears, as in a real scan.
- Colours by distance: red, yellow, green, cyan, blue (near to far); a found thing gets its own. No purple.
- **After a round** all points of the hall show for a moment, that light is not the player's. **At the end** everything the player ever lit in the go comes back, the view rises over the hall and the
  cloud turns slowly from side to side behind the result (the ceiling is left out); now and then the hall's own colours run through it. Behind each thing lies the shadow a scan from one place really has.
- With less motion the end is a cut and nothing shakes. On a small upright phone the view looks further down.
- **The booth's light** (`scan-mirror.webp`, `light-hall.js`, `floorTouch`) and the scanner's model are as they were; its finishes are the project page's.

## How hard it is

Written players know only what the picture shows (how much of each thing has points on it), and differ in hand, eye and memory. The share that gets through each round on a first go, of 60 goes (`node tools/play-tests/scan-people.mjs 60`):

| % of 60 goes | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | a round |
|---|---|---|---|---|---|---|---|---|---|---|
| newcomer | 100 | 40 | 5 | 2 | 2 | 0 | 0 | 0 | 0 | 31 s |
| second go | 100 | 83 | 78 | 50 | 23 | 12 | 8 | 3 | 2 | 31 s |
| practised | 100 | 92 | 92 | 72 | 58 | 43 | 38 | 13 | 0 | 27 s |
| good | 100 | 98 | 98 | 98 | 78 | 70 | 67 | 47 | 23 | 23 s |
| good, calm | 100 | 93 | 93 | 75 | 57 | 42 | 37 | 23 | 7 | 36 s |
| good, very calm | 100 | 80 | 72 | 48 | 32 | 17 | 12 | 5 | 2 | 44 s |
| very good | 100 | 100 | 100 | 97 | 93 | 93 | 90 | 82 | 78 | 18 s |
| good, on keys | 100 | 92 | 88 | 73 | 50 | 40 | 33 | 13 | 3 | 25 s |

The hall of 2026-12-31 has three machines more, which made the rounds 5 to 9 a little easier; rounds 5 and 6 got 5 and 2 s less of charge for it. Of 300 goes the good one gets through round 5 in 74 % and round 8 in
43 %, in the hall before it was 74 % and 42 %: 60 goes are good to about 6 points.

The two calm ones have the good one's eye at the pace of a first go (8 and 11 s to the first find). They are the measure for the charge: each round by itself they win 37 to 100 % and 10 to 100 % of the time,
in 23 to 54 s. The very good one has a hand nobody has on a first go. Who does nothing, marks everywhere or knows all places by heart gets through no round.

These are programs, not people. How long a person needs for a round, and whether it is exciting, nobody has measured.

## What is true and what is invented

The hall and its distances are **calculated from the hall's own Blender model** (`hall-v8.blend`, without the stands of the two games that are gone; `gone` in `scan-bake.py`). The project's scanner has never measured this
hall and was not built to; the screen claims nothing and shows no metres. Mirrors, robots, copies, charge, light and speed are invented for play. The nine things are larger than life; the guitar, the brake disc, the aircraft
and the robot are the projects' own models. That a scanner takes a mirror for a window, and smears what moves, is how such scanners really behave; no test of the project's scanner stands behind it.
