# jA/Cket as a whole (2026-12-27, label `jacket-20270113`; model redone 2026-12-28)

The model of the whole product for the project's tour: a jacket, a backpack with its straps, two flexible hoses with clamps, a heater and a
battery, round the cooling module that was there already (`tools/jacket-model-20261223/`, its parts, places and materials unchanged). The page
loads it from `assets/model-tour/jacket-whole-20270118/` (the one of 20270113 stays, no longer named by any page); the homepage card shows it too (`tools/home-models-20261224/projects/jacket/`,
label `jacket-card-20270115`), the classic page keeps the cooling module alone.

Units: millimetres in the module's CAD axes (X right, Y up, Z out of the board, away from the wearer).

## Files

- `../../project-model-tour-jacket-whole-20270113.js`: numbers the page and the build share: `BATTERY`, `HEATER`, the hoses' outlets, the
  jacket's openings, how a hose lies between its ends and how the jacket fills. **To move the battery or the heater, change its `at` there** and
  run the build; the hose on the heater follows.
- `cloth.py`: the two cloth shells, a cloth simulation in Blender 4.5.9:
  `blender -b --factory-startup -P cloth.py -- OUT jacket|bag [--preview]`. Its results are kept in `cloth/*.json.gz` (0.1 mm), so the build
  needs no Blender.
- `cloth-soft.py`: the soft pieces on those two: the hood, the bag's lid and its front pocket, the same way:
  `blender -b --factory-startup -P cloth-soft.py -- OUT [hood] [lid] [pocket] [--preview]`; its json files go gzipped into `cloth/`.
- `parts.mjs`: every other part from numbers, with the module's own small modeller; the shell cut into body and two sleeves (a see-through wall
  hides what was drawn before it, so the page has to be able to draw the farther piece first).
- `materials.mjs`: the finishes. The jacket and the heater's tube use the shared `film` finish.
- `build.mjs`: writes the package. `--check` compares it with what is in the tree. `check.mjs`: parts that run into each other, standing still
  (exit code 1); `tools/model-tour/jacket-tour/clearance.mjs` does the same for the moving tour. `look.mjs`: large pictures for looking at.

The tour can tell 253 parts apart; `tools/room-tests/model-tour-jacket.test.mjs` prints how many it uses.

## What is recorded and what is placed by eye

From the owner (2026-12-27): the battery stands on the free part of the cooling module's board and is a 12 V LiFePO4 one of a make the owner named; the heater is at the
top of the backpack; the jacket is translucent white; hoses and jacket belong to the animation. From the page: the parts themselves, one 12 V
battery, two flexible hoses, one from the cold side and one from the hot side, a light strip that turns blue or red, a resistive heater that is
the work of teammates. From the team's slides: hoses and jacket openings of 4 in, a heater of a clear tube with a wound coil, a funnel at
either end and a fan.

From photographs of the product being worn (2026-12-28; they are private and not in this repository, only colours and proportions were taken
from them): air hoses of a gloss black, crumpled film over one wire, about a third of the hose's width from turn to turn, with metal band
clamps; a dark green sack under a loose black lid, a deep black pocket on its front with a zip over its top and a flat sleeve on it, a strap
with a release buckle from the lid to either side of the pocket, the hip belt's two loose ends; wide padded shoulder straps with ladder
buckles, thin webbing and loose tails; the milky jacket's hood lying down behind the collar, its plain hem and creases.

Seen there and left out: a mark on the pocket, a button and a patch on a shoulder strap. Not to be made out there and so not drawn: pockets on
the bag's sides. The carrying handle drawn before is gone, because no photograph shows one.

By eye, not measured from the product:

- the shape and size of jacket and bag, their seams, zips, pockets and straps, and the netting in front of the module's radiator;
- the exact places of battery and heater, the battery's look (an outer size of 151 x 95 x 65 mm, no label, no capacity said), which side the
  heater's fan is on, and its size (the module's small fan, scaled);
- the run of the hoses, the clamps, the collars at the jacket's openings, and where on the jacket the light strips are;
- in the tour: the marks of the air show its way only, and the jacket's swelling (15 mm at the most) is a picture of air inside it. Neither is a
  temperature, a flow, a pressure or a claim about how evenly the air spreads. The coil's glow only says that it is on.

The controls are not modelled, and the tour does not say they are shown.
