# Steering model tour: provenance and gate (2026-12-03; v2 2026-12-04)

`project-model-tour-20261204.js` (timeline, data, controls, the ported ripple model) and
`project-model-tour-render-20261204.js` (camera, pose, context veil, overlays, the ripple plots)
tell the Mk.8 steering project in eleven self-running beats on both detail pages (67.3 s). This
note records what the tour shows that is a simplification of the model or of the hardware.
None of it is badged on the page. The 2026-12-03 files (`project-model-tour-20261203.*`,
`assets/model-tour/steering-fea-20261203/`) stay in the repository, no longer referenced.

## v2 (2026-12-04) in short

- **One look in every beat.** The 2026-12-03 tour switched parts not under discussion to a live
  line drawing, so some beats looked like drawings and some like the shaded model. Now every beat
  is the shaded model: those parts stay shaded under an opaque white veil (60%) with a quiet
  outline (#8f99a2 at 35%); the subject is at full shade. The veil is opaque paper over the drawn
  frame, so nothing behind a dimmed part shows through (the model has no pinion, rack teeth or
  U-joint crosses to show). The site-wide arrival line drawing is unchanged.
- **Sharper.** The tour's canvas drew phones at 1.25 device pixels per CSS pixel (0.42 of a DPR 3
  screen; `studio-inspector.js` caps tier "low" at 1.25) and desktops at exactly 1. The tour now
  passes `tourPixelRatio` (the inspector's new `pixelRatio` option): the screen's density up to 3,
  and twice the density under DPR 1.5 (a 2x2 supersample), within about 6 MP of backing store.
  Every other stage keeps the inspector's caps. The plots and labels are SVG or drawn at the
  screen's density.
- **Captions stay about a quarter longer.** After each camera lands, each 2026-12-03 beat runs
  about 1.3 times as long, so its caption is on screen 1.25 times as long; camera moves are
  unchanged; wheel turns within a beat slow by the same factor.
- **Two new beats:** the U-joint ripple analysis (beat 6) and the shaft's von Mises stress (beat 8).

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
  (`mat_steel_part_20/21/22`) stay at full shade in every beat; nothing is sectioned, made
  see-through or dimmed.
- **The ball bearings are not in the package.** Leaders end on the cages.
- **The wheel is a bare plate.** It is never framed close. In beat 10 it is face-on at
  whole-assembly framing.
- **"M4" is never on a leader.** The modelled rack-clamp screws are consistent with
  1/4 in.

## On stage

- **Text.** Every title, line and label is the page's own words, from the field it
  names, except the FEA beats' numbers, which are `FEA_RESULT` (below), and the ripple plots'
  axis labels, which are the scripts' own (`RIPPLE`).
  `tools/room-tests/model-tour.test.mjs` checks each one against its source.
- **The one derived figure** is beat 10's travel mark, "0.5 in at 45° (4.0 in/rev)"
  (45/360 × 4.0 in). It is shown only phrased as following from the confirmed rate and
  is listed for the owner.
- **Dimensions are measured on the package:**
  - the 17.4 in clevis cross-hole axes, fitted numerically to 17.399 in;
  - both 27.5° bends, 27.500° between the fitted shaft axes;
  - the 55° between the input and output axes, 55.000°.

  The 55° arc sits where the input and output centre lines meet; they are coplanar.
- **Context veil (v2).** Parts not under discussion keep their shading under an opaque white veil
  (60% at full weight) with a quiet outline (#8f99a2 at 35%) at silhouettes and depth steps. The
  veil comes from a G-buffer of view normals, part ids and depth (the 2026-12-03 line drawing's
  pass, its fold pen dropped). It is opaque over the drawn frame, so hidden parts stay hidden.
  This is presentation; it makes no claim about who made which part.
- **Leader points** are source-space points on the named parts. A ray through each
  hold's leader dot hits the named part; the Chrome test checks all ten (the ripple beat has
  none) at 1440x900, and the release checks check them at 320, 390, 768, 1024, 1280 and 1440.

## The U-joint ripple beat (beat 6, added 2026-12-04)

- **Source.** The owner's MATLAB live scripts `Steering_Model.mlx` (the 3D figure
  `surf(BB2, BB1, ripple_pp)`: the peak-to-peak speed-ratio ripple of the double U-joint against both
  bend angles, beta1 and beta2 over 0:2:40 degrees, at a yoke phasing gamma of 3 degrees,
  `view(135, 25)`) and `Current_Steer.mlx` (the speed ratio w_out / w_in against the input angle for
  the 3 degree misalignment / 3 degree phasing case: beta1 27.5, beta2 30.5, gamma 3). The scripts
  stay private; only derived numbers are here.
- **The port.** `speedRatio` and `ripplePeakToPeak` in the tour module are the scripts' math line for
  line: the input sweep `linspace(-170, 170, 3001)`, `atan2` for each joint, MATLAB's `unwrap` and
  `gradient`. MATLAB R2025b ran a copy of the scripts' code on 2026-12-04; `ripple-reference.json`
  holds its output (the 21 x 21 surface, the sensitivity curve every tenth sample, five design points)
  and the room test checks the port against it (largest difference 3.4e-13). `RIPPLE.grid` holds the
  surface to 1e-6 so the page does not recompute it (160 ms in Node).
- **On stage.** The model takes the goal beat's three-quarter view, beside a panel with the two
  plots, redrawn at the screen's resolution (not the figures' images): the surface (parula on its
  height, lit by a headlight with MATLAB's default material, back planes gridded every 10 degrees),
  with a dot at the sensitivity case (beta1 27.5, beta2 30.5; its height, 0.0645, is the trace's
  peak-to-peak); and the trace of that case over the script's input sweep, with a dashed line at 1
  labelled "Ideal pair" (matched, in-phase bends: no ripple). As the wheel turns 0, -45, +45, 0 the
  trace darkens over the span of input angles swept so far and its dot sits at the wheel's angle,
  seek-exact.
- **Conventions and mismatches (recorded, not reconciled).**
  - The input angle on the trace is the wheel angle. The scripts' theta_in = 0 is their joint
    reference; the CAD's yoke phase is not measured (the tour's own rig assumes a nominal 49.6
    degrees, which would put the wheel's straight-ahead at theta_in = -40.4 degrees).
  - The model on stage is the ideal paired-joint rig: matched 27.5 degree bends in phase, so its
    pinion turns exactly with the wheel (no ripple). The plots are the script's gamma = 3 degree
    surface and the 3/3 degree sensitivity case. "Ideal pair" is the model's own case.
  - Matched 27.5 degree bends at gamma 3 still ripple (0.0252 peak-to-peak); only gamma 0 cancels.
  - The page's "1.032 maximum speed ratio" is the script's maximum, 1.03277, cut to three decimals
    (rounded it is 1.033). No three-decimal readout is on stage.
  - `Steering_Model.mlx`'s own single-case plots use beta 22.5 / 22.5, not 27.5. 27.5 is not on the
    2 degree grid (the surface's dot sits between nodes; its height is computed exactly).
  - The gallery's ripple surface image (`assets/fsae-mk8-live-5.webp`) is the gamma 1 degree surface;
    the saved script and the tour use gamma 3 degrees.
- **Text.** The caption is the page's own words (the check row's model and its sensitivity clause,
  tag "Calculated"; on narrow stages the supplement's label "Misalignment sensitivity"); the plot
  labels are the scripts' axes. No leader: the words are about the plots.

## The FEA beats (beats 7 and 8; displacement 2026-12-03, von Mises 2026-12-04)

- **What is shown.** A linear static analysis of the lower steering shaft: the owner's saved
  SolidWorks Simulation study of this part, rerun on 2026-12-03 on the final shaft geometry
  at 100 N·m. The owner chose these numbers for the page on 2026-12-03: 100 N·m, a factor of
  safety of 2.1 on the shaft section, and 0.0842 mm maximum displacement.
  - Beat 7, "Steering shaft in torsion": "At 100 N·m: maximum displacement 0.0842 mm."; legend
    "Displacement (mm)", 0 to 0.0842.
  - Beat 8, "Von Mises stress at 100 N·m", the same view: "Factor of safety 2.1 on the shaft
    section; the peak is at the fixed cross holes, where the model is held." (stacked layouts:
    "Factor of safety 2.1 on the shaft section."); legend "Von Mises stress (MPa)", 0 to 272. The
    stress wipes over the displacement from the fixed end; the leader goes to the hottest node on the
    camera's side, at the edge of the upper fixed cross hole.
  - Torque label "100 N·m" and the "Fixed" symbol through both beats; evidence tag "FEA".
  - `FEA_RESULT` holds the numbers; the room test checks every string against it.

  It is an analysis, not a test: nothing was loaded on the car to make it.
- **Where the factor of safety holds.** 2.1 is the shaft section's, away from the fixed
  cross holes, and the caption says "on the shaft section". The edges of the fixed cross
  holes, where the model is held, are where the stress plot peaks; the stress caption says so,
  and gives no factor of safety there.
- **Which part.** Only the lower shaft's CAD (8-CP01-P11) holds a Simulation study
  ("Static 1"). Its spline bore at the U-joint end and its two cross holes at the pinion
  make it the analysed shaft, `mat_steel_part_11`. In these beats it is at full shade and every
  other part is dimmed, except the housings, which stay at full shade as in every beat.
- **The study.** Its saved load and fixture faces no longer resolve, so it was rebuilt on the
  final CAD as saved: torque about the shaft axis on the spline bore, fixed at the two cross
  holes of the pinion joint, the saved mesh settings (21,027 elements, 33,143 nodes);
  SolidWorks Simulation 2025, linear static. The bore as the loaded face is inferred. The
  study's other inputs are kept with the release evidence, outside the site.
- **The fields on stage** are the rerun's own. `fea-field.py` registers the FE surface to the tour
  model (STL surface to FE surface: median 0.019 mm, max 0.30 mm) and writes
  `assets/model-tour/steering-fea-20261204/lower-shaft-field.bin.gz` (56.7 KB gzip):
  - 2,906 vertices and 5,022 triangles;
  - the displacement at each surface node, in mm, as a fraction of the legend's 0.0842 mm
    (positions, normals, indices and this field byte-identical to the 2026-12-03 asset);
  - the von Mises stress: SolidWorks' element values averaged at each surface corner node, as a
    fraction of the legend's 272 MPa, the averaged field's own surface maximum (272.1 MPa) to the
    MPa. The scale is not clipped below it. That maximum is at the edge of the upper fixed cross
    hole, where the study holds the shaft: an effect of the restraint, not of the section. The plain
    shaft section reads about 118 MPa (green). SolidWorks' own nodal plot of the same run peaks
    higher at that edge (396.3 MPa; element maximum 303.3 MPa): a different averaging of the same
    results, recorded in `provenance.json`.

  Both are drawn in SolidWorks' default rainbow (blue at 0, red at the maximum, hue 240 to 0).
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
- **Timing.** The camera lands in 1.5 s. The displacement then sweeps on from the fixed end to
  the loaded end over 1.15 s, the order in which displacement grows, and holds; in beat 8 the
  stress wipes over it the same way (0.9 s), holds, and fades back to the plain shaft before the
  beat ends. Everything is a function of the tour time, so it is seek-exact and reversible.
  Reduced motion shows each beat whole and still.
- **Not claimed.** The page names no material and gives no factor of safety at the fixed cross
  holes. A reader who knows a yield strength could read the 272 MPa top of the stress legend
  against the factor of safety; the caption says the peak is where the model is held.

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
