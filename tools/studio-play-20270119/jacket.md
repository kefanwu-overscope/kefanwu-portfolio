# jacket: KEEP YOUR COOL, the scene

The rules, the road, the climates and the simulated visitors are in `ride.md`, the rider and the bike in `ride-rider.md`, the shared interface in `interface.md`. This is what one sees, hears and holds.

| file | |
| --- | --- |
| `play/20270204/jacket.js` | joins everything: loading in steps, cameras' choice, light, borders, dust, what the frame needs |
| `play/20270204/jacket-shade.js` | the three climates as numbers, the air all shaders share (`AIR`), noise as sums and out of a small picture; `ROCK`: sandstone in beds, basalt in columns |
| `play/20270204/jacket-sky.js` | sky and far land of two climates at once, light for the metal |
| `play/20270204/jacket-land.js` | road, verge, banks, ice, cracks, lava: eight pieces of ground in one shader, with the shadows of what stands on them; the walls of the gorges |
| `play/20270204/jacket-things.js` | rocks, cactus, firs, dead trees, posts, ramps, batteries, the mark of the own best ride |
| `play/20270204/jacket-air.js` | the wall of the next climate, flakes, sand and embers, spray, the glow of the hot side |
| `play/20270204/jacket-lens.js` | the last picture: ice from the edge, heat shimmer, blur, rush |
| `play/20270204/jacket-eyes.js` | cameras |
| `play/20270204/jacket-hands.js` | keys, mouse, thumbs, gamepad |
| `play/20270204/jacket-screens.js`, `jacket.css` | what speaks to the shared interface (`look: 'race'`), and the lever and the hoses it lacks |
| `play/20270204/jacket-sound.js` | engine, wind, storm, lava and the module's fans, by Web Audio |
| `assets/play/20270123/jacket/` | the desert's sky ahead, wall, plants, the picture in the dial (`jacket/*.py` here made them) |
| `assets/play/20270124/jacket/` | the desert's far land behind, at twice the sharpness |
| `assets/play/20270129/jacket/` | sky and far land of blizzard and volcano, all round, and the still behind the start screen while it loads (`start.webp`, `start-tall.webp`, pictures of the start itself: take them again when the desert's light changes). No picture is in two of these folders |
| `tools/play-tests/jacket-scene.test.mjs`, `jacket-browser.cjs` | the tests, without and with a browser |
| `jacket-shoot.cjs`, `jacket-film.cjs`, `jacket-speed.cjs` | pictures of any state (`<folder> <w> <h> <touch 0 or 1> <steps> [skill or lever:x] [seed] [scale] [query]`; the steps are listed in its head), the two films with sound, frame times |

## Decisions

- **The rider is never covered.** The camera keeps him in the middle, and what is too much in a hard swing is taken back by moving the picture (`setViewOffset` in `look()`), from where he really is on the screen: no lever, no thumb's place and no call can reach him. `jacket-browser.cjs` proves it with 200 pictures at each of six sizes, 320x568 to 1440x900. The ice leaves the middle free at its worst.
- **A border** is tied to the way to it, not to the clock: the storm closes round the rider over the last 24 m, sky, light and air change from 12 m before to 5 m behind while nobody can see it, and the new climate opens over the next 21 m. With reduced motion there is no flash, only the change.
- **The lever** is one piece from cold (down) to warm (up) that stays where it is left; a mark beside it shows where it belongs until the first change (`advice`). Arrow keys or W and S move it, the wheel, a drag on it, a thumb anywhere on the right half, which pushes it from where it stands (`PUSH`).
- **A mouse alone is enough:** the button held anywhere on the road steers by the way it is pulled (`MOUSE`), the wheel moves the lever.
- **The calls say what to do** ("Cool down", "Warm up", "Ease off"), the dial says how one feels. As long as one is too hot or too cold and the lever does not help, its track glows and **a slot on it shows where the lever should stand** (`goal`), with the key that goes there in it, or a chevron for a thumb; and the word comes again every 3.6 s (`coach`, `AGAIN` in `jacket-screens.js`). `help` in `ride-heat.js` decides: it looks at what this climate needs and at where the body will be in 2 s, keeps still when the body comes back by itself, and after a rescue shows the way back before the rider is carried out on the other side ("Ease back"). Whoever rides well hardly sees it. Simulated newcomers who do nothing but push the lever the way it says, 0.6 s late and without looking how far, are comfortable 56 % of the time and get 3,000 m; without it 36 % and 2,720 m (measured before the slot); a good rider 3,530 m. Never against what comes: with the next climate at hand that asks for the opposite it keeps still (`soon`, `late`), and in the first second after a border too, when the old air still blows (`first`). Comfortable but far colder than it takes, so that only the hot side heats up: Ease off. Who puts the lever where the slot is, and does nothing else about it, is comfortable 63 % of the whole ride and gets 3,075 m (20 roads).
- **What the lever does shows on the rider:** the hose that blows and the cloth beside it take the colour of the air, blue on his left for cold, orange on his right for warm (`uAir` in `ride-skin.js`). At the start the jacket breathes once cold, once warm. It is a sign for the game: the real hoses do not shine.
- **Too hot must look as strong as too cold:** ice grows from the edge, so the glare of the heat burns in from the edge too, and both leave the middle free.
- **The rush pulls only at what is near:** every surface writes into alpha how far away it is, and the lens takes the blur times that alpha: sky 0.12, ground and stones 1 near and less with the distance, plants 0.2 (`still` in `jacket-things.js`), so a fir beside the road stays a fir. In blizzard and volcano the whole blur is a third weaker (`PULL` in `jacket.js`). The desert keeps its own.
- **The start screen stands at once** over a still of the start, and the Start button fills while the rest loads; then the still gives way to the same picture, alive. After six seconds without a hand the autopilot rides behind the start screen, and any key or touch ends it.
- **A first score says First score,** a better one New best, another one the best; none of it stays through the next round (tested).
- **The gorges.** The desert's walls are sandstone: beds of different thickness and color that step back and forth, joints, dark varnish running down, broken upper edges, sand on the ledges and rubble at the foot. The volcano's are basalt columns over red clinker, with fire in some joints. The arches are of the same rock. Fallen stones lie at the foot of the walls, all of them
  beyond the edge of the road. In the volcano's gorge more light comes back from the walls (`RISE`, and `feel.tight` in `jacket.js`), so the rider's back and the module are seen. In one shader with the ground, from the noise picture that is there anyway: no picture more, no draw call more.
- **Start and end look over his shoulder,** because the module is on his back.
- **The big figure** is the way in metres, because that is what counts; the climate and the time stand under it.
- **The end:** the big figure stops where the time stopped (the bike rolls out behind it), and the camera goes round to his shoulder without losing him, so that the module is in the last picture; it takes the side with more room, and in a gorge it stays between the walls (`room` in `jacket-eyes.js`). Rocks, posts and plants that would stand between him and the camera where he comes to rest, or in his way there, are left out with their shadows (`rest` in `jacket-things.js`), and so are the batteries; it happens a second after the end, when the camera no longer looks down the road, so nobody sees them go.
- **The hot side** glows orange behind its own slots when it is too hot, on the bag as well as in the dial. It is a sign for the game, not a statement about the module.
- **Nothing over somebody who has fallen:** on a wide picture he slides under the lever, so the lever fades to a shadow until he is up.
- **The end is bright and sharp:** hardly any shade over the picture on a phone, on a computer only behind the words; the blur of the rush goes out as he rolls to a stop (with a fresh battery at the end it used to stay for good); the dark under the tyres lies over the drifting snow too, or the bike seems to float.
- `ctx.parts` (`window.__exp.play.context.parts`) has everything for tests and films.

## Light

Made after two target pictures (AI pictures, a guide for light alone; nothing of them is in the game, and no texture here is AI-made). The shared film (`light.md`) makes the picture in the lens's last pass; `FILMS` in `jacket.js` holds colour, warmth and contrast of each climate, blended at a border without building a shader anew. The desert's grade was fitted to its old picture: 2 to 3.5 levels of 255 brighter on average, no more.

- **Blizzard.** The snow itself is white; blue is only its shade, because there the sky alone lights it. The sun stands low ahead to the left (22 degrees left, 19 up), pale behind torn cloud, so rocks, firs and the rider throw long shades towards the camera, and he stands dark against bright snow. The wheels' tracks are pressed in: firm grey floor, a wall on each side, what was pushed out along it. A battery warms the snow round it.
- **Volcano.** Light falls cool from the ash (`sky`); the mountain and the lava give the only warmth. The rivers light bank and road by distance and breadth, one side more than the other, and the wet road takes it from further off. The road is dark and mirrors the pale break under the clouds. The rider's rim is a lamp of its own (`rim`) from the mountain's side but moved aside and up, without shadow: straight from the mountain it would light only what is turned away from the camera; what comes from behind the camera is less than half of what it was, and cool.
- **Borders.** The climate ahead lights what stands before it (`AHEAD`, `border()` in `jacket-shade.js`): ground, stones, plants and, by the same `rim`, the rider; 90 m away it is a third as strong. Before the volcano the rest of the light dies down (`dark`), so white snow turns to the colour of the fire and the firs stand dark before it. The glow at the horizon (`uNext`) now begins with the wall, 296 m before; it was shut off until 40 m before by mistake.
- **Skies.** `jacket/sky.py` renders the land, the mountain, its fire and its smoke in Blender, `jacket/clouds.py` works out the cloud in numbers, `jacket/sky-pack.py` lays one behind the other: `blender -b --factory-startup -P sky.py -- volcano <work> 3072 40`, then `python sky-pack.py <work> <out> look`. About five minutes.

## Budget (seed 4; one computer, others were working on it)

Measured again on 2026-12-29 with real frames over 72 s: 6.9 ms in the middle and 7.1 ms at the slowest hundredth at 1440x900; at 390x844 with the processor slowed four times 6.9 ms and 14.0 ms, none over 34 ms. The picture is smoothed four times over everywhere, phones too.
On the shared interface and with the new gorges (2026-12-29, other programs kept the processor 96 % busy): 1440x900 6.9 ms in the middle, 7.1 ms in the slowest twentieth, one of 10,902 over 34 ms; 390x844 at 2x with the processor four times slower 7.0 and 14.0 ms, 12 of 7,189 over 34 ms; start screen after 4.2 and 4.5 s. A picture in a gorge costs the graphics processor no more than one on open land.
Triangles at 1440x900, the most on sixteen roads (`jacket-browser.cjs triangles`): start and countdown 164,600, end 175,300, the ride 178,100 (189,100, 188,000 and 178,500 before); on a phone 129,000 to 137,000, 156,000 and 158,000. 32 to 40 draw calls. Land and stones from about 280 m on have half the rows; close to the rider, at start and end, the far pieces keep only what is seen. 2.2 MB in 35 files before the server's compression.
After the new light (2026-12-29, old and new as pages of one browser in turn, 21 to 25 rounds, `gl.readPixels` after every eight pictures, other programs running): 1920x1080 at 3, 14.4, 21 and 25.5 s between +2 and +4 %; 3840x2160 between -2 and +1 %; phone size at three times between -1 and +2 %. With seven rounds, or a second browser open, single places came out anywhere from -11 to +14 %: measure alone and long. Draw calls and triangles as before.
A large shader costs loading time, not frame time: `NOISE_LOOKED` (noise out of a picture) and `dFdx` in the ice brought the start from eleven seconds to three and a half on a cold cache.

## Not done, not known

- Nobody has played it on a real phone or with a real gamepad; the sound was judged by levels and spectra.
- `vercel.json` has no rule yet for `/assets/play/20270119/ride/`; the three picture folders have theirs.
- The frame compiles `ctx.stage.scene` once by itself; this play draws its own scene through its own lens, so that work is empty. Smallest repair there: skip it when the play has a `render`.
