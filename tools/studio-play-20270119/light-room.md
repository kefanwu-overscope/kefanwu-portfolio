# light-room.js: the light of a place, worked out once and kept

`play/20270119/light-room.js`, one file for every play (2026-12-29). First used by STRAIGHT UP (`javelin.js`, `jet-*.js`) and HOLD THE LINE (`line-*.js`). Nothing is fetched: all of it is drawn on the graphics card when the play opens. The file is the same in both branches; keep it so.

## What it gives

| | what for | cost |
| --- | --- | --- |
| `film(renderer, exposure)` | one film curve: white reaches white, the dark keeps its drawing, bright colours grow pale instead of turning. A play of the frame does not call it: it returns `film: look` and the frame does the rest (`light.md`). For anything drawn outside the frame | nothing |
| `filmed([r, g, b], exposure)` | the same curve in numbers, to check a colour | |
| `createLightRoom({ ... })` | a sun picture of everything that stands still, and a coarse grid of the light that comes from every side, with the colour that lit things throw on. Gives soft shadows without redrawing them, dark corners, a red wall that warms the white one | 0.1 to 0.3 s once; 12 MB (phone) to 43 MB (computer) for the sun picture and three small 3D pictures; seven texture reads a pixel (thirteen with `soft`) |
| `room.patch(shader, { mirrored })`, `room.wear(material, { mirrored })` | puts that light into a `MeshStandardMaterial`. `mirrored`: what it mirrors grows dark where the place is closed in that direction (true); `'near'` asks the light already read for the same spot, for a large open floor (it makes an underside too light); `false` does without, for large dull things | true: 6 reads of the grid in a pixel, 'near' and false: 3 |
| `LIGHT` | the same as GLSL for own shaders: `lrSun(p, n)`, `lrLight(p, n, in_)`, `lrSky(n)`. An own shader takes `room.uniforms`; whoever uses `lrWay` declares `uniform vec3 lrWay;` | |
| `surface(renderer, own)` | one repeating picture (512 px): grain, blotches, runs, scratches in its four channels, and their slope; layer it at two or three sizes for stone, paint, rubber, cloth | 1.3 MB |
| `apart(renderer, job)`, `quiet(options)` | draw something beforehand and put the renderer back as it was | |

## `createLightRoom`

`box` [min, max] of the lit part, `sun: { way, color }` (the directional light's colour times its intensity, linear), `environment` and `strength` (the scene's own), `things: [{ mesh, albedo, glow, sheet, material, solid, thin }]` = what stands still.
`cell`, `tall`: width and height of the grid's cells in metres. `rays`: how many sides are looked at. `layers`: how many things may lie behind one another. `sharp`: pixels of the sun picture. `wide`: pixels of the looks from the side.
`tint`: a line of GLSL that says what a kind of thing throws back. `ambient`, `calm`: how strong and how smooth. `pool`: a line of GLSL, how strong the lamp is at `p` (pools of light on a table). `soft`: ten looks at the sun picture instead of four, this many pixels wide. `again`: an earlier room whose holders are used again when the place is laid anew (another course), so no material is built twice.

| | cell / tall | sharp | rays | layers | wide |
| --- | --- | --- | --- | --- | --- |
| STRAIGHT UP, computer | 2.5 / 2 m | 4096 | 96 | 8 | 512 |
| STRAIGHT UP, phone | 4 / 3 m | 2048 | 48 | 6 | 256 |
| HOLD THE LINE, computer | 0.07 / 0.055 m | 4096 | 96 | 6 | 1024 |
| HOLD THE LINE, phone | 0.14 / 0.09 m | 2048 | 32 | 4 | 512 |

## Rules learnt with the two games

- Only what stands still goes into the room. What moves takes the grid's light (it grows dark under a roof by itself) and throws its own small live shadow; then the live shadow picture may be small and hold nothing else.
- Set the scene's hemisphere light to 0 and the environment's strength to about half: the grid carries that part now. Otherwise everything is lit twice and flat.
- Leave transparent glass out of `wear`. A smooth surface keeps what it mirrors (the shade in corners would make it look dirty).
- A varnished floor between known walls needs no second picture: `line-track.js` works out where the mirrored ray meets the wall beside it and the lamps above it. Lamps as short pieces, or bent by the coarse blotches, look like marble; long unbroken lines over the flat sheet look like varnish.
- Wear in paint: fine specks and joints, at the size of a hand. Big soft blotches look like stains.
- White paint at 0.80 to 0.84, never above; the film curve makes it white.
- Violet comes from a warm lamp on blue cloth: take the red out of the cloth's reflection.
- The text of the curve stays in three.js until the page is loaded anew. It stands in the slot of `NeutralToneMapping`, which nothing else here uses; the hall's own curve (`CustomToneMapping`) and the frame's (ACES) stay as they are.

## Measured (one computer, about fifteen other jobs running; compare only old with new of the same round)

| middle of the picture times, before to after | round 1 | round 2 | round 3 |
| --- | --- | --- | --- |
| STRAIGHT UP 1920x1080 | 2.4 to 2.3 ms | 2.5 to 3.4 | 4.5 to 4.8 |
| STRAIGHT UP 390x844, processor four times slower | 8.7 to 8.4 | 19.5 to 20.5 | 16.8 to 12.8 |
| HOLD THE LINE 1920x1080 | 1.5 to 2.0 | 2.1 to 2.2 | 1.2 to 1.4 |
| HOLD THE LINE 390x844, processor four times slower | 9.6 to 7.5 | 11.1 to 14.1 | 11.0 to 9.5 |

3840x2160, round 1 only: 3.1 to 3.8 ms and 1.9 to 2.5 ms. Rounds 2 and 3 are the final versions. The same version swung by a factor of two within a round.
The slowdown touches the processor only. No phone's graphics chip has been measured: before the games go live, try both on a real phone, and measure again on a quiet computer.
