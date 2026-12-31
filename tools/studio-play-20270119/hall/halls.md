# Project Arcade: the hall, a modern game center one walks through

2026-12-28, layout version 6, frozen. The owner approved these pictures as the hall and then added games and names.

- **The layout that counts:** `layout.json` in this folder. `hall_layout.py` writes it; the pictures and the plan come from the same numbers.
- Pictures (Blender, not the website): `<work>/pictures/halls/v2-B-*.jpg`
- The whole scene, saved: `<work>/tmp/hall/work/hall-v6.blend` (40 MB, not in git; the sources here build it again)

New against version 5: fourteen games. FULL THROTTLE (the real car), STRAIGHT UP (Javelin) and KEEP YOUR COOL (motorbike) are new. CONE RUSH and HOT LAP are open cockpits. The welding game is called TIG MASTER. No violet in the hall. The room is 1.6 m longer.

## 2026-12-31: seventeen games, three machines in place of three glass cases

The cases of AURA, the FTC robot and the Mk.7 seat are gone; their projects have machines (`hall_seven.py`). Nothing else moved, version 6 stays. Drawn hall: `hall-v10.blend` = v9 without the three cases plus the three machines.

| machine | id | game | at | turn | w x d x h | stands on its deck |
|---|---|---|---|---|---|---|
| HEAVY DUTY | `heavy-duty` | aura | 6.85, 3.15 | -48 | 2.2 x 1.62 x 2.94 | AURA's robot at its true size, a crate and a motor on it, crates and pipes waiting |
| HOT SEAT | `hot-seat` | seat | 7.75, 12.55 | -90 | 2.2 x 1.6 x 2.94 | the Mk.7 seat and a small press brake with a sheet in it |
| LAST CONE STANDING | `last-cone-standing` | ftc | -4.45, 21.3 | 0 | 2.3 x 1.66 x 3.02 | the FTC robot on a piece of the field, poles of four heights, cones |

- One body for the three: deck, back with the screen (1.50 x .84), sides, roof, sign, a small desk before it. Signs: pointed to both sides, a sheet with one corner cut, a cone cut flat.
- A case's own stand (1.5 m) was too small: a cabinet of the hall's height there rises behind the signs of the two cockpits in the first picture, and the model has no room beside the screen. HEAVY DUTY took AURA's corner by the entrance and grew into the wall side of it; the loop keeps its narrowest half width (1.01 m).
- LAST CONE STANDING stands so far left that HOT LAP hides nearly all of it from the door, and the cue rack went 1.6 m to the left for it (now -7.2). What shows beside and over HOT LAP's sign is 0.07 to 0.23 % of the picture and comes a moment after the first one: its zone's files (57 KB) are not in that (`BEHIND` in `web/make.mjs`). Only a phone held upright, which shows the most of it, gets them (50 KB) with the first picture (`slit` in `hall-scene.js`).
- The backs of CONE RUSH and HOT LAP stand free now and carry the print of their sides.
- AURA's robot is whole for the first time (the case had one module): `robot_seven.mjs` unpacks the game's own file, which is cut from the project's published model.
- Prints: `art2.py <folder> aura,seat,ftc`. Pictures of the games on the screens: `web/screens.cjs` (`-11`).
- Made again with the three, all under `assets/play/20270204/`: light and shapes of the zones room, entrance, racing, workshop and pool (`web/README.md`), the eleven surroundings of the games (`light.md`), the pool lounge (`pool-hall.md`), the dark hall of POINT CLOUD NINE (`scan-again.cjs <hall-v10.blend>`), the blurred hall behind FRET NOT (`guitar/hall.webp`), and the homepage's, the social and the loading picture (`home/`), each the way the section below says.
- Free now: where the Mk.7 seat (-3.66, 8.42) and the FTC robot (-2.06, 8.53) stood, 1.5 m wide each, low things only.

```sh
node robot_seven.mjs <folder>/aurabot.json
HALL_ART=<folder of the prints and screens> HALL_ASSETS=<assets.blend> HALL_ROBOT=<folder>/aurabot.json "<blender>" -b --factory-startup -P hall_seven.py -- hall-v9.blend hall-v10.blend
```

## 2026-12-30: CFD and SMELLY have left

The two projects were taken off the site. Their stands, signs, lamps and places are gone; nothing else moved, version 6 stays. Drawn hall: `hall-v9.blend` = v8 through `leave.py`. Where this page still names the two, it tells how the hall was built.

Two walls were free, bare and lit (HOT SEAT and LAST CONE STANDING stand there since 2026-12-31). A stand of a machine's size fits at:

- right wall, x 8.5, from y 10.1 (BEAT THE CURE ends) to y 15.0 (GROWTH SPURT begins): 4.9 m wide
- back wall, y 22, from x -5.0 (cue rack ends) to x -1.5 (POINT CLOUD NINE begins): 3.5 m wide
- where AURA (6.35, 2.75), Mk.7 SEAT (-3.66, 8.42) and FTC (-2.06, 8.53) stand now: 1.5 m wide each

Made again without the two: light and shapes of the zones room, workshop, pool and robots (`web/README.md`), the eleven surroundings of the games (`light.md`), the pool lounge (`pool-hall.md`), the blurred hall behind FRET NOT (`assets/play/20270203/guitar/hall.webp`: camera `ride`, 2400 x 1500, 192 samples, lens blur 25 px at 1000 px wide, lift .92, cool .17, saturation 1.2), the homepage's and the social picture and the one behind the entrance on wide screens (`assets/play/20270203/home/`: `hall-shoot.cjs`, `camera=wide&level=3` at 1600x900x2, 1200x630x2 and 1440x900). The dark hall of POINT CLOUD NINE is baked from the drawn hall too: `scan-again.cjs <hall-v9.blend>`.

## 1. The idea in four lines

- Dark ceiling washed in colour, glossy floor, white machines with strong colours and lines of light. Colour belongs to the hall, neutral light to the project's models.
- Behind the entrance stands the real race car before its round screen, left of it the two cockpits, right of it jA/Cket and its motorbike. The big sign hangs above them.
- Every machine shows its game: the control stands where the hands are, the screen shows the play, the sign has its own outline and colour.
- A project without a game is a lit case.

## 2. Room and way

17 x 22.1 m, 4.5 m high. x across, y into the hall, doors at y = 0, start at (0, 0.8). Eye 1.65 m, 68 degrees across. In three.js a point is (x, z, -y).

- **One loop**, 49.3 m, a blue line in the floor and a line of light under the ceiling. No dead ends: one connected area of 117 m2 in which a circle 2.2 m wide fits.
- **The loop is at least 2.0 m wide** (narrowest half width 1.01 m, beside RESUME). CONE RUSH to the guitars' low stage 2.07 m, to FRET NOT itself 2.15 m.
- Side passages, not the way: HOT LAP to FULL THROTTLE 0.86 m, jA/Cket to FULL THROTTLE 1.57 m, KEEP YOUR COOL to FULL THROTTLE 1.90 m.
- Longest walks from the entrance: STRETCH GOAL 22.1 m (11.1 s at 2 m/s), POINT CLOUD NINE 20.7 m (10.3 s). All others 10 s or less.

| sign | id | project | x, y | turn | width x depth x height, m | walk, m |
|---|---|---|---|---|---|---|
| CONE RUSH | `cone-rush` | steering | -3.68, 7.44 | 4 | 1.7 x 2.76 x 2.16 | 7.2 |
| HOT LAP | `hot-lap` | brakeSim | -1.94, 7.56 | 4 | 1.7 x 2.76 x 2.16 | 5.4 |
| FULL THROTTLE | `full-throttle` | drive | 0.1, 10.95 | 0 | 1.9 x 3.04 x 1.62 | 14.6 |
| KEEP YOUR COOL | `keep-your-cool` | ride | 3.55, 7.2 | -6 | 1.52 x 2.82 x 2.62 | 7.9 |
| FRET NOT | `fret-not` | telecaster | -7.55, 6.55 | 78 | 1.56 x 1.32 x 2.86 | 8.6 |
| STRING THEORY | `string-theory` | education | -7.55, 9.05 | 90 | 1.56 x 1.32 x 2.92 | 11.3 |
| STRAIGHT UP | `straight-up` | javelin | -7.86, 12.55 | 90 | 1.72 x 1.48 x 4.05 | 14.9 |
| TIG MASTER | `tig-master` | weld | 7.62, 6.45 | -78 | 1.72 x 1.2 x 3.0 | 8.8 |
| BEAT THE CURE | `beat-the-cure` | carbonSeat | 7.52, 9.15 | -90 | 1.86 x 1.4 x 2.5 | 11.0 |
| POOL SNIPER | `pool-sniper` | pool | -4.0, 16.95 | 0 | 2.31 x 1.36 x 2.32 | 18.8 |
| HOLD THE LINE | `hold-the-line` | lineFollower | 3.4, 16.35 | -38 | 2.62 x 2.12 x 2.98 | 15.1 |
| GROWTH SPURT | `growth-spurt` | vineRobot | 8.02, 16.75 | -90 | 3.5 x 1.0 x 2.72 | 20.0 |
| STRETCH GOAL | `stretch-goal` | materialTest | 7.15, 21.4 | 0 | 1.9 x 1.4 x 3.95 | 22.1 |
| POINT CLOUD NINE | `point-cloud-nine` | scanner | 0, 21.2 | 0 | 3.0 x 1.65 x 3.6 | 20.7 |
| jA/Cket | `jacket` | jacket | 1.72, 6.85 | 0 | 1.16 x 1.16 x 1.72 | 5.6 |
| HEAVY DUTY | `heavy-duty` | aura | 6.85, 3.15 | -48 | 2.2 x 1.62 x 2.94 | 6.5 |
| HOT SEAT | `hot-seat` | seat | 7.75, 12.55 | -90 | 2.2 x 1.6 x 2.94 | 14.4 |
| LAST CONE STANDING | `last-cone-standing` | ftc | -4.45, 21.3 | 0 | 2.3 x 1.66 x 3.02 | 20.4 |
| RESUME | `resume` | resume | -6.45, 2.36 | 52 | 2.6 x 0.84 x 2.6 | 6.1 |

The jA/Cket stand is round: collide with `radius`, not with its square. FULL THROTTLE has two bodies, the platform and the screen wall (`full-throttle-screen`).

New in the JSON: `game` (the key in the games' own list, `shell.js`: KEEP YOUR COOL is `jacket`, FULL THROTTLE `drive`) and `prop` where a game has one (`raceCar`, `weldingCart`); for each game `hands`, `feet`, `screen` (middle and size), the eye height; `seated` and `stepUp` with `board`, the free place on the floor from which one gets in; `cameras`; for the phone its sign and its first look.

## 3. The machines

| machine | what one sees | the control |
|---|---|---|
| CONE RUSH, small AUTOCROSS below | open cockpit: the project's seat, a tube frame, the project's Mk.8 steering at true size straight ahead of the seat, rack low and across, column rising, wheel at the hands | that wheel. No other wheel |
| HOT LAP | the same cockpit in yellow; brake disc, hub and caliper at true size where a front wheel would be, on the side the visitor passes; the disc can glow | one pedal straight ahead of the seat |
| FULL THROTTLE | the real car (Mk.7 with the Mk.8 aero kit, outside only, no lettering, no driver) on a low platform, before it one round screen of 88 degrees | the car's cockpit; red start button on a post beside it |
| KEEP YOUR COOL, small jA/Cket below | plain motorbike without a brand, upright screen at the rider's eyes; beside it jA/Cket on a small turning stand, its back to the entrance | one lever at the left grip, COLD (blue) to WARM (red) |
| STRAIGHT UP | stand-up cabinet, above it the real Javelin upright in a ring of light | a stick and a lift lever |
| HOLD THE LINE | waist-high table 2.5 x 1.5 m, black line between red and white walls, five cars | three faders P, I, D and a red button |
| GROWTH SPURT | vessel at the player's end, the clear vine in a glass duct past a fan, a press and a gap | one big button |
| STRETCH GOAL | the tensile tester, a scale of light 3.3 m high with a yellow lamp on top | a crank |
| POINT CLOUD NINE | open booth, scanner on a pedestal, a beam, a large screen | the beam's direction |
| POOL SNIPER | table under its own lamp, lit fields 8-BALL and 9-BALL | the launcher on the table |
| BEAT THE CURE | tray, black cloth half laid in the open seat mould, resin and brush, countdown | brush and cloth |
| TIG MASTER | welding booth with the arc and its picture | torch, rod, current |
| FRET NOT, STRING THEORY | guitar on its stand, falling notes, amplifier | the guitar itself |

The five racing screens (CONE RUSH, HOT LAP, FULL THROTTLE, STRAIGHT UP, KEEP YOUR COOL) show bright stand-ins with low sun and green. **They are to be exchanged for pictures of the real games.** So are the figures on them.

### Can one reach it and see it?

`sight.py` sends rays from the player's eye and from a visitor 2 m behind to 48 or more points of each screen.

| machine | eye, m | reach, m | screen hidden from the player | from 2 m behind |
|---|---|---|---|---|
| CONE RUSH | 1.00 seated | 0.62 | 0 % | 0 % |
| HOT LAP | 1.00 seated | 0.70 | 0 % | 0 % |
| FULL THROTTLE | 0.98 seated | 0.55 | 3.5 %, lowest strip, the car's own front hoop | 17 %, the car itself; beside the cockpit one sees more (`v2-B-send.jpg`) |
| KEEP YOUR COOL | 1.60 on the bike | 0.66 | 0 % | 2 % |
| STRAIGHT UP | 1.65 | 0.72 | 0 % | 0 % |
| FRET NOT, STRING THEORY | 1.99, on the stage | 0.76 | 0 %, but 30 degrees to the left and 25 down | 0 % |
| TIG MASTER | 1.65 | 0.88 | 0 % | 0 % |
| HOLD THE LINE | 1.65 | 0.80 | 0 % | 0 % |
| GROWTH SPURT | 1.65 | 0.80 | 0 %, 27 degrees to the side | 0 % |
| POINT CLOUD NINE | 1.65 | 0.81 | 1.4 % | 6 %, the scanner at the lower left |
| BEAT THE CURE, POOL SNIPER, STRETCH GOAL | 1.65 | 0.90, 0.81, 0.75 | no game screen | |

Corrected on the way: both cockpits built anew; GROWTH SPURT's screen moved over the player; TIG MASTER's screen 9 cm up; BEAT THE CURE's mould and cloth 8 cm nearer; POOL SNIPER's and STRETCH GOAL's standing points closer; the guitar players step onto the low stage; the start point 0.3 m further back so that CONE RUSH's sign is whole.

## 4. Building it for the web

### Where things are in the scene

Collections of `hall-v6.blend`:

| collection | holds | triangles without the project's models |
|---|---|---|
| `room` | `room-floor`, `room-walls`, `room-ceiling` (beams, lines of light, 20 lamps) | 1,978 / 9,456 / 16,176 |
| `sign` | `sign-wide` (one line). The phone's two lines are `sign-phone`, built only by the phone view, not in the saved scene | 37,596 |
| `zone-entrance` | `aura`, `resume` | 8,712 / 13,208 |
| `zone-racing` | `cone-rush`, `hot-lap` (until v9 also two cases, back to back with the cockpits) | 56,950 / 38,042 / 13,196 / 7,284 |
| `zone-showpiece` | `full-throttle` (car, platform **and** screen wall), `javelin-air` | 41,596 / 1,040 |
| `zone-center` | `keep-your-cool`, `jacket` | 60,050 / 18,744 |
| `zone-music` | `fret-not`, `string-theory`, `straight-up`, `stage` (the low step under the two guitars) | 23,996 / 32,008 / 39,170 / 692 |
| `zone-workshop` | `tig-master`, `beat-the-cure`, `cfd` | 57,108 / 29,686 / 7,560 |
| `zone-pool` | `pool-sniper`, `bench-left`, `cue-rack` | 100,548 / 11,036 / 2,044 / 18,960 |
| `zone-robots` | `hold-the-line`, `growth-spurt`, `stretch-goal`, `point-cloud-nine` | 80,274 / 46,570 / 26,026 / 32,662 |

In an item's collection the objects `ex_*` are the project's models (use the site's own files in their place), the lamps are its lamps, all other meshes are the machine. One object per item and material group, so a zone exports as one file.

**Pieces that repeat.** Wall panel 2.5 m with light bar and coloured band; ceiling field with beam; floor as one plane with the drawn lines in its picture; racing cockpit (two); guitar cabinet (two); display case (five); sign = extruded outline plus stroke letters; button, fader, line of light. Repeated pieces are instances.

**Far things are cheap.** The zone one stands in and its neighbours are full. Beyond that each machine is a simple body with its picture, and its project model is a reduced copy.

### Light maps

`lightmap.py` is the tried way: second UV set `light` by Smart UV Project (66 degrees, island margin 0.004, no area weight), then Bake > Diffuse with Direct and Indirect on, Color off. The models `ex_*` stay out; they are lit live.

`"<blender>" -b hall-v6.blend -t 8 -P lightmap.py -- <out folder> room-floor,stretch-goal 1024 64`

Measured on this computer's RTX 5080 at 1024 x 1024, 64 samples: floor 9 s, STRETCH GOAL 6 s; the maps were filled to 48 and 40 %. Values go up to 17 and 31, so store them as RGBM or cap them. Thin tubes and round edges waste map area: first merge flat faces or bake the small parts at vertices. **Only these two were tried**; the maps were not looked at in three.js.

Baked: all washes, spots and shadows, one state. Lines of light, signs and screens are plain bright surfaces with a soft picture round them; no bloom pass on phones. Moving lamps: at most three (one neutral lamp that follows the visitor, the welding arc, the hot disc). Models use small reflection probes, one for the hall and one inside a machine. The floor's reflection: signs, screens and lit fronts drawn mirrored into a small blurred picture; off on weak devices.

### Cameras of the pictures

Metres, x across, y into the hall, z up; degrees across / down. three.js `PerspectiveCamera` takes the one **down**. The same numbers are in `layout.json` under `cameras`. No lens shift, no roll. `v2-B-plan.jpg` is orthographic from above, 23.3 m from top to bottom, middle (0, 11.05).

| picture | position | target | angle |
|---|---|---|---|
| `v2-B-wide.jpg` | 0, 0.8, 1.65 | -0.16, 9, 2.0 | 68.0 / 45.72 |
| `v2-B-phone.jpg` | 0.2, 1.1, 1.65 | 0.8, 9, 1.9 | 39.7 / 76.0 |
| `v2-B-racing.jpg` | 0.5, 3.65, 1.65 | -1.62, 9.2, 1.35 | 68.0 / 45.72 |
| `v2-B-cone.jpg` | -5.75, 5.05, 1.65 | -3.6, 6.6, 1.03 | 68.0 / 45.72 |
| `v2-B-hot.jpg` | 0.42, 4.85, 1.65 | -1.82, 6.75, 0.92 | 68.0 / 45.72 |
| `v2-B-send.jpg` | -3.05, 9.32, 1.65 | 0.46, 11.35, 1.32 | 68.0 / 45.72 |
| `v2-B-ride.jpg` | 0.55, 3.25, 1.65 | 2.75, 7.3, 1.2 | 68.0 / 45.72 |
| `v2-B-jet.jpg` | -3.15, 10.15, 1.65 | -7.7, 12.5, 2.08 | 68.0 / 45.72 |
| `v2-B-music.jpg` | -4.75, 4.5, 1.65 | -7.75, 9.6, 1.5 | 68.0 / 45.72 |
| `v2-B-back.jpg` | -2.3, 17.0, 1.65 | -0.6, 8.5, 1.8 | 68.0 / 45.72 |
| `v2-B-robots.jpg` | -0.4, 14.1, 1.65 | 4.6, 17.2, 1.22 | 68.0 / 45.72 |
| `v2-B-pool.jpg` | -1.35, 13.8, 1.65 | -5.6, 18.0, 1.15 | 68.0 / 45.72 |
| `v2-B-lay.jpg` | 5.95, 8.35, 1.65 | 7.5, 9.2, 0.9 | 68.0 / 45.72 |
| `v2-B-vine.jpg` | 6.1, 15.2, 1.65 | 7.9, 16.9, 1.15 | 68.0 / 45.72 |
| `v2-B-hold.jpg` | 1.9, 14.25, 1.65 | 3.45, 16.45, 1.2 | 68.0 / 45.72 |
| `v2-B-stretch.jpg` | 5.2, 18.2, 1.65 | 6.9, 21.3, 1.95 | 68.0 / 45.72 |
| `v2-B-cloud.jpg` | 0.95, 17.3, 1.65 | -0.1, 21.2, 1.8 | 68.0 / 45.72 |

Size 2400 x 1500, phone 1170 x 2532. View transform of the pictures: AgX "Medium High Contrast", exposure 0.08, saturation 1.16 afterwards, a little bloom and haze. In three.js `AgXToneMapping` comes closest; expect to tune by eye.

### Colours

Paint is the machine, light is a tube or a lit sign. Linear values are what the scene uses; hex is the same colour in sRGB **before** the view transform, which makes it paler.

| | paint, linear | paint, hex | light, linear | light, hex |
|---|---|---|---|---|
| cyan | 0, .40, .74 | #00aadf | 0, .52, 1 | #00bfff |
| blue | 0, .16, .72 | #006fdd | 0, .28, 1 | #0090ff |
| red | .76, .014, .004 | #e21f0d | 1, .012, .02 | #ff1d27 |
| orange | 1, .13, .001 | #ff6503 | 1, .15, 0 | #ff6c00 |
| yellow | 1, .53, .002 | #ffc007 | 1, .50, 0 | #ffbc00 |
| green | .12, .60, .008 | #61cb16 | .02, .80, .12 | #27e761 |
| white machine | .80, .81, .83 | #e7e8eb | 1, .97, .94 (neutral lamp) | #fffcf8 |
| dark parts | .035, .038, .046 | #35373d | | |

Main, second and third colour of each machine: CONE RUSH orange, cyan, yellow; HOT LAP red, yellow, orange; FULL THROTTLE blue, orange, cyan; KEEP YOUR COOL and jA/Cket cyan, red, yellow; STRAIGHT UP orange, cyan, yellow; FRET NOT red, cyan, yellow; STRING THEORY cyan, yellow, red; TIG MASTER blue, cyan, yellow; BEAT THE CURE yellow, red, orange; POOL SNIPER green, yellow, red; HOLD THE LINE yellow, red, cyan; GROWTH SPURT green, yellow, orange; STRETCH GOAL red, yellow, cyan; POINT CLOUD NINE green, cyan, yellow; MK.7 SEAT orange, cyan, yellow; FTC red, yellow, cyan; AURA cyan, yellow, red; CFD blue, cyan, yellow; SMELLY green, yellow, red; RESUME cyan, yellow, red.

Bands under the ceiling by zone: entrance, center and music cyan; racing orange; showpiece and robots blue; workshop yellow; pool green.

No violet: a deeper blue than (0, .28, 1) turns violet in the picture, and so do blue lamps on a red with blue in it. Red paint keeps its blue part at .004. `hues.py` counts violet pixels; every picture is at or below 0.3 %, what is left are small reflections (and the violet ball of the pool set, which is real).

### Size

Today's room allows its exhibits 371,592 triangles and 6,236,882 bytes. The published models use 349,063 and 4,943,413 (recorded with release `58c8eb79`, not counted again). jA/Cket, car and motorbike come on top, so that limit has to be set anew for the hall.

Triangles in the pictures are measured. Web figures are targets; nothing has been built.

| | pictures, measured | web, target |
|---|---|---|
| room, machines, cases, signs | 832,368 | 15,000 room + 135,000 machines, 75,000 in view |
| the race car | 151,826 | 51,565 (the race games' own `car-far.glb.gz`), 25,000 on a phone |
| motorbike, ours | 80,666 | 12,000 |
| jA/Cket | 205,027 | 22,500 |
| the other models, some placed several times | 533,274 | near ones full, far ones at a tenth |
| **in view** | | **about 290,000 of 350,000 at the entrance; phone 200,000 only with the smaller car** |

| on the wire | estimate |
|---|---|
| hall and machines | 1.4 MB |
| light maps | 3.0 MB, phone 0.9 MB |
| probes, prints | 0.6 MB |
| ten screen pictures, 1024 wide, WebP quality 78 | 0.42 MB (measured: 423,550 bytes) |
| the 16 models of today's room | 4.9 MB (measured: 4,943,413 bytes) |
| race car, light level | 0.52 MB (measured: 517,188 bytes; shared with the race games, loaded once) |
| jA/Cket 0.3, motorbike 0.1 | 0.4 MB |
| **everything, if somebody walks everywhere** | **about 11.2 MB, limit 9 MB** |

So it does not fit as it is. What brings it under 9 MB: 1K light maps until one stands still (minus about 1.5 MB), and reduced copies for the models that are only seen from far (minus about 1 MB). The first picture also grew: car, jA/Cket, bike and two cockpits stand right behind the door. Without a small stand-in of the car it would pass 3.0 MB; with one (about 8,000 triangles, 80 KB, exchanged after the first picture) I expect 2.7 to 3 MB. On a phone (2.0 MB) also the second cockpit and the bike must come later.

**jA/Cket needs a lighter model.** Only the outside is needed: jacket, light strips, straps, pack, hoses, clamps. Thinned to 22,552 triangles with `jacket_asset.py`, ratio 0.11, it still looked right from four sides at the size of the stand (tried in Blender only). For the site it should go through `tools/home-models-20261224/exhibit.cjs` like the others. The film is see-through; on phones it can be plain milky white. The motorbike has to be thinned the same way; that was not tried.

**Phone.** Same hall. First look from (0.2, 1.1) towards (0.8, 9) at 1.9 m, 76 degrees down: FULL THROTTLE, jA/Cket, HOLD THE LINE. Its own two-line sign hangs at (0.45, 6.6, 3.50), 3.0 x 1.2 m, turned -4 degrees. Both are in the JSON.

## 5. Risks and weak points

- **The floor.** Much of the look is its reflection. Try first on a real phone: floor, sign, the cockpits, the car.
- **The entrance is dense and heavy.** It holds four of the largest models. That is the picture the owner wants, and the hardest one to load.
- **FULL THROTTLE stands across the middle axis.** One walks round it left or right. Its back is a large plain wall seen from the pool and the robots.
- **Glass:** five cases and the duct. Transparent surfaces cost phones most; the cases can lose their front pane there.
- **The steering's rack** is partly hidden behind the frame from the left; the wheel, column and joint read at once.
- **The snow wall** on KEEP YOUR COOL's screen reads as a white cloud from far away. The real game picture has to show it more strongly.
- **The vine is pale** because the project's body is clear.
- **BEAT THE CURE** shows an unusual shape. Cloth, brush and countdown explain it; the shell alone does not.
- **FRET NOT and STRING THEORY:** the screen stands beside the guitar, not in front of the player.
- **From the entrance** one reads PROJECT ARCADE, CONE RUSH, HOT LAP, FULL THROTTLE, KEEP YOUR COOL, jA/Cket, STRAIGHT UP, HOLD THE LINE, and parts of STRETCH GOAL and CFD. The guitars and the workshop come after a few steps, pool and scanner behind FULL THROTTLE.

## 6. What is ours, not the project's (not for the screen)

- All cabinets, tables, amplifiers, bench, counter, the pool table, scores, times, speeds and the countdown.
- The cockpit frame, the seat's rails and struts, the pedal, the upright that carries the disc, the foot rest. The project's parts in it are the seat, the steering, and disc, hub and caliper.
- FULL THROTTLE's platform and screen. The car is the one of the race games.
- The motorbike, its lever and the form under the jacket; jA/Cket is shown 1.2 times its size. No figure about cooling or heating is stated.
- STRAIGHT UP's ring, course and controls. The Javelin has not flown such a course.
- The fan, press, gap and glowing thing in the duct; walls, rivals and the track on the table; the crank and the scale of the tester.
- Several models are shown larger than life, the Javelin under the ceiling about four times.
- The points on POINT CLOUD NINE's screen are calculated from this hall. The project's scanner did not measure them.
- TIG MASTER makes no claim about material or machine.
