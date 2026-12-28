# The steering model's bearings and cross screws (2026-12-23)

The owner's request, in English translation: in the full assembly the lower steering shaft is missing two screws, and there
is no bearing in the bearing cage; fix this. How it is done, below, is the agents' judgement.

The published live model of the steering had two bearing cages without bearings and a lower shaft with two empty cross
holes. This folder makes the missing parts once, for every place that shows the model.

| File | What it does |
|---|---|
| `parts.mjs` | the one geometry source: the fifteen added meshes, their names, motion groups and finishes; no file access |
| `build.mjs` | writes the live model's package with those parts added; `--check` writes nothing and compares |
| `check.mjs` | checks the package on its own decoded bytes; `node check.mjs report.json` keeps the report |

```
node tools/steering-assembly-20261223/build.mjs
node tools/steering-assembly-20261223/check.mjs [report.json]
node --test tools/room-tests/steering-assembly.test.mjs
```

## The package

`assets/studio-motion/steering-assembly-20261223/`: `manifest.c362f11984811a5b.json` and `geometry.da4472279b545558.bin.gz`.
It supersedes `assets/studio-motion/steering-steel-20261216/manifest.7c7af81339ed349c.json`, which stays in the repository.
`build.mjs` only reads the published files and never overwrites one of its own.

- The 52 published nodes keep their names, order, transforms, materials, geometry and motion. The published geometry bytes
  (2,413,116) are the first bytes of the new geometry buffer, and the two motion buffers are the published files.
- 15 nodes (16,992 triangles) come after them, and 4 material slots after the published 4. The geometry
  download grows from 1,174,402 to 1,266,031 bytes, the manifest from 71,708 to 95,827 (before compression on the way).
- `source.addedParts` in the manifest records the same provenance as this file.

| Nodes | Moves with | Slot |
|---|---|---|
| `bearing_1_outer_ring`, `bearing_2_outer_ring`, `bearing_3_outer_ring` | nothing (`fixed_frame`) | Ground bearing steel |
| `bearing_1_shields`, `bearing_2_shields`, `bearing_3_shields` | nothing (`fixed_frame`) | Bearing shield steel |
| `bearing_1_inner_ring`, `bearing_2_inner_ring` | the upper shaft (`wheel_and_upper_shaft`) | Ground bearing steel |
| `bearing_3_inner_ring` | the lower shaft (`lower_shaft_and_yoke`) | Ground bearing steel |
| `cross_screw_upper`, `cross_screw_lower` | the lower shaft | Black oxide steel |
| `lock_nut_upper`, `lock_nut_lower` | the lower shaft | Black oxide steel |
| `lock_nut_upper_insert`, `lock_nut_lower_insert` | the lower shaft | White nylon |

Bearings 1 (wheel side) and 2 (joint side) sit in the upper cage, `mat_steel_part_15`, on the shaft `mat_steel_part_13`;
bearing 3 sits in the lower cage, `mat_steel_part_14`, on the lower shaft, `mat_steel_part_11`. The CAD has these three and no
more.

## From the CAD

The three bearings (`8-CP01-P08`, three instances of one body): their places and axes, outside diameter 41.275 mm
(1 5/8 in), bore 19.05 mm (3/4 in), width 11.1125 mm (7/16 in), rings 4.23 mm thick, corner chamfers 0.555 mm, and one solid
shield on each side, 0.278 mm below the ring faces. The meshes are rebuilt from these numbers (the CAD export has 81,876
triangles a bearing, these have 4,608). The export was carried into the model by a fit of the other 55 steering parts, with a
residual of 0.000014 mm.

## Schematic, or not in the CAD

- **The two cross screws and their lock nuts are not in the CAD.** The hardware is the one the page's fatigue estimate names:
  two M4 class 12.9 screws right through the shaft, each with a nylon lock nut on the far side. Their places are the guided
  tour's own (`FATIGUE_SCREWS` in the tour's steering module), so these screws and the stress-coloured ones of the fatigue
  beat coincide.
- Which side the heads are on, the screws' length (drawn as M4 x 30), the head (7 mm across, 4 mm high, 3 mm hex socket) and
  nut sizes (7 mm across flats), and every colour and finish of the added parts are schematic, chosen by the agents. No
  photograph shows these parts closely. The shank is a plain cylinder 3.8 mm across, no thread.
- The lock nuts are drawn as dark as the screws, which is a choice for legibility and not a record of their plating: a light nut
  disappears against the white page, and the end of the screw then reads as a loose speck beside the shaft.
- The bearings' balls are not drawn: the shields hide them. The 0.2 mm edge break beside each shield is not in the CAD.
- Inside the shaft the screws pass through the pinion's shank (`mat_steel_part_20`). Hidden, and expected.

## Reliefs

In the CAD every fit is line to line, and drawn like that two surfaces would lie in the same place and flicker, and a turning
ring would touch a still one. So the added parts, never the published ones, are a little small, all of it out of sight:

| Relief (`BEARING_MM`) | mm | Why that much |
|---|---|---|
| `outerRelief` | 0.0575 off the outside radius | the cage bores' facets stand up to 0.047 mm inside the true circle |
| `boreRelief` | 0.015 on the bore radius | the shafts' corners stand up to 0.001 mm outside it |
| `lipRelief` | 0.05 on the lip side | the turning inner ring's face stays off the cage's inner shoulder |
| `shieldGap` | 0.05 round the inner ring | the shields stand still, the inner ring turns |

The shields reach 0.043 mm into their own outer ring, so no line of light shows between them. The heads and nuts sit 0.05 mm
off the flats' nominal plane; the flats lean 0.69 degrees to the screws, so one edge of each head dips up to 0.02 mm into the
shaft.

## What the check found

`check.mjs`, all 121 published poses and a full turn of both shafts in 2 degree steps, 885 pairs of parts:

- everything published is unchanged (nodes, materials, geometry bytes, motion bytes, decoded values, the rest of the manifest);
- each added mesh is a closed solid, what `parts.mjs` makes to within 0.0003 mm, and inside the published bounds;
- rings to their cage and shaft, as fitted circles: within 0.0002 mm of concentric. Screws: within 0.006 mm of the shaft's
  axis, square to it within 0.001 degrees;
- the inner rings, screws and nuts have exactly their shaft's pose at every sample; the outer rings and shields never move;
- contact: only a shield in its own outer ring, a screw head on the shaft's flat, and the two screws through the pinion's
  shank.

Measured apart from it: the nearest still part to a turning screw or nut is the pinion housing (`mat_steel_part_22`), 7.46 mm
from the lower nut.

## Frames and covers

`assets/exploded/steering-assembly-20261223/{sd,hd}/` (121 frames each, and their chunks) and
`assets/editorial/steering-assembly-20261223/` (four cover widths), rendered from this package by `tools/white-studio/`:
`export.html?only=steering&covers=480,960,1200,1800&source=/assets/studio-motion/steering-assembly-20261223/manifest.c362f11984811a5b.json`.
Read through `assets/exploded/manifest-white-20261223.json` and `manifest-detail-white-20261223.json`, copies of the 20261216
manifests with a new steering entry, revision and chunk totals.

- Camera, poses, frame count, sizes, encoding and chunk layout are the superseded set's. With the fifteen parts taken out, the
  same renderer writes the superseded frames and covers byte for byte (242 frames, 4 covers).
- With them, every changed pixel of every 1280x854 frame and cover, as rendered, is in one of two places: the upper cage's
  joint end and the lower shaft at the pinion. The WebP encoding then moves other pixels a little (at most 22 levels, under
  0.2 % of a frame by more than 8).
- This view shows one of the three bearings, number 2, at the upper cage's joint end. Bearings 1 and 3 are hidden from it in
  all frames, behind their cages.

## Line drawings, callout points and the studio exhibit

Made from this package too, by the tools that made the published ones; steering's files only, at new paths:

- `assets/editorial/lines-20261223/`: the homepage card's drawing (`tools/card-lines/`), over the new cover.
- `assets/detail-drawing-20261223/steering.ff8132b861/`: the six drawn layers of the project pages.
- `assets/detail-callouts-20261028/anchors.a2c7e617d0.json`: the callout points, projected again. Steering's frames 10 to 26
  moved, by at most 0.034 of the picture, because the label "Upper shaft" now names the shaft between the cage and the wheel:
  its old point is inside bearing 2. The other projects' rows are the published ones. The occupancy file beside it was made
  again and one steering cell differed, by a single faint pixel; the published one is kept.
- `models/room-current/steering.f96a09aaf3c75d73.glb.gz`: the exhibit (`tools/room-exhibits/`), 25,552 triangles.

For both drawings the same tools first remade the published files from the superseded package, byte for byte.

## The upper cage's jig (2026-12-28, `steering-jig-20270115`)

For the tour's beat on welding the upper bearing cage. `jig.py <folder with the source meshes>` writes
`assets/model-tour/steering-jig-20270115/` and the table of the support tubes' ends in `project-model-tour-steering-jig-20270115.js`;
`--check` compares. The source meshes stay outside the repository.

| From the CAD | Drawn by us |
|---|---|
| the jig's bar and one clamp (lettering left out), the two chassis tubes' lines and sizes, the front hoop's upper part, the support tubes' centre lines | the other clamp, mirrored; the chassis tubes as plain stubs |
| the cage: the tour's own part, in its own place | the end cuts of the support tubes, to the cage and to the hoop: **our reading**, not in the CAD |

- Support tubes: 5/8 in outside, 0.049 in wall, from the purchase list. Each is slid 4.72 mm along the cage's axis, toward the driver, so that
  its whole mouth lies on the cage; on the CAD's line about 4 mm of it passed the cage's front face.
- The bar's two saddles face outward on two tubes that draw together toward the front. Only one line takes it off both without crossing
  them: toward the driver, 10.5 degrees down. The tour moves it along that line; it cannot come down from above.
- Not recorded: what the jig was made of (its blue is a drawing colour), the order of the four welds, how the torch and the rod were held.

## In the guided tour

The steering tour names its parts in lists; the fifteen are in them. What travels with what, when the screws go in and come
out, and what was checked: `tools/model-tour/README.md`, "The bearings and the cross screws"
(`tools/room-tests/model-tour-assembly.test.mjs`).
