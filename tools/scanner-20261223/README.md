# The LiDAR scanner's look (2026-12-23)

The published live model drew every printed part in one flat blue, the clear side plates and top frame as pale solid sheets, the
electronics box bare, and left out the belt's teeth, the threads, the nuts, most screws, the fans' shape, the supply and the wires.
This folder makes a second package of the same scanner that looks like the photographs: clear acrylic with bright cut edges, a red
stop cap, a blue printed box wrapped in copper foil, threaded lead screws, a toothed belt, slit couplings, a black sensor hood, lever
switches, a perforated supply with a fan in front, braided sleeves and a plywood base with its layers. It also makes a small package
of separate pieces for later scenes. How it is done, below, is the agents' judgement.

| File | What it does |
|---|---|
| `cad.mjs` | the scanner's own CAD shapes, read back out of the published package `scanner-color-20261024`, which must stay in the repository (nothing private is needed) |
| `kit.mjs` | the bought-in parts: couplings, threads, nuts, bearings, motors, servos, fans, switches, supply, stop button |
| `foil.mjs` | the copper foil: its sheets, seams, laps, creases, torn openings and flaps, and its inner faces |
| `hollows.mjs` | darkens the inside of holes and pockets in a part's vertex colours |
| `parts.mjs` | every part: its shape, its place, its group, what it moves with, its material, how it is known |
| `slots.mjs` | the materials |
| `props.mjs` | the separate pieces: cardboard ring, flat target, plain rule, and the electronics' boards |
| `circuit.mjs`, `circuit-slots.mjs` | those boards: a mini breadboard with a stepper driver, one with the controller, the converter, a small fuse holder, the supply's screws; and their two finishes |
| `mesh.mjs` | drawing helpers |
| `build.mjs` | writes both packages; `--check` writes nothing and compares; `--out <folder>` writes a trial copy elsewhere |
| `contact.mjs` | which parts run into each other at a pose, triangle by triangle |
| `check.mjs` | checks both packages on their own decoded bytes; `--sweep` adds the whole travel |
| `../../studio-scanner-motion-20261223.js` | how it moves: every part's place for a pose, and the points of the parts that bend |

```
node tools/scanner-20261223/build.mjs
node tools/scanner-20261223/check.mjs --sweep
node --test tools/room-tests/scanner-look.test.mjs
```

## The packages

`assets/studio-motion/scanner-20261223/`: `manifest.<sha16>.json` (the scanner) and `props-manifest.<sha16>.json` (the pieces), each
with its streams under hashed names. The scanner has 183 nodes in 35 groups, 52 materials, about 420,000 triangles drawn, 2.16 MB in
all; repeated parts share one geometry. That is small enough for phones, so there is no second, lighter set. The pieces are 0.10 MB.

- The published package (`assets/studio-motion/scanner-color-20261024/`) stays as it is.
- The cover pose, the camera and the 8 s card movement (up 39 mm, across 119 mm, and back) are the published ones.
- The page frames a model by its size: the back fan and the hanging sleeve make this one a little wider, so the same camera shows it
  about 3 % smaller. `framing.scanner.scale` in `studio-inspector.js` can take that back (1.033).
- Node names, groups and materials are new: nothing that names the old ones fits this package.
- The wires of both switches are in the group `wires` with the other loose ones, and the ties over the vents in `foil_front`: hide `wires`
  before a tower or the base moves off, as their far ends would hang in the air.
- `source.look` in the manifests holds the groups, what each part rides with, how each part is known, and the travel.

## Moving it

`placeOf(ride, pose, position, quaternion)` gives a node's place for a pose `{ lift, across, tilt, pan, press, fans }`; `source.look.rides`
says what each node rides with. The parts in `source.look.bends` (the belt, the two sleeves, the servos' leads) also need `deform(name,
pose)` for their points; the belt has more corners than points, and its track's `elementMap` says which is which. The card movement is
baked, sleeves and belt included; anything else needs these functions.

| Ride | What moves |
|---|---|
| `gantry` | lift: −88 to 78 mm (166 in all) |
| `carriage` | across: 0 to 166 mm, with the gantry; below a lift of −80 not further left than 2.4 mm, where the switch is |
| `screw_left`, `screw_right` | turn once for 8 mm of lift (assumed) |
| `motor_pulley`, `idler` | turn with the belt, without slip |
| `tilt`, `pan` | the two servos, checked to 15 degrees each way |
| `lever_height`, `lever_across` | the switches' levers, folded back by the end block and by the tilt servo |
| `stop` | press: the cap goes down 4 mm (assumed) |
| `back_rotor`, `front_rotor` | fans: an angle |

`check.mjs --sweep` takes every moving part through 180 poses of this range (about 13 mm apart in lift, 20 mm across): no part meets another that it does not already touch at
rest, but for the wires in the sleeve's mouth and the servo that presses the across switch. The sleeves keep their length, and never
bend tighter than about twice their own radius. With the head low and far right (lift below about −40 with across above about 120) the
sensor's sleeve stands up in a tall arch beside the box; the photographs show no such pose, so scenes should stay out of that corner.

## Where each shape comes from

| Part | From the CAD | Read from photographs | Schematic |
|---|---|---|---|
| Base | outline, holes, 6.35 mm | the browned band beside the cuts, the layers in the edge, six rubber feet: the front four placed from a photograph whose camera is known, the rear two by eye | number of layers, width of the band, the feet's size |
| Side plates, top frame | shape, thickness; the owner: acrylic | see-through, with a thin dark and a thin bright line along the cut edges; blue in the edge where it stands against a blue part | how strongly the edges are tinted, and where along an edge it is light and dark (a fixed irregular pattern). The side plates are set back by 0.05 mm where the CAD puts them in one plane with the motor housings and the base |
| Printed parts | shape | blue; the hood black; the stepped six-sided boss behind the idler (its size and its six sides are read from one photograph, it is not in the CAD) | print lines: direction and 0.4 mm pitch |
| Rods, flanges, bearings | size and place | bare and nickel-plated steel, grub screws in the flanges' hubs, rings left by the turning on their faces; four screw ends in each top clamp | bearing seals, which way the grub screws face, the streaks up the rods and round the flanges (tones in the mesh), how far the four ends come up |
| Lead screws | diameter, place | that they are threaded; the flat top end level with the top clamp (the CAD's are 3 mm longer) | pitch 2 mm and lead 8 mm |
| Brass nuts | size, place, holes | collar upward | |
| Couplings | size, place | the slits and grub screws | the slits' width; a dark drum behind them, for their depth |
| Motors | size, place, holes | black ends round a laminated body, corner screws | |
| Belt, pulleys | pulley places and sizes, the clamps on the carriage | black, toothed, clamped at both ends; the idler as a turned pulley: the belt about a millimetre below two thin rims, a hub in two steps with turning rings and a raised centre; a short pin in a blue boss (the CAD has a 24 mm cap in front and a longer pin; neither is in the photographs); the motor pulley's shaft level with its face | 2 mm pitch, 26 teeth, the tooth's shape, the idler's drum under the belt |
| Servos, bracket | shape, place, holes | the ears' screws, the grey woven strap with its loose end | how the three-wire leads run |
| Distance sensor | size and place behind the hood | two lenses | its case |
| Home switches | mounts, size, holes | levers, ivory feet with terminals, two wires on each (red and brown, teal and black) | the lever's angle and stroke; where the wires run from there: beside the motor housings, the right pair to the stop box, the left pair along the base to the electronics box |
| Box, back plate | shape, openings | push button; the back fan's lead and the black screw at the back plate's foot; three short black ties over the vents (which vents: from two photographs) | `box_shade`, dark plates just inside the back, the sides, the floor and the top's holes, which stand for the unlit inside: hide it before a scene opens the box |
| Copper foil | the box it lies on; the owner: wrapped as shielding | colour, dull streaks, the tarnished patch at the front's left, that it is on the outside, laps over the top, seams, creases, torn openings with small flaps | three sheets, where they fold and lap, every crease and flap |
| Supply | size, place, the fan's mount | perforated steel, the slotted end and its foot, the blue end cover with a window in its side, two white labels (left blank), a ribbed fuse holder in the red lead | everything inside it; `supply_shade`, dark sheets on its inner walls, and dark inner sides of the case itself |
| Loose wires | the round opening in the stop box's side | which openings they join: stop box to fuse to supply, stop box and electronics box to the blue cover | where they run between their ends, the smaller ones' colours and number |
| Fans | the holes' distance: 92.5 mm | slim (about 14 mm), two thin plates with the screws showing between them, dark grey, corner pads, a pale ring on the hub, nine swept blades | the blades' twist, the back struts |
| Stop button | the box and its holes | the wire's hole in the front (not in the CAD), mushroom cap with a fluted rim, silver collar; the owner: red | 4 mm of travel; `stop_box_shade`, a dark block behind its holes |
| Sleeves | | black braid, a little uneven, gathered at the moving end, where they start and end | how they hang, their length, the size of the weave, how far they are from round |
| Screws and nuts | every hole they stand in | heads, washers, colour | lengths, how far each head is turned |

Every colour and finish value was chosen by eye on the site's own lights. The photographs are private and are not in this repository.

Left out on purpose: every maker's name, logo and lettering (supply, fans, motors, stop cap, servos); the arrows on the cap; the
mains cable; the bundle the switches' wires run in; the finer black wires round the stop box; screws for five small holes low in the top frame, whose use is not known; and one motor
screw that stands hidden under a switch's mount.

## The separate pieces

Each is a group about its own origin (`source.look.places` stands them side by side only so that the package can be looked at).

| Piece | Known | Schematic |
|---|---|---|
| Three-spoke ring | 57 mm in radius (the page); its windows, the stem and the black tape from a photograph; plain cardboard, cut by hand | 4 mm thick; how the stem stood is not known |
| Flat target | that it was flat | its size (150 by 160 mm), the cardboard, the two feet |
| Plain rule | that distances were measured with a ruler | 600 mm of steel, a mark every 5 mm, no figures |
| Stepper driver on its mini breadboard (used three times) | the owner: one mini breadboard for each stepper controller. The carrier's 15.2 by 20.3 by 1.6 mm, its sixteen pins, their order and the 12.7 mm between their rows, from the maker's drawing; the board's 47 by 35 mm and 17 columns, from a data sheet; purple board, finned heat sink, white trimmer, black capacitor, from a photograph; 100 microfarads, from the project's report | the board's white colour, its 8.5 mm of height and the gap between its halves; the heat sink's 5.1 mm; the capacitor's size (6.3 by 11 mm); which free hole of a column a jumper takes |
| Its short jumpers | which pins they join, from the owner's wiring drawing: `driver_links` for the two Y drivers, `driver_links_fine` for the X driver, whose M2 is high | how they bend |
| Controller on a mini breadboard | the board's 43.2 by 17.8 mm, its thirty pins and their order, from its data sheet; blue board, silver radio module, USB-C socket, from a photograph | that it had a mini breadboard of its own (the owner spoke of the stepper controllers only); 15.24 mm between its rows |
| Converter, 12 V to 5 V | a black block on a plate with a slotted ear at each side and four screws between ribs, from a published photograph; the order of the screws, from the wiring drawing | its size, 63 by 53 by 22 mm: no data sheet was found |
| Small fuse holder (used three times) | that there were three 2 A fuses, one for each driver, from the project's report and the page | everything else: it is a smaller copy of the 15 A holder in the photographs |
| The supply's screws | seven, and what is on 4 to 7, from the wiring drawing | their size and place, on a strip of their own that stands where the package has a plain block; shown only while the supply lies open on the plane |

Sources: the makers' public size drawings of a mini breadboard, of this kind of driver carrier and of the controller. Sizes only: every shape is drawn here, and no maker's name or
lettering is on any of them.

**One photograph shows a long breadboard** with the controller and two drivers. The owner's words (2026-12-24) are three mini breadboards, one for
each stepper controller, so the long one is gone. The pieces fit the box at their true size (it is 160 mm wide outside, and three boards take 143).

## The clear sheets

The base's `film` finish draws a see-through wall once, without three's transmission. Each sheet is six nodes, always drawn in this
order: its far edges as they show through it, its two faces, its near cut edges, the stretches of those that stand against a blue part
that never moves, the bright line and the dark line along their corners. A tone at every few millimetres makes each edge lighter here
and darker there; `shade` in the finish says how far. The renderer sorts see-through nodes by the middle of their bounds, so all six
carry the same two spare points, the sheet's far corners: their middles are one point and the list's order holds from every side. (Between two sheets the nearer one is drawn last.)

## The foil's top

A low bright panel in the site's surroundings stands mirrored in a flat top when it is seen from straight behind, and turned the foil
nearly white there. The faces that look up are therefore nodes of their own (`foil_*_top`, in their sheet's group) with a duller finish.
From straight behind and low the top is still paler than copper is in the photographs; from every other side it has about their colour.

The folds are in the normals (`drape` in `foil.mjs`): nearly flat faces of three sizes that lean a few degrees and meet in soft bends.
Only the front's left corner is crumpled in hard facets, as in the photographs.

## The sleeves

A sleeve's line is a fixed length between two fixed directions. It is first laid through a few points that follow the pose, then eased
by a fixed number of steps of a stiff line's own bending, so that the same pose always gives the same line and near poses give near
lines. It is about 0.6 ms a sleeve on the machine it was written on.
