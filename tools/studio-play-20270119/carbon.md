# Beat the Cure (carbonSeat): lay up the shell before the resin sets

`play/20270204/carbon-core.js`, tests `tools/play-tests/carbon-core.test.mjs`, outline table from `tools/studio-play-20270119/carbon-outline.py`. The scene is described below, from "The picture" on.
An arcade model. Nothing in it is measured, and none of its times or amounts belongs to the resin, the seat or the project. No layer count, mass, pot life or temperature is claimed.

## The run

Brush the mold wet, lay a cloth, smooth it, brush it dark, a patch at each hip, brush them dark, lay the second cloth, smooth, brush dark, pull the bag on.
The clock starts at the first touch (a visitor who only reads loses nothing) and stands still once the bag is on. One chooses the resin at the start (`RESINS`, the play's two modes, each with its own best score): the
slow one sets after 60 s, the fast one after 35 s. `node tools/studio-play-20270119/carbon-tiles.cjs` takes the two small pictures on the tiles out of the game.

The clock has to bite. Until 2026-12-29 there was one resin, 60 s, tacky from half of its time on, and somebody who knew the game was done with 35 s left: he never saw it turn. The two times are set by two people made of
numbers (`tools/play-tests/carbon-players.mjs`), the same in the rules' tests and, through a real mouse, finger and keys, on the page (`carbon-visitors.cjs`):

| | in the rules, 24 rounds | on the page |
|---|---|---|
| somebody new (0.4 s late, reads each new step 1.1 s, 700 mm/s), slow resin | sealed 24, 22 of them with 6 to 15 s left (median 8.4), tacky for 27 s | mouse 5.9, 7.6, 8.4 s; finger 7.7, 8.3, 8.5; keys 4.7 to 11.4 (5 rounds) |
| a practised hand (0.22 s late, 1,150 mm/s), fast resin | sealed 24, all with 2 to 8 s left | mouse 4.1 to 4.5 s; finger 4.2 to 4.8; keys 2.4 to 4.0 (5 rounds) |
| somebody new, fast resin | never in time | - |

A quicker hand than the practised one does not run away from it: above 1,600 mm/s the brush gives less, so even 1,600 to 4,000 mm/s with 0.12 s of reaction keeps 11 to 15 s with the fast resin and has seen it tacky for 7 to 12 s.
With the slow one such a hand is done before it turns (31 to 41 s left): that is what the second tile is for. A round takes under 70 s in every case. The start screen's autopilot hurries with the fast one (`haste`), so that it shows a sealed seat with either.

| step (`stepOf(state).kind`) | in the hand (`toolOf`) | gesture | goes on |
|---|---|---|---|
| `resin` | brush | rub over the mold | by itself at 93 % wet, with `next` from 80 % |
| `cloth` | cloth | drag, let go within 120 mm of its place | when it lies |
| `smooth` | palm | stroke wrinkles outward | when none is left, or as soon as the brush is dipped |
| `wet` | brush | rub until dark | by itself at 97 %, with `next` from 80 % |
| `patch` (twice) | patch | drag, let go within 75 mm | when it lies |
| `patches` | brush | rub both patches | as `wet`, counted on the patches only |
| `bag` | bag | pull along the spine, front edge to shoulders, 640 mm in one go or several | then 1.2 s of vacuum, then `result` |

Good end: bag on and at least 90 % of the seat wet through (`SOUND`). A brushing step ends by itself at 91 % (`DONE`), the film on the bare mold at 88 %; from 80 % Next may be pressed. Bad ends: `set` (the resin was faster), `dry` (bagged too early). Puddles only waste resin, add a wrinkle to a cloth laid on them, and are mentioned.

## The model

One height of resin for each 12 mm cell of the flat cloth: `film` (on top), `under` (between the top cloth and what it lies on) and one array for each layer. 5,084 cells, 3,498 of them on the seat; the rest is a 60 mm rim that is painted but not counted.

- Brush: a disc swept from the last place to this one. It pulls the film towards what it leaves (more when full), works resin through from below, and takes a puddle up when it is emptier. A full one does about a third of the mold.
- Soaking, sharing between layers and wicking along the cloth go with 1 / thickness (Darcy). A cloth fills by itself only to a half from below, so it lies gray first; pressing with the brush or the bag does the rest. Thick film levels with its cube.
- The resin is `wet` until 42 % of its time is gone (`TACKY_AT`), then `tacky`, and `hard` at the end (`resinOf(state)`, event `tacky`). The three words are the game's, chosen for play; no gel time of any resin.
- Clock: thickness = (1 - age)^-0.8. As it rises the brush carries less, gives more slowly, and the cloth drinks more slowly.
- Cloth: follows the hand one to one, turns true as it comes near (`turn` turns it by hand too), and once let go only goes down. No spring anywhere. Four fifths of the offset and half of the angle left are forgiven; the rest decides the number of wrinkles: 2 for a straight cloth, up to 4 for a crooked one, one more on a puddle. One or two of them are hollows across the inside of the bend at the waist (`HOLLOW`), where the cloth bridges: those are pressed down, not stroked out.
- Wrinkles: short ridges. An outward stroke carries one along and flattens it, it is gone at the edge; inward it hardly follows. Under a ridge the cloth does not count as wet.

Resin is conserved (tested): what left the brush is in the film, under a cloth or in one.

## The score

`POINTS`: 200 for a cloth, 100 for a patch, 50 for a wrinkle pressed out, up to 300 for a step brushed wet through, 500 for the bag, 50 for each second left when it closes; 150 off for each wrinkle or hollow in the finished part, 40 off for each percent that stayed dry. A run in which the resin sets keeps half.

## Where the numbers come from

| | source |
|---|---|
| outline, area, flat coordinates | published: `tools/carbon-seat-20261223/source/seat-surface.npz`, windows filled because they are cut after the cure |
| order: male mold, cloth, resin by brush, patches from offcuts, vacuum bag | published: `case-study-data.js` and `case-study-supplements.js`, `carbonSeat` |
| cloth 200 g/m² twill | published: `case-study-supplements.js`, `carbonSeat-main-layup` |
| resin in one cloth, 0.167 mm | textbook: 1800 kg/m³ carbon, 40 % fibre by volume, a usual hand layup |
| patch shape | published tour, `project-model-tour-carbon-patches-20261224.js`, `PATCHES[3]` |
| forms of the laws (Castro-Macosko gel law, Darcy, thin-film levelling) | textbook |
| every rate, time, width, threshold | chosen for play; each says so beside its value |

Ours, not the project's: two cloths; whole cloths instead of a main sheet and side pieces; the mold brushed before the first cloth (usual practice; the site says the cloth was draped and then resin brushed on); two patches, left and right (the site's tour lays one piece across the middle of the pan, "where the driver sits"); a brush 128 mm wide (the model's is 50 mm).

## What the scene needs

Input for one step, all optional: `{ x, v, down, dip, turn, next }`.

- `x`, `v`: the hand in mm. On the seat take the hit point's flat cloth coordinates `(u, v)` (the weave coordinates of the seat model's twill) and pass `x: seen(u, v), v`. Off the seat go on in the plane facing the camera, x across, v along the spine. During `cloth`, `patch` and `bag` only the movement counts, so the thumb may be anywhere.
- One finger is enough. `down` is the finger or button. After a change of step the hand must be lifted once (`hand.free`).
- `dip`: true while the brush is in the pot, 0.35 s for a full one. The bots' pot stands beside the waist (`POT`); under the front edge a run takes about 3 s longer and the 0.25 player wins 5 of 12 instead of 11. Keyboard: a key that dips in place and arrows at about 900 mm/s win (tested).
- `next`: the visitor takes the next piece early; offer it when `state.ready`. `turn` is for each step, so pass it on the first step of a picture only.
- Seen from behind and about 20 degrees below (in the seat's own axes), every cell faces the camera, the outer fifth (wings, hip sides) only at a graze; whether one part hides another there was not checked. `seen` lets the brush reach round.

To draw:

- `fields(state, bytes)`: 84 x 84 RGBA over `GRID` in cloth coordinates, linear filter. R film (255 = 0.4 mm), G wetness (gray below about 0.55, dark and glossy from 0.85; 0 on the bare mold), B lift of a wrinkle, A 255 seat, 128 rim, 0 outside.
- `state.sheet`: the piece on its way, offset `x`, `v` from its place as seen, `turn` in rad, `lowered` 0 to 1. A patch's place is `side * PATCH.x, PATCH.v`; its corners `patchCorners(piece)`. Before `lowered` is 1 the fields belong to what lies under it, afterwards to the piece.
- `state.layers` what lies, `state.wrinkles`, `state.bag.pull` and `.vacuum`, `state.brush.load` against `.carries` (bristles), `.wet` (touching), `state.pot.age` 0 to 1 (colour), `state.left` (s).
- `line(state)`: the one line of text. `driest(state)`: a place for a quiet mark when someone is stuck. `result(state).words`: the end in plain words.
- `state.events` (last eight, `n` counts up): `next`, `placed`, `missed`, `laid`, `flat`, `empty`, `dip`, `tacky` (at 42 % of the time), `setting` (at 80 %), `sealed`, `over`.

A step takes about 0.1 ms on average here (this computer, other work running), the picture's bytes about 0.13 ms.

## Players

12 seeds each. Skill sets the hand's speed (430 to 1,050 mm/s), time to react (0.75 to 0.25 s), time to read a new step (2 to 0 s) and aim (about 20 to 5 mm off).

| player | ends well | time, median (s) | wet through, median | score, median |
|---|---|---|---|---|
| skill 0 | 0 of 12, the resin sets | 60 | - | 826 |
| skill 0.25 | 12 of 12 | 56 | 96 % | 2,417 |
| skill 0.5, meant as somebody on the first or second try | 12 of 12 | 49 | 93 % | 2,792 |
| skill 0.75 | 12 of 12 | 44 | 95 % | 3,061 |
| skill 1, `tidy` | 12 of 12 | 38 | 96 % | 3,398 |
| `hasty`: fast, crooked, takes every next step early | 2 of 12, else dry spots | 29 | 87 % | 771 |
| `slow` | 0 of 12, the resin sets | 60 | - | 809 |

They are bots on the slow resin. (On the fast one, skill 0.8 ends with 1 to 4 s left.) No person has been timed. To make it easier or harder change `RESINS` first.

## What tells a newcomer what to do

- The word over the picture ("Brush the mold") stands until the hand has begun, and comes back after 4 s without progress.
- The same place says "Dip the brush" when the brush is empty and, when hardly anything is gained any more, "Brush the ringed spot": a green ring goes round the dry spots near the hand until the step ends by itself. Never two words at once. It never sends anybody to Next: a hand that takes Next at 80 % ends with a dry part in most runs (bots, 24 seeds), at 88 % still in some.
- `carbon-guide.js`: a row of green arrowheads along the way the hand should go. For the first strokes, for each cloth, patch, wrinkle and the bag, to the cup when the brush is empty. It goes when the hand has understood.
- The edge of the tray is a line of light that burns down with the time, from the shoulders to the front, white, red in the last 12 s with a beat. It is the countdown one sees while looking at the work; the red clock hangs over the roll and is in the start and end views (not on an upright phone, where it would stand cut behind the title).

## The picture

`carbonSeat.js` (scene, hands, camera, words), `carbon-surface.js` (the seat's back as numbers: where a place on the flat cloth lies on the table, and what is under a finger), `carbon-cloth.js` (mold, cloth, patches, bag, finished part), `carbon-strings.js` (the threads of tacky resin), `carbon-table.js` (table, tray, roll, tools, clock, hall), `carbon-sound.js`. Assets: `assets/play/20270119/carbonSeat/`, baked by `carbon-asset.py` from the project's own seat surface and mold blocks; the finished part is the project page's own shell (`assets/carbon-seat-20261223/`).

What is seen, and where it is from:

- The mold is the project's male mold in its printed blocks with putty in the joints. It lies with its back up, because the project page says the cloth was draped over the back of the mold. The hall's concept picture (v2-B-lay.jpg) shows an open bowl instead; the page's way was kept, and the tray around it is what makes it lie "open like a tray".
- Cloth: the site's twill. A tow is drawn 6 mm wide instead of 2 mm, so that the twill reads on a phone. Dry is matt gray-black, wet is dark and glossy by the cell, from the rules' own amounts; the finished part wears the same cloth, so a spot that stayed dry or a wrinkle that was left is there in the part.
- The falling cloth sinks first and then turns down over the sides. It has no spring and never moves up.
- The roll holds the cloth back 48 mm past its place (`HELD` in the rules): who pulls right through to the front still has it on the mold, a little crooked. Let go too far to one side it says "Keep it in the middle".
- The metal top mirrors what stands on it: in its shader one ray for each point meets the hanging cloth, the two posts, the cup (where it stands at the moment) and the mold (taken as an egg), softer the farther off they are. The spreader, the shears and the patches lie flat and are not in it.
- A cloth let go too early sinks onto the mold, the cup and the table and lies there. The end: the part rises over the table, first its back with thin red rings where cloth stayed dry or a wrinkle was left (at most eight), then it turns over and shows the seat, back and forth.
- The resin's state is on the cloth itself. Wet: a clear coat like a mirror, the lamps stand in it as bright streaks with a soft edge (`soft` in `hall.mirror`: at most 0.038, above it three.js warns; at 0 they are white plates with corners). Tacky: satin, the lamps go soft, and the way of the brush stays standing in it. From about two thirds of its time on it goes dull (`DULLS`, `uHard`), cloudier and browner, until it is hard. In the cup the same: thin, pale and clear with the
  lamps in it; then the coils in which the brush sank it stay standing; then dull. The finished part is black and glossy whatever the resin was.
- Threads (`carbon-strings.js`): resin that has turned hangs in threads between the bristles and the cup, or the cloth they left; they stretch, part, and swing under the brush for a moment. None while it is wet, shorter ones when it is
  nearly hard. The rules know nothing of them. They are drawn thicker than they would be, so that a phone shows them. A thread out of the cup lies over its rim, never through its wall. The short dashes along a stroke are the ends of threads that have parted; they are gone after half a second. With less motion they are the same: they follow the hand. They are one mesh with 24 threads, one draw call, and only while one hangs.
- The hall behind the table is the approved arcade hall from the shared pictures (`light-hall.js`, place `carbon`), out of focus, its floor at its true height (`far` in carbon-table.js): machines behind the title, floor round the table while one plays. The point it is seen from lies 1.9 m farther into the room than the machine stands, or the eye would be behind the hall's wall at the start.
- The light: one lamp from the upper left, 59 degrees high, and `LAMPS` (carbon-table.js), what steel and resin mirror besides the hall: a large soft lamp, a smaller one, the lit walls, and two bars far to the sides that only the curved, wet cloth shows. `LOOK` is the shared film.
- The top is brushed steel: its grain is an AI made picture (Nano Banana 3 through Higgsfield, December 2026; `light-surface.js`, `steel-brushed`), only light and dark and relief on our own grey. It has no anisotropy: three.js bends the mirrored ray so far that a lamp on the left stood on the right of the table; lamps that are long instead give the same streak at the right place.
- Dark lines where things stand: for posts, brackets, shears and rim a picture worked out once (`floorTouch`), for the cup and the spreader, which move, a formula in the steel's shader (`uCup`, `uBlade`, `uBladeUp`).
- The brush marks in the resin (`cureSlope`): their slope is read from the picture 2.5 mm apart, and the picture has smaller ones of itself, so the marks fade with distance. Taken from one screen point to the next they broke into glittering stripes.
- Cost, beside the game before this light, bursts in turn on one busy computer: 7 % less to 3 % more at 1920x1080, 8 % more at 390x844 (3 pixels a point); 49 draw calls, 138,874 triangles; 0.33 MB more to load; about 50 MB of pictures on the graphics card (36 before), 30 on a phone.
- From the target picture were left out: scratches, stains, a beige frame, amber resin (the resin's colour tells its age), the darker yellow.

Ours, not the project's: the resin's three states and when they come; the table and its colors, the roll stand, the lamp, the clock over it, the line of light round the tray, the cup, the brush (its width is the rule's), the yellow spreader, the shears, the weighted bar on the bag's edge, the tray's shape. No vacuum pump or hose is drawn; the bag draws down by itself. While the cloth, the spreader or the bag is in the hand the brush lies across the cup, below the cloth that is pulled over it; for the bag the cup is put aside, off the film.

## The interface

The arcade's own (`interface.md`): seconds left large, under them the step (`4/11`), what the resin is now (`Resin wet`, `Resin tacky`, `Resin hard`) and, where there is room, the points; a line with one mark for each step; one word at a time; `Dip` large (red, hold) and `Next` beside it. Buttons that do nothing now stand back: Dip while a cloth is in the hand, Next until a step may be left. The old card, the dark deck and the amber are gone. Behind a result there is no clock and no hanging cloth, so that the finished part stands clear.

- `display`, `facts`, `outcome`, `react` in `carbonSeat.js`. The result says Wet through, Wrinkles, Hollows, Time left; when the resin was faster, Steps and Bag "Not on", with "The resin got hard first."
- The first instruction comes when the frame's Go has gone (`GONE`), and comes back after 4 s without progress.
- Own style (`CSS`): on an upright phone the lower part holds two buttons only, so it is lower and opaque (the machine's yellow would shine through brown), and the machine's foot fades into it (`mist`). On the smallest phones (under 376 px wide or 600 px high) the word stands at the lower edge of the picture, on the machine's front, so that the seat begins right under the plates. On a tablet held upright the figure stands 22 px lower. Buttons that stand back are dark, not see-through: over the light table the red one was pink.
- On a phone lying down the seat stands between the plates and the row at the top; under 800 px width that would leave too little, so there it begins below the row.
- On a computer the seat stands right of the figure: no word, plate or button lies on its outline in any step (checked row by row). Two things in motion do pass under them: the cloth while it is pulled over (it is wider than the free part), and the ends of the bag's bar in the last moment. The machine's own red button is away while one plays, for Next stands there.

## Hands

Controls: mouse or finger: brush, pull, smooth; the pot is the cup on the table or the button Dip (D); Next (N) when a step may be left. The hand starts over the cup, so the brush stands in the resin until the first touch. Keys: arrows move and brush (900 mm/s at the first touch, 1,500 after 0.12 s, `KEYS`: at the old 900, and 620 with a cloth, somebody who has only the keys never sealed the seat in time), Space holds a cloth, Enter starts, P pauses; whoever touched the keyboard last reads the words with its keys (`KEYED`: "Hold Space and pull"). The brush never points at the eye (`SEEN`): over the front edge it was a red blob. On a phone the brush works 44 px above the finger. Less motion: camera and finished part stand still, the rules are the same.

A hand may let go and press again between two pictures of a slow computer. The rules still get one step at the place where it let go and one step with the hand up (`gone` in `hands`); before, the last stretch was lost, and a cloth
that asks for a hand that has been free stayed on the roll.

**The run that once stopped.** One whole run of `carbon-browser.cjs` with the mouse stopped at the second cloth, neither sealed nor set. It was the check's own hand: it stood at the cup with Dip held when the cloth, which goes on
soaking by itself, passed the share that ends the step. The step changed to the bag, Dip was off, and the check waited for a full brush until the resin had set and its 90 s were over. Seen again in the rules in 1 of 6 seeds. The
check now stops waiting when the step changes. A visitor was never caught there: the button lets go by itself and the word says "Pull the bag over".

## Checks

`carbon-core.test.mjs`, `carbon-surface.test.mjs`; `carbon-browser.cjs` (real mouse, finger and keys, every state at thirteen window and type sizes with nothing cut or covered and nothing standing on the seat's outline, the cup or the bar where it is held, the first move after a real press on Start, the resin's three states on the plate and in the cloth's material, less motion, left alone, four visits; it waits until the camera stands, and the runs by mouse and by keys must end sealed; the choice at four sizes, the resin's looks and threads by its age, to let go and press again between two pictures); `carbon-visitors.cjs` (the two people of `carbon-players.mjs` with real mouse, finger and keys); `tools/studio-play-20270119/carbon-speed.cjs`; films `carbon-film.cjs` with `carbon-film-player.js`. The film's hand is real input (mouse, or one finger), stepped picture by picture, and nothing is cut.

The system's pointer is hidden wherever the brush or the spreader stands for it, also while one presses; over the cloth, the patches and the bag it is a hand.

## Measured on this computer (29 December 2026, with the arcade's interface and the hall, other work running all the time, the processor at 97 to 100 %)

48 draw calls and 161,376 triangles in a picture at 1440x900, 48 and 160,256 at 390x844 (at the end of a run; one more while a thread hangs). 1,268 KB from the hall to the start screen as served here, the frame's own files, type and the hall's picture (71 KB) included, texts not packed.

The demo player with the fast resin, three windows of 10 s one after another for each size, the processor at 97 to 100 % from other work. The resin turns in the second window, so the coils and the threads are in the second and the third:

- 1440x900: median 6.9 ms a picture (the screen's rate), 95 % under 7.1 ms, 1 of 4,314 over 34 ms, own work 0.7 to 0.9 ms. Four times slower: median 6.9 ms, 95 % under 7.1 ms, 3 of 4,226 over 34 ms (the worst 76 ms), own work 3.4 to 4.2 ms.
- 390x844 at two pixels a point: median 6.9 ms, 95 % under 7.0 ms, none of 4,323 over 34 ms, own work 0.8 to 0.9 ms. Four times slower: median 6.9 ms, 95 % under 7.1 ms, 3 of 4,187 over 34 ms (the worst 111 ms), own work 3.8 to 4.5 ms.

Earlier windows of the same day, with the slow resin, were worse four times slower (own work up to 6.7 ms, 95 % up to 13.9 ms, 3 of 5,256 over 34 ms on the phone's size): the other work on the computer moves these numbers more than the resin does.

The slowdown is the browser's and does not slow the graphics; no real phone was measured. Left behind: one texture and one program after the first play of all, nothing more after the next three.
