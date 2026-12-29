# The material tests' model (2026-12-27)

The project `materialTest`: a single-column testing machine, its two grips with a clear film (and a fabric strip for the tour), and the kits the guided tour loads later (cutter, caliper,
three-point bending fixture). Millimetres; X right, Y up, Z to the front; the numbers every part shares are in
`project-model-tour-materialTest-setup-20261227.js`.

| file | what |
| --- | --- |
| `parts.mjs`, `materials.mjs` | the shapes and finishes |
| `build.mjs` (`--check`) | writes `assets/studio-motion/material-test-20270118/` and `assets/model-tour/material-test-20270118/`, and pins their names in the rig and `assets/studio-motion/index.json` |
| `curves.mjs` | writes `project-model-tour-materialTest-data-20261227.js` from the machine's files (private) |
| `check.mjs` | holds the drawn curves against those files and the page's numbers |
| `cover.cjs` | a quick look at the cover; the published covers come from `tools/home-models-20261224/` |

**Measured**: the 100 mm between the jaws, the 73.37 mm span, every specimen's size, every curve; the frame's overall size is its maker's published one.
**Scaled from photographs of the set-up** (5 to 10 percent): housing, column, crosshead, load cell, grips, adapters, fixture and nose.
**Second round** (realism-20261228), read off the same photographs: the grips' extension springs with their eyes, the cross teeth of the jaws (a toothed split
from the front), socket screws, the maker's plate left blank; the fixture's blocks with rounded cheeks, pin ends, rollers and locating grooves, the blade under
the turned flange, a diamond knurl. The pitch of the teeth and the number of turns are drawn. The real bar's paper label is left out. The film has no outline.
The cutter follows the picture the owner sent of its kind (a long low blue table, slim end castings, two rails, a small head, a back stop, a red cap).
**Plain**: cables are simple shapes. No name, logo or lettering of a maker is on anything. The cutter and the caliper are of no particular
make; the cutter is only as long as the picture needs. The caliper's reading is the lead specimen's recorded gauge length.

The cover, the homepage card and the studio exhibit show the whole machine with a clear film in its grips. The fabric strip is in the package too, hidden
there (`visible: false`, `framed: false`): the tour puts it in the grips in its first step. The card pulls the film 200 mm; its shape at every travel is the
tour's own (`filmAt`), the curve beside the machine (hidden nodes `graph_*`) is the one measured on LDPE-1. In these small pictures the film's tint is
stronger and its edges are thicker than in the tour's close views.

## Metals and film (2027-01-18)

The package's metals have a metal's own values (nickel plate 0.88 metalness, turned and hardened steel 0.9 to 0.95), read off `assets/material-instron-frame.webp` in the page's even light;
the bare aluminum scale stays duller, because a brighter one turned dark. The film has no outline: one grey-blue sheet, a little deeper in tone over its last 1.5 mm. In the tour the
light, the finishes and the shade come from `project-tour-stage-20270118.js`; the kits (trimmer, caliper, fixture) have no distance fade, since a part with one takes no part in the shade.
The studio's exhibit has 15,746 triangles (14,532 before): springs at 0.36, jaws and plates at half (`tools/home-models-20261224/projects/materialTest/project.json`).
