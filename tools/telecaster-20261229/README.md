# The Telecaster: model, tour, card (2026-12-29, corrected 2026-12-30)

`parts.mjs`, `body.mjs`, `making.mjs` (shapes), `slots.mjs` (colours), `package.mjs`, `build.mjs` (the package `assets/studio-motion/telecaster-20261230/`),
`data.mjs` (`project-model-tour-tele-data-20261229.js`), `times.mjs` (one table of the steps' seconds), `check.mjs` (part against part, tour, card and the drill in the strips, with two controls
that must be caught). The numbers all of them share: `telecaster-frame-20261229.js`. Card, covers, drawings, exhibit: `tools/home-models-20261224/projects/telecaster/`.

**The geometry is our own.** No downloaded model is in it: the old page's guitar and the STEP files at hand came without a licence that allows publishing derived shapes.
**The owner's words (2026-12-25)**: the neck was bought, finished, and is screwed on. The brown coat under the white is a sealer; the white came from spray cans. The laser-cut
templates are their own work. The channels in the front face were cut on the ShopBot, the output-jack hole in the side drilled afterwards, located with the template. The inner wire holes (control cavity to the bridge pickup, cavity to the slot between the
pickups, slot to the neck pickup) were drilled in the strips before the glue-up, without the template, because a drill cannot reach them in the glued board. The blank was held by a
screw at each of its four corners. Earlier: walnut, Fender Deluxe Drive pickups, a solo build.
**Read from the owner's photographs** (private, not in the repository): the body's outline and pockets (bare body), 17 strips and which of them are light (their browns from the two pictures on the bench in neutral light, darkened to stand so on the site's lights; darker end grain), the sealer's espresso brown and the first grey mist of primer over it, the order wood, sealer, primer, sanding,
white, the four neck screws, the red pickguard's outline and screws, three brass saddles, 22 frets, colours, pipe clamps over and under the board, the router's dark brush; the course of the inner wire holes (pen marks on the glued board: one
square across the strips, one in line with the slot, which carries on to the neck pickup; two holes show in the wall of the routed cavity).
**Standard sizes, not measured**: scale 25.5 in, body 1.75 in, pocket depths. No such figure stands on the page or in the tour.
**Calculated**: fret n stands `L * 2^(-n/12)` from the saddles. A pickup at d from the saddles senses harmonic n of an ideal string as `|sin(n * pi * d / L)|`: with d = 154.4 mm (neck) and
38 mm (bridge) the first six are 0.68 1.00 0.78 0.15 0.57 0.98 and 0.18 0.36 0.53 0.67 0.80 0.89. The bars show these, no measured sound. The string's swing is drawn large and slow;
the words are "Warm" and "Bright".
**Schematic**: how the strips were held for the inner wire holes and in what order the three were drilled (those a hole goes through stand pushed together, three and then two), the holes' depths, the long bit; the order of the pockets and the single depth of each cut, the cutter's size, the router's and laser's shapes, chips, clamps' number and places, glue beads, drill bits, sanding block, the
template's own drawing (the real one carries lettering that is not shown), headstock and tuners, controls inside, where each wire runs and its colour, the can (no label; shown for the white only). The body hangs by a wooden handle in the neck pocket, as in the photographs; the handle's size is drawn, the paper tent is left out.

**The package of 2026-12-30** differs from `assets/studio-motion/telecaster-20261229/` in the body's inner bores, the leads through them, five strips with their holes, and the long bit. The homepage card, covers,
line drawings and exhibit were made from the earlier one and were not made again: with the pickguard and pickups off, the only difference is where small bores open in the walls of the pockets and the slot.

A new shape means: `build.mjs`, the manifest's name in `project-case-3d.js`, `data.mjs`, a commit, then the five steps of `tools/home-models-20261224/make.cjs`.
