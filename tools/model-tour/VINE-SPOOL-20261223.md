# The vine robot's strip, spool and three bodies (2026-12-23)

`project-model-tour-vine-spool-20261223.js` draws what brings a vine back in and lets it out: the black fabric strip on every body's inner end, its way
through the body's middle and the outlet onto the spool in the pail, the body's own film that winds on after it, and the three bodies (round,
three-chamber, bamboo) that change places on the one outlet, each with its own converter. `project-model-tour-vineRobot-spool-20261223.js` stages it in two
sample beats. Plain arrays, no three.js, no files to load. One small engine change ("The clear wall" below). The bodies are the bodies' own modules' (`-bodies-`, `-mounted-`,
`-bamboo-`), used through their options only. Tests: `tools/room-tests/model-tour-vine-spool.test.mjs`.

## One number

`paid` is how many mm of tape have been let out: a body's film and the strip sewn to its end are one long tape. Everything else follows from it:

| | |
| --- | --- |
| what the body has grown | the film turns over at the tip, so the tip goes half as far as the tape |
| what is on the spool | total less `paid` less the way from the mouth past the guide shaft to the spool |
| the spool's turns and angle | layer on layer, each as thick as what is wound there (strip 0.6 mm; the flat body 3 mm round, 3.8 mm three-chamber, 15.6 mm bamboo) |
| where strip and film are | their place on that way |

So out is in played backwards, and any seek gives the same picture. First the strip alone winds, then the flat body on top of it. The same number carries on when the
body is all in and its converter is drawn off (`off`): that pulls the flat body and then the strip out after it, until the strip's end has left the spool.

## How to use it

```js
const KIT = vineSpoolKit({ MM, nodes: { spool: ['mat_printed_part_35', 'mat_steel_part_0'], round: PARTS.converter, stub: PARTS.stub, screws: ['converter_screws'], wall: ['mat_glass_part_0'] },
  state: ({ channels }) => ({ vine, paid, off, screws, see, clear, home }) });
// rig.procedural: [...others, ...KIT.parts]
// rig.transform:  if (KIT.has(part.name)) return KIT.place(part.name, pose);
//                 const own = KIT.hasNode(part.name) ? KIT.node(part, pose) : null; if (own) return own;
```

- `vine`: 0 round, 1 three-chamber, 2 bamboo. `paid`: 0 (in) to 1 (out whole). `off`: 0 on the outlet, 1 off it with body and strip, out of the picture. `screws`: 0 in, 1 out
  (drawn back 14 mm, so that their ends stay in the flange's holes, and going with it). `see`: 1 solid, less = the body's outside wall is seen through, for the mechanism (0.26 in the sample).
  `clear`: the pail's wall, 0 milky as it is, 1 clear (`CLEAR_WALL`, 36 percent of it left). `home: true`:
  none of it is drawn and the robot is as the cover shows it.
- `nodes.spool` is all that turns: the spool and, in the package, the motor's coupling on its end. Names after the first take the same turn.
- `nodes.round` is everything that belongs to the white converter (its collar `mat_aero_part_5` and the newer package's `outlet_band`); `nodes.stub` is the cover's
  short vine and the newer package's `outlet_tube_end`, which must be away while a body is drawn. Names that the package does not have do no harm. The orange gasket stays on the outlet.
- Rules, checked by a test: `off` moves only with `paid` 0 and `screws` 1; `paid` moves only with `screws` 0; `vine` changes only at `off` 1.
- **Never fade a part that is inside the pail.** The renderer draws faded parts after the milky wall, so they would stand crisp in front of it. Only the
  outside walls are faded here (`see`, `clear`); strip, flat film, spool and rods stay solid and go soft behind the milk by themselves.
- `KIT.vines[k]` has a body's own numbers (`strip`, `film`, `reel`, `table`), `KIT.stateOf(pose).way` a state's (`on`, `turns`, `angle`, `wayIn`). The three-chamber body's length is read
  from its own module: nothing here is tied to 410 or 570 mm.
- `deferParts: true` and `precompile: true` on the rig. Building the kit takes about 0.16 s in Node.

## Seeing that the spool turns

A plain round spool behind a milky wall shows nothing of its turning. What shows it, and none of it is added to the robot:

- **The lower flange has a flat** in the CAD, 67.5 mm of its 150 mm rim cut straight, on one side only. It goes round. So do three 7 mm holes through the core (two stay in view beside the wound film).
- **The wound strip and film**: their slanting end goes round, the pack grows, and it leans (below).
- **The clear wall.** `clear` takes the pail's milky film finish down to 36 percent of itself, thinner and less blurred. That is about as clear as the wall in the published photograph of the first build
  (the spool's core behind it reads 64 to 67 of 255 here, 65 to 76 there); the package's own finish is milkier, and it is back at the end of the second beat.
  It needs the engine change: a see-through wall of the package's own (its film finish, nothing else) now obeys the `opacity` a rig returns for it, and keeps its place in the drawing order. No other tour returns one for such a part.
- **The film is drawn dark grey** (`#34383d`), not near black, so that it parts from the strip and from the spool.
- **The camera** goes in to the spool as the body winds in, a little from above, at every size.

While a converter is drawn off, the strip runs off the spool's core at up to 62 turns a second. The spool is then drawn turning the same way to the same place by one turn and the rest of a turn, at most 6 a second,
which a screen can show. In the spool beat it turns at up to 3 a second, in the second beat at up to 10. No picture is more than a fifth of a turn from the one before (60 a second); a test holds this.

The spool stays black, as the package has it. It looks blue in the first build's photograph, but so does the body's black film behind the same wall (blue over red by 16 of 255; the spool's core by 12), and
the empty wall does not: that is the milk's cast on black.

## The two beats

- **`spool`, 8.4 s.** The reinforcement slides back off the pail, out of the picture; the wall and the body's outside turn clear; the spool turns 1.0 to 4.0 s and winds strip and body on, stands still, and lets them
  out again 4.5 to 7.7 s. The view goes in and comes back out with it. Seen from the outlet's far side (azimuth 200 to 210 degrees from its near side), so that the body grows to the reader's right, away from the words.
- **`three-bodies`, 17.6 s.** Begins exactly as `spool` ends: same view, same pose, no jump. Round in 2 s, screws, converter off 1.5 s, the blue one on 1.6 s, screws, out 2.2 s, held 0.85 s, in again. The second change takes 2.65 s
  from the first screw to the last, the first one 4.1 s. All three wind on the one spool behind the clear wall. The words leave first, then the reinforcement comes back (16.0 to 17.2 s).
- **To put another beat between them, or to begin the second one on the whole robot:** give it `frame: [[0, 0], [0.05, 0], [1.25, 1, 'start'], ...]` and `clear: [[0, 0], [0.4, 0], [1.2, 1], ...]` as the first has, and let the body start in 1.0 s later.
- Captions: the page's own words by path. No sentence of the page names the strip; one is proposed below. The second beat's line names the three bodies.

## What is recorded, read off a photograph, or schematic

**The owner's words (2026-12-24):** every body has a black fabric strip that is pulled onto the spool in the middle; the spool turns, and the vine is drawn in or let out; three
different vines are changed on the robot.

**Measured on the CAD:** the spool's core (28 mm), its height between the flanges (59 to 349 mm) and the flanges (150 and 170 mm), its place behind the outlet; the guide shaft inside the outlet
(7.9 mm); the outlet's opening. The bodies' unloaded heights (105, 80, 82 mm) and the round and three-chamber converters are the other modules' and the page's.

**Read off a photograph of the first build:** a flat, dark, gathered body about 107 to 117 mm high runs from the spool to the outlet and lies wound on the spool at that height. The bamboo body's converter is blue, a funnel of four sloping faces, the cloth begins at its narrow end and the first rod close behind it.

**Schematic, because nothing records it:**

- The strip: 44 mm wide, 0.6 mm thick, plain black woven cloth with a stitch line at each edge. No photograph shows it. Its length is worked out: from the end of the body that is all the way out, back
  through it, and 1.3 turns round the core (about 0.7 to 1.05 m).
- How the strip is fastened: sewn over the last 18 mm of the flat bodies' ends; on the round body both are gathered to about 22 mm where they meet. On the core it simply ends; when a body is
  changed it comes off there without any catch being shown.
- That the wound pack leans: 6 mm up on one side of the spool and 6 mm down on the other, with a little unevenness. Tape wound by nothing but the pull does that. The lean is counted in the wound length, so the balance stays exact.
- Which side of the guide shaft the tape goes by, and that this shaft is what it goes by.
- How high the bodies lie on the spool: the round one gathered to 114 mm as in the photograph; the three-chamber one 120 mm; the bamboo one as high as its rods and cloth (189 mm).
- **The bamboo's way through tip and outlet.** No photograph shows it. The plainest way: the rods are upright, as high as the opening allows, and stay stiff; the tape is 15 mm thick, rods of
  the front face against rods of the back, the cloth folded between them; at the tip each rod goes round the lip whole and comes out on the face. On the spool they lie like the slats of a blind.
- The bamboo converter's measures: mouth 63 x 201 mm, 56 mm deep, a 20 mm collar.
- How far the converter and its screws go, and that the screws travel with it. Nobody is seen turning or pulling anything.
- Air: a body is drawn full whenever it is out. Drawn in slowly it would soften; that is not shown, and no pressure is named.

## A sentence for the page (in PAGE-EDITS.md's form)

`project-data.js`, `projectData.vineRobot.details[2].points`, a new last point (title "Outlet and drivetrain")
- Now: nothing
- Proposed: A black fabric strip ties each body's inner end to the internal spool, so turning the spool retracts or extends the vine.
- Rests on: the owner's words of 2026-12-24 about the strip, the spool and three changing vines (quoted in the working list of page edits, B2a)
- Used by: the `spool` beat, as its line in place of `details[2].points[2]`. Phone: "A black fabric strip ties each body's inner end to the internal spool".
- Note: no width, material or fastening, as none is recorded. "Extends" without the air: the owner named the spool only.

## Clearance

`node tools/model-tour/vine-spool/clearance.cjs [--fps 30] [--beat <id>]` runs `clearance-motion.cjs --vine` on these beats with its own list of working contacts and five positive controls (`--phone`: with the poses of an upright screen; they are the same here). The strip and the flat
bodies must stay off the guide shaft, the converters' bores, the outlet's edge, the flanges and the pail.

## Edges of the picture

`node tools/model-tour/vine-spool/edges.cjs [--fps 6] [sizes]` looks along the four edges of the stage in the real page, words hidden. While a converter or the reinforcement is carried in or out it may go over the edge;
at every other time nothing may come within 3 px of it. Default sizes: 768x1024, 390x844, 1486x750, 1440x900.
