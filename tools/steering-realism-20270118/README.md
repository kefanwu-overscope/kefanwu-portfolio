# The steering model against its photographs (2026-12-28)

`build.mjs` makes the live package from the published one (`steering-assembly-20261223`), whose parts keep their shape, place and motion.
`node tools/steering-realism-20270118/build.mjs --check` compares with the files in the tree. `jig-steel.mjs` recolours the welding jig's chassis tubes.

| What | From | Schematic or estimated |
|---|---|---|
| Wheel plate, two faces in a clear 2/2 twill | the wheel in `assets/linkedin-u-joint.webp` | tow width 2 mm, the weave's direction |
| Two side grips (`wheel_grips`) | outline from the plate's own edge and windows and the same photograph; matt dark charcoal | their height (10 mm on the column's side, 7.5 mm on the driver's), the driver's half (one published CAD picture shows it), the fine grain |
| Eight screws (`wheel_grip_screws`) | the plate's own eight 3.1 mm holes; four small bright heads a side in the photograph | the kind of head |
| Quick release in black | the photograph | its red and white label is left out: no brand on the page |
| Steels in neutral grey | the photographs: no blue in them; as light and as matt as before | |
| Two finished welds on the middle shaft (`middle_shaft_welds`) | dark grey irregular beads at both necks with a faint straw and blue | ripples and tint are drawn, not measured |
| The bars on the lathe darker, the turned faces with a fine feed's marks | how turned steel looks | pitch and depth of the marks (`TOUR_STOCK`) |

The U-joint yokes keep their shape. The CAD's own handle parts could not be exported (no SolidWorks licence that day), so the grips are measured from
pictures: replace them when the CAD can be read.

Tests: `tools/room-tests/steering-realism.test.mjs`, `tools/hero-tests/steering-opening-frame.test.cjs`.
