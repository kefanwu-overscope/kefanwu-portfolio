# The steering's lower bearing cage, printed (2027-01-02)

The lower bearing cage on the car is black, printed in PPA-CF, and bolted to a square tube. Until now the site's model showed the CAD's cage in
machined steel. This folder makes the model package the site shows since: `assets/studio-motion/steering-cage-20270207/`.

```
blender -b --factory-startup -P tools/steering-cage-20270207/cage.py     # the meshes -> cage-mesh.json (Blender 4.5.9)
node tools/steering-cage-20270207/build.mjs [--check]                    # the package, from steering-realism-20270118 and cage-mesh.json
```

Four nodes of `fixed_frame` get another mesh under their old names: `mat_steel_part_14` (the cage), `_19` (the square tube), `_30` and `_35` (the two
cross screws). The cage gets a slot of its own, "Printed carbon-fibre nylon"; tube and screws keep the satin steel. All other parts, the camera, the
bounds and the movement are the package's before it.

## What each shape comes from

| | source |
| --- | --- |
| Ring, bearing seat, lip, three standoff holes, place on the shaft | the CAD cage of the package before, measured and drawn with the same numbers |
| Square tube: 19.05 mm, its wall | the CAD tube of the package before |
| Fork: its outline, its thin cheek with the nuts on the car's +x side | read off a photograph through the camera fitted to it (`../whole-loop-20270206/photo-camera.json`), scaled by the 19.05 mm shaft and the 48.3 mm ring |
| The tube's slope (35.6 degrees to the ring's plane; the CAD had 22) and its cut upper end | the same photograph |
| Nuts (11.1 mm across flats) and the screws' threaded ends | the same photograph; the thread is drawn as plain rings |

- The CAD cage is an earlier revision: its fork is the other way round, shorter and flatter. No newer CAD was at hand.
- No photograph shows the fork's other cheek from outside. It is drawn plain there, and the screws end inside it. That is not a statement about the car.
- On the car the ring sits about 38 mm further up the shaft than in the CAD. The model keeps the CAD's place, because the sensor, the bearing and the
  shaft's own drawing go with it. The square tube is therefore 29 mm shorter in the model than on the car and ends in the air, at the place of a chassis
  tube that is not drawn. The homepage's film uses the long one (`build({ onTheCar: true })`) at the photograph's place.
- Inner radii inside the fork, the colour and the fine layer lines are ours, by eye.

## Every picture that shows it

| where | files | made with |
| --- | --- | --- |
| Project page: live model and tour | `assets/studio-motion/steering-cage-20270207/`; the cage keeps the package's own finish in the tour (`STEEL_PARTS`, `FINE.names`) | `build.mjs` |
| The stage's first picture, the card's line drawing, the arrival's drawing | `assets/editorial/home-models-20270207/`, `assets/editorial/lines-20270207/`, `assets/detail-drawing-home-20270207/` | `../home-models-20261224/` |
| The pinned story (`?story=classic`): covers, 121 frames, arrival's drawing | `assets/editorial/steering-cage-20270207/`, `assets/exploded/steering-cage-20270207/`, `assets/detail-drawing-20270207/`, `assets/exploded/manifest-detail-white-20270207.json` | the page's own stage in Chrome; fed the package before, the same run writes the published pictures byte for byte |
| The homepage's ray-traced card | `assets/editorial/home-traced-20270207/`, `assets/exploded/home-traced-20270207/`, `assets/exploded/manifest-white-20270207.json` | `../ray-traced-20270206/`, then `card.py` here: outside the outline of the four parts, before and after, the pictures are the published ones pixel for pixel before encoding |
| The film of "Own the whole loop." | `assets/whole-loop-20270207/` | `../whole-loop-20270207/` |

Project Arcade is not changed: CONE RUSH still shows the CAD's steel cage in its round steering picture and, larger, in BY HAND. The link preview is a photograph of a car.

## Checks

`build.mjs --check`; `../model-tour/clearance.cjs` and `clearance-motion.cjs --beat <id>` (no new contact); inside the fixed frame no triangle of the four
meshes crosses a part (the CAD cage did cross the three standoffs). `tools/room-tests/steering-cage.test.mjs` holds the package to this.
