# The web hall: from the files to the picture

How the files are made: `README.md` beside this file (scene to files, one command per zone). This page is about what the browser does with them.

## Files (`play/20270204/hall/`)

| File | What it does |
|---|---|
| `hall-scene.js` | `createHall()`: fetches by nearness, shows near and light copies, draws, sleeps, leaves |
| `hall-manifest.js` | reads `manifest.json`; decides what is fetched first, what stands in full, which published model is worth it. No THREE, no page |
| `hall-files.js` | queue, unpacking, meshes, pictures, the plain boxes of the stand-in |
| `hall-materials.js` | the surfaces (paint, print, screen, glass, clear film, woven cloth, scanner rays, light copy, floor, halo, welding star); all paints are rows of one table |
| `hall-mirror.js` | the hall seen from under the floor, small |
| `hall-sky.js` | six small pictures of the hall itself, for everything that mirrors; taken on the visitor's device |
| `hall-lamps.js` | the small white lamps over the exhibits and the wide ones (`PANES`), written from the scene by `lamps.py` |
| `hall-panes.js` | the wide lamps as bright one-sided rectangles, for the floor's picture and the cubes |
| `hall-glow.js` | soft light round the big sign: one small picture of its lit parts, falling smeared on the sign's own face |
| `hall-tone.js` | haze, veil, colour and curve of the approved pictures in one step |
| `hall-models.js` | the projects' own published models, with the hall's light |
| `hall-quality.js` | four levels, which one to begin with, when to step down |

```js
const hall = await createHall({ renderer, camera, base: 'assets/play/20270204/hall/' });
await hall.first;            // first picture complete: performance mark `hall-first`
hall.frame(seconds);         // each frame after the camera has moved; true if it drew
hall.sleep(); hall.wake();   // a game has the screen in between
hall.screen('screen-lap', texture);   // another picture on a machine's screen
hall.lamp(0, { at: [x, y, z], color: [r, g, b], reach: 3 });   // up to three moving lamps; null takes one away
hall.dispose();              // leaves nothing on the graphics card, puts the renderer back as it was
```

## What comes when

`plan()` and `first` in `hall-scene.js`, the rules in `hall-manifest.js`.

1. Before the mark `hall-first`: room and sign; every zone in the picture (but not one of which nothing can be seen from the door, `behind` in the manifest; and no print or screen that is turned away or outside the picture, `inSight()`: those are put up together right after), in full if it is closer than 7.5 m and the middle of one of its exhibits lies within 85 % of the picture's width, else as a light copy; of the projects' models (`zones[].loose`, one small file each) those one sees (four stand hidden from the door, `behind` in their entry; checked by leaving them out at four window sizes); for the floor the light copies of the zones close by.
2. After it: the other light copies, the zones in full round the visitor, by nearness. On a phone a zone gives its full form back when one has left it.
3. A published project model (from the site's `assets/`) only within 2.5 to 3 m, and never one that is too heavy for the device (`load` and `guest` in `limitsOf()`).
4. The walk, its signs and letters after the first picture (`open()` in `hall-lab.js`): 75 KB nobody can use before it. The camera has the walk's place and field of view from the start, so nothing jumps.

A phone gets files of its own (`*.p.glb.gz`, made by `phone.mjs`; `phone` in the manifest): the same drawings with about half the triangles. `readManifest(..., { phone })` puts them in the place of the others.

**At the mark the picture must be whole.** The bytes are counted there, so something that comes later would look like a saving. `hall-browser.cjs` compares the picture at the mark with the finished one, on a computer and on a phone, and fails if an exhibit or its reflection is missing.

Leaving: `dispose()` works at any moment. A model that is still being prepared is given back when it is ready.

## Light

Nothing in the hall is lit while one walks. Flat faces take their light from the zone's map, tubes and letters from a value at each corner; both are added. In the map `light = range * (gain * texel)^2`. The light copies (`<zone>.far.glb.gz`) have it in their colour. What moves with the visitor is only what mirrors: lacquer, chrome, glass, floor. They look into the cube of the hall, bent to the room's walls; the projects' own models too (`hallPlaced()` in `hall-models.js`: three.js by itself looks into it as if everything stood in the middle of the hall). It is taken where the visitor stands (from the door, a few steps ahead) and again after every 4.5 m, one side a frame. Dull surfaces (roughness above about 0.4: ceiling, deck, rubber) do not: what they mirror comes from all round, which is much the same light that falls on them, so it is taken from the map (`around()` in `hall-materials.js`, set against a drawn split of the light into passes).

There are two cubes. `sky` is what the machines' lacquer and metal see. `behind` leaves out the machines which the floor mirrors by itself; the floor's backdrop looks into it, or each machine would stand in the floor twice, and so do the room's walls above 3.6 m. Below 3 m the coat on the walls looks into `sky`: it carries the colours of the signs beside them, wide and soft (`CLEAR`, 0.12 for walls, 0.004 for lacquer); the paint under it mirrors no picture, only the light that falls on it. With a sharper look the cube's lines lay on the panels as clouds and streaks. What drawing there is on a panel comes from the strips of light beside it (`beside()`, `stripsOf()`: found in the room's own file, so nobody has to keep a list). `behind` has `walls` points a side, `sky` has `sky`. The kit guitar also looks into `behind`, because the machines between it and the back wall stand nowhere near the line it mirrors.

**The sides of a cube.** Until 29 December left and right of every cube were changed over (`hall-sky.js`): everything that mirrors saw the other half of the hall. The big sign is in neither: it hangs close to the place where the cube is taken and would shine on everything. How freely a corner of a machine sees the hall is baked (`open`, in the opacity of the corner's light): a pipe inside the frame does not mirror the lamps outside. How plainly a paint mirrors is the scene's own number (`spec`).

The small lamps over an exhibit (`hall-lamps.js`) are in the maps, but nobody can see them as things, so the cube does not have them. Each exhibit's paint therefore gets its own strongest ones and lets them glint (`GLINT`): streaks on hoses, spots on lacquer and steel that travel as one walks. Strength, spread and size are the scene's; whether a lamp reaches a point is told by the map. Dull surfaces leave it out, `around()` has it already.

Tubes and signs have two strengths, as in the drawn hall: `see` for the eye and `cast` for what mirrors them (up to 8 times more). The page uses `cast` in the cube and in the floor's mirror, never on the screen. In the light copies the ratio stands in the opacity of the colour (above 0.8).

The colour step (`hall-tone.js`) is the drawn pictures' own: haze, saturation 1.16 that is allowed to run past full colour and is then cut at zero, exposure, AgX with medium high contrast. Its numbers were fitted to what Blender itself makes of 60,000 colours (`tone-fit.py`). The drawn pictures also got a soft glow round their lamps afterwards, which lifts dark places by 5 to 8 of 255. `veil` adds the mean of it; the glow itself would need the whole picture once more.

A published project model carries no baked light. It gets six values of soft light from the manifest (`models[].ambient`), the cube, and one neutral lamp that goes with the visitor. What stands deep in its machine has `open` in the manifest (0.5: the cockpits' frames, everything in the racing zone, the white guitar): it sees half the hall and half its own surroundings, which are dark below and bright above (`INSIDE`). Without it bare metal turned light blue and the guitar was one white patch. Clear acrylic mirrors as much as its angle asks for and lets the rest through (`CLEAR_SHEET`). The race car is clean here, without the game's dust and scuffs, and stands in the shade of its own wing (`RACE_SHADE`).

**Real surfaces.** The amplifiers' cloth and covering and the leather of the bench have a grain (`touched()` in `hall-materials.js`, `SURFACES` in `hall-scene.js`, `touch` in the manifest and in the rows of the palette). The black rubber of the two guitar decks takes the covering's file, wider and fainter. It lies by the place in the hall, so the machines need no coordinates for it. The three grey files (77 kB) come after the first picture and not to a phone; light copies stay plain. Where a grain would be finer than the picture's points it goes over into its middle, else it crawls while one walks (measured at steps of 2 mm: the hall is as quiet as without the surfaces). The pictures behind them were made with AI and made to repeat (`surfaces.mjs`): they are no photographs of real things, and only their grain is used, never their colour.

**Calm walls.** What shades a wall from far off lay on its panels as torn pale wedges and dark fingers. `calm()` in `make.mjs` keeps on every upright face of the room above half a square metre a wide soft gradient (0.45 m) and a fifth of what is finer (`--soft`, `--rest`). Skirting, floor and machines keep their light as it was baked. The files of the room's light became 30 kB smaller.

**Black rubber** gets 0.6 of the scene's colour (`BLACKER` in `lib.mjs`), in the machines and in their light copies; the drawn scene keeps its own. **Metal** of the hall (poles, frames, stands; not the projects' models) takes half the colour out of what it mirrors (`steel` in `mirrored()`).

**Hidden lamps.** The floor's picture shows only the wide lamp that hangs over the pool table (`inTheRoom` in `hall-scene.js`); the other `PANES` light the drawing from places where nothing hangs, and lay on the floor as white fields.

**A project's own model** in its own finish (`hall-models.js`) keeps its dark side: a little more than half of the soft light, and nine tenths of the cube with a share of the wall that is really beside it. Its material and colours are the site's.

**Glow.** Every gas tube of a machine has one soft shell (`halo()`), 55 mm wide; wider ones showed rays at the corners of the signs. The big sign has its own (`hall-glow.js`). No pass over the screen, no drawing more.

## Surfaces that are not paint

`<item>:film`, `:cloth` and `:beam` in a near file, each with a shader of its own. In light copies film and cloth are plain colour, rays are left out.

- **Film** (`film` GROWTH SPURT's tube, `curtain` TIG MASTER's amber strips). Tint and how much of it is milky are rows of the palette (`FILM` in `lib.mjs`); `flat` leaves out the creases. The creases are reckoned in the shader and fade where they become finer than a point, so nothing glitters while one walks. They mirror the hall almost without its colours: mirrored as it is, the tube looked like oil on water. Along its top lies the green of the ceiling's lines, broken by the creases.
- **Cloth** (BEAT THE CURE). A twill of 4.8 mm, reckoned from the sheet's own measure, no picture. Its light turns with the threads. It is a sheet without a back: seen from below, at its hem, it is black.
- **Rays** (POINT CLOUD NINE). A strip as wide as the ray, weaker towards its end, which is where the drawing ends it.
- **A machine's own sign** (`items[].sign` in the manifest: middle, half width, half height, light; BEAT THE CURE and HOLD THE LINE, `SIGNLIT` in `make.mjs`). It hangs close over a dark bench, and the cube, taken from the middle of the hall, has it in the wrong place. So its shine on dull and dark things is reckoned from the rectangle.
- **Buttons** (finish of kind `button` in `lib.mjs`): lamp-lit body with a little light of its own. As pure light they were flat red discs.
- **Star** (TIG MASTER). `starOf()` finds the arc in the palette by its brightness and hangs a small star before it. The arc's light on the bench is baked.

`hide` at a model in the manifest names finishes that are left out in the hall (the seat's loose tube pieces below it). Published files stay as they are.

- **A machine's own screen** (`showOf()`, `showScreen()` in `hall-materials.js`). Lacquer and glossy side walls of a machine mirror the screen of the same machine, reckoned from its place, with the picture that is on it. A cube taken from the middle of the hall cannot have it.
- **The stage** (`FEET` in `hall-scene.js` and in `PAINT`). Its dark deck mirrors the two machines that stand on it: the glowing tube round their foot, the dark step under it, the pale rim. Places and colours are written there; who moves STRING THEORY or FRET NOT changes them.
- **Undersides** take the coloured light which the floor throws back (`THROWN`), skirts the colour of the tube at their foot.
- **Panes** add their light to what is behind them (the last step of `GLASS`, blended by one minus the colour that is there already). With the larger of the two, as before, a white tube before a blue wall became lilac.

## Floor

Painted colour and map, plus a mirror picture: machines (as light copies), signs, screens, the wide lamps and the ceiling's lines of light from under the floor, before the cube of the room. The ceiling's own shine, which changes with the place of the eye, comes from a small picture (`room.sheen.webp`, seven plans of the ceiling along the walk, made by `sheen.py`; `room.sheen-p.webp` with the upright sign). How strongly the floor mirrors at which angle is read off the drawn floor (`share` in `FLOOR`), not taken from a formula. The smear is nine looks (`taps`; twenty at level 3), turned from one to the next and each only a little coarse: with few and coarse ones a slanting line of light became a row of dashes. Height above the floor stands in the opacity, so a thing is sharp where it touches the floor and smeared higher up. Without the mirror (level 0 or `mirror: false`) the floor looks into the cube, bent to the room: still polished, but machines stand in it only roughly.

They are turned by another angle at every point of the canvas (`turn`): with one angle for all, a slanting line of light became a ladder.

Machines look into a cube with 256 points a side, at level 3 with 512. At levels 2 and 3 four looks half a point apart (`SMOOTH`, `skyTake`) take the place of one, or flat lacquer and glass show the points of the cube as a mosaic. Each side of a cube is drawn with smooth edges into a picture of its own first and then laid into the cube (`SAMPLES` in `hall-sky.js`): three.js 0.185 gives cubes none, and a slanting line on a wall lay in the floor as a flight of steps.
## Levels

`LEVELS` in `hall-quality.js`. A phone begins at 1, a computer at 2. The first view is drawn a few times and timed, then the level is set once. Later it only goes down when frames stay slow, and up again at most once, so it cannot swing to and fro. Four frames in a row above 0.4 s go straight to level 0.

What a level decides: points on the canvas (level 3 draws at least 1.5 for every point of the screen, `finer`: at 1 the slanting edges of beams and tubes showed steps), size and smoothness of the floor's mirror, size of the cube, lacquer as a layer of its own, from how far a zone stands in full, from how far a published model takes the place of its light copy (2.5 to 3 m), how far away things may be that the floor mirrors (`below`) and how small (`least`; a phone's floor mirrors of the projects' models only the race car), how many lamps glint, half or full light maps.

### Limits in every frame

`limitsOf()` in the same file: at most 350,000 triangles and 150 drawings in one picture, on a phone 200,000 and 150, the floor's picture included. When a view would have more, single exhibits give way to their light copies, first those that are small in the picture or at its edge (`fit()` in `hall-scene.js`), and stay so for two seconds at least. The exhibit in front gives up its published model before its own form, and when that made room the others come back. Where there is room for a project's own model but not for its machine, the model stands in full in the light copy of the machine (`upright` in `fit()`): from the door the motorcycle was a heap of flat pieces. Before the first of these rules HOLD THE LINE stood there as a light copy just for the visitor who had walked up to it, because five published line followers are too many drawings, and CONE RUSH pushed seven others back. A published model of more than 600 KB is never fetched, on a phone none above 280 KB or 45,000 triangles: whoever walks past everything has then fetched less than 9 MB, on a phone 6. A phone that rises to level 2 keeps the small maps of light. Drawing one side of the cube (six frames after every 4.5 m) comes on top of these numbers.

### No waiting for shaders

A shader that is first built when its thing is drawn holds up that frame, up to 1.4 s at phone size with the 4x slowdown. So every zone and model is prepared before it is shown, for the screen and for pictures (floor, cube), and the two shaders behind the project models' soft reflections right after the first picture (`prepare()` in `hall-sky.js`, which uses inner names of three.js 0.185.0). `hall-browser.cjs` walks and fails if one is built while drawing. Only a change of level still builds some within a frame.

### No violet

Red and blue light meet on the ceiling by the door and between the racing machines. The last step of the tone curve lifts green there (`NO_VIOLET`), so those places are grey-blue; pure reds and oranges stay. Bright blue paint leans to violet by the curve itself; `BLUE_ENDS` in `hall-tone.js` keeps green at least a fifth of the way from red to blue. FULL THROTTLE's stand has now a mean hue of 222 degrees (drawn hall: 220), and no point of the wide picture lies between 235 and 335.

## Bench

`hall-lab.html` through `node hall-shoot.cjs` or any static server at the root of the checkout.

| Address | |
|---|---|
| `camera=wide` | any camera of `layout.json` (`wide`, `phone`, ...) |
| `at=x,y,turn,height` | anywhere else: metres across and into the hall, degrees to the right, height looked at |
| `level=0..3` | hold a level |
| `mirror=0`, `models=0`, `boxes=1` | without reflection, without published models, plain boxes from the layout |
| `over=beside`, `on`, `split`, `diff`; `mix=0..1`; `picture=...` | the approved picture beside or over the rendering |
| `walk=0`, `still=0`, `numbers=1` | no walking, draw every frame, numbers in the corner |

Mouse or finger looks round, W A S D and arrows walk. The walk begins at the approved camera, `phone` in an upright window (`at:` of `createWalk`); the page that takes the hall over should do the same, `layout.entrance` alone is the wide one.

```sh
node hall-shoot.cjs <folder> "wide=camera=wide&level=3" "phone=camera=phone@390x844x3p"
python hall-match.py <web.png> <drawn.png> [heat.jpg]            # thirty fields: mean, spread, colour histogram; and the whole
node hall-probe.cjs <folder> "<query>@1440x900x1.6667" name=<script>   # one view and what a script changes in it
node hall-round.cjs <folder> [player,near,far,left,right,back,room] [item,...|all] [1440x900|390x844x3p] [level=0] [sheets]   # the visitor's round: every machine from every side
node hall-film.cjs <out.mp4> desk|phone|round [frames] [mirror=0]      # the walk, frame by frame; round = all the way round the hall
python hall-compare.py <web.png> <approved.jpg> <sheet.jpg>      # colours of named places, mean difference, share of violet
node hall-measure.cjs <out.json> [bytes] [frames] [walk] [turn] [free] [levels]
node --test ../../../play-tests/hall-core.test.mjs ; node ../../../play-tests/hall-browser.cjs
```

## A change of level on the slowed phone

At 1440 x 900 with the 4x slowdown 143 to 145; the worst frame mostly 21 to 83 ms, in two of twelve runs 389 ms. Its cause was found on 2026-12-29 and is gone: the soft mirror (`sky.soft`, three.js' PMREMGenerator) was made anew at another size when the level changed between 1 and the others; three.js then builds that shader again and the page waited for the card to link it (trace: `Program::MainLinkLoadEvent::wait`, 331 ms in one frame, 394 to 418 ms from picture to picture in every phone run with the 4x slowdown). The mirror now keeps one size a device (`softSize`), and nobody waits for shaders that are still being linked. The same evening two more of the kind went:

- a change of level emptied the canvas after the drawing and one white picture was seen (a film showed it); the level is now taken before the drawing;
- the programs of the new level were linked inside the next frame (four waits, 48 + 61 + 78 + 29 ms on the slowed phone). They are now built on copies of the surfaces while the old level is still drawn (`expect`, `kit.ahead`), then the change waits for nothing;
- a published model's shaders were written all at once (three.js, 85 to 160 ms there); `programs` now writes them surface by surface, 5 ms a frame.

How far that is proven: walks through all places, phone size, processor slowed 4x, the computer 37 to 100 % loaded by other work. Three walks each with the versions taken in turn: gaps above 180 ms before these three 5, after 0. But four walks with the final code just before that showed two, 271 ms at FULL THROTTLE and 208 ms at POOL SNIPER, not traced, and three traced walks past the same places did not bring them back. So: seven full walks, two gaps above 180 ms, cause unknown. The largest traced one that is left, 153 ms at STRAIGHT UP, is script work: a zone's near copy unpacked (19 ms) and its tubes of light found (`tubesOf`, 59 ms), all of it slowed 4x. On the unslowed computer four walks had nothing above 90 ms after the arrival.

The 1.2 s once seen was never seen again and could not be made to happen, so its cause is not proven; the wait for a linking shader on a loaded card would fit.

## Measured (29 December 2026, afternoon, all zones from hall-v8 in their final form; `hall-measure.cjs` and `hall-browser.cjs`)

Other jobs ran on the computer in every one of these runs (10 to 80 % of the processor).

| | 1440 x 900 | 390 x 844 | 844 x 390 |
|---|---|---|---|
| First picture, on the wire (87, 63, 84 files) | 2.77 MB | 1.52 MB | 1.97 MB |
| Whole hall, every exhibit seen from close by | 7.98 MB, and 0.07 since (surfaces; reckoned from the files) | 5.88 MB | 5.88 MB |
| Triangles / drawings at the door | 348,904 / 150 | 133,496 / 77 | 183,176 / 130 |
| Eighty views (ten places, eight ways each), at most | 349,510 / 149 | 193,160 / 101 | |
| Frames a second while looking round | 145, the screen's limit | 145 with the 4x slowdown | |
| 95 % within | 7.0 ms | 7.1 ms | |
| Walk from the door to the back, 16.9 m: worst frame | 35, 35 and 56 ms in three runs | 69, 83 and 97 ms with the slowdown, 4 to 7 of about 1,540 above 50 ms | |

What a machine or a project's model needs when it comes in is done in pieces with a frame between them (`breath` in `hall-scene.js`, `rest` in `hall-models.js`): in one go the car alone held up the slowed phone for 167 ms in a run of the same hour. A real phone was not measured; on a busier processor the first measurement of a phone comes out uneven, and above about 10 ms the hall begins at level 0, without the reflection.

Against the drawn hall (`hall-match.py`, 0 to 255): mean difference 17.8 wide and 15.1 upright. Most of the wide one is the screens, which show the real games here and drawn pictures there. Mean brightness 126/129/132 against 127/130/134, upright 126/127/130 against 129/129/136.

The published models of the projects (site files that a visitor may have already) are in the whole hall, not in the first picture.

## No flicker

- The floor's picture needs smooth edges (`samples: 4` in `hall-mirror.js`). Without them a line of light thinner than one of its points came and went from frame to frame, and the smear made a broad band of it. The sum over a whole frame did not show this; blocks of 30 points did.
- A new cube takes the old one's place in 0.5 s (`FADE`), and a zone comes into the floor's picture, or leaves it, in 0.4 s (`SOFTLY`). Neither happens in the walk films. On a walk to the back they left 187 sudden changes instead of 199, which proves little; they show no pattern of points.
- What still changes in one frame: a light copy and its published model, 2.5 to 3 m away (in the films HOT LAP's frame at 8.85 s and, at phone size, jA/Cket at 5.75 s).
- Two faces in one plane: `apart.mjs` puts them apart in every file, and `planes-check.mjs` lists what is left. HOLD THE LINE keeps the most in its light copy (1,234 cm2 of track edges on its print); seen from 10 m, in two pictures 3 cm apart, it stood still. POINT CLOUD NINE, whose box turned white and blue while one walked, has 6 cm2 left, its model 145.
- Leaving: every WebGL object the hall made is given back, shaders too (counted at the WebGL functions over ten visits, two sizes: buffers, vertex arrays, programs, shaders 0 after each; textures 5 and framebuffers 3, the page's own, the same after the first and the tenth; the page's memory 33 to 45 MB in the same rhythm, 34.8 at the end). Who leaves while programs are still being made: the surfaces are given back when those are ready (`making`, `giveBack()`), else Chrome complains about each; tried 18 times with shaders the card had never seen: 0 complaints, 228 before.

## What the numbers mean

- Bytes: files as they lie, text (scripts, manifest) zipped as the host does it, three.js counted (0.35 MB, with all its comments). Up to the mark `hall-first`: what had arrived by then, by Chrome's clock. With the walk the same; its scripts and letters come after.
- Frames: a turn to both sides and 1.5 m of walking, 6 s, three times, the middle run. `free` draws without waiting for the screen.
- The 4x slowdown slows the processor only. **The graphics chip of a real phone has not been measured.** That needs a real phone.
- Other programs use the same computer. In the final runs it was 67 to 100 % busy, and one run of eight at phone size fell to 24 frames a second while its repeats held 97 to 141 on average. Repeat a bad run before believing it, and look at the load.
- `free` counts frames handed to the graphics card, not finished ones. For what a frame costs use `levels`: it waits for each.

## Joining with the page's branch

- `createHall()` takes and gives what it did before; nothing in the page needs a change.
- Take `assets/play/20270122/hall/` whole from this branch, `manifest.json` included. New there: `items[].sign`. Files that nothing names any more are deleted.
- `play/20270204/hall/` belongs together with these files (new surfaces `film`, `cloth`, `beam`): never one without the other.

- Changed on 29 December for the likeness with the drawings, after the branch had its zones: `hall-materials.js`, `hall-models.js`, `hall-scene.js`, `hall-sky.js`, `hall-tone.js`, `hall-quality.js`, `hall-manifest.js`, `hall-lamps.js` and the files in `assets/play/20270122/hall/`. `createHall()` and everything `hall-scene.js` gives out are the same. Inside: `createModelLoader({ signal, room, onBytes })` now wants the paints' shared values (`room: kit.shared`), without them the projects' models are drawn as three.js does it.

## Rules for the files

- Paints are looked up by row number. If rows change, all zones must be made again; otherwise colours swap.
- Zones with a far file are mirrored in the floor and shown from afar as light copies. A zone without one is drawn in full always, and twice with the mirror.
- `<item>:model` in a far file is the light copy of a published model, in a near file the same model in the hall's paints (use that for things that shine, such as the Javelin). The published file replaces both from close by.
- `sign` and `sign-phone` are both in the manifest; the window's shape decides which one is fetched.

## Next zone

What each one needs and may weigh: README.md. Export and bake it there. If the scene's lamps have changed, run `lamps.py` (its first lines say how). Nothing else here changes: zones, items, pictures and models come from `manifest.json`. Then shoot its camera beside its approved picture and look at `hall-compare.py`.
