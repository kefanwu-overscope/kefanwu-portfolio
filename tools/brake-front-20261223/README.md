# The front brake (2026-12-23)

The published live model was one bare disc in one grey, 5.08 mm thick. This folder makes the brake it belongs to: the disc, 4.75 mm
thick, on a hub with six seats to match it, with six pins and their snap rings, between two pads in a plain caliper. Two kits come with it for a guided tour:
the five versions of the disc with the plate it is cut from, and a surface grinder. How it is done, below, is the agents' judgement.

| File | What it does |
|---|---|
| `outlines.mjs` | the disc's five versions as sizes, and the rings they make |
| `solids.mjs` | meshes from outlines: prisms, stacks, turned parts, tubes, boxes, softened edges |
| `parts.mjs` | the one source of the brake: shapes, places, finishes, movement, camera, provenance; no file access |
| `grinder.mjs`, `kits.mjs`, `glb.mjs` | the grinder, and the two kits as files for the tour's loader |
| `package.mjs` | the brake as a `studio-motion-v1` package |
| `build.mjs` | writes everything and keeps the two modules' file names in step; `--check` writes nothing and compares; `--out <folder>` writes a trial copy elsewhere |
| `check.mjs` | checks the files on their own decoded bytes (`check()` for tests; run by hand it prints its report) |
| `sample-tour.js`, `shoot.cjs` | pictures of the package and the kits in the page's real tour engine; not part of the site |
| `../../project-model-tour-brake-rotor-20261223.js` | shows the versions and the plate in a tour |
| `../../project-model-tour-surface-grinder-20261223.js` | shows the grinder and the disc on its table in a tour |

```
node tools/brake-front-20261223/build.mjs
node tools/brake-front-20261223/check.mjs
node --test tools/room-tests/brake-front-look.test.mjs
PLAYWRIGHT_MODULE=<playwright> node tools/brake-front-20261223/shoot.cjs <folder> 1440x900 change:3:1.5,plate:3.5,grind:4 "mm=290"
```

Everything is rebuilt from numbers in this folder. No CAD file and no photograph is in the repository, and no mesh was taken from one.

## V3 (2026-12-27)

The disc is **V3** now, in the package, on the plate, on the grinder's table and as the kit's sixth version; where the text below says "the design review's rotor" or "five
versions" it describes the first build (`brake-front-20261223`), whose files stay published. This build's are in `assets/studio-motion/brake-front-20270107/` (221 KB) and
`assets/model-tour/brake-front-20270107/` (361 and 67 KB).

- Its outline is written once, in numbers, in `../../project-model-tour-brake-outline-20270107.js` (`ROTOR`, `rotorRings()`): the package, the plate and the cut in the tour use it.
  Against the design's own edges: 0.044 mm at most; metal area 0.15 % over (the holes are drawn with straight sides).
- 190.5 mm, 4.75 mm thick, six open seats, 24 holes of 12.2 mm, 24 of 10.16 and 12 of 7.2.
- **Which way round.** Each tooth is wider on one side, and the wide side leads when the wheel turns forward. The wheel turns clockwise seen from outboard in every animation
  (about +x by a negative angle), so the disc stands turned over against its drawing: with the drawing's X, Y in millimetres from the axle, the model's file has **z = X, y = +Y**
  (x is the axle, outboard positive), so seen from outboard, up is X and right is +Y. `rotorRings()` gives (u, v) = (X, -Y).
- `drawing.mjs` writes its line drawing (`assets/brake-iterations-20270107/v3.svg`), `picture.cjs` the homepage's picture of the disc (`assets/home-20270107/`).

## The package

`assets/studio-motion/brake-front-20261223/`: its buffers are 221 KB, its manifest 42 KB before the server packs it.
29 parts, 69,136 triangles, 13 finishes.

| Group (moves as one) | Parts | Opened, mm along the axle (outboard +) |
|---|---|---|
| `rotor` | `rotor_face_outboard`, `rotor_face_inboard`, `rotor_cut_edge`, `rotor_hole_walls` | 0 |
| `hub` | `hub_body`, `hub_ends` | -42 |
| `pins` | `brake_pin_1` to `_6` | +52 |
| `clips` | `pin_clip_1` to `_6` | -56 |
| `pad_outboard`, `pad_inboard` | `pad_*_backing`, `pad_*_lining` | +27, -27 |
| `piston_outboard`, `piston_inboard` | `piston_*` | +45, -45 |
| `caliper_outboard`, `caliper_inboard` | `caliper_*`; the inboard half carries `bleed_screw` | +60, -60 |
| `caliper_screws`, `pad_pins` | the same | -95, -95 |

- The disc keeps the published model's axis, middle, scale (`UNITS_PER_MM`, 190.5 mm across is 2.8 units) and camera. x is the axle,
  outboard positive; z is up. A seat is at the top.
- The movement opens the brake along its axle and closes it: shut on the first frame and on the last. `OPEN` and `share` in
  `parts.mjs` are the table and the timing. A tour that carries the parts itself can use the same table; the clips always go
  ahead of the hub.
- A clip is a snap ring. In life it springs open over the pin's end; here it is rigid, so for its first 2 mm it passes through the
  pin's last rib. It is not visible at the size of the stage. Do not hold the picture there in a close-up.
- The pads stand 0.875 mm off the faces. To brake, `pad_*` and `piston_*` go 0.875 mm towards the disc.
- The hub, the pins, the clips and the disc turn together about the axle.

## Where each shape comes from

| Part | From CAD | Schematic |
|---|---|---|
| Disc | the design review's rotor: outline, 72 holes of 10.16 mm in three rows, 24 waves 3 mm deep, six open seats, pocket fillet 2.38 mm | its edges, left sharp |
| Its thickness | 0.187 in, 4.75 mm: the owner's word, and the design review's own part | |
| Pins | the supplier's model: body, head, groove, bore, length | |
| Snap rings | wire section and groove | how each happened to be turned; the ears' exact shape |
| Hub | the previous car's hub: six arms, their width and thickness, seat radius; the arms' half rounds face the disc's | the barrel; no wheel flange, bearings or bolts |
| Caliper | the previous car's: piston centre 79.375 mm from the axle, piston bore, bolts, pad pins, lugs, disc slot, overall depth, the places of the hose's port and the bleed screw, the flat ends of the pads' window with the slot for the disc in them and the 3 mm roll at its mouth | its outside, redrawn plain in two halves; the shape of the port and the bleed screw, from photographs; the window's four corners at the axle's end, rounded by 5 mm (sharp in the CAD) |
| Pads | outline and thickness | the split between plate and lining; the lining's long sides follow the disc |
| Where the caliper sits round the disc | the Mk.8 upright: its two holes for the caliper are 60.46 mm apart, 67.3 mm from the axle, their middle 5.3 degrees below level | which side of the wheel it is on; as drawn it is right for one front corner and mirrored for the other |
| Plate | | its size round the disc and the 1.1 mm cut |

Clearances that are ours: the hub's arms end 0.25 mm short of the disc's teeth (in the CAD they end on one radius); a pin has
0.026 mm of air in its half rounds.

**Six seats or four.** The disc has six seats, so the brake is drawn on the previous car's hub, which has six arms. The only hub CAD
found for the Mk.8 has four. Until the owner says which hub the disc ran on, no caption may give the number of pins as a fact.

**The disc's outline against its CAD.** The five outlines are written as sizes. Measured against sections of the CAD models, the
furthest point of any of the five is 0.07 mm off. The published model is a later file of the same rotor: 5.08 mm thick, with 5.08 mm
fillets at the bottom of the six pockets where the design review's part has 2.38. The model here is the design review's. Which file the
disc on the car was cut from is not recorded, so nothing may say that this is that disc.

**Finishes.** By eye, on the site's own lights, beside photographs of the previous car's brake, which are private and not in this
repository. No photograph of this disc was available, so its surface is a reading of "cast iron, waterjet-cut, then ground".

- *Ground faces*: a satin mid grey with no visible direction. It is held down on purpose: brighter or smoother, half of a face turns as
  white as the page under a tour's softbox.
- *Cut edge and hole walls*: matte, with a fine sandy grain. In the photographs they are as light as the ground face
  or lighter, so the gloss tells the two apart, not a darker tone.
- *All of the iron* is a neutral grey: the photographs were taken in warm light, and the least warmth turns beige on the white page. The two room
  tests keep its colours within two levels of neutral; the tour's Chrome test measures it on the screen.
- *Brake pins*: dark steel, a step lighter and glossier than the hub, so that a pin can be told from it on a phone. The previous car's pins are as dark as its hub; what finish the pins
  on this car had is not recorded.
- *Caliper*: a satin black (the owner, 2026-12-24: the Wilwood GP200 on the car is black; until then it was drawn silver grey). Hardly metallic, so that it stays
  neutral and its edges, pockets and bores keep a line of light. Its screws, the bleed screw, the pad pins and the pistons keep their own metal. Only the manifest is new
  (`manifest.f4fcba1e945e5850.json`); the buffers are the published ones, and the first manifest stays because it was published.
- *Pads*: no photograph of the lining was found either: its dark grey is a guess.

The faces are flat; only their shading leans, 0 at the axle to 10 degrees at the rim, since a flat face under parallel light takes one
tone all over and reads as a drawing: with it the light runs across the disc and moves as it turns. The hub's arms lean by 9 for the
same reason.

**Not said anywhere:** heat treatment, coating, fitting to the car, tests, weights, dimensions.
**Left out:** the upright and its two ears that hold the caliper, the hose and its fitting (its port is open), the wheel flange, and
every name, mark and number on bought parts.

## The five versions

`assets/model-tour/brake-front-20261223/rotor-versions.*.glb.gz`, 320 KB: the Mk.7 rotor, 190 diamond openings, 540 small holes, the
60-hole fallback, the design review's rotor; the raw plate, the plate with the disc cut out, and the cut-out pieces.

```js
import { rotorVersions } from './project-model-tour-brake-rotor-20261223.js';
const versions = rotorVersions({ shown: ({ channels }) => ({ at: channels.version, opacity: channels.versions, turn: 0 }) });
// the tour: assets: versions.assets; in the rig's transform: if (versions.has(part.name)) return versions.place(part.name, pose);
```

- `at` is the one number: 0 to 4, its whole part the version, its fraction how far the line has gone round (from -1 to 0 the last goes back to
  the first). At a whole number one disc is drawn and nothing else. No state is kept, so a seek lands on the same picture from either side.
- Ahead of the line the old version stands, behind it the new. Both share every face they have in common, and where only one of them
  is solid its cut section shows as flat grey iron: there is no seam and no moment without a disc.
- The line starts at the top and runs clockwise as seen from outboard (`start`, degrees).
- Keep `opacity` at 1 while `at` changes: two half-seen discs show both patterns at once. Hide the package's `rotor_*` parts while
  the kit's disc is on. At 4 it is the package's own disc; it casts no shadow, so the exchange is best made without a caliper near.
- A tour's channel runs on from a beat's last key to the next beat's first key: give each beat an explicit last key.
- The meshes are as fine as the package's. Order: by the versions' dates, as in the storyboard.

`rotorPlate({ shown: (pose) => ({ raw, rest, slugs, disc }) })` in the same module shows the plate, the plate after the cut, the
cut-out pieces and the disc with its faces still dull, each with an opacity and a distance out of the plate. It has no tour assets of
its own: its `parts` go into the list beside the versions', which bring the file.

## The surface grinder

`assets/model-tour/brake-front-20261223/surface-grinder.*.glb.gz`, 67 KB, 47,676 triangles, 11 finishes. Entirely schematic: a plain
manual machine of no particular make. Its main sizes are those published for a machine of this class (table 152 x 457 mm, wheel 203 mm
across and 16 wide, travel 508 x 196); the rest is how such machines look, and
the one in the shop: a cream base and column, a deep blue tray with a tall left end and a low front, blue head, saddle and foot, a black folded
cover over the column's slot (two pieces, 9 and 20 folds, that close up and draw out with the head), three black handwheels, a button box and a lamp.
No lettering or plates. Which way the disc lay,
how many passes it took and how much came off are not recorded, so nothing on stage may say so.

```js
import { PASSES, surfaceGrinder } from './project-model-tour-surface-grinder-20261223.js';
const grinder = surfaceGrinder({ shown: ({ channels: c }) => ({ pass: c.pass, lift: c.lift, spin: c.spin, machine: c.grinder, guard: c.guard, tray: c.tray, disc: c.grinder, fade: [180, 420] }) });
```

- `pass`, 0 to 15, is the one number: the table's stroke, its step sideways, the handwheels and the ground part of the face all
  follow it. The face turns from dull to fine and bright exactly where the wheel has been.
- `lift` raises the head (0 touches the face). `spin` is the wheel's turn in degrees.
- `guard` and `tray` are parts of their own: open on the whole machine, then let the tray go for the close view, or it stands before the disc.
- `floor` is the soft shade on the floor round the machine's foot, a part of the rig's own (`own`, beside `parts`) and not of the file. `rest` is how
  much of the saddle's colour is left: let it go with the view, or a blue haze stays under the table.
- `shade`, 1 by default, is the table's shade in the disc's holes and on its rim. The package's disc has none: once the last pass is done, let
  it go to 0 before the exchange. (Before the last pass has ended it has no effect.)
- `fade` is where the machine goes white with its distance from the wheel, in millimetres; the wheel's guard never does.
- `aside`, [0, 0] by default, stands the table that far off its stroke, millimetres to the operator's right and away from them, so that a disc can be
  laid on it clear of the wheel's guard (its travel allows [-95, -150] before the first pass from the left). Let it come to 0 before a pass begins.
- Options for a time lapse: `passes`, how many strokes take the wheel across the disc (15 are one every 12.5 mm), and `side`, which side the first one
  begins from. `pass` then runs to that number.
- The disc lies outboard face up in the model's own middle by default. `disc(pose)` gives the place where the package's `rotor` has to
  be to lie there too, for the exchange after the last pass; its faces are then the same finish.
- Load it in a later set than the first beat needs.

## What was checked

`check.mjs`, on the decoded files: every part closed; the disc the same in the package and in the kit; opened, all of it inside the
published view; and no contact, triangle against triangle, with the brake as it stands, opening (60 steps over the first eighth, 48
over the whole), the caliper lifted 150 mm straight off the rim, the pads closing to 0.02 mm, the disc turned through 180 positions
between closed pads, and the grinder through all 15 passes and with its head up to 60 mm; the clips' first 2 mm off their pins are the
one exception (above). The page's own motion player, run on the packed movement, puts every part where `OPEN` and `share` say, and back
where it started on the last frame. The parts that meet: the caliper's two halves at their joint, each lining on its plate, and the
hub's ends, which overlap its barrel by 0.4 mm inside the joint.

In the page's tour engine at 1440 x 900: at 28 places between versions no more than 4 pixels showed white where both versions are solid,
at the edges of the finest openings, and none showed iron where both are open. Two of the places, reached again from the other side, came
out the same to the last pixel.

On the cover, in the page's inspector, the outboard face runs from 122 to 156 (middle 80 % of its pixels, 0 to 255; median 141) and its
cut edge lies near 183; turned 30 degrees either way the face's median is 126 and 144.

In the tour engine at 1440 x 900 and two device pixels a CSS pixel, the disc alone under the sample tour's lights, 14 degrees above the
axle (10 when seen straight on): the outboard face's median is 166 straight on; 171, 176, 215 and 214 from 10, 16, 28 and 40 degrees to
the side away from the caliper; and 195 from 20 degrees to the caliper's side. The band just inside its lower rim lies between 156 and
210 in these views and none of it passes 230, so the rim stands clear of the white page. With the key light at half and the fill at 0.65
nearly the same; with the softbox off the face's median stays between 132 and 149. With the softbox at 1.3 it reaches 222, and from 40
degrees 12 % of that band passes 230: keep the softbox at 1 or below.

The same band on the whole brake, on the half of the disc away from the caliper, middle 80 % of its pixels and median: 170 to 228 (220)
from 40 degrees to the side away from the caliper, 176 to 217 (197) from 28, 151 to 183 (167) straight on, 193 to 215 (208) from 20
degrees to the caliper's side. None of it passes 230.

Small bright or dark features cross a pixel in a single frame when the brake turns slowly (0.4 degrees a frame). Pixels that jump by more
than 30 and back: in the tour engine at 1440 x 900, the whole brake on a view 240 mm high, 2 to 12 a frame over 16 frames. In the page's
inspector at the same size, where the brake is drawn larger, 117 to 226 a frame over 28 frames: 92 to 179 on the caliper with its pads alone
(its bleed screw and its narrow bright edges as they pass), 10 to 39 on the disc alone. The published disc gives 10 to 36 there.

Where the kit's fifth disc and the package's own stand in the same place, 346 pixels of the 1440 x 900 stage differ by more than 16
levels, 25 at most: slivers of shadow inside the holes, which only the package's disc has.

## When this is merged

- `tools/readability-tests/verify.mjs` has a list of allowed assets: add `assets/studio-motion/brake-front-20261223/` and
  `assets/model-tour/brake-front-20261223/`.
- `vercel.json`: an immutable rule for each of the two folders.
- `assets/studio-motion/index.json` still names the published disc: nothing on the site changes until `projects.brakeSim` takes the
  new manifest and its SHA-256.
- The published disc warmed to a red glow. This package has no such state, on purpose: at the temperatures the project works with cast
  iron does not glow.
- The cover, the detail and card frames, the line drawing and the 3D studio's exhibit are pictures and meshes of the published disc,
  5.08 mm thick and alone. They are to be made again with the package, or the page shows two different brakes.

## 2027-01-18: the ground face and the cut edge (folder `brake-front-20270118`)

Finish only: the geometry, the motion and both kits are the same bytes as in `brake-front-20270107`. The faces are a darker neutral grey with a
surface grinder's fine crossing lines, the cut edge and the hole walls are matt with streaks through the plate, as the owner's photographs of the cast
iron disc show them (`studio-finish-ground-20270118.js`, finishes `ground` and `streaks`). The lines' pitch and direction and the streaks are drawn by
eye: schematic, not measured. The photographs are taken in warm light; the page's iron stays neutral grey.
