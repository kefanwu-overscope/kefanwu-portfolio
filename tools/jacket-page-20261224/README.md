# The jA/Cket page (2026-12-24)

Everything the seventeenth project's page and card need beside the model: the model itself, its covers and the renders of it are
`tools/jacket-model-20261223/`. The project stands at place 04; its key is `jacket`.

| File | What it does |
|---|---|
| `data.mjs` | the numbers of the two charts, held to the page's text by `tools/room-tests/jacket-page.test.mjs` |
| `charts.mjs` | draws the two charts as vectors, each in four sizes that the page's width chooses between, so that no word is under 11 px; `--check` compares |
| `thermometer.mjs` | renders the figure "How the temperature was read", in Chrome |
| `crop.py` | cuts the gallery's first picture out of the cover's render |
| `provenance.mjs` | writes `provenance.json` of `assets/jacket-20270116/` and `assets/jacket-20270118/`; `--check` compares |
| `frames.mjs` | draws the card's 150 frames, the story's 121 frames and the places of the named parts, in Chrome |
| `pack.py` | turns those into frames, chunks, manifests, the cover list and the callouts' anchors |

```
node tools/jacket-page-20261224/charts.mjs [--check]
PLAYWRIGHT_MODULE=<playwright> node tools/jacket-page-20261224/thermometer.mjs [--out DIR]
python tools/jacket-page-20261224/crop.py
node tools/jacket-page-20261224/provenance.mjs [--check]
PLAYWRIGHT_MODULE=<playwright> node tools/jacket-page-20261224/frames.mjs <work folder>
python tools/jacket-page-20261224/pack.py <work folder>
node --test tools/room-tests/jacket-page.test.mjs
```

Nothing here overwrites a published file: a changed picture or frame set gets a folder with a new date.

## What the page says, and of what kind it is

- **Measured:** the cold heatsink's surface temperature (infrared thermometer through the outlet, every 30 seconds), 96 W in the
  full-loop test, and the processor temperatures and powers in the logs of the PC cooler.
- **Reported by the team:** about 40 minutes of run time, 9.59 lb for the whole system.
- **Observed:** no leak in any orientation tried.
- **Calculated:** the model's temperatures. It was tuned to the runs it is compared with, and one fixed number of degrees, chosen by
  hand, was subtracted from its curve for each run (2, 9, 28 and 27: the correction). The page and the chart always show both
  results, before and after it.
- **Estimated or assumed, before the build:** everything the model and the energy balances say about the jacket: flows, water and
  hot-face temperatures, the 103 W. The validation on the PC cooler does not cover them.
- **From the CAD:** 371 and 310 mm.
- **Not measured, and said so:** the temperature and the flow of the air.

The temperature is the heatsink's surface everywhere, never the air's. What this record does not cover, the page
does not describe.

The team's plot of the test was read by eye, to about 0.1 degrees, and drawn again; `data.mjs` holds the 14 values. The chart of the model sets
the runs side by side, not on a power axis: in the last two the model was given 250 and 300 W, and the logs show about 242 and 265 W.

## Schematic, in the pictures of this folder

- **The thermometer:** a plain pistol shape of no make, with a blank display and no hand, in the tour's yellow and black. Its distance from the outlet is for the
  picture only.
- **The clear outlet** in that figure. The real one is printed and opaque.
- **The sight line and the ring:** they follow the outlet's axis to the ends of the fins in the model. A real infrared
  thermometer reads a spot that grows with the distance; no size is meant.

What is schematic in the module itself is listed in `tools/jacket-model-20261223/README.md`: the water and air lines, the fans' slow turn, the
Peltier modules' look, their short leads, the plain pump, radiator, fans and fittings.

## The card and the story

- **Card:** 150 frames of 640 x 427, frame i at progress i / 149 of the published motion, played at 60 a second
  (`assets/exploded/manifest-white-20261224.json`). The camera stands still. Frame 0 is the cover's pose. The module opens to the middle,
  rests, and closes; the last frame is the first again, so a card that is left goes back without a jump.
- **Story** (`?story=classic`, and wherever the tour does not play): 121 frames of 1280 x 854 for the page without a live model, four steps in
  `project-motion-notes.js`, one named part a step in `project-motion-labels.js`.
- **Drawing-in:** the card's line sheet `assets/editorial/lines-20261224/` (`tools/card-lines`) and the page's
  `assets/detail-drawing-20261224/`.

## Without an exhibit

The studio has no exhibit of this module yet. The studio's list leaves it out and keeps the other numbers; the project's 3D page
works as every other.
