# The two driving plays: rules

The autocross (`steering`) and the brake lap (`brakeSim`). Rules only, no picture: no three.js, no page, no clock, no `Math.random`. These are games.
**Arcade model**: nothing in them is measured, simulated by the project, or a limit of a real part.

| file | what |
|---|---|
| `play/20270204/race-core.js` | shared: step, seeded chance, hand wheel, free play, rack, the car |
| `play/20270204/race-course.js` | the published course as a road, drawn 1.5 times its true size (`LARGER`): middle, normals, driving line, corners |
| `play/20270204/race-rush.js` | the feeling of speed: race-rush.md |
| `play/20270204/steering-core.js`, `steering-course.js` | the autocross, full core contract, and its course: steering.md |
| `play/20270204/brake-core.js` | the brake lap, full core contract |
| `tools/play-tests/{race,steering,brake}-core.test.mjs` | `node --test tools/play-tests/*.test.mjs` |

Two cores and not one, so that each has the contract's own names (`STEP`, `create`, `step`, `result`, `bot`) and a play loads only what it needs.
Both step at 1/120 s. After `result()` is no longer `null`, keep calling `step()`: the car rolls out and the cones come to rest; nothing is counted any more.

## Axes and signs

Metres, x and y, **y to the left of x**, heading in radians counter-clockwise. In three.js: position `(x, 0, -y)`, `rotation.y = heading` for a model whose nose points along +x.
Hand wheel in degrees, **plus to the right**, as the driver sees it. `car.x, car.y` is the centre of mass: 0.79 m behind the front axle, 0.76 m before the rear one.
`CAR` has the outline used for touching: 1.49 m wide, 3.25 m long, nose 2.025 m before the centre of mass, wheelbase 1.54 m: the new car. The drawn car should fit it.

## The car

Single-track ("bicycle") model with side slip and turning rate, one curve for tyre force over slip: `sin(1.45 atan(10.5 slip))`, the most at 10 degrees, a little less beyond. The
rear axle grips a little more than the front, so a car asked for too much runs wide and does not spin. What braking takes of the grip is partly missing across (friction circle).
From 5 m/s down the tyres blend into plain rolling, so a stopped car is calm. The most side pull comes out at about 1.25 g.

| constant | value | from |
|---|---|---|
| mass with driver | 295 kg | published: `case-study-supplements.js`, brakeSim, "Published plot inputs" |
| rack travel per turn | 4.0 in | published: `project-data.js`, steering, "Final hardware" |
| free play | 5 deg, 10 deg, about 1 deg | published: `case-study-data.js`, steering |
| wheelbase, weight split, turning inertia, grip, steering arm 55 mm, outline | | chosen for play, usual for such cars |

**Free play, our reading:** the number is the whole travel between the two sides that touch. Never say on the screen that it is the whole, or per side. The rack's side stands still until
the hand has crossed the gap, at the start and at every reversal (`lash(far, near, play)`, also right for the hand-turned steering model). Nothing else differs between Mk.7 and now.

## Autocross

The steering play has notes of its own: steering.md. (It took the place of a straight slalom, whose rules are gone.)

## Brake lap

One lap of the published Michigan 2024 endurance course, 51 to 53 s, standing start (the disc is warmed on the first straight, against the drive). The road is the published line with its corners rounded (at true size never more than 2.1 m off, 1,189 m long), drawn
1.5 times as large: 1,783 m of drawn road, up to 164 km/h over it, and a dial that goes by true size and never shows more than 110. It is 8.5 m wide as drawn, 5.7 m at true size
(ours, `ROAD` in race-course.js: the only place where the width is written; brake-course.js draws from it and tests hold both together; the rules ask for at least 4.5 m); it passes itself no nearer than twice its width. Throttle and steering are automatic. The driving line is the least bent one inside the road.
The throttle pushes against a light pedal (up to 40%), closes for a firm one, and closes by itself 0.6 s before a corner that is too slow for the present speed. It never brakes.

The disc is one lump, textbook form: `m c dT/dt = share * braking power - (h0 + h1 v^0.8) A (T - Ta) - e s A (T^4 - Ta^4)`, times 1.4 (time squeezed). Speed and braking power in it
are those at true size. The warm-up takes about four seconds of a held key down the first straight.

| constant | value | from |
|---|---|---|
| target band | 350 to 450 deg C | published: `case-study-data.js`, brakeSim |
| start | 23 deg C | published: the start of the tour's curve (only this number is taken from there) |
| disc mass, V3 | 1.09 lb | published: `case-study-supplements.js`, brakeSim |
| front share, emissivity | 72/28, 0.32 | published: the same, "Published plot inputs"; two front discs, so 0.36 each |
| heat capacity, area, form of the cooling | | textbook |
| size of the cooling, time factors, bite when cold, fade, overheating, all driving numbers | | chosen for play |

Input: `{ pedal: 0..1 }` for a thumb or pointer, or `{ key: true }` while a key or a button is held (the pedal then goes down in 0.3 s, so a dab is a light touch).

State for the scene: `car`, `steer` (front wheels, radians, plus left), `throttle`, `pedal`, `braking`, `s` (metres along the road), `lap`, `distance`, `across` (metres left of the middle), `wide` 0..1 (tyres sliding),
`heat`, `where` (`cold`, `band`, `warm`, `hot`), `hot` 0..1 (how near the end the overheating is), `bite` (how much brake is left), `share` (in the band so far), `counting` (the band was reached once).
Fair warning: `next` `{ index, distance, safe, hand, need, brakeIn }`, null when nothing is coming. `brakeIn` is the metres until a firm pedal must go down; `need` over about 0.6 means now, over 1 too late.
Fixed boards at the road: `road().corners.filter((c) => c.pedal)`, 12 corners, each with `board`, `s`, `safe`, `hand`, and `arrive`, the usual speed at its board. The road itself: `course()` in `race-course.js` (`middle`, `normal`, `line`, `aside`, `step`, `length`), `roadAt(s)`, `ROAD`.
Result: `{ ok, finished, ended, time, laps, distance, course, band }`; `ended` is `finished`, `off`, `overheated`, `stopped` or `slow`. `ok`: the lap is done and the disc was in its band for half the time since it first got there.

**Not for the screen:** the disc's temperature as a number, and `FADE`, `TOO_HOT`, `HOT_TIME`, `WARM_AT`. They are the game's, not the disc's. Show colour, a word, the weaker brake, and only the band's two numbers.

What was tried (kept by `brake-core.test.mjs`, but for the counts of 200 runs):

- Never braking: the first two corners cost their points; off the road after 21 s, at the third, the first at the end of a long straight.
- One pedal held, 0 to 1 in steps of 0.01: none wins. Light ones leave the road, middle ones overheat, firm ones stop the car.
- Too much braking: a driver who brakes well but leaves the foot on the pedal (25% and more) overheats. A nervous one who holds it down long before every corner gets a fading brake and a disc above the band, or the end.
- Following the safe speeds exactly holds the line; a fifth faster still holds; a quarter faster leaves the road.
- A visitor who only does what `brakeIn` and the disc's word say, 0.25 to 0.35 s late, gets round with more than 60% in the band; much later the hairpin is too much. (The bars on the road begin 0.42 s before `brakeIn` runs out, before the hairpin 0.55 s.)
- The boards alone are enough to get round, up to 0.4 s late, with 20 to 50% in the band.
- Braking only for the corners and never warming the disc: gets round, 9% in the band.
- Who drives how well, 100 runs each: the table in brakeSim.md.

The lap itself has no chance in it; `seed` only changes what a bot does.

## Doubts

- The bots are models of people, not people. Speed, hand-wheel range and warning distances need one evening with a real mouse and a real thumb.
- Formula SAE numbers (slalom 9 to 15 m, road 4.5 m, 2 s for a cone) were read in web copies of the 2024 rules, not in the official file. They stay out of sight.
- The outline of the car, the width of the road and the look of the cones must be matched by the scene, or touching will look wrong.
