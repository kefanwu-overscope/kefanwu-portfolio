# HOT SEAT (`seat`): notes

Sheet metal in its order: cut the blank along its line, find an order of bends that goes, weld the hip, measure. Four parts: bracket, channel, tray, the Mk.7 seat. One clock; each part adds its seconds.

| | |
|---|---|
| goal | the seat stands before the clock is empty |
| cut | hold = faster, let go = slower. Too slow burns wide, too fast does not go through: the arc is lost and the torch goes back. The torch does not stay on the line by itself: the hose draws it aside, a corner pushes it outward, the more the faster. More than 4 mm beside the line the edge is ragged, at 8 mm the arc is lost: 1 s, and the mark stays. Steer with the arrows, the mouse, the left thumb. The mouse: wherever it lies when the arc strikes is the middle, from there it carries the torch one to one, pressed or not |
| bend | arrows or a tap on the drawing pick the line, F or Flip lays the sheet over, hold closes the press, let go at the angle. The sheet springs back: go a little past it |
| wrong | too far, the wrong way up: 3 s, and 1 s more each time. A flange that is in the way meets the punch, the ram, the die, the bed or the other flange; one sees where, it is opened again, 5 s, and the words say which comes first ("Lips before sides") |
| gained | a perfect bend gives 1 s, a cut that never left its line 2 s. Three good things in a row count twice (points and seconds), six three times; a slip ends the chain. The last ten seconds tick |
| help | after two bends too far (one on the first part) the stop of the machine is set for that line |
| weld | only the seat: the torch along the hip's seam |
| points | cut 400 a part, a bend 30 to 100 by its angle, times the chain, 300 a finished part, 15 a second left, weld 300 |

## What is the project's and what is ours

- The seat is the published model (`assets/model-tour/seat-mk7-20261224/`): its panels, holes, lines and angles, its metal, its hip bead, drawn by the page's own code. `seat-shape.mjs --check` holds the flat outline against the published file, `seat-bead.mjs --check` the bead (byte slices of the published package).
- **The order of bends is worked out by us** from that shape and from the tools of our own press brake (`seat-orders.mjs`). It is not the order of the shop, and no word in the game says so.
- Bracket, channel and tray are practice parts of our own. Nobody built them for this project.
- The press brake, its tools, the turntable are ours, without a maker's name. The plasma table, its hold-downs and the torch are the published ones; the welding torch is the published one of the steering tour.
- Seconds, speeds, springback, tolerances and points are chosen for play. They are not results.
- Not said anywhere: how thick the sheet is, what the pad is made of, how the formed rims were made. The rims are only there on the finished seat; at the brake the edges are plain.
- 5052-H32 may be named; the game does not need it. The hip is welded: that is the project's.

## Which orders go

`node tools/studio-play-20270119/seat-orders.mjs [part] [--why]` tries every line in every state that can be reached, with the right side up. A pair of lines (left and right) is one line and one press after the other.

| part | lines | orders that go | states without a way on |
|---|---|---|---|
| bracket | 2 | 2 of 2 | 0 |
| channel | 3 | 3 of 6 (lips before sides) | 2 |
| tray | 4 | 3 of 24 | 9 |
| seat | 9 | 3,402 of 362,880 | 426 of 512 reached states |

On the seat: wing lips, hip lips and ears before the wings, hip lips before the hips, arch lips before the arches, everything but the head tab before the pan. The order in `seat-parts.js` stays free of clashes with every bend up to 2.5 degrees off (`seat-core.test.mjs`).

## Files

| file | what |
|---|---|
| `seat-core.js` | the rules and the clock, no picture |
| `seat-fold.js` | where every panel stands, how the sheet lies in the brake, what meets what |
| `seat-parts.js`, `seat-shape.js` | the parts; the seat's flat shape, made by `seat-shape.mjs` |
| `seat-mesh.js`, `seat-table.js`, `seat-brake.js`, `seat-show.js` | the sheets, the plasma table, the press brake, the turntable with the weld |
| `seat-hands.js`, `seat-sound.js`, `seat.js` | hands and drawing, sounds, the game |
| `assets/play/20270204/seat/` | the bead's slices and their list |
| `assets/play/20270204/music/seat-*` | "Press Time", our own (`music/scores/seat.mjs`): E dorian, 120 beats a minute, 60 s; base 80, drive 64 kbit/s |

## Tests

    node --test tools/play-tests/seat-core.test.mjs
    node tools/play-tests/seat-browser.cjs [keys|mouse|thumbs|clash|sizes|speed]
    node tools/play-tests/seat-people.mjs 40

Measured (40 runs each, a delay of 0.22 s, keys on or off; the first two know an order that goes):

| player | done | parts | seconds left | off the line |
|---|---|---|---|---|
| practised | 38 | 4.0 | 18.5 | 1.2 |
| middling | 4 | 3.0 | 0.7 | 1.1 |
| first time | 0 | 1.9 | 0 | 2.4 |
| every key held down | 0 | 1.0 | 0 | 0 |

Hands off the steering, at a good pace, the torch leaves the line 1.8, 2.6, 3.1 and 6.9 times in the four parts (before: once, once, twice, nine times, for nothing). A mouse that lies still: 1.4, 1.9, 1.9 and 5.0 times, never a clean cut; a practised hand on the mouse 0 to 0.6 times. The hands on the mouse are numbers too, nobody has been measured.

One computer, headless Chrome. Frames (`speed`): 6.9 ms in the middle, 95 in 100 within 7.0 ms at 1440x900; at 390x844 with the processor four times slower 7.0 ms, 14 ms while bending, the longest 103 ms where the first cut begins. Loading at 25 Mbit/s with nothing kept (`load-measure.cjs`): the start screen after 0.9 s, 0.97 MB in 36 requests. The game's own files: 1.43 MB with the music.

These players are programs. Nobody has played it, nobody has heard it, no real phone has shown it.

## At the join

Its machine stands at the right wall between BEAT THE CURE and GROWTH SPURT (`hall/halls.md`), the Mk.7 seat on its deck.
