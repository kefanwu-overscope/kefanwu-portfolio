# Guitar education kit

The 2025 team project. Kefan designed and fabricated the kit. The tour shows the second version, then the lessons from both trials. It runs 83.66 seconds. The page's technical record supplies the eleven captions. The unaltered earlier model and its motion remain available through `?story=classic`.

## Evidence

The project owner's December 25 clarification resolves conflicting reports about ages and timing. Numbers in the labels are step identifiers or reported times. The bar lengths represent approximate times for different builds. Stringing belongs to the same high school visit and adds to its assembly time.

| What the visitor sees | Evidence and interpretation |
| --- | --- |
| The kit | Team report slides 50–51, 86, the exploded CAD view and the earlier `models/real/education.glb`. The bought neck has a pale head and dark board. The photos establish navy PLA, copper in the pickup pockets and wire channel, and clear acrylic where the CAD view shows white. |
| Bags and pickup mounts | Assembly instructions, component photos and report 86. Screws and springs 1 attach the neck pickup to the pickguard. Set 2 mounts the black six-pole pickup in the bridge. Six brass-colored saddles are visible. The same screws, coils and nut move from labeled pouches into their seats. Pouch scale, orientation and the paths from an open bag are illustrative. Counts and sizes are schematic. |
| Mounting | Instructions A and B. Lower the pickguard, route the leads, then seat the bridge and start every screw before tightening. C attaches the preassembled control panel. Nut D secures the jack. The gray printed cover protects the circuit in E, confirmed by the owner. |
| Leads, neck, strings | Report 51, 86, 88, 94–95 and owner. The instructions end at E. Placing the plug connections before closing E and fitting the neck after E, before stringing, are sequencing decisions for this tour. The owner confirmed students fitted the second neck. No undocumented neck fasteners are shown. |
| Signal | The instructions describe magnetic pickups, a three-way switch and an RC low-pass tone control. A slowed, enlarged string displacement and a trace with a diminishing high-frequency component illustrate the idea. This is a schematic wave, with no measured data, circuit values or audio. The orange line indicates signal flow. The kit ends at the jack. |
| Trials | Report 52–53, 61, 66, 86–88, 94–95 and owner. Two children aged 8 and 9 finished the first build in about 10 minutes. Its neck was already attached, the pickups prepared and strings unavailable. The children were bored. Owner, 2026-12-25: the assembly was too easy for them, so the kit was made harder; grades 8 and 9 then built it and the difficulty was right. The scene shows the two trials in that order; guided stringing (about 30 more minutes) stays in the page text. Parents raised wiring concerns. One ninth grader and two eighth graders at a high school spent about 45 minutes on the second build, including the neck. Guided stringing took about 30 more minutes. This group liked the extra steps and struggled with setup. The earlier poster interviews were separate. |
| Printing and cutting | Report 50–51 and owner. A representative print pass and a laser following the acrylic perimeter show the processes. The gray protector was also printed. The openings in the sheet are already cut. The heads, support surface, layer spacing, tool paths, kerf and travel are illustrative. The modeled foil strips seat in sequence. Their seams, raised edges and crinkled finish are inferred from the photos. The infill pattern and tool details illustrate the processes without identifying a specific machine. |
| Adjustment | Report 85, 88, 91–93, 99. The team preadjusted the neck, bridge and pickups after students struggled with neck and string height. The closing view isolates pickup height as an example. The team's later playing check was separate from both assembly trials. |

## Geometry and motion

The package is `assets/studio-motion/education-20270118/`. Its copper lies in strips across the pocket floors (one inch and a bit wide, a drawn width), runs up the walls and folds about 5 mm over the body's face in lengths that are cut at the corners, as the build photo shows (where each cut and wrinkle lies is drawn); it stops short of the bolts. The body and gray cover carry the lines of single print layers on their sides and the last layer's 45-degree lines on top: line width 0.42 mm and layer height 0.2 mm are common printer settings, not read from the part. Foil and print are drawn by `studio-finishes-guitar-20261229.js`. The plates' flat chrome is the Telecaster's `mirror`, a drawn room. The earlier package, `education-20270103/`, stays for published pages; card, covers, drawings and exhibit of 20270118 are made from the new one. The colours of navy and copper were read off the published photo (body about 36, 43, 71).

The older printed mesh and photos guide the body's outline, thickness, pickup wells, open channels and side enclosure. The build uses a local guitar frame with X along the strings and Z out of the pickguard. The mesh helpers, neck construction, frets, tuner and string layout, and panel parts adapt the existing guitar tools. Dimensions for the bought components, wood species, spring pitch, strings, hardware, foil thickness and internal connections are visual approximations. Wire colors follow the photos. Routing under the guard, connector shapes and the switch path are schematic. No private source material is shipped.

`education-frame-20270103.js` holds the common landmarks. `parts.mjs` makes the parts and hidden teaching props. `education-rig-20270103.js` evaluates transforms from absolute channels. `education-ink-20270103.js` projects step labels and draws the comparison and signal live. `project-model-tour-education-20270103.js` owns the timed views. The card and room use the same package. The card has a fixed camera, with flexible parts cleared before separation.

## Checks

Run from the repository root, with Chrome and PLAYWRIGHT_MODULE for the browser test.

```
node tools/education-20270103/build.mjs --check
node tools/education-20270103/check.mjs --fps 30 --card
node --test tools/room-tests/model-tour-education.test.mjs
node --test tools/hero-tests/model-tour-education.test.cjs
node tools/readability-tests/verify.mjs
```

The clearance check reads the packed triangles, samples the player's own clock and checks the card in both directions. Lowering the pickguard 3 mm is a positive control. It checks between rigid groups and the rest paths of leads and strings, excluding their intended seats, the pouch film and laser light. It checks nozzle height against the active layer and illustrative infill separately. The printer carriage travels with the head. It does not simulate wire flex, string contact mechanics, tolerances, or motion between samples.
