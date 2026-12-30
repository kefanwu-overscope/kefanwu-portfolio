# Light, surfaces and the hall behind: the shared means of the games

For whoever makes a game of Project Arcade look like its target picture. Small files, each for one thing; take what the game needs and nothing more. A game that asks for none of them looks as before.
A bench with all of them: `light-lab.html?place=weld&surface=steel-brushed,rubber-mat,bench-wood&lens=1` (its tests: `tools/play-tests/light.test.mjs`, `light-browser.cjs`).

## What for what

| you want | take | file |
| --- | --- | --- |
| white that is white, dark that keeps its drawing, a warmer or calmer picture, no bands in a sky | `film: { white, warm, contrast, colour }` in what `create()` returns | `light-film.js` |
| the light of a place that stands still: soft shadows, light thrown back by a wall, dark under a roof | `createLightRoom({ ... })` | `light-room.js` (`light-room.md`) |
| one lamp with a live shadow | `ctx.stage.light({ key, fill, ... })` as always; the shadow's picture is now drawn only when something moved | `stage.js`, `light-shadow.js` |
| a dark line where things stand still | `floorTouch({ ... }).wear(material)` | `light-touch.js` |
| a soft shade under a few things that move | `createShades({ ... })` | `light-touch.js` |
| asphalt, grass, concrete, plaster, steel, wood, rubber, cloth, snow, lava, rock | `loadSurfaces(ctx, [...])`, then `.dress(material)` | `light-surface.js` |
| grain, scratches and blotches drawn here, nothing fetched | `surface(renderer, own)` | `light-room.js` |
| a sky | nothing shared yet: no picture came, each game keeps its own | |
| trees, bushes, a hedge | `loadPlants(ctx)`, a sheet of cut-out pictures and the shader lines that read one | `light-plants.js` |
| the arcade hall behind, out of focus | `loadHall(ctx, 'weld')`, then `.backdrop({ ... }).mesh` | `light-hall.js` |
| the hall mirrored in metal, glass, varnish | `.mirror({ ... })` as `scene.environment`; `.glsl` for a floor's own shader | `light-hall.js` |
| a glow round something that truly shines | `createLens({ film, glow })` | `light-lens.js` |

## The recipe

1. Beside the screen: the game's target and `LOOK-TARGETS.md`. Look at where the light comes from, how much darker the shade is, which few colours are strong.
2. Return `film: { white: w }`. `w` is the light of the brightest white thing in full light (albedo times light); try 1.2 to 3 until white paint reads about 243 of 255.
3. Set the lamp and the sky's light until light to shade is as in the target (2 to 5 to 1 indoors, up to 30 to 1 in the sun). Only then `warm`, `contrast`, `colour`, in small steps (0.03, 0.1, 0.9).
4. `scene.environment = hall.mirror({ turn, calm: 0.4 })` for a game in the hall. Metal lives from it; with `lamps: [...]` polished parts get long straight edges of light.
5. The hall behind: `hall.backdrop({ origin, turn, unit, exposure: LOOK })`; take the game's own old backdrop out.
6. What stands still: `floorTouch` on the table and on the feet of the things. What moves: one shade each. Then nothing floats.
7. One to three surfaces, in true metres (`unit`), on the largest areas near the camera. Never on the project's own models. White areas stay drawn in code (a picture makes them grey).
8. Glow last, and only if something shines (arc, lava, sun, lamp).
9. Compare with the target at the same moment, largest difference first. Then the numbers: middle, 5th and 95th percentile, share above 250 and below 16.
10. Measure the frame time at the same place before and after, on a computer and with phone settings; look at 390 x 844.

## The film

`film: { white: 1.6, warm: 0.04, contrast: 0.1, colour: 0.95 }`, or a number (an exposure alone). A mode may have its own. It may also be one object whose numbers the game changes while it runs (dimmer while an arc burns): no shader is built for that.
Read what a colour becomes with `shown(filmed([r, g, b], look))` (linear in, 0 to 255 out).

- `white` 0.35 to 14 (exposure 0.125 to 8, steps of 0.8 %), `warm` -0.16 to 0.15, `contrast` -0.15 to 0.60, `colour` 0 to 1.55. `noViolet: true` as in the hall.
- Costs nothing that can be measured: a few lines in place of the curve that was there.
- What is a finished picture already (a photograph, a sign on the hall's wall) goes through the film too and grows paler. Either `toneMapped: false`, or, if the scene goes through a lens, `UNFILM` (GLSL): `unfilm(colour) / exposure`.

## Shadows

`frame.js` draws the lamp's shadow picture only when something that throws a shadow, or a lamp, has moved. A game need not do anything. To gain by it:

- `castShadow = false` on everything that need not throw one, and on what moves all the time but whose shadow nobody sees. One brush that sways keeps the whole picture alive. What keeps it alive today: the brush in BEAT THE CURE, the film's rewritten mesh in STRETCH GOAL, the plant's rewritten instances in GROWTH SPURT, the torch in TIG MASTER, the cars and the aircraft in the races and STRAIGHT UP.
- Rewriting `position` or the instances of a thing that throws one counts as moving, also when the numbers are the same: write only when something changed.
- A lamp that follows the camera: `light.follow(point, radius)` already moves in whole steps of the shadow picture.
- `mesh.userData.still = true` for a thing with a depth material of its own that does not change by itself.
- `ctx.stage.shadows.moved()` after changing something the check cannot see (a texture that cuts the shadow out, a uniform in a changed depth shader of a thing said to be still).
- `window.__exp.play.shadows` tells how often it was drawn and how often kept; `redraw({ shadows: true })` draws the same moment with the shadows made anew, to compare.

## Where things stand

```js
const touch = floorTouch({ renderer, own: ctx.own, box: [x0, z0, x1, z1], y: 0, reach: 0.05, things: [foot, box, rail] });
for (const material of [table.material, foot.material]) touch.wear(material);
const shades = createShades({ own: ctx.own, count: 4 }); scene.add(shades.mesh);
shades.set(0, { x, y: 0.0005, z, heading, wide: 0.12, deep: 0.05, soft: 0.02, dark: 0.6, lift: height });
```

`reach`: about a third of the height of the things, never the size of the table. The picture is drawn once (0.05 to 0.2 s, 1.3 MB at 1024 x 614); call it before the first frame, after the things stand. An own shader takes `touch.uniforms`, `touch.glsl` and multiplies its light by `touch(p, n)`.

## Surfaces

`const [road] = await loadSurfaces(ctx, ['asphalt-fresh']); road.dress(material, { unit: 1, size: 1, tint: 0xd8d8d8, share: 1, bump: 1, shine: 0, broad: 0.12 });` before the material is drawn for the first time.

- `plane`: `'top'` for ground, `'auto'` for boxes and walls (up stays up), `'uv'` for the thing's own. `space: 'own'` for whatever moves. `unit`: units of the game in a metre.
- `share: 0`: only its light and dark, on the colour the material has. `keepRough`: only its grain is added to the shine. `turn` in degrees: rubber and brushed steel have a direction.
- No repeat shows: the picture is mixed with itself in slow patches (`vary`; not for planks, studs and threads), and `broad` brings slow light and dark. On phones the picture is half as wide and read once.
- `concrete-painted-panels` and `concrete-poured-panels` have joints; every other one has none. `grass-*`, `rock-basalt`, `snow-field` and `gravel` are strong up close: `bump: 0.5` for a table-top model of a landscape.
- Each is 21 to 315 KB to fetch and 11 MB on the card (phones: 3 to 71 KB, 3 MB). At most three in a game, two on phones. The time on the graphics card is lost in the noise of the measurement (three of them at 3840 x 2160).
- They are pictures made by an AI picture service (Higgsfield, model Nano Banana 3, 29 December 2026) from words alone; nobody's photograph, no real place. Say so in the game's notes: "Ground and wall surfaces are AI generated pictures (Nano Banana 3 through Higgsfield, December 2026)". The originals, the prompts and what made them seamless are not in this repository (`<work>/tmp/light/higgs`: `prompts/`, `bench/make/tile.py`, `pack.py`). There are ready normal and roughness pictures there too (`ready/surfaces/<name>-nr.webp`); the loader does without them, it works both out from the picture when the game opens (nothing to fetch), and the heights in `SURFACES` are fitted to that.
- `vinyl-track` is nearly plain. The marks of little tyres are a picture of their own, `track-scuffs.webp` (white marks on black), laid along the road by `line-track.js`: a pattern to copy for marks that follow a course.
- Files under `assets/play/20270129/` are served as never changing. As long as that folder is not live they may be replaced; afterwards a new picture gets a new folder.

## Plants

`const plants = await loadPlants(ctx);` gives the sheet (532 KB, phones 142 KB, and 20 KB for the way the leaves look; 16 MB on the card, phones 4), `plants.uniforms` for the game's own shader, and `SHEET` with the true size of each: oak, lime, maple, two groves, hazel, hawthorn, a hedge. `LOOK` holds the lines that read one (`plant()`); the game lights it with its own sun. Bench: `light-lab.html?plants=1`.
They are AI made pictures as the surfaces are. Ready changes that use them, tried on this branch, with what they cost and what is worse: `<work>/tmp/light/higgs/SURFACES.md` and `ready/code` (HOT LAP: `race-trees-cards.js`, a stand-in for `createTrees()`; STRAIGHT UP; TIG MASTER's steel). The made asphalt is worse than the races' own road: it stays out.

## The hall

One set of pictures, made from the hall's own scene (`light-hall.py`, places in `light-hall.json`): `line`, `weld`, `carbon`, `stretch`, `stretch-far`, `scan`, `vine-start`, `vine-1` to `vine-4`. The machine of the place itself is left out, so nothing stands twice.

```js
const hall = await loadHall(ctx, 'weld');
scene.environment = hall.mirror({ turn: -78 }); scene.environmentIntensity = 0.8;
scene.add(hall.backdrop({ origin: [7.62, 6.45, 0.9], turn: -78, unit: 27, exposure: LOOK, blur: 1 }).mesh);
```

`origin`: the point of the hall where the game's 0, 0, 0 is (x right, y into the hall, z up, metres). `turn`: degrees to the left the game is turned; at 0 its x is the hall's x and it looks along the hall's y. The picture lies on a box of the hall's true size, so walls and floor go by rightly when the camera moves.
A little of the lens' blur is in the picture already (0.6 to 1.1 degrees, lamps stay discs). `blur`: more, in degrees across the disc, or a list, one for each place (`[1.1, 0]`: soft from close by, sharp from where one stands); it is worked out once, when the backdrop is made. `backdrop.blur = 1.4` works it out anew (about a millisecond a picture): for a change of scene, not in every frame.
- `half: true` in `loadHall(ctx, 'line', { half: true })`: the picture half as wide. With a blur of 1 degree nobody sees the difference: take it.
- `last: true`: drawn after everything solid, so that nothing is painted twice. For a game whose things hide much of the hall; not when something see-through stands before it.
- `backdrop.stand({ origin, turn, unit })`: the same hall from another place (another course on the table).
- `light`, `calm`, `low`: darker altogether, less colour, darker towards the floor. The game's own things must be the brightest.
- `film: false` for a game that keeps the old curve.
- Costs: 93 to 168 KB (half 41 to 79 KB) and the mirror 18 to 35 KB; 30 MB on the card, half 7.5 MB, with a blur about as much again.

| game | places | origin, turn (from the hall's plan) |
| --- | --- | --- |
| HOLD THE LINE | `line` | [3.4, 16.35, 0.86], -38, one metre is 7.4 units of the road |
| TIG MASTER | `weld` | machine at [7.62, 6.45], -78 |
| BEAT THE CURE | `carbon` | machine at [7.52, 9.15], -90 |
| STRETCH GOAL | `stretch`, further off `stretch-far` | [7.15, 21.4, 0], 0 |
| POINT CLOUD NINE | `scan` | [0, 21.2, 0], 0 |
| GROWTH SPURT | `vine-start`, `vine-1` ... `vine-4` with `between(a, b, t)` | [8.02, 17.85, 0.84], 180, 2.7 units a metre |

## The glow

`const lens = ctx.own(createLens({ film: LOOK, glow: 0.4, from: 1.25 })); await lens.compile(renderer, scene, camera, ctx.signal);` and in what `create()` returns: `film: LOOK, compile: false, render: ({ renderer, scene, camera }) => lens.render({ renderer, scene, camera })`.
Only light above `from` glows: a lamp's material needs a colour well above 1 (`new Color(14, 18, 24)`, `toneMapped` as usual). White paper must not glow. `glow`, `from`, `corner`, `wide` may change while it runs. Costs 10 drawings and about 0.4 ms at 1920 x 1080, 0.8 ms at 3840 x 2160; memory 4 samples of colour and depth for every pixel (about 80 MB at 1920 x 1080, 32 MB at 780 x 1688). KEEP YOUR COOL has its own (`jacket-lens.js`), with ice and rush in it.

## What it costs

HOLD THE LINE, which uses the light room, the film, the hall, the mirror and its own road, before (84f54bf8) and now. Both stood open as pages of one browser and drew in turn, 45 rounds, at 4.8, 9 and 17 s of the race; a round is the best of six bursts of eight pictures. The percentage is the middle of the 45 ratios of a round, not the ratio of the two middle times: the computer's clock wanders between rounds, so the two need not agree. "Itself" is the old game measured against the old game: so much is noise.

| | before | now | more | itself |
| --- | --- | --- | --- | --- |
| 1920 x 1080 | 1.10, 1.05, 0.76 ms | 1.16, 1.14, 0.88 ms | 8, 6, 10 % | 4, -3, 6 % |
| 3840 x 2160 | 1.91, 1.63, 1.79 ms | 2.07, 1.71, 2.04 ms | 11, 9, 13 % | -2, -1, 1 % |
| phone settings, 390 x 844 at 3 to 1 | 0.69, 0.50, 0.47 ms | 0.79, 0.54, 0.53 ms | 7, 10, 8 % | 7, 0, 8 % |

So about a tenth, and at 3840 x 2160 a little over it: 0.1 to 0.25 ms on a strong computer (RTX 5080) with other jobs running. No weak laptop and no real phone was measured.

| | before | now |
| --- | --- | --- |
| drawings, triangles | 22 to 25, 159,000 to 162,000 | 18 to 20, 134,500 to 136,000 |
| pictures and models to fetch | 806 KB | 909 KB, phones 830 KB |
| textures, buffers and targets on the card, counted from the calls | 60 MB at 1440 x 900, phones 36 MB | 107 MB, phones 49 MB |
| until its start screen stands | 1.6 to 2.1 s | 2.3 to 2.8 s |

32 of the 107 MB are the sun picture of the still place, 4096 wide: `sharp: 2048` in `createLightRoom` makes 8 of them, with softer edges. `README.md` names no limit for memory or download.

Measure like this (`tmp/light/shared/ab.cjs` of the work area): one browser start against another differs by more than what one wants to see.
The light room itself, once when a course opens: 60 to 70 ms and 41 MB here (sun picture 4096 wide), 26 to 42 ms and 10 to 12 MB with phone settings. No real phone was measured.

## Traps

- What cost most while HOLD THE LINE was made: a blur of 20 looks in every pixel of every frame, ten looks for the sun's shadow where it is plainly light or dark, noise in the road's shader, one table read seven times in a pixel, the light grid read three times at nearly the same place. Look for such things first when a game grows slow. Cheaper on purpose: `room.wear(material, { mirrored: 'near' })` for floors, walls and small things (only an underside needs the full read, it grows too light), `{ mirrored: false }` for a large dull thing; `surface(renderer, own, 512, 4)` where the camera stands high.
- From a target take light, contrast, touch shade and the shine of metal. Leave its wear: no cracks, stains, chipped paint, beige white. The place is new and clean.
- `fwidth`, `dFdx` and plain `texture()` never after a `continue`, a `return` or inside a branch: take the steps before it and use `textureGrad`.
- Thin marks crawl in the distance. Let them fade by `fwidth` of what they are drawn with.
- `renderer.compileAsync(scene, camera, targetScene)`: the third is the scene the light is taken from, not a target.
- The hall's scene file must be rendered where it lies: a copy of it loses its pictures (`light-hall.py`).

- `renderer.toneMappingExposure` is no longer always an exposure: with a grade it holds all of it in one large number. Never do sums with it; `lookOf(number).exposure` reads it. Never write to it; change the `film` you return.
- Some games set or expect the old curve themselves: `drive.js` (builds its shaders with it), `steering.js` (sets 1.05 for its race), `brakeSim.js` (1.3 for the dial), `stretch-machine.js` and `stretch-hall.js` (hall undone for ACES at 1.05), `jacket.js`. Whoever gives one of them a `film` changes these places too.
- A mode with a `film` beside one without: three.js builds every material twice. Give all modes one.
- A finished picture under a film grows paler twice. See `UNFILM`.
- Do not light twice: with a light room the hemisphere is 0 and the environment about half.
- Textures belong to the game that asked (`ctx.own`), nothing is kept between games; the browser keeps the files.
- Violet comes from warm light on blue. `noViolet`, or take the red out of what mirrors.
- `dress` and `wear` before the material is drawn for the first time; both may be laid on one material, surface first.
