# STRETCH GOAL: pull it, bank it before it snaps (rules)

Key `materialTest`. `play/20270119/stretch-core.js`, tests `tools/play-tests/stretch-core.test.mjs`, the simulated players and the search by brute force
`tools/play-tests/stretch-people.mjs` (`table`, `habits`, `signs`, `duel`, `single`). The scene is `play/20270119/materialTest.js` with `stretch-machine`, `-focus`, `-samples`, `-screen`, `-crank` and `-sound.js`; tests `tools/play-tests/stretch-core.test.mjs` and `stretch-browser.cjs`.

A game. No number in it is a measurement, a result or a limit of the project's materials, and none may be shown with a unit.

## The game

Five samples, one after the other. Turn the crank: the sample gets longer and the points run, the last bit worth most. Bank at any moment and the points are safe. If it
snaps first, that sample's points are gone, the rest stays. After a bank the machine pulls on by itself until it snaps, so one sees how close it was: that half second is the best of the game.

| | what it does |
|---|---|
| pace | fast turns heat the multiplier (x1 to x3) but the haste weakens the sample (14 to 36 %); it goes out again in about a second |
| evenness | an uneven crank gets little multiplier and counts as haste |
| easing off | the multiplier fades slowly (4 s), the haste quickly (0.7 s): so **fast first, gentle at the end** |
| a rest | the haste goes, the load on the curve drops, the sample creeps on a little by itself (at 45° most) and still earns; the multiplier goes. At the very edge the creep alone can finish it |
| daring | banked at 80, 90, 96 % of the way: x1.3 Good nerve, x1.6 Close call, x2 Hair's breadth. In the first 0.16 s of the tear itself: x2.5 Last thread |
| streak | each daring bank in a row adds x0.25 for the next (to x2). A safe bank adds nothing, a snap ends it |
| gold line | on the last sample only, at a fixed place on the curve: banked beyond it, the **whole score doubles**. Reaching it is a matter of patience: 74 % at an even slow pace, 5 % at a hasty one. Whoever goes on for more puts the doubling at stake |
| clock | 16 s for each sample, from its first turn; the last three are rung, then it is banked as it is |

| round | sample | curve on the screen | what to watch | its nature |
|---|---|---|---|---|
| 1 | Fabric MD | bends early, then climbs | single threads go, faster and faster; a pale line opens across the weave | kindest: never very short |
| 2 | LDPE film | shoots up, gives way, runs level | a neck forms and runs; near the end a second waist in it. No threads, hardly a sound | of the four that are pulled it hates haste most |
| 3 | Fabric 45° | soft, flattens | the strip narrows, a waist | creeps most |
| 4 | Fabric TD | as MD, a little lower | the same signs, later and closer together | warns late |
| 5 | Bamboo rod, bent | straight up, then down in steps | cracks, each one a jolt that weakens it for a moment | gold line |

**Signs.** Four things tell how far gone it is, and only these may be shown or sounded (`tells`): `thin` (what one sees of the material; stays), `sag` (the curve bends over), `voice` (the
sound and the trembling) and the threads. The last three follow the strain of this moment, so they quiet down when one eases off. Every sign begins a little earlier or later than usual
and ends at its own strength, drawn anew for each sample; one early thread now and then means nothing. So one sign alone misleads, together they are good to a few percent. **Never show
or hint at anything under `sample.hidden`**, and write no warning in words: reading the sample is the game.

**The scale of light** shows `strained(state)`: up to 0.6 by the length alone, from there what the four signs say together (green, yellow from 0.62, red from `RED` = 0.85). It sinks when one eases off, as the strain does (checked: on the median within 0.02 of the truth's own fall).
It knows no more than the eye, so it errs by a few percent. It used to show points; a sample could snap with the scale half green, which taught a newcomer the wrong thing. It does not play the game for anybody: see the last lines of Players.

## What is true and what is made up

| | |
|---|---|
| published | the five materials and their names; 100 mm between the jaws; the 73.37 mm span; that film necks and stays clear; that rods were loaded past failure; the kind of each curve (page, charts) |
| textbook | drawn polymers break earlier when pulled fast; creep and stress relaxation; a woven fabric is soft and shears at 45° |
| made up | **every breaking point.** In the project's tests all 22 fabric specimens still carried their load when the test stopped at 20 mm, and seven of eight films reached three times their length. So here no fabric ever breaks before 20 mm (tested), the film breaks because a game needs it to |
| made up | **the whitening.** The project's record says the film stayed clear. The game shows it milky where it necks and white in the last waist, and gives a broken yarn a pale end, because a player must see it at a glance |
| made up | crank, clock, points, threads, sounds, waist, every number in the core. The machine of the project has no crank: ours belongs to the arcade machine in front of it, not to the tester |

The curve has no numbers, no axis names with units and no word like "measured". It must not be drawn over or beside the project's own charts.

## Input, one per step

`{ grip, hold, bank }`, all optional. `bank: button.hit()`; only its going down counts, and one held from before does nothing. With nothing pulled yet it raises `early`.

- `grip`: the angle in rad of finger or mouse about the crank's middle (`Math.atan2`), given as long as the finger is down; leave it out when it is up. Either way round pulls. Rubbing to and fro does
  not. The core smooths it: 30 readings a second play like 120. Within about 14 px of the middle give the last angle again.
- `hold`: true while the crank's hub or the key is held: starts at pace 0.7 and speeds up to 1.7 within 2.6 s, so short presses are gentle and a long one is daring. A good player does as well with it as by circling (tested).

| | phone, upright | phone on its side | computer |
|---|---|---|---|
| **Crank** (`hud.custom`, `right`): a disc of the interface's dark glass with a red ring; its hub is the hold button (Enter when it has the focus) | 47 % of the width, 186 px at most | 158 px, lower right corner | 222 units, lower right corner |
| **Bank** (`hud.button`, `left`, `main`) | the big button, under the left thumb | lower left corner | Space, or a click |
| keys | | | hold ArrowRight or D, Space banks |

Once a finger is down on the ring, `input.drag` keeps it: it may wander anywhere. A finger that goes down on the hub holds; if it then circles outside the hub (more than 0.3 rad), pass `grip` instead of `hold`.
Two fingers at once must work (circle and Bank). With the mouse alone one lets go first and then clicks Bank: that costs a little multiplier, nothing else, because letting go is nearly always safe. (Tried with a real mouse, two games: a second from the crank to Bank, none of ten samples went on the way, but as the haste goes out meanwhile hardly a bank is a close call. Space while holding is the way to dare.)
Until the first turn a dotted arrow runs round the wheel; the hub says "Hold". Name for a screen reader: "Crank". Only two controls; no slider.

## What the scene reads

`state.phase` with `state.since` (s): `ready` (in the grips, waiting; the clock starts by itself after 8 s) · `pull` · `tear` (0.16 s, a bank still counts) · `reveal` (banked, the machine pulls on by itself, 0.3 to 1 s) ·
`broken` (1.05 s, look at it) · `swap` (0.8 s, next sample) · then `ready`. Controls answer all the time.

`pose(state)`, once a picture, everything in mm of the tour's model, heights over the bench:

| | |
|---|---|
| `kind`, `material`, `next` | `fabric`, `film` or `rod`; the key; during `swap` the key of the one coming in |
| `lift` | the crosshead's way from its start: up, or down for the rod (then add `NOSE_DOWN` of the tour's setup file, the way until the nose touches). In `swap` it goes back by itself |
| `there`, `coming` | 1 to 0 the old sample leaves (from the jaws to the front, 46 mm, as the tour does), 0 to 1 the new one comes in |
| `length`, `at`, `side` | between the jaws; where along it (0 low, 1 high) and from which edge it will go. `at` shows only through the signs |
| `opening` | 0 to 1 how far the tear has run across |
| `lower`, `upper`, `gap` | heights of the two free ends once it has parted; each half stays in its jaw and is as long as from there to its end. For the rod only `gap`, how far its halves stand apart along it |
| `pale`, `waist` | 0 to 1: the light line across fabric at `at`; the waist (already in `outline`) |
| `threads` | `{ gone, age, at, across, long }`: a tuft at height `at`, `across` -1 to 1 (at 1 or -1 on the edge), about `6 * long` mm out, springs up within 0.1 s |
| `bow`, `fold`, `crack` | exactly what `rodProfile()` of `project-model-tour-materialTest-shapes-20261227.js` takes; the torn fibres are in the tour's rig file |
| `shake`, `crank` | 0 to 0.5 trembling, 1 at the snap; the crank's angle |

`outline(state, 160, out)`: height above the lower jaw (mm) and width as a share of the strip as cut (25.25 mm fabric; the film as `FILM.width` of the tour's shapes file), 161 rows. The film without its waist is the tour's film to the last digit (checked), so its
look can be taken over as it is: clear, no white, no whitening. `view: (s) => [s.crank.angle], angles: [0]` is enough for interpolation; draw the rest from the state.

`state.curve`: `[along, up, along, up, ...]`, 30 points a second, both as shares of the drawing (0 to 1.1 up). `sample.gold` is the gold line's place along it. The point where it was banked is `results.at(-1).stretch`.
`sample.pot` running points, `sample.times` the multiplier, `sample.clock` seconds left, `state.streak`, `state.score` (banked, whole), `state.results`. `result(state)` and `words(end)` for `outcome`.
The bot shows itself off at `demo: { skill: 0.8 }`; it goes by `tells` alone.

## The scene

**Set** (`stretch-machine.js`). The machine of the hall (`striker()` in `hall/hall_gc.py`, `hall-v7.blend`): red board, lit blue panel, sign, the tall scale of light with its lamp, two posts with crank and button. The tester is the project page's own
model (`ctx.models.detail('materialTest')`) at 1.55 times its size, as in the hall; its parts are merged by material and by what moves together, and the jaws are parted into halves so that they open and close for a sample. The grips' nickel and the bending kit's steels are neutral greys here.
Two things belong to the arcade's machine and not to the project's tester: a **slim scale of light** close to the sample (`near()`; the light it throws on the sample is a real one, `strain`), and the **carriage** (`stretch-carriage.js`): a post on a rail with two arms. Between two samples it comes from the left,
takes both halves by their ends, goes, and comes back with the next strip in its clips; for round 5 it takes the grips and brings the bending kit on its plates. Nothing moves in the change that it does not hold (tested to 0.01 mm). From afar the smallest parts are not drawn and the carriage throws no shadow (`fine`, `small`).

**The hall** (`stretch-hall.js`, since 29 December from the pictures all games share, `light-hall.js`): `stretch`, from the player's eye close to the sample, softened once more by a disc of 1.1°, and `stretch-far`, from where one stands at the start, sharp. They lie on the walls, floor and roof of the hall's box, so the hall
moves rightly when the camera does, and come out of the film (`FILM`) as they went in; close by they have a third less colour. (`hall-round.py`, `stretch-hall.json` and `assets/play/20270126/stretch/` are the earlier pair, no longer asked for.)

**The light.** One film for everything (`FILM`: white 1.6, contrast 0.15; the lens gives it once, at its end). One lamp with shadows, little light from all round, and a room for the metals: the hall paler and darker than it is, and panels of the machine's own: one bright upright strip with a paler one round it, an edge light, one overhead. A bright strip between
dark walls is what makes a round bar look like steel; more lamps make it grey. The bending kit has the project page's own steel colours again (from its photograph; it had been lighter, bluish greys) and fine grinding lines from one small picture of chance numbers (`grinding`; faint, and with 1.7 times the mirrored hall, else this dark steel looks like stained wood): along the bar, slantwise on the blocks, round the discs. The joints under the blocks are
dark, the bar's upper edge is a line of light, the bellows are dark down in each fold with a line of light on its edge. No wear: no stains, scratches or chips. At the start the plinth is mirrored in the polished floor (`place`, painted, turned to the eye's place).
Close by, only what stands in the picture throws a shadow (`around`).

**Samples** (`stretch-samples.js`), all from `outline` and `pose`: fabric is drawn yarn by yarn in the shader (20 across the strip); a yarn that goes leaves its lane open and lifts three loose ends towards the player, pale at the tip; at 45° the lanes shear into a trellis and the tear runs aslant. Each strip carries its name in white marker as the project's own
specimens do (MD-1, 45°-1, TD-1, LDPE-1). Film is clear with dark edges and highlights; it turns milky at its running shoulders and white in the second waist (`uWarn`, from `pose.waist`, which begins with the signs and not before). The rod is the tour's own bending and break with longer splinters and a few chips, turned 40° to the player.

**The start screen: the machine has its own place** (`stands()`, `standing()`, `stead()`, `stood()`). Nothing of it lies behind the name, the sentence, the keys, START or the plates at the top, at any size. What is on the screen is asked where it stands (where it will stand, while it still slides in); the machine is known by six boxes
(`OUTLINE`: plinth, board, bench and wheel, sign, scale, lamp); the largest size is taken at which they fit between the words, as near the middle as goes. So it moves by itself when a best score comes onto the screen or the window changes. On a lying screen the camera stays where the hall's picture was taken (1.05 m to the right, 4.4 m before
the machine): half a metre further it would stand behind the hall's right wall. On an upright phone the sentence is a narrow column at the left, just over START, and the machine stands beside it down to the button: 261 instead of 185 px high at 360x640, 209 at 320x568, the same with a best score over START, whose plate is narrower here. The rules for that are in `stretch-crank.js` (`.k-stretch.tall`).

**Camera.** One long shot, no cuts. `wide()` for the start (if the words cannot be read) and the result: the whole machine, 16° from the right, on an upright phone 8° from the left (from the right the hall's wall fills a third of it); the machine fills the height of the picture, and hall and key light are brighter there (`uGain`, `lampAt`), because the interface's shade before the start lies over them. `close()` for play: from the tester's open side (yaw 101), 0.45 m from the strip, so that it is 140 to 165 px wide on a computer and 100 to 120 px on a phone, the
hall behind and the column at the right edge; the rod from yaw 76. The nearer the sample is to going (`tense`, from the scale) the nearer the camera comes; with the film the picture follows its neck, with cloth the yarns that have gone. Everything is worked out in pixels of the free part of the picture (`hud.free()`).

**The lens** (`stretch-focus.js`). The hall's softness is in its pictures (a disc of 1.1°) and the lens adds a little; the start picture is sharp and softens as the camera goes near. Layer 0 (sample, grips, screen) is drawn straight to the canvas; layer 1 (`m.hall`, `m.body` while near) goes to a half float picture of at most 0.9 million pixels with its depth, is blurred
and laid under the sharp group. `await lens.warm()` compiles it before the start screen; where the device cannot draw to half float it goes on without.

**The break is told slowly** (`SLOW`): the scene, not the rules, runs at 0.13 of the speed for 0.62 s after `snap`, then catches up; `tear` itself is not slowed, so a bank that lands in it still counts and nothing lags behind the hand. A lost sample lights scale and lamp in
one swell of red; before that the lamp itself glows softly while the scale is red (its light stays off the hall: on the black bellows it looked brown) (no flicker: nothing here flashes more than once). Reduced motion: no slow telling, no push in, no trembling; the camera cuts from start to play.

**The machine's screen** (`stretch-screen.js`) stands left of the sample: on its foot, on a phone on an arm under the plates and the words that flash. So on an upright phone everything that is read is at the left and what one plays with at the right (`fx` 0.68, the rod 0.64), and the slim scale comes out from the column to the very edge of the picture (`reachOf`). Where the free height is under about 150 px the screen gets smaller while it only draws its line (`slim`), so that a word that flashes has room above it. It is never over the sample, the crank or a word (tested at every size). No numbers, no names of axes. Before the first turn it says the sample's name and its hint (never under 15 px); a first visitor's first sample says "Hold to pull / Bank before it snaps."
Then the white line with its dot, the gold line in round 5; at a bank a green tick, grey to where it snapped, a red cross there. On a phone the count of the start stands right of it, over the sample (`.rh.tall .call` in the crank's `CSS`).

**The first ten seconds.** 3-2-1 with the fabric in the grips, "Hold to pull. Bank before it snaps." on the screen, the arrow round the crank. The first quarter turn moves the crosshead and the dot, points run at once, the scale climbs. 2.5 s: "Steady hands". 3 to 4 s: the first yarn lifts with a tick, the strip begins to hum, the scale turns yellow and the word
"Bank it" is said once (until this visitor has banked once, and again after a snap until a second one is banked: who waited for the word lost the other four; there is no ring round the button). 5 s: more yarns, the curve leans over, the camera comes near, red. Bank: thump, bell, "0.3 s to spare" when it has parted; the machine pulls on, half a second, the strip parts, the ends whip apart; the carriage takes them and brings the film, 2 to 2.6 s after the button.
Bank pressed with nothing pulled: "Pull first", and the arrow round the crank again.

**The interface** (A, `display`): pulling `{ big: pot, plate: ['Sample', '1/5'], glass: 'x2.4' }`, once something is banked `glass: ['x2.4', 'Safe 1,900']` (what a snap cannot take; not on an upright phone, where it would lie over the sample), in the last three seconds `'Last 3 s'`; otherwise the total, called so once there is one; while the next sample comes in the plate already counts it and the screen shows its name. `hud.lamps({ count: 5 })`: one for each sample, `hit` for a snap; hidden during the count. Pause: Banked, Snapped, Safe. Result: a row for each sample with what it brought (under 380 px without the word of its daring),
the best one marked. The scale is spread over the part of it that is in the picture; at the result it shows 1 - exp(-(score / 6000)^0.6), so that a first score lights a good part of it.

| event | sound (all synthesized) | word (`flash`) and picture |
|---|---|---|
| `start` | ratchet of the crank from here on: one click each 30° | |
| `hotter` {times} | `good`, rate 1, 1.12, 1.26, 1.4 | none: the plate shows it |
| `steady` | `good`, soft | "Steady hands", once a run (the event comes again after every break in the rhythm) |
| `cooled` | nothing | |
| `early` | `clunk`, soft | "Pull first", the arrow round the wheel for 1.6 s |
| `neck` | a soft rubbery gulp | the film's shoulders start to run |
| `creak` {strength} | short creak: fabric a dry stretch (noise, 900 Hz, 60 ms), film a thin squeak, bamboo a tick of wood; gain 0.1 + 0.5 strength | |
| `thread` {at, across, after} | pluck, 1.6 to 2.4 kHz, 40 ms, higher for each | the tuft flicks out |
| `crack` | crack of wood, noise 300 Hz to 3 kHz, 70 ms, louder each time | a splinter, the curve falls a step, a jolt |
| `gold` | rising bell | "Gold line"; the line lights up |
| `bell` {left} | `bell` | the clock on the display |
| `time` | `clunk` | "Time" |
| `tear` | rip begins: noise sweeping up, 0.16 s | the opening runs from `side` |
| `bank` {points, dare, word, series} | `clunk`, then `good` by daring | word and factor: "Close call x1.6"; the points jump to the total |
| `double` | three bells, the total counts up | "Doubled!" |
| `snap` {banked, spare, lost} | loud crack; film whips | banked: "0.4 s to spare" (`spare`, seconds at an even pace, a time of the game); else "Snapped", the points fall |
| `round`, `over` | whirr of the crosshead going back during `swap` | the next name |

One running voice: a hum whose pitch goes with `sample.voice` (110 to 330 Hz, roughness 0 to 0.6, silent below 0.05), for the film an octave higher and at a third of the loudness.

## Measured (29 December 2026, headless Chrome, RTX 5080; other programs kept the processor at 98 to 100 % all the time)

| | |
|---|---|
| the new light against the old (same places, 1920x1080, side by side in one browser) | no difference to be measured, the rod, the cheapest place (0.4 ms), included. No material may be in both groups of the lens (what is drawn into its picture and what goes straight onto the screen), nor on one mesh and on instances: three.js then looks for its program anew twice in every picture, which was a tenth of the whole; draw calls 82 to 86 as before at start and end, 4 to 8 fewer while one plays |
| in one picture | at most 89 draw calls at eight sizes from 360x640 to 1920x1080 (a whole game counted picture by picture by the graphics card's own commands; the browser test holds it under 90); 110,960 triangles at 1440x900, 115,920 on the phone's size |
| first load beyond the room | 976 KB as served here, texts not packed; the shared hall pictures make it 121 KB more (239 KB against 118; on phones 118 KB) |
| 1440x900 | one run of 10 s: median 6.9 ms, 95 % 7.0, 99 % 7.3, worst 13.9 ms, none over 34 ms |
| 390x844 at twice the pixels | median 6.9 ms, 95 % 7.1, 99 % 7.4, worst 20.8 ms, none over 34 ms |
| processor four times slower | 1440x900: median 13.8 ms, 95 % 20.8, 99 % 27.6, worst 69.5 (3 of 916 over 34 ms); 390x844: median 13.9, 95 % 20.9, 99 % 34.8, worst 62.1 (12 of 768 over 34 ms). With this load the outliers say little |
| opened and left four times | after the first time nothing more stays (1 texture, 2 programs, the frame's) |

**Film.** `stretch-film.cjs desk|phone out.mp4 [folder for single pictures]`: exact time, real mouse, keys and thumbs, the sample named in `SKIP` left out, sound through the same code. `stretch-film-player.js` says what the hand wants; `DRY=1` only plays and lists the times.

No real phone has been measured. `stretch-speed.cjs [runs] [desk|phone]`, `stretch-speed.cjs bytes`.

## Players

300 seeds for the good player's details, 180 for the table; a real finger going round (uneven within a turn, drifting), or the button; delay, one wrong guess for each sample, moments of not looking.

| player | mean score | snaps of 5 | doubled | run, s | first bank, s |
|---|---|---|---|---|---|
| reckless: always as fast as it goes, looks up late | 5,300 | 2.2 | 0 % | 30 | 4 |
| hesitant: stops at every sign, banks when it gets worse, 0.4 s late | 7,400 | 0.2 | 17 % | 67 | 9 |
| first try with the button, 0.35 s | 10,900 | 0.7 | 64 % | 42 | 5 |
| third try, 0.3 s | 14,000 | 0.8 | 60 % | 50 | 7 |
| good, 0.25 s | 16,200 | 0.9 | 69 % | 51 | 6 |
| expert, 0.2 s | 20,400 | 0.5 | 72 % | 51 | 6 |
| looks at nothing but the scale, holds the button, 0.4 s late: banks at yellow (0.70) | 4,300 | 0 | 0 % | 30 | |
| the same, just under red (0.84) | 9,700 | 0.6 | 0 % | 31 | |
| the same, deep in the red (0.93) | 1,800 | 4.4 | 1 % | 31 | |

(The run's seconds are the core's; 3-2-1 adds two.) The good one: 40 % of the banks are close calls, 27 % a hair's breadth; nearly two banks in a run with less than half a second to spare; one in four runs has a bank in the tear itself.

**Habits, by brute force** (no delay, a perfect hand, 60 seeds): the same pace and the same length every time reaches 7,200 at best (54 settings, six paces by nine lengths); a length of its own for each sample 7,400; a fixed number of points 6,900; rests in a
fixed beat 5,400; letting the clock bank 4,500. Always early (length 0.4) 1,800, always late (0.85) 2,800, bank at the first thread 2,700. On the same samples the best habit beats a first try in 22 % of the runs, a good player in 7 %.
**One sign alone**, read perfectly and without delay: thin 7,700, threads 8,600, the sound 14,900, the curve 15,100. **All signs** 19,400 at one pace, 22,500 fast first and then easing off.

They are models of people, not people. To make it easier or harder change `low` of the samples (how much luck), `HEAT` (what haste costs) or `GOLD` first.
