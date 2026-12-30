# ride: KEEP YOUR COOL, the ride through extreme climates

| file | |
| --- | --- |
| `play/20270119/ride-core.js` | the game: `STEP`, `create`, `step`, `result`, `bot`, `pose`, `haze`, `frost`, `advice` |
| `play/20270119/ride-course.js` | the climates and the road as data, and the sums that turn a seed into a road |
| `play/20270119/ride-heat.js` | the body, the lever, the cooling module |
| `play/20270119/ride-bot.js` | a player for tests, films and the start screen |
| `tools/play-tests/ride-core.test.mjs` | the tests, 10 to 30 s |
| `tools/play-tests/ride-search.mjs` | the simulated visitors, and the searches behind the numbers below |
| `tools/studio-play-20270119/ride-rider.md` | the rider and the motorbike (somebody else's work) |

The scene is not made yet. This file is what it needs. Everything below about cameras, light, sound and controls is a proposal that nobody has seen on a screen; everything about the rules is there and tested.
Nobody has played it: all findings are from simulated visitors.

**The game.** 80 seconds on a motorbike, in the jacket with the cooling backpack: from the desert into a blizzard and on to a volcano, then all three again in an order the seed decides, faster and faster. One hand steers, the other has one
lever between cold and warm. The jacket answers about two seconds late, so one switches before the next climate begins. Too much cold overheats the hot side of the cooling module, and then it cools less. A comfortable body rides at
full speed; too hot blurs the view, too cold frosts it, and both are slow. Batteries lie on the way. Who gets furthest wins: the score is whole metres.

**It is a game.** No warmth, time, speed or power in it is a result of the project. The scales are plain words (cold, comfortable, hot): no degrees, no flow, no battery size, nothing on how the heating works or how the cold heatsink was made.
No text may say or suggest that the real jacket was ridden with or tested for riding. A fall costs seconds: no injury, the rider is back on the road at once.

## Axes

Rules: metres, x forward, y to the LEFT, z up, heading counter-clockwise. **three.js: position (y, z, x), rotation.y = heading** (forward +z, left +x, as `ride-rider.js` has it).

    const way = road(state.seed), p = pose(state);
    rider.update({ x: p.y, z: p.x, height: p.z, heading: p.heading, lean: p.lean, speed: state.speed, distance: state.s,
      steer: Math.atan(1.46 * yawRate / Math.max(6, state.speed)), ax, frost: frost(state), glow: clamp(state.jacket.hot, 0, 1), fans: 0.25 + 0.75 * Math.abs(state.jacket.lever), shiver: frost(state), lamp: 1 }, dt);

`yawRate` from two pictures' `p.heading`; `ax` from two pictures' speed, softened over 0.1 s and cut at +-12 (a fall and a rift brake much harder than that for a moment). `p.pitch` (rad, plus is uphill, up to 0.09) has no field in `rider.update` yet: see Open.
`p.lean`, `p.heading`: plus is to the left, like the rider's; lean stays within 0.75.

## The road

`road(seed)` gives a frozen object, the same one each time, 4300 m long; the furthest ride so far is under 3700 m.

| | |
| --- | --- |
| `legs` | the climates in order: `{ index, name, from, to, long, strength, burst }`. `strength` 0.8 to 1.2. `burst`: null, or `{ kind: 'burst' or 'shelter', from, to }`, 100 m |
| `things` | in order: `{ index, kind, s, long, ... }`, see below |
| `count bend heading x y z` | nodes of the middle line, 4 m apart (`NODE`) |
| `placeAt(way, s, across)` | `{ x, y, z, heading, pitch, bend }`; `across` metres to the LEFT of the middle |
| `climateAt(way, s)` | `{ index, change, more, load, air, shed }`: `change` 0 to 1 over the first 30 m of a climate, `more` 1 in a burst, -1 in a shelter, 0 else |
| `banksAt(way, s)` | `[right, left]`, metres across, where the ground rises. +-7 on the open road |

The road is 9 m wide (`ROAD` 4.5 to each side), then 2.5 m of rough edge, then the bank. It points at most 31 degrees away from where it began (199 roads looked at; the test allows 46), so it cannot cross itself. Straight at every change of climate and at every jump.
Hills up to 6 m above or below the start, at most 9 % steep.

| climate | first ones | later | how far one sees (`sight`) |
| --- | --- | --- | --- |
| desert | 460 m | 254 to 331 m, shorter and shorter | 320 m |
| blizzard | 440 m | | 120 m |
| volcano | 420 m | | 220 m |

Always desert, blizzard, volcano first. Then as the seed has it: never the same twice, never three hot ones in a row. A good rider sees 11 climates, a beginner 7.

### What stands on it

| `kind` | fields | what it does | how it may look |
| --- | --- | --- | --- |
| `rock` | `across radius` (0.55 to 0.8 m) | a touch is a fall. 0.12 m of overlap are forgiven | desert sandstone, blizzard dark stone with a snow cap, volcano black basalt with a glowing edge. 0.8 to 1.1 m high; not wider than `radius` |
| `ice` | `from to`, 30 m long | hardly any steering while one is on it; behind it stands a rock | a clear blue sheet that mirrors the sky; its edges must be sharp against the snow |
| `crack` | `from to`, `half` 0.45 | a slanting line from (s, from) to (s + long, to): slow for a moment and hot | a glowing crack, orange, bright enough to be seen from 150 m; light on the bike when one is over it |
| `ramp` | `across`, `half` 1.9, 6 m long, 6 degrees | flight of 28 to 71 m, usually 43 m, 1 s, 1.6 m high | a slab of rock or packed snow, with a bright upper edge |
| `rift` | 26 m long, right behind the ramp, the whole width | flown over; without the ramp one rides through it at 15 m/s, in the volcano also hot | the first one always is a river of lava; a dry gully in the desert, a crevasse in the blizzard. Shallow (0.6 m), so that riding through it is believed |
| `pass` | `across half funnel`, 100 or 70 m long | the banks come together to 4.2 or 3.6 m of room. It always stands in a `shelter` | a canyon with an overhang (desert: shade; volcano: out of the glow), an ice tunnel open at the top (blizzard: out of the wind) |
| `battery` | `across`, taken from 1.35 m | see below | a dark block standing upright, 0.5 m, on a small lit foot, amber; one sees it from 120 m |

Rocks, ice, cracks and jumps keep 45 m away before a change of climate and 30 m after it: there the lever has the visitor's head for itself. Every road can be ridden without touching anything, with three quarters of the steering, at the highest speed without a boost, and there is a free place to land behind every jump (60 roads in the test, 1500 once by hand).

**Show the strength.** A climate's `strength` and its `burst` are what makes the lever a decision each time and not a habit, so they must be seen before they are felt:
- `strength` 0.8 to 1.2: how hard it snows, how white the desert's light is, how much lava lies beside the road. Seen from the front already (the wall is thinner or thicker).
- a `burst`, 80 % more of the climate for 100 m: desert: an open white salt flat with shimmering air and dust devils; blizzard: a gust, snow flying level across the road, the sight down to 60 m but never less; volcano: lava streams on both sides of the road, ash glowing in the air.
- a `shelter`, 80 % less: the pass.
Both are to be seen 100 m (two seconds) before their `from`, through the fog if need be.

## The next climate, and how early one sees it

`state.next` is `{ index, name, hot, strength, distance, time, seen }`. From 280 m on (`AHEAD`; 6.7 s at full speed) `seen` is true and the event `ahead` is there. The lever should move 2.1 s before the front (`LEAD`), so there are four seconds and more to notice, decide and move.

| going into | from 280 m | at the front, over 30 m (`change`) |
| --- | --- | --- |
| blizzard | a wall of snow across the whole road and beyond, 45 m high, white-grey, rolling, its upper edge blown away; the first flakes from 120 m; the light goes from yellow to blue-grey | whiteout for 0.3 s, the wind roars up, rime grows at the edges of the picture |
| desert | a warm yellow light behind the snow or ash, low and wide; from 150 m shimmering air and a clear edge of sand; the fog opens like a curtain | the fog is gone at once, hard sun, long view: a relief |
| volcano | the sky goes dark red, a glowing cone in the middle, ash falling slowly from 150 m; two rivers of lava come down to the road at the front | black ground, orange light from below on bike, jacket and helmet |

- **It must be seen through any fog.** In a blizzard one sees 120 m, and the next climate stands at 280: draw it without fog, or as part of the sky, its strength by `1 - distance / 280`. 45 m at 280 m are 9 degrees: about 115 px on an upright phone 812 px high, over the full width.
- The road is straight there, so it stands right ahead, over the rider's head. Keep the frame's display and every flash off that strip (18 to 30 % from the top).
- Hot and cold must be told apart without colour too: the wall of snow is a soft high front, heat is a low flickering line, the volcano a dark cone.
- Said aloud for the first two changes only: event `switch { to: 'warm' or 'cold' }`, about 2.4 s before the blizzard and 2.1 s before the volcano (`CALL`, `callAt`), up to 0.7 s later for who is still cool before the heat or warm before the cold: who obeys at once or 1.2 s later stays comfortable over both borders and gets both clean switches (25 kinds of riders by feeling and by speed of hand: 93 % clean; with the same moment for all 83 %; with 2.8 s for all he was too cold in the snow for half of the seconds round the second). Afterwards one has to look.

## State

`create({ seed, options: { seconds, best } })`; `best`: metres of the best ride so far, for the gate over the road. `step(state, { steer, key, lever })`. `STEP` is 1/120 s: two steps a picture, 12 ms of work for a whole ride. A copy as JSON goes on exactly alike.

| input | |
| --- | --- |
| `steer` | -1 to 1, **plus is to the right**. Missing: hands off, the bike goes straight |
| `key` | -1, 0, 1, an arrow key instead of `steer`, **plus is to the right** too (`input.axis('ArrowLeft', 'ArrowRight')`): it runs in softly to half the steering, so a tap is a small correction |
| `lever` | -1 full cold to 1 full warm, where a finger or a key wants it. Missing: it stays. End to end in 0.4 s at the quickest, so jumps are allowed |

| in the state | |
| --- | --- |
| `time left score` | s, s, whole metres |
| `s across side speed` | m along the road, m left of the middle, m/s to the left, m/s (full speed 42; the most with boosts 55) |
| `height flying lean steer` | m over the road, whether in the air, rad, -1 to 1 |
| `jacket` | `body` -1.15 frozen to 1.15 boiling, comfortable within +-0.38 (`COMFORT`); `hot`, the hot side, -0.2 to 1.2, too much from 0.85; `lever`; `blow`, what reaches the body now (minus cools); `fresh`, s of battery left |
| `soon` | where the body will be in 2 s if nobody touches anything: the faint second mark on the gauge |
| `feels` | `'good'`, `'hot'` or `'cold'`; `overheated` true or false |
| `leg outside next` | index of the climate; `climateAt` here; the next one |
| `banks rough scraping ice down shield boost` | what the bike is on or in; the last three in seconds |
| `trial row count` | a change of climate being ridden cleanly; how many in a row; counts for the end |
| `last` | 0 to 1, the last quarter has begun |

For the picture: `haze(state)` and `frost(state)`, 0 to 1. After the end `step` goes on: the bike rolls out, nothing counts (`runOn: true`, `linger` 1.8).

### The heat, in one paragraph

The cold side has the form of a real Peltier module: what it pumps grows with the current and turns over at the most current; its own heat grows with the square of it and goes to the hot side, together with what it pumped; the hotter the hot side, the less it pumps.
Full cold in the volcano is a little stronger for two seconds, then weaker than two thirds of the lever, and less than half as strong after eight. The hot side cools quickly in the blizzard and slowly in hot air, so the blizzard is where one gets it down for the next heat.
Beyond comfortable the jacket does more, up to 1.8 times as much at the end of the scale, if it pulls the right way (`RESCUE`, added after playing: before that a frozen or boiling rider was slow, so he stayed in the climate for longer, and even the right lever did not get him out of it before the next one).
The lever reaches the air after 0.5 s and the body after 1.2 s more. A **battery** brings the hot side down and the body three quarters of the way back to the middle in 1.6 s, and gives a short boost if one is comfortable. A **clean change** (comfortable from the front until 4 s after it) is a boost of 10 %, up to 20 % for the fifth in a row, for 3 s.

### Events

`react` in the frame's words where there is one. "voice" is a sound of the play's own (`ctx.audio`).

| type | with | in a ride: beginner, good | sound | picture and word |
| --- | --- | --- | --- | --- |
| `go` | | 1, 1 | the frame's own, engine up | |
| `ahead` | `climate from seconds` | 7, 11 | voice: far wind, or a low rumble, from the front; it grows with `next.distance` | the front appears; words only for the first three: `BLIZZARD AHEAD`, `VOLCANO AHEAD` |
| `switch` | `to` | 2, 2 | `tick` twice | flash `WARM UP NOW` or `COOL DOWN NOW`; the lever's end lights |
| `front` | `climate from index good` | 6, 10 | voice: a dull blow of air, then the climate's own wind | the climate changes over 30 m |
| `clean` | `row` | 0.6, 8 | `good`, a step higher each time (rate 1 + 0.06 row) | flash `CLEAN SWITCH`, later `3 IN A ROW`; a lamp more; the view widens by 4 degrees while `boost` |
| `hot`, `cold` | `from` | 5, 1 each | `miss`, soft; engine note sinks with the speed | flash `TOO HOT`, `TOO COLD`; blur or rime by `haze`, `frost` |
| `comfort` | `from` | 9, 1 | `good`, soft | the picture clears; flash `COMFORTABLE` the first time only |
| `overheat`, `eased` | | 0.8, 0.4 | a relay `clunk`, then a fan that howls; `eased`: it calms down | the radiator on the back glows; flash `HOT SIDE TOO HOT` |
| `battery` | `body hot` | 6, 7 | `good` and a short rising whirr | the block is gone, a ring of light runs down the hoses; flash `FRESH BATTERY` the first time |
| `close` | `side room` | 5, 5 | a rush of air on that side | none, or `CLOSE` at most every 5 s |
| `fall`, `up` | `climate side` | 2, 0.1 | a slide of rubber and gravel, no scream; `up`: engine again | the bike slides 0.5 s behind dust, snow or ash; cut; it stands on the road, rider on it. No word but `BACK ON` |
| `scorch` | `from` | 0.4, 0.2 | a hiss | orange light from below, sparks |
| `rift` | `climate` | 0.4, 0 | a deep thud, stones | spray of snow, sand or embers |
| `jump`, `over`, `land` | `speed` | 2.5, 4 | the engine revs free; `over`: `good`; `land`: springs and tyres | the camera stays lower than the bike for a moment; on `land` 6 mm of shake at most, none under reduced motion |
| `scrape` | `side hard` | 0.3, 0.7 | a rasp while `scraping` | dust or snow from the bank |
| `off`, `on` | `side` | 0, 0.1 | gravel under the tyres while `rough` | small stones fly |
| `last` | | 1, 1 | the wind of every climate a step louder, the engine's note a tone higher | flash `LAST STRETCH`; everything is 10 % stronger and faster from here |
| `ten` | | 1, 1 | the frame's last ten seconds, if it has them | |
| `record` | `metres` | once, with `best` | a finish bell | one rides through the gate `YOUR BEST`, which stood over the road at `best` from the start |
| `time` | `metres` | 1, 1 | the frame's end | the bike rolls out, the camera stays |

Running sounds: engine by `speed` (one note, no brand's sound), wind by climate and `next`, the module's fans by |`lever`|, a shiver of cloth at `frost` over 0.5. The two sides of the jacket are heard: a cool hiss for cold, a soft warm blow for warm.

## The scene

**Camera.** The rider is always in the middle of the picture. Eye and aim move with `across` without lag and turn with the ROAD's heading, not the bike's, so that the lean and the turn of the bike show.

| | eye behind, above the road | aims at | field of view (upright) |
| --- | --- | --- | --- |
| wide picture | 5.2 m, 2.3 m | 1.1 m over the road, under the rider's shoulders | 50; 54 with a boost |
| upright phone | 5.6 m, 3.0 m | 1.0 m | 62; 66 with a boost |

- Then the rider is 37 % of a wide picture's height and 27 % of a phone's, the horizon stands 24 and 18 % from the top, and the road from about 20 m on is seen over the helmet: what one steers round is never hidden behind the rider, except in the last half second.
- `stage.centered = true`. On a phone the deck stands below the tyres. Near plane 0.1. Under reduced motion: no shake, no widening, no whiteout (a plain change of light over 0.5 s), haze as a warm veil instead of a blur.
- In the air the eye rises by half of `height`. In a pass it keeps within `banksAt` less 0.6 m.
- Behind the start screen: the bot rides (`demo: { skill: 0.85 }`), the camera beside the bike at 3/4 from the front, so that one sees the jacket, the bag and the hoses.
- Start, during 3-2-1: from beside the bag (hot side) round to the place behind.

**The jacket must be seen.** It is the reason for the game: white, half see-through shell, dark green pack with the module, two gloss black hoses. The gauge on the rider's back is the real one: the hot side glows red from `hot` 0.6 on, the cold outlet and hose get rime with the lever at cold, the strip on the
jacket is blue while the lever is on cold and red on warm, as on the real one. Light it by the scene (`stage.light(...).follow(rider, 3)`), never let the volcano turn it black.

**Look.** Real landscapes in bright light, not a cartoon: sand with ripples, wind-packed snow with blue shadows, black lava with a skin that breaks open. Instanced stones beside the road, two or three far silhouettes for each climate, particles as one mesh. The machine in the hall stays bright and white; the dark climate is the volcano only.
No purple. No brand on bike, helmet or clothes.

**Too hot, too cold.** `haze`: the edges of the picture swim and go soft, the middle third stays sharp enough to steer; a warm veil of 15 % at the most. `frost`: ice crystals grow in from the edges, at the most to 22 % of the width on each side; blue-white; they melt in 0.6 s. Both must leave the road and the next climate readable: the punishment is the speed, not blindness.

## Controls

Three places in one row, `hud.deck('row')`: steer left, the two gauges in the centre, the lever right.

| | computer | upright phone, 390 px |
| --- | --- | --- |
| steering | A D or left and right arrows (`input.axis`, given as `key`). The mouse too: the same pad, 150 x 150 px, or a drag in the picture, 120 px to a side | left thumb: a pad of 130 x 150 px (`hud.custom` with `input.drag`, `claim('play')`), where the thumb lands is the middle, 56 px to a side are full steering; it may leave the pad. Steer = travel / 56, with 4 px of nothing in the middle |
| lever | W S or up and down arrows, 0.8 s from end to end (`sweep`); wheel; the mouse drags it: 120 x 190 px, knob 88 x 48, 142 px of travel | right thumb: an upright slider, 104 x 170 px, knob 76 x 44, 130 px of travel. The whole field takes the finger |

- `hud.slider({ label: 'Jacket', slot: 'right', min: -1, max: 1, step: 0.01, value: 0, vertical: true, keys: { less: ['KeyS', 'ArrowDown'], more: ['KeyW', 'ArrowUp'] }, hint: 'W S', sweep: 0.8 })`. Up is warm, down is cold; the body gauge stands the same way up, so one pushes the lever where the body should go.
  Not its `ends`: on an upright slider those two words stand beside each other. Put `Warm` above and `Cold` below the groove as two words of your own in the slider's `el` (15 px, `aria-hidden`), red and blue being allowed because they are temperature.
- P, Escape and Tab are the frame's.
- No `band` on the slider in play. For the first change only, a lit mark at `advice(state)`; it moves all the time, so set it when `switch` comes and take it away at `front`.
- **Two gauges, nothing else to read**: `Body` and `Hot side`, upright, side by side.
  - `Body`: -1 to 1, band +-0.38, `bandLabel` `Comfortable`; the gauge has no words at its ends, so say it by `set(v, { words })`: `Cold`, `Comfortable`, `Hot`, and by `scale`. Each 84 x 170 px on a phone, 110 x 190 on a computer.
  - A thin second mark at `soon` teaches to be early: it leaves the band two seconds before the body does. The gauge has no second mark: a line of your own in its `el`. **Show it until the first front only, then let it fade.** Whoever keeps that mark in the middle all the way needs to look at nothing else and gets 95 % of a good ride (see Findings).
  - `Hot side`: 0 to 1, band 0 to 0.85, plain word `Cool`, `Warm`, `Too hot`. It may be the smaller one.
- With keys a rider does as well as with a thumb (98 % of the way for a good one). The lever is worth a look every 1 to 1.5 s; every 2 s still gives 96 %, every 3 s 92 %. A lever that only snaps to fifths or thirds costs 1 or 2 %: an even simpler control would do.

**Display**: `{ big: '1240 m', up: 'TIME', down: '0:42' }`. **Lamps**: `hud.lamps({ label: 'Clean switches', count: 5 })`, `min(row, 5) / 5`. **Result**: "2480 metres, seven climates." and in `detail` the clean switches, batteries and falls. `ok` is the fifth climate.
**Its line in `PLAYS`** is there: "Ride far: cool before heat, warm before cold." It says the aim and what to switch; the volcano is a surprise. The result ends with a sentence too: what cost the most way (`advice` in `jacket-screens.js`).

## The first ten seconds (seed 4)

| s | |
| --- | --- |
| before | 3-2-1. The desert, the bike in the middle, the front of the blizzard is already a thin white line far away. The body stands at the warm side of its band, and the thin mark climbs |
| 0 to 1.7 | it pulls away: 16 m/s. Nothing on the road yet |
| 1.7 | the body leaves the band: `TOO HOT`, the edges begin to swim. The lever's cold end lights. This is the first thing to do, and there is only one: pull the lever down |
| 4.0 | the first battery, 1.7 m beside the middle, amber, straight ahead: taken by every simulated visitor who steers. Bells |
| 4.1 | a beginner who pulled the lever is comfortable again: the picture clears, the bike speeds up |
| 6.5 | `BLIZZARD AHEAD`: the wall of snow stands across the road |
| 6.7 | the first rock, nearly in the middle. Who does nothing falls over it later, at 9.4 s, slowly |
| 10.4 | `WARM UP NOW` (at full speed; for somebody slower, later) |
| 13.1 | the front |

## Findings (60 seeds each; `ride-search.mjs`)

The table is newer than the points under it: it was made again after `RESCUE` came in; the points were found before.

| visitor | metres | of a good one | comfortable | climates | falls | clean switches |
| --- | --- | --- | --- | --- | --- | --- |
| does nothing | 1470 | 42 % | 10 % | 4.0 | 4.0 | 0 |
| lever at full cold all the time | 1910 | 54 % | 21 % | 5.3 | 0.7 | 0.4 |
| hesitant: waits 3 s, then only a little | 2460 | 70 % | 23 % | 7.2 | 0.5 | 0.1 |
| beginner: waits until it is too hot or cold, then too much; steers late | 2650 | 75 % | 42 % | 7.9 | 2.2 | 0.7 |
| always switches 1.5 s after the change | 3040 | 86 % | 61 % | 9.3 | 0.5 | 1.1 |
| average | 3350 | 95 % | 86 % | 10.6 | 0.7 | 5.3 |
| good | 3530 | 100 % | 96 % | 11.1 | 0.1 | 8.2 |

- **First success** (a battery, or comfortable again) within 5 s on 60 of 60 roads for all who steer, 4.0 s for the beginner. It does not depend on steering: a beginner who only uses the lever is comfortable again after 4.4 s on average, within 5 s on 59 of 60 roads, the last at 5.2 s. A beginner reached at least the fifth climate on every road.
- **When to switch**, seconds before the front: -1.5: 2930 m, 0: 3130, 1: 3380, 1.5: 3490, **2: 3530**, 2.5: 3430, 3: 3330, 4: 3100.
- **No place of the lever wins**: a good rider who leaves it alone gets 62 % at best (a fifth of the way to cold), 57 % in the middle.
- **No habit wins**: full cold and full warm by turns 66 %, three places by heart 83 %, always against the gauge 87 %, a good rider 100 %. Keeping the faint mark (`soon`) in the middle all the way is worth 95 %, simulated without any delay of the hand; with the mark shown until the first front only, 88 %.
- **Every kind of change asks for the lever**: left alone it costs 40 (volcano to desert, desert to volcano) to 90 m (out of the blizzard) in the first 9 s. One second late is forgiven, two cost up to 22 m, three up to 49 m; volcano to desert forgives everything, so that one is hardly a decision about when, only about how much.
- **Both hands count**: good steering with the lever left in the middle 57 %, a good lever without steering 73 %.
- **The last quarter is the wildest**: things on the road 12, 12, 15, 17 in the four quarters of a good ride, stretches 0, 2, 3, 4, mean speed 38, 44, 46, 48 m/s. A good rider is comfortable 84 % of it, before that practically always.
- A fall costs about 2 s (1.7 to 3.3), with getting up to speed again.

**Invented for play**: everything but the form of the Peltier curve, gravity and the angle of the lean. All climates, loads, lags, speeds, sizes, the battery's effect, the boost, the road.

**What still feels weak**: average is already 94 % of good, so the top of the table will be close (roads differ by about 70 m for the same good rider; a table for one fixed seed would be fairer). Batteries are worth only 1 % to somebody who is comfortable anyway, more to those who are not.
Late in a quick ride a front can come less than six seconds after the last one: to be tried on people.

## Open

- As of commit 907ada03 `rider.update` has no `pitch`: on the hills (up to 9 %) and in the air the bike should follow it. Smallest repair there: a field `pitch`, plus is nose up, applied between heading and lean.
- The strip on the jacket (blue while cooling, red while heating) has no field either: `strip`, -1 to 1.
- `STEP`, gravity and the seeded chance come from `race-core.js`: a change there moves every number here.
- What snow, ash, the front without fog and the mirror of the ice cost on a phone has not been measured.
