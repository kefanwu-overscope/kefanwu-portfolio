# The Javelin's model (2026-12-23)

The published live model of the Javelin is flat dark grey, has pointed blades, hexagon nuts and plain dark motors, shows its flat
facets close up, and can only be flown about, which it has not done yet. This folder makes a second package of the same aircraft
for a guided tour: near-black rubbed prints with their fine print lines, two-blade propellers that come off, polished nuts, motors
with their windings and mounting screws, the parts inside, and every printed part opening the way it really does. The tube jig and the white bench
stand with its strap come with it, hidden. How it is done, below, is the agents' judgement.

| File | What it does |
|---|---|
| `shells.py` | the owner's six printed parts, from CAD exports to smooth meshes; writes `shells.bin.gz`. Neither the exports nor that file is in the repository: they are the owner's own part shapes, and only the finished package is public |
| `solids.mjs` | small solid shapes: turned, pushed, lofted, swept; corner normals |
| `parts.mjs` | the one source of every part, place, group, colour and finish; it calls the next one for what is on board |
| `onboard.mjs` | the bought parts inside and their wiring, one by one (see "What is on board") |
| `onboard-finishes.mjs` | their colours and finishes |
| `build.mjs` | writes the package; `--check` writes nothing and compares; `--out <folder>` writes a trial copy elsewhere |
| `check.mjs` | checks the package on its own bytes and sweeps every part through its range (`--quick`: every tenth pose; `--shift <part>:<x>,<y>,<z>` puts one part that many millimetres wrong first, and the check must then find it) |
| `../../project-model-tour-javelin-rig-20261223.js` | how each group moves: channels from 0 to 1, no three.js; the package's own motion and the sweep use it too |
| `../../studio-finish-worn-print-20261223.js` | the rubbed print finish, `worn` (see "For whoever puts it on the site") |

```
node tools/javelin-20261223/build.mjs --shells <shells.bin.gz>
node tools/javelin-20261223/check.mjs --shells <shells.bin.gz>
node --test tools/room-tests/javelin-look.test.mjs
```

The private file may also be named once in the environment variable `JAVELIN_SHELLS`; the test then builds the package again and compares it byte by
byte. Without it `build.mjs` stops with a message, and `check.mjs` and the test still check everything else on the package's own bytes: every
sweep, the framing, the 133 other meshes against `parts.mjs`, and every file against its hash.

## The package

`assets/studio-motion/javelin-20261223/`: a manifest, a geometry buffer and a motion buffer under hashed names, 1.60 MB in all as
sent (the published model: 1.4 MB). 233 nodes, 145 meshes (repeated parts share one), 522,000 triangles with everything closed
(published: 154,000), 57 slots, all one-sided. Before the parts on board were drawn as themselves: 145 nodes, 76 meshes, 395,000
triangles, 1.22 MB. About 137,000 of the triangles lie inside the closed aircraft: a view that never opens it may hide their groups. No lighter set for phones.

- The cover's pose, camera, propeller angles and framing box are the published ones, so the closed aircraft stands on the page as it did.
- Its own motion opens the aircraft along its real directions and closes it again; the rotors stand still. The published motion
  (banking, pitching, bobbing) is not used: the aircraft has not flown.
- Groups that move on their own: `nose`, `cover`, `cover_screws`, `tail`, `tail_screws`, `wing_<quarter>`, `tubes_<quarter>`,
  `motor_<quarter>`, `motor_screws_<quarter>`, `leads_<quarter>`, `bell_<quarter>`, `propeller_<quarter>`, `nut_<quarter>`, `esc_<quarter>`, `pack_1`, `pack_2`,
  `vent_shades` (a drawing aid, below), and, hidden at rest, `stand`, `strap`, `jig`, `jig_tube`. Quarters: `top_left`, `bottom_left`, `bottom_right`, `top_right`, seen from behind.
- Groups that ride with the nose and can be hidden or shown one by one: `flight_controller` (the upper board), `power_board` (the lower one), `power_leads` (the thick
  leads from the joint with the quarters to the two plugs and on to the lower board), `capacitor`, `receiver`, `gnss`, `airspeed_sensor`, `camera`, `pitot`, `nose_wiring`, `inserts`,
  `pack_leads_1`, `pack_leads_2` and `pack_straps`. With the tail: `transmitter`, `antenna`, `remote_id`, `tail_wiring`.
- The packs are strapped to the nose's floor and go with it. Plugged in (`packs` 0) their leads are `pack_leads_1` and `pack_leads_2` and the straps are on; pulled out (`packs` over 0) both are
  away and each pack has its own folded leads and plug (`pack_lead_red_1` ... `pack_plug_2`). `ONBOARD` in the rig's module lists the new names for a tour's lists.

## Where it comes from

| Part | From the CAD | Read from the photographs | Schematic |
|---|---|---|---|
| Nose, cover, tail, wing quarters | shape, size, place, holes, vents, passages; edges between the export's flats bent back on to the surface (under 0.014 mm left) | near-black and close to neutral; rubbed patches, fine lines round and along, long hair scratches; soft rows of small dark marks round the nose, the cover and the tail cone, in irregular darker belts; three tones: body, wings, tail | print line pitch (0.3 mm), every finish value, where each patch, scratch and belt falls, the spacing of the rows (about 3.5 mm) and of the marks in them (84 round the body); joints drawn 0.12 to 0.22 mm open, with a flat dark strip inside each (a drawing aid: seen exactly along a joint the white page would shine through) |
| Inside of the nose, cover, quarters and tail | the same parts, cut 0.35 mm below their outside, with the faces nearer than that which look inward, parted along the edges the eye sees, closed together | | the surface inside, drawn as an unrubbed matt print; no photograph shows it |
| Vents | openings and the thickness of their walls | the nose's vents: black inside; the tail's: dark, and from straight above the background shows through them | drawing aids: four thin black shades behind the nose's vents, where a real bay is simply dark (group `vent_shades`: they move with the nose, are not parts of the aircraft, and are to be hidden for a look into the empty nose); about the last 50 mm inside the tail's cone are matt black |
| Battery base and retainer | shape, size, place | | |
| Cover and tail screws | six and four holes: places, seats, bores | black heads | head size (2.35 and 2.75 mm radius), length (8 mm), hexagon |
| Wing tubes | passages: two a quarter, 3.35 mm bore, 8 mm apart; 3 x 1.5 mm tube and 240 mm stock from the parts list | | cut length (92.6 mm, to fill the passage) |
| Motor | outer sizes; the front: eight spokes in two groups of four, one 1.5 mm behind the other, tapering from the hub to the outer edge, in front of a thin rim that stands 3 mm further back; hub, neck, foot, shaft, twelve poles, axis and place; the circle of the four screws (19 mm) | dark blue-grey metal, spokes and rim alike (two photographs from the front with the propellers off; an earlier version had bright edges); a rough textured ring round the shaft, level with the front spokes; the threaded shaft bare, bright and hollow at its end; black band round the can; copper coils between green insulation, grey pole tips, black slots; the foot's bright metal and its depth (3.7 mm; the CAD has 3) | six turns a coil, a black web that closes the slots half way down (it runs through poles and coils, as the coils run round the poles: these are drawn as solids seated in each other), thread length, how each bell stands to its propeller; no lettering, no model number |
| Motor screws | their places, holes and counterbores in the wing: four a motor, at the front end of the four long hollows round the pod | a socket head at the bottom of each hollow | M3, head 5.5 mm wide and 3 mm high, hexagon, length |
| Propeller | place | outline, chord and twist measured on two photographs; rounded tip, the root one moulding with the hub, satin black, handedness; 5 in by 5 in from the moulded marking (the marking is not drawn) | section; hub 6 mm thick |
| Nut and washer | place | polished cone with a groove and a cross hole; about 10.6 mm long | its exact profile |
| Leads, sleeve, tie | groove and slot in the wing | three black leads out of one shrunk sleeve that stands up beside the motor, then low along the wing's pod into it; a tie round pod and leads, slanted, its head to one side, its tail cut | exact run, the same on all four; the four ties are each turned differently, as on the real one, but not each as it is there |
| Camera | outer size and place | the small, nearly flat lens deep in a dark bore | colour; drawn plain |
| What is on board | | see the next table | |
| Pitot tube | size and place | bright tube, black pointed tip, small side hole | mount, tubes behind |
| Antenna | size and place | white head | its nut, the black disc in front of the head |
| White stand | proportions, from a CAD preview picture | scale and place (fitted to a photograph), warm white, fine print lines, rounded corners of its openings, the hollow curve from its foot and saddle into the web | corner radii, the curve's exact shape; no raised lettering |
| Strap | | as worn in one photograph (another shows it put on differently): one length of black webbing, sewn round the upper bar of a bright wire ring, round the body and the stand, through the ring and back over itself to a rounded end; red stitching along both edges and across the seam; the fuzzy side showing between the two ends | thickness, length, stitch length |
| Tube jig | proportions, from a CAD preview picture | | size (set so that its hole takes a 3 mm tube), colour |

### What is on board

The owner says where they sit: speed controllers in the wing roots, flight controller in the front bay, transmitter and antenna in the tail. Sizes are
those the sellers and makers publish ("sheet"), read on 2026-12-24; every part is drawn from numbers, none is a maker's file. The parts list names what was bought,
not what is fitted; no part number, name or marking is drawn.

| Part, group | Sheet or CAD | Read from the photographs | Schematic |
|---|---|---|---|
| Four single speed controllers, `esc_<quarter>` | 48 x 22 x 5.5 mm | one lying bare: three motor pads at one end, two large supply pads and three small signal pads at the other, the line behind the motor pads, two transistors with bright legs, the row of brown capacitors, two square chips, the plated notches; their places to about 0.5 mm | **where and how each lies in its root**: two a side between the pack and the wing's inside, parts toward the pack, motor pads aft beside the slot for the leads (upper ones 92 degrees from level, lower ones 60); no pocket, clip or tape is known, so none is drawn; the plain back; the shape of the solder |
| Motor leads inside, `esc_leads_<quarter>` | 20 gauge; the wing's slot | three black leads a motor | their loop behind the board |
| Thick leads, `esc_red_`, `esc_black_`, `power_leads` | silicone, sold as 10 gauge (5 to 6 mm) | red and black, 4.2 mm across as measured, forward out of the ring under the wings, into black sleeves at two yellow plugs side by side; another red one forward to the flight controller | their runs; that starboard and port each go to one plug; that the lower board is fed from both |
| Yellow plugs | 15.7 x 8.4 mm, two bevelled corners | that size, not the larger kind on the parts list: the larger would stand outside the body at the size it is seen; two split pins | pins 7.2 mm apart; the joined pair beside the front pack, one a side |
| Flight controller: `power_board` below, `flight_controller` above | 54 x 36 mm, 13 mm high, holes at 30.5 mm; place from the CAD | both blue; the lower one bare: square grey coil, shunt, seven pads along one edge, two power chips, a chip with twenty legs, brown capacitors; the upper one: socket screws on pale washers, gold-ringed holes at its rear edge, white plugs to port | the upper board's chips, how many plugs and which wire goes where |
| Capacitor, `capacitor` | 16 x 25 mm | one, dark sleeve, silver-blue band, lying along the bay behind the controller, its vented end forward | 10 mm further to starboard than photographed, where the CAD's retainer stands in its way; its leads |
| Receiver and its antenna, `receiver` | 22 x 13 x 4 mm | the thin black T across the bay, 43 mm from end to end, its place and its cable | that the small wrapped item at the front of the bay is the receiver; its parts. The set has two antennas; one is seen and drawn |
| Satellite receiver, `gnss` | 20 x 20 x 12.4 mm with a 15 x 15 x 4 mm ceramic on top: the owner confirms the listed one is fitted; place from the CAD (earlier drawn as the CAD's 32 mm board) | | its plug's place, its wires |
| Airspeed sensor, `airspeed_sensor` | size and lean from the CAD; two clear tubes | a small board on the side wall | the tubes' run to the pitot tube, its plug and wires |
| Identification module, `remote_id` | 35.3 x 23.5 mm bare board | **no photograph shows it**; it is on the parts list | all of its place (flat in the tail, opposite the transmitter; its face up because the page says that it points to the sky), its parts and dark finish |
| Video transmitter, `transmitter` | 37 x 24 x 6.7 mm, metal case; place from the CAD | | its fins, connector and dark finish; the lead to the antenna lies in one loose loop (102 mm lead for 40 mm) |
| Packs, `pack_1`, `pack_2` | the CAD's room, 95.6 x 34.6 x 37.6 mm, end to end. The packs sold under the listed name are 74 to 76 mm long; the capacity is not recorded | black wrap, a dark red strip along the side, black sleeve at the lead end, red and black leads to a yellow plug, a small balance plug | their length (above), which way the leads leave, how they are folded |
| Straps, `pack_straps` | the floor's own slots | black hook-and-loop webbing over the packs and through the floor | two over the front pack, 20 mm wide; the rear pack lies under the ring, where none is seen |
| Inserts, `inserts` | 4.6 x 5.7 mm | six brass ones with a toothed rim, flush in the bosses | twelve teeth |
| Thin wires, `nose_wiring`, `tail_wiring` | | bundles along both walls, white, purple, green and black to starboard; a flat strip yellow, blue, red, black that crosses the bay; patches of black sleeve | every run; which colour is which signal; fewer than there are. Not drawn: hot glue, the gold and the blue tape, a white ribbed plug nobody could name |

Leads that cross from the nose to the wing roots, or from there to the tail, are drawn cut at the joint, each end in a short black sleeve, so that the aircraft can be opened.

The photographs are private and are not in this repository. A camera fitted to one of them puts the CAD on the picture to about
10 pixels in 3,400 (some 2 mm); the stand was measured through the same camera.

Four differences from the CAD, all so that parts do not cut into each other:

- The quarters' tabs in the tail and the lip along each quarter's side are 0.3 mm smaller; the CAD draws them at the same radius as
  what they sit in.
- The battery base's floor is 2.4 mm higher where the quarters' lip runs under it; the CAD lets the two run through each other.
- The packs stand on the printed rails, 7 mm higher than the CAD's claims, which run through the rails.
- The airspeed sensor stands 1.6 mm further in (above).

Not drawn: the sticker on the nose, makers' names, the lettering on blades, stand, packs, straps and boards, the antenna's label.

Not known, and not to be read from the model: which propeller is meant for which use; which part is printed in which material;
the order of assembly.

## How it moves

`createJavelinRig(manifest.nodes).pose(name, channels)` gives a node's position, turn and visibility. The channels and what each
needs are listed at the top of the module. `check.mjs` sweeps them all, 1,293 poses: no part cuts into another, at rest or on its way.
Some orders matter:

- packs out: only with the cover up; tubes out: only with the nose forward, the packs out and the quarters apart, and before the speed controllers go in: these lie
  in front of the tubes' passages (hide `esc_<quarter>`).
- motors off the wing: first their screws back (`motor_screws`), and hide that quarter's leads, which run into the wing.
- motors turning: `TURNS` gives each its direction, neighbours opposite. It is read off the photographed blades (the leading edge goes
  first and the propeller pulls forward); no source states it. `spin` itself is plain degrees, so multiply.
- on the stand: the lower propellers reach down to its foot. With propellers fitted they must stand still as in `ON_STAND` (as
  photographed, all four angles read off one picture); motors turn there with the propellers off. The stand can only be drawn away with the strap hidden and the lower
  propellers off: they cannot pass its saddle.

## On the site

The project page's tour uses it: `project-model-tour-javelin-20261223.js`; see "The Javelin's tour" in `tools/model-tour/README.md`. What that took:

1. `studio-finishes-20261223.js` has `worn`'s two lines. Without them the prints are plain near-black with print lines; nothing breaks.
2. `assets/studio-motion/index.json` points `javelin` at this package; `?story=classic` still loads the earlier one, whose animation is a flight.
3. `vercel.json` has an immutable rule for the folder; `tools/readability-tests/verify.mjs` lists it.
4. The page's cover (`cover.cjs`) and the line drawing of the page's arrival (`assets/detail-drawing-20261224-javelin/`) are made from this package.
   After a change of colour or finish: `build.mjs`, `cover.cjs`, then the drawing.
5. The rows of marks and the dark ends of the screw hollows were calmed once the prints had their finish on the page (`bands.weight`, `HOLLOWS`). In a slow
   turn the finish flickers no more than the same prints without it do.

To keep in mind when it is used elsewhere:

- `studio-photo-materials.js` recolours the slot `aero.001` of this project; no slot here has that name, so nothing is recoloured.
- Whoever poses parts must ask for new shadows after each pose (`renderer.shadowMap.needsUpdate = true`), or a propeller's shadow stays where it was. On the
  rubbed prints it falls softly and faintly (`worn`'s `shadow`): the photographs' light is a wide one. On every other slot it is the inspector's own. The same
  finish darkens the four screw hollows round each pod (`hollows`), which the inspector's light, having no occlusion, would leave pale. Both are drawing aids.
- The stand floats on a white page without a soft shadow under its foot; the tour draws one.
- The home page's card frames, the 3D room's exhibit and the callouts of the pinned story still show the earlier model.
