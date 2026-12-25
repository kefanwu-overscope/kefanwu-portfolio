# Annotated project motion and studio polish · 2026-09-30

## Line-drawing arrival and drawn callouts · 2026-11-06

Supersedes the callout statements below where they differ.

All projects (17 since 2026-12-24; the jacket's layers are in `assets/detail-drawing-20261224/`) on `case-study.html` and `project-3d.html` open with a frame arrival
(`project-motion-arrival.js`, `assets/detail-drawing-20261027/`): the cover waits as a
grey print, story steps ink once 15% of the stage is in view, the cover develops and the
lines retire. It takes 1.95 s, or 1.6 s below 768 px. A live model's first draw waits for
it. No arrival inside the studio frame, after a card morph, on data saver or 3g and
slower, under reduced motion or with `?arrival=off` or `?draw=off` (per-URL QA switches;
the next link goes back to the default).

Callouts are drawn (`assets/detail-callouts-20261028/`): the note is readable at once
and is not animated, a 1 px leader with no arrowhead draws to the part in 200 ms, and its
dot lands at the end. A leader waits for a running arrival. `?callouts=classic` shows
the earlier rendering and placement on that URL only. Visible text on these pages is at least 11 px.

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


## Fixed composition and component arrows · follow-up to d97015c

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


## Integrated page presentation · follow-up to63d4121

The compact two-column model panel has been replaced with a full-width model
scene occupying the available page height. It has no viewport background, border
or card chrome. The case page uses #181818, matching the existing offline frame
background pixels; live surfaces use a genuinely transparent WebGL clear. Other
inspector consumers retain their original solid background by default.

Annotations appear in280ms and alternate across the page; the model shifts
slightly to make room. On phones the large model stays above its floating notes.
Reduced motion cancels both CSS and active Web Animations. Progress still comes
from the rendered pose rather than the requested seek. This revision has72 notes
across16 projects, including seven readings for bilateral steering.

The main-site steering page now uses the same live controller as its studio
counterpart. Both follow a14-second neutral→−90°→neutral→+90°→neutral sequence
with dwell periods. The steering scroll distance is six model-heights; other
mechanisms retain four. Other main-site projects retain their existing frame
packs and avoid loading Three.js. No source mesh, image or motion binary changes.

Signed motion is computed from immutable source binds in studio-steering-motion.js.
Its nominal Cardan phase is clearance-qualified against the supplied forks, not
a measured trunnion calibration. The source omits cross pins/internal rack teeth
and includes existing internal fit overlaps.433-pose checks found no new contact
pairs; upper-yoke penetration stayed at the neutral baseline, lower yokes stayed
clear. Existing shaft/bearing and concealed rack/housing depth variation is
recorded in ../.codex/steering-bilateral-20260930/. Do not call the entire assembly
zero-penetration or manufacturing validated. One common illustrative rack ratio
is used in both directions, within the original travel envelope.

An analytic envelope covering125,469 decoded source vertices is available to the
initial and full controllers before camera fitting. Browser GPU tests check
transparent RGBA-zero background pixels, default opaque behavior, unchanged
source camera between surface modes, exact±90° extremes and neutral restoration.
Current implementation/evidence and release backup are in
../.codex/page-integration-20260930/. Older sections below document the first guide.

Built from release `2e2096f`. The motion guide follows the observed interaction
of [Rowan Jansens’ Lamp page](https://rjansens.com/projects/Lamp/lamp.html): native
page scrolling holds a model in view and scrubs forward/backward through its
motion. Our controller, layout and notes are independent implementations; no
reference video, model, images, scripts or project text are shipped.

## Shared detail pages

Both case-study.html and project-3d.html use project-motion-story.js/css and the
16-project, 69-step project-motion-notes.js catalog. The original mechanism
animations and their confirmed engineering context remain intact. The main site
uses its existing 1280px offline frame packs; the studio uses its existing live
model. Native scrolling is passive, with a short 95ms response and approximately
four model-heights of travel. A visible progress slider and numbered stages
provide direct access. The studio’s “Rotate the model” switch enables its original
orbit, zoom and play controls; returning restores the guided source view.

Annotations follow applied model poses / decoded frames, not pending requested
progress. Late loads, reverse seeks, repeated cached poses, lightbox close,
cover fallback and WebGL restoration replay the correct state. Pixel rounding
cannot leave a named stage just before its threshold; offline steps round up to
the corresponding available frame. The homepage hover previews keep their prior
behavior. All images use contain within the guide, so narrow/tall models are not
cropped by a wider display area.

Reduced motion and very short windows use explicit stages instead of a long
pinned section. The studio CFD view also uses this readable inline mode on short
phones so the pressure legend, model and notes can all be reached naturally.
The full source gallery, 64 chapters, engineering evidence and 35-line Javelin BOM
remain available below the guide.

## Room transitions, highlights and continuous instruments

Opening and returning fade over 200ms, with a 180ms reveal when the child page is
ready. Entry starts the request immediately. Return paints the retained room
beneath the outgoing page before releasing its iframe. Reduced motion skips the
fade; rapid Back/Forward, stale callbacks and backgrounded returns settle safely.
The original room, camera, light choice and model resources remain resident.

Daylight now uses key .86, hemisphere .54, fill .16, environment .32, cabinet
factor .72, pendant 1.9 and desk baked-diffuse gain .5. Exposure remains 1.3;
source colors/textures and the accepted night values are unchanged. This grades
the existing bake without downloading new lightmaps or replacing materials.

Printer motion runs on a 30Hz active clock and the scope on a 10Hz clock, separate
from camera movement. Visible instruments keep moving after the camera settles.
Hidden/off-screen/reduced-motion/project/resume states pause their phase; return
resumes without advancing through hidden wall time. Visibility uses screen size,
frustum and scope front face, not a GPU occlusion query.

Live instruments require bounded raster redraws. Their current/previous reactive
footprints prevent temporal smearing while stationary RT can converge without a
camera-resolution or geometry-generation reset. Zero-draw caching applies when
those instruments are paused or out of view, not while visible motion continues.

## Validation and records

Run the room tests, motion-story.test.mjs, project-controller.test.mjs and
ambient-lighting-tests.mjs. The orchestration lifecycle suite checks that active
ambient motion preserves RT state and stationary resolution. Browser checks
cover actual transition opacity, guide scrubbing, free view, mobile, reduced
motion, project return, pressure legend and live instrument counters.

The local caption fixture checks all 69 note layouts at 390×640 and 1280×720
(138 measurements); it does not claim to test all model motions. Original
16 manifest hashes and all 48 referenced binary hashes were checked unchanged.
Evidence, screenshots and the verified backup chain are under
`../.codex/studio-polish-20260930/`; release records identify the exact final
commit and its online verification.
