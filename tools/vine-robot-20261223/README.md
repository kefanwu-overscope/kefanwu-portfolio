# The vine robot's look (2026-12-23, outlet, plates and pail again 2026-12-24)

The published live model drew the 19 L pail as a cloudy grey box that hid the spool, and left out the screws and the motor's own
shape. This folder
makes a second package of the same robot that looks like the photographs: a see-through milky pail with the spool and its shaft
inside, bare aluminium plates, a layered blue printed lid, black screws, a silver gearbox with a black motor, a white round
converter, and the black tube held on the round outlet by turns of clear line. How it is done, below, is the agents' judgement; the
owner has said one thing about it: the round outlet has no blue ring.

| File | What it does |
|---|---|
| `parts.mjs` | the one source of the added and redrawn meshes, the material slots and which part takes which; no file access |
| `outlet.mjs` | the round outlet's own numbers and two meshes (the tube's end, the wound band); read by `parts.mjs` |
| `build.mjs` | writes the package; `--check` writes nothing and compares; `--out <folder>` writes a trial copy elsewhere |
| `current.json` | which package in `assets/studio-motion/vine-robot-20261223/` is this generator's; written by `build.mjs`, read by the check, the test and, for a trial package, `tools/model-tour/vine-sample/serve.cjs` |
| `check.mjs` | checks the package on its own decoded bytes (`check()` for tests; run by hand it prints its report) |
| `pictures.cjs`, `pictures.py` | drafts and full sets of the pictures made from the package, into a folder outside the site (below) |
| `room.mjs` | the finishes in plain terms, for the 3D studio's exhibit; read by `tools/room-exhibits/export.mjs` |
| `../../studio-finishes-20261223.js` | the finishes a slot can ask for: `film` (with `soft`), `print`, `bare`, `sheet`, `wound`, `creased`, `specular` |

```
node tools/vine-robot-20261223/build.mjs
node tools/vine-robot-20261223/check.mjs
node --test tools/room-tests/vine-robot-look.test.mjs
```

## The package

`assets/studio-motion/vine-robot-20261223/`: a `manifest.<sha16>.json` and its `geometry.<sha16>.bin.gz`; `current.json` names the one in use. It is made from
`assets/studio-motion/vineRobot/manifest.b9a288a0d3a38c69.json`, which stays as it is, and it uses that folder's two motion files.

- The 61 published nodes keep their names, order, groups, places and motion. The published geometry bytes are the first bytes of
  the new geometry buffer.
- 57 of the 61 keep every byte and every number of their mesh. The aluminium plates, brackets, connectors and feet are among them: the stress
  field of the reinforcement is registered to those meshes, so they change colour only.
- The other four: the gearbox (`mat_dark_part_0`) and the lid mount (`mat_aero_part_4`) are redrawn, the pail
  (`mat_glass_part_0`) has the same triangles in another order, and the short tube (`Functional vine`) keeps its bytes and its motion
  file, but the range they stand for is 1.1849 times wider about the outlet's axis.
- 10 nodes come after them, and 14 material slots after the published 8.
- `bounds` and `camera` are the published ones, so every picture is framed as before.
- The geometry download grows from 709 KB to 1,072 KB, the triangles from 159,422 to 241,816 in all.
- `source.look` in the manifest records the same provenance as this file.

| Added node | Moves with | Slot | What it is |
|---|---|---|---|
| `lid_screws` | `mat_printed_part_36` (the lid) | Black oxide screws | 40 screws, a washer under each |
| `converter_screws` | `mat_printed_part_30` (the round converter) | Black oxide screws | 32 screws |
| `bracket_screws_1`, `_2`, `_3` | `mat_printed_part_18`, `_19`, `_20` | Black oxide screws | 9 screws under each bracket |
| `spool_mount_screws` | `mat_aero_part_7` (the spool's mount) | Black oxide screws | 8 screws up through the bottom plate |
| `motor_can` | `mat_dark_part_0` (the gearbox) | Black motor can | the motor behind the gearbox |
| `lid_mount_lower` | `mat_aero_part_4` (the mount's upper, white half) | Black printed parts | the lid mount's lower half |
| `outlet_tube_end` | `mat_aero_part_5` (the collar) | Black coated fabric | the tube's end over the collar, and the film going back through the middle |
| `outlet_band` | `mat_aero_part_5` (the collar) | Wound clear line | the turns of clear line, and the clear wrap's creased edge below them |

Each group of screws is one mesh, so a group is one draw call.

## From the CAD

- Every lid, converter and spool mount screw's place, axis and head: the assembly's own M4 socket head screws. Each centre lies
  within 0.02 mm of the axis of a hole in the published meshes (`check.mjs`). The lid has 40 of them.
- The bracket holes, nine in each bracket.
- The gear motor's box, can and shaft, and its four mounting holes.
- The height at which the lid mount changes from white to black: the part's own step.
- The colours of the spool, the fixed outlet and the round converter.

The CAD exports were carried into the model by a fit of 13 parts, with a residual of 0.00002 mm.

## From the photographs

The see-through pail; bare aluminium plates; black screw heads, also under the brackets, where the CAD has none; the white round
converter; the lid mount white over black; about eight pale lines in the lid's edge and three in the orange gasket's; the washers
under the lid screws; the silver gearbox with its hub, pads and collar; the glossy black motor; and the round outlet (next). The
photographs are private and are not in this repository.

## The round outlet

The CAD draws the collar blue. The owner says the outlet has no blue ring and that the CAD's may be a mark, and every photograph
shows the same thing: the black tube runs back over the collar and is held there by about two dozen close turns of clear line, which
look silver with thin dark lines between them; under the last turn the clear wrap's creased edge lies on the white cone; the tube is as
wide as the band, and its film folds back through the middle.

- The collar keeps its published mesh, under the tube, and is white like the cone it stands on. No photograph shows it: the colour
  is a choice.
- The published short tube stood inside the collar's bore. It is widened from 44.9 to 53.2 mm in radius, so that it goes over the
  collar and is 105 mm across, as the trial log's round body is.
- The turns are drawn by the `wound` finish. From further off they run together two by two, so that at any size the band reads as
  wound line and never as a plain ring.
- `creased` gives the tube's film its soft ridges, fixed in the model's space: the wall stays where it is while the tube grows at its tip.
- Where a tour shows its own round body, `Functional vine` and `outlet_tube_end` are hidden together.

## The aluminium

`sheet` is for a flat metal plate: it knows where the plate's two faces lie, so it draws the cut edge between them as its own band
with a bright, crisp corner, and the faces with the soft stains and rubbed places of the plates in the photographs, only a trace of the
rolling's lines (the photographs show no brushing), and a broad change of light across them. A metal shows its surroundings, and the
site's are plain: most of what the plate shows is a simple bright and dark room of its own in the shader, the same on the detail page and
in the tour. The meshes are the published ones, byte for byte.

## Schematic

- The bracket screws' length, and how far each screw head is turned.
- The size of the gearbox's pads and collar and of the washers (by eye, to about a millimetre), and the motor can's end.
- The outlet's collar colour, the turns' exact number and thickness, and the shape of the folds.
- Every colour and every finish value: chosen by eye on the site's own lights, not measured.
- On a screen too coarse for the lid's eight lines, they are drawn as four broader ones, and finer still as one tone.

Left out on purpose: the controller board, the display, the joystick, the air hose, the blue arch beside the motor, the pail's
handle and printed label, and the motor's label, leads and terminals.

Not drawn, as the CAD does not have it: the pail's deep rim band and its handle recesses.

## The see-through pail

The published slot asked for three's transmission, which draws the whole scene a second time into a blurred copy; the wall came out
grey and nearly opaque, the spool a faint shadow in it. The `film` finish is one ordinary drawing: front faces only, blended over what is already
there, no depth written, no shadow received. Seen face on the wall is thin and pale; seen on edge it is denser and greyer, which
draws the outline.

`soft` (2026-12-24) makes the wall milky. The frame drawn so far, everything opaque, is copied once on the graphics card, and the wall
lays that picture under itself spread by 9 mm (2.5 mm on its own inner face) instead of the sharp one: the spool is a soft
shape inside. The spread is in the model's millimetres, so it is the same on every screen and does not move by itself. The scene is
not drawn a second time. Drawn into anything but the canvas (a mask, a shadow), the wall is the plain film. The copy takes about
4 bytes a pixel, a third more for its smaller sizes.

Its order is fixed. A closed shell's front faces, seen from outside, are the far wall's inner face and the near wall's outer
face. The package lists the inner faces first, so the far wall is always drawn before the near one, from every side, with nothing
to sort and nothing to change places as the model turns. `check.mjs` counts the exceptions over 234 directions: 3.5 % of the
overlapping pairs, all where the rim and the base fold back on themselves, one tone over the same tone, the same in every frame.

A guided tour's white veil is applied inside the film's own shader, so the parts behind the wall keep their own.

## When this is merged

- The readability test's list of allowed assets (`tools/readability-tests/verify.mjs`) has to name
  `assets/studio-motion/vine-robot-20261223/`: the test fails without it as soon as the two files are tracked.
- `vercel.json`: an immutable rule for `/assets/studio-motion/vine-robot-20261223/:path*`.
- New cache labels. Files the site already serves that change with this work, and every place that loads them:

  | File | What changed | Loaded by |
  |---|---|---|
  | `project-data.js` | the words on the strip and the spool | `case-study.html`, `project-3d.html`, `experience.html` |
  | `case-study-supplements.js` | the section on how the bodies were made | `case-study.html`, `project-3d.html` |
  | `studio-inspector.js` | it hands a soft film's mesh its `onBeforeRender` | the import in `project-case-3d.js` and the preload in `project-3d.html` |
  | `project-case-3d.js` | (only the label of the import above) | `case-study.html`, `project-3d.html` |
  | `project-model-tour-20261221.js`, `project-model-tour-render-20261221.js` | the engine and the renderer all tours share | imported by their dated names, without a label, as before: the server has them asked for again at every visit |

  The studio (`experience.html`) opens a project page in a frame, so it gets these with the page. Everything else is a new file with its own dated name.

## Where the site names it

Since 2026-12-24 the site plays the new tour on this package. A new build of the package has to be named in all of these:

1. `project-case-3d.js`: `TOUR_MODELS.vineRobot`, the manifest the tour's page loads. `assets/studio-motion/index.json` still names the older package: the pinned
   story (`?story=classic`) and the room exhibits' check read it.
2. The tour: `project-model-tour-20261221.js`, `TOUR_MODULES.vineRobot`; `case-study.js`, `TOUR_PROJECTS.vineRobot` (id, module, steps, chapters) and `TOUR_COVERS`; and
   `project-model-tour-20261221.css`, where the taller phone caption is kept by the number of steps, `data-tour-steps="14"` in five rules.
3. The tests: `tools/hero-tests/model-tour-vine-tour.test.cjs`, `tools/room-tests/model-tour-vine-*.test.mjs`. `tools/hero-tests/earlier-vine.cjs` puts the tour of
   20261221 back for the checks of the shared engine that only it can show.
4. The pictures below. The tour's first picture and its last are the package as it stands, as the cover has to be: on the outlet the package's own short end of a body, on
   the spool nothing. The body, its cloth on the spool and its black strip are the tour's (`-vine-spool-`) and are there from its second beat to its last.

## The pictures that follow the package

Every published picture of the robot shows the older one, with the blue ring. They change together, or a visitor sees two robots: the
card's drawing and cover, its frames, the cover on the project page, its drawing-in and the live model are shown one after another in the same place.

```
node tools/vine-robot-20261223/pictures.cjs <detail | card | lines | layers | exhibit> --out <folder> [--full]
```

It writes only into `--out`. Drafts of all five and the full `detail` and `card` sets were made on 2026-12-24 to try it; no picture has been
published. The camera is the published one throughout, and card frame 0, detail frame 0 and the cover are the same picture. On one
Windows machine the full `detail` set took seconds.

| | What it makes | What publishing it needs |
|---|---|---|
| `detail` | the cover pose at 480, 960, 1200 and 1800; 145 frames at 640 and 1280; the callout points per frame (`report.json`) | a new dated folder in `assets/editorial/` and one in `assets/exploded/`, never the old ones; `animation-covers.json`; `tools/white-studio/pack.py`'s chunks and a new `manifest-detail-white-<date>.json`; the cover's addresses in `index.html`; the callout points (`assets/detail-callouts-20261028/`) and the occupancy grid named in `project-motion-story.js` made again |
| `card` | 150 frames at 640, sixty a second, the camera held | needs the same package as `detail`. `tools/card-motion-20261203/pack.py` writes into its own dated folder: a new one, and a new `manifest-white-<date>.json` |
| `lines` | the homepage card's drawing, 1200 and 600, and its fit to the cover | `detail` first (`--full`, for the 1200 and 1800 covers it is checked against); then the two hashes and the four wipe numbers (`tools/card-lines/wipe_ink.py`) in `card-drawing-*.js` |
| `layers` | the project page's drawing-in, one layer for each of its 7 steps, 1800 and 900 | `--harness`, the layer renderer of 2026-10-27, which is kept outside the site; then a new dated folder, and its hash in `project-motion-arrival.js` |
| `exhibit` | the 3D studio's exhibit and a picture of it | the exporter's own full run, so that `index.json` comes first; the new address, size, triangles and bounds in `experience-exhibits.js`; a look at it in the real room, whose light is baked: only a plain bright room was tried |

For all of them: immutable rules in `vercel.json`, the new folders in the readability test's list, and new cache labels where a script or
a page changed. The studio's wide pictures (the homepage's studio card, the share image) show the old exhibit too.

The exhibit has its own simpler finishes (`room.mjs`): the room loads one merged, simplified copy under its own light, and the shaders here
read the package's own coordinates and the canvas. Without them the exporter would write the pail as an opaque white box. Any other
package's exhibit comes out as before.
