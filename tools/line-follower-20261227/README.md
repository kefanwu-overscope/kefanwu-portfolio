# The line follower: model, tour, card (2026-12-27)

`parts.mjs` (shapes), `slots.mjs` (colours), `package.mjs`, `build.mjs` (the package `assets/studio-motion/line-follower-20270118/`; the homepage card, the cover and the studio still use `line-follower-20261227/`), `data.mjs`
(`project-model-tour-line-data-20261227.js`), `course.mjs` (course, control law), `field.py` (the chassis study), `cover.cjs`, `check.mjs` (part
against part, tour and card). The team's CAD, log and result file are private: `LINE_FOLLOWER_CAD`, `LINE_FOLLOWER_LOG`; nothing here needs them once built.

The model is the finished second car with its wing. Hidden in the same package, for the tour alone: the first car's own parts, a scale, 4 mm boards.

**From the CAD**: chassis, wing and arms, wheels, hubs, motors, clamps, caster, sensor boards, drivers, controller; the first car's upper deck,
battery, standoffs and driver mounts. The CAD leans the car by 1 degree; it stands level here, on both wheels and its ball.
**Read from photographs**: every colour; breadboard, jumpers, ties, the silver battery's shape, plugs, the kind of switch, the wing's two screws.
**Recorded**: 14 sensors and both wheel commands of a slow test run, 5 s of it (`LOG`), shown at 0.65 of its speed, commands cut at 255 as the
driver code does. The log has no position: the tape is drawn where the lit sensors say it is, smoothed, and the floor goes by at a speed set by the commands.
**Simulated**: the chassis' displacement, read from the team's saved study (`assets/model-tour/line-follower-fea-20261227/provenance.json`).
**The circuit** (steps power and signal; `CIRCUIT` in the rig): what connects to what is the report's wiring diagram and its energy and signal figures
(11.4 V to both drivers and the controller, the controller's 5 V to sensor boards and driver logic, 14 analog channels, PWM pairs), the pins are the final
code's (A0 to A13; 9, 10 and 11, 12). The switch is not in the diagram. The owner (2026-12-25): a toggle
switch, its lever flipped up and down, sits in the round hole of the raised arch at the front of the chassis and cuts the 11.4 V supply directly. Its red
body, steel strap, nut and red leads are read from the photographs, its sizes are a common small toggle switch's for the CAD's 6 mm hole; which way is on
(here: up) and where its two leads end are drawn.
The battery's plug lies open in the model; its path goes on to the switch as when it is connected. The way of the PWM pairs over the board and of the
driver's leads under it is drawn. Left out: the 2-3 A fuse and capacitors of the diagram, encoder, current and fault lines. The correction (tape to one side, the
right wheel goes further) shows the law's sense, no numbers.
**Illustrated**: the sharp corner (the final code's law, run on the taped line, slowed down); the lap (the car follows the line; its clock runs to the
measured 18 s, in under 6); how much the wheels slip and then grip (nobody measured it: the wheels turn faster than the floor goes by); the reading's
marker, which goes between the middles of the two measured ranges.
**The board's face (2026-12-28)**: white print, the chip's legs, the crystal's bright can, the USB socket's mouth and the kind of tracks are read from the photographs; where
each track runs is drawn. The board's name and the maker's mark are left out: the long label is blank. The battery's three foil cells carry no label text.
The added tracks, small holes, short print strokes beside the sockets (not letters) and small capacitors, and the pads round the driver boards' holes, are drawn: a crowd like
the photograph's, not its own. Colours of board, foil, hubs and tyres follow the photographs in even light.
**The scale (2026-12-28)**: read from the two photographs against the controller board lying on it (101.6 mm long): about 155 by 203 mm, a dark plate on a light body, a
display between two round buttons, the car across it with its left wheel towards the display. Its height (18 mm) is not in a photograph; its maker's name is left out.
**Schematic**: where each wire runs and how many; the first car's lower plate and wires; the scale's height; the 4 mm boards' place.

The scale shows 428 g for the first car and 284 g for the second without its wing. The car with the wing was never weighed and has no number here.
The wing: 18.7 cm3 and 7.2 cm3 for its arms at 1.27 g/cm3 make 33 g, screws not counted; the owner says about 35 g.
