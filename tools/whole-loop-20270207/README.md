# "Own the whole loop.": the film of the Approach section

The homepage's Approach section shows one steering system as a drawing, with the stress in its lower shaft, in steel, closing up, and finished in the chassis. Everything the page loads is in `assets/whole-loop-20270207/`; `whole-loop-20270207.js` plays it. How it behaves on the page is in `HOMEPAGE_PRESENTATION.md` (2027-01-02).

This is the film of `tools/whole-loop-20270206/` with the printed lower bearing cage in it. Same length, same times, same photograph files; the drawing, the stress and every frame were made again.

## What is real and what is a presentation choice
- **Model.** Geometry, colours, holes, screws and proportions are the site's own steering model; nothing is added. The lower bearing cage is the printed one of `tools/steering-cage-20270207/` (fork and screws drawn from a photograph) with its square tube as long as on the car. Finishes, studio light and tone curve are the shared ray-tracing pipeline's.
- **Left out:** the clamp and the sensor stop. The lower shaft, its two cross screws with their nuts, the bearings and everything else are shown.
- **The lower bearing cage** with its bearing is not in the drawing and not there while the stress shows. It comes in with the steel, black, 20 mm above its place on the shaft, and slides down to it just before the lower shaft is home (`CAGE` in `rig.cjs`). Its place is the photograph's, not the published model's: 38 mm further up the shaft and 0.2 mm across, the one shift that lays ring, fork, nuts and tube on the photograph. It does not turn with the shaft.
- **Camera.** Fitted once to the photograph; it never moves and there is no zoom.
- **Steering angle.** In the photograph wheel and column are turned a little. The model is turned with the site's own kinematics (`steer.cjs`): 1.40 degrees at the wheel, 1.36 at the middle shaft, 1.40 at the lower shaft, and 0.40 mm of rack travel. Fitting the joints gives 1.16 degrees, fitting the six grip screws 1.38. What is left between model and photograph at the left rack end, about 3 mm, is not steering and was left alone.
- **Stress.** The saved von Mises field of the lower shaft in the steering tour's colours, drawn at 84 % over white and only where the shaft can really be seen. No value or scale is shown.
- **The space between the parts** is chosen so that each part can be seen (mm, from the rack outwards: `GAPS` in `rig.cjs`). `clearance.cjs` checks that nothing passes through anything while they close.
- **Photograph.** Its own pixels: Display P3 converted to sRGB, cropped, scaled down, metadata removed. No retouching. It is not in this folder.
- The model has no cross between the yokes of the universal joints.

## The times (seconds)
0 to 1.5 ink over a light first drawing; 1.6 to 2.3 the stress runs up the shaft, 3.0 to 3.4 it goes; 3.3 to 4.1 drawing to steel (the ink is light grey before the steel is half there); 4.3 to 7.2 the closing; 7.45 to 8.25 the photograph comes up under the model as one plain rectangle; 8.03 to 8.18 the model goes; 8.6 the end. The first heading is black with the drawing, the second with the steel, all three with the photograph.

## Making the pictures again
The model comes first: `node car.mjs <work copy of the site>` writes the package with the long square tube (not published), and the pipeline's `export.cjs steering car --manifest ...` its `pkg/steering/car`.
The scripts expect the shared ray-tracing pipeline (a work copy of `tools/ray-traced-20270206/`) beside this folder as `../render` (the exported steering package, the finishes, the studio, `gpu.py`), the site in `../render/site`, and a folder `pkg/` and `tmp/` here. `env.sh` of the pipeline gives `$N` (node), `$PY` (python), `$BL` (Blender), `PLAYWRIGHT_MODULE`. The fitted camera is `photo-camera.json` here; the scripts read it as `../render/pkg/steering/photo.json`.

    $N steer.cjs 1.4                    # the model at the steering angle, with the cage at the photograph's place
    $N clearance.cjs                    # must say PASS
    $N exact.cjs 3 && $N axes.cjs       # part, depth and normal through the camera; the stress picture; the centre lines
    $PY lines.py apart                  # traces the drawing from them
    $PY photo.py <photograph>
    $N poses.cjs                        # every sixtieth of a second of the closing; then Blender with frames.py, --scale 1.2
    $PY web.py <frames> ../../assets/whole-loop-20270207 1 2 74 64
    $N first.cjs $PY && $N record.cjs   # the picture that stands there first; provenance.json
    $PY registration.py                 # the steel lies on the drawing

`shots.cjs` takes pictures of the section at any size and time, `near.cjs` measures it as a visitor meets it, `load.cjs` the first load of the page.

## What the page loads
`film-d.bin` (desktop, 60 pictures a second) and `film-m.bin` (up to 720 px, 30 a second) hold WebP pictures one after the other: the parts standing apart, the closed model with clear ground, the stress, then the frames. `film.json` holds the strokes of the drawing, the centre lines and where each picture starts (`sets.d.at`, `sets.m.at`). `?loop=film` plays the film whatever the visitor's settings, `?loop=photo` shows the photograph; `__loop.at(seconds)` stops at one moment.
