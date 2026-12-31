# LAST CONE STANDING, the robot match

| file | |
| --- | --- |
| `play/20270204/ftc-core.js` | the match: `STEP`, `create`, `step`, `result`, `bot`; driving, arm, cones, who runs into what |
| `play/20270204/ftc-field.js` | the field as data: 16 poles, 24 lines, where cones wait, the corners, the ways between them |
| `play/20270204/ftc-minds.js` | what the ally, the two rivals and the program of the plan do; `tryProgram` tries a plan on an empty field |
| `play/20270204/ftc.js` | the play: hands, cameras, interface, music, result |
| `play/20270204/ftc-arena.js`, `ftc-robots.js`, `ftc-plan.js`, `ftc-sound.js` | the table, the marks and the cones; the four robots; the plan; the sounds |
| `assets/play/20270204/ftc/`, `.../music/ftc*` | a light copy of the project's robot (near, far), three tile pictures; the music |
| `tools/play-tests/ftc-core.test.mjs`, `ftc-people.mjs`, `ftc-browser.cjs` | rules (about 45 s); people made of numbers; the browser (desktop, phone, sideways, small, tablet, gamepad, leave) |
| `ftc-robot-pack.mjs`, `ftc-tiles.cjs`, `ftc-film.cjs`, `music/scores/ftc.mjs` (here) | how the robot's copy, the tiles, the film and the music are made |

**The game.** Two robots against two. First the plan: tap poles, choose the corner to park in, see the robot run it, press Go. Then the four work by themselves, thirty seconds at most (it
ends a second after the last one has finished; "Faster", Space, shows it four times as fast: `input.fast`, `FAST`). Then the visitor drives for two minutes: take a cone, lift, drop it over a pole. The top cone owns the pole. Cones placed in the last thirty
seconds count twice, and one white cone for each side then locks its pole. Three matches; the rivals get better.

It is a game. Heights, places, points, speeds and times are its own: none of them is a result of the project or a rule of any contest, and no text on the screen may say so. No league, season,
team or sponsor is named, neither here nor on the screen. The key in the file names is only the project's key.

**The robot** is the project's own published model, thinned out and never changed in shape or colour: the claw at the front takes, the lift hands the cone to the ring at the back, the ring turns it over
the pole. So it drives claw first to a cone and back first to a pole; it turns by itself (Q and E turn by hand). The ally and the rivals are plain robots of our own.

**What counts.** A cone on a pole 2, 3, 4 or 5 by height (a pole one already owns brings nothing more), an owned pole 3, three owned in a line 10, parked in the own corner 10, the white cone 10.
After a match won the large button goes on to the next one and "Play again" is a small one (`screen` in `ftc.js`).

**Hands.** Arrows or WASD drive in the picture's directions, Space (or the button) takes, lifts and drops. Mouse: hold where it shall go, tap to act. Thumb: pad and button. Pad: stick and A.
Held down, the
button works too: the robot then waits until it stands well (`TIME.patient`, `TIME.settle`). For the people made of numbers that is about as good as tapping, so tapping well is no advantage they can show;
whether it is one for a real hand is to be seen. (Longer waiting is a cliff: `settle` without its slow decay went from 88 to 33 % between 0.6 and 0.7 s.)

**Not in the way.** What stopped a stranger who drives straight to where the picture points, and what is done about it:
- A pole before the bumper: the robot goes round it by itself while the arrow is held, to the side where there is room (`post`, `glide` in `move`). Not round the pole its cone is meant for, unless the hand keeps on for half a second.
- A pole before the claw: one press is enough, the robot steps aside and takes (`inWay`). The ring under a cone is green only when a press takes it at once (`ready`, the same rule for picture and robot).
- A rival or the ally pushing against the visitor's robot: after a second they back off and look for something else (`shove`, `yield` in the minds).
- Close to its place the robot finds the last centimetres itself when the hand is off the keys. Letting go never changes the chosen pole. Caught between a pole, a slide and a wall it stands square to the walls and slips out, or turns the other way round (`stall`, `square`, `jam`; a test tries 144 such places).

An event must not carry a field `n`: the runner (`runner.js`) takes that for a number in a row and drops what is not higher. It cost most "Line +10" and "Line broken" until 2026-12-31; it is `many` now.

**The finger.** The pad shows the thumb; a thumb that comes down up to 50 px beside or 34 px above it drives too (`beside`). A finger held on the field leads the robot there, as a mouse does; a short tap on the field is the large button. The thumb on the pad goes before both.

**The picture.** A mat in the two sides' colours round the machine, light and dark tiles on the field. While the robots work by themselves the camera is low (16.5 degrees), so that the hall stands behind them; while one drives it looks down (35 degrees), so that every pole's foot can be seen. On an upright phone the camera runs ahead of the robot by what it lags. One whose free part is wider than high (320 x 568, 360 x 640, 768 x 1024) has a frame of its own (`short` in `aim`): until 2026-12-31 the robot was half outside the picture there.

**How hard** (people of `ftc-people.mjs`: arrows on or off, 0.16 to 0.30 s behind, late thumbs; 60 matches each, 2026-12-31). Nobody of flesh has been measured.

| wins | Match 1 | Match 2 | Final |
| --- | --- | --- | --- |
| beginner | 62 % | 23 % | 3 % |
| average | 75 % | 45 % | 32 % |
| good | 87 % | 70 % | 32 % |
| best (the bot) | 95 % | 58 % | 33 % |
| never lets go of Space | 92 % | 57 % | 17 % |
| up and Space held | 18 % | 8 % | 0 % |
| all keys held, left and Space held, nothing | 0 % | 0 % | 0 % |
| stranger, calm | 78 % | 47 % | 33 % |
| stranger, sharp | 88 % | 47 % | 20 % |

60 matches each on 2026-12-31, so a figure may be off by about 12 points.
Strangers who do not use the rules' way-finder, go straight at what they see and walk round what stops them, found the traps above: before the repair up to 107 s without a cone taken or placed, afterwards seldom over 8 s.

`LEVELS` in the core holds the rivals' skill, `ALLY` the ally's: change them there and run `node tools/play-tests/ftc-people.mjs 60`.

**In the hall.** Its machine stands at the back wall between the cue rack and POINT CLOUD NINE (`hall/halls.md`), the robot on a piece of the field.
After any change to `ftc*.js`: `node tools/studio-play-20270119/load-lists.mjs ftc`.
