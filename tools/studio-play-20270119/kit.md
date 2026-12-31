# STRING THEORY: building the kit guitar (2026-12-29)

The owner asked: the guitar can be played only once it has been put together; games are easy to understand and hard to win. Everything else here is our own choice and can be changed.

| file | what |
|---|---|
| `play/20270204/kit-core.js` | the rules, the guitar that comes out of them, the simulated players and the bot. No THREE, no page. 16.5 KB gzip |
| `play/20270204/kit-parts.js` | which parts of the published package belong together, bench places for both layouts, seats, ways in, holes, pivots, camera boxes. Numbers only. 5.9 KB gzip |
| `play/20270204/kit-set.js` | the scene drawn from those numbers: pieces, screws, bags, leads, strings, bench, dials, the light at a seat |
| `play/20270204/kit-bench.js` | the building game in the frame: input, light, camera, words, the end of it |
| `play/20270204/kit-voice.js` | the sound of every grip, and how the finished guitar tells the guitar's voice what it is like |
| `play/20270204/kit-keep.js` | the guitar one has built, kept in this browser |
| `play/20270204/education.js` | joins building and playing: the lock, the three games, the way back |
| `tools/play-tests/kit-browser.cjs` | `[lock\|visit\|again\|left\|calm\|dials\|layout\|all]`: the joined game in Chrome, see Tests |
| `tools/play-tests/kit-voice.test.mjs` | 7 tests of the sound, by measuring |
| `tools/play-tests/kit-eyes.cjs` | `[mouse\|touch\|side\|small\|all] [seeds]`: from the start screen to the first chord by eye, with real mouse and touch events; `SHOTS=<folder>` keeps pictures |
| `tools/studio-play-20270119/kit-film.cjs`, `kit-speed.cjs` | a film with sound of a whole build, or with `SHORT=1` of parts of it and the playing; the gaps between frames for each step |
| `tools/studio-play-20270119/kit-shoot.cjs` | `<folder> [wide\|tall\|both] [names]`: pictures at chosen moments, with draw calls, triangles and the frame's layout check |
| `tools/studio-play-20270119/kit-pack.mjs`, `kit-clear.mjs` | read the package in node; carry every piece along its way through the package's own triangles (exit 1 if anything is cut) |
| `tools/play-tests/kit-core.test.mjs`, `kit-parts.test.mjs` | 18 and 5 tests |
| `tools/play-tests/kit-people.mjs` | `[runs] [detail]`: the table of players below |
| `tools/play-tests/kit-hands.cjs` | `[mouse\|thumb\|keys\|small\|low\|desk\|all] [seed]`: whole builds in Chrome, through the page's own pointers and keys |

## What a visitor does

One bright bench, the blue body in the middle, eight pieces and seven packets around it. The clock starts with the first grip. Every go deals the pieces and packets anew.

| step | what | how it can go wrong |
|---|---|---|
| 1 | neck pickup to the pickguard, two screws with springs | wrong packet; height off the level |
| 2 | bridge pickup to the bridge, three screws with springs | the wrong way round it does not seat; height |
| A | pickguard to the body, five screws | too early; loose; stripped |
| B | bridge to the body, four screws | tightened before all of them are started, the plate pulls askew |
| C | control panel to the pickguard, two screws | loose; stripped |
| D | output jack, one nut | loose; stripped |
| leads | three plugs into three sockets, by color | white into yellow is refused; the two yellow ones can be swapped; half in looks right and stays silent |
| E | cover, two screws | before the leads: "Leads first" |
| neck | the neck into its pocket | nothing: no screws are published, so none are shown |
| strings | six, thick to thin, saddle to nut to own post | wrong post |
| tune | six keys, by ear and needle | flat, sharp, or it breaks |

How many screws a packet holds is what the published model draws, no fact about the kit; the screen never names a number.

The order is the published one, but only what really depends on something is held (`NEEDS`): the neck may go on first, the jack before the panel. The plate under the clock always names the published next step.

**What is refused, and what is not.** A wrong grip costs 3 s and says why in two or three words: Pickup first, Pickguard first, Bridge first, Controls first, Jack first, Leads first, Wrong packet, Not there, Wrong color, Wrong post (2 s). "Turn it" and "Wrong way round" cost only the time they take. A loose screw, a crooked pickup, swapped yellow leads, a half pushed plug and a string left flat are **not** pointed out: they are paid for at the end, and heard when the guitar is played.

**Fastening.** Hold, let go in the green. A screw runs from 0 (standing in its hole) to 1 (tight): from 0.90 it holds, at 1.14 the thread goes and a new screw is brought (0.8 s). Let go before 0.90 it is loose; pressed again it is tightened. The nut is the same. The green is 0.13 to 0.21 s wide, depending on the screw. The four bridge screws must all be started (0.16) before one passes 0.45, or the plate shifts (2 s). Spring screws have no end: the level asks for 0.60, plus or minus 0.055, and they can be turned back.

**Tuning.** A plucked string sounds for 3.4 s; the needle only moves while it does. In tune is within 5 cents, for 0.2 s. The gears have 9 cents of play, so turning back does nothing at first. The thick string breaks at +160 cents, the thin at +110 (2 s and a new string).

**A clean streak** makes the driver up to a sixth faster (after 15 good grips); a mistake ends it. This is where a very good go is won.

All times, windows and prices are chosen for play. None of them says anything about the real kit.

### Input, each alone

| | mouse | one thumb | keys |
|---|---|---|---|
| take and put | press, drag, let go; or click it, then click its place | the same | arrows choose, Enter takes, arrows choose the place, Enter puts |
| | the piece is judged where its light is **seen**; near enough it hangs right over the seat and the plate says Let go, or Turn it | the same, with a wider reach | the first arrow marks what the step asks for |
| turn a quarter | wheel or Space while dragging | tap on the piece, or the large button | Space |
| drive | hold on the screw | hold on the screw or the large button | hold Space; arrows choose another screw |
| plug | drag it onto the socket, then push it on or hold the button until it clicks | the same | Enter, left and right, Enter, hold Space |
| string | drag the blue end from the bridge to the post; a press further along takes nothing and says where to start | anywhere on the screen: the thumb goes 96 mm of bench for the whole length, so the neck runs by under it, and where it rests the end rests | arrow along the neck, stop by stop, Enter |
| tune | press a key and move up or down, or the wheel | press and move; Pluck and Next as buttons | up and down, longer is faster; Space plucks, Enter goes on |

**Where something is, and where it is seen** (`seenAt`, `eye` in the input). The bench is looked at from in front, and a seat on a plate that lies on its bars is up to 45 mm nearer to the eye than the bench under it. The pointer is measured on the bench, so on a phone a pickup laid exactly on its light was that far away from its seat for the rules, and flew back without a word. Now the page says where the eye is, and every distance (what is under the pointer, the seat, the packet's part) is taken where the thing is seen. Without an `eye` nothing changes; the simulated players of `kit-people.mjs` need none. A finger that lifts keeps a finger's reach (it had a mouse's on the one step that counts).

**A string on a phone** is counted on the glass from where the thumb was laid down. It used to be measured through the picture, which rides along with the end: a thumb that went 40 px and then rested carried the end past the head.

**A key** turns with the hand's way on the screen, each pixel once. It used to count twice at 60 pictures a second and not always at 144.

**What is said about a miss.** Closer; Onto the blue mark; Onto mark A; Onto its socket; Not at the post yet; Start at the bridge. None of them costs anything. What was left loose, crooked, swapped or half in is still nobody's business until the end.

Two controls at most stand on the screen. No letter keys, nothing to learn by heart. Nothing in the rules flashes or shakes; under reduced motion the camera cuts instead of moving and the finished guitar does not float up.

## Time, score, target

The score is one figure: the time used, plus the seconds added on the way, plus what was left undone.

| left undone at the end | added |
|---|---|
| a loose screw or nut | 2 s |
| a lead that does not carry | 5 s |
| a pickup's end off the level | 1 s each |
| a string out of tune | 1 s for every 8 cents beyond the 5, 6 s at most |

`state.score` is whole and larger is better, as the frame wants: 6000 less ten for each second. `figure(score)` gives it back as `1:14.2`. A bench is closed after ten minutes.

**One plain target instead of medals: 1:20.** Three medals would need three times explained; "Beat 1:20" is one line on the tile. It was set from the players below: no middling go reaches it, about a third of the good ones do (few by mouse, most by thumb), nearly every one of the best does.

### Simulated players

60 goes each, `node tools/play-tests/kit-people.mjs 60 detail`. These are models of players (thinking and searching time, Fitts' law for the hand, spread of letting go, slips), **not people**: they show that the rules hang together and roughly where the times lie, no more. Nobody has played it yet.

| player | with | median (fastest tenth, slowest tenth) | under 1:20 | wrong grips | stripped | with a silent lead | nothing left undone |
|---|---|---|---|---|---|---|---|
| newcomer | keys | 207 s (188, 228) | 0 % | 2.0 | 6.3 | 53 % | 0 % |
| | mouse | 198 s (184, 214) | 0 % | 2.2 | 6.9 | 63 % | 2 % |
| | thumb | 180 s (162, 198) | 0 % | 2.2 | 6.5 | 37 % | 0 % |
| middling | keys | 118 s (108, 132) | 0 % | 0.8 | 2.8 | 27 % | 8 % |
| | mouse | 117 s (110, 126) | 0 % | 0.6 | 3.2 | 22 % | 32 % |
| | thumb | 106 s (100, 118) | 0 % | 0.8 | 2.8 | 18 % | 35 % |
| good | keys | 83 s (78, 88) | 28 % | 0.6 | 1.5 | 7 % | 47 % |
| | mouse | 84 s (81, 90) | 5 % | 0.2 | 1.3 | 8 % | 63 % |
| | thumb | 78 s (75, 84) | 75 % | 0.2 | 1.3 | 2 % | 62 % |
| the best | keys | 65 s (63, 69) | 97 % | 0.3 | 0.4 | 0 % | 85 % |
| | mouse | 66 s (65, 69) | 100 % | 0 | 0.4 | 0 % | 90 % |
| | thumb | 64 s (62, 66) | 100 % | 0 | 0.4 | 0 % | 88 % |

Everybody finished every go. No string broke in any of them. A good player's thumb is 6 s quicker than mouse and keys (the mouse is aimed at each screw, a thumb has the large button); the target is not adjusted for it. If real players say the same, `TARGET` is one number.

Where a good player's time goes, seconds by mouse: 1: 5.6, 2: 8.0, A 10.4, B 10.5, C 6.7, D 5.4, leads 6.1, E 6.8, neck 1.8, strings 10.0, tune 11.8.

Through the page itself in Chrome (`kit-hands.cjs`, skill 0.8, the simulated hand sends pointers and keys, the page finds out what was meant): mouse 74.0 s and 75.0 s, thumb at 390x844 73.0 s, keys 76.3 s, all built, the point under the pointer and the point in the rules the same (while the pointer was inside the window), no button in the way of a grip. By eye, with real events (`kit-eyes.cjs`): mouse 70 s, thumb at 390x844 84 s, at 360x640 79 s; no mistake called, the chord is heard. The clock is the game's own and moved by hand, so the loaded computer does not matter here.

## The guitar that comes out

`guitarOf(state)` (also `result.guitar`, and in the event `strum`) is plain data:

| field | meaning | meant to be heard as |
|---|---|---|
| `cents` [6] | how far each string is off, thick one first | the string sounds that much flat or sharp |
| `lever` { bridge, neck } | which pickup the lever's two sockets really hear; null: that lead never clicked | swapped leads: the lever works the other way round; null: silent there |
| `out` | whether the jack carries | false: nothing at all through the pedals; the strings alone, very soft |
| `level` { front, rear } | how loud each pickup is, 1 is right, 0.25 to 1.15 | a low pickup is quieter |
| `lean` { front, rear } | louder under the thick or the thin strings | small |
| `rattle` | loose screws in pickguard, panel and cover | a short buzz on a hard stroke |
| `slip` | from loose bridge screws, 6 cents each | the pitch sinks that far when struck |
| `crackle` | a loose nut on the jack | now and then a crackle |
| `plugs`, `screws` | everything as it was left | for putting it right |

`soundOfKit(guitar)` turns the leads into what each of the lever's three places lets through. `faults(guitar)` names what is not right. How each of them reaches the ear stands under The sound.

A string that breaks while tuning comes back as a new one and can be put on again, so a guitar is always whole at the end; it may be badly out of tune.

**Putting it right.** `create({ options: { guitar } })` opens the bench with that guitar on it and leads through its faults only, one after the other, then a strum. It counts for no best (score 0). With `all: true` (Tune again) every string is gone through once more, in tune or not: one that is right needs a pluck and Next.

## Built once, kept

**Decision: the guitar stays built in this browser, with its own tuning and its faults, until it is built again.** The wish is that one builds first and then plays. It is not that one builds before every visit: whoever has built it has earned Free play and Follow the lights, and their own guitar waiting there is the reward. Without a stored guitar both tiles stand locked with "Build it first". `Build it` stays the first tile, always there, always for the best time, and a new guitar replaces the old one only when it is finished. If the storage is closed (private window), it holds for the visit. The entry is `kw-arcade-kit`, kept by `kit-keep.js`; the pedals (branch `play-pedals`) keep `kw-arcade-pedals` the same way.

What is stored: the record above, about 450 bytes, no name, nothing sent. `readGuitar(text)` takes it back and returns null for anything that is not such a guitar (lengths, ranges, colors, two plugs in one socket; tested).

After the strum the result has Play it first, Build again second. While one plays, Tune again (with this guitar's faults, if it has any, first) and Build again stand beside the tools, on a phone in the deck under the name of the note.

## The pieces and the way in

Everything is in the package's own axes: `U` = 0.0028 units for a millimetre of the drawing, x from the bridge to the nut, y across, z out of the front. The body never moves; the bench is at z = -22.2.

| piece | goes to | way in |
|---|---|---|
| neck pickup | pickguard on two bars | from beside, under the plate, up into its opening |
| bridge pickup | bridge on two bars | the same |
| pickguard, bridge, panel, neck | body, pickguard | straight down |
| jack | pickguard | from beside, under the plate, up through the hole; the nut from above |
| cover | pickguard | the guitar is lifted 33.4 mm, the cover goes under it, the guitar is set down on it |
| screws | their holes | from above, turned about their own axis |
| plugs | sockets | from the side, 8 mm from the mouth to the click |

The cover has two posts for its screws that would run through the controls if it were pushed in along the bench; hence the lift. The three sockets hang on short leads under the panel; while it goes in they are held in by up to 13 mm (`tuck`), or they would touch the pickguard's opening. `kit-clear.mjs` carries all of it, 41 ways, triangle against triangle: nothing is cut, also not in the other allowed orders. The lowest point is the bench itself (the cover, 0 mm).

Facts from the package that shaped the rules: both pickup leads are drawn yellow and only the jack's is white, so color alone cannot tell the two apart. Each end carries a mark, 1, 2 and D; **these marks are the interface's, no such mark is on the kit.** The neck pickup looks exactly the same after half a turn, so it seats both ways round; the bridge pickup does not.

What turns: each screw about its hole; the knobs `volume` and `tone` about z through (90, -88) and (30, -88); the lever about y through (126.4, -88, 20.5), as in `guitar-map.js`; each key about its shaft at z = 2.1. The six keys are one mesh in the package and are split into six when it is loaded.

**Ours, and plain:** the bench top, the grid mat, two bars, a screwdriver, the coil of strings. Without them there is nothing to work on. No brand, no lettering but the packets' letters.

### Two benches

The computer's bench lies along the screen; the upright phone's is another one, turned by a quarter, with the packets in a row at the lower edge where a thumb reaches them. The guitar's own numbers stay the same (`BENCHES`). Eight camera boxes for each (`LOOKS`): bench, pickguard, a plate on its bars, bridge, leads, strings, head, whole. The camera changes only between steps; nothing is taken during the 0.35 s it needs.

## Weight

| at 1440x900, shadow pass included | draw calls | triangles |
|---|---|---|
| start | 117 | 147,062 |
| a part on its way | 119 | 174,124 |
| screws | 78 to 85 | 97,978 to 130,394 |
| leads | 111 | 148,866 |
| strings | 89 | 166,332 |
| tuning | 66 | 103,054 |
| finished | 92 | 168,092 |

The same moments at 390x844: 65 to 119 calls, 102,300 to 174,124 triangles. Under the other plays' limits (120 and 250,000), at the bench only just.

How it gets there (`kit-set.js`): the package is loaded once, as `ctx.models.detail('education')`, the file the play already loads today, so the build adds no model to the wire (it is 404,858 bytes gzip). The 28 parts of the tour's workshop (printer, laser, stock) are dropped at once. Each piece is joined to one mesh per finish. The screws of a packet are one instanced mesh, the seven bags four (all seven show the first bag's film and folds; the package's differ a little in their folds). When the strings go on, everything that no longer moves is joined, one mesh per finish, and this is the guitar that is played afterwards; Build again takes it apart. All bench things are made in the browser.

To go lower: join the neck, whose frets, dots and nut are still several finishes, or let the small screws cast no shadow.

## The scene

`kit-set.js` draws a state of the rules, `kit-bench.js` holds its light, camera and words. The bench has a scene of its own; the guitar one plays afterwards is in the frame's scene as before.

- **Light.** One lamp from the upper left with a soft shadow (the shadow map follows the camera, so the edge is as soft near as far), very little fill, and an environment made in the browser: dim walls, a dark band all round, three white tubes and two pale yellow ones overhead. The dark band is what makes the chrome look like chrome. Metal takes that room by a strength of its own (`shine` in `guitar-light.js`, shared with FRET NOT; see guitar.md, "The light").
- **Contact.** Each part has a soft dark patch where it lies on the bench (`shade()`, one draw for all); it goes paler and wider as the part is lifted and is written again only when the part has moved.
- **Bench.** A wooden top and a blue-grey cutting mat, no figures on the mat. The mat is painted in the browser. The wood is the shared surface `bench-wood` (155 KB, 31 KB on phones), an AI generated picture (Nano Banana 3 through Higgsfield, December 2026), greyed and kept dark enough that the white time over it reads as before (contrast 1.9 to 2.0 at the weakest places, before and after).
- **A part in the hand** comes up along the line from the eye to the pointer, up to 250 mm over the bench, so it is large and near and still exactly under the pointer; it comes down as it nears its seat. The seat answers with a blue glow of the part's own shape.
- **What moves:** screws turn as they sink, the driver with them, springs press together with the height that is set, plugs travel their last 8 mm, a string hangs slack and is straight at pitch (`string()`), keys turn, the guitar is lifted for the cover.
- **Camera.** Each step has a box (`LOOKS`); the nearest place from which the whole box is inside the free part of the window is computed (`frameOf`), and a critically damped spring goes there. One never turns the view.
- **The end.** The last string in tune, the guitar comes up off the bench and turns its face to the eye, light runs over the chrome, a chord rings by itself after 1.75 s or at once with Strum; then the result, the guitar beside it.

## The interface

Version A, the frame's own parts. The clock is the large figure; under it the step on a blue plate and two or three words on a dark one; a bar of eleven; a red mark in the bar for every mistake. `CLEAR` keeps the picture free of it. A phone's deck is 112 px high (102 on a short one) in place of 292.

`kit-tip`, one line at the lower left (on a phone in the deck): how to do it while no button stands there, "Drag it to its place". On a computer only until one has done it once.

## The sound

Every grip has a word of its own in `WORDS` (`kit-voice.js`), made with the frame's `tone` and `noise`: plastic, steel on steel, a thread that bites and climbs as the screw tightens, springs, a plug, the bag, a stripped thread, a snapped string. All are `kit-...` cues of `ctx.audio`; nothing is recorded.

**Strings are the guitar's own voice.** Three small additions to `guitar-dsp.js`, silent for both guitars unless told:

| event `setup` | |
|---|---|
| `cents` [6] | each string so far off, also while it sounds: this is the string that rises while it is wound |
| `heard` [3][2] | what each of the lever's three places lets through, bridge and neck; 0 is silent |
| `lean` [2][6] | each pickup louder or softer under each string |
| `slip` | cents a hard stroke pulls every string flat, for good (loose bridge screws) |

A guitar with nothing wrong sounds sample for sample as the voice does without a `setup` (tested), and FRET NOT never sends one. `setupOf(guitar)` makes it from the kept record. Rattle and crackle are cues beside the string, at strokes over 0.45.

Nobody here can hear. What is known is measured (`kit-voice.test.mjs`): pitch within 1 cent of what was asked, a rise from -60 to 0 cents followed under a ringing string, all six strings in the closing chord more than 12 dB over what lies beside them, silence with a lead out, the lever the other way round with swapped leads, no single voice of a bench sound over 0.55 and none longer than a second.

## Joining the two games

`education.js` makes both and lets one of them have the frame. The guitar's file is unchanged: it gets a `ctx` of its own that is deaf, and whose runner is null, while one builds. The letters over its frets and, once the two branches are one, the pedal board are away while one builds (`hooks.board`, if there is one). Between two games the frame draws the new one with the last one's state for a moment; both sides look at `state.packets` first.

The lock is in the list of modes itself: `modes.find` does not give out `free` or `lights` until a guitar is kept, so tile, keys, address and the frame's own `mode()` all stop at the same place. The two tiles stay in the row, `aria-disabled`, with "Build it first"; a press says why.

The guitar's own browser tests run for this guitar through `tools/play-tests/kit-guitar.cjs`, which puts a built one into the store. For other tests that want to play at once: `const { good, keep } = require('./kit-browser.cjs')`, then `lab.open('play=education...', size, keep(await good()))`.

## Tests

| | |
|---|---|
| `node --test tools/play-tests/kit-core.test.mjs kit-parts.test.mjs kit-voice.test.mjs` | rules, places, sound |
| `kit-hands.cjs all` | whole builds through the page: mouse at 1440x900 and 1024x768, thumb at 390x844, 360x640 and 844x390, keys at 1280x720 |
| `kit-browser.cjs lock` | nobody gets past the lock; what is no guitar opens nothing |
| `kit-browser.cjs visit [mouse\|thumb\|keys]` | from the start screen to the first strum on one's own guitar with one device alone |
| `kit-browser.cjs again` | Tune again, back, Build again, at four sizes; the two buttons lie over no fret |
| `kit-browser.cjs dials [sizes]` | the dial at every screw and every key of a whole build stands in the window, under no button and no plate, at six sizes |
| `kit-guitar.cjs [part]` | the guitar's own browser tests on the guitar one has built |
| `kit-browser.cjs left` | four visits: no listener, style sheet, DOM or memory more than after the first; only `kw-arcade-...` in the store |
| `kit-browser.cjs calm` | reduced motion |
| `kit-browser.cjs layout [sizes]` | every state at 1440x900, 1280x720, 1024x768, 390x844, 360x640, 844x390: the frame's layout check, at most 120 draw calls and 250,000 triangles. `SHOTS=<folder>` keeps the pictures, `STATES=a,b` only some |

## Speed

`kit-speed.cjs`: a whole build in real time by the simulated player, the gaps between frames, step by step. One computer, with the other jobs running on it, so these are upper bounds and no promise.

| | middle gap | 95 of 100 under | longest |
|---|---|---|---|
| 1440x900 | 6.9 ms | 7.0 ms | 42 to 146 ms, another place each run |
| 390x844, processor held back four times | 7 to 14 ms | 28 to 48 ms | 104 to 243 ms |

The longest one that belongs to the game itself is the moment the neck is on and everything that no longer moves is joined: 42 ms at most on the computer, 90 to 139 ms on the held back one. No real phone was tried.

## Open

- Not tried by a person and not heard by one.
- A thumb is a little quicker than mouse and keys (above).
- The bench closes after ten minutes also under somebody who still works at it; the simulated newcomers need half of that.
- With the jack's lead half in, the clean strings are heard softly by themselves, and through Blues, Rock, Metal, Fuzz, Overdrive and Distortion nothing at all. That is the rule (what was left half in is heard), but a visitor who has skipped the result may think the sound is off.
- If the shape of the phone changes in the middle of a go, the bench cannot be dealt anew: the running go keeps its layout.
- `assets/play/20270127/kit/build.webp` (the tile's picture) needs a rule in `vercel.json` like the one for `/assets/play/20270119/`.
