# KEEP YOUR COOL: the rider and the motorbike

`play/20270119/ride-rider.js` shows the rider who wears the jacket with the cooling backpack, on a motorbike without a brand.
Metres, y up, forward is +z, left is +x (as in the race pair). The origin lies on the road under the middle between the axles, on the
line the tyres stand on, so a lean turns about that line.

## What a game calls (this part is settled, code against it)

    import { BIKE, loadRider, createRider } from './ride-rider.js';
    const files = await loadRider({ level: 'near', signal });         // may be left out: then the rider appears when its file is there
    const rider = createRider({ files, level: 'near', simple: false });
    scene.add(rider.root);
    rider.update({ x, z, heading, speed, distance, steer, lean, ax, stop, frost, glow, strip, snow, fans, lamp }, dt);

`update(state, dt)`: every field may be left out.

| field | meaning |
| --- | --- |
| `x`, `z`, `height` | place on the road, metres |
| `heading` | radians, 0 along +z, positive to the left |
| `lean` | radians, positive to the left; the whole bike about the line of its tyres. Up to about 0.75 |
| `steer` | radians, the handlebar with the fork, positive to the left. At speed a few hundredths; up to about 0.45 standing (the shoulders follow the bar) |
| `speed` | m/s; wind in the cloth, unevenness of the road, blur of the wheels |
| `distance` | metres driven; turns the wheels and runs the chain. The same distance gives the same picture |
| `ax` | m/s2, speeding up (+) or braking (-): fork, swingarm and the rider's back |
| `bump` | [front, rear] wheel heights in metres on top of the road's own, may be left out |
| `stop`, `lamp` | 0 to 1, the brake light and the lights |
| `frost` | 0 to 1, rime on the cold side: its outlet, the first half of its hose and the bag round it |
| `air` | -1 cold to 1 warm, what blows now: the hose it comes through and the cloth round its outlet take its colour, with a slow pulse along the hose |
| `glow` | 0 to 1, the hot side: the real radiator behind the netting on the right of the bag, and its light on what is near |
| `strip` | -1 blue (cold) to 1 red (warm), the two light strips down the front of the jacket; 0 is off |
| `snow` | 0 to 1, snow that lies on what faces up: lid, shoulders, seat, helmet. 0.5 is a ride through a blizzard |
| `fans` | 0 to 1, how fast the module's fans turn (they follow softly) |
| `shiver` | 0 to 1, a small shaking of the rider's body |
| `t` | seconds; if it is given, everything that moves by itself follows it and a picture can be repeated. Otherwise `dt` is added up |

`setLevel('near' | 'middle' | 'far')` changes the level, `ready` is a promise of true or false, `contacts(out)` gives the two places where the
tyres touch the road (front, rear) in the world, `place('head' | 'chest' | 'cold' | 'hot' | 'exhaust' | 'lamp' | 'brake')` a point in the world,
`dispose()` gives everything back. The bike alone for the hall: `createParkedBike({ files })` with `loadParkedBike()`.

- From behind, at the game's place for the camera, `glow` is read on the inner side of the right hose, `frost` on the left hose. The netting
  itself faces right: it is seen from the side and in a left-hand lean. The strips are on the chest, for the start screen.
- `glow` works with its square: up to 0.4 it is hardly seen, from 0.6 on it is.
- The jacket needs light from the scene. In the dark climate give it a soft light that follows the rider, or white cloth turns black.
- `simple: true` leaves out the clear coat, for weak devices. `middle` is hard to tell from `near` at the game's distance.

## Files

| file | holds | triangles | on the wire |
| --- | --- | --- | --- |
| `near.glb.gz` | rider and bike | 60,543 | 507 kB |
| `middle.glb.gz` | the same | 27,435 | 274 kB |
| `far.glb.gz` | the same; also stands in until the wanted level is there | 10,815 | 146 kB |
| `parked.glb.gz` | the bike without a rider, for the hall's machine | 33,063 | 261 kB |
| `folds.webp` | folds, shade and nearness of the shirt for jacket, hood, trousers and bag | | 162 kB |

All in `assets/play/20270119/ride/`. The game fetches far, near and folds: 814 kB. All five: 1,350 kB. The hall's machine needs `parked` only.
`vercel.json` needs the immutable rule for this folder when the game goes online.

A file is a glTF whose buffer views were turned into differences, byte by byte, so that gzip packs them better; `turnBack` in `ride-skin.js`
makes them plain again in place, then three's own GLTFLoader reads them. No decoder, no other library. One drawing with 23 bones, two for a
corner, and one small see-through drawing (windscreen, netting). `_KIND`: stuff, bone, next bone, its share. `_MORE`: shade from the sky,
give in the wind, light from the radiator, rime.

## What is the project's and what is ours

From the published model of the whole product (`assets/model-tour/jacket-whole-20270118`, `project-model-tour-jacket-whole-20270113.js`):

- the bag with lid, pocket, piping, buckles, straps; the module: radiator, its fans, brackets, clamps, backboard, the round outlet, the cold
  side's fan; the heater across the top of the bag with its fan in the opening on the left; the battery; the line, width and winding of both
  hoses; the jacket's cut, colours, hood, zip and light strips. Only lighter in triangles, and `pack.py` leaves out every triangle no eye can
  reach, so the battery, closed in by the bag, is as good as gone from the files, and of the heater's coil and clear tube only what shows behind its
  fan is left. The netting's strands are drawn on one sheet at the same pitch. The
  heatsink inside the bag and the Peltier modules cannot be seen and are not brought in.

Ours, invented for this game:

- the rider, the pose, the sleeves over bent arms and the way the filled jacket hangs (a cloth simulation), trousers, boots, gloves, helmet;
- the bag is leant with the back, the hood gives way to the helmet; the bag and its lid have a dark lining, so that nobody looks through its openings;
- the motorbike, with no maker's shape in mind and no brand; the number plate is empty;
- glow, rime, lying snow. They are signals of the game, not measurements: the real radiator does not glow. No temperature, flow, battery or heating
  figure is in the files or on the bike, and nothing here says that the jacket was tested on a motorbike.

## Making the files again

In `tools/studio-play-20270119/ride/`, with Blender 4.5.9 (`B="blender -b --factory-startup -P"`), work data in `RIDE_WORK`:

    node worn.mjs                         the published parts, read with three.js        -> worn.json, worn.bin, hoses.json
    $B cloth.py -- jacket                 body, jacket blown up and draped, then straps   3 to 12 minutes
    $B cloth.py -- press                  only the straps again
    $B cloth.py -- trousers
    $B rider.py                           pictures of the rider alone, to look at
    $B bike.py                            pictures of the bike alone
    $B pack.py -- near --bake             thin copies, unwrapping, folds baked, the level near
    python picture.py <work> folds.webp
    $B pack.py -- near middle far parked  the four files (about 2 minutes each)

`sizes.py`: every measure of rider and bike. `play/20270119/ride-stuff.js`: colours and finishes; `pack.py` reads the same table.

## Looking at it

`ride-rider-bench.html?light=desert|snow|night&level=near&view=chase|phone|close|right|left|front|high|quarter|cold|hot&simple=1` rides by itself.
Pictures: `node ride-rider-shoot.cjs <out folder> <plan.json>`; `"call": "speed"` measures. Tests: `node --test tools/play-tests/ride-rider.test.mjs`.
