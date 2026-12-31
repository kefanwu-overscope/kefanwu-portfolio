# The interface of the games

Version A for thirteen games, version B for POOL SNIPER (`pool-interface.md`). Chosen by the owner on 28 December 2026.
The frame draws every screen: loading, start, the game playing itself, 3-2-1, playing, pause, result, out of order. A game says what stands
in them and asks for controls. `README.md` is the rest of the contract (rules, picture, sound, tests).

See it: serve the checkout, open `tools/studio-play-20270119/look/interface.html`. It lists every game and state over still pictures;
`?game=weld&state=course` is one run with working buttons. **`look/interface.js` holds, for each game, the very calls that make its
picture. Copy them from there.**

## 1. Taking it over, step by step

The calls of the old deck still work (`button`, `switch`, `slider`, `gauge`, `lamps`, `custom`, `flash`, `display`), so an untouched game
runs. What is left to do in a finished game is small:

1. **Merge the frame.** Out of your file: every rule for `.play-deck`, `.play-slot`, `.play-display`, `.play-button`, `.play-marquee` and for
   `--u`. None of these exist any more. `hud.deck()` and `hud.sign()` do nothing: remove them.
2. **Say the picture's middle again.** The free part is much larger, and different before, during and after the game. With `stage.centered`
   the frame moves the middle of the picture there softly by itself. Otherwise ask `hud.free()` or `ctx.fit` in `resize` and in `draw`
   (it is a cheap call), and never keep the rectangle of the start screen for the game. Where nothing stands: part 4.
3. **`display(state)`**: `{ big, plate: [word, figure], glass }` in place of `{ big, up, down }` (which is still understood). Part 3. A race says it once a frame in `draw`
   with `hud.parts` instead (part 6). **One or the other in a mode, never both**: `display` writes the whole corner, also what it leaves out.
4. **Own elements** for which there is now a part (chords, notes, the strip along the neck, a map, a ring, what is wanted, the seam): take the
   part, delete yours. An element that stays yours goes in with `hud.custom`; it does not lean, and its colours are `var(--accent)`,
   `var(--on-accent)`, `var(--glass)`, `var(--glass-deep)`, `var(--white)`, `var(--ink)`.
5. **Texts:** `modes` may have `note` (a few words) and `picture` (an address, about 400 x 250); without a picture the tile has the bars.
   Words on a fader: at most 8 letters. On the main button: at most 8, better 5. Of a second row (`setting`): one line of 16 letters each.
6. **Result:** `outcome()` may return `{ text, head, rows, facts, offer }` in place of a sentence. Part 3. In `react` the colour of a word is `kind: 'miss'` or `'good'`.
   Do not say a thing twice: what stands as a chip needs no `flash`.
7. **Look at it** at 1440x900, 1024x768, 390x844, 360x640, 844x390 and run your browser test: `page.layout()` must be `[]`.
   Selectors of the frame's buttons are in `AT` (`browser.cjs`): `main, start, again, back, project, pause, sound, modes, tile, offer`.

What this means for each game:

| game | to do |
| --- | --- |
| FRET NOT, STRING THEORY | **first.** `git apply tools/studio-play-20270119/look/guitars.patch` (made on `guitar-play.js` as it is on this branch, and played with `guitar-browser.cjs`). Chord keys, note row and the strip are now parts of the frame; 51 lines go, 8 come. Then the letters on the strings: `hud.parts.letters` with the places from `play.hooks.place(string, fret)`, once a frame. The patch does not have them |
| POOL SNIPER | `look/pool.patch` on branch `play-pool`, steps in `pool-interface.md`. **Until then the game ends at "Out of order" on this branch**: its own interface has no slots for the old controls |
| FULL THROTTLE | nothing. It draws its screens itself (`look: 'race'`). When `play-drive` is merged there are two conflicts, `race-hud.js` and `race-hud.css`: **take this branch's**, what the game had added to them (up to `a32bd935`) is in them or in `look-a.js`; its browser test passes over this frame, with this branch's `browser.cjs` and `layout.cjs` too |
| KEEP YOUR COOL, STRAIGHT UP | the same way as FULL THROTTLE: `look: 'race'` in their line of `shell.js` (STRAIGHT UP does not have it yet; without it two interfaces stand on each other). `race-hud.js` and `.css` from here. `jet-hud.js` then needs only its part for `look: 'race'` |
| CONE RUSH | `git apply tools/studio-play-20270119/look/steering.patch` (made on `steering.js` as it is on this branch, with its browser test, 20 of 20; whoever changes the game first takes it over by hand). **The example of a race**: clock, gate, chips, the wheel's dial with the 3D part in it, the thumb pad, the map, the road in the pause, rows in the result. The switch became what the design shows: About 1° and 5° are two `modes`, By hand is the third with a second row (`setting`). It is 13 lines shorter, `hands: true` is gone (45 KB less), a picture costs 0.4 ms more |
| HOT LAP | done. `brake-deck.js`, `brake-hud.js` and `hands: true` are gone; its browser test uses `AT` and has no exception for `layout()` but the result at 320 x 568. Disc in the dial (`parts.port()`), temperature on its scale, brake zones on the map, pedal under the thumb, points large, lap plate |
| TIG MASTER | `slider` Current is the ring on a computer and a fader on a phone (`names.js`, `ring`); torch: `parts.pad('Torch', { onMove })`; seam: `const seam = parts.bead(40)`, `seam(list)`, or `lamps`; `flash` for the one word |
| GROWTH SPURT | `gauge` Air is the ring; `button` Grow is the main one (`hold`), Reel gets `second: true`; `lamps` Way |
| BEAT THE CURE | the card with the step becomes `display({ big: seconds, small: 'sec', under: 'left', plate: ['Step', '4/11'] })` and one `flash`; Dip (`hold`), Next |
| POINT CLOUD NINE | the wanted card: `const card = parts.want('Find', 'Battery')`, `card({ name, picture, left })`; Scan (`hold`), Mark (`second: true`); `lamps` Found of 9 |
| STRETCH GOAL | Bank (`main`), the crank stays `custom` or becomes a `slider`; `lamps({ count: 5 })`, `hit()` for one that snapped |
| HOLD THE LINE | three `slider`s `vertical: true`, labels P, I, D (they bring their colours), `format: () => 'Pull'`, `'Memory'`, `'Calm'` for the word under the letter, `advise(1)` for the one that would help; no `ends`; `parts.map`; `display({ place, of, plate: ['Lap', '1/3'], glass: '−0.5 s' })` |

Out-of-date names in films and helpers of the old deck: `guitar-live.cjs`, `pool-film*.`, `hall/overlay.cjs`. Whoever films a game again takes `AT`. The clock of `guitar-film.cjs` (`CLOCK`:
the page's time, timers and frames moved by hand, real input in between) serves any game: a press lands at its exact moment.

**What the frame took over (29 December 2026).** What thirteen finished games had each put right for themselves is now in the frame: the place of 3-2-1 and GO, "Back to the arcade" on one line, no key named
to a finger, room for the plates on an upright tablet, a dark strip behind the arrow of a fader, plates under the last sentence and the facts, buttons that can be read while closed, the map under a running chain, the box round the thumbs' pads. The thirteen games' own rules for these were taken out when the games were joined (branch `play-games`); a game's own rule still wins over the frame's, so add one only for what no other game needs.

## 2. One line for each game: `play/20270203/names.js`

**The name and the sentence stand in one table, `PLAYS` in `shell.js`** (`title`, `sign`, `line`); `nameOf()` reads them there, and a name that a row does not break is set as large as it fits. Here: where the name breaks and how large each line stands, **the one accent colour**, and what is loaded. Nothing else in the folder names a game's
colour. `COLORS` has red, orange, yellow, green, cyan, each with the letters that go on it (contrast 4.5 or more, tested). No violet.

| | |
| --- | --- |
| `lines`, `size` | `['TIG', 'MASTER']`, `[1.25, 0.68]`: so that both lines make a block about 560 wide |
| `first` | what stands large upper left: `'score'` (default), `'place'`, `'time'` |
| `needs` | `'play'`: ring, faders, chords ... `'race'`: dial, map, chain of words, thumb pads. A game loads only what it needs |
| `hands` | a race that also asks for buttons and sliders. No race needs it any more; without it `button`, `switch`, `slider`, `gauge`, `custom` throw in a race |
| `ring` | the slider or gauge that is a ring on a computer |
| `clear` | the free part while one plays, see part 4 |
| `count` | where 3-2-1 and GO stand and how large: for `wide`, `tall` and `low` (and `tight` for windows under 376 px, where it must differ) one `[across, down, size]`. Up to 1 a share of the window, above that units (`wide`) or pixels. Beside the table stands `COUNT` with a default for races (over the road; upright beside the figure, or lower down at the right where the figure is a time: `first: 'time'`, before any `tall` or `tight` of the row; after a pause a score that has grown into its place pushes it to the right, or down there too) and for the others (the free band at the top; on an upright phone the corner where a race has its map) and lines for games whose thing reaches up there. **Never on what one plays with**: look at it when you change the camera |
| `dial`, `thumbs`, `lever` | races: which dial (`speed heat steer tilt body`), what is under the thumbs (`steer brake throttle lever`), the two words of the lever |
| `skin` | a file that draws everything itself |

Size of what one game loads for its interface, raw: 158 KB (`play`), 164 KB (HOLD THE LINE, with the map), 151 KB (races), 108 KB (POOL SNIPER). Fonts are not in this. `shell.test.mjs` holds the limit, 163,840 bytes (153,600 until thirteen games' own rules came into the frame; no further).

## 3. What a game says

**While it runs**, `display(state)` (asked ten times a second, written only when it changed):

    { big: 1240,                       // a number is the score and counts up; a word or a figure of its own ('Am', '46') stands as it is
      small: 'sec', under: 'left',     // two small words beside such a figure
      place: 2, of: 4,                 // with first: 'place'
      plate: ['Lap', '2/3'],           // the plate in the game's colour: a word and its figure
      glass: '0:12.6',                 // the dark plate beside it; [words, more]: more only where there is room
      chips: [{ text: '1 cone  +2 s' }], tell: ['Too hot', 'bad'], share: 0.4, parts: 3,
      label: 'Second of four, lap 1' } // the whole of it as one sentence for a screen reader

`play.figure(score)` turns a score that is a time into words. `lamps({ label, count })` is the thin line under the plates: `set(share)`, `hit()`
leaves a red place. `react: { bend: { flash: 'Perfect', kind: 'good', sound: 'good' } }` puts one word at the side; one at a time, never in the middle.

**Pause:** `facts(state)` returns up to three `[['7/18', 'Gates'], ...]`; without it score, way and best. A race draws its road there: once, in the first `draw` with
`phase === 'paused'` (in `facts` the screen does not stand yet): `hud.parts.plan(points, s, others, { step, closed })`, the same points as the map's.

**Result:** `outcome(result)` returns a sentence, or `{ text, head, rows, facts, offer }`. `head`: what stands large (`'2nd'`, `'16/16'`, `'0:40.2'`), else the score.
`rows`: up to six `{ name, value, me, bad, place, color, add }` (`me` is the bright one). `facts`: as in the pause; on an upright phone only without `rows`. `offer: { label, set, run }`: one more button (`set`: other values of the start screen's rows);
after `run` the same game starts again. "Change mode" stands upper left by itself when a game has several modes or a second row (not under 600 px on a phone on its side).
On an upright phone "First score" and "New best" go under the large figure when they would make it small; beside a table of five and more they stay next to it. For another mode: `run: () => { ctx.act.mode('mk7').then(() => ctx.act.start()); }`.
The frame adds "New best" only when there was a best before and this one beats it; the first is "First score". Scores are kept for each mode.

**Keys** of the start screen come from the controls (`hint`), or `hud.keys([[['←', '→'], 'Steer'], ...])`. They show to a mouse and a keyboard, never to a finger, and change with what is in use
(`data-by` on `ctx.hud.root`, `ctx.input.by`): a tablet with a keyboard sees them after the first key.

## 4. Where nothing stands

`hud.free()` gives this as `{ x, y, width, height }` in CSS pixels, with the safe areas of a phone already taken off. Distances from left, top, right, bottom;
a computer in units (1 = a pixel of a 1440 x 900 window; they grow and shrink with the window), phones in pixels.

| | computer (`wide`) | phone upright (`tall`) | phone on its side (`low`) |
| --- | --- | --- | --- |
| start, loading, attract | 620, 100, 40, 240 | 0, 250, 0, 330 (400 with a `setting`) | 360, 60, 20, 130 |
| playing, unless the game has its own | 62, 200, 62, 200 | 0, 204, 0, 240 | 0, 90, 0, 84 |
| playing, races | 26 % to 72 % of the width, from 20 % of the height down | 0, 204, 0, 292 (CONE RUSH, STRAIGHT UP, KEEP YOUR COOL 330) | 226, 84, 226, 0 |
| playing, a race's mode without its dial (`parts.dial(false)`) | 6 % at the sides, 22 % above, 5 % below | the same | 6 % at the sides, 60 px above, 5 % below |
| FRET NOT, STRING THEORY | 62, 222, 68, 198 | 0, 62, 0, 336 | 0, 66, 0, 98 |
| TIG MASTER | 320, 190, 420, 270 | 0, 226, 0, 292 | 200, 66, 220, 96 |
| HOLD THE LINE | 200, 160, 450, 140 | 0, 204, 0, 292 | 150, 66, 300, 14 |
| GROWTH SPURT | 200, 160, 420, 170 | 0, 204, 0, 292 | 60, 104, 60, 104 |
| BEAT THE CURE | 330, 60, 350, 170 | 0, 204, 0, 292 | 250, 14, 330, 104 |
| POINT CLOUD NINE | 62, 190, 62, 230 | 0, 204, 0, 292 | 0, 110, 0, 90 |
| STRETCH GOAL | 330, 90, 330, 170 | 0, 204, 0, 292 | 250, 14, 330, 104 |
| result | 760, 235, 40, 145 | 0, 130, 0, 434 | 420, 66, 20, 90 |

On an upright tablet the letters at the top are larger (`unit` over 1), and all that stands under them begins lower by `look.lower` pixels (`--drop`); `free()` knows. Start and result of an upright phone are measured: the part begins under the last word above and ends over the first one below.
`free({ words: true })` leaves out also the line in which `flash` speaks on an upright phone. A skin is asked anew each time, so its free part may follow the game.
A pause keeps the part of the game, so nothing jumps. The table lives in `names.js` (`clear`) and `hud.js` (`CLEAR`): a game changes its own line there.
`tall`: narrower than 0.9 of the height, or under 640 px; `low`: under 500 px high; else `wide`. Narrow phones (under 376 px wide or 600 high) and low windows under 740 px
wide, so also a page at 200 %, get the class `tight`: smaller figures, a lower apron (246 px; 288 for the three games with a dial over one pad). A low window under 600 px
wide leaves Open project out of the corner (it stands in the pause and in the result).

Upper left the figure, its plates and the line; upper right Back, Open project, Sound, Pause; lower right the main button or the dial; lower left the other controls or
the map. The apron on an upright phone is opaque: the picture ends at its slanted edge (`hud.floor()`).

## 5. Controls: `ctx.hud`

Slots `left`, `center`, `right`. At most four at once (four are 60 px each on a 320 px phone). All have `hide(v)`, `remove()`, a name for a screen reader, keys, fingers and
mouse; none is smaller than 48 px.

| call | gives |
| --- | --- |
| `button({ label, name, slot, keys, hint, hold, main, second, silent, aria, onPress, onRelease })` | `held`, `hit()`, `press()`, `release()`, `disable(v)`, `label(v)`. One is wide and wears the accent: the one with `main` (`primary` and `big` mean the same), else one that is held, the right one first. `second: true` never becomes it. `aria`: another name for a screen reader; `silent`: it has a sound of its own |
| `switch({ label, slot, options: [{ value, label, note }], value, keys, onChange })` | `value`, `set(v)` |
| `slider({ label, slot, min, max, step, value, vertical, band, good, format, ends, keys: { less, more }, hint, sweep, wheel, onInput })` | `value`, `held`, `inside`, `set(v)`, `band([a, b])`, `word(text, tone)`, `advise(1, -1 or 0)`: an amber mark on the side that would be better. A fader's lower end is its foot: letter and word stand there, the scale begins above it. `ends` stand there on phones too. `rest: 0.4`: a held key stands so long in the middle of the band before it goes on, so that a fast fader can be stopped there. `sweep`: seconds a held key needs from end to end; `wheel`: one step a notch; `good`: the word while it is in the band; `format(value)`: a word beside it. It ticks when its value comes into the band, not when the band moves over it. A closed button (`disable`) stays readable |
| `gauge({ label, slot, min, max, value, band })` | `set(v, { words, tone })`, `inside`, `band([a, b])`; `tone`: `good`, `bad` or none |
| `lamps({ label, count })` | `set(share)`, `hit(at)`, `clear()`, `remove()` |
| `custom(element, { slot, name })` | your own element with its own role and name. A bare `<button>` gets the plate of the others |
| `flash(text, { seconds, kind, speak })`, `say(text)`, `keys(rows)`, `style(css)`, `free()`, `floor()` | as before |

## 6. Parts: `ctx.hud.parts`

They are there from `create` on, stand only once they are used, and go with the game. Each writes only what changed, so all may be called every frame. Pad, chords, notes, neck, bead and want are functions with an `.el`: `row.el.hidden = true`.

| part | call |
| --- | --- |
| **large figure**, plates | `display` does it. Directly, for something that changes every frame: `points(n)`, `clock(seconds)`, `place(2, 6)`, `lap(2, 3, share, 'Lap')`, `figure('Am', 'small', 'under')`, `share(0.4, parts)` |
| chips | `chips([{ text: '+2 s' }, { text: '0.4 s to 2nd', calm: true }])` |
| one word | `tell('Too hot', 'bad')`, or `call('GO', { big: true, seconds: 0.5 })` in the middle, for a start only; `call('')` takes it away. While 3-2-1 or GO lies where `tell` stands, `tell` is not seen and its time does not run: say the first word when the count begins |
| **tags** over things in the picture | `tags([{ x, y, place: 'A', color, dark: true, size: 1 }])`: x and y from 0 to 1 of the window, size 1 near, 0.6 far. Once a frame; give all of them each time |
| **letters** on strings | `letters([{ x, y, text, kind: 'dark' }])`: x and y in pixels |
| **tiles** | the games of the start screen: `modes: [{ value, label, note, picture }]`, one to three; two opponents or the like: `setting: { name, label, options }`, or an array of them; `face` for a row that is more than short words (README.md) |
| **ring** | a `slider` or `gauge` named in `names.js` `ring`. Free: `parts.ring({ label, teeth, keys })` gives `{ el, port, set(value, { band, word, tone }), at(pointer) }`: `port` holds something of yours in its middle, `at` is where on the ring a finger is, 0 to 1 |
| **faders** | `slider({ vertical: true })`, up to three |
| **pad** for one thumb | `const show = pad('Torch', { slot, onMove(x, y) })`: 0 to 1, null when it lets go; `show(x, y)` puts the thumb's mark there. Phones; a computer has the picture itself |
| **chain of words** (races) | `skill('Late brake', 150, { hold })`, `bank()`, `drop()`, `freeze(on)`; without a new one the fuse runs out and the sum is banked |
| **map** (races, HOLD THE LINE) | once `map.set(points, { step, closed, scale, zones })`: points `[x, z]` in metres of the picture's world, one every `step` metres; `closed: false` for a course with an end; `scale` pixels a metre (1.35, a slow narrow course 2.2); `zones: [[from, to]]` in metres, red. Each frame `map.at(s, heading, [{ s, color }])`: metres along the points, and the heading for which `(sin, cos)` is the way forward in x, z. `map.el.hidden` for a mode without it |
| **dial** (races) | `speed(kmh)` stands on it always; `gauge({ value, band, play, label, word, tone })`: `value` is 0 to 1 for `heat` (with `band: [a, b]`) and `tilt` (upright to level), -1 to 1 for `steer` (left to right) and `body` (cold to hot); `play` is half the white gap of `steer` as a share of its side (0.05 is three teeth); `word` stands above it, `tone` `good` or `bad`. `port()`: the round window, below. `dial(false)`: no dial, no pads, no apron, for a mode that is no race |
| **pads** (races) | `pedals(throttle, brake)`, `steer(v)`, `lever(1 or -1)` show what the game does while no finger is on them; `hud.onThumbs` below gives the fingers |
| **rows of the result** | `outcome()`, part 3 |
| **what is wanted**, its picture | `card({ picture })` takes an address, or `{ src, at, of }`: the at-th of so many in one row of pictures. It stands upright on the leaning card |
| chords, notes, neck | each gives a function to call with what it shall show: `const show = chords(names, { onPick })`, then `show('Am')`; `const row = notes(names)`, then `row(next, left)` (which one is next, how much of its time is left, 1 to 0); `const along = neck({ frets, onMove(share) })`, then `along(fromFret, toFret)` |
| seam, what is wanted | the same way: `const seam = bead(40)`, then `seam([1, .5, 0, -1, ...])` (good, thin, not yet, bad); `const card = want('Find', 'Battery')`, then `card({ name, picture, left })` |

**A 3D part in the dial.** `port()` is an element over the picture, 216 units across, and on an upright phone it stands on the opaque apron, so the part cannot simply be drawn
under it. Put a canvas in it, draw the small scene first into the lower left corner of the game's own canvas, copy it, then draw the game over it (in `render`):

    const port = hud.parts.port(), picture = document.createElement('canvas'), pen = picture.getContext('2d'); picture.style.borderRadius = '50%'; port.append(picture);
    small.background = new THREE.Color(0x0b1118); // the glass
    const side = Math.round(port.getBoundingClientRect().width), n = Math.floor(side * renderer.getPixelRatio()); // (measure it when the phase or the window changes, not in every frame)
    if (picture.width !== n) picture.width = picture.height = n; renderer.shadowMap.autoUpdate = false;
    renderer.setScissorTest(true); renderer.setScissor(0, 0, side, side); renderer.setViewport(0, 0, side, side); renderer.render(small, eye);
    pen.drawImage(renderer.domElement, 0, renderer.domElement.height - n, n, n, 0, 0, n, n);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, ctx.width, ctx.height); renderer.shadowMap.autoUpdate = true; renderer.render(world, camera);

A finger on the dial reaches the picture (`ctx.input`), so the drawn wheel can be turned by its rim: its place is `port.getBoundingClientRect()`.

**Touch in a race:** `hud.onThumbs = ({ steer, throttle, brake, lever }) => { ... }` shows the pads on a phone and calls with every change (-1 to 1, 0 to 1). Without it there
are none. Everywhere else fingers on the picture are `ctx.input`; the interface lets them through except on its buttons.

**Tags** that would touch: the nearer one is seen, the farther waits; on a phone none stands on the plates at the upper left. The guitars keep all of theirs. The mark of oneself on the map is the game's colour; where a rival
has the same one, the game sets `--mine` (`hud.style('.rh { --mine: #2f7bff; }')`). Zones of the map may all be given at once: only what lies on the drawn stretch is painted.

## 7. A game with an interface of its own

- **`look: 'race'` in `shell.js`** (FULL THROTTLE): the frame draws nothing from `create` on. `createRaceHud(ctx.hud.root, { game, reduced, on })` from `race-hud.js` gives all
  screens and parts (`hud.face` is what it made; `page.settled()`, `AT` and the frame's `still` know it); the play has `screen(state, what)` and `press(state)`, the buttons call `ctx.act`. The game calls `tick(dt)` itself. This contract is held by
  `shell.test.mjs` and by `drive-browser.cjs` on `play-drive`.
- **`skin: 'file.js'` in `names.js`** (POOL SNIPER): the frame imports it before anything shows and calls `createSkin({ root, key, title, name, accent, reduced, sound, music, act, best })`.
  Its root carries `data-skin`, and `moving` (true while something of it still travels) lets `page.settled()` wait for it. It returns `{ screen(state, what), tick(dt), press(state), free(state), flash(text, { kind, seconds }), show(display), sound(on), dispose(), parts }`; the game finds it as `ctx.skin`.
  States: `loading { share }`, `start { best, focus, modes, choice, line }`, `attract { words }`, `countdown { lamp, fresh }`, `running`, `paused { facts }`, `done { result, words, score, before, fresh, first }`,
  `failed { text }`; `mode` and `setting` in all of them. If the file does not come, version A stands in.
- `ctx.act`: `start resume pause menu mode(v) setting(v) sound(on) music(on) project back retry`.

The frame keeps in every case: the phases, Escape, P, Enter and Space (Enter also starts from the chosen tile; a start screen made anew for another mode leaves the focus on that tile), the browser's Back, the pause of a hidden page, sound, the best scores, the words a screen reader hears
at each state, what lies out of reach behind the game, and 0.45 s after a result in which a finger still tapping presses nothing (`data-guarded`).

## 8. Style and checks

Sources are `look/src/look-a.u.css`, `look-a-play.u.css`, `race-hud.u.css` (`40u` is 40 units). **Never edit the built files**: `node look/units.cjs` writes
`play/20270203/look-a.css` and the others, `--check` says if one is old (tested). `hud.css` (surface, curtain, spoken words) is written by hand.

    node look/interface-check.cjs --out <folder> [--games weld] [--states run,start] [--sizes 390x844] [--grounds picture,white,black] [--jobs 3]

photographs every state of every game and says what stands outside, on something else, under something else, under 14 px (13 on a phone), under 48 px as a target, below contrast 4.5
(3 for large letters) against the pixels really behind it, or in the console. All fourteen, six sizes: about 860 pictures, four minutes. Tests of a running
game: `page.layout()` in `browser.cjs`, the same rules (`tools/play-tests/layout.cjs`). `page.settled()` waits until nothing moves: in a race that runs the dial always does,
so hold the time first (`p.manual(true)`), pause, or wait a moment.

Moves run on the frame's time (`tick`), so a film by hand shows them; under reduced motion things are there at once. Only the dark curtain, and the map of an upright phone that makes room for the chain of words, are CSS transitions.
