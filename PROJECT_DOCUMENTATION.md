# Portfolio Website Project Documentation

## Project Arcade in place of the 3D Studio · 2026-12-30

`experience.html` is a hall to walk through with seventeen games built on the projects; every machine leads to its project page. Page: `arcade-20270122.js/.css`; the hall, the walking and the games: `play/20270204/`; assets: `assets/play/`; how it works, what it may weigh and how it is tested: `tools/studio-play-20270119/arcade.md` and the `README.md` beside it. The list of games is `PLAYS` in `play/20270204/shell.js`. The old studio room and its `experience*.js` are gone, except `experience-exhibits.js` (the table of exhibits, used by the hall and the games) and `experience-resume.js` (the résumé reader). Where older entries below speak of the 3D Studio, its room, its loading or its frame budgets, they describe what stood there before.

## The tours' stage; models closer to the photographs · 2026-12-28

Every tour but AURA's takes its light, finishes, contact shade and soft edge from `project-tour-stage-20270118.js` (with `project-tour-occlusion-20270118.js`); the Javelin's has the soft edge only, and a tour without an entry is drawn as before. Ten projects have models rebuilt or refinished after photographs, used alike by tour, cover, card, line drawing and studio exhibit: `assets/*/*-20270118/`, sources in each model's `tools/` folder. Tools: `tools/tour-stage-20270118/` (views and edges), `tools/phone-cards-20270118/crops.py` (the phone cards' crops), `tools/release-20270118/labels.py` (every `?v=` label). Release notes: `AGENT_HANDOFF.md`, 2026-12-28.

## Pool Sniper and Telecaster: guided tours · 2026-12-25

Two more projects open with a tour of their own model (Design, Fabrication), which makes thirteen. `pool`: how motor, chain, rack, hook, tubing and trigger work together, then the turned cue, the milled cue base, the epoxy joint and the plates. `telecaster`: one routed body for every part, frets and bridge, two pickup positions, the bought neck's joint, the ways for the wires, then the body's making from 17 walnut strips, the inner wire holes drilled in them before the glue-up, to the white finish. Corrected the same day on the owner's word (`tours-20261230`): Pool Sniper had no two test-fit prototypes (14 steps now), its lathe step shows a support at the bar's far end, and the guitar's tour has 15 steps. The homepage cards, line drawings and studio exhibits show the same models. Sources and what is schematic: `tools/pool-20261229/README.md`, `tools/telecaster-20261229/README.md`. Release notes: `AGENT_HANDOFF.md` (2026-12-25).

## Fifteen projects on the homepage, each with its year; the guitar education kit as a team project · 2026-12-25

The owner's requests. `formlabs` (Smelly) left the homepage list as `ansysCfd` did: its page stays at both addresses without a number and leads on to steering, and its studio exhibit stays; the other 15 are numbered in homepage order. Each card carries its year (`index.html`, `.project-year`, the only place the years are kept). `education` is a team project; the owner designed and fabricated the kit. Details: `HOMEPAGE_PRESENTATION.md`, `AGENT_HANDOFF.md`.

## LineFollower and material property testing: guided tours; the course in the brake's tour · 2026-12-25

Two more projects open with a tour of their own model, which makes eleven. `lineFollower` (Design, Fabrication): two generations in two weeks, a second car of 284 g before its tail wing, a wing that is ballast only, the circuit the owner designed and the sensors the owner selected. `materialTest` (Tension, Bending): the tensile and three-point-bending tests with the machine's own curves. Their models, sources and what is schematic are in `tools/line-follower-20261227/README.md`, `tools/material-test-20261227/README.md` and `tools/model-tour/material-tour/README.md`. The homepage cards, line drawings and studio exhibits show the same models. The brake tour's temperature step draws the Michigan 2024 endurance course beside the curve with the car on it (`project-model-tour-brake-track-20261227.js`, traced by `tools/model-tour/brake-tour/track.py`). Release notes: `AGENT_HANDOFF.md` (2026-12-25).

## Sixteen projects on the homepage; the brake's caliper and scale, the scanner's duration, the propeller comparison, the carbon seat's status · 2026-12-24

The owner's notes on the live pages. `ansysCfd` left the homepage list: its page stays at both addresses without a number and leads on to steering, and its studio exhibit stays; the other 16 are numbered in homepage order, lineFollower (11) before pool (12). The brake's Wilwood GP200 caliper is black in every picture and model, and its temperature scale starts at the thermal model's ambient, 23 °C. The LiDAR scanner was built in two weeks. Javelin's tour compares five candidate propellers side by side (three on a phone) in `project-model-tour-javelin-props-20261225.js` instead of a scatter chart. The carbon seat is "Ready to implement on Mk.8." What is schematic: `tools/model-tour/README.md`. Release notes: `AGENT_HANDOFF.md` (2026-12-24).

## Vine robot, carbon seat, Javelin, LiDAR scanner and brake: guided tours · 2026-12-24

Five more projects open with a tour of their own model, Design then Fabrication. The model, its sources and what is schematic are in `tools/<vine-robot|carbon-seat|javelin|scanner|brake-front>-20261223/README.md`; the staging is in `tools/model-tour/README.md`. New record sections: Javelin "Bench test" (the motors have been spun on a stand, nothing has flown), carbon seat "Fabrication", brake "Design iterations" and "Fabrication" (waterjet-cut, then surface-ground, 0.187 in). The scanner's record names its circuit as designed for the project, one mini breadboard for each driver, acrylic plates and the copper-foil wrap. The five homepage cards, their line drawings and the studio exhibits show the same models; older sections below describe the cards and models before this date.

## The seventeenth project: jA/Cket, a Peltier cooling module · 2026-12-24

The owner asked for the project; it is the cooling module of a team's course project and stands at place 04, after the brake.
Its key is `jacket`. Its page has the same parts as every other: brief, four chapters, evidence review, figures, technical
record, live model, drawing-in, card with a 60-frame-a-second pass. Its first screen is a guided tour (thirteen beats, 119.4 s, Design and Fabrication; step 03 also shows how a Peltier module works), the fourth project with one; the pinned
story with its callouts is at `?story=classic`. What the tour draws without a record: `tools/model-tour/README.md`, "The cooling module's tour". There is no photograph: renders and two charts drawn from
the numbers. The studio has no exhibit of it yet. Every count of projects in the pages, the filters and the tests became 17 (16 later that day, 15 since 2026-12-25); the
next links run brakeSim, jacket, scanner. Sources of the model: `tools/jacket-model-20261223/README.md`; of the page, its
charts and its frames, with the kinds of its numbers: `tools/jacket-page-20261224/README.md`. Release notes: `AGENT_HANDOFF.md`
(2026-12-24).

## Mk.7 driver seat: a guided tour of how it is made up and made · 2026-12-24

The seat's two detail pages open on a self-running model tour, on the engine steering, vineRobot and AURA use: 9 beats, 87.3 s, a
Design and a Fabrication chapter; the Design step "Analysis" shows a simulated displacement (778 N on the back), not a strength result. It is drawn from a new model of the seat, `assets/studio-motion/seat-mk7-20261224/`: the folded sheet
after the CAD, what was put on it after photographs (sources: `tools/seat-mk7-20261224/README.md`). The same sheet lies flat on the cutting
table, is bent, and stands as the seat. The plasma cutter and the bender are schematic, and the sheet's thickness, which the owner has
not given, is stated nowhere. The homepage card and the studio exhibit show the same model; `?story=classic` keeps the earlier one. How it is done is an
agent decision. Details: `tools/model-tour/README.md`, "The Mk.7 driver seat's tour".

## AURA: a guided tour of the drive module · 2026-12-24

AURA's two detail pages open on a self-running model tour, on the engine steering and vineRobot use: 12 beats, 112 s, a Design
and a Fabrication chapter. It is drawn from a new model of the front module, `assets/studio-motion/aura-20261223/`, made from the
project's CAD and corrected to its photographs (sources, part by part: `tools/aura-20261223/README.md`). The homepage card and the
studio exhibit show it too (`tools/home-models-20261224/`); `?story=classic` keeps the earlier model. The owner watched a film of the tour and was satisfied with it; how
it is done is an agent decision. Details: `tools/model-tour/README.md`, "The AURA module's tour".

## Steering: bearings, cross screws, and one workpiece at a time in the tour · 2026-12-23

The live steering model has the three bearings of its two cages and the two cross screws, with lock nuts, of its lower shaft;
the owner had found them missing. The bearings' places and sizes are the CAD's. The screws and nuts are not in the CAD: they are
the hardware the page's fatigue estimate names, drawn schematically. The homepage card, cover,
line drawings, frames, callout points, studio exhibit and guided tour were all made again from that one package (the two
pictures taken of the studio room were not). The published parts are unchanged. Sources, reliefs and checks: `tools/steering-assembly-20261223/README.md`.

In the tour's machining beats there is now one workpiece in the picture: the finished shaft leaves before the raw bar comes
in, and the finished cage no longer stands beside its slug; the owner had asked for that too. What the stock is to become is
drawn on it as an outline. Camera, words and the length (118.3 s) are unchanged. Details: `tools/model-tour/README.md`, "The
bearings and the cross screws" and "One workpiece in the picture". How both are done is an agent decision. Same commit as the
next section; its totals, checks and limits are in `AGENT_HANDOFF.md` (2026-12-23).

## Twelve visual improvements: labels, margins, results, plots and the phone tour · 2026-12-23

The project pages now use the homepage's small labels (Inter 500, 15/20 px, sentence case; the monospaced face for
numbers only) and its margins (64, 36 and 20 px). Five results open with their figure set large (steering, brake,
scanner, AURA, LineFollower); plots up to about 1.5 times as wide as high stand beside their text from 1280 px up; the
two brake plots slide sideways on upright phones; links carry one underline. On phones both model tours name their step
once, in the control row, and give the room to a 20 px title and a 15 px sentence. The homepage's sections open alike,
"Approach" is three units of picture, words and one link, five card models are larger from tablet width up and the card
text is a step larger on desktops. The studio's resume reader keeps every button in its bar on phones. The owner approved
the twelve items ("全部都做"); every specific is an agent decision. Details, checks and limits: `AGENT_HANDOFF.md`
(2026-12-23), `HOMEPAGE_PRESENTATION.md` (homepage) and `tools/model-tour/README.md` (tours).

## Steering: the model tour as one product film on white · 2026-12-22

The steering tour was re-staged on the white page: 13 beats, 118.3 s, with the same captions, numbers and FEA fields. It
opens by drawing the assembly apart along its own axes and closes by building it up on the rack mount just welded
(Validation is now the last beat). The Fabrication beats use modelled machines, loaded after the tour has started: a
geared-head lathe, a knee mill and a TIG kit in `assets/model-tour/steering-machines-20261221/` (the mill's close file in
`assets/model-tour/steering-process-20261222/`), each surface with its own finish. They are schematic and unbranded and follow
the kinds of machine on the shop's public equipment page; which machine made the parts is not known. If a file does not arrive, simpler parts drawn by the page stand in.
The five Fabrication beats are about the work: each machining beat looks at its whole machine for a second or two, the machine goes
softly into the page's white as the view goes in, and then the part, what holds it and what cuts it are left; the finished part's outline lies on
its raw stock while it is cut; both welds start from separate pieces that close up, show an open seam and are joined.
The lathes' spindles turn at 0.45 turn a second as drawn and the mill's at 0.9, so that jaws and flutes do not strobe in the close views.

Runtime files: `project-model-tour-20261221.{js,css}` (timeline, captions, controls), `project-model-tour-render-20261221.js`
(renderer), `project-model-tour-assets-20261221.js` (loads the machines), `project-model-tour-steering-20261221.js` with
`-steering-machines-` and `-steering-parts-` (the tour's data, the stand-ins, the finer steering parts) and
`project-model-tour-vineRobot-20261221.js` (the vine tour, unchanged but for its imports). Details, what is schematic and how
to check it: `AGENT_HANDOFF.md`, the 2026-12-22 entries on the steering tour, and `tools/model-tour/README.md`.

## Steering: a more real Fabrication chapter (machines, chips, a hot TIG pool, oxidised beads) · 2026-12-17

Only the steering tour's Fabrication chapter changes; its five beats, their order and timing, the captions, leaders,
cameras (apart from the inserts beat's first 1.4 s, which starts from the cage beat's new camera) and all page text stay
as they were, and the Design chapter (FEA and fatigue beats included) and the vineRobot tour look the same. The two
lathes and the mill are built in the page by a new module, `project-model-tour-steering-machines-20261219.js` (no new
asset): painted cast iron, ground ways and jaws, black-oxide tools and carbide inserts with occlusion baked from the
parts themselves; a bed, headstock, a three-jaw chuck about 106 mm across, saddle, cross slide, compound, tool post and
a tailstock whose live centre turns with the bar; a T-slot table with two V-blocks under strap clamps and a stirrup
clamp, an end mill in a collet and a drill in a keyed chuck, both turning; the cage's boring bar. Each machine
dissolves in and out over about 0.2 s. Chips are thin steel ribbons that curl off the insert, break, fall and stay
where they land. In both TIG beats one torch, tungsten and filler rod lay the bead; the arc is a small blue-white core
whose column fades into the pool; the pool is the bead's own hot, wet leading end, cooling through orange and dull red;
each seam has 24 rippled crescents and a crater; heat tint grows on both members, and the bead itself oxidises as it
cools (the owner's point); the glow stays within a few millimetres of the seam. The shaft turns under a fixed torch
while each insert seam is laid (illustrative; how it was held is not recorded). The second chapter's parts (and the welded steel's weld
surface) are built, compiled and baked after the tour's first frame, so the tour starts no later than before; a beat
past the first, entered before that is done, waits on the last picture until it is (0.17-0.55 s after a click the moment the tour is ready; the live site shows it at once). Tour modules dated 20261219, cache label `realism-20261217` on `case-study.js` and
`project-case-3d.js`. The owner asked, in a message relayed in English, for oxidised welds, a less fake pool and glow,
finer and more real fabrication models and a simple, easy, realistic and beautiful account of the design and
fabrication, with a free hand; every specific is an agent decision, the owner has not seen it, and no shaft material is
named. Details, checks and residuals: `AGENT_HANDOFF.md` (2026-12-17) and `tools/model-tour/README.md`.

## Steering: matte steel everywhere; the tour shorter, with built-out machines, chips, TIG light, V-blocks, a tailstock and a larger chuck · 2026-12-16

The steering tour's Design chapter is shorter: the goal, requirements, phasing and build beats left the tour (8
beats, 55.2 s; the tour 13 beats, 110.4 s); the page keeps all of their text. In the Fabrication chapter the lathe
and the mill are drawn in dark, neutral machine colours, apart from the part's steel, and in more detail (chucks
with stepped jaws, headstocks and ways, an insert on its holder and tool post, a keyed drill chuck on the tailstock, and a
tailstock's live centre holding the long bar's far end while its outside is turned, withdrawn before the end is bored;
on the mill a turning end mill and drill under a standing head, a T-slot table and the shaft in two clamped V-blocks
that open for each quarter turn), whitening away from the cut; chips come off the
cut while a tool engages (one instanced mesh, a pure function of tour time, none at a dwell, in a still or at frame
0); the shaft's lathe has a chuck more than twice the diameter first drawn (schematic size); the shafts, bearing cages, splined inserts, welded rack mounts and their stock are a plain matte steel in both chapters (the site's shared matte steel, a mid grey with a slight cool bias and a soft, broad highlight; the bar darker, its cut faces a little lighter with fine feed marks; the rack mounts' plate with faint soft patches and streaks), in place of the earlier highlight. In both TIG beats the arc
glows and lights the metal near it while a bead is laid, a small molten pool travels under it with the bead cooling
behind, a filler rod feeds the pool and shortens, and a soft heat-tint gradient (grey, blue, purple, bronze, straw,
fading to bare metal) lies over the metal beside the beads, a see-through, lit layer of the same steel, until the welded parts leave. The owner asked for the
highlight, a shorter Design chapter (which beats to remove left to the agent), machines that do not look like the
part, more detailed machines and chips, and in a second message TIG light, molten metal, a filler rod, oxidation
colours, a turning mill tool and V-blocks, and in a third the long bar's far end supported on the lathe and a more
natural tint gradient; later that day a larger lathe chuck, and matte steel (the parts are steel, not aluminum); every specific is an agent decision, and the owner has not seen this version.
Outside the tour, in the same release, the same parts are a plain matte steel everywhere: a new material slot,
"Matte machined steel" (#888d93, metalness 0.85, roughness 0.55, a fine roughness grain), in a new steering source
manifest (geometry and motion unchanged; bought parts stay satin), so the live model on both detail pages and in
`?story=classic`, the detail covers, the homepage card animation and detail frames (re-rendered from the same
cameras into `assets/{editorial,exploded}/steering-steel-20261216/`, new manifests `manifest-white-20261216.json` and
`manifest-detail-white-20261216.json`, frame 0 = the new cover) and the 3D studio's steering exhibit
(`models/room-current/steering.b065bc84d245ad8a.glb.gz`, same bounds and place) all read the same steel. The tour sets
the same values itself on its own copy of the material, so nothing is applied twice. The owner asked for the covers,
homepage animation and studio to become matte steel too; the values and which parts are agent decisions. The pages
still name no shaft material.
Notes: AGENT_HANDOFF.md (2026-12-16); provenance: tools/model-tour/README.md ("Tours v6") and the steel
provenance JSONs in the new asset folders; evidence: ../releases/tour-machining-20261216/,
../releases/steering-steel-20261216/ and ../releases/steel-machining-20261216/.

## Steering tour: a fatigue estimate beat · 2026-12-15

The steering tour's Design chapter gains a beat after the von Mises stress (17 beats, 131.85 s in all): the lower
shaft turns see-through and the two M4 class 12.9 cross screws (drawn; they are not in the CAD) are coloured by the
static von Mises stress at 100 N·m, with the caption "About 5 endurance events if every corner reaches 100 N·m" (the words of 2026-12-28; until
then "for the two M4 class 12.9 cross screws, from fastener fatigue data; infinite life predicted in the plain shaft section"). Its words are a new supplement
section, "Fatigue estimate", which states the load case (±100 N·m, fully reversed once per corner, 279 cycles per
22 km endurance event on the Michigan 2024 course) and that it is an estimate, not a test. The owner asked for the
fatigue animation, set the load case, the course, the screws' grade and fit, allowed "predicted infinite life" for
the shaft and chose "about 5"; colouring by stress rather than by cycles, the wording and every other specific are
agent decisions, and the owner has not seen the result. Notes: AGENT_HANDOFF.md (2026-12-15); evidence:
../releases/steering-fatigue-20261215/.

## Steering tour: a second chapter, "How it was made" · 2026-12-15

The steering tour now plays two chapters on one stage: Design (the eleven beats, 67.85 s) and How it was made (five
beats, 53.8 s; 121.65 s in all). The second chapter turns the lower steering shaft on the lathe, mills its four flats
and drills its two cross holes, turns the upper bearing cage, and TIG-welds the two splined-insert seams of the
shaft between the U-joints and the rack mount's two T-joints; the stock ends as the published parts and each bead is laid along its real seam. Its
captions are five new lines of the page's supplement ("How it was made"); stock, order of operations, tools, work
holding and bead sizes are schematic or inferred (listed in tools/model-tour/README.md). The Design chapter's captions
stay longer, the FEA beats also fade the parts left floating and the housing seen through the cross hole, three beats
frame more margin, phone leaders route round the model and beat 10's travel label is 12.5 px. The owner asked for the
TIG, lathe and mill animations; the fatigue beat they also asked for is not included yet; every specific is an
agent decision and the owner has not seen the result. Notes: AGENT_HANDOFF.md (2026-12-15); evidence:
../releases/steering-tour-v3-20261214/build/ and ../releases/steering-made-20261215/.

## Shared tour engine, the vine robot tour, clean tour FEA, the facts after the tour, no skills strip · 2026-12-04

The steering tour now runs on a shared, data-driven tour engine, and the vine robot's two detail pages get their own
self-running tour (9 beats, 83.3 s; the page now states the owner's saved reinforcement study, 1.475 mm and 119.5 MPa,
by the owner's relayed decision). The steering tour's two FEA steps show the visible shaft in the field's colours (the
field is drawn slightly in front of the shaft and the parts in front of it fade out for those two steps; a small grey
spot remains where the pinion housing shows through the real upper cross hole); on a page whose first screen is a model
tour (steering, vineRobot), My role / Result / Status follow the tour as their own block in larger type and the stage
takes the freed height; the homepage has no skills ticker above the name. The owner asked for the FEA picture to be
cleaned (some patches were grey), for the three columns under the stage to be enlarged onto the next page and for the
homepage's scroll bar (the skills marquee) to go; moving the facts only on tour pages and every other specific are
agent decisions, and the owner has not seen the result. Notes: AGENT_HANDOFF.md (2026-12-04).

## Steering model tour v2 · 2026-12-04

The tour now has eleven beats (67.3 s): every beat shows the shaded model, with the
parts not under discussion dimmed under an opaque white veil instead of switched to
a line drawing; captions stay about a quarter longer; the canvas draws at the
screen's density (phones were at 0.42 of a DPR 3 screen) and 2x on DPR 1 desktops;
a new Analysis beat ports the owner's MATLAB U-joint ripple model (the 3D surface at
γ 3° and the 3°/3° speed-ratio trace, which follows the turning wheel); and the FEA
shows the shaft's von Mises stress (legend 0-272 MPa, the field's own maximum, at a
fixed cross hole) after the displacement. Notes: AGENT_HANDOFF.md (2026-12-04);
provenance: tools/model-tour/README.md; evidence: ../releases/model-tour-v2-20261203/.

## Steering detail pages: a self-running model tour · 2026-12-03

Steering's two detail pages (`case-study.html` and `project-3d.html`) no longer
open on the scroll-pinned motion story. After the arrival drawing the live model
runs a nine-beat tour (45.0 s) in the first screen: camera moves, then holds;
the wheel turns the column only while the camera is still; captions use the
page's own words. The Analysis beat shows the lower shaft's displacement field
from the 2026-12-03 SolidWorks Simulation rerun at 100 N·m, with the numbers the
owner chose (factor of safety 2.1, 0.0842 mm); the caption places the 2.1 on the
shaft section. The tour ends
on frame 0 and does not loop. It poses the model with an ideal rig (±45°); the
Studio exhibit and the homepage frames keep the ±90° illustrative rig.
`?story=classic` keeps the old story; the other 15 projects are unchanged.
Provenance: tools/model-tour/README.md; current notes: AGENT_HANDOFF.md
(2026-12-03); evidence: ../releases/model-tour-20261203/.

## Continuous original-photo hardware detail · 2026-10-13

The rear-detail fix replaces active per-part tracing with two overlapping,
fully opaque original-photo protection zones. Real fine hardware and the spaces
around it remain continuous; transitions are outside those zones. Frame position,
source photos and engineering data are unchanged. New dated mask/provenance is
immutable. Current notes: HOMEPAGE_PRESENTATION.md; native pixel and zoom review,
responsive layouts, production and restore: ../.codex/hero-detail-preservation-20261013/.

## Stronger real track / softer white fade · 2026-10-13

User feedback increases the authentic background's visibility and uses a longer
seven-stop transition into white. The whole vehicle/driver retain their existing
framing, source pixels and clear foreground; no extra subject crop or zoom.
HOMEPAGE_PRESENTATION.md documents the current settings. Validation, production
and recoverable backup evidence: ../.codex/hero-track-natural-20261013/.

## Racetrack context retained · 2026-10-13

The latest feedback increases only the real-photo background layer's visibility
and reveal area, retaining some asphalt/grass with a soft white transition.
Foreground, source/mask assets, layouts and engineering data are unchanged.
Current maintenance notes: HOMEPAGE_PRESENTATION.md; validation/release/backup:
../.codex/hero-track-context-20261013/.

## Real car hero integrated with white · 2026-10-13

The approved hero revision separates original-photo foreground from softly
faded background with an alpha SVG, keeping source pixels/colors and a complete
driver/car silhouette. Both layers share responsive crops; phone/tablet layouts
are recomposed with a readable fallback and decorative foreground semantics.
No project or3D presentation data changes. Sources, caching and maintenance:
HOMEPAGE_PRESENTATION.md and assets/hero-fsae-20261013/provenance.json.
Fresh screenshot audit, desktop/mobile checks, publication and recoverable
backup evidence: ../.codex/hero-fusion-20261013/.

## Original gallery / refined animation control · 2026-10-12

Latest user feedback restores the original16-project gallery, removes extra
featured cards and title-side arrows, and refines homepage native sliders to
2px tracks/8px thumbs with44px input targets. The active page no longer loads
the historical featured module. Original cover framing, caption scale and
all motion/source data are preserved. Hero/skills and real process photographs
remain. HOMEPAGE_PRESENTATION.md documents the active and historical states;
validation, publication and backup evidence: ../.codex/gallery-refinement-20261012/.

## Featured work and process photographs · 2026-10-12

User approved publication of the three October12 aesthetic recommendations.
Read HOMEPAGE_PRESENTATION.md for hero hierarchy, three featured presentations,
the complete16-project directory, source-linked real process photos and motion
maintenance. Featured content is generated from existing directory nodes; the
loader registers by host without changing model/frame assets or case data.
Local UI, content preservation, online byte verification and complete backup-chain
records: ../.codex/aesthetic-20261012/.

## Top skills / information cards · 2026-10-12

The existing skills marquee now precedes the hero name. A standalone dated
module restores photo/description cards with hover, focus and click access,
bounded positioning and pause/dismissal behavior. Original project data and
model presentation are unchanged. Capture, interaction checks, source notes,
aesthetic review and release/backup evidence: ../.codex/skills-top-20261012/.

## White portfolio presentation — 2026-10-11

See WHITE_STYLE_PREVIEW.md for the white presentation, original
race-car hero integration, synchronized white covers/offline/live animations,
photo-material evidence, validation and local preview command. Based on
f83d3641; the user approved publication after requesting gentler fades and
tighter car framing. Exact release/online/backup evidence is recorded under
../.codex/white-release-20261011/.
Do not overwrite old immutable assets or remove backup-chain dependencies.

## Shared project reading layout · 2026-10-09

See CASE_READING.md for the current main-site/3D detail presentation: compact
technical chapter titles, conclusion-first short copy, verbatim full accounts,
18px/17px body text, content-aware image layouts (since 2026-12-23 plots up to about
1.5 times as wide as high stand beside their text), early reading links and stacked
mobile evidence rows. Chapter IDs, model guides, source records and all engineering
assets remain shared. The original chapter narrative is retained in detailParagraphs;
do not treat the shorter visible copy as the only preserved technical account.

## Studio loading and game-style frame budgets · 2026-10-09

The existing room now separates first-visible project content from four later
decorative models. Refresh-aware frame pacing, measured dynamic resolution and
the existing cluster LOD cooperate under load; stationary fidelity and source
geometry are preserved. See STUDIO_GAME_PERFORMANCE.md for controls, exact
limits, current measurements and reproduction. Historical fixed120 FPS and
.88 minimum-scale descriptions below are superseded by that document. This
revision changes no project narrative, scientific result, gallery or asset bytes.

## FSAE Racecar Brake — DR source update, 2026-10-05

Based on96f47b7a. The stablekey brakeSim now uses the name FSAE Racecar Brake.
All outcome figures come from the user-supplied DR23–35. OEM files support only
technical formulation and source-version notes. Read tools/brake-dr/README.md
and ../.codex/brake-dr-20261005/UPDATE_REVIEW.md before revising these claims.
The72-hole scalloped5.08mm CAD display is distinct from the historical4.7498mm
thermal-study geometry. Do not silently recompute published DR outcomes from
newer CAD. Fatigue5.561 refers to equivalent22km blocks, not verified physical
life or a proved66lap requirement. FEA FoS2.455 stays explicitly DR-reported.

New files use brake-dr-20261005 paths; other15 project packages and previews are
unchanged. The stable original brakeSim package is retained for legacy pages.
A new optional local-source path on the existing Blender exporter/optimizer
creates the derivative without modifying native CAD. Original DR, URLs and OEM
audit records remain outside the public repository. No cloud document is edited.


## Refined surfaces and nearby animated annotations · follow-up to465eb59e

Models stay fixed in the page. Small callouts now choose nearby free space using
baked source-pose occupancy masks. The leader draws to the part and its dot lands
at the end, and the note text is not animated (since 2026-11-06; `?callouts=classic`
shows the earlier rendering on that URL only). Labels retain their position
within a phase. Reduced motion, hidden pages, image viewers, free exploration
and disposal cancel the leader and dot animations (and the note's under
`?callouts=classic`). Named seeks remeasure the current
section position so late fonts cannot move the requested phase backwards.

Surface changes restore existing source bump and add restrained neutral print,
metal and paint detail. Steering weave is limited to verified broad plate faces;
room steering exports preserve original objectCoordinates. Source geometry,
mechanism motion, carbon-seat weave/layup, real photos and scientific colors
remain intact. Project viewers use one512/1024px self-shadow map, updated only
on applied poses or quality/context changes; free orbit/UI reuse the map.

Read tools/studio-tests/refined-surface-review.md and tools/photo-fidelity/README.md.
Runtime and matched covers/SD/HD frames share the same pipeline. Evidence and
exact release backup records are in ../.codex/refined-annotations-20260930/.


## Stable annotated project presentation · follow-up to d97015c

User requested no lateral whole-model movement, small technical labels with
arrows, and photo-matched finishes. CSS model translation is removed. The 72
stages now use component labels (at least 11px) and SVG leaders with no arrowhead
(both since 2026-11-06), projected from exact
source nodes (live) or exported with the actual displayed frame (main-site
sequences). Preserve native scroll, +/-90 degree steering and retained room
navigation. Labels must never move the model to make room.

Read tools/studio-tests/photo-material-review.md for evidence, approximations
and unchanged materials. studio-photo-materials.js is shared with room exhibits.
The scanner PSU has a separate metallic material before static merging. Original
photos/source geometry/motion/bakes remain unchanged; derived covers and SD/HD
frames are regenerated through the same material/camera pipeline as live 3D.
Main steering remains live; the other15 main pages keep compressed frame packs.
Evidence and exact release/backup records: ../.codex/photo-fidelity-20260930/.


## Engineering design loops and adaptive rendering · 2026-09-30

Current work builds on6059b1b, retaining accepted room assets, baked lighting,
source materials and the full-window résumé. See STUDIO_ADVANCED_RENDERING.md
for the shared16-project narrative revision, actual WebGPU BVH ray tracing,
temporal reconstruction, cluster/adaptive quality controls, fallback boundaries
and reproducible tests. Release records are kept under
../.codex/engineering-render-20260930/release/.

## Shared neutral backgrounds and conforming carbon layup · 2026-09-15

The current presentation revision is `neutral-20260915`, based on published
`c8afec3956948f93ea1a9d3c1620f881c448c660`. This section supersedes historical
instructions to use the Education-only studio and retain 15 older homepage packs.
All 16 cover sets and both animation catalogs now use one neutral #191919
background, white studio lighting and native alpha composition. Actual model
colors are retained; blue background spotlights are removed.

Carbon cloth settles into the fixed source shell instead of accumulating offset
shells. Completed stages and the final pose preserve its original geometry.
The animation remains illustrative: confirmed fabrication is EL2 resin, 20 main
plies of 3K 200 g/m² twill and 5–10 local reinforcing plies.

The home catalog remains 640×427 and the detail catalog native 1280×854, with
2,032 frame positions in each. Cover variants remain 480/960/1800 pixels. Initial
cover/animation poses match. The existing streaming loader, layout and memory
budgets are unchanged. All confirmed engineering facts, 79 supplemental fields,
35 Javelin BOM rows and 94 gallery references are preserved.

Use [NEUTRAL_STUDIO.md](NEUTRAL_STUDIO.md) and the new neutral render/pack tools
for current assets. Old renderers remain historical reproduction tools. Evidence:
`../.codex/neutral-studio-20260915/`. Exact release, checked backup and online
status: `C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-15-neutral-studio/release-metadata.json`.

## Native detail animations and consistent Education studio · 2026-09-13

The current presentation revision is `detail-resolution-20260914`, based on
published commit `31f85d9abfc89325a4caf627d55ed4f67b46702c`. This section supersedes
older animation-size and current-asset counts below. The exact release commit,
backup integrity and publication status are recorded in
`C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-13-detail-resolution/release-metadata.json`.

- All 16 detail pages use `assets/exploded/manifest-detail.json`: 2,032 native
  1280×854 frames. Stage the original scene at 640×427 before the exact 2× output
  change to preserve projection. Detail models retain their existing 640 CSS-pixel
  maximum; increased pixel density does not enlarge the page layout.
- Homepage cards used `assets/exploded/manifest.json` at 640×427 (until the white theme; since 2026-12-25 `manifest-white-20261227.json`). Fifteen existing
  sequences and matching cover sets remain byte-for-byte unchanged. Education
  receives new continuous graphite staging in its responsive cover and both
  animation resolutions; its source camera, 26 components, materials and complete
  23-stage assembly path are preserved. Original assets remain in the repository.
- `exploded.js` enables HD only with `streaming: true`. A global 32-ready-frame
  window, three workers and a 160 MiB managed RGBA budget include pending native
  decodes; retained compressed records have a separate 16 MiB cap. This does not
  cap total browser/GPU memory. The opaque poster, decoded-frame reveal gate,
  target prioritization, fallback, reset and BFCache protections remain.
- The loader passed 58 deterministic scenarios and 280 randomized actions.
  Native asset/chunk integrity and desktop/mobile browser checks are recorded in
  `../.codex/detail-resolution-20260914/`. Publication requires their final pass
  records and canonical production hashes, recorded in the backup above.
- All previously confirmed technical facts, 79 supplemental fields, 35 Javelin
  BOM rows and 94 gallery references remain unchanged. Continue to honor the
  confirmed physical carbon layup separately from the illustrative animation.

See [DETAIL_RENDERING.md](DETAIL_RENDERING.md) for render commands, preservation
checks, cache behavior and evidence. Education uses its dedicated studio renderer;
the older generic cover entry would recreate its previous background.

## Confirmed documentation release · 2026-09-13

The user has reviewed the additions, corrected the actual build facts, and explicitly
authorized publication. This supersedes the earlier local-review hold. Baseline:
`e2a894555f8f40b4405cd799540505cc759e09d0`; cache revision `confirmed-build-20260914`.
Exact release SHA, backup checks and online status are recorded in
`C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-13-documentation-release/release-metadata.json`.

- 79 supplemental fields across 15 projects, 35 original Javelin procurement rows,
  and the original LineFollower 8 mm sensor comparison photo. All 93 original
  gallery indexes remain, giving 94 images. Full itemized sources: `../网站补充审核.md`
  and `../.codex/documentation-release-20260914/review-manifest.json`.
- Mk.7 driver-seat fabrication replaces misattributed Mk.8 design/fit claims;
  three wrongly sourced supplemental Mk.8 seat details are withdrawn.
- Carbon: Easy Composites EL2, 20 main plies of 3K 200 g/m² twill plus 5–10 local
  patch plies. The scroll sequence is illustrative; remove physical-ply counts
  from its label/ARIA. Preserve original render provenance, all 2,032 frames,
  159 chunks, weave, matching initial covers and startup poster behavior.
- Walnut Telecaster body / Fender Deluxe Drive pickups; final steering M4,
  NARRco 17.4 in eye-to-eye and 4.0 in/rev; final brake diameter 7.4 in;
  AURA target 200 lb / tested about 400 lb (a race car and its driver together; 300 lb until 2026-12-27) / MY1016Z; bamboo 5.79–6.33 mm diameter.
- Javelin props serve low-speed testing, routine operation and top-speed attempts.
  `Prop_Analysis.mlx` was found locally. Its 10-candidate RPM/pitch-speed/tip-Mach
  screening assumes 8S and 10% slip; keep it distinct from parallel-4S build records
  and measured performance. No unsupported per-SKU use mapping is claimed.
- Chapter and archive figures respect native aspect ratio and viewport height;
  complete CAD and plots retain padding. Raw Drive/MATLAB evidence stays local.
- The public resume PDF has a localized two-line AURA correction in its original
  font and layout; pixel comparison outside that rectangle is unchanged.
- Bamboo E is a historical calculation awaiting the confirmed diameter convention;
  the unqualified old modulus was withdrawn, while measured stiffness and EI remain.

## Previous media presentation delivery · 2026-09-13

Prepared against production `a67a49ad080364590494793ce5641066dc399ffc`;
page cache revision `media-polish-20260913`. Evidence belongs in
`../.codex/media-polish-20260913/`; `acceptance.json` and `browser-local.json`
must report `status: passed` before release. Acceptance and publication remain
pending. The planned backup is
`C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-13-media-polish`;
its release metadata and deployment verification establish the final commit and online status.

The homepage order is hero → all projects (15 since 2026-12-25) → Project Arcade section (the 3D Studio until 2026-12-30) → approach →
contact. The first hero action and highlighted navigation opened the studio then; now the first action leads to the projects and the second to Project Arcade.
“Make & integrate” uses the fabricated steering assembly as its example.

Animation startup keeps the original poster opaque behind the decoded stage's
160 ms fade and checks the frame index actually drawn before revealing it.
Existing frame/camera data, covers, concurrency and decoded-memory limits remain.

Photographs keep their source aspect ratio; CAD, charts and diagrams preserve
complete content with contain-fit padding. Chapters use distinct images; a
repeated chapter image becomes text-only, and the remaining gallery contains
only unused sources. Keep all 93 original source references reachable in the
lightbox. `case-study-media.js` records media type and intrinsic dimensions for
all 93 originals without changing `project-data.js` or replacing original files.

The Seat CAD presentation uses the existing complete `assets/editorial/seat-wide.webp`,
from the original `models/real/driverseat.glb` (9,526 faces). Retain the cropped
`seat-cad.webp` source through the Original CAD capture link. No CAD, cover,
gallery or animation asset is generated or replaced by this round.

## Historical case-page delivery · 2026-09-13

Prepared against production `9608b5d`; revision `case-pages-20260913`.
The planned backup is `C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-13-case-pages`. Its
`release-metadata.json` and `deployment-verification.json` establish exact commit
and online status when publication completes.

All project cards (16 then, 17 since 2026-12-24) link to native case pages; there were 16 editorial stories and 64
chapters. Each page retains the source gallery, image zoom, technical records and
cyclic next-project navigation. The homepage project modal is removed.

The first hero action and highlighted navigation lead to the 3D Studio. A large
workshop preview sits between the hero and project grid. Detail pages share the
existing reversible image animation, constrained to a 640-pixel-wide preview.
All 16 covers use progress 0 with matching camera/projection; 48 responsive files
are selected through `assets/editorial/animation-covers.json`.

Source project records, 93 gallery images, CAD and the existing 2,032 animation
frames remain unchanged. Quality, transport and physical interpretation limits
are documented in `EXPLODED_VIEWS.md`. Content checks passed; cover and browser
acceptance is recorded separately in `../.codex/case-pages-20260913/`.

## Project Overview

This project is a static rebuild of `www.kefanwu.com` for Kefan Wu, a Mechanical Engineering student at Olin College and current Mechanical Lead at Olin Electric Motorsports.

The site is designed as a recruiter-facing engineering portfolio. It presents technical projects, leadership growth, hands-on fabrication work, and systems-level mechanical engineering experience in a polished visual style inspired by Apple and SpaceX.

## Primary Goals

- Present Kefan as a serious mechanical engineering candidate for internships, co-ops, and early-career engineering roles.
- Put the strongest technical work near the top of the page, especially Formula SAE systems.
- Show progression from Cockpit Lead to Mechanical Lead at Olin Electric Motorsports.
- Emphasize practical engineering skills: CAD, FEA, MATLAB, fabrication, testing, integration, and technical leadership.
- Keep the site fully in English.
- Avoid non-career personal content and avoid deployable video content.

## Audience

The primary audience is technical recruiters, hiring managers, engineering leads, and interviewers who want to quickly understand:

- What systems Kefan has designed or built.
- What tools and methods he can use.
- Whether he has hands-on manufacturing experience.
- Whether he can lead other engineers and own cross-functional work.
- Which projects are worth discussing in an interview.

## Content Sources

The current version of the site was informed by:

- Existing content from `www.kefanwu.com`.
- Kefan Wu's LinkedIn profile.
- Local project assets in the `WEBSITE` workspace.
- Google Drive project and resume documents, including Formula SAE, 3D scanner, Formlabs hackathon, and Project AURA material.

## Positioning

The site positions Kefan around three strengths:

1. Vehicle systems engineering through Olin Electric Motorsports.
2. Prototyping and motion hardware through robotics, product, and hackathon projects.
3. Data-backed engineering through simulation, testing, modeling, and analysis projects.

The homepage metrics are intentionally broad portfolio signals:

- Number of engineering projects shown.
- Number of technical skills represented across the portfolio.
- Team leadership experience, currently framed as "Leading 30 mechanical engineers" (Mechanical Lead, Olin Electric Motorsports).
- Current Mechanical Lead role at Olin Electric Motorsports.

Project-specific numbers are kept inside the relevant case studies instead of being used as headline resume metrics.

## Design Direction

The visual direction is white, quiet and precise (since 2026-10-11; the earlier dark/Liquid Glass look is retired):

- Real race-car hero photo blended into white, with a sharp car/driver and a soft natural fade.
- Minimal copy with strong technical nouns; readable type sizes.
- The 17-card project gallery; a card's model moves on mouse rest or a held finger, with a neutral 2 px slider.
- Thin rules, restrained surfaces and small-radius UI; no purple and no decorative gradient blobs.
- Project details inside native case pages with chapters, source records and image zoom.
- No marketing-style hero cards or decorative gradient blobs.

The intended feel is closer to a professional engineering product page than a personal blog.

## Site Structure

- `index.html` contains homepage navigation, the entry to Project Arcade, the linked project grid and leadership sections.
- `editorial.css` and `styles.css` provide the homepage layout, responsive styling, filters and motion states.
- `script.js` handles homepage interactions; source records remain in `project-data.js`.
- `case-study-data.js` contains the 16 editorial stories; `case-study.html`, `case-study.js` and `case-study.css` render the pages, chapters, downloads and gallery lightbox.
- `case-study-media.js` records source media types/dimensions and the existing complete Seat CAD presentation.
- `exploded.js` and `exploded.css` supply the shared reversible animation preview.
- `assets/editorial/animation-covers.json` selects matching initial-pose covers.
- `assets/` contains optimized image assets used by the deployable site.
- `README.md` contains local preview and deployment instructions.
- `AGENT_HANDOFF.md` contains implementation notes for future agents.
- white-home-20261011.css and white-case-20261011.css provide the white theme; skills-card-20261012.js (the skill cards) is unreferenced since 2026-12-04; project-3d.html shows the same case content in studio mode, the one Project Arcade opens over its hall.
- `experience.html`, `arcade-20270122.js/.css` and `play/20270204/` are Project Arcade.

## Key Sections

### Hero

The hero communicates the current role, engineering focus, and broad portfolio signals. It should stay concise and should not become a full biography.

Since 2026-12-04 there is no skills ticker above the hero name (removed at the owner's request; its script and CSS stay in the repository, unreferenced). See HOMEPAGE_PRESENTATION.md for the current hero rules.

### Selected Work

The selected work grid links to 15 of the 17 native case pages. Preserve homepage order
in case numbering and next-project navigation: Steering, Vine Robot, FSAE Racecar Brake, jA/Cket, LiDAR Scanner, Javelin, Material Testing, AURA, Carbon Seat, Driver Seat, LineFollower, Pool Sniper, Telecaster, Education, and FTC (order since 2026-12-25); the CFD page and Smelly have no number and lead on to Steering.

### Flagship Program

This section explains Olin Electric Motorsports as the main leadership and systems-engineering context.

### Capabilities

This section maps projects to reusable engineering skills: CAD, simulation, fabrication, testing, controls, and technical communication.

### About

The about section should remain career-focused. It should reinforce engineering identity, current role, Olin College context, and technical growth.

### Contact

The contact section should keep actions simple: email, LinkedIn, and resume or portfolio links.

## Content Rules

- Keep all public-facing site copy in English.
- Prioritize engineering evidence over personality copy.
- Do not add non-career personal sections.
- Do not add deployable video assets or video UI.
- Keep detailed project metrics inside project case studies.
- Keep homepage stats broad and recruiter-readable.
- Keep Formula SAE leadership current as `Mechanical Lead`.
- Preserve the promotion narrative from `Cockpit Lead` to `Mechanical Lead`.
- Frame fabrication-heavy projects as engineering work, not personal-interest content.
- Keep project-card covers simple, image-first, and technically legible.
- Preserve clear hover and focus states for primary actions, filters, case navigation, gallery controls, and project links.

## Local Preview

See LOCAL_PREVIEW.md (Claude Code preview config "portfolio" → ../serve.ps1, http://localhost:4173/).

## Deployment

Production is Vercel, deployed automatically from GitHub kefanwu-overscope/kefanwu-portfolio branch main; www.kefanwu.com is primary and the apex redirects to it. Release steps: ../.claude/skills/website-release/SKILL.md.

## QA Checklist

Before deployment, verify:

- The local server returns HTTP 200.
- `script.js` passes syntax check.
- All referenced `assets/...` files exist.
- There are no deployable movie files in `assets/`.
- The homepage text is English.
- All 17 project cards open the correct native case page, including keyboard and modified-click navigation.
- Case-page chapters use distinct images; the remaining gallery excludes those images, and zoom still reaches all original sources. Records and downloads work.
- Photographs fit their media area; CAD and chart labels remain fully visible, including the complete Seat CAD view and its Original link.
- Initial covers match the animation's progress-zero pose, camera and projection.
- Detail previews stay within 640 CSS pixels and support forward/reverse wheel, touch and keyboard input.
- Filters work for each category.
- Mobile layout has no horizontal overflow.
- Case numbers and next links follow the 15 homepage projects in order; the CFD page and Smelly have no number.
- The hero action, highlighted navigation and workshop preview open the 3D Studio; the large preview follows all projects and precedes approach.
- Animation startup retains an opaque source poster until a decoded frame is drawn; the stage keeps its 160 ms fade.
- Contact links are correct.

## Maintenance Notes

> Source facts and galleries live in **`project-data.js`**. Editorial structure
> lives in **`case-study-data.js`**; media types and dimensions live in
> **`case-study-media.js`**. Native pages combine these without replacing
> the original records. The studio has 16 project exhibits (Education included since 2026-09-26; the jacket, project 04 since 2026-12-24, has none yet).
> See `AGENT_HANDOFF.md` for integration details.

Most content updates should happen in `project-data.js` inside the `projectData` object.

To add or revise a project:

1. Add optimized images to `assets/`.
2. Add or update the matching project card in `index.html`.
3. Update source facts in `project-data.js` only when the source record changes.
4. Update the matching `case-study-data.js` story, distinct valid chapter image indexes, numbering and cyclic next links; keep all originals reachable and bump changed runtime cache strings.
5. Re-run the QA checklist.

To revise homepage positioning:

1. Update hero copy in `index.html`.
2. Keep stats broad and role-oriented.
3. Avoid replacing career signals with project-specific details.
4. Check desktop and mobile layouts after editing.

To revise a project cover:

1. Render animation progress 0 through `tools/exploded-render/render_initial_covers.py`.
2. Preserve the delivered frame's scene, camera and normalized projection.
3. Pack responsive variants and the runtime catalogue with `pack_initial_covers.py`.
4. Keep homepage and case-page fallback sources synchronized with the catalogue, then run `validate_initial_covers.py`. Original gallery images remain unchanged.
5. For full-bleed section backgrounds, use source photos without baked-in page text and control composition with CSS crop and scale.

## Current Portfolio Emphasis

The site currently emphasizes:

- Formula SAE mechanical systems and leadership.
- Steering, braking, cockpit, seat, and vehicle integration work.
- Robotics and scanning systems.
- CAD/CAM, FEA, MATLAB, testing, and fabrication.
- Hands-on manufacturing using CNC, waterjet, lathe, TIG, additive manufacturing, and laser cutting.
- Engineering communication through concise case studies.
