# Project animations, starting covers and progressive loading · 2026-09-13

## The jA/Cket module's frames · 2026-12-24

`assets/exploded/jacket-20261224/`: 150 card frames (640x427, `sd`, 60 a second) and 121 story frames (1280x854, `hd`), drawn from the published
model with the cover's fixed camera by `tools/jacket-page-20261224/frames.mjs` and packed by `pack.py`. The homepage reads
`assets/exploded/manifest-white-20261224.json`, the project pages `manifest-detail-white-20261224.json`: the 2026-12-23 manifests with this
project added. In the homepage's, AURA's entry is new too: 150 frames of the tour's model in `assets/exploded/home-models-20261224/`, made by
`tools/home-models-20261224/`. Every other entry is unchanged.

## Steering model tour v2 and homepage card passes at 60 frames a second · 2026-12-04

Commit: this entry's own commit, parent 39fae861 (one release with both parts).

The steering tour (detail pages only) is now eleven beats and shades every beat the
same way; it still uses its own ideal rig within ±45° (steering's homepage frames and the
3D Studio exhibit are unchanged). Details: AGENT_HANDOFF.md (2026-12-04).

Homepage card passes at 60 frames a second: agent design, not owner-approved (details in
`AGENT_HANDOFF.md`, 2026-12-04, part 2). The homepage now reads
`assets/exploded/manifest-white-20261203.json`. Fourteen entries point at new card-only SD sets in
`assets/exploded/card-motion-20261203/sd/<key>/` (150 frames at 640x427, rendered for 60 frames a
second with the current Three.js inspector and the cover's fixed camera, `"fps": 60` in the entry;
chunks in `sd/chunks/<key>/`; provenance per card and the plans, packages and tools in
`tools/card-motion-20261203/`). Steering and telecaster keep their published 121-frame entries. The
detail catalog, its HD frames, anchors and masks, `assets/studio-motion/index.json` and the room
exhibits are unchanged, so the detail pages keep the published motion and timing. `exploded.js`
plays an entry with `fps` one pose per display frame (see its `evenSteps`); an entry without it
keeps the 40-frames-a-second pass. Homepage set: 2,342 frames, 179 chunks, 24,127,790 bytes (was
2,032 frames, 153 chunks, 20,445,842 bytes); only a card that plays is downloaded. The interaction
described below was replaced by the 2026-12-03 mouse-rest and press-and-hold rules
(`HOMEPAGE_PRESENTATION.md`).

## Steering detail pages use a model tour, not the scroll preview · 2026-12-03

On steering's two detail pages the live model now plays a self-running tour in
the first screen instead of the scroll-driven story; `?story=classic` keeps the
old one. The homepage card frames and the 3D Studio exhibit are unchanged and
still follow neutral → −90° → neutral (the illustrative ±90° rig); the tour uses
its own ideal rig within ±45°, checked by tools/model-tour/clearance.cjs (0 new
contacts over 1,801 poses). Details: AGENT_HANDOFF.md (2026-12-03) and
tools/model-tour/README.md.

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
- Homepage cards use `assets/exploded/manifest.json` at 640×427. Fifteen existing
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

## Confirmed carbon build record · 2026-09-13

The actual build uses Easy Composites EL2, 20 main plies of 3K 200 g/m² twill
and 5–10 local patch plies. Existing rendered layers are a visual illustration,
not a physical-ply count. Runtime and manifest labels show layup progress only.
Historical provenance keeps the true generator layerCount (10); no render,
cover, texture or chunk bytes are changed in this documentation release.

## Current media presentation delivery · 2026-09-13

Prepared against production `a67a49ad080364590494793ce5641066dc399ffc`;
page cache revision `media-polish-20260913`. Evidence belongs in
`../.codex/media-polish-20260913/`; `acceptance.json` and `browser-local.json`
must report `status: passed` before release. Acceptance and publication remain
pending. The planned backup is
`C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-13-media-polish`;
its release metadata and deployment verification establish the final commit and online status.

The shared homepage/case-page loader keeps the source poster fully opaque beneath
the decoded stage during its existing 160 ms fade. Stage visibility depends on
the actual drawn frame index, so a requested or numerically advanced pose cannot
reveal an undrawn stage. Reset and reduced-motion behavior retain the source cover.

The original 2,032 frames, 159 chunks, 24,347,588 image bytes and all matching
initial covers remain. The three-request limit, four-frame bootstrap, fallback,
160 MiB decoded-memory budget, motion timing and source geometry are unchanged.
No render or repack is required for this presentation correction.

The large studio portal now follows the full project grid and precedes approach;
primary/nav studio links remain. Case pages use distinct chapter media and an
unused-images gallery, while all 93 original references remain available in zoom.
Photographs have less white space; CAD and plots retain complete contain-fit views.

## Preserved native-page integration · 2026-09-13

Prepared against production `9608b5d`; revision `case-pages-20260913`.
The planned backup is `C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-13-case-pages`. Its
`release-metadata.json` and `deployment-verification.json` establish exact commit
and online status when publication completes.

The homepage and all 16 native case pages share the existing animation loader.
Case pages add 64 chapters, source records, downloads and image zoom; homepage
project cards navigate directly instead of opening a project modal. Detail
previews are capped at 640 CSS pixels. The homepage also has prominent 3D Studio
actions and a workshop preview after the project grid and before approach.

All 16 covers now derive from progress 0 with the delivered camera and normalized
projection. Forty-eight responsive files use
`assets/editorial/animation-start-20260913/`, selected through
`assets/editorial/animation-covers.json`. Old cover files remain available.

The 2,032 static 640×427 WebP frames, 159 lossless chunks and 24,347,588 image bytes
are unchanged from `9608b5d`. No frames, animation timing, encoding quality, source
models, CFD fields or original gallery images are replaced by this integration.
Four long sequences have 145 frames; twelve have 121. Original sequences remain
in `functional-20260913/`, `refined-20260913/` and `flight-20260913/`.

## Interaction

Hover and scroll over a homepage card or the case-page preview to advance or
reverse; outward input at either endpoint scrolls the page. Touch and keyboard
sliders retain subpercent progress. Case-page previews stay within 640 CSS pixels
so the 640×427 frames are not enlarged. Leaving the preview or opening an image
lightbox restores the initial cover; hidden/filtered cards also reset. Carbon
reports its completed ply count. Full-sweep easing remains unchanged.
Only the active sequence loads, with at most three requests in flight. The first
four-frame chunk allows a usable pose before the complete sequence arrives;
available frames draw progressively while remaining chunks load. A requested
pose is prioritized, and individual WebP requests provide fallback when chunk
transport fails. Chunk offsets are zero-based ranges into unchanged frame URLs.
The cache permits at most two sequences within 160 MiB; a 145-frame sequence
estimates 151.16 MiB. Reduced motion changes frames directly. Failed downloads
leave the cover usable.

The 159 chunk requests replace 2,032 individual image requests, a 92.18% reduction,
with exactly the same 24,347,588 compressed image bytes. A deterministic loader
model using 100 ms RTT, 10 Mbps and 2 ms decoding gives a median first usable pose
of 206 ms versus 5,678 ms for the previous loader. This is a simulated comparison
from `../.codex/motion-loading-20260913/loader/benchmark-final-assets.json`;
actual network and device timing must be measured separately.

## Geometry, materials and source interpretation

- Steering follows neutral → −90° → neutral. All 121 rendered poses plus each
  integer angle (210 unique combined poses) introduce no new contact pairs;
  maximum source upper-yoke penetration remains 0.00630016 scene units. The source
  lacks explicit joint cross pins and rack teeth; this is a kinematic illustration.
- Pool retracts along its source +Y axis by 0.14 scene units (about 23.17 mm).
  Retraction occupies 64% of the cycle, hold 8%, release 12%, and rest 16%.
  The fixed 250 mm support remains stationary; continuous path analysis places
  its first new solid obstruction at 0.148417 scene units. The displayed stroke
  retains about 1.39 mm clearance. The original simplified rack/pinion tooth
  overlap varies from 0.0017343 to at most 0.00228265 scene units during meshing;
  this limitation is explicit, not presented as a perfect tooth contact model.
  All 145 sampled poses add no new contacting component pairs. Meshes and axis
  spacing are unchanged. Cycle timing is illustrative, not measured launch speed.
- LineFollower uses its real wheel centers and X axle. The complete chassis yaws
  ±10°, both wheels complete two nominal turns, and differential rotation follows
  the yaw. Translation is suppressed to keep the model on the card; this does
  not claim a measured path or controller response. All 121 sampled poses add
  no new contacts. All three mechanisms pass reverse/random seeking without drift.
- AURA retains all 37 source components and 106,314 triangles. Eleven extraction
  stages pass 1,100 path samples and 66,476 continuous triangle tests with no new
  interference or floor crossing; 435 seeks have zero drift. Wheel/axle/fork and
  embedded fasteners retain their source grouping where independent extraction
  fails strict checks. Thirty-five source contact/intersection pairs are recorded.
- Carbon copies the complete original cover material graph. The shell and all
  ten plies share a single material and source-space coordinates; the weave does
  not slide or rescale during deformation. Same-point render comparisons differ
  by at most 2/255 in channel values. The original cover file is preserved. All 363
  carbon and 435 tensile seeks match the previous geometric motion exactly.
- The orange tensile specimen keeps its original fabric roughness/noise/bump.
  Both ends stay clamped; the upper grip stretches and separates it into retained
  halves. This is a qualitative fracture display on the documented photo-based
  reconstruction, not a measured stress-strain or fracture-load result.
- Vine uses a translucent double-wall film at the actual outlet; hardware stays
  fixed. Its cover now matches the exact retracted starting pose. Scanner/Smelly
  retain guide-axis gantry motion, with Smelly's coupled four-start screw.
- Javelin combines whole-airframe flight sway with all four propellers rotating
  around their measured axes. Telecaster completes a rigid 360° turntable cycle.
  `display_motion.py` preserves source mesh and material data; pose evidence in
  `../.codex/motion-loading-20260913/poses/` checks source preservation and
  forward, reverse and random seeking. These are display motions.
- Education retains its 23 strict assembly stages and matched original V2 STL
  layout. Its cover now shows the separated starting pose at progress 0 from
  the same animation camera; the assembled endpoint remains available by scrubbing.
  Existing display-fit adjustments are about 2.319 mm at the neck and pickup
  front plate, plus a common floor lift; they are not manufacturing tolerances.
  No accepted stage uses the optional numerical seam extension.
- Brake heating, the connected driver-seat unfold with 44 holes and two existing
  render-only corner reliefs, and FTC disassembly retain their prior verified
  behavior. Original GLBs and galleries remain unchanged.

## CFD and matching covers

The current CFD cover shows the steady pressure field and physical-time path
markers at animation progress 0, matching the initial camera frame. The existing real Fluent 24.1.0
solve completed 400 iterations: 377,141 tetrahedra, 47,450 wall triangles and 49
numerical paths. Pressure remains −10645.81 to +7817.95 Pa, without clipping.
The zero-centered asinh scale (750 Pa) uses blue for negative and orange/red for
positive gauge pressure. Legend and wall share one color transfer.
Very low minimum orthogonal quality (~3.187e−9), no prism boundary layer or
grid-independence study, and first-order transport limit aerodynamic accuracy.
The original lost case is not reproduced exactly. Native case/data and raw fields
remain in the previous evidence folder and must accompany the recovery backup.

The initial-cover wrapper stages the scene at the delivered 640×427 resolution,
renders a 48-sample proof, then produces an 1800×1200 master at 192 samples with
the same geometry, materials, lighting, ground and camera. Pixel aspect
1:1.00078125 compensates for the rounded animation aspect ratio so normalized
projection remains matched. Responsive widths are 480, 960 and 1800 pixels.

All 16 covers, including CFD, use progress 0. Vine is retracted and Education is
separated. `assets/editorial/animation-covers.json` supplies both page types;
static fallbacks should match its records. Per-project provenance accompanies
the new files, and all 66 prior cover images remain preserved.

## Verification and recovery

Current media-polish acceptance belongs in `../.codex/media-polish-20260913/`
as `acceptance.json` and `browser-local.json`, each with `status: passed`.
Preserved cover and case-page evidence is in `../.codex/case-pages-20260913/`.
`content/editorial-validation.json` checks all 16 stories, 64 chapters, valid
gallery references, source preservation, the CFD download and next-project cycle.
`initial-cover-validation.json` records frame-zero scene/camera/projection checks,
new variants and preservation against `9608b5d`. Runtime and browser reports
cover native navigation, previews, fallback, original-image zoom and responsive
layouts for that preserved delivery. Those reports do not establish acceptance
for the current media-polish revision.

Retained motion evidence remains in `../.codex/motion-loading-20260913/`,
`../.codex/motion-refinement-20260913/` and the earlier functional/CFD folders.
The transport records verify every slice against original WebP bytes, with no
image-byte overhead. The quoted loader benchmark is the prior deterministic
simulation; it is not a new production timing measurement.

The planned backup is
`C:/Users/oc/Desktop/kefanwu-portfolio-backup-2026-09-13-media-polish`.
Recovery requires current/previous Git releases, working-copy source and bundle,
new/old cover masters, animation PNG masters, source CAD, Fluent case/data and
the required earlier controller caches. Release metadata and deployment checks
establish publication. Compare production files with canonical Git blobs and
disable archive line-ending conversion. Preserve unrelated LOD experiments.
