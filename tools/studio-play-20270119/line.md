# line: HOLD THE LINE, the PID race

| file | |
| --- | --- |
| `play/20270203/line-core.js` | the race: `STEP`, `create`, `step`, `result`, `bot`, `pose`, points, rivals, coach |
| `play/20270203/line-car.js` | the car, its fourteen sensors, the PID loop, the tyres, the walls |
| `play/20270203/line-course.js` | three courses as data, and the sums that turn them into a road |
| `tools/play-tests/line-core.test.mjs` | the tests, about 25 s |
| `tools/play-tests/line-search.mjs` | the simulated visitors, and the searches behind the numbers below |

Rules and scene are both there. The scene's files are listed under "The scene, as it is built".

**The game.** Four small line followers race three laps, each on its own painted line between two walls. Nobody steers: a real PID loop does. The visitor drags its P,
I and D while it drives. More correction holds the car steadier and makes it slower; less makes it faster, and it runs wide into the walls, and a wall costs speed.
So: loosen for the straight, tighten just before the corner.

It is a game. No gain, time, speed or force in it is a result of the project, and no text on the screen may say so. The project's own best lap (18 s, on its own course) and
its own Kp have nothing to do with this one: do not put them side by side.

## The model

- **Car.** Two driven wheels 129 mm apart, a ball in front, fourteen sensors 143.5 mm before the axle, seven on each side 8 mm apart and none in the middle. It turns by driving one
  wheel slower than the other: `turn = (right - left) / track`. Point of reference: the middle of the driven axle, on the road.
- **Loop**, 120 times a second: the lit sensors give a reading in steps of half a pitch; it comes one reading late; `u = P e + I sum(e) + D de/dt`; `left = drive - u`, `right = drive + u`,
  both cut at the most a motor can do. The wheels follow with a lag of 0.08 s. A centred line lies in the blind middle, so a car on its line sees nothing at all, as the real one.
- **Correcting costs drive**, for two reasons: a wheel at its limit cannot go faster, so the difference is taken from the other wheel; and the higher the faders stand, the more
  drive is held back to have room for it (`heldBack`). The second is the rule of the game, chosen for play. All faders down: 100 % of the drive. All up: 69 %.
- **Tyres.** They hold a turn up to 5.6 m/s2 of side force; beyond it the car slides wide and loses speed. Over the bridge's crest they hold less.
- **P** alone: too little and the car wanders off its line, too much and it weaves (the lag). **D** calms the weaving, but it feels every step of the sensors and every joint in the road, and twitches.
  **I** brings the car back to its line in a long bend, where P alone lets it run 8 to 10 cm wide, and takes out the pull of its uneven motors; but it winds up, and swings the car out to
  the other side behind the bend.
- **Uneven motors.** Every car pulls a little to one side, another one in each race (`pull`, plus is to the left). It is the reason why no fader setting can be learnt by heart.
- **Walls.** A knock takes 22 % of the speed and more the harder it is (75 % at the most), and the motors stand still for 0.22 s. Leaning on a wall scrapes speed off.

**No contact between the cars, and why.** Each has its own walled lane, as small racing cars on a table have. On one shared line cars would block or pass through each other; here every knock is
one's own doing, the rivals still run beside the visitor at arm's length over walls of 35 mm, and both hands stay free for the faders. All four lanes are equally long, because every course is a
figure of eight with a bridge and turns left as much as right. They are not equally easy: the outer two have the tightest and the widest bends, and lane 2 is a
tenth to a third of a second slower over a race than lane 1. So the visitor always has lane 1 and SHARP lane 2, and best scores can be compared; WILD and STEADY draw the outer two.

**No catching up.** The rivals do not look at the visitor (tested). On its last lap each of them drives 1.2 % faster and misjudges twice as much, wherever the visitor is: that is the only thing that is staged.

| rival | tuning | what one sees |
| --- | --- | --- |
| `SHARP` | loosens and tightens as one should, a little wrong each time | hardly leaves its line; the one to beat |
| `WILD` | the same, but forgets a third of its bends and stays loose | quickest on the straight, swings wide, knocks 12 to 21 times a race |
| `STEADY` | everything high all the time | glued to its line, hardly ever knocks (0 to 2 times), slow; falls back on every straight |

**The wing as ballast** was tried as a choice before the start (without it: 12 % more push, 14 % less grip) and left out. In an earlier state of the tuning, one balance only, 16 seeds a course, good drivers won 88 % with it and 19 % without
on the first course, 75 and 69 % on the second, 75 and 25 % on the third; the others drove alike or slower without it. A choice with one right answer is none. The car wears its wing. If it is ever told: ballast for the rear wheels, never downforce.

## Where the numbers come from

Published on this site: track, wheel radius, the place of each sensor, the width of the tape (`line-follower-frame-20261227.js`; a test compares them), 8 mm sensor pitch. Read off
the published model: how far the car reaches before and behind the axle, and its width. Textbook: the form of the PID loop, 9.81. **Chosen for play: everything else**, all speeds, gains, lags, grip, the knocks, the courses, the points.
The real car follows with its inner twelve sensors and takes the outermost for sharp bends; here all fourteen are averaged. Differences like this one are for these notes, not for the screen.

## The courses

`road(course)` gives a frozen object, the same one each time. Metres, plane x and y with y to the left of x, z up. **three.js: position (x, z, -y), rotation.y = heading.** `s` counts along the
middle of the road; the start and finish line is at s = 0, 1.8 m after the last bend.

| | |
| --- | --- |
| `length`, `n`, `step`, `x y heading z slope bend` | nodes every 20 mm along the middle (`n + 1` of them, the last is the first) |
| `things` | `{ index, name, from, to, long, hand, radius }`: `straight bridge sweeper esses corner hairpin`; `hand` 1 left, -1 right, 0 none |
| `joints` | s of each joint between two sections (they trouble the sensors, and clack) |
| `bridge` | `{ at, over, from, to, flat: [a, b], height }`: `at` is its middle, `over` the s of the road below it, `from` to `to` with both ramps |
| `placeAt(way, s, across)` | `{ x, y, z, heading, pitch, bend }`, `across` metres to the left of the middle |
| `laneAt(lane)` | the line of lane 0 (far left) to 3; walls run at `laneAt(lane) + LEFT` and `- RIGHT` |
| `bounds(way)` | `{ min, max }` with the walls |

Lanes 0.40 m apart, walls 20 mm thick, so 0.38 m of room for a car 0.15 m wide with a plug that stands 20 mm out on its right: 0.18 m from the line to the left wall, 0.20 m to the right one (`LEFT`, `RIGHT`, `PLUG`). Walls 35 mm high between the lanes (`LOW`), 60 mm outside (`HIGH`). Whole road 1.62 m. The line is 20 mm wide. The bridge's deck lies 0.26 m
over the floor and is 20 mm thick: 0.24 m free in the middle, 0.197 m at the edges of the road below. The ramps begin in the bends before and behind the bridge.

| course | lap | ground | what it asks |
| --- | --- | --- | --- |
| `loop` "Big Loop" | 38.7 m, 15 to 18 s | 16.2 x 9.1 m | one of everything; the start is right before the bridge one drives under |
| `ribbon` "Ribbon" | 40.5 m, 16 to 19 s | 16.3 x 9.8 m | two long sweepers and a flick: I |
| `switchback` "Hairpins" | 41.9 m, 17 to 20 s | 17.2 x 9.6 m | two hairpins, two flicks: P and D; the bridge stands right over the start |

Straights are joined every 1.1 m on the long ones. A course is ten lines of data; the first straight and the bridge's take the length that is missing for it to close.

## State

`create({ seed, options: { course } })`; `step(state, { p, i, d })`, each 0 to 1 where a finger or a key wants the fader, a missing one stays where it is (`{}` or null: hands off). No fader moves faster than end to end in a
sixth of a second, so a jump is allowed. `STEP` is 1/240 s: four steps a picture, 50 ms of work for a whole race. A copy as JSON goes on exactly alike. Angles are not wrapped: nothing turns the short way.

| in the state | |
| --- | --- |
| `cars[0]` | the visitor; 1 SHARP, 2 WILD, 3 STEADY (`name`, `about`) |
| `next` | the thing under the car and the three after it: `{ index, name, bend, hand, radius, long, distance, time, left }` |
| `cue` | `{ want: 'loose' or 'tight', in, index }`: what the faders should be now, and in how many seconds the other (thing `index`). Say it only from 3 s on: standing still it is a large number |
| `advice` | `[p, i, d]`, a good place for each fader at this moment |
| `leg`, `quick`, `free`, `row` | the straight or bends it is in; whether the last straight was quick, and how much 0 to 1; how many in a row |
| `held` | which faders are being moved; `time`, `laps`, `score`, `done`, `ended` ('finished' or 'late'), `course`, `length`, `seed` |

| in a car | |
| --- | --- |
| `pose(state, k)` | `{ x, y, z, heading, course, pitch }` of the axle's middle on the road: put the model there |
| `s lane across off` | m along the road, counted on over the laps; its lane; m left of the road's middle, and of its own line |
| `angle course slide speed turn` | rad it points and moves off its lane; 0 to 1 how much it slides; m/s; rad/s, plus left |
| `left right spun[2]` | m/s of each wheel, and rad it has turned (`rotation` of the tyres) |
| `p i d correction` | the three terms and their sum, m/s, plus turns left; the sum is cut at 1.5 |
| `drive cutLeft cutRight` | what both wheels would get without a correction, and what each is told |
| `bits seen lost line jolt` | lit sensors (bit 0 the far left); the reading in pitches; none sees the line; m where the line really is; a joint troubles it |
| `knobs` | its faders, for the rivals too |
| `weave twitch wound` | 0 to 1: P too high, D twitching, I wound up |
| `room wall press hit quiet` | m to the nearer wall; the wall it touches (1 left, -1 right); m/s into it; a new knock, in that step only; s since the last |
| `place gap lap times best finish knocks clean` | 1 to 4; m ahead of the visitor; laps done, their times, the best; s at the end or null |

The race ends when the visitor crosses the line for the third time, or after 110 s. The others roll on: with `runOn: true` the scene goes on to show them come in. Nothing counts any more then.

`view(state)`: for each car `x y z heading pitch` from `pose`, `turn`, `spun[0]`, `spun[1]`; for the first the faders and `p i d`. Draw nothing from `s` between two steps without `placeAt`.

### Events

| type | with | sound | picture |
| --- | --- | --- | --- |
| `go` | | the frame's own | |
| `straight` | `quick free speed` | `good` if quick, higher with `free` | in the first lap `Fast!` over the road as soon as the car is quick on a straight |
| `bends` | `held row points` | if `row`: `good`, a step higher each time (rate 1 + 0.06 row) | `Clean!`, then `Clean, 2 in a row` |
| `broken` | `row` | none (the knock is heard) | nothing (the next `Clean!` begins at one again) |
| `hit` | `car strength side` | knock of a light plastic body on a board, louder and lower with `strength`; rivals at a quarter, by `gap` | car 0: the wall's light flashes red round the car, sparks, red and white chips, shake 7 mm x strength (not under reduced motion), `Too loose!` if P stood low; a scuff on the wall that stays for the race |
| `scrape` | `car side` | a rasp as long as `wall` is not 0 | dust from the wall |
| `close` | `room` | a short rush of air on that side | `Close!`, not more than every 2.5 s |
| `joint` | `speed` | two dry clacks 0.05 s apart (ball, tyres), gain by speed; also the bass of the race | the car's nose nods 1 degree |
| `lost`, `found` | | a relay tick; the motor note lets go | the sensors' lamps all dark |
| `lap` | `car lap time best clean` | car 0: `lap` | the plate counts on |
| `lastLap` | | bell twice, as on a cycle track | flash `LAST LAP` |
| `place` | `place up` | up: `good`; down: `miss`, soft | the large place in the corner changes, no word |
| `finish` | `car place` | car 0: the frame's end | |

Running sounds: two motor notes, left and right wheel in the left and right ear, pitch by `left` and `right`: a car that weaves is heard weaving. With `wound` a low hum rises. Rivals: one quiet note each, by `gap`.

### Points

A lap: 200 for each second under the time at 1.85 m/s. A knock: 100 off. A near miss (nearer than 24 mm to a wall and away again): 20. **Let go, then hold**: a straight with more than 2.2 m/s on average (left tight it is 2.16) and the
bends behind it without a knock is one in a row, worth 60, the next 120, up to 480, times how quick the straight was (0.1 to 1, `free`); a knock ends the row. The place at the end: 5000, 3000, 1500, 500. First or second is `ok`.

## The scene, as it is built

| file | |
| --- | --- |
| `play/20270203/lineFollower.js` | the door: `create` is `playLine` |
| `line-stage.js` | what the frame asks for: faders, words, result, events, and one course at a time (`lay` takes the old one down) |
| `line-view.js` | the camera: whole table, grid, chase, under gate and bridge, round the car at the end |
| `line-track.js` | road, walls, bridge, gate with its lamps, signs, light at the wall's foot, arrows on the road |
| `line-table.js` | the machine: table top, rim, three big faders, red button, two screens |
| `line-model.js` | the four cars from their package, wings with colour and number, wheels, ball, sensor lamps |
| `line-marks.js` | tyre marks, scuffs on the walls, sparks, dust, the shade under each car |
| `line-sound.js` | motors left and right, joints, knocks, rasp, air, hum; all from the frame's synthesiser |
| `assets/play/20270119/line/cars.*.bin.gz` | the car in three sizes (near, beside, far), 614 KB; made by `line-car-bake.mjs` |
| `assets/play/20270203/round/line*.webp` | the approved hall seen from this table, all round, and what glossy things mirror; the shared set of `light-hall.js`, place `line` (`light.md`) |
| `assets/play/20270119/line/tile-*.webp` | the three courses for the tiles of the start screen, 25 KB each; made by `line-tiles.cjs` in the game itself |

**Place.** The hall's machine, seen from close by: a waist-high table with a blue top, the road on it between red and white walls, P red, I yellow, D cyan, and a red button on its front edge. The faders on the machine move
with the visitor's own. Behind it stands the approved hall as a soft picture, from the middle of the table at a height of 1.22 m, without the machine itself and without the scanner in the air. On the hall's own table the road has one lane; here it has four.

**When the hall changes**: the shared pictures are made again (`light-hall.py`, see `light.md`). `placeOf` in `line-table.js` says where in the hall the game's 0, 0, 0 lies for a course (table at 3.40, 16.35, turned -38 degrees, 7.4 of the game's metres to one of the hall's); `behind.stand(placeOf(middle))` puts the hall there when another course is laid.

**Cars.** The project's own LineFollower from its published package, all four alike, power plug and all. Its wing, 3 mm thick on the page, carries a colour and a number here: visitor yellow 1, SHARP red 2, WILD blue 3, STEADY green 4. That is livery of the game,
not of the project. The plug stands 20 mm out on the right: every lane is 20 mm wider on that side (`PLUG`), and it is the plug that touches first there. The sensor lamps light with `bits`.
**Invented, not of the project**: the course, the table, the walls, the gate, the three other cars, wing colours and numbers, all speeds.

**What shows what the faders do**
- the car itself: it weaves, twitches, runs wide, slides, because the rules say so; nothing is acted. Tyres leave a mark when they slide.
- speed: the view opens by up to a quarter and the camera drops back up to 17 cm when all is loose (reduced motion: neither).
- the light at the foot of the lane's walls and the arrows on the road: green, let go; amber, tighten. Amber arrows lie before a tight stretch and point the way it turns, green ones where a straight begins.
- the word under each fader: Steady, Hold, Calm; and on white what is wrong when it is wrong: `Weaving`, `Wound up`, `Shaky`; `Fast` at the lower end of P.
- the amber arrow on the fader (`slider.advise`): up or down, on every fader that stands more than 0.11 away from its better place, until it stands in the window (`OFF`, `NEAR`). The better place is `core.advice` with `MARKS` in `line-stage.js`, 0.45 s before a bend and 0.14 s before a straight.
  With the bots' own lead (0.14 and 0.12) who follows a quarter of a second late ran into the walls 13 to 17 times a race and won 0 to 6 %; now 0 to 3 times and 50 to 75 % (16 seeds a course, simulated). No arrow where the road changes so soon that it would turn round at once (`SOON`).
- the window on each fader (`slider.band`, `mark` in `line-stage.js`): 0.09 to both sides of that same better place, white, green when the fader stands in it. It glides to its next place, so one sees early where a fader has to go and where to stop.
  A held key rests at the place for 0.4 s before it goes on (`stopAt`, `CLICK`): a fader runs from end to end in 0.45 s, and nobody can let go of a key in the tenth of a second in which it crosses the window.
  Before (29 December 2026, arrows only) a hand 0.4 s late went to and fro between the ends: 17 knocks, 2,860 points, less than who touched nothing (3,146). With the window the same hand, by real input on Big Loop: keys 2nd with 1 knock and 7,092 points,
  half a second late 2nd with 5,213; the mouse alone 1st with 7,366; two thumbs at 390 x 844 2nd with 6,943. One race each, played by a script that sees only the faders; no visitor has played it.
- the corner: place, `Lap 1/3`, and the gap to the car in front (for the first: `ahead`, to the one behind), metres divided by 2.3 m/s; nothing in the first second, when all four stand side by side; `Side by side` instead of 0.0 s.
- the map: the frame's own, fed with the course at twenty times its size (`DRAWN`), or its 200 units would show the whole course at once. The three others are dots in their colours; in the pause the whole course.
- the words over the road: first `Match the marks`, if nobody has moved a fader by then; `P and D down`, `P and D up` in the first lap, twice each (`P down`, `P up` for a mouse, which has one hand: with P alone it comes second in 63 to 88 % on two courses, 3 % on the ribbon), then `Loosen!`, `Tighten!`; `Close!`, `Clean, 3 in a row`, `Last lap`. The word comes when GO has gone, never says another thing than the arrows, and never sends a fader past its place (tested on all three courses).
- the red boards outside the bends point the way the road turns (until 29 December 2026 they pointed the other way).

**Cameras.** Field of view is set for the part of the picture the interface leaves free, so upright, sideways and wide show the same width of road.
- *Start*: the machine as one stands before it, faders and red button below, the table behind (`whole` in `line-stage.js`; on a computer `BESIDE`, further back, so that the machine stands beside the name; the machine's screen shows only the course then, for the title and the buttons stand before its list); it stands 1.8 s, then goes down to the grid in 4.5 s (reduced motion: it stands until the race); also when another course is chosen. *Left alone*: the bot drives and the camera looks from above.
- *Race*: 0.75 m behind the car, on the lane and not on the car, so that its yaw shows; aims a little into the bend that comes; wider on the ramps; ducks under gate and bridge.
- *Over the line*, or out of time: round the car from behind to its face. On a phone the car stands between the plate and the four rows; the frame's free rectangle begins 46 px too high there, `shape` puts that right.
- *Reduced motion*: cuts, no shake, no lean, no way round the car, no show by itself.

**Result.** The place as the head, `First score` or `New best` from the frame, one sentence ("First across the line." "First, by a nose." "Sharp was 0.9 s quicker." "Tighten sooner, before the corner." "Pull P down on the straights."), the four cars with their times in their colours, best lap and knocks. Who is still on the road when the result stands is driven home on a copy of the state (`home`), so every row has a time.
Out of time: `TIME UP`, no rows. Never a gain.

### The light (2026-12-29)

`light-room.js` (see `light-room.md`) works out the light of the table once for each course: lamp from the left front, two pools of light, soft shadows of walls, bridge and boards, red walls that warm the white ones. Only the cars throw a live shadow. The film is the shared one (`film: EXPOSURE`, 1.10; `light.md`).
- **Road** (`line-track.js`): a printed satin sheet, neutral white, the visitor's own lane the lightest. The marks of little tyres on it are a picture (`track-scuffs.webp`), laid along every lane, so faintly that the sheet stays a clean white (0.20 in `line-track.js`), in pieces 3.2 m long that begin and end in nothing, each from another place of the picture: no repeat, no seam. They are few, strongest where the cars turn: the track stays white and clean; a little dust where the wheels run, hair scratches, joints with dirt. It mirrors the walls beside it and the hall's lamps, weakly, worked out from where they stand, without a second picture. A dark seam a few millimetres wide stands where the walls touch it. The black tape has a grain and is never crossed by a highlight. The tyre marks are an AI generated picture (Nano Banana 3 through Higgsfield, December 2026), of which only the marks are kept; everything else on the road is drawn in code.
- **Walls**: rounded edges (three facets), satin; faces darker than their tops, a dark seam at the foot. The light at the foot of the visitor's lane is a thin strip that burns nearly white at its core; green and amber stand in its glow on the road.
- **Table** (`line-table.js`): the blue mat is woven (seen from near only) and mirrors without red, so it never turns violet; its rim carries a warm strip of light. The hall behind is the shared one, blurred like a lens does it and darker, so that the road is the brightest thing.
- **As before**: the cars, the courses, the rules, the cameras, all marks and arrows.
- Weaker than it could be: the moving cars are not mirrored in the varnish; the machine's body is plain; the hall behind is one picture.

### Controls

Three upright faders of the frame, in the colours of the machine's own caps: P red, I yellow, D cyan (`PAINT`).

| | P | I | D |
| --- | --- | --- | --- |
| keys: up, down | Q, A | W, S | E, D |
| starts at (`START`) | 0.85 | 0.20 | 0.85 |

Mouse: one at a time. Keys: all three with the left hand. Phone: two thumbs, P and D in the corners, I between them (sideways I stands beside P, so that the car is free). They answer from the countdown on. P is the frame's pause key, so no fader is on it.
A visitor who loosens as the car comes **out** of the bend knocks far less than one who does so before its end.

### Own rules for the frame's look (`hud.style` in `line-stage.js`)

All of them are in `<work>/tmp/frame-wishes/lineFollower.md` too; when the frame does it, take the rule out here.

- The amber arrow lies on a dark strip: without it it is lost on the yellow fader and at the edge of a fill.
- What is wrong with a fader stands on white: red on the red P could not be read.
- `Fast` is shown on a phone too (the frame hides the ends there), and the letter and the word stand higher for it. Sideways the faders are 72 px wide, or `Wound up` breaks.
- Under 376 px the gap is said without `to 2nd`, or the map covers it. From 600 px on, upright, the corner stands 20 px lower, or the buttons cover it.

### Scripts

| | |
| --- | --- |
| `node tools/play-tests/line-browser.cjs <folder> [desktop, phone, reduced, sight, size, words]` | the browser test, 47 checks, about two and a half minutes. `size`: every state at ten sizes, nothing cut or covered. `words`: first score, new best, the gap, and that arrow, word and road never say two things. `sight` drives whole races on all courses and sizes and asks in every picture whether the whole car and the road a metre ahead are in what the interface leaves free |
| `node tools/studio-play-20270119/line-tiles.cjs <folder>`, then `python -X utf8 tools/studio-play-20270119/line-tiles.py <folder>` | the three tiles; their names go into `TILES` of `line-stage.js` |
| `node tools/studio-play-20270119/line-speed.cjs [seconds]` | how long a picture takes, with and without a slow processor; calls, triangles, what is loaded, what is left behind |
| `node tools/studio-play-20270119/line-film.cjs desk or phone <out.mp4>` | the films, 35 s; `line-film-player.js` is the hand: it sees the marked windows and acts a quarter of a second later, with the browser's real keys or fingers. The middle of the race is left out under a dissolve |

Pictures of this machine (headless Chrome, one computer, 28 December 2026): the screen runs at 164 pictures a second.

| size | median | 95 % | 99 % | worst of three times 8 s |
| --- | --- | --- | --- | --- |
| 1440x900 | 6.1 ms | 6.2 | 6.5 | 18 |
| 1440x900 at twice the pixels | 6.1 | 6.5 | 12.1 | 158 (load) |
| 390x844 at twice the pixels | 6.1 | 6.3 | 18.2 | 606 (load) |
| the same with the processor four times slower | 6.1 | 6.2 to 24.2 | 12.1 to 42.4 | 1,188 (load) |

Taken after the review, six windows of 8 s each, with the processor at 99 to 100 % through other work. Single long pictures came and went between two runs of the same build; a profile of a whole race found no stretch of the game's own work longer than 7 ms (45 s at 1440x900 and twice the pixels) and 33 ms (26 s, processor four times slower). The files before the review and after it, in turn within two minutes, slow phone, three windows of 8 s each: 95 % 12.1 to 12.2 ms for both, 99 % 18 to 30 before and 18 to 24 after, the game's own work 2.7 to 3.1 and 2.9 to 3.2 ms a picture. So the review did not make it slower. **Measure again on a quiet computer.** Before the shadow materials below, the slow phone's 95 % was 30 to 67 ms in two runs under the same kind of load. The slowdown is the processor's only; no real phone has been tried. A picture of the race is 22 to 25 calls and 157,000 to 163,000 triangles with the shadows' pass, the start picture 28 to 29 calls and about 165,000. It opens in 0.4 s and loads 1.3 MB with the frame and its fonts (own art 757 KB). Left four times, nothing stays behind.
**With the new interface (29 December 2026, 144 pictures a second, other jobs running on the computer, three windows of 8 s each)**: 1440x900, the same at twice the pixels, 390x844 at twice the pixels: median 6.9 ms, 95 % 7.0 to 7.1, 99 % 7.1 to 7.2,
worst 7.2 to 27.7, none over 34; 390x844 with the processor four times slower: 6.9, 95 % 7.1, worst 14 to 20.8. 27 calls, 164,000 triangles. Opens in 206 ms from this computer. Opened and left four times: no geometry, no texture and no program
stays behind, but the heap grew from 13.2 to 14.4 MB (0.4 MB each time); where that comes from was not looked for.
**After the second look (29 December 2026, processor 45 to 95 % busy with other jobs, three windows of 8 s each)**: 1440x900, the same at twice the pixels, 390x844 at twice the pixels: median 6.9, 95 % 7.0 to 7.3, 99 % 7.2 to 7.5, one picture of 48.6, else worst 7.4 to 14;
390x844 with the processor four times slower: 7.0, 95 % 14, 99 % 14.2 to 20.9, worst 27.8 to 48.7, own work 3.4 to 4.4 median. The slow phone was better in the morning's run (95 % 7.1, worst 14 to 20.8); whether that is the load or the gliding windows was not taken apart. No telephone has been measured.
Instanced things that cast a shadow have their own `customDepthMaterial`: three.js would otherwise change its shared one between single and instanced things and work out its program again in every picture (a seventh of the drawing time).

### The first ten seconds (loop, seed 4)

| s | |
| --- | --- |
| before | 3-2-1: the camera sinks behind the car, the amber arrows on P and D already point down, `Fast` stands below P. A fader that is pulled now has moved by the start |
| 0 to 1 | four cars leave side by side. Whoever does nothing sees the others go: 1.9 m behind SHARP after five seconds |
| 1.1 to 1.8 | under the bridge |
| 1.2 | a beginner has found P and pulls it half down: the car goes from 2.1 to 2.3 m/s (a good driver, all three down: 2.8) and STEADY falls back. That is the first thing one gets right, and it is seen and heard at once: `Fast!` over the road from about 1.0 s on, the view opens. The word needs 2.22 m/s and P under 0.66, so a shy pull to 0.6 earns it too, about 0.1 s after the hand (12 seeds a course); untouched the car never gets it |
| 2 to 4 | joints clack; amber arrows on the road, the arrows on the faders turn up 0.45 s before the corner, `P and D up` (with a mouse `P up`) |
| 4.6 | the straight ends: a bell, if it was quick (beginners: 72 of 72 within ten seconds on the three courses. P pulled to 0.6 only, and only after 3 s, is still enough) |
| 4.7 to 7.2 | the sweeper. Forgot to tighten: the lamps wander out, the wall comes, knock, its light flashes red, `Too loose!`, the neighbours pass. Tightened: it holds |
| 8 to 11 | the S, a corner; up the bridge, `Clean!`, over the place where it began |

## Findings (simulated visitors, 100 seeds on each course; `line-search.mjs`)

They see the road 0.25 s late or later, move at the wrong moment and to the wrong place, sometimes not at all; the beginner has one hand, moves only P, and shyly.

| visitor | loop | ribbon | switchback |
| --- | --- | --- | --- |
| does nothing | 54.5 s, 0 knocks, 2nd in 1 % | 56.9 s, 0, 0 % | 59.0 s, 0, 18 % |
| beginner | 52.5 s, 0.5, 2nd in 33 % | 54.7 s, 0.2, 0 % | 56.8 s, 0.9, 62 % |
| reckless | 51.8 s, 22, wins 0 % | 52.1 s, 20, 0 % | 56.4 s, 23, 0 % |
| average | 49.6 s, 2.9, wins 10 % | 50.5 s, 4.2, 14 % | 53.9 s, 4.5, 9 % |
| good | 48.4 s, 0.3, wins 72 % | 49.5 s, 3.0, 63 % | 52.3 s, 1.1, 78 % |
| the bot at its best (0.2 s, not a person) | 48.1 s, 0.1, 97 % | 49.1 s, 2.3, 77 % | 52.2 s, 1.6, 89 % |
| points, nothing / beginner / average / good | 3200 / 4300 / 6400 / 9300 | 3200 / 4100 / 6200 / 8000 | 3600 / 5000 / 6700 / 10000 |

- **The rule, plainly** (all three faders moved together and left, mean of the courses): at 0 / 0.2 / 0.4 / 0.6 / 0.8 / 1 the straights go at 2.6 / 2.5 / 2.4 / 2.3 / 2.2 / 2.1 m/s, a race has 38 / 36 / 10 / 0 / 0 / 0 knocks and
  takes 61 / 59 / 53 / 54 / 56 / 58 s. (On a long bare straight looser is always faster, 3.05 at 0 to 2.10 at 1; at 0 the car comes out of the bends knocked about.) Neither end is quick; the best place to leave them is slower than moving them.
- **No setting wins**: 160 places for the three faders, tried on every course with 3 seeds; the thirteen quickest then raced 40 times on each. None of them won a race.
- **No habit wins always**: (a good driver) P alone wins 0 to 25 % depending on the course, D alone 0 to 8, two places for all three 0 to 53, leaving I at zero 53, all three 68 to 75.
- **Close**: 4 to 14 changes of place in a race, not counting the first 1.5 s. Near misses: 2 to 4 a race for average and better, 11 to 14 for the reckless, about 1 for beginners.

What still feels weak: SHARP decides most races for a good driver, WILD (before SHARP in 25 % of the races on the ribbon, hardly ever elsewhere) and STEADY are scenery for them; the place changes on the last lap in only 8 to 21 % of their races; a fader that stands 0.1 off costs hardly anything, so the arrows leave it alone.
All of this is from simulated people. No person has played it.
