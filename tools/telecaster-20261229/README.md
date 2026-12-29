# The Telecaster: model, tour, card (2026-12-29, corrected 2026-12-30, surfaces and motion 2027-01-18, pickguard 2027-01-20)

`parts.mjs`, `body.mjs`, `making.mjs` (shapes), `slots.mjs` (colours), `package.mjs`, `build.mjs` (the package `assets/studio-motion/telecaster-20270120/`),
`data.mjs` (`project-model-tour-tele-data-20261229.js`), `times.mjs` (one table of the steps' seconds), `check.mjs` (part against part, tour, card, the drill in the strips and the pickguard's own shape, with three controls
that must be caught), `guard.mjs` (the pickguard's layers, holes and what may be wrong with them). The numbers all of them share: `telecaster-frame-20261229.js`. Card, covers, drawings, exhibit: `tools/home-models-20261224/projects/telecaster/`.

**The geometry is our own.** No downloaded model is in it: the old page's guitar and the STEP files at hand came without a licence that allows publishing derived shapes.
**The owner's words (2026-12-25)**: the neck was bought, finished, and is screwed on. The brown coat under the white is a sealer; the white came from spray cans. (2026-12-28: the sealer was sprayed on too, like the white after it.) The laser-cut
templates are their own work. The channels in the front face were cut on the ShopBot, the output-jack hole in the side drilled afterwards, located with the template. The inner wire holes (control cavity to the bridge pickup, cavity to the slot between the
pickups, slot to the neck pickup) were drilled in the strips before the glue-up, without the template, because a drill cannot reach them in the glued board. The blank was held by a
screw at each of its four corners. Earlier: walnut, Fender Deluxe Drive pickups, a solo build.
**Read from the owner's photographs** (private, not in the repository): the body's outline and pockets (bare body), 17 strips and which of them are light (their browns from the two pictures on the bench in neutral light, darkened to stand so on the site's lights; darker end grain), the sealer's espresso brown and the first grey mist of primer over it, the order wood, sealer, primer, sanding,
white, the four neck screws, the red pickguard's outline and screws (below), three brass saddles, 22 frets, colours, pipe clamps over and under the board, the router's dark brush; the course of the inner wire holes (pen marks on the glued board: one
square across the strips, one in line with the slot, which carries on to the neck pickup; two holes show in the wall of the routed cavity).
**Standard sizes, not measured**: scale 25.5 in, body 1.75 in, pocket depths. No such figure stands on the page or in the tour.
**Calculated**: fret n stands `L * 2^(-n/12)` from the saddles. A pickup at d from the saddles senses harmonic n of an ideal string as `|sin(n * pi * d / L)|`: with d = 154.4 mm (neck) and
38 mm (bridge) the first six are 0.68 1.00 0.78 0.15 0.57 0.98 and 0.18 0.36 0.53 0.67 0.80 0.89. The bars show these, no measured sound. The string's swing is drawn large and slow;
the words are "Warm" and "Bright".
**The switch** (corrected 2026-12-28 on the owner's word, `switch-20270119`): wired as on a common Telecaster, the lever toward the neck selects the neck pickup, toward the bridge the bridge pickup. The model is drawn with the
lever toward the bridge, and it stands so in every step but "Two pickup positions": there it goes over to the neck before the string swings and back to the bridge when the bridge pickup is explained. The bars, the arrows and the two
words follow the lever. Until this correction the tour had the two sides the wrong way round. The lean (20 degrees, the same both ways) is drawn, not measured. The tour, its rig and its live pictures are
`project-model-tour-{telecaster,tele-rig,tele-live}-20270119.js`; the three files of 20261229 stay published for pages opened before and are not used any more.
**Schematic**: how the strips were held for the inner wire holes and in what order the three were drilled (those a hole goes through stand pushed together, three and then two), the holes' depths, the long bit; the order of the pockets and the single depth of each cut, the cutter's size, the router's and laser's shapes, chips, clamps' number and places, glue beads, drill bits, sanding block, the
template's own drawing (the real one carries lettering that is not shown), headstock and tuners, controls inside, where each wire runs and its colour, the can (no label; one shape with a brown, a grey and a white cap for sealer, primer and white; that the primer was sprayed is read from the grey mist in a photograph, the strokes' number and way are drawn),
the drops of glue along the seams (that it came out unevenly is read from the photographs, where is ours). The body hangs by a wooden handle in the neck pocket, as in the photographs; the handle's size is drawn, the paper tent is left out.

**The package of 2026-12-30** differs from `assets/studio-motion/telecaster-20261229/` in the body's inner bores, the leads through them, five strips with their holes, and the long bit. The homepage card, covers,
line drawings and exhibit were made from the earlier one and were not made again: with the pickguard and pickups off, the only difference is where small bores open in the walls of the pockets and the slot.

**The package of 2027-01-18** differs from `telecaster-20261230/` in the neck and its pocket (the pocket follows the neck's taper and the heel is square, so they meet flush; the neck no longer reaches up into the fingerboard),
the pickguard's cut-out along the neck, the twelfth fret's dots, the glue's beads and three cans' caps. Walnut (growth lines, pores, each strip's own warmth) and the pickguard's pearl slivers are drawn by `studio-finishes-guitar-20261229.js`.
`build.mjs --check` against the two older folders no longer applies. Card, covers, line drawing, arrival and exhibit of 20270118 were made from it.
**The flat chrome** (`mirror` in that file: bridge, control plate, pickup cover, neck plate): a flat mirror under a parallel view shows one spot of its surroundings, so its flat faces look into a near room that is drawn, dim to bright and a little warm. What they mirror is that drawn room, not a place in a photograph.

**The package of 2027-01-20** differs from `telecaster-20270118/` only in the pickguard (its three layers and eight screws); every other part, its place,
order, colour and movement are the same. **What was wrong** (the owner, 2026-12-28: the body has a hollow at the waist, the pickguard ran straight across it): two of its screw holes did not lie in the sheet. The one at (152, -120) ran over the edge, so the
triangulation closed the faces over the waist, 8 mm out over the body's edge (26,202 mm2 on the red instead of 23,969); the one at (180, -40) lay outside the outline and pulled a flap over the cutaway and the end of the fingerboard. **Now** `mesh.mjs` stops a
build when a hole touches or leaves its outline, when two holes meet, or when a face's area is not its outline less its holes. Two packages already published have small faults of this kind that cannot be seen (the education kit's sheet, 5.5 mm2; two
rounded corners of the line follower's plug and switch, under 2 mm2), and so has one offcut of this guitar's routed board (`making.mjs`, 104 mm2 beside the neck): they are named where they are made with `asPublished`, so they still come out byte for byte.
**How the pickguard was read** (2026-12-29, millimetres in this guitar's frame): the photograph of the finished guitar's front, with its camera fitted (focal length from the picture's own data, position from the frets and the body's outline: middle error
0.3 mm along the outline, 0.7 mm at the frets). The eight screws agree within 0.6 mm with the pilot holes in the photograph of the bare white body. The sheet ends 6 mm inside the body's edge at the waist, 8.4 at the round of the horn, 4 to 5 in the cutaway
(`GUARD_INSIDE`); its edge toward the bridge is one straight line, 6.6 mm from the three screws beside it, with corners of about 5 mm. Laid over the photograph through the same camera the two outlines agree by about 1 mm, except where the model's own parts
stand elsewhere, which was left: its control plate ends 7 mm nearer the neck, its bridge plate 2 mm, and is 5 mm narrower; its horn is 3 mm shorter (the horn's screw was moved 3 mm with it). The sheet's cut-outs keep the photographed gaps to the model's parts.
**Card, covers, line drawings, arrival and exhibit** are drawn again from this package (`home-models-20270120`; `tools/home-models-20261224/projects/telecaster/`). Only the pickguard differs in them: the same tool draws the package of 2027-01-18 byte for byte
as published. In the studio's exhibit the three layers keep 28 % of their triangles and the eight screws 15 % (all else 29.2 %, as before), so that the thinned layers stay in line and the exhibit is no heavier than the one before.

A new shape means: `build.mjs`, the manifest's name in `project-case-3d.js`, `data.mjs`, a commit, then the five steps of `tools/home-models-20261224/make.cjs`.
