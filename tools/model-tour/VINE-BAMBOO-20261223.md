# The vine robot's bamboo body and the heat sealer (2026-12-23)

`project-model-tour-vine-bamboo-20261223.js` draws the stick-reinforced body: a flat glossy tube with two painted yellow
lines, bamboo rods laid across both faces, two long matte strips a face over the ends of all the rods, their outer edges
closed under a bar, and the tube filled. `project-model-tour-heat-sealer-20261223.js` draws a plain white bar heat sealer, which
presses the seams of this body and of the three-chamber one, and how cloth hangs over it. Plain arrays and shader strings: no three.js,
no files to load, no engine change. Every pose is a function of one number, so any seek gives the same surface and it runs
backwards. Tests: `tools/room-tests/model-tour-vine-bamboo.test.mjs`.

Both import `bodyFrame` from `project-model-tour-vine-bodies-20261223.js`; the bamboo body also takes its cloth shader head
from `FILM_LOOKS.round(...)` (`filmHash`, `filmNoise`, `filmField`, `filmLine`, `filmSlope`, `filmStudio`, the varyings
`vFilm` and `vFilmCut`, the uniforms `uFilmSize`, `uFilmFinish`, `uFilmLight`, `uFilmSeam`). A test names them all, so a
change there that would break the picture fails here.

## How to use the bamboo body

```js
const bamboo = bambooBodyParts({ name: 'tour-vine-bamboo', frame: bodyFrame({ origin, x: [-1, 0, 0], y: [0, 0, 1], z: [0, 1, 0], unit: MM }),
  progress: (pose) => pose.channels.bamboo, floor: FLOOR, lay: (pose) => ({ to, turn, tilt }) });   // options, floor and lay may be left out
// rig.procedural: [...others, ...bamboo.parts]   three parts: the tube, `-rods` (44 copies of one rod), `-strips`
```

- Millimetres: x along the body from its mouth, z across the flat tube, y through it, front face +y. A mirrored frame is allowed.
- `BAMBOO_STAGES`: the front rods are laid one after another 0 to 0.3, the two front strips over their ends to 0.44, then four presses, 0.09 each
  (`BAMBOO_PRESSES`): `oneFar`, `oneNear`, `otherNear`, `otherFar`, each long edge in two halves, both faces' strips at once; it fills 0.8 to 1.
  `options.stages` for others. The back's rods and strips lie in place from the first, not sealed. Before they are laid, rods and strips hang over their own places (`BAMBOO.hover`, 58 and 124 mm), solid and level.
- **No seam makes itself.** A press is the bar's own clock (`BAR`, `barDown` in the bodies' module); the strip's edge is squeezed only as
  far as the bar has come down on it, and the band shows only once it has been held; the cloth between the rods goes down on the tube in the same half at the same
  time. `bambooPress(p)` says which press is on: draw the arm from that. A test runs through the presses and fails if any part of an edge moves
  or shows with no bar on it.
- `lay(pose)` puts the body on a bench: `to` its middle, `turn` round and `tilt` over, so that one long edge lies up on the bar and the
  other stays on the bench; `free` is the tilt of its other end, past the tool, which comes down to the bench rod by rod, each rod straight; `rise` lifts it a little
  while it is laid on the jaw. `bambooUnder(name, FLOOR)` gives the place for each press. For the same edge's other half it goes end for end and over, so its back is up.
- Twenty-two rods, as on the photograph: 555 mm, longer than the bar. The tour shows one edge's two presses; the other's are done while the body is out of the picture.
- The filled body is not in the tour's sample: it belongs on the robot. Its view when it comes: from the mouth's side along its row of
  rod ends, so that the last rod stands before the closed end.
- Sizes: tube about 16,100 vertices, strips about 20,000 (four strips), rods 44 instances. A part is worked out again only
  while its own stage runs. Set `deferParts: true` and `precompile: true` on the rig, as steering does: without them the
  first frame of the strips and of the sealer compiles its shader (measured: 103 ms once at full speed, 424 ms at a CPU
  4 times slower); with them the longest frame was 18 ms at full speed and 73 ms at 4 times slower (390 x 844 at 3x,
  headless Chrome, one Windows computer with its own graphics card; not a phone).

## How to use the sealer

```js
const sealer = heatSealerParts({ name: 'tour-vine-sealer', gap: 1.7, frame: bodyFrame({ origin, x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0], unit: MM }) });
// in the rig's transform:
if (sealer.has(part.name)) return sealer.place(part.name, barDown(press.clock), { shown, away, near: 330, far: 400 });   // press: chamberPress(p) or bambooPress(p)
```

- Its millimetres: x along the jaws, + toward the knob; y up; z across the jaws, + toward the side the work comes in from.
  The origin is the middle of the element, on its cloth. `gap` is how thick the work is when the jaw is down on it.
- How far down the arm is comes from the work under it, never from a channel of its own: then the bar and the seam cannot part.
  `place(...)` gives a part's transform; `shown` fades it in from white, `near` and `far` whiten it with distance from `focus`.
- Two parts, about 7,100 and 1,800 vertices. `OVER` is how cloth lies over it: level on the element's cloth, down over the clamp's
  slope and the base's front edge, and level again on the bench it stands on (`FLOOR`, 114 mm below); behind, level and down its back.
- The work goes to it past its two raised ends: it is turned while it stands clear in front, then slides in, and comes off the same
  way, or out at its open end. A test follows both bodies all the time that the sealer is there, ten times a second: no cloth goes more than 0.35 mm into the
  base or the closed arm (1.2 mm beside the bar's edge for the instant in which it comes down).
- It comes in from white once the work lies ready, stays for that body's presses, and is gone before the next thing comes: 3.0 to
  9.1 s of the three-chamber beat, 3.15 to 7.25 s of the bamboo beat.
- **Its open end** is the one away from the hinge (the owner, 2026-12-24): nothing stands in the way of cloth there, so there is no magnet or post at that
  end, and work longer than the jaws sticks out of it.

## Recorded, read from the photograph, and schematic

Recorded (the published stick body's numbers, `BODIES.stick`, and the page):
- Rods 6 mm (each drawn between 5.79 and 6.33 mm, the measured diameters), 25 mm apart, the first 12.5 mm from the mouth.
- 82 mm over the rods of the filled body. The tube, 514 mm round, stays inside the recorded limit of 571 mm.
- Single-side TPU-coated fabric; long, narrow fabric strips heat-sealed to the tube hold the rods.

From the owner (2026-12-24): the cloth between the rods was pressed down with the same bar heat sealer as every other seam, one half and then the other.

From the owner and `FABRIC.md`: only coated faces seal to each other. So the tube is coated side out (glossy) and the
strips lie coated side down (matte outside), and two strips a face run along the tube over the ends of all its rods.

Read from the project's test photograph (private; looked at, not copied):
- 22 rods on the front face; about 120 mm of each one's middle bare; the strips' inner edges straight, their outer edges a little ragged and
  nearly straight; under the strips one narrow ridge a rod wide at each rod, running on to the edge of the face, flat cloth between
  the ridges and a thin crease beside each; the bare film between two rods swelling out and mirroring them.
- The rods' length, 185 mm: from the ridges, which run the strip's whole visible height. (The published drawing's flat face, 157 mm,
  was used before; the photograph shows the rods longer.)
- Two thin yellow lines about 25 mm apart under the rods, clean on the inner side, ragged on the outer.
- Past the last rod about 15 mm of bare film, thin, crumpled and nearly flat, its corners pinched, the matte strips running to the very end.

Schematic (chosen, not recorded; say so wherever the tour's schematic parts are listed):
- The tube's 514 mm round and the boxy section it fills to: they follow from the 185 mm and the 82 mm; not measured.
- The bench is white and not drawn. The back's rods and strips are laid when it comes in, not yet sealed, and that they stay in place while it is turned over.
- As many rods on the back as on the front, and opposite them.
- The strips' width (73.5 mm) and how far they stand past the tube's edge (6 mm), where the front and back strips lie on one another.
- The end: one slack, crumpled surface that comes together half way, front and back sharing their shading there. How it was closed
  is not known, so nothing on it says how, and the last view does not look straight at it.
- The limp shape of the empty tube (its edges sway, its open mouth is two layers, the back one a little shorter), and that rods and
  strips hang over their places and come straight down.
- The order rods, strips, one long edge, the other, and which half first: not recorded. No caption or number states an order.
- The line along which the strips are pressed (110 mm from the middle, just past the rods' ends), and how the straight bar gets the cloth down between the rods:
  only the result is drawn, in the half that is in the jaws, and nothing is claimed about it.
- The flat tube's half millimetre of thickness, every ripple and crease (also the strips' while they hang free), the rods' tones and nodes, and the weave, whose
  threads are drawn wider than real ones (0.9 mm) so that a screen can show them; it fades out before it can shimmer.
- Filling: the film swells 3 mm between two rods, and the strips stay on it, nearly straight from one rod's end to the next.
- The whole sealer, and the way the work is carried to it with nobody seen. Its jaw length (400 mm, 16 in) is the recorded longest seal and its 5 mm element fits the spare part ordered; which machine
  it was is not recorded. The shape is the general look of such a bench tool, of no make, with no name, label or lettering.

Not shown, on purpose: the tube's own long seam and the band between the yellow lines, a count or number of any seam, the
owner's or anyone's hands, glue, thread, tape, glow, smoke, a lamp that lights, a temperature or a setting.

## Looking at it

In the tour's sample (`tools/model-tour/README.md`, `vine-sample/`: beats `three-chamber` and `bamboo`). `vine-bamboo/shoot.cjs` plays a small tour of its
own (`SAMPLE`, by default the round body's, `vine-bodies/sample-tour.js`) through the page's real engine, renderer and lights:

```
node tools/model-tour/vine-bamboo/shoot.cjs <out dir> 1440x900x2 round 3.2,6.6     (FULL=1 CLIP=1: device pixels, the stage only)
BACK=1 ...   every time visited twice, the second time in a jumble, and the drawings compared (without the caption)
SLOW=4 ...   played with the CPU 4 times slower; the longest frames printed
```
