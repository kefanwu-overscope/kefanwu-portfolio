# drive: FULL THROTTLE, the whole car

| file | |
| --- | --- |
| `play/20270203/drive-core.js` | the game: `STEP`, `create`, `step`, `result`, `bot`, `view`, `pose`, `ghostAt`, `guide`, events, points |
| `play/20270203/drive-car.js` | the car: hands and feet, springs, four wheels, motor, differential, brakes, wings; and what it can do (`paceOf`, `pullAt`, `stopAt`, `goAt`) |
| `play/20270203/race-hand.js` | the hand on the wheel, shared with CONE RUSH: keys, mouse, thumb, stick, three settings (race-hand.md) |
| `play/20270203/drive-tyre.js` | the tyre and the ground |
| `play/20270203/drive-touch.js` | what a car runs into: the barrier, another car |
| `play/20270203/drive-track.js` | the circuit as data, and the sums that turn it into a road with hills |
| `play/20270203/drive-rivals.js` | five rivals, and the driver every car without a person has |
| `play/20270203/drive-skills.js` | the chain of skills |
| `play/20270203/drive.js` | the scene: joins everything below, tells the frame what it needs |
| `play/20270203/drive-world.js`, `drive-warm.js` | the landscape of `race-scenery.js` round this circuit, made in steps; shaders built in the background |
| `play/20270203/drive-field.js` | rivals and ghost from the real car's own triangles; the visitor's car dressed for this light. While the camera flies behind the visitor's car, what of a rival is nearer to it than 1.7 m opens like a screen (`OPEN`), else his wing fills a third of the picture; from the seat and the roadside he is always whole |
| `play/20270203/drive-boards.js` | three, two, one before the hard corners, and how they fly when a car meets one; tall arrows round the outside of the great corners |
| `play/20270203/drive-eyes.js` | cameras; how far, how high and how wide the one behind the car stands is in `race-rush.js`, `RUSH.drive` |
| `play/20270203/drive-dial.js` | the dial: the speed, the ring of push and brake, the circle of grip |
| `play/20270203/drive-dust.js` | tyre marks, smoke, dust, clods, sparks, streaks, the driving line |
| `play/20270203/drive-sound.js` | tells the shared voice of the electric drive (`race-motor.js`) what this car's wheels, pedal and tyres do; the race's own short words |
| `play/20270203/drive-hands.js` | keys, gamepad, thumbs, and the mouse alone: held down it goes, moved aside it steers (full at 13 % of the window's width), pulled down it eases the throttle from 14 px on, is off it at 44 and brakes from 50 to 140; the other button brakes at once |
| `play/20270203/drive-screens.js`, `drive.css` | everything that speaks to the race interface, and what that lacks |
| `play/20270203/race-hud.js`, `race-hud.css` | the race interface, version A (chosen by the owner). Other racing games take these two files from here, not from the first study: added are the standing fuse of the chain (`freeze`), moves that the game steps (`tick`), a softer shade behind the map, no rival dots off the drawn road, the word STEER on the handle, and a start screen that hears only what was pressed 0.35 s after the attract picture (the touch that ends that picture is also a click on whatever slides under the finger: it used to choose TIME ATTACK) |
| `assets/play/20270122/drive/` | shorter lists of triangles for the cars (`drive-lists.mjs` makes them), three pictures |
| `tools/play-tests/drive-core.test.mjs` | 39 tests of the rules, three to four minutes |
| `tools/play-tests/drive-search.mjs` | the car against sums by hand: prints the table "The proof" below; with `hands`, the search for how a key turns the wheel |
| `tools/play-tests/drive-reference.mjs` | a second car, written from the textbook's equations without the first one's sums, and 21 manoeuvres that both drive; prints how far they come apart |
| `tools/play-tests/drive-attack.mjs` | random and senseless hands and feet, and knocks in every position: looks for anything a real car could not do |
| `tools/play-tests/drive-people.mjs` | eleven simulated visitors; by itself it prints the tables below |
| `tools/play-tests/drive-keys.mjs`, `drive-keys.cjs` | six strangers with four arrow keys that are down or up and nothing between, from one who never lifts to a good one; the first file drives the rules, the second the real page with real key events |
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
- A lap 57 to 95 s, a race 180 to 300 s; the race closes 110 s after the winner (`AFTER`: so that a beginner comes home), 330 s after the start at the latest. TIME ATTACK starts at 90 km/h, 60 m before the line, and its points are thousandths of a second under 100 s.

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
- `key` is for arrow keys: -1 left, 1 right. The core makes it round; **do not smooth it again**. `steer` is for a thumb or a stick, plus is right; give it the raw share of the way, the core has the curve (`curve` in `FEEL`, 1.2).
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
| motor | full torque from a standstill up to 79 km/h at the wheels, constant power from there on (`twistAt`, `pushAt`), nothing beyond its highest speed: that is 109.9 km/h, and there it ends, on every straight, downhill and behind another car. When the foot is off it only rolls. |
| differential | open: both rear wheels get the same torque, so in a corner the light inner one decides how much reaches the road |
| air | drag and wings by the square of the speed, the wings' share on the front axle fixed. Right behind another car 23 % less drag **and** 36 % less from the wings (`WAKE`): a third of the way at five lengths, nothing at ten; half a car's width aside the wings have their air back |
| ground | asphalt; kerbs: 95 % of the grip and a shake; grass: 50 %; gravel: 58 %, and it ploughs |
| touch | a push at the place of contact with friction along it, on both the same and opposite: momentum is kept, energy never grows, and a push at a rear corner does turn a car round. Push and rubbing are solved together, so the rubbing never exceeds its share of the push. The barrier the same way, against something that stands still, square to its own face (which slants by up to 17 degrees where it steps back) |

**Hands and feet.** An arrow key knows only on and off; between it and the wheel stands a person: how far he turns at this speed (`rangeAt`: what the front tyres can use, and a tenth more, so one can turn too far), how quickly, how he lets go (`race-hand.js`, shared with CONE RUSH; what was wrong before, what was measured and where the ideas come from: race-hand.md). The wheel itself never turns quicker than 620 degrees a second at the hand wheel, 102 degrees to the end.
A key for a pedal is worked into a foot: throttle 35 % at once and all of it 1.3 s later, brake 55 % at once and all of it 0.4 s later. So a tap is a little and a held key is everything; and with everything on the brake the front wheels stand after half a second (heard, smoking, red in the circle of grip) and the car goes straight on until the foot gives way.
This is input and not help: how far and how quickly goes by the time a key is held, by the speed and by the road's lean, which is what a person's arms and foot do, and by nothing else. One thing looks at the car: who steers into a slide may turn the wheel further than on a round corner, as far as the front axle goes sideways and a little more (`HANDS.into`), because his arms are free to, and with a key as quickly as his hands change over. (Taken out for a trial, 20 races each: average, beginner and the one who never lifts do as well without it. It is there for the one who catches a slide, and carries nobody.) Nobody does it for him: whoever lets go gets a wheel that comes back to the middle and stays there (tested).

**What the driver has to do himself.** Brake before a corner: nothing does it for him. With both keys held down in a corner the car does not turn round: the front tyres are at their end first, and it runs wide, on to the grass and into the barrier if one does not lift. The tail comes out when it is asked to: who steers into a corner with the brake still down, and holds the wheel over while the foot comes up, has it out by 16 degrees at 40, 55 and 70 km/h (`asks` in `drive-search.mjs`). Catch it: foot off, and steer the way the tail goes, but briefly; a hand that sees it 0.22 s late catches it at all three speeds. Give way when a wheel stands.

**Why it can be driven with keys.** Somebody with four arrow keys holds the up arrow. The set-up up to 2026-12-31 (145 N m, 80 kW, even bars, wings nearly in the middle) turned that round: 36 times in three laps when he braked only for the corners, and an average player on keys spent more than 40 s on the grass. What was changed is the car's set-up and the pace of the foot, for the visitor and the rivals alike, and every value but one stands in the range of its class: the rear tyres' tenth more grip is chosen for play. Nothing acts by itself on slip.

| | before | now | what it does |
| --- | --- | --- | --- |
| motor, battery | 145 N m, 80 kW | 100 N m, 52 kW | the inner rear wheel no longer spins out of every slow corner. Price: 100 km/h after 5.8 s and not 3.6 |
| anti-roll bars, front and rear | 20, 9.5 kN m/rad | 28, 4.5 | the front axle takes the load a corner throws outwards, and is at its end first |
| wings: share in front; area x coefficient, down and drag | 45.5 %; 3.0, 1.36 m2 | 41 %; 4.7, 1.67 m2 | the same balance at speed; and the grip that keeps the laps as quick as they were: 2,450 N at 65 mph, the figure of the site's brake page |
| rear tyres | as the front ones | a tenth more grip (PLAY) | the tail holds when somebody strikes a barrier or a kerb with his foot down |
| a held throttle key | 40 % at once, all after 0.7 s | 35 %, all after 1.3 s | a tap out of a corner is a little |

Quickest laps before and now: 57.1 and 56.1 s (`best`), 60.4 and 60.9 s (`master`, keys). Some 80 set-ups were tried, each with simulated people from the beginner to the very good one. More torque (110, 120 N m) cost the average player a second or two of grass and the beginner his way home (tried before the wider rear tyres: 14 and 12 of 24 with the race closed 90 s after the winner, 23 with 100 N m).

**Out of trouble.** Hold the brake at a standstill: backwards, 6 m/s at most; half a thumb on it holds the car, and after 0.35 s goes backwards too (`state.held`). Event `back`: after 3 s stuck, 3 s the wrong way, or `input.reset`; two seconds, and then until it stands clear of everybody, nobody can touch it (`car.ghost > 0`: draw it at 60 %).

### Where the numbers come from

PUBLISHED: on this site already. TEXTBOOK: a standard form or a usual value. CLASS: typical for a small electric single-seater of the student class with slicks and wings. PLAY: chosen for play. **None of them is the real car's datum**, but for the first row, and none may stand on the screen.

| | value | class |
| --- | --- | --- |
| mass with driver | 295 kg | PUBLISHED (the site's brake page works with it) |
| share of the brakes in front | 79 % | CLASS, 65 to 80 (the site's brake page works with 72/28 for the project's car; this one locks in front first, so that it does not turn round over a locked rear axle) |
| wheelbase, track, outer sizes, wheel radius | 1.54, 1.26, 3.25 x 1.49, 0.23 m | the drawn car's, rounded |
| height of the middle of mass; moments of inertia | 0.28 m; 125 / 32 / 95 kg m2 | CLASS |
| springs, dampers, bars, travel | 32 kN/m at the wheel (3.6 Hz), 0.6 of critical, 28 and 4.5 kN m/rad, 25 mm up and down about | CLASS, TEXTBOOK; the bars' balance PLAY |
| tyre: most force over load | 1.70 at 750 N, 0.13 of it less for each 750 N more; the rear ones a tenth more | the tenth is PLAY: an inch more width gives 1 to 2 % by this load rule. The rest CLASS, its upper end: 2.3 to 2.6 is published for such slicks on a test belt, two thirds to three quarters of that is the usual reading for a road |
| tyre: shape, best slip, relaxation length | 1.35 (85 % left far beyond the best slip); 10.5 % and 8.3 degrees; 0.12 and 0.26 m | TEXTBOOK form, CLASS values |
| wings: downforce, drag; share in front | 4.7 and 1.67 m2 (area x coefficient); 41 % | CLASS: 2 to 5.7 and 1.0 to 2.7 are published by teams with wings |
| motor: torque, highest speed; power at the battery, share that arrives | 100 N m, 628 rad/s; 52 kW, 87 % | CLASS: one axial flux motor of the usual size gives 140 to 240 N m and the class allows 80 kW; both turned down, as a team does for a driver who is new to it. How far: PLAY |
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
| wings, N per (m/s)2: down, drag | 1.90, 0.70 | 2.90, 1.02 |

A round of the skid pad would take ours 4.70 s. Public results: the quickest electric car 4.36 s in Austria and 4.39 s in Italy in 2024; the field in Portugal in 2023 5.1 to 6.3 s. So ours holds less than the best and more than the middle.

### The proof

`node tools/play-tests/drive-search.mjs`; a test holds every row. "By hand" is a sum on paper that shares nothing with the car's step but the parameters above; where there is none, "may be" is the usual range of the class or chosen for play.

| | the car | by hand | may be |
| --- | --- | --- | --- |
| steady circle at 36 km/h, most side pull | 1.51 g | 1.59 | 1.43 to 1.70 |
| ... wheel for each g more than the corner itself needs | 0.37 deg/g | | 0.05 to 1.60 |
| steady circle at 54 km/h, most side pull | 1.66 g | 1.78 | 1.60 to 1.90 |
| ... wheel for each g more than the corner itself needs | 0.45 deg/g | | 0.05 to 1.60 |
| steady circle at 72 km/h, most side pull | 1.81 g | 1.97 | 1.77 to 2.11 |
| ... wheel for each g more than the corner itself needs | 0.43 deg/g | | 0.05 to 1.60 |
| steady circle at 90 km/h, most side pull | 1.99 g | 2.19 | 1.97 to 2.34 |
| ... wheel for each g more than the corner itself needs | 0.39 deg/g | | 0.05 to 1.60 |
| steady circle at 108 km/h, most side pull | 2.21 g | 2.43 | 2.19 to 2.61 |
| ... wheel for each g more than the corner itself needs | 0.33 deg/g | | 0.05 to 1.60 |
| standing: load on the front left wheel | 711 N | 709 | 679 to 739 |
| standing: load on the front right wheel | 711 N | 709 | 679 to 739 |
| standing: load on the rear left wheel | 736 N | 738 | 708 to 768 |
| standing: load on the rear right wheel | 736 N | 738 | 708 to 768 |
| braking: load on the front left wheel | 1276 N | 1277 | 1247 to 1307 |
| braking: load on the front right wheel | 1276 N | 1277 | 1247 to 1307 |
| braking: load on the rear left wheel | 811 N | 810 | 780 to 840 |
| braking: load on the rear right wheel | 811 N | 810 | 780 to 840 |
| corner to the left: load on the front left wheel | 449 N | 447 | 417 to 477 |
| corner to the left: load on the front right wheel | 1365 N | 1363 | 1333 to 1393 |
| corner to the left: load on the rear left wheel | 799 N | 801 | 771 to 831 |
| corner to the left: load on the rear right wheel | 1415 N | 1417 | 1387 to 1447 |
| both: load on the front left wheel | 615 N | 605 | 575 to 635 |
| both: load on the front right wheel | 1635 N | 1645 | 1615 to 1675 |
| both: load on the rear left wheel | 676 N | 667 | 637 to 697 |
| both: load on the rear right wheel | 1356 N | 1366 | 1336 to 1396 |
| 0 to 100 km/h, the whole pedal | 5.84 s | 5.78 | 5.67 to 6.13 |
| ... with a key | 6.22 s | | 5.00 to 7.00 |
| 75 m from a standstill | 5.26 s | 5.24 | 5.13 to 5.55 |
| top speed | 108 km/h | 110 | 104 to 110 |
| 100 to 0 km/h, the best a steady foot does | 23.9 m | 20.1 | 19.7 to 26.2 |
| ... foot down, wheels standing in the end | 23.5 m | | 20.1 to 28.2 |
| ... the key held | 24.3 m | | 20.1 to 29.2 |
| step of the wheel at 72 km/h: side pull in the end | 0.65 g | | 0.40 to 0.80 |
| ... from a tenth to nine tenths of the turning | 0.05 s | | 0.02 to 0.25 |
| ... turns past it by | 4.57 % | | 0.00 to 25.0 |
| foot off in a corner at 72 km/h: how much tighter it goes | 7.50 % | | 1.00 to 40.0 |
| steering and throttle keys held at 50 km/h: it runs wide, the tail comes out by | 0.97 deg | | 0.00 to 9.00 |
| ... the wheel alone | 5.70 deg | | 0.00 to 9.00 |
| braking into a corner at 40 km/h with the wheel held over: the tail comes out by | 15.9 deg | | 11.0 to 30.0 |
| ... and a hand 0.22 s late has caught it: left after 4 s | 0.00 deg | | 0.00 to 4.00 |
| braking into a corner at 55 km/h with the wheel held over: the tail comes out by | 16.2 deg | | 11.0 to 30.0 |
| ... and a hand 0.22 s late has caught it: left after 4 s | 0.02 deg | | 0.00 to 4.00 |
| braking into a corner at 70 km/h with the wheel held over: the tail comes out by | 15.9 deg | | 11.0 to 30.0 |
| ... and a hand 0.22 s late has caught it: left after 4 s | 0.01 deg | | 0.00 to 4.00 |
| 5 s on a slope of 10 %, foot on the brake: moved by | 1.33 mm | | 0.00 to 20.0 |
| ... foot off: it rolls back at | -0.72 m/s2 | -0.72 | -0.77 to -0.68 |
| energy, level: motor less everything lost and stored | -1642 J of 166,000 | | -2000 to 2000 |
| ... most any tyre gives, of its circle | 1.00 | | 0.00 to 1.00 |
| energy, up a slope: motor less everything lost and stored | -1837 J of 107,000 | | -2000 to 2000 |
| ... most any tyre gives, of its circle | 0.89 | | 0.00 to 1.00 |
| a lap with 60 % of the grip, sums twice as fine: other by | 0.01 % | | -1.00 to 1.00 |
| a lap with 90 % of the grip, sums twice as fine: other by | 0.02 % | | -1.00 to 1.00 |
| left and right: the same but for the sign, off by | 0.00 m | | 0.00 to 0.00 |
| right behind another car, a second after 72 km/h: faster by | 0.86 km/h | 0.87 | 0.83 to 0.92 |
| ... and never more than 110 km/h | 108 km/h | | 105 to 110 |
| ... and it holds less in a corner at 108 km/h: less by | 13.9 % | | 6.00 to 25.0 |
| 2 s over grass from 108 km/h, foot off: left | 82.8 km/h | 77.4 | 60.0 to 100 |
| nose into tail with 32 km/h more: momentum of both together, changed by | 0.00 % | | -0.00 to 0.00 |
| ... turning about the middle, changed by | -0.00 % | | -0.00 to 0.00 |
| ... energy of both, changed by | -2.68 % | | -30.0 to 0.00 |
| 75 m: a little slower than the quickest of its class in public (3.45 to 4.8 s), so that a held key does not spin it | 5.26 s | | 4.80 to 5.50 |
| a round of the skid pad (8.4 m from its middle), against the public results of its class | 4.70 s | | 4.35 to 6.30 |

- The 75 m of Formula Student in public results: quickest of the electric class in Germany 2012 3.45 s, Formula Student East 2022 to 2024 4.59, 4.51 and 4.14 s, the fifth there up to about 4.8 s; the quickest known there is 3.00 s. Those clocks start 0.3 m after the car, which is worth 0.2 s; ours starts with the car. The skid pad: a circle of 8.4 m round its middle, from the steady circle above.
- 0 to 100 km/h in 5.8 s: up to 79 km/h the motor gives 473 N m at the axle, two thirds of what the rear tyres hold on a straight; from there on its power is the limit. With a held key 6.2 s: the foot needs 1.3 s to be all the way down. The class does it in 3 to 4 s: this is the price for a car that somebody on keys does not spin.
- The top speed: no car has gone faster than 109 km/h in 24 whole races, and a test lets no car ever pass 110: flat out, behind another car, down a slope of one in ten, pushed from behind.
- Energy is written in joules: what is missing is 1.6 and 1.8 kJ, as with the stronger motor before, of the 166 and 107 kJ this one gives.
- Sums twice as fine change a lap by 0.1 % at most.

### Checked by a second car

`node tools/play-tests/drive-reference.mjs` (a test holds every line). The second car was written by another hand from the textbook's equations only: the road as a curved surface with its own axes, no small angles, all sums twenty times finer and by another method (Runge-Kutta). It shares nothing with the first but the figures of the table above. Both get the same hands and feet:

| after the manoeuvre | the game's car | the second car |
| --- | --- | --- |
| step of the wheel at 72 km/h: gone, aside, turning | 42.72 m, 12.67 m, 19.6 deg/s | 42.73, 12.62, 19.6 |
| slalom, hard, near the limit | 66.30, 9.96 m | 66.27, 9.96 |
| lane change at 100 km/h: aside | 1.75 m | 1.75 |
| brake in a corner | 33.44, 31.60 m | 33.50, 31.52 |
| foot off in a corner | 22.62, 40.18 m | 22.72, 40.10 |
| half throttle in a corner | 16.26, 32.94 m | 16.36, 32.87 |
| full throttle in a corner: turning after 3 s | 11.44, 37.71 m, 42 deg/s | 11.55, 37.64, 42 |
| from a standstill, 4 s | 48.13 m, 81.1 km/h | 48.08, 81.1 |
| hard on the brake from 100 km/h, 1.5 s; the same with standing wheels | 28.08; 27.18 m | 28.10; 27.21 |
| over the crest: gone, speed | 83.51 m, 91.1 km/h | 83.41, 90.7 |
| over a jump | 88.28 m, 95.2 km/h | 88.15, 94.7 |
| into a bank of 7 degrees and out again: aside | 10.02 m | 9.78 |
| across a bank of 14 degrees: aside | 1.96 m | 1.54 |
| two wheels on the kerb, foot down; two on grass | 43.69; 23.12 m | 43.69; 23.13 |

- **A whole lap** with recorded hands and feet, one second at a time from the same place: with 60 % of the grip they come apart by 0.10 m in the mean square and 0.4 m at most, with 90 % by 0.13 m and 0.5 m at most. Speeds: 0.02 and 0.05 m/s.
- **Knocks and barriers** at 20, 40 and 60 degrees, and nose or tail at a rear corner, are the same as a sum in closed form to the ninth digit.
- **The steady circle** by hand is a sum of four tyres with their loads: within 8 % up to 72 km/h and within 10 % at 108 (the sum lets both axles give all they hold at once; this car's front one is at its end first), loads within 27 N.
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

| | corner share | lap alone | home after, in 24 races | what one sees |
| --- | --- | --- | --- | --- |
| `ACE` "Clean and quick" | 0.54 | 67 s | 198 to 217 s | clean; at times an open inside |
| `LATE` "Brakes last of all" | 0.48 | 70 | 205 to 231 | one corner in five too fast: smoke, wide over the kerb, every other race far over the grass, the inside stands open |
| `WALL` "Guards the inside" | 0.42 | 74 | 219 to 236 | moves over once before a corner when somebody is behind, then not again for half a lap |
| `SLIDE` "All show, wide exits" | 0.36 | 78 | 225 to 251 | throttle early, wide on to the kerb, the door open |
| `ROOKIE` "Careful, lifts early" | 0.30 | 84 | 246 to 262 | late off the line, often wide in the first lap, first to be caught |

Their pace was set anew with the calm car (up to 2026-12-31: 0.63 to 0.34), so that an average player on keys is 3rd or 4th.

**Nobody waits.** No rival knows which car is the visitor's: how fast one drives hangs on what it is like, on the day and on the traffic round it, and on nothing else (tested: whether the visitor stands on the grid or creeps along, the others do the same to the last figure). Everybody has better and worse days and laps (`form`: 0.09 and 0.03 of the share, thrown from the seed), so ACE can be beaten on one day and not on the next.
**They make mistakes**, thrown for every corner from the seed (`errs`, and `ways`: which kind): too late on the brake, wide, and it has to wait for its line; the inside open; late back on the throttle; and once a race at most far off the road (`off`: `sweeper`, `hairpin` or `last`). Counted in 24 races, off the road (its middle 0.75 m beyond the edge) for more than 0.8 s: ACE once, LATE 13 times, WALL 5, SLIDE 8, ROOKIE 4. All of it goes through steering, throttle and brake like the rest.
They give room side by side (2.15 m from middle to middle, also to one that drifts over) and look in the mirror when somebody comes up fast. The places on the grid are drawn by lot; the visitor's is the last.

The driver behind them looks ahead with hands and foot, feels a wheel that spins or stands and a tail that comes round, and catches it. Who stands with his nose at the barrier backs out for two seconds or until his tail meets something, then turns and drives on (tested from 90 positions: driving again within 14 s; a rival that hangs at the barrier with a driven wheel off the ground, where an open differential leaves him no way on, is put back on the road after 6 s, by the rule that puts the visitor back after 3). `paceOf` tells him how fast each place can be taken with a share of the grip: the corner and the banking of the line, the load that a crest takes or a dip gives there, and the time a car needs to lean from one side to the other.

## How simulated visitors do

RACE, 24 seeds each (`node tools/play-tests/drive-people.mjs race 24`). `places`: how often 1st, 2nd ... 6th. `lap`: laps 2 and 3. `own`: how often the visitor and a rival change places for good, `others`: how often two rivals do (the start left out). `lap 1`: races with an overtake in the first lap.

| | places 1 / 2 / 3 / 4 / 5 / 6 | lap, s | best, s | own | others | lap 1 | overtakes | grass, s | touches | barrier | points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| nothing: does not touch it | does not finish | - | - | 0.0 | 3.3 | 0 | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| full throttle, never steers | does not finish | - | 149.25 | 3.0 | 4.8 | 23 | 1.6 | 221.0 | 1.0 | 184.7 | 237 |
| both keys down, never learns (`clumsy`) | - / - / - / - / - / 24 | 99.17 | 93.50 | 3.1 | 5.0 | 20 | 1.4 | 5.7 | 1.5 | 3.3 | 1658 |
| first time, arrow keys (`keysFirst`) | - / - / 10 / 11 / 3 / - | 74.23 | 71.05 | 7.1 | 5.9 | 24 | 3.9 | 5.1 | 3.0 | 6.8 | 5030 |
| first time, phone (`phoneFirst`) | - / 1 / 15 / 7 / 1 / - | 73.28 | 70.58 | 5.8 | 5.5 | 24 | 3.9 | 2.3 | 2.3 | 1.0 | 5093 |
| careful, keys (`careful`) | - / - / 10 / 11 / 3 / - | 74.64 | 72.30 | 5.0 | 5.0 | 24 | 3.0 | 0.3 | 0.9 | 0.1 | 4983 |
| middling, keys (`average`) | - / 19 / 5 / - / - / - | 67.66 | 66.30 | 5.4 | 5.5 | 24 | 4.3 | 0.2 | 2.0 | 0.1 | 8514 |
| middling, phone (`phone`) | 7 / 15 / 2 / - / - / - | 66.23 | 64.63 | 6.0 | 5.1 | 24 | 4.9 | 0.5 | 2.9 | 0.3 | 10277 |
| good, keys (`good`) | 13 / 10 / 1 / - / - / - | 65.01 | 63.10 | 6.2 | 5.3 | 24 | 5.0 | 1.1 | 2.8 | 0.1 | 12761 |
| very good, keys (`master`) | 22 / 2 / - / - / - / - | 62.18 | 60.47 | 6.0 | 4.8 | 24 | 5.1 | 0.1 | 2.0 | 0.1 | 14445 |
| good, gamepad (`pad`) | 24 / - / - / - / - / - | 57.30 | 57.08 | 5.5 | 5.0 | 24 | 5.1 | 0.2 | 1.2 | 0.1 | 17486 |
| very good, gamepad (`best`) | 24 / - / - / - / - / - | 56.12 | 56.04 | 5.3 | 5.6 | 24 | 5.0 | 0.1 | 1.2 | 0.0 | 20235 |

These learn, dose their pedals and look well ahead. **Strangers with four arrow keys** (`drive-keys.mjs`), who press or do not press, see everything 0.22 s late, guess every corner's speed wrong and are early or late at it by chance, 16 seeds each:

| | home | places | turned round | grass, s | time, s | best lap, s |
| --- | --- | --- | --- | --- | --- | --- |
| never lifts, never brakes, first time (`heldFirst`) | 0/16 | - | 31.9 (21 at the barrier, 8 on the grass, 1 on the road) | 128.0 | closed | 114.2 |
| never lifts, never brakes (`held`) | 4/16 | 6th 4 | 28.9 (18 at the barrier, 7 on the grass, 1 on the road) | 112.9 | closed | 85.7 |
| beginner (`first`) | 16/16 | 6th 16 | 0.1 | 36.7 | 274.8 | 84.4 |
| average, foot down again at once (`some`) | 16/16 | 3rd 7, 4th 8, 5th 1 | 0.1 | 5.6 | 227.8 | 69.4 |
| average, waits in the corner (`waits`) | 16/16 | 4th 2, 5th 8, 6th 6 | 0.1 | 3.4 | 253.7 | 76.9 |
| good (`good`) | 16/16 | 1st 4, 2nd 10, 3rd 2 | 0.0 | 0.9 | 206.8 | 65.3 |

The same strangers in the real page with real key events (`drive-keys.cjs`): `some` 4th three times and 3rd once, never turned round, 5.8 s of grass; `first` 6th twice, turned round once in two races, 40 s; `held` not home twice, turned round 23 and 26 times; `good` against the field as it is 1st twice and 2nd three times, never turned round, about 2 s. (The five of `good` and the 3rd place ran against the field as it is. The quickest rival was made 1 s a lap quicker while the others ran, so their places are not certain; the car was the same.)

Tried once more on 2026-12-31 by an examiner who had not built it, real page and real key events, three races each. `held`: home once (6th), turned round 22, 24 and 23 times, 53 of these 69 at the barrier, 5 after another car, 10 on the grass and one on the road, 104 s of grass a race. `first`: 6th three times, never turned round, 36 s. `some`: 5th, 3rd and 4th, never turned round, 4 s. An older player of another examination, who knows how quickly a corner can be taken: who waits in the corner is 3rd, 2nd and 3rd, never turned round, 5 s of grass; with the foot down again at once 3rd, 1st and 1st, turned round 2, 1 and 1 times, 24, 12 and 8 s.

**Who holds the up arrow all the way and brakes only for the corners** is turned round about once in three laps: 0.6 times in the mean of 40 races in the rules, 2.1 when his keys arrive 17 ms later, and 0, 1, 2, 1 and 0 times in five races in the real page, where it was 34 to 38. He comes home, usually among the first three, with 5 to 15 s of grass.
**Who never lifts and never brakes mostly does not come home**, and no set-up will change that: he reaches the hairpin at 100 km/h where 40 is the most, and ends at the barrier 18 times in three laps. The car under him does what it should, the front runs wide; what turns him round is the barrier and the grass. A barrier that rubs less (0.20 and 0.05 in place of 0.50, 20 races each) did not help either: home 2 and 6 times of 20, with 0.50 7 times, turned round 28 to 29 times each.
**A beginner comes home last (38 of 40; two were too slow for the 110 s after the winner), an average driver who only presses and lets go is 3rd or 4th, a good one on keys wins about half** (4 of 16 as a stranger, 13 of 24 as one who doses). Who doses gets further than before: a middling driver is 2nd, on a phone he wins every third race, a good one on a gamepad wins always. For them the field is slow now: the price for an average player who is not last. Nobody wins by holding one key, and who does nothing is sent home after 20 s.

TIME ATTACK, 12 seeds, mean lap and best:

| | home | lap, s | best, s | grass, s |
| --- | --- | --- | --- | --- |
| nothing: does not touch it | 0/12 | - | - | 21.9 |
| full throttle, never steers | 12/12, no further lap | - | 181.37 | 234.3 |
| both keys down, never learns (`clumsy`) | 12/12 | 98.78 | 92.21 | 6.4 |
| first time, arrow keys (`keysFirst`) | 12/12 | 74.19 | 71.77 | 4.3 |
| first time, phone (`phoneFirst`) | 12/12 | 73.05 | 71.71 | 1.1 |
| careful, keys (`careful`) | 12/12 | 73.56 | 72.80 | 0.1 |
| middling, keys (`average`) | 12/12 | 66.61 | 66.06 | 0.0 |
| middling, phone (`phone`) | 12/12 | 65.06 | 64.59 | 0.0 |
| good, keys (`good`) | 12/12 | 63.78 | 62.86 | 0.1 |
| very good, keys (`master`) | 12/12 | 61.11 | 60.55 | 0.0 |
| good, gamepad (`pad`) | 12/12 | 57.27 | 57.15 | 0.0 |
| very good, gamepad (`best`) | 12/12 | 56.12 | 56.06 | 0.0 |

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

`steer` goes to the rules only while something steers that has a middle (a thumb, the mouse, a stick). With keys, and with the hands off, there is none, and the wheel comes back by itself (`home` in `FEEL`). A `steer: 0` beside the keys threw the wheel straight each time a key was let go: the good driver came fifth along the barrier instead of second. A test drives his race through the real hands.

Phone: on the pad `Steer` the thumb's place is the steering (its middle is straight on, 77 px from it is full lock at 390 px). Anywhere else on the left half it steers from where it comes down; the zero follows it past full lock, so the way back begins at once. The right thumb may slide from throttle to brake without lifting. The higher the thumb on a pedal, the further it goes; the foot builds up as with keys. Both pedals, `BRAKE` and `GO`, are always there; nothing drives by itself.
`Steering` in the pause list: Soft, Normal, Quick, the same choice as in CONE RUSH, kept for the next visit. Pressed again it goes round the three.
Every target at least 48 px, no text under 15 px, safe areas added to every distance. There is no other switch, on the start screen or in the pause. Tilt steering is not made.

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
- It turns a fifth of the corner to come in beforehand (`early`). Its height counts above the road under the eye, taken up in 0.12 s: over the crest it does not dive and in the drop the ground does not swallow it. `within` keeps it on the road's side of the barrier. It leans with a fifth of the road's lean, moves aside by 0.06 m at most and follows a corner 17 ms late: a calm horizon, so that what moves is the car.
- Kerbs, grass and gravel shake it, a hit throws it, nothing else.
- `seat` with hand wheel and gloves; `round` on the start screen and the result, never through the barrier: where that stands too near it goes further to the front; `grid` during the lamps; `beside` for the race one watches, from posts all round the circuit.
- Reduced motion: no shake, no change of field, no soft edges, no lean, no fly-round.

## The first ten seconds

The frame's 3, 2, 1. The controls answer already, only the car waits; whoever has the foot down at green gets `Good start`. The visitor stands last, five cars in front of him show the way. After about 3 s he is at 55 km/h beside ROOKIE, who sleeps at the start: `Overtake`, or a try at it. Then the sweeper, wide and banked, slow to punish. Then the esses, uphill, with SLIDE and WALL in them.
The driving line (`guide`) is on for the first race and off after it unless one asks for it. "Hold the up arrow to go" beside the count (a phone: "Hold GO"); who still stands 1.6 s after Go reads it large.

## If it feels wrong

| too | change |
| --- | --- |
| nervous, lazy, slow to come straight, swings past | `FEEL` in `race-hand.js`, for both races: `out`, `home`, `ease` (race-hand.md); here alone the last number of `keyed(...)` in `handsAndFeet` |
| hard to catch, or thrown over to the other side | `HANDS.into`, and `over` in `FEEL` |
| loose on the throttle | `torque` in `MOTOR` down by 10, or the bars' balance: `barFront` up or `barRear` down by 1,000; for keys alone `HANDS.keyGas` |
| dull, only ever wide | `downFront` up by 0.01, `tyreRear` down by 0.01, or `torque` up by 10; then look at the strangers (`drive-keys.mjs`) before anything else |
| easy or hard rivals | `corner` and `brake` in `RIVALS`; all of them by 0.02 is about half a place |
| strict or kind about contact | `TOUCH` in `drive-touch.js` |
| slow or quick to 100 km/h | `torque` in `MOTOR` below 79 km/h, `BATTERY` above; never the ratio, it sets the 110 |

Then run `node tools/play-tests/drive-search.mjs`, `drive-keys.mjs`, `drive-people.mjs` and the tests, and put the new tables here.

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
- *The road.* Slopes and leans are small angles in the car's own sums: next to nothing on the slopes, 4 to 9 % aside when a car crosses the bowl's 14 degrees, up to 0.9 m after a second where the bowl ends.
- *The tyre.* One curve for all directions; no warmth, no wear, no pressure; the track is dry and the same everywhere. Slower than 1.5 m/s a tyre that begins to roll holds three quarters of its most, and stretched along and across at once it is not exactly a spring (a few joules).
- *The air.* The wings press at one fixed place whatever the car does; no more or less when it comes nearer to the road, nods or slides; drag is the same in every direction and turns nothing. The wake of a car ahead is a wedge, not a flow.
- *The drive.* The battery gives the same from the first second to the last, nothing warms up, the ratio loses its share of the power but none of the torque. The brakes do not fade, and braking gives nothing back to the battery.
- *Ground and edges.* The kerb is flat: it shakes, it has no step. The floor is four corners that scrape; nobody rolls over.
- *Who meets whom.* Cars touch, see and tow each other by where they are, also when one is a lap behind (`lead` in drive-track.js); before that a lapped car was driven through. The tables above are a little older than this; the places hold (8 seeds each).
- *Knocks.* Cars and barriers are flat shapes that push at one point, seen from above; wheels are not hit, nothing bends or breaks. Two cars in each other are moved apart by up to 12 cm in a step.
- *Play, not physics.* Being put back on the road; two seconds untouchable; cars that have finished cannot be touched; a key's way into a foot. The rivals turn the wheel as quickly as a hand can and have no time of reaction.

## Open

- **No person has driven it**: keys, a real phone, a gamepad and the mouse have all only been tried by simulated people.
- A beginner on keys (`first`) spends 35 s of a race on the grass and brushes the barrier 57 times, and who never lifts mostly does not come home: that is the first thing to watch when somebody drives it.
- 0 to 100 km/h takes 5.8 s and took 3.6 s. If that feels dull, more torque costs grass and spins ("Why it can be driven with keys").
- A good driver on a gamepad has no rival any more.
- The order of the rivals among themselves hardly changes (ACE is the first of them in 23 of 24 races). Their good and bad days move the times, not often the places.
- A car that slides sideways over a kerb feels only the kerb's shake, not its step: the kerb is flat in the rules.
- Tyres neither warm up nor wear; the track is dry and has the same grip everywhere.
