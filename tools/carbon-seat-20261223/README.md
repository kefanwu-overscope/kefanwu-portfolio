# The carbon seat and its making (2026-12-23)

The published live model is the CAD shell: flat faces, a plain dark surface, a wall with nothing in it. This folder makes the same
seat again as one smooth body with a real 3K twill, twenty layers that part, and a cut edge that shows them, and it makes the parts
a tour of its making needs: the printed mould, falling cloth, the untrimmed laminate, a bag, the offcuts, a trim line and a brush. It is the Mk.8 carbon shell only. How it is done, below, is the agents' judgement.

| File | What it does |
|---|---|
| `fit_surface.py` | published shell -> `source/seat-surface.npz`, the smooth sheet with its flat weave coordinates; `--check` compares |
| `surface.py` | the sheet, its offsets, flat regions with triangles, solids with rounded or cut edges |
| `parts.py` | every part, in millimetres in the seat's own frame |
| `patches.py` | the ten local patches: their outlines and places, how they are cut from a ply, and what they add to the solids |
| `bag.py` | the bag: two clear skins joined round their rim, how they lie when drawn close, and their folds |
| `moves.py` | which way each block, offcut and the upper half leaves, and in which order |
| `drape.py`, `poses.py` | where the cloth comes to rest, and the fall of the bag, worked out offline -> `source/poses.npz` (about 25 minutes; `drape.py left` does one piece; `film` before `under`); after a piece of cloth, run `lay.py` |
| `lay.py` | how the cloth is laid on, from the top outwards, ending in `drape.py`'s resting place -> `source/poses.npz` (about 6 minutes) |
| `reference.py` | `source/poses-check.json`: places the page's reader has to find again |
| `package.py`, `build.py` | writes the package; `--check` writes nothing and compares; `--out <folder>` writes a trial copy |
| `solids.py`, `check.py` | sweeps every moving part of the package's own decoded meshes; prints its report, ends with an error if one fails |
| `check_patches.py` | the patches alone, in a few seconds (`check.py` runs it too); `--control` puts three things wrong, and each has to be heard of |
| `../../studio-finishes-carbon-20261223.js` | the finishes a slot can ask for: `twill`, `plies`, `layers`, `run`, `bristles`, `wood`, `creases` |
| `../../stored-poses-20261223.js` | reads the stored poses back, at any time, exactly |
| `../../project-model-tour-carbon-patches-20261224.js` | the patches in a tour: their table, one clock for the layup, where each piece is, how the brush runs |
| `../../studio-finishes-carbon-patches-20261224.js` | two additions to the twill: a piece that is laid down from one edge, and the edges of what lies under a sheet |

```
<Python with numpy, scipy and trimesh> tools/carbon-seat-20261223/build.py
<the same Python> tools/carbon-seat-20261223/check.py
node --test tools/room-tests/carbon-seat-look.test.mjs
```

## The packages

`assets/studio-motion/carbon-seat-20261223/` holds two, because the inspector frames everything a manifest names, hidden or not:

- `manifest.<sha16>.json`, the seat: 32 parts, about 0.30 MB. Same camera, bounds, duration and axes as the published package, so
  the cover view stays. Its own movement (8 s) parts the shell into its twenty layers and closes it again;
  the gaps grow towards the outer layers, so that every edge shows from the cover's side too.
- `making.<sha16>.json`, the making: 83 parts, about 2.12 MB with the poses. For a tour only; load it when the tour starts. It stands
  in the same frame as the seat. No movement of its own.

| Group | Parts | Slots | Notes |
|---|---|---|---|
| `shell` | lower and upper part | Carbon twill, cured; Cut laminate; Cut laminate, patch | one body until the upper part leaves along its `apart`; parted at 120 mm along the spine, through the patches |
| `layers` | 20 | Carbon twill, one layer | one mesh, twenty places, a twentieth of the wall apart along the release direction; each cut edge has a thin light rim |
| `patches` | 10 | Carbon twill, one layer | each half way between the ply named in its `after` and the next, at rest and all through the movement |
| `mould blocks` | 18 | four printed colours | `order` and `apart` on each |
| `mould seams`, `mould putty` | 1 and 16 | Seam shadow; Putty | the open gaps' dark; the filled lines, uneven and smeared a little, in the order they are filled |
| `laminate` | 1 | wet or cured twill; Cut laminate; Raw edge; loose threads | all plies in one body, over windows and notches, long past the edge |
| `laid layers` | 20 | Carbon twill, one wet layer | one mesh, twenty places |
| `laid patches` | 10 | Carbon twill, one patch | the same ten pieces for the layup, dry, with frayed sides; `after` and `order` on each |
| `cloth` | the pieces of the right side, of the left side, the main sheet | Carbon twill, dry | stored poses `right`, `left`, `main`, in this order: the main sheet's straight cut edge lies on top of the side pieces |
| `bag film` | over the back, under the mould | Clear film | stored poses `film` and `under`, always set to the same time; one relief of folds for both |
| `offcuts` | 8 | as the laminate | six long pieces and the two window blanks; `order` and `apart` |
| `trim line` | 3 | Trim line | round the edge, then the two windows |
| `brush` | 1 | Bristles; Brush band; Pale wood | origin at the middle of the bristles' tip, handle towards +y, flat side towards +z |

Units: 0.00460888917225829 model units to a millimetre (the published package's own). Axes: x across, y towards the back, z up. The
mould leaves the shell along (0, -cos 20, sin 20) degrees, towards the driver. Turning everything by 110 degrees about x puts the
mould's back up, as it lay when the cloth went on.

## Using it

Two fields on a node are for a tour: `apart`, a unit direction in which the part leaves without touching what is still there, and
`order`. Blocks close in their order (so they open from the last to the first); offcuts leave in their order.

The finishes' controls are uniforms, `carbonOf(material)`. They belong to the slot: parts that share a slot share them.

| Control | On | Values |
|---|---|---|
| `wet` | every twill | `[u, v, at, band]`: wet where u*x + v*y < at, in mm of the weave coordinates; all cloth pieces share one set of coordinates, so one front crosses them all. y runs up the spine from the front edge |
| `cure` | every twill | 0 wet and glossy, 1 satin |
| `lap` | Carbon twill, dry, of the side pieces | 0 to 1: the soft shadow under the main sheet's edge. Bring it up as the main sheet settles (about 1.4 to 2.2 s of `main`) |
| `run` | Putty, Trim line | 0 to 16, 0 to 3: the strips up to here are there, one after another |
| `crease` | both Clear film slots | 0 smooth, 1 drawn close (bring it up from about 2.2 to 3.6 s of `film`); `creases` takes `creaseMap(stored.relief('film'))` once, the same map for both |
| `wetTip` | Bristles | 0 dry to 1 |

- `installCarbonFinishes(nodes)` in `beforeRender` is enough until the inspector's `createMaterial` calls `installCarbonFinish` itself.
  A material that a tour clones needs `carbonOf(material).patch` copied, as for the shared finishes.
- `twill` works out the light twice, once for the tows of each direction, in a loop that opens after `lights_physical_fragment` and
  closes before `aomap_fragment`. What a tour adds at `lights_fragment_begin`, `_maps` or `_end` is therefore counted in both; variables
  declared there are gone after it. A weave that can be
  seen changes more from picture to picture than the plain model before it: turned in steps of about half a pixel, on average 2.5 of 255
  on the cover at 1440 (1.6 before) and 1.3 on the back (0.8); at 390 with three pixels to one, 1.1 (1.2) and 0.7 (0.6). What goes back
  and forth, which is what would flicker, is 1.65 (1.58) and 1.03 (0.83) at 1440, its strongest hundredth 12 (8) and 6 (4); at 390 it is
  0.91 (1.21) and 0.45 (0.69). The frayed threads are a pixel or two wide and only four samples soft: they shimmer a little.
- Dry cloth goes pale where it is seen almost edge on. The falling main sheet is best looked at from above (30 degrees
  or more), where it is near black with its bands.
- The making needs the inspector's `batchParts: false`, or parts with one slot are joined and cannot move on their own.
- Poses: `loadStoredPoses(manifest, manifestUrl)`, then `stored.bind('main', mesh).set(seconds)`. There is no simulation in the page.
  Show these five pieces only after `set()`: the normals in the file are kept coarse, because `set()` writes them anew.
  Sides 4.20 s, main 4.40 s, film 4.13 s, under 4.13 s. The side pieces go on first, then the main sheet over them. The bag: the upper film
  comes down, the lower one up, their rims meet at 1.75 s, and then both are drawn close; the film beside the part is not pressed but lies
  down in its own folds, which stay. Lifting it off is the same run backwards.
- The bag is drawn by the shared `film` finish and this file's `creases`: blended, no depth written, both sides. Nothing see-through may
  stand inside it. Turned slowly, what goes back and forth over the carbon is 0.91 of 255 at 1440 and 0.08 at 390 (per page pixel); in the free,
  folded film 0.71 and 0.19, about twice what a smooth skirt gives.
- The laminate and the laid layers lie where the cloth ends up, with the same outline and the same long loose threads, so one can take
  the other's place at rest. Do it wet: the laminate's weave runs one way all over, the side pieces' does not.

## From the CAD

- The seat's shape, outline, windows and notches: the published shell, which is the CAD shell. The smooth sheet lies, on the face
  against the mould, within 0.14 mm of it over half the seat, 0.85 mm over 95 %, 1.48 mm over 99 %, 4.1 mm at worst; on the back
  within 0.13, 0.87, 1.54 and 4.9 mm. Both halves are mirror images.
- The wall, 5.0 mm. It is a CAD value, not a measured laminate.
- The mould's thickness, 30 mm, after the CAD mould file (less where the seat is too hollow for it). The file itself is an older shape
  and lies on the wrong side of the shell, so the mould here is derived from the shell: its face against the laminate is the shell's own.

## Measured on the photographs

- The size of the twill: against the seat's CAD width its pattern repeats about every 8.0 mm across the back. A tow is drawn 2.0 mm wide.
  (Along the spine the photograph gives about 6.7 mm; there the surface is seen at a slant and the length on it is less certain.)

## Read from the photographs

The mould inside the carbon, on the driver's side; its light grey blocks, one hip dark grey, the pan black with a band of blue;
thin dark seams that step, with patches of pale filling, the blocks' faces smooth and half glossy, the black pan most; a rounded rim; the cloth in several pieces over the mould's back, long past the edge, frayed like
a comb, with a few long threads loose; a main sheet with a long straight cut edge, a comb of threads and one pale thread along it, on top
of a side piece whose weave runs about ten degrees off; dry cloth near black with bands of silver glints, gloss black when wet, satin when done; the overhang still on when the mould came out;
a flat brush with a pale handle, a metal band and tan bristles. The photographs are private and are not in this repository.

Where the photographs differ from this model and the CAD was followed: the two windows and the trimmed edge of the finished seat are cut by hand,
uneven, and one window is not the other's mirror image; here they are the CAD shell's, even and mirrored.

## From the project's record

Twenty layers of 3K twill; a mould of printed blocks joined together, the gaps filled with putty; resin brushed on by hand; then a
vacuum bag.

## Schematic

- The twenty layers: all equally thick and all woven the same way. No fibre directions are meant.
- The local patches: how many, how big, which outline, which place and which way each lies. See the next section.
- The number of blocks, where their seams run and how they step, the order in which they are joined and filled, and the colour of the
  putty. How the blocks were joined is not known and not shown. The print lines are coarser than real ones.
- The side walls are opened by at most 1.9 mm (99 % of the seat: under 1.4 mm) so that the mould draws straight out, with about one degree to spare. The
  CAD shell leans in over its mould by a few degrees there.
- The gap between mould and laminate, 0.6 mm, and between open blocks, 1.4 mm.
- The cut of the cloth: a main sheet 616 mm wide and, on each side, one piece round the wing and one round the hip under it, 82 mm under at
  most. Only the lap itself, one edge and the turn of one side piece are read from a photograph; the other side mirrors it. Straight cuts,
  the overhang 35 to 150 mm.
- How the cloth takes the shape. The side pieces go on without a dart or a fold, and the drawn threads give for it: on the finished pose
  the drawn length of a thread is 0.80 to 1.05 of its own over nine tenths of a side piece, 0.61 at the worst hundredth (the main sheet
  0.83 to 1.10, 0.70 at its worst). Real cloth would be cut or folded there.
- The fall of the cloth and of the bag's upper film: worked out with threads that keep their length and hands that press them on, against this
  same mould. The threads of the net run along the seat's own axes, also in the side pieces, whose drawn weave is turned. The bag's lower film
  simply rises. A staged fall, not a measurement of real cloth.
- Everything about the bag but that there was one: an envelope of two clear films with rounded corners, joined by a 7 mm rim, at least 150 mm
  past the cloth on every side; that it bridges the hollows and the gap between wing and hip. Its large folds are where the worked-out fall leaves them;
  the fine wrinkles in from the cut edge, out of the notches, at the waist and across wings and hips are a drawn relief (`wrinkles` in `bag.py`).
  The lower film lies smooth, a few millimetres under the folds. No pump, hose, seal or breather is drawn.
- Gloss turning to satin stands for the cure. No time, temperature or pressure is known.
- The order of the trim and where the overhang is parted. What it was cut with is not known; no tool is drawn.
- The filling: on the cloth's side 2 to 5 mm wide with smears to 9 mm, in every seam from end to end; on the driver's side a thinner, greyer line in patches,
  with the open seam between them. That the driver's side shows mostly dark seams and only patches of filling is read from a photograph;
  where the patches are, and all of the cloth's side, is not.
- The brush's size, 50 mm wide and 215 mm long, by eye.
- Every colour and finish value: chosen by eye against the photographs on the site's own lights, not measured.

## The local patches

Known, from the owner's own words: while the seat was made, reinforcement pieces were cut from offcuts of the cloth and laid where the
driver's seat bears, about one after every other ply. The project's record says 5 to 10 plies of small patches. No photograph shows one for
certain; loose offcuts beside the mould have rough three- to five-sided outlines, straight cuts and one or two frayed sides.

Schematic, all of it: ten pieces (twenty plies, one after every other); one after each odd ply; one piece across the middle each time, not a left and a right one;
160 to 230 mm across; on the flat of the pan and the bend up into the back (80 to 260 mm along the spine), not up the hips; every
outline, place and turn (`PIECES` in `patches.py`); which sides are frayed; the order and the hands' way of laying them; the same twill as the plies, turned with
the piece. None of it is a measurement, and nothing of it is written on the page.

- A piece is a part of the ply under it: the same flat triangles, cut to the outline and moved half a ply's step outwards. So it lies between its two plies however
  the sheets are drawn, and cannot touch either.
- The shell and the laminate are thicker by one ply (0.25 mm) for every piece at a place: 7.5 mm at most instead of 5. All of it is on the outside; the
  driver's side is the mould's and stays as it was. The ply above comes down over an edge within 4 mm.
- The cut edge shows twenty plies everywhere and up to nine more lines between them where the cut crosses a piece, a little paler. The shell therefore parts at 120 mm along the spine;
  before the patches it parted at the waist.
- The cloth is laid on, not dropped (`lay.py`, 2026-12-25). `drape.py` let each piece go as a flat board: it sprang, swung and fluttered, which dry 200 g twill does not. Now a piece comes down as a soft arch, touches along the
  top, and from there its threads turn down on to the mold once, slower towards the end; they keep their length (at rest exactly, in the free arch mostly within a fifth). The resting place is `drape.py`'s to the last bit. A room test
  holds it to that: no place rises again by more than 6 mm, none goes faster than 420 mm/s.
- The folder still holds the making published on 2026-12-24 (`making.bb484d7de523afdc.json`, `poses.41a345130955afdd.bin.gz`), the cloth falling: a page open at the time may ask for it. The tour names the newer one; they share the geometry.
- The bag's stored poses were worked out over a laminate without patches. `lift` raises them as they are packed, by what lies there; `source/poses.npz` is unchanged.
- Triangles are written in rows across the sheet (`in_rows`): the same triangles take about half the bytes, which pays for the patches.

### Using them in a tour

`project-model-tour-carbon-patches-20261224.js` has all of it as plain functions of a time; the seat's own tour uses them (its rig, `project-model-tour-carbonSeat-rig-20261223.js`).

- **Opened.** `openedAt(order)`: a piece's place in the row of layers (0.5, 2.5, ...). Evenly opened, the plies stand only a few millimetres apart over the pan and hide every piece from every side:
  the movement is mostly along the pan there. `wideAt(order, u, patch)` opens the shell wide instead: the first ply, the next two and the other seventeen, straight over one another, with pieces 1 and 2
  between them. The way starts along the release direction and comes round, so nothing crosses; straight up from the start it would.
- **The layup.** `layupAt(clock)` gives plies and piece for one clock of `LAYUP.end` seconds: plies 2 and 3, one piece (`LAID`), ply 4 over it, then plies 5 to 20, faster and faster; one thing moves at a time. `frontAt` is how far the resin has come down a ply that was laid dry; the plies wear two slots in turn for it.
  `patchPlace(patch)` is where the laid piece is. `fitPatches(making)` once, when the package has been read; `writePatches(making, layupAt(clock))` before a picture.
- Three controls more, on `Carbon twill, one patch` and `Carbon twill, one wet layer`: `lay` and `layAlong` (a piece still standing off the cloth ahead of the line it touches along) and `under` (the edges of what lies beneath, as a
  soft step in the shine; no geometry; `under` passes 0.45 of every step on to the next ply, so older pieces fade). At their first values the slots look as without them.
- The pieces share one slot: one is on its way at a time, and it is put away once the next ply covers it.

## What `check.py` finds

On the shipped meshes, over distances from 0.5 mm to 160 mm (320 mm for the mould): the upper half slides off; every block closes on
those before it and draws out of the laminate; every offcut leaves the shell and those after it. No point under the skin of one gets
more than 0.4 mm inside another (that much is two rounded faces drawn with flat triangles). No layer doubles back along the release
direction, so the twenty never cross; of an untrimmed layer 73 of 7,009 triangles do, all in the loose overhang.
The trim lines lie on the laminate's skin with no point under it. Four times between every two keys no point of the cloth lies inside a mould
block, none of the bag inside the laminate or a block, and none of the main sheet under the side pieces it lies on. The bag's two films
cross by at most 0.7 mm while they close, clear film through clear film. Not looked at: the cloth or the film against itself, and the
brush, which only a tour can place.

## Not drawn

Short marks that cross the seams of the real mould, side by side along them. What they are is not known. The stand the mould lay on, back up,
while the cloth went on: mould, cloth, laminate and bag have nothing under them here, so a tour looks from
above in those scenes, or gives them a plain rest of its own (the film's rim is worked out as lying on one plane just under the lowest cut edges:
`flat_place` in `bag.py`). The tape, wedges, tins and rollers on the bench; the car; the driver.

## When this is merged

- The readability test's list of allowed assets (`tools/readability-tests/verify.mjs`) has to name
  `assets/studio-motion/carbon-seat-20261223/`: the test fails without it as soon as the files are tracked.
- `vercel.json`: an immutable rule for `/assets/studio-motion/carbon-seat-20261223/:path*`.

## To switch the site to it

`assets/studio-motion/index.json` still names the published package: nothing on the site changes until these move together.

1. `studio-inspector.js`: `createMaterial` calls `installCarbonFinish(material, source)` after the shared finishes.
2. `index.json`: `projects.carbonSeat` takes the new `manifest.*.json` and its SHA-256.
3. The published package's parts are `mat_carbon` and `Carbon cloth ply 01 of 10` to `10 of 10`. `project-motion-labels.js` points
   four labels at `mat_carbon`; each belongs on `Shell, upper part` or `Shell, lower part` now, by its height.
4. The page speaks of ten visual layers in the animation. The model now shows twenty.
5. The cover, the detail and card frames and the line drawings are pictures of the published package.
6. The 3D studio's room exhibit: `tools/room-exhibits/export.mjs` does not know these finishes; it would write a plain dark shell.
