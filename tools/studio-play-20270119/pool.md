# Pool Sniper: 8-Ball, 9-Ball, Snooker and Practice

The published launcher lies on a pool table behind the cue ball. The visitor aims, chooses where the tip meets the ball and how hard, and shoots; the rack stays behind, the
motor drives it forward, the hook takes the cue again, and it is lifted off so that the balls have room. Two games against the computer or for two people on one screen, a frame of
snooker in a theatre of its own, and six set shots to learn on. It is a game: no speed, force, angle or repeatability in it is the real launcher's, and the screen says none.

| file (`play/20270119/`) | what is in it |
|---|---|
| `pool-physics.js` | balls, cloth, cushions, pockets, cue; `advance(balls, dt, log)` |
| `pool-rules.js` | the rules of 8-Ball and 9-Ball: `targets` (what may be hit first), `referee` (what a shot means) |
| `pool-shots.js` | the six set shots and how they are judged, which balls can be potted, the one aiming line (`sight`) |
| `pool-core.js` | the contract: `STEP`, `create`, `step`, `result`, `bot`, `rival`, constants |
| `pool-bot.js` | the autopilot, and the computer one plays against |
| `pool.js` | the play: controls, camera, lines, words, sounds; it puts the rest together |
| `pool-table.js` | the table and the lit sign over it, worked out in code |
| `pool-hall.js` | the hall round it: pictures of the arcade's own hall from the table's place (`pool-hall.md`); walls, floor, what is mirrored |
| `pool-balls.js` | sixteen balls in one draw, their faces painted on canvas |
| `pool-launcher.js` | the published model, posed by the tour's own functions |
| `pool-view.js` | where the camera stands, how it travels, and the player's eye while one aims (`down`, `makeStance`; snooker uses the same) |
| `pool-lines.js` | what is drawn on the cloth: the aiming line, marks, ring |
| `pool-hud.js`, `pool-hud.css` | the interface, version B: every word and control over the table (`pool-interface.md`) |
| `pool-sound.js` | the sounds: tip, balls, cushions, pockets, the hush of the cloth; none of the launcher's own ("The hits") |
| `snooker-*.js`, `snooker-hud.css` | the snooker mode, fetched only when it is chosen: see "Snooker: the mode" and the chapters after it |

Tests: `node --test tools/play-tests/pool-*.test.mjs` (109, about 40 s; they print the numbers quoted here), `node tools/play-tests/pool-clock.cjs` (the page left to run: game time against the clock, the drawn balls against the physics, and that no ball gains speed but by a hit; six strokes, a minute) and `node tools/play-tests/pool-browser.cjs <folder>`
(65 checks in headless Chrome, about six minutes; `desktop`, `eye` (what one sees while aiming, `pool-eye.cjs`: six sizes, four games), `line`, `sound`, `reduced`, `phone`, `size` or the beginning of one name as the second argument run a part: all three games to the end by the autopilot, Play again, Back, keys alone, mouse, finger,
ball in hand, reduced motion, the hits (loudness, weight, length, no pitch, both rooms, with their file and without it, a break under the band), silence between the last ball at rest and the next hit (three turns of each game recorded), no error on the page, and at ten sizes every state: start, aiming, back spin, right spin, pause, balls rolling, a word over the picture, the computer's turn, ball in hand, result, the way in after Start, 25 aims with nothing that counts behind a word. Checked in each:
nothing cut, covered or too small, the contrast against the picture really behind it (words 4.5, the marks of the keys 3), no ball under a control before the break, the launcher not under the Shoot button).

## The rules, and what was left out

After the World Pool-Billiard Association's Rules of Play, effective 2025-09-15 (the numbers in `pool-rules.js`).

| | 8-Ball | 9-Ball |
|---|---|---|
| rack | the 8 in the middle, a solid and a stripe in the back corners, the rest by chance | the 1 in front, the 9 in the middle, the rest by chance |
| break | a ball down keeps the turn; the 8 down comes back and the breaker goes on | a ball down keeps the turn; the 9 down wins |
| who has what | the table is open until a ball goes down legally after the break; the first one decides | everybody hits the lowest number first |
| a foul | the cue ball down; no ball hit; the wrong ball first; nothing down and nothing to a cushion after the hit; a ball off the table | the same; and a break that sinks nothing and sends fewer than four balls to a cushion |
| after it | the other places the cue ball anywhere (after a foul on the break: behind the head string, and has to play over it) | the other places the cue ball anywhere; three fouls in a row lose |
| won | the 8 after all of one's own | the 9 on any legal shot |
| lost | the 8 too early, on a foul, or off the table | |

Simplified, because a visitor would hardly notice:
- The visitor always breaks (no lag), and Play again breaks again.
- No calling of shots: any ball of one's own that goes down counts. So the 8 may go into any pocket.
- A soft break of 8-Ball is simply played on; the book gives the other player a choice of re-racks. No push-out in 9-Ball, and not the rule about three balls past the head string.
- Not judged: a ball frozen to a cushion or to the cue ball, double hits, feet on the floor, stalemate, time.
- The 9 comes back on the foot spot after a foul, as in the book; balls other than the 8 and the 9 stay down.
- With the cue ball in hand after a foul it stays where it lies until one moves it; after a scratch it stands behind the head string.

Points, only for a rack won against the computer (and in Practice), for one's own best; a rack lost shows who won and no points: 100 for each ball of one's own, 20 more for each shot before it in the same turn (100 more at most), 500 for the
rack and 50 for each turn fewer than ten. Practice: 100, 60 or 30 at the first, second or third try. Two people get no points, only who won.

The computer plays with the same launcher at skill 0.5 (`RIVAL`); how it aims is never drawn. **How often it is beaten**, 100 racks for each field (visitors are made up, nobody was measured; the error is that of the hit ball's way with a straight shot, more than twice as much when the ball is cut
by 45 degrees, `byEye`, because only the cue ball's way is shown):

| visitor: skill (error) | 8-Ball | 9-Ball |
|---|---|---|
| newcomer: 0.2 (about 5.7 degrees) | wins 19 % in 134 s | 31 % in 108 s |
| middling: 0.5 (2.6) | 40 %, 127 s | 44 %, 103 s |
| good: 0.75 (0.8) | 85 %, 98 s | 68 %, 76 s |
| very good: 0.85 (0.3) | 88 %, 85 s | 88 %, 65 s |
| never off: 1 | 100 %, 57 s | 99 %, 49 s |

Until 2026-12-29, with the ways of both balls drawn and the computer at 0.25, it was 50 / 70 / 100 % for skill 0.2 / 0.5 / 1.

## How the scene works

- **Look.** After the approved picture of the hall, `v2-B-pool.jpg`: blue cloth, dark charcoal rails with round white sights, black ribbed pockets, a white body with a light-blue line of light at its lower edge, slanted white legs in pairs, one long
  lit sign over the table (8-BALL, POOL SNIPER, 9-BALL; the name comes from the one table in `shell.js`, the letters are the arcade's own from `signs.js`).
- **Table.** Built from `CUSHIONS`, `POCKETS` and `TABLE`, so a ball turns back where the rubber is seen. The cloth has a fine nap that catches light seen flat, faint worn lines from the break to the
  corners, thirteen chalk marks. Everything is worked out when the play opens; no file is loaded for it.
- **Light of the target picture (2026-12-29).** `lampFall` gives a pool of light: the cloth in the middle is about three times as bright as at the rails. The film is `FILM` in `pool.js` (light-film.js); its white is low because the launcher's own metal finish holds its light within bounds: with a higher white the plates go dark. `ROOM` keeps the hall's light off the table under its box; the launcher, which stands up into it, gets all of it. The cloth is a cleaner blue than before (`#0c4a9c`, was `#0b369c`), its nap 15,000 short hairs brushed one way. Rails are smoother and darker. For the metal and the varnish the hall's picture gets brighter lamps and seven tall strips of light; on the balls the lamp stands out more, and their undersides are held out of violet.
- **Light.** Three spotlights under the sign, near white, and a little from the hall: they throw the launcher's shadow, and in every material there are the balls' own soft shadows and the dimming close
  under them (worked out from their places, not from a shadow map, so contact is exact). The sign is not seen during a game, from above it would hang in front of the balls; it comes back at the end as soon as all of it fits in the picture (`signFits`).
- **Hall.** Two pictures rendered from the arcade's own hall (version 7) at the table's place: one in all directions, one of the floor from above; how they are made stands in `pool-hall.md`. The first is made a little soft like the background of a
  photograph and thrown on the walls from the point where it was taken, so that walls and corners move past each other as real ones do. The floor is the second one with a soft mirror of the first and of the table over it, and a dark touch under
  the legs. The balls, the metal and the plastic mirror the same picture, and it lights them. If the pictures do not come, a plain grey hall stands there and the game goes on.
- **Balls.** One geometry drawn sixteen times; the faces are one picture. They turn by the simulation's own `q`. They mirror the hall and the lit underside of the sign; how soft the hall is taken follows from how much of it one pixel sees (`gSoft`), else its lights break up into thin scribbles on a small ball.
- **Launcher.** `ctx.models.detail('pool')`, moved by `pool-frame-20261229.js` and `pool-shapes-20261229.js`, the published tour's functions: rack, chain, hooks, tubes and trigger do what they do on the project page.
  Its machines, ball and marks are left out. The 70 parts are joined into 18 meshes, one for each surface; a number at every vertex says to which moving group (or which of the 38 links of the chain) it belongs, and the
  graphics card moves it with a small table (`uParts`). Points closer than 0.8 mm are one point (1.1 mm on phones), which halves the triangles; compared by eye at close range it looks the same. Its shadow is thrown by one
  coarse body (6 mm), and the shadow is drawn again only when the launcher has moved.
- **Camera.** A view is a direction and the points that have to be seen; `stand` works out where the camera has to be so that these lie in the part of the picture that no control covers. So it
  fits every screen, upright too. Upright is decided by the screen (narrower than 0.8 of its height). Its numbers travel on springs, never faster than 2 rad/s, and it sets off softly. After it: higher, the whole table, or on a phone
  the part in which the balls will move (the shot is played out once beforehand to know that, about 1 ms). On the break it first swings
  to the side for 1.6 s: the launcher that catches its cue, and all of the table's far half, where the balls fly apart (`breakView`; on an upright phone turned with the long side upright). Placing the cue ball: from above. Reduced motion: cuts.
  - *After Start* the picture dips to dark for 0.4 s (`hud.dip`) and the camera is behind the launcher, 0.55 m further back, and goes straight in (`arrive`): it never swings round the table. The test allows 6 degrees of turn and no detour; it is under 1.2 m of way.
  - *While balls roll on an upright screen* the table is shown across or, where that makes it larger, with its long side upright (`lookOn`: the nearer of the two wins by at least 0.08 m).
  - *The ball that ends a rack* (`ahead` in the rules plays the shot out when it is struck, 1 ms: which ball ends it, in which pocket, when): the camera sets off 1.6 s before it falls (1.9 on a phone) and is low at the pocket when it does, 0.24 m over the cloth and 0.9 m away on a computer (`finaleView`; on the side where
    the launcher is not in the way). Where it would fall sooner than 1.35 s after the stroke the camera stays where the player stands: it could only arrive late. After the fall it goes slowly up to the whole table, on the side where it stands. On a phone it turns at most 28 degrees a second on the way and never changes its speed by more than 12 m/s2.
- **The eye of a player** (the owner, 2026-12-29: the launcher straight in front of one, a table that feels as large as a real one). While one aims launcher, cue ball and line are the vertical middle line of the picture, at every size and in every mode, and the shot goes straight up; whoever
  turns the aim walks round the cue ball. `down` works the view out from the line itself, so there is nothing to follow and nothing to lag: the change of the aim counts at once (`ride`), only what is left of the way to a new place goes on softly (within 2 pixels after 0.7 s as a rule, 1.2 s after half a turn). The eye is 0.36 m over the cloth and 1 m behind
  the cue ball; where the launcher stands up over a cushion or a ball it goes up just so far that the line is seen over it, 0.62 m at most. It never moves in on the ball one aims at: one lens for everything (40 degrees high on a computer, 63 on an upright phone; the picture's diagonal is what stays), so near and far stand as large as they are there. Before,
  the eye was 0.94 to 8.2 m high and the lens changed with the shot. V, the wheel or two fingers drawn together: one stands up, 0.82 m over the cloth and 1.45 m behind (a person's eye is 1.65 m over the floor, the cloth about 0.83).
  | angle under which a ball is seen (degrees) | nearest | farthest |
  |---|---|---|
  | snooker before / now | 1.99 / 2.74 | 1.07 / 1.20 |
  | 8-Ball before / now | 2.65 / 3.11 | 2.08 / 2.32 |
  | 9-Ball before / now | 2.44 / 3.11 | 1.46 / 1.57 |
  | a real player, worked out: eye 0.20 m over the cloth, 0.75 m behind; a ball beside the cue ball and one 3 m on | 4.0 | 0.80 |
- **The launcher keeps its size and its place.** Round the cue ball, and in a lane from there up the picture along the line, whatever of it stands between the eye and the balls turns to glass, the rubber tubing too (`GLASS` in `pool-launcher.js`; `stance.glass`). Only the cue stays as it is. Where it leans up over a cushion or a ball, all of it that reaches over the cue ball in the picture is glass from side to side: before, its blue plate and the motor hung alone before the table. With side spin the launcher stands a little beside the line and turned to it, as it has to: the tip meets the ball beside its middle,
  and the ball leaves at another angle than the cue points (up to about 80 pixels at its rear end at 1440 x 900); the line and the cue ball stay in the middle.
- **The overlap** (the owner: in a real match one judges the angle by how much the two balls cover one another). A round sight over the table shows the ball the line meets in its own colour and before it the cue ball's disc as it will stand at the touch, 192 pixels wide at 1440 x 900, 120 at 390 x 844, 104 at 844 x 390. It draws `cover` of `sight`, the same reckoning as the line, to scale; nothing is
  worked out twice. A ball in between that the cue ball passes closely stands before it as it would for the eye; a ball missed by less than 1.35 widths is still seen, beside the disc. No figure, no word, nothing about where a ball will go. On the table itself nothing lies over the two balls or the way between them: no ring round the ball the line comes to, no handle, no ghost ball.
  Through the disc one sees the edge of the ball behind it as a dark line, so the shared part stands out with a black or a white ball as with a red one.
  Can one set it on purpose? `node tools/play-tests/pool-hand.cjs` (7 minutes): a made-up hand works the page with real keys, a real mouse and a real finger, looks at nothing but the round sight and sees it to a pixel and a half. Half a ball, a quarter and a thin cut, three times each, half a metre and two and a half off, snooker and 8-ball: 108 cuts, all within 0.051 of a ball's width of the one asked for, with three movements by mouse or finger and six by keys. Most of that is the hand's assumed eye (it stops within two pixels, 0.02 to 0.035 of a ball); no person was measured. What the game itself allows is the step: at two and a half metres 0.002 to 0.007 of a ball with a tap or a pixel of the fine aim, 0.02 with a pixel on the table.
  Tested against the physics: with the tip in the middle the balls touch with the overlap shown, to 0.004 of a ball's width. (Side and top spin together bend the way a little; the sight, like the line, is straight.)
- **Nothing that counts lies behind a word while one aims.** The controls stand at the sides and below, on an upright phone under the shot; a word that is said while one aims stands beside the sight, upright low where the name of the spin stands else.
  Measured over 100 s of 8-Ball at 60 steps a second: a moving ball was outside the free picture in 0 of 9,825 cases at 1440 x 900 and 844 x 390, and in 20 at 390 x 844 (three shots, a few frames each).
- **One line is all the help there is** (the owner, 2026-12-29: closer to the real thing), in every mode, snooker and Practice too. `sight`: from the cue ball the way it leaves the tip, squirt with side included, straight to the first ball or cushion, there it ends: on the ball's skin, or beside it where only the edge of the
  cue ball would touch. Nothing is drawn of what comes after, no ghost ball, no way of either ball, no bounce, no dot; nothing is said about it; and the power does not change the line. With side and top or back spin together the ball's real way bends a little (up to about 3 cm off the line at the far end); the line stays the way it leaves.
  While the computer or the opponent aims no line is there. The camera must not tell either: it goes by the line alone, so it passes a pot as evenly as anything beside it (`pool-one-line.cjs` checks lines, words and camera in every mode while the aim sweeps over a pot and with every kind of spin).
  `preview` is left in `pool-shots.js` for the players that are made up and for the tests; the scenes do not import it. Amber rings mark the balls that may be hit, but for those the line comes to or passes closely; the ring of a set shot is where the cue ball has to stop.
- **Words at the dot.** Small: "Cue ball". Large: the spin that was chosen and nothing more (`spinOf`, from the place of the dot alone): "No spin", "Top spin", "Back spin", "Left spin", "Top, right" and so on. In red only "Too far out", when the tip would slip off.
- **Words over the table.** Fouls and a slipped tip in red; one's own balls that go down in green: "In", "2 at once", "3 in a row"; "The 8 comes back". Nothing for the computer. How spin is set is told once, and not to somebody who has already moved the dot. A level cue with right side sends the cue ball about two degrees to the left first (squirt), which the line shows.
- **Aim.** A drag anywhere on the table turns the table under the hand, round the cue ball (`stance.turn`): the further out, the finer; dragged from the line to a ball it brings the line there. A tap on a ball aims at it. The wheel and the arrow keys are finer still (`aimGain`).
  Two fingers drawn together, the mouse wheel or V: one stands up, and down again.
- **Keys.** Left and right aim, up and down power, W A S D the tip, Space shoots (and puts the ball down, and skips what still rolls), V stands up, arrows move the ball in hand. The start screen shows them.
- **Start screen.** Always the picture of the break (`cover`), without lines, also when the practice is chosen: its first shot lies elsewhere on the table. The practice then begins with a cut.
- **Time is always true** (the owner, 2026-12-29: no ball that speeds up after the cushion). A second of the game is a second of the balls: nothing is hurried, nothing slowed, not the last ball either. The cores have no pace any more; the resting places are what they were (`pool-same.test.mjs`: 384 shots against the old version, at most 0.1 micrometres apart).
  A long roll may take ten seconds and more: once the balls have rolled for 2.5 s and none is faster than 0.9 m/s, **Skip** is offered (`SKIP`, `slow`; Space does it too). It is a cut: the balls lie where they would have come to rest, worked out in one step (`toRest`), the rules and the word of the result follow as ever.
- **Sound.** The launcher makes itself ready without a sound, in every game: the owner found the noise of loading annoying (2026-12-29). Motor and chain, the hook, the latch before the hit and the soft knock when the launcher is
  set down (it came at every change of turn, with every new set shot and with a ball put back) are gone from `pool-sound.js`; the picture of the mechanism is what it was. One hears the tip, balls, cushions, pockets, the hush of the cloth ("The hits") and the machine's `good` and `miss` of the result;
  a `tick` answers the visitor's own tap on a ball and the ball in hand put down. The tip carries the whole hit: the latch was over 0.1 s before it. The core still reports `motor`, `hook`, `release`, `lay` and `spot`; nobody plays them.
- **The end.** 0.55 s after the ball is down (`TIMES.hold`: long enough to hear it land) the rack is decided: what still rolls is played out ahead once, so that a cue ball that will fall too still loses the rack; then the result comes while those balls go on rolling, and the runner goes on stepping (`runOn`). Behind the result
  the table lives: about 3.4 s later the balls are lifted, a new rack is laid and the launcher plays by itself, quietly (`encore`; a new rack whenever the cue ball comes to lie before the camera), and the camera drifts a little. None of it counts. Reduced motion: the table lies still.
- **Words.** Four words at most over the picture; who plays and what may be hit stands upper left. Two hints, once each: "Drag to aim" at the first shot, "Move the dot for spin" at the next one of one's own.

## Invented for play

- The height and side of the tip. The published cue lies 21.1 mm over the cloth and cannot be set. Here the whole launcher leans or shifts by just so much that the tip meets the ball where it was chosen,
  resting on the cloth, on a cushion or over a ball; none of its parts moves in a way the real ones cannot.
- The launcher is lifted off the table by nobody.
- The power dial. The real one is set by how far the rack is drawn back; the dial draws it back by that share.
- The table, the sign over it and the hall, after the approved pictures. The sign hangs 1.02 m over the cloth.
- The 4 and the 12 are pink, as on some television sets, not purple. The 2 and the 10 are navy, darker than usual, so that they stand out from the blue cloth.

## The model

- Frame: metres; the middle of the bed is the origin, x along the table (rack at +x), y across, z up from the cloth. three.js: `(x, z, -y)`; the ball's turning
  `q = [x, y, z, w]` becomes `(q[0], q[2], -q[1], q[3])`.
- Between events each ball's path is exact (sliding, rolling, turning on the spot, in the air), so the code looks for the next event, goes exactly there and
  deals with it. The step length hardly matters and nothing can pass through anything.
- Ball against ball: bounce plus rubbing, so cut balls are thrown a little and spin is passed on. In a pack, where the next ball is reached while the last one still
  touches, the balls are springs for a millisecond or two (Hertz contact, summed in 4 microsecond steps). Without that a break moved 4 balls of 15; with it 10
  of 15 go further than 30 cm. The rest of the table does not wait for that millisecond or two.
- Cushion: after Mathavan, Jackson and Parkin 2010: the nose stands above the ball's middle and presses it on the bed, cushion and cloth both rub, the hit is
  summed in about 80 small pushes. Side spin turns the rebound to its own side; follow and draw bend the way after it.
  A limit: at 45 degrees and flatter a rolling ball already uses up the friction there is, so side against the angle closes the rebound by only 2 to 3 degrees, while
  side with it opens it by about 10. The direction is right; a player may expect more of the first. A higher friction helps little (0.25: 5 degrees).
- Cue: level. The offset of the tip gives spin and takes some speed; squirt 1.9 degrees at half a radius; past half a radius the tip slips off (weak, off line).
  The same squirt is also applied up and down, which is our own step and not from a book: it gives the small hop of a low hit and takes about 6 % of the spin, so a ball hit
  0.4 radii above the middle starts at 94 % of natural roll (the textbook says 100).
- The third dimension is small on purpose: a low hard hit lifts the cue ball by up to 2 mm, balls hop a few millimetres in a break. A ball that flew over a
  cushion would count as off the table; in 550 trial breaks none did. Of 400 hard hits at packs lying on a cushion nothing ended up inside the rubber or another ball.
- Pockets: a ball falls when its middle is over the hole. What it does inside is only for the eye, and nothing comes back out.

## Where the numbers come from

Published on this site
- Release position sets the shot, a laser shows the direction: `case-study-data.js`, `pool`, chapter "Tubing storage and trigger position".
- Order of events: "The hook holds the cue", "The trigger lifts the hook", "The tubing fires the cue", "The motor runs the rack forward", "The hook catches the
  cue again": `project-model-tour-pool-live-20261229.js`, `phases`.
- `RIG` (millimetres of the mechanism) is copied from `pool-frame-20261229.js`: `REST`, `FULL`, `HOOK`, `FRONT`, cue axis 21.1 mm over the cloth; the rack's forward
  end from `project-model-tour-pool-20261229.js`, `LOW`.
- The site also says "Shot repeatability has not been measured": the play's launcher repeats exactly, so the screen must not claim that of the real one.

Textbook and rule book (`[T]` in the code)
- Ball 2 1/4 in and 6 oz, ball bounce 0.92 to 0.98, cloth sliding 0.15 to 0.4 (typically 0.2), rolling 0.005 to 0.015, spin decay 5 to 15 rad/s2, bed bounce 0.5 to 0.7:
  Dr. Dave's list of physical properties, https://drdavepoolinfo.com/?p=2349.
- Ball-ball friction 0.00995 + 0.108 exp(-1.088 v): Alciatore TP A.14, as quoted in pooltool's source.
- Cushion bounce 0.98 and friction 0.14 for snooker: Mathavan et al., Proc. IMechE C 224 (2010) 1863. Read from a search summary, not from the paper itself.
- Cut angles 142 and 104 degrees, corner shelf 1 to 2 1/4 in, side shelf 0 to 3/8 in, nose at 63.5 % of the ball: WPA table specification. Bed 100 x 50 in: the usual 9 ft size.
- Cushion friction 0.2 and cloth, ball and cushion defaults to compare with: the open simulator pooltool, `objects/ball/params`.
- Contact time 0.2 to 0.3 ms, squirt of common cues 1.5 to 2.5 degrees, a 19 oz cue: from memory of the usual literature, not looked up again.

Chosen for play (`[P]`)
- Mouths 5 and 5.5 in (match tables: 4.5 and 5), a slower cloth of the published range (0.0135), cushion bounce 0.90, friction 0.2, ball bounce 0.95.
- Full power 8.5 m/s, a good club break. Pull = power to the 1.8, speed straight with the pull, so the gentle half of the slider is fine enough for a thumb.
- Three tries per set shot, four of six is a good round. All times in `TIMES`, all set shots, rings, words and points, and everything about the computer.

## In numbers (this computer, node 24)

- Practice: pressing Shoot at once makes the first shot; the ball is down after 1.3 s. It forgives 1 degree to either side.
- **Practice without lines.** Each of the five shots that teach a stroke is laid out with an aim and a power that are right, and the words say where to put the tip: "Aim and power are right. Hit low to come back into the ring." What is laid out is not enough by itself, what the words say is, also a little off. For that the first power
  is now 0.42 for follow, 0.57 for draw and 0.72 for two in one (0.45, 0.45 and 0.5 before), the ring of follow lies 0.66 m behind the ball (0.38: a middle hit could reach it), that of draw has 0.24 m to its edge (0.18). This share of the power slider works with the right tip: stop 32 %, follow 6 %, draw 8 %, side 68 %, both 28 %.
- Practice by skill 0 / 0.5 / 1: 2.0 / 4.4 / 6 of six in 93 / 60 / 31 s (1.8 / 4.5 / 6 before).
- About 200,000 steps a second while a break rolls (120 needed), the longest 0.8 ms; the aiming line 0.001 to 0.003 ms (the ways that were drawn before took 0.55). The computer thinks for 0.1 to 0.4 s, two play-outs in a step, 6 ms at the longest seen.
- The same seed gives the same game in the same browser. Another browser's sine may differ in the last digit, and a break then ends differently.
- On the wire: own files 70 KB (brotli, before the interface of version B and the hall's pictures), the tour's two modules 8 KB, the launcher's model 638 KB; together about 0.72 MB beside the frame and three.js. Opening it brings 1.34 MB with the frame and its fonts, texts not packed.
- One picture, 1440 x 900: 27 to 33 draw calls and 128,000 to 147,000 triangles with the shadow while the launcher lies on the table, 9 to 11 calls and 65,000 to 66,000 without it. 390 x 844: 27 to 33 calls and 97,000 to 116,000, 9 to 11 calls and 46,000 without it. Before the parts were joined: 310,000 to 322,000 triangles in 85 to 104 calls while the launcher lay there.
- Left four times: nothing of the scene stays on the graphics card (one texture belongs to the machine), the heap grows by about 0.3 MB a visit.
- **With this interface and the real hall** (2026-12-29, headless Chrome, RTX 5080, a screen of 144 pictures a second, one window of 10 s each, **the processor at 99 to 100 % with other work**): 1440 x 900 aiming / playing median 6.9 / 6.9 ms, 95 % under 7.0 / 7.1, worst 13.9 / 14.0;
  390 x 844 (2x) the same median, 95 % 7.2 / 7.1, worst 8.0 / 8.8; none over 34 ms. Processor four times slower: 1440 x 900 median 7.0 / 7.0, 95 % 14.1 / 20.8, worst 27.7 / 97.2, over 34 ms 0 of 1,049 / 10 of 1,134; 390 x 844 median 7.0 / 7.0, 95 % 20.8 / 20.8, worst
  41.6 / 111, over 34 ms 2 of 968 / 6 of 1,152 (164 ms and 10 to 33 pictures before). Own processor time at full speed (`pool-cpu.cjs 2`, 390 x 844): playing median 1.32 ms, 95 % 2.67, 99 % 3.50, over 4.17 ms 0.37 %; aiming 1.77, 2.65, 3.33, 0.46 %. A real phone was not measured.
  Opens in 0.5 s from this computer; 1.77 MB as served without packing, of it 0.25 MB the hall. 10 to 27 draw calls, 65,000 to 128,000 triangles. The numbers below are from before.
- Frame times before (`pool-speed.cjs`, 2026-12-28 about 22:55, this look, headless Chrome on a Core Ultra 9 285K with an RTX 5080, a screen of 165 pictures a second, three windows of 10 s each, the best one shown and the range of the others).
  **The processor was at 89 to 100 % with other work the whole time, the graphics card between a fifth and full,** so slow pictures below are not all the play's own.

  | | median | 95 % under | worst | pictures over 34 ms |
  |---|---|---|---|---|
  | 1440 x 900, aiming / playing | 6.1 / 6.1 ms | 6.2 / 6.1 | 18.1 (to 54.5) / 54.6 (6.7 to 12.1) | 0 (to 2) / 1 (0) |
  | 390 x 844 (2x), aiming / playing | 6.1 / 6.1 | 6.2 / 6.2 | 6.7 (to 54.7) / 12.1 (to 188) | 0 (to 1) / 0 (to 1) |
  | 1440 x 900, processor four times slower, aiming / playing | 6.1 / 6.1 | 12.1 / 12.1 | 18.2 (to 24.3) / 48.5 (to 72.7) | 0 / 1 (to 3) |
  | 390 x 844, processor four times slower, aiming / playing | 6.2 / 6.1 | 18.1 / 18.2 | 42.5 (to 97) / 164 (to 552) | 1 (to 2) / 10 to 33 |

  The last field is not steady. So three versions were played in turn on the phone's size at a quarter of the speed, six windows each, the processor at 99 to 100 %. The middle window: this look 95 % under 42.5 ms, 53 pictures over 34 ms (33 to 99);
  the look before it 36.4 and 40 (14 to 97); before the parts were joined 36.4 and 45 (23 to 73). None of them is steady on such a computer, the ranges overlap, and this look is not better there, in the middle rather a little worse.
  Therefore the processor time itself was measured, on the thread's own clock, which other programs hardly change (`node pool-cpu.cjs 3 <commit>`, 390 x 844, full speed; each time in turn with an older version):

  | | median | 95 % under | 99 % under | would miss a sixtieth of a second at a quarter of the speed (over 4.17 ms) |
  |---|---|---|---|---|
  | playing: this look, two series (19,554 and 18,896 pictures) | 1.24, 1.23 ms | 2.59, 2.53 | 3.17, 3.03 | 0.26, 0.25 % |
  | playing: the look before it (`13b96f5a`) | 1.11 ms | 2.42 | 2.98 | 0.22 % |
  | playing: before the parts were joined (`3c605f61`) | 1.45 ms | 2.92 | 3.67 | 0.47 % |
  | aiming all the time: this look, two series (7,870 and 7,618) | 1.90, 1.86 ms | 2.88, 3.06 | 4.12, 4.58 | 0.94, 1.48 % |
  | aiming: `13b96f5a` / `3c605f61` | 1.92 / 2.14 ms | 2.76 / 3.01 | 3.36 / 4.12 | 0.50 / 1.00 % |

  **Sure:** full speed, and that the play's own work fits into 60 pictures a second at a quarter of the speed but for 3 to 15 pictures in a thousand. **Not shown:** a steady picture at a quarter of the speed on the clock, because the computer was never quiet.
  **Not known:** a real phone. This look gives the graphics card more to do than the one before it (the floor works out the table's mirror picture at every point, walls, floor and balls look things up in the hall's cube), and none of these
  measurements slows the graphics card down; here it is an RTX 5080.
- Opens in 1.0 s from this computer (no network in between), measured with the same load; 0.7 to 0.8 s before.
- Films: `CUT='5.7-8.7 12.7-15.15 20.9-22.3 28.2-29.95' node tools/studio-play-20270119/pool-film.cjs desk|phone <out.mp4>`. One rack of 9-Ball, seed 20939, 60 pictures a second, stepped by hand, with the play's own sound worked out offline: start screen and the
  choice of the game, the break, the computer's turn (it misses), a shot with back spin that sinks the 1, one with left side that sinks the 2, the last shot, in which the 9 goes down, the result. All of it is played with a real mouse or a real finger that the
  browser is given at every picture (`pool-film-player.js` says where the hand is): drags on the table, the dot, the power, the fine aim, presses on the buttons. Its CUT leaves ends of rolls out, so it is no film to judge the time by: for that `match-film.cjs` (below). Which aim sinks the ball is looked up just before the last correction by playing the shot out from
  the dials as they stand. The computer's shot is its own. CUT leaves the quiet ends of the first four rolls out, so the film is about 36 s long instead of 44. The phone's film has twice its pixels (780 x 1688).

## The hits

The owner, who plays snooker, found the first ones false (2026-12-29): two balls were a beep of 1650 and 2740 Hz, the tip one of 430 and 1180 Hz. Now they are real hits, recorded at pool and billiard tables. **Nobody has listened to them here:** every word below is measured, not heard.

- **Where they come from.** freesound.org, open previews, fetched 2026-12-29, the licence read on each one's own page. CC0 1.0: balls freesound.org/s/245397, freesound.org/s/443067, freesound.org/s/675330, freesound.org/s/763603, freesound.org/s/886454; the cue 675330, 763603, 886454.
  **CC BY 4.0, a credit is due:** the pocket, "SPRTIndor-BILLIARDS_Dropping Ball In Pocket 01" by KVV Audio, freesound.org/s/851090, cut, cleaned, shortened and faded. The credit stands in `ATTRIBUTIONS.txt`, where the site keeps its others, here, and in the list beside the file. Nothing of it is on the screen.
  None of the tables is known to be a snooker table; the two recordings called "snooker" are clipped and full of noise and were left out. What a hit is was read from the order of events or from its spectrum.
- **The file.** `assets/play/20270202/pool-sound/pool-hits.mp3` (142 KB, 5.9 s) and its list: 13 times two balls (4 soft, 4 medium, 5 hard), 6 times the cue, 5 pockets. `pool-sound-pack.py <takes> <folder> <ffmpeg>` makes both: a take is cut before a second contact, laid on the weight of its kind (at most 9 dB an octave: every source had
  another microphone), its own room faded out, all of a kind made equally loud. The game cuts the file into its hits again and looks for the first wave of each, since decoders disagree about where an MP3 begins; what the packing smears ahead of a hit (-49 dB at the most) is cut off with it.
- **Never waited for.** It is fetched when there is sound, behind everything else. Until it is here, when it does not come, and for a visitor who saves data, hits worked out in the browser play (`made`). Two balls and the tip come close to the recorded ones in weight and length (at 2 m/s the middle of the spectrum 2.0 against 2.3 kHz and 0.96 against 1.0; two balls keep more above 4.5 kHz, 22 % against 7); the pocket does not: over an octave darker (0.8 against 2.0 kHz at 3 m/s) and softer at its peak. The cushion, the brush over the lip and the last ball in its bag are always such ones: no clear recording was found. The cushion was all below 250 Hz at first, which a phone cannot play; it now has the weight of the two dull thuds on one of the recordings (cushion or cloth, not certain): most of it from 180 to 700 Hz.
- **What a contact is** (worked out, then held against the recordings). Two balls touch for 0.27 ms at 5 m/s, 0.37 at 1 and 0.6 at 0.1 [Hertz; phenolic resin, 5.8 GPa]; their own ringing begins near 16 kHz, so one hears the push itself, thrown out by two small bodies that radiate well only above 2 kHz: one pulse without a pitch. Recorded: first half wave 0.17 to 0.33 ms,
  loudest octave round 2 to 3 kHz, 20 dB down after 6 ms. The leather gives for one to two milliseconds: about an octave darker, and the shaft shivers after it (20 dB down after some 60 ms).
- **How a hit is made.** The speed along the line of the balls (m/s) chooses the take, the nearer to its own the likelier, never the one that sounded last; for two balls a second one is mixed in below it. Each is played up to 3.5 % faster or slower. Loudness goes with speed to the 0.74 (nature: 1.2; less, so that a phone carries a soft touch), below 0.3 m/s faster: 40 dB from 0.05 to 7 m/s.
  Above 3 kHz it gains 15 dB for ten times the speed. The place on the picture gives left and right, the distance a little less loudness and top. Snooker balls are 52.5 mm against the recorded 57: they sound 9 % higher.
  **The cue against the balls:** in five of the six whole strokes on the recordings (three of four sources) the balls that meet after it are as loud as the cue or up to 16 dB louder. In the game they were 8 dB softer; now a full hit is about as loud as the cue was, since the player's ear is over the cue and the balls meet a metre or two away.
- **A break-off** is a crack and a rattle. Before, one click in 20 ms was heard at the most (the frame's rule for every word; a word may now set its own `gap`). Now up to 16 in 60 ms, each at its own moment within the picture (`tick`, `at` of the event), a pack that the game's step sees at once drawn out over some milliseconds, and what louder ones would cover is not played.
- **One room for all**, worked out: a few reflections off rails and floor, then a tail; 0.55 s in the hall, 0.85 s and darker in the theatre (`sounds.room`, `ROOMS`). Set by the recordings that nobody had cut: 30, 100 and 160 ms after two balls met they stand 17, 23 and 30 dB under the click; here 20, 25 and 29 (theatre) or 33 (hall). At first the hall had 28, 36 and 44, as dry as a hit held to the ear. One `ConvolverNode`, two channels.
- **Measured** (whole way out, `pool-browser.cjs`, `sound`). Two balls at 0.1, 0.5, 2, 6 m/s: peaks -38, -21, -10, -2 dB, middle of the spectrum 1.8, 2.0, 2.3, 2.7 kHz (theatre 1.9 to 2.9), 70 % and more of the energy within 5 ms (the uncut recordings 54 to 82, where no second contact follows), at most 31 % of it in any 300 Hz (a beep: over 60). The tip: -31 to -8 dB, 0.65 to 1.3 kHz.
  A break under the band at full heat: highest point 0.88 of full scale. **In the running page**, recorded on its way to the loudspeaker: a hit begins in the picture that shows it (its own moment within that picture, 3 ms on the average, at most 13; the limiter adds 6), and within a stroke the sounds follow the contacts of the physics by 2 to 3 ms (95 of 100 within 10).
  Over the band, loudest 10 ms against the band's usual 10 ms, each in its own octaves: two balls at 1.5 to 4 m/s 16 to 22 dB, the tip 14 to 15. Through a loudspeaker with nothing under 400 Hz: the tip 11 to 13 dB, a cushion at 0.5 to 1.5 m/s only 2 to 4, a slow ball into an empty pocket 3. Pictures take as long as before. **Not known:** how it sounds to an ear, and a real phone.
- **Tests:** `pool-sound.test.mjs` (9) and the group `sound` of `pool-browser.cjs`; the band under snooker: group `music` of `snooker-browser.cjs`. Both film tools wait for the recorded hits and stop if they do not come.
- **Ours to change:** `KINDS` (loudness, brightness, how many), `ROOMS`, the speeds in the pack's `TAKES`.

## Ours to change

The computer's strength (`RIVAL`); who breaks; the simplifications above; the points; how strongly the background is blurred; the sign that is not there during a game; how high and how far behind the eye is (`EYE`), when Skip is offered (`SKIP`);
the wide pockets; the colours on the cloth (`pool-lines.js`).

## Snooker: the mode

The third tile of the start screen. The visitor plays one frame with the same launcher on a full-size table, under one lamp, against one opponent, with an audience in the dark. This chapter is about how the parts become a game.

| file (`play/20270119/`) | what is in it |
|---|---|
| `snooker-game.js` | what one sees, hears and touches: his cue, cameras, aiming, the great moments; `makeSnooker({ ctx, launcher, sounds })` |
| `snooker-hud.js`, `snooker-hud.css` | the score line and the few controls of its own (`pool-interface.md`) |

**In and out.** Nothing of it is loaded before it is chosen (tested): then thirteen files come, the machine's own picture goes dark, and the theatre opens, 2 to 3 s here. `pool.js` keeps the play, the frame's hooks and the launcher, and passes everything on while `snooker.shown`; `open()` takes camera, hands,
dials and the launcher over, `close()` gives them back as they were. Changing to and fro five times leaves nothing more behind than once, a tile pressed twice in a hurry ends with the last wish, and Back frees all but one geometry and one texture (three's own).

**Start.** Under the tile the two lengths, six reds first. Level is not asked: the first is Exhibition, and only a won frame offers "Harder" (the Final). The way in goes through the curtain up to the table. The displays on the floor stand in this picture only and say "You" and "Opponent".

**The visitor's turn.** One straight line from the cue ball to the first ball or cushion, as in all games; rings under the balls that may be hit while they are few or far apart. The eye is a player's, low behind the cue ball, and the round sight shows how the two balls will cover one another, all as in pool.
Nothing in the picture tells whether the shot would go in. Close to a cushion or another ball the launcher lifts its back (up to 38 degrees) and the camera rises with it; tested in the open, over a ball, at a cushion and in a corner: at most 35 % of the cue ball and nothing of the line are hidden, and
nothing of the launcher lies under a control. A finger or a mouse turns the aim finer the narrower the shot nearest to it is (`aimGain`).

**His turn.** The launcher is away. The camera stands at the side of the table, a cue comes alone, lies behind the ball for a moment, draws back and hits; nobody holds it. His line is not drawn. Skip (Space) cuts to the end of his visit: the picture goes dark for a moment and opens on the table as he leaves it (worked out in 2 to 21 ms), with a word on what he did: "He made 13", or "His foul: 4 to you". If he passes a poor position back after the visitor's foul it says "You have to play again".

**The great moments** are worked out from the points alone (`momentOf`), never from where the ball would run: `black` (it decides alone), `frame` (after it the other one cannot catch up any more without fouls), `century`. A quiet line under the score says so, the room goes stiller (hush 0.3 while one aims, 0.2 while the balls run), and if
the ball goes in, there is applause: 0.24 for a usual pot, 0.55 for a narrow one, 0.8 for the frame ball, 1 for the century and the end; a swell of voices once a break passes fifty; a low murmur after a foul or an easy miss. While the last ball rolls the launcher is lifted away early, so that the camera on its way to the pocket does not pass through it. At equal points the black is shown from close by on its spot for 2.6 s, "Black again". The last ball falls before the camera
as in pool. **All of it is only heard: the audience sits still.**

**Ours to change:** `LEVELS` (how good he is), `SAYS` (the three lines), the applause's strengths in `draw`, `RIVAL_NAME`.

Films of both tables: `FFMPEG=... node tools/studio-play-20270119/match-film.cjs snooker|eight desk|phone <out.mp4>`: a frame of snooker (seed 1) or a rack of 8-ball (seed 4) as it runs, in true time and with nothing left out, so the score runs on; 60 pictures a second, the game's own sound and band worked out afterwards. The visitor is a made-up hand: first roughly, half a ball beside, then with the round sight in view finely to the overlap the shot needs, then spin and power. `dry` says how a seed goes without a picture.

Tests: `node tools/play-tests/snooker-browser.cjs <folder> [part]` (38 checks, about three minutes; parts `desktop`, `line`, `launcher`, `moments`, `change`, `phone`, `size`, `music`, `reduced`, `speed`): keys alone, mouse and finger; every state at fourteen sizes from 320x640 to 2560x1440 with the frame's own check of the layout and the contrast empty; at most
133,092 triangles and 39 drawings on a computer, 102,094 and 39 on a phone (146,000 while the machine shows itself, with the launcher near). A step of the game, his thinking included, takes 0.1 ms in the middle, 5.7 at 99 %, 7 to 12 at worst on this computer; a real phone was not measured. `pool-one-line.cjs` is the check, for all games, that one line is all that helps to aim.

## Snooker: table, rules and the one across the table

A frame of snooker with the same launcher, with six reds (the first choice, some five minutes) or fifteen. This chapter is about what moves and what counts; the place round the table is another chapter's.

| file (`play/20270119/`) | what is in it |
|---|---|
| `snooker-table-data.js` | the table, its pockets, balls, cloth, cushions and cue as settings for `makePhysics` and `makeShots`; the spots; `chances`: what can be potted from here |
| `snooker-rules.js` | the rules without anything that moves: `referee`, `spotting`, `snookered`, `hidden`, `missed`, `touching`, `remaining`, the referee's words; `RIVAL_NAME` |
| `snooker-core.js` | the contract: `STEP`, `create`, `step`, `result`, `bot`, `rival`, and what the scene asks for |
| `snooker-bot.js` | the search for a shot (`think`), the hands (`LEVELS`, `VISITORS`), the player that sets the launcher |

`pool-physics.js` and `pool-shots.js` now make their functions for any table; what they export by the old names is the pool table's. `pool-core.js` only lends its launcher and times. Table, balls and rules of 8-Ball and 9-Ball are what they were to the last bit: `pool-same.test.mjs`
plays 12 whole games and 40 shots with the modules of today and those of `034f91e9` and compares every number. What was changed on purpose is the aiming line, the words at the dot, the computer's strength and the set shots.

Tests: `node --test tools/play-tests/snooker-{table,rules,core}.test.mjs` (46, about 7 s). How hard it is: `node tools/play-tests/snooker-visitors.mjs six final good 1 101 out.jsonl`, then `... sum out.jsonl`.

**The name** of the one across the table stands in one place, `RIVAL_NAME`; the scene takes it from there for the score line and the result, and a test counts that no other file of the play has it. Rules, events and search know only 0 (the visitor) and 1.

### What the scene does with it

- `create({ seed, options: { length: 'six' | 'full', level: 'exhibition' | 'final' } })`. Both first values are the first choice. Ball numbers: cue ball 0, reds 1 to 15, yellow 16, green 17, brown 18, blue 19, pink 20, black 21.
- Input of a step as in pool (`aim`, `tip`, `power`, `place`, `shoot`), and: `name` (a ball's number, only when the state says `ask`), `again` and `back` (after the other's foul, while `offer` is there: he plays again; the balls are put back, only if `offer.back`),
  `skip` (his whole visit happens in this one step; on one's own shot: what still rolls slowly comes to rest), `concede` (counts only once the visitor lacks more than lies on the table: `short(gameOf(state), state.balls, 0) > 0`).
- State: `turn`, `points`, `on` ('red', 'colour' or a colour's number; `onWord` says it), `free`, `may` (what may be hit first), `break`, `high` (highest breaks), `ask`, `offer`, `skip`, `inHand` (the cue ball anywhere in the D; `place` is brought there), `left(state)` (points still there), `over`.
- Events: those of pool, and `call` with the referee's words: `foul` "Foul, 5" with `why` "Hit the blue first", `miss` "Foul and a miss, 4", `free` "Free ball", `break` the running break, `named` the colour, `century`, `maximum`, `black` "Black again", `again`, `back`. `ask`: which colour? `spot`: a colour is back.
  `motor` and `hook` are there for the picture only: the launcher makes itself ready without a sound.
- `const foe = rival()`, then `foe(state)` in **every** step, also while the visitor's balls roll: he thinks ahead then. Its answer is the input when `state.turn` is 1.
- Best: `score` is the visitor's highest break of the frame; `finished: true`, so a lost frame counts too. 75 (six reds) and 147 are the most there is without a free ball; `over.century`, `over.maximum`.

### The rules, and what was left out

After the WPBSA's Official Rules of the Games of Snooker and English Billiards, 2024-25, with the changes of August 2024; the sections stand in `snooker-rules.js`. Played as in the book: red and colour in turn, more than one red in a stroke, the colours in order at the end, the penalty of 4 to 7 (the
ball on or the ball concerned, the dearest one only), nothing scored in a foul stroke, spotting (own spot, highest free spot, several at once, no spot free, no room behind), in hand from the D, snookered seen from both edges of the ball, the free ball with all its cases, the touching ball, the push,
play again, the black that ends the frame and is spotted once more at equal scores, and with six reds the foul of hiding the next ball behind the colour one had named.

Decided for play:
- The visitor always breaks. The dials then stand for a sound break-off: a red is met first, the cue ball comes back behind the baulk-line, no easy red is left (tried on forty racks of each length).
- **The ball one aims at is the one that is named**, a colour as well as a free ball. Only if the line meets no ball or a red is the visitor asked which colour.
- **A miss** is never called on the visitor in Exhibition. In the Final it is called, and against the other one in both, only if a part of a ball on lay open in a straight line and another ball or none was hit first, and only while nobody needs snookers: from behind another ball every try is an honest one. The balls are put
  back twice at most, then play goes on. The book's warning and the loss of the frame at the third miss are left out.
- Giving up: the visitor may once he lacks more than lies on the table; the other one does it at the start of his turn when he lacks more than 12 points beyond that, or any at all with only pink and black left.
- A gap under 0.03 mm counts as touching. With several balls hit the first by the clock of the physics counts; the book's "at the same time" does not come up.
- Not judged: a cue ball that hops over another, stalemate, time, feet on the floor.

### The one across the table

He plays the visitor's launcher on the visitor's table. For each ball that can go in he tries up to 10 places of the tip and 7 powers, plays every one out in the game's physics, puts the colours back, and looks at what is left for the next ball; of the seven best he plays the ball after that out too, and tries each again a little off
and as a miss. If nothing is worth it he plays safe: thick or thin, soft or hard, straight or over cushions, with a preference for hiding the ball on and for leaving the cue ball far away and at a cushion. Worth is counted in points: a good chance is taken to bring 30 % of what is left, a miss to cost as much. So he attacks
at about even odds. After the visitor's foul he has him play again if that is worth 1.5 points more than his own best shot.

He is not perfect only because his hand is not. In the Final the usual error of the aim is 0.5 mrad (1 mm at 2 m), of the power 2.2 %. In Exhibition he has two hands (`then`, `inForm`): cold when he comes to the table (8 mrad, 7 %), sure once he has potted a ball in this visit (0.9 mrad, 3.5 %). One steady hand between the two had the same share of won frames but looked wrong to somebody who knows the game: many small breaks, half of them of 5 or less, none over 25 in 40 frames. With the two hands his first pot goes in 43 times in a hundred and the next ones 84 (200 frames): he misses to let the visitor in, and when he is in, he stays. In Exhibition he thinks one ball ahead, in the Final two. How sure he takes a shot to be and how often it goes in agree within 8 in a hundred on the average.

**How often he is beaten.** Visitors are made up, nobody was measured: like him, but they find the place on the ball by eye, usually so many degrees off with a straight shot and the more the thinner the cut (1.2 times for a straight one, 2.4 times at 45 degrees: `byEye`, assumed), and take their dials less exactly. In
brackets the range that is likely at 95 %. All of it with the one aiming line, and his hand set again for it (0.9 and 0.35 mrad before). All of it counted again on 2026-12-29 after the cushion had been set to the measured balls: they come back a little faster, he got more out of it than the visitors, and his cold hand went from 7 to 8 mrad for that.

| visitor (error of the hit ball's way, before the factor for the cut) | six reds, Exhibition | six reds, Final | fifteen, Exhibition | fifteen, Final |
|---|---|---|---|---|
| newcomer (3.5 degrees) | wins 6 % (3 to 12); points 18 : 60; break 4 : 25; 20 visits | wins 0 % (0 to 4); points 2 : 71; break 0 : 58; 3 visits | wins 0 % (0 to 7); points 23 : 106; break 6 : 41; 30 visits | wins 0 % (0 to 7); points 4 : 135; break 0 : 96; 5 visits |
| middling (1.7 degrees) | wins 30 % (25 to 34, 400 frames); points 26 : 41; break 7 : 18; 18 visits | wins 0 % (0 to 4); points 3 : 69; break 0 : 56; 3 visits | wins 12 % (6 to 24); points 37 : 82; break 7 : 35; 27 visits | wins 0 % (0 to 7); points 4 : 133; break 1 : 90; 5 visits |
| good (0.8 degrees) | wins 66 % (61 to 71, 400 frames); points 36 : 24; break 13 : 13; 13 visits | wins 2 % (1 to 7); points 7 : 63; break 1 : 41; 4 visits | wins 52 % (39 to 65); points 54 : 50; break 16 : 24; 20 visits | wins 0 % (0 to 7); points 8 : 126; break 3 : 84; 5 visits |
| best (0.45 degrees) | wins 94 % (88 to 97); points 48 : 8; break 27 : 0; 5 visits | wins 27 % (19 to 36); points 21 : 44; break 14 : 36; 4 visits | wins 94 % (84 to 98); points 77 : 19; break 39 : 6; 8 visits | wins 4 % (1 to 13); points 30 : 101; break 19 : 68; 5 visits |

Frames: 100 for each field with six reds, 50 with fifteen. Break: the middle one of the highest breaks, the visitor's : his. In the Final he made a century in 68 of 200 frames with fifteen reds and cleared the table in one visit, 75 points or more, in 37 of 400 with six; in Exhibition his best were 71 with six reds and 127 with fifteen.

So one strength does not serve both, and there are two: **Exhibition stands first.** There a newcomer comes to the table some nineteen times in a frame of six reds, pots a ball now and then, makes eighteen points and wins one frame in seventeen; somebody middling wins three in ten, a good player two in three. The **Final** is for those who have done that: he often clears
the table at the first chance, and even the best visitor wins only one frame in four with six reds.

**The aiming line** shows the whole way to the first ball in both, also over 3 m, and nothing behind it. The table is 1.4 times as long as the pool table and its corner pockets take a ball 27 mm to either side: a long pot is hard, as it is.

**Time.** He never hits sooner than 6 s after his last hit (`EVERY`), within a break 4.8 s (`IN`): one sees him go round the table quickly. Where the balls roll on it is longer, as time is true (measured over one frame of six reds: 7.0 s in the middle, 9.6 at most). A frame of six reds takes 25 to 53 strokes in Exhibition on the average, by how well the visitor plays, and, if he takes 8 s for each of his (assumed), 4 to 9 minutes, longer the less one pots; in the Final 19 to 30
strokes, about 4 minutes. Fifteen reds: 44 to 95 strokes and 8 to 16 minutes in Exhibition, 7 in the Final.

**Cost.** Six reds 25 ms of thinking for a shot, fifteen 64 (this computer, node 24, with other work on it), cut into thousands of pieces, one in a thousand steps longer than 0.5 ms, the longest seen 2 to 4; he takes at most 2.5 ms and one piece in a step and begins while the balls still roll. The result does not depend on how it is cut. No worker is needed. A real phone was not measured; at a quarter
of the speed thinking would take about a second in all, and its rare longest pieces with fifteen reds could then pass 8 ms. The aiming line takes 0.002 ms.

### Where the numbers come from

- From the book [B]: 3569 x 1778 mm between the cushions, balls 52.5 mm, baulk-line 737 mm from the bottom cushion, D of 292 mm, black 324 mm from the top cushion, pink half way, blue in the middle, yellow on the right as one looks up the table.
- Measured on a snooker table [M] (Mathavan, Jackson, Parkin, Am. J. Phys. 77 (2009) 788): rolling drag 0.0127 to 0.0129 (the play has 0.0128; pool has 0.0135), sliding 0.18 to 0.25 (0.21, pool 0.2), cushion 36 mm high, and how fast a rolling ball springs back from it: the play is within 0.025 m/s of the measured curve from 1 to 3.5 m/s (it had been
  5 % too slow at 1.5 and 2). For that the cushion has `fade` and `firm`: nearly all of the speed square to it comes back up to 2 m/s, less of a harder hit; pool has `fade` 0. Friction at the cushion 0.14 (the same three, 2010).
- **Beside what was measured** (`node tools/play-tests/pool-measured.mjs` prints all of it, `all` the 108 cases of each table; a second reckoning written from the papers, not from the play):

  | what | measured | play |
  |---|---|---|
  | snooker, rolling square into the cushion at 1, 1.5, 2, 2.5, 3, 3.5 m/s: out | 0.95, 1.40, 1.82, 2.18, 2.51, 2.79 (scatter 0.05 to 0.08) | 0.93, 1.38, 1.80, 2.18, 2.51, 2.80 |
  | the one ball that was followed, 0.665 m/s in: out, rolling again | 0.595, 0.41 | 0.62, 0.40 after 0.11 s |
  | five rolling cuts (2014): the object ball's speed and way | | within 4 %; within 1.4 degrees, one 3.3 |
  | the same five: the cue ball's speed | | within 2 %, one 12 % (the paper's own sums miss that one too) |
  | rolling drag; sliding drag | 0.0127 to 0.0129; 0.18 to 0.25 | 0.0128; 0.21 |
  | throw of a half ball at 0.5, 1.5, 3 m/s, rolling; stunned | after Marlow's rubbing: 2.1, 0.9, 0.4; 4.8, 3.3, 1.8 degrees | the same |
  | pool: speed left once it rolls again after a square cushion | 0.55 (Marlow) | 0.547 |

  Slanting hits, side at the cushion and ways over two and three cushions were **not** measured by anybody we found. There the play stands beside the paper's equations: with its own numbers 0.1 % and 0.0 degrees apart; with the paper's numbers snooker at most 10 % (at 3 m/s, where the
  paper's numbers no longer hold and the play follows the measured balls) and 1.9 degrees; pool 11 % and 5 degrees (its bounce and rubbing are chosen). Round the snooker table the first two cushions are met within 0.08 m of the equations, the third within 0.2.
- **The nap is not in the play.** The same paper looked for it and found none on a moving ball. A push of 1/300 of the rolling drag moves the slowest ball over the whole table by about 10 mm and one at a usual pace by under 2; against the aiming line that would look like a fault. It is a matter for the
  look of the cloth: smooth from the baulk end to the black.
- Chosen [P]: the pockets, as their templates are not published. Corner 86 mm between the jaws, round with 60 mm; middle 95 mm, round with 45. Straight on a ball may run 27 mm beside the middle of a corner, 17 of them without touching; at 40 degrees 9 to a side at a usual pace and 14 when slow: that is the jaw that rattles a ball out. Along the cushion it
  drops if it runs within 6 mm of it, 10 when slow. Ball 142 g, bounce 0.95, full power 7.5 m/s: none of it the real launcher's.

### Ours to change

`LEVELS` (his hand), `RULES`, which choice stands first, the pockets, `BREAK`, `RIVAL_NAME`.

## Snooker: the place

A small dark theatre with one table in the middle, as a final looks: one long lamp, the green under it, the first faces, then nothing. The hall is our own model after how such places look. No real one is copied, and the files
hold no name of a player, a hall, a tournament or a maker (tested). This chapter is about what one sees and hears; the rules are elsewhere.

| file (`play/20270119/`) | what is in it |
|---|---|
| `snooker-light.js` | the lamp, once: its size, place and strength; the light it throws, the balls' shadows, its mirror picture. `lit(material, { ... })` gives a material this light |
| `snooker-table.js` | `makeSnookerTable({ scene, own, shape, lowTier, small })`: cloth, cushions, wood, legs, pockets, rests, and the lamp over it. `shape` is `snooker-table-data.js`: the cushions are drawn along the very lines the balls bounce off |
| `snooker-balls.js` | `makeSnookerBalls({ scene, own, uniforms, shape, theatre, small, dots })`: 22 balls in one draw. `set(id, x, y, z, q, show)`, then `done()`. Ids as in the rules: 0 white, 1 to 15 red, 16 to 21 yellow to black |
| `snooker-arena.js` | `await makeSnookerArena({ scene, renderer, own, shape, table, lowTier, small })`: seats, audience, wall, curtain, chairs, displays; the views; the drawing of the picture |
| `snooker-hall-sound.js` | `makeHallSounds(audio)`: what one hears of the audience |

To look at it: `tools/studio-play-20270119/snooker-bench.html?view=wide|opening|between|launcher|over&balls=start|play|few` (`small=1`, `low=1`, `launcher=0`). Pictures: `snooker-shoot.cjs <folder> <plan.json>`.
Tests: `node --test tools/play-tests/snooker-place.test.mjs` (11) and `node tools/play-tests/snooker-place-browser.cjs [folder]` (about 20 s; with a folder it keeps the sounds as .wav).

### What the game calls

- **Order:** table, then arena (it gives the table and the balls what they mirror), then the balls with `uniforms: table.uniforms, theatre: arena.picture`. In the play's `render` hook: `arena.render({ renderer, scene, camera, dt })`, in place of the frame's own
  drawing. `arena.resize(width, height)` in real pixels when the picture's size changes.
- **Views:** `VIEWS[name]({ tall, t, cue, aim })` gives a place for `pool-view.js`: `opening` (out of the curtain up to the table, 8 s, then it stands), `wide` (from high in the corner down between the audience, 9 s), `between` (low from the players' corner, drifts for
  12 s), `launcher` (behind it). The view from above is made with `stand(...)` as the pool table's. Each time the view changes, `arena.showing({ name })`: it says how strongly the house is out of focus, and takes the lamp away for `over`.
- **Score:** `arena.score({ left: { name, points, frames }, right: { ... }, frame, of, at: 'left' | 'right', best })`, only when something changes. The displays show what they are given, letter by letter; the files know no name but "You" and "Opponent".
- **The audience** is heard and never moves (below). `hall.applause(k)`, `hall.swell()`, `hall.groan(k)`, `hall.cough()`, `hall.rustle()`; `hall.hush({ level })` is the room itself and `hall.update(dt, { quiet })` lets somebody cough now and then.
  Proposed: applause 0.3 for a pot, 0.6 for a hard one or a clearance, 0.95 for the frame; `swell` once when a break passes fifty; `groan` for a miss that was easy; hush 1 while one aims, 0.45 while the balls run. `talk` in `hush` is a low murmur, voices without words: 1 in the first 8 s of a frame (about -40 dB, loudest 50 ms -34), a trace between shots (0.22), 0 while balls run, while much lies on a ball, and at the end.
  **Music:** the same jazz as in pool, from the start screen through the frame to the result, strokes included (the owner, 2026-12-29; before that it was silent while a frame was played). Same level, same heat: 0.2 at the break-off, then 0.35 and 0.2 more with every ball of the running break (one line for all four games, `music` in `pool.js`).

### The light

- **One lamp.** A flat case 4.4 m by 2.1 m, its lower side 1.74 m over the cloth, twelve panels; on its back, seen only in `wide`, two bars, twelve boxes, a cable and slots for the air. Nothing else lights the table. For each point the share of the lamp it sees is worked out from the rectangle itself, so cloth, cushions and wood fall off toward the corners as
- **Under the polish** the wood itself hardly mirrors (`lit`, 28 % of what bare wood would), else the near rail looks pale when seen flat; the clear lamp panes come from the polish alone. While the theatre is seen `film` is null (`pool.js`): its curve and brightness are the ones accepted before 2026-12-29, and the light of the pool table does not reach it.
  they would (corner to middle about 0.6), with no light map to download.
- **Shadows of the balls** are worked out in the cloth's own shader for the lamp's true size: the lamp in eight pieces, how much of each a ball hides. Against the same lamp cut into thousands of small pieces the error is 0.010 on average and 0.043 at worst. So a ball at rest has a dark
  spot under it and hardly any edge a hand's breadth away, as under such a lamp. Only the launcher uses shadow maps (three, softened over 18 places).
- **What shines** mirrors the twelve panels one by one, the polish of the wood bent a little round toward its edges and by its grain, and the dark house from a small cube picture taken once at the start.
- **The house** gets what the lamp lets out at a low angle and what the cloth throws back, worked out for every seat. The first three rows get more than that, and warmer (2.05, 1.75 and 1.3 times): ours, so that one feels surrounded. Nothing is quite black (at most 0.3 % of any view).
- **Out of focus:** the house is drawn into a smaller picture with its depth, spread through a round opening by how far away it is, and stands behind the sharp table. In `wide` the camera is among the audience, so all is drawn at once and only the people are soft.

### The audience

Sixteen people, built in Blender by script (`snooker-people.py`, no scan, no photograph) and rendered from eight sides; `snooker-people-pack.py` lays them into one picture. They have **no eyes, nose or mouth**: in an earlier state the small dark faces looked like skulls, and nobody is to be
recognised. 541 people in ten rows on a computer, 395 in eight rows on a phone, 329 in seven on a weak one, all in one draw.
**They sit still, always** (the owner, 2026-12-29: the clapping looked false): no clapping, no swaying, no breathing; the shader does not know the time (tested: not one point of the picture changes in five seconds). The applause is only heard, soft and out of the dark.

### In numbers

| | computer 1920 x 1080 | phone 390 x 844 | budget set here |
|---|---|---|---|
| triangles with the launcher (its own 67,000 to 80,000 in them) | 147,000 | 117,000 | 160,000 / 125,000 |
| triangles without it (opening, wide) | 67,000 to 71,000 | 49,000 to 53,000 | |
| draws | 19 to 41 | 17 to 39 | 55 |
| download: the audience | 241 KB | 105 KB | 260 / 120 KB |
| download: these five files, packed | 40 KB | 40 KB | |
| made in | 1.1 s | 0.6 s | |
| one picture, until the graphics card has done it (60 in a row) | 0.5 ms | 0.4 ms | 12 ms |
| 99.5 % of the cloth is darker than (of 255); quite black, quite white | 126 (its lightest point 149), 0.3 %, 3 % | the same, 0.3 %, 10 % (the lamp fills a phone's width) | 175, 10 %, 16 % |

Measured on one computer (RTX 5080, headless Chrome, other work running beside it). **Not known:** a real phone. A phone's graphics card is many times slower; the phone's version has a smaller soft picture, 18 instead of 40 places in the blur, fewer rows and coarser balls for it.
Nothing is left behind when the place is closed (one geometry and one texture remain, three's own). The sounds: hush -45 dB, cough -35, applause -33 for a pot to -21 for the frame, swell -21, groan -22 (loudest 50 ms, below full scale), no peak over 0.5 even with all at once.

### Invented

The size of the floor, ten steep rows, four aisles, blue lights before the wall, a red curtain, where the displays and the chairs stand: ours. Table 3.569 m by 1.778 m, balls, lines, spots, pocket jaws: from the rules' data (`snooker-table-data.js`). The wood, eight turned legs, the leather with
its welts and three brass rails under each pocket: after how such tables are built, not after one maker's. The white has small red dots so that its spin is seen (`dots: 0` for none).

**Ours to change:** `LAMP` (strength, warmth, height), `COLORS`, `TINTS`, `PLAN` (floor, rows, aisles), `FRONT` (light on the first rows), `NIGHT` (the least light there is), the openings in `showing`, the paths in `VIEWS`, all loudness in `snooker-hall-sound.js`. Nobody has listened to the sounds yet: they were
measured (loudness, length, spectrum), not heard.
