# The LiDAR scanner's tour (files dated 20261223; built 2026-12-24)

`project-model-tour-scanner-20261223.js` holds the beats, `project-model-tour-scanner-rig-20261223.js` moves the model,
`project-model-tour-scanner-parts-20261223.js` lists the package's parts by group (`parts.mjs` writes it). It runs on the shared engine and
renderer of 2026-12-21 and draws its beam and wedge with `project-model-tour-toolkit-20261223.js`, its live calibration and live scan with
`project-model-tour-scanner-live-20261224.js` (numbers: `project-model-tour-scanner-scan-20261224.js`). Thirteen beats, 120 s:
Design (nine) and Fabrication (four). The staging, the views, the times and the choice of words from the page are the agents' work.

| Beat | What happens |
|---|---|
| Result | From the cover the scanner opens along the ways its parts come off: top frame back and up, side plates back and out, gantry forward, box back. It closes the same way |
| Goal | A cardboard ring comes to 300 mm before the sensor; the beam stands on its rim, falls through a gap, stands on the rim again |
| Servo pan/tilt | The concept the gantry replaced: the head turns 12 degrees and the beam swings with it. Then the gantry: the head straight again, the carriage moves and the beam stays parallel to itself |
| Gantry transmission | Both lead screws turn and their nuts lift the gantry; the belt takes the carriage across |
| Homing | Down to the height switch, named Y, then left to the across switch, named X, as the sentence names them; then the beam, at the origin |
| Circuit | The machine's own electrical parts lie down on a plane, the boards join them, the wires grow net by net from the supply on; pulses run and the motors turn. The red cap goes down: the motors' supply goes grey and they stand, the controller goes on stepping. Everything goes back to its place |
| Calibration | A flat card steps away along a rule. At each stop the error plot over it (below it on a phone) gets that distance's two marks: the error before calibration comes up, the one after it drops from there to its own place |
| Integrated scan | The carriage crosses, the gantry steps up, the carriage crosses back, from low to high. The scan's picture grows beside it: its newest cell is always where the beam is. The first rows are slow, the rest run |
| Reconstruction | The same scene goes on: the scanner leaves, the view turns to the ring as the sensor saw it, and the cells melt into the smoothed picture |
| Frame | Close by, the left tower comes down on the base with its clamp and switches and is bolted; its clear side plate comes from behind and is screwed to the clamp. The right side the same, then rods and lead screws; the gantry comes down on the lead screws' ends and they wind it down as they turn. Top clamps, clear top frame, supply and stop |
| Tolerance | The carriage slows towards both ends of its travel (added drag; the axis runs normally); over the two horizontal rods their lines, further apart at the right end (seen from the front), and a dimension at each end, "+0.8 mm" at the wider one; the 0.8 mm is the owner's, the drawn gap exaggerates it |
| Electronics | The boards and their wires, already joined, go into the blue box, the back plate and its fan close it, copper foil goes round the outside, the box is set down behind the supply and screwed; the sensor's sleeve comes out of it |
| Status | Homing once more, a pass across, and back to frame 0 |

## Recorded, read from photographs, schematic

- **From the project's CAD or records:** the shape and place of the printed parts, sheets, rods, screws and motors; the travel of both axes;
  the switches as the origin, height first; the ring at 300 mm; the emergency stop cutting the motors; the wrapped box (the owner, 2026-12-23).
- **From the photographs** (looked at, not published): the look of every part (`tools/scanner-20261223/README.md`), the ring's outline, its
  tape and stem, the driver's, the controller's and the converter's look.
- **Schematic, no claim:**
  - The beam is a plain thin line: the sensor's light cannot be seen. A beam that meets nothing is drawn 74 mm past the ring and ends there;
    that end means nothing.
  - The head turns by 12 degrees, a little more than the ten the page gives; the wedge has no other meaning, and its
    straight side stops short of the card so that its number stands clear. "Origin" is marked a little before the sensor, where the beam leaves
    from once both switches are pressed. ">10°" and "Origin" are
    not taken from the page word for word; "Y" and "X" at the two switches are the page's names of the axes.
  - The scan's rows and cells, their times, the card with its two feet and the rule: see the next section.
  - The lead screws' 8 mm of lift a turn and the stop cap's 4 mm are assumed. The fans stand still.
  - The two rods, about 0.8 mm further apart at the right end (owner, 2026-12-27; it only adds drag and does not affect use): which of the two is out is not known. The drawn lines are out by 14 mm over 242 mm, far more than printed
    parts are, and the model's own rods stay parallel under them. The carriage's slowing towards each end stands for the added
    resistance the page names; no such movement was recorded.
  - The order in which the frame and the box go together, the ways the parts take, how far a screw turns, and that the foil goes on as three
    folded sheets. Every screw the model has as one comes with the part it goes through, started in its hole, and is turned home when that part
    is in its place; the supply and the stop have no screws of their own in the model, and none are shown. The gantry goes on from above, before the
    top clamps, because the model leaves no other way. Pieces are shown finished: nothing is printed, cut or folded to shape, and nothing says who did a step (the scanner is a team's).
  - The electronics: see "The circuit".

## The live calibration and the live scan

The owner's request of 2026-12-24: no pasted picture on the stage; "I am scanning live now, and the picture comes out live". The two published figures
stay as they are in the page's gallery (`assets/scanner-live-2.webp`, `assets/scanner-live-6.webp`). `figures.py` reads them and writes the data module;
`figures.py --check` reads them again and compares, `figures.py --beside out.png` draws the reading beside the original.

- **The live cells are NOT the scanner's raw readings.** The raw readings were not found. The cells are the published reconstruction, its colours read
  back to levels of the figure's own colour scale (viridis, 48 by 47 patches), sampled at a coarse raster of 16 rows by 26. **The row and column
  counts, the order of the first cell and the times are schematic**; that the scan starts low and goes back and forth, a step up after each
  crossing, is the firmware's. No count of readings, no height and no unit is written on the stage. The finished picture is the published surface
  itself, drawn between the patches; it adds nothing the figure does not show.
- **Its shape:** the figure stretches its horizontal axis about 1.24 times against its vertical one. Here both have the same scale, from the
  figure's own axes (131 by 158 mm), so the ring is as round as the real one.
- **Left and right:** seen from the scanner's side, the picture lies on the ring's outline the way it is drawn (overlap 0.69) and less well turned over (0.63);
  the bent spoke decides it. The dark shape is 4 to 5 mm wider than the card all round: the light's spot.
- **The ring stands where the picture has it:** 81.5 mm above and 69 mm beside the corner at which the scan starts. For that the live scan has its own copy of the
  ring (`OBJECT` in the rig, `object.*.glb.gz`) on a stem 25 mm longer; the earlier beat keeps the ring it had. The stem's length is not measured.
- Past the ring the beam goes on as a faint line, the more so the farther the reading: also a sign, not a measured length. While the first rows are
  slow a thin line joins the beam's end and its cell.
- **The errors** are the 14 pairs of marks of the published plot, read to about 0.3 of a per cent. The published plot sets each "before" mark at the distance
  the uncalibrated sensor reported, and its "after" mark at the true one; here both stand at the true distance, under each other. The marks before
  calibration are hollow, those after it blue; the dashed line is the 3 % of the sentence beside it, from 30 cm on. The card's stops are the plot's distances,
  true to scale along the rule; the rule is 61 cm long, so the last two stops are past its end. The card's size, its feet, the rule and the times are
  schematic.
- **Room.** On a wide stage the plot's axis lies along the rule, over the card (the view is nearly square to it, a little from above, and has no
  perspective), and the scan's picture stands at the model's right: smaller while it is made, so that the ring and the beam are large, and at its full
  size when it is done. On a phone the scene is above and the picture below, and the plot's key stands under its axis, where the card's line does not pass; on a
  stage under 330 px high the plot is over the rule and the scan's picture beside the scene.
- **The scan's view** (126 degrees round, from the scanner's side) keeps the ring and the beam's last part clear of the crossing motor in every row, and
  left and right as in the picture.
- **The cardboard's grain** (rig, `grain`: soft clouds, fibres and flecks in the shader) is a drawn finish after the look of the real card, not a scan of it.

## The files

- `assets/model-tour/scanner-20261223/`: the ring, the card and the rule in one file, the live scan's ring and the electronics' boards each in another (26, 18
  and 23 KB), asked for after the first picture. `kits.mjs` makes them from the pieces of `tools/scanner-20261223/`. If they do not come, their beats run without them.
- `assets/editorial/scanner-20261223/` (`tools/scanner-20261223/cover.cjs`), `assets/detail-drawing-scanner-20261224/` (its `provenance.json`): the cover and
  the arrival's drawing. The homepage card's frames and its drawing come from the same model by `tools/home-models-20261224/` (`projects/scanner/`). `?story=classic` keeps the earlier model, cover,
  frames and drawing.

## The circuit

`project-model-tour-scanner-circuit-20261224.js` holds the electronics as the tour shows them: the hole and screw positions of the boards, 31 nets
as wires, and three layouts (`layout('box' | 'wide' | 'tall')`): inside the box, laid out on a plane on a wide stage, and the same on a phone in
rows. `project-model-tour-scanner-circuit-beat-20261224.js` is the beat of 15 s that uses it.

- **Parts.** `terminals`, `converter`, `controller`, `driver_1` to `driver_3`, `links_1` to `links_3`, `fuse_1` to `fuse_3` (pieces of the file), `wire_<net>` for
  every net and `pulses` (made in the page). The supply, the stop, its fuse holder, the three motors, the sensor, the two switches and the push button are the machine's own (`LAID_NODES`).
- **Channels.** `laid` 0 to 1: the machine's own parts go to the plane, each picked up, carried and put down so that none meets another. `circuit`: the
  seconds on which boards (from 0.8) and nets (1.3 to 6.1, windows in `NETS`) come. `plane`: how much of the plane's own parts is there. `live` 1 to 0: the
  motors' supply goes grey from the stop on, then the coils. `level`: the direction leads change once. `pulseX`, `pulseY`, `data`: mm the pulses have run.
  `turnX`, `turnY`: turns of the motors on the plane. At rest (`CIRCUIT_REST`) nothing of this shows, and the boards follow `box` into their box.
- **Names on the plane.** Seven on a wide stage, five on a phone; four in a phone's window under 680 px high, where the stop's name would run into the supply's (the
  sentence names the stop). They are words of the page.
- **Size.** With them the tour has 249 parts of the 253 one tour may have (package 183, card pieces 11, the live scan's ring 5, boards 18, wires 31, pulses 1).
  Triangles drawn: about 477,000 on the plane and 467,000 with the open box, from 458,000. The boards' file is 23 KB, from 39; the two modules add 17 KB (brotli) of code.
- **From the owner's wiring drawing, the report and the program:** which terminal goes to which, and the colours but for the sensor's two data leads (a photograph:
  green and white). Driver 1 runs the left Y motor, 2 the right one, 3 the X motor (by pin number). The stop is in the motors' supply only:
  the converter and the controller stay live, and STEP goes on.
- **Schematic, no claim:**
  - Where the parts lie on the plane, that the drivers stand in the order 2, 3, 1 there (so that their leads do not cross), the order in which the nets
    grow, the way every wire runs, on the plane and in the box, and how thick it is.
  - The whole layout inside the box, and that the boards are stuck to its front wall.
  - The mini breadboard under the controller; the size of the converter; the three small fuse holders and where they are; the capacitors' and the heat sinks' size.
  - The pulses' length, number and speed and the speed of the motors: a real step is far too fast to see.
  - The second wire of the start button and of the two switches: taken to 3.3 V in red, as the published wiring drawing has it. The published program reads as if it were at ground; the page says neither.
    No voltage is named there.
  - The black button on the box is taken to be the start button.
- **Not shown:** the mains and earth wires, both fans, the two servos and their leads. Inside the box also the USB lead, the motors' and the two switches'
  leads and the supply's own (`supply_fuse`, `fuse_stop`): they run outside it.

## What it asked of the shared files

- `rig.reshape` (renderer): a rig may write the points of a part of the package (the belt, the sleeves, the servos' leads, screws that share a
  part, and the foil's sheets while their top laps stand up). `{ changed(pose), write(pose, position, rest, normal) }`; `write` returns false at rest, which puts the package's own points back.
  A part that is written gets arrays of its own first: a package's file keeps equal arrays once, so two parts may share one.
- A view that is fitted to parts now takes a part's own turn and place in the package into account; the other tours' parts have none.
- A part that is away is not brought back by a beat's `clear`.
- `right: true` in a tool's `room` (renderer): on a wide stage its panel stands at the model's right, not between the words and the model. Without it
  nothing changes.
- `clear` with `dissolve: true` (renderer): the machine goes and comes as a grain of its own material round the circuit beat, and so do the pieces of
  the two making beats: nothing is ever seen through on its way in. The veil's own pass draws such a part with the same holes, so it keeps its shade
  in front of whitened parts and what is seen between its grains stays whitened.
- The drawing tools' own sample (`toolkit-samples/scanner.js`) names the earlier model it was drawn on.
- `framing.scanner` in `studio-inspector.js` (1.033): the cover's framing, though this model is a little wider.

## Checks

    node --test tools/room-tests/model-tour-scanner.test.mjs tools/room-tests/model-tour-scanner-live.test.mjs tools/room-tests/model-tour-scanner-circuit.test.mjs tools/room-tests/scanner-card.test.mjs
    python tools/model-tour/scanner-tour/figures.py --check                 (needs Pillow and numpy)
    node --test tools/hero-tests/model-tour-scanner.test.cjs                 (needs PLAYWRIGHT_MODULE and Chrome)
    node tools/model-tour/scanner-tour/clearance.mjs --step 0.1             (minutes: every part against every other, in every beat)
    node tools/model-tour/scanner-tour/clearance.mjs --step 0.5 --beats result --control
    [SCANNER_PHONE=1] node tools/model-tour/scanner-tour/clearance.mjs --step 0.05 --beats circuit [--control-wire]
    SHEET=5 STAGE=1 node tools/model-tour/scanner-tour/shoot.cjs <out dir> 1486x750,390x844 0
    node tools/model-tour/scanner-tour/play.cjs 1486x750                    (real time: every frame's time, and the bytes)
