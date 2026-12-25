# The vine robot's lid gasket and its air line (2026-12-23)

Two beats for the vine tour's Design chapter, after the drivetrain: "Sealing" (9 s) and "Air line" (12.4 s). Three modules, all plain
arrays: no three.js, nothing to download. Two small things in the shared engine, both only where a beat asks for them (below).

| File | What it holds |
|---|---|
| `project-model-tour-vine-gasket-20261223.js` | the lid joint cut open: `gasketJoint({ name, frame, progress })`, `gasketBeat(joint, unit)`, `OPENS` |
| `project-model-tour-vine-air-20261223.js` | the regulator panel, the tubes, the two ports and the readout: `airLine({ name, frame, read, drop })`, `airBeat(line, unit)` |
| `project-model-tour-vine-fittings-20261223.js` | what both are built with: small solids, tubes, their one material `LOOK` |
| `tools/model-tour/vine-gasket-air/` | their sample tour (the two beats on the tour's own rig, between two moments of the robot at rest) and its camera |
| `tools/room-tests/model-tour-vine-gasket-air.test.mjs` | the tests |

## How to put them into the tour

`tools/model-tour/vine-gasket-air/sample-tour.js` is the whole of it, in about thirty lines:

```js
const JOINT = gasketJoint({ name: 'joint', frame: blockFrame(MM), progress: (pose) => pose.channels.seal || 0 });
const AIR = airLine({ name: 'air', frame: sheetFrame(MM), read: ({ channels }) => channels });
// rig.procedural: [...others, ...JOINT.parts, ...AIR.parts]      8 and 9 parts, 17 of the 253
// rig.transform: if (JOINT.has(part.name)) return pose.channels.block > 0 ? { ...JOINT.place(part.name, pose.channels.seal), opacity: pose.channels.block } : AWAY;
//                if (AIR.has(part.name)) return pose.channels.air > 0 ? AIR.place(part.name, pose) : AWAY;
// explode: { ...the tour's own, ...OPENS }
// beats: gasketBeat(JOINT, MM), airBeat(AIR, MM)
```

New channels, all 0 when their beat is not on (every other beat has to key them so: `REST` in the sample):

| Channel | Beat | What it is |
|---|---|---|
| `block` | gasket | how much of the cut block shows, 0 to 1 (it fades between 5.5 and 5.95 s, shut, once the robot is whole again round it) |
| `seal` | gasket | the joint's one number, 0 to 4 (below) |
| `air` | air | the panel and its tubes are there |
| `end` | air | how much of the readout, its board and the two ports is there, 0 to 1, with the robot |
| `hose` | air | how much of the tube from the panel to the pail is there, 0 to 1: it comes as the camera sets off along it |
| `flow` | air | how far the mark has gone along the air's way, 0 to 1 |
| `stage` | air | the first regulator's pressure at its own small gauge, 0 to 1 of what it is set to |
| `feed` | air | the same at the first dial, which hangs on a branch further on and moves later |
| `set` | air | what the second regulator's handle is set to, psi: it is turned a little before the pressure follows |
| `psi` | air | the outlet's pressure, psi: 0, 0.5, 1, 1.5 |
| `pail` | air | the pail's, which follows the outlet's and is what the readout shows |

- Both beats use the robot itself (`robot: 1`). The gasket's opens only the lid, as one piece with its screws and its motor, and the joint of the outlet and the converter, with two explode
  groups of its own (`OPENS`: `lid`, `spout`), and closes them before its end: the opening of the whole robot is another beat's. (In the tour, where a body is on the outlet, the bodies' module
  draws the converter off with it, as far; `spout` then moves the gasket alone.)
- The air beat stays by the readout until its third setting has been read (8.7 s), and then goes back to the whole robot in 2.1 s, on a narrow stage in 2.4 s: faster, the edges of
  the lid and the frame flickered. There the tube's label waits for the end, where the last of the tube is in the picture, and stands in the white beside the lid (`least`, a label's own least distance, px).
- In the air beat the robot, its readout and port (engine `clear`, `end`) and the tube to the pail (`hose`) come between 2.3 and 2.6 s, while the regulator fills the picture and the robot is out
  of it: it is solid, and nothing of the tube ends in the white, when the camera sets off along it.
- The robot is away (engine `clear`) while the block is looked at and comes back round it at 4.65 to 5.25 s, as the camera draws back.
- The robot opened at 6.2 to 8.7 s shows the lid's gasket and the one between the outlet and the converter that bolts to it (both labelled). The motor's stays shut with the lid. The spool
  mount's is inside, and the bolts' own seals are not in the model.
- The engine, for these beats only: a `parts` overlay may have a `hold` of its own (the moment its labels are placed for; without it the beat's), so that one beat can show two sets of
  labels one after the other, never two at once, as they share their nodes; and a label may have a `way: [wide, phone]`, the one direction its leader takes, in degrees. Without them nothing is changed.
- The panel and the tubes neither cast nor take the page's shadows. The panel's own soft shadows are worked out once in its vertices
  (`shadeAt`): the page's shadow map ends about a hand's breadth beyond the robot and would cut them off in a line.
- The beats' words are the page's. Nothing on the page has to change for them.

## The joint

`jointAt(p)` gives everything from one number, so any seek gives the same joint and it runs backwards:

- 0 to 1: the lid comes down its loose screws onto the gasket, which lies on the ridges' tips: the valleys of both prints are open, and dark.
- 1 to 2: the screws run in, three turns, until their washers sit on the lid. A screw's turn is its way divided by its thread's pitch, exactly.
- 2 to 3: they pull. The gasket goes from 3.0 to 2.6 mm and into the valleys of both prints. How far it goes down is not a choice: the rubber keeps its volume, next to none of it comes
  out at the edges, so it is pressed by what the valleys take (`PRESSED`, from a table of the ridges' section).
- 3 to 4: the screws have stopped. The last of the valleys fill, and the free edges, which stood 0.16 mm out, come back to 0.1 mm. The photographs of the bolted joint show them flush.

The block is a slice of the robot's own lid edge, at a real screw on the outlet's side (`EDGE_AT`). It never leaves its place there: its faces lie 0.25 mm inside the lid's own
(`INSIDE`) and are drawn over them (`OVER`), so that shut it is the lid's edge, and the robot fades from round it and back. (Until 2026-12-24 it was held up and out from the robot and went home into it.)

**The close view is not to scale with a printer's layers.** The ridges are 2.2 mm apart and 0.85 mm deep, about five times as wide as a usual print's lines and deeper still, so that they can be seen: how far the gasket is
pressed follows from them and is drawn too. The view shows what the page says ("the soft durometer conforms to FDM layer lines under bolt preload"); it is not a measurement.

| Recorded, photographed or in the CAD | Schematic |
|---|---|
| TPU 85A, printed, 0.5 to 3 mm, five seal families (the page) | the ridges, how far the gasket is pressed, its shape at the free edges |
| the lid's gasket is 3 mm and goes round every bolt (design notes; the CAD's is 5 mm, and so is a photograph's, about) | the gasket's width across the joint: 16.5 mm, from the CAD's outline, rounded |
| orange; the stack of blue, orange, white and black (photographs); the lid 21 mm high, its screws 25.4 mm apart and 6.3 mm in from the edge (the CAD) | the heights of the white and the black part in the block |
| M4 x 30 socket-head screws, 12.9, with washers (page and design notes) | what the screw's thread holds in: a plain printed hole. Not recorded |
| the printed mount grips the pail's flange from behind (design notes) | the flange let flush into the mount's inner edge; in the CAD flange and gasket overlap |
| the robot's lid, outlet and motor gaskets (its CAD) | |

The robot model's own lid gasket is 5 mm thick, as its CAD has it, and is not changed.

## The air line

Everything on the panel stands where the photograph of it has it, and in that order: a tee with a vent valve, a lever valve, two filters and
the first regulator in one body with its small gauge, an elbow, a brass reducer from 3/8 to 1/4 in, a tee, a tee to the 0 to 30 psi gauge
and a vent valve, a lever valve, the precision regulator with its printed handle, a tee to the 0 to 5 psi gauge, a lever valve, a tee
with a vent valve, and the tube to the pail.

- The dials have marks and no figures; nothing carries a name.
- The mark is a blue in the milky tube, once along the way. It waits at the precision regulator until its handle has been turned. It is not the air's real speed.
- Up to the reducer the tube and its fittings are the thicker size, 3/8 in; after it 1/4 in.
- The regulator's handle is a part of its own: upright as photographed, 30 degrees clockwise for each half psi, a little before the dial and the readout follow. That angle is drawn.
- The first dial moves when the air that passed its tee with the mark has come up the branch to it.
- Pressure shows only as the page's three settings, 0.5, 1.0 and 1.5 psi. The outlet's needle stops at 1.5 of 5: the page's "34 kPa outlet gauge" is that
  gauge's full scale, never a pressure the robot was run at. The first gauge goes to half its dial, as photographed, with no number.
- The readout changes in tenths, one reading after another.
- The outlet's tube hangs in one bow, level into both fittings, and bends no tighter than 130 mm.
- The caption's 125 psi is the shop's air at the wall. No label puts it on the panel's own tube, which a sketch of the system has at about 60 psi.

| Recorded or photographed | Schematic |
|---|---|
| 862 kPa (125 psi) shop air, two-stage regulation, the outlet gauge, the semi-stiff tube, the 0 to 5 psi sensor (the page) | where the supply's tube goes once it has come down beside the panel: away behind its foot. The wall's own valve and regulator are not drawn |
| the panel: plywood, 2 ft square, 1/4 in; the parts, their order, places and colours (photograph) | the parts' sizes where they are not in an order: taken from the photograph against the panel's 610 mm |
| the tube: milky white, 1/4 in outside, and the larger size on the supply's side (photograph, orders) | how far the panel stands from the robot (645 mm), and that it stands level with it. It hung on the lab's frame, which is not drawn |
| the brass port in the back wall under the rim (photograph, of the first build) | that it is still there on the reinforced robot, above the back plate |
| the sensor's port in the side wall by the outlet, glued round, its thin tube to the board (photographs) | that tube's size: 4 mm, not known |
| the board, its arch, four red figures and the white-edged block (photograph) | the board's small parts; the arch's foot. The wires beside it are left out |

## Checks

```
node --test tools/room-tests/model-tour-vine-gasket-air.test.mjs
node tools/model-tour/clearance-motion.cjs --vine --tour tools/model-tour/vine-gasket-air/sample-tour.js [--phone]
node tools/model-tour/vine-gasket-air/shoot.cjs <out> 1486x750 gasket 0.5,1.4,4,7.2
BACK=1 node tools/model-tour/vine-gasket-air/shoot.cjs <out> 390x844 air 0:10:5
```

- `--tour` is new in `clearance-motion.cjs`: another tour on the same package, with its own working contacts and shifts (`CLEARANCE` in the sample). Without it the check is
  what it was.
- Clearance: 672 moments, with the desktop's camera and the phone's: nothing touches but the pairs listed in `CLEARANCE`, and four shifts that must be seen are seen. The second screw of the
  block stands whole behind the cut, where its hole is not drawn. The block goes back into the robot's own edge, which is still whole: there, from 5.43 s until it is gone at 6.05 s, its parts lie in the robot's.
- `BACK=1`: 190 pictures at two sizes, each visited twice, in order and in a jumble. The poses are the same numbers. 87 of the pictures are the same to the bit; in the rest at the
  most 68 pixels differ, by one level of 255, but for one pixel in each size of the gasket's beat, by five or six.
- Pictures were looked at 1486, 1920, 1280, 1024, 768, 390 and 320 wide: no words lie over the panel or the robot. At 1024 the label "pressure readout" finds no place and is left out.
- The shared engine, with its two files as they were, as they are, and as they were once more: steering's 13 beats and the published vine robot's 9, which has labels of this kind, each at its hold,
  at 1486x750 and 390x844. Every label and leader is the same text for text. The canvas is the same to the bit, or differs about as two visits with the old files do: a few to a hundred pixels, by
  one to four levels, in the moving fields; 8,165 pixels in steering's first picture at 1486x750, the same number both ways; and in its stress field on the phone 11 pixels by up to seven levels
  (8 by two between the old visits).
