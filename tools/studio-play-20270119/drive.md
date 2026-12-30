# drive: FULL THROTTLE, the whole car

| file | |
| --- | --- |
| `play/20270119/drive-core.js` | the game: `STEP`, `create`, `step`, `result`, `bot`, `view`, `pose`, `ghostAt`, `guide`, events, points |
| `play/20270119/drive-car.js` | the car: hands and feet, springs, four wheels, motor, differential, brakes, wings; and what it can do (`paceOf`, `pullAt`, `stopAt`, `goAt`) |
| `play/20270119/drive-tyre.js` | the tyre and the ground |
| `play/20270119/drive-touch.js` | what a car runs into: the barrier, another car |
| `play/20270119/drive-track.js` | the circuit as data, and the sums that turn it into a road with hills |
| `play/20270119/drive-rivals.js` | five rivals, and the driver every car without a person has |
| `play/20270119/drive-skills.js` | the chain of skills |
| `play/20270119/drive.js` | the scene: joins everything below, tells the frame what it needs |
| `play/20270119/drive-world.js`, `drive-warm.js` | the landscape of `race-scenery.js` round this circuit, made in steps; shaders built in the background |
| `play/20270119/drive-field.js` | rivals and ghost from the real car's own triangles; the visitor's car dressed for this light. While the camera flies behind the visitor's car, what of a rival is nearer to it than 1.7 m opens like a screen (`OPEN`), else his wing fills a third of the picture; from the seat and the roadside he is always whole |
| `play/20270119/drive-boards.js` | three, two, one before the hard corners, and how they fly when a car meets one; tall arrows round the outside of the great corners |
| `play/20270119/drive-eyes.js` | cameras; how far, how high and how wide the one behind the car stands is in `race-rush.js`, `RUSH.drive` |
| `play/20270119/drive-dial.js` | the dial: the speed, the ring of push and brake, the circle of grip |
| `play/20270119/drive-dust.js` | tyre marks, smoke, dust, clods, sparks, streaks, the driving line |
| `play/20270119/drive-sound.js` | tells the shared voice of the electric drive (`race-motor.js`) what this car's wheels, pedal and tyres do; the race's own short words |
| `play/20270119/drive-hands.js` | keys, gamepad, thumbs, and the mouse alone: held down it goes, moved aside it steers (full at 13 % of the window's width), pulled down it eases the throttle from 14 px on, is off it at 44 and brakes from 50 to 140; the other button brakes at once |
| `play/20270119/drive-screens.js`, `drive.css` | everything that speaks to the race interface, and what that lacks |
| `play/20270119/race-hud.js`, `race-hud.css` | the race interface, version A (chosen by the owner). Other racing games take these two files from here, not from the first study: added are the standing fuse of the chain (`freeze`), moves that the game steps (`tick`), a softer shade behind the map, no rival dots off the drawn road, the word STEER on the handle, and a start screen that hears only what was pressed 0.35 s after the attract picture (the touch that ends that picture is also a click on whatever slides under the finger: it used to choose TIME ATTACK) |
| `assets/play/20270122/drive/` | shorter lists of triangles for the cars (`drive-lists.mjs` makes them), three pictures |
| `tools/play-tests/drive-core.test.mjs` | 37 tests of the rules, two to three minutes |
| `tools/play-tests/drive-search.mjs` | the car against sums by hand: prints the table "The proof" below; with `hands`, the search for how a key turns the wheel |
| `tools/play-tests/drive-reference.mjs` | a second car, written from the textbook's equations without the first one's sums, and 21 manoeuvres that both drive; prints how far they come apart |
| `tools/play-tests/drive-attack.mjs` | random and senseless hands and feet, and knocks in every position: looks for anything a real car could not do |
| `tools/play-tests/drive-people.mjs` | eleven simulated visitors; by itself it prints the tables below |
| `tools/play-tests/drive-scene.test.mjs` | the files of the scene, without a browser |
| `tools/play-tests/drive-browser.cjs` | the game in Chrome: real keys and touches, three layouts, budget, memory |
| `tools/studio-play-20270119/drive-film.cjs` | the two films, with sound |

**The game.** The electric car of this site, true to size, with steering, throttle and brake. RACE: three laps against five rivals, from the last place on the grid, three to four minutes. TIME ATTACK: three flying laps alone against the ghost of the own best one.
What one does well (a clean corner, a late brake, a slide, a near miss, an overtake, a tow) makes a chain of points; it is safe once one has driven on cleanly, and a hit, the grass or a spin loses it.

**The rules were made anew on 2026-12-29**: a car by the textbook's physics, nothing scaled, 110 km/h at most, and a circuit made for it. The scene follows them ("The scene", below). **No person has driven it yet**, on keys, on a real phone or with a gamepad.

It is a game. No speed, time or force in it is a result of the project, and no text on the screen may say so. The dial shows speed alone, and never more than 110.

## What the scene reads from the rules

- **One motor, one fixed ratio.** `car.motor` (0 to 1, 1 is 110 km/h at the wheels), `car.torque`, `car.throttle`. Nothing changes ratio and no event tells of it. The two old names on the car are gone.
- **`view` has `PER` = 20 numbers a car**: `x y z heading pitch roll` (the plane under its tyres), `wheels` (rad, plus left), `rolledFront rolledRear`, then how the body stands on that plane: `heave` (m, plus up), `dive` (rad, plus nose up), `lean` (rad, plus when the left side is low), `travel` x 4 (m, how far each spring is pressed; standing it is about 0.019), `turned` x 4 (rad, each wheel's own turning). Four of anything: front left, front right, rear left, rear right. Nothing of this is made up in the picture.
- **Fields of a car**: `loads` x 4 (N), `slips` x 4 (0 to over 1: 1 is where the tyre holds the most), `slipping` x 4 (the part of that along the road: plus spins, minus drags), `smoke` x 4 (0 to 1, from the heat rubbed into that tyre), `circle` [along, across] (-1 to 1: where the car is in its circle of grip, plus forwards and left), `drive`, `lock`, `spin`, `light` (0 to 1: 0.5 is a quarter of the load gone), `dirty` (how much of the wings' air is taken by a car ahead).
- **The circuit**: 1,477 m long, 7.6 m wide, the barrier 7.2 to 10.4 m from the middle (`way.room`, never `WALL` alone). Nothing stands on fixed metres: every place comes from `way.things`. Gravel lies where `way.beds` says (outside `hairpin` and `last`); `race-scenery-course.js` works it out by the same sum.
- **The first `create` builds the circuit**: 0.28 s here, on a computer busy with other programs; it is done while loading.
- A lap 57 to 82 s, a race 175 to 255 s; the race closes 90 s after the winner, 330 s after the start at the latest. TIME ATTACK starts at 90 km/h, 60 m before the line, and its points are thousandths of a second under 100 s.

## Wiring

```js
import * as core from './drive-core.js';
let ghost = null;                                    // lives as long as the page does
modes: [
  { value: 'race', label: 'Race', core, options: () => ({ mode: 'race' }) },
  { value: 'time', label: 'Time attack', core, options: () => ({ mode: 'time', ghost }) },
]
input: () => ({ key: -1 | 0 | 1, steer: -1..1, throttle: 0..1, brake: 0..1, soft: true, reset: pressedOnce })
view: core.view, angles: core.ANGLES                 // PER = 20 numbers a car
```

- `step` is 1/120 s; the car's own sums are done four times within it, 1/480 s. All six cars with everything round them cost 0.03 ms a step in the mean, 0.02 in the middle (0.013 for the six cars' sums alone; computer busy with other programs).
- `key` is for arrow keys: -1 left, 1 right. The core makes it round; **do not smooth it again**. `steer` is for a thumb or a stick, plus is right; give it the raw share of the way, the core has the curve (exponent 1.35).
  `key` wins when both are there. Never turn a key into `steer: 1`, that skips the smoothing.
- `soft: true` says that throttle and brake come from something without a weight of its own (a key, a mouse button, a place on the glass): then the foot builds its force up (`HANDS.keyGas`, `HANDS.keyBrake`). A trigger leaves it out.
- `result().ghost` is kept by the scene and in `localStorage` under `arcade.drive.2`, with the camera, the line and whether the mouse's hint is still wanted. Anything else an earlier version kept there (switches for helps) is not read and has no effect; a ghost of the first circuit, under the old name, is not loaded.
- After `done` the core drives the visitor's car on by itself, so `linger: 2.5` gives a run-out for the finish camera.
- `view` has six cars in RACE, and in TIME ATTACK the visitor and then the ghost; `ANGLES` fits both. While there is no ghost its numbers lie 50 m under the ground: show it only while `ghostAt(state)` is not null, and leave it
  out in the one frame in which it appears or in which `lap` is heard, else it is drawn on its way there.
- `pose(state, k)` where one is not interpolating; `ghostAt(state)` gives the ghost or null.

## Axes

Rules: metres, x and y on the ground, **y to the left of x, z up**; heading in radians, counter-clockwise, counted on over the laps. three.js: `position.set(y, z, x)`, `rotation.y = heading` for a model that looks
along +Z, as `createRaceCar` does. `toThree({ x, y, z })` gives the three numbers. With `rotation.order = 'YXZ'`: `rotation.x = -pitch` (pitch plus is uphill), `rotation.z = -roll` (roll plus: the left side is low). Look at it
in the bowl, at s = 680: there the road leans 14 degrees to the left. `race-car-real.js` sets its root upright at every `update`, so put slope and lean on the root after it, or on a group round it.
Point of reference: on the ground under the car's middle of mass, 0.785 m behind the front axle; the middle between the axles, which is where `race-car-real.js` has its origin, lies 15 mm further forward (forget that).

`wheels` is plus to the left (rad at the road wheels), `hand` plus to the right (-1 to 1, the driver's hands; 1 is 30 degrees at the road wheels, 102 at the hand wheel). `race-car-real.js` wants plus left throughout: `steer = car.wheels`, `handWheel = -car.hand * 1.78`,
`vx = speed`, side speed `car.side`, `ax`, `ay` (plus left), `stop = car.brake`.

## The circuit

1,477 m, 7.6 m wide (two go side by side, three do not), 0.9 m kerbs, then grass, and the barrier 7.2 m from the middle on both sides, and 2 to 3 m further out where one leaves the road when one is too fast (`wide`). It climbs and falls 15.6 m, at most 12.8 % down.
Made for a car that reaches 110 km/h: most corners are taken at 65 to 100, the straights are just long enough to get to 110 and brake hard from it. `road()` gives it. Turns are counter-clockwise on the whole.

| name | s, m | | speed, good driver, km/h | what it is for |
| --- | --- | --- | --- | --- |
| `straight` | 1379 to 62 | 160 m, the line at 0, the grid behind it | 108 at its end | a look ahead, the first overtakes |
| `sweeper` | 62 to 127 | left 112 deg, r 33, leans 7 deg, uphill | 87 | one short brake; wide enough to go round somebody |
| `esses` | 145 to 299 | right, left, right, left, right, r 20 to 25, uphill | 74 to 106 | rhythm; who is late for one is later for the next |
| `crest`, `drop` | 299 to 381 | over the top and 6 m down | 108 | the car goes light by a third (`air`), and has to brake as it lands |
| `hairpin` | 381 to 413 | left 165 deg, r 11 | 39 | the slowest place, the slide |
| `long` | 413 to 547 | 135 m | 108 | tow, then out to pass |
| `kink` | 547 to 588 | right 50 deg, r 46 | flat out, 107 | one must trust the wings |
| `horn`, `bowl` | 614 to 715 | right 74 deg, r 20, then left 167 deg, r 21, leans 14 deg | 73, 74 | a flick into a steep bowl; its wall carries the car round |
| `gate` | 772 to 800 | left 74 deg, r 22 | 88 | the kerb, and the foot down early |
| `hollow` | 800 to 910 | 110 m, down and up | 108 | pressed into the springs, a place to pass |
| `elbow` | 910 to 957 | right 28 deg, r 40, closing to 122 deg, r 13 | 45 | it closes: too late on the brake sees the grass |
| `flick` | 995 to 1062 | right, left, right, r 19 to 22 | 78 to 100 | |
| `brow` | 1094 to 1150 | right 52 deg, left 105 deg, r 19, over a hilltop | 69 | the car is lightest here: up to half its load is gone in the change of sides |
| `braking`, `last` | 1150 to 1261 | downhill, left 127 deg, r 15 | 53 | the hardest braking of the lap |
| `exit`, `steps` | 1261 to 1379 | 68 m, then left and right 66 deg, r 18, between the barriers | 83 | out of it well is quick all along the main straight |

(`straight` 127 to 145, `run` 588 to 614, `dip` 715 to 772, `back` 957 to 995 and `climb` 1062 to 1094 join them.) At the limit of its grip a lap has 44 % of its time above 106 km/h, 9 % at 100 to 106, 36 % at 70 to 100, 12 % below. No part of it comes closer to another than 26 m, middle to middle.

A good driver brakes 15 to 25 m before the corner: at s 169, 360, 600, 765, 904, 1007, 1106, 1211 and 1319 (a careful one also at 141 and 659: for the first corner and the bowl a good one only lifts). Boards belong 45, 30 and 15 m before `hairpin`, `elbow` and `last`, on the outside, and tall arrow boards (2.5 m) round the outside of `sweeper`, `hairpin`, `bowl`, `elbow` and
`last`. The hairpin's must be tall enough to stand up behind the crest: from 5.2 m behind the car and 2.2 m above the road one sees only one second of road over the top, 28 m; behind it the road goes straight on (both tested).

`placeAt(way, s, across)` (across: metres left of the middle), `heightAt`, `find(way, x, y)`, `landAt(way, x, y)`, `way.line` (the driving line), `way.kerbs` `[{ side, from, to }]`, `way.room` `[left, right]` (middle to barrier), `wallAt(way, s, side)`, `way.beds`, `way.things`.
Banking begins and ends over 12 m, slopes over 8 m: the bowl was tried with 8 and dropped away under the car faster than it could fall.

## The car

A body on four springs that moves along, across and round, up and down, nods and leans, and lies on its floor when it comes down on it; four wheels, each with its own turning, its own load and its own tyre; one electric motor on the rear axle behind one fixed ratio; an open differential; brakes; two wings. The visitor and the five rivals go through the same function (`moveCar`).
Nothing pushes or turns the car but its tyres, the air, its weight and what it runs into. A wheel can lift, lock, or spin; that comes out of each wheel's own balance of moments. **There is no help, for nobody**: nothing brakes, pushes or steers but the driver, and there is no setting for it.

| part | how |
| --- | --- |
| tyres | Magic Formula form with one arrow for slip along and across, so no force leaves the circle of grip; less grip for each newton more; the peak comes later under more load; each tyre is a string that has to be stretched first (relaxation length), so a standing car stands, also on a slope. It feels the body nod and lean above it; and a tyre that slides takes hold again only as far as friction can stretch it, so a car that brakes to a stop is not thrown back |
| load on each wheel | from springs, dampers, two anti-roll bars, the wings, and the road under each wheel: crests take it away, dips and banking give it. Friction lies in the road's own plane: where that climbs or leans, a part of it lifts the car or presses it down |
| motor | full torque from a standstill up to 84 km/h at the wheels, constant power from there on, nothing beyond its highest speed: that is 109.9 km/h, and there it ends, on every straight, downhill and behind another car. When the foot is off it only rolls. |
| differential | open: both rear wheels get the same torque. With too much throttle in a corner the light inner wheel spins first and the outer one still holds the tail, so there is a warning before the car goes round |
| air | drag and wings by the square of the speed, the wings' share on the front axle fixed. Right behind another car 23 % less drag **and** 36 % less from the wings (`WAKE`): a third of the way at five lengths, nothing at ten; half a car's width aside the wings have their air back |
| ground | asphalt; kerbs: 95 % of the grip and a shake; grass: 50 %; gravel: 58 %, and it ploughs |
| touch | a push at the place of contact with friction along it, on both the same and opposite: momentum is kept, energy never grows, and a push at a rear corner does turn a car round. Push and rubbing are solved together, so the rubbing never exceeds its share of the push. The barrier the same way, against something that stands still, square to its own face (which slants by up to 17 degrees where it steps back) |

**Hands and feet.** An arrow key knows only on and off; between it and the wheel stands a person: how far he turns at this speed (`rangeAt`: what the front tyres can use, and a tenth more, so one can turn too far), how quickly (`HANDS`), how he lets go. The wheel itself never turns quicker than 620 degrees a second at the hand wheel, 102 degrees to the end.
A key for a pedal is worked into a foot: throttle 40 % at once and all of it 0.7 s later, brake 55 % at once and all of it 0.4 s later. So a tap is a little and a held key is everything; and with everything on the brake the front wheels stand after half a second (heard, smoking, red in the circle of grip) and the car goes straight on until the foot gives way.
This is input and not help: how far and how quickly goes by the time a key is held, by the speed and by the road's lean, which is what a person's arms and foot do, and by nothing else. One thing looks at the car: who steers into a slide may turn the wheel further than on a round corner, as far as the front axle goes sideways, because his arms are free to. Nobody does it for him: whoever lets go gets a wheel that comes back to the middle and stays there (tested).

**What the driver has to do himself.** Brake before a corner: nothing does it for him. Give the throttle back gently: both keys held down in a corner at 36 km/h throw the tail out by 77 degrees, at 50 km/h by 33, at 72 by 6. Catch it: foot off, which alone ends most slides before the car is round, and steer the way the tail goes, but briefly: a counter key held too long throws it round the other way. Give way when a wheel stands.

**Why it can be driven with keys.** With the helps gone the first set-up was a spinning top on arrow keys: whoever does not dose never got home. What was changed is the car's set-up and the pace of the foot, for the visitor and the rivals alike, and all of it is what a team does with such a car: the motor turned down to what the rear tyres hold on a straight (145 N m of its 230, still 3.6 s to 100 km/h); an open differential instead of one with 30 % lock; a stiffer bar in front and a softer one behind, more of the brake in front, so that the front gives up first; a tyre that loses 15 % and not 24 % far beyond its best slip. Some 25 set-ups were tried, each with simulated people from the beginner to the very good one (`drive-people.mjs`).

**Out of trouble.** Hold the brake at a standstill: backwards, 6 m/s at most; half a thumb on it holds the car, and after 0.35 s goes backwards too (`state.held`). Event `back`: after 3 s stuck, 3 s the wrong way, or `input.reset`; two seconds, and then until it stands clear of everybody, nobody can touch it (`car.ghost > 0`: draw it at 60 %).

### Where the numbers come from

PUBLISHED: on this site already. TEXTBOOK: a standard form or a usual value. CLASS: typical for a small electric single-seater of the student class with slicks and wings. PLAY: chosen for play. **None of them is the real car's datum**, but for the first row, and none may stand on the screen.

| | value | class |
| --- | --- | --- |
| mass with driver | 295 kg | PUBLISHED (the site's brake page works with it) |
| share of the brakes in front | 79 % | CLASS, 65 to 80 (the site's brake page works with 72/28 for the project's car; this one locks in front first, so that it does not turn round over a locked rear axle) |
| wheelbase, track, outer sizes, wheel radius | 1.54, 1.26, 3.25 x 1.49, 0.23 m | the drawn car's, rounded |
| height of the middle of mass; moments of inertia | 0.28 m; 125 / 32 / 95 kg m2 | CLASS |
| springs, dampers, bars, travel | 32 kN/m at the wheel (3.6 Hz), 0.6 of critical, 20 and 9.5 kN m/rad, 25 mm up and down about | CLASS, TEXTBOOK; the bars' balance PLAY |
| tyre: most force over load | 1.70 at 750 N, 0.13 of it less for each 750 N more | CLASS, its upper end: 2.3 to 2.6 is published for such slicks on a test belt, two thirds to three quarters of that is the usual reading for a road |
| tyre: shape, best slip, relaxation length | 1.35 (85 % left far beyond the best slip); 10.5 % and 8.3 degrees; 0.12 and 0.26 m | TEXTBOOK form, CLASS values |
| wings: downforce, drag; share in front | 3.0 and 1.36 m2 (area x coefficient); 45.5 % | CLASS: 2 to 5.7 and 1.0 to 2.7 are published by teams with wings |
| motor: torque, highest speed; power at the battery, share that arrives | 145 N m, 628 rad/s; 80 kW, 87 % | CLASS: one axial flux motor of the usual size gives 140 to 240 N m; turned down to what the tyres hold; 80 kW is the rules' limit for the class |
| the one fixed ratio | 4.73 | PLAY within the CLASS (3 to 5): so that the motor's highest speed is 110 km/h |
| what a car behind loses in the wake | 23 % of its drag, 36 % of its downforce, right behind | PUBLISHED STUDIES of open-wheel cars, rounded, the smaller end |
| the floor: air under it, how it rubs | 7 cm, 0.35 | CLASS; how stiff it is, PLAY. It touches nothing in ordinary driving |
| grass and gravel | grip 0.50, 0.58; drag 0.07, 0.34 of the load | TEXTBOOK ranges |
| contact | 0.12 to 0.15 of the speed comes back; friction 0.35 between cars, 0.50 at the barrier, where the wheels touch first | PLAY within the TEXTBOOK's ranges |

**Against public figures of the class.** An open simulator that a Formula Student driverless team drives its car's programs with (AMZ, `fssim`, `gotthard/config/car.yaml` on GitHub) has these for an electric car of this kind, without a driver; ours beside it, with one:

| | theirs | ours |
| --- | --- | --- |
| wheelbase; height of the middle of mass; wheel radius | 1.53; 0.262; 0.231 m | 1.54; 0.28; 0.23 m |
| mass; moment of inertia about the upright axis | 190 kg; 110 kg m2 | 295 kg; 125 kg m2 |
| tyre: most force over load; where; left when it slides | 1.60; 8.0 degrees; 83 % | 1.70 at 750 N, 1.49 at 1,650 N; 8.3 degrees; 85 % |
| wings, N per (m/s)2: down, drag | 1.90, 0.70 | 1.85, 0.83 |

A round of the skid pad would take ours 4.69 s. Public results: the quickest electric car 4.36 s in Austria and 4.39 s in Italy in 2024; the field in Portugal in 2023 5.1 to 6.3 s. So ours holds less than the best and more than the middle.

### The proof

`node tools/play-tests/drive-search.mjs`; a test holds every row. "By hand" is a sum on paper that shares nothing with the car's step but the parameters above; where there is none, "may be" is the usual range of the class or chosen for play.

| | the car | by hand | may be |
| --- | --- | --- | --- |
| steady circle at 36 km/h, most side pull | 1.51 g | 1.58 | 1.42 to 1.69 |
| ... wheel for each g more than the corner itself needs | 0.08 deg/g |  | 0.05 to 1.60 |
| steady circle at 54 km/h, most side pull | 1.63 g | 1.73 | 1.56 to 1.85 |
| ... wheel for each g more than the corner itself needs | 0.18 deg/g |  | 0.05 to 1.60 |
| steady circle at 72 km/h, most side pull | 1.74 g | 1.88 | 1.69 to 2.01 |
| ... wheel for each g more than the corner itself needs | 0.20 deg/g |  | 0.05 to 1.60 |
| steady circle at 90 km/h, most side pull | 1.88 g | 2.04 | 1.84 to 2.19 |
| ... wheel for each g more than the corner itself needs | 0.19 deg/g |  | 0.05 to 1.60 |
| steady circle at 108 km/h, most side pull | 2.04 g | 2.23 | 2.01 to 2.39 |
| ... wheel for each g more than the corner itself needs | 0.18 deg/g |  | 0.05 to 1.60 |
| standing: load on the front left wheel | 711 N | 709 | 679 to 739 |
| standing: load on the front right wheel | 711 N | 709 | 679 to 739 |
| standing: load on the rear left wheel | 736 N | 738 | 708 to 768 |
| standing: load on the rear right wheel | 736 N | 738 | 708 to 768 |
| braking: load on the front left wheel | 1205 N | 1205 | 1175 to 1235 |
| braking: load on the front right wheel | 1205 N | 1205 | 1175 to 1235 |
| braking: load on the rear left wheel | 662 N | 662 | 632 to 692 |
| braking: load on the rear right wheel | 662 N | 662 | 632 to 692 |
| corner to the left: load on the front left wheel | 391 N | 372 | 342 to 402 |
| corner to the left: load on the front right wheel | 1297 N | 1313 | 1283 to 1343 |
| corner to the left: load on the rear left wheel | 591 N | 609 | 579 to 639 |
| corner to the left: load on the rear right wheel | 1347 N | 1332 | 1302 to 1362 |
| both: load on the front left wheel | 408 N | 381 | 351 to 411 |
| both: load on the front right wheel | 1671 N | 1696 | 1666 to 1726 |
| both: load on the rear left wheel | 320 N | 342 | 312 to 372 |
| both: load on the rear right wheel | 1374 N | 1352 | 1322 to 1382 |
| 0 to 100 km/h, the whole pedal | 3.57 s | 3.52 | 3.00 to 4.00 |
| ... with a key | 3.72 s |  | 3.00 to 4.00 |
| 75 m from a standstill | 4.38 s | 4.34 | 4.25 to 4.60 |
| top speed | 109 km/h | 110 | 104 to 110 |
| 100 to 0 km/h, the best a steady foot does | 25.0 m | 21.1 | 20.7 to 27.5 |
| ... foot down, wheels standing in the end | 24.6 m |  | 21.1 to 29.6 |
| ... the key held | 25.1 m |  | 21.1 to 30.6 |
| step of the wheel at 72 km/h: side pull in the end | 0.70 g |  | 0.40 to 0.80 |
| ... from a tenth to nine tenths of the turning | 0.06 s |  | 0.02 to 0.25 |
| ... turns past it by | 2.37 % |  | 0.00 to 25.0 |
| foot off in a corner at 72 km/h: how much tighter it goes | 15.9 % |  | 1.00 to 40.0 |
| both keys held at 50 km/h: the tail comes round by | 32.7 deg |  | 30.0 to 100 |
| ... the wheel alone | 4.76 deg |  | 0.00 to 9.00 |
| 5 s on a slope of 10 %, foot on the brake: moved by | 1.35 mm |  | 0.00 to 20.0 |
| ... foot off: it rolls back at | -0.72 m/s2 | -0.72 | -0.77 to -0.68 |
| energy, level: motor less everything lost and stored | -0.48 % of the motor's |  | -1.00 to 1.00 |
| ... most any tyre gives, of its circle | 1.00  |  | 0.00 to 1.00 |
| energy, up a slope: motor less everything lost and stored | -0.90 % of the motor's |  | -1.00 to 1.00 |
| ... most any tyre gives, of its circle | 0.86  |  | 0.00 to 1.00 |
| a lap with 60 % of the grip, sums twice as fine: other by | 0.01 % |  | -1.00 to 1.00 |
| a lap with 90 % of the grip, sums twice as fine: other by | -0.02 % |  | -1.00 to 1.00 |
| left and right: the same but for the sign, off by | 0.00 m |  | 0.00 to 0.00 |
| right behind another car, a second after 72 km/h: faster by | 0.79 km/h | 0.79 | 0.75 to 0.83 |
| ... and never more than 110 km/h | 109 km/h |  | 105 to 110 |
| ... and it holds less in a corner at 108 km/h: less by | 10.6 % |  | 6.00 to 25.0 |
| 2 s over grass from 108 km/h, foot off: left | 86.5 km/h | 82.8 | 60.0 to 100 |
| nose into tail with 32 km/h more: momentum of both together, changed by | 0.00 % |  | -0.00 to 0.00 |
| ... turning about the middle, changed by | -0.00 % |  | -0.00 to 0.00 |
| ... energy of both, changed by | -2.68 % |  | -30.0 to 0.00 |
| 75 m, against the public results of its class | 4.38 s |  | 3.45 to 4.80 |
| a round of the skid pad (8.4 m from its middle), against the public results of its class | 4.69 s |  | 4.35 to 6.30 |
| 0 to 100 km/h, as asked for | 3.57 s |  | 3.00 to 4.00 |

- The 75 m of Formula Student in public results: quickest of the electric class in Germany 2012 3.45 s, Formula Student East 2022 to 2024 4.59, 4.51 and 4.14 s, the fifth there up to about 4.8 s; the quickest known there is 3.00 s. Those clocks start 0.3 m after the car, which is worth 0.2 s; ours starts with the car. The skid pad: a circle of 8.4 m round its middle, from the steady circle above.
- 0 to 100 km/h in 3.57 s: up to 84 km/h the motor gives as much as the rear tyres just hold on a straight (0.9 g), from there on its power is the limit. With a held key 3.7 s: the foot needs 0.7 s to be all the way down.
- The top speed: no car has gone faster than 109 km/h in 24 whole races, and a test lets no car ever pass 110: flat out, behind another car, down a slope of one in ten, pushed from behind.
- Sums twice as fine change a lap by 0.1 % at most.

### Checked by a second car

`node tools/play-tests/drive-reference.mjs` (a test holds every line). The second car was written by another hand from the textbook's equations only: the road as a curved surface with its own axes, no small angles, all sums twenty times finer and by another method (Runge-Kutta). It shares nothing with the first but the figures of the table above. Both get the same hands and feet:

| after the manoeuvre | the game's car | the second car |
| --- | --- | --- |
| step of the wheel at 72 km/h: gone, aside, turning | 42.57 m, 13.48 m, 21.2 deg/s | 42.59, 13.43, 21.2 |
| slalom, hard, near the limit | 66.49, 10.90 m | 66.46, 10.90 |
| lane change at 100 km/h: aside | 1.94 m | 1.94 |
| brake in a corner | 31.74, 32.40 m | 31.82, 32.31 |
| foot off in a corner | 20.11, 40.06 m | 20.23, 39.99 |
| half throttle in a corner | 14.17, 34.12 m | 14.28, 34.04 |
| full throttle in a corner: turning after 3 s | 9.16, 36.25 m, 60 deg/s | 9.28, 36.19, 60 |
| from a standstill, 4 s | 67.22 m, 108.0 km/h | 67.16, 108.0 |
| hard on the brake from 100 km/h, 1.5 s; the same with standing wheels | 28.49; 27.95 m | 28.51; 27.97 |
| over the crest: gone, speed | 89.34 m, 102.3 km/h | 89.20, 101.8 |
| over a jump | 93.66 m, 105.5 km/h | 93.50, 104.8 |
| into a bank of 7 degrees and out again: aside | 11.65 m | 11.54 |
| across a bank of 14 degrees: aside | 2.24 m | 1.94 |
| two wheels on the kerb, foot down; two on grass | 47.02; 23.35 m | 47.01; 23.37 |

- **A whole lap** with recorded hands and feet, one second at a time from the same place: with 60 % of the grip they come apart by 0.12 m in the mean square and 0.4 m at most, with 90 % by 0.26 m and 1.5 m at most. Speeds: 0.03 and 0.65 m/s. At 90 % there is one slide in which one of the two is caught a moment sooner; there they differ most.
- **Knocks and barriers** at 20, 40 and 60 degrees, and nose or tail at a rear corner, are the same as a sum in closed form to the ninth digit.
- **The steady circle** by hand is a sum of four tyres with their loads: within 5 % up to 72 km/h and within 9 % at 108 (the sum lets both axles give all they hold at once; this car's front one is at its end first), loads within 27 N.
- **Search for impossible things** (`drive-attack.mjs`): nine kinds of hands and feet, from random to senseless, 120 cars each, 15 s each, from any place, speed and heading. No push beyond tyres, slope and air, no jump of place or speed, nobody behind the barrier, nobody quicker than 109.2 km/h, no spin longer than 2 s, nothing that is not a number. Turning the wheel at a standstill moves the car by 0.03 mm; 20,000 knocks: momentum kept to 1e-14, energy never grows, two cars never longer in each other than 1.6 s (one of them pinned at the barrier). **Energy** has one small leak: at walking pace, in a few steps out of a million, stretched tyres give back up to 21 J more than an elastic string would have held. The step was replayed: the car's own books close to 0.1 J, so it is the tyre's curve, which for slip along and across at once is not exactly a spring. It is not to be felt (21 J is this car at 1.4 km/h) and stands below among what is simpler.
- **No rival can know which car is the visitor's**: a test watches what they read of the others: only place, speed, heading and whether one may be touched.

What this found, each repaired at its cause and with a test: friction had no upright part on a slope or a lean (braking downhill 12.8 % held 21 m/s2 where the tyres have 18; the bowl gave too little); the differential held too little at small slips; a car put down on a slope bounced; a knock was solved as two pushes one after the other; the barrier pushed square to the road, not to its own face; a car braked to a stop was thrown back 17 cm; tyres did not feel the body nod and lean; a car put back on the road could become touchable inside another one; a rival with its nose at the barrier could stand there for 40 s; a car could stand on its nose, for want of a floor; and five of the sums by hand were too simple.

| the feel | | | |
| --- | --- | --- | --- |
| a key held: two thirds of the pull after | 0.2 to 0.3 s | side pull, most, at 36, 72, 108 km/h | 1.5, 1.7, 2.1 g |
| let go: straight again after | 0.4 to 0.5 s | under the brake, and on throttle from a standstill | 1.6 to 2.2, 0.9 g |
| left and right, 0.32 s each, at 104 km/h | 5.8 m aside | side pull with a light foot on the brake, and with standing wheels | 1.7, none |
| leans at 1.5 g, dives at 2 g | 1.3 degrees each | into the barrier at 95 km/h, 20 and 45 degrees: left | 85, 12 km/h |
| over grass, foot off, from 108 km/h: after 1 and 2 s | 96, 86 km/h | from a standstill on grass, after 2 s | 28 km/h |

## The rivals

The same car, the same tyres, the same function, and nobody has a help. They only turn the wheel, push and brake, as far as a person can (tested: no jump, no push the motor does not have).

| | corner share | lap alone | what one sees |
| --- | --- | --- | --- |
| `ACE` "Clean and quick" | 0.63 | 61.2 s | clean; at times an open inside, and wide over the grass once in five races |
| `LATE` "Brakes last of all" | 0.62 | 61.6 | one corner in five too fast: smoke, wide over the kerb, once a race far over the grass, the inside stands open |
| `WALL` "Guards the inside" | 0.54 | 65.2 | moves over once before a corner when somebody is behind, then not again for half a lap |
| `SLIDE` "All show, wide exits" | 0.47 | 68.2 | throttle early, wide on to the kerb, the door open |
| `ROOKIE` "Careful, lifts early" | 0.34 | 78.7 | late off the line, often wide in the first lap, first to be caught |

**Nobody waits.** No rival knows which car is the visitor's: how fast one drives hangs on what it is like, on the day and on the traffic round it, and on nothing else (tested: whether the visitor stands on the grid or creeps along, the others do the same to the last figure). Everybody has better and worse days and laps (`form`: 0.09 and 0.03 of the share, thrown from the seed), so ACE can be beaten on one day and not on the next.
**They make mistakes**, thrown for every corner from the seed (`errs`, and `ways`: which kind): too late on the brake, wide, and it has to wait for its line; the inside open; late back on the throttle; and once a race at most far off the road (`off`: `sweeper`, `hairpin` or `last`). Counted in 24 races, off the road (its middle 0.75 m beyond the edge) for more than 0.8 s: ACE 5 times, LATE 26, WALL 1, SLIDE 12, ROOKIE 5. All of it goes through steering, throttle and brake like the rest.
They give room side by side (2.15 m from middle to middle, also to one that drifts over) and look in the mirror when somebody comes up fast. The places on the grid are drawn by lot; the visitor's is the last.

The driver behind them looks ahead with hands and foot, feels a wheel that spins or stands and a tail that comes round, and catches it. Who stands with his nose at the barrier backs out for two seconds or until his tail meets something, then turns and drives on (tested from 90 positions: driving again within 14 s; a rival that hangs at the barrier with a driven wheel off the ground, where an open differential leaves him no way on, is put back on the road after 6 s, by the rule that puts the visitor back after 3). `paceOf` tells him how fast each place can be taken with a share of the grip: the corner and the banking of the line, the load that a crest takes or a dip gives there, and the time a car needs to lean from one side to the other.

## How simulated visitors do

RACE, 24 seeds each (`node tools/play-tests/drive-people.mjs race 24`). `places`: how often 1st, 2nd ... 6th. `lap`: laps 2 and 3. `own`: how often the visitor and a rival change places for good, `others`: how often two rivals do (the start left out). `lap 1`: races with an overtake in the first lap.

| | places 1 / 2 / 3 / 4 / 5 / 6 | lap, s | best, s | own | others | overtakes | spins | grass, s | touches | barrier | points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| nothing: does not touch it | does not finish | - | - | 0.0 | 2.5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| full throttle, never steers | does not finish | 190.19 | 190.19 | 2.7 | 4.5 | 2.0 | 41.3 | 172.3 | 1.5 | 127.2 | 147 |
| both keys down, never learns (`clumsy`) | does not finish | 109.58 | 94.01 | 0.8 | 4.4 | 0.4 | 15.0 | 68.8 | 0.5 | 49.4 | 363 |
| first time, arrow keys (`keysFirst`) | - / - / - / - / 4 / 20 | 80.26 | 76.04 | 3.5 | 4.5 | 1.5 | 2.3 | 20.6 | 1.5 | 31.1 | 2118 |
| first time, phone (`phoneFirst`) | - / - / - / - / 4 / 19 (home 23) | 83.33 | 74.96 | 2.3 | 4.6 | 1.2 | 5.5 | 19.5 | 1.0 | 25.5 | 2032 |
| careful, keys (`careful`) | - / - / - / - / 13 / 11 | 75.51 | 74.30 | 2.9 | 4.8 | 1.7 | 1.6 | 6.4 | 1.1 | 4.9 | 2848 |
| middling, keys (`average`) | - / - / 1 / 13 / 10 / - | 67.51 | 66.10 | 2.7 | 4.5 | 2.0 | 0.0 | 0.8 | 1.1 | 0.7 | 5675 |
| middling, phone (`phone`) | - / - / 2 / 18 / 4 / - | 66.66 | 65.34 | 2.7 | 4.5 | 2.2 | 0.0 | 0.7 | 1.1 | 0.7 | 6245 |
| good, keys (`good`) | - / 5 / 12 / 7 / - / - | 63.02 | 60.40 | 7.4 | 4.5 | 4.4 | 0.5 | 1.9 | 3.1 | 1.7 | 11246 |
| very good, keys (`master`) | 1 / 6 / 15 / 2 / - / - | 62.27 | 59.83 | 6.8 | 4.5 | 4.3 | 0.5 | 1.8 | 2.9 | 1.7 | 14538 |
| good, gamepad (`pad`) | 3 / 1 / 11 / 7 / 2 / - | 64.40 | 57.60 | 10.9 | 4.2 | 6.4 | 2.5 | 6.2 | 5.4 | 3.5 | 14622 |
| very good, gamepad (`best`) | 11 / 7 / 4 / 2 / - / - | 60.57 | 57.64 | 9.7 | 4.6 | 6.5 | 1.3 | 3.3 | 5.0 | 4.3 | 26478 |

**Whoever gives the throttle back in a corner comes home**: beginners 5th or 6th with two to six spins in a race, a middling driver 4th or 5th without one, a good one 2nd to 4th, and only a really good one wins: 11 of 24 on a gamepad, 1 of 24 on keys. Nobody wins by holding one key: who does nothing is sent home after 20 s, and who keeps both keys down through every corner and never learns from it (`clumsy`) spins fifteen times and is still on his way when the race closes, 90 s after the winner.

How hard that is, said plainly. It is **harder than the versions with helps were**, and that is what was asked for: the car is driven by its player alone. The first race of somebody who has never held such keys is spent among the last, 20 s of it on the grass. What he has to find out is one thing: brake or lift before the corner, throttle after it. **To get from 5th to 3rd** takes braking late and a dosed throttle out of the slow corners. **To win** takes three laps of about 60 s among others. On keys that is at the very edge: a trigger that has a half way is worth 2 s a lap to a very good driver. A careful driver who brakes early is 5th or 6th; for him TIME ATTACK is the better game.

TIME ATTACK, 12 seeds, mean lap and best:

| | home | lap, s | best, s | spins | grass, s |
| --- | --- | --- | --- | --- | --- |
| nothing: does not touch it | 0/12 | - | - | 0.0 | 22.5 |
| full throttle, never steers | 12/12, no further lap | - | 227.40 | 41.0 | 194.1 |
| both keys down, never learns (`clumsy`) | 12/12 | 112.92 | 87.48 | 16.3 | 79.2 |
| first time, arrow keys (`keysFirst`) | 12/12 | 80.20 | 76.15 | 3.8 | 17.5 |
| first time, phone (`phoneFirst`) | 12/12 | 85.22 | 76.20 | 5.6 | 20.7 |
| careful, keys (`careful`) | 12/12 | 75.38 | 73.43 | 1.3 | 5.2 |
| middling, keys (`average`) | 12/12 | 66.65 | 65.85 | 0.0 | 0.0 |
| middling, phone (`phone`) | 12/12 | 65.92 | 65.26 | 0.0 | 0.0 |
| good, keys (`good`) | 12/12 | 60.55 | 60.32 | 0.0 | 0.0 |
| very good, keys (`master`) | 12/12 | 60.03 | 59.84 | 0.0 | 0.0 |
| good, gamepad (`pad`) | 12/12 | 61.43 | 58.06 | 1.5 | 3.1 |
| very good, gamepad (`best`) | 12/12 | 57.74 | 57.37 | 0.0 | 0.0 |

What they are: reaction times of 0.17 to 0.42 s, a rough idea of each corner's speed that is a little wrong every time, an aim that drifts, fingers that know only on and off or a thumb that trembles; they see the car and the road, late, never the rules' sums. They are no persons.

## State, for the picture

| | |
| --- | --- |
| `cars[0]` the visitor, `cars[k]` is `RIVALS[k - 1]` | `x y z heading pitch roll speed side turn s across hand wheels throttle brake motor drive ax ay slide lock spin light tow dirty shake under on knock wall scrape ghost back`, and for each wheel `loads slips slipping smoke travel turned spinning`; `heave dive lean`; `circle` |
| `place`, `order`, `runs[k]` | 1 to 6; car numbers from the front; `{ lap, times, best, finish }` (`lap` 0 before the line) |
| `next` | `{ name, hand, distance, time, pace, hard }`: the next corner; `hard` 0 lift, 1 brake (under 97 km/h), 2 brake hard (under 65); `hand` 1 left, -1 right |
| `delta` | TIME ATTACK: s behind (plus) or ahead of the ghost, all the time |
| `skills` | `{ open, times, banked, chain, quiet }`; null in TIME ATTACK. `quiet / 2.6` is how far the fuse has burnt |
| `stuck`, `wrong` | s; show the countdown to "back on track" from 1 s on |
| `guide(state)` | 15 places on the driving line, 5 m apart, lying still on the road: `{ x y z heading pitch roll tone }`, tone 0 go, 1 lift, 2 brake |

`scrape` is what the floor's corners press on the road with (N): 0 but for a car that has flown or been thrown; sparks may go by it. A car that leaves the bowl's outer edge flies up to 0.8 m high and leans up to 40 degrees before it is down again.
`under` is what the left and the right tyres stand on, `on` each of the four: `road`, `kerb`, `grass` or `gravel`.

## Events

| type | with | sound | picture, word |
| --- | --- | --- | --- |
| `air` | | wind up, tyres silent | the car's body rises on its springs by itself (`heave`); the camera floats a little |
| `kerb` | `side` | rattle, 28 Hz x speed / 20, on that side | shake 6 mm by `shake` |
| `grass` | `ground`: `grass` or `gravel` | a dull rush; gravel rattles | blades and dust; the picture shakes 10 mm |
| `lock` | | the front tyres cry | the front wheels stand and smoke, two black lines; `LOCKED` once a run |
| `slide` | | tyres sing, pitch by `slide` | smoke at the rear, two lines |
| `spin` | | tyres all four, falling | the car has come round by 60 degrees; no word |
| `tow` | | the wind drops by a third | thin air lines past the visor; `TOW` in the corner |
| `wrong` | | `miss` | `WRONG WAY` in the middle, it may cover the road |
| `rub` | `car who` | a light scrape of tyre on tyre | a wheel nudges, no word |
| `hit` | `hard car who` | knock of light panels, louder and lower with `hard` | shake 12 mm x hard, a scuff on both |
| `wall` | `hard side` | a deeper knock and a scrape | sparks on that side |
| `skill` | `skill name points times open` | `good`, rate 1 + 0.08 x `times` | the name and the points in the chain |
| `bank` | `points times` | two notes up | the chain flies to the score |
| `lost` | `points why` | one note down, short | the chain breaks and falls; never red over the road |
| `pass` | `who car place` | a rush past the ear on its side | the place flips, `P3` |
| `passed` | `who car place` | the same rush from behind | the place flips, no word |
| `split` | `index time delta` | a tick | `-0.31` green or `+0.12` amber, 1.5 s |
| `lap` | `lap time best delta left` | `good`; best: rate 1.26 | the lap time, `BEST LAP` |
| `last` | | bell twice | `LAST LAP` |
| `home` | `who car` | none | a flag beside its name in the list |
| `slip` | `who car` | a far squeal | none: one sees it run wide |
| `back` | | relay click | a dark cut of 0.15 s, `runner.cut()`, `BACK ON TRACK` |
| `finish` | `how place` | the frame's | `how`: finished, late, idle |

Running sounds. **Drive**: the shared electric voice (`race-motor.js`), by `car.motor`, `car.drive` and `car.throttle`; one glide from a standstill to 110, no steps in it.
**Rivals**: the two nearest only, the same voice, by distance and side, with a little Doppler. Wind and tyres are in the same shared voice. All of it below the frame's words.

## Points

RACE: 5,000, 3,800, 2,900, 2,200, 1,600, 1,100 for the place, 30 for every second under 210, and what is banked. TIME ATTACK: thousandths of a second under 100 s, so a lap of 58.500 s is 41,500; show the **time**, big, and the
points small.

| skill | on the screen | points | when |
| --- | --- | --- | --- |
| `start` | Good start | 100 | foot down within 0.45 s of the green light; not when the throttle works by itself |
| `clean`, `perfect` | Clean corner, Perfect corner | 100, 200 | 80 %, 93 % of the corner's best speed, untouched, on the road |
| `late` | Late braking | 150 to 350 | one's own foot, at 80 % or more of what the brakes can do, and the corner clean |
| `slide` | Slide | 60 to 300 | more than 10 degrees for 0.4 s, and caught |
| `near` | Near miss | 120 | past a car within 0.85 m without touching it |
| `pass` | Overtake | 250, 400 for the lead | past for good, half a second |
| `tow` | Slipstream | 100 | 1.2 s in it |

Each skill in a chain multiplies it once more: sum of the points x number of the skills, exactly what the interface writes. With the fifth the chain is full and safe at once; else 2.6 s without a new one, on the road, bank it.

## Controls

Keyboard: left and right or A and D steer, up or W throttle, down or S brake (hold it at a standstill: backwards), C camera, L driving line, R back on track, P pause. Space and Enter stay the frame's. Gamepad: left stick x (dead zone 0.08), right trigger throttle, left trigger brake, Y camera, B back on track, start pause, A and start press the large button.
Mouse alone: held down it goes, moved aside it steers, pulled down it first eases the throttle and then brakes; the other button brakes at once.

`steer` goes to the rules only while something steers that has a middle (a thumb, the mouse, a stick). With keys, and with the hands off, there is none, and the wheel comes back by itself (`HANDS.back`). A `steer: 0` beside the keys threw the wheel straight each time a key was let go: the good driver came fifth along the barrier instead of second. A test drives his race through the real hands.

Phone: on the pad `Steer` the thumb's place is the steering (its middle is straight on, 77 px from it is full lock at 390 px). Anywhere else on the left half it steers from where it comes down; the zero follows it past full lock, so the way back begins at once. The right thumb may slide from throttle to brake without lifting. The higher the thumb on a pedal, the further it goes; the foot builds up as with keys. Both pedals, `BRAKE` and `GO`, are always there; nothing drives by itself.
Every target at least 48 px, no text under 15 px, safe areas added to every distance. There are no switches, on the start screen or in the pause. Tilt steering is not made.

## What stands on the screen

The screen is `race-hud.js`, spoken to in `drive-screens.js` only. Free of everything: the middle half of the width from 22 % to 80 % of the height.

- Top left the place, the lap and the time; below them small words (how far to the car ahead, `Tow`) or the one hint. Top middle the chain of points. Bottom left the road ahead as a line. On a phone the chain stands at the right.
- **The dial** (`drive-dial.js`), bottom right, in the free place of the interface's version A. **The speed stands alone and large** in the ring, 0 to 110. **The ring** lights as far as the motor pushes, of what it has to give at this speed (white, the last fifth yellow), and red as far as the brakes bite. **The small circle** is the grip the tyres have: the point goes up when the car pulls away, down when it brakes, left and right as it turns in; at the rim it is yellow, and red when a tyre slides. No other figure, no unit but km/h.
  Upright phones have no room for a ring: circle, a strip of the same teeth and the speed stand in one line above the thumbs.
  Two layouts were drawn and looked at. Chosen: speed large in the ring, the circle at its foot. Put aside: the circle in the middle and the speed at the foot, where the first dial had it; the point then drew the eye and the speed was small.
- **Every hint speaks of what one has in the hand** (`HOW` in `drive.js`, by `ctx.input.by`). Mouse: `Hold the mouse or ↑ to go`, then once `Move to steer, pull back to brake`, until one has steered (7 s at most). Pushing against a barrier for half a second: `Hold ↓ to back out`, `Hold BRAKE to back out`, `Pull the mouse back to reverse`.

Words, all of them: `RACE`, `TIME ATTACK`, `LAP 2/3`, `LAST LAP`, `BEST LAP`, `TOW`, `LOCKED`, `WRONG WAY`, `BACK ON TRACK`, the skills, the rivals' names, `YOU`. A test reads every state in both games and at every size and finds no word and no figure of the drive.
Start screen: `Three laps, five rivals.` A race nobody drove ends after 20 s: `No start`, `You never left the grid. Hold ↑ to drive.`, and the visitor's row says `on the grid`. Result, one line: `1st. ACE is about 1 s behind.` until ACE is home, then `1st. ACE was 0.6 s behind.` `4th. SLIDE won by 1.4 s.` `58.913 s. Your best by 0.42 s.` The race goes on behind the result: who is still on the track says `on track`, and the row fills in when that car crosses the line.

## Cameras

`drive-eyes.js`. Behind the car the lens of the shared module (`race-rush.js`, `createLens`, settings `RUSH.drive`): close, low, left behind under power, up on the tail under braking, opening with speed, a fine shake. This race adds (`CHASE`):

- **It follows the body, not the slide**: one feels the tail come round. Past `hold` (24 degrees) it stays behind the way the car goes. Whatever the car does, the road ahead (`ahead`, 0.75 s) is kept within the middle 60 % of the picture (`keep`), and after it the car (`mine`): within 56 % at speed, within 32 % below 4 m/s (16 % on an upright phone). A car that stood across the road lay under the dial, on a phone half outside.
- **When nobody plays** one watches from 15 places beside the road (`WATCH` in `drive-eyes.js`): each was looked for so that no barrier stands between it and the car from its turn until the car is 26 m past, and a test tries every 4 m of the lap again. The posts beside the road are hidden meanwhile, during the flight along the grid, and after the finish: they stood right before the lens.
- It turns a fifth of the corner to come in beforehand (`early`). Its height counts above the road under the eye, taken up in 0.12 s: over the crest it does not dive and in the drop the ground does not swallow it. `within` keeps it on the road's side of the barrier. It leans with half of the road's lean.
- Kerbs, grass and gravel shake it, a hit throws it, nothing else.
- `seat` with hand wheel and gloves; `round` on the start screen and the result, never through the barrier: where that stands too near it goes further to the front; `grid` during the lamps; `beside` for the race one watches, from posts all round the circuit.
- Reduced motion: no shake, no change of field, no soft edges, no lean, no fly-round.

## The first ten seconds

The frame's 3, 2, 1. The controls answer already, only the car waits; whoever has the foot down at green gets `Good start`. The visitor stands last, five cars in front of him show the way. After about 3 s he passes 100 km/h beside ROOKIE, who sleeps at the start: `Overtake`, or a try at it. Then the sweeper, wide and banked, slow to punish. Then the esses, uphill, with SLIDE and WALL in them.
The driving line (`guide`) is on for the first race and off after it unless one asks for it. "Hold the up arrow to go" beside the count (a phone: "Hold GO"); who still stands 1.6 s after Go reads it large.

## If it feels wrong

| too | change |
| --- | --- |
| nervous on straights | `HANDS.keyFast` 2.4 to 1.8 |
| lazy in the hairpin | `HANDS.keySlow` 3.6 to 5 |
| loose on the throttle | `torque` in `MOTOR` down by 10, or the bars' balance: `barFront` up or `barRear` down by 1,000; for keys alone `HANDS.keyGas` |
| easy or hard rivals | `corner` and `brake` in `RIVALS`; all of them by 0.02 is about half a place |
| strict or kind about contact | `TOUCH` in `drive-touch.js` |
| slow or quick to 100 km/h | `torque` in `MOTOR` below 84 km/h, `BATTERY` above; never the ratio, it sets the 110 |

Then run `node tools/play-tests/drive-search.mjs`, `drive-people.mjs` and the tests, and put the new tables here.

## The scene

**Loading.** Pictures, the car and its lists come first, then textures, sky, land, trees, cars, shaders, each in slices behind `drive-load`: a still of the start, the name, a true bar. Baking runs once with a stand-in renderer first (`drive-warm.js`), so its shaders are built in the background. `createLandMap(..., { later: true })` in `race-scenery-ground.js` hands out `fill(from, to)` and the land is filled row by row.

**Cars.** The visitor: `race-car-real.js`, near level only on the start screen and the result, where the rivals beside it take a shorter list. Its `update` takes a `pose` from this game: heave, dive and lean of the body, the travel of each spring, each wheel's own angle and the pace of its tread; then nothing of either is made up, a wheel that stands shows its spokes sharp while the others blur, and the links, rockers and dampers follow the travel. Rivals: the plain level of the same car in five colours, instanced, three lengths of list by distance, moved by the same twenty numbers. `dress()` lifts its dark smooth parts, paints plates blue and the top flap yellow, darkens the tyres and takes the road dust off them. Two lights shine on cars only: `fill` from behind the camera, `rim` from ahead. The ghost is the same shape in light, fainter when near.

**A hit** is a jump of the speed, too short for the springs of the rules to feel. The picture adds what follows: the body goes on towards what it has met and swings out on its springs, 3 times a second, over in a little more than half a second (`knock`, `swing`); the wheels stay on the ground.

**What each wheel leaves** (`drive.js`, `leaveTraces`; `drive-dust.js`). A black line under a tyre that slides or spins, as dark as `slips` says; smoke from `smoke`, wheel by wheel; clods and blades from the wheels that are on grass, stones and pale dust from those in the gravel; the same for the two nearest rivals. Sparks at the barrier, and under the car when its floor lies on the road (`scrape`); a few where a spring is pressed further than 46 mm, for the low edge of the nose.

**Boards and arrows** (`drive-boards.js`). Three bars, two, one, 45, 30 and 15 m before `hairpin`, `elbow` and `last`, on the outside of the grass. The rules know nothing of them: a car that meets one sends it up and to the outside, with a knock and a small jolt for the visitor; it lies there for 20 s and stands again when nobody is near. Behind the barrier, round the outside of `sweeper`, `hairpin`, `bowl`, `elbow` and `last`, tall blue boards with an arrow: they stand above the crest before one sees the road behind it.

**Speed** (`race-rush.md`). The circuit is at its true size and the car at 110 km/h at most, so the picture has to do it: the eye 1.56 m above the road (it was 1.9 to 2.2), the lens to 82 degrees, slim posts every 8 m beside the road, seams and grit in the road, soft edges. The flow of the ground, ten places of a lap, driven by the bot, CSS pixels a frame of 1/60 s, on a computer busy with other programs:

| | mean and most speed | ground a frame | beside the car | lower edge |
|---|---|---|---|---|
| computer 1440 x 900: this race now | 79, 108 km/h | 0.37 m | 47 | 139 |
| the first FULL THROTTLE | 104, 130 | 0.48 m | 38 | 99 |
| HOT LAP now (course drawn 1.5 times) | 123, 164 drawn | 0.57 m | 35 | 132 |
| HOT LAP's first clip | | | 22 | 71 |
| phone 390 x 844: this race now | 79, 108 | 0.37 m | 30 | 52 |
| the first FULL THROTTLE | 104, 131 | 0.48 m | 19 | 29 |
| HOT LAP now | 123, 164 drawn | 0.57 m | 29 | 47 |
| HOT LAP's first clip | | | 19 | 28 |

So the picture moves 1.6 to 2.1 times as far as in the first clip, and at least as far as in HOT LAP, though the car is a third slower over its ground.

**Sound.** The voice is the races' shared electric drive (`race-motor.js`), one glide from a standstill to 110 with no step in it: its pitch goes by the driven wheels (`car.motor`), its weight by the push, and it rises by itself when they spin. Tyres sing from 0.62 of the most they hold, so one hears the end coming; front and rear apart. Kerb, grass, gravel, wind and tow; the two nearest rivals with the same voice, by distance and side. Before the start it is switched on (a contactor), and it hums under the pedal while the lamps count.

**Light.** `drive-world.js` takes the sun's shine on the road down to 0.28 of the landscape's own, else the road into the low sun is white and hides the line.

**Budget.** In a whole lap with six cars, shadows counted: at most 221,000 triangles and 27 draw calls on a computer (allowed: 260,000 and 120), 111,000 to 126,000 and 31 on a phone (150,000); while the result stands there 215,000.

**Films.** `node drive-film.cjs <out.mp4> desk|phone` steps the game by hand and presses real keys or puts two fingers on the glass; a dark blink is a stretch left out.

## What is real and what is not

Published on this site already: the mass with driver, from the site's brake page, and the car's outer sizes (rounded, as in `race-core.js`). Usual textbook forms: the tyre curve, the circle of grip, wings by the square of the speed, springs and dampers. Typical for the class: the sizes of motor, tyre, wing and spring.
**Chosen for play:** the ratio and with it the 110 km/h, the circuit, the rivals and their names, points, skills, how a key turns the wheel and presses a pedal, the balance of bars and brakes. The real car has not driven here; nothing in this game shows how fast it is, and none of these figures may be shown or quoted as a result of the project.

**What is simpler than a real car**, all of it:

- *The body on its wheels.* The bodies lean about an axis on the ground; no part of the links takes dive or lean off the springs; both front wheels turn by the same angle; the tyres do not tilt, and give no moment of their own to the hand wheel. Lean and nod are small angles.
- *The road.* Slopes and leans are small angles in the car's own sums: next to nothing on the slopes, 4 to 7 % aside when a car crosses the bowl's 14 degrees, up to 0.9 m after a second where the bowl ends.
- *The tyre.* One curve for all directions; no warmth, no wear, no pressure; the track is dry and the same everywhere. Slower than 1.5 m/s a tyre that begins to roll holds three quarters of its most, and stretched along and across at once it is not exactly a spring (a few joules).
- *The air.* The wings press at one fixed place whatever the car does; no more or less when it comes nearer to the road, nods or slides; drag is the same in every direction and turns nothing. The wake of a car ahead is a wedge, not a flow.
- *The drive.* The battery gives the same from the first second to the last, nothing warms up, the ratio loses its share of the power but none of the torque. The brakes do not fade, and braking gives nothing back to the battery.
- *Ground and edges.* The kerb is flat: it shakes, it has no step. The floor is four corners that scrape; nobody rolls over.
- *Who meets whom.* Cars touch, see and tow each other by where they are, also when one is a lap behind (`lead` in drive-track.js); before that a lapped car was driven through. The tables above are a little older than this; the places hold (8 seeds each).
- *Knocks.* Cars and barriers are flat shapes that push at one point, seen from above; wheels are not hit, nothing bends or breaks. Two cars in each other are moved apart by up to 12 cm in a step.
- *Play, not physics.* Being put back on the road; two seconds untouchable; cars that have finished cannot be touched; a key's way into a foot. The rivals turn the wheel as quickly as a hand can and have no time of reaction.

## Open

- **No person has driven it**: keys, a real phone, a gamepad and the mouse have all only been tried by simulated people.
- Newcomers (`clumsy`) spend about 26 s of a race on the grass and brush the barrier 36 times: that is the first thing to watch when somebody drives it. They do not crash out and they do not get stuck.
- The order of the rivals among themselves hardly changes (ACE before LATE in 23 of 24 races). Their good and bad days move the times, not often the places.
- A car that slides sideways over a kerb feels only the kerb's shake, not its step: the kerb is flat in the rules.
- Tyres neither warm up nor wear; the track is dry and has the same grip everywhere.
