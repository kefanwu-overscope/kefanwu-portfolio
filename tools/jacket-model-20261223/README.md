# The jA/Cket cooling module (2026-12-23)

One model of the cooling module, made from numbers, for every place that shows it: the live model of the page, its cover and
its pictures. The page itself, its charts, its card frames and its registration came after it: `tools/jacket-page-20261224/README.md`.

| File | What it does |
|---|---|
| `parts.mjs` | the sizes and the shapes of all parts, the earlier layout, the lines of the water and the air; no file access |
| `solids.mjs` | the small modelling kernel under it: plates with holes, turned parts, bars along a path, lofts |
| `motion.mjs` | how the module opens and closes, how the fans turn, the cover's camera |
| `materials.mjs` | colours and finishes |
| `package.mjs` | writes a list of parts in the site's package form (`studio-motion-v1`, read by `studio-inspector.js`) |
| `build.mjs` | builds `assets/studio-motion/jacket-20261223/`; `--check` writes nothing and compares |
| `check.mjs` | checks that package on its own decoded bytes |
| `pictures.mjs` | draws the covers and the figures with the page's own inspector, in Chrome |

```
node tools/jacket-model-20261223/build.mjs [--check | --out DIR]
node tools/jacket-model-20261223/check.mjs [--dir DIR | --earlier] [--report FILE] [--quick]
PLAYWRIGHT_MODULE=<playwright> node tools/jacket-model-20261223/pictures.mjs [--out DIR] [--only cover,module,waterblock,flow,width] [--png]
node --test tools/room-tests/jacket-model.test.mjs
```

`build.mjs` and `pictures.mjs` never overwrite a file that is already in `assets/`. The package is the same byte for byte on
every build; the pictures depend a little on the graphics card. With `--out`, `pictures.mjs` draws the shapes as they are now, for
trying things out. To change the model after it is on the site, give the folders a new date.

## Where the shapes come from

The module is drawn as in its CAD, which the built one does not match in every part. No CAD file, mesh or photograph is in this
repository. The numbers were read from the team's CAD of the final compact layout (its STEP export) and from the shop drawing of
the waterblock, and every part was drawn again from them.

### From the CAD

- **Waterblock:** cover and base, 120 x 120 x 10 mm each; twelve M3 screw holes, four corner holes, two ports; 16 channels, 3 mm
  wide and 6 mm deep, between two headers; the O-ring's groove on a 102 mm square with 8 mm corners.
- **Four Peltier modules:** 40 x 40 mm, two by two, in their places. The plates fill the 3.9 mm the CAD leaves them.
- **Cold side:** heatsink, rails, spacers and their screws, printed air duct with its lower chamber and guide vane, round outlet,
  cold-side fan bracket.
- **Divider sheet, wood board** with its holes, **radiator brackets and clips, pump strap.**
- **Hoses:** 12 mm outside, 8 mm inside, along the CAD's three centre lines.
- **Places and outside sizes** of the pump, the radiator, the three fans, the fittings and all screws.
- **The earlier layout** (figure 8 only): the places of its parts and its width, 371 mm, from the CAD of the wider layout; of its
  own duct the tray under the fins, the 10 mm collar at their right-hand ends, the cone to the fan and the fan's flange.

Distance between the model's surface and the CAD's, for 95 % of the points taken on either one (both ways): board, waterblock
cover, brackets, rails, clips, strap and divider at most 0.04 mm; duct 0.42, hoses' outside 0.09, outlet 0.60 mm (largest 1.9 mm, inside
the flare). Waterblock base and heatsink, from the CAD's surface to the model's: 0.06 mm (they are stacked from plates, so the
model has faces inside them that the CAD does not). The simplified parts below differ more.

### Simplified

- **Pump, radiator, three fans, hose fittings, clamps:** plain shapes of our own at the CAD's sizes and places. They show no
  maker's shape, name or label. The radiator's core is nine flat tubes with plain strips every 2.5 mm between them; how many tubes
  the real one has is not recorded, and its fins are finer.
- **Screws** have no thread and end inside the part they hold; short lengths are cut where two would meet. The fittings' threads
  are left out. Only figure 3 looks into the waterblock's ports: there they have the ridges of the drawing's G1/4 thread, as plain
  rings without its slope.
- **The earlier layout's own two pieces**, its duct and its fan bracket, are plain shapes at the CAD's sizes; edges and small
  reliefs are ours. All other parts of it are those of the final layout.
- **O-ring:** in the closed module it lies in the groove, pressed to its depth, as in the CAD. The groove gives it that shape: a
  rounded square. The page's animation lifts it out unchanged; figure 3 draws the ring as it comes, round.
- **Edges:** small edge breaks where a machined or printed part has them; their size is a guess.

### Schematic, or not in the CAD

- **The round O-ring of figure 3:** the ring before it is pressed in, 120 mm inside and 2.5 mm thick. That size is from the
  project's plan, not from the CAD, which has only the ring in its groove.
- **Peltier modules:** the plates and the pellets along the rim are drawn after the general look of such modules. The CAD has
  plain blocks. The two leads of each are ours: short ends that stop just outside the stack. Where the real ones run is not shown.
- **Red clamp grips** and the **water** in the hoses: after photographs of the module, in which the hoses are nearly colourless. No
  level or filling state is meant.
- **Water and air lines** (`modulePaths`, the manifest's `paths`, figure 4): direction only, not a computed flow. The water follows the hose centre
  lines and the channels. The air follows the description of the duct: up from the lower fan into the closed chamber, round into
  the fins from the right, out at the left. Figure 4 draws the air's line 36 mm in front of the middle of the fins, so that it
  runs over the duct and not over the waterblock. Its two arrows at the radiator stand for the air its fans push out through it;
  "Warm air" says which side of the divider it is on, not a measured temperature.
- **Fan speed:** four slow turns in eight seconds, so that the blades can be followed. The rotors turn so that the blades push the
  air the way it goes; the real sense of rotation is not recorded.
- Wires of the pump and the fans, battery, controls and the heating module are not drawn.

### Finishes

Matched by eye to private photographs of the built module: milled faces with fine tool marks, edges with the upright lines of a
waterjet cut, clear hoses, white ceramic plates, light plywood with its plies on a dark laser-cut edge, bare sheet steel, black
radiator, two white radiator fans (their frames a little greyer than in the photographs, or they would vanish on a white page). In the photographs the outlet is dark red but the duct behind it is black, and the cold-side fan is black
with brass screws; the model follows them. The tool marks and the grain are patterns, not a record of the real surfaces, and the
number of plies is ours. The page draws no shade in deep places, so the channels' floor, the O-ring's groove and the ends of the
heatsink's fins have tones of their own.

## The package

`assets/studio-motion/jacket-20261223/`: 71 named parts in 98 nodes, 35 finishes, 70,746 triangles. 221 kB of geometry and motion to
download, and a manifest of 127 kB before compression on the way.

Lengths are package units, 0.008 per millimetre; `source.cadToPackage` in the manifest gives the way from the CAD's axes
(X right, Y up, Z out of the board) to the package's. Each node carries its part's name (`part`) and its `group`: what
moves together.

| Group | Parts | Opens |
|---|---|---|
| `strapScrews` | the pump strap's two screws | 24 mm out of the board, then with the loop |
| `loop` | pump with strap, three hoses with water, four fittings, clamps | off the radiator and the board, 76 mm up, then 126 mm to the right, over the radiator |
| `cover` | waterblock cover with its twelve screws | 178 mm up |
| `ring` | O-ring | 160 mm up |
| `base` | waterblock base | 123 mm up |
| `peltier` | four Peltier modules with their leads | 75 mm up |
| `heatsink` | cold heatsink, with the CAD's four screws | 60 mm up, out of the duct |
| `outlet` | round outlet | 44 mm to the left |
| `coldFan` | cold-side fan and its screws | 42 mm down |
| `radiatorFans` | two radiator fans and their screws | 26 mm off the radiator, to the left |
| `divider`, `fixed` | divider sheet; board, brackets, radiator, rails, spacers, duct | stand still |

The distances are uneven on purpose. From the cover's camera, 55 mm between cover and base show all sixteen channels, and 48 mm
between base and Peltier modules show all four modules. The loop goes aside so that nothing stands over the stack.

The divider stands still because there is no way out for it: the duct is close on one side, the fans on the other, and its foot
is screwed to the board. The duct stands still because the CAD's two rails run through its slot. A page that
wants either one out of the way should fade it.

The motion has 121 samples over eight seconds. It opens to the middle, rests there, and runs back the same way sample for sample;
the last pose is the first. The first pose is the cover. The camera looks along `CAMERA` (motion.mjs) and stands still.

## Checks

`check.mjs`, on the package's own bytes and with the page's own motion code (`studio-motion-runtime.js`): the hashes; every part
closed (the clear hoses are open tubes on purpose); first pose = last pose, second half = first half backwards, whole turns of the
rotors; **no part passes through another**, triangle against triangle, in 241 poses (each sample and half way between), 193,353
pairs of parts asked, none crossing; no piece hidden inside another part. It also proves that both tests find a crossing and a hidden
piece when there is one. Faces that touch in the closed module count as contact: every surface is first drawn in by 0.025 mm.

`check.mjs --earlier` asks the same of the earlier layout in figure 8, which stands still and has no package in `assets/`: 71 parts,
every one closed, none crossing. The room test runs both.

Not checked: real phones, Safari, Firefox.

## Pictures

| File | Shows |
|---|---|
| `assets/editorial/jacket-20261223/jacket-wide-{480,960,1200,1800}.webp` | the cover: the published package at progress 0, on white |
| `assets/jacket-20261223/module-on-its-board.webp` | figure 2: the closed module lying on its board, from the outlet's side: outlet, waterblock and hoses in front |
| `assets/jacket-20261223/waterblock-apart.webp` | figure 3: cover, O-ring, base, four Peltier modules along their axis |
| `assets/jacket-20261223/water-and-air.webp` | figure 4: water (blue) and air (grey) on the closed module, named in the picture, and the radiator's own warm air; dashed where a path is hidden |
| `assets/jacket-20261223/width-before-after.webp` | figure 8: earlier and final layout from the front at one scale, 371 and 310 mm; the board without grain and shadows |

They are renders of the model, not photographs. Each folder has a `provenance.json` with the package they were drawn from.
The words in figures 4 and 8 are 11 px or more where the page shows the picture 248 px wide, on a phone of 320 px.
The covers are what the page draws. For the figures `pictures.mjs` changes the page's stage in three ways, with the same lights and
exposure: a finer shadow map; no cast shadows in figure 3; and in figures 2 and 8 the surroundings that metal mirrors are turned
round the model, because from those directions they made black grey and aluminum white.
The widths in figure 8 are the CAD's; measured in the picture they come to 370.7 and 309.7 mm.
