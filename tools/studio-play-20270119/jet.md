# javelin: STRAIGHT UP, the race of the standing aircraft

| file | |
| --- | --- |
| `play/20270119/jet-core.js` | the race: `STEP`, `create`, `step`, `result`, `bot`, `pose`, `effort`, gates, mishaps, chain, points, rivals, the lamp |
| `play/20270119/jet-flight.js` | how one aircraft flies, upright and laid over |
| `play/20270119/jet-course.js` | the course as data (`COURSE`), and the sums that turn it into a line through the air |
| `play/20270119/jet-camera.js` | the camera as numbers: where it stands, where it looks, how wide |
| `play/20270119/javelin.js` | the scene: joins all the parts, the hands, the framing, the reactions to the rules' events, the end |
| `play/20270119/jet-air.js` | sky, sun, haze, water with its mirror |
| `play/20270119/jet-real.js` | concrete, lawn and trees from pictures: loads them and lays them on |
| `play/20270119/jet-place.js`, `jet-build.js` | the quay, the arcade's building with the climb, walls, posts, islands, trees; the builder that makes them one mesh for each material, and the shader that lets what stands in the way step aside |
| `play/20270119/jet-gates.js` | the frames of light, the sliding window, the arrows in the air |
| `play/20270119/jet-plane.js` | the four aircraft in three levels of detail, their propellers, their trails |
| `play/20270119/jet-hud.js` | what this play adds to the shared interface (`look: 'race'` in `shell.js`): the aircraft in the dial, the plate that says what to press, the ring to aim at, the stick with two axes and the Stand up key, the red edge and the red calls after a mishap |
| `play/20270119/jet-voice.js` | the sounds |
| `tools/play-tests/jet-core.test.mjs` | the tests of the rules and the camera |
| `tools/play-tests/jet-search.mjs` | the simulated visitors, and the searches behind the numbers below |
| `tools/play-tests/jet-browser.cjs` | the test in the browser: every state at six sizes with the layout check, First score / New best / the best, keys, mouse, thumbs, autopilot, reduced motion, leaving, English |
| `tools/studio-play-20270119/jet-shoot.cjs`, `jet-speed.cjs`, `jet-film.cjs` | pictures of any state (`<folder> <w> <h> <touch 0 or 1> <steps> [skill] [seed] [scale]`), the speed in real time, the films with their sound |
| `tools/studio-play-20270119/jet-plane-read.mjs`, `jet-plane-pack.py`, `jet-sky-bake.cjs` | what made the aircraft and the sky in `assets/play/20270119/javelin/`; `load.*.webp` and `load-tall.*.webp` are pictures of the start screen itself without its lettering |
| `tools/studio-play-20270119/jet-lines.js`, `jet-lines.cjs` | a scene of plain lines for trying the rules and the camera in the real frame, and what runs it; never shipped |

**The scene exists** (2026-12-29, second step) and is played in the unchanged frame of this branch and in the newer one of `play-drive`. The proposals further down were written before it; where they differ, the section "The scene as made" counts. A second pair of eyes has gone through it since (section "The second look"); no person outside the work has played it.

**The game.** Four aircraft of the Javelin's kind stand on their tails on four pads. Straight up through a ring, tip over, sprint. One button changes between two ways of flying: **held, it stands up; let go, it
lies down and flies.** Upright it is slow and exact, it climbs, and it hovers through narrow places. Laid over it is three to four times as fast, turns wide, and needs speed to stay up. Standing up is the brake
and throws it upwards; tipping over too low costs height. When to do either is the skill. One lap, about a minute, and the line hangs right over the pads one came from.

**The truth.** It is a game. The real Javelin is in progress. Neither the screen nor a text about the play may say or hint that it has flown, taken off or tipped over, and no speed, height, distance, time of a real flight or
weight may be shown. No km/h anywhere; the gauge has no number and no unit. The visitor may read "points", "place" and the time of the race, nothing else.

## The scene as made

- **Interface.** Version A of the racing games, drawn by the frame (`race-hud.js`, `race-hud.css`, untouched). The picture fills the window, the information lies in the corners: place, gate and clock above left, buttons above right, the way ahead below left (not on a phone on its side), below right a dial.
  The dial shows no speed: its teeth say how far the aircraft is tipped over, in it a white side picture of the aircraft (`portrait()` in `jet-plane.js`, drawn once) turns with it, green while the button is held; the field for km/h is hidden. The dial stays away during the countdown, so that all four aircraft are seen. A plate over the lower edge says what to press the first three or four times. It never says "Let go" while the autopilot helps after a mishap, or less than 1.1 s before a narrow place.
  Words of the chain stand above the middle. On a touch screen two large fields replace pad and lever of version A: a stick for both directions on the left, one key "Stand up" on the right; they only show what the thumbs do, the whole left and right half of the picture takes them.
  `createHud({ ctx, names, colours, points, step, gates, length, port })` returns `{ face, layer, touch, act, size, thumb, aim, fresh, event, draw, figures, result, remove }`; `createLoading(root)` returns `{ set, gone, remove }`.
- **Joining it with `play-drive`.** That branch's frame has `look: 'race'` and `ctx.act`. This play works in both frames: with `ctx.act` it uses it, without it presses the frame's own (hidden) buttons; a class on the root (`is-race`) hides the machine's parts. **To do when the branches are joined: take the frame files of `play-drive`,
  and add `look: 'race'` to javelin's line in `shell.js`**, so that no machine is seen before the scene is there. Tried in a scratch copy of that frame at 1440x900 and 390x844: start, race, pause, result, again, back, no error in the console.
- **Framing.** `stage.centered` is off; `frame()` in `javelin.js` moves the picture's middle with `camera.setViewOffset` into what is free: all of the window on wide shapes, between the head and the thumbs on an upright phone.
- **Camera** (`VIEWS` in `jet-camera.js`), closer than in the first step: laid over 5.1 m behind and 1.4 above, 58 degrees; upright 7.8 behind and 1.9 below, 64; on upright phones 5.8 and 1.8, 70, and 7.6 and 1.7, 72. The test holds it at eight shapes from 2.32 to 0.70: the next gate is hardly ever out of the picture. `SLACK` and `SURGE` let the aircraft move in the picture (see "The second look").
  Whatever comes between the eye and the aircraft, or nearer than about 2 m to the eye, is drawn thinner in a fine pattern of dots (`seeThrough`); so is a rival between them.
- **The place.** A bay with green islands instead of the paved ground of the proposal: it is brighter, the water shows speed and height by its waves and its mirror, and falling into it is no wreck. The arcade's building carries the climb, the roof with the sliding window and the drop; its sign says PROJECT ARCADE.
  Arrows of light hang 1.35 m under the line, one every 6 m: blue lie over, amber stand up.
- **The aircraft.** From the published package `assets/studio-motion/javelin-20261223`, without the bench parts, packed into one 388 KB file with three levels; the finish of the project page is applied by the page's own finish module, unchanged. Blue, red, yellow and green are only light: a small ring at the tail and the trail.
  No bands on the body, so its surface stays as it is. Only motors and propellers turn.
- **Weight.** Plane 388 KB, sky 232 KB, the picture while it loads 122 KB (44 KB upright), surfaces and plants see The light, code about 275 KB before the server packs it. Triangles in the picture itself: about 195,000 on the pads (all four aircraft near), 182,000 to 186,000 to the first doors, 149,000 to 168,000 after that; its shadow adds 10,000 to 35,000 and, on wide screens, the mirror 45,000 to 49,000.
  30 to 52 draw calls for all of it. The visitor's aircraft alone is 59,700. Of the rivals the nearest is drawn whole within 30 m, the others within 15 m, else in the light level. No mirror on `lowTier` (phones and weak computers).
- **Ready** (`shell.js`, 2026-12-29), and tried on the real `experience.html?play=javelin` at 1440x900 and 390x844: it opens, flies, leaves, the room is whole afterwards, no message in the console. It loads 1.27 MB beyond what the room itself loads (1.53 MB of play files, of which 0.26 MB is the room's own Javelin), measured before compression on the way.
- **Small phones.** What a small window leaves out is decided by the shared interface since 2026-12-29; nothing of it is in `jet-hud.js` any more.
- **Triangles**, counted draw by draw: the picture itself 178,000 on the start screen (all four aircraft close, their blades standing) and 161,000 at the most in a race. With the shadow and, on a computer, the mirror in the water drawn as well, `renderer.info` says up to 254,000 at 1440x900 and 205,000 at 390x844; 52 calls at the most.
  What is not seen is not sent: the shadow's aircraft have no instances on the screen (`onBeforeShadow`), a rival is in the near set or in the far one, never in both, and blades that have become a blur are left out.
- **Speed on the shared interface** (2026-12-29, 45 s of a race, one computer whose processor other programs kept 96 % busy): 1440x900 6.9 ms in the middle, 7.1 ms in the slowest twentieth, one of 6,893 over 34 ms; 390x844 at 2x with the processor four times slower 7.0 and 13.9 ms, 11 of 5,917 over 34 ms; start screen after 2.4 and 2.7 s. 203,000 to 243,000 triangles in the race at 1440x900 with shadow and mirror (260,000 at the start), 139,000 to 195,000 on the phone.
- **Speed before**, one computer with an RTX 5080, 28 s of a race flown by the bot, other programs keeping its processor 27 to 67 % busy: 1440x900 6.9 ms a picture in the middle and 7.1 ms in the slowest twentieth, none of 4,037 over 34 ms; 390x844 at 2x with the processor four times slower 7.0 and 13.9 ms, one of 3,532 over 34 ms, start screen after 2.8 s.
  With the processor fully taken by others (95 to 100 %): 6.9 and 7.1 ms, 37 of 3,290 over 34 ms; the phone 13.5 and 20.9 ms, 54 of 2,080 over 34 ms; three more runs of the phone while others took 45 to 100 % gave 35 to 70 ms in the slowest twentieth and 105 to 247 pictures over 34 ms. One more with others at 35 % gave 6.9 and 13.9 ms, seven of 3,741 over 34 ms, the race itself taking 7 % of the 24 cores: the slow runs are the other programs. No real phone was tried. The glass is drawn in one pass (`forceSinglePass`), else three.js makes its material anew twice in every picture.
- **Hands, tried with real input in the browser**: keys alone from the start screen to the pause and on; mouse (its moves steer, from the middle; the button held anywhere stands up); two thumbs at once, one let go while the other goes on. In the pause the arrow keys walk through the list.
- **Words**: Late brake, Quick away, Close one, Slipstream (40 points each); Go, Crash, Missed, Too low, Stand up, Finish.
- **The start** shows the visitor's aircraft (blue light) large beside the name; after 6 s without a hand (the frame's `UNTOUCHED_SECONDS`, not under reduced motion) the autopilot flies, and says so.

- **Own rules that go when the frame has them** (`tmp/frame-wishes/javelin.md`): the box of `.thumbs`, and the small map that stays away while a chain stands in its place on a phone (`:has(.chain .in:not([hidden])) .map`): `bank()` of the shared interface loses the mark when a new chain begins as the last plate leaves.
- **What stands in the camera's way** (`clear` in `jet-plane.js`): a rival between the eye and the visitor's aircraft fades within an eighth of a second and comes back only when it is well clear, so it does not flicker at the edge.

## The second look (2026-12-29)

Looked at with real keys, a real mouse and two thumbs at 1440x900 and 390x844, whole races of a middling and a good pilot in pictures every half second, all end states. What was wrong, and what it is now:

- **The mouse lost the race before the first ring.** The stick was the pointer's distance from the middle of the picture, and after the click on Start the pointer rests in the lower right corner: full right and full down from the first moment, a miss after 4 s. Now the mouse is a stick of its own (`mouse()` in `hands()`): it begins in the middle,
  follows the moves of the hand one to one, stops at the end of its reach (0.3 of the free height, and a little), begins in the middle again after every countdown and pause and whenever the mouse takes over from keys or thumbs. Where the window ends too soon for the hidden pointer (below Start there are 140 px, a full stick wants 270) the ring goes faster, so that a full
  stick is always there; out of the window and in again elsewhere is no jump. The ring shows where the stick stands, and hides in the middle; the pointer itself is hidden while one flies, but not near the buttons above right.
- **The aircraft was nailed to the middle column of the picture**; the hand's work was seen only in the world. Now the camera comes 0.17 s after it, sideways 1.15 m and up 0.7 m at the most (`SLACK`), and the button is felt as distance: tipping over it runs away from the camera and the picture widens, standing up it comes back at it (`SURGE`; not under reduced motion). The horizon stays level, the limits of turning are the same.
- **The long curve had 90 m without anything to do** (3.6 s) after two rings alike. Three rings now: low over the water, high, low again. 27 gates; the times and places of the simulated visitors moved by less than 1 s and the shares below by a few points.
- **The sliding window's wall** was a flat blue sheet over the whole picture for half a second after one was through. Its leaves are blue glass now, and go as one passes.
- What to press ("Hold Space or click, Take off") stands from the two of the countdown on, not only at Go; who holds it by then takes off at Go.
- `Missed`, `Crash` and `Too low` lay over the aircraft's nose; they are smaller and higher. The rivals' numbers no longer lie over one's own aircraft or run under the place and the clock. The grey clouds behind the map, the dial and the chain, which looked like dirt on the white quay, are gone or half as dark. The pause on an upright phone keeps its figures clear of the stripes. The buoys are cones.
- Tried and left out: a link of the chain for flying low over the water. Even a pilot who looks for it finds room for it about once in two races, and it paid beginners for tipping over too low.

## The light (2026-12-29)

The goal pictures are `javelin-shaft` and `javelin-sea`. From them come light, sky, contrast, shade and haze; not their wear, their second patch of sun or their changed shapes. Course, gates, rules, cameras, interface and the aircraft's shape and colours are as before.

**AI made pictures.** Ground and wall surfaces are AI generated pictures (Nano Banana 3 through Higgsfield, December 2026), the trees too: `concrete-painted-panels` on every painted wall, `concrete-poured-panels` on quay and roof (computers only; phones take the wall's), `grass-meadow` on the islands, and the plant sheet. `jet-real.js` lays them on: every panel has its own piece of the picture, some turned over; colour comes from the game, the picture gives only grain and relief; its dark pores are lifted (`calm`), they read as dirt.

- **Film** (`EXPOSURE` in `javelin.js`): white point 1.50, contrast 0.15. The sun stands 30 degrees high, 5.6, warm; what comes from all sides 0.80, with nearly its full blue (`calm: 0.95` of the light room), so shade is blue against warm sun.
- **The two shafts**: the sun's picture is 0.17 m to a point, too coarse for an edge right before the camera. `jetSun` in `jet-place.js` reckons that edge from the shaft's own measures (`jetHollow`: half wide, front, back, top). Change a shaft's size and change them.
- **Their shade** is lifted once, in the grid of the light room (`thrown` in `jet-place.js`, `SHAFT_GAIN` at the foot and at the top): white walls that face each other throw the light on many times, the grid counts one. No cost in a picture; the aircraft gets the same light. Without it the black aircraft is lost on dark blue walls, above all on a phone.
- **Walls** (`jet-place.js`): joints 17 mm wide with depth, fields of colour 14 to 24 % calmer, no runs of rain. The white strips are now lamps: cheeks, a floor that takes the light, a round tube (`lamp`).
- **Gates** (`jet-gates.js`): painted tubes and beams in the gate's colour with a slim lamp let into the inner side. From 26 to 85 m the lamp grows over the whole face, else it would be thinner than a pixel and the next gate not be seen. Floors in a shaft are carried by riveted steel.
- **Sea** (`jet-air.js`): blue body, green only over the sand, two or three thin lines of surf that run in (`sand`: the islands alone; a wall has only a thin line at its foot), one bright road of sun, patches of wind. Not darker than now: the black aircraft must be seen on it.
- **Sky**: the same picture; its clouds get weight below, the far shore less haze, in `skyAt`.
- **Aircraft**: only their mirroring, more at the edges (`rim` in `javelin.js`).

**What it costs.** One computer with an RTX 5080, about fifteen other programs running, old picture (`84f54bf8`) and new one drawn in turn. One whole picture at 1920x1080 costs 0.94 to 1.4 ms, 9 to 21 % more than the old one, at 3840x2160 1.7 to 2.9 ms (16 to 30 % more), at phone settings 0.7 to 1.1 ms (0 to 16 % more); most of it is the light room, which the whole arcade shares. In real time nothing changes: 164 pictures a second in the middle and 161 in the slowest twentieth at 1920x1080; 83 and 41 at 390x844 at 2x with the processor four times slower (old: 83 and 33). No real phone was tried. Triangles with shadow and mirror: 323,600 on the pads, 264,000 to 291,000 in the race (old: 260,300 and 203,000 to 243,000); phone 242,400 and 157,000 to 215,000. 33 to 48 drawings. Pictures and aircraft weigh 2.15 MB on a computer and 0.95 MB on a phone (old: 0.79 and 0.75). It opens about a second later on that busy computer (4.4 s against 3.2 s; phone size 3.6 against 3.5).
- One derivative (`fwidth`, `dFdx`, plain `texture2D`) inside a branch, and the compiler works out every branch for every pixel. All of them are taken before the branches in `architecture()`. Keep it so.
- The water's mirror is drawn plain (`uPlain`), at 0.30 of the size, and not at all where no water can be seen.
- Walls far from camera and aircraft are drawn without the dot screen (`nearTo`); sky and sea come last.
- Weaker than it could be: the sea has no real waves in its shape; the clouds are painted, not lit by the hour; the far shore is one picture.

## Played as a newcomer (2026-12-29)

By somebody who had not built it: keys, the mouse alone, two thumbs at 390x844, before reading a line of the rules. What was not understood, and what it is now:

- **Which of the four is mine?** A blue `You` stands over one's own aircraft through the countdown and until 1.6 s. The mark on the small map and on the pause's plan is blue too: green, the game's own colour, is a rival's.
- **How does one steer?** The key said Stand up before anything had taken off, and nothing said how to steer. The key reads Take off until one is in the air; then `Arrows or mouse / Fly through the rings` (`Left thumb / Steer`) stands until the third gate, on the first flight only.
- **The first two rings were missed by whoever still looked for the keys.** Same places, wider: 5.6 and 5 m instead of 4.4 and 4.
- **The first two narrow places came too fast to read what to do:** while it is new the words come 0.9 s before the lamp (`EARLY`).
- **Missed and Crash lay on the aircraft, and Late brake praised a crash.** They stand beside it now, on an upright phone a moment later and below; a chain and a word of advice stay away meanwhile; there is no praise once the run is lost (`!one.lost` in `jet-core.js`). While one is carried back the camera keeps the whole aircraft in the middle (`WAITS`).
- **The end showed four small shapes far away against the light.** Now the camera goes round one's own aircraft in 2.6 s, to the side where the sun is, and comes close (`close` in `javelin.js`, `END`); the figures stand on the left, so the right half needs no shade. Under reduced motion it is there at once. A flight that ran out of time may hang between walls, so there the camera only comes nearer along the line that is free; the title is smaller, and one's own row says Out of time instead of On its way.
- Tried and taken back: a shorter wait after a mishap (1.7 and 2.1 s). Then who never stands up got round almost as fast as a beginner who does.

## Axes and signs

World: metres of the game, x and y on the ground, **y to the left of x**, z up. Heading in radians, counter-clockwise from x. **three.js: `position.set(x, z, -y)`**, the same for directions.
Along the course every flyer has `s` (metres along the line), `u` (metres to the **left** of it) and `w` (metres **up**, square to the line). On the two vertical climbs "up" is the way ahead, so `w` points back
there, towards the camera, and `u` stays left. `placeAt(road(), s, u, w)` gives `{ x, y, z, heading, pitch }`. `road()` is one frozen object: `gates`, `tights`, `shafts`, `things` (the named parts), `length`,
`finish`, and lists of `n + 1` nodes `step` metres apart (`x y z heading pitch turn tip floor`). Stick: `x` plus is **right**, `y` plus is up.

`pose(state, k)` gives an aircraft: `x y z` its middle, `heading`, `nose` (radians over level: 90 degrees when it stands, minus in the dive), `bank` (plus: left side down), `pitch` of the course.
Build its axes from it, then map each to three.js:

    ahead = (cos nose cos heading, cos nose sin heading, sin nose);  left0 = (-sin heading, cos heading, 0);  top0 = ahead x left0
    left = left0 cos bank - top0 sin bank;  top = top0 cos bank + left0 sin bank

`view`: `x y z heading nose bank` of all four; `angles`: heading, nose and bank. After an event `back` of `car: 0` call `ctx.runner.cut()` and `camera.cut()`.

## The model

- `ctx.models.detail('javelin')` needs a line in the table `PACKAGES` of `models.js`; **there is none yet, and models.js belongs to the frame**: ask for it. The package the project page shows is
  `assets/studio-motion/javelin-20261223/manifest.458587c6f0049a17.json` (about 1.6 MB packed, 233 parts). Its surface stays exactly as it is.
- In the package's axes (z up): nose to minus x, middle of the body 0.787 above the base, 2.8 units long for 543.7 mm. In the `root` of `detail` (y up): ahead is -x, top is +y, left is +z.
- Leave out everything of the bench: `stand`, all `strap*`, all `jig*`.
- Turn, for each corner (`_top_left`, `_bottom_left`, `_bottom_right`, `_top_right`): bell, shaft, propeller, washer, nut, about their own shaft; directions 1, -1, 1, -1. Take the pivots from the tour's rig
  (`project-model-tour-javelin-rig-20261223.js`), do not measure them again. No other part moves: it steers with its four motors alone, so **never move a fin**.
- Draw it 3.3 times its size: 0.641 of the game's metres for a unit, 1.8 m long, 1.08 m across the propellers. The rules take 0.5 m to each side (`BODY`).
- Propellers: `effort(flyer)` is 0 to 1. Above about 0.4 draw a still disc of blur (one thin ring each, a little lighter than the sky) and let the blades turn slowly inside it; spinning blades alone flicker.
- **The rivals are the same aircraft.** Only the wing tips and the nose carry a colour, and one, two or three narrow bands of it round the body tell them apart without colour:
  visitor BLUE no band, RED one, YELLOW two, GREEN three. The colour is a thin sleeve over the published surface, not a new finish. For more than about 40 m of distance, and on `lowTier` always, the light room model
  (`ctx.models.room('javelin')`) with four discs will do; it is one mesh for each material, so nothing on it turns.

## The place (the proposal of the first step)

An open-air course round and over the building of the arcade itself, on a bright clear day. Outside, because a climb of 38 m and a dive need sky; the building, because the hall is what one just came from.
Clean and modern: light grey and white walls with large plain fields in the hall's red-orange, blue, yellow and green, a pale paved ground with a grid of joints (one needs something on the ground to see speed and
height by), low trees or planters far off, soft clouds. No people, no names, no adverts, no smoke, no war: no camouflage, no targets, no hangar.

- **Gates**: round and square bars of light in a slim dark metal frame, 0.45 m thick (`RIM`), on slender masts or hung from the building. The next gate burns bright, the one after it at half, the others are plain
  white. Tight gates (`tight: true`) are amber, the others blue: amber means "stand up". Passed: a short ring of light runs outwards.
- **Solid gates** are openings in something. Doors and the slot: a wall 9 m to each side of the line, from the ground (or the roof) to 7 m above the line (`SCREEN`); past it one has only missed the gate. Shelves: a floor that
  fills the shaft but for the opening. They must be seen as solid from far off.
- **Tower** (`shafts`): an open stairwell of light, 7.2 m wide and 5.2 m deep, 38 m high. Leave out the side the camera looks through, or make it glass; four floors with an opening left or right.
- **Slot**: a window in a wall on the roof that slides to and fro, 3.6 m to each side in 4.8 s. Two rails and a light-coloured panel make it read. `gateAt(gate, state.time)` says where it is.
- **Post**: one tall slim mast with a ring behind it; the course goes round it by 100 degrees. The ring is seen from its edge until one has turned, so put a big arrow of light on the mast.
- **The line** hangs over the pads: a chequered beam 24 m wide. Behind it all four stand up and hover (`runOn: true`), with the pads below: a good last picture. Each has its place there (`BERTHS`), the rivals farther ahead and to the sides, so that nobody hangs before the visitor.
- Nothing may stand within 4 m of a gate's opening or 14 m beside the line (`SIDE`), except what `solid` and `shafts` know of, or one flies through it. Nowhere do two parts of the course come nearer than 7 m over each other.

| part | from, m | what it is | ground |
| --- | --- | --- | --- |
| pads | 0 | up through a ring 13 m wide, over, a short dive | 0 |
| sprint | 26 | two wide rings, slipstream | 0 |
| zigzag | 154 | two doors 10 m apart, one left, one right: upright | 0 |
| bend | 196 | 120 degrees to the right, two rings, then the tower's door | 0 |
| tower | 380 | up 38 m, four floors, openings left and right in turn | 0 |
| roof | 422 | over the roof, the sliding slot: upright, wait for it or not | 39.5 |
| drop | 488 | down 40 m, laid over; the fastest place | 0 |
| curve | 559 | 180 degrees to the left, four rings: straight, low over the water, high, low | 0 |
| post | 780 | round a mast by 100 degrees: upright | 0 |
| weave | 787 | right, left, right, then a door | 0 |
| step | 937 | up 16 m, one floor with an opening | 0 |
| home | 957 | 135 degrees to the left, two rings, the line at 1168 | 0 |

All in a box from (-119, -295) to (244, 0), 46 m high. `node -e` over `road().gates` prints every place; shapes: `ring` with `r`, `door`, `slot` and `line` with `wide` and `high` (**half** of each), `shelf` with `wide`.

## Cameras (the first step's numbers; the present ones are above)

`const camera = createCamera({ calm: ctx.reducedMotion })`; each frame `camera.update(state, dt, aspect)` gives `{ x, y, z, yaw, pitch, fov }`. **There is no roll: the horizon never tilts**, only the aircraft does.
It never looks more than 40 degrees down or 25 up, never turns faster than 115 or tips faster than 60 degrees a second, and stays 0.6 m over the ground.

- Laid over: 6.4 m behind, 1.7 m above, looks 26 m ahead along a line through the gates; at speed 0.7 m farther back and 5 degrees wider (not under reduced motion).
- Upright: 8.6 m behind, 1.6 m lower, looks along the climb: the aircraft is seen from outside, standing. The change takes about 0.6 s, a little longer than the aircraft's own 0.3 s, so that one sees it turn.
- An upright phone: farther back (8.6 and 10.2 m) and wider. It blends by the shape of the free picture.

Use the **free** picture, not the window: `const free = ctx.hud.free()`, `aspect = free.width / free.height`, `stage.centered = true`, and `stage.camera.fov = wholeFov(shot.fov, free.height, innerHeight)`.
Free while playing, measured with a pad on the left and the button on the right: 1440x621 of 1440x900, 390x476 of 390x844, 560x286 of 844x390, 320x246 of 320x568. `far` 600 at least (stage.js gives 200), `near` 0.3. Shadows: `light.follow` the visitor, radius about 12.

Checked over whole races at the first three shapes: the next gate is out of the picture in less than 1 % of the time for a good pilot (0.1 s at a time, in the tower, where the opening is already overhead) and 1 % for a beginner (0.5 s at
the edge of the drop: put an arrow down over it). The camera follows the aircraft's path but not its openings: a wall that comes between them must fade, or the camera flies through it. Shaking only on `crash`, 0.25 s, never under reduced motion.

## Controls (of the first step; stick and button are as here, display, lamps and gauge are gone)

| | computer | upright phone |
| --- | --- | --- |
| steer | arrow keys: `keyX`, `keyY` as -1, 0, 1 (the core softens them); or the mouse: `x`, `y` from -1 to 1 by its moves, full at 0.3 of the free picture's height; the last one used counts | left thumb on a round pad, 132 px, in the slot `left` (`hud.custom`, a role and a label); full at 46 px from where the thumb came down, so it need not hit the middle |
| stand up | `hud.button({ label: 'Stand up', slot: 'right', hold: true, big: true, keys: ['Space'], hint: 'Space' })`, or hold the mouse button on the picture | the same button, 140 px, under the right thumb |

`input: () => ({ x, y, up })` or `{ keyX, keyY, up }`. Hold is up, let go is over: it feels like a brake, and nobody has to remember which way it is. Offer no switch for a toggle at first; a visitor who cannot hold can double-tap to lock it (a scene matter,
the core only sees `up`). Never smooth `x` and `y` again: the core does it, and a second time makes it mushy.
It answers in one step; 63 % of the full speed to the side is there within 0.17 s with a stick, 0.21 s with keys, and the change of flying takes 0.3 s.

**The first press takes off**, and the autopilot keeps it upright up to the ring even when the button is let go: a tap is enough. It also holds it upright for 0.6 to 1 s after a mishap.

Display: `{ big: state.score, up: 'PLACE', down: '2 OF 4' }`. Lamps: `hud.lamps().set(state.share)`, a red one on `crash` and `miss`. Center slot, **on a computer only**: one `hud.gauge` "Speed", 0 to 34,
value `flyers[0].v`, `format: () => ''`, no scale, no number. On a phone it would stand over the thumbs and take a fifth of the free picture (390x380 instead of 390x476), on a phone on its side more than half its height (132 px left): leave it out there.
**The lamp**: `state.cue` is `{ want: 'up' | 'over', in, tight, pad }`. While `want` is `'up'` the button glows, and in the last 0.6 s before it (`want: 'over'`, `in < 0.6`) it fills. It is half a second careful on purpose (`CAREFUL`): who follows it gets
through clean, who knows better is quicker.
Line (shell.js has it): "Take off, tip over, race. Stand up to brake." It may become "Hold to stand up and brake. Let go to fly."

## State

`{ game, seed, tick, time, length, flyers[4], next[3], cue, share, score, done, ended, events }`, plain JSON. `flyers[0]` is the visitor. Each: `s u w v du dw tilt` (0 upright, 1 laid over) `up x y bank draft links air`, `name`, `off` (in the air), `gate` (the next one), `out`
(null, or `{ why, left, from }` while it is carried back: draw it fading to half over `left` seconds), `place gap` (metres ahead of the visitor) `finish knocks misses crashes longest`.
`next[i]`: `{ index, kind, tight, distance, time, u, w }`. `result(state)`: `{ ok, won, finished, ended, place, time, knocks, misses, crashes, chain, order, score }`; `ok` is first or second. The race ends when the visitor is through, or after 130 s.

### Events: sounds and words

All carry `car`, except `go` and `place`; 0 is the visitor. **React only to `car: 0`**; of the others at most a soft pass-by. A word at the most every 1.2 s; the words are at most two.

| event | when, and what it carries | sound (own words of the play in italics) | word |
| --- | --- | --- | --- |
| `go` | the first step | the frame's `go` | |
| `lift` | the first press | *lift*: a breath of air, 0.4 s, rising | |
| `gate` | through one: `gate clear tight share` (0 middle, 1 rim) | *ring*: soft bell, one step higher with each gate since the last mishap, up to 8 | (the hint says `Let go`) |
| `link` | a link of the chain: `how links run points`; `run` counts those not yet banked, `points` is 40 | `good`, rate 1 + 0.06 x links | `late`: `Late brake`; `early`: `Quick away`; `close`: `Close one`; `slip`: `Slipstream` |
| `bank` | the run is safe: `run points` | | the number runs to the place |
| `broken` | the chain ends: `links run`; what was not banked is lost | nothing (the mishap is heard) | |
| `knock` | touched a frame, a wall: `strength side` | *knock*: dull wood and light metal, by strength | |
| `scrape` | belly on the ground: `speed` | *scrape*: short noise | `Too low` |
| `stall` | lay down in a climb and fell out of it | *flutter* | `Stand up` |
| `miss` | past the gate, carried back (2 s): `gate` | `miss` | `Missed` |
| `crash` | into something solid too fast (2.6 s): `gate speed` | *crash*: a clatter, no bang, no fire | `Crash` |
| `back` | in front of the gate again | *lift*, quieter | |
| `touch` | air between two close ones: `car` the other, `side` | *whoosh* from that side | |
| `place` | `place up` | `tick`; up: `good` | (the figure of the place changes) |
| `finish` | over the line: `place` | the frame's `end` or `best` | `Finish` |

Voices: four propellers as one voice, pitch by `effort` and tilt (standing: deep and full; laid over: higher, thinner), wind by `v` times `tilt`; the change itself is the best sound of the game: a swell as it tips. A rival's hum by its `gap`, two at the most.
Peaks under 0.35; the propellers go in at 0.72 (`all.gain`), so that the race stands at -23 LUFS beside the other games' -20 to -27. The result shows one sentence above the four rows, and says it: `First over the line.` / `So close.` / `Brake later, let go earlier.` / `Brake when the button glows.` (fourth) / `Out of time. Let go sooner: lying flat is fast.`
A hand that plays the race through the page has to be asked at every step or every second one: `bot()` counts its delay in calls, and asked every eighth step it misses all gates (56 s, 1st, becomes `Out of time`).

### Points

4000, 2500, 1500, 800 for the place; 60 for every second under 110; and the runs of the chain. **A run** (as the racing interface writes it): every link is 40 points and one more times; it is banked as 40 x n x n when 6 s (`FUSE`) pass without a new link, at the sixth link, or at the finish; a touch, a miss or a crash loses it. The chain (six at most) also makes the aircraft up to 3.3 m/s faster: late on the button before a tight place, let go right behind it, a rim by a hand's breadth at speed,
overtaking out of a slipstream. A touch, a miss or a crash ends it.

## The first ten seconds (average visitor, seed 4)

Start 0 s, all four on their pads, the ring above them, "Stand up" glows. 0.8 pressed, lifts. 1.8 through the first ring, `Let go`. 2.5 tipped over, dives a little, picks up speed. 5.1 the first wide ring. 7.0 the second; 7.3 past two of them in
their slipstream, fourth to second. 7.6 the button glows: hold, it rears up and brakes. 8.8 through the first narrow door, `Late brake`. 10.2 the second.

## The machine for the hall

**A stand-up flight machine** in the place the JAVELIN case has now (left wall, music corner, x -8.42 to -7.5, y 11.0 to 12.5; the walkways stay as they are). One stands at it.

- Body: white, 1.50 wide, 0.92 deep, 2.90 high (the case was 2.50; the guitar machines beside it are 2.86 to 2.92). Dark foot plate 1.30 x 0.90 x 0.10 with a line of light round its edge. Upright screen, 9:16, 0.82 x 1.46 m, from 1.10 to 2.56 m above the floor, upright, showing the bot's race.
  Two side wings 0.16 wide, their front edges two bars of light like the course's gates, sky blue, amber at the height of the button.
- Shelf under it, 1.02 m high, 0.80 wide, 0.30 deep, tilted 10 degrees: a short flight stick with a round grip on the left (no trigger, no gun handle), one round amber button of 0.12 m on the right, a small red start button between them.
- Sign over the screen, 1.30 x 0.24, from 2.60 to 2.84: STRAIGHT UP.
- **Over it the real model** of the project page, standing on its tail on a thin steel rod, 0.95 m long (about 1.75 times its size), from 3.00 to 3.95 m; propellers still, or turning slowly when one stands before it. The room is 4.5 m high there.
- `javelin-air`, which hangs in the middle of the hall, may stay: it is part of the pictures. If two seem too many, take that one away, not the one over the machine.

    { "id": "javelin", "project": "javelin", "kind": "game", "form": "flight", "sign": "STRAIGHT UP", "zone": "music", "position": [-8, 11.75], "turn": 90,
      "footprint": [[-7.5, 11], [-7.5, 12.5], [-8.42, 12.5], [-8.42, 11]], "box": { "center": [-7.96, 11.75], "width": 1.5, "depth": 0.92, "turn": 90 }, "height": 2.9, "solid": true,
      "play": { "stand": [-6.85, 11.75], "look": [-8, 11.75, 1.7], "eye": 1.65 }, "walk": 13.5 }

(`form: 'flight'` is a new word for the hall's builder; the other fields have the shape of layout version 5. `walk` is the old item's.) The project's sign text and page link stay with the item.

## Findings (simulated visitors, 100 races each; `jet-search.mjs people`, 2026-12-29 with the closer rivals)

Simulated, not people. A real first visitor may be worse than "beginner"; watch one before the numbers are final.

| who | time, s | first ring, s | mishaps | place 1 / 2 / 3, % | points | within 1 s of a rival at 2/3 of the course | within 2 s for over half of the last third | within 1 s at the line |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| does nothing | never leaves the pad, over at 130 | | | | 0 | | | |
| hesitant | 86.7 +- 2.0 | 3.8 | 3.7 | 0 / 0 / 0 | 2228 | 0 % | 0 % | 0 % |
| beginner | 73.3 +- 4.6 | 2.2 | 8.4 | 0 / 2 / 43 | 3442 | 55 % | 57 % | 18 % |
| reckless | 65.2 +- 3.8 | 1.8 | 5.7 | 2 / 33 / 63 | 4778 | 64 % | 70 % | 28 % |
| average | 63.5 +- 2.0 | 1.8 | 2.1 | 2 / 44 / 54 | 4967 | 65 % | 61 % | 35 % |
| good | 57.7 +- 1.5 | 1.7 | 0.3 | 46 / 52 / 2 | 6967 | 84 % | 72 % | 33 % |
| best | 54.3 +- 0.5 | 1.4 | 0.0 | 97 / 3 / 0 | 8407 | 59 % | 45 % | 15 % |
| keys only, average / good | 64.0 / 58.2 | 1.8 / 1.7 | | 1 / 39 / 60, 37 / 59 / 4 | 4879 / 6709 | 59 / 78 % | 64 / 71 % | 32 / 33 % |

Everybody who presses the button gets home, in every race. The habits (`jet-search.mjs`, 60 races each) were measured with the rivals before: never standing up, or standing up before every gate, wins nothing; half a second too early costs seven seconds, a third of a second too late the chain.
A best run told again on another seed crashes from the first doors on: the gusts are others in every race (`GUST`), and so are the rivals' moments.

**The rivals** (`RIVALS`, `WRONG` and `days(seed)` in `jet-core.js`; `jet-search.mjs rivals` and `order`). RED "Brakes late", YELLOW "Quick on the straights", GREEN "Never in a hurry" are equally quick over many races, and one of them has a good day, another a bad one, others each time:
home after 57, 63 and 73 s on average, each of the three first in about a third of the races, and all six orders occur. Now and then each of them goes wide at a gate (3.4 to 4.7 s) or tips over too late (10, 20 or 28 m late: 1.1, 2.2, 3 s); the tower is left out of that. They still never look at the visitor (tested): nobody waits,
nobody is pulled along. The order of the four changes about 11 to 12 times in a race (7 before), among the three rivals 6 times (2 before), at least once in every race that was flown. A beginner (skill 0.05 to 0.15) passes somebody in 76 to 87 % of the races, from skill 0.25 on in all of them.

## Doubts

- **How close the end is.** The price of rivals of whom one is far ahead and one behind: in the last third somebody is within two seconds a little less often than before (beginner 57 % for 61, average 61 for 76, good 72 for 81). At the line the average visitor has somebody within a second more often (35 % for 21). Whoever flies exactly by the lamp with a good hand now wins about 44 % (10 before).
- The hesitant visitor (87 s) still flies the end alone: the last rival is home after 73 s on average.
- Too late on the button costs a good pilot only about a second and the chain; too early costs seven. That invites late braking, which is the fun of it, but the tower and the step forgive it too easily.
- The sounds were measured (level, brightness, no clipping, the two ways of flying clearly apart) but not heard by anybody.
- The aircraft is black on bright water: it reads by its shape, its shine and the light at its tail. A brighter surface was not allowed and is not needed on the pictures so far.
- Whether hold-to-stand feels right under a thumb for up to 5 s (the tower), only a hand can say.

## Invented

Everything but the aircraft's shape and finish: the course, the bay and its islands, the building, the coloured lights at the tails, every speed, thrust, time and distance, the way it brakes, rises, sinks, drifts and answers, the slipstream, the chain, the rivals and their names, the points, the scale 3.3, the gusts. That the real aircraft is designed
to take off standing and then tip over, and that it steers with its four motors, is the project's design; that it does so in the game says nothing about the real one. No number in the files is a measurement, a calculation or a target of the project.
