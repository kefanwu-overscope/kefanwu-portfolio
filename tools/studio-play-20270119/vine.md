# GROWTH SPURT (`vineRobot`): rules and scene

A long green table with a clear duct on it. At its far end stands a small robot of polished metal. Grow the vine in to it, fold the tip in round it, reel it out before the ceiling is down.
Rules `play/20270204/vine-core.js` with `tools/play-tests/vine-core.test.mjs`; the scene stands since 2026-12-28. **Where this sheet's later parts speak of a dark duct, rubble, dust, slabs, coated cloth, four rods in sleeves or the strip, the part "As built" holds.**

## As built

| file (`play/20270204/`) | what |
|---|---|
| `vineRobot.js` | the play: poses, second view, controls, words, events, the finale; `globalThis.__vine` (`spot`, `free`, `eye`) for the checks |
| `vine-body.js` | the everting body, bent on the graphics card from 214 rows of `bodyAt`: outer film, the tail running back inside, black strap, partitions or crosswise bamboo, its shade |
| `vine-duct.js` | ribs, lit back, floor, presses, fans, steam, door, shutter, gaps, weak tiles, ceiling panels, marked zone |
| `vine-stand.js` | the project's own vessel: the published room model at .42, with a drum of our own in it that turns with `spool()` |
| `vine-toy.js` | the robot of polished steel and brass, and the round stand it is shown on at the end |
| `vine-hall.js`, `vine-kit.js`, `vine-sound.js` | the real hall and what metal mirrors; paints and shapes; words and voices |
| `assets/play/20270129/vine/` | `three/plain/bamboo.webp` (the tiles). The hall is the shared one, `assets/play/20270204/round/vine-*.webp` (see `light.md`). `assets/play/20270126/vine/` is no longer asked for |

### The interface of 2026-12-29 (version A)

- **Hall.** Behind the duct is the approved hall itself, from the shared pictures (`light-hall.js`, places `vine-1` to `vine-4` along the table and `vine-start`; the half size everywhere, which is finer than what was here before). They lie on a box of the hall's true size,
  2.7 units to its metre, so floor, walls and machines go by as they would; from one picture to the next it fades in the middle of the way between two places, near a place its own stands alone (two at once show every machine twice). Looking into the duct the picture of three metres
  further back is taken: what stands close by would lie across wall and floor in long streaks, from further back it is a room with things in it; looking back out, the picture of the place itself. Growth Spurt's own machine and the three beside it are left out there, because the long table of the play stands in
  their place. The start screen's own picture is a quarter brighter than the hall is, because the start screen lays its shade over it, and fades out while the eye goes in.
- **Light.** What metal, film and the blue sheet mirror is the same hall (`hall.mirror`), a little paler and darker, with four lamps of the table's own: a tube along the duct above it, a tall panel on the visitor's side, a narrow one behind him and a soft one ahead of him. White lacquer in the lamp is just white
  (`FILM`: white 1.45, contrast .14, colour .95): only lamps and glints are brighter.
- **Sheet, rubber, steel** (2026-12-29, after the target picture). The deck is ribbed rubber: ribs along the way, worked out in the paint's shader (`LOOK.deck`: a metalness below zero), gone before they could flicker far away; no picture, no triangle. What stands still in the duct has a paint of its own
  (`paintMaterial({ feet })`): the deck is darker along the walls, under the fans' feet, the jaws' housings and the door, and the table's top at the rail. The back is a lacquered sheet that takes light and shadow and mirrors softly; its arrows are lamps behind it. The fans' foot plates are dark steel. The film mirrors
  more and is a little smoother, so its folds have short white glints. No new wear was added; what the machines had stays.
- **Before the start** one stands at the table's end and looks down the hall. The machine's own large screen shows the robot, live (`createScreen`, `drawScreen`); it is drawn only then.
- **The second view** (while one plays) has the interface's white line and its green bar, read from the page (`--white`, `--accent`), and stands at the lower left; on an upright phone on the right, under the plates and the line of the words that flash; on a phone on its side under the word at the left.
  `__vine.view()` says where; `vine-browser.cjs` checks at ten sizes that nothing of the interface lies on it.
- **Controls:** Air is the ring, Grow the main button (after the grab "Pump"), Reel the second, both at the lower right. Plates: In (after the grab Out) with the part of the way that is really gone, as the result says it, and the time left; the thin line under them is the whole way, there and back. With both buttons held the one pressed last counts.
- **The end.** Out in time: the picture cuts to the robot in the middle of its leap out of the vessel; it lands on a dark round plate that lies even in the table's rim, and the plate comes up with it as a stand (a lift: an empty stand is never seen), then it lifts an arm once and turns slowly; behind it the hall. Rows: time left (or how far), close calls, hits.
- `__vine.pose({ x, y, s, tx, ty, ts, fov })` puts the eye anywhere (used for the tiles' pictures: x .62, y .44, s 3.6, to 0, -.13, 2.55, fov 27, start screen of each mode).

- **Look** after HALL-LOOK: white ribs with light lines (yellow ones where something closes), a blue back whose lit arrows point the way, the hall's own light. The ceiling panels fall behind the tip; no dust, no smoke, steam only as jets.
- **The everting is seen by its marks.** A thin dark ring every 0.25 m of film and the threads of the cloth: on the wall they lie still, at the nose they roll over the rim, on the tail and the strap they run forward at twice the tip's way.
- **It is film, not glass.** All in the shader of `wear()`: fine threads both ways, welded seams with the white pen line they were made along, short folds that stand across the seam (`pucker`), creases from a drawn height map (16 bits in two channels, or the slopes show steps). The folds are put on in metres of the scene (`dented`), because three.js' own bump gets flatter the nearer one is. Creases come below about 0.6 air, the wall caves in below 0.34; near the burst the film goes white and trembles. Three chambers are three round arcs. The bamboo rods lie under two narrow strips of cloth. The strap is drawn after the film behind it, so it stays black.
- **Poses.** Before the start the whole machine from its corner; the body lies 2.85 out and is reeled in during the countdown. Then one leans over the vessel (on an upright phone from farther in, beside its lid, so that the tip and not the lid is in the middle); from 0.7 to 2.6 the eye goes behind the tip. The rules' camera looks 0.2 lower here, so that the tip stands nearer to the middle.
  Out in time: the robot comes out onto the lift in the white rim and lifts an arm. Time over without it: the eye goes to the robot. A fan between eye and tip is drawn as a ghost.
- **The fan** (`fanShapes`) is a duct fan as a workshop has it: a rolled zinc coated casing with two flanges and twelve bolts, warning paint on the front flange, bolted down on two feet; a wire guard at its back, open at the bottom where the body goes through; a finned motor with its terminal box on three struts; on its shaft a
  cast hub with six bolts and three cast blades, thick and steep where they are held, flat and wide outside, their ends painted. Nothing of it is bigger than before or than what hits: ring, hub and blade are `SIZE`, one blade straight down at angle 0 (tested: `vine-browser.cjs things`).
- **Worn paint** (`worn(paint, much)` in `vine-kit.js`): a glow below zero tells the one material that a part has been in use. Its shader then breaks the paint down to the steel in small chips, most of all along broken edges (a face that stands slanting in its part), with a few fine scratches and some dirt; from far away the chips fade
  before they could flicker. Bare metal is only scratched and stained. No triangle, no picture. It is on the jaws, their housings, the fan, the steam boxes, the door, the shutter's foot and the fields on the floor. The jaws' plates, the housings' feet and the steam boxes have six sided bolts (18 triangles each).
- **The wall behind the title.** The hall's panel at this place is bare, because the machine hides it there. On the start screen a sheet of two triangles stands there, painted as the hall's other panels are (`wallPanel` in `vine-hall.js`: blue above, a white line, a dark green field with the duct's own arrows), with the picture's own light on it.
- **Second view** as below, on phones too; not once its eye would stand behind the shutter. It draws a quarter of the skin (`body.second`) and leaves out the vessel, the far wall of the film, pools of light and glass.
- **No strip.** The line under the plates shows the way, the second view the ceiling.
- **Cost** (`vine-speed.cjs`, 2026-12-29): 167,000 triangles at the most (158,000 before the fan and the bolts), 125,000 in the middle, 50 draw calls; with the second view (13% of the time) up to 214,000 and 74. A fan has about 3,000 (4,200 at most). Jaws and fans throw a shadow only within 4.6 units of the tip, where the light is (`duct.shade`): that pays for most of the new parts. The robot has 25,000 of them. 985 KB as served from this computer, not packed (hall 149, start 49, light 27, tiles 38). Since the shared hall came in: hall 308 KB in five pictures and its mirror 28, tiles 31; one drawing more at the start (the wall panel), triangles as before.
- **"Let go" comes at the first creak**, with a red edge, a second or more before the burst; to those who have let go a few times a little later, until they burst it again. The other words still wait 0.6 s.
- **Signals** (2026-12-29, after playing it as a newcomer). What closes has one language, on its line, its light and its floor: green = open, blinking amber = about to close, red = shut. No other lamp of the duct is green, amber or red (the ribs between are cyan and white). The colours are deeper than the kit's lamps (`SIGN`), or red comes out as pale orange. Steam is dense and stands on black plates; the door is of amber glass in an amber frame.
- **What it was that cost the seconds** is named: "Steam! Lost 4 seconds", Press, Fan, Door, "Sagged!" for a fold over a gap (`HIT`).
- **"Wait"** instead of "Keep holding" while the body is held and the thing ahead is shut or about to be (`shutAhead`): whoever held on ran into it. **At the little robot nothing swells**, so nobody bursts there for still holding on.
- **The last ten seconds** are said once ("10 seconds") and ticked, the last three higher; then "Time is up". A round that went wrong is a score all the same (`finished: true`), so it can be a first score or a best.
- **The same thing once more costs 2 s** (`AGAIN`) instead of 4 or 5: somebody who is still learning the fan is not robbed of the round by it. It hardly ever happens to the simulated people, so the table below stands.
- **Changed in the rules:** `BODIES[*].flat` (three chambers and bamboo are flatter than a round one, as on the project's page), the robot 0.39 high instead of 0.3.
- **Invented:** the table, the duct and all that is in it, the robot, the rescue, lengths, speeds, air, points, the drum inside the vessel, the clear film (the project's page shows black coated fabric; the hall's machine shows clear film so that the inside can be seen), the gauge on the robot's chest and its key.

Checks: `tools/play-tests/vine-browser.cjs`. Film: `vine-film.cjs`, one real round shown in four stretches.

**A game.** Lengths, speeds, air and points are invented for play. Never on the screen: a pressure, a length, a claim that the project's robot rescues anything or how strong it is.
What is the project's: new body comes out at the tip and what lies behind stays still; a black strap ties the inner end to a spool, and turning the spool takes the body back; three bodies (circular, three-partition,
stick-reinforced); the body can buckle while it is taken back. The test checks that `project-data.js` and `case-study-data.js` still say so.

## The round

| part | what one does | where the tension comes from | about |
|---|---|---|---|
| in | hold to grow, let go to stop | every thing has a rhythm of its own; the air rises while one grows, so each long push ends near a burst | 27 to 45 s |
| touch | the tip is at the little robot: reel once and the tip folds in round it | then the alarm: 3.4 s to the first beat | 0.5 s |
| out | reel; on the beat everything closes at once and a piece of roof comes down behind | the marked floor must be left before the beat; reeling lets the air out, so one must stop and blow: reel, blow, reel | 21 to 25 s |
| last dash | the shutter at the mouth comes down once, 4.1 s | under it: 500 points; too late: blow it up from below | |

What closes on the tip throws it back to clear ground on the side it came from (never into another thing or over a gap), 1 s without control (1.35 s on the way out). Folded in round the robot the tip cannot grow. So on the way out *grow* only blows the body up. A mistake takes seconds from the clock (90 s), never the round. The round ends out, on the clock, or under the roof.

## What the core gives

Contract as in README. `STEP` 1/120, `create({ seed, options: { body } })` with `'three'` (also the default), `'plain'`, `'bamboo'`; input `{ grow, reel }`, true while held, reeling wins. No `runOn`.
`result`: `{ ok, ended: 'out' | 'time' | 'roof', score, seconds, left, grabbed, share, near, hits, bursts, body }`.

**Axes.** One line: `s` = 0 at the mouth, growing inwards. A point (x, y, s) stands in three.js at **(x, y, -s)**; floor y = 0. The body fills 0..`state.tip`. Inside the duct is `SIZE.wide` 1.5 by `SIZE.high` 1.8.
Nothing in it moves higher than `SIZE.low` 1.15 except roof and shutter: the camera flies above it all.

`layout(seed)` (frozen, cached): `length` (35.0 to 39.6), `gates[]` (up to 15), `holes[]` (2 or 3), `pieces[]` (always 9). Gate `{ kind, a, b, index, piece }` stands from s = a to b. Gate 0 is always the shutter.
Hole `{ a, b, weak }`: a missing floor, across the whole width; `weak`: tiles that fall once the tip is on them.

| gate | build it so | `state.gates[i]`, and `openAt(state, i)` | tip going in or out | body lying in it |
|---|---|---|---|---|
| press | two padded jaws from the side walls, 0.5 long, 0.5 high, on rams | open 0.6 each side to nearly 0. openAt: half the way between them | thrown back, 5 s | closes on it: held up if the air is enough, else pinched |
| fan | ring across the duct (its top at y 1.2), hub at y 0.6, three blades 0.57 | `angle` in radians, one blade straight down at 0, 2.094, ... openAt: lowest blade tip | thrown back, 5 s | the blade leans on the body and the fan stands still |
| steam | slot in the wall, `side` 1 right, -1 left, at y 0.05 to 0.4 | shut up to 0.12: a hiss and wisps before; 1: the full jet | thrown back, 4 s, air up | warms it: the air rises (jets up to 4 m behind the tip) |
| door | slides in from the right wall, 1.15 high; a lamp line on the floor 3 m before it starts it | openAt: x of its free edge | waits until it opens again, 1.6 s; 5 s if caught in it | stays closed on the body behind the tip: that needs air from now on |
| shutter | full height, comes down from the ceiling at the mouth | openAt: height of the lower edge | on the way out only, once the tip is nearer than 7 m | lies on the body; enough air throws it up |

Every gate has `shut` 0..1 (smooth, for drawing), `warn` 0..1 (the last 0.9 s before it closes: lamps blink, jaws twitch back 0.03, steam hisses), `blocked`, `onBody`, `pinched`, `toShut`, `toOpen` (s).
Where something is on the body it stops there: `openAt` and `bodyAt` fit together, nothing cuts into anything. Lamps on a gate: white = free, amber blinking = `warn`, dark = shut. Shape says it too, never colour alone.

**The body.** `bodyAt(state, s, out)` gives `{ y, wide, tall }`: middle, half width, half height, with its sag over gaps, the squeeze of jaws and the air in it. About 480 rings at fixed s, 0.08 apart, 14 sides, drawn up to the tip, then a
rounded nose of eight rings that dips in at the middle. Texture along the body = s on the tube and **tip + distance inwards** on the nose: marks well out of the middle, roll over the rim and then lie still. That is the whole idea of
the machine, so it must be easy to see: a ring mark every 0.25 m, a number stencil every metre is not allowed (no lengths). Plain: smooth, warm white coated cloth. Three chambers: two seams along it and a slightly squarer
section. Bamboo: four rods in narrow sleeves. When `creak` rises the cloth goes tight and glossy and trembles (0.004 x creak); when `slack` rises it wrinkles; `kinked`: a sharp fold 1.2 m from the tip on the mouth's side.

**The spool.** `spool(state)`: radians, drum radius 0.25, twice the tip's way because the body runs back inside itself. The project's own machine stands at the mouth, outlet at s = 0, inside s -0.55 to 0 and below y 0.55
(`ctx.models.detail('vineRobot')`; the camera looks over it at the start). Turn a drawn drum with the black strap if the model's own does not turn alone.

**The little robot.** `toyAt(state)`: s. 0.3 high, tin, one round lamp for a face, two stub arms, no brand and no likeness to a known toy. Before: sits at the end wall, lamp swinging towards the tip, waves when the tip is within `SIGHT` 7 m. `taking`
0..1: the tip closes round it. After: it looks out of the folded tip to the mouth, holding on, ducks on each beat.

**The roof.** Down for s > `state.roof.s`; the marked piece is `roof.next` to `roof.s`; it falls at `state.beat.at`. `state.beat`: `n`, `last`, `at`, `period`. The mark: a bright line on floor and walls at `roof.next` and dust trickling
behind it, denser as the beat comes. Slabs fall in the last 0.12 s and lie as rubble no higher than `rubble(state, s)`, so the camera always looks over it. What falls within 0.7 m of the camera is dust and shake only.

**Also:** `phase` in, touch, out, done; `act` grow, reel, rest (what really happens); `air` 0..1; `want` [low, high]: the good range right now. It moves: up before a gap, up and into the creak for Plain with the load on a wide gap; on the way out it does not ask for air against the beat, because what the beat shuts opens by itself after 0.6 s; `creak`, `slack` 0..1; `droop`; `stuck` null or pinch, lip, kink, shut; `stun` s without control;
`many` 1..5 the chain; `pieceIn`, `pieceOut`; `left`; `hits`, `near`; `holes[i]` `{ gone, crack }` (crack -1, then seconds up to `CRACK` 1.75); `cue(state)` a word of help or ''. Interpolate `view(state)`:
places in `VIEW`, then shut and angle for each gate; `angles` = the places `VIEW.gates + 2 * i + 1`. In `draw` make `const now = between(state, view)` and give **now** to `bodyAt`, `openAt`, `rubble`, `spool`, `toyAt`, `camera` and `inset`:
with the raw state the camera steps against the picture.

## Cameras

`camera(state, aspect)` returns `{ x, y, s, tx, ty, ts, fov }`: 1.5 m behind the tip, 1.3 high, looking 1.25 m past it (upright phone: 1.75 behind, 1.75 past). The tip stands a little below the middle, the next 7 m rise above it. `aspect` and `fov` are those
of the **free** picture (`hud.free()`); with `stage.centered = true` the whole canvas needs `2 * atan(tan(fov / 2) * canvasHeight / freeHeight)`. Smooth only x and y and what a knock does (0.12 s); s follows the tip exactly, or the still body seems to slide.
After the grab it swings over the tip in 0.9 s (`state.turn`) and looks to the mouth: warm arcade light at the end of the dark, the body lying ahead like a rail, the little robot seen from behind. Reduced motion: use turn 0, then 1, and no shake.

**Second view.** `inset(state)` gives a pose (and `kind`, `gate`) or null. `pinch`: beside the thing that holds the body, looking down on it. `roof`: from before the tip back at the little robot's face and the falling roof. Draw it in `render()`
with scissor and viewport, 16:10, in and out in 0.15 s (place and frame: above). It opens 5 to 8 times in a round, for 13 to 23% of the time.

**The strip** (centre of the deck, `hud.custom`, `role="img"`, 360 x 44 px, on a phone the full width x 40): the duct from the side, mouth left. The body as a line up to the tip, floor with its gaps, a small pair of jaws for each gate that opens and closes with
`shut`, thin and flashing white where `pinched`, the little robot, hatched roof from `roof.s`, blinking hatch from `roof.next`.

## Controls

| | computer | phone |
|---|---|---|
| grow | hold Space, Up or W; the green button; or hold on the picture | right thumb: the green button; or hold anywhere on the picture |
| reel | hold Down, S or Left Shift; or pull back while holding on the picture (more than 40 px down) | left thumb: the dark button; or pull back while holding |
| air | the ring, no figures, `gauge.band(state.want)`, words Soft, Good, Tight | a bar above the buttons |

`hud.button` with `hold: true` for both (`main` for Grow, `second` for Reel). After the grab Grow is called "Pump": it does not grow any more. A finger that began on the picture stays the play's (`claim`).
Display: `{ big: score, plate: ['In', '46%'], glass: '1:19 left' }`. `lamps` Way: `(pieceIn + 8 - pieceOut) / 18`, the nine pieces in and the nine out.
**The bodies are `modes`** (each its own best score), the first is the one for newcomers:

| value | label | line (14 words at most) | in play |
|---|---|---|---|
| three | Triple, "Steady" (three chambers) | Hold to grow. Get in, grab it, get out. | in the middle |
| plain | Plain, "Quick, soft" | Quicker but soft: everything holds it. Hold to grow, grab it, get out. | 7% faster; pinched sooner, sags more |
| bamboo | Bamboo, "Stiff, slow" | Stiff but slower: hard to pinch. Hold to grow, grab it, get out. | 2% slower; crosses gaps and holds jaws with little air |

## What is heard and said

Voices that run on: the air (noise, band 500 to 1800 Hz with `speed` while growing), the creak (two detuned saws through a narrow band, gain and rate with `creak`; the ear must have the burst 0.8 s before it), the spool (a dull ratchet tick each 0.35 rad), the
fans (soft beat per blade, by distance to the tip). On the way out a low siren far away, and **the beat in the ear before the eye: two ticks 0.9 and 0.45 s before `beat.at`, then the thump.**

| event | more in it | sound | picture | flash (tone) |
|---|---|---|---|---|
| piece | piece, points, many | good, rate 1 + 0.06 x (many - 1) | lamp | |
| close | by, s, points | good, rate 1.26 | sparks at s, the camera gives a little for 0.15 s (never slow the rules) | press: Close one. fan: Between the blades. steam: Just in time. door: Under the wire. floor: Off in time. gap: Just over. roof: Right behind you. shutter: Last gap! (good) |
| hit | by, gate or hole, seconds, to | dull knock by kind; fold: cloth flop | the tip snaps back to `to`, clock shakes | Press! Lost 5 seconds (miss), `hit: true` |
| burst | seconds, to | pop and a long pfff | the body falls flat, then fills in 1.3 s | Burst! Lost 6 seconds (miss), `hit: true` |
| pinch, free | gate, s | rubber squeak, by distance; free: a pop | strip, second view | |
| creak, kink, stuck | stuck: by | creak voice; kink: a short crumple; stuck: soft bump | as above | creak: Let go, at once (miss); else `cue(state)` if it stands for 0.6 s |
| door, shutter, shut | gate, s | motor; shut: clunk | lamps | shutter: Shutter! (good) |
| crack, floor, land | hole, s | cracking in three steps; tiles falling away; a soft pat | tiles tilt, dust | |
| touch, grab | grab: points | bell; grab: good, then the siren | the lamp of the little robot turns green-white | Now reel; Got it. Run! (good) |
| beat | from, to | thump, louder the nearer | all closes, slabs, shake 0.02 for 0.3 s | |
| home, lost | by | best or end | `linger` 1.4. out: it hops out into the light. roof: dust, then its lamp blinks on in the rubble. time: the light goes out, one small lamp waves | |

Result words: out: "Out in time, with the robot." roof: "The roof was faster. Stay ahead of it." time with it: "Time is up, so close to the way out." without it: "Time is up. The robot is still in there." Nobody is hurt, the little robot is always there again.

## The look

Dark painted steel duct, ribs each 1.2 m, so speed can be read. Three lights that travel: a lamp on the tip (reaches 7 m, `SIGHT`), warm light from the mouth, and on the way out one slow turning alarm light. Small lamps on the gates are emissive only. The arcade's
colours come in through gaps in the wall: thin lines of cyan and amber, no light source each. Floor gaps open into a dark shaft with one far light 3 m down. The duct goes on 1 m past the first rubble (`roof.s` starts at `length` + 2.6). The part before the mouth (s 0 to -2)
is a clean arcade floor. Ribs, jaws, blades, tiles and slabs as instances: aim for 40 draw calls (twice that while the second view is open).

## The first ten seconds

The card says what to do; behind it the bot grows through the first press. 0 s: the tip lies in the picture, `cue` says "Hold to grow". Held: the body comes out of itself at once, marks roll over the rim, the gauge climbs. 3.5 m on stands the first press, slow and alone (closed 0.75 s of 3.3).
Through it: bell, first lamp, 60 points, for nine beginners in ten within 5 to 7 s. Then comes a gap or a fan, never a second new thing at once.

## Tuned with simulated people

`PLAYERS` and `player(traits)` in the core: they see everything late, misjudge the moment, lose the thread now and then, and are a little wrong about the air. The words in the comment there say what each trait is. 60 ducts each, body `three` (others in brackets: plain, bamboo):

| | beginner | hesitant | reckless | good | bot(1) |
|---|---|---|---|---|---|
| takes the little robot | 100% (98, 100) | 100% (98, 100) | 100% | 100% | 100% |
| gets out with it | 58% (50, 72) | 10% (8, 13) | 25% (7, 37) | 97% (97, 100) | 100% (98, 100) |
| score | 8900 | 5600 | 6800 | 14300 | 14800 |
| length of the round | 60 s | 67 s | 52 s | 49 s | 48 s |
| near misses | 2.9 | 2.5 | 4.0 | 3.2 | 3.5 |
| knocks, bursts | 1.3, 0.2 | 1.6, 0.2 | 1.6, 1.0 | 0.1, 0 | 0.1, 0 |
| first piece, nine in ten before | 5.1 s | 6.6 s | 3.7 s | 3.7 s | 3.6 s |

Something happens (a thing passed, a near miss, a knock, a close beat) every 1.6 s in the middle. The beat that came nearest left a beginner 0.6 m, a good player 2.3 m.
**The bodies** (40 ducts, 3 days each; ducts on which each was the best, plain / three / bamboo): beginner 14 / 15 / 11, hesitant 8 / 15 / 17, good 18 / 13 / 9. The mean scores of the three are within about 4% of each other for a good player and for a beginner.
**Habits** that do not look at the duct: 48 ways in and 47 ways out on 12 ducts, the best four of each together on 36 others. The best pair gets out on 36% (three), 39% (plain), 42% (bamboo) and scores 5600 to 6900:
it rides the air gauge near the creak and blows round every beat, never looking at a gate. After a good way in the best blind way out saves 50%, 42%, 75%, so **with bamboo the way out is close to a metronome**. One trait of `good` at a time, 60 ducts: how much time to spare (-0.2 to 0.4 s) and how full to blow (0.62 to 0.97) both have their best in the middle
(14700 at 0 s, 14500 at 0.92), with 12600 and 13300, 11900 and 13200 at the ends. Never blowing the body up on the way out: 12200. Not stopping for the beat: 12700.
**Every duct can be done**: seeds 1 to 600 with each body by hands with 0.25 s reaction that judge time exactly (24 kinds of hand; at most four had to be tried). The test repeats 60.
**Warnings**: at every step of 150 rounds by ten kinds of hand each closing, the marked roof, the creak before a burst, the wrinkles before a fold and the cracks came at least 0.8 s before.
**One mistake is one mistake**: no knock lands in another thing, and fewer than one in five comes right after another. When the body is held at a gap, by a thing on the way in, or by the shutter, the gauge shows too little air, not "Good".

## Weak spots, and what is not checked

- No person who does not know it has played it. The numbers come from our own model of a player.
- Beginners stand still 41% of the time, good players 30%. The jaws, fans and the air must make waiting worth watching. If it drags: shorter `period` in `layout`.
- The clock hardly presses a good player (40 s left): for them it is points, 60 for each second. `TIME` 75 would press everybody and cost beginners the rescue more often.
- The hesitant one nearly always gets the little robot and seldom gets out with it. `ROOF.ask[0]` smaller (0.3) helps them.
- Falling into a gap is in the rules but almost nobody does it: only Plain, stopping over a wide one. A gap asks little on the way in; on the way out, with the load on the tip, it asks for a full breath.
- The table on which the duct stands is only seen before and after a round. No real phone has shown it yet.

**What a second look changed (29 December).** Somebody who did as the words said stood 25 s before an open press, because "Wait" outlasted it: now "Now" follows. "Burst" says at the first time that it was too much air. Who held Reel and was told "Pump it up" pressed Grow as well, and nothing happened: the button pressed last counts now. The plate said 39% where the result said 77%: both say the way that is gone.
