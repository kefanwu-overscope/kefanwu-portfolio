# Ray-traced homepage cards: steering, brake, LiDAR scanner

The homepage cards of these three projects show path-traced pictures of the site's own models: covers in
`assets/editorial/home-traced-20270206/`, the hover animation in `assets/exploded/home-traced-20270206/`, and the manifest
`assets/exploded/manifest-white-20270206.json`. How they behave on the page is in `HOMEPAGE_PRESENTATION.md` (2027-01-02).
Since `home-traced-20270207` the steering card shows the printed lower bearing cage (`tools/steering-cage-20270207/README.md`, "Printed carbon-fibre nylon" in `models.json`).
Five more cards, and what their making needs besides this folder: `tools/ray-traced-20270207/README.md`.
The project pages, the arcade and the link previews keep their real-time pictures. `tools/room-tests/home-traced.test.mjs` checks the files.

The site's code opens a model in headless Chrome, in any state of its motion, and writes it out with its finishes and the exact camera.
Blender 4.5.9 (Cycles, OPTIX, command line) draws it in one white studio. Geometry, holes, screws, poses, order and timing are the site's:
steering 121 frames at 40 a second, brake and scanner 150 at 60. Nothing is added, nothing is retouched, no generative tool is used.

## Make them again (Git Bash)

Copy this folder to a work folder outside the repository, set the values named in `env.sh`, and run there:

    . ./env.sh; mkdir -p tmp
    X="$N --max-http-header-size=1000000 export.cjs"
    $X steering cover; $X steering homecard --card card --frames 0-120:121 --size 1280x854
    steering cover --out $R/steering --samples 1024; steering homecard --out $R/steering/frames --frames 0-120 --samples 512
    $PY steering/same.py                                   # equal poses get the same picture
    $X brakeSim cover; $X brakeSim card --card card --frames 0-149:150 --size 1280x854
    ray brake/render_brake.py cover --out $B --samples 1024; ray brake/render_brake.py card --frames 0-149 --samples 512 --out $B/frames
    $X scanner cover; $X scanner card --card card --frames 0-149:150 --size 1280x854
    ray scanner/card.py cover --samples 2048 --out $R/scanner; ray scanner/card.py card --frames 0-149 --samples 768 --out $R/scanner/frames
    $N cards/encode.cjs; $PY cards/pack.py                 # cards/<key>/assets in the site's layout, and entry.json

`encode.cjs` reads `<folder>/cover.png` and `<folder>/frames/`. `gpu.py` lets one render run at a time and waits
while another program uses the card. On one RTX 5080: brake 12 minutes, scanner 22.

| file | what it does |
|---|---|
| `export.cjs`, `lib.cjs`, `page/` | the site's own stage in Chrome -> model, finishes, camera, today's picture, part numbers |
| `model.py`, `studio.py`, `finishes.py`, `tone.py`, `render.py`, `models.json` | model into Blender, lights, finishes, light -> page colours, stills and frames |
| `steering/steering.json`, `brake/`, `scanner/` (with `trial3.py`) | each card's own finishes and lights |
| `compare.py` | distances between the outlines and the real-time renderer's |
| `cards/encode.cjs`, `cards/pack.py` | WebP at the site's quality; byte ranges, provenance, manifest entry |

## Where the looks come from

Colours are the site's. Roughness, grain and the changes below were set by eye, against photographs of the real parts for the steering and the
scanner and against the site's own finishes for the brake. None of them is a measurement.

- **Steering.** Matt twill plate with an uneven sanded edge, dark grey suede grips, bright turned steel, satin aluminium rack housing, raw dark brackets. The printed lower cage:
  matt black, its layer lines drawn 0.8 mm apart, coarser than a real layer, so that they can be seen at all.
- **Brake.** Ground cast iron with softened grinding lines, light cut edges, satin black caliper. The heat colours the iron itself; as on the
  site they are schematic. The pale caliper's shadow fades with it.
- **Scanner.** Clean copper foil, clear acrylic. Some light is an aid to the eye and not optics: the parts inside the power supply and the plywood shine
  a little in their own colour, the streaks inside the clear edges are washed out, and the supply's black back is mirrored as grey.

Not sure: how large the uneven patches on the plate's edge are, the tint of the acrylic, the number of strands in the cable sleeve, and how clean
the foil is on faces no photograph shows.
