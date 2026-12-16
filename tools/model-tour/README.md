# Model tours: provenance and gates (steering 2026-12-03, v2 2026-12-04; shared engine and vine robot: files dated 20261205, built 2026-12-04)

## The shared engine (files dated 20261205)

- **Files.** `project-model-tour-20261205.js` is the engine (timeline, captions, controls, the
  per-project registry `TOUR_MODULES`); `project-model-tour-render-20261205.js` the renderer (camera,
  veil, leaders, drafting, FEA fields, plot panels); `project-model-tour-20261205.css` the sheet. Each
  tour is a data module: `project-model-tour-steering-20261205.js` (the v2 tour, moved: its beats, rig,
  FEA numbers and ripple port are the 2026-12-04 module's) and `project-model-tour-vineRobot-20261205.js`.
  The 2026-12-04 files stay in the repository unreferenced; the room test uses the old module as an
  oracle (the steering timeline, words, poses, veils, fields and traces are equal at every 13 ms).
- **Opt-in.** A project has a tour only if it is in `TOUR_MODULES` and in case-study.js `TOUR_PROJECTS`
  (id, steps, subject, cover footprint). `case-study.html` runs the live model only there (and for
  steering, as before); every other project keeps its frames and pinned story. `?story=classic` still
  gives a tour project its pinned story (vineRobot's with frames, as at b01d83d8).
- **Pose channels.** A beat's `pose` keys drive the primary channel (steering's wheel, through its rig);
  `channels` drives named ones. vineRobot v1 seeked the model's own published motion through its `growth` channel (`studio-inspector.js`
  `seekMotion`, opt-in); v2 uses a rig with named channels instead (`rig.channels`; below).
  A tour posed by its source motion declares it needs it (`motion.required`): the tour is not ready
  (no clock, Play or step marks) until the model is on screen and the motion is in, so it never plays
  without it. Meanwhile the still model stands at frame 0 with the controls disabled, as before the model
  is shown. If the motion request fails, or the motion has not arrived `MOTION_CAP` (60 s, counted while
  the page is visible) after the model is on screen, the tour gives up for good (`fail('motion')`): the
  page drops the live model (`project-case-3d.js`, `case-tour-static`) and the section shows the cover and
  the steps as text, as without WebGL. 60 s is the 8.08 MB motion at about 1.1 Mbps.
- **Meshes.** A tour page asks the inspector to keep every part its own mesh (`batchParts: false`; steering
  always was); other stages batch as before.
- **Plot panels.** `camera.panel` is `ripple` (steering's MATLAB plots, unchanged) or `figures` (published
  images shown whole, each under its page caption).

## The vine robot tour, v2 (files dated 20261205; built 2026-12-04)

Candidate record: `releases/model-tours-all-20261204/vine-v2/candidate-record.json` (decisions, evidence table,
sizes, tests). Every choice is an agent decision; the owner has not seen v2. v1 (8 beats, 53.85 s, the
published growth motion; `releases/model-tours-all-20261204/engine/`) is replaced by it.

- **Nine beats, 83.3 s** (82.8 s until fix2, 2026-12-04: the Iteration beat is 0.5 s longer)**:** Result (the circular body everts), Goal, Requirements (the body returns after the
  words), Build (the exploded view, six parts named), Iteration (the reinforcement drops away: the pail on its
  own for the first vessel's 1.2 psi test), Analysis (the reinforcement rises back; the FEA field on it),
  Decisions (the circular converter out, the three-partition converter in, its body everts), Validation (the
  stick-reinforced converter in, its body everts; after the words the circular converter goes back on),
  Status (home: frame 0). Titles, lines, tags and labels are the page's own words from the fields they name.
- **No published motion.** The tour poses the model with a rig of rigid moves (`VINE_RIG`: channels explode,
  cage, swap 0-3, grow) and generates the three bodies, their rods and two converters as plain arrays in the
  data module (the renderer builds them as parts: veil, leaders and framing address them by name).
  `TOUR.sourceMotion = false`: `studio-inspector.js` (new opt-in `sourceMotion`) never fetches the 8.08 MB
  `motion.8bedc103188fd7b2.bin.gz`; the stub's first pose still comes with the 183 KB initial motion. Measured
  locally (no-store server without text compression, load to 1.5 s after the tour starts, page-level bytes):
  5.37 MB at 1440 and 5.27 MB at 390, against 12.88 / 12.78 MB for v1 on the same server. With Vercel's brotli
  that is roughly 2.5 MB against v1's 10.07 MB (estimate, not measured). The FEA field (0.52 MB) loads with
  the tour on every visit.
- **Bodies: what is data and what is schematic** (source units: 0.00661 per mm, the reinforcement FE surface
  fitted to the package's plates; the plates' recorded sizes agree within 1 %):
  - circular: 105 mm across (the trial log's unloaded height); it leaves the coupler at the published stub's
    radius and opens to 105 mm over the first 12 % of its growth. Perimeter 330 mm.
  - three-chamber partitioned: 80 mm across (trial log), two internal walls forming three chambers (the paper
    draft and the poster). Lobes of 40 mm radius, centres 40 mm apart: the equal-pressure, equal-wall-tension
    geometry (seams at 120 degrees), which makes it 160 mm long, the owner's Converter_3partition collar
    (6.25 x 3.5 in outside, 5.75 x 3 in inside, R0.39 in; read from the part file's own feature table, no
    SolidWorks session). Perimeter 419 mm. The lobe spacing is schematic. Heat-sealed seams drawn as light
    lines where the lobes meet (the photograph's white lines).
  - stick-reinforced: 82 mm across (trial log); a flat section with rounded edges whose perimeter is set at
    the vessel's 571 mm limit (238.7 mm tall), close to the photograph; bamboo rods 6 mm across (the material
    test's 5.79-6.33 mm diameters) on both flat faces, every 25 mm, as long as the flat face. Height, rod
    spacing, length and the second face are schematic.
  - every body's everted length (2.4 units, 363 mm) and its rounded tip are display only (the specimens'
    lengths are not recorded); no pressure, speed or travel is claimed.
  - how a body comes out (fix2, 2026-12-04; until then each body appeared and left as a full dark section in
    one frame, and the partitioned body's seams met at its apex as an X): the partitioned and stick-reinforced
    bodies leave their collar's mouth as a small dome on its axis (their tip-length shape scaled about the
    mouth's centre, rods included) until they are as long as their rounded tip, then evert as before; the
    circular body takes over from the published stub in the stub's own shape (measured on its first pose:
    its wall at the stub's radius 0.165 units out of the coupler, its end rolled over 0.08 units into an
    inner return of radius 0.09 that runs back into the coupler, so its bore stays open) and unrolls into
    its dome over the first 12 % of its growth (ring by ring, the stub's shape eased to the body's); the
    mouth's section eases from the body's to the collar's as the body lengthens (it used to switch in one
    step). The seams stop where the rounded tip begins. Schematic, display only; the grown shapes are
    unchanged.
  - converters: the three-partition one is laid out as the circular CAD (0.2 in flange round the 10 x 5 in
    opening, a funnel, the 1.5 in collar; the package's converter is 0.4788 units deep) with the CAD collar;
    the stick-reinforced one has no CAD on file: a collar round its section with the same 0.25 in wall
    (schematic). Both seat on the outlet gasket's outer face. Not used (unreliable as final): the Jarbot's
    135 mm sticks and 20 mm spacing, and the June 5 in x 30 in circular prototype.
- **Exploded view** follows the owner's own exploded CAD (2026-07-21): lid, lid seal and motor up; converter,
  gasket and coupler out along the outlet axis. The reinforcement, the spool (seen through the open top) and
  the welded lid mount stay on the pail. fix2 (2026-12-04): the "Internal spool" label's anchor is on the
  spool's top face where it shows past the lifted lid seal (it was behind the seal at 1024-1440 px), and the
  "6061-T6 plates" label and the Status leader share an anchor on the side plate's solid band above its
  viewing cutouts (both were in a cutout: at 320 and 390 px the label's dot picked a printed foot). Found in
  Chrome (`releases/model-tours-all-20261204/vine-v2/fix2/d/tools/anchors.cjs`): the renderer's pick at the
  anchor returns the part within 0.005 units, and 3 px either side too, at every width the leader shows on
  both pages. Chrome test: `tools/hero-tests/model-tour-vineRobot-picks.test.cjs` (every leader and part
  label at every hold, six layouts: the named part, within 0.01 units of the anchor).
- **The first vessel (Iteration):** the reinforcement (plates, brackets, connectors, feet) drops straight
  down out of the stage and is hidden once out of it; the pail is the only part at full shade. Its lid and
  converter are the reinforced build's (the first build's differed); the words name the first vessel.
  fix2 (2026-12-04): the drop is 4.2 units (was 3.6, which left 0.7-8 px of some parts on the taller stage's
  bottom edge when they were hidden or shown again; measured in Chrome, both pages, 320-1440 px: the parts
  are off the stage at a drop of 3.53-3.61 units under the Iteration camera and 3.65-3.78 under the Analysis
  camera, 3.78 at 320 px with that beat's legend band); the words start at 2.7 s into the beat (was 2.2 s,
  while the reinforcement was still falling through the stage: it has left by 2.54 s at every width, on a
  1/60 s grid) and keep their 5.0 s, so the beat is 8.1 s.
  Chrome check: `tools/hero-tests/model-tour-vineRobot-picks.test.cjs` (every reinforcement part, both flips,
  six widths; and off the stage under the words).
- **Analysis.** The owner's saved study (Static 1, the plates with cutouts as built), its results as found,
  ship as `assets/model-tour/vineRobot-fea-20261205/reinforcement-field.bin.gz` (byte for byte the FEA run's
  "saved" asset, 516,642 B) with `provenance.json`; registered to the plates, brackets, connectors and feet
  (one similarity transform, scaled ICP; site to FE surface sub-mm except up to about 6.5 mm where the side
  plates and brackets were edited after the run). Drawn steering's way: swept up from the fixed bottom-plate
  edges, its displacement legend (0-1.475 mm), then the von Mises stress wiped over it (0-119.5 MPa,
  SolidWorks' nodal values), four plates' load arrows ("500 lbf per face") and the fixture ("Fixed"). No
  leader: the bottom plate's stress peak sits on the fixed edges (a restraint effect). The owner chose this
  study's numbers for the page (2026-12-04): the beat says "FEA at 500 lbf per face predicts 1.475 mm
  displacement and 119.5 MPa peak stress; it does not establish physical 5 psi containment.", and the page's
  FEA sentences, gallery captions and alt texts say the same (`tools/readability-tests/approved-edits-20261205.json`);
  the gallery's two FEA images are now the owner's own SolidWorks screenshots of that run
  (`assets/vine-fea-saved-20261205/`, lossless copies, unedited; the earlier solid-plate images stay in the
  repository, unreferenced). Agent wording: no material, yield margin or "outlet weakest" (the study has no
  outlet). The earlier 6.524 mm / 0.2339 GPa (an unsaved solid-plate run) remain only in two archived
  detailParagraphs (kept byte for byte). Not done: decimating the 36,302-vertex surface (the size is mostly
  positions and indices; it would need the fields resampled and re-checked).
- **A clean field (fix2/c, 2026-12-04; the shared renderer, see "Clean fields" under the steering FEA beats).**
  The parts' own blue no longer shows through the field (about 0.5 % of its area did, at the C-brackets' front
  ends and a foot edge, where the parts were edited after the run): each analysed part carries the field on its
  own surface (nearest node of the same part, by the asset's `partIndex`; 37 parts) under the FE surface, which
  is drawn 0.6 mm nearer the camera in depth (`FEA.field.lift`). The legend, loads and fixture are drawn only
  with the field (a field that fails or has not arrived leaves the reinforcement plain, with the caption). On
  narrow stages the camera keeps a band at the stage's top (`camera.legendBand`) for the legend (two rows: the
  title, then the bar with its ends beside it) and the load label (`phoneBand`), so neither stands over the
  model; and the caption keeps its whole sentence, "it does not establish physical 5 psi containment" included
  (four lines at 320 px, no overflow).
- **Gate:** `node tools/model-tour/clearance-motion.cjs --rig` (below).

## Clearance gate (the vine tour's rig, `--rig`)

- **Method:** the tour's rig at every 1/30 s of tour time and every channel key (745 distinct poses); the
  source parts at their first pose and the tour's own converters, bodies and rods; every pair of shown parts,
  BVH + the exact triangle-triangle test of `clearance.cjs`, placed by their rigid offsets. Pass: no pair
  touches that did not touch at frame 0 (the assembled CAD has 67 seated contacts), except the listed
  attachments (a body at its own collar or coupler; the rods bonded on their body).
- **Result (2026-12-04):** pass, 0 new contacts. Positive controls: the reinforcement shifted 0.06 units toward
  the pail touches it (13 new pairs); the grown stick-reinforced body pushed 0.6 units back into the outlet
  touches (4). Evidence: `releases/model-tours-all-20261204/vine-v2/_out/clearance/`.
- **Rerun (fix2, 2026-12-04; the 4.2-unit drop, the 83.3 s timeline, the bodies' new start):** pass, 745 poses,
  0 failures, the same 67 seated contacts and the same four new pairs, all listed attachments; both positive
  controls touch (13 and 4). Evidence: `releases/model-tours-all-20261204/vine-v2/fix2/d/out/clearance/`.
- The published-motion mode (`--project vineRobot`, v1's gate) still runs and still passes; v2 does not use it.

# Steering model tour: provenance and gate (2026-12-03; v2 2026-12-04)

`project-model-tour-20261204.js` (timeline, data, controls, the ported ripple model) and
`project-model-tour-render-20261204.js` (camera, pose, context veil, overlays, the ripple plots)
(since 2026-12-04 the shared engine above and `project-model-tour-steering-20261205.js`) tell the Mk.8 steering project in eleven self-running beats on both detail pages (67.3 s). This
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
  other part is dimmed, except the housings, which stay at full shade as in every beat; the parts
  standing in front of the shaft leave the stage (since fix2/c, "Clean fields" below).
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

### Clean fields (fix2/c, 2026-12-04; the shared renderer, both tours)

- **What was wrong.** The owner reported grey patches over the shaft's field. Two causes:
  - *Inside the coloured band:* the field is the FE mesh's own surface, a different tessellation of the
    part than the site's STL (on the shaft up to 0.30 mm off it; on the vine's plates and brackets up to
    about 6.5 mm where they were edited after the run). It was drawn over the part with a depth test and a
    polygon offset of a few depth units, micrometres here, so wherever the STL lay outside the FE surface
    (a vertex line along the shaft, facets at its shoulders and in the cross holes) the part won and its
    own grey (on the vine, its blue) showed through. The FE mesh itself has no holes (welded, both assets
    are closed; `releases/.../fix2/c/out/topology-*.json`).
  - *Across it:* the parts round the shaft in this view (the upper yoke over the loaded end, the clamp
    collar and its screws, the magnet mount and magnet, the bearing cage's printed parts, and five small
    steel parts identified only by where they sit on the collar and cage) stood in front of it, veiled white.
- **What the renderer does now.** The FE surface is drawn nearer the camera in depth only (its picture does
  not move; `field.lift`: steering 0.4 mm, vine 0.6 mm), and under it each analysed part's own surface
  carries the field (a skin: every vertex takes the value of the nearest FE node of that part; steering 1
  part, 1,468 vertices, nearest nodes within 1.4 mm; vine 37 parts, 36,582 vertices, nearest nodes within
  13.4 mm, 9.2 mm at the worst part's 99th percentile). Where a part still stands outside the lifted surface
  (silhouettes, the vine's edited ends), the skin's colour shows, never the part's. Both follow the same
  sweep, wipe and fade. Built once when the field arrives (5 ms steering, 47 ms vine, desktop Chrome).
- **What leaves the stage.** In the steering FEA beats, the parts in front of the shaft
  (`FEA_CLEAR`, 18 parts, found by casting rays through the shaft at every stage width) fade out as the
  displacement beat's camera lands (0.5-1.3 s) and come back as the stress beat's field fades (5.3-5.65 s),
  veiled as they fade, so every other beat is unchanged. The pinion and rack housings stay at full shade,
  as in every beat (they cover only the shaft's end where it enters the pinion joint). The field is never
  drawn on a part that was not analysed.
- **Only with the field.** The legend, torque, fixture and load arrows are drawn only once the field is on
  stage; a field that fails or has not arrived leaves the part plain with its caption.
- **Narrow stages.** The legend is two rows (the title; the bar with its ends beside it).
- **Measured** (`releases/.../fix2/c/c-record.json`): inside the analysed parts' silhouette at the holds,
  device pixels that are grey or white or unchanged from the frame before the field: steering, 2000 x 1100
  DPR 2, 1,366 of 83,680 before, 0 of 116,156 after (the interior grows because nothing covers the shaft
  now); every width and both pages 0 to 12 after. Vine (the verifier's own measure, 1440 DPR 2): 3,917
  part-blue pixels before, 0 after.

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

# Steering tour, v3 (files dated 20261215, built 2026-12-15): a second chapter, "How it was made", and fixes

The steering tour now has two chapters on one stage: **Design** (the eleven beats above, 67.85 s) and
**How it was made** (five beats, 53.8 s; the whole tour 121.65 s). The step row shows one chapter's steps at a
time with a chapter switch ("Design", "How it was made") before them; Replay starts at the first chapter, the
tour does not loop, and every Design beat is the 2026-12-05 one except the fixes listed at the end of this
section. `tools/room-tests/model-tour.test.mjs` compares the Design chapter with the 2026-12-05 module at every
13 ms of each beat; `tools/room-tests/model-tour-made.test.mjs` covers the second chapter.

## The words

Each making beat's title and line is a line of the page's own supplement section "How it was made"
(`case-study-supplements.js`, `caseStudySupplements.steering.sections[4]`, new on 2026-12-15; the tour's copy is
`MADE_TEXT`, and the room test checks they are equal). The five lines and their sources:

| Beat | Label / value | Source |
|---|---|---|
| Lathe | "Lower steering shaft, turned" / "Turned to its 22 mm and 19.05 mm diameters and bored at both ends." | the owner's request (the lower shaft on the lathe); CAD of `mat_steel_part_11` (the turned profile read off the mesh; a bore at each end, 15.875 mm and 12.827 mm) |
| Mill | "Lower steering shaft, milled" / "Four flats and two 4.05 mm cross holes, machined on the mill." | the owner's request (the lower shaft on the mill); CAD (four flats 19.99 mm across). The hole size is the owner's as-built dimension (2026-12-15: the real holes are 4.05 mm, a snug fit on the M4 screws); the CAD, the published mesh and the mill beat's drawn holes say 5.05 mm. Until 2026-12-15 the line said "5.05 mm", the CAD's number. That the holes too were made on the mill is inferred |
| Lathe | "Upper bearing cage, turned" / "Turned from 3 in rod, with both bearing seats bored to 1.625 in." | the owner's request (the upper bearing cage on the lathe); the order sheet's 3 in rod for the upper bearing cage (that the cage was cut from that rod is inferred from the order's stated purpose); CAD seats 41.275 mm = 1.625 in |
| TIG | "Splined inserts, TIG-welded" / "Welded into both ends of the shaft between the U-joints." | the published U-joint photo (`assets/linkedin-u-joint.webp`: a bead at each end of that shaft); the owner's request (TIG welds of the steering shafts to their splined joints) |
| TIG | "Rack mounts, TIG-welded" / "Cut from 3/16 in plate, then TIG-welded." | the order sheet's 3/16 in plate for the steering rack mount, CAD 4.699 mm; the owner's request (the rack mount TIG-welded). "Rack mounts" here are the plate tabs, not the rack mounts bought with the rack |

Clauses that rested only on a plan or a slide were left out (2026-12-15, at release): how the plate was cut, and a
weld at the top of the lower shaft (the published column photo is too coarse there to show a bead or its absence).
No line names a material, says who did the work, or uses "every".
The step labels ("Lathe", "Mill", "TIG") are the processes the lines name. No number on stage is new: each is in
the line above it.

## What is schematic

Everything the chapter adds is built in `project-model-tour-steering-20261215.js` (`MADE_PROCEDURAL`) and drawn
as parts of the model, in plain colours (greys, a warm off-white cup, a dark torch head; no emissive material,
no blue, no glow; the arc is a 0.9 mm warm-white point). It is hidden at rest: with every chapter channel at 0
(the whole Design chapter, exploring, the tour's end) the stage is the published model.

- **The geometry the parts end as is the published model's.** The turned profiles were read off the meshes
  (axis frames fitted to the rings of `mat_steel_part_11` and `mat_steel_part_15`). The room test measures the
  last state against the published parts: the cage's turned bar within 0.002 mm of every vertex of
  `mat_steel_part_15` (measured 0.0009 mm); the shaft's within 0.002 mm of every vertex of `mat_steel_part_11`
  but the cross holes' rims on the flats (s 9.5-21.5 mm, inside r 10.35 mm), which the mill makes next. Then
  the stock gives way to the published part.
- **Stock.** The shaft from a 25.4 mm bar, 147 mm long (the order sheet lists 1 in round bar for the steering
  shafts; that this bar is the one is inferred). The cage from a 76.2 mm (3 in) bar, 43 mm long (its length is
  schematic).
- **Order of operations, tools and work holding: inferred, not recorded.**
  - Shaft, lathe: held by its pinion end in a three-jaw chuck; face the top end; turn the 22 mm outside; turn the
    19.05 mm outside with its cone; drill the top bore (12.83 mm); turned end for end into a second chuck; face
    the pinion end to length; bore it (15.87 mm) with its entry chamfer. Seven operations, the chuck change
    among them.
  - Shaft, mill: the published shaft indexed a quarter turn at a time under a 12 mm end mill (each flat faces
    the cutter in turn: 0, 90, 180, 270 degrees), then two holes drilled through opposite flats (the second
    after one more quarter turn, shown as the full turn back to 0). The material the cutter takes is drawn back
    on as caps and plugs that shrink as it cuts.
  - Cage, lathe: held by one end; face; turn the 48.26 mm outside with its chamfer; drill through; bore the first
    bearing seat; the part is turned round (180 degrees through its middle, the chucks out meanwhile); face the
    other end to length; bore the second seat; chamfer that end; turned back.
  - The tools are schematic solids (the tooling is not recorded): a square-shank turning tool and a boring bar,
    each with a dark insert at its cutting end (coloured per vertex); a twist drill (two flutes, 30-degree helix,
    118-degree point) and a four-flute end mill (flat face), their flutes cut into the plain cylinder of their
    radius, so a fluted tool never reaches past where the plain one did. The chucks are a body and three jaws,
    turning slowly (0.35 turns a unit of their channel; the stock is round, so only the jaws show it). No machine,
    vice, coolant, chips or spindle speed is shown.
- **Welds.**
  - Splined inserts: two seams, where the shaft's end face meets its insert's neck at both ends of the shaft
    between the U-joints (`mat_steel_part_12`, at s = ±25.72 mm from its middle), the beads the published U-joint
    photo shows. The lower shaft's insert and the upper shaft's insert (`mat_steel_part_9`) are not shown welded:
    no as-built record shows those joints welded. The lower shaft stays on the stage beside the welded shaft, as it
    sits in the column. A fillet bead in the corner (legs 2.25 by 2.35 mm, schematic), its crown rippling 28 times
    round a seam; each seam takes 3.15 s of the beat.
  - Rack mount: the two T-joints under its top plate, where each side tab's inner face meets the plate, 31.75 mm
    each; a fillet bead with 3 mm legs (schematic), 16 ripples a seam. The mount's outer seams and its joint to
    the chassis are not shown (plan step 7 welds it to the chassis; the chassis is not in the model).
  - Each bead is laid from its start along its seam as the channel runs: 160 stations fixed along the seam,
    those past the front waiting at it, so a laid stretch never moves (tested). One seam at a time.
  - The torch: a tungsten, a ceramic cup and a dark head (no handle, no cable, no filler rod), leaning into the
    joint about 23 degrees back from the direction of travel on the mount (a push angle), 2 mm back from the
    arc's point; it comes in, lays its seam, and backs off. The arc's point is 0.9 mm out of the joint's corner
    along both legs, inside the bead as it is laid. Filler, amperage, gas and who welded are not stated anywhere
    the tour draws from.
- **Leaders.** The mill beat's ends on a flat beside the first cross hole; the welds' on the last-laid bead's
  crown, drawn only once that bead is laid and the torch has gone. The two lathe beats have none (the bar is the
  only thing on the stage, and a line to it would cross the chuck).
- **Cameras.** Lathe beats square to the axis, a little from below (the turned profile reads as a silhouette;
  the up-facing faces would mirror the room's ceiling light); the cage into its bore from a little above; the
  mill close on the pinion end (the rest of the shaft runs off the stage); the inserts along the column; the
  rack mount from below its top plate. The last beat returns to the cover framing before the end.
- **Fix found by the clearance check (2026-12-15).** The insert seams' arc point was first set with the
  mount's numbers read as a radius (0.9 mm from the shaft's axis), which put the tungsten inside the shaft; the
  check found it (201 failing poses), and the point is now in the bead's section (the arc at r 7.71-9.3 mm, the
  tungsten's tip above the crown, both tested).

## Clearance gate (the making chapter, `--made`)

- **Command:** `node tools/model-tour/clearance-motion.cjs --made [--out <dir>]`.
- **Method:** the steering rig's pose (`STEERING_RIG.pose`, the wheel and the five chapter channels) at every
  1/30 s of the second chapter and at every channel key and every part-clearing key (±0.1 ms), repeated poses
  skipped; the model's parts as the renderer shows them (each beat's `clear` list, re-implemented), and the
  chapter's own stock, chucks, tools, beads, torch and arc; every pair of shown parts, BVH plus the exact
  triangle-triangle test of `clearance.cjs`. Pass: no pair touches that did not touch in the assembled model at
  rest (rigid parts of one group skipped), except the listed working contacts: a chuck's jaws on the bar; the
  bar on the part it becomes (it is drawn over it); a tool on the bar it cuts; the mill's caps and plugs, cutter
  and drill on the shaft; a bead on the parts it joins; the arc in its bead.
- **Result (2026-12-15, rerun at release with the two insert seams):** pass, 1,191 poses, 0 failures, no other new
  contact. The working contacts seen, in poses: chucks on bars 99-162; turning tools 9-35, drills 3-7, boring bars
  8-10; the mill's caps and plugs on the shaft 262, the cutter on them 25 and on the shaft 48, the drill 0; the
  insert beads on the inserts (`mat_steel_part_7` 89, `mat_steel_part_10` 182; on `mat_steel_part_12` 0: its end face is coplanar with the bead's flat leg
  within 0.001 mm, below the exact test's tolerance); the mount beads on the mount 143; the arc in a bead 56-86 and
  never on the torch (a 1.1 mm gap). Positive controls: the torch moved onto the laid stretch of the last insert
  bead touches it and `mat_steel_part_7` (2 new pairs); the lathe's turning tool moved into its chuck touches it (1).
  Evidence: `releases/steering-made-20261215/verify/_out/clearance-made/clearance-made-steering.json` (the
  candidate's three-seam run: `releases/steering-tour-v3-20261214/build/_out/clearance-made/`).

## Fixes to the Design chapter (2026-12-15)

- **Captions (T2):** every caption is on screen at least 4.3 s and 0.18 s a word (title, line and evidence,
  the longer of the wide and narrow wording). Result 6.2 s (was 5.95), its line from 1.55 s; Goal, Requirements
  and Build lines from about 0.8 s; the stress beat 6.05 s (was 5.75), its line to 5.4 s. The chapter is 0.55 s longer.
- **FEA beats (T3):** the parts the first list left floating once the upper yoke had gone also fade (the lower
  joint's yoke, the middle shaft with its yokes and inserts, the support arm and its two screws), and the pinion
  housing seen through the shaft's upper cross hole fades with them (the grey dot in the hole). The rack and
  rack housings stay.
- **Framing (T6):** the Result beat frames the rack too, the U-joint angle beat the wheel's plate, the phasing
  beat has a wider margin (1.12): nothing the caption names runs off the stage's edge.
- **Phone leaders (T7):** a beat may route its narrow-stage leader round the model (`leader.phone`) rather than
  straight up through it; chosen per beat by scoring the stage pixels the line crosses at 320, 390 and 768.
- **Travel label (T8):** beat 10's travel mark and rate at 12.5 px, kept inside the stage 10 px from its sides.

# Steering tour, v4 (files dated 20261216, built 2026-12-15): the fatigue estimate

The Design chapter gains a twelfth beat after the von Mises stress: **Fatigue** (10.2 s; the chapter 78.05 s, the
whole tour 131.85 s, 17 beats). The engine, renderer, styles and the two tour modules were copied to new files dated
20261216 (the 20261215 files stay in the repository, no longer referenced); apart from the fatigue beat and what it
needs, the steering tour is the 2026-12-15 one, and the vine robot's module differs only in its import line.
`tools/room-tests/model-tour.test.mjs` still compares every other Design beat with the 2026-12-04 module (the beats
after the fatigue beat take camera keys one higher); `tools/room-tests/model-tour-fatigue.test.mjs` covers the new beat.

The owner's words for it (2026-12-14 and 2026-12-15, the only owner authority; every other choice below is an agent's):
a fatigue animation, a minimum fatigue life contour plot, based on the number of corners; the Michigan 2024
course, as in the brake simulation; 22 km endurance, one fully reversed cycle per corner; 100 N·m for the fatigue
analysis, the bottom M4 screw holes expected to fatigue first; the screws are grade 12.9, so the screws' fatigue is
to be done, and the shaft may be written as predicted infinite life; use fastener fatigue data, the screws pass through
the shaft with a nylon lock nut on the other side, the torque is not remembered and a reasonable one may be assumed;
and, shown about 4.7 and 6.0 endurances, take 5 events for the fatigue animation and release it. (English renderings
of the owner's Chinese; the originals are quoted in `AGENT_HANDOFF.md`, 2026-12-15.)

## The words

The beat's title, line and evidence are the page's own supplement section "Fatigue estimate"
(`case-study-supplements.js`, `caseStudySupplements.steering.sections[5]`, new on 2026-12-15; readability fixture
`tools/readability-tests/approved-edits-20261215-fatigue.json`). The five items and their sources:

| Item | Value | Source |
|---|---|---|
| Load case | "±100 N·m, fully reversed once per corner: 279 cycles per 22 km endurance event on the Michigan 2024 course (1,260 m lap, 16 corners)." | the owner (100 N·m; one reversal per corner; 22 km; the Michigan 2024 course of the brake simulation); the lap and its 16 corners from that simulation's track; 22 km = 17 laps and 7 corners = 279 cycles (agent arithmetic) |
| Life | "About 5 endurance events for the two M4 class 12.9 cross screws, from fastener fatigue data; infinite life predicted in the plain shaft section." | the owner ("about 5", class 12.9, fastener data, "predicted infinite life" for the shaft); the agents' estimate gave 4.73 and 6.00 endurance events for the two screws (below) |
| Numbers | "Screws: on the order of 10³ cycles. Plain shaft section: 127.6 MPa alternating (von Mises)." | the estimate (1,320 and 1,675 cycles); √3·16T/(πd³) on the plain Ø19.05 mm section at 100 N·m (a von Mises equivalent of the torsional shear) |
| Screw fit | "Each passes through the shaft, with a nylon lock nut on the far side." | the owner |
| Basis | "An estimate, not a test. It assumes the screws bear snugly in their holes; the tightening torque is not known and was assumed; the 100 N·m case is twice the 50 N·m design load." | the analysis' assumptions; the owner (the torque not remembered, an assumed value allowed); the page's 50 N·m calculated design load |

The independent verifier reworded two items of the candidate: the basis item said "An estimate, not a test: no part
was fatigue-tested ... a tightening torque that was not recorded", and no record or owner statement says no part was
ever fatigue-tested (the owner said only that he does not remember the torque); the numbers item now says the shaft's
127.6 MPa is a von Mises equivalent.

On stage: the title is the load case's first clause ("±100 N·m, fully reversed once per corner"; narrow stages
"±100 N·m, fully reversed"), the line is the life item (narrow stages: its first clause, "About 5 endurance events
for the two M4 class 12.9 cross screws"), the evidence "Estimate" (the basis item's word), the eyebrow "Fatigue".
The legend reads "Von Mises stress (MPa)", "0" and "1,100+". No line names a material, says which screw fails first,
or states a pass or fail; the page's factor of safety 2.1 is not restated or changed.

## What the beat shows, and what is schematic

- **The two cross screws are not in the CAD.** They are drawn (`FATIGUE_PROCEDURAL` in
  `project-model-tour-steering-20261216.js`): each a socket head cap screw (head 7 mm across, 4 mm high, 3 mm hex
  socket), a shank drawn 3.8 mm across, and a nylon-insert lock nut (7 mm across flats, 5.05 mm high with its
  collar) on the far flat, the screw's end 4.9 mm past it (an M4 x 30). Head and nut sizes, the length, the finish
  (dark screws, light grey nuts, white nylon) and which side the heads are on are schematic; the heads are on the
  camera's side. Each sits on the fitted axis of its field surface (below): 0.02 to 0.03 mm from the shaft's axis,
  within 0.9 degrees of the CAD cross hole's axis. On the published shaft the shanks clear the 5.05 mm holes' walls
  by 0.5 mm (the CAD's holes; the real part's are 4.05 mm, a snug fit, per the owner on 2026-12-15, and the drawn
  shaft still follows the CAD), and the head and nut sit on the flats within 0.011 mm (measured; the room test allows 0.05 mm into the flat and 0.15 mm short of it).
- **The colour is the static von Mises stress on the screws, not a life.** The asset
  `assets/model-tour/steering-fatigue-20261215/cross-screws-field.bin.gz` (75,878 B; 4,038 vertices, 7,812 triangles;
  the layout of the shaft's field asset with one field) holds the two screws' surfaces between the shaft's outer flats
  (plain 4.0 mm cylinders, no thread, head or nut) and the stress at each surface node of a SolidWorks static study at
  100 N·m with contact at the shaft's holes (the coarser of two meshes), divided by 1,100 MPa and clipped (the surface
  maximum is 1,170 MPa, so the legend ends "1,100+"). Because the load is fully reversed, the static stress at +100
  N·m is the amplitude. The peaks depend on the mesh (the finer mesh peaks at 1,747 and 1,965 MPa) and are not used
  for the life. Colouring by cycles (a "minimum fatigue life" plot) was not done: the life is an arithmetic estimate
  on nominal stresses, two numbers, not a field; the life is the caption's number. Its public provenance is the
  `provenance.json` beside the asset (derived numbers and assumptions only).
- **The life estimate (offline, not a SolidWorks fatigue study).** VDI 2230 Part 1 endurance values for threads
  rolled before heat treatment (70.1 MPa amplitude at 2 x 10^6 cycles, slope exponent 3, independent of preload;
  recalled from the standard, not read from it, and corroborated by a secondary source that also reports test lives
  2 to 4 times shorter than this line; the owner asked for fastener fatigue data, the data set is the agents' choice) on
  the nominal stress amplitude on the M4 stress area (8.78 mm²) at the shear plane between the shaft and the pinion's
  hollow shank inside it, bending and average shear combined (or the peak transverse shear where it governs), from the static
  contact study on the finer mesh: 1,320 and 1,675 cycles = 4.73 and 6.00 endurance events (4.67 to 6.12 across
  meshes and a bonded variant). A second data set (Shigley's ISO 12.9 rolled-thread endurance strength, Goodman for
  the assumed 3.0 N·m tightening torque) gives 1,000 cycles or fewer and 1,115 cycles. Every snug case lies between 1,000 cycles
  or fewer and about 4,600 (3.6 endurance events or fewer to 16.6; the cases the S-N data resolve span 4.0 to 16.6);
  a hand model of the joint gives 2.7 to 2.8. Below 10^4 cycles the S-N line is extrapolated; axial
  thread data are applied to bending and shear. With the CAD's 5.05 mm holes (a clearance fit) a hand model gives an
  elastic nominal stress on the stress area above the screws' tensile strength (the section would deform plastically
  in both directions on every cycle, at about 75 to 77 % of its full plastic moment) and no stress-life is claimed:
  the estimate assumes the screws bear snugly. Which screw is shorter-lived is not stated (with the clearance holes the analysis cannot rank them).
  (Added 2026-12-15, after the estimate: the owner says the real shaft's cross holes are 4.05 mm and a snug fit, so
  for the shaft's holes the snug-bearing premise now rests on the owner's statement rather than on an assumption. The
  analysis used 4.0 mm holes and was not rerun. The real pinion shank's hole size is still not known; the vendor
  model's is 3.175 mm.)
- **The shaft:** 127.6 MPa alternating (von Mises) on the plain section (the solid Ø19.05 mm neck), below the
  endurance limits estimated in the shaft analysis (estimated S-N curves, not tested), which are about 1.7 to 2.0
  times this stress across the two assumptions tried: "infinite life predicted", as the owner allowed. (The candidate
  said "a load factor of about 4 to 5" against the endurance limit; 4 to 5 is the ratio to the S-N strength at 279
  cycles, not to the endurance limit; corrected by the independent verifier.) Not assessed: the cross holes' edges
  (the shaft study's local peaks there are not converged) and the splined end, where the shaft is bored (r 6.41 mm)
  and the nominal von Mises stress at full torque is about 160 MPa. No shaft material is named on the page or in the
  public provenance.

## Staging

- **Camera:** along the bisector of the two screws' head directions, the shaft upright (no tilt: a tilt along the
  shaft would bring one screw's end together with the other's), framed on both screws end to end and the shaft round
  them (margin 1.12). On narrow stages (below 900 px or portrait) the upright shaft runs off the stage's top, so the
  legend takes a band at the stage's foot instead of its top (`camera.legendBand: 'bottom'`, new in the renderer) and
  the model is framed above it, clear of the legend. The two screws read as two level bars,
  one above the other, each with its head at one end and its nut at the other.
- **Stage:** the parts the FEA beats took off stay off from the stress beat into this one; every other part fades out
  as the camera travels (0.1-0.9 s), the shaft to 30 % (see-through, 0.6-1.4 s, so the shanks and their field show
  inside it). The screws come in at 1.0-1.8 s, the field sweeps across the screen (along the line square to the view
  and the shaft) at 1.9-3.0 s, so both screws colour together, the one from its head and the other from its nut. The
  legend is drawn at 2.7-3.3 s, only once the field has loaded; it goes at 8.4-8.8 s, the field at 8.7-9.0 s, the
  screws at 9.0-9.4 s; the shaft is back at full shade by 9.7 s and every other part comes back at 9.4-9.9 s, only
  after the screws have gone (drawn through the pinion's hollow shank inside the shaft, part 20, whose cross holes are
  3.175 mm in the vendor model, they would pass through it); the build beat starts with the whole model, as before.
  Part 20 (named "the housing seen through the shaft's upper cross hole" in the module's `FEA_CLEAR` comment) is the
  pinion: in the tour's mesh it fills the shaft's Ø15.875 mm pinion bore at the cross holes (5.15 to 7.94 mm from the
  shaft's axis there) and runs 36 mm past the shaft's end out to 18 mm from the axis. Whether its holes were opened
  for the M4 screws is an owner question.
- **No leader:** a line to one of the two screws would rank them.
- **If the field fails to load**, the screws still appear, uncoloured, with no legend; the caption reads the same.
- **Caption:** 1.2-8.6 s (7.4 s; 32 words wide, 17 narrow; at least max(4.3 s, 0.18 s a word)).

## Clearance

The beat moves no part: the screws stand still in their holes while shown, and every other part only fades.
`clearance-motion.cjs --made` (the making chapter) builds the screws with the other procedural parts and finds them
hidden there (their channel is 0 outside the fatigue beat); its copy of the renderer's `clearAt` now honours the new
`floor`. `node tools/model-tour/clearance-motion.cjs --fatigue [--out <dir>]` sweeps the fatigue beat the same way
(every 1/30 s and every channel and clear key): the only new contacts allowed are the two screws seated in the lower
shaft (`FATIGUE_WORK`: head and nut on its flats); positive control: the upper screw moved onto the lower one's centre
at the hold. Its first run found both screws through the pinion's shank (part 20, whose holes are 3.175 mm) for
0.4 s as the pinion faded back in under the fading screws, so the screws now go (9.0-9.4 s) before
any part returns (9.4 s); the rerun: 37 poses, 0 failures, the control caught. The room test
`tools/room-tests/model-tour-fatigue.test.mjs` pins that order (no part but the shaft is shown while the screws are)
and checks the screws against the published shaft (shanks clear of the hole walls by more than 0.3 mm; head and nut
on the flats within 0.05 mm into them).

# Tours v5 (files dated 20261217, a label; built 2026-12-15 and 2026-12-16): the timeline navigator, "Fabrication", four look fixes

Owner words, the only ones behind this version (in English translation; the originals are quoted in
`AGENT_HANDOFF.md`, 2026-12-16): the tour's steps were "the numbers 1-12" and could the navigation be improved;
they approved the segmented timeline and four look fixes ("A + aesthetics 1-4"); then "change the segmented timeline:
rename 'How it was made' to 'Fabrication', it is more professional". The cross-hole size (4.05 mm, a snug fit) is
theirs too (see the Mill row above). Every specific below is an agent decision. Files: `project-model-tour-20261217.js`
(engine), `project-model-tour-render-20261217.js`, `project-model-tour-20261217.css`, and the two data modules
`project-model-tour-steering-20261217.js` and `project-model-tour-vineRobot-20261217.js`; the 20261216 files stay in
the repository, unreferenced and byte-identical. Cache label `navigator-20261215` on `case-study.js`,
`project-case-3d.js` and `case-study-supplements.js` (both detail pages). No asset, field, GLB, number, beat order,
timing, evidence word or `detailParagraphs` changed; caption words changed only for the hole size and the chapter name.

## The navigator (it replaces the numbered step marks)

- **Wide stages** (the caption beside the model): after Play/Pause and the chapter buttons, one timeline for the
  chapter on screen, a segment per beat, each as long as its beat (`trackLayout`: its share of the chapter is its
  duration over the chapter's). The segments are buttons (not a slider; never both), each named in full ("Step 3 of
  12 in Design: Requirements. ..."); one tab stop, Left/Right step (into the other chapter at a chapter's end),
  Home/End go to the chapter's ends, Enter/Space and assistive technology seek to the step's hold and pause, as the
  marks did. The line is 2 px, light grey (#dfe4e8) ahead and near-black (#15232f) where played: the played segments
  are full and the current one fills as its beat runs (a hovered segment's grey is #b9c2ca). Under it, the section names; adjacent beats with the
  same eyebrow share one (steering Design: Result, Goal, Requirements, Decisions, Analysis, Fatigue, Build, Final
  hardware, Validation; Fabrication: Lathe, Mill, Lathe, TIG; vineRobot: its nine). Every name is measured in full
  (`fitSections`). A section too short for its name and a 6 px gap (`LABEL_GAP`) is widened to fit, to at most 1.4
  times its share (`LABEL_STRETCH`), and never more than a sixth of the timeline in all (a `min-width` on its segments;
  the browser's flex layout shares the rest out by duration, so the other segments stay proportional to each other);
  a name that still does not fit is left out (blank, `data-blank`): never a number, never an ellipsis, and the tip,
  the caption, the steps' accessible names and the phone list carry it. Each name stands under its section as drawn.
  Narrow stages draw the line only and widen nothing. With Inter, steering's Design names all show at 1280 to 1440 px
  (Requirements is widened, at most 1.35 times its share at 1280); at 1024 "Requirements" and "Final hardware" are
  blank (at 900 also "Validation"); Fabrication and vineRobot show every name at every wide width. A mouse over the
  timeline shows a tip with the step's number, section and full title (a focused step shows it too). (Verifier,
  2026-12-16: the candidate showed a section's first step's number where its name did not fit, as "03" for
  Requirements among the words at 1440 px; the widening and the blank replace that. Also the verifier's: the names
  are fitted again when a resize crosses the narrow breakpoint and comes back; before, the timeline's observer read
  the layout it was leaving, so after a trip to 820 px and back names could spill into their neighbours (measured at
  1024: three spilled, two pairs overlapped; the same check failed at 1440).)
- **A pointer on the timeline**: a mouse or pen press seeks at once to the time under it and drags (the model follows,
  exactly: `trackTimeAt` reads the segments as drawn, the segment under the pointer and how far along it, so a section
  widened for its name keeps the map exact; with no widening it equals `trackTime`); a touch scrubs only once it has moved 8 px more across than up or down, so a vertical swipe
  that starts on the timeline scrolls the page (`touch-action: pan-y` on the track and its segments). While it scrubs
  the clock is held (`scrub`); on release the tour plays on if it was playing when the press began and otherwise stays
  paused where it was let go (as a video's scrubber does). A press that ends without moving is a seek to the time under
  it. Under reduced motion every seek snaps to the step's still pose.
- **Narrow stages** (the caption under the stage): one row of previous step, the current step's name ("03 / 12
  Requirements", the number within its chapter) and next step, over the timeline drawn as a line only (it takes no
  focus there; a sideways drag anywhere on the row scrubs). Tapping the name opens the list of every step (under its
  chapter's name for steering), upward over the stage, so nothing below moves; a step there seeks to its hold and closes
  the list; Escape, a press elsewhere or the focus leaving close it. The list does not pause a playing tour. Controls:
  steering 132 -> 88 px at 320 and 390 (the chapter buttons, then the row), vineRobot 88 -> 44 px; at 768 steering
  stays 88 px (it had chapters and one row of marks). The stage gets the height back: 390x844 steering 436 -> 480 px,
  vineRobot 462 -> 506 px; at 320 the stage keeps its 250 px and the section is 44 px shorter, so the three facts are
  44 px higher (320x568 steering: 53 px under the fold, was 97).
- Kept: Play/Pause/Replay, the chapter buttons ("Design", "Fabrication"), no loop, the pause offscreen and in hidden
  tabs, the text steps (no WebGL), `?story=classic`, the studio frame, Explore freely, the narrow and portrait caption
  variants and the three facts after the tour. Focus ring #15232f (was #245cab, the only blue in the old controls).
- Found and fixed while testing: on a phone, a sideways drag that started on a button of the row ended at once,
  because the button's implicit pointer capture was released when the row took the capture, and that release bubbled
  to the row's own `lostpointercapture` handler; the handler now acts only on the row's own capture.
- Verifier's fixes (2026-12-16): the section names above (no number fallback; widening; the exact pointer map); a press
  on the timeline after the tour ended showed "Replay" while the pointer was still down (a seek now clears the end, so
  the button reads Play); a new press while an old scrub never got its release (a lost `pointerup`) now ends the old
  one as cancelled first, so its hold on the clock cannot outlive it.

## The chapter name

Steering's second chapter is "Fabrication" (it was "How it was made", the owner's change): the chapter button, the
steps' names ("Step 1 of 5 in Fabrication: Lathe. ..."), the phone list, the no-WebGL text steps and the page's
supplement section heading (`case-study-supplements.js`, steering `sections[4]`, id `steering-fabrication-sequence`;
its five sentences unchanged but for 4.05 mm) all read "Fabrication". No other heading on the page reads
"Fabrication" (the checks table has a row "Fabrication, installation, and use", not a heading). The v3 section above
keeps the old name as the record of what shipped then; so do the unreferenced 20261215 and 20261216 modules and the
published provenance.

## Look fixes

1. **One caption place (wide stages).** The caption stands at the page gutter, `top: max(76px, 50% - 112px)`, for
   every beat (it moved per beat before); the renderer centres the model in the stage width the caption leaves.
2. **Narrow leaders.** The five diagonal phone leaders (02 Goal, 04 and 05 Decisions, 08 stress, 12 Validation) are
   one shape: straight up from the caption, then a 28 px level run to the dot (`elbow-right`; the right side crossed
   the least model of the two at 320, 390 and 768). The other phone leaders keep their routes. The elbow crosses
   more model than the old diagonals did (pixels of the line over the model, old diagonal -> elbow): at 320 by 3-9 px
   (0-9 px in all), at 390 on 04, 05 and 12 (6 -> 33, 0 -> 18, 0 -> 27 px), at 768 on 04, 05, 08 and 12 (15 -> 63,
   6 -> 39, 18 -> 45, 0 -> 60 px); measured by `_work/routes.cjs` in the release folder. The dot is on its part in
   every case.
3. **Framing.** FEA displacement and stress (07, 08): framed on the analysed shaft and its drafting only (the lower
   yoke leaves in these beats, so the shaft sat low and small under an empty band). Build (10): framed on
   the whole column, so the wheel plate is no longer cut by the stage's top edge. Fatigue (09): the framing point on
   the shaft runs 40 mm past the screws (was 22), so its top is no longer cut flat. Beat 16 (insert welds) is unchanged:
   the lower shaft enters from the stage's bottom edge there, as before (context, not the subject).
4. **Fabrication materials.** The chuck is a darker grey (#646b72, was #a3aab1); the tool's insert near-black
   (#25282c) on a lighter holder (#9aa1a8; they were #3d4248 on #7d858d), so the cutting edge reads apart from its
   holder; the stock still shares the published shaft's material (`material.like`), so it keeps its metallic highlight
   and the handover to the published mesh is unchanged. Greys only, no emissive. The proposal's third part, a metal
   highlight, was not implemented: the stock's material and highlight are b322b692's.

**vineRobot's swap drop.** The navigator gives the phone stage 44 px back (390: 462 -> 506 px), so the converters
swapped in the Decisions and Validation beats drop 4.8 units (`MOVES.drop`, was 4.2; same timing, so they fall
faster): at 4.2 one was still 15.5-15.9 px inside the 390 stage's bottom edge just before it is hidden. At 4.8 every
swapped part is at least 27.8 px below the stage (both pages, 320 to 1440 px; 8.5 px in b322b692); the
reinforcement's drop (`cageAway` 4.2) is unchanged (at least 44.6 px below). `--rig` passes with 4.8.

**The field layers' first draw.** With the closer 07/08 framing, `tools/hero-tests/tour-fea.test.cjs` (a hold is the
same picture however it is reached) failed at 1440: the first frame that ever drew the field's layers (the lifted FE
surface over the shaft's skin) differed from every later frame of the same pose on 3 pixels by up to 13 levels, where
the two surfaces sit within the lift of each other. b322b692 does the same, on 4 to 7 pixels by 1 level, under its
smaller framing. In both frames the scene, the materials, the uniforms, the camera and the GL state read back the same,
so the cause looks to be below WebGL (it was not proven); drawing the layers once beforehand removed it (0 of 30 first
arrivals differed). So when a field's layers are built (the FE surface and its skins; the screws' field) the renderer
draws them once in the frame's camera, then marks the frame dirty, and the inspector draws it as usual over a cleared
canvas, so that draw is never shown (`warmLayers`; `frames.warmed` in `__caseTourRender.getState()` counts the layers).

## Tests

`tools/room-tests/model-tour-navigator.test.mjs` (segment lengths, sections, `trackTime`, the drawn-segment map
`trackTimeAt` with a widened section, the markup, the look: no ellipsis and no number for a name) and
`tools/hero-tests/model-tour-navigator.test.cjs` (Chrome: click, drag and keyboard seeks, read against the segments
as drawn, including a click three quarters along the widened section; the hover tip names each segment's own step;
the release rule; a vertical swipe on the row at 390 and 320 scrolls and seeks nothing, a sideways drag scrubs;
labels at six widths in both chapters: every name in full at 1280 and 1440, a blank (never a number) where a name
still does not fit; the page height through chapter switches, steps, playing and the list; one caption place at
1440, 1280 and 1024; the five elbow leaders' shape at 390 and 320; a drag that ends otherwise: a resize across the
narrow breakpoint mid-drag (and the names fitted again as on load once back at 1440), a touch scrub cancelled, a
click after the end; reduced motion; vineRobot). The
assertions changed in older tests, and why, are listed in the release folder's `candidate-record.json`; the
verifier's changes to the navigator tests are in `verify/edits/`.
