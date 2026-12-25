# The AURA luggage robot's front swerve module (2026-12-23)

The published live model shows the module as it was first drawn: toothless discs, no chains, the stepper in its first place. This folder
makes a new package of the same module as it was built: the welded housing, the slotted motor plate, toothed sprockets and link chains
that run, the two raised idlers, the blue stepper bracket. The CAD was not brought up to date after the change to 18 teeth, so the final
layout is rebuilt from the photographs on the project page and measured in them. Where a shape comes from is said part by part below;
how it is drawn is the agents' judgement.

| File | What it does |
|---|---|
| `parts.mjs` | the one source of numbers, finishes, meshes, groups, provenance and the opening; no file access |
| `outlines.mjs` | the four plate outlines, as numbers |
| `chains.mjs` | chains that close: every pin one pitch from the next, pins in the tooth gaps, at any angle |
| `mesh.mjs` | plates, turned bodies, screws, tubes |
| `sets.mjs` | which parts stand in the module and which wait, hidden, for a tour |
| `kit.mjs` | where every group and every chain link stands in any pose, as matrices: `project-model-tour-aura-kit-20261223.js`, which the tour loads too |
| `build.mjs` | writes the package; `--check` writes nothing and compares; `--out <folder>` writes a trial copy; `--table` prints the table below |
| `check.mjs` | checks the package on its own decoded bytes: files, bounds, camera, windings, no piece inside out, the chains |
| `cover.cjs` | takes the project page's cover from the live model, at the package's own camera, in four sizes |
| `clearance.mjs` | moves everything through its range and looks for parts that run into each other; looks that every screw head, washer and nut sits on what it clamps |

```
node tools/aura-20261223/build.mjs
node tools/aura-20261223/check.mjs
node tools/aura-20261223/clearance.mjs
node --test tools/room-tests/aura-model.test.mjs
```

## The package

`assets/studio-motion/aura-20261223/`: one geometry file (704 KB compressed), one motion file and two manifests.

- `manifest.<sha16>.json`: the module as it stands, 78 nodes. `index.json` still names the published model, for the pinned story and the room. Its camera looks at the outboard side from behind, 20 degrees
  from above, so that the wheel, both chains, both motors and the stepper's bracket are seen, and it holds the module in the middle of the picture,
  about 56 by 64 % of it. `check.mjs` works the outline out from the meshes (`footprint`), and the page is told the same numbers (`case-study.js`).
- `sets-manifest.<sha16>.json`: the same nodes first, then the hidden sets, 167 nodes in all, on the same geometry file; the project's tour reads this one. The hidden
  nodes carry `"visible": false, "framed": false`: the inspector counts hidden nodes when it frames a model, so whoever loads this manifest has to
  leave them out (or frame with the first manifest's bounds, which both carry in `bounds`).

There is no lighter set for phones: the whole download is far below the limit that would call for one.

| Set | Group names begin with | What it is |
|---|---|---|
| second module | `second:` | the other front module, 815 mm outboard; mirrored, except the gear motor, its bolts and its slotted plate, which are its own. Small parts nobody sees at the size it is shown are left out (`SECOND_WITHOUT`) |
| old layout | `old:` | what the steering drive had before the change: a sprocket of 10 teeth and a flat plate for the same stepper, close to the 80; its 96 slack links are the final chain's (`links('oldSteering')`), and it had no idlers. How that plate was held is not recorded, and the deck's front edge in the photographs would cross it: show it as a plan of the drive, from above |
| flat plates | `flat:` | the three housing plates lying side, base, side on the ground, in bare steel |
| bare | `bare:` | housing and motor mount in bare steel, where the painted ones stand, with the weld beads as they are laid (the one along the ear by itself); on the painted ones the seams are almost flush, as in the photographs |
| printed | `printed:` | the test fit: black housing, green motor mount, where the real ones stand |
| deck | `deck:` | a strip of the maple deck over both front modules, solid, as the photographs show it, with the screws that hold the brackets, the idlers and the top mount |
| links | `link:` | one link of each kind for each chain, in its own frame, for `kit.mjs` |

The stepper's bracket, the two idlers and the top mount hang from the robot's deck. A solid deck hides the whole steering drive from above, and a small piece of
it over the bracket read as a loose block of wood, so the module at rest is shown without it; its screws wait with it. The deck's front edge is
measured; its other three edges are where the strip is cut off.

## Moving it

`kit.mjs` has two functions, in the package's own frame. `place(group, { steer, wheel, slid })` is the move to put in front of a
node's transform. `links('drive' | 'steering' | 'oldSteering', pose)` gives one matrix a link, for instances of the loose links. Both
are exact at any angle and need no history, so a tour can be moved to any moment.

- The steering chain's links are 6.35 mm, the drive chain's 12.7 mm. Pin to pin is the pitch to 1e-9 mm; a pin on a sprocket stands in its gap.
- Hide the two baked chains (`drive_chain`, `steering_chain`) while the instances run. At rest the two coincide.
- The small sprockets turn by the true number: 80 to 18, and 16 to 9, with the slight unevenness a chain has.
- Which group turns with what: `TURNS_WITH_WHEEL`, `TURNS_WITH_STEERING`, `STAYS_WITH_DECK`.
- How far the modules can steer: the motor's end meets the stepper at 38 degrees for the module at rest in the package and at 24 degrees for the
  other one, toward the stepper; nothing is in the way for the other half turn. Both seen from above in the module's own frame; for the
  two turning the same way that is from -24 to +38 degrees about the package's +z. Leads and cables are not drawn and would stop it sooner.

`OPENING` in `parts.mjs` is the package's own motion, in groups along the module's own axes. The chains fade first: no chain can leave along
an axis. A slot with an opacity track casts no shadow in the inspector; a tour that runs the chains as instances does not have that.

`flatPoint(plate, [x, y])` and `PLATES` in `outlines.mjs` give the way a cutting jet would take round the flat plates. The short slits beside the
holes of the motor side are where the jet started.

## What the photographs changed

- The ear on the housing's outer side is part of the base plate: one outline, seen through the side plate's window. It is not a piece welded on.
- Disc, hub and wheel stand 6 mm further outboard on the axle than in the CAD.
- The motors stand 8 to 10 mm further back in their slots than the CAD's gear centre: there 34 links close with about 2 mm of slack.
- The slotted plate is not the same on the two modules: the motor is a bought, handed part, so the plate cannot be a mirror image.

## Not certain

- The 18-tooth sprocket is not visible in any photograph: the bracket hides it. The page says 18:80 and so does the model. In the public
  photographs the two runs of chain, followed to the stepper's axis, stand about as far apart as a wheel of ten teeth would put them, not
  eighteen: a question for the owner.
- The axle is drawn at the CAD's 15.9 mm. The page's text gives a smaller front shaft, so a tour should print no size.
- The slotted plate of the module at rest was measured in one photograph, from its own four bolts.
- Not seen at all: how the stepper bracket is held to the deck (four screws through the deck are drawn; a spare bracket in one photograph has
  brass-coloured spots in the face that meets the deck), the screws in the top mount's four holes, how deep the idlers' screws go, the inner
  face of the wheel, the turntable's upper spacer and top mount.
- The gear case is read from photographs taken from the side of the can: a shell with round shoulders and bosses, and three-cornered ribs on the
  face toward the can. How many there are, how deep the shell is, and all of the wheel's side are schematic.
- The seams of the painted plates are drawn as the photographs show them: almost flush, a small lump at the end of a tab, a low ragged fillet along
  the ear. The low fillets in the inner corners of the motor mount are not seen, and neither are the beads of the bare set.
- The turntable's outer ring is hidden in every photograph; its steel finish is an assumption.

Left out on purpose: labels and lettering, tape, the motors' leads, the encoder's cable, the electronics on the deck, and the rest of the robot;
the third screw of the housing's base (the CAD has one in the ear, the photograph shows that hole empty); and the third ear of the encoder's
cradle (it would stand in the gusset).

## Where each part comes from

"Measured": read off a photograph whose camera was worked out from holes and pins of known size; good to about 2 to 5 mm. "Read from photographs":
looks and proportions by eye. The photographs are not in this folder. Colours and finishes are chosen by eye on the site's own lights.

<!-- table -->
| Part | Group | From the CAD | Measured in photographs | Read from photographs | Schematic |
|---|---|---|---|---|---|
| Housing side, motor side | `housing` | outline, window, holes, thickness |  | the short slits where the jet started each hole |  |
| Housing side, outer | `housing` | outline, window, bearing hole, thickness |  |  |  |
| Housing base with its ear | `housing` | outline with tabs, notches, ear and three holes |  |  |  |
| Housing cross bar | `housing` | place and size |  | its two prongs stand proud of the outer arm (about 2.5 mm) | notch size |
| Housing beads, motor side | `housing` |  |  | the seams almost flush under the paint, with a small lump at each end of a tab | width, height, ripple |
| Housing beads, outer side | `housing` |  |  | a low, ragged fillet between the outer side and the base along the ear, with small lumps on it; past it the seam is almost flush | where it starts and stops, where the lumps are |
| Housing beads, cross bar | `housing` |  |  | lumps of weld in the corners where the bar meets the two arms | their size; the one on the motor's side is drawn like the one that is seen |
| 80-tooth steering sprocket | `steering_sprocket` | diameter, thickness, height, hole pattern | its 80 teeth against the chain |  | tooth shape (standard for this pitch), rim thinned so the chain's inner plates pass |
| Lower spacer | `steering_sprocket` | outline, holes, thickness |  | black, printed |  |
| Base screws | `housing` | their holes |  | heads and washers |  |
| Upper spacer | `turntable` | rings, holes, thickness |  |  | material (not seen in a photograph) |
| Turntable screws | `turntable` | four M4 x 25 screws from the bearing's top down through spacer and sprocket |  |  | black (not seen in a photograph) |
| Turntable screw nuts | `steering_sprocket` | one nut under the sprocket, and a pocket in the lower spacer for each of the others |  |  | black (not seen in a photograph) |
| Turntable bearing, outer ring | `turntable` | rings, holes, thickness |  |  | its bare steel finish (hidden in every photograph) |
| Turntable bearing, inner ring | `top_mount` | rings, holes, thickness |  |  |  |
| Top mount | `top_mount` | disc, holes, thickness |  |  | material (not seen in a photograph) |
| Axle | `axle` | diameter |  | black, with a keyway; how far its ends stand out |  |
| Axle collar | `axle` |  |  | collar and its size against the axle, turned, with the hole for its set screw |  |
| Collar set screw | `axle` |  |  | one set screw, sunk in its hole, with a hexagon socket |  |
| 16-tooth wheel sprocket | `drive_sprocket` | bore, bolt circle, 16 teeth in its name | pitch 12.7 mm | black, bright where the chain runs | tooth shape |
| Sprocket spacer | `drive_sprocket` |  |  | a green printed spacer behind the chain | its diameter |
| Sprocket bolts | `drive_sprocket` | bolt circle |  | black socket heads | head height |
| Hub disc | `drive_sprocket` | disc, boss, two rings of four holes | it stands 6 mm further outboard than in the CAD | zinc finish |  |
| Hub set screw | `drive_sprocket` |  |  | one set screw |  |
| Tyre | `wheel` | diameter and width |  | grooved tread, fine rings at the shoulder | number and size of the grooves |
| Dish hub | `wheel` |  |  | rolled lip, narrow trough, a full dome up to the bearing, pressed flat round each stud | its section, the inner face; the dark sealant round two of the studs is left out |
| Hub bearing shields | `wheel` |  |  | the bright ring round the axle on the outer face | the same ring on the inner face |
| Wheel studs | `wheel_studs` | their holes |  | black threads through the dish | low heads (they must clear the chain) |
| Wheel nuts | `wheel_nuts` |  |  | nuts on the outer face |  |
| Axle bearing, outer | `axle_bearings` | the hole it sits in |  | flange, steel rings | width |
| Axle bearing seal, outer | `axle_bearings` |  |  | black seal |  |
| Axle bearing, motor side | `axle_bearings` | the hole it sits in |  | flange, steel rings | width |
| Axle bearing seal, motor side | `axle_bearings` |  |  | black seal |  |
| Printed sleeve | `encoder_coupling` | diameters and lengths |  | black, printed; an empty hole beside the screw |  |
| Sleeve screw | `encoder_coupling` |  |  | one silver socket screw, beside an empty hole |  |
| Flange coupling | `encoder_coupling` | diameters and lengths |  | nickel finish, set screw |  |
| Flange coupling screws | `encoder_coupling` | four holes |  |  | heads |
| Encoder shaft | `encoder_coupling` | diameter and length |  |  |  |
| Encoder body | `encoder` | envelope, cable outlet |  | black, round back; its label, lettering and cable are left out |  |
| Encoder face | `encoder` | boss; four of the screw holes, from the cradle's |  | bright flange, two holes side by side on its open half | the size of the holes |
| Encoder face, hole floors | `encoder` |  |  |  | the dark bottom of each hole |
| Encoder cradle | `encoder` | the half tube with its window, end ring, wall, ears and screw holes |  | black, printed; two of its three ears are seen. The third is left out: it would stand in the gusset |  |
| Cradle screws | `encoder` | their holes |  | black socket heads |  |
| Slotted motor plate | `motor_mount` | thickness, height, the tabs, the bolt pattern | outline and four slots, from the bolt pattern in one photograph (about 5 mm) |  |  |
| Motor mount side plate | `motor_mount` | outline, window, holes, thickness |  |  |  |
| Motor mount gusset | `motor_mount` | the plane it stands in, thickness, how it is let into the two plates | its size (about 5 mm) | a large plain triangle at the plate's near edge |  |
| Motor mount beads | `motor_mount` |  |  | the seams painted over and almost flush, a small lump at the end of a tab | the low fillets in the inner corners (not seen); length, width, height |
| Mount bolts | `motor_mount` | three socket screws, heads on the motor's side, 25 mm long |  |  |  |
| Mount bolt nuts | `housing` | on the wheel's side, their size |  | black, on flat washers | no washer drawn under the upper one: not seen, and close to the chain |
| Motor can | `drive_motor` | diameter, length, offset from the gear shaft |  | gloss black |  |
| Motor end cap | `drive_motor` | length |  | silver casting with raised wedge ribs and a round boss | twelve ribs |
| Gear case | `drive_motor` | diameter, length, place |  | silver casting: a stepped flange round the can, a shell with round shoulders and bosses, three-cornered ribs on its face toward the can | how many ribs and bosses there are, and where; how deep the shell is; the lid on the wheel's side |
| Gear case screws | `drive_motor` |  |  |  | six screws |
| Motor foot | `drive_motor` | its section, 5 mm thick, 55 x 110 mm, four holes on 42 x 95 mm |  | black |  |
| Motor shaft | `motor_sprocket` | length |  |  | steps |
| 9-tooth motor sprocket | `motor_sprocket` |  |  | size against the chain | a standard 9-tooth wheel |
| Slot bolts | `slot_bolts` |  | where they stand in the slots | bright socket heads on washers |  |
| Slot bolt nuts | `drive_motor` |  |  | nuts and thread behind the plate |  |
| Drive chain links | `drive_chain` |  | pitch 12.7 mm; 34 links fit the measured motor place | bright plates with waists, riveted pins | plate thickness |
| Drive chain pin ends | `drive_chain` |  |  | riveted pins |  |
| Steering chain links | `steering_chain` |  | pitch 6.35 mm and the line it takes past both idlers |  | 116 links, for the 18-tooth wheel |
| Steering chain pin ends | `steering_chain` |  |  | bright pin ends |  |
| Stepper laminations | `stepper` | square and length of the earlier motor |  | finned corners |  |
| Stepper end plates | `stepper` | face size, screw square |  | black |  |
| Stepper cover | `stepper` | length |  | black, its corners cut off, a little larger than the stack; its round label and lettering are left out | how far the corners are cut |
| Stepper cover screws | `stepper` |  |  | a small bright screw in each corner |  |
| Stepper cover screw recesses | `stepper` |  |  |  | cross heads |
| Stepper screws | `stepper` | screw square |  | socket heads |  |
| Stepper shaft | `stepper_sprocket` | length |  |  | diameter |
| 18-tooth stepper sprocket | `stepper_sprocket` |  |  |  | not visible in any photograph: a standard 18-tooth wheel |
| Blue stepper bracket | `stepper` |  | plate, legs and where it stands (about 4 mm) | blue print, a round opening toward the wheel | the side away from the camera |
| Bracket inserts | `stepper` |  |  | brass-coloured spots in the same face of a spare bracket | that they are threaded inserts, how many and where |
| Idler rollers | `idlers` |  | place, flanges and core (about 2 mm) | turned aluminium |  |
| Idler bearing races | `idlers` |  |  | a small bearing in each |  |
| Idler bearing seals | `idlers` |  |  | a small bearing in each |  |
| Near idler post | `idlers` |  |  | a turned aluminium post |  |
| Far idler spacer | `idlers` |  |  | white spacer |  |
| Far idler foot | `idlers` |  |  | black foot |  |
| Top mount screws | `deck_screws` | the four holes, through ring and top mount |  |  | the screws, which side their heads are on, and how deep they go: neither the CAD nor a photograph shows them |
| Bracket screws | `deck_screws` |  |  |  | all of it: no photograph shows how the bracket is held |
| Idler screws | `deck_screws` |  |  | yellow cross-head screws | the part that goes into the deck: how deep, and its point |
| Idler screw recesses | `deck_screws` |  |  | cross heads |  |
| Old layout: 10-tooth stepper sprocket | `stepper_sprocket` | ten teeth, where it stands |  |  | tooth and hub shape |
| Old layout: Flat stepper plate | `stepper` | square, thickness, holes, place |  |  | material |
| Deck staves | `deck` |  | underside, front edge, thickness (about 5 mm) | light staves in several tones, straight grain | staves, tones, grain, how far it goes to the sides and back: those three edges are where it is cut off |
<!-- /table -->
