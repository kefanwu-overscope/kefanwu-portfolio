# Steering model tour: provenance and gate (2026-12-03)

`project-model-tour-20261203.js` (timeline, data, controls) and
`project-model-tour-render-20261203.js` (camera, pose, line drawing, overlays) tell the
Mk.8 steering project in nine self-running beats on both detail pages. This note
records what the tour shows that is a simplification of the model or of the hardware.
None of it is badged on the page.

## What moves, and how

- **Rig (R1, the ideal paired-joint model).** The pinion turns with the wheel; the middle
  shaft keeps the live rig's first-joint relation (`studio-steering-motion.js`, nominal
  Cardan phase 49.6°); the rack moves 4.0 in per pinion revolution
  (0.099042 scene units per radian, 0.155575 units per inch from 16 source-STL matches).
  It is an idealisation: matched 27.5° bends cancel the ideal speed variation, which is
  what the page calls calculated. Nothing on the car was measured to make it.
- The 3D Studio's own rig (R0, illustrative, ±90°) is unchanged and still drives the
  Studio exhibit and the homepage frames.
- **Range.** The wheel turns ±45° at most. That is a display range, not the steering lock.
- **What stays still.** The magnet mount (`mat_printed_part_2`) and the magnet
  (`mat_steel_part_18`) are coaxial with the lower shaft but stay fixed. The source
  package groups them that way, and the owner confirmed it on 2026-12-03: on the car the
  magnet does not turn with the shaft. Both tests check that they never move while the
  lower shaft turns.

## What the model does not have, and how the tour stages around it

- **U-joints have no cross or caps.** No beat frames a joint closely while it turns.
  Beat 4 is a closer side view of the joints with nothing moving. Beat 5 pulls back to
  the whole column before the wheel turns.
- **No pinion and no rack teeth are modelled.** The pinion and rack housings
  (`mat_steel_part_20/21/22`) stay solid in every beat; nothing is sectioned or ghosted.
- **The ball bearings are not in the package.** Leaders end on the cages.
- **The wheel is a bare plate.** It is never framed close. In beat 8 it is face-on at
  whole-assembly framing.
- **"M4" is never on a leader.** The modelled rack-clamp screws are consistent with
  1/4 in.

## On stage

- **Text.** Every title, line and label is the page's own words, from the field it
  names, except the FEA beat's numbers, which are `FEA_RESULT` (below).
  `tools/room-tests/model-tour.test.mjs` checks each one against its source.
- **The one derived figure** is beat 8's travel mark, "0.5 in at 45° (4.0 in/rev)"
  (45/360 × 4.0 in). It is shown only phrased as following from the confirmed rate and
  is listed for the owner.
- **Dimensions are measured on the package:**
  - the 17.4 in clevis cross-hole axes, fitted numerically to 17.399 in;
  - both 27.5° bends, 27.500° between the fitted shaft axes;
  - the 55° between the input and output axes, 55.000°.

  The 55° arc sits where the input and output centre lines meet; they are coplanar.
- **Context drawing.** Parts not under discussion are drawn live with the arrival
  drawing's two pens:
  - #111316 for outlines and depth steps;
  - #505b66 for folds over 30° and for seams.

  The drawing comes from a G-buffer of view normals, part ids and depth. Drawn parts are
  white paper that keeps its depth, so hidden lines stay hidden. This is presentation;
  it makes no claim about who made which part.
- **Leader points** are source-space points on the named parts. A ray through each
  hold's leader dot hits the named part; the Chrome test checks all nine at 1440x900,
  and the evidence films check them at 1440x900, 768x1024, 390x844 and 320x568.

## The FEA beat (beat 6, added 2026-12-03)

- **What is shown.** A linear static analysis of the lower steering shaft: the owner's saved
  SolidWorks Simulation study of this part, rerun on 2026-12-03 on the final shaft geometry
  at 100 N·m. The owner chose these numbers for the page on 2026-12-03: 100 N·m, a factor of
  safety of 2.1 on the shaft section, and 0.0842 mm maximum displacement.
  - Caption: "At 100 N·m: factor of safety 2.1 on the shaft section, maximum displacement
    0.0842 mm." On stacked layouts: "At 100 N·m: factor of safety 2.1 on the shaft section."
  - Torque label "100 N·m"; legend "Displacement (mm)", 0 to 0.0842; evidence tag "FEA".
  - `FEA_RESULT` holds the numbers; the room test checks every string against it.

  It is an analysis, not a test: nothing was loaded on the car to make it.
- **Where the factor of safety holds.** 2.1 is the shaft section's, away from the fixed
  cross holes, and the caption says "on the shaft section". The edges of the fixed cross
  holes, where the model is held, are not summarised on the page.
- **Which part.** Only the lower shaft's CAD (8-CP01-P11) holds a Simulation study
  ("Static 1"). Its spline bore at the U-joint end and its two cross holes at the pinion
  make it the analysed shaft, `mat_steel_part_11`. In this beat it is solid and every other
  part is drawn, except the housings, which stay solid as in every beat.
- **The study.** Its saved load and fixture faces no longer resolve, so it was rebuilt on the
  final CAD as saved: torque about the shaft axis on the spline bore, fixed at the two cross
  holes of the pinion joint, the saved mesh settings (21,027 elements, 33,143 nodes);
  SolidWorks Simulation 2025, linear static. The bore as the loaded face is inferred. The
  study's other inputs are kept with the release evidence, outside the site.
- **The field on stage** is the rerun's own displacement field. `fea-field.py` registers the
  FE surface to the tour model (STL surface to FE surface: median 0.019 mm, max 0.30 mm) and
  writes `assets/model-tour/steering-fea-20261203/lower-shaft-field.bin.gz`:
  - 2,906 vertices and 5,022 triangles, 51.2 KB gzip;
  - the displacement at each surface node, in mm, as a fraction of the legend's 0.0842 mm.

  It is drawn in SolidWorks' default rainbow (blue at 0, red at the maximum, hue 240 to 0).
  Nothing is deformed on stage, so no scale factor is shown. `provenance.json` beside the
  asset describes it.
- **Drafting.** The torque is a circular arrow round the spline bore, where it went in. From
  this side the true circle is seen almost edge-on, so it is drawn as a drafting ellipse
  opened on the screen (0.38 of its width, and at least 16 px beyond the outline on each side).
  It is open behind the shaft: both ends stop just clear of the outline, and it ends in a
  filled head. Its direction is a drawing convention: in a linear analysis the
  sign does not change the magnitudes. The fixture is the drafting symbol for a fixed support
  (a base line and its hatch) beside the pinion joint's cross holes, which sit inside the
  pinion housing in this view.
- **Timing.** The camera lands in 1.5 s. The field then sweeps on from the fixed end to the
  loaded end over 0.9 s, the order in which displacement grows. It holds, then fades back
  to the plain shaft before the beat ends. Everything is a function of the tour time, so it is
  seek-exact and reversible. Reduced motion shows the beat whole and still.
- **Not claimed.** The page shows no stress value and no material, and does not say where
  the smallest factor of safety in the model is.

## Clearance gate

- **Command:** `node tools/model-tour/clearance.cjs [--out <dir>]`.
- **Method:** a triangle–triangle check over R1 at w ∈ [−45°, +45°] in 0.05° steps
  (1,801 poses). The mechanism has one degree of freedom, so this covers every pose the
  tour can show.
- **Pass condition:**
  - no new contact against the neutral pose, with a 0.05 mm coaxial-fit tolerance;
  - the joint-1 fork overlap no deeper than under the live rig.
- **Result (2026-12-03):** pass at ±45°.
  - 0 new contacts.
  - The tolerance was not needed for any new pair.
  - Joint-1 depth peaks at neutral: 1.0287 mm, the same as under R0.
  - Positive controls: rack-only contact from −1.100 in; a middle-shaft-only turn makes
    contact at 4°.
- **Evidence:** `releases/model-story-20261203/steering/build/clearance/clearance.json`.
