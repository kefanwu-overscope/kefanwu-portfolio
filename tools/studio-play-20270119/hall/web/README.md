# The hall for the web

The drawn hall (`hall-vN.blend`, opened read-only) becomes the packed files in `assets/play/20270204/hall/`. Only what changed on 2026-12-31 lies there; its manifest names the rest by the way to `../../20270203/hall/` and `../../20270122/hall/`, which are live and never change. This page: how they are made, what a zone still needs, what it may weigh, traps. What the browser does with them is in `hall-web.md`.

## A new dated folder with only some zones made again

Begin it with a copy of the live `manifest.json` (and the folders `models`, `loose`, `pic`), then `HALL_OUT=<new folder> HALL_ROWS=<live manifest.json> node make.mjs <zones>` and `node share.mjs <live folder> <new folder> --pictures`. `HALL_ROWS` keeps every row of the palette at its number, so zones that were not made again keep their colours; `share.mjs` drops what is the same and points at it.

`--ceiling` keeps the two pictures of the ceiling (they need the scene with the upright sign too).

## The whole way, command by command

```sh
export PLAYWRIGHT_MODULE=... HALL_WORK=<work>/tmp/hallweb B=<blender.exe> SCENE=<hall-vN.blend>
node make.mjs <zone> --raw             # scene -> thin -> hidden faces -> places in the map -> bake -> files, and a phone's own files
node make.mjs <zone> --keep            # the same files with the light of the last bake: seconds instead of many minutes
node screens.cjs all --check           # pictures of the games as they run, straight from their branches, into HALL_WORK/screens
node make.mjs pictures                 # fronts, sides and screens as WebP, no Blender
node phone.mjs [zone,zone|all] [--dry] # only a phone's files again (make.mjs does it for the zones it writes)
node slim.mjs [key,key] [--dry]        # the hall's own versions of four heavy published models
node --test ../../../play-tests/hall-core.test.mjs ../../../play-tests/hall-export.test.mjs ; node ../../../play-tests/hall-browser.cjs
node hall-shoot.cjs <folder> "wide=camera=wide@1440x900" "phone=camera=phone@390x844x3p" "side=camera=wide@844x390x3p"
python hall-compare.py <web.png> <approved.jpg> <sheet.jpg>
```

`make.mjs all --keep` takes three minutes and makes the same bytes from the same input (only the date in the manifest changes), so a surprising `git status` after it means that something changed.

## One command per zone

    export B=<blender.exe> SCENE=<hall-vN.blend>
    node make.mjs <zone,zone,...|all> [--raw] [--shape] [--keep] [--samples 1024]

Zones: `room sign sign-phone entrance racing showpiece center music workshop pool robots`. `--raw` reads the scene again first (after a new hall-vN), `--shape` thins without light, `--keep` packs again with the light of the last bake, `--samples 0` keeps the light map and bakes only the points (after a change of far copies or models). One bake at a time. `HALL_WORK` = scratch folder (raw data, bakes), `HALL_OUT` = another place for the files, `HALL_GAMES` = folder of the games' pictures.

**All zones share one palette.** Rows are numbers; whoever changes which finishes there are runs `all` (with `--keep` where the shapes stayed).

| step | file | what it does |
| --- | --- | --- |
| read | `export.py`, `sign_phone.py` | geometry, finishes and places of the scene; the sign for upright windows, which is not in the saved scene |
| pictures | `pictures.mjs` | fronts, sides and screens as WebP; all eleven screens (`SCREENS`) are the games themselves (`screens.cjs`); three machines have none (below); above 12 kB there is a second one of half the width (`small`) for phones and for what stands far away. Prints may be larger than their picture, which then repeats |
| thin | `thin.mjs`, `shape.mjs` | solids by kind: bars, turned parts, letters, plates, boxes with their bevel; near and far. What stands within a metre of the player's eye (dials, wheels, levers) keeps twice as many sides (`CLOSE`). Letters and signs of the zones away from the entrance are rounder than those at the door (`ROUNDER`): one stands a metre from them and they are not in the first picture. Flat lettering and tapes are loose pieces in the scene that gape round a bend: `mend()` joins them |
| hide | `seen.mjs` | faces nobody can see from the free floor, a player's place or an approved camera are left out. Open sheets and strips are turned to the side from which they are seen more; clear film keeps both. A sliver between two faces one sees stays (else the paint on BEAT THE CURE's mould had holes). A face above 2 cm2 is asked again on a 2 cm grid from within 6 m before it goes |
| apart | `apart.mjs` | faces lying in one plane, one over the other, flicker on a graphics card when somebody walks. The smaller one is lifted off (or let down under) the larger, by 1.3 mm near and 3.5 mm in light copies; the order of several layers is solved together. `node planes-check.mjs [zone,...\|all] [--near] [--phone]` lists what is left in the packed files |
| charts | `charts.mjs` | second UV set: big faces in the light map, small parts lit at their corners; floor and drawings share one chart |
| light | `light.mjs`, `bake.py` | Cycles, diffuse light without the paint, denoised; corners by tiny triangles. Those of a light copy are held 13 mm off its faces (`fitted`): its thinned faces may lie a few millimetres inside the drawn ones, and at 7 mm the side of the pool table was black in places |
| encode | `encode.mjs` | see below |
| ceiling | `sheen.py`, `lamps.py` | what the floor sees of the ceiling, and the lamps; only after a change of the lamps or the ceiling |
| compare | `hall-ref.py` | the drawn hall with the games' own screens and its light in parts (`<view> <out> <height> <samples>`), which `hall-match.py` compares with |
| models | `reduce.mjs` | far copies: published models (`FARMODEL` triangles each), and `coarse()` thins kerbs, cushions, buttons and strokes of letters by item and finish; bike, jA/Cket, the Javelin over the hall and HEAVY DUTY's robot as rows of the palette. `INSIDE`: the backs of jA/Cket's pack, black, because one looks into it through its opening. `blocks()` (`PIECES` in `make.mjs`: FTC robot, scanner) is for machines of hundreds of small parts, of which one measure for all leaves slivers and floating scraps: every part keeps its own form, a block, a ten-sided disc or thinned by its own thickness |
| places | `SEAT` in `lib.mjs` | for a published model that stands wrong in the scene (until 2026-12-31 three of them, which reached through their display cases); the bake moves the scene's own model by the same. Empty now. `hang()`: stems for the three lamps under the ceiling that light the Javelin; in the scene they float |
| pack | `lib.mjs` | GLB, 16-bit places, 8-bit normals, gzip |
| published models | `slim.mjs` | Smelly, the FTC robot, the CFD body and the race car in the site's own files weigh 380 to 830 KB. From the same file, same finishes and parts, with fewer triangles and numbers on a net: 63 to 175 KB. The race car goes through without its driver and with an inside of its own (`finish: 'race-car'`). `error` = metres a face may move in the hall; every piece that hangs together is thinned by itself and must keep its box. `SLIM` names them; the others are fetched as the site has them |
| phones | `phone.mjs` | from the packed files, by the repository's meshoptimizer: `<zone>.p.glb.gz`, `<zone>.far.p.glb.gz`, `loose/<item>.*.p.glb.gz`. `ERROR` = by how many metres a face may move (2 to 7 mm). Where a drawing would lose its outline, the measure is halved until it does not; machines' names in light copies stay as they are |
| screens | `screens.cjs` | the games with the chosen interface, run by their own autopilot. `node screens.cjs [machine[@seconds],...\|all] [--from <branch>] [--check]`: each from its own branch (`LIST`), or all from one joined branch; a game that does not start keeps the picture it had, and the table at the end says so; `node screens-put.mjs <the machine's name for it>` then writes the WebP files and the manifest's rows without the scene (done so for TIG MASTER and POINT CLOUD NINE, `-10`). `--check` lays all pictures on one sheet. POOL SNIPER (the table is the game), BEAT THE CURE (a clock) and STRETCH GOAL (a tower of lamps) have no screen |

Check: `node files-check.cjs <folder> <name:files=center:ride> ...` takes pictures of the files alone, `node encode-check.cjs` proves the light in Chrome, `node --test tools/play-tests/hall-export.test.mjs`.

## How light is stored

    L = range * (gain * texel)^2        two WebP pictures: gain 1/8 size, lossless, one channel; texel rgb, lossy
    L += vertexRange * _LIGHT^curve     small parts, in the vertex shader; its fourth channel is `open`
    colour = paint * (1 - metal) * L

`gain` is there because eight bits at one scale lose the dark corners: a map runs from .01 under a machine to 40 at a tube. `light-s` is half the size for phones, same gain.

## Names

Near: `<item>:paint | print | screen | glass | beam | film | cloth | floor | model`. Far: `<item>` (COLOR_0 = square root of colour / 4; alpha up to .78 gloss, above that how much brighter a mirror sees it), `<item>:print` (COLOR_0 = light on the picture), `<item>:screen`, `<item>:model`.

Every project model stands in a file of its own, `loose/<item>.far.glb.gz` (light copy, `<item>:model`) and, for bike, jA/Cket and the Javelin over the hall, `loose/<item>.near.glb.gz`; the manifest lists them under `zones[].loose`. A page can so fetch first what is in the picture. The colour of a light copy is the best fit of its few corners to the light that was baked for the full form (`fitted`, `fit` in `light.mjs`), not the light at these corners. The race car and the front ends stand near in the hall's paints as well (`NEARMODEL`). Closed tubes of light have flat sides which are put out to the round tube's skin (`grown` in `shape.mjs`); otherwise a slit opens between a sign and the tube around it. Clear sheets (acrylic, film) are left out of the light copies, their cut edges stay.

## When the two racers change

CONE RUSH and HOT LAP come from the scene like all others (`make.mjs racing --raw`, then `all --keep` for the common palette). Their front end (frame, suspension, steering, brakes; `ex_mk8-*` in the scene) is far too fine to export: `front.mjs` takes the two light glTF files made for the web (folder in `FRONT`), puts the still parts together by finish and writes `models/front-end.glb.gz` and `front-end-wheel.glb.gz` (the right wheel, which HOT LAP has not). The file with moving parts is for the games.

## Matched against the approved pictures

All eleven zones come from hall-v8. On 29 December 2026 all fifteen zone cameras and both views from the door were set beside their approved pictures (`pictures/hallweb/zones-beside-approved-1.jpg` to `-4.jpg`, `wide-beside-approved.jpg`, `phone-beside-approved.jpg`), and the sideways phone was looked at in five places. When something changes, look again in this order:

1. The zone's own camera beside its picture, computer and phone.
2. Its screens: a line in `LIST` (`screens.cjs`) and in `SCREENS` (`pictures.mjs`), then `make.mjs pictures`.
3. Near against far: `level=0` draws light copies wherever it may. Colours of signs and the lightness inside dark machines are where the two differ.
4. The sideways phone, 844 x 390. It shows as much as a computer and has the tightest budget; look there before calling a zone finished.
5. Weigh: the export test fails when a zone is over the table below or the hall over 9 or 6 MB; `hall-measure.cjs` for the picture itself.

What still differs from the drawn hall, and why:

| Where | What |
|---|---|
| all eleven screens | they show the games with the chosen interface, on purpose; the drawn hall has older pictures. A still picture until the game is joined |
| lamps of the Javelin | three stems added (`hang` in `lib.mjs`): in the drawn scene they float |
| floor | the reflections are a little softer than in the drawing |
| GROWTH SPURT | the small red and green reflections in its panes are missing |
| very full views (from the door, beside HEAVY DUTY, left of POOL SNIPER) | at the limit of 150 drawings the farthest machines stand there as light copies |
| POINT CLOUD NINE | the little display on the stand shows its digits; in the drawing a green reflection happens to lie over them |
| lacquer and desks inside a cabinet | they mirror the machine's own screen and sign, but not its own side panels and shelves (STRAIGHT UP's desk, the white guitar's chrome): that needs rays, or a cube for every machine |
| phones between 2.5 and 7.5 m | the rims of the race car on FULL THROTTLE lose their spokes in the light form; nearer than that the full car stands there |

## What each zone may still weigh

KB (thousand bytes) as they go over the wire. Own files = shapes, light, pictures. Published = the project models the site has already, fetched within 3 m. Both are counted, although a visitor who has seen the project's page has the second in the cache.

| Zone | Computer: own now / at most | Published | Phone: own now / at most | Published |
|---|---|---|---|---|
| room | 250 / 285 | | 171 / 185 | |
| sign, sign-phone | 71 / 80 | | 66 / 75 | |
| entrance | 451 / 460 | | 256 / 265 | |
| racing | 646 / 660 | 248 | 367 / 375 | 248 |
| showpiece | 460 / 480 | 405 | 310 / 320 | 405 |
| center | 580 / 590 | | 336 / 355 | |
| music | 722 / 725 | 406 | 389 / 390 | 406 |
| workshop | 669 / 680 | 63 | 341 / 350 | 63 |
| pool | 480 / 490 | 486 | 286 / 295 | 486 |
| robots | 1104 / 1110 | 618 | 617 / 620 | 618 |
| page, three.js, walk, letters | 620 | | 620 | |
| **whole hall** | **8.0 MB, at most 9** | | **5.7 MB, at most 6** | |

The second numbers are in `MAY` in `hall-export.test.mjs`. A zone that needs more takes it from another one there, not from the total: 0.97 MB is free on a computer, 0.26 on a phone. (2026-12-31: racing gave up the two glass cases; entrance, workshop and pool have a machine more each. AURA's robot counts as the entrance's own, its published module is no longer fetched. The Mk.7 seat is one file for HOT SEAT and the two cockpits and counts with racing.) The Javelin that hangs over the hall (265 KB) counts once, with the showpiece. To gain more: three.js lies in the repository with all its comments (354 KB zipped; a minified build of the same version would be clearly smaller, not measured). A published model above 600 KB on a computer, 280 KB or 50,000 triangles on a phone is never fetched (`limitsOf`); its light copy stays, and from two metres a light copy looks like scraps. So give a heavy one a line in `SLIM` instead. Today that rule holds back none; the race car is the closest (49,829 triangles). The export test says so. Games, sounds and the projects' pages are not in these sums.

## Traps

- **Corners in two places of the map.** A narrow face beside a large one reads the light at that one's rim. All its corners must read it in one place (`one` in `shape.mjs`, with a test); until 29 December the thin sides of 25 wall panels did not and showed rows of black dashes that crawled while one walked.
- **Palette rows are numbers.** A new finish in one zone and the others show wrong colours: `all --keep`.
- **`thin` goes by distance only.** Lines thinner than its measure vanish whole (the air round the CFD aeroplane did). `FINE` in `phone.mjs` keeps the corners of what stands within reach of a player (buttons, dials, sliders) and of small round things. `whole()` in `phone.mjs` guards the outline of a drawing, not every thread in the middle of it: look at the picture.
- **A light copy has few corners.** What changes within one face must be averaged before it is given to them, or the face takes the colour of its edge: STRAIGHT UP was red from afar and orange from close by (`mean` in `ownLight`).
- **Blue leans to violet when it is bright.** The drawn hall's own colour curve does it. `BLUE_ENDS` in `hall-tone.js` holds it; test new blues in the brightest place they stand in.
- **Pictures at a device ratio of 1 show steps** although edges are smoothed four times. Level 3 therefore draws 1.5 points a pixel.
- **What is not drawn is not given back by three.js.** Shaders that were prepared and never used kept their sources, 24 more after each visit (found by counting WebGL objects, `renderer.info` said 0). `programs()` and `dispose()` in `hall-scene.js` take care of it now; the browser test counts them.
- **Bytes at the mark move with every file.** The sideways phone is the closest one (1.96 of 2.0 MB; `ERROR` in `phone.mjs` is what gives way); the browser test weighs three sizes. The page itself leaves out prints and screens that nobody sees from where he stands (`inSight` in `hall-scene.js`), they come right after. A zone, or the light copy of one project model, of which nothing can be seen from the door belongs in `BEHIND` (`make.mjs`).
- **A signed byte ends at 127.** A normal of exactly 1 written as 128 becomes -128 and the face goes dark: `slim.mjs` stops at 126, and the export test compares normals with their faces.
- **The simplifier lets small parts vanish** when a whole mesh is thinned at once (fittings of the robot, 112 mm of its outline): thin each piece by itself and compare boxes.
- **Other programs use this computer's graphics card**, often above 90 %. Repeat a bad run before believing it.
- **`--raw` with a model the hall did not have before**: `reduce.mjs` has read the old list of models by then and stops. Run the same line again without `--raw`.
- `make.mjs` for more than one zone takes longer than two minutes: start it in the background, and do not test while it writes.
