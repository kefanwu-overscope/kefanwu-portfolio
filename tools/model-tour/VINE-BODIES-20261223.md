# The vine robot's soft bodies (2026-12-23)

`project-model-tour-vine-bodies-20261223.js` draws two of the vine tour's fabric bodies: the round one, which grows out
of the outlet by turning inside out at its tip and ends in a soft, uneven taper, and the three-chamber one, a loop with two loose
inner sheets that a bar sealer joins, press by press, and that fills into three lobes once it is on the robot. No three.js, no files to load, no
engine change: it gives parts for a rig's `procedural` list (`roundBodyParts`, `chamberBodyParts`), each posed by one
number, `progress(pose)`, 0 to 1. The same progress is the same surface in any order of seeks. Tests:
`tools/room-tests/model-tour-vine-bodies.test.mjs`.

## The one rule everything follows

The fabric is coated on one side. The coated face is glossy, the other is matte cloth with a fine weave, and only coated
face to coated face seals. So:

| surface | coated, glossy face | matte face |
| --- | --- | --- |
| round body | outside | inside, never seen |
| three-chamber body, the loop | inside | outside |
| three-chamber body, each inner sheet | toward the outer chamber beside it | toward the middle chamber |

At each of the four seams an inner sheet's edge is folded away from its coated face, like the end of a C, so that its
coated face can lie on the loop's coated inside. The folded edges therefore point into the middle chamber. The module
gives a finish to each side of the triangles (`coated: 'front'` or `'back'`), not to a part, and a test checks by the
normals that at every seam, on both sheets, two coated faces look at each other.

## How to use it

```js
const body = roundBodyParts({ name: 'tour-vine-circular', frame: bodyFrame({ origin: [OUTLET.couplerMouth, 0, OUTLET.z],
  x: [-1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: MM }), progress: (pose) => pose.growth.circular });
// rig.procedural: [...others, ...body.parts]; the rig's transform moves and hides the parts by name
```

- A body is written in millimetres: x out along it from the mouth it hangs on, z across (the way a flat end lies), y
  through its thickness. `frame` puts it in source units. With the frame above the round body's end lies level when the
  robot is on its side.
- `round`: 0 is a short roll at the collar's lip, 0 to 0.78 (`ROUND.grown`) grows at one pace, 0.78 to 1 the closed end
  follows the wall out through the middle of the same tip: the last pleats roll out over the rim, then the end, which has
  been inside all along, turns out like a glove's finger. Nothing is blended into place: what is out stays where it is.
  To draw the body in, run the same number back.
- `chamber` (`CHAMBER_STAGES`; `options.stages` for others): 0 to 0.14 the open loop comes down to lie loosely flat; six presses
  of a bar, 0.11 each (`CHAMBER_PRESSES`): `oneFar`, `oneNear`, `otherNear`, `otherFar` along the two lines, each line in two halves whose prints meet,
  `first` and `second` across the far end; 0.8 to 1 it fills. `chamberUnder(name)` says how the body lies under the bar for each: which half is in
  the jaws, the rest out past the tool's open end. The tour shows `oneFar`, `oneNear` and `first`; the others are done while the body is out of the picture.
- **No seam makes itself.** A press is the bar's own clock (`BAR`, `barDown`): down over the first third, held, up over the last. The
  cloth is squeezed only as far as the bar has come down on it (`barOver`, `barSqueeze`), the seam's mark is drawn while the bar
  is held (`barSealed`), and between two presses nothing changes. `chamberPress(p)` says which press is on and how far through it: draw the
  tool's arm from that and from nothing else, and lay the line that is being pressed under the bar (the band's middle, `section.barAt`
  from the body's middle; `CHAMBER.seals`, 14 and 26 mm from the cut edge) before its press begins. A test runs through every
  press and fails if any part of a seam moves or shows with no bar on it.
- **Lying down** (`options.lying`): the body is limp, creased cloth, and `lay(pose)` puts it anywhere: `{ to, turn, over }`, where `over` is a
  curve (`drapeCurve`, which keeps the cloth's length) that says how it hangs over a tool's edge and onto the bench. The sealer's own is `OVER`.
- **The puckers of the filled body** (`PUCKERS`, `ACROSS`) are part of its surface: creases in twos and threes out from both sides of each line, a ring of
  them at the collar, longer slanting ones toward the flat end. They come with the filling (`chamberBody({ puckers: false })`: without).
- `chamberBodyParts` gives two parts, `name` (the loop) and `name-sheets`. **The views are part of it** (the tour's `three-chamber` and
  `bodies` beats): the whole body first; then close on its open mouth (x 0) and a hold there before the first press, where the glossy
  inside and the two loose sheets are seen; then the sealer and the body whole. It never fills on the bench: a mouth that holds
  pressure with nothing in it cannot be. It fills on its converter (`project-model-tour-vine-mounted-20261223.js`).
- Hide the published stub (`VINE`) and the published tour's own tubes (`tour-vine-*`) whenever one of these bodies shows:
  they stand in the same place, and the older tube would show through.
- The bamboo body's module draws its own two faces with this one's shader functions (`filmNoise`, `filmField`, `filmLine`,
  `filmSlope`, `filmStudio`) and uniform names, taken from `FILM_LOOKS.round(...)`. Keep those names.
- Sizes: round 11,961 vertices; three-chamber 12,960, and 1,978 for its two sheets.
- The three-chamber body is in the tour's sample (`tools/model-tour/README.md`, `vine-sample/`). The round body, which the sample does not
  show yet, has its own: `vine-bodies/sample-tour.js` (beats `round`, 8 s, and `nose`, its end close by), shot with
  `node tools/model-tour/vine-bamboo/shoot.cjs <out> 1440x900 round 2.4,6.5`.

## Recorded, read from the photographs, and schematic

Recorded (on the page or in the CAD):
- 105 mm, the round body's unloaded height; 80 mm, the three-chamber body's (the trial log).
- Two internal walls make three chambers. Heat-sealed seams. Single-side TPU-coated fabric.
- The collar the three-chamber body goes on: 6.25 x 3.5 in outside (the converter's CAD). Its outline is 478 mm round, and
  that is the fabric's length round.
- The round body is drawn on the published coupler, 52.5 mm outside radius.

Read from the project's test photographs (looked at, not copied, not in this repository):
- The round body is glossy outside, near black, with small ripples across its long highlight. Its paint marks (blue, light
  blue and green strokes, coral dabs) and the many turns of clear line that hold it on its collar. The marks' places are
  not the photographs'. (They are not drawn in the tour: the owner, 2026-12-24, would have the blue marks left out. `FILM_PAINT` draws them.) Seen nearly along its length a coated film would mirror the white page whole and turn grey;
  the photographs show it black with thin streaks there, so that much of the reflection is kept only in the streaks (`graze`, `glint`).
- The round body's far end: a soft, uneven taper to a blunt nose about a third of the body's height, with slantwise
  creases running back from it, small puckers, and one deep tuck across the side about 50 mm behind the nose. No flange,
  lip or line stands out from it.
- The three-chamber body is matte outside: near-black navy with a soft satin sheen and no weave to be seen. A chalky,
  uneven pale line runs down each seam, a third of the flat width apart; the pressed band beside it, on the middle
  chamber's side, is almost the cloth's own colour, with a few darker, smoother press marks. Many fine gathers run out
  from both sides of the lines. The lines stop where the flat end begins.
- The flat end: wider than the filled body and pulled inward in the middle. The photograph shows several prints of a bar
  across it and a pale line near its edge; here there are two, each made by a press that is seen, because more would be marks
  nobody saw being made, and the line.
- A few longer folds on the outer chambers and larger gathers where the seams run into the flat end. How many folds and
  gathers there are, and where, is chosen.

From the owner (2026-12-24): the pale lines are marker lines, drawn on the cloth before it was sealed. They are there from the first picture on.

Schematic (chosen or worked out, not recorded; say so wherever the tour's schematic parts are listed):
- Which way the sheets' edges fold: worked out from the one-side rule above together with the photographs' pressed bands.
- The order. Nothing records whether one sheet was joined before the other, or before the end was closed, or which half of a line came first. From
  the owner (2026-12-24): the two long lines were pressed on the same bar heat sealer as everything else, one half and then the other,
  the rest of the body out at the tool's open end. Here one line goes first and the end is closed last. Nothing on screen numbers the steps.
- The folded edges' and the bands' width (10 mm), the length of the pressed end (34 mm), and that the sheets stop 48 mm
  before the end's edge (they stop short of the pressed part; by how much is not recorded).
- Every length along the bodies: 470 mm the round one; 570 mm the three-chamber one, read off the photograph of the filled body against the collar's and the flat end's known widths;
  and the length of the round body's taper (about 65 mm).
- How the round body's end was closed is not known: it is shown from outside only, as it looks when full. No photograph
  looks straight at the nose, so its middle is chosen: the fabric simply comes together there, smooth, with no slit, lap
  or line that would read as a seam. Its facets and folds (`FACETS`, `TUCKS`) are placed by eye. That the closed end
  comes out through the tip follows from how the body grows; no photograph shows it.
- The shape of the rolled tip (film with no pull round it, the tail pulling back through the middle), the number of folds,
  and how small the tail is gathered.
- The outer chambers' height (66 mm), the filled width (about 185 mm) and the inner sheets' height (44 mm between the
  folds): worked out from the 80 mm, the 478 mm and the thirds, with the same pressure in every chamber.
- How the loop stands open before it lies down, limp and sagging, with nothing holding it; how it is carried, turned and hung over the
  sealer, and that nobody is seen to do it. The free sheets lean, bow and wave as loose film does.
- The weave (0.8 mm a thread; there only when the camera is close enough to read it as a weave), every ripple, gather, fold
  and crease, and the thickness of a cut edge (0.28 mm).

Not shown, because it is not known: how the loop or the round body was closed along its length. No body has a long seam
here, and if one is asked for, it has to come from a record first. There are no hands, and no glow, smoke or temperature either.

## Do not

- Do not call the round body's end flat or sealed, and do not draw a line across it.
- Do not show the filled three-chamber body from its open mouth, and do not fill it on the bench.
- Do not let a seam, or any part of its shape, follow anything but the bar's clock.
- Do not swap a part's finish without turning its triangles too: the gloss is a fact about the fabric, and the test
  `only coated face meets coated face` is there to stop it.
