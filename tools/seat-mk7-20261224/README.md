# The Mk.7 driver seat (2026-12-24)

The published live model is one grey sheet without a finish. This folder makes the seat again: a finer sheet with its real bend radii,
its openings, the rolled direction in its aluminium and bright cut edges; what was put on it; and the pieces of the frame it stands on.
The same sheet folds from its flat blank and back. Two kits for making scenes come with it and load later: a plasma torch over a
slat table, and a sheet metal bender. How it is done, below, is the agents' judgement.

| File | What it does |
|---|---|
| `../../seat-sheet-20261224.js` | the blank and the one function that folds it; no file access, no drawing |
| `parts.mjs` | the one source of the seat's parts: shapes, places, finishes, movement, camera, provenance |
| `harness.mjs` | the harness: how each strap runs from its end to the buckle, and what is on it |
| `soft.mjs`, `solids.mjs` | meshes: edging, straps, pads, strips; prisms, turned parts, tubes, boxes |
| `plasma.mjs`, `bender.mjs`, `kits.mjs`, `glb.mjs` | the two kits as files for the tour's loader |
| `package.mjs` | the seat as a `studio-motion-v1` package |
| `build.mjs` | writes everything and keeps the two modules' file names in step; `--check` writes nothing and compares; `--out <folder>` writes a trial copy elsewhere |
| `check.mjs`, `contact.mjs` | checks the files on their own decoded bytes (`check()` for tests; run by hand it prints its report, about three minutes) |
| `sample-tour.js`, `shoot.cjs` | pictures of the package, the fold and the kits in the page's real tour engine; not part of the site |
| `../../studio-finishes-seat-20261224.js` | the finishes the slots ask for: `rolled`, `cut`, `webbing`, `hide`, `loops`, `spangle`, `bright`, `patch`, `dark` |
| `../../project-model-tour-seat-fold-20261224.js` | the sheet in a tour, folded by any amount |
| `../../project-model-tour-plasma-cutter-20261224.js` | the cut in a tour |
| `../../project-model-tour-sheet-bender-20261224.js` | the bender in a tour, and where the sheet lies in it |
| `../../project-model-tour-seat-kits-20261224.js` | what the two machines share |

```
node tools/seat-mk7-20261224/build.mjs
node tools/seat-mk7-20261224/check.mjs
node --test tools/room-tests/seat-look.test.mjs
PLAYWRIGHT_MODULE=<playwright> node tools/seat-mk7-20261224/shoot.cjs <folder> 1440x900 cut:6:0.3,bend:3:0.55,fold:4:0.4 "bend=pan&bar=short"
```

Everything is rebuilt from numbers in this folder. No CAD file and no photograph is in the repository, and no mesh was taken from one.

**Not said anywhere, and not to be read out of the model:** the sheet's thickness, how the edges, the formed rims or the hips were made,
sizes, weights, loads. The owner has not given the thickness. How thick the sheet is drawn is a choice for showing, not the CAD's figure and
not a measure of the seat: nothing may be read from it, and no text may give a number for it.

## The package

`assets/studio-motion/seat-mk7-20270118/`: 130 parts in 56 groups, 366,430 triangles, 1.2 MB
compressed with its movement (and 20 KB for the manifest). The six screws share one mesh. There is no lighter set for phones.

| Group (moves as one) | Parts | Seen by default |
|---|---|---|
| `seat` | `Seat sheet` (both faces), `Seat cut edges` | yes |
| `hip-bead` | what closes the joint of hip and arch, one on each side, in the sheet's own metal and running out into the sheet: a low bead on the left, its uneven ripples fading down the web; a shallow uneven patch with a small pool on the right | yes |
| `edging-<where>-left`, `-right`, `edging-pan-front`, `edging-head-tab` | one length of black edging each | yes |
| `edging-belt-opening-left`, `-right` | the four lengths round one belt opening | yes |
| `edging-hip-and-arch-lip-…`, `edging-arch-inside-over-the-joint-…` | the lengths that run on over the joint of hip and arch, along the lip and along the opening below | yes |
| `strips-back`, `strips-pan`, `strips-wing-…`, `strips-ear-…` | the hook-and-loop strips of one panel | yes |
| `screws-pan`, `screws-head` | four cap screws; two with washers; each with the dark bottom of its socket | yes |
| `frame-under` | round plate and the tubes it stands on | yes |
| `frame-upper` | the cross tube behind the head tab, its two tabs | yes |
| `pad-back`, `pad-pan`, `pad-wing-…`, `pad-ear-…` | one pad each | no |
| `belt-shoulder-…`, `belt-lap-…`, `belt-sub-…`, `buckle` | the harness: belt, seam, latch plate, slide or adjuster of each strap; the patch on a shoulder belt, the coarse pad under a lap belt; the buckle and its knob | no |
| `frame-sides` | the two side rails with the lugs and bolts the lap belts end at | no |

- The seat keeps the published model's place, scale (`UNITS_PER_MM`) and camera, and is framed as large. x points to the back of the
  car, y to the driver's right, z up.
- Pads, harness and side rails are in the file and hidden (`visible: false`), so the cover is the bare seat, as published. A tour
  shows them; they cover most of the metal.
- `bounds.motion` in the manifest is the published model's box, not this one's: it only sets how large the page draws the seat. The tubes
  under the pan stand a little lower than it. `bounds.initial` is this model's own.
- The movement opens the seat, every part the way it comes off, and closes it again: shut on the first frame and the last. `OPEN` and
  `share` in `parts.mjs` are the table and the timing. The edging round the belts' openings and the lengths over the hips' joints stay on:
  they do not come off in one piece.
- The pads have a movement too, for a tour or a view that shows them. Where two pads meet their sides lean on each other, so ears and wings
  go first, then the back, then the pan. It was swept against all that is seen by default, not against the harness, which lies on the pads:
  show them coming off with the harness away. The harness has no movement: its straps go round tubes.
- The edging's rubber lips may brush the metal, by less than 0.6 mm, where they are drawn off a curved cut edge.
- A pad in this model does not give: where a belt or a screw presses into it, they overlap by up to 1.4 mm, out of sight.

## The fold

The blank was worked out from the seat's CAD solid, whose bends were unrolled about their own axes. `foldSheet` takes any amount for
each of the 18 bends, 0 flat to 1 finished, in any order and both ways:

```js
import { foldingSeat } from './project-model-tour-seat-fold-20261224.js';
const fold = foldingSeat({ shown: ({ channels: c }) => ({ bends: { wing: c.wings, ear: c.wings, pan: c.pan }, rims: 0 }) });
// the rig: procedural: [...fold.procedural]; in its transform: if (fold.has(part.name)) return fold.place(part.name, pose);
```

- A bend's name with `L` or `R` is one side's, without it both sides'. `BEND_ORDER` is an order in which nothing meets: small lips,
  ears and head tab, wings, hips and arches, then pan to back. The real order is not recorded.
- `held` is the panel that stays, `place` where it stands (three ways and an origin, in the model's units).
- At `bends: 1, rims: 1` it is the package's own sheet to 0.006 mm and in the same finish: change from one to the other between two pictures,
  and hide the package's `seat` group while the folding one is on.
- `rims` gives the fourteen outer holes their raised rims, 0 plain to 1. It is there so that they need not appear on the blank. **How they
  were made is not known: no scene of it, no word about it.** The same goes for the hips: the folded sheet has the open joint, the
  package has the bead.
- The sheet carries its rolled direction in its flat coordinates, so the lines run on through every bend.

The CAD holds three descriptions of this sheet, and they do not agree with each other. The finished solid is the one followed:

- **The finished solid.** Folded, and with the solid's own distance between its faces, the blank lay within 0.35 mm of it everywhere (99 %
  within 0.11); the middle surface, the outline and the bends are still those, only the two faces are drawn another distance apart now.
  The other way round, on 60,000
  points of its surface, 0.3 % are more than 0.5 mm from ours: the small end tabs left out below (up to 8 mm) and the three screw holes
  that are added.
- **Its own flat pattern**, which shows the back, the pan and one side's wing, hip and ear. Every opening on it lies within 0.05 mm of
  ours. The outline does not agree everywhere: there the ear stands about 10 mm further out than here, and than the same CAD's finished
  solid has it, on either side. The lips also carry their end tabs.
- **A separate flat drawing.** The overall size, the wings and the ears agree with ours; the hips and arches are another revision (six
  holes in an arch, up to 25 mm away). The solid's four holes in an arch are the ones in the photographs.

Different on purpose: the small tabs at the ends of the lips are left out, they are not on the seat in the photographs; the pan's fourth
screw hole (it is in the separate drawing too) and the head tab's two are added from the photographs.

## The plasma cutter

`assets/model-tour/seat-mk7-20261224/plasma-cutter.*.glb.gz`, 70 KB, 48,436 triangles, 10 finishes. **Entirely schematic**: which torch and which table cut the seat is
not recorded, so only the torch is shown, not what moves it. Its size and shape are those published for a straight machine torch of this
class; the table, the raw sheet's size, the hold-downs, the slot's width and the order of the cuts are ours. The slot is dark inside, so
that it reads as a cut from above; that dark strip goes with the waste.

```js
import { plasmaCutter } from './project-model-tour-plasma-cutter-20261224.js';
const cutter = plasmaCutter({ sheet: fold.sheet, shown: ({ channels: c }) => (c.cutter > 0 ? { cut: c.cut, table: c.cutter, torch: c.cutter, waste: c.waste, line: c.line } : null), frame: { origin: [0, 0, 0.6], turn: 0 } }); // `fallen: true`: the round pieces and the first belt opening's piece are gone already
// assets: cutter.assets; procedural: [...cutter.procedural]; transform: if (cutter.has(part.name)) return cutter.placeOf(part.name, pose);
// the blank on the table: foldingSeat's shown returns { bends: 0, rims: 0, place: cutter.place }
```

- `cut`, 0 to 1, is the one number: the torch goes round every opening, the nearest next, the two for the belts after all the round ones,
  and round the outline last (48 cuts, 9.3 m). Between two cuts it lifts. The slot is open exactly as far as the torch has been; nothing is remembered.
- The blank is the folding sheet itself, flat; the sheet round it, the pieces that come out of the openings and the metal still in the
  slot are made in the page from the same outline. `waste` lets them, and the hold-downs, go when the blank is lifted.
- Ten plain hold-downs on studs in the table's rail, on all four sides, hold the raw sheet outside the cut.
- The kit draws no flame, sparks or glow; the tour adds its own white point and a few sparks. `cutter.torchAt(cut)` says where the tip is and whether it is cutting, for a tour that has its own
  light for that; keep it a small white point at the tip, inside the slot, with nothing above the sheet.
- `up` lifts the torch with its lead, mm. The lead is a node of its own (`plasma-lead`, a metre, from `LEAD` = 400 mm over the tip) and goes straight up,
  so that it leaves the picture at the top instead of ending over the sheet. Torch and lead cast no shadow (`cast: false`): the light of the
  stage reaches only part of a table beside the model, and their long shadow jumped where the torch crossed the edge of it.
- The table fades to white far from the torch (`fade`, mm from its tip: `[900, 1500]`), and so do the hold-downs. Both go white **where the
  sheet does** (`fileShader`'s `behind`): not by their own distance, but by that of the point where the line of sight through them meets the
  sheet's plane. What a hole shows is then never whiter than the sheet round it, and no hold-down or slat stands alone past the sheet's
  white edge, whatever the view. The legs go white downward as well, from 150 to 205 mm under the sheet, so that no picture has to end them.
- Do not show the slot edge-on in a close-up: it would look like a statement about the sheet's thickness, which is not known.
- The slot is thinner than a pixel when much of the table is in the picture, and would show as a broken hairline. Give `shown` a `line`, in mm:
  the dark of the slot is then at least that wide. Take about 1.5 of the screen's own pixels, `1.5 * <mm across the stage> / <the stage's width
  in device pixels>`, and 0 (or nothing) where the real slot is wider than that. On a phone's stage (390, 3x) with much of the table in
  the picture, 2 mm gave an even line. It may change while the camera moves.

## The sheet bender

`assets/model-tour/seat-mk7-20261224/sheet-bender.*.glb.gz`, 18 KB, 10,936 triangles, 11 finishes. A magnetic brake, unbranded. **It is not
confirmed that the seat was bent on it.** The shop's own pages name a finger brake, and the notes for this tour took that one as the
default. The magnetic one was drawn instead, on the agents' own judgement, for one reason: it is the only sheet metal brake of the shop that a
photograph shows, and photographs decide shapes and colours here. The words in the tour are the owner's, "sheet metal bender". In a close view a
finger brake would show the same things: bed, clamping edge, leaf.

- From the photograph, which shows one end of the machine: the clamp bar, its top a worn mustard and its bevel brown-grey steel; the leaf's
  cream front with a dark red band above and a wider, brighter red one below; the dark slate grey of the frame.
- From published drawings of such machines: bending length, working height.
- Schematic, not in the photograph: the column and its feet, the two handles, the clamp bar's knob, the slots in the bed, the short bar, how
  far the leaf's colours run, and every size read by eye.

```js
import { sheetBender, strokeAt } from './project-model-tour-sheet-bender-20261224.js';
const bender = sheetBender({ shown: ({ channels: c }) => (c.bender > 0 ? { bend: 'pan', bar: 'short', machine: c.bender, lift: c.lift, leaf: strokeAt('pan', c.stroke).leaf } : null), frame: { origin: [0, 0, 1], turn: 0 } });
// the sheet in it: foldingSeat's shown returns { bends: { ...others, pan: strokeAt('pan', c.stroke).amount }, rims: 0, ...bender.sheetIn('pan') }
```

- `stroke`, 0 to 1: the leaf swings up a little past the angle, comes back, and the sheet springs back by 2 % of it, one
  degree for the pan. `lift` is the clamp bar's height in mm.
- The machine fades to white to both sides of the bend (`fade`, mm from its middle: `[240, 600]`), so that no hard end stands in a near
  picture. The tour's own dark outlines do not fade with it, so what is
  white there still shows as an outlined shape, the two handles most: frame the shot so that the last of the fade is outside the picture, or show the
  whole machine with a `fade` beyond its ends, as `sample-tour.js` does.
- `sheetIn(bend, { along, up })` gives the sheet's place for any bend, turned over where the bend goes away from the driver.
- The leaf is 1.3 m long and stops against any other piece of sheet over it, as a real one does. Of the 18 bends these were swept
  and are free; the others need the sheet turned, a shorter leaf or a gap in the bar, so do not show them in this machine:

| Bend | Sheet before it | Bar | `along`, mm |
|---|---|---|---|
| `pan` | every other bend made | short | 0 |
| `pan` | flat | long | 0 |
| `wingL` / `wingR` | flat | long | -540 / 540 |
| `archL` / `archR` | flat | long | 460 / -460 |
| `archLipL` / `archLipR` | flat | long | -400 / 400 |

**To show one bend, take the pan, last, with the short bar between the hips:** the sheet already looks like the seat, and the stroke
turns it into one. The long bar cannot go between the folded hips.

## Where each thing comes from

Nothing was measured on the seat itself.

| Thing | From CAD | Read from photographs | Schematic |
|---|---|---|---|
| Sheet | panels, outline, holes, belt openings, bend lines, angles and radii; the blank, unrolled from the solid | four holes for screws; the rims of 14 holes, their width and depth by eye | how thick it is drawn |
| Holes | their places and sizes; the ones in the wings are not the same on both sides, as in the CAD | | |
| Joint at the hips | | that it is closed, with a rippled bead at one hip and an uneven patch at the other | length, width, number of ripples |
| Edging | | where it runs, over the hips' joints too, and where it stops; its look | its section |
| Hook-and-loop strips | | number, places, lengths, by eye | |
| Pads | | six pieces: back, pan, two wings, two ears; that they reach the panels' edges and meet at the bends; grain, folds and creases | how full they are; where each single crease is |
| Harness | | six straps, colour, weave, seams, latch plates half covered by the webbing, buckle and its knob, slides, adjusters, the loose ends curled up; a black patch sewn on each shoulder belt; coarse black pads under the lap belts; each lap belt's end plate and yellow bolt | every size (50 mm strap); how the belts lie and how long the loose ends are |
| Screws | the pan's three places | the fourth; cap screws; the head tab's two with washers | length, thread. **The weld nuts the page names are not in this file and not drawn: their kind and place are not recorded.** Seen from below, the threaded ends of the pan's four come out of the round plate with nothing on them (the tour draws them in for that view) |
| Round plate, tubes under the seat, upper cross tube, its two tabs | places and sizes | black paint, cut ends | stubs instead of the whole frame; the upper tube is drawn 2 mm nearer, so that the tabs stand on it |
| Side rails, lap belts' lugs | | that the lap belts end at the frame beside the seat | all of the rest |
| Finishes | | satin sheet with fine lines, short scratches and light and dark places that move over it, brighter cut edges; black rubber, cloth, leather-like pads; deep blue webbing | every number, by eye, on the site's own lights; the near room the sheet and the pads mirror (`seatRoom` in the finish): its light and dark places move over a panel as it turns, under a camera without perspective; how the finish keeps bright metal below the page's white and black things black |

The seat was cut out completely with a plasma cutter, then bent on a sheet metal bender, from 5052-H32 aluminium: the owner's words. Nothing
else about its making is recorded. The photographs are private and not in this repository. Names, labels and lettering on bought parts
are left out.

## What was checked

`check.mjs`, on the decoded files: no failures.

- Every part and every kit part is a closed body with positive volume.
- The fold: the area changes by less than 0.005 % between flat and folded; the sheet never meets itself in `BEND_ORDER`, with all bends
  together, or while the rims come up; the same amounts always give the same sheet; the tour's sheet is the package's sheet.
- As it stands: 79 pairs touch. Soft on hard at most 1.4 mm (a shoulder belt's loose end on the lap belt); pairs that are one piece are listed in
  `check.mjs`; nothing else.
- Opening, at 41 places from shut to open: no group goes further into another than where it stands. Open, it
  stays inside the published picture.
- The cut, at 420 places: the torch meets neither hold-downs nor table, the tip stays 1.5 mm or more above the sheet, no slot
  crosses itself, and 59.9 mm or more of the raw sheet is left all round.
- The bender, at 24 places of each stroke in the table: the sheet meets neither bar, bed nor leaf.
- Package 20270118 (2026-12-28): the pads are modelled cushions (`pad()` in `soft.mjs`: a rounded edge, a crown, long and short folds, a dent under the buckle, normals from
  the height itself) and their finish only adds grain, small wrinkles and a dull light; the belts have ribs. The sheet's light now changes more from one
  end of a panel to the other. The numbers of brightness in the next two points are those of the finish before it (2026-12-24) and were not measured again.
- The bare sheet's brightness, in Chrome with the site's inspector, from eight sides all round, of 255: 90 % of its pixels lie between 80 and 195,
  the middle one between 114 and 154, none above 208, and red and blue are equal. Inside one flat panel, seen from one side, 90 % of the
  pixels spread over 64 levels in the middle case; panels seen at a low angle, and the small head tab, less. The near room's part of
  the finish was also followed by calculation at 19 points of the sheet through the fold, from three sides: no point goes from light to
  dark and back again more than once.
- The pads' brightness, the same way: the middle pixel of a pad lies between 37 and 97; seen from the front it is 53 on one wing and 76 on
  the other.
- Looked at in Chrome on one Windows PC with the site's own inspector and tour engine, on white, at 1440 (2x) and 390 (3x). Not looked
  at: real phones, Safari, Firefox, the 3D studio room.

## Where it is used

- The project's two pages show it through its tour (`project-model-tour-seat-20261223.js`; `tools/model-tour/README.md`, "The Mk.7 driver seat's tour").
  The package is the tour's alone (`TOUR_MODELS` in `project-case-3d.js`), and so are its cover (`TOUR_COVERS` in `case-study.js`) and its line drawing
  (`TOUR_DRAWINGS` in `project-motion-arrival.js`); `assets/studio-motion/index.json` still names the published seat.
- **The finishes.** The package's materials ask for them under `finish`. `studio-inspector.js` awaits `finishesFor(manifest)`
  (`studio-finishes-20261223.js`), which fetches `studio-finishes-seat-20261224.js` only for a model that asks for one of its nine kinds, and
  the shared `installStudioFinish` installs them. So they are there wherever the inspector draws the package.
- The cover (`cover.cjs`) and the arrival's drawing (`assets/detail-drawing-20261224-seat/`) are made from it.
- **Still the published seat**, to be made again when wanted: `?story=classic`, the homepage's card (its cover, frames and line drawing), the "next case"
  picture on the page before this one, and the 3D studio's exhibit in the room.
