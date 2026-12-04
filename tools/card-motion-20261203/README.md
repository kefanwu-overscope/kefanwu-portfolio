# Homepage card motion, 60 frames a second (card-motion-20261203)

Provenance of the homepage card frame sets in `assets/exploded/card-motion-20261203/sd/` and of the
manifest that reads them, `assets/exploded/manifest-white-20261203.json`. Every design choice here is an
agent decision (2026-12-03), not an owner decision. The owner asked: "开始优化所有的主页动画，要求更流畅，你可以自由发挥运动方式，但是不要移动镜头"
(make all homepage animations smoother; move things freely, but do not move the camera) and "详情页不用锁定镜头，只是首页锁定"
(the detail pages need no locked camera, only the homepage).

## What these files are

- Card-only sets: only the homepage reads them. The detail pages (`manifest-detail-white-20261024.json`, HD frames,
  annotation anchors, masks, notes), the live 3D model (`assets/studio-motion/index.json`) and the Studio room keep
  the published motion. A card and its detail page share the cover pose (frame 0) but not their timing, and for
  javelin, lineFollower and education not what moves either (the card keeps the airframe, chassis or body still).
- 14 cards: aura, javelin, education, carbonSeat, brakeSim, pool, lineFollower, vineRobot, scanner, materialTest,
  seat, formlabs, ftc and ansysCfd. 150 frames each (149 steps at 60 a second = 2.48 s), SD 640x427 WebP .87, chunks
  as `tools/white-studio/pack.py` makes them. Their manifest entries say `"fps": 60`, which `exploded.js` plays one
  pose per display frame (see its `evenSteps`).
- Steering (its detail pages carry their own model tour, rebuilt in the same release) and telecaster (its motion is a 360-degree turntable, which reads as a
  camera orbit; owner decision pending) keep their published 40 fps entries, byte for byte.
- The camera is the cover's for every frame: each plan renders through the inspector's fixed source camera, fitted
  from the package's `bounds.motion`, which every package here copies unchanged.

## Files

- `plans/<key>.json`: the progress of every frame and the motion package it is read from (`source`; none = the
  published package in `assets/studio-motion/index.json`), with the design policy. Frame i is rendered at
  `progress[i]`; frame 0 is progress 0, the published sample 0.
- `motion/<key>/`: re-authored packages (manifest, `motion.<sha16>.bin.gz`, `build-report.json` with the checks).
  Geometry, materials and the initial-pose buffer are the published files, referenced by relative URL.
- `build.py`: the re-timing plans (scanner, formlabs, vineRobot, ftc, ansysCfd, seat, pool, materialTest, brakeSim).
- `build_motion.py`: the packages (aura, javelin, lineFollower, education, carbonSeat) and the exact resampling of
  formlabs, pool and education (one package sample per frame).
- `smotion.py`: decodes a package as `studio-motion-runtime.js` does and projects it through the card camera
  recorded in the published frame provenance (used for the on-screen motion measure and the checks).
- `render.html`, `render.js`, `render.cjs`: a parametrised copy of `tools/white-studio/export.js` (same inspector
  options, capture and encoder) that renders one plan in headless Chrome.
- `pack.py`: frames into `assets/exploded/card-motion-20261203/sd/<key>/`, chunks, `provenance.json` per card, and the
  manifest (a copy of `manifest-white-20261024.json` with only the 14 entries replaced). It never overwrites a file;
  `--replace` (only while a candidate is built) first deletes this revision's own folders for the named keys.

## Rebuild

Python 3 with numpy and Pillow; Node with Playwright and Chrome (set `PLAYWRIGHT_MODULE`). From the site root:

    python tools/card-motion-20261203/build.py              # re-timing plans
    python tools/card-motion-20261203/build_motion.py       # packages (and their plans)
    <serve the site root over http, e.g. on port 4811>
    node tools/card-motion-20261203/render.cjs http://127.0.0.1:4811 <out>/<key> <key>     # for each key
    python tools/card-motion-20261203/pack.py <out> <key> ...

The renders here were made on one Windows machine (Chrome 158, ANGLE D3D11, RTX 5080); another GPU or driver can
change WebP bytes by a few levels.

## Per card (agent design; px are the fastest point at 640 px wide, source-projected)

| Card | How the frames are made | Before (40 fps) | After (60 fps) |
|---|---|---|---|
| aura | Package: the published straight extractions re-timed; motors out together in opposite directions, then the bearing stack as one rising cascade, fasteners 16 frames ahead of the cover | 145 frames, 3.6 s, 27.5 px/frame (1,100 px/s) | 3.96 px/frame (238 px/s) |
| javelin | Package: airframe fixed; rotors turn 3 whole turns about their published hub axes, rest to rest | 121, 3.0 s, 16.6 px/frame (665 px/s), airframe sways | 13.5 px/frame (808 px/s) |
| education | Package: the common kit lift removed (body still), then each part move on minimum-jerk curves, corners at reduced speed; resampled exactly | 121, 3.0 s, 58.9 px/frame (2,356 px/s) | 12.2 px/frame (730 px/s) |
| carbonSeat | Package: ten placements, one cloth at a time; 6-frame fades on the published opacity attribute; eased approach over 13 frames from published window sample 5 | 121, 3.0 s, 23.9 px/frame (955 px/s) | 16.7 px/frame (999 px/s) |
| lineFollower | Package: chassis fixed; both wheels turn their published angles on their axle (2 turns plus the differential), minimum-jerk | 121, 3.0 s, 7.8 px/frame (311 px/s), whole robot sways | 6.9 px/frame (414 px/s) |
| pool | Re-timing, resampled exactly: retract 112 frames, hold 9 (150 ms), release 28, no dead tail | 145, 3.6 s, 4.8 px/frame (191 px/s) | 3.6 px/frame (218 px/s) |
| brakeSim | Re-timing of the two material tracks on one minimum-jerk curve of their combined change | glow rate highest on the last frame | glow rate peaks at frame 95, about 0 at the end |
| seat | Re-timing: one minimum-jerk curve over the whole unfold | 4.6 px/frame (184 px/s), slowdowns between panels | 4.2 px/frame (250 px/s), even |
| materialTest | Re-timing: stretch and necking (84 frames), then the separation (65 frames) | 0.35 px/frame | 0.40 px/frame |
| formlabs | Re-timing (cadence only), resampled exactly | 4.3 px/frame (172 px/s) | 3.5 px/frame (209 px/s) |
| scanner, vineRobot, ftc, ansysCfd | Re-timing (cadence only): frame i at progress i/149 | 121 or 145 frames, 3.0 or 3.6 s | 150 frames, 2.48 s |

Every pass is 150 frames, 2.48 s on a 60 Hz display. Shorter passes make some peaks per second higher than before
even where the step per frame is smaller (javelin, lineFollower, seat, pool, formlabs, scanner, vineRobot, ftc).

## Checks

- Clearance: re-timings and the exact resamples keep the published poses in the published order (between two
  published samples a rigid part moves along the screw motion between them; deformations interpolate linearly, as
  the runtime does). aura: every pair of parts stays on relative displacements the published checker verified (40
  samples per frame, worst distance 0). javelin and lineFollower: rotors and wheels turn about their published axes
  through angles the published motion visits relative to the airframe or chassis (lineFollower: at every published
  sample the wheel's pose relative to the chassis is a pure axle turn). education: every part keeps its published
  pose relative to every other part at every point of the path (only the common kit lift is removed); the inspector
  draws no ground, and the lowest vertex now dips 0.004 source units below the old Blender floor plane (z = 0).
  carbonSeat: one cloth at a time on the published approach path, between published stored poses by the runtime's
  linear interpolation. No new triangle-level or volumetric check was run.
- Camera: the parts that never move (fork, airframe, chassis, frame, base, body, shell) shift at most 0.02 px over
  each pass (phase correlation against frame 0).
- Frame 0 against the published SD frame 0: byte-identical for aura, javelin, scanner, seat, materialTest, ansysCfd,
  pool, lineFollower, formlabs and brakeSim; pixel-identical for ftc; differs on vineRobot (19 levels, 1,728 px over
  2 levels), education (11 levels, 81 px over 2) and carbonSeat (13 levels, 2,524 px over 2), where the current
  pipeline does not reproduce the published frames either (control renders of the published motion, also without
  the cover captures before frame 0, differ the same way). The
  homepage shows the published cover images until a pose other than frame 0 has decoded.
