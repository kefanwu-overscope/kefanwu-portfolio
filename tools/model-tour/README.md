# Model tours: provenance and gates (steering 2026-12-03, v2 2026-12-04; shared engine and vine robot: files dated 20261205, built 2026-12-04)

The guitar education kit's tour and its two assembly trials are documented in `../education-20270103/README.md`.
The LiDAR scanner's tour (files dated 20261223) has its own notes: `scanner-tour/README.md`.
The line follower's tour (files dated 20261227): `../line-follower-20261227/README.md`.
The Telecaster's tour (files dated 20270119, its frame and data 20261229; 15 steps since 2026-12-30, "Wire holes first" is Fabrication 02): `../telecaster-20261229/README.md`.
Pool Sniper's tour (files dated 20261229; 14 steps since 2026-12-30, no test-fit prototypes): `../pool-20261229/README.md`.
The FTC robot's tour, mechanism assumptions and autonomous run (20270102) are in `ftc-tour/README.md`.

## The steering tour of 2026-12-21: the opening, the Design beats, the finale

All of it is the agents' work and choice (the owner asked for a stunning steering animation, gave a free hand and kept the
white background). The words, the numbers, the FEA fields, their colours and legends, and the ripple plots are the released
ones. Fabrication's five beats are documented in their own sections. The tour ran 118.3 s: Design 50.2 s (seven beats; since 2026-12-27 126.3 s, Design 58.2 s and nine beats, next section),
then the five making beats (58.45 s) and the validation beat (9.65 s), which moved from the end of Design to the end of the tour.
One rule for every hand-over (2026-12-22): what is finished leaves by a side of the stage, not up under the page's headline,
and the next thing is on its way in before the stage is empty (or within a tenth of a second). (The two finished shafts over the
lathes do go out by the top, at the right, as the view goes down to the machine, whose head comes in at the lower left: "Between beats", below.)

| Beat | What happens | View |
| --- | --- | --- |
| Result, 10 s | From frame 0 the column comes apart along its own bent axis in the order it goes together (23 gaps, `apart`), hangs open for about a second and closes, last gap first; whole, the wheel turns to -45 degrees and stays there | one side all the way: `orbit(-57.5, 24.7)` (the cover's) to `orbit(-33, 14)`. Narrow stages: large, down the column from the wheel to the rack |
| Bends, 5.9 s | The wheel's end and the rack's end slide off along their own shafts (`aside-wheel`, `aside-rack`); the two joints and the shaft between them stay, whole; the angles are drawn | side elevation, square to the joints' plane |
| Ripple, 6.4 s | The wheel's end and the lower shaft slide back; the wheel turns -45 to 45 degrees and the plot's point with it, large beside the plots; as the plots clear, the lower shaft's two cross screws and their nuts come out beside it (`cross`) | three-quarter, slow drift |
| Displacement and stress, 5.8 and 5.6 s | Everything above the lower shaft slides off along the shaft's axis in one move, and its cross screws and nuts off the other end (`bare`), while the camera closes in on the shaft; the view stands still while a legend is read | leaned 33 degrees |
| Fatigue, 8.45 s | The two screws slide in along their axes, the nuts come on from the other side turning; then the field, drawn over the see-through shaft at its legend's own colours | level macro |
| Final hardware, 8.05 s | The camera draws back from the shaft, which lies along the stage; the rack slides onto it from one side, the bearing and its arm and then the whole column, joints to wheel, from the other (`back-*`, `REBUILD`); the two cross screws and their nuts come beside the pinion and go in once it is home (`cross`); the words and the 17.4 in after the last. As the words leave, the nuts and screws come out again, so that the next beat can take the rack off | from the car's side to level, from the front |
| Validation, 9.65 s | One pull-back from the mount just welded, which never moves; the rack comes in level from the right and settles down on it, then the rest in seven whole pieces up to the wheel, each along its own shaft and from off the stage (`ARRIVALS`, `on-*`), the two cross screws beside the pinion, and in once the lower shaft is home on it; the wheel turns once through -45 to 45 degrees; the view settles on frame 0 | `orbit(-40, -9)` to `orbit(-34, 4)` |

- **What is staged, not measured.** The gaps and the slides are staging: distances chosen for the picture, along the CAD's
  own axes (`AXES`), and no claim about the order the car is put together in. The screws and nuts are the schematic ones of
  the fatigue estimate, now four parts (a screw and its nut each); the nuts turn one way as they come on, with no claim of
  torque or thread pitch.
- **Nothing pops.** A piece is off the stage before it is hidden, moved or shown again, on every stage measured (1486x750,
  2000x1000 and 390x844); the camera's travel between two views never runs under a turning wheel but on the way home.
- **The joints have no cross.** The CAD has none, so none is drawn. In the bends view the wheel is held at -45 degrees, where
  the yokes' ears turned to the camera cover most of the gap; the angles drawn are those between the shafts, which do not
  change with the wheel.
- **The black plate** (`light.steady`, `mat_printed_part_10`): under the strips it keeps 45 % of its mirror and a small even
  lift, by as much as the strips are on, so it does not swing between black and mid grey as it turns; at rest, its own numbers.
  All eleven black printed parts share that material and follow it, in any beat that turns the strips on.
- **"Fixed" on a narrow stage** (`phoneSide` on the fixture): the side is stated, so a step straight to the stress beat shows it
  where the played tour does; worked out from the caption on screen, it depended on which of the two beats came first.
- **The highlight** (`light.sheen`) crosses the steel once in each of result, bends, ripple, hardware and the finale, and never
  runs over a coloured field. The steel keeps its published roughness; nothing rests on a surface in these beats, so there is
  no contact shadow.
- **The fine parts.** `assets/model-tour/steering-machines-20261221/steering-parts.glb.gz` (582 KB): 35 of the CAD's parts
  tessellated again from their STL exports. Flat, cylindrical, conical and toroidal faces are read back from the STL's points
  (within 0.02 mm); the yokes' forks, the wheel plate's outline and the mounts' cut-outs are free curves and stay within
  0.015 mm of the published chords. (Against the published meshes, 99 points in 100 of each part are within 0.12 mm; of the upper
  shaft, `mat_steel_part_14`, within 0.24 mm, and all of it within 0.3 mm.) No part gains a feature: the yokes have no cross pin in the CAD, so none is drawn. The
  mounts (16, 17) keep the published meshes their weld beads were made on.
- **Clearance**: `clearance-motion.cjs --beat result | bends | ripple | fea | fatigue | hardware | validation` finds no contact that is neither
  seated at frame 0 nor a working one (screws in their holes, nuts on their screws, the mount's beads). It also lists seated
  pairs that cross in clearly more places on the way than seated (the pinion in the shaft's end as the wheel turns, as before).
- Tests: `tools/room-tests/model-tour-choreography.test.mjs`.

### The opening (2026-12-28, `steering-opening-20270116`)

The owner found the first step very boring: the steering stood nearly still for half of it. It is staged anew (agent decisions); its words are the same. 10.6 s, no
`pace`, no new file. The picture before it starts, frame 0 and the poster are still the cover. (A first version, 13 s, also showed Mk.7 with its 5 degrees; the owner found that
it repeated the next step, so the opening is Mk.8 alone and Mk.7 is first seen in `freeplay`.)

| Seconds | What happens |
|---|---|
| 0.05 to 1.15 | From the cover the column springs apart along its own bent line (`open`) while the view dives to the rack; the cross screws are out before the pinion leaves the shaft |
| 1.15 to 3.8 | It goes together one part after another from the rack to the wheel (`rise`, the same offsets as `open`, so the change of group moves nothing); the view rides up and draws back. Wide stages lean the view, so the column lies across the stage; phones see it upright |
| 3.85 to 6.15 | The wheel turns to 60 degrees each way, both joints and the rack with it, all of it in the picture, while the view goes round to the driver's side |
| 5.95 to 8.4 | The view closes in on the rim; the wheel rocks through its 1 degree, "about 1°", and the rack stands still |
| 8.4 to 10.15 | The view draws back; past its 1 degree the wheel takes the rack along, its travel marked at its end |

- **True size:** the range on the dial, and the rack's arrow (its end's own travel, 4.0 in a pinion turn, less the free play). No number is counted.
- **Staged:** the gaps and the order the parts come in, the tempo of the rocking, and where in the column the play sits (as in `freeplay`, below). The wheel's 60 degrees
  are the tour's choice: the CAD's lower yokes (parts 4 and 5) meet just past that (from about 60.3 degrees), so it goes no further. 60 is not the car's steering lock.
- **Hand-over:** the last picture is Mk.8 whole from the driver's side, at rest, its marks gone; step 2 brings Mk.7 in on the same spot within a third of a second, then its dial
  and its 5 degrees, which grow to 10. That step's first swing is one, not one and a half.
- **Checks:** `clearance-motion.cjs --beat result --fps 60` and `--beat freeplay`: no new contact. `model-tour-choreography.test.mjs` has the order, the range and the end.

### A clearer order (2026-12-28, `order-20270115`)

15 steps in 159.7 s: `result` 10.6 (10.85 until `steering-opening-20270116`, above), `freeplay` 9.1, `shear` 7.7, `fixes` 14.5, `fatigue` 8.8, `fea` 9.05, `bends` 7.59, `ripple` 9.22, `made-lathe-shaft` 13.5, `made-mill-shaft` 12.55, `made-lathe-cage` 14.1, `made-weld-cage` 9, `made-weld-inserts` 8.8, `made-weld-mount` 8.6, `validation` 16.6.
`shear` is the Mk.7 half of the old beat, its Mk.8 half opens `fatigue`; `fea` holds displacement and stress; `hardware` (the rack) is gone. `fixes` is new and made from the
Mk.8 parts that were there: the lower shaft's flats with their screws, the two bearing cages, then the shaft's rack end with its bore. What the CAD draws as the
cross holes' size and the owner's as-built one differ as before; the bore carries its tolerance, not a size. The sections below tell the beats as they were before.

`made-weld-cage` (`steering-jig-20270115`) is the upper cage in its welding jig: `project-model-tour-steering-jig-20270115.js`, a function of one channel, `jig`, the
beat's own seconds (`JIG_TIMES`). The jig, the chassis tubes and the hoop are a loaded file (`JIG_KIT`); the two support tubes and the four beads are drawn by the module,
and the torch, its arc and the rod are the other welds' own, placed by `jigTorch`. While the view is close, what lies far from the cage goes into the white, so nothing
stands under the words. The next beat's hand-over leaves from this one's last view (`JIG_LEFT`). Checked at 14 poses a second with
`clearance-motion.cjs --beat made-weld-cage` and `--kits`: no part crosses another beyond its seat. Sources and what is our reading:
`tools/steering-assembly-20261223/README.md`, "The upper cage's jig".

### The two goals: free play and the sheared screws (2026-12-27, `steering-goals-20261227`)

The owner asked for both. Two Design beats more, 13.35 s together; the tour is 126.3 s (was 118.3) and Design 58.2 s in nine beats (was 50.2 in
seven); 128.8 s and 60.7 s since `steering-mk7-20270110`, 160.1 s and 87.84 s since `reading-pace-20261227`, both below. The other Design beats gave 5.35 s back: result 8.1 s (was 10; the wheel's turn at its end moved to the free-play beat), bends 5.75 (5.9),
ripple 5.4 (6.4), displacement 5.65 (5.8), stress 5.4 (5.6), fatigue 7.25 (8.45; its screws are already in from the beat before), final hardware
7.3 (8.05). Their words, numbers and fields are unchanged; every caption still has at least 4.3 s and 0.18 s a word.

**Free play** (`freeplay`, second beat, 8.2 s). From behind the wheel it rocks through 5 degrees and 10 on the Mk.7 steering, then 2 and 1 on Mk.8, while the rack stands still; a dial
over the wheel has a mark each degree. For the last two the view closes in on the wheel's top, where 1 degree can be read. Then the wheel turns on
and the rack goes with it. The channel `play` (degrees each way) is how much of the wheel's turn the rig's rack does not follow; it is 0 in every
other beat.

- Owner's facts: the goal was within 2 degrees; Mk.7 had 5 when new and 10 after approximately 40 km; Mk.8 measures about 1.
- The angles are at their true size. They are drawn as the whole range from end to end; the owner did not say whether they are that or each way.
- The two Mk.7 readings are on the Mk.7 model (next section); the labels say which car each reading is of.
- Where in the column the play sits was not said. The wheel and all its shafts rock together and the rack does not: the difference is inside the
  rack's housing, out of sight. That is a way to show it, not a finding.
- The tempo of the rocking is the tour's. How and where the play was measured was not said, so the page does not say either.

**The sheared screws** (`shear`, before the fatigue beat, 7.65 s). The Mk.7 lower shaft on its pinion, the two screws through both; opposed arrows
are the torque on the two parts, and a blue line at each screw's head side is where the screw passes from one part into the other (the bore, radius
7.94 mm). Then the screws part there and the two parts slip a little. The Mk.8 shaft takes its place; its screws come out, a flat is outlined, and the screws seat on the flats again.

- Owner's facts: on Mk.7 the two screws in the lower steering shaft sheared; Mk.8 has M4 screws and flats for them on the lower shaft.
- The Mk.7 screws' size and shape, the number of drives and the load at the failure were not said, so the cut is a plain one, the page gives no
  size and the arrows have no value.
- The flats are the CAD's own (part 11: four, 9.995 mm from the axis, 26.9 mm long) and were in the published and the fine mesh already. No mesh,
  picture or other asset was added.
- The screws are the fatigue beat's drawn ones (not in the CAD). Through the pinion they meet the edges of its 3.175 mm cross holes, as the
  assembly's own cross screws do; `clearance-motion.cjs --beat shear` allows that one pair.

### The Mk.7 steering (2026-12-27, `steering-mk7-20270110`)

The owner asked for the Mk.7 model in the Mk.7 half of both beats above. Two loaded files (`assets/model-tour/steering-mk7-20270110/`, its
`provenance.json` has the details), first in the tour's fetch order: the whole steering (24,117 triangles, 171 KB) and the lower-shaft joint, finer
(13,054 triangles, 82 KB). Both are made from the Mk.7 car's own CAD.

- **Positions** are the CAD's but for one: it leaves 41 mm between the lower shaft's end and the pinion. The rack, its mounts and the pinion are moved up
  the shaft's axis by that much, and the pinion turned so the cross holes line up.
- **Left out or simplified**: small fasteners, bearing balls, engraved letters; the bearing cage is hidden in the CAD and not shown. The universal
  joints are solid elbows in the CAD, split here into halves. The colours are the tour's.
- **Motion**: wheel and shafts turn by the wheel's angle, each about its own axis, against a still rack end. Where the play sat on Mk.7 is not known.
- **The screws are not in the CAD.** They are drawn plain at 3.175 mm, the pinion's cross hole (the shaft's are 3.334 mm); the real size is not known. They
  are cut on the bore's cylinder and the parts slip 16 degrees, half each way: illustrative.
- **One at a time**: Mk.8 is gone into the white before Mk.7 comes out of it, and back, while the camera moves. `clear` entries with `once` hold only while the
  file is on the stage; channels `mk7`, `mk7Joint`, `mk7Clear`, `mk7Slip`, `mk7Stage`. A seek waits for the file as for the machines.
- **Without the files** Mk.8 stands in for Mk.7 as before, with its own dial and shear lines, and nothing parts: marks take `needs` and `without`
  (a file's id; toolkit).
- Checks: `clearance-motion.cjs --beat freeplay | shear | fatigue` (without the files) and `--kits --beat freeplay | shear` (with them);
  `tools/room-tests/model-tour-fatigue.test.mjs`.

### The reading pace (2026-12-27, `reading-pace-20261227`)

The owner: the tour plays slightly too fast to read its words. The rule, the factors and the seconds are ours: a caption stands in full, its fades left out, for at least 1 s and a
third of a second a word (title, line and evidence). `project-model-tour-pace-20270111.js` does it where the beat list is built: a beat may carry `pace`, one factor, or
pairs `[written, played]` with a factor for each stretch between them, and every time in the beat goes through it. The times in the sections above are the written ones; `playedAt(beat, t)` gives the
played one. A beat without `pace` is the same object as before, so no other tour changes; the engine, the renderer and the toolkit are not touched.

| Beat | Written | Played | Pace | Words in full | Needed |
|---|---|---|---|---|---|
| result | 8.1 s | 10.85 s | 1 while it opens and closes, then 1.65 (only the view and the light move) | 6.4 s | 6.3 s |
| freeplay | 8.2 s | 12.55 s | 1 between the values, slower at each, so that each stands 2 s | 10.9 s | 7.3 s |
| bends | 5.75 s | 7.6 s | 1.32 | 6.7 s | 6.7 s |
| ripple | 5.4 s | 8.3 s | 1.54 | 7.4 s | 7.3 s |
| fea | 5.65 s | 5.9 s | 1.05 | 5.0 s | 5.0 s |
| stress | 5.4 s | 11.25 s | 1.5; the finished field held | 10.4 s | 10.3 s |
| shear | 7.65 s | 11.35 s | 1; the sheared and the seated screws held 2.5 s each | 10.4 s | 8.7 s |
| fatigue | 7.25 s | 12.7 s | 1.55, the finished field held, 1 out | 11.7 s | 11.7 s |
| hardware | 7.3 s | 7.3 s | none | 5.0 s | 5.0 s |
| validation | 9.65 s | 13.8 s | 1 while it is built up, then about 1.6 | 7.4 s | 7.3 s |

Design is 87.84 s (was 60.7), the tour 160.1 s (was 128.8); the making beats are as they were. In a Design beat the words now come in as the view sets off, not late in its move.
Checks: `tools/room-tests/model-tour-pace.test.mjs`.

### The clock of the other tours (2026-12-28, `reading-pace-all-20261228`)

The owner wanted the other tours as readable. They keep every number they were written with; `project-model-tour-clock-20270112.js` lists, by tour id and beat, `[[seconds into the beat, factor], ...]`: how
many seconds a written second takes there, straight between the keys, 1 at both ends, never below 1. The engine's `clockStep` is the one place that uses it to move `t`; `playedTime` and
`writtenTime` go there and back (the segments' lengths and fill, a point on the timeline, the length the page states). So `t`, `seekTime`, `timeline.duration` and every key are **written** seconds; a check that waits for the
end waits for `playedLength(timeline)`. `loadTour` adds the clock; a tour built from its module alone, and a tour that is not in the table (aura, steering, jacket), runs at its written pace.
Factors: up to 1.6 across the words; where that is not enough, a hold with a higher factor where the picture moves least, on a settled picture where there is one, else a slow fall and rise.
Checks: `tools/room-tests/model-tour-clock.test.mjs`. A caption of a tour in the table says at most 21 words, title and evidence with it: a phrase of the page's own sentence (the captions in the tables of older dates below or above are as they were then).

### The bearings and the cross screws (2026-12-23, `steering-assembly-20261223`)

The live model has fifteen more parts (`tools/steering-assembly-20261223/README.md`): two bearings in the upper cage, one in the lower
one (each an outer ring, its two shields and an inner ring), and two cross screws with their lock nuts (each nut and its nylon ring)
through the lower shaft and the pinion's shank inside it. In the tour:

- **What goes with what.** Bearing 1 travels with the upper cage, bearing 2 with the upper shaft, bearing 3 with the lower shaft, or with
  its cage where the cage comes off or on whole. The inner rings, the screws and the nuts turn with their shafts, the outer rings and
  shields stay with the cages. They are in the lists the beats use (`COLUMN_UP`, `COLUMN_DOWN`,
  `ASIDE`, `OFF_STAGE`, `ARRIVALS`, `REBUILD`), the screws and nuts in `BARE` instead of `OFF_STAGE`: the ripple beat still shows them.
- **The screws.** Each leaves along its own axis, the nut the other way, nut first; going in, the screw is home before its nut comes on.
  One explode group, `cross`, stands them just beside the shaft: a screw 44 mm out (clear of the shaft from 31), a nut 30. They are never
  seen alone, and never fade in the picture. Out of the shaft they go where the pinion they hold goes: in with the rack from off the stage
  in the final hardware beat and the finale, and away with it at the start of the shaft's lathe beat; in the displacement beat, with the
  rack long gone, off the shaft's pinion end. They are switched on and off only out there: at nine sizes from 320x568 to 2560x1080, five of
  them on both pages, every corner of their boxes is at least 490 px outside the stage at those instants; in the lathe beat the rack has them off it by
  0.83 s (looked at six sizes), before everything but the shaft is hidden at 0.995 s.
  - Ripple: the lower shaft slides back with its screws in it, and they turn with it. (The pinion they hold is not drawn there.) They start out at
    5.72 s, once the wheel is at rest, and both are out of the shaft at 6.2 s.
  - Final hardware: the pinion is home at 1.3 s, the first screw enters the shaft at 1.47 s, all are home at 2.13 s. They start out again
    at 7.4 s, as the 17.4 in and the words leave, and both screws are out of the shaft at 7.87 s, before the next beat's first frame.
  - Finale: the lower shaft is home at 2.15 s, the first screw enters it at 2.32 s, all are home at 2.98 s.

  They are always home while the wheel turns: the offsets are along the axes at rest.
- **The camera is the published one.** `rig.unframed` lists the fifteen parts and the renderer's framing skips them. Compared at every
  0.1 s of the tour at eight layouts: no difference.
- **At the start of the shaft's lathe beat** both screws are out of the shaft, so the rack leaves at once and takes them along. The Fabrication
  button, which plays from there, therefore starts on the whole steering with its two screws just beside the shaft; a step, and
  every still of reduced motion, shows the beat's hold instead. The cage takes bearing 3 along; the first move along the shaft ends a little
  sooner than it did (`APART`), so that the bearing is off the shaft's end before it goes left.
- **The leader** (every tour, in the renderer): a played beat measured its title once, while the words were still rising, so the line could start up
  to 8 px low and stay there; stepped to, the same beat had it right. What the words have still to rise is now taken off, and a played
  beat's line starts where a stepped one's does.
- **Schematic, not recorded:** the screws' heads, length and finish, the nuts, which side the heads are on, and the order everything goes together in.
  The bearings' sizes are the CAD's; their rings, shields and edges are drawn (the model's README has both lists).
- **Checks.** `clearance-motion.cjs --beat <id> --fps 60` for the ten beats from the opening to the cage's lathe and for the finale: no contact that is neither seated
  at frame 0 nor a working one. A screw touches the shaft and the shank at rest, so that sweep would allow one through the other:
  `tools/room-tests/model-tour-assembly.test.mjs` checks the order at 240 poses a second in every beat that draws them, the lathe's included, and where each of the fifteen is.

## The engine of 2026-12-21: moving views, light, explode groups, models (files dated 20261221)

Four opt-in features for a tour's data module, in `project-model-tour-20261221.js` (timing, plain functions),
`project-model-tour-render-20261221.js` (drawing) and `project-model-tour-assets-20261221.js` (the model loader, fetched
only by a tour that lists models). Everything follows the tour's time alone, so any order of seeks gives the same
picture; a tour that uses none of them builds the timeline and draws the frames it did. Times in a beat are seconds into
the beat. Lengths are source units; `MM` = 0.006125 of them is a millimetre (steering). A wrong spec throws when the
timeline is built. `tourConflicts(timeline)` lists what the page must not show (a camera moving while a legend is read,
light over a coloured field, anything not back at rest at the end) and must be empty (room test).

Marks in model space, a figure panel, one even colour on a part, a plain chart and pale copies are a separate opt-in module,
`project-model-tour-toolkit-20261223.js`; its manual is `TOOLKIT-20261223.md` in this folder.

### Camera paths

    camera: { dir, up, fit, margin,                     // the beat's own view, as before: where the path should end
      path: [
        { t: 1.4, margin: 1.15 },                       // a key inherits what it does not say from the beat's own view
        { t: 2.4, dir: SIDE, aim: 'pool', span: 20 * MM, follow: [1.5, 3.3] },   // a macro that rides with the pool
        { t: 3.3, dir: SIDE, aim: 'pool', span: 16 * MM, follow: [1.5, 3.3] },
        { t: 5.2 } ],                                   // and back to the beat's own view
      drift: { push: 0.05, arc: 4, from: 5.2 } }

- **A key** is a time and any of the view's fields: `dir`, `up`, `margin`, `phoneMargin`, `lens`, and what it frames:
  `fit` / `points` / `extra`, or `aim` with `span`. A key that says what it frames frames only that, posed at its own `t`
  (`at: [seconds]` for other times). Each key is fitted like a beat's view, so the caption's place, the centre shift and
  narrow stages are taken care of. Keys are fitted once per stage size, in the deferred queue.
- **`aim`**: `[x, y, z]`; `{ name, point }`, a point of a part, carried with it; or a name the rig answers,
  `rig.points = { pool: (state, pose) => pose.arc?.position || null, tip: ... }` (steering has three: `pool`, the weld pool;
  `shaft`, the welded shaft's axis beside the torch; `latheTip`, the turning tool's tip; null means it is not there now). `span` is how much is seen across the free stage (a number, or
  `[wide, high]`); `phoneSpan` for narrow stages.
- **`follow`**: the view rides with the aimed point: `true`, `[from, to]`, or `{ from, to, smooth: 0.5, along: [x, y, z],
  amount: 1 }` (`along`: only that way). The point's track is sampled once and smoothed over `smooth` seconds, so a tool's
  jerks do not shake the camera. Two neighbouring keys with the same follow window keep it moving between them.
- **Speed.** The path passes through its keys without stopping and never overshoots one; it rests at its first and last
  key, and where a key has `stop: true` or `hold: seconds`. The travel into the beat lands on the path, the next beat's
  leaves from it. Make the last key `{ t }`, with nothing else, unless the beat's words belong to another view.
- **`drift`**, alone or after a path, is the slow one-way move for a hold: `push` (0.08: the part grows 8 %), `arc` and
  `tilt` (degrees), `ramp` (0.35 of its time to get up to speed). By default it starts under the travel in and lands on
  the beat's own view as the words go. On a beat with `camera.same` it leaves that view instead (`settle: 'start'`), and
  the next view must start from there. Keep it one way, 3 to 8 degrees; none while a legend is read.
- **`lens`** (degrees, up to 40; 15 to 25 looks like a long lens) gives a view perspective. It eases between keys. Not in
  a field beat (scale) and not in Explore freely (dropped there).
- **`phone`**, in a beat's view or a key: fields that replace the view's on narrow stages (`phone: { ...orbit(0, 14), margin:
  1.12 }`); a key does not inherit the beat's. **`full: true`**: the view is framed in the whole stage, the words' column
  and the plots' room included, for a moment that has no words. **`camera.early: true`**: this beat's views
  frame the page's own parts only, so they are made with the first frame (a view with `at` otherwise waits for the deferred
  build, and with it the first picture and the tour's start). **`camera.glide: true`**: the travel in and out keeps the
  closer view's framed point moving in a straight line on the stage (without it a travel between a macro and a whole view
  swings the subject off the stage half way).
- `camera.before` cannot be combined with a path; frame 0's view (first and last beats) takes neither.
- **Labels and leaders** are placed from the beat's dwell (`hold`) and ride with the camera, so the dwell should be a
  moment when the view has arrived. Put a leader's window after the macro.
- **No pane.** For two days a beat could whiten the words' column over a close view (`beat.pane`), and every machine's material
  was cut off there (`captionClear`). Both drew a hard upright edge down the picture and are gone: a beat whose close views need
  the whole stage gives its words before and after them (`captionAgain`) and marks those views `full`.

### Light

    light: { softbox: [[1.2, 0], [2.2, 1], [7.6, 1], [8.3, 0]], turn: [[1.2, -70], [8.3, 70]], key: [[1.2, 1], [2.2, 0.6], ...] }

- Keys ease like a channel's, and **a last value holds into the next beats**: end each beat's at its base. Bases (then the
  page's own light, to the bit): `softbox` 0, `turn` / `tilt` / `roll` 0, `room` 0, `environment` / `key` / `fill` / `sky` 1.
- `softbox` mixes the tour's broad strips in for the page's room; they are fixed to the camera, and `turn`, `tilt`, `roll`
  (degrees) carry them across the part: a turn from -70 to 70 is one soft sheen passing over matte steel. `room` turns the
  page's own room about the vertical. The last four scale the page's lights.
- `tour.light = { surround: { low, high }, strips: [{ at: [right, up, toward the eye], long: [...], size: [half width,
  half length], level }] }` replaces the strips (up to six; `SOFTBOX` in the renderer is the default).
- `tour.light.sheen = { surround, strips }` is a second set of strips; the `sheen` track (0 to 1) goes from the first to it.
  Steering's is one strip that reaches from behind the eye over the top: `roll` from 62 to -62 carries it along a bent
  column, one length after another.
- Frame 0, the last frame and any coloured field always have the page's own light, whatever the keys say.
- It costs one 0.03 ms pass a frame while it moves (single machine). The background is not lit by it: it stays #fff.

### Explode groups

    explode: { column: { stagger: 0.4, members: [{ parts: ['wheel_and_upper_shaft'], axis: [0, 1, 0.2], distance: 60 * MM },
                                                 { parts: ['mat_steel_part_20'], by: [0, 0, -0.25] }] } }      // on the tour
    explode: { column: [[1.6, 0], [3, 1], [4, 1], [5.4, 0]] }                                                  // on a beat

- 0 is together, 1 apart. Members leave in their order, each `stagger` (0 to 1) of a move after the one before, and come
  back the last first. `parts` are part names or rig groups. A part in several members or groups gets the sum.
- The offsets are added to the rig's pose; `clear`, veils, leaders, labels and framing see the moved parts. Like light,
  the value holds into the next beat, so bring a group back to 0 where it should be whole.
  Dimensions, angles and centre lines ride with the parts too and measure nothing true while they are apart: draw them
  before or after.
- **Check it**: `node tools/model-tour/clearance-motion.cjs --beat <id>` sweeps one beat with its explode groups and lists
  every contact that is neither seated at frame 0 nor a working one.

### Models for the tour

    assets: { base: './assets/model-tour/steering-machines-20261221/', wait: 4000,
      files: { chuck: { file: 'lathe-chuck.glb.gz', scale: MM }, ... },
      sets: [['chuck', 'lathe', 'tools'], ['mill', 'millWide'], ['weld']],
      finish: async ({ base }) => { const { shopMaterials } = await import(`${base}shop-materials.js`), lib = shopMaterials({ base });
        return { get: (name, ao) => lib.get(name, ao), dispose: lib.dispose }; },
      parts: [{ name: 'asset-chuck', file: 'chuck', replaces: ['made-lathe-chuck'], place: CHUCK.place, frame: [[-53, -53, -40], [53, 53, 40]],
        material: { machine: true }, nodes: (channels, pose) => ({ 'chuck-jaw-1': { position: [12.7, 0, 0] }, 'chuck-jaw-out-1': { visible: false } }) }] }

- **When.** The files are asked for after the tour's first frame, unpacked, linked and sent to the GPU in idle slices
  (the sample chuck, 0.96 MB unpacked: longest step about 5 ms, 20 at CPU x4), one set after another in the tour's order.
  `sets` (2026-12-22) lists the files each picture shows together: a set goes live whole or not at all, one set a frame, and only
  while its parts are off the stage or on a jump, so nothing pops and a loaded chuck never turns in a built headstock. Until
  then, or for good if a file of the set fails, the parts in `replaces` are shown: keep them, their timing and their `frame`.
- **A jump** to a time from which a set is needed within 2 s (`LOOK_AHEAD`) and still on its way asks for its files first and
  waits for it, up to `wait` ms and once a set, on the last picture; after 0.3 s the page's own loading note says so (`stall`).
  Then the built parts play. A visitor who has asked for less motion gets no machine files until they choose a step that shows one.
- **A file** is a GLB, plain or `.gz`: quantised attributes (KHR_mesh_quantization) and WebP are fine; Draco, meshopt and
  KTX2 are not in vendor. `asset.extras.packed` (byte planes, from the kits' exporter) is unpacked. `scale`, `turn`
  (quaternion) and `origin` take its frame to source units.
- **A part**: `name` (its own, not a `made-*` name), `file`, `node` (a node of the file; the whole file without it),
  `place(channels, pose)` as for a procedural part (`position`, `quaternion`, `scale`, `visible`, `opacity`, `fade`: the
  replaced part's own `place` usually fits), `nodes(channels, pose)` for what moves inside it (each `position`, `quaternion`,
  `turn: [axis, degrees]`, `scale`, `visible` over the file's own), `frame` (points in the file's units that `fit` frames,
  the same before and after it loads), `material` (`machine`, `facing`, `arcLit`, `shader`, `envMapIntensity`: the
  options of the procedural parts' materials), `shadow` / `cast` / `receive`, `dissolve`, `renderOrder`, `unlined`, `group`
  (for veils and explode groups), `fades: false` when it never fades (saves its second program).
- `opacity` from `rig.transform` counts for the rig's own parts and for a see-through wall of the package's (its film finish); the package's other parts are faded by `beat.clear`.
- `beat.clear` does not take these names: fade them with `place`'s `opacity`. `pose.assets` (a Set of the files live now)
  lets a place or a chip differ with them. All of a part's meshes share one veil number; at most 253 parts in all.
- **`finish`** gives a file's materials by name: `get(name, ao, source)` returns a material or null (the file's own).
  It gets `{ THREE, renderer, base, texture(name, options), room(strips) }`; `texture` resolves with a picture already
  decoded off the main thread (a material's plain `TextureLoader` map is decoded that way too, read again from the
  browser's cache); `room` returns a strip light as an environment map without a PMREM build. Each part gets a copy of its
  finish with the tour's hooks. A finish tile that fails is asked for once more, then that finish goes without its detail.
- New files go in the folder above (immutable in `vercel.json`, listed in `tools/readability-tests/verify.mjs`): a changed
  file needs a new name once released.

### The model's parts, finer (`tour.fine`), and three small switches

    fine: { url: '...steering-parts.glb.gz', module: './project-model-tour-steering-parts-20261221.js', names: [...],
            at: (t, timeline) => null | 0 to 1 }

- The published parts tessellated again from the same CAD for close views, asked for after the first frame and read a part
  an idle slice, each sent to the GPU ahead. `at` says when they are drawn: null is the published meshes to the bit (frame
  0, the resting frame), 0 the finer mesh with the published shading, 1 with its own. They first go in on a jump, at the
  start of a beat, while the parts are in the air or while `at` is null, over 0.8 s from the published shading; a late or
  failed file leaves the published parts. The field's skins are made again on them. (On this machine they are in by 0.7 s
  of the tour at 1440, by 2.1 s at 390 with the CPU slowed 4 times.)
- `tour.seeThrough = [{ part, from }]`: a part that a `clear` turns see-through has its triangles sorted once, far to near
  along `from`, so its fade shows no cut-open flash as its depth writing goes. `tour.unshadowed = { parts, at }`: a part
  alone on the stage takes no shadow then (the shadow map's steps showed as bands across it in a macro).
- `clear: [{ ..., dissolve: true }]` (scanner, 2026-12-24): the parts come and go as a grain of their own opaque material, not see-through, so a whole
  machine never shows its insides on the way and does not jump when it is all there. Its copies are compiled with the others. The veil's own pass draws
  such a part with the same holes; a part that is whitened and dissolves at once would get an outline at every hole, so no beat should ask for both.
- An `angle` overlay with `wedge: true` fills its sector with a 13 % tint.
- `tour.legendPicture: true` draws a legend's ramp as a 300-pixel picture of the same `rainbow()` under the bar's outline.
  The first gradient the page painted stalled the browser's GPU process for 110 to 150 ms in the middle of the first sweep.

### Checks

- `node --test tools/room-tests/model-tour-engine.test.mjs` (numbers) and `tools/hero-tests/model-tour-engine.test.cjs`
  (Chrome: a test-only variant of the steering tour with one of each; same picture in any seek order at 1440 and 390).
- On the page, `window.__caseTourRender`: `cameraAt(t)` (the view at any time without going there), `lightState()`,
  `assetState()` (files, live, longest step, parts). `tools/model-tour/fixture-glb.mjs <file.glb.gz> [packed]` writes the
  loader's tiny test file.

## The sheet-cutting kit (files dated 20261223)

A sheet cut along any 2D outline by an abrasive waterjet: the machine whole for a moment, then the cut. Or the same cut with
no machine: a bright line, and the scrap falls. Built for the vine robot's reinforcement (its aluminium side plate and its three steel brackets);
the AURA module's tour uses it for the three plates of its housing. It needed no change to the engine: it is a rig's procedural parts, one loaded file
and two place functions.

| File | What it is |
| --- | --- |
| `project-model-tour-waterjet-20261223.js` | The cut: outlines, its clock, the sheet, the piece, what falls, water, jet and spray. No three.js |
| `project-model-tour-waterjet-machine-20261223.js` | The machine as loaded parts, following the cut, or several cuts one after another |
| `project-model-tour-aura-plates-20261223.js`, `project-model-tour-aura-sheet-20261223.js` | A use of it: three plates as outlines, and their scene |
| `project-model-tour-vine-plate-20261223.js` | The far side plate of the vine robot's reinforcement as an outline, and where it lies in the model |
| `project-model-tour-vine-brackets-20261223.js` | The three C-shaped brackets round the pail as outlines, and how one is laid on a sheet |
| `project-model-tour-vine-sheets-20261223.js` | The beat of the vine robot's tour: both sheets, their cuts, the machine, times and cameras |
| `assets/model-tour/waterjet-20261223/waterjet.glb.gz` | The machine, 204 KB (58,593 triangles, one occlusion map) |
| `tools/model-tour/waterjet/` | `sample-tour.js` (that beat alone, 13.4 s), `shoot.cjs` (it in the real page), `waterjet.py` (the machine's generator) |

    const CUT = createSheetCut({ outline: [[x, y], ...], openings: [ring, { ring, kind: 'hole' | 'window' }], thickness: 6.35,
      sheet: { margin: 26 }, clock: { from: 0.3, to: 6 }, lift: { from: 6.12, to: 8.2, clear: 46, at: [0, 6, 96], turn: turnOf([1, 0, 0], 14) } });
    const KIT = createCutParts(CUT, { name: 'cut', frame: { origin, x, y, z, unit }, metal: SHEETS.aluminium, clock: (pose) => pose.channels.cut });
    const MACHINE = waterjetMachine(KIT, { shown: (pose) => ({ bed, bridge, head, fade: [near, far] }) }); // (KIT with water: basinAt([0, 0]))
    rig.procedural = KIT.parts; tour.assets = MACHINE.assets; // with other models: put MACHINE.parts, .file and .assets.finish into the tour's own
    rig.transform = (state, pose, part) => KIT.place(part.name, time, shown) || (MACHINE.has(part.name) && MACHINE.place(part.name, pose)) || ...

- **Units and time.** Millimetres, z 0 the sheet's top; `frame` takes them to source units. All of it is a function of one
  number, the clock in seconds. Give its channel a straight run: `cut: [[0, 0], [9, 9, 'steady']]` (without `'steady'` the engine
  eases between keys and the times are not the ones asked for).
- **The path.** Holes, then windows, each the nearest next, then the outline; `order`, `startAt` (where the outline starts, so
  that the head finishes away from what is to be seen) and `from` change that. The jet starts in the scrap, 5 mm off the edge. It
  is `kerf` wide (1.1 mm, narrower where a corner or a hole leaves no room), all of it out of the scrap: the piece is its
  finished size. `done: 'holes'` opens the scene with the holes cut already. `stages` cuts in several runs, one with `together: true`
  all at once: for rows of holes. The jet is not drawn between two loops.
- **The kerf is geometry**: three bodies made apart (what is left of the sheet, the piece, a slug an opening) and a flush strip of
  the same surface in the kerf, which the shader takes away up to the distance cut. Uncut, the sheet is one face, with no line
  where it will be cut.
- **Places.** A slug drops once its loop is closed; the piece rises straight until it is clear of the sheet, then goes to
  `lift.at` and turns. `KIT.point([x, y, z])` gives a place in source units, for the camera. `KIT.place(part, time, { sheet,
  piece, water, all, fade })` has the piece's own presence, so the sheet can go white and leave the piece alone on the page.
- **If the machine's file is late or lost**, give `KIT.place` `machine: MACHINE.live(pose)`: no water and no jet out of nothing then,
  the sheet alone with its kerf opening.
- **Without a machine**: `createCutParts(cut, { machine: false, line: { color, wide, tail } })`, no `waterjetMachine`, no file.
- **Several pieces in one sheet**: `pieces: [{ outline, openings, startAt, lift }, ...]` in place of the one outline. All their holes are cut
  first, then their windows, then the outlines in the order given; `done` is how many loops, counted through all of them, are cut when
  the clock starts, so a piece can be cut already and wait. Each has its own way out; they are the parts `name-piece-1`, `-2`, ... It
  throws if two pieces lie closer than two kerfs. Pieces hooked into each other have to part one over the other: give their lifts heights
  more than a sheet apart (`lift.clear`, `lift.at`).
- **The metals**: `SHEETS.aluminium`, `.steel` (clean) and `.scale` (hot-rolled plate in its dark mill scale, bare and bright where it is cut).
  On the last a cut is read as a dark slot with one bright edge, the one that faces the light (the metal's `toward`); `kerf: 1.6, rim: 1` makes
  both wide enough for a phone (1.1 and 0.4 mm otherwise).
- **Holding the sheet**: `clamps: [{ at: [x, y], out: [x, y] }, ...]` puts bar clamps on its margin, `at` the middle of a pad, `out` the way off
  the sheet: a jaw and its pad on the metal, a flat bar down past the edge, a foot round the slat under it. Put each so that its foot,
  `CLAMP.foot` (9.5 mm) beyond the edge, stands on a slat, two on each of two opposite sides, before the first pierce. They stay on what is left of the sheet while
  the piece is lifted out of it. Their part is `name-clamps`; `clampSolids(cut, clamp)` gives their boxes for a check against the head. None without the option,
  nor where the machine's file is missing.
- **The machine** is the kind the parts were cut on, its proportions settled on photographs of it: a long low tank in a warm grey-beige with a
  thin maroon line and an apron that leans back, slats on edge over grey water; across the tank's back a long folded black cover between two
  end plates, on which the box runs along the tank; out of the box a barrel that comes forward with the round black cover, the clear hopper of
  garnet beside it, and the head's upright, with its folds; two folding arms that bring the lines, from the tank's end to the box and from the
  box to the head; the head with its bright high-pressure tube, its valve and its stepped nozzle. All of it follows the one cut: the
  covers draw out and close, the folds and both arms bend.
- **Its room** (`WATERJET_ROOM`, about the middle of the nozzle's reach; `middle` puts that where the sheets need it; it throws otherwise): a sheet
  from -640 to 1120 mm along the tank and -370 to 490 across it, a piece within 660 by 330 either way. The slats stand 76.2 mm apart, 38.1
  either side of the middle: lay the sheet so that every opening falls between two. The basin's water is its own size: give the kit that has it
  `water: basinAt(middle)` (its grey water with it), and only one kit if there are more.
- **Several sheets under one head**: `waterjetMachine([KIT, NEXT], { middle, ... })`, in the order they are cut, their clocks 0.2 s apart or
  more. The head goes up from one by `head.over`, along, and down before the next one's first cut; when all is cut it goes up by `head.away`
  and to `head.park` in `head.leave` seconds, clear of what is lifted. `KIT.place(..., { under: MACHINE.jetAt(time) })` stirs the water under
  whichever cut the head is on.
- **In a close view** the tank goes white with its distance (`fade`, mm from the sheet's middle or from `focus`); keep that clear of the caption.
  What moves over the bed hides the cut there: take `bridge` to 0 while the camera comes in, and box, covers, barrel, hopper, housing and arms
  go as a fine grain fixed in the picture (never metal seen through metal). The head stays, whole, and its two lines, the bright
  high-pressure tube and the garnet's hose, are lost on their way up (`lines`, mm from the nozzle), so neither has an end in the air.
- **At rest the head stands high**: `head: { start: 100, down: 0.8 }` opens the scene as such a machine is found between two cuts, the lower folds
  short, and brings it down on to the first pierce (8 mm in 0.28 s otherwise).
- **The jet in a close view.** `jet: { standoff: 4 }` with the machine's own `standoff: 4` lifts the nozzle, so that more of the jet shows (2.5 mm
  otherwise; give both the same), `jet: { wide: 1.6 }` draws it that much thicker; `spray: { size: 2.2, splash: 2.4 }` draws the drops at the cut
  larger and adds the water thrown up round the jet's foot; `water: { tone, roughness }` is the tank's. All as before without them. The vine tour uses them all.
- **To place a piece as the model's own part**, use an outline taken from that part in a flat frame, and give the frame back
  (`PLATE_IN_MODEL`): the cut piece and `mat_aero_part_6` are then the same body in the same place (within 0.03 mm in section);
  so are the AURA housing's plates (`sheetFrame`, and the room test that compares them).

What is schematic. The machine is drawn from outside, with no make, name or mark; what photographs do not show (its back, the inside of the head, the
pump and the control, which stand apart) is left out or plain. The clamps are plain bar clamps, of the kind kept on such a tank's rim. The speed is a
time lapse of a cut that takes minutes; the lead-ins, the kerf's width and the finishes are ours. What a scene adds to that is said with its tour.

What is schematic in the vine robot's scene. The machine's settings, the order of the cuts, how the bolt holes were made, what size the sheets were and how the
brackets were nested on theirs are not recorded: the holes are simply there when the scene comes to them. Nor is how the sheets were held: the
clamps are plain bar clamps, of the kind kept on such a tank's rim. The cut runs at 0.7 m/s in the aluminium and 1.2 m/s in the steel, a time lapse of a cut that takes minutes. The lead-ins, the
kerf's width and the finishes are ours. The plate's and the brackets' outlines and holes are the model's own. The steel disc of `?disc` in the
sample is a test shape and none of the site's parts.

    node tools/model-tour/waterjet/shoot.cjs <out> 1486x750 0.9,3.4,8,13               the beat in the page (PLAYWRIGHT_MODULE, Chrome)
    node tools/model-tour/waterjet/shoot.cjs <out> 390x844x2 0:13.3667:30              its frames; a last word `bare` or `disc`: the other two;
                                                                                   STILL=1 less motion, NOFILE=1 no machine file
    node --test tools/room-tests/model-tour-waterjet.test.mjs

The tests hold the seek (any order, either way, the same numbers), any outline (either winding, a notch, 72 holes, a hole no wider than the jet, an
inside corner it cannot follow), closed bodies, faces that add up to the bare sheet, nothing loose before it is cut, the head clear of the lifted piece and on
its rails, arms that stay whole, and slugs that miss the slats. The vine robot's two sheets, their clamps and the head's way past them are held here too; another scene's own are in its tour's test
(`model-tour-aura.test.mjs`). `waterjet.py` is run with the tour's shop kit (Blender 4.5, as the lathe's and the mill's), which is not in the
repository; the file here is its source, to read.

## The AURA module's tour (files dated 20261223)

The AURA luggage robot and its front swerve module: thirteen beats, 129.7 s, in two chapters (the first two beats since whole-models-20261228). Design (83.7 s): Robot 9.9, Turning 10.2, Result 10.5,
Drive 9, Steering 9, Iteration 12, Step setting 7.6, Clearance 8, Test fit 7.5. Fabrication (46.0 s): Waterjet 12, TIG weld 11, Paint 6.5, Load test 16.5.

| File | What it is |
| --- | --- |
| `project-model-tour-aura-20261223.js` | The tour: how the package's parts stand in each scene, its channels, words, cameras and light |
| `project-model-tour-aura-robot-20270113.js` | The whole robot round the two modules, built in the page from numbers (no file is fetched), and how it drives: see "AURA's whole robot" below |
| `project-model-tour-aura-kit-20261223.js` | The module's sizes, both chains, and where every group stands at any steering and wheel angle (the package's own kit, `tools/aura-20261223/`) |
| `project-model-tour-aura-weld-20261223.js` | The one seam that is laid: bench, clamps, tacks, bead, torch, arc and rod, after the steering tour's mount weld |
| `project-model-tour-aura-sheet-20261223.js` | The waterjet scene on the sheet-cutting kit |
| `project-model-tour-aura-plates-20261223.js` | The housing's three plates as outlines (copied from `tools/aura-20261223/outlines.mjs`; a test compares them) |
| `assets/studio-motion/aura-20261223/` | The model: `tools/aura-20261223/README.md` says part by part what is from the CAD, from photographs, or schematic |

The module's model is the tour's alone (`TOUR_MODELS` in `project-case-3d.js`), and so are the cover (`TOUR_COVERS` in `case-study.js`) and the line drawing (`TOUR_DRAWINGS` in
`project-motion-arrival.js`): `?story=classic`, the room, the home page's card and the "next case" picture on the page before AURA's keep the published ones.

**Words.** Every caption is a sentence, or a part of one with a capital put on it, from the page's own data; `tools/room-tests/model-tour-aura.test.mjs` compares them. The three Fabrication sentences are
the page's section "Fabrication" (`caseStudySupplements.aura.sections[4]`). They do not say who cut, welded or painted, and neither does the picture. "Reduced skipping" is what the page says and all it says.

**Read from the model, not told by a caption.** The two sprocket ratios (9:16 and 18:80) are what the wheels' teeth turn by. The chain that skips jumps whole teeth of the small sprocket. In Step setting the same turn
of 28 degrees is made twice, the second time eight times slower: 1600 steps for 200.

**Drawn on it** (the shared drawing tools, `TOOLKIT-20261223.md`). *Drive:* a line on each sprocket from its middle to a tooth, so that the two speeds can be seen: the small one gets round 16 times while the large one does 9.
*Clearance:* two small arrows at the gap between the running chain and the plate, without a number. *Load test:* the two loads as bars to one scale, 1 to 2, on the ground beside the robot.

**Schematic** (nothing of this is recorded, or the photographs do not show it):

- *Iteration:* that the old stepper stood level on a flat plate (what held it is not known), the way it takes to its new place, where along the chain it jumps, and how high a link climbs.
- *Clearance:* the sizes of the gap are the model's; no number is given.
- *Test fit:* which parts were printed and which were the real ones, the order they go together, and the printed parts' colour. How far the motor is slid in its slots to hang the chain is what the chain allows.
- *Waterjet:* how the three plates were laid out on their sheet, that they were cut together, the sheet's size and clamps, the order and pace of the cuts (a time lapse), and that the holes were cut first.
- *TIG weld:* the bench, the two clamps, the five tacks, which seam was laid first and in one pass, the rod, the torch's angle; the bare metal's beads and their tints.
- *Paint:* the coat grows over the metal by itself, from the top down. How the parts were held or hung, and what they were sprayed with, is not shown.
- *Load test:* the order the module goes together, how the race car was put on the robot (it is lowered), how far its wheels swing; the driver, one plain figure in two greys: size and pose are not from a photograph, and the legs end under the cowl. That the robot drove with them on it is the owner's word; how far, how fast and whether it turned is not known, so it goes two turns of its wheels straight ahead, and the camera lags so that it crosses the picture.

**Parts that meet.** `node tools/model-tour/aura-tour/clearance.mjs [--fps 30] [--chains 5] [--phone] [--beat id]` sweeps the whole tour with the package's own bodies, the tour's machines and clamps, and says which pairs run into
each other, where and when. What may touch is listed in it with the reason (a bolt in its hole, a tooth in its chain, a screw in the deck). It then moves three parts a few millimetres and must find each.

**Pictures.** `node tools/model-tour/aura-tour/shoot.cjs <out> 1486x750 weld:5.6,paint:3` (PLAYWRIGHT_MODULE, Chrome); `SHEET=5` takes five of every beat, `FILM=1` a stretch frame by frame, `PROJECT` and `SITE` another tour
or another copy of the site.

**Small additions to shared files,** all of them asked for by a tour or without effect on the others: a beat's `then.line` (a second caption that is not the first one again) and `then.phoneLine` (its shorter form on a phone), a leaderless `body` as a copy of a whole mesh,
a fade that shows only the nearest surface of the parts that go together (`clear: [{ ..., front: true }]`: a depth-only copy is drawn first, so a housing with walls behind walls goes as one body instead of showing its inside),
that a part which stops fading returns to what the pose says of it and not always to the stage, and, in `studio-inspector.js`, that parts a package marks `framed: false` do not widen the cover's frame,
and that a material slot may ask for a finish by name (`studio-finishes-20261223.js`; the module uses `bare`, `print` and `specular`; `film`, a see-through wall, is used by no published model).

**How things come and go.** Nothing slides in from outside the stage: a group moves a hand's breadth (150 mm or less) and fades as one body while it moves. The machine of the waterjet scene is seen whole for a moment, then the picture
closes on the sheet and its edges run out into the page; the cut plates then lie still while the machine goes, and the weld takes over the same plates in the same place.

### AURA's whole robot (2026-12-27, files dated 20270113)

Where the numbers come from. The team's photograph of the finished underside gives the layout: a camera was fitted to the board's four corners, both 80-tooth sprockets and the four 6 in wheels
(1 to 3 px left over, up to 5.5 px at one rear wheel). The project's slides and its written report agree with it. The pictures are private and are not in this repository.

| What | In the model | Known from |
| --- | --- | --- |
| Board | one maple board, 765 x 720 x 44 mm, no frame under it, no walls or cover | the photograph (outline, good to about 15 mm); the thickness and the front edge as in the module's package |
| Front modules | the package's own two, their steering axes 493 mm apart | the photograph (about 10 mm). The first CAD had them 814.8 mm apart, on a tube frame that was not built |
| Rear wheels | the same 6 in wheel, fixed, 492 mm behind the front axle, 481 mm apart (472 in the photograph) | the photograph; the fork's side plate is the project's cut file; its base and cross bar are the front one's |
| Printed blocks over the rear forks | one green, one black, 34.5 mm high | the photograph; the height is what is left between fork and board |
| Under the board | motor driver, two stepper drivers, fuse block, small computer with two boards; stop button on the front edge; blue foam on the corners | the photograph for the place; drawn as plain blocks, their exact sizes are not known |
| Battery | upright in a bent sheet-metal holder on the rear edge, 181 x 130 x 166 mm, no label | two photographs: the same saw cut, holes and scratch beside it; along the edge good to about 30 mm |
| Wires | a few tidy bundles | that they run there, the photographs; their exact routes are a judgement |
| Race car | plain open-wheel car, about 1550 mm wheelbase, its frame on the board, its wheels in the air | one photograph, taken without the driver, read by eye; no number, name or logo |
| Driver | a plain figure in the seat, no face, no helmet | the owner's word: about 400 lb is the race car together with its driver. Schematic. Neither one's own weight is known |
| Two suitcases, orange strap | plain, no make | that it carried two large ones under an orange strap is in the project's demonstration film; their size, shape and colours are a judgement, no size is said |

Left out, because no source shows where they sit: the depth camera, the computer's power bank, the laptop. With the race car on it the battery stays in its holder: the car only hid it in the photograph (the owner).

How it is built (`turnedOver`): on its back, as the photographs of the build show it. The board comes over the module of the cover, both turn over, the rest is put on the underside, and the robot turns back onto its
wheels. That is one move of everything on the stage, the running chains too. The order within it is a judgement.

How it drives (`driveAt`): the middle of the rear axle runs straight, then through a left turn of 1.0 m radius, then straight again, 2.5 m in all. At every point both front wheels stand square to the one
point on the rear axle's line that the robot turns about: 33.0 degrees inside, 21.5 outside in the steady turn (the model allows 38). Each of the four wheels goes round exactly as far as its own foot travels;
both chains follow their wheel and their steering. The path, the radius and the speed are chosen for the picture, not measured, and the real robot only approached this geometry: the caption says so in the page's own words.
The robot stays where it is on the stage and the floor passes under it (small crosses 400 mm apart, the lines the wheels leave, and in the turn the three lines that meet in the turning centre).

The beat "Two wheels" is gone: "Turning" shows the same thing on the whole robot, and its 814.8 mm between the wheels was the first CAD's.
Tests: `tools/room-tests/model-tour-aura-robot.test.mjs`; `tools/model-tour/aura-tour/clearance.mjs` sweeps the robot's parts with the rest.

## The shared engine (files dated 20261205)

- **Files.** `project-model-tour-20261205.js` is the engine (timeline, captions, controls, the
  per-project registry `TOUR_MODULES`); `project-model-tour-render-20261205.js` the renderer (camera,
  veil, leaders, drafting, FEA fields, plot panels); `project-model-tour-20261205.css` the sheet. Each
  tour is a data module: `project-model-tour-steering-20261205.js` (the v2 tour, moved: its beats, rig,
  FEA numbers and ripple port are the 2026-12-04 module's) and `project-model-tour-vineRobot-20261205.js`.
  The 2026-12-04 files stay in the repository unreferenced; the room test uses the old module as an
  oracle (the steering timeline, words, poses, veils, fields and traces are equal at every 13 ms).
- **Opt-in.** A project has a tour only if it is in `TOUR_MODULES` and in case-study.js `TOUR_PROJECTS`
  (id, steps, subject, cover footprint). `case-study.html` runs the live model only there (and for
  steering, as before); every other project keeps its frames and pinned story. `?story=classic` still
  gives a tour project its pinned story (vineRobot's with frames, as at b01d83d8).
- **Pose channels.** A beat's `pose` keys drive the primary channel (steering's wheel, through its rig);
  `channels` drives named ones. vineRobot v1 seeked the model's own published motion through its `growth` channel (`studio-inspector.js`
  `seekMotion`, opt-in); v2 uses a rig with named channels instead (`rig.channels`; below).
  A tour posed by its source motion declares it needs it (`motion.required`): the tour is not ready
  (no clock, Play or step marks) until the model is on screen and the motion is in, so it never plays
  without it. Meanwhile the still model stands at frame 0 with the controls disabled, as before the model
  is shown. If the motion request fails, or the motion has not arrived `MOTION_CAP` (60 s, counted while
  the page is visible) after the model is on screen, the tour gives up for good (`fail('motion')`): the
  page drops the live model (`project-case-3d.js`, `case-tour-static`) and the section shows the cover and
  the steps as text, as without WebGL. 60 s is the 8.08 MB motion at about 1.1 Mbps.
- **Meshes.** A tour page asks the inspector to keep every part its own mesh (`batchParts: false`; steering
  always was); other stages batch as before.
- **Plot panels.** `camera.panel` is `ripple` (steering's MATLAB plots, unchanged) or `figures` (published
  images shown whole, each under its page caption).

## The vine robot tour, v2 (files dated 20261205; built 2026-12-04)

Candidate record: `releases/model-tours-all-20261204/vine-v2/candidate-record.json` (decisions, evidence table,
sizes, tests). Every choice is an agent decision; the owner has not seen v2. v1 (8 beats, 53.85 s, the
published growth motion; `releases/model-tours-all-20261204/engine/`) is replaced by it.

- **Nine beats, 83.3 s** (82.8 s until fix2, 2026-12-04: the Iteration beat is 0.5 s longer)**:** Result (the circular body everts), Goal, Requirements (the body returns after the
  words), Build (the exploded view, six parts named), Iteration (the reinforcement drops away: the pail on its
  own for the first vessel's 1.2 psi test), Analysis (the reinforcement rises back; the FEA field on it),
  Decisions (the circular converter out, the three-partition converter in, its body everts), Validation (the
  stick-reinforced converter in, its body everts; after the words the circular converter goes back on),
  Status (home: frame 0). Titles, lines, tags and labels are the page's own words from the fields they name.
- **No published motion.** The tour poses the model with a rig of rigid moves (`VINE_RIG`: channels explode,
  cage, swap 0-3, grow) and generates the three bodies, their rods and two converters as plain arrays in the
  data module (the renderer builds them as parts: veil, leaders and framing address them by name).
  `TOUR.sourceMotion = false`: `studio-inspector.js` (new opt-in `sourceMotion`) never fetches the 8.08 MB
  `motion.8bedc103188fd7b2.bin.gz`; the stub's first pose still comes with the 183 KB initial motion. Measured
  locally (no-store server without text compression, load to 1.5 s after the tour starts, page-level bytes):
  5.37 MB at 1440 and 5.27 MB at 390, against 12.88 / 12.78 MB for v1 on the same server. With Vercel's brotli
  that is roughly 2.5 MB against v1's 10.07 MB (estimate, not measured). The FEA field (0.52 MB) loads with
  the tour on every visit.
- **Bodies: what is data and what is schematic** (source units: 0.00661 per mm, the reinforcement FE surface
  fitted to the package's plates; the plates' recorded sizes agree within 1 %):
  - circular: 105 mm across (the trial log's unloaded height); it leaves the coupler at the published stub's
    radius and opens to 105 mm over the first 12 % of its growth. Perimeter 330 mm.
  - three-chamber partitioned: 80 mm across (trial log), two internal walls forming three chambers (the paper
    draft and the poster). Lobes of 40 mm radius, centres 40 mm apart: the equal-pressure, equal-wall-tension
    geometry (seams at 120 degrees), which makes it 160 mm long, the owner's Converter_3partition collar
    (6.25 x 3.5 in outside, 5.75 x 3 in inside, R0.39 in; read from the part file's own feature table, no
    SolidWorks session). Perimeter 419 mm. The lobe spacing is schematic. Heat-sealed seams drawn as light
    lines where the lobes meet (the photograph's white lines).
  - stick-reinforced: 82 mm across (trial log); a flat section with rounded edges whose perimeter is set at
    the vessel's 571 mm limit (238.7 mm tall), close to the photograph; bamboo rods 6 mm across (the material
    test's 5.79-6.33 mm diameters) on both flat faces, every 25 mm, as long as the flat face. Height, rod
    spacing, length and the second face are schematic.
  - every body's everted length (2.4 units, 363 mm) and its rounded tip are display only (the specimens'
    lengths are not recorded); no pressure, speed or travel is claimed.
  - how a body comes out (fix2, 2026-12-04; until then each body appeared and left as a full dark section in
    one frame, and the partitioned body's seams met at its apex as an X): the partitioned and stick-reinforced
    bodies leave their collar's mouth as a small dome on its axis (their tip-length shape scaled about the
    mouth's centre, rods included) until they are as long as their rounded tip, then evert as before; the
    circular body takes over from the published stub in the stub's own shape (measured on its first pose:
    its wall at the stub's radius 0.165 units out of the coupler, its end rolled over 0.08 units into an
    inner return of radius 0.09 that runs back into the coupler, so its bore stays open) and unrolls into
    its dome over the first 12 % of its growth (ring by ring, the stub's shape eased to the body's); the
    mouth's section eases from the body's to the collar's as the body lengthens (it used to switch in one
    step). The seams stop where the rounded tip begins. Schematic, display only; the grown shapes are
    unchanged.
  - converters: the three-partition one is laid out as the circular CAD (0.2 in flange round the 10 x 5 in
    opening, a funnel, the 1.5 in collar; the package's converter is 0.4788 units deep) with the CAD collar;
    the stick-reinforced one has no CAD on file: a collar round its section with the same 0.25 in wall
    (schematic). Both seat on the outlet gasket's outer face. Not used (unreliable as final): the Jarbot's
    135 mm sticks and 20 mm spacing, and the June 5 in x 30 in circular prototype.
- **Exploded view** follows the owner's own exploded CAD (2026-07-21): lid, lid seal and motor up; converter,
  gasket and coupler out along the outlet axis. The reinforcement, the spool (seen through the open top) and
  the welded lid mount stay on the pail. fix2 (2026-12-04): the "Internal spool" label's anchor is on the
  spool's top face where it shows past the lifted lid seal (it was behind the seal at 1024-1440 px), and the
  "6061-T6 plates" label and the Status leader share an anchor on the side plate's solid band above its
  viewing cutouts (both were in a cutout: at 320 and 390 px the label's dot picked a printed foot). Found in
  Chrome (`releases/model-tours-all-20261204/vine-v2/fix2/d/tools/anchors.cjs`): the renderer's pick at the
  anchor returns the part within 0.005 units, and 3 px either side too, at every width the leader shows on
  both pages. Chrome test: `tools/hero-tests/model-tour-vineRobot-picks.test.cjs` (every leader and part
  label at every hold, six layouts: the named part, within 0.01 units of the anchor). guides-20261222: a label
  may have a side it prefers on stages over 700 px wide (`lean`), 12 px in the placer's cost; the pail's has the
  right, because at 768 px a stage 2 px lower had sent it across the converter.
- **The first vessel (Iteration):** the reinforcement (plates, brackets, connectors, feet) drops straight
  down out of the stage and is hidden once out of it; the pail is the only part at full shade. Its lid and
  converter are the reinforced build's (the first build's differed); the words name the first vessel.
  fix2 (2026-12-04): the drop is 4.2 units (was 3.6, which left 0.7-8 px of some parts on the taller stage's
  bottom edge when they were hidden or shown again; measured in Chrome, both pages, 320-1440 px: the parts
  are off the stage at a drop of 3.53-3.61 units under the Iteration camera and 3.65-3.78 under the Analysis
  camera, 3.78 at 320 px with that beat's legend band); the words start at 2.7 s into the beat (was 2.2 s,
  while the reinforcement was still falling through the stage: it has left by 2.54 s at every width, on a
  1/60 s grid) and keep their 5.0 s, so the beat is 8.1 s.
  Chrome check: `tools/hero-tests/model-tour-vineRobot-picks.test.cjs` (every reinforcement part, both flips,
  six widths; and off the stage under the words).
- **Analysis.** The owner's saved study (Static 1, the plates with cutouts as built), its results as found,
  ship as `assets/model-tour/vineRobot-fea-20261205/reinforcement-field.bin.gz` (byte for byte the FEA run's
  "saved" asset, 516,642 B) with `provenance.json`; registered to the plates, brackets, connectors and feet
  (one similarity transform, scaled ICP; site to FE surface sub-mm except up to about 6.5 mm where the side
  plates and brackets were edited after the run). Drawn steering's way: swept up from the fixed bottom-plate
  edges, its displacement legend (0-1.475 mm), then the von Mises stress wiped over it (0-119.5 MPa,
  SolidWorks' nodal values), four plates' load arrows ("500 lbf per face") and the fixture ("Fixed"). No
  leader: the bottom plate's stress peak sits on the fixed edges (a restraint effect). The owner chose this
  study's numbers for the page (2026-12-04): the beat says "FEA at 500 lbf per face predicts 1.475 mm
  displacement and 119.5 MPa peak stress; it does not establish physical 5 psi containment.", and the page's
  FEA sentences, gallery captions and alt texts say the same (`tools/readability-tests/approved-edits-20261205.json`);
  the gallery's two FEA images are now the owner's own SolidWorks screenshots of that run
  (`assets/vine-fea-saved-20261205/`, lossless copies, unedited; the earlier solid-plate images stay in the
  repository, unreferenced). Agent wording: no material, yield margin or "outlet weakest" (the study has no
  outlet). The earlier 6.524 mm / 0.2339 GPa (an unsaved solid-plate run) remain only in two archived
  detailParagraphs (kept byte for byte). Not done: decimating the 36,302-vertex surface (the size is mostly
  positions and indices; it would need the fields resampled and re-checked).
- **A clean field (fix2/c, 2026-12-04; the shared renderer, see "Clean fields" under the steering FEA beats).**
  The parts' own blue no longer shows through the field (about 0.5 % of its area did, at the C-brackets' front
  ends and a foot edge, where the parts were edited after the run): each analysed part carries the field on its
  own surface (nearest node of the same part, by the asset's `partIndex`; 37 parts) under the FE surface, which
  is drawn 0.6 mm nearer the camera in depth (`FEA.field.lift`). The legend, loads and fixture are drawn only
  with the field (a field that fails or has not arrived leaves the reinforcement plain, with the caption). On
  narrow stages the camera keeps a band at the stage's top (`camera.legendBand`) for the legend (two rows: the
  title, then the bar with its ends beside it) and the load label (`phoneBand`), so neither stands over the
  model; and the caption keeps its whole sentence, "it does not establish physical 5 psi containment" included
  (four lines at 320 px, no overflow).
- **Gate:** `node tools/model-tour/clearance-motion.cjs --rig` (below).

## Clearance gate (the vine tour's rig, `--rig`)

- **Method:** the tour's rig at every 1/30 s of tour time and every channel key (745 distinct poses); the
  source parts at their first pose and the tour's own converters, bodies and rods; every pair of shown parts,
  BVH + the exact triangle-triangle test of `clearance.cjs`, placed by their rigid offsets. Pass: no pair
  touches that did not touch at frame 0 (the assembled CAD has 67 seated contacts), except the listed
  attachments (a body at its own collar or coupler; the rods bonded on their body).
- **Result (2026-12-04):** pass, 0 new contacts. Positive controls: the reinforcement shifted 0.06 units toward
  the pail touches it (13 new pairs); the grown stick-reinforced body pushed 0.6 units back into the outlet
  touches (4). Evidence: `releases/model-tours-all-20261204/vine-v2/_out/clearance/`.
- **Rerun (fix2, 2026-12-04; the 4.2-unit drop, the 83.3 s timeline, the bodies' new start):** pass, 745 poses,
  0 failures, the same 67 seated contacts and the same four new pairs, all listed attachments; both positive
  controls touch (13 and 4). Evidence: `releases/model-tours-all-20261204/vine-v2/fix2/d/out/clearance/`.
- The published-motion mode (`--project vineRobot`, v1's gate) still runs and still passes; v2 does not use it.

# Steering model tour: provenance and gate (2026-12-03; v2 2026-12-04)

`project-model-tour-20261204.js` (timeline, data, controls, the ported ripple model) and
`project-model-tour-render-20261204.js` (camera, pose, context veil, overlays, the ripple plots)
(since 2026-12-04 the shared engine above and `project-model-tour-steering-20261205.js`) tell the Mk.8 steering project in eleven self-running beats on both detail pages (67.3 s). This
note records what the tour shows that is a simplification of the model or of the hardware.
None of it is badged on the page. The 2026-12-03 files (`project-model-tour-20261203.*`,
`assets/model-tour/steering-fea-20261203/`) stay in the repository, no longer referenced.

## v2 (2026-12-04) in short

- **One look in every beat.** The 2026-12-03 tour switched parts not under discussion to a live
  line drawing, so some beats looked like drawings and some like the shaded model. Now every beat
  is the shaded model: those parts stay shaded under an opaque white veil (60%) with a quiet
  outline (#8f99a2 at 35%); the subject is at full shade. The veil is opaque paper over the drawn
  frame, so nothing behind a dimmed part shows through (the model has no pinion, rack teeth or
  U-joint crosses to show). The site-wide arrival line drawing is unchanged.
- **Sharper.** The tour's canvas drew phones at 1.25 device pixels per CSS pixel (0.42 of a DPR 3
  screen; `studio-inspector.js` caps tier "low" at 1.25) and desktops at exactly 1. The tour now
  passes `tourPixelRatio` (the inspector's new `pixelRatio` option): the screen's density up to 3,
  and twice the density under DPR 1.5 (a 2x2 supersample), within about 6 MP of backing store.
  Every other stage keeps the inspector's caps. The plots and labels are SVG or drawn at the
  screen's density.
- **Captions stay about a quarter longer.** After each camera lands, each 2026-12-03 beat runs
  about 1.3 times as long, so its caption is on screen 1.25 times as long; camera moves are
  unchanged; wheel turns within a beat slow by the same factor.
- **Two new beats:** the U-joint ripple analysis (beat 6) and the shaft's von Mises stress (beat 8).

## What moves, and how

- **Rig (R1, the ideal paired-joint model).** The pinion turns with the wheel; the middle
  shaft keeps the live rig's first-joint relation (`studio-steering-motion.js`, nominal
  Cardan phase 49.6°); the rack moves 4.0 in per pinion revolution
  (0.099042 scene units per radian, 0.155575 units per inch from 16 source-STL matches).
  It is an idealisation: matched 27.5° bends cancel the ideal speed variation, which is
  what the page calls calculated. Nothing on the car was measured to make it.
- The 3D Studio's own rig (R0, illustrative, ±90°) is unchanged and still drives the
  Studio exhibit and the homepage frames.
- **Range.** The wheel turns ±45° at most. That is a display range, not the steering lock.
- **What stays still.** The magnet mount (`mat_printed_part_2`) and the magnet
  (`mat_steel_part_18`) are coaxial with the lower shaft but stay fixed. The source
  package groups them that way, and the owner confirmed it on 2026-12-03: on the car the
  magnet does not turn with the shaft. Both tests check that they never move while the
  lower shaft turns.

## What the model does not have, and how the tour stages around it

- **U-joints have no cross or caps.** No beat frames a joint closely while it turns.
  Beat 4 is a closer side view of the joints with nothing moving. Beat 5 pulls back to
  the whole column before the wheel turns.
- **No pinion and no rack teeth are modelled.** The pinion and rack housings
  (`mat_steel_part_20/21/22`) stay at full shade in every beat; nothing is sectioned, made
  see-through or dimmed.
- **The ball bearings are in the package since 2026-12-23** (`steering-assembly-20261223`: the CAD's sizes, drawn rings and shields).
  Leaders still end on the parts they name; none ends on a bearing.
- **The wheel is a bare plate.** It is never framed close. In beat 10 it is face-on at
  whole-assembly framing.
- **"M4" is never on a leader.** The modelled rack-clamp screws are consistent with
  1/4 in.

## On stage

- **Text.** Every title, line and label is the page's own words, from the field it
  names, except the FEA beats' numbers, which are `FEA_RESULT` (below), and the ripple plots'
  axis labels, which are the scripts' own (`RIPPLE`).
  `tools/room-tests/model-tour.test.mjs` checks each one against its source.
- **The one derived figure** is beat 10's travel mark, "0.5 in at 45° (4.0 in/rev)"
  (45/360 × 4.0 in). It is shown only phrased as following from the confirmed rate and
  is listed for the owner.
- **Dimensions are measured on the package:**
  - the 17.4 in clevis cross-hole axes, fitted numerically to 17.399 in;
  - both 27.5° bends, 27.500° between the fitted shaft axes;
  - the 55° between the input and output axes, 55.000°.

  The 55° arc sits where the input and output centre lines meet; they are coplanar.
- **Context veil (v2).** Parts not under discussion keep their shading under an opaque white veil
  (60% at full weight) with a quiet outline (#8f99a2 at 35%) at silhouettes and depth steps. The
  veil comes from a G-buffer of view normals, part ids and depth (the 2026-12-03 line drawing's
  pass, its fold pen dropped). It is opaque over the drawn frame, so hidden parts stay hidden.
  This is presentation; it makes no claim about who made which part.
- **Leader points** are source-space points on the named parts. A ray through each
  hold's leader dot hits the named part; the Chrome test checks all ten (the ripple beat has
  none) at 1440x900, and the release checks check them at 320, 390, 768, 1024, 1280 and 1440.

## The U-joint ripple beat (beat 6, added 2026-12-04)

- **Source.** The owner's MATLAB live scripts `Steering_Model.mlx` (the 3D figure
  `surf(BB2, BB1, ripple_pp)`: the peak-to-peak speed-ratio ripple of the double U-joint against both
  bend angles, beta1 and beta2 over 0:2:40 degrees, at a yoke phasing gamma of 3 degrees,
  `view(135, 25)`) and `Current_Steer.mlx` (the speed ratio w_out / w_in against the input angle for
  the 3 degree misalignment / 3 degree phasing case: beta1 27.5, beta2 30.5, gamma 3). The scripts
  stay private; only derived numbers are here.
- **The port.** `speedRatio` and `ripplePeakToPeak` in the tour module are the scripts' math line for
  line: the input sweep `linspace(-170, 170, 3001)`, `atan2` for each joint, MATLAB's `unwrap` and
  `gradient`. MATLAB R2025b ran a copy of the scripts' code on 2026-12-04; `ripple-reference.json`
  holds its output (the 21 x 21 surface, the sensitivity curve every tenth sample, five design points)
  and the room test checks the port against it (largest difference 3.4e-13). `RIPPLE.grid` holds the
  surface to 1e-6 so the page does not recompute it (160 ms in Node).
- **On stage.** The model takes the goal beat's three-quarter view, beside a panel with the two
  plots, redrawn at the screen's resolution (not the figures' images): the surface (parula on its
  height, lit by a headlight with MATLAB's default material, back planes gridded every 10 degrees),
  with a dot at the sensitivity case (beta1 27.5, beta2 30.5; its height, 0.0645, is the trace's
  peak-to-peak); and the trace of that case over the script's input sweep, with a dashed line at 1
  labelled "Ideal pair" (matched, in-phase bends: no ripple). As the wheel turns 0, -45, +45, 0 the
  trace darkens over the span of input angles swept so far and its dot sits at the wheel's angle,
  seek-exact.
- **Conventions and mismatches (recorded, not reconciled).**
  - The input angle on the trace is the wheel angle. The scripts' theta_in = 0 is their joint
    reference; the CAD's yoke phase is not measured (the tour's own rig assumes a nominal 49.6
    degrees, which would put the wheel's straight-ahead at theta_in = -40.4 degrees).
  - The model on stage is the ideal paired-joint rig: matched 27.5 degree bends in phase, so its
    pinion turns exactly with the wheel (no ripple). The plots are the script's gamma = 3 degree
    surface and the 3/3 degree sensitivity case. "Ideal pair" is the model's own case.
  - Matched 27.5 degree bends at gamma 3 still ripple (0.0252 peak-to-peak); only gamma 0 cancels.
  - The page's "1.032 maximum speed ratio" is the script's maximum, 1.03277, cut to three decimals
    (rounded it is 1.033). No three-decimal readout is on stage.
  - `Steering_Model.mlx`'s own single-case plots use beta 22.5 / 22.5, not 27.5. 27.5 is not on the
    2 degree grid (the surface's dot sits between nodes; its height is computed exactly).
  - The gallery's ripple surface image (`assets/fsae-mk8-live-5.webp`) is the gamma 1 degree surface;
    the saved script and the tour use gamma 3 degrees.
- **Text.** The caption is the page's own words (the check row's model and its sensitivity clause,
  tag "Calculated"; on narrow stages the supplement's label "Misalignment sensitivity"); the plot
  labels are the scripts' axes. No leader: the words are about the plots.

## The FEA beats (beats 7 and 8; displacement 2026-12-03, von Mises 2026-12-04)

- **What is shown.** A linear static analysis of the lower steering shaft: the owner's saved
  SolidWorks Simulation study of this part, rerun on 2026-12-03 on the final shaft geometry
  at 100 N·m. The owner chose these numbers for the page on 2026-12-03: 100 N·m, a factor of
  safety of 2.1 on the shaft section, and 0.0842 mm maximum displacement.
  - Beat 7, "Steering shaft in torsion": "At 100 N·m: maximum displacement 0.0842 mm."; legend
    "Displacement (mm)", 0 to 0.0842.
  - Beat 8, "Von Mises stress at 100 N·m", the same view: "Factor of safety 2.1 on the shaft
    section; the peak is at the fixed cross holes, where the model is held." (stacked layouts:
    "Factor of safety 2.1 on the shaft section."); legend "Von Mises stress (MPa)", 0 to 272. The
    stress wipes over the displacement from the fixed end; the leader goes to the hottest node on the
    camera's side, at the edge of the upper fixed cross hole.
  - Torque label "100 N·m" and the "Fixed" symbol through both beats; evidence tag "FEA".
  - `FEA_RESULT` holds the numbers; the room test checks every string against it.

  It is an analysis, not a test: nothing was loaded on the car to make it.
- **Where the factor of safety holds.** 2.1 is the shaft section's, away from the fixed
  cross holes, and the caption says "on the shaft section". The edges of the fixed cross
  holes, where the model is held, are where the stress plot peaks; the stress caption says so,
  and gives no factor of safety there.
- **Which part.** Only the lower shaft's CAD (8-CP01-P11) holds a Simulation study
  ("Static 1"). Its spline bore at the U-joint end and its two cross holes at the pinion
  make it the analysed shaft, `mat_steel_part_11`. In these beats it is at full shade and every
  other part is dimmed, except the housings, which stay at full shade as in every beat; the parts
  standing in front of the shaft leave the stage (since fix2/c, "Clean fields" below).
- **The study.** Its saved load and fixture faces no longer resolve, so it was rebuilt on the
  final CAD as saved: torque about the shaft axis on the spline bore, fixed at the two cross
  holes of the pinion joint, the saved mesh settings (21,027 elements, 33,143 nodes);
  SolidWorks Simulation 2025, linear static. The bore as the loaded face is inferred. The
  study's other inputs are kept with the release evidence, outside the site.
- **The fields on stage** are the rerun's own. `fea-field.py` registers the FE surface to the tour
  model (STL surface to FE surface: median 0.019 mm, max 0.30 mm) and writes
  `assets/model-tour/steering-fea-20261204/lower-shaft-field.bin.gz` (56.7 KB gzip):
  - 2,906 vertices and 5,022 triangles;
  - the displacement at each surface node, in mm, as a fraction of the legend's 0.0842 mm
    (positions, normals, indices and this field byte-identical to the 2026-12-03 asset);
  - the von Mises stress: SolidWorks' element values averaged at each surface corner node, as a
    fraction of the legend's 272 MPa, the averaged field's own surface maximum (272.1 MPa) to the
    MPa. The scale is not clipped below it. That maximum is at the edge of the upper fixed cross
    hole, where the study holds the shaft: an effect of the restraint, not of the section. The plain
    shaft section reads about 118 MPa (green). SolidWorks' own nodal plot of the same run peaks
    higher at that edge (396.3 MPa; element maximum 303.3 MPa): a different averaging of the same
    results, recorded in `provenance.json`.

  Both are drawn in SolidWorks' default rainbow (blue at 0, red at the maximum, hue 240 to 0).
  Nothing is deformed on stage, so no scale factor is shown. `provenance.json` beside the
  asset describes it.
- **Drafting.** The torque is a circular arrow round the spline bore, where it went in. From
  this side the true circle is seen almost edge-on, so it is drawn as a drafting ellipse
  opened on the screen (0.38 of its width, and at least 16 px beyond the outline on each side).
  It is open behind the shaft: both ends stop just clear of the outline, and it ends in a
  filled head. Its direction is a drawing convention: in a linear analysis the
  sign does not change the magnitudes. The fixture is the drafting symbol for a fixed support
  (a base line and its hatch) beside the pinion joint's cross holes, which sit inside the
  pinion housing in this view.
- **Timing.** The camera lands in 1.5 s. The displacement then sweeps on from the fixed end to
  the loaded end over 1.15 s, the order in which displacement grows, and holds; in beat 8 the
  stress wipes over it the same way (0.9 s), holds, and fades back to the plain shaft before the
  beat ends. Everything is a function of the tour time, so it is seek-exact and reversible.
  Reduced motion shows each beat whole and still.
- **Not claimed.** The page names no material and gives no factor of safety at the fixed cross
  holes. A reader who knows a yield strength could read the 272 MPa top of the stress legend
  against the factor of safety; the caption says the peak is where the model is held.

### Clean fields (fix2/c, 2026-12-04; the shared renderer, both tours)

- **What was wrong.** The owner reported grey patches over the shaft's field. Two causes:
  - *Inside the coloured band:* the field is the FE mesh's own surface, a different tessellation of the
    part than the site's STL (on the shaft up to 0.30 mm off it; on the vine's plates and brackets up to
    about 6.5 mm where they were edited after the run). It was drawn over the part with a depth test and a
    polygon offset of a few depth units, micrometres here, so wherever the STL lay outside the FE surface
    (a vertex line along the shaft, facets at its shoulders and in the cross holes) the part won and its
    own grey (on the vine, its blue) showed through. The FE mesh itself has no holes (welded, both assets
    are closed; `releases/.../fix2/c/out/topology-*.json`).
  - *Across it:* the parts round the shaft in this view (the upper yoke over the loaded end, the clamp
    collar and its screws, the magnet mount and magnet, the bearing cage's printed parts, and five small
    steel parts identified only by where they sit on the collar and cage) stood in front of it, veiled white.
- **What the renderer does now.** The FE surface is drawn nearer the camera in depth only (its picture does
  not move; `field.lift`: steering 0.4 mm, vine 0.6 mm), and under it each analysed part's own surface
  carries the field (a skin: every vertex takes the value of the nearest FE node of that part; steering 1
  part, 1,468 vertices, nearest nodes within 1.4 mm; vine 37 parts, 36,582 vertices, nearest nodes within
  13.4 mm, 9.2 mm at the worst part's 99th percentile). Where a part still stands outside the lifted surface
  (silhouettes, the vine's edited ends), the skin's colour shows, never the part's. Both follow the same
  sweep, wipe and fade. Built once when the field arrives (5 ms steering, 47 ms vine, desktop Chrome).
- **What leaves the stage.** In the steering FEA beats, the parts in front of the shaft
  (`FEA_CLEAR`, 18 parts, until 2026-12-21; since then every other part slides off the stage instead, found by casting rays through the shaft at every stage width) fade out as the
  displacement beat's camera lands (0.5-1.3 s) and come back as the stress beat's field fades (5.3-5.65 s),
  veiled as they fade, so every other beat is unchanged. The pinion and rack housings stay at full shade,
  as in every beat (they cover only the shaft's end where it enters the pinion joint). The field is never
  drawn on a part that was not analysed.
- **Only with the field.** The legend, torque, fixture and load arrows are drawn only once the field is on
  stage; a field that fails or has not arrived leaves the part plain with its caption.
- **Narrow stages.** The legend is two rows (the title; the bar with its ends beside it).
- **Measured** (`releases/.../fix2/c/c-record.json`): inside the analysed parts' silhouette at the holds,
  device pixels that are grey or white or unchanged from the frame before the field: steering, 2000 x 1100
  DPR 2, 1,366 of 83,680 before, 0 of 116,156 after (the interior grows because nothing covers the shaft
  now); every width and both pages 0 to 12 after. Vine (the verifier's own measure, 1440 DPR 2): 3,917
  part-blue pixels before, 0 after.

## Clearance gate

- **Command:** `node tools/model-tour/clearance.cjs [--out <dir>]`.
- **Method:** a triangle–triangle check over R1 at w ∈ [−45°, +45°] in 0.05° steps
  (1,801 poses). The mechanism has one degree of freedom, so this covers every pose the
  tour can show.
- **Pass condition:**
  - no new contact against the neutral pose, with a 0.05 mm coaxial-fit tolerance (a screw meets the pinion's shank it goes through in
    every pose, so that pair is not judged here);
  - the joint-1 fork overlap no deeper than under the live rig.
- **Result (2026-12-03):** pass at ±45°.
  - 0 new contacts.
  - The tolerance was not needed for any new pair.
  - Joint-1 depth peaks at neutral: 1.0287 mm, the same as under R0.
  - Positive controls: rack-only contact from −1.100 in; a middle-shaft-only turn makes
    contact at 4°.
- **Result (2026-12-23), on the live package with the bearings, cross screws and nuts** (67 parts, 175,530 triangles; the gate now reads
  the package `assets/studio-motion/index.json` names, it was pinned to the first published one): pass at ±45°, 0 new contacts, joint-1 depth
  as before, both controls as before.
- **Evidence:** `releases/model-story-20261203/steering/build/clearance/clearance.json`.

# Steering tour, v3 (files dated 20261215, built 2026-12-15): a second chapter, "How it was made", and fixes

The steering tour now has two chapters on one stage: **Design** (the eleven beats above, 67.85 s) and
**How it was made** (five beats, 53.8 s; the whole tour 121.65 s). The step row shows one chapter's steps at a
time with a chapter switch ("Design", "How it was made") before them; Replay starts at the first chapter, the
tour does not loop, and every Design beat is the 2026-12-05 one except the fixes listed at the end of this
section. `tools/room-tests/model-tour.test.mjs` compares the Design chapter with the 2026-12-05 module at every
13 ms of each beat; `tools/room-tests/model-tour-made.test.mjs` covers the second chapter.

## The words

Each making beat's title and line is a line of the page's own supplement section "How it was made"
(`case-study-supplements.js`, `caseStudySupplements.steering.sections[4]`, new on 2026-12-15; the tour's copy is
`MADE_TEXT`, and the room test checks they are equal). The five lines and their sources:

| Beat | Label / value | Source |
|---|---|---|
| Lathe | "Lower steering shaft, turned" / "Turned to its 22 mm and 19.05 mm diameters and bored at both ends." | the owner's request (the lower shaft on the lathe); CAD of `mat_steel_part_11` (the turned profile read off the mesh; a bore at each end, 15.875 mm and 12.827 mm) |
| Mill | "Lower steering shaft, milled" / "Four flats and two 4.05 mm cross holes, machined on the mill." | the owner's request (the lower shaft on the mill); CAD (four flats 19.99 mm across). The hole size is the owner's as-built dimension (2026-12-15: the real holes are 4.05 mm, a snug fit on the M4 screws); the CAD, the published mesh and the mill beat's drawn holes say 5.05 mm. Until 2026-12-15 the line said "5.05 mm", the CAD's number. That the holes too were made on the mill is inferred |
| Lathe | "Upper bearing cage, turned" / "Turned from 3 in rod, with both bearing seats bored to 1.625 in." | the owner's request (the upper bearing cage on the lathe); the order sheet's 3 in rod for the upper bearing cage (that the cage was cut from that rod is inferred from the order's stated purpose); CAD seats 41.275 mm = 1.625 in |
| TIG | "Splined inserts, TIG-welded" / "Welded into both ends of the shaft between the U-joints." | the published U-joint photo (`assets/linkedin-u-joint.webp`: a bead at each end of that shaft); the owner's request (TIG welds of the steering shafts to their splined joints) |
| TIG | "Rack mounts, TIG-welded" / "Cut from 3/16 in plate, then TIG-welded." | the order sheet's 3/16 in plate for the steering rack mount, CAD 4.699 mm; the owner's request (the rack mount TIG-welded). "Rack mounts" here are the plate tabs, not the rack mounts bought with the rack |

Clauses that rested only on a plan or a slide were left out (2026-12-15, at release): how the plate was cut, and a
weld at the top of the lower shaft (the published column photo is too coarse there to show a bead or its absence).
No line names a material, says who did the work, or uses "every".
The step labels ("Lathe", "Mill", "TIG") are the processes the lines name. No number on stage is new: each is in
the line above it.

## What is schematic

Everything the chapter adds is built in `project-model-tour-steering-20261215.js` (`MADE_PROCEDURAL`) and drawn
as parts of the model, in plain colours (greys, a warm off-white cup, a dark torch head; no emissive material,
no blue, no glow; the arc is a 0.9 mm warm-white point). It is hidden at rest: with every chapter channel at 0
(the whole Design chapter, exploring, the tour's end) the stage is the published model.

- **The geometry the parts end as is the published model's.** The turned profiles were read off the meshes
  (axis frames fitted to the rings of `mat_steel_part_11` and `mat_steel_part_15`). The room test measures the
  last state against the published parts: the cage's turned bar within 0.002 mm of every vertex of
  `mat_steel_part_15` (measured 0.0009 mm); the shaft's within 0.002 mm of every vertex of `mat_steel_part_11`
  but the cross holes' rims on the flats (s 9.5-21.5 mm, inside r 10.35 mm), which the mill makes next. Then
  the stock gives way to the published part.
- **Stock.** The shaft from a 25.4 mm bar, 147 mm long (the order sheet lists 1 in round bar for the steering
  shafts; that this bar is the one is inferred). The cage from a 76.2 mm (3 in) bar, 43 mm long (its length is
  schematic).
- **Order of operations, tools and work holding: inferred, not recorded.**
  - Shaft, lathe: held by its pinion end in a three-jaw chuck; face the top end; turn the 22 mm outside; turn the
    19.05 mm outside with its cone; drill the top bore (12.83 mm); turned end for end into a second chuck; face
    the pinion end to length; bore it (15.87 mm) with its entry chamfer. Seven operations, the chuck change
    among them.
  - Shaft, mill: the published shaft indexed a quarter turn at a time under a 12 mm end mill (each flat faces
    the cutter in turn: 0, 90, 180, 270 degrees), then two holes drilled through opposite flats (the second
    after one more quarter turn, shown as the full turn back to 0). The material the cutter takes is drawn back
    on as caps and plugs that shrink as it cuts.
  - Cage, lathe: held by one end; face; turn the 48.26 mm outside with its chamfer; drill through; bore the first
    bearing seat; the part is turned round (180 degrees through its middle, the chucks out meanwhile); face the
    other end to length; bore the second seat; chamfer that end; turned back.
  - The tools are schematic solids (the tooling is not recorded): a square-shank turning tool and a boring bar,
    each with a dark insert at its cutting end (coloured per vertex); a twist drill (two flutes, 30-degree helix,
    118-degree point) and a four-flute end mill (flat face), their flutes cut into the plain cylinder of their
    radius, so a fluted tool never reaches past where the plain one did. The chucks are a body and three jaws,
    turning slowly (0.35 turns a unit of their channel; the stock is round, so only the jaws show it). No machine,
    vice, coolant, chips or spindle speed is shown.
- **Welds.**
  - Splined inserts: two seams, where the shaft's end face meets its insert's neck at both ends of the shaft
    between the U-joints (`mat_steel_part_12`, at s = ±25.72 mm from its middle), the beads the published U-joint
    photo shows. The lower shaft's insert and the upper shaft's insert (`mat_steel_part_9`) are not shown welded:
    no as-built record shows those joints welded. The lower shaft stays on the stage beside the welded shaft, as it
    sits in the column. A fillet bead in the corner (legs 2.25 by 2.35 mm, schematic), its crown rippling 28 times
    round a seam; each seam takes 3.15 s of the beat.
  - Rack mount: the two T-joints under its top plate, where each side tab's inner face meets the plate, 31.75 mm
    each; a fillet bead with 3 mm legs (schematic), 16 ripples a seam. The mount's outer seams and its joint to
    the chassis are not shown (plan step 7 welds it to the chassis; the chassis is not in the model).
  - Each bead is laid from its start along its seam as the channel runs: 160 stations fixed along the seam,
    those past the front waiting at it, so a laid stretch never moves (tested). One seam at a time.
  - The torch: a tungsten, a ceramic cup and a dark head (no handle, no cable, no filler rod), leaning into the
    joint about 23 degrees back from the direction of travel on the mount (a push angle), 2 mm back from the
    arc's point; it comes in, lays its seam, and backs off. The arc's point is 0.9 mm out of the joint's corner
    along both legs, inside the bead as it is laid. Filler, amperage, gas and who welded are not stated anywhere
    the tour draws from.
- **Leaders.** The mill beat's ends on a flat beside the first cross hole; the welds' on the last-laid bead's
  crown, drawn only once that bead is laid and the torch has gone. The two lathe beats have none (the bar is the
  only thing on the stage, and a line to it would cross the chuck).
- **Cameras.** Lathe beats square to the axis, a little from below (the turned profile reads as a silhouette;
  the up-facing faces would mirror the room's ceiling light); the cage into its bore from a little above; the
  mill close on the pinion end (the rest of the shaft runs off the stage); the inserts along the column; the
  rack mount from below its top plate. The last beat returns to the cover framing before the end.
- **Fix found by the clearance check (2026-12-15).** The insert seams' arc point was first set with the
  mount's numbers read as a radius (0.9 mm from the shaft's axis), which put the tungsten inside the shaft; the
  check found it (201 failing poses), and the point is now in the bead's section (the arc at r 7.71-9.3 mm, the
  tungsten's tip above the crown, both tested).

## Clearance gate (the making chapter, `--made`)

- **Command:** `node tools/model-tour/clearance-motion.cjs --made [--out <dir>]`.
- **Method:** the steering rig's pose (`STEERING_RIG.pose`, the wheel and the five chapter channels) at every
  1/30 s of the second chapter and at every channel key and every part-clearing key (±0.1 ms), repeated poses
  skipped; the model's parts as the renderer shows them (each beat's `clear` list, re-implemented), and the
  chapter's own stock, chucks, tools, beads, torch and arc; every pair of shown parts, BVH plus the exact
  triangle-triangle test of `clearance.cjs`. Pass: no pair touches that did not touch in the assembled model at
  rest (rigid parts of one group skipped), except the listed working contacts: a chuck's jaws on the bar; the
  bar on the part it becomes (it is drawn over it); a tool on the bar it cuts; the mill's caps and plugs, cutter
  and drill on the shaft; a bead on the parts it joins; the arc in its bead.
- **Result (2026-12-15, rerun at release with the two insert seams):** pass, 1,191 poses, 0 failures, no other new
  contact. The working contacts seen, in poses: chucks on bars 99-162; turning tools 9-35, drills 3-7, boring bars
  8-10; the mill's caps and plugs on the shaft 262, the cutter on them 25 and on the shaft 48, the drill 0; the
  insert beads on the inserts (`mat_steel_part_7` 89, `mat_steel_part_10` 182; on `mat_steel_part_12` 0: its end face is coplanar with the bead's flat leg
  within 0.001 mm, below the exact test's tolerance); the mount beads on the mount 143; the arc in a bead 56-86 and
  never on the torch (a 1.1 mm gap). Positive controls: the torch moved onto the laid stretch of the last insert
  bead touches it and `mat_steel_part_7` (2 new pairs); the lathe's turning tool moved into its chuck touches it (1).
  Evidence: `releases/steering-made-20261215/verify/_out/clearance-made/clearance-made-steering.json` (the
  candidate's three-seam run: `releases/steering-tour-v3-20261214/build/_out/clearance-made/`).

## Fixes to the Design chapter (2026-12-15)

- **Captions (T2):** every caption is on screen at least 4.3 s and 0.18 s a word (title, line and evidence,
  the longer of the wide and narrow wording). Result 6.2 s (was 5.95), its line from 1.55 s; Goal, Requirements
  and Build lines from about 0.8 s; the stress beat 6.05 s (was 5.75), its line to 5.4 s. The chapter is 0.55 s longer.
- **FEA beats (T3):** the parts the first list left floating once the upper yoke had gone also fade (the lower
  joint's yoke, the middle shaft with its yokes and inserts, the support arm and its two screws), and the pinion
  housing seen through the shaft's upper cross hole fades with them (the grey dot in the hole). The rack and
  rack housings stay.
- **Framing (T6):** the Result beat frames the rack too, the U-joint angle beat the wheel's plate, the phasing
  beat has a wider margin (1.12): nothing the caption names runs off the stage's edge.
- **Phone leaders (T7):** a beat may route its narrow-stage leader round the model (`leader.phone`) rather than
  straight up through it; chosen per beat by scoring the stage pixels the line crosses at 320, 390 and 768.
  `leader.phonePoint` (2026-12-22, optional) is another point on the same part for narrow stages: the FEA beat's leader comes
  in from the right there, to the rim's right side, clear of the legend at the upper left.
- **Travel label (T8):** beat 10's travel mark and rate at 12.5 px, kept inside the stage 10 px from its sides.

# Steering tour, v4 (files dated 20261216, built 2026-12-15): the fatigue estimate

The Design chapter gains a twelfth beat after the von Mises stress: **Fatigue** (10.2 s; the chapter 78.05 s, the
whole tour 131.85 s, 17 beats). The engine, renderer, styles and the two tour modules were copied to new files dated
20261216 (the 20261215 files stay in the repository, no longer referenced); apart from the fatigue beat and what it
needs, the steering tour is the 2026-12-15 one, and the vine robot's module differs only in its import line.
`tools/room-tests/model-tour.test.mjs` still compares every other Design beat with the 2026-12-04 module (the beats
after the fatigue beat take camera keys one higher); `tools/room-tests/model-tour-fatigue.test.mjs` covers the new beat.

The owner's words for it (2026-12-14 and 2026-12-15, the only owner authority; every other choice below is an agent's):
a fatigue animation, a minimum fatigue life contour plot, based on the number of corners; the Michigan 2024
course, as in the brake simulation; 22 km endurance, one fully reversed cycle per corner; 100 N·m for the fatigue
analysis, the bottom M4 screw holes expected to fatigue first; the screws are grade 12.9, so the screws' fatigue is
to be done, and the shaft may be written as predicted infinite life; use fastener fatigue data, the screws pass through
the shaft with a nylon lock nut on the other side, the torque is not remembered and a reasonable one may be assumed;
and, shown about 4.7 and 6.0 endurances, take 5 events for the fatigue animation and release it. (English renderings
of the owner's Chinese; the originals are quoted in `AGENT_HANDOFF.md`, 2026-12-15.)

## The words

The beat's title, line and evidence are the page's own supplement section "Fatigue estimate"
(`case-study-supplements.js`, `caseStudySupplements.steering.sections[5]`, new on 2026-12-15; readability fixture
`tools/readability-tests/approved-edits-20261215-fatigue.json`). The five items and their sources:

| Item | Value | Source |
|---|---|---|
| Load case | "±100 N·m, fully reversed once per corner: 279 cycles per 22 km endurance event on the Michigan 2024 course (1,260 m lap, 16 corners)." | the owner (100 N·m; one reversal per corner; 22 km; the Michigan 2024 course of the brake simulation); the lap and its 16 corners from that simulation's track; 22 km = 17 laps and 7 corners = 279 cycles (agent arithmetic) |
| Life (2026-12-28) | "About 5 endurance events if every corner reaches 100 N·m. That is for the two M4 class 12.9 cross screws, from fastener fatigue data; infinite life predicted in the plain shaft section." | the owner ("about 5", class 12.9, fastener data, "predicted infinite life" for the shaft); the agents' estimate gave 4.73 and 6.00 endurance events for the two screws (below) |
| Numbers | "Screws: on the order of 10³ cycles. Plain shaft section: 127.6 MPa alternating (von Mises)." | the estimate (1,320 and 1,675 cycles); √3·16T/(πd³) on the plain Ø19.05 mm section at 100 N·m (a von Mises equivalent of the torsional shear) |
| Screw fit | "Each passes through the shaft, with a nylon lock nut on the far side." | the owner |
| Basis | "An estimate, not a test. It assumes the screws bear snugly in their holes; the tightening torque is not known and was assumed; the 100 N·m case is twice the 50 N·m design load." | the analysis' assumptions; the owner (the torque not remembered, an assumed value allowed); the page's 50 N·m calculated design load |

The independent verifier reworded two items of the candidate: the basis item said "An estimate, not a test: no part
was fatigue-tested ... a tightening torque that was not recorded", and no record or owner statement says no part was
ever fatigue-tested (the owner said only that he does not remember the torque); the numbers item now says the shaft's
127.6 MPa is a von Mises equivalent.

On stage: the title is the load case's first clause ("±100 N·m, fully reversed once per corner"; narrow stages
"±100 N·m, fully reversed"), the line is the life item (narrow stages: its first clause, "About 5 endurance events
if every corner reaches 100 N·m"), the evidence "Estimate" (the basis item's word), the eyebrow "Fatigue".
The legend reads "Von Mises stress (MPa)", "0" and "1,100+". No line names a material, says which screw fails first,
or states a pass or fail; the page's factor of safety 2.1 is not restated or changed.

## What the beat shows, and what is schematic

- **The two cross screws are not in the CAD.** (Since 2026-12-23 the live model has a pair too, on the same axes and with the same
  sizes and finish; this beat keeps its own, which its field is drawn on, and the model's are off the stage.) They are drawn (`FATIGUE_PROCEDURAL` in
  `project-model-tour-steering-20261216.js`): each a socket head cap screw (head 7 mm across, 4 mm high, 3 mm hex
  socket), a shank drawn 3.8 mm across, and a nylon-insert lock nut (7 mm across flats, 5.05 mm high with its
  collar) on the far flat, the screw's end 4.9 mm past it (an M4 x 30). Head and nut sizes, the length, the finish
  (dark screws and nuts, white nylon; the nuts were light grey until 2026-12-23) and which side the heads are on are schematic; the heads are on the
  camera's side. Each sits on the fitted axis of its field surface (below): 0.02 to 0.03 mm from the shaft's axis,
  within 0.9 degrees of the CAD cross hole's axis. On the published shaft the shanks clear the 5.05 mm holes' walls
  by 0.5 mm (the CAD's holes; the real part's are 4.05 mm, a snug fit, per the owner on 2026-12-15, and the drawn
  shaft still follows the CAD), and the head and nut sit on the flats within 0.011 mm (measured; the room test allows 0.05 mm into the flat and 0.15 mm short of it).
- **The colour is the static von Mises stress on the screws, not a life.** The asset
  `assets/model-tour/steering-fatigue-20261215/cross-screws-field.bin.gz` (75,878 B; 4,038 vertices, 7,812 triangles;
  the layout of the shaft's field asset with one field) holds the two screws' surfaces between the shaft's outer flats
  (plain 4.0 mm cylinders, no thread, head or nut) and the stress at each surface node of a SolidWorks static study at
  100 N·m with contact at the shaft's holes (the coarser of two meshes), divided by 1,100 MPa and clipped (the surface
  maximum is 1,170 MPa, so the legend ends "1,100+"). Because the load is fully reversed, the static stress at +100
  N·m is the amplitude. The peaks depend on the mesh (the finer mesh peaks at 1,747 and 1,965 MPa) and are not used
  for the life. Colouring by cycles (a "minimum fatigue life" plot) was not done: the life is an arithmetic estimate
  on nominal stresses, two numbers, not a field; the life is the caption's number. Its public provenance is the
  `provenance.json` beside the asset (derived numbers and assumptions only).
- **The life estimate (offline, not a SolidWorks fatigue study).** VDI 2230 Part 1 endurance values for threads
  rolled before heat treatment (70.1 MPa amplitude at 2 x 10^6 cycles, slope exponent 3, independent of preload;
  recalled from the standard, not read from it, and corroborated by a secondary source that also reports test lives
  2 to 4 times shorter than this line; the owner asked for fastener fatigue data, the data set is the agents' choice) on
  the nominal stress amplitude on the M4 stress area (8.78 mm²) at the shear plane between the shaft and the pinion's
  hollow shank inside it, bending and average shear combined (or the peak transverse shear where it governs), from the static
  contact study on the finer mesh: 1,320 and 1,675 cycles = 4.73 and 6.00 endurance events (4.67 to 6.12 across
  meshes and a bonded variant). A second data set (Shigley's ISO 12.9 rolled-thread endurance strength, Goodman for
  the assumed 3.0 N·m tightening torque) gives 1,000 cycles or fewer and 1,115 cycles. Every snug case lies between 1,000 cycles
  or fewer and about 4,600 (3.6 endurance events or fewer to 16.6; the cases the S-N data resolve span 4.0 to 16.6);
  a hand model of the joint gives 2.7 to 2.8. Below 10^4 cycles the S-N line is extrapolated; axial
  thread data are applied to bending and shear. With the CAD's 5.05 mm holes (a clearance fit) a hand model gives an
  elastic nominal stress on the stress area above the screws' tensile strength (the section would deform plastically
  in both directions on every cycle, at about 75 to 77 % of its full plastic moment) and no stress-life is claimed:
  the estimate assumes the screws bear snugly. Which screw is shorter-lived is not stated (with the clearance holes the analysis cannot rank them).
  (Added 2026-12-15, after the estimate: the owner says the real shaft's cross holes are 4.05 mm and a snug fit, so
  for the shaft's holes the snug-bearing premise now rests on the owner's statement rather than on an assumption. The
  analysis used 4.0 mm holes and was not rerun. The real pinion shank's hole size is still not known; the vendor
  model's is 3.175 mm.)
- **The shaft:** 127.6 MPa alternating (von Mises) on the plain section (the solid Ø19.05 mm neck), below the
  endurance limits estimated in the shaft analysis (estimated S-N curves, not tested), which are about 1.7 to 2.0
  times this stress across the two assumptions tried: "infinite life predicted", as the owner allowed. (The candidate
  said "a load factor of about 4 to 5" against the endurance limit; 4 to 5 is the ratio to the S-N strength at 279
  cycles, not to the endurance limit; corrected by the independent verifier.) Not assessed: the cross holes' edges
  (the shaft study's local peaks there are not converged) and the splined end, where the shaft is bored (r 6.41 mm)
  and the nominal von Mises stress at full torque is about 160 MPa. No shaft material is named on the page or in the
  public provenance.

## Staging

- **Camera:** along the bisector of the two screws' head directions, the shaft upright (no tilt: a tilt along the
  shaft would bring one screw's end together with the other's), framed on both screws end to end and the shaft round
  them (margin 1.12). On narrow stages (below 900 px or portrait) the upright shaft runs off the stage's top, so the
  legend takes a band at the stage's foot instead of its top (`camera.legendBand: 'bottom'`, new in the renderer) and
  the model is framed above it, clear of the legend. The two screws read as two level bars,
  one above the other, each with its head at one end and its nut at the other.
- **Stage:** the parts the FEA beats took off stay off from the stress beat into this one; every other part fades out
  as the camera travels (0.1-0.9 s), the shaft to 30 % (see-through, 0.6-1.4 s, so the shanks and their field show
  inside it). The screws come in at 1.0-1.8 s, the field sweeps across the screen (along the line square to the view
  and the shaft) at 1.9-3.0 s, so both screws colour together, the one from its head and the other from its nut. The
  legend is drawn at 2.7-3.3 s, only once the field has loaded; it goes at 8.4-8.8 s, the field at 8.7-9.0 s, the
  screws at 9.0-9.4 s; the shaft is back at full shade by 9.7 s and every other part comes back at 9.4-9.9 s, only
  after the screws have gone (drawn through the pinion's hollow shank inside the shaft, part 20, whose cross holes are
  3.175 mm in the vendor model, they would pass through it); the build beat starts with the whole model, as before.
  Part 20 (named "the housing seen through the shaft's upper cross hole" in the module's `FEA_CLEAR` comment) is the
  pinion: in the tour's mesh it fills the shaft's Ø15.875 mm pinion bore at the cross holes (5.15 to 7.94 mm from the
  shaft's axis there) and runs 36 mm past the shaft's end out to 18 mm from the axis. Whether its holes were opened
  for the M4 screws is an owner question.
- **No leader:** a line to one of the two screws would rank them.
- **If the field fails to load**, the screws still appear, uncoloured, with no legend; the caption reads the same.
- **Caption:** 1.2-8.6 s (7.4 s; 32 words wide, 17 narrow; at least max(4.3 s, 0.18 s a word)).

## Clearance

The beat moves no part: the screws stand still in their holes while shown, and every other part only fades.
`clearance-motion.cjs --made` (the making chapter) builds the screws with the other procedural parts and finds them
hidden there (their channel is 0 outside the fatigue beat); its copy of the renderer's `clearAt` now honours the new
`floor`. `node tools/model-tour/clearance-motion.cjs --fatigue [--out <dir>]` sweeps the fatigue beat the same way
(every 1/30 s and every channel and clear key): the only new contacts allowed are the two screws seated in the lower
shaft (`FATIGUE_WORK`: head and nut on its flats); positive control: the upper screw moved onto the lower one's centre
at the hold. Its first run found both screws through the pinion's shank (part 20, whose holes are 3.175 mm) for
0.4 s as the pinion faded back in under the fading screws, so the screws now go (9.0-9.4 s) before
any part returns (9.4 s); the rerun: 37 poses, 0 failures, the control caught. The room test
`tools/room-tests/model-tour-fatigue.test.mjs` pins that order (no part but the shaft is shown while the screws are)
and checks the screws against the published shaft (shanks clear of the hole walls by more than 0.3 mm; head and nut
on the flats within 0.05 mm into them).

# Tours v5 (files dated 20261217, a label; built 2026-12-15 and 2026-12-16): the timeline navigator, "Fabrication", four look fixes

Owner words, the only ones behind this version (in English translation; the originals are quoted in
`AGENT_HANDOFF.md`, 2026-12-16): the tour's steps were "the numbers 1-12" and could the navigation be improved;
they approved the segmented timeline and four look fixes ("A + aesthetics 1-4"); then "change the segmented timeline:
rename 'How it was made' to 'Fabrication', it is more professional". The cross-hole size (4.05 mm, a snug fit) is
theirs too (see the Mill row above). Every specific below is an agent decision. Files: `project-model-tour-20261217.js`
(engine), `project-model-tour-render-20261217.js`, `project-model-tour-20261217.css`, and the two data modules
`project-model-tour-steering-20261217.js` and `project-model-tour-vineRobot-20261217.js`; the 20261216 files stay in
the repository, unreferenced and byte-identical. Cache label `navigator-20261215` on `case-study.js`,
`project-case-3d.js` and `case-study-supplements.js` (both detail pages). No asset, field, GLB, number, beat order,
timing, evidence word or `detailParagraphs` changed; caption words changed only for the hole size and the chapter name.

## The navigator (it replaces the numbered step marks)

- **Wide stages** (the caption beside the model): after Play/Pause and the chapter buttons, one timeline for the
  chapter on screen, a segment per beat, each as long as its beat (`trackLayout`: its share of the chapter is its
  duration over the chapter's). The segments are buttons (not a slider; never both), each named in full ("Step 3 of
  12 in Design: Requirements. ..."); one tab stop, Left/Right step (into the other chapter at a chapter's end),
  Home/End go to the chapter's ends, Enter/Space and assistive technology seek to the step's hold and pause, as the
  marks did. The line is 2 px, light grey (#dfe4e8) ahead and near-black (#15232f) where played: the played segments
  are full and the current one fills as its beat runs (a hovered segment's grey is #b9c2ca). Under it, the section names; adjacent beats with the
  same eyebrow share one (steering Design: Result, Goal, Requirements, Decisions, Analysis, Fatigue, Build, Final
  hardware, Validation; Fabrication: Lathe, Mill, Lathe, TIG; vineRobot: its nine). Every name is measured in full
  (`fitSections`). A section too short for its name and a 6 px gap (`LABEL_GAP`) is widened to fit, to at most 1.4
  times its share (`LABEL_STRETCH`), and never more than a sixth of the timeline in all (a `min-width` on its segments;
  the browser's flex layout shares the rest out by duration, so the other segments stay proportional to each other);
  a name that still does not fit is left out (blank, `data-blank`): never a number, never an ellipsis, and the tip,
  the caption, the steps' accessible names and the phone list carry it. Each name stands under its section as drawn.
  Narrow stages draw the line only and widen nothing. With Inter, steering's Design names all show at 1280 to 1440 px
  (Requirements is widened, at most 1.35 times its share at 1280); at 1024 "Requirements" and "Final hardware" are
  blank (at 900 also "Validation"); Fabrication and vineRobot show every name at every wide width. A mouse over the
  timeline shows a tip with the step's number, section and full title (a focused step shows it too). (Verifier,
  2026-12-16: the candidate showed a section's first step's number where its name did not fit, as "03" for
  Requirements among the words at 1440 px; the widening and the blank replace that. Also the verifier's: the names
  are fitted again when a resize crosses the narrow breakpoint and comes back; before, the timeline's observer read
  the layout it was leaving, so after a trip to 820 px and back names could spill into their neighbours (measured at
  1024: three spilled, two pairs overlapped; the same check failed at 1440).)
- **A pointer on the timeline**: a mouse or pen press seeks at once to the time under it and drags (the model follows,
  exactly: `trackTimeAt` reads the segments as drawn, the segment under the pointer and how far along it, so a section
  widened for its name keeps the map exact; with no widening it equals `trackTime`); a touch scrubs only once it has moved 8 px more across than up or down, so a vertical swipe
  that starts on the timeline scrolls the page (`touch-action: pan-y` on the track and its segments). While it scrubs
  the clock is held (`scrub`); on release the tour plays on if it was playing when the press began and otherwise stays
  paused where it was let go (as a video's scrubber does). A press that ends without moving is a seek to the time under
  it. Under reduced motion every seek snaps to the step's still pose.
- **Narrow stages** (the caption under the stage; since 2026-12-23 only from 701 px wide, see "Phones and the page's margins" below): one row of previous step, the current step's name ("03 / 12
  Requirements", the number within its chapter) and next step, over the timeline drawn as a line only (it takes no
  focus there; a sideways drag anywhere on the row scrubs). Tapping the name opens the list of every step (under its
  chapter's name for steering), upward over the stage, so nothing below moves; a step there seeks to its hold and closes
  the list; Escape, a press elsewhere or the focus leaving close it. The list does not pause a playing tour. Controls:
  steering 132 -> 88 px at 320 and 390 (the chapter buttons, then the row), vineRobot 88 -> 44 px; at 768 steering
  stays 88 px (it had chapters and one row of marks). The stage gets the height back: 390x844 steering 436 -> 480 px,
  vineRobot 462 -> 506 px; at 320 the stage keeps its 250 px and the section is 44 px shorter, so the three facts are
  44 px higher (320x568 steering: 53 px under the fold, was 97).
- Kept: Play/Pause/Replay, the chapter buttons ("Design", "Fabrication"), no loop, the pause offscreen and in hidden
  tabs, the text steps (no WebGL), `?story=classic`, the studio frame, Explore freely, the narrow and portrait caption
  variants and the three facts after the tour. Focus ring #15232f (was #245cab, the only blue in the old controls).
- Found and fixed while testing: on a phone, a sideways drag that started on a button of the row ended at once,
  because the button's implicit pointer capture was released when the row took the capture, and that release bubbled
  to the row's own `lostpointercapture` handler; the handler now acts only on the row's own capture.
- Verifier's fixes (2026-12-16): the section names above (no number fallback; widening; the exact pointer map); a press
  on the timeline after the tour ended showed "Replay" while the pointer was still down (a seek now clears the end, so
  the button reads Play); a new press while an old scrub never got its release (a lost `pointerup`) now ends the old
  one as cancelled first, so its hold on the clock cannot outlive it.

## Phones and the page's margins (2026-12-23, `guides-20261222`)

What the navigator section says of narrow stages now holds for tablets (701 px and wider) only. Up to 700 px wide, in both tours
(the last block of `project-model-tour-20261221.css`; every size and place is an agent decision):

- **The step is named once**, in the control row; the label over the title is not drawn. Title 20 px on 24 px lines, sentence 15 px
  on 22 px lines, broken evenly. The evidence word follows the sentence, in ink.
- **The row starts on the page's margin** (20 px): Play, the step's name (it opens the list of every step), then previous and next
  together at the right end. The chapters' names start on the same margin. Under reduced motion there is no Play and the name takes
  its place. A sideways drag that starts on Play scrubs like the rest of the row and does not press it; a tap still plays or pauses,
  a swipe up still scrolls.
- **The caption's box is as high as the tour's longest caption** at that width, so the stage keeps one height from step to step:
  96 px for steering (116 up to 367 px wide), 118 px for vineRobot (138 up to 359 px). Beside it the row is as before (88 px, 44 px without
  chapters). Stage heights: 390x844 steering 485 px, vineRobot 507 px; 390x664 305 and 327; 361x780 403 and 445; 360x640 263 and 305;
  412x915 554 and 576; 320x568 250 and 250.
- **A leader starts 9 px above the title's place**, measured where the title comes to rest, not where it is when the leader first asks.
- `phoneTitle` on a beat gives narrow stages a shorter title from the title's own words (vineRobot step 07, "Replaceable converters").
- `tools/hero-tests/model-tour-phone.test.cjs` walks both tours at eight sizes from 320x568 to 412x915: sizes, nothing cut, each leader on
  its part, one stage height, the row. `tools/room-tests/model-tour-phone.test.mjs` holds the stylesheet's block.

**Wide stages.** The page's margin is 64 px from 1101 px and 36 px below (it was 56). The caption stands on it, or further in on
windows wide for their height, as before. Up to 1100 px wide the views keep the 56 px of room they were framed in (`zoneFor`), so a view there is the
one d6e58247 shows and the words stand 20 px further from it. Without that the views grew toward the words, and in a 960x1000 window the mill's
vise touched them. White between the words and the first thing beside them (from 900 px wide; narrower stages have the words under the
picture), on the pictures, every 0.2 s of beats 08 to 10, each line's height widened by 4 px: at least 24 px at 900x700, 910x800, 1024x768, 1024x900 and
1100x780. In higher windows the mill's vise comes nearer: 22 px at 960x1000, 13 at 1100x900, 8 at 900x900, 1 at 1100x1000, and 2 px under the words at
900x1100, 17 at 1100x1200 (d6e58247: 0 px, then 6, 8, 19, 21 and 37 px under them). 8 to 15 px at 1101x780 and 1180x820 (the mill's table, the cage's tool), as on d6e58247; at least 21 px from 1280x800 to 2000x1000.
Frame 0 and a last step at home (vineRobot step 09) are framed by `tourHomeFit` in `case-study.js`. The vine robot fills its footprint (`solid` on its
`TOUR_PROJECTS` entry), and in windows nearly as high as wide it stood under the ends of the words, so `layoutTour` moves its framing right until it is 8 px
past the words' box; cover, arrival drawing and live model follow the one value (`data-tour-fit`). Common desktop windows, phones and tablets are as before.

## The chapter name

Steering's second chapter is "Fabrication" (it was "How it was made", the owner's change): the chapter button, the
steps' names ("Step 1 of 5 in Fabrication: Lathe. ..."), the phone list, the no-WebGL text steps and the page's
supplement section heading (`case-study-supplements.js`, steering `sections[4]`, id `steering-fabrication-sequence`;
its five sentences unchanged but for 4.05 mm) all read "Fabrication". No other heading on the page reads
"Fabrication" (the checks table has a row "Fabrication, installation, and use", not a heading). The v3 section above
keeps the old name as the record of what shipped then; so do the unreferenced 20261215 and 20261216 modules and the
published provenance.

## Look fixes

1. **One caption place (wide stages).** The caption stands at the page gutter, `top: max(76px, 50% - 112px)`, for
   every beat (it moved per beat before); the renderer centres the model in the stage width the caption leaves.
2. **Narrow leaders.** The five diagonal phone leaders (02 Goal, 04 and 05 Decisions, 08 stress, 12 Validation) are
   one shape: straight up from the caption, then a 28 px level run to the dot (`elbow-right`; the right side crossed
   the least model of the two at 320, 390 and 768). The other phone leaders keep their routes. The elbow crosses
   more model than the old diagonals did (pixels of the line over the model, old diagonal -> elbow): at 320 by 3-9 px
   (0-9 px in all), at 390 on 04, 05 and 12 (6 -> 33, 0 -> 18, 0 -> 27 px), at 768 on 04, 05, 08 and 12 (15 -> 63,
   6 -> 39, 18 -> 45, 0 -> 60 px); measured by `_work/routes.cjs` in the release folder. The dot is on its part in
   every case.
3. **Framing.** FEA displacement and stress (07, 08): framed on the analysed shaft and its drafting only (the lower
   yoke leaves in these beats, so the shaft sat low and small under an empty band). Build (10): framed on
   the whole column, so the wheel plate is no longer cut by the stage's top edge. Fatigue (09): the framing point on
   the shaft runs 40 mm past the screws (was 22), so its top is no longer cut flat. Beat 16 (insert welds) is unchanged:
   the lower shaft enters from the stage's bottom edge there, as before (context, not the subject).
4. **Fabrication materials.** The chuck is a darker grey (#646b72, was #a3aab1); the tool's insert near-black
   (#25282c) on a lighter holder (#9aa1a8; they were #3d4248 on #7d858d), so the cutting edge reads apart from its
   holder; the stock still shares the published shaft's material (`material.like`), so it keeps its metallic highlight
   and the handover to the published mesh is unchanged. Greys only, no emissive. The proposal's third part, a metal
   highlight, was not implemented: the stock's material and highlight are b322b692's.

**vineRobot's swap drop.** The navigator gives the phone stage 44 px back (390: 462 -> 506 px), so the converters
swapped in the Decisions and Validation beats drop 4.8 units (`MOVES.drop`, was 4.2; same timing, so they fall
faster): at 4.2 one was still 15.5-15.9 px inside the 390 stage's bottom edge just before it is hidden. At 4.8 every
swapped part is at least 27.8 px below the stage (both pages, 320 to 1440 px; 8.5 px in b322b692); the
reinforcement's drop (`cageAway` 4.2) is unchanged (at least 44.6 px below). `--rig` passes with 4.8.

**The field layers' first draw.** With the closer 07/08 framing, `tools/hero-tests/tour-fea.test.cjs` (a hold is the
same picture however it is reached) failed at 1440: the first frame that ever drew the field's layers (the lifted FE
surface over the shaft's skin) differed from every later frame of the same pose on 3 pixels by up to 13 levels, where
the two surfaces sit within the lift of each other. b322b692 does the same, on 4 to 7 pixels by 1 level, under its
smaller framing. In both frames the scene, the materials, the uniforms, the camera and the GL state read back the same,
so the cause looks to be below WebGL (it was not proven); drawing the layers once beforehand removed it (0 of 30 first
arrivals differed). So when a field's layers are built (the FE surface and its skins; the screws' field) the renderer
draws them once in the frame's camera, then marks the frame dirty, and the inspector draws it as usual over a cleared
canvas, so that draw is never shown (`warmLayers`; `frames.warmed` in `__caseTourRender.getState()` counts the layers).
Since 2026-12-22 that draw holds the layers alone: the model's own parts, drawn there before the first shadow map existed, were
refused one by one (52 WebGL warnings on each load of this tour, 123 of the vine robot's, in the releases before it).

## Tests

`tools/room-tests/model-tour-navigator.test.mjs` (segment lengths, sections, `trackTime`, the drawn-segment map
`trackTimeAt` with a widened section, the markup, the look: no ellipsis and no number for a name) and
`tools/hero-tests/model-tour-navigator.test.cjs` (Chrome: click, drag and keyboard seeks, read against the segments
as drawn, including a click three quarters along the widened section; the hover tip names each segment's own step;
the release rule; a vertical swipe on the row at 390 and 320 scrolls and seeks nothing, a sideways drag scrubs;
labels at six widths in both chapters: every name in full at 1280 and 1440, a blank (never a number) where a name
still does not fit; the page height through chapter switches, steps, playing and the list; one caption place at
1440, 1280 and 1024; the five elbow leaders' shape at 390 and 320; a drag that ends otherwise: a resize across the
narrow breakpoint mid-drag (and the names fitted again as on load once back at 1440), a touch scrub cancelled, a
click after the end; reduced motion; vineRobot). The
assertions changed in older tests, and why, are listed in the release folder's `candidate-record.json`; the
verifier's changes to the navigator tests are in `verify/edits/`.

# Tours v6 (files dated 20261218, a label; built 2026-12-16): a shorter Design chapter, the machines, chips; TIG light, a filler rod and heat tint; a turning cutter and V-blocks; the tailstock; a larger chuck; matte steel

Owner words, the only ones behind this version (in English translation; the original is quoted in
`AGENT_HANDOFF.md`, 2026-12-16): yes, add the metal highlight; the Design chapter is a bit too long, a few
unimportant beats can be deleted at the agent's discretion; in Fabrication the lathe's and the mill's material looks
the same as the part's, which must be fixed; the lathe and the mill can be modelled in more detail; and when
machining, chips should fly out. (The message was dictated; reading its "lace" and "meal" as lathe and mill and its
words for "the one inside" as the Design chapter is the agent's reading.) Every specific below is an agent decision, including which
beats were removed. Files: `project-model-tour-20261218.js` (engine), `project-model-tour-render-20261218.js`,
`project-model-tour-steering-20261218.js` and `project-model-tour-vineRobot-20261218.js` (vineRobot's module changed
only its import of the engine); the pages still link `project-model-tour-20261217.css` (the styles did not change). The
20261217 files stay in the repository, unreferenced and byte-identical. Cache label `machining-20261216` on
`case-study.js` and `project-case-3d.js` (both detail pages). No asset, field, caption, fact or page text changed.
A second message from the owner the same day asked for TIG light, molten metal, a filler rod and oxidation
colours, a turning mill tool and V-blocks: see "The owner's addition" below. A third, after the candidate's first
review, asked for the long bar's far end to be supported on the lathe and for a more natural heat-tint gradient: see
"The owner's third message" below. Four review fixes from the coordinating agent (not the owner's words) are folded
in: the caption's column kept clear of the machines, denser and more varied chips, a larger arc light with the pool
apart from it, and a readable V in the V-blocks. Two more messages that day asked for a larger chuck on the lathe and
for matte steel (the parts are steel, not aluminium, and were rather matte); see "The owner's fourth and fifth
messages" below. The matte steel replaces the highlight described next. A last review by the coordinating agent (not
the owner's words) asked for a heat tint readable at a glance on the darker matte steel, some tonal variation on the
rack mount's large plate face, and the shared steel's second revision (slightly cooler); see "Round 4" below.

## The Design chapter, shorter

Four beats are gone from the tour: Goal, Requirements, Decisions "Smooth torque transmission" (phasing) and Build.
The page keeps all of their text (the chapters, the supplements; only the tour stops quoting it). The kept beats keep
their durations, cameras, captions and leaders; the one change among them is that the bends beat's centre lines now
leave with its angle marks (5.45-5.75 s; they were carried into the phasing beat). Design is 8 beats, 55.2 s (was 12, 78.05 s); the tour 13 beats,
110.4 s (was 17, 131.85 s; 109.0 s before the tailstock made the shaft's lathe beat 12.6 s, was 11.2); Fabrication
starts at 55.2 s (was 78.05). Order: Result, Decisions (bends), Analysis
(ripple), Analysis (FEA), Analysis (stress), Fatigue, Final hardware, Validation, then the five Fabrication beats. The
new neighbours (Result to bends, bends to ripple, fatigue to hardware) take the engine's usual move: the camera
travels from the last beat's hold to the next one's while the wheel stands still, and the wheel turns only at the
holds (the 45° ripple hold and the -45° hardware hold, as before). Section names under the timeline: Result,
Decisions, Analysis, Fatigue, Final hardware, Validation. Three phone leaders keep the right-angle shape (bends,
stress, Validation); the other two were on removed beats.

## The machines (generic, schematic; no make, no logo)

The machines are now built out, and coloured apart from the part. Each is a few procedural meshes coloured per
vertex (`MACHINE_COLOURS`): castings a dark warm grey #3d3c39 (painted); chucks, tool holders and slides dark steel
(#4b4a47, holders #55534f); jaws and ground ways #5f5e5a and #77756f; inserts near-black carbide #1c1c1c; drills and
cutters black oxide #2e2d2b; quills #85837e. Each colour's blue is at most its red (no blue cast); no emissive. The
stock is the tour's matte steel with its own tones (round 3, below); the published part it hands over to carries the
same steel, so the hand-off steps only by the cut faces' lighter tone and feed marks.

- **Lathe** (shaft and cage): a three-jaw chuck (stepped jaws, a key socket between each pair, the spindle's nose,
  a groove round the body and a recess in its face); a headstock casting behind each chuck, with a bearing boss (the
  shaft's second chuck grips the other end, so its headstock stands there; the cage is turned round with its second
  chuck); a bed with two ground ways; a turning tool on its tool post (an 80° rhombic insert with its clamp screw on
  the holder's head, a square shank, two clamp screws on the post, the compound slide under it); drills in a keyed
  drill chuck with a knurled sleeve on the tailstock's quill (a drill above 16 mm in the quill directly); on the
  shaft's lathe two tailstocks (a casting on the ways with its barrel and a handwheel), one at each end in turn, and a
  centre drill and a live centre (see the owner's third message below); the cage's lathe draws no tailstock body (its
  43 mm bar is held in the chuck); the cage's boring bar in a sleeve holder.
- **Mill**: the end mill in a collet and its nut, and the drill in a keyed drill chuck, on the spindle's nose; these
  turn with the tool (`made-mill-cutter`, `made-mill-drill`), and the quill's sleeve and the head's casting above them
  stand still (`made-mill-head`, `made-mill-head-2`). A T-slot table is under the shaft, which lies in two V-blocks
  with a clamp each (see the owner's addition below). The earlier candidate's indexing head, collet and parallels are
  gone. The holder is built into the tool's mesh, so the mill beat's camera (which fits the shaft and
  `made-mill-cutter`) frames the tool's own vertices only (`frame`, the first vertices of the built mesh): the shot is
  the published one (its camera keys match 24e2dd9a's at 1440 and 390), and the holder above it is cropped or fades. The cage beat's camera fits its two chucks, so with the detailed chucks it sits
  1.2 % closer at 1440 (0.4 % at 390).
- Edges are bevelled (`addChamferBox`); flat faces have their own vertices, so the edges stay crisp.
- **The caption's column (review fix).** On a wide stage (where the caption sits over the stage's left side: 1024 px
  and up) every machine part and chip whitens to white across the caption's column: white to 2 px past the caption's
  right edge, back to itself 8 px before the model's region (`captionClear` in the renderer, one uniform set per
  layout; off on narrow stages, where the caption is under the stage). The work itself is never whitened, so behind
  the words there is plain white and no machine edge crosses them.
- **The cut stays the subject.** The machine parts whiten with their distance from the cut (a white mix in their
  own opaque materials, `machineFade`): the shaft's lathe from 80 to 190 mm about the cut, the cage's 45 to 125 mm,
  the mill 50 to 150 mm, turning tools 30 to 95 mm about their tip, drills and the mill's tools 40 to 120 mm. The
  standing parts (headstocks, beds and the table) show at most 40 % (`STAND` 0.4: at least 60 % white),
  and every machine part comes and goes with its tool or chuck by its presence (whitening as a whole, never
  see-through). The V-blocks, clamps and screws are part of the subject: they whiten only far from the shaft between
  the blocks (75 to 170 mm about s 70). The shaft's tailstock enters its framing from the stage's right edge (its
  casting cut by the edge; its barrel, quill and the live centre on the stage).
- The shaft lathe beat's camera now looks from the tool's side (`dir` [0.951, 0.2442, -0.191]; it was as far behind,
  [0.951, -0.307, 0.043]), so the bed is under the bar and the chips fall down the screen. It also fits two points
  168 mm along the bar, 12 mm either side of its axis, so the live centre and the tailstock's barrel stay on the stage
  at 1440, 1024 and 390; its view is 12.5 % taller than 24e2dd9a's (view height ratio 1.125 at 1440 and 390, from the
  camera keys).
- Size (final bytes, the owner's addition and third message included): steering's procedural parts other than the
  stocks and the beads are 46 meshes and 109,251 triangles (were 17 and 21,256): the shaft lathe 15
  meshes, 21,920 triangles (were 6, 8,536); the cage's lathe 10, 12,348 (were 7, 5,488); the mill 11, 11,608 (were 2,
  6,528); the weld props 9, 63,291 (were 2, 704: the torch and the arc; the heat tint's two ribbons are 49,583 of
  them); one instanced mesh for the chips (84 triangles). The shaft's stock is 21,312 triangles (was 17,280: the
  centre hole); the other stocks and the beads are unchanged. Brotli at quality 11: the steering module 54,232 B (was
  30,755), the renderer 39,972 B (was 33,272), the engine 17,878 B (was 17,884); the steering page's tour code
  112,082 B (was 81,911). In Chrome (counting WebGL draw calls each frame, natural play): a
  median of 10, 22, 9, 17, 14 draw calls a frame through the shaft lathe, mill, cage lathe,
  insert-weld and mount-weld beats, 1440 and 390 (6, 6, 6, 14, 8 before); the most, 311 calls, is the shaft beat's first frames, as the whole
  model leaves, the same as before.

## Chips

Steel-coloured (the matte steel's response a little lighter: 1.215 times its colour, #959aa1 with its revision 2,
metalness 0.85, roughness 0.48; the first rounds used #b3b0a9, 0.9, 0.26, a fresh-cut sheen), one `InstancedMesh` of a curled ribbon
(0.55 mm wide, wound 3 turns round a curl that opens from 0.7 to 1.25 mm, 3 mm long, 84 triangles), at most 160 at
once. (Review fix: the first round's stream, 36 births a second of one 2.1-turn curl at most 40 at once, read as three
or four small identical clumps.) While a tool cuts (the middle 60 % of each operation), births on a fixed grid of 150
a second, each source its share of them: off a turning tool's rake face, two throws (a slow dribble that falls by the
tool, and in 45 % of births a fast one that flies off), up and out and back from the feed; chips out of the mouth of a
hole being bored or drilled (along its axis and outward); short tight chips off the end mill's cutting stretch (about
70 degrees of its edge), flung along its turn. Each chip's launch speed, size, stretch and spin vary: on the lathe
1.05 to 2.15 times the ribbon's size, stretched 1.3 to 3.5 times along its curl (long springs); out of holes 0.9 to
1.6, 0.9 to 2.0; off the end mill 1.0 to 1.8, squashed to 0.35 to 0.7 (short tight curls); a spin of 10 to 55 radians
a second. Each chip's randomness is an integer hash of its birth's index (no `Math.random`); it rises, falls under the
machine's gravity (2,200 mm/s², toward the machine's down), turns, and shrinks to nothing over the last 30 % of its
life (0.48 to 0.95 s; 0.38 to 0.67 s off the end mill), before it lands. So the chips are a pure function of the tour's
time: seeking, scrubbing and playing backwards show exactly the chips playing forwards shows, and they start and stop
with the cut. None are drawn at a beat's dwell (a step chosen, the tour paused there), in a reduced-motion still, at
frame 0, at rest, exploring freely or after the end; a pause or a drag anywhere else shows the chips of that instant,
as a paused video would. On a wide stage they whiten across the caption's column like the machines. No sparks. Only
the three machining beats have chips.

## The highlight (replaced)

The proposal's look item 4 had a third part, "keep the metal highlight", not shipped in 20261217. The first two
rounds of this candidate eased the steel to a crisper, smoother finish through the machining beats (a rig channel,
`gloss`). The owner's fifth message (below) asked for the opposite: steel, rather matte, not as bright as the model.
The channel and its renderer code are gone; the matte steel below keeps only a soft sheen that shows the form.

## The owner's addition: TIG light, molten metal, a filler rod and heat tint; a turning cutter; V-blocks

Owner words for this part (the only ones; the original is quoted in `AGENT_HANDOFF.md`, 2026-12-16; in English
translation): when TIG welding there should be light and molten metal, and a filler rod; the oxidation colours should
be made too; the mill's tool head must be able to turn; the work holding should use V-blocks. Every specific below
(sizes, colours, speeds, timings, the way each is drawn) is an agent decision. All of it is schematic and illustrative:
no torch, rod, pool, tint, V-block, clamp or spindle speed was recorded. Captions, facts and the welded seams are
unchanged: only the two insert seams and the mount's two inner T-joints are welded; the captions make no process claim,
name no material and say nothing of who welded.

### TIG (both weld beats)

- **The arc.** While a bead is being laid, and only then (the torch down on its seam, the arc ramping in and out over
  3 % of each seam's run; never while the torch comes in, lifts, moves between seams or leaves): a small bright core at
  the tungsten's tip (a 1.85 mm taper, radius 0.75 to 0.22 mm, warm white #fff3e2, unlit) and a warm glow round it (an additive
  sphere, 5 mm on the inserts and 3.6 mm on the mount (review fix: were 2.6 and 2.0), brightest facing the camera and
  fading to its rim, steady in size; depth-tested as if one radius nearer the eye, so the plates and the cup's rim
  through it do not cut it with a hard line). Its strength (its light and its core, not the glow's size) varies by at
  most 6 % (two small sines of the tour's time, 3.5 % at 7.3 Hz and 2.5 % at 12.7 Hz): no strobing, no flash, the same
  at every seek. On the inserts the glow is still much smaller on screen than on the mount (at 1440, mid-seam, about 640 warm
  pixels on the inserts against about 2,950 on the mount).
- **Its light.** No three.js light was added. The arc's light reaches the tour's own parts (torch, bead, pool, rod,
  tint) through a uniform term in their materials (warm [1.5, 1.08, 0.7], falling off over 4.5 mm on the inserts and
  3.2 mm on the mount, none past 18 and 6 mm; review fix: were 3 and 2.2, 12 and 5.5 mm), and the model's own surfaces
  round the seam (to 20 mm from the bead on the inserts) through a ribbon of warm light laid 0.07 mm over them and painted per vertex from each point's distance to the arc and how squarely it faces it
  (`arcLightAt`; the model's materials are not changed). The mount's reach keeps it off the plate's hole. Arc and light
  are 0 whenever the arc is off.
- **The pool.** A small glossy ellipsoid (1.8 x 2.3 x 0.65 mm, roughness 0.14; review fix: was 1.5 x 1.9 x 0.6) at the
  bead's leading end, 1.0 mm ahead of the tungsten (was 0.6), growing as the arc starts and shrinking as it stops. It
  glows orange (its heat 0.78 at its middle to 0.66 at its rim, short of the yellow white), is not lit by the arc's
  light, and is drawn after the arc's glow and writes depth, so the glow does not whiten it: molten metal beside the
  arc's warm-white core, not under it. At 1440 px it is a few pixels across beside the glow.
- **The bead cools.** Each ripple is laid hot and cools from orange to the bead's metal over 0.08 of a seam's run
  (about 0.25 s on the inserts, 0.16 s on the mount) behind the arc (`beadHeatAt`, a per-vertex heat the materials'
  `heatGlow` reads).
- **The filler rod.** A thin rod (1.6 mm on the inserts, 2.4 mm on the mount) fed from the leading side, 20 degrees off
  the work along the travel, opposite the torch (which leans back from the travel or across it), its rounded tip 1.7 mm
  ahead of the arc dabbing into the pool's leading edge on every fourth ripple, backing off when the arc stops and at
  each seam's end. It shortens as the beads are laid (46 to 32 mm, and 50 to 35 mm) and never grows; its tip glows
  while it melts. It comes and goes with the torch.
- **The torch between seams** now fades out at one seam's end and in at the next (it used to jump 51 mm on the shaft and
  67 mm on the mount in one frame, while lifted).
- **Heat tint.** One continuous, soft gradient on the metal beside each bead, a see-through layer of the same steel
  with its colour changed; see the owner's third message and "Round 4" below (the first round drew it as five flat
  bands). Each point colours just behind the torch, once
  the bead beside it has cooled, and stays for the rest of the beat. The inserts' tint leaves with the welded inserts
  (the mount beat's first 0.7 s); the mount's with its beads as the model goes home (7.6 to 8.4 s into its beat); none
  in the Design chapter, at frame 0, at rest or after the end.
- **No hitch when a beat starts.** The new materials carry their hooks from the start, and once the model is ready the
  renderer compiles every tour part, hidden ones and their fade copies included (`precompile` on the rig), and the
  see-through copies of the model's own parts too (round 4: they are made then and kept), so nothing compiles when
  the torch appears or when the Fabrication chapter's first frame fades the whole model.

### The mill

- **The cutter turns.** The end mill and the drill turn with their collet nut or drill chuck and the quill's nose
  (`made-mill-cutter`, `made-mill-drill`); the head's casting above stands still (`made-mill-head`,
  `made-mill-head-2`). Speed as drawn: 0.9 of a turn a second (`SPINDLE`; 2 until 2026-12-22), clockwise seen from above (from the spindle), the
  hand that cuts with the right-hand flutes (`TOOL_HELIX`) and lifts their chips. At 60 frames a second that is 5.4
  degrees a frame, at 30 frames 10.8: far under half of the four-flute cutter's 90 degree symmetry, so it never seems to
  stand still or run backwards. A real spindle would turn far faster; this speed is for the eye. The flutes' lands and
  gullets are coloured apart so the turn reads. The angle is a function of the tour's time, so a paused frame or a
  reduced-motion still shows the tools standing at that time's angle, and a seek shows the same angle every time.
- **V-blocks.** The shaft is held on a matched pair of 90 degree V-blocks on the table, under its 19.05 mm section
  (s 50 to 68 and 106 to 124; the flats and holes, s 0 to 26.9, overhang the near block, so neither block is under the
  cutter or the drill's exit; the clearance check's drill-on-block control shows a block there would be caught). The shaft lies in both
  V faces, a line of contact on each, and a stirrup clamp over each block (its lips bearing up under the block's side
  slots, its screw with a tommy bar coming down on the shaft's top) holds it. The indexing head, collet and parallels
  of the earlier candidate are gone. For each 90 degree index (between the four flats) both screws turn up 2.5 mm
  (anticlockwise seen from above, a right-hand thread of 1.75 mm pitch), the shaft turns (by hand; the hand is not
  drawn), and they turn down onto it again before the tool cuts: the shaft never turns under a closed clamp
  (`clampOpenAt`). Sizes schematic: blocks 24 x 44 x 43.5 mm with a V about 34 mm across, a relief groove at its apex
  and a slot down each side. (Review fix, so the V reads: the blocks 24 mm long, were 18; their tops 3.5 mm above the
  shaft's axis, so the V faces show beside the shaft; each clamp 8 mm wide at the block's end toward the pinion, was
  10 mm in its middle, so the V and the shaft lying in it read over the block's far 14.5 mm and its end face, which
  faces the camera; the blocks a lighter warm grey #8f8b83, their V faces #625f59, apart from the stock.)
- **Touching at the faceted mesh.** The shaft's mesh is a 36-sided prism there (its flats up to 0.036 mm inside the
  true radius), so the V faces are drawn 0.02 mm in (`V_BLOCK.seat` 9.505 mm, the true radius 9.525) and the screw's
  pad at 9.519 mm, and the clamps' lips and the blocks' feet each 0.003 mm into what they bear on: they touch at every
  index, far below a pixel.

## The owner's third message: the tailstock and the tint gradient

Owner words for this part (the only ones; the original is quoted in `AGENT_HANDOFF.md`, 2026-12-16; in English
translation): on the lathe, because the stock is long, its other end also needs support; the TIG weld's oxidation
gradient is not natural enough. Every specific below is an agent decision (following the coordinating agent's
guidance, with the agent's sizes). All of it is schematic and illustrative: no tailstock, centre or tint was recorded.
The captions are unchanged.

### The tailstock (the shaft's lathe beat)

- **Order.** The top end is faced; a centre drill in the tailstock's drill chuck (a size 2 combined drill and
  countersink: a 1.6 mm pilot, the 60 degree countersink to its 5 mm body) cuts a centre in the faced end; the live
  centre feeds in and seats in it as the first outside pass starts; both outside passes (22 mm, then 19.05 mm with its
  cone) are turned with the bar held between the chuck and the centre; the centre withdraws 15.2 mm as the tool runs
  back from the second pass; the tailstock slides 66 mm back along the ways; then the drill bores the top end (12.83 mm,
  about 39 mm deep), which takes the centre away, so the finished part is still the published shaft. After the bar is
  turned round, the pinion end is only faced and bored, held in the chuck: it has no centre and no live centre, and its
  drill's tailstock stands off that end. The cage's 43 mm bar has no tailstock.
- **Parts.** Each tailstock is a casting on the bed's ways (90 mm long) with its barrel round the quill (20.5 mm
  radius) and a handwheel at its back, in the dark machine colours; like the headstocks a standing part (at most 40 %
  shown, whitening with its distance from the cut). The bed is longer to carry them. The live centre: a 60 degree point
  and nose (ground), a bearing housing with three dark flats that turns with the bar (the flats show it turning), its
  taper and the quill. The centre drill stands still (the work turns).
- **Time and framing.** The beat is 12.6 s (was 11.2): the extra 1.4 s is the centre drill (0.75 s) and the centre's
  feed and withdrawal and the tailstock's slide (0.65 s); each cut takes as long as before, and the final hold is the
  same 1.8 s. Its camera also fits two points beyond the bar's end (see the machines above), so the support stays
  on the stage at 1440, 1024 and 390; the tailstock's casting runs off the stage's right edge.
- **Clearance.** The turning tool and its holder pass the centre and the quill at the bar's end with no contact; the
  check lists the new working contacts and has a fifth positive control (below).

### The heat tint, one gradient (both weld beats)

- **Colours.** From the bead's toe outward on each face: a dull grey next to the bead, then blue, purple, bronze and
  straw, fading to bare metal with no outer line. Eight stops, as fractions of the tint's width, each a multiple of the
  steel's own linear colour (per channel; see "Round 4"): grey 0.62/0.61/0.60 at 0 and 0.66/0.65/0.64 at 0.1, blue
  0.58/0.69/1.0 at 0.22, purple 0.86/0.65/0.95 at 0.34, bronze 1.2/0.79/0.45 at 0.5, straw 1.2/1.08/0.6 at 0.68 and
  1.1/1.05/0.86 at 0.86, bare (the steel itself) at 1; interpolated by a monotone cubic (no overshoot between stops)
  and laid on 29 rows across (every 2.5 % of the width to 40 %, every 5 % beyond), so there are no bands. Its strength
  falls from 90 % at the toe to 0 at the outer edge (86 % at the blue, 84 % at the purple and bronze, 78 % and 40 %
  through the straw), times 0.8 on the inserts and 1 on the mount. Round 3 had the strength falling from 60 % (52 % at
  the blue, 38 % at the bronze, 26 % and 10 % through the straw): the cooler colours wider and fainter. (Reading
  "cooler" as the lower-temperature colours, which lie further from the bead, is the agent's.)
- **Lit, see-through, not painted.** A lit material with the steel's roughness and metalness, normal blending and
  tone mapping, in the same shadows; its alpha per vertex. The steel's shading and its soft highlight pass across it
  (tinted), and at 0 it leaves the metal as it was. Round 3 multiplied an unlit layer over the steel, which can only
  darken: on the darker matte steel it read as a faint dark smear. The first round laid bands over the steel at up to
  55 %.
- **Widths.** 11 mm on the insert's tube side and 7 mm on its far side; 10 mm on the mount's plate (round 3: 6) and
  6 mm on its tab (were 4.2, 3 and 2.3 mm). Each varies gently along its seam: two slow waves with seeded phases (8 % and 4 %; whole cycles
  round the shaft's closed seams, so it meets itself), and a little with the bead's ripples (3 %); on the mount it
  rounds off at each weld's start and stop (to 30 % at the seam's ends, which are the plate's ends) instead of being
  cut square. Seeded and fixed: the same at every load and seek.
- **The mount.** The plate's tint stops at its holes (it fades to nothing at each hole's rim; no triangle reaches into
  a hole). The tab's tint is drawn on its inner face beside each bead, but this beat's camera sees the tabs edge-on,
  so it does not show. A camera turned 19 to 33 degrees toward one tab's face was tried: it showed that face's tint but
  hid the other joint's bead behind its tab and put the torch's cup in front of the arc, so the camera was kept.
- **Edge-on faces.** The tint fades where its face turns edge-on to the eye: its alpha times smoothstep(0.08, 0.3,
  |n.v|) per fragment (TINT_FACING; the renderer's facingFade). Without it the tabs, edge-on in the mount's camera,
  squeezed the whole gradient into a one-pixel bluish line along each tab's silhouette: the gate's blue-pixel test
  flagged it at 390 (2 pixels, blue 41 over red and green), and 320 and 768 came within 1 of the threshold. With it
  the largest blue excess (b - max(r, g) over pixels with b > 90) was 14 in the mount beat and 15-16 in the insert
  beat at every width in round 3 (10-12 and 10-11 in 24e2dd9a's same beats); with round 4's stronger, lit tint it is
  24 and 25, with 0 pixels over 30, against the gate's 40. On the shaft's tube it trims
  the tint only at the tube's silhouette, where |n.v| falls below 0.3.
- **Unchanged.** It comes in behind the torch as the metal cools, stays for the rest of the beat and leaves with its
  parts; nothing in Design.
- **Blue and purple.** The temper colours include a muted blue and purple. They are the physical colours the owner
  asked for; the site's rules against purple and blue light are about the interface and the renders' lighting. They
  are muted (no channel more than 2.7 times another, the blue at most 1.6 times the red or green, never brighter than
  1.2 times the steel) and only in the two weld beats; the gate's blue-pixel test (b - max(r, g) over 40 with b over
  90) finds none at 320 to 1440.

## The owner's fourth and fifth messages: a larger chuck; matte steel

Owner words for this part (the only ones; the originals are quoted in `AGENT_HANDOFF.md`, 2026-12-16; in English
translation): the lathe's stock holder they actually used is bigger than the one in the animation, more than twice
the diameter; and when they machined the parts much of the metal was rather matte, not as bright as in the model,
especially the steering rods, the bearing cage, the splined joint and the welded mounting, which are all steel, not
aluminum. (A sixth message the same day, that the covers, the homepage animation and the 3D studio change to matte
steel too, is carried out outside the tour by the steel part of the same release; the tour takes its steel values from it.) Every
specific below is an agent decision. No size, material name or caption changed on the page.

### The shaft's lathe: a larger chuck

- **Chuck larger than first drawn: the owner's words; the exact diameter is schematic.** Both of the shaft beat's
  chucks are now 106 mm across (they were 44 mm, 1.75 times the bar's radius), about 2.4 times; 40 mm deep, with
  jaws 12.7 mm wide in proportion, their key sockets and the spindle's nose scaled with them. The jaws still grip the
  25.4 mm bar and, after the turn round, the 19.05 mm turned end, each over 9 mm: the grip radii are on the part, the
  chuck was not scaled as a mesh.
- **The lathe follows.** The axis stands 1.6 chuck radii over the ways (the bed, the headstock and both tailstocks
  follow the new swing); each tailstock's centre stays on the axis. The turning tool's compound slide starts 5 mm
  nearer the work than before (x -1, was -6), and a saddle with its cross slide (schematic castings) now carries
  each of the shaft's turning tools on the ways.
- **The cage's lathe is as it was** (its chuck is about 133 mm across on the 76.2 mm bar; the owner's remark is read
  as the shaft's beat, the picture they were sent; the two beats do not look inconsistent).
- **Framing.** The camera fits the bar, the cut, the tool and the tailstock's centre, pinned to the old 44 mm chuck's
  envelope, so the work keeps its size on the stage; at 1440 the larger chuck sits whole in the stage's left third,
  at 390 it is cropped at the stage's left edge. It does not reach the caption's column at 768, 1024, 1280 or 1440.
- **Chips keep clear of the chuck.** A chip whose start lies behind the face of the jaws holding the work (less than
  its own bound plus 0.5 mm in front of it) is not drawn, so no chip is thrown through the chuck.
- **The compound.** Its old 5 mm overhang toward the chuck was caught by the new swept check below on the cage's beat
  (the cage tool's compound inside the turning jaws' sweep at 81.87 and 81.9 s); moving the compound fixed it.

### Matte steel (both chapters)

- **The parts.** The splined inserts (mat_steel_part_7 to 10: read as the owner's "splined joint"; the purchased
  U-joint yokes, 3 to 6, and the quick-release spline, 2, are not), the lower, middle and upper shafts (11, 12, 13),
  the lower and upper bearing cages (14, 15) and the two welded rack mounts (16, 17, one per side), and the lathe's
  and mill's stock. Steel and a matte finish are the owner's words; the values are the agent's.
- **The values.** The site's shared matte steel (settled for the covers, frames, live model and studio as well),
  its second revision: base colour sRGB #888d93, linear 0.2462/0.2664/0.2918 per channel (a mid grey with a slight
  cool bias; the first revision, a neutral #8c8c8c = linear 0.26225, read beige beside the bluish bought parts and is
  withdrawn; the published satin steel is linear 0.42-0.53, bluish), metalness 0.85, roughness 0.55, environment
  intensity 1, clearcoat, sheen and glow 0. A broad soft highlight, no mirror glint, no near-white face.
- **Set outright, in the tour only.** The rig's `looks`: one copy of the model's material per look, with these values
  set absolutely (not scaled from the loaded values), so the tour looks the same whether the loaded model still has
  the satin steel or already carries the matte one; the copy keeps the model's own surface grain (its shader hook),
  and a part fading in or out keeps it too. The model's own material is never changed: the copy is dropped and the
  original put back when the tour lets the model go. The covers, frames, studio room and `?story=classic` are not
  the tour's.
- **The stock.** The bar as bought a little darker and duller (tone 0.84, roughness +0.10 over the steel); its
  freshly turned, faced and bored faces a little lighter and smoother (tone 1.05, roughness -0.02: never below 0.5),
  with fine feed marks: rings 1 mm apart, at most 6 % darker, faded out where they would come closer than about 4
  pixels, so they do not shimmer. Per vertex (an attribute written with the turned profile); the mill's stock is the
  shaft's own surface (the plain steel).
- **Chips and beads.** Both follow the steel's colour: the chips the same steel response, a little lighter (1.215
  times the steel, #959aa1 with the revision 2 steel, roughness 0.48, metalness 0.85; round 3 #999999; were #b3b0a9,
  0.26, 0.9); the beads a warm grey a little darker than the steel (0.896/0.837/0.745 times it, #818280 with the
  revision 2 steel, 0.6, 0.85; round 3 #85817a; were #8a857c, 0.5, 0.55). The heat tint: see "Round 4".
- **Unchanged.** The FEA colours, legends and the faded-part treatment; every other part (bearings, rack and pinion,
  U-joint yokes, printed parts, the wheel plate, fasteners).

## Round 4: a readable heat tint, the mount plate's finish, the steel's second revision

From the coordinating agent's review of the round 3 stills (not the owner's words): on the rack mount the tint was
almost invisible (a faint dark smear on a flat dark grey plate) and should read at a glance at 1440 and 390 as a soft,
natural gradient (bead, dull grey, blue, purple, bronze, straw, bare steel), the inserts' a little stronger; the large
plate face should show some tonal variation so it reads as matte steel plate rather than flat dark paper, without
becoming bright; and the shared steel moved to its second revision. Every value below is the agent's.

- **The tint, lit.** See "The heat tint, one gradient" above: the colours are multiples of the steel's (so they follow
  the steel's revision and the bare edge is the steel itself), drawn as a see-through, lit copy of the steel over it
  rather than multiplied; the strength up to 90 % (was 60 %), 0.8 of it on the inserts; the mount's band 10 mm (was
  6). The tests cap it: no channel above 1.2 times the steel, its lightness 0.55 to 1.1 times the steel's, no channel
  more than 2.7 times another, the blue at most 1.6 times the red or green. Measured at 1440 in the mount's welded
  still (6.2 s into the beat): on the plate's face (r4_tintmetric.py, round 3's final against round 4's), warm pixels (r - b over
  12) 13 -> 8,372, blue ones (b - max(r, g) more than 8 over the plate's own) 3 -> 5,637, purple 0 -> 2,405
  (390: 8 -> 2,235, 0 -> 1,515, 0 -> 638); no blue pixel by the gate's test at 320 to 1440.
- **The plate's finish.** The two rack mounts (mat_steel_part_16 and 17, cut from plate) get a third look: the same
  steel with soft patches up to 13 % lighter or darker and up to 0.06 smoother or rougher, about 20 mm across in two
  octaves of value noise, and faint streaks along the plate (1.2 % at most, faded out where closer than a pixel), in
  the plate's own coordinates so they stay on the part (TOUR_PLATE; the renderer's plateFinish). Its mean is the
  steel's. In the same still the plate's untinted middle spreads from one grey (93.0; standard deviation
  0.06) to p5 93.3 / p95 98.4 (standard deviation 1.78; 1.82 at 390), mean 93.0 -> 96.1. This is the tour's only departure from the shared steel; the
  covers, frames and studio show the plates plain.
- **The steel's second revision.** sRGB #888d93 (see "Matte steel"). The tour's steel is now a per-channel linear
  colour; the tint, chips and beads are multiples of it, the stock's tones (0.84 and 1.05) and the plate's finish
  scale it, so all follow.
- **No pause at the chapter change (a fix found in the round 4 checks).** The plate's finish and the steel's new look
  gave the model's parts shader programs nothing had compiled yet, and the Fabrication chapter's first frame, which
  fades the whole model, linked four of them (the see-through copies of the model's own parts, two of them the
  plate's): a first visit waited 491-497 ms there at 1440 and 390 (one Chrome launch per run, so nothing cached). The
  renderer's `precompile` now makes those copies when the model is ready, compiles them with the tour's parts and
  keeps them for `applyClear`; that frame links none (0 frames over 30 ms in the chapter's first 2.5 s), and the
  tour starts when it did (about 3.2 s into the page at 1440 and 2.8 s at 390 on this machine, before and after).
  24e2dd9a links six programs there on a first visit (its longest frames 170, 164, 85 and 79 ms). Probe:
  `linkprobe2.cjs` in the release folder (not in the repository).
- **Unchanged.** Caption, facts, FEA, the beats and their timing, the tint's widths on the inserts, its timing, its
  facing fade and its holes.

## Clearance (`--made`)

How the check treats the new parts (an agent decision). Solid and checked: every machine part (the shaft's
tailstocks, centre drill and live centre included), the V-blocks,
clamps and screws, the turning cutter and drill (at every pose the tour shows, turned as drawn), the torch, the
filler rod and the pool. Listed working contacts (they touch by design): each headstock and tailstock on its bed; the drill, the centre drill and
the live centre in their tailstock's barrel; the centre drill and the live centre in the bar's end (the centre they cut
and sit in); the cutter and
the drill in their standing heads; each V-block on the table, the shaft on both of its V faces, each clamp's lips in
its block's slots, its screw in the clamp and on the shaft; the pool in the arc and in the bead and the parts it melts
into; the rod in the pool and (allowed, not seen) on the beads and the parts at the seam. The rod is not allowed to
touch the torch, the fixture or anything else, and in the run it touches nothing but the pool. Left out, as not solid
(`MADE_NOT_SOLID`): the chips (an instanced spec; they are thrown off the cut, pass through the tool's and the work's
space as they leave it by design, a few millimetres across), the arc's glow, and the tint and light ribbons laid
0.04 and 0.07 mm over the metal. Positive controls (each must be caught): a torch on a bead, a tool on a chuck's body
(1.4 bar radii out from the axis, inside the chuck's body; the chuck is bored through for its bar), the rod moved onto the torch's tip, the
drill pushed 16 mm below the shaft's axis at a V-block's middle (caught by the block, its clamp and its screw), and the
turning tool moved onto the live centre's point (caught on the centre). A
separate pass (`screwsOffWhileIndexing`) samples the mill beat every 1/120 s and fails if the shaft turns while a
clamp is not fully open or if a screw touches the shaft or the stock while it turns.

Round 3 (the larger chuck): each lathe chuck also gets a swept envelope, its body and its jaws' steps revolved about
the spindle's axis (the jaws turn with the work), placed with the chuck at every pose and checked against every other
part shown (not the stock or the part it grips); and every chip in flight is checked against everything solid. The
saddles carry their tools (listed working contacts: each saddle on the bed, each tool on its saddle). Three more
positive controls: a turning tool moved into each of the shaft's two chucks (at the first chuck's dwell and the
second's first facing cut) and a tool moved into the first chuck's jaw sweep. With the compound's old 5 mm overhang
the swept check catches the cage's tool in its jaws' sweep (the negative check that led to the fix).

Run (final bytes): pass, 1,397 poses (every 1/30 s of the chapter, repeated poses skipped; 1,446 while the retired highlight
channel still made otherwise equal poses differ), 0 failures; the swept chucks: 591 poses show a chuck, 0 contacts;
12,501 chips in flight over 476 poses, 0 contacts; all eight positive controls caught (the three new ones on the
chuck's body and in its jaws' sweep); the mill's indexing pass 566 samples, 0 failures.

## Tests

`tools/room-tests/model-tour-tig-mill.test.mjs` (the owner's addition): the arc, its light, glow and the pool only
while a bead is laid (never in Design, at frame 0, at the end or between seams), warm and within 6 % of steady; the
rod shown with the torch, fed along the travel opposite the torch, its tip ahead of the arc, only ever shortening
(46 to 32 and 50 to 35 mm), dabbing; the tint one continuous gradient in temper order (grey, blue, purple, bronze,
straw, bare; no step between neighbouring samples, no overshoot between stops, strength falling outward), each
colour a multiple of the steel's and capped (round 4), lit and see-through over the steel with its roughness and
metalness, its widths, gently varying along each seam, closed round the shaft, rounded at the mount's
ends and never over the plate's holes; never ahead of the torch, never fading within its beat, complete at its end, gone with the welded parts and never in Design; the cutter
and drill turning 12 degrees clockwise a frame at 60 fps (right-hand flutes), the heads standing; the V faces and
the screws' seat; the clamps open whenever the shaft turns, shut through each cut; every new part, paint array,
the rod and the arc the same in forward, reverse and random seek orders.

`tools/room-tests/model-tour-machining.test.mjs`: the beat list and the chapter start (110.4 s); the tailstock (the live
centre seated in the centre through both outside passes and turning with the bar, out and the tailstock slid back
through the bore, none at the pinion end, no tailstock on the cage; that the bore takes the centre away is the made
test's check that the turned bar ends as the published shaft); the machines' materials (never
the stock's, no blue); chips the same in forward, reverse and random seek orders; chips only while a tool cuts (and
for a chip's life after), falling, never held at a dwell; the matte steel (round 3: the parts read as steel, the
shared values set outright, the stock's darker bar and lighter cut faces, no highlight channel, the model's own
material put back when the tour ends); the larger chuck (its size, its grips on the part, the cage's as it was, the
saddles, every chip source kept clear of its chuck); the pose at rest (the end, exploring freely); the mill's camera
framing the tool alone. The older tests' assertions that named the removed
beats or the old beat numbers and times are re-pinned; the list is in the release folder's `candidate-record.json`.

# Realism, stage 2 (files dated 20261219, a label; built 2026-12-17): the Fabrication chapter's lathes and mill as machines

The owner (2026-12-17, in English translation, relayed by the coordinating agent): the other fabrication beats' models "are not fine enough, a bit fake"; a viewer should understand
the design and the making simply, with models and rendering as real and beautiful as they can be; a free hand. Before
that: the lathe and the mill must not look like the part's material and must be more detailed; chips fly; the mill's
tool turns; V-blocks; the real chuck is over twice as big; the long bar is supported at its far end; the parts are matte
steel. Everything below (what is drawn, its sizes, colours, finishes, timing and staging) is an agent decision, and all
of it is schematic and illustrative: no lathe, mill, fixture, toolholder, insert or chip was recorded. The machines are
generic and unbranded: no make, model, logo, plate or scale is drawn. Only the bar, the cage and the finished parts are
data (the published CAD meshes; the turned bars end as them, `model-tour-made.test.mjs`).

## What is drawn

All in `project-model-tour-steering-machines-20261219.js`, built in the page (no new asset), each part with its finish
per vertex and an occlusion baked from the parts' own distance fields (in slices between frames, at once for a part
shown first; a part built the same twice is baked once), lit by the tour's soft key, fill and rim; never the stock's
steel. The page stays white; a machine is cropped by the stage, never faded into fog.

- **The shaft's lathe** (`made-lathe-shaft`): a bed with a front inverted-V way and a rear flat way, its rack, lead
  screw and feed rod, a chip tray below; a headstock with the spindle's bearing housing; a three-jaw scroll chuck about
  106 mm across on its flange and adaptor plate, its three jaws each one stepped solid in its radial slot at 120
  degrees, the serrated tip on the bar, with cap screws and key sockets; a saddle with its apron (handwheel, half-nut
  lever), the cross slide with its dial and handwheel, the compound, a post with a quick-change holder and an
  80 degree rhombic carbide insert with its lock screw; a tailstock (base, clamp, barrel, quill lock, handwheel) and a
  live centre whose body turns with the bar.
- **The mill** (`made-mill-shaft`): a T-slot table (a painted casting, three T-slots, the ground faces between them
  satin, not a mirror); two ground V-blocks, each once held down by strap clamps (strap, step block, stud in the table's
  T-slot, washer and flange nut; not drawn since 2026-12-22) and holding the shaft with a stirrup clamp (its screw and tommy bar turn as the
  clamp opens to index the shaft); the head (casting, nose and quill) with the spindle nose and either an ER collet
  nut holding a four-flute helical end mill, or a keyed drill chuck holding the drill; both turn.
- **The cage's lathe** (`made-lathe-cage`): the same chuck, headstock and bed as the shaft's, a turning tool on its
  saddle, the drill in the tailstock's long quill, and a boring bar (an oxide bar with a gullet ahead of its triangular
  carbide insert and lock screw, in a sleeve holder with two set screws).
- Sizes are drawn to sit round the published parts, not taken from any machine.

## Staging

Each machine dissolves in once with its work and out once after the last operation, in about 0.2 s (a fixed
screen-pixel dither lightened toward the page, not a see-through copy), timed on the steep part of the channels so no
dwell or still falls inside it: the shaft lathe in at 1.12-1.30 s into its beat and out at 10.26-10.46 s (at its end
swap the first setup slides apart along the bed and the second slides in; nothing fades mid-beat); the mill's head and
end mill in at 1.20-1.42 s, the table, V-blocks and clamps at 1.42-1.56 s (they were an opaque white for about 0.3 s
that cut the shaft into three), the drill swapped in at 7.48-7.68 s, all out by 10.50 s; the cage's lathe in at
1.14-1.24 s, its setups swapped at 5.38-5.64 and 5.98-6.24 s, each cage tool in and out in 0.18 s about its
operation, all out by 9.22 s. The bars dissolve with their machines, over the finished part, which stays solid until
the bar is whole. Turned stock does not receive the machines' shadows (shadow-map moire on phones), and its turning
marks fade out where they would come closer than about 4 pixels.

## Chips

A chip is a thin opaque ribbon of steel: a matte inner face and a brighter outer one, mostly bright, some straw, bronze
or a deep temper blue, its ends torn, its length and curl its own. On the lathes a curl grows from the insert's edge
where it meets the bar, breaks off and falls under gravity, tumbling (it keeps none of the carriage's speed toward the
jaws); it lands on the carriage (and rides it), on the ways or in the chip pan and stays until the machine goes. The
mill's and drill's chips are short commas thrown off the cutter that land on the table, lying flat clear of the shaft,
the V-blocks, the place of their straps and the T-slots, and stay until the table goes; the boring bar's leave the bore. Every chip's
place is a pure function of the tour's time (seekable, reversible). Chips are not solid: the clearance check tests them
only against the chucks' swept envelopes (5,501 chip copies over 492 poses, 0 contacts), not against what they land on.

# Tours v7 (files dated 20261219, tag realism-20261217): the two TIG beats (weld agent's part)

The owner (2026-12-17, translated) asked for the welded parts' oxidation colour, a less fake TIG pool and glow, and
finer, more real fabrication models, so a viewer understands the process easily. What is drawn, and what is
schematic:

- **Both welds share one torch, tungsten, filler rod, arc and glare** (`made-mount-*`, `made-filler-rod`): an
  SR-17-style torch (pink cup, white ring, black head and back cap, angled neck, ribbed handle, cable), a 1/16 in
  tungsten 5 mm out of the cup, a 1/16 in copper-coated rod fed low from the front and dabbed about once per three
  ripples. Proportions are from the references in the release folder's `REFERENCE_NOTES.md`; no brand marks.
- **The shaft turns under a fixed torch** while each insert seam is laid (one turn a seam, about 2.4 s), as on a
  positioner. This is illustrative: how the shaft was held and turned is not recorded, and no positioner or work
  holding is drawn. At rest, before a seam and after it the shaft is exactly as published.
- **Beads:** only the two insert welds and the two inner rack-mount T-joints are drawn as welds (as before). Each bead
  is a fillet that wets into both members. The insert bead (correction round) is a low, concave-to-flat fillet from
  the shaft tube's outside down onto the insert's neck: 3.95 mm toe to toe along the shaft, rising at most 0.075 mm
  over the tube's end edge and lying 0.035 mm over the insert's shoulder line, so neither CAD edge shows, and greyer
  than the tube (as in the owner's photo, `assets/linkedin-u-joint.webp`, where the bead is about 3 to 4 mm wide). Its
  toes have points on them and just past them, so the light runs on across them with no pale lip and no dark crease;
  (last look round) the toes' normals are blended into the parts' own (the steering module's `toeNormals`, applied
  after three's normals on every bead update), so no thin dark line runs along either toe. Ripples: 24 a seam on the
  inserts (about 2.6 mm apart; were 44, 1.4 mm, which crawled backward at 30 Hz), 24 on the mount, crescents bowed
  back toward the seam's start with a crisp rim, their spacing and height varied a little along the seam (`warp`,
  `swell`); the insert ripples' relief is half stage 2's in slope (0.055 mm over 2.6 mm). Each seam ends in a small
  crater: the pool's last shape, frozen. Sizes are drawing conventions (legs about 2.2 to 3 mm), not measured.
- **Heat tint:** a temper-colour gradient (grey, a narrow blue and purple, wide bronze and straw, bare) on both members,
  growing behind the torch and kept once cooled; its widths are drawing conventions. Colours are capped to the steel's
  so they read as a thin film over silver. (Last look round, the owner's request) the bead itself changes colour as it
  cools: grey fresh metal, then straw and bronze over the grey steel at its crown with a little purple, blue toward the
  toes, each ripple a little different along the seam (the bead colour's `chroma`, `grey` and `wave`); the mount's
  bead is a shade further on (bronze). A drawing convention, not a measured tint.
- **The pool** (correction round) is not a separate body: it is the bead's own leading end, a low wet puddle as wide as
  the bead, sunk into the joint and following it (the T-joint's corner; the shaft's curve), its front rounded into the
  metal, dished a little under the arc and freezing continuously into the first ripple (the toes first, the crown
  last). It is drawn as opaque liquid metal (the beads' `beadScale` hook: metalness 1, mirror-like where it is
  cooler and less so where it glows, near-white under the arc); no rim and no disc from any side. (Last look round)
  the hot metal shows again on the sunk shape: the bead's own light (`tourBeadHot`, a pure function of each point's
  heat) is near white in the arc's spot, then yellow-orange, orange and dull red along a trail of about 6 to 10 mm
  behind the arc (dull red, heat 0.3, about 8 mm back on the shaft and 6 mm on the mount; its last red about 10 and
  8.6 mm), strongest at the pool and fading with no edge, and the steel right beside it glows faintly (the members'
  `tourWeldHeat`). The arc is a small blue-white core with a soft column whose foot fades out just inside the pool
  (`beamFoot`), so the pool's crown no longer cuts a hard-cornered white shape out of it; the exposure dips a little
  while it burns (fewer than 3 large flashes a second). The earlier pool part (`made-mount-pool`) is gone, and with it
  its clearance pair in `clearance-motion.cjs --made`.
- **Ripples while the shaft turns** (correction round): the turning shaft carries its ripples past the camera at about
  16.6 ripples a second while a seam is laid (0.28 a frame at 60 Hz, 0.55 at 30 Hz), which read as a backward crawl at
  30 Hz. Their contrast now fades with the ripples' speed on screen, a pure function of the tour's time (the beads'
  `tourBeadCrawl`, back to full as the shaft slows and at the hold); the bead's shape is unchanged, only the ripples'
  shading. (Last look round) with 24 coarser ripples the turning shaft carries about 10 a second past the torch, 0.18
  of a ripple a frame at 60 Hz and 0.37 at 30 Hz (measured on the 1440 film), so they are seen moving forward with the
  shaft at both rates; their contrast while it turns is 0.4 of full (was 0.08), so the bead reads as rippled while it
  is laid.
- **The rack-mount tab** beside the near bead gets a little more of the beat's fill light (0.5 for the mount's parts,
  was 0.3; the shaft keeps 0.3), so it no longer reads as a dark slab beside its neighbours. On phones the mount's hold
  frames the whole bracket (`phoneMargin` 1.0, was 0.86, which cut the right tab at the stage's edge).
- **Frame cost:** a bead is rewritten only while it is laid or cooling; a step that has settled (1.4 mm or more behind
  the pool) is copied from a memo of its points and final colours, the same numbers at every pose, and the moving
  surfaces' normals are worked on the typed arrays with three's own arithmetic (`tourVertexNormals`). Both are checked
  float for float against the straightforward code.

## Merge round (both agents' work in one tree; 2026-12-17)

- **The heat stays at the seam on the inserts.** The ring weld's tint and glow took any point at the shaft tube's
  outside radius for the tube, so the insert's spline teeth past the neck (at that same radius) were tinted and glowed
  as if they touched the bead: a pink patch up to about 16 mm from the seam. The tube now counts only up to the neck's
  toe (`weldSurface`, ring mode), so the heat lies on the few millimetres beside the seam, along the shaft and around
  it. The bead, its glow and the tint beside the seam are unchanged.
- **The mount's pool front** closes over 3.0 mm (was 1.6) with a parabolic nose, so from above it is a round tip
  running into the joint and from the side a slope, not a square-cut wall; ahead of the arc its heat falls off
  (`POOL_SHAPE.mount.cool` 0.55), so it reads as a duller orange rim round the bright metal under the arc, not a flat
  pale block. The inserts' pool is unchanged. Both are drawing conventions.
- **The tour starts no later than before.** A rig can ask (`rig.deferParts`; steering does) for its own parts (the
  second chapter's machines, stock, tools, chips, beads, torches and the fatigue beat's screws) to be built after the
  tour's first frame: the renderer then builds them, frames the beats that fit on them, asks the browser to compile
  their materials and faded copies part by part, and bakes the machines' occlusion, in slices of a few milliseconds in the browser's
  idle time, mostly in the tour's short still look before its first move; the compiled programs are waited for until
  the browser says they are linked (at most 4 s after the last was asked for). Played from the start, all of it is done
  before the first beat ends. A pose past the first beat while any of it is left (the Fabrication button, the phone
  list or a timeline click at once) waits for it: the engine's clock stalls (`controller.stall`; the controls show the
  tour playing, or, inside its first 350 ms still look, waiting for that look as before), the last picture stays, and
  the rest is done 12 ms a frame, so no frame does it all at once (done at once it was a 105 to 118 ms frame at 1440,
  and a first draw of a program not yet linked blocked 100 ms and more on a cold shader cache). Even so, frames in that
  wait can be over 50 ms on a cold shader cache (the browser's GPU process linking programs) and the chosen beat shows
  a fraction of a second after the click, where the live site showed it at once: a residual, with the numbers, in the
  release folder. The picture then shows the chosen beat from its start. The parts, their
  order, materials and every pose are the same either way. Measured numbers are in the release folder's
  `CANDIDATE_READY.json`.
- **The welded steel's weld surface comes the same way.** The weld surface (`weldSurface`: the heat tint, glow, corner
  shade and the arc's light) made the welded plates' and shafts' shared steel a program about 10 KB larger, which took
  250 to 300 ms to link on a cold shader cache; the first frame waited on it and the tour was ready about 0.4 s later
  than the live one on a first visit. A deferring rig's welded looks are now first made without it (the same steel,
  which looks the same while no weld field is on); the looks with it are made with the deferred parts (`lateWelds`),
  compiled with them and their see-through copies, and put on the parts only once the browser has linked them
  (`weldSwaps`, `swapWelds`), so no drawn frame waits on one. The first frame also asks for all of its own programs at
  once (`compileAsync` on the scene), so they link side by side.

# Tours v8 (files dated 20261221, a label; built 2026-12-21 and 22): the three machining beats on whole machines

The owner asked for models and animation that are not refined enough to be rebuilt, with a free hand, and for machines that
look like the ones in the Olin Shop instead of one material throughout. Everything in this section (the machines' look, the
staging, the order of cuts, the framing, the light) is an agent decision. The facts kept from the owner: a chuck more than twice
the first one's size, the long bar supported at its far end, a turning cutter, V-blocks, chips, matte steel parts. The words,
and the beats' order are unchanged. On 2026-12-22 the three beats were staged again round the work ("The process first", at the end of this
section); the text below is their state since. They run 13.5, 12.55 and 14.1 s.

## The machines

`assets/model-tour/steering-machines-20261221/`: `lathe-chuck`, `lathe-tools` and `lathe` (one lathe, in both turning
beats; `lathe-light` in its place on a small screen), `mill` (its table, head and what holds and cuts) and `mill-wide` (its column, knee, ram
and motor and its table's two ends, for the look at the whole machine), all
`.glb.gz` (`mill` itself is fetched from `assets/model-tour/steering-process-20261222/`: "The mill's shade" below), with seven finish maps and `shop-materials.js`: 1.92 MB as sent (1.71 on a small screen; the weld kit's 0.31 MB
and the fine parts' 0.58 MB are not counted here), fetched only once the tour has started, by `project-model-tour-assets-20261221.js`. Modelled in Blender 4.5.9 from code, by scripts kept outside this
repository with the release's other working files: no copied mesh, picture, logo or lettering.

- **Modelled after** the kinds of machine listed on the shop's public equipment page (read 2026-12-22): a geared-head engine lathe,
  15 in swing by 40 in, and a variable-speed knee mill. They carry no name or badge. Which of the shop's machines the parts were
  made on is not known, and nothing here should be read as saying so.
- **Known sizes**: the lathe's swing (15.75 in over the bed, 9.7 in over the cross slide), bed (12.5 in wide), D1-6 nose and quill
  are published figures for that kind of lathe. No dimension sheet for the mill was found: its table (48 x 9 in), quill and spindle
  are those of machines of its pattern; the rest is read off photographs.
- **Drawn at less than their size** (2026-12-22): the chuck at 0.55 (110 mm across, 2.5 times the first tour's 44; it is a 200 mm one in the
  file) and the turning tool with its post at 0.8, in both lathe beats. Beside a bar 25 mm thick the full ones filled the stage.
- **Schematic**: the 8 in chuck, toolpost, holders, inserts, boring bar, live centre, drills, end mill, collet, V-blocks, clamps,
  straps and step blocks are ordinary ones of their kinds. Plates and dials carry lines, never words. Backs and hidden sides are plain.
- **The mill's shade** (2026-12-22). Each kit carries one picture of how much light its hidden places get, worked out in Blender. The mill's had been worked out with the strap
  clamps, studs and step blocks that hold the V-blocks down. The page does not draw those (`MILL_STRAPS_OFF`), so their shade stayed behind: soft black squares on the table
  and in its slots, and black on top of the V-blocks, with nothing standing there. `steering-process-20261222/mill.glb.gz` (351,269 bytes) is the same file, point for point, with
  that picture alone worked out again, the straps left out for the table, the blocks and the clamps. Its script is a changed copy of the kit's own, kept with this release's working
  files; built unchanged, the copy gave the published file byte for byte. The shade under the V-blocks and down the slots is kept. The irregular dark shape on the table
  before the blocks is the shaft's and the clamps' own shadow. If the straps are ever drawn again, go back to `steering-machines-20261221/mill.glb.gz`, which stays published.
- Each kit part stands in the place of a part the module still builds itself (`replaces`), so if a file does not arrive the beat
  plays with the older built part. `STEERING_TOUR.assets` lists them.
- The lower shaft on the mill is drawn whole from its own numbers (`millBody`, part `made-mill-body`): the turned
  shaft, each flat as far as the cutter has gone, each cross hole opened by the drill. The cross holes are drawn at the CAD's
  5.05 mm, as in the rest of the model; the caption's 4.05 mm is the owner's figure for the real part.

## Staging (channels `apart`, `aside`, `latheSet`, `latheBar`, `latheTurns`, `latheChange`, `workOnly`, `millSet`, `millTool`, `cageSet`, `cageTurns`, `cageChange`, `recede`, `toolOff`, `quillOff`, `barOff`)

These channels say how far each machine has come, what holds the work and how many turns its spindle has made. Every
place is a function of the tour's time, so a seek lands on the same picture from any side. Where a channel is not set
(a test placing one part alone) the older placement stands. A channel's key may say how it is reached: `'steady'` at one
speed, `'start'` from rest and `'stop'` to rest, at the speed of the steady stretch beside it (a spindle).

- **Between beats** one part hands over to the next machine (`handOverPlace`): the finished part is set down above the next
  machine's headstock, turned so that the view of it is the very same picture (a cut of the camera and the part in one instant); the view
  goes down to the machine, already running, and the part goes up out of the picture. So nothing dissolves or appears. (Release round,
  2026-12-22: the part stood a metre to the machine's left before, and the view ran across the
  headstock's charts, rows of white strokes on black, which flickered over 0.8 to 0.96 of a 341 x 256 px window.)
  Over both lathes (`SHAFT_BY_LATHE`, `SHAFT_BY_CAGE`) it stands clear of every part of them, and far
  enough that they come in from outside the picture at every size looked at (320 to 3440 px wide). Over the cage's lathe it is `made-mill-body`, the shaft as the mill's beat drew it.
- **One workpiece in the picture** (2026-12-23). The owner sent two pictures, the finished shaft lying over the raw bar in the chuck and the finished cage beside its raw
  slug, and asked for the two shafts in one shot, and the cages, to be put right. How is an agent decision. (Both had stood there since 2026-12-22 to say what the stock is to become; what says it
  now is the outline alone.) From the cut onto its lathe the finished shaft also goes on by itself (`goingOn`, `APART.on`: up, a little to the right, gathering speed), because the view alone does not leave it
  behind in time everywhere: on a phone it was in the picture with the bar for 0.2 s, in a window higher than wide until it was hidden. `aside` says how far it has gone, 1 to 2 over the shaft's lathe, 2 to 3 over the
  cage's; there the view alone lifts the milled shaft at first and it goes on by itself from 0.18 s, so that it leaves in one line, up and to the right (it had first gone 40 mm down with the view, to
  fill the stage for longer: a dip of 65 px at 1486x750, then a whip up; the shop test holds that it never goes down). Then it is out of the
  scene (1.45 s and 0.36 s into the beats). The finished cage is not drawn before it takes the turned one's place, at 12.75 s.
  Counted 60 times a second over the three beats at 19 sizes from 320x568 to 3440x1440: never two. The finished shaft is out by 1.18 to 1.25 s and the bar in from 1.27 to 1.43; the milled one out by
  0.22 to 0.3 s and the slug in from 0.32 to 0.42. In between there is no workpiece for 0.25 s at most, the machine already coming in, and for a few pictures the stage is quite empty: fewer than 30 of its pixels
  darker than 245 of 255, at density 1, sixty pictures a second, the page at its top. Between the milled shaft and the cage's lathe that is three pictures (0.05 s) at 390x664 and 320x568, two at 768x1024
  and 1920x1080, one at 390x844, 1486x750 and 2000x1000; between the finished shaft and the bar two at 390x844, one at 390x664, 320x568 and 768x1024, none at the three wide sizes. Where the page is scrolled
  so that its header lies over the stage's top it is up to five (0.08 s, at 320x568 and 390x664 before the cage's lathe; the dip had filled one of them). It is closest in windows nearly 1.25 times as high as wide, 900 to 1000 px wide (the stage is nearly
  square there, and the words still stand beside the model): at 900x1124 the one is out a sixtieth of a second before the other is in. The first 0.8 s of the shaft's beat are not in that count: there the whole steering draws off the shaft and goes off to the left.
  The stock's outline (overlays of kind `outline`, `OUTLINES`: the finished part's own diameters, its shoulder and its open end) is drawn on it before the first cut (from 2.8 s, and from 1.45 s) and
  stays there while the outside is cut to it.
- **A cut is a cut**: an instant change is two keys a thousandth of a second apart, and a frame that fell between them (one play in
  seven at 144 a second, for each cut) showed the camera half way between two views. `cutsOf` lists every such pair and `cutTime`, in the
  renderer, never draws a time from inside one.
- **The machine, then the work** (`recede`, `castingFade`, `workOnly`, 2026-12-22, its third round). Each beat opens on a look at its machine, whole
  and in its own colours, held all but still, and goes on in to the work in the same move: the first lathe (headstock, chuck, carriage with its
  toolpost, tailstock) is in the picture from 1.2 to 3.0 s, the mill (column, ram, head and spindle over the table) from 0.6 to 2.3 s, the cage's
  lathe from 0.25 to 1.3 s, on wide windows and on phones alike. The mill slides in out of the page's white and has its colour as it stops (`millSet` 1.45 to
  1.95): at full strength its cables, slots and handwheel, crossing the picture in under a second, flickered more than anything else in the beats. In the round before, the first lathe had 0.8 s, the mill's table 1.0 and the
  cage's lathe none. While the view goes in, the castings go into the page's white, from their far ends first and closing in on the work
  (`CASTINGS`: how far from the work each is untouched and white, at the start and at the end), ahead of the words' place; in the cage's beat, whose words come up at 0.9 s, the headstock's far end goes sooner (`cage`). The headstock and the mill's column, knee,
  ram and table ends are not drawn once that is done (`gone`). White by then, the headstock first draws 70 mm back off the chuck (`HEADSTOCK_BACK`), so that the chuck's back flange
  comes out from behind it and does not appear. It throws no shadow on the chuck, for the same reason. The rest
  of the lathe stays, soft, round the first cuts: `recede` 1 to 2 takes it away, and only then does `workOnly` step to 1. The mill's table stays under
  the V-blocks until the drill has left the last hole (10.6 s; `castingFocus`: its fade is measured from its own top, so that its slots stay dark). The steps were compared
  picture by picture 3 ms apart at 1486x750, 2000x1000, 390x844 and 390x664, and nothing appears or goes at them.
  In the cage's beat the carriage, its tool and the tailstock wait 190 mm along the bed (`CAGE_FAR.waits`, `cageWaits`) and come up to the slug as the view does.
- **What holds and what cuts keeps its colour** (`RECEDE`, 2026-12-22, its third round): steel chuck, black jaws, dark toolpost, grey V-blocks and clamps, the live
  centre, the drill's chuck and the spindle's nose. In the round before they whitened round the cut, which made them look like ghosts of
  themselves. Now only what lies more than 40 to 240 mm from each one's own place softens, and that is mostly out of the picture
  (the cage's tool from 160 mm on, `cageTool`: its slide runs away from the eye there, wide and pale beside the cut). The page's white is laid
  over solid parts, as on the parts not under discussion in the Design chapter; nothing is see-through. The turning views stand 30 to 35 degrees above the spindle's
  line, so that the toolpost lies below the cut and does not hide it.
- **White between the words and the chuck** (2026-12-22, an agent decision). The chuck hangs out of the views' spans toward the words, and solid, it ran some tens of px in under them on
  most desktop stages. So on a wide stage both lathes' views aim nearer the chuck than the cut (a phone keeps its own aims, `phone`), and a key's `slim` moves the picture further right on a
  stage of less than 1280 px (that many px at 1024). Measured on the pictures at ten sizes from 1024x768 to 2560x1440, every 0.2 s: 21 px of white at the least beside a chuck; at the mill 46 px or more from 1280 px on
  (43 px, at 1280x800, since the page's margin there is 64 px, 2026-12-23).
  Below 1280 px the mill's soft table came nearer (11 px at 1100x780), and on the narrowest wide stage, 910x800, the shaft's chuck stood 5 px from the words; since the page's margin
  there is 36 px (2026-12-23) they stand 31 and 24 px from them. `model-tour.test.cjs`
  measures the whole chuck (two bodies, three jaws) and holds it to 16 px at nine sizes from 1024x768 up; if a view, a chuck or a caption changes, run it.
- **The stage's top and bottom edges** (overlays of kind `edge`, with `foot: true` for the bottom, 2026-12-22): a machine, a cutter's shank or a jaw that reaches over
  the top of the stage fades to the page's white over its last 44 px (30 on a phone) instead of ending in a hard line under the page's title;
  in the three machining beats the bottom does the same over the timeline, where a bed, a table or a toolpost used to be cut off flat.
  In the two weld beats (2026-12-23) the bottom alone does (`top: false`), while the torch and the filler rod are there: the rod's end and the torch's handle were cut
  off flat, on a phone just over the caption's title. The rack mount's band is 22 px tall (`tall`), not 44: on wide stages its base plate's corner comes to 23 px
  of the stage's end while the seams are laid. Each band is a 1 x 180 pixel picture (`edgePicture`), as the legend's ramp is: painted as an SVG gradient, they held two frames for about
  75 ms each as they first came in, 0.6 and 0.8 s into the shaft's lathe (4 loads of 4, at 1486x750 and at 390x844; as pictures, in none).
- **The cage's tone at the end** (`TOUR_STOCK.settle`): the turned stock is drawn a little lighter and smoother than the plain steel; while the
  chuck leaves it goes over to the plain steel's look and takes the shadows that lie on it, so the model's own cage takes its place in the
  same tone.
- **The shaft's lathe** (13.5 s): the steering draws off the lower shaft's two ends (90 mm, `APART`) and goes off to the left, solid; the view goes down to the lathe with the dark raw bar in its chuck while the finished
  shaft goes up out of the picture, and the shaft's outline is drawn on the bar. The tailstock's centre
  and the tool come up from the right (74 mm, `SHAFT_CHANGE.waits`; tool, saddle, tailstock and centre together, so none nears another). The
  chuck stands still until the view has settled, and is at speed before the tool reaches the bar. Seen
  from the side, from right to left, the 22 mm pass, then the 19.05 mm pass, a long chip coming off each; each size is marked once reached. The
  diameter the first pass leaves is drawn a little duller than the second's (`FIRST_PASS`). The centre goes, the top end is drilled.
  Then the change of ends in the picture (`latheChange`, 7.8 to 9.3 s): the shaft is drawn off, turned end for end in the picture's plane, as a
  clock's hand, and put back; the raw collar the jaws held (12 mm) is turned down, the pinion end bored, seen into its mouth; the shaft comes
  off and lies alone.
- **Made out of the picture** in the shaft's beat: the bar is faced and its centre drilled before it comes. No hand, hoist or steady is drawn at
  the change of ends; about 12 mm of the shaft is in the jaws and 118 mm stands out, and the drill starts on the plain face.
- **The mill** (12.55 s): the shaft stays; the whole mill slides in to it and stands, and its V-blocks take the shaft as the view goes in. The first flat at
  length; a quarter turn and the next, three times (0.7 to 0.8 s a turn, 0.55 before the second hole), while the view goes round to the shaft's end, where
  the square is seen; a cross hole through one pair of flats, a quarter turn, and one through the other pair, which breaks through into the
  bore. The table goes into the white and the V-blocks slide away. The milled flats are drawn a little brighter than the turned steel (`MILLED`).
  The strap clamps, step blocks and studs that hold the V-blocks to the table are not drawn (`MILL_STRAPS_OFF`): dark and larger than the
  shaft, they hid it. So the V-blocks stand on the table and nothing holds them down.
- **The cage's lathe** (14.1 s): one move from the milled shaft down to the lathe, with the slug of 3 in bar, dark, in its chuck,
  and on in to the slug, its size marked, then the cage's outline on it. It is faced, stepped down in two passes (62 mm between them is a schematic size) to a collar 12 mm long, drilled through, and its
  first seat bored, seen into its mouth, its size marked. The jaws open, it is drawn off, turned end for end in the air and put back
  (`cageChange`, 7.5 to 8.8 s, and the tool comes back to it over 0.3 s); that end is faced (1 mm), its wide rim turned off in two passes (62 mm between them, again schematic, and a
  chamfer with the second), and the second seat bored. The chuck draws back and goes down, and the finished cage stands alone. One set
  of reversed jaws serves both setups and closes from 38.1 to 24.1 mm.
  Its turning tool leans a degree away from the face: square to it, the shank's front ran 0.3 mm into the raw face.
- The cage's two seats differ in depth by 0.95 mm in the CAD and are bored so that the cage, turned round in its second setup, is the
  published part exactly when its mesh takes over.
- **The milled flats** end in the cutter's round run-out, where the CAD's end square: up to 0.63 mm apart there, and within 0.05 mm of the
  published shaft elsewhere (99 points in 100).
- **Tools leave as they would**: a turning tool goes straight out from its cut to 9 mm clear of the bar, then back along it (`turnPath`).
  **And at a pace the eye follows** (`OFF`, `toolGoes`, `passToPass`, 2026-12-23; agent decisions). The lathes' tools crossed the picture in one to three
  frames as they came and went, at 23 to 152 mm in a sixtieth of a second. Now `toolOff` (the turning tool), `quillOff` (the live centre and the drills) and
  `barOff` (the boring bars) say how far off its work each is, 0 at its cut to 1 out of the picture at every size: it slows onto the work and gathers speed away
  from it, in 0.3 to 0.6 s each way. Part of that is outside the picture: in it, at 1486x750, a tool is seen for 0.22 to 0.45 s as it comes and 0.26 to 0.4 s as it
  goes (the top end's drill comes in 0.12 s: its picture ends 20 mm beyond the shaft). The drills, the centre and the bars keep to the spindle's line and are 170 mm
  off at most, not 420 (a stage shows 20 to 110 mm beyond the work there); the turning tool is taken straight out by the cross slide and, clear of the bar, back along the bed by the carriage (the
  cage's by the cross slide nearly all the way, which flickers least: its castings slide along their own lines). From one pass to
  the next it goes out, back and in as one move over the same 0.4 s (the shaft's; 0.2 s the cage's), 12 mm a sixtieth of a second at most in the
  shaft's beat, not 53. In the picture none is faster than 22 now, most are under 12. On the mill the cutter draws back from each flat and comes on to the next over 0.3 s,
  while the shaft is turned (the screws open a little sooner and close a little later for it), and it goes up for the drill by 60 mm, not 95; the
  drill is drawn out of its holes over 0.23 and 0.3 s and goes across to the second hole (it was over it from one frame to the next). At the end the drill goes on
  up out of the picture on its own line (it was carried off with the table), 110 mm in half a second, and is not drawn once it is up there: the view draws back to the whole
  shaft meanwhile, and a tall phone's picture then reaches 122 mm over it. The V-blocks take 0.57 s to slide away, not 0.23. The captions and the
  length of every beat are as they were and no cut is shorter; the cage's two seats are each bored 0.07 s later, and the first one's size begins to be drawn 0.14 s later, stands 0.06 s later and
  goes 0.05 s later, so that the bar is out from behind it; the shaft's 19.05 mm is drawn 0.18 s later, for as long as before, once the cross slide is out from under it.
  A tool leaves as its cut ends and has come as the next one bites. The cage's second bar waits until the cross slide has left a wide stage (on a phone they share the picture
  for 0.05 s at most); its drill still comes in over the last 0.18 s of the slide's leaving (0.22 to 0.25 s on a phone): held back until the slide had gone, its whole visit fell
  into one second, and the share of a window that flashes there went from 0.38 to 0.39 to 0.42 in nine timings tried, over what it was before this round
  (0.385). None crosses another or the work (checked at 60 poses a second, the loaded parts and the built ones).
  `model-tour-shop.test.mjs` holds the pace, and that no tool appears or vanishes beside the work.
  (The cage's last pass starts 1.5 mm off its face, where its profile has no radius: the tool dropped 23 mm to the axis there and jumped out again as the cut
  began. It keeps to the profile's first radius now, `passTip`.)
  A whole cut ends exactly at its end (`frontOf`): the sum once came out a rounding step short of the shaft's profile, and the insert
  dropped to the axis and left through the finished shaft.
- The order of operations, the feeds, the number of passes and the tools are assumed. Spindles turn slower than real
  ones, so the eye can follow them: the mill's at 0.9 of a turn a second, both lathes' at 0.45 (`LATHE_SPINDLE`).
- **Why the lathes turn so slowly** (release round, 2026-12-22; an agent decision). At 2.4 to 3.2 turns a second the chuck's three dark jaws
  passed each point of the close views 7 to 9 times a second. Measured at 60 frames a second, more than three flashes a second (changes of
  relative luminance of 0.10 or more, the darker side under 0.80) covered 1.00 of the worst 341 x 256 px window in the cage's beat and 0.92 in
  the shaft's, where 0.25 is the limit for photosensitive viewers (WCAG 2.3.1). A jaw has steps, so each pass is two or three changes: at
  0.75 of a turn it was still 0.73 and 0.60. With the view on the cut it was then at most 0.17 and 0.33 at 1486 px (0.35 and 0.48 at 2000), and a
  quarter of a window gets lighter or darker at most five times a second (14 to 16 before; six is three flashes). If the speed, the jaws or a
  close view changes, measure again. The seconds in which the view or a part travels still score 0.3 to 0.8 on the first measure on wide
  screens, because different things pass each point (the list is in `AGENT_HANDOFF.md`, 2026-12-22, Known).
- **Measured again for this staging** (2026-12-22, its third round; the same two measures, one machine, 60 frames a second, beats 07 to 13). A quarter of a
  window gets lighter or darker at most five times in any second at 1486x750, six at 2000x1000 and four at 390x844; six is three flashes, and the sixes
  are in the cage's beat. To keep to that the first lathe's spindle stands still until the view has settled (turning, its jaws made a seventh), the
  cage's tool takes 0.6 s to come back, not 0.13 (0.3 s until 2026-12-23), and the mill's spindle turns 0.9 times a second, not 2 (its four flutes flickered eight times a second).
  The share of a window whose points flash more than three times a second, not all together, is at most (1486x750, 2000x1000, 390x844): shaft's lathe 0.39,
  0.76, 0.18, as its castings go and the view closes in; mill 0.49, 0.73, 0.28, the same moment; cage's lathe 0.39, 0.72, 0.26, at its change of ends on
  wide windows and as the view closes in on phones; splined ends 0.42, 0.84, 0.08; rack mount 0.16, 0.23, 0.07; finale 0.41,
  0.65, 0.08. Against the round before, the worst window of the three machining beats is lower at every size (it was 0.64, 0.82 and 0.52), but the
  cage's beat on phones is up from 0.13, because its lathe is in view now and its toolpost keeps its dark colour. With the second end faced and turned in 1.64 s that
  post, going to and fro, took it to 0.30; in 2.04 s it is 0.25 there. What flashes in the same frames is at most 0.34 of a window.
  Measured once more on 2026-12-23 with the tools' slower ways in and out, beats 08 to 12: every share is what it was, to within 0.003, or
  lower, at the three sizes (the cage's 0.385 at 1486x750, and 0.258 for 0.256 at 390x844); the changes in any second are at most five and six as before on the wide windows and two, not four, at 390x844.
  What flashes in one and the same frame went up in the cage's beat on wide windows (0.18 for 0.14 at 1486x750, 0.31 for 0.28 at 2000x1000) and down on the phone (0.10 for 0.14). The drill's bright flutes
  sliding past count for most of the second in which it comes and goes: with the turning tool's return closer to the next cut, or both of them in the same half
  second, the cage's beat went to 0.42 and 0.30.
  This is a measurement of drawn frames, not a certified photosensitivity test.
- While the shaft is indexed in the V-blocks the cutter is clear of it and both clamp screws are up.
- **The V-blocks' slot** (`VBLOCK_LOOK`, 2026-12-23): the shade baked into the published file is 0 in the relief slot at the foot of the V, which took
  all the light the ground steel reflects there and left a flat black notch under the shaft. The deepest of a V-block's baked shade gets a faint even light now, in the
  tour's own shader; the notch is dark grey (51 of 255 at 10.9 s and 1486x750, it was 1 to 3), and so are the slots under the clamps' feet and beside the shaft; the open
  faces and their shade at the table are as they were (0.3 % of the picture changes by more than 6 of 255). The file is untouched.

## Words (`captionAgain`, `phoneCaption`)

One rule for the three machining beats (2026-12-22, the later staging): on wide windows the words come up once the view is on the work
and the picture clear of their place (2.85, 2.3 and 0.9 s into the beats; the tour published before had them at 1.7, 0.2 and 0.85 s) and stay beside it to the beat's end, one unbroken window of 10.15 to
13.1 s. While they are up the view keeps to the region beside them: measured from 910 to 2560 px wide, no picture lies under a line of them but
a falling chip or, for the first tenths of a second, a casting that has gone nearly white (the first lathe's views are framed wide enough to hold the chuck as well as the bar). On a phone the words stand under the
stage and stay throughout (`phoneCaption`).

The sizes on the stage ("22 mm", "19.05 mm", "3 in", "1.625 in") are pieces of the captions' own sentences and carry their source
(overlays of kind `size`): two arrows from outside onto the part's edges, or one line across a bore. The cross holes have none.

## Light, finishes, chips

Each beat carries one highlight along its work (`beat.light`: `softbox`, `tilt`), and gives the page's own light back by
the end of the cage's beat. Across the two cuts between the machining beats, where the camera and the shaft turn together in one instant,
the page's own lights are down and the strips, which ride with the camera, light the shaft alone (`HAND_LIGHT`), so its tone is the same on
both sides. The page's background is #fff throughout. The turned marks are a fine feed (`TOUR_STOCK.marks`, 0.18 mm)
with an uneven depth, so they read as a finish and not as rings.

Chips are a function of time, not solid. The turning chips are one long curl and two short ones that curl off the insert's nose,
wander and leave (`made-coil`), straw to brown; the mill's are small and fly one way, over the back of the work. The lathes' land on the
tool post and slides (`KIT_CARRIAGE_TOPS`); the mill's lie on its table and go with it.

## First draws

The driver finishes making a program when it is first drawn, about 6 ms each on the machine used here. A kit's materials are therefore drawn once
each while their parts are still off the stage, one in every fourth frame, shrunk to a point (`drawFirst`, render module). A changing part's
bounds are read in one walk over its points (`tourBounds`, the same numbers as three.js's), and a part that is away is not posed again.

## The process first (2026-12-22)

The owner asked for less of the equipment and more of the process, and allowed the machine to be shown a little at the start; having seen
that, they asked for the lathe and the mill to be shown a little more, and for the black edges at the welds to be put right. What came
of it here is the agents' choice: how long each machine is seen, from where, and that it goes into the page's white and does not leave; `workOnly`, the smaller chuck and tool, both changes of ends in the picture
where they were out of it, the marked sizes, the words beside the cut throughout, the raw bar's darker tone against the cut metal
(`TOUR_STOCK`), and the finished part and its outline beside the stock (the outline alone since 2026-12-23). The captions, the numbers and the order of the beats are as they were.

- If a machine's file does not arrive the beat still plays with the older built parts; its built headstocks go
  as the words come up, as the kit's do (`headGoes`), and its V-blocks stand without their straps, as the kit's.
- Tests changed on purpose: `model-tour.test.mjs`, `model-tour-machining`, `-made`, `-navigator` and `-shop` (the beats' lengths, one caption
  window, which way and when the spindle turns, the channels, the four sizes among the page's own words; in the third round `-shop` checks that each
  machine stands solid for its look, that every casting is white before it is left out, and that what holds and cuts keeps its colour).
- `clearance-motion.cjs --made` and `--made --kits` (and `--phone`): the drill in the shaft's top end is a working contact now that it is in the picture;
  the collars' ends (12 mm) are where the outside passes may touch a shoulder.

## Checks

- `clearance-motion.cjs --made`: `made-mill-body` joins the working contacts of the shaft it stands for;
  `made-cage-drill|made-cage-tail` is the drill's quill in its barrel; `made-coil` is a chip. While the shaft turns in the V-blocks no
  cutter or drill may touch it. `--made` places the parts the module builds itself, not the loaded files; `--kits` (2026-12-22; `--phone`
  for a phone's files) sweeps the same beats with the loaded machines and fails on any contact that is not a machine's own joint or a
  working one (`KIT_WORK`), with a control that must touch. New, `toolOffWork`: every 1/100 s of the outside passes outside their cuts, a turning tool may touch
  its work nowhere but at the shoulder it has just cut to, with a control that must touch. The cage's first chuck is checked open to its
  through hole, which its drill enters.
- Room tests changed on purpose: `model-tour.test.mjs` (the ten channels; a caption's windows, one of which alone must be long enough; a quarter turn takes 0.4 s, so the largest step is
  1.75 degrees; no leader in the three machining beats, whose work is alone on the stage), `model-tour-machining.test.mjs`
  (`made-mill-body` wears the stock's look; the mill's camera is a path of stated views and fits no part),
  `model-tour-made.test.mjs` (the turned cage is compared with its mesh as it stands at the hand-over, turned round, one
  operation later than before: the extra pass), `model-tour-engine.test.mjs` (a light that no beat gives back must be refused:
  `room`, since these beats now give `softbox` back). New: `model-tour-shop.test.mjs` (hand-overs, cuts, the tools' way out, the words,
  the spindles, no finished part beside its stock (2026-12-23; `model-tour.test.cjs` counts the workpieces in the picture at nine sizes), the sets of files that go live together, the finishes the files name; the part slots with every kit loaded, of 253; every
  file loaded by something, 3 MB at most). In Chrome: `tools/hero-tests/model-tour-loading.test.cjs` (a file late, very late or missing, a
  missing tile, reduced motion: never a frame with a loaded part and a built one of the same machine).

# The steering tour of 2026-12-21: the two TIG beats (`made-weld-inserts`, `made-weld-mount`)

The owner asked for a steering tour that looks refined, on the same white page (2026-12-21); everything below is an
agent's judgement. Captions, facts and which joints are drawn welded are unchanged. Supersedes the 2026-12-17 notes above where they
differ. (2026-12-22) The owner then said that the process matters more than the equipment, and that one could not see from the weld
animation that two separate pieces of metal are joined. Both beats were staged again for that, and once more after a viewer who had
only the pictures, no words, said what they saw in them; they run 8.8 s and 9.5 s, 18.3 s together, as long as before (10.2 and 8.1).
How it is shown is an agent's choice throughout.

- **What each beat shows.** The shaft: two splined ends and a tube stand apart on one line, all but still for 1.2 s; both ends slide home
  together and stop, an open dark groove at each; near, the shaft turns once under the arc, the teeth on one side of the picture and the
  plain tube on the other, and the groove at the left closes; then the whole shaft is in view for the joint at the right; then it stands
  alone. The rack mount: a base plate with two holes and two uprights with a half-round notch stand apart, all but still for 1.2 s, each
  outline whole and its 3/16 in edge in view; the uprights close in over the base's ends and settle, an open line along the foot of each;
  from the open end, low, the arc runs the whole of the left joint toward the eye, both plates' ends in the picture; the view goes round
  to the same picture of the right joint; then it is tipped up as one part, into the pose the finale takes on (unchanged).
- **The pieces are the published parts.** The shaft's three are the model's own parts (`mat_steel_part_12`, `_7` and `_10`), slid along
  their own axis (`DOCK`, 20 mm each). The rack mount is one part in the model (`mat_steel_part_16`), but its mesh is three closed
  bodies that only touch: the base and the two uprights. `bodyOf` (the engine module) takes one of them out by the
  triangles that share edges (`closedBodies`), at load, moving nothing, so no new mesh is sent. Seated, the three are the published
  mesh triangle for triangle, and the published part takes their place at 9.25 s; `model-tour-made.test.mjs` checks both.
- **What is made up about them.** That the shaft's ends slide into the tube and the uprights stand on the base is how the model is built
  up; the way they come together, through the air with no hand, clamp or table, is staging. So are the
  slightly different finishes they have until they are one part (`SHAFT_PIECES`, `MOUNT_PIECES`: the tube a little darker with
  its grain along it, the ends paler and turned, the base a little darker than the uprights, cut edges paler): the same steel, drawn so that
  the eye can part them. The mount's finishes fade while it is tipped up; the shaft keeps its own until it has left the stage. How far each was cleaned or ground is not recorded.
- **The open joint** is drawn in the surfaces' own shading (`weldSurface`, `TOUR_SEATED`), for the bodies touch in the model and leave no gap to see. Between
  the plates (2026-12-22, third round; before, it was one flat black band 0.35 mm wide, which stuck out past the plates' ends and looked drawn on): a hairline 0.16 mm
  wide where they meet, dark grey, averaged over the screen's pixel (`tourHair`, `tourSpan`), so it is as wide as it is on a dense screen and only fainter on a coarse one;
  the shade the two plates throw on each other, deepest in the inside corner and gone within a few millimetres; on the end faces and the outside
  a fainter one still, with the two broken edges leaning into the line and catching the light (`tourLean`). It ends exactly where the plate ends, and where the pool is.
  The end faces' line stays at about half its strength beside the bead, where no weld metal covers it, until the pieces' finishes go. In the shaft's groove the steel itself is
  seen, shaded down to the root, with no hairline; the tube's end face round the insert goes from its rim into one even shade, no darker than the groove (near black at the insert until the
  round's last look, and with the hairline, it read as thin rings within rings). The widths and shades are drawing conventions, set by eye against a second treatment (a wider, V-shaped broken edge, which looked embossed).

- **What is schematic.** The torch, its tungsten and hose and the filler rod are the weld kit, a loaded file (`weld.glb.gz`, the block "the
  weld kit" in the steering module), the second version (2026-12-22). The file also holds a V-block, a table and clamps; since the
  process round they are not drawn, because they stood in front of the pieces: nothing in the picture holds the work. The file's torch is an
  ordinary 150 A air-cooled one with a black head, a handle and an ivory ceramic No. 5 cup, smoked at its flat mouth: the kind sold with a TIG
  welder on the shop's public equipment page and seen in a photograph of its welding area (the cup's colour is ours). The picture shows it
  simplified, for in the first round it was the largest and darkest thing there: at 0.45 of its size (`KIT_BODY`), its handle folded onto the
  head, its long back cap drawn in, its black a warm grey (`KIT_LOOK`, in its shader only; the file is unchanged), no hose. No such torch
  exists. It is held where a hand could not always be, from the open side of the work, so that it leaves the joint in sight; the rod runs from
  the pool out of the picture's foot or right side. No record says what torch, rod or work holding these parts were made with, so everything is generic
  and unbranded. The arc, the puddle, the ripple count, the heat, the tint's colours and its width are drawing
  conventions, set by eye; nothing is simulated or measured.
- **Time is compressed.** A seam is laid in about 1 to 1.8 s, each at its own pace (`WELD_PACE`), a dab at a time; the second
  seam of each part is laid quicker.
- **All four seams are laid on the page.** The channel's first unit lays the seam `WELD_ORDER` names, the left one of each part; both of the
  mount's joints run from the far end toward the camera (`MOUNT_SEAMS`; the right one ran the other way until the second round, so its
  ripples bow the other way, in the finale's first 3 s too). How the shop ordered them is not recorded.
- **What a dab leaves.** Position, dab and freezing come from one function of the tour's time (`dabAt`, `WELD_PACE`):
  the rod's tip goes into the puddle's leading edge, the puddle jumps, and one ripple is left behind it. The ripples
  are drawn in the bead's shader (`beadScale`) with their valleys smoothed to a pixel, so they do not shimmer.
- **One weld metal.** Both welds' beads have one oxide (`WELD_OXIDE`), one roughness and one metalness, close to and at
  the hold: satin steel, a little straw and blue in thin bands. Only the liquid is a mirror, and it is liquid only
  within about 3 mm of the arc.
- **A bead's ends.** On the shaft, the section hangs between the two lines where the metal meets the parts; at the start
  and at the pool's front those lines run down the groove's two walls (`insertToes`), so an end fills the groove first and
  then spreads over the edges, round from above. The rows are drawn in toward both ends (`rowsTo`), which even steps cut
  to facets. The mount's seams stop 1.2 mm inside the plates' ends.
  The start bulges back over the groove: the foot of its end face stands up to 2.2 mm in under it (`ends`), so that at a slant it
  is seen as the round of the metal, not as a wedge running down to the groove's narrow floor.
- **Heat.** The bead glows by its distance behind the arc (`HOT_TAIL`), not by its age alone, which on a quickly laid
  seam lit all of it. The last of it cools from its edge to its middle once the arc is out (`craterCools`). It ends as
  `WELD_COOL`: the glow within 1.6 s, the bead's oxide and the tint beside it by 1.95 s after the arc has passed. The
  tint's bands grow outward as the steel heats and stay: grey at the bead's toe, a narrow blue and purple, then bronze
  and straw fading to the bare steel; on the shaft they run round past the seam's start and fade there.
- **Light.** The arc is a source: it throws light and the rod's shadow on the plate, bead and rod (`weldSurface`,
  `tourSpot`), broad and brightest in the joint (`TOUR_ARC_SOFT`). The parts being welded have a fine grain and edges
  eased over 0.4 mm, both in the shading only: no mesh was changed. The stage's lights are lowered on the steel only
  while the camera is close (`WELD_LIGHT`; `ARC_DIM` 0.1). The page, the canvas behind the parts, the words and the
  controls stay #fff: no glow, flare or shade is drawn on the background, and no pane covers the picture beside the
  words; the close views are composed so that the part's own edge ends the picture there.
- **Camera.** Each beat is one path (`camera.path`): the pieces whole, one move in, one draw back to
  the whole part; the rack mount is then tipped up in one turn that the finale takes on (`MOUNT_SHOWN`), with a key half way, where it is
  tallest; the still a timeline step shows (`hold`, 8.3 s) is early in that turn, both beads and both uprights in view. The first key of a
  path must be where the beat's `travel` lands, or the travel hides it. The close views are 84 to 118 mm across on a wide stage (they were 13 to 17), so that
  both pieces keep an edge or an end in the picture while the arc runs. On an upright stage the shaft lies nearer the picture's diagonal
  (`SHAFT_LIES`, `SHAFT_SPANS`), less so on a short phone, where both beats also stand a little lower (`SHAFT_DOWN`, `MOUNT_DOWN`), clear of
  the page's head.
- **Teeth while the shaft turns.** The splined ends fill a good part of the close view, and their lit and shaded sides pass ten times a second
  and more. While the shaft turns fast their shading goes up to 68 per cent of the way to that of the round they stand on (`TEETH_CALM`; it was
  80 for a while, which left them so smooth that they were no longer teeth), and comes back as it stops; the teeth's shape is unchanged.
  Measured on 60 pictures a second at 1486x750, over the worst second the part of a 341x256 window that flickers is 0.42, and at most 0.17 of it
  at one moment; before either round of this work it was 0.48 and 0.17, after the first round 0.40. At 2000x1000 it is 0.84 and 0.34 (before this work 0.89
  and 0.34), at 390x844 0.08. A quarter of a window gets lighter or darker at most 3, 4 and once a second there. This is our own count, not a formal photosensitivity test.
  The renderer clears a piece's finish and this calming when no weld is shown (`setWeldField`), so frame 0 is the same picture after the tour as before it.
- **Coming and going.** Between the lathe and the shaft, and between the shaft and the bracket, what leaves goes off to
  the left as what comes follows it from the right (`handOver`, `LANE` mm apart; closer on an upright stage or a phone,
  `UPRIGHT`, further on a window more than twice as wide as high, `VERY_WIDE`; the stage is never empty between the two). `camera.handOver`, the two points the
  two views frame, makes the renderer's travel one shortest turn that keeps each point's place on the stage, and the rig
  carries the two groups by the same turn, so each keeps its look to the eye while the view turns 150 degrees. A pose
  carries them (`shaftBy`, `cageBy`, `mountBy`); at rest every part is exactly where the model has it. `CAGE_LEFT` is the view the
  cage's beat ends in: if that view changes, it must change with it.
- **Together, then one.** `weldStand` 0 to 1 is the hand-over, 1 to 2 the splined ends sliding home, 2 to 3 their own finishes going.
  `mountStand` 0 to 1 is the hand-over, 1 to 2 the uprights closing in and settling, 2 to 3 the finishes; at 3 the published part
  takes over.
- **A phone's shadows.** On a small window the stage's shadow map is 512 across with the same offset as the 1024 one, which striped
  round steel by its own shadow. The tour's renderer lifts the offset five times for the small map (`SMALL_SHADOW`), in
  every beat of a tour that has a light track (the steering tour); other tours and stages are untouched.
- **Without the kit file** the page's own torch, tungsten and rod weld on as before.
- **Checks.** `node tools/model-tour/clearance-motion.cjs --beat made-weld-inserts` and `--beat made-weld-mount`, each also with
  `--phone`, `--kits` and both: 0 contacts that are neither seated at frame 0 nor working ones (257 and 272 poses without the kits, 713 and 765 with `--fps 90`; 2026-12-22). The working
  ones are the plates with the base, the beads with what they join, the rod in the pool, and the torch with its own tungsten.

# The cooling module's tour (jA/Cket, files dated 20261224; built 2026-12-24)

**2026-12-28, label `order-20270115`: a clearer order.** 14 steps in 137.8 s: `whole` 6.5, `inside` 12.6, `target` 6.4, `cooling` 9.8, `heat-path` 12.57, `paths` 7.2, `model` 16.8, `floors` 6.9, `size` 7.3, `cover` 8.1, `base` 9.45, `seal` 13.1, `test` 12.5, `status` 8.6.
`heating` went into `inside`, `result` into the words of `test`, `assembly` into `seal` (the two pictures one after the other, by `joined`). `cooling` now begins at the
module, its duct and outlet nearly clear, and then steps back to the product. A pace moves a mark's windows, not a chart's `steps`, `untuned` and `tuned`: those
are written in played seconds. The table below is the order before.

**2026-12-27, label `jacket-20270113`: the whole product first.** The tour is now `project-model-tour-jacket-20270113.js`, 17 steps in 144.7 s (it was 13 in 119.4 s). It
opens with the jacket and the backpack, shows what the bag holds, connects and runs the cooling side, then the heating side, goes on with the
module's own steps as they were drawn before, and closes the product round the module at the end. The model, what is recorded in it and what is
placed by eye: `tools/jacket-whole-20270113/README.md`. The card, `?story=classic` and the studio keep the module alone.

| Seconds | Step | Words |
|---|---|---|
| 0.0–6.5 | `whole` | **jA/Cket** A backpack built to blow cooled or heated air into a jacket. |
| 6.5–13.1 | `inside` | **The complete system** The cooling module, a heating module, one 12 V battery. |
| 13.1–21.9 | `cooling` | **Cold side** Fan blows air along the cold fins to the jacket. |
| 21.9–29.3 | `heating` | **Heating** A resistive heater, the work of teammates. |
| 29.3–36.5 | `result` | **17°C drop at the cold heatsink** In about 6 minutes, on a measured 96 W. |
| 36.5–42.2 | `target` | **Target** Air from 30 to 20°C, at least 100 W removed. |
| 42.2–54.8 | `heat-path` | **The hot side sets the design** Four Peltier modules move heat. Then: **Peltier module** Takes up heat on one face and gives it off on the other. |
| 54.8–65.6 | `paths` | **Water loop** Radiator to the pump, through the waterblock and back. Then: **Air path** Along the fins to the round outlet. |
| 65.6–72.2 | `size` | **Fan trade-off** Gives up some air speed for a smaller module. |
| 72.2–86.0 | `model` | (since correction-20270116, 22.6 s) **To size the water loop** I used a thermal model, first checked on a PC cooler. Then: **The raw model ran too hot** 1.5 to 27°C above the measured maximum. Then: **One fixed correction per run** Subtracted from the model’s curve, chosen by hand. It was then within 3.2°C. |
| 86.0–92.9 | `floors` | **Minimum flows** Estimated before the build, for an assumed 103 W of heat. |
| 92.9–101.0 | `cover` | **Waterblock cover** Cut on the waterjet, with two threaded ports. |
| 101.0–110.5 | `base` | **Waterblock base** Milled on the CNC mill in about two hours. |
| 110.5–118.1 | `seal` | **Seal** An O-ring lies in the groove, and 12 screws close the cover. |
| 118.1–123.6 | `assembly` | **Assembly** No leak on the first assembly. |
| 123.6–136.1 | `test` | **Reading the temperature** Infrared thermometer aimed at the heatsink. Then: **Cold heatsink temperature** 23°C at the start, below 7°C from minute 4. (Measured) |
| 136.1–144.7 | `status` | **Built and bench tested** The goal for the air is still open. |

- `project-model-tour-jacket-whole-20270113.js`: the numbers (battery, heater, outlets, openings, hoses, the jacket's filling).
  `project-model-tour-jacket-air-20270113.js`: the parts' movement, the channels (`cool...` and `warm...`), the hoses on their way, the air's marks, the
  light strips and the coil's glow. Hoses, jacket and straps change shape in the page (`RIG.reshape`); nothing remembers, so seeking is exact.
- Captions are a phrase of the page's field each names, compared without regard to a capital or a full stop. Each stands in full for at least 1 s and a
  third of a second a word, both captions of a step with two. What was cut stays in the page.
- The package holds the whole product, so the first picture needs all of it (0.90 MB, gzip; the module alone was 0.22). 253 parts is the most the renderer
  can tell apart, and this tour has 253.
- The figures of the parts below that name `20261224` describe the module's steps, which are unchanged in what they show; their times and words are the table above.

# The brake rotor's tour (`project-model-tour-brakeSim-20261223.js`, 2026-12-24)

The front brake of the FSAE brake page, on the shared engine: two chapters, one stage. The brake is the package of
`tools/brake-front-20261223/README.md`, which says what in it is read from CAD and what is drawn; its five disc versions and the surface
grinder are that folder's kits. The versions, the waterjet and the grinder are beats of their own module, `project-model-tour-brake-making-20261223.js`; the two beats
about heat, with their scale and their live curve, are `project-model-tour-brake-heat-20261223.js` (below). The waterjet and the cut are the sheet-cutting kit's, given the rotor's outline by
`project-model-tour-brake-cut-20261223.js`. The arrows and the even colours are the shared drawing tools
(`TOOLKIT-20261223.md`). `?story=classic` keeps the earlier story on the earlier model.

| Step | What is shown | Its words come from |
|---|---|---|
| Result | the brake opens along its own axle, four of its parts are named, and it closes | `summary[1][1]`, the page's summary; the names from chapter 2 and "Calipers and pads" |
| Goal | the disc turns, the pads close on it, it stands | chapter 1's title, `engineering.goal` |
| Material | the disc alone, nearer: the light runs over the ground face and the cut rim | the glossary's "Rotor material", the model's details |
| Thermal model | the disc is braked twice, the second time harder: it warms while the pads press, and cools when they let go; arrows for each | chapter 2, first paragraph |
| Iterations | one disc, four of its versions, each with its mass and what became of it (6 s) | the supplement "Design iterations" |
| Mass | the last version alone, turned in the light | the check "Rotor mass and inertia" |
| Temperature | the simulation runs: speed, pads, colour and curve together, four brakings slowly, then all 22 laps | the check "Front-rotor working range"; the curve's names from chapter 2 and `summary[1][1]` |
| Waterjet | the finished disc leaves; the machine whole with its uncut plate, then the plate: three holes one by one, the others as a time lapse, the inside, the rim; the disc comes out | the supplement "Fabrication", first line |
| Grinding | the grinder whole on its floor, the disc laid on its magnetic table; then wheel, table and disc; the disc lifted off | the same, second line |
| Status | the brake goes together, turns, is braked, and stands as on the cover | `summary[2][0]`; what is still ahead, from chapter 4's second paragraph |

**Strength and fatigue (V3, 2026-12-27).** Two steps after Temperature, in `STRENGTH`. Strength: the factor of safety of a normal lap, based on test-day
results and based on the worst case (perfect driving conditions, 2,450 N of downforce at 65 mph, the design target). The powers are in the engineering record. One still
disc, seen from outboard as the wheel would show it; the first map comes on from the left and the second wipes over it on the same scale (6 or more to 1).
Fatigue: one map, the worst-case fatigue life, 100 million events or more to 15 on a logarithmic scale; the printed 15 is the map's lowest value, 16.8,
rounded down. Each beat has its own field file, `field` and `screwField`; the strength file's slots `displacement` and `vonMises` hold the test-day result
and the worst case, the life file has `vonMises` only. The files are the analysis' values at its own nodes on the front face
(`assets/model-tour/brake-v3-20270108/`, made by `tools/brake-v3-20270107/fields.mjs`; the page's pictures by `maps.cjs` there). The tour also runs without
the two steps (room test).

**What is recorded.**
- *From the design review's CAD:* the disc: outline, 72 holes, six seats, 4.75 mm (0.187 in, which is also the owner's word). The five
  versions and their order.
- *From the page:* every word and number on the stage, word for word, each with its field (`source`). Which way heat goes, in the thermal step.
- *From the owner:* cut on a waterjet, then surface-ground.

**What is schematic.**
- *The brake:* the caliper's outside, the hub's barrel and more: the package's README. How it opens, and in what order.
- *Braking:* how long the pads take, and outside the two beats about heat the disc's speed. The disc never turns faster than a tenth of a turn a second: faster, its rows of holes would flicker.
- *The heat arrows:* where they stand. The losses' arrows show a direction only, no amounts; a braking's are longer for more heat (13 mm at 40 kJ, 28 mm at 60). They lie on the ring the linings sweep and start at a lining's two ends, where the pads rub; heat goes into the disc all along the lining.
- *The colours of the warm parts:* a scale laid on the metal. The iron does not glow at these temperatures, and nowhere in the tour does it.
- *The versions:* the change itself, a line that goes round the disc. No such rework took place; they were models. The words under each mass are taken out of that
  version's own entry on the page. The fifth, the heavier fallback, is on the page and not in the tour: nothing is recorded against it but its weight.
- *The waterjet:* the plate's size (292 by 252 mm), its four clamps and their places, how the rotor lies in it, the order of the cuts and their speed.
  The first three holes are cut one by one; the other 69 are a time lapse, in which the head goes along the rows and each hole opens as it passes, where a real one goes round every hole.
  Between two cuts the head goes slowly (`rapid` of each stage), so that it does not jump. The middle that is cut out stays lying on two slats, and ten holes' cut-outs, which lie over a slat, stay on it.
  The dark in the plate's opening while the disc rises is drawn (`cut-shade`). That the disc
  comes up by itself. The machine is of the kind that was used, with no make or name on it.
- *The grinder:* a plain manual machine of no make, after how the one in the shop looks: cream body, deep blue tray, head and saddle, black folded cover, handwheels, a button box
  and a lamp; their sizes, the number of folds and the soft shade on the floor are drawn. Close to the wheel its tray, saddle and floor are let go, which would stand before the disc or under it.
  The disc lies on the grinder's own magnetic chuck, with nothing else to hold it: how it was held is not recorded.
  It grinds dry and without sparks: neither a coolant nor sparks are recorded. The eight strokes are a time lapse, not a count; which way up the disc lay, how much came
  off and how many passes it took are not recorded. The wheel's turning, 218 degrees a second, is far slower than life.

**The two beats about heat** (`project-model-tour-brake-heat-20261223.js`). Since 2026-12-27 they draw V3 in the owner's own endurance thermal model (its metal volume and cooled area, the design review's other inputs),
thinned to `assets/model-tour/brake-heat-20270107/trace.js`; `provenance.json` beside it says from what, how closely, and how it was checked against the page's
numbers (94.2 % of the time at 350 to 450 °C after three laps; 340 to 458 °C in the last lap; the design review's rotor: 90.75 % and 333 to 453 °C) and against the review's published curve. The tool is
`brake-tour/trace.py`; the run and its script are not in the repository. The review's figure stays in the page's gallery, untouched.
- *What the colour is:* the model has one temperature for the whole rotor, so the disc wears one even colour from it, on one scale, from the model's ambient temperature (23 °C) to 800 °C, the same in both beats; no hot spots and no
  gradients, since the model has none. Everything else keeps its own metal: the model also gives the pads, the hub and the caliper a temperature, but the design review does not, so those are
  neither shown nor in the published file.
- *How the colour is laid on:* `withHeat` hands the toolkit a copy of its own even colour that leaves the metal's light and shade in (`ON_METAL`); that part of the toolkit's file is as it was (a mark that comes a second time in a beat can keep its name's place there now, `again`).
- *How time runs:* `clock`. In the first beat, two brakings of the last lap (at 39.9 and 47.1 s of the lap) and the cooling after each. In the second, lap 1 from the first metre, cold:
  four of its brakings take 0.8 s each in the picture (0.4 to 0.8 s in the run) and the stretches between them go by faster; then ever faster through the laps, by the logarithm of time, so
  that the view opens at an even pace; and the last two brakings of lap 22 slowly again. The curve's window opens with it, from half a lap to all 22; the shaded
  brakings go as the laps get too narrow for them.
- *While the laps race by* (more than 14 s of the run in one of ours) a braking would last two or three pictures. The pads then rest, and the parts' colours, the needle and the disc's
  pace follow a soft mean over about half a second of film. The curve itself is drawn whole. Brakings that would be over sooner than the pads can close are on the curve only.
- *The turning disc* goes at 1.42 degrees a second for each metre a second of the car, so 36 a second at 25 m/s: far slower than life (a wheel of 0.456 m turns about 6,280 degrees a second then). Two
  holes of a row are 15 degrees apart; at 30 pictures a second the disc turns 1.2 between two of them, so it never seems to go backwards. It starts from rest, and it comes to a stand at the end of each beat, on a
  sixth of a turn, for the picture's sake: the run does not stop there. It still turns through every braking that is shown and stands only when the pads are off.
- *The pads' travel* is schematic. The caliper's halves stand 4 mm further out on either side in these two beats (`air`), so that the pads go 4.9 mm to the disc and not 0.9. They
  close 0.24 s before a braking begins and are off 0.3 s after it.
- *The curve's picture:* the dot is now, filled with the rotor's colour. Its numbers are the axes' own. The dashed line is the end of the three warm-up laps that the 90.75 % leaves out.
- *The course over the curve* (2026-12-25, the owner's words: the track map in the temperature step, with a point that shows where the car is and whether it brakes or takes a corner; the length of the step stays 19.6 s):
  `project-model-tour-brake-track-20261227.js`. It took the place of the speed line. The line is our own, traced by `brake-tour/track.py` along the competition's map "Endurance 2024", which the owner's brake temperature
  report shows as its Figure 3 beside these segments; the map picture is not in the repository. The report says the segments are its simplification of that map.
  - *The match:* 26 segments in the map's order; the L and R of every named bend agree with the map; 1,260 m in the model and 1,218 m along the line (-3.4 %). Scaled evenly, the segments' ends lie a median of
    20 m from their places on the map, 49 m at most (Top Straight 3). The places were set by hand at the bends (`SEGMENTS` in the tool); within a segment the car moves evenly. The map has more bends than the model: some lie inside its
    straights, and the word there is still the model's, "Straight".

  | Segment | Kind | Model, m | On the line, m | Ends at, model | Ends at, line |
  | --- | --- | --- | --- | --- | --- |
  | Start to first kink | straight | 50 | 28 | 50 | 28 |
  | Kink L | corner | 15 | 22 | 65 | 50 |
  | Kink R | corner | 15 | 26 | 80 | 76 |
  | Long Bottom Straight 1 | straight | 125 | 135 | 205 | 211 |
  | Sweeper R | corner | 20 | 17 | 225 | 228 |
  | Sweeper L | corner | 50 | 35 | 275 | 263 |
  | Bottom Straight 2 | straight | 80 | 88 | 355 | 351 |
  | Chicane R | corner | 20 | 20 | 375 | 371 |
  | Chicane L | corner | 20 | 15 | 395 | 386 |
  | Long Bottom Straight 3 | straight | 160 | 154 | 555 | 540 |
  | Right Hairpin | corner | 45 | 73 | 600 | 613 |
  | Top Straight 1 | straight | 70 | 59 | 670 | 672 |
  | Top Sweeper L | corner | 30 | 33 | 700 | 705 |
  | Top Sweeper R | corner | 30 | 26 | 730 | 731 |
  | Long Top Straight 2 | straight | 130 | 149 | 860 | 880 |
  | Tight Kink L | corner | 20 | 13.5 | 880 | 893.5 |
  | Tight Kink R | corner | 20 | 11.5 | 900 | 905 |
  | Top Straight 3 | straight | 100 | 52 | 1000 | 957 |
  | Chicago Box In | corner | 15 | 27 | 1015 | 984 |
  | Chicago Box Out | corner | 15 | 34 | 1030 | 1018 |
  | Top Straight 4 | straight | 70 | 83 | 1100 | 1101 |
  | Wiggle L | corner | 20 | 20 | 1120 | 1121 |
  | Wiggle R | corner | 20 | 21 | 1140 | 1142 |
  | Approach Final | straight | 50 | 41 | 1190 | 1183 |
  | Left Hairpin | corner | 45 | 24 | 1235 | 1207 |
  | To Timing Finish | straight | 25 | 10.6 | 1260 | 1217.6 |

  - *The point* is the curve's own dot, in the rotor's colour; the driven part of the line is dark; the grey stretches are the model's brakings, as over the curve (one of the eleven takes no heat and is on neither).
    It never leaves the course (2026-12-25, the owner: it went away in the middle and flashed back in the last lap). In laps 1 and 22 it is where the run is. Between them, from 9.9 to 13.8 s of the step, the run does
    20 laps, up to eleven a second; there the point drives about two instead, 1.5 s a lap, with a short soft trail: a time-lapse picture. The curve, the disc and the lap count stay the run's. It takes over the run's place and pace at 9.9 s,
    eases to its own, and is back at the run's place and pace at 13.8 s (`drive`). Word and speed fade out before and in after, since they would flicker.
  - *The word* is the model's: braking, else the kind of its segment. A stretch under 0.16 s of film goes with its neighbours, so that the word never flickers. The speed beside it is the run's, in km/h.
  - The lowest panel (a 320 px phone) has one row less: the word stands in the name's place, and the name comes when the word goes.

**Not said and not shown:** how many pins the car has, that the disc is fitted to the car, any thickness on the stage, makers' names, and the design review's strength and fatigue results.

**While a machine's file is on its way, or never comes,** its step shows the disc alone: no plate that nothing holds, no hole without a nozzle, no wheel. The words stay, since they say no more than the page does.

**Words that do not part at a line's end** (`whole`: "surface-ground", "warm-up", "rear-cooling"): the engine puts a joiner behind their hyphen as it writes them on the stage. The data keeps the page's own spelling.

**Seeing it.** `node tools/model-tour/brake-tour/shoot.cjs <out> <WxH[xDPR]> <times>` (needs `PLAYWRIGHT_MODULE`) takes stills of the real page at `beat:seconds` or
tour seconds, or `from:to:fps` with `FILM=1` for a film's frames, each by a seek.

**Clearance.** `node tools/model-tour/brake-tour/clearance.mjs [--fps n] [--phone]`: every pair of shown parts, triangle against triangle, through the
whole tour, but for the contacts the brake has at rest and the working ones (the wheel on the disc, the disc on its table, the plate on
its slats, a clamp on the plate and over a slat). It ends with positive controls: the disc 1 mm along its axle, the grinder's wheel 1 mm lower, the cut disc 3 mm to the side as it comes out. The jet, the water, the falling
hole slugs and the arrows are not in it; that the slugs fall between two slats is in the room test.

**Tests.** `tools/room-tests/model-tour-brakeSim.test.mjs` (words, numbers, seeking, hand-overs, the cut, the strength and fatigue steps, the iron's tone),
`tools/room-tests/model-tour-brake-making.test.mjs` (the versions' words and how long they stand, the whole plate, the time lapse, the grinder whole) and
`tools/hero-tests/model-tour-brakeSim.test.cjs` (in Chrome); for the two beats about heat `model-tour-brake-heat.test.mjs` and `.test.cjs` in the same folders.

# The vine robot's new tour (`project-model-tour-vineRobot-20261223.js`, 2026-12-23): sample beats

Thirteen beats in two chapters, 119.4 s: Design (what it had to do, the way of the heat, water and air, its size, the thermal model, what the
model gave and where it stops) and Fabrication (cover, base, seal, assembly, the test, where it stands). It runs on the shared engine and
renderer of 20261221. Its files:

| File | What it holds |
|---|---|
| `project-model-tour-jacket-20261224.js` | the beats, the rig's pose, the words (each with the page field it is read from) |
| `project-model-tour-jacket-kit-20261224.js` | what the module's package does not have, made in the page (list below) |
| `project-model-tour-jacket-tools-20261224.js` | the two charts and the figure beside a point, on top of the shared drawing tools (`TOOLKIT-20261223.md`) |
| `project-model-tour-jacket-data-20261224.js` | the numbers of the two charts, the same as the page's figures (`tools/jacket-page-20261224/data.mjs`) |
| `project-model-tour-solids-20261224.js` | the small solid modeller the kit is made with; no three.js |
| `project-model-tour-waterjet-20261223.js`, `project-model-tour-waterjet-machine-20261223.js`, `assets/model-tour/waterjet-20261223/` | the shared waterjet: its cut and its machine, the same as in the AURA module's tour |

The module itself is the page's package (`assets/studio-motion/jacket-20261223/`, made by `tools/jacket-model-20261223/`, whose README
says what is the CAD's and what was redrawn). The tour poses that package itself; the first and the last picture are its cover pose.

## The words

Every title and line on the stage is a field of the page's data and is quoted whole; `tools/room-tests/model-tour-jacket.test.mjs` compares
each with its field. Nothing is shortened on a phone where a shorter line would say more than the page does: the beat of the model keeps both
halves of its second line, and the beat of the flows keeps "Estimated before the build, for an assumed 103 W of heat".

| Beat | Title and line | Kind |
|---|---|---|
| `result` | `summary[1]`, `description` | measured result |
| `target` | `chapters[0].title`, `chapters[0].paragraphs[1]`; the box's label `engineering.constraints[1]` | requirement |
| `heat-path` | `chapters[1].title`, `chapters[1].paragraphs[0]`; the three layers' names from the same sentence; then the label of `jacket-peltier` with the paragraph's second sentence | design; then how such a module works |
| `paths` | `jacket-water-loop`, then `jacket-cold-air` | design; the lines show direction, not a computed flow |
| `size` | `jacket-fan-tradeoff`; the two widths from `jacket-size`, each only while its line stands still | CAD |
| `model` | `chapters[2].title` with `jacket-model-check`, then `jacket-model-tuned` | simulated against measured, with the tuning named |
| `floors` | `jacket-model-floors`, its two figures with their "at least" beside the pump and the fan; then `jacket-model-limits`, with the model's two rings | estimated, for an assumed load |
| `cover`, `base`, `seal`, `assembly` | `jacket-cover`, `jacket-base`, `jacket-seal`, `jacket-assembly` | what was made |
| `test` | `jacket-test-temperature`, then `engineering.checks[0]` | measured: the cold heatsink's surface, never the air |
| `status` | `summary[2]` | still open |

Three figures of the project rest on thermal resistances that were assumed (two water temperatures and an airflow). They are not on the stage.

## The two charts

- **`model`** (chart `runs`): one processor at four power settings, four groups side by side and not a power axis. Each group is named by its
  logged package power (76, 121, about 242, about 265 W). The model was run at 76, 121, 250 and 300 W; its results are drawn as they came out
  and are not redrawn for the logged powers. Solid dot: the highest average core temperature in the log. Ring: the raw model. From the ring an
  arrow comes down to the corrected model's blue dot, with the degrees taken off beside it (2, 9, 28, 27: one fixed number a run, chosen by hand
  and subtracted from the model's curve; raw less correction is the corrected value to the tenth). The dashed line carries the measured level under
  the model's column. That the model was given 250 and 300 W in the last two runs, where the logs show about 242 and 265 W, stands in the page's
  figure and in the engineering record, not on the stage. The axis starts at 20°C: dots, not bars, in a 21°C room. The raw and the corrected
  results are always both drawn, on every stage, and the test holds that. A beat may have a third caption since then (`captionLast`, `last`).
- **`test`** (chart `curve`): fourteen readings, half a minute apart, read off the team's plot to about 0.1°C and joined by straight lines
  with no smoothing. The team's plot calls the curve the outlet's temperature; the thermometer read the cold heatsink's surface, and the
  axis here says so. The axis starts at 0. No line stands for the 20°C target, because the test did not start at 30°C, and no date is given.

## What is recorded, and what is only drawn so that a step can be seen

Recorded: the module's layout and sizes (CAD); the waterblock's outline, ports, twelve screw holes, sixteen channels, headers and groove (its
shop drawing); that the cover was cut on the waterjet and the base milled on the CNC mill; water, no leak on the first assembly; how the
temperature was read. Schematic:

- **The module is drawn as in the CAD.** The built one does not match it in every part.
- **Fans, pump, radiator, fittings and clamps** are plain ones at the CAD's sizes, with no maker's shape or lettering.
- **The earlier layout** in `size` is the later module with its parts where the earlier CAD had them: the fan upright beside the fins, the
  radiator's side 65 mm further out, the board as wide; the straight duct and the fan's support are the earlier CAD's own two pieces, as in the page's
  figure of both layouts. It takes the place of the later one behind a fade of about a third of a second each way, while the block, the fins, the outlet
  and the board stay, so the only turn of the fan that is seen is the real one, from upright to flat. The ways between the two are a drawing of the
  change, not of a mechanism. The earlier streaks run faster and end a little further out: the page says the flat fan gives up some air speed; how much was not measured.
- **The water and the air** are lines and streaks along the hoses, the channels and the duct. Their speed, number and spacing mean nothing. Once
  filled the hoses stay full of the darker water; it goes over into the package's own pale water before the last picture, which is the cover.
- **The arrows** in `heat-path` point the way the heat goes, in one warm colour. Their size means nothing.
- **The open Peltier module** in `heat-path` (about 5 s from 5.6 s on) is one of the four at its own place and size, the front one on the left; everything else goes over into
  the page. Its upper plate lifts 15 mm. A TEC1-12706 has 127 pairs, and so has the drawing: 254 blocks on 16 by 16 places, two left free for the leads. The size of
  the blocks and strips and the way of the line across the plate are drawn, not measured; the darker blocks are the n-type. The current (blue marks) goes
  from the red lead to the black one, down each n-type block and up each p-type one, so the lower plate, on the finned heatsink, takes up heat and the upper one,
  under the waterblock, gives it off. The marks' speed and number, the arrows' size and the two plates' tints mean no figure.
- **The PC liquid cooler** in `model` is a plain one: a processor's square, a cold plate, two hoses, a radiator with two fans. The two
  rings are the model's two temperatures (at the processor; coolant and radiator together), joined to each other and to the room's air.
- **The waterjet** follows the kind of machine in the shop (its own notes say what is drawn). The sheet lies on the slats, held by four
  plain clamps, two in front and two behind; how the sheet was held, and its size, are not recorded. It has the cover's own tone, so that the cover
  does not change when it comes out. The cover's
  holes are already in it when the scene opens. No record says how the ports' threads were made or in which order the holes were, so nothing
  of it is shown: the ports are plain while the cover is cut and carried off, and have their threads from `seal` on, when the cover comes back.
- **The CNC mill** is a small enclosed one of no make: a column with its ways, a head with its spindle and two coolant nozzles, a slotted table on its
  saddle, and guards cut away to show the work, a window in each side. The shop has mills of that kind; which machine was used, its vise and its tools
  are not recorded. In the close view the head, the column and the guards are gone, and the spindle runs grey up to the stage's edge. The order of the cuts, the two passes of the first
  channel, one sweep for each of the next three, a 3 mm cutter for the pockets and a 3.2 mm one for the groove (the drawing's widths), and the
  first header and the twelve channels at the back already done when the scene opens are the drawing of a possible program, not the one that was used. The caption's "about
  two hours" is the record; the picture takes seconds.
- **The O-ring** goes in from one corner to the corner across from it. It is 120 mm inside and 2.5 mm thick before it goes in and stretches by about
  2.5 per cent into the groove (worked out from the drawing). The order of the screws, opposite pairs first, is good practice, not a record.
- **The cut-away** of one edge in `seal` shows the ring in its groove. No such cut was made; its faces are in flat blue, the cover's lighter than the base's,
  as a section is drawn, and the block's own edges keep their breaks, so the joint shows from the moment the cover lands.
- **The infrared thermometer** is a plain one with a blank display. Its shape, its distance and the spot's size are drawn, not recorded. The
  sight line runs from its lens through the round outlet to the ends of the fins, and nothing in the CAD stands in its way (tested).

## How it is built

- **One rig, one pose a moment.** `RIG.pose` turns the channels into places; nothing is integrated, so any seek gives the same picture.
  Channels that run through a hand-over keep their value across it (`Nothing jumps` in the test: no part moves more than 40 mm in 1/60 s
  while it is seen), and the camera is the same just before and just after every join, on wide stages and on narrow ones (`One camera over every join`).
- **Hand-overs without a cut.** What comes leads what goes by a few tenths of a second, with two exceptions. Before the waterjet the
  module leaves, the page is white for about a fifth of a second while the camera steps back, and the machine comes in
  whole. Before the mill the finished cover leaves over the top, and the base comes in its vise when the cover is gone (white for 0.1 s, 0.23 s on a phone): one workpiece in the
  picture at a time.
- **The camera rests while a chart is read** (`hold` on a key of `camera.path`); `tourConflicts` checks that no move overlaps a word's arrival.
- **Flicker.** Two stretches could flicker, and both are kept at about what the steering tour shows. On the mill the spindle goes with every sweep over
  the pale block, so the sweeps along the channels are few and none is quicker than 0.75 s (the test holds that), and the spindle is light. On the waterjet the slats go
  by in stripes as the camera comes in, so the machine away from the sheet has gone over into the page before the camera moves fast. Measured at 1440x900, 60 pictures a second, in windows
  of 341x256 px: the largest part of a window that changed more than three times in a second was 0.17 on the mill and 0.44 on the waterjet (steering: 0.78), and a quarter of a window
  changed together at most 3 and 4 times in a second (steering: 2 to 3). This is our own measure, not a certified test.
- **Two lines in one beat**: `again` carries the second title and line; the engine shows them in `captionAgain`.
- **A tour with its own date.** `TOUR_PROJECTS.jacket.module` names the date of the data module, and `case-study.js` asks for that file.

## Checks

- `node --test tools/room-tests/model-tour-jacket.test.mjs`: words by field, both results of the model always together, the fourteen readings,
  exact seeking both ways, first and last picture, nothing jumps, one camera over every join on both kinds of stage, marks on the parts they name, the shop drawing's numbers, the sheet's clamps on slats
  and clear of the head, no maker, no person.
- `node --test tools/hero-tests/model-tour-jacket.test.cjs` (Chrome): sizes from 320 to 1440 px, words at least 11 px, on the stage and clear of
  the caption, no caption cut off, seeks in any order, less motion, no WebGL, `?story=classic`, the 3D page.
- `node tools/model-tour/jacket-tour/clearance.mjs [steps a second] [beat]`: every pair of parts whenever one moves against the other. What meets
  on purpose (a cutter in its metal, the ring in its groove, screws in their holes) is listed at its head; nothing else may. A part that is less than half there
  at that moment (going over into the page) is left out for the moment, and so are the lines of air and water and the loose chips. The waterjet is read
  from its own file. With `--control` it moves four parts on purpose, two of them the waterjet's, and must find each.
- `node tools/model-tour/jacket-tour/shoot.cjs <folder> <width>x<height>[x<scale>] <beat:second,...>` takes pictures, sheets and films.

# The Mk.7 driver seat's tour (files dated 20261223; built 2026-12-24)

`project-model-tour-seat-20261223.js` (beats, views) and `project-model-tour-seat-rig-20261223.js` (where every part is) on the shared engine,
with the shared drawing tools for one beat. Nine beats in two chapters, Design (5) and Fabrication (4), 87.3 s. The seat, the sheet that folds
and the two machines are those of `tools/seat-mk7-20261224/README.md`; that file says what was measured, what was read from photographs and what
is schematic on the parts themselves. The owner asked for the tour and said how the seat was made: cut out completely with a plasma cutter, then
bent on a sheet metal bender. Everything else here is agent judgement.

It is the Mk.7 aluminum seat only; nothing of the Mk.8 carbon seat is in it.

| Beat | What it shows | Schematic in it |
|---|---|---|
| Result | the finished seat opened, pads, strips, edging, screws and the plate under it, and closed again with its pads on | how far the parts stand apart |
| Pads | the pads come off their strips; the back one goes on and comes off again | the order |
| Side support | a line along each hip, then up each wing | the lines (16 mm beside the model's own edges) |
| Analysis | the bare sheet; its fixtures, the load on its back, and the simulated displacement swept over its own surface | the shape is not drawn deformed; what was analysed: `assets/model-tour/seat-fea-20270116/provenance.json` |
| Side load | the same bare sheet with its hip joints welded: 934 N straight sideways on the flat of the wing on the driver's left, the displacement on its own scale (0 to 9.0 mm); the drawn hip beads wear the colours of the sheet beside them | the shape is not drawn deformed; six arrows stand for a load spread evenly over the wing's flat; no frame, pads or belts; the case with the hip panel taking its share (up to 68 mm, past yield) is in the engineering record, not drawn |
| Belts | two straps go down through the pan's openings and round the bar under it | the straps: 50 mm wide, plain, their way round the bar; no buckle, no hardware; the pan's four screws drawn up into the round plate for the view from below: the weld nuts the page names are not drawn, their kind is not recorded |
| Cutting | the sheet on a slat table, the round holes and one belt opening cut already; the torch cuts the other belt opening, then the outline, faster, and lifts away; the rest of the sheet goes and the blank rises | all of the cutter: which one it was and whether a table or a hand moved it is not recorded, so what moves the torch is not drawn; the torch, its lead straight up out of the picture, the slat table, the size of the raw sheet and its ten hold-downs (how it was held is not recorded), the order and pace of the cuts, the width of the slot, the light and the sparks |
| Bending | the blank goes into the bender; the clamp bar comes down; the leaf brings the pan up, a little past its angle and back; then lips, arches, hips and wings close in groups | which bender it was: the owner said only "sheet metal bender", and the one drawn, a plain magnetic brake without a name, is not confirmed; its column, feet, handles and short bar; the order of the bends, how far they spring back, that the other bends are shown without the machine |
| Mounting | the plate and the bar with its tabs stand there while the folded sheet goes up; the seat goes down on them; six screws go in; they come out, the seat is lifted and put back, and they go in again | four turns a screw, all six at once, no tool |
| Status | edging, strips, pads and belts go on; belts and pads leave again, and the seat stands as on the cover | |

**Two seats, never both.** The package's finished seat and the tour's own folding sheet (`project-model-tour-seat-fold-20261224.js`) are never in one picture:
the seat goes up and out before the sheet to be cut comes, and the folded sheet goes up and out before the finished seat comes down. The finished
one has formed rims round 14 holes and closed hip joints, as in the photographs; the folded one has neither. How they were made was asked and
not answered: no picture shows it and no sentence names it.

**Never said and never shown:** the sheet's thickness (not recorded: in no caption, file name or comment), any welding (the finished seat has the beads that close its hips, as in the photographs; how they were made is not recorded), how the rims were formed, what moved the
torch (a table or a hand: only its tip, cup, body and lead are drawn), the weld nuts the page names (their kind and place are not recorded, so none is drawn), a brake's maker, a mass, a fit, a strength margin. The one load is the analysis' 778 N.

**One clock per step** (`CHANNELS` in the rig). A pose is worked out from the channels alone and its key lists every one of them, so a picture is
the same from either side; the sparks are a function of the time. Every channel at 0 is the cover. `placeOfSheet` is the blank's one way from the
table through the bender to the seat's own place; table and bender stand so that it never turns about the upright.

**What goes white.** Near the cut only the metal round it is there: the sheet goes white with its distance from one place on its upper face, and the
circle opens with the view (`wide`, `rimAt`). Slats, rail, pan and hold-downs go white where the sheet does in the picture (`behind` in `project-model-tour-seat-kits-20261224.js`),
so nothing seen through a hole or past the edge is whiter than the sheet there, or stands alone beyond it. The torch goes white upward from its own tip (`upAt`), in the whole
view only from 990 mm up, where nothing but the page is behind its lead at any place of the cut. The table's legs and the bender's stand go white toward their ends.
The sheet comes in solid and white, never transparent: slats must not show through it.

**From one view to the next.** The stage is empty for no more than a tenth of a second: the seat goes up at the end of Belts and is out of the picture at most 0.1 s before the cut, whose first
picture has sheet, table and torch in it already; the bar and the plate come in while the folded sheet goes up; the torch leaves upward (`clear`) before the table goes.

**The machines load after the tour has started** (`ASSETS`, two files, about 90 KB together). If they never come the sheet is cut and bent without
them and the words go on.

**Small additions to the shared files, all asked for by data, so that no other tour changes:**

- `project-model-tour-render-20261221.js`: a part of the tour that wears a finish of the model (`like`) can go white with its distance as a machine's part does (`machine: true`).
- The same file: a rig that says `fades: true` also fades the model's own parts by the opacity its pose gives them (pads, trim, belts, sheet, frame); without it they are only there or not, as in the other tours.
- The same file: a field asset may carry the displacement alone, and a load arrow may end on its face (`onto`) instead of standing off it.
- `studio-finishes-20261223.js`, `studio-inspector.js`: the seat's own finishes are fetched only by a model that asks for one (`finishesFor`).
- `case-study.js`, `project-motion-arrival.js`, `project-case-3d.js`: one line each in `TOUR_PROJECTS`, `TOUR_COVERS`, `TOUR_DRAWINGS` and `TOUR_MODELS`, as the AURA module's tour has them. The new seat, its cover and its
  line drawing are the tour's alone: `?story=classic`, the room, the home page's card and the "next case" picture on the page before keep the published ones.

**Checks**

```
node --test tools/room-tests/model-tour-seat.test.mjs
node --test tools/hero-tests/model-tour-seat.test.cjs     (needs PLAYWRIGHT_MODULE and Chrome; about 5 minutes)
node tools/model-tour/seat-tour/clearance.mjs             (every tenth of a second: nothing runs into anything; --control: things put wrong must be heard of)
node tools/model-tour/seat-tour/shoot.cjs <out dir> 1486x750,390x844x2 cutting:3,bending:5.6
node tools/model-tour/seat-tour/play.cjs 390x844x3 <out.json> (frame times and bytes of one whole run)
```
# The vine robot's new tour (`project-model-tour-vineRobot-20261223.js`, 2026-12-23 and 24)

The whole tour, fourteen beats in two chapters, 132.9 s. **Design:** the robot opening (Result), the body turning itself out (Goal), the spool and the
strip (Spool), the lid's joint and two of the gaskets (Gaskets), the air line (Air line), the pail without its reinforcement (First vessel), the published
analysis on the frame (Analysis), the three bodies on the one outlet (Converters, Bodies). **Fabrication:** a side plate and the three brackets cut on the
waterjet (Waterjet), the reinforcement put round the pail (Assembly), the two fabric bodies (Three chambers, Bamboo), the robot again (Status).

**The site plays it** since 2026-12-24, on the robot's new package (`tools/vine-robot-20261223/README.md`). The tour of 20261221 stays in the repository; the pinned
story (`?story=classic`) keeps the older model. Its parts are modules of their own: the bodies and the sealer (`-vine-bodies-`, `-vine-bamboo-`), the sheets (`-vine-sheets-`,
`-vine-plate-`, `-vine-brackets-`), the strip and the spool (`-vine-spool-`, `-vineRobot-spool-`), the gasket and the air line (`-vine-gasket-`, `-vine-air-`,
`-vine-fittings-`), the published field's places and words (`-vine-fea-`). The module itself is the staging: the rig, the beats, the hand-overs.

**Seeing it.** `node tools/model-tour/vine-sample/serve.cjs [port]` (4640) serves the site's files as they are. (The taller phone caption is kept by
the tour's number of steps, `data-tour-steps="14"` in the tour's style sheet: a step more or fewer has to be written there too.) Open
`/case-study.html?project=vineRobot` or `/project-3d.html?project=vineRobot`. `shoot.cjs <out> <WxH[xDPR]> <times>` (needs
`PLAYWRIGHT_MODULE`) takes stills at `beat:seconds` or tour seconds, or `from:to:fps` with `FILM=1` for a film's frames, each by a seek; it looks at every beat once
first, unless `FRESH=1`: then the page has been nowhere, as a visitor's has not. `play.cjs <WxH[xDPR]>`
plays it from a fresh page and says how long the frames were, beat by beat; with `BACK=<step>` it seeks forward and then in a jumble and compares the pictures.

**One table of channels** (`REST`): every channel and its value where a beat does not speak of it. `kept` keys all of them from a beat's first moment to its
last, so nothing runs on from one beat into another by itself. A beat of another module is taken in by `later` (begun some time in, so that the view can come
to it first) and `cutAt` (cut in two where everything stands still: the three bodies are one take with two captions).

**No cuts that show.** One thing leaves to the left, the next comes in from the right, or the view goes on to it:
- the cover's short end of vine and the body that the spool module draws, all the way in, are the same place: the body comes up over the other as the view turns, and then the
  short end goes (`there`, `stub`, the beat's `clear`); at the end the other way about, as the view goes home. From the one to the other the round body is on the robot
  whenever the robot is there, wound in, its cloth and its strip on the spool: also where it goes and comes back for the gaskets and the air line. *Only the first picture,
  the opening and the last picture have the package's bare spool*, as the cover has;
- the robot fades for the gaskets and comes back as one solid thing (`rig.solidFade`): its depth is laid down first, so no part shows through another and none goes before
  the rest; the body on it goes with it (`solidFade` names what does). Its see-through wall alone lets through what stands in it. It goes as clear as the spool's beat had made it, and comes back milky;
- where the outlet's gasket shows, the converter is drawn off by the bodies' module (`off`), 51 mm, with the body on it, so that the cloth and the strip follow from the spool;
- the view back from the readout to all of the robot takes 2.1 s, 2.4 s on a phone: the lid's and the frame's many edges cross the whole picture there, and at twice that speed they flickered;
- a slice of the lid's own edge stays in its place while the robot goes from round it; it opens there and shuts, and the robot comes back round it before its lid
  lifts. While nothing but the slice is there the robot gets its frame back;
- the view changes sides between the analysis and the converters while the stage is empty (the frame has left, the pail is not in yet): that is the only place where it has
  to be, for one to four frames at 24 a second, by the window's shape;
- where something larger than the picture runs out through its top or its foot, or crosses them on its way, the engine's own `edge` lets it go into the white there
  (`edgesOff`, and the air line's, the gasket's and the waterjet's own);
- the fabrics' beats stand on a bench of their own (`BENCH`): the robot goes over to it, and the bamboo body back from it, together with the view and by the
  same way, in one thousandth of a second, which leaves the picture as it was;
- the plate that was cut turns up onto its edge and stands; once the pail has come to stand before it, it is the model's own (`plateAt`, `PLATE_WAY.swap`); what is left of the frame closes in round the pail.
- *Schematic:* in what order the reinforcement went together. It is not recorded, and no word or number on the stage says one.

**What the tour does not show, on purpose:** the first vessel's bulge (its size is not recorded; it is shown bare, with the lid and the outlet it has now), a
pressure test at 5 psi (there was none), how the brackets became blue (they leave the waterjet raw and are blue where they are fitted), the heights as marks (the
words have them), and the page's requirements as a beat of their own (the last beat says the 5 psi and the 1.5 psi).

**The robot opens** (`EXPLODE`). Every part leaves the way it comes off, last on first, and goes back the other way round.
- *From the model:* every shape, place and screw hole; the directions are the parts' own (the converter's screws square to its
  flange, which leans 1.6 degrees with the pail's wall).
- *From the page:* the ring that takes the lid's screws stands behind the pail's flange, so it comes down off it; it cannot lift with the lid.
- *Schematic:* the order and the distances. No order of assembly is recorded. The frame leaves in two groups because the side plates can only
  move outward once the brackets' arms are off them.

**The plate and the brackets** (`project-model-tour-vine-sheets-20261223.js`, `WATERJET`; 13.85 s). One look at the machine whole, 1.5 s, for both
sheets, its head coming down; the plate's windows and outline cut from the aluminium, and the plate comes up; the same head goes to the steel in
front of it, while the plate and what is left of its sheet are drawn off out of the picture, up over the tank's rim first, and cuts round the three brackets one after another; all three come up and part; the machine leaves, and the four raw parts stand
alone. Each sheet is clamped to the slats at two opposite edges from the start. What the view is not on is away (`plate`, `rest`, `steel`).
- *From the model:* the far side plate's outline, holes and windows (`project-model-tour-vine-plate-20261223.js`), and the outlines and nine holes of
  each of the three brackets round the pail (`project-model-tour-vine-brackets-20261223.js`), from the package's own parts.
- *From the page:* most of the reinforcement was waterjet-cut, in aluminium and A36 steel.
- *From the owner:* the three brackets were cut on the waterjet too.
- *Schematic:* the size and place of both sheets, the clamps, how the brackets are nested, the order of the cuts and that one follows the other in one sitting,
  the speed, and that the parts come up by themselves. The machine is of the kind that was used, with no make or name on it.

**The lid gasket and the air line**: what they show and leave out is in `VINE-GASKET-AIR-20261223.md`; **the strip, the spool and the three bodies on the
outlet** in `VINE-SPOOL-20261223.md`.

**The fabric bodies** (`CHAMBER_BEAT`, `BAMBOO_BEAT`). The bodies and the sealer, and what each of them shows and leaves out, are their own
modules' (`VINE-BODIES-20261223.md`, `VINE-BAMBOO-20261223.md`). Here is only their staging: one bench, its sealer's jaws along x at the origin,
the work in front of it. A body goes through the named places of a list (`CHAMBER_WAY`, `BAMBOO_WAY`), a channel running along it.
- **Half, then the other half** (the owner, 2026-12-24). Both bodies are longer than the sealer's 400 mm bar, and the sealer is open at the end away from
  its hinge. So a long line goes in with one half in the jaws and the rest out past the open end; the bar lifts, the body comes out, goes round end
  for end, and the other half goes in; the two prints meet in the middle (each runs 6 mm past it). The cloth between the bamboo rods goes down
  the same way, with the same tool: loose over the rods in the half that has not been in the jaws, on the tube in the half that has.
- **Each kind of seam once** (the owner, 2026-12-24). Three-chamber body: one long line in its two halves, then the closed end once. Bamboo body: one
  strip edge in its two halves. In between the body slides out at the open end, off to the right (`away`), and comes back (`back`) with its other line or edge
  done: for one thousandth of a second it is not drawn at all, and there its progress goes on (`CHAMBER_ASIDE`, `BAMBOO_ASIDE`). The body's modules still have every
  press (six and four) if a longer version is wanted; commit `deccd5e8` stages all ten, in 14 and 12 s.
- **A seam appears only where the bar has just pressed.** The arm has no channel: how far down it is comes from the body's own progress
  (`pressOf`), and the body's shape and marks change only inside a press, or while the body is out of the picture.
- **No body fills on the bench.** Both leave sealed, flat and limp; they fill only on the robot, in the Design chapter.
- *Views:* the three-chamber body whole, then close on its open mouth with its two loose sheets (held for about 1.7 s before the sealer
  comes), then the sealer with the whole of its work. What leaves goes off to the left while the next comes in from the right close behind it
  (`GONE`, `OFF`, `BY`): both are there for the first 1.35 s of a beat, and at no other time are two on stage. A part is only hidden once it is right out
  of the widest picture, so nothing pops.
- *From the owner:* one bar heat sealer for every seam, the two long inner ones and the cloth between the bamboo rods included; its open end, and half
  first and then the other half; the white lines are marker lines, drawn before the sealing; the bamboo is held by long narrow strips sealed to the tube along
  the rods' ends.
- *Schematic:* the order of everything, which half and which inner sheet goes first, and how the body is turned (no word or number on the stage states
  an order); one print across the end on the bench (the photographs show several; the body on the robot has two); how the straight bar gets the
  cloth down between the rods (only the result is drawn); the three-chamber body's 570 mm, read off a photograph against the known widths in it; the bamboo body's 555 mm,
  its twenty-two rods at their recorded spacing; the sealer (generic, no make); the rods' 185 mm and the tube's 514 mm, read from a photograph and worked out;
  the strips' width and the line along which they are pressed; every ripple and fold; and that the work moves with nobody seen. Not shown: any
  body's long seam, a count of seams, glow, smoke, hands.

**The three-chamber body on the robot** (`project-model-tour-vine-mounted-20261223.js`, drawn by the spool's module).
- *From the CAD:* the three-chamber converter: collar 6.25 by 3.5 in outside, 0.39 in corners, 0.25 in wall, 1.5 in long; the flange and its
  screws are the round converter's. The funnel between them is drawn straight.
- *From a photograph:* the body goes over the collar, and a pale wound band holds it there; the cloth gathers where it swells off the collar.
- *From the page:* 80 mm, the unloaded reference height: its outline, all three lobes and the two inner sheets, is the body's own surface there.
- *Schematic:* the growth: its speed, the folds at the tip and the length are drawn, not recorded.

**Clearance.** `node tools/model-tour/clearance-motion.cjs --vine [--beat <id>]`: every pair of shown parts, 30 poses a second and at every
key, against the whole robot's own contacts at frame 0 and the few working ones (`VINE_WORK`), with one or more positive controls a beat. How
deep the work goes into the sealer, which is a working contact, is measured by `tools/room-tests/model-tour-vine-bamboo.test.mjs`.
`--phone` runs it with the upright screen's ways. In Chrome: `tools/hero-tests/model-tour-vine-tour.test.cjs` (every hold at four sizes: words and labels in the
stage, nothing that stands cut off; moments come to from other beats look the same; and a page that has only been played, nothing sought, shows what a page that has been
everywhere shows).
The ways differ by the window (`LAYOUT`: `UPRIGHT`, `STACKED`, `VERY_WIDE`): `tools/room-tests/model-tour-vine-layouts.test.mjs` runs the tour's and the
bamboo body's tests again in four more windows, 390x844, 1000x1100, 844x390 and 2560x1080 (`vine-window.mjs` answers the media queries).

# The carbon seat's tour (files dated 20261223; built 2026-12-24)

`project-model-tour-carbonSeat-20261223.js` (beats, views, light) and `project-model-tour-carbonSeat-rig-20261223.js` (where every part is) on the
shared engine, with the shared drawing tools for one beat; the local patches and the layup's clock are `project-model-tour-carbon-patches-20261224.js`.
Eleven beats in two chapters, Design (3) and Fabrication (8), 104.4 s. The model and the parts of the making are the packages of `tools/carbon-seat-20261223/README.md`; that file says what was measured, what was read from
photographs and what is schematic on the parts themselves. The owner asked for the tour and said how the shell was made (a mold of 3D-printed
blocks joined together, the gaps filled with putty; resin brushed on by hand; reinforcement patches of leftover cloth laid at the buttocks, about one
every other ply; then a vacuum bag). Everything else here is agent judgement.

It is the Mk.8 carbon shell only; nothing of the Mk.7 aluminum seat is in it.

| Beat | What it shows | Schematic in it |
|---|---|---|
| Result | the shell opened into its 20 main plies, and closed | **the even spacing of the opened plies** (25 mm); the patches move with them and are hidden by them from every side |
| Goal | lines over the driver's side: the middle, then the hips and the shoulders | where the three lines lie (on the model's own surface) |
| Tradeoff | the shell opened wide into three (ply 1, plies 2 and 3, plies 4 to 20), the first two patches between them | the way it opens; **the ten reinforcement patches**, here and in the layup: that offcuts were laid under the driver, about one every other ply, is the owner's; their number, outlines, sizes, places, frayed sides and thickness (0.25 mm each) are not recorded |
| Mold | the finished shell leaves; 18 blocks go together; the mold turns over; its seams are filled | the blocks' order and ways, the cradle, the stand |
| Cloth | side pieces, then one sheet, are laid over the mold's back: each comes down as a soft arch, touches the crown first and turns down the sides once (2026-12-25; before, each fell flat and sprang) | one weave direction; how the cloth is laid (worked out by `tools/carbon-seat-20261223/lay.py`; no hands are drawn). Where it comes to rest is as before |
| Resin | the brush works five short rows and the wet goes on by itself over the rest | the brush (a plain flat one), its rows |
| Layup | plies 2 and 3 come down one after another, dry, and turn dark as the resin runs down them; one patch lies down on ply 3; ply 4 covers it; then plies 5 to 20, the same movement shorter and lower each time (2026-12-25; before, all ten patches came from several sides between the plies and the first was brushed) | the patch (above) and after which ply it lies; that one stands for the ten; the plies coming down as shaped sheets, not cut and laid by hand; plies 5 to 20 are wet from the start, because dry ones would flicker at that pace; no brush is drawn here, the step before shows it |
| Bag | a lower film on the board, the upper film laid over once and drawn on; the gloss goes to satin inside it; the film is lifted off | the board; the two films' outline and folds (a stored simulation, taken from 0.3 s into its fall, `BAG_FROM`: before that the film is one smooth dome and reads as blown plastic); no pump, hose, gauge or breather is drawn, because none is recorded; that the change of gloss stands for the cure |
| Demold | turned on to its back; the mold comes out towards the driver's side | that it was turned, and which way the mold came out |
| Trim | a light line runs round the outline and the hip openings; what is outside it leaves | the line; no cutting tool is shown, because none is recorded; the order of the offcuts |
| Status | the shell stands up again and turns to the cover's view; "Ready to implement on Mk.8" is the owner's wording | |

**What holds the work** is the tour's own and stated nowhere on the page: a wooden cradle under the upright mold, a dark tube stand under it while cloth
and plies go on (a photograph shows cloth on the mold on a dark stand with splayed tube legs; its size and ties here are made up), and a pale
board under the bag and under the shell on its back. The board fades out round the work once the bag is gone.

**Never said and never shown:** sanding, a pump, a pressure, a cure time or temperature, a ply angle, a load, a mass, a fit.

**One clock per step** (`CHANNELS` in the rig). A pose is worked out from the channels alone, and its key lists every one of them, so a picture is
the same from either side. `lay` is the layup's own clock in seconds (`layupAt`): plies and patch at one moment; one of them moves at a time. The plies wear two slots in turn, so that a dry one can come down on a wet one (`frontAt`). Cloth and film are taken from the package's stored poses: their clocks run from 0 to 1 while they come in, then 1 plus the
seconds of the stored fall. `write` puts wet front, cure, folds, filled seams, trim line and stored shapes into the parts just before a picture is drawn, and
only when the pose has changed. Both films always take the same moment; while the upper one sinks, the work rides up and down with the lower
one, whose rim lies on the board (`RIM`, measured on the stored poses).

**The making loads after the tour has started** (`ASSETS`, about 2.2 MB with its stored poses) and is read by
`project-model-tour-package-20261223.js`, which is itself fetched only then. Until it is on the stage the finished shell stands alone where the page has it,
through any beat of the Fabrication chapter, and the words go on: no cradle, stand or board, nothing cleared (`alone` in the rig's pose; only the package's own
stand-ins keep the full pose, from which the renderer learns what it is waiting for). A step chosen before the package is there waits for it, up to 7 s and once,
with the page's loading note; if it comes later than that, it goes on the stage as the next beat begins; if it never comes, or its request hangs, the shell stays
to the end. (Until 2026-12-24 a package that became ready inside the chapter never went on the stage: every beat of it already shows its parts, and the
renderer brings parts in only where they are not yet in the picture. The chapter then ran to its end round an empty stand.) The shell's own see-through copies and the rests' finishes are linked in the browser's idle time in the
first beats (`precompile`, `deferParts`): without that the shell's fade at the start of `mold` held one picture up for a third of a second.

**The stage's top edge.** In `plies`, `resin` and `layup` plies and brush go on above the stage; there its last 44 px (30 on a phone) fade to the page's white (the
overlay of kind `edge`), so nothing ends in a straight line under the page's title. A ply is whole 0.1 s at most after it sets out: longer in between, it looks like a stiff shell of glass.

**On narrow stages** the caption has room for three rows. `layup` puts the page's one sentence about the patches over its title and its line: cut from offcuts, where the
driver sits, about one every other ply; `plies` takes a shorter sentence of the page.

**The arrival's drawing** (`assets/detail-drawing-20261224-carbon-seat/`) shows the shell as the one body it is: the package keeps it in two halves only so that they can part
when the mold comes out, and the drawing has no line where they meet.

**Light.** Long, narrow strips, so the dark weave shows its bends without a white patch. While the plies stand wide apart the key light is low: at full
strength every ply throws a hard edge over the patch under it, which reads as one piece more. The camera is slow or still while dry cloth is large in the picture: fast moves over fine twill shimmer. A part that has not
begun is away, never shown at no strength: a layer at opacity 0 still cast its shadow into the finished shell (pinned in the room test).

**Small additions to the shared files, all asked for by data, so that no other tour changes:**

- `project-model-tour-assets-20261221.js`: a file's own `reader` (a package that is not a GLB).
- `project-model-tour-render-20261221.js`: a part cleared from one beat no longer comes back for a picture in the next if its pose has it away; a fading part whose
  soft edges are shares of a pixel's samples fades by its alpha; `assets.between`: a set of files that comes in the middle of a chapter which shows it all along goes on
  the stage as the next beat begins; a beat's `clear` with `once`: the parts leave only once that file is on the stage.
- `studio-finishes-20261223.js`, `studio-inspector.js`: the finishes of carbon, layers, wood and film are fetched only by a model that asks for one.
- `case-study.js`, `project-motion-arrival.js`, `project-case-3d.js`: `module`, `TOUR_COVERS`, `TOUR_DRAWINGS`, `STORY_MODELS`, as the Javelin's tour has them.

**Checks**

```
node --test tools/room-tests/model-tour-carbonSeat.test.mjs
node --test tools/hero-tests/model-tour-carbonSeat.test.cjs     (needs PLAYWRIGHT_MODULE and Chrome; about 6 minutes)
node tools/model-tour/carbon-tour/clearance.mjs                 (every tenth of a second: nothing runs into anything; about 40 minutes, most of it where the plies part; --beats layup,bag: only those; --control: things put wrong must be heard of)
node tools/model-tour/carbon-tour/patches-clearance.mjs         (the layup's clock and the wide opening by themselves; --control as above)
node tools/model-tour/carbon-tour/shoot.cjs <out dir> 1486x750,390x844x2 bag:3,trim:5.5
node tools/model-tour/carbon-tour/play.cjs 390x844x3 <out.json> (frame times and bytes of one whole run)
python tools/model-tour/carbon-tour/shimmer.py <frames dir> resin:48:53.6 (of a film shot with FILM=1 PNG=1: what no movement explains, in grey levels)
```

# The Javelin's tour (files dated 20261223; built 2026-12-24)

`project-model-tour-javelin-20261223.js` on the shared engine, with the shared drawing tools for three beats (the propellers' comparison is `project-model-tour-javelin-props-20261225.js`, the first
prototype and its test `project-model-tour-javelin-prototype-20270116.js`). Fifteen beats in two chapters, Design (10) and Fabrication (5). The model is the package of `tools/javelin-20261223/README.md`; that file says what is
CAD, what was read from photographs and what is schematic on the aircraft itself. The owner asked for the tour; its staging is agent judgement.

**Nothing has flown, and nothing here shows it flying.** The aircraft turns in place, about its own middle, on the empty page; there is
no ground, sky, speed line or moving background. Moving air is drawn in one place only, the ground test of the first prototype (below). "Intended" stands beside the turn from upright to level for as long as it is on
the page. On the stand only the bare motors turn, because no record says that propellers were fitted then; no thrust, current or speed is stated.

| Beat | What it shows | Schematic in it |
|---|---|---|
| Result | the aircraft opened along the ways its parts really come apart, and closed again | |
| Goal | the closed aircraft from the side | |
| Concept | nose up, then over to level; two pale copies of earlier places; the arc the nose goes along, "Intended" | the time it takes, the pause upright |
| Control | three pairs of rotors turn faster in turn, and the body tips the way their pull turns it | the arrows' lengths (more or less pull, no value), the angles (7 to 9 degrees), how slowly the rotors turn |
| Prototype (three captions, one scene) | the aircraft turns grey-white and loses its motors and rear stabilizers; on a stick, out of a car's sunroof, it swings more and more in the wind; the air stops, car and stick leave, the four stabilizers slide on one after another, and the present aircraft comes back | see "The first prototype" |
| Shape | four parts named; a slice of a wing taken out | the slice: the wing's own outline at 61 to 67 mm out, with its two tube passages and the slot; no such piece was made |
| Inside | cover off, packs in, the front bay's boards and the probe named; then the rear, its skins see-through: a speed controller in each wing root, the transmitter and its antenna in the tail; closed again | packs and boards, how the controllers lie in the roots, the leads' ways, the place of the small identification board beside the transmitter (drawn, not named on the stage); see the model's README |
| Propellers | the aircraft's own propeller leaves; five candidates of the owner's screening (three on a phone) side by side, each with two short measures: pitch speed against the 300 km/h goal, tip Mach against the 0.80 limit. The ones that miss a line go pale, one after another | the blade's shape: the tour's own propeller, scaled to each diameter and twisted to each pitch (`propellerMesh`); that they stand in a row; how slowly they turn |
| Airframe | the bare nose section: print lines in a raking light, then ribs and bosses | the light |
| Tubes | the jig with a tube fed through it; two tubes into one wing quarter, which goes see-through | the jig's size, how far the tube is fed, the cut length; no cut is shown |
| Assembly | quarters, nose and tail, cover, motors | the order: none is recorded |
| Test | on the white stand, the strap laid over and tied; the motors turn | the free end's way as it is laid over; how slowly the motors turn |
| Status | the strap off, the propellers on, back to the cover's pose | |

Two soft shadows, under the stand and under the jig, let them rest on the white page; no table is drawn. The jig stands 45 mm further aft
than in the package, clear of the wing quarter that follows it.

**The tips are worked out, not looked up.** Every rotor pulls towards the nose. A faster upper pair turns the nose down, a faster
starboard pair turns it to port, and a faster diagonal pair rolls the body against the way that pair turns (its drag). The
room test does the sum again from where the motors sit. `TURNS`, which way each rotor goes round, is read from the photographed blades and
is said nowhere on the page. Each run is a whole number of turns, so every rotor stops as it stood.

**The comparison** (2026-12-25; before, a scatter of ten points) takes its rows from the ten of the owner's saved screening script (`SCREENED`): pitch speed (10% slip assumed) and helical tip
Mach at a forward speed of 300 km/h, for 8S. Diameters and pitches are true to one scale. Shown (`shownOn`): 5 x 5 (too slow), 5.25 x 6.25 (clears both), 5.5 x 6.5, 6 x 6 and 6.5 x 6.5 (tip too fast); on a stage
under 600 px the first two and the last. Of 5.25 x 6.25 it is the row within its RPM limit. 5.2 x 6.0 clears both lines as well, but the script's estimated motor speed is above its RPM limit;
that third check is not drawn, so that row is left out and said here. The aircraft has two 4S packs in parallel, so these numbers do not describe it; "Calculated · 8S, 10% slip assumed" stands
there for as long as the comparison does, on phones too. The aircraft's own propeller has left the page before the row comes in: none of the row is said to be the one bought, fitted or flown. The marks are drawn by the module's
own overlay kind `compare`, which wraps the shared toolkit; no shared file knows of it. Values on the stage are rounded to whole km/h and hundredths of a Mach number.

**The first prototype** (2027-01-16 files). From the owner: the first version had no four stabilizers at the rear; a prototype printed in grey-white PLA was put on a stick through its center
of mass and held out of a car's sunroof on the highway, and was very unstable; the four stabilizers were added after that. The center of gravity is at the center of thrust, level with the propellers (from the owner), so the stick stands there, 20 mm behind the middle of the body. Nothing more is known, and nothing more is said: not that the
aircraft was stable afterwards, nor that the stabilizers were tested. Schematic: that the first shape was otherwise the present one (its wings are the package's own meshes, `body: { of }`; its
body and stabilizers are built to the package's own radii and sections, without vents and screws); the plain fronts where the motors sit; the stick's size; the car, no real one (realism-20261228: a plain painted roof with its two channels, windscreen, side glass, roof rails and the glass panel slid back, no maker's shape or name; its lacquer and glass mirror a drawn sky, `lacquer`); the roof's height; the air's streaks; and every angle, time and
growth of the swing (`swingAt`), which is a picture of "very unstable" and not data. The swing is a plain function of the tour's time, so seeking is exact. The prototype lies over the aircraft by a
hair and gives way to it, so nothing jumps. The assembly and tube steps lost 1.7 s at their ends in exchange.

**Words.** Every caption, part name and line name is the page's own, with its field beside it in the module. Under a phone's stage there is room for
three short lines, so five beats show a shorter piece of the same sentence there. Words that stand on the stage only:
"Intended", "Propeller selection", "Calculated · 8S, 10% slip assumed", "Diameter × pitch", the sizes, "Pitch speed", "km/h", "Goal 300 km/h", "Tip Mach", "at 300 km/h", "Limit 0.80", "Too slow", "Tip too fast", "Fits both".

**Small additions to the shared files, all asked for by the tour's own data, so that no other tour changes:**

- `clear: [{ ..., paper: true }]`: a part that leaves goes to the page's white as a solid, its front hiding its inside, instead of see-through.
- part labels: `inTurn: true` on the group (one after the other); `stand: [right, up]`, `phoneStand` on a name (where it stands from its point, in
  the model's units on the picture; without room there it is placed as before).
- `hold` on a group of part labels (as the AURA tour has it): a beat may show one group after another, never two at once, each placed for a moment of its own.
- `rig.placed`: the model's nodes stand where their own transforms put them (one mesh used many times), so a view is fitted to that.
- the toolkit's chart: a point's third value is its size against the others; `hollow.label` says what hollow means (no beat of this tour uses it since 2026-12-25).
- `case-study.js`: `module` (a tour module's own date), `TOUR_COVERS` (a tour with its own cover); `project-motion-arrival.js`: `TOUR_DRAWINGS`;
  `project-case-3d.js`: `STORY_MODELS` (`?story=classic` keeps the model its steps were written for).

**Loading.** The rig asks for its parts' shaders, and those of their fading copies, between the first frames (`precompile`, `deferParts`,
as steering's does); before that the first fade, the aircraft round the one wing, held the picture for 0.7 s on a cold cache. The four
parts the tour builds itself (the slice, the closing strap, two shadows) are made then too; none of them is on the cover's picture. The
stand, the strap and the jig are needed by later beats only, but they are about 63 KB of the 1.2 MB model package, so they come with it
rather than in a file of their own: nothing is asked for after the start.

**Checks**

```
node --test tools/room-tests/model-tour-javelin.test.mjs
node --test tools/hero-tests/model-tour-javelin.test.cjs        (needs PLAYWRIGHT_MODULE and Chrome; about 5 minutes)
node tools/model-tour/javelin-tour/clearance.mjs --fps 30       (every picture of the tour: no part cuts into another; --phone for a phone's timing)
node tools/model-tour/javelin-tour/shoot.cjs <out dir> 1486x750 thrust:3.0,bench:5.5
```
