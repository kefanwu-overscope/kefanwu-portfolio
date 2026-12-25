# Pool Sniper: model, tour, card (2026-12-29)

`cad.mjs` (reads the exported CAD), `slots.mjs` (colours), `parts.mjs` (shapes), `plate.mjs` and `base.mjs` (the side plate's and the cue base's outlines for the
making scenes), `package.mjs`, `build.mjs` (the package `assets/studio-motion/pool-20261229/`), `times.mjs`, `check.mjs` (part against part: the whole mechanism
through every step, the homepage card, the machines, chain and tubing, and one wrong pose that has to be caught). The team's CAD and slides are private: `POOL_CAD`.

Places and moves are in `pool-frame-20261229.js`; the mechanism's order (`mechanism`) is in `project-model-tour-pool-rig-20261229.js`, the making scenes are in
`project-model-tour-pool-making-20261229.js`, the live drawing in `project-model-tour-pool-live-20261229.js`.

**From the CAD**: plates, clear side, bent top, floor, spacers, rack, pinion, both sprockets' sizes and teeth, latches, trigger, cue and cue base, motor, switch,
battery box, laser mount, and where all of them stand. **From photographs**: colours, the tubing's course, the plasma-cut plate's faults.
**Said by the owner (2026-12-25)**: the cue is solid 6061 aluminum, turned with its far end free; the cue base is aluminum, machined on the mill, and epoxy alone holds
the cue; the clear side is laser-cut acrylic, the top steel bent from sheet, the other side aluminum cut on a waterjet; both ends of the tubing are fixed in the front
plate's holes; after a shot the rack stays back and the motor runs it forward until the hook catches the cue again.

**Moved from the CAD so that nothing overlaps**: the drive and latches stand 0.9 mm further across (`DRIVE`), the rack 1.0 mm the other way (`RACK_ACROSS`); the rack is
0.53 mm along from the CAD's pose, a tooth in the middle of the pinion's gap (`TOOTH`). With that the teeth clear at the CAD's own centre distance; it was not changed.
The idler stands about 1.2 mm below its CAD place and its wheel is smaller (radius 8 mm), because a chain of 38 whole links has to go round it.

**Schematic**: the chain's size and links, screws, bearings, leads, the slide, the laser's body, the knots at the tubing's ends; every machine, vise, parallel, clamp and tool.
**Illustrated, larger than life or without a number**: how far the bar bends from the tool and how much thicker the first cut leaves its free end; the force figure in the
tubing step (an ideal spring, tagged "Idealized"); how far the ball rolls (by the square of the pull, 470 mm for a full one); the speed of a shot. Nobody measured force,
energy or speed, and the page gives none.
**Not shown**: the 24 mm of bar in the chuck stay raw; the mill's second side; which of the plates besides the side plate were cut on the waterjet. The plasma-cut plate is
the motor end of the side plate, as in the published photograph `assets/pool-sniper-build.webp`; its ragged edge is drawn, not traced.
