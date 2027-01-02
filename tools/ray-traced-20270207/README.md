# Ray-traced homepage cards, second round: jacket, LineFollower, Pool Sniper, guitar education kit, FTC robot

Made like the steering, brake and scanner cards (`tools/ray-traced-20270206/README.md`: export from the site's own stage, Blender 4.5.9
Cycles, one white studio, Chrome's WebP encoder). Covers in `assets/editorial/home-traced-20270207/`, hover animations in
`assets/exploded/home-traced-20270207/`, manifest `assets/exploded/manifest-white-20270207.json`. The steering card in the same folders is from
`tools/steering-cage-20270207/`. Only the homepage shows them: the project pages keep their covers and live models.
Geometry, poses, order, pace (150 frames at 60 a second) and camera are the site's. Nothing is added, no generative tool is used.
`tools/room-tests/home-traced.test.mjs` checks the files.

## Make them again (Git Bash)

Copy the content of `tools/ray-traced-20270206/` and then of this folder into one work folder outside the repository, set the values named in `env.sh`, and run there:

    . ./env.sh; mkdir -p tmp; X="$N --max-http-header-size=1000000 export.cjs"
    for k in jacket ftc pool lineFollower education; do $X $k cover; $X $k card --card card --frames 0-149:150 --size 1280x854; done
    ray jacket/jacket.py cover --out $R/jacket --samples 3072; ray jacket/jacket.py card --frames 0-149 --samples 640 --out $R/jacket/frames
    ray ftc/ftc.py cover --out $R/ftc --samples 2048;          ray ftc/ftc.py card --frames 0-149 --samples 512 --out $R/ftc/frames
    for k in pool lineFollower education; do ray $k/card.py cover --out $R/$k --samples 1024; ray $k/card.py card --frames 0-149 --samples 512 --out $R/$k/frames; done
    $PY jacket/hold.py jacket; $PY jacket/hold.py ftc; $PY small/same.py pool lineFollower education
    export LABEL=home-traced-20270207 BEFORE=manifest-white-20270206.json; K="jacket ftc pool lineFollower education"
    $N cards/encode.cjs $K; $PY cards/pack.py $K           # cards/<key>/assets in the site's layout, and entry.json

| file | what it does |
|---|---|
| `jacket/common.py` | jacket and ftc: fades mixed in the page's own colours, parts that bend keep their grain |
| `jacket/hold.py` | a pixel that changes by 2 of 255 or less keeps its earlier value, or the encoder draws still parts a little differently in every frame |
| `small/common.py` | the other three: clear sheets, foil, rolled metal, wood, copper |
| `small/calibrate.py`, `<key>/gain.json` | painted, printed and moulded finishes get the median shade of the real-time picture (needs the picture's part numbers, switch `--ids`) |
| `small/same.py` | equal poses get the same picture |

`cards/pack.py` moves a chunk's last frame to the next chunk where a chunk would pass 256 KB (once: the jacket's tenth).

## What is set by eye, and what is an aid

Roughness, grain and lights are set by eye; none of them is a measurement.

- **jA/Cket.** The half-transparent wall is thinner than on the site (.24, there .46) and its folds are twice as deep; no photograph of the jacket was used, so how clear and how wrinkled the real one is stays open.
  The red funnels shine a little in their own colour, in place of the light that bounces inside them.
- **FTC robot.** Satin aluminium after the drivetrain photograph on the project's page.
- **Pool Sniper.** The clear side does not bend light, and its mirror image is turned down to about 4 percent: at full strength it hid the gear. The thin lines along its cut edges are left out.
- **LineFollower.** Wires shine a little in their own colour. The creases of the battery's foil are a pattern of ours. The wheels have motion blur in the animation (0.8 of a frame), or the grooves of the tread flash.
- **Education kit.** The copper tape is pressed-down foil with a pattern of ours, a little brighter than before.

Still parts change a little more from frame to frame than before (mean 0.7 to 1.2 of 255), because metal mirrors what moves beside it and the encoder follows.

**Tried and left out:** the Mk.7 seat (its unfolded sheet was paler and no clearer) and the material tester (no visible gain at the size of a card). Telecaster had been tried in the first round.
The vine robot, Javelin, AURA and the carbon seat were not tried.
