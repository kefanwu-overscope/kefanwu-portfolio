# Cone Rush (`steering`)

Two games in one machine. **The race**: three laps through cones without a stop; the visitor only steers, push and brakes work by themselves, and the free play of the steering wheel changes
during the race between the three settings the site publishes, about 1°, 5° and 10°. **By hand**: the project's steering system large, to turn slowly and feel each of the three.

**Where it stands (2026-12-29).** Rules, scene, screens and tests are of the new game. The owner has seen the film `speed-conerush-before-after.mp4` (commit 75372421) and accepted its speed, the three laps, the narrow
course and the free play that changes: **speed, course and rules stay as they are**. On 2026-12-30 he played it and found the steering so bad that it could hardly be played: the hand on the wheel, the car's answer to it and the camera are new since then (race-hand.md). He has not driven the new one.

| file | what |
|---|---|
| `play/20270204/steering-course.js` | the course as data (`ROAD`, `GATES`, `LAPS`, `DRAWN`) and the geometry made from it: `course()` |
| `play/20270204/steering-core.js` | the rules, full core contract; the car; the driver of the pedals; when the free play changes; the simulated players |
| `play/20270204/race-hand.js` | the hand on the wheel, shared with FULL THROTTLE: keys, mouse, thumb, three settings (race-hand.md) |
| `play/20270204/steering-look.js` | what the picture is told (`viewOf`, `carOf`, `toPicture`); the narrow road for the landscape (`groundCourse`), what stands beside it (`beside`), the cones (`raceCourse`, `rows`) |
| `play/20270204/steering-gates.js` | which gate is next: paint on the tarmac and flags at its ends |
| `play/20270204/steering-side.js` | close beside the road: light frames across it, people behind the barrier, posts at an even step |
| `play/20270204/steering-eye.js` | the camera: low and close behind, the lens of `race-rush.js`, turned towards the next gate; its blows |
| `play/20270204/steering-rig.js` | the steering system: five parts that move, the round dial with the free play as a coloured window at its true angle |
| `play/20270204/steering-sound.js` | the shared electric drive (`race-motor.js`) with this course's top speed, and this game's own few sounds |
| `play/20270204/steering-words.js` | the words, one colour for each free play, the three angles on the start screen, the flash at a change |
| `play/20270204/steering.js` | the play: both games, controls, what is shown when |
| `assets/play/20270119/steering/rig.*` | a lighter copy of the published steering package, made by `steering-rig-pack.mjs` (37,757 of 194,038 triangles, 295 kB of 1,369 kB; nothing moved by more than about 0.8 mm on the real part) |
| `assets/play/20270119/steering/*.webp` | the two pictures of the start screen, made by `steering-tiles.cjs` |
| `tools/play-tests/steering-core.test.mjs` | the tests without a browser |
| `tools/play-tests/steering-people.mjs` | makes the tables of players below |
| `tools/play-tests/steering-browser.cjs` | the checks in Chrome: both games, every state at six sizes |
| `tools/studio-play-20270119/steering-film.cjs` | a film of the start, the count, a race and its result, with sound |

The ground and its light are the races' landscape (race-scenery.md), the cones, smoke and tyre marks come from `race-world.js` through `borrow()`, the car is `race-car-real.js` with
`race-car-light.js` (race-car-real.md), the feeling of speed is `race-rush.js` (race-rush.md), the drive's sound `race-motor.js` (race-motor.md).

## How fast, and what the dial says

The course is **drawn 1.5 times its true size** (`DRAWN` in steering-course.js, one constant). Over the same seconds the car covers 1.5 times the ground, so the picture runs faster than the dial. The dial, the
result and every word say the speed for the course at its true size: `shown(speed)` = 3.6 x m/s / 1.5. Lap times are the same either way.

| | over the ground as drawn | what the dial shows |
|---|---|---|
| top, lap 1 / 2 / 3 | 138 / 150 / 163 km/h | 92 / 100 / 108 |
| average of a good player, whole race | 116 km/h | 77 |
| hairpin, lap 1 / 2 / 3 | 53 / 58 / 63 km/h | 36 / 39 / 42 |

- **No figure over 110 km/h ever** (`SHOWN_MOST`): the owner's word is that the real car reaches 110 km/h at most. The driver of the pedals has a top speed for each lap; the tests drive with four kinds of player,
  one held key and no hand at all, and roll out after the finish.
- The picture, the lens, the edges, the wind, the wheels and the drive's sound go by `car.speed` (as drawn). Only what is written goes by `shown()`. A length in metres, should one ever be written, is divided by
  `DRAWN` too.
- The very first version did 35 to 54 km/h over the ground.

**Measured in the picture** (`race-rush.md` says how: pixels a frame of 1/60 s, of the ground's own point under a fixed place of the screen; every half second of a whole race by a simulated good player):

| | ground a frame | beside the car, 1440x900 | lower edge | beside, phone | lower edge, phone |
|---|---|---|---|---|---|
| first CONE RUSH | 0.20 m, 0.25 at most | 10.5 px | 24.8 | 8.3 | 11.8 |
| HOT LAP in the film the owner answered with "faster still" (23542db5) | 0.37 m | 22.3 px | 70.8 | 18.7 | 28.1 |
| now | 0.55 m, 0.75 at most | 37.3 px | 130 | 34.9 | 53.3 |

So 2.7 times the ground and 3.6 to 5.3 times the pixels of the first one; against that film 1.45 to 1.49 times the ground and 1.7 to 1.9 times the pixels.
The goal was 1.5 times the first film: reached in every place against the first CONE RUSH; against HOT LAP's in the pixels, and just missed in the ground. (HOT LAP's ground is worked out from the rules of that commit: 0.366 m every half second of its race,
0.377 m at the 13 places of `race-rush.md`; its pixels are that file's, at those places, so the two are not measured at quite the same moments.) The owner has accepted the pace as it is: nothing is turned up for the last hundredths.

## The course

A closed lap of 861 m as drawn (574 m at its true size), 28 gates, 51 cones that count, 8 parts, driven three times. One gate is the start and the finish of every lap. All metres from here on are metres as drawn.

| part | what | km/h as drawn it is planned with, lap 1 / 2 / 3 | on the dial, lap 3 |
|---|---|---|---|
| start | two wide gates on the straight | 138 / 150 / 163 | 108 |
| slalom | five cones 26.5 m apart, alternately left and right of them, and a gate behind | 138 / 147 / 156 at the first cone, then down to 90 / 100 / 111 | 104, 74 |
| sweeper | 205° to the left with a radius of 43 m | 101 / 112 / 125 | 83 |
| offset | a kink to the right, then three gates 33.5 m apart, about 2.5 m to the right, left, right | kink 83 / 92 / 101, gates 120 to 130 / 125 to 145 / 130 to 163 | 67, 87 to 108 |
| chicane | right and left, radius 27 m | 79 / 87 / 96 | 64 |
| run | the last corner before it, then 122 m straight on | 138 / 150 / 163 | 108 |
| hairpin | 131° to the left, radius 16 m | 53 / 58 / 63 | 42 |
| last straight | the way out, and back to the start | 138 / 150 / 163 | 108 |

- **Something every second**: a gate comes every 0.86 s on average (0.55 to 1.5 s), and with cones, close passes, laps and changes of the free play something happens 1.3 times a second; the longest pause in twenty
  races is 2.2 s.
- It closes within 1 mm; two lanes are never nearer than 32 m.
- Room: at a gate with two cones the car has 1.4 to 1.9 m to each side, more where it comes fast (the tests ask for it), and at least half a second after the gate before.
  Beside a slalom cone the easy line leaves 0.85 m, and the other side is open: how wide one goes there is the player's own choice, close is fast.
- The gates behind corners stand where the car is carried to (`aside`), not in the middle of the road; with them in the middle even the best simulated player knocked them over.
- `route` is the easy line, the least bent one that keeps 1.75 m from the cones of a gate. The pedals and the simulated players go by it; the player does not have to.

**The road is narrow** (`groundCourse()`): 11.4 m of tarmac, kerbs in the corners, a strip of grass, and the barrier's face 9.3 m from the middle, one metre behind the place where the car's middle may be (`WIDE` 8.2 m; `WALL`).
It was a sheet of tarmac 60 m wide before, and nothing on it told a speed. Close beside it stand banners, walls of tyres where a car runs out of a corner, slim posts every 7 m, four light frames across the road where
a new part begins, 389 people behind the barrier where there is something to see, tents, flags and the stand.
Beside each gate 131 more cones stand in a row out to the tarmac's edge (`rows()`): one sees at once which way a gate is open, and whoever misses it goes through them and they fly. They count nothing (the missed
gate does), and nobody who goes through a gate can touch them: a test says so.

## The race

**Counting.** Seconds from the start gate, 2 s for every cone, 10 s for a part of the course that was missed or left, once a lap for each part, however many of its gates are missed. Formula Student counts
it so (Rules 2024 v1.1, D 9.1.7: 2 s for a cone, 10 s for off course in autocross and endurance; D 9.1.5: any number of missed gates of a slalom is one off course); Formula SAE takes
2 s and 20 s. **A cone passed within 0.35 m that still stands gives 0.2 s back** (ours, for play: `CLOSE_BY`, `CLOSE_GIVES`): daring is worth it only as long as it goes well more than nine times in ten.
The points the frame wants: `score = (900 - total) * 100`; even the worst race that can be counts more than nothing, and two bad ones still differ. `secondsOf(score)` turns it back into the time that is shown.

**Speed is the car's own business.** For each lap there is a speed for every metre of the easy line (`pace()`): how fast its corners allow, and early enough braked for. Two things hold the car back
beyond that: the next gate needs a sharper turn from where the car is than its tyres give (`LATE`), and tyres that are busy with turning have nothing left for the push. So a clean, wide, early line is
the fast one; a jerky hand and a late one cost time and cones (a test).

**Each lap is faster** (`PACE`): the driver of the pedals plans with 71, 83 and 97 % of the tyres' grip, and with 92, 100 and 108 km/h on the dial at most. His own plan takes 26.9, 24.7 and 22.7 s. In lap 1 one learns
the way; in lap 3 there is hardly any grip left to mend a mistake with.

**The free play changes by itself**, eight times a race. `plan(seed)` makes the list before the start, from the race's seed alone:

- it begins with about 1°, and there are nine stretches, three for each setting, never the same setting twice in a row;
- a stretch lasts 7.2 to 10.6 s at the pace of the pedals, and 7 to 12 s for whoever keeps up with them;
- each setting holds for a third of the way, for every player, because the list goes by the way and not by the clock;
- the places lie behind a gate where the next one is still at least 0.6 s away, and the rule asks again when it comes to it: never in the last half second before a gate;
- of up to thirty lists that fit, the one is taken that also shares out the turning of the wheel best between the three, so that two races are as hard as each other.

In the car the gap opens or closes at 45° a second, so in 0.2 s at most. When it grows the car goes loose for a second (`LOOSE`: the push of the road is larger at first and dies out), and one catches it.

**What free play does** is `lash(far, near, play)`: the rack stands still until the hand has crossed the gap. Inside the gap the tyres pull the rack towards straight ahead (trail) and the road pushes it to and
fro (`RATTLE`, the same for every setting; only the gap is wider). A `knock` is told when the hand has crossed the whole gap and the rack begins to follow: from then on the car answers.

**What each setting cost** is counted (`state.cost`, `result.cost`): the seconds that cones and missed parts took while it held. The result shows all three.

**Off the course** (8.2 m from its middle, or facing backwards, for a quarter of a second) or at once when a corner of its outline comes to the barrier's face or to a leg of a light frame (`touches()`; one hears a dull blow), the car is put back 30 m before the gate it was heading for, at 56 km/h (37 on the dial), and the part costs its 10 s. The second time at the
same gate it goes on behind it. So nobody gets stuck, and at 300 s a race ends in any case.

**Cones** that fell stand again when the car is far past them and they are behind it, so each lap has all of its cones and counts its own.

After the finish the car steers itself along the easy line and stops; nothing counts any more.

## The car, and where its numbers come from

One axle in front, one behind (`roll()`, the textbook's single-track car). It is `moveCar()` of `race-core.js` with its own grip, wings and pedals; outline, wheelbase, weight and tyre curve are `CAR` of
`race-core.js`. **Nothing here is measured, simulated or known of the project's car, and no word on the screen may name any of it as such.** `UNEVEN`, `RATTLE`, `LOOSE`, `QUICK`, `PACE` and all of the course are ours for play.
The car is electric: one fixed ratio, push from standstill without a break; nothing says or shows that it recovers energy when it brakes.

The rules think in metres as drawn. Divided by `DRAWN` (powers of it where time or metres stand twice) they are these at the course's true size, and those must be what such a car can do:

| what | in the rules | at true size | from |
|---|---|---|---|
| free play | about 1°, 5°, 10° | the same | published on the site |
| highest speed | 45.2 m/s | 108 km/h | the owner's word: 110 km/h at most |
| most side force over load, front and rear | 2.10 and 2.45 | 1.40 and 1.63 | typical for slicks of this class (1.4 to 1.7) |
| wings, share of the weight at 72 km/h | | 0.36 | typical: cars of the class with wings press with about so much |
| push | 13.9 m/s² at most, 405 m²/s³ over the speed, less the air | 9.3 m/s², 180 m²/s³ | typical for the class |
| brakes | 20 m/s² | 13.3 m/s² | typical for slicks and wings |
| friction circle, trail, lash | | | textbook |

What comes out at true size: the corners press with 1.1 g half of the time, 1.8 g one moment in ten and 2.1 g one in a hundred.

## How hard it is

100 races each, the free play changing as in the game (`steering-people.mjs`). The simulated players see the car and the gates late (0.17 s the best, 0.34 s the newcomer), misjudge the way, have a hand
that wanders, and lose exactness with it. **They are bots; nobody has yet told us how it feels.**

| hand | player | at the end | driven, s | cones | parts missed | **total, s** | 10 % / middle / 90 % of the races | clean races | laps, s | cones by lap | average, top as drawn, km/h |
|---|---|---|---|---|---|---|---|---|---|---|---|
| mouse | newcomer | 100 of 100 | 85.5 | 17.3 | 2.72 | **145.0** | 125.4 / 144.1 / 166.6 | 0 % | 29.7 28.1 27.7 | 4.6 6.6 6.1 | 109, 162 |
| mouse | middling | 100 of 100 | 81.4 | 5.6 | 0.18 | **92.7** | 85.9 / 91.3 / 102.0 | 0 % | 28.8 26.8 25.9 | 1.8 1.2 2.6 | 114, 162 |
| mouse | good | 100 of 100 | 79.8 | 2.3 | 0.03 | **83.4** | 80.6 / 82.4 / 87.0 | 2 % | 28.4 26.2 25.2 | 1.3 0.5 0.5 | 117, 162 |
| mouse | best | 100 of 100 | 78.7 | 0.7 | 0.00 | **78.9** | 77.0 / 78.5 / 81.2 | 48 % | 28.1 25.9 24.7 | 0.4 0.3 0.1 | 118, 162 |
| arrow keys | newcomer | 100 of 100 | 85.5 | 18.5 | 4.84 | **168.0** | 141.8 / 168.5 / 194.7 | 0 % | 29.7 28.0 27.8 | 4.2 6.5 7.8 | 109, 161 |
| arrow keys | middling | 100 of 100 | 81.1 | 8.2 | 1.55 | **111.3** | 92.6 / 109.3 / 129.4 | 0 % | 28.7 26.7 25.7 | 2.0 2.5 3.7 | 115, 162 |
| arrow keys | good | 100 of 100 | 79.2 | 2.9 | 0.07 | **84.5** | 80.0 / 84.0 / 90.4 | 3 % | 28.3 26.1 24.8 | 1.0 0.7 1.1 | 117, 162 |
| arrow keys | best | 100 of 100 | 78.3 | 0.9 | 0.00 | **79.0** | 76.7 / 78.9 / 81.5 | 40 % | 28.0 25.8 24.5 | 0.3 0.3 0.3 | 119, 162 |
| thumb | newcomer | 100 of 100 | 87.5 | 22.6 | 5.28 | **183.3** | 154.5 / 180.8 / 213.7 | 0 % | 30.2 28.9 28.4 | 6.8 9.3 6.6 | 106, 162 |
| thumb | middling | 100 of 100 | 83.2 | 11.2 | 0.70 | **110.2** | 97.5 / 109.5 / 124.1 | 0 % | 29.3 27.4 26.5 | 2.9 3.5 4.9 | 112, 162 |
| thumb | good | 100 of 100 | 81.0 | 4.7 | 0.12 | **89.5** | 82.4 / 88.7 / 97.8 | 0 % | 28.7 26.6 25.7 | 1.9 1.0 1.8 | 115, 162 |
| thumb | best | 100 of 100 | 79.2 | 2.5 | 0.00 | **82.7** | 79.8 / 82.3 / 85.8 | 2 % | 28.2 26.1 25.0 | 1.5 0.6 0.4 | 117, 162 |

**The three settings**, one of them held for the whole race (arrow keys, total in seconds, cones in brackets):

| player | about 1° | 5° | 10° |
|---|---|---|---|
| newcomer | 159.5 (17.4) | 166.3 (18.3) | 185.3 (20.3) |
| middling | 99.1 (6.1) | 106.9 (7.8) | 126.9 (11.1) |
| good | 81.2 (1.5) | 83.1 (2.4) | 89.2 (4.4) |
| best | 77.7 (0.2) | 78.5 (0.7) | 80.6 (1.9) |

What wins is noticing the change and steering earlier and with fewer, calmer corrections, which is what the game wants to teach. (Until 2026-12-30 a player had to turn the wheel farther by himself to make up for the gap; now the hand crosses it with a click, `CROSSES`, and the gap costs calm and exactness instead.)

## What one sees

**The start screen** says it in one sentence ("Steer between the flags. Free play (wheel turns, car waits) keeps changing.") and shows the three angles at their true size in their colours, with the published words: about 1°, now;
5°, Mk.7 when new; 10°, Mk.7 after approximately 40 km. The tile of the race shows the same three on the project's own hand wheel, one in the other, each at its true angle.

**One colour for each free play** (`PLAYS`): blue about 1°, yellow 5°, red 10°. It is the colour of the large word, of the flash, of the dial's gap, of the value over the dial and of the window in the round dial.

**A change of the free play**, all at the same instant: the word in its colour (`Free play 10°`) above the road, never over the next gate; the edges of the picture light up once; two heavy blows of steel and a rattle when it opens, one tight
high blow when it closes; the gap in the dial's ring opens or closes; the car goes loose and the picture jolts.

**The dial's ring exaggerates**: it shows the gap twenty times as wide as it is beside the wheel's whole way (`GAP`), so that it can be read at a glance, and the pointer leaves it exactly when the wheel does (`onRing`). The true angle is the
coloured window in the round dial below it, and the needle of the hand wheel moves in that window.

**The next gate** (`steering-gates.js`) is orange: a bar across the way through, three arrows on the tarmac before it, and a flag 2.15 m high at each end; the two after it wait in white. A test follows a whole race at two sizes: the next gate
is always in the picture, and each one for at least half a second as the next. A gate that was met sinks away, a missed one turns red. A flag the car touches falls over.

**Laps**: LAP 2/3 under the clock, the last lap's time and its difference to the best one at the line, then "Faster" or "Last lap". In the last lap the voice of the drive and the wind are louder.
Under it what has been added: cones, missed, and what close passes gave back.

**The result**: the whole time, each lap with what fell in it (these three make up the whole; nothing is added to them), the seconds lost at 1°, 5° and 10°, and one sentence about what to do better. A first time is called a first time, then the best counts.

**The camera** (`steering-eye.js`) stands low and close behind the car (1.58 m high on a computer, 2.45 m on an upright phone) and opens its lens with speed, from 52° to 71°; it goes round the car as far as it must to keep the next gate in the picture. It turns with the car almost at once (17 ms behind) and a little into the corner, the horizon stays level, and it moves aside by 0.06 m at most. A cone, a change and a missed gate jolt it.
At the end it walks round the car to its sunny side.

**The dial** is a second scene, drawn into the corner of the same canvas first and copied out into the interface's round window (`dial`, `hud.parts.port`); then the race is drawn over it. It is first seen after the start button, so `warm()` draws
it once before, into one pixel.

**By hand** the same steering system stands large on the tarmac before the start line, in the same light (`HAND`), with the same three settings; Space goes round them.

**Reduced motion**: the start screen stands still, the lens does not open, no blur at the edges, no blow and no shake; at a change the edges take the colour quietly for a second instead of flashing. The words and the sounds are the same.

**First words.** "You only steer" beside the count, "Aim for orange" at Go, and "You only steer" once more for who presses up, down, W, S or Space.

## Controls

- Drag the drawn wheel. At its rim it follows the hand round its middle, and a pull straight out to the side steers too. Held at its middle or at its bottom it goes by
  left and right only: a pull to the right at the bottom of a real wheel would turn it left, which nobody means. The first touch decides (`grab.on`, `grab.round`).
- Drag anywhere else on the road: sideways; all of it after 13 % of the window's width with a mouse, 58 px with a finger. Zero is where it came down.
- Arrow keys or A and D: a tap is a small correction, a held key goes to what the tyres can hold at this speed. Let go, and it comes back.
- `Steering` in the pause list: Soft, Normal, Quick; the same choice as in FULL THROTTLE.
- What all of these do between the hand and the wheels: race-hand.md.
- On a phone the pad under the dial, or a thumb anywhere on the picture.

## Sounds

`driving` is the shared voice of the electric drive with this course's top speed; the ground under the wheels (kerb, grass) comes from `ground()` in steering-look.js. Own: `gap` (the hand has crossed the free play), `opens`, `closes`, `gate` (a row of clean ones
climbs), `close`, `line`.

## Easy to change

`PACE` (how hard each lap is), `HOLDS` (how long a setting lasts), `CONE_COSTS`, `MISS_COSTS`, `CLOSE_GIVES`, `CLOSE_BY`, `QUICK` (more: a livelier steering, and the free play hurts more), `RATTLE`, `LOOSE`, `UNEVEN` (what more free play costs), `CROSSES` (how quickly the hand is through the gap), `STIFFS`; the hand itself in `FEEL` (race-hand.js); `ROAD` and
`GATES` (the tests say whether the lap still closes and the car still fits); `DRAWN` (at the top of today, 45.2 m/s, 1.48 is the least that keeps the dial at 110 km/h); `HALF`, `KERB`, `ROOM`, `STEP` in steering-look.js (the road and its rows of cones; the
triangles go with them). After any change of the rules run `steering-people.mjs` and the tests: they hold the players apart.

If the published steering package changes: run `steering-rig-pack.mjs` again and put the new address into `RIG` (steering-rig.js).

## Not from the project: ours for play

- The course, its sizes, its drawing scale and all lights. Its kind (slalom, offset gates, hairpin) and the counting follow the real event's public rules, read in web copies.
- All of the car's behaviour: speed, grip, the plan of a corner, how it goes loose when the free play grows. Nothing here is measured or simulated by the project, and no word on the screen says so. Only the end of the dial, 110 km/h, is
  the owner's word about the real car.
- The dial, the needles, the wedges on the start screen (drawn at the published angles) and their colours. The 5° and "about 1°" are the published ones; the whole gap is taken as that number, and no word says total, per side or plus-minus.
- "Lost at 10°" is time lost in this game. The project has not measured what free play costs on a course.
- The steering system stands alone in the picture. It is not placed as in the car, and the road wheels turn more than it alone would turn them (`QUICK`).
- The sounds, the people, the frames, the posts.

## Checks

    node --import ./tools/studio-play-20270119/three-in-node.mjs --test tools/play-tests/*.test.mjs
    node tools/play-tests/steering-browser.cjs <folder for pictures>

## Measured (2026-12-29, one computer with an RTX 5080, 85 to 100 % busy with other work all the time)

A bot's race in headless Chrome, the first 1.5 s left out; the slowdown is the processor's only, the graphics card is not slowed.

| picture | between two pictures: middle, 95 %, 99 %, longest | over 34 ms |
|---|---|---|
| 1440x900 | 6.1, 6.2, 6.2, 30.4 ms | 0 of 6,320 |
| 390x844 at 2 | 6.1, 6.2, 6.2, 60.7 ms | 1 of 6,332 |
| 1440x900, processor 4 times slower | 18.3, 42.4, 66.7, 145.5 ms | 167 of 1,669 |
| 390x844 at 3, processor 4 times slower | 18.2, 30.3, 42.4, 103.1 ms | 61 of 2,006 |

- With the processor 4 times slower and the same other work at the same time, one after the other at 1440x900: the first CONE RUSH 18.2 and 12.2 ms in the middle, this one 24.3 and 18.3, HOT LAP 24.3. So this one costs as much as HOT LAP and about
  6 ms more than the first one on such a processor.
- Triangles, shadows, dial and edges counted, in every single frame of whole races (six at 1280x720, three at 1440x900, two at 1920x1080; good drivers and bad ones): at most **249,534** at 16:9 and 247,504 at 1440x900. In every sixth frame:
  242,405 at 1024x768, 194,086 on an upright phone, 204,515 on one lying down. The limit is 250,000, so **466 are left**: whoever adds plants, surfaces or light here has to take something away first. The car with its spokes and discs is about a third of it.
- On a very wide screen (2560x1080) up to 256,780 for less than a second in the third lap (27 to 47 frames of 5,000): over the limit there, not repaired.
- After leaving, also in the middle of loading, no geometry, texture or program is left (`steering-browser.cjs`).

No real phone has been used.
