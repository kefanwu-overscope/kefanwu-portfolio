# The brake project's play

One standing lap of the published Michigan 2024 endurance course. Throttle and steering are automatic; the visitor has one pedal. Hold it to brake. Every
braking heats the disc, the air on the straights cools it, and the disc has to stay between 350 and 450°C. The name, the sign and the line are in `shell.js`
and nowhere else.

**How fast.** The course is drawn 1.5 times its true size (`LARGER` in race-course.js) and the car crosses the drawn ground as many times faster: up to 164 km/h, 126 on the whole lap. The dial
and every word go by true size, `dial(speed)` in brake-core.js: 109 km/h at most, 84 on the whole lap, 40 round the hairpin. **It never shows more than 110**, a rule for the games and not a
result of the project. The lap takes 51 to 53 s either way. Why, and what else makes it look and sound fast: race-rush.md.

It is an **arcade model**. Nothing on the screen is a measurement, a result or a limit of the real disc. The only temperatures a visitor can read are the
published target band.

## Files

| file | what |
|---|---|
| `play/20270203/brake-core.js` | the rules: pedal, disc, car, corners, cones, points, events, result, the bot. The model and its sources: `race.md` |
| `play/20270203/brake-course.js` | the road's furniture, worked out from the rules' own road: kerbs, cones, braking boards, chevrons, yellow zones, how far it is to the barrier on either side, gravel, tyres. No THREE: the rules use it for the cones |
| `play/20270203/brake-road.js` | the game's own paint on the races' road (yellow bars, white edges, start line); boards and chevrons that can be knocked over |
| `play/20270203/brake-eye.js` | the cameras: behind the car (looks into the corner; its place and lens from `createLens` in race-rush.js), close by (start, result), beside the road (replay) |
| `play/20270203/brake-sound.js` | tells the voice the three races share (`race-motor.js`: electric drive, tyres, wind, pads, kerb, ground) what this lap does; what the wheels stand on (`ground`); one word of its own: a disc that sizzles |
| `play/20270203/brakeSim.js` | puts them together for the frame; hands points, clock, corners, speed, heat, pedal and map to the races' interface (`hud.parts`) |

Shared with the other two races: the landscape (`race-scenery*.js`, built in steps by `buildWorld()` of race-scenery-steps.js), `race-car-real.js`, `race-car-light.js`,
`race-insets.js` (the disc), `race-rush.js` (the feeling of speed), `drive-warm.js`. Of `race-world.js` only cones, smoke and tyre marks are used (`borrow`).

## The picture

The interface is the races' own (interface.md): points, corner and clock at the upper left with a tick for each of the twelve corners, words under them, the map with
the places to brake at the lower left (on a phone at the upper right), the dial at the lower right. In the dial's glass stands the brake disc itself, drawn by
three.js and copied into its canvas; round it the heat, with a bracket round 350 to 450°C and one word (Cold, Just right, Getting hot, Too hot). On a phone the
pedal lies under the thumb: its middle is as much as a held key, further up is more, further down less, but never under 0.6: who presses on the word at its foot had 0.27, and none of sixteen simulated newcomers came round the fourth corner with it (14 of 16 at 0.6). The game takes nothing else from the frame.
The first word names the control, "Hold Space: warm the disc" (a phone: "Hold Brake"), comes with the count and once more after 1.6 s for who has not pressed; on a phone lower than 720 px it waits
until the count has left its place. Who has not pressed 0.42 s after the first yellow bar is told once, large ("Brake, hold Space"; upright phone: "Hold Brake now" over the road). The first two corners
forgive everything but their points; the third, at the end of a long straight, does not. Who presses an arrow to steer or go reads "You only brake", once a run.

The map gets only the zones of the stretch it draws (`mapped`): a zone further off would lie loose in it. On phones under 380 px it is a fifth smaller, or a road that
corners to the left would reach the points.

The road is the races' own asphalt, with rubber, seams and shine. The game adds yellow bars, white edges and the start line (`roadPaint`). Beside it: red and white
kerbs inside the corners and where the car comes out of them, cones only outside the corners one brakes for (84), slim posts every six metres where nothing else stands,
grass that streaks, gravel at the six hardest places, a rail all round and tyres where a car that was too fast arrives (`walls`), tents, flags, arch, balloons. A car that leaves
the road is held by the grass and the gravel (`GRAVEL` in brake-core.js) and stops in front of the barrier, wherever it leaves; a test drives off at more than 60 moments of the lap (least room left: 0.57 m, before the last corner).

On an upright phone the count cuts to the camera behind the car, which then looks higher (`drop`), so that the car stands below the figure. The camera stands 3.65 to 3.95 m behind the car and 1.44 to 1.54 m up, 5.4 to 5.7 and 2.3 to 2.4 m on an upright phone, and its lens opens from 52 to 72° (66 to 81°) with speed (race-rush.md). The replay's camera looks for a place
beside the road where no board stands between it and the car (`beside`), the one of the result keeps in front of the barrier (`clear`). Sun and sky on the car: as in
CONE RUSH (`strength: 1.3`, `race-car-light.js`).

The result: the lap's time stands large, the points beside it, then the lines Corners, Disc just right, The lap, Cones. They add up to the points (`from` in the core).
A run that did not make the lap says in one sentence what to do, and is nobody's best.

## One road

`race-course.js` is the only source of the line, `ROAD` (8.5 m as drawn, 5.7 m at true size) the only source of the width. `brakeCourse()` in `race-look-course.js` hands exactly that to the
drawn world; `brakeSim-course.test.mjs` walks the lap and compares what is drawn with what the rules use, at the
middle and at both edges: at most 8 cm apart (found: 7.5 cm, at corners of the drawn polygon). The run ends when the middle of the car is on the edge line. The
inner foot of a cone stands outside the line.

## A run

1. 3-2-1, the pedal is lit: hold. Until the disc has reached its band for the first time the drive pushes against the brake, so holding is right and costs
   nothing. First points after about four seconds.
2. Yellow bars on the road, with boards 3, 2, 1 before them where there is room: brake there. The pedal lights at the same moment. Four of the twelve zones
   have no boards, because the corner before ends too close: the last four corners come within a hundred metres.
3. At its tightest point a corner is judged by the speed: perfect, good, too slow, too fast. Perfect ones in a row are worth more. Perfect also asks that hardly any time was given away on
   the way there. A held key is perfect if it goes down 0.5 to 0.6 s after the first bar (each corner forgives a little more on one side or the other), near the last ones; at the hairpin 0.7 to 1.1 s, because its bars begin sooner; sooner is "Good: brake later". So the bars are safe, and the points are at their
   end. The result says the same: "Too early at 7 corners. Brake on the last bars."
4. Too hot: the display says so, the disc's ring turns red, the front wheels smoke, the pedal goes long and brakes less. Three and a half seconds of
   that and the run is over.
5. Too fast: up to a seventh over a corner's safe speed the car only runs wide, then the tyres let go (`SLIDES`). Corners 3, 4 (the hairpin) and 7 throw out whoever misses them; a key pressed
   within 0.9 s of the first bar saves every one of the twelve. Off the road it runs along beside it (`outside`), stops in grass or gravel on the side where it left, and the last second is shown again from beside the road.

Input: mouse or thumb anywhere on the picture or on the pedal, Space or Down. A held key or a still thumb comes to 72% of the pedal in about a quarter of a
second; a thumb pulled down goes to the floor, pushed up it brakes less.

The drive is switched on when the count begins (two relays, then a hum); each braking board that goes by is heard as a short rush of air, higher from board to board, so the last one can be braked by ear.
Events (`react` in brakeSim.js gives each a sound and something to see): `band`, `bend` (perfect, good, slow, wild), `cone`, `hot`, `cooled`, `cold`, `crawl`,
`finished`, `off`, `overheated`, `stopped`, `slow`. Points: `POINTS` in the core.

## Invented for play

- The size of the drawing, and with it every speed, pull and distance in the core. At true size the car is typical of the class with slick tyres and wings: about 1.8 g sideways round the slowest corner and 2 g
  round fast ones, 1.8 g under the whole pedal, 1.3 g under a key, 1 g from the drive at low speed. None of it is the project's, and none of it stands on the screen.
- What heats the disc is reckoned at true size too (the drawn car has 2.25 times the energy). Heating and cooling then run 1.4 times as fast as the textbook form says. The warm-up against the drive does not exist on a car.
- All limits of the disc in the game (where it fades, where the run ends) and the weaker bite when cold. They are never shown as numbers.
- The road's width, cones, paint, kerbs, boards and the whole landscape with its light. Only the course line is published
  (`assets/model-tour/brake-track-20261227/`); the site shows no picture of the real place, and nothing here looks like it on purpose.
- The glow in the disc's view is brighter than iron at that temperature would be. Without it nobody could read it.
- The stronger sky on the car alone (1.3 times): a black car seen from its shaded side could not be read.
- The car is modelled from the project's own (race-car-real.md) with rounded sizes. The screen does not say which car it is.
- The yellow bars are deeper in colour than road paint, the asphalt darker: against the low sun they were pale.
- Points, grades, streaks. The sound is that of an electric car: one unbroken note that belongs to the speed on the dial, louder and fuller under push, hollow with the pedal
  lifted, uneven under braking. It is worked out, not recorded, and no figure in it is the project's.

## Ours to change, and where

| what | where |
|---|---|
| how hard a key brakes, how fast the pedal goes down | `HOLD`, `FOOT` in brake-core.js |
| how forgiving a corner is | `SIDE`, `SLIDES`; how much time may be given away for a perfect one: `GRADE.early`, `GRADE.more`; how early the bars begin: `FIRM`, `LEAD` in brake-course.js |
| how fast it goes over the drawn ground, and on the dial | `LARGER` in race-course.js, `TOP`, `PULL` in brake-core.js |
| how fast the disc heats; how long it may be too hot | `DISC.haste`, `DISC.moving`; `TOO_HOT`, `HOT_TIME` |
| points | `POINTS` |
| spacing of cones, boards, chevrons, bars | the top of brake-course.js |
| how high and how far the camera stands, lens, shake, soft edges, seams | `RUSH.brakeSim` in race-rush.js |
| how the disc glows by heat: from the swept ring outwards, dark red to orange, the holes dark | `glowOf` in brakeSim.js (how much), `iron` in race-insets.js (which colour) |
| how clearly the car stands out | `sky.strength` at `createRaceCar` in brakeSim.js |
| what stands in the landscape, its light | `plan` at `buildWorld` in brakeSim.js, `LOOKS` in race-scenery.js |
| how far the barrier stands off, where gravel and tyres lie | `GRASS`, `RUNOFF`, `gravel`, `walls` in brake-course.js |
| words | `react`, `outcome`, `WORDS` in brakeSim.js |

## How hard it is

Four made-up drivers (`tools/play-tests/brake-people.mjs`), 100 runs each. They see the bars, the corners and the gauge late, press a key or a thumb, and differ in how late, how even and how brave they are. They are guesses about
people and no measurement of any.

| driver | gets round | time | perfect corners of 12: mean, most | disc in its band | points: a tenth below, middle, a tenth above | perfect lap |
|---|---|---|---|---|---|---|
| newcomer: goes by the bars, 0.3 s late give or take 0.2, dreams at one corner in seven | 84 %, the others leave the road, two in three of them at the hairpin | 52.8 s | 2.5, 6 | 61 % | 1,469, 6,499, 6,999 | none |
| middling: knows the bars are early, taps the disc warm | 100 % | 52.5 s | 4.8, 8 | 74 % | 7,125, 7,516, 7,873 | none |
| good: brakes for the corner, not the bar; warms with a light pedal | 100 % | 51.8 s | 6.7, 10 | 83 % | 7,828, 8,376, 9,195 | none |
| best: 0.18 s, and knows the course by heart | 100 % | 51.6 s | 11.3, 12 | 90 % | 10,172, 11,083, 11,530 | 12 % |

A perfect lap here is every corner perfect and the disc in its band nine tenths of the time. Only the best ever makes every corner perfect (40 % of the runs, not always with the disc right), so there is always a next thing to do better. Time says
little (a second between them); points say it.

A changed rule changes the tests' numbers: the drivers in `brakeSim-core.test.mjs` who see only what a visitor sees (the bars or the pedal lighting up, 0.2 to 0.4 s
late) must still finish, and holding all the time or never must still lose.

## The car

`createRaceCar()` of `race-car-real.js`, always at its chase level: the close-up level passes the limit of 250,000 triangles in the pictures beside the car.
`CAR` in race-core.js holds the rounded sizes (wheelbase 1.54, front axle 0.785 before the middle, 1.49 wide, 3.25 long, nose 2.025 before the middle), `CAR_SIZE` in
brake-course.js takes the outline that knocks cones over from it. Counted with shadows, landscape and the disc's view over a whole lap: at most 237,531
triangles at 1440 x 900, 240,154 at 1920 x 1080, 236,126 at 1024 x 768, 173,269 at 390 x 844, 190,362 at 844 x 390; the results at most 198,627 (`brakeSim-browser.cjs` counts them; the limit is 250,000). The
wider lens and the longer course had brought 294,000: the round tops of the tyres, the posts and the beams of the barrier are now left out or drawn flat from where they are a dot or two wide
(`TOPS`, `POSTS`, `RAILS` in race-scenery-props.js), and the land's grid widens sooner with the distance (`coarse`, for this course only).
Of the braking boards only those before the camera are drawn, and only those beside the car a second time for the shadow (`pack` in brake-road.js).

The camera flies from the start screen round the car to its place behind it while it counts to one, and at the end round it again to its front. It never crosses
the car. In the pictures beside the car there is no view of the disc: a disc that was too hot glows in its wheel.

A run that ends early (too hot, off the road, stopped) says `finished: false` and is nobody's best, however many points it had.

## Speed

One computer (RTX 5080, screen at 144 Hz), headless Chrome, about twelve other jobs running on it (processor 74 to 89 % busy), 20 s of the lap: 1440 x 900 median 7.0 ms, 95 of 100
under 9.6 ms, 5 of 2,812 pictures over 34 ms; 390 x 844 at two pixels a point median 7.0 ms, 95 of 100 under 8.0 ms, 5 of 2,821 over 34 ms. With the processor slowed four times the figures
swing with the other jobs (medians of 17 to 80 ms from one try to the next) and say nothing about the game. Measured instead, in turn with the commit this round began from (0f4eda2a, already the larger course): what one
picture costs the processor, at the lower quartile of 2,700, is 1.0 to 1.2 ms on the computer, as before, and 1.2 to 1.3 ms on the phone's size, 0.1 to 0.2 ms more than before. No real phone was measured.
Three visits keep nothing more than the first (one shared texture and one program).

## Checks

    node --test tools/play-tests/brake-core.test.mjs tools/play-tests/brakeSim-core.test.mjs tools/play-tests/brakeSim-course.test.mjs
    PLAYWRIGHT_MODULE=... node tools/play-tests/brakeSim-browser.cjs [folder for pictures]     opening, a lap by hand, keys, bot, Back, reduced motion, phone, sizes
    PLAYWRIGHT_MODULE=... node tools/play-tests/brakeSim-sound.cjs [folder for WAV files]      how loud and how shrill each sound is
    node tools/studio-play-20270119/brake-shoot.cjs <folder> desk|phone|WxH <moment...>        pictures of the moments
    node tools/studio-play-20270119/brake-film.cjs <out.mp4> desk|phone                        the film, stepped by hand, with its own sound

The film shows about 41 s (phone 43 s) of a lap of about 53 s and its result, driven through the real Space key, or on the phone a real thumb on the pedal: start screen, the first braking, perfect corners, on the phone a disc
that gets too hot because the driver rides the brake on a straight, the result. It goes dark for a moment twice, and the lap goes on further along. `PLAN='[["start",1],["count",2.15],["end",5]]'` makes a short trial.
The phone film is a window of 390 x 844 at two pixels a point, so 780 x 1688 in the file. A third argument n keeps only every n-th picture, as PNG files (a trial).
