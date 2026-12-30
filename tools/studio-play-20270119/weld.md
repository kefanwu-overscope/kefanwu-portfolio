# weld: TIG MASTER

The rules first; the scene that is built on them is at the end ("The scene").

`play/20270119/weld-core.js`, tests in `tools/play-tests/weld-core.test.mjs`. Two separate pieces, a gap, a tack at each end; the visitor closes the seam with the
current, the torch and the filler rod at the same time. It is a game. No number in it is a setting, a material, a measurement or a result of the project, and none is
shown: the result is words.

## The model

- **Heat.** Each piece is 80 x 18.2 mm of sheet, 2.4 mm thick, in cells of 1 mm (coarser away from the joint) and two layers, the face and the root. The arc is a moving
  Gaussian spot on the face; heat is conducted along, across and down, lost to the air, and taken and given back by melting. The two pieces pass heat to each other
  only where metal joins them. The current has to come down because the pieces warm up: their heat evens out over the sheet in about 6 s (`SOAK`), and at the far end
  it has nowhere to go. Steel evens out far more slowly; that one time is squeezed so that it happens within a seam.
- **Pool.** Where the face is melted. Its width on either piece is where the temperature between two cells passes the melting point, so it changes smoothly.
- **Bead.** The rod's metal goes into the pool's leading edge, the pool levels itself, and what lies at a station when it sets is the bead there. Height is metal over width,
  after the gap is filled as deep as the edges melted. A dab begins a ripple; a rod held in makes fine ones.
- **The ring** (`s.ring`: x, lit, row, best, coins, grade). It stands where the next coin belongs, `PITCH` 2.25 mm on from the last ring (not from the torch, or a hand that stops a little short every
  time piles the coins up). It is lit while the pool is 3.7 to 5.9 mm wide, the torch within 1.7 mm and the last coin 0.3 s old. A tap then is a coin of `grade` 1, or 2 when the pool is in its best range and the
  torch within 0.85 mm; a tap at another time is grade 0 and ends the row. Going past a ring ends the row too, and a ring never waits on a hole. One sign so tells all three hands what to do: bring
  the torch in, let the pool fill it (that is the current), tap.
- **Joined** (`fused`): both edges melted at least 0.45 of the thickness down, and metal in the gap. Otherwise the pieces stay two.

What goes wrong, and from what:

| fault | cause in the model |
|---|---|
| `COLD`, `SIDE` | neither edge, or only one, melted deep enough: little current, haste, or the torch beside the joint |
| `BARE` | edges melted, no metal in the gap; the face sinks |
| `HOLE` | the root is melted wider than its surface tension holds, for too long; worse the warmer the piece is |
| `UNDERCUT`, `WIDE` | hot and short of metal; hot or slow |
| `TALL`, `LUMP` | too much rod for the pool; rod fed where the pool is under 2.8 mm wide (it melts in if a pool comes over it for a while) |
| `DIP` | the tungsten met the metal: a heaped pool, or an arc length given too short. The arc is out for 0.55 s and restless for 3.5 s |

## Where the numbers come from

Every constant has its origin beside it in the file: *textbook* or *chosen*.

- **Textbook, round figures for plain steel:** conductivity, heat held, melting range and melting heat, loss to air, arc volts, the share of a TIG arc's power that goes into the work,
  arc length about one tungsten diameter, about 1 A per 0.001 in of sheet, a reaction time of 0.25 s.
- **Published on the site:** only looks. Straw, bronze, purple, blue and grey of the heat colours are `OXIDE` in `project-model-tour-steering-20261221.js`,
  whose own notes call the weld's look illustrative; the bare, pale blue and last grey stops are ours.
  Nothing published gives a weld setting, so nothing here is quoted as one.
- **Heat colours:** the textbook's oven colours (straw about 225, brown 265, purple 280, blue 300, pale blue 330°C, grey above 370) hold for minutes of heat. For a few seconds they
  need more; the table is moved up by the usual time-temperature trade (20 + log hours, 10 minutes to 3 s), about 70 to 85°C. This is an approximation. The colours
  leave out 0.6 of the evened-out warmth (`COLOUR_LESS`), because the squeezed time would otherwise turn both pieces blue all over. For the look the steps were then spread wider still (`TINT`), so that they
  lie beside the bead as soft bands, as in the tour's weld, and not as a thin line round it. No temperature can be read from them.
- **Chosen for play:** everything else: sizes, 72 mm at 3 mm/s, dab size, windows, forgiveness. Forgiveness is: 5 easy seconds, a pool that is already too wide takes up to a third less heat over the first
  half of the seam (`KIND`), a second tap within 0.3 s counts little (`SOON`), and the hand lifts by itself over a high coin (`LIFTS`), but not while the rod is held in.

## Input, one per step

`{ x, y, current, arc, rod, gap }`: `x` mm along the seam (0 to 72), `y` mm across it (negative piece A, positive piece B), `current` 0 to 1, `arc` true while the torch is held down,
`rod` true while the rod button is pressed (short press = one dab, longer = it feeds on), `gap` arc length in mm or leave it out (automatic). Anything missing stays as it was.
The rules smooth the hand, pull small misses across the seam towards the joint, let a finger leave the glass for 0.6 s, and keep one early dab waiting for the pool.

| | phone, portrait | computer | keyboard |
|---|---|---|---|
| torch | right thumb, **relative** drag, 0.30 mm per px along, 0.05 across (`PHONE`); arc on while it touches | mouse, **relative** too: any first press strikes the arc at the start, and it stays on | arrows, `DESK.keyAlong`, `keyAcross`; first Space strikes |
| current | fader, left thumb; stays where it is left | wheel 0.05 a notch, or W / S, 0.25 a second | W / S, 0.18 a second; it also eases by itself, see "Keys alone" |
| rod | button beside it; tap about every 3/4 s | left button or Space | Space |

The slider opens at `DEFAULT_CURRENT`. One left thumb can serve both slider and rod: the current needs a touch every few seconds only. The seam runs best along the
phone's long side, with the torch's thumb beside the seam and not on it.

Three pointers at once are the scene's job; the rules only see one input a step.

## What the scene reads

- `fillStations(s, out)`: 144 stations, 0.5 mm apart (`STATION_X`), 16 numbers each = 4 RGBA texels: height, width, mid, ripple | rough, fused, liquid, hole | now, peakA, peakB, lump |
  undercut, sag, seen, fault. Crests of the ripples at whole numbers of `ripple`; bow them back at the middle. Draw no bead where `seen` is 0, keep the gap open
  where `fused` is 0 (the metal then lies on one side or on top), a real opening where `hole` is 1.
- `fillPlate(s, out)`: 80 x 22 cells (`PLATE_X`, `PLATE_Y`; add half of `GAP` on each side), temperature now and colour temperature, °C. `tintColour` and `glowColour` turn them into linear
  colour; look them up per pixel from the interpolated temperature, not per vertex, or the bands smear. Pieces drawn larger than 18.2 mm go on in the last cell's colour.
- `s.pool`: on, width, a and b (its reach on either piece), front, back, length, root, depth, height, sag (0 to 1: hanging), hot (0 to 1 is right), joined.
- `s.torch`: x, y, gap, on, power (W, for light and sound only), jitter, out, dips. `s.rod`: down, feeding, x (where it goes in), dabs, lumps.
- `s.phase` ready, weld, cool, done; `s.cue` one of `CUES` (words of ours, at most five; the frame may change them); `s.good` seconds of doing all three right.
- `s.score`: what the seam laid so far is worth and the longest row of coins (24 give all of its 1000), for a running counter; `result(s).score` adds evenness and speed (0 to 10000, all chosen).
  The running counter can fall: a hole, or a stretch that is melted again, takes its share back until it has set. 10000 itself is hardly to be reached, because evenness
  and speed pull against each other.
- `s.events`: what happened in this very step (`EVENTS`: strike, out, dab, lump, touch, warn, hole, first, streak, end, done), each with x. Read it after **every** step: a frame often
  makes two, and the next step empties it.
- Before the first strike the state is `ready` and time does not run, but steps count: after 120 s of steps without an arc the run ends by itself (`READY_S`). Step only from the
  moment the visitor may play, not behind a start screen or a countdown. Reading for 30 s first changes nothing in the play (tested).
- After the end go on calling `step`: the steel cools, the result stays. `result(s)`: ok, score, word, tip, code, fused, even, joined, dips, faults, time. Show word and tip.
  The seam may be drawn flat or folded into a corner: y is the distance from the corner along either piece.

## Can a person do it

`player(profile)` sees 0.25 s late, misses by thumb pixels, and has one left thumb for slider and rod. 24 runs each, with the thumb's way of 0.30 mm a pixel (at 0.22 a good hand with 8 px thumbs did better, but had to take two new grips on an upright phone):

| player | joined well | seam fused | a good 4 mm within 10 s | score |
|---|---|---|---|---|
| first visit (does what the cue says, does not look at the ring) | 67% | 90% | 96% | 6800 |
| skill 0 / 0.5 / 1 | 0 / 75 / 100% | 26 / 98 / 100% | 75 / 100 / 100% | 1600 / 7800 / 8600 |
| good, but 8 px thumbs and 0.35 s reaction | 92% | 99% | 100% | 8200 |
| good, slider never touched | 29% | 88% | 100% | 7200 |
| good, rod held for good / no rod | 50 / 0% | 98 / 5% | 63 / 0% | 5900 / 300 |

A second kind of player knows nothing and only does what the picture says: it goes to the ring, taps when it is lit, turns the current while the word stands, 0.3 s late and 0.35 mm beside
(the test "The ring teaches it", 10 runs): all joined well, 8078 to 8905, 25 coins or so in a row. The same one that never turns the current burned through every time (4100 to 5700).
With 0.45 s, 0.6 mm and a slow answer to the words it was about half to four fifths of 12 runs; one that needs a second and a half for every coin seldom gets through in the 60 s.

### Keys alone

An arrow key knows only on and off. Until 2026-12-29 the held key went at 2.6 mm/s and half as fast near each ring, and whoever let it go to tap or to press S stood still over a pool that went on heating:
a newcomer made of numbers (`tools/play-tests/weld-keys.mjs`, each reaction about 0.35 s late, 8 % of the taps forgotten) who does one thing at a time burned through in 13 of 15 runs. Now a hand on the
keys is helped (`KEYS`, `byKeys`, `greenOf`, `suits` in weld-core.js), one on a mouse or on glass is not:

- a press of the arrow takes the torch to the ring at 3.2 mm/s and rests there, also when the key is let go before; held, it goes on from ring to ring, slowly where the coin was not laid yet;
- the green range follows the pace of the hand as well as the pool's width, which answers late; S and W turn slower once the current is on the good side;
- with neither S nor W down the current eases toward the green range, 0.015 a second. That is a little: who never turns it still fails in half of the runs or more.

| on the keys, 0.35 s late | joined | score, middle | current never turned |
|---|---|---|---|
| one thing at a time (60 runs) | 52 of 60 | 6750 | 40 % joined |
| taps and turns while the arrow is held (60) | 54 of 60 | 7930 | 60 % joined |
| never lets the arrow go (25) | 25 of 25 | 8050 | 88 % joined |

At 0.5 s late the first of them joins 6 of 25 and the others all: one thing at a time and half a second late is too slow for the 60 s. In the page, with real keys and the words on the screen
(`weld-browser.cjs newkeys`): 4 of 5 (6173 to 7359 points) and 4 of 5 (6937 to 9034). The help is on while the torch was last moved with an arrow key (`hand.keys`); a nudge of the mouse takes it back until
the next arrow, and W or S beside a mouse turn the current as they always did. The checks with the mouse and with three fingers end with the same time and the same points as before, to the last figure.

The warning (`hot` or `slow`) stood 1.1 to 6.6 s before the first hole in every such run. These are players made of numbers, not people.

**A weak spot.** The current must come down from where the slider opens, but it need not come down all the way along. The ring's follower that sets it once to 0.4 or 0.45 after 6 s and never touches it
again joined well in 12 of 12 runs, with about the same score; at 0.5 in 5 of 12, at 0.55 and 0.6 in none. A block of copper beside the middle of the seam, which takes a quarter of the heat there, was tried
against this and taken out again: it cancelled the heat that builds up, so that leaving the slider alone became easier and an average hand worse.

## Checked

Spreading spot within 4% and moving source (Rosenthal, thin plate) within 10% of the textbook; heat and metal conserved; 200 s of junk input and ten minutes after the end without NaN; same seed, same run,
also after a round trip through JSON. 14,000 to 20,000 steps a second here while other work was running; 60 are needed.
Not checked: a real phone and a real hand.

# The scene

`weld.js` (hands, camera, words), `weld-place.js` (where the rules' numbers stand in the picture; no three.js), `weld-shade.js` (heat, colours, bead and pool in the shader), `weld-work.js` (the
two pieces), `weld-tools.js` (torch, rod, arc, sparks), `weld-ring.js` (the ring, the burst and the count of the coins), `weld-booth.js` (bench and what is behind it), `weld-controls.js` (the thumb that carries the torch, the teeth of the bead), `weld-sound.js`. Tests:
`weld-place.test.mjs`, `weld-browser.cjs`. Films: `weld-film.cjs`, `weld-film-page.js`.

## What is shown, and what is not true to size

- **The work is the steering rack's mount** as published (`steering-parts.glb`, `mat_steel_part_16`): its plate with two holes and one of the two tabs that are welded to it. The published file is one
  closed shell, and here two separate pieces have to become one, so both are built from its measured outline (`TAB`, `HOLES`, `PART`), not loaded. The second tab stands at the far side
  without a bead. The seam lies where the tour's lies.
- The mount is drawn 2.457 times its size against the rules' millimetres, so that its corner holds the 72 mm seam; across the seam the rules' millimetres are drawn 1.8 times
  (`ACROSS`), or the bead would be a thread. The tour's torch is 0.62 of its size, its tungsten longer and thicker, the filler rod thicker: at true size the cup hides the pool.
- **Invented:** the bench with its holes, the two blocks under the plate, the light, the tacks' places, the gap, the way right to left (a right hand holds the torch, and the finished
  bead lies in the open behind it). Nothing on the screen says what the parts are made of, which machine it is, or gives a current in amperes.
- The bead, its ripples, the pool, undercut, holes and colours are the rules' own stations and cells, read by the shader; only two things are drawn calmer than they are laid: the ends of a run of metal are
  rounded, and height, middle line and width are smoothed over a few stations. Each coin is a rounded crescent as in the tour's bead; its straw, bronze and blue are drawn, not worked out. So is the crater in which the last pool sets, and the valleys between the coins are
  looked at over a fifth of a millimetre, or they were black hairlines. Beyond the ends of the rules' sheet the heat goes round the last cell in a half circle.
- Behind the bench: the approved hall from the shared pictures (`light-hall.js`, place `weld`), out of focus. One looks out of the machine into the hall; which part stands there is `TURN` in `weld-booth.js`.

## The light

- **The arc is the light of the scene.** While it burns the key light, the sky, what the steel mirrors, the hall and the bead's own light go down to the shares in `DARK` (weld.js; `LIT` is what they are without it),
  eased by `flood` (up in about 0.15 s, down in 0.3 s; a tack counts half). The arc's jitter stays in the small plate at its foot and never reaches the whole picture: from one picture to the next the
  picture's mean light changes by 0.05 % at the median and 0.6 % at most while it burns. With reduced motion the smoke stands still and is thinner.
- When the finished piece is turned to the lamps, key light and mirrored hall go down by 30 % (`rest` in `weld.js`), else the bare plate stands there white like paper.
- Its light on the pieces is a formula in their shader (`weld-shade.js`): blue-white (0.70, 0.87, 1.0; no lilac), bright near by, falling off, a streak across the grain. The shades of cup, handle and rod are formulas too:
  wedges on the flat faces that run away from the arc along the way torch and rod lean. No second shadow picture is drawn; so they fall on the plate and the tab only, not on the bench.
- The bead and the pool keep the light in which the approved bead was made (`envMap` of their own), so its ripples, straw, bronze and blue are the same; everything else mirrors the hall and two long lamps (`LAMPS`).
- What stands on the bench has its dark line (`floorTouch`); inside the holes it is dark.
- The brushed grain of the plate, the tab and the bench is an AI made picture (Nano Banana 3 through Higgsfield, December 2026; `light-surface.js`, `steel-brushed`). On the mount it is only light and dark and a fine relief on the
  model's own steel: shape, colour and holes are the project's. To leave it out, take away the `brushed.dress` line in weld.js.
- From the target picture were left out: scratches and wear, sparks, lilac light.
- Cost, beside the game before this light, bursts in turn on one busy computer: with the arc burning 1 to 5 % more at 1920x1080 (the old game against itself: 0 to 2 %; single short runs gave up to 11 %), not more at 390x844 (3 pixels a point). 20 draw calls and 46,732 triangles
  a picture (30 and 67,718 before: the torch no longer throws a shadow of its own into the lamps' shadow picture). 0.30 MB more to load, 1,357 KB in all to the start screen. Pictures on the graphics card: about 139 MB (123 before), about 75 of them the published torch; the hall's picture is taken
  half as wide (`half: true`), out of focus nobody can tell.

## Course

Start screen: the tab hangs apart above the plate. During 3, 2, 1 it is set down and gets its two tacks, the camera leans in, torch and rod come. Then the rules. While the arc burns the
hall and its lamps step back (the seam stays clear). When the arc is out for good the tools leave, and the piece turns slowly with its bead in clean light, 17 degrees to either side; every fault
stays where it was made. With less movement asked for nothing is lowered, nothing turns and nothing travels.

## Controls as built

- Phone: the frame's fader Current, its button Rod, its pad Torch. The pad gives places on the plate, the torch wants the way the thumb goes, so the thumb is heard on the pad's element here
  (`createHands`) and the pad only shows the mark: the drag is relative and may leave the plate; the thumb may also hold anywhere on the picture. A lifted thumb keeps the arc for 0.6 s, which is what a
  new grip needs: 3 grips upright, 2 on a phone that lies. Three fingers at once work (tested with real touches). Three at once all the time is too much for two thumbs, so the current stays where it is
  left and only wants a touch every few seconds.
- Computer: the first press anywhere strikes the arc at the start of the seam. From then on the torch goes with the hand's movement and not with the pointer's place: a still hand is a still torch, wherever
  the pointer stands. The rest of the seam is always laid over the way that is left to the hand (`MOUSE`), so it reaches the end from any place. Each press feeds the rod, also on the interface; while
  the arc burns the ring and the rod's button let the mouse through (`is-welding`), and the wheel is the current. Or arrows, Space, W and S. (Before, the torch stood where the pointer was: the camera went after it and
  it ran 36 mm by itself in 1.6 s.)
- Inside the ring the hand on the mouse or on glass goes half as fast (`STICKY`), so that the torch comes to rest there. A hand on the keys is taken to the ring ("Keys alone").
- The slider's lowest place still burns (`COLDEST`): at nothing the arc went out, and the word was to hold the torch.
- The bracket on the ring (two green lines on the fader) goes with what the pool needs now (`best` in weld.js), so nobody has to know a number. It always agrees with the words.
- One short word at a time, from 0.85 s after Go. The ring says "Good" only while no other word stands. The first three coins are led by the hand (fill, tap, on to the next ring), after that a word comes only while something is wrong, and it says how: "Too hot: wheel down",
  "press S" or "slide down", after the hands that play. Who starts with Enter plays with keys, so the very first word already names Space. A root that sags, a touch and a hole make the word red. A word
  stands at least 0.7 s (`READ`); too hot and too cold go as soon as the current stands in the bracket, because the metal follows only slowly, and who went on turning until the word fell silent went too far.
- White arrowheads on the plate beside the gap show where the torch goes: during the first three coins, and later whenever the torch has been left behind the ring for 1.2 s (`way` in weld-ring.js).
- The run ends after 60 s. The last 15 s stand beside the score.
- A press shorter than a step still feeds the rod once (`hand.tap`). A second finger that comes and goes on the picture does not take the arc from the thumb on the plate (`hand.thumb`).
- Rows of 5, 10, 15, 20 and 24 have their word, every coin its count and a note that climbs.
- Upright phones see the seam aslant, so that it uses the height of the picture and a dozen coins stay in view behind the torch.

## The interface

Version A of the frame (`interface.md`); nothing of the old deck is left. Upper left the score and the share of the seam that is joined (`Bead 57%`); the bead itself in 40 teeth, lower left or, on a phone,
under the plates: white joined and clean, orange joined with a fault, red burned through or passed and still open. It fills from the right, as the seam in the picture does (`beadOf`). The smallest phones
(`tight`) go without the teeth, and the picture gets their room. Result: the score, then joined, even bead, longest row, and the time or how much burned through. Pause: score, bead, longest row. A touch says what to do about it ("Touched: less rod", "The tip touched the metal"). They are values of the game.
While the arc burns the lights go down and the bead keeps its colours, as in the chosen design. On the start screen the rod is away: it lay across the title.
Each of the three camera views is fitted to the free part of its own state (`frame`): fitted all at once to whichever part was free, the picture jumped at the result.
`weld-browser.cjs sizes` goes through every state at twelve sizes and also holds that nothing of the interface lies on the pool or on the bead behind it.

## Measured on this computer (29 December 2026, with the arcade's interface and the hall, other work running all the time; minutes later the processor stood at 97 to 100 %)

(Before the new light; its own costs: "The light". Then 29 draw calls, 67,716 triangles, 1,025 KB from the hall to the start screen, texts not packed.)

- 1440x900: median 6.9 ms a picture (the screen's rate), 95 % under 7.1 ms, none of 2,306 over 34 ms, own work 0.7 ms.
- 390x844 at two pixels a point, the processor four times slower: median 6.9 ms, 95 % under 7.1 ms in the better pass and 13.8 ms in the other, one of 2,226 over 34 ms, own work 2.8 ms.

The slowdown is the browser's and does not slow the graphics; no real phone was measured. In busier hours before, single pictures were much slower (up to 2.8 s, 324 ms of it the page's own work); two of the slow moments
belonged to the game: the strike of the arc, and a coin's number, which is now written once before the play.

Left behind: one texture and one program after the first play of all, nothing more after the second and third.
