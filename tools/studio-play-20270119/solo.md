# The solo game of FRET NOT: tiles, keys, crowd (rules 2026-12-28, picture 2026-12-29)

**From the owner:** a rhythm game for the electric guitar, played on the keyboard, in the way of Piano Tiles, with classic guitar solos; the third movement of the Moonlight Sonata in place of a Canon; the Telecaster's sound as it is.
**Ours, to be changed at will:** everything else. The three levels and which notes they ask for, the four lanes and the keys D F J K, the time for Perfect and Good, the chain and its multiplier, the points' scale, the crowd and when it leaves, every word, the way the delay is measured, the pause that goes back to the start of the bar, Endless, the sizes below, and what we assume about people.

Tiles run to a line in four lanes. A key for each lane plays them, and the Telecaster's solo sounds as long as one hits; the band goes on whatever happens.

| file | what |
|---|---|
| `play/20270203/solo-core.js` | the rules: a solo becomes tiles, a press is judged, points, crowd, delay, pause, Endless, the bot, and helpers for the picture. 36 KB, 13 KB gzip, imports nothing |
| `play/20270203/solo-play.js` | joins rules, band, lanes and the guitar: presses, the camera on the neck, what the page says, start, pause, result |
| `play/20270203/solo-way.js` | the lanes: glass, tiles, tails, light, sparks; one drawing of instanced pieces, nothing about rules or music |
| `play/20270203/solo-list.js` | the twelve songs on the start screen (a `face` of the frame's row): beside the guitar a list that scrolls and brings the chosen song into sight, on a phone and in small windows one song and two arrows |
| `play/20270203/solo-songs.js`, `solo-pieces.js`, `solo-band.js` | the songs and the sound (by the music's author, see their own notes; the shape both sides agreed on stands below) |
| `tools/play-tests/solo-core.test.mjs` | `node --test tools/play-tests/solo-core.test.mjs` |
| `tools/play-tests/solo-play-browser.cjs` | the game in Chrome: `timing`, `hands`, `course`, `places`, `calm`, `coming`; all of it without a word |
| `tools/studio-play-20270119/guitar-film.cjs solo ...` | a film of two songs played by real keys or fingers on a clock moved by hand; `film-sync.py` measures its sound against its picture |
| `tools/play-tests/solo-people.mjs` | simulated players: `node tools/play-tests/solo-people.mjs [table, habits, delay or endless] [song]`. Takes the real songs as soon as they exist |
| `tools/play-tests/solo-standins.mjs` | four stand-ins for songs, made by rule from scales and broken chords; not music, not shipped |

**30 December:** the song list changed (twelve, `solo-music.md`; the blues is gone), the rules did not. Tiles a second of the new songs: 0.9 to 2.0 on Easy, 1.2 to 3.3 on Normal, 2.0 to 6.6 on Hard.

**State of the numbers:** worked out with the five songs as they stood on 29 December, after Moonlight, Summer and the Caprice were set right against the printed works. The tests and `solo-people.mjs` read the songs themselves: run both again after a song was changed. The stand-ins keep the tests firm while songs move.

## The game in short

- **Keys** D F J K; also the arrows left, down, up, right; also 1 2 3 4. `laneOf(code)` gives the lane or -1.
- **Tiles.** Single. Long (a note of 0.42 s or more): hold it, it may bend and shake; letting go in the last 0.15 s counts as the end, a slip of 0.12 s is forgiven. Double (two keys at once): on accents and struck chords, never on Easy.
- **Words** `Perfect`, `Good`, `Miss`; `Half` (one key of two), `Let go` (a long tile). In Endless `Wrong key`, `Too slow`.
- **Chain.** Six in a row for each step: x2, x3, x4. A miss, half a double or a key without a tile starts it again. Letting go of a long tile does not.
- **A miss** damps the note. On Easy and Normal a single one mends by itself after 0.35 s; after two in a row, and always on Hard, the solo stays silent until the next hit. If a later tile was met already, the solo goes on.
- **The crowd** (Normal and Hard, one gauge from 0 to 1, starts at 0.6). It counts seconds, not tiles, so a dense bar is not harder on anyone than a wide one: about 6 s (Normal) or 5 s (Hard) of playing nothing empty it from the start, and then the run is over. Easy never stops.
- **No points for hammering**: with more keys beside the tiles than there are tiles the result is 0, so it cannot become a best score.
- **Points** are a whole number, scaled so that a run without a fault is worth 50,000 on Easy, 75,000 on Normal, 100,000 on Hard, whatever the song. So all songs and levels can share one best score.
- **Endless**: nothing moves until one plays. Each right key plays the next note of the solos, passages of about forty notes in turn. The time for the next tile shrinks from 1.5 s towards 0.1 s. One wrong key or waiting too long ends it (a wrong key before the first right one is nothing). The score is the number of notes. It costs nothing extra, so it is in.

| | Easy | Normal | Hard |
|---|---|---|---|
| which notes | carry the tune | and those between | every one a hand can play |
| tiles a second, over a whole song | 1.4 (blues) to 2.2 (Summer) | 2.5 to 3.7 | 2.8 (blues) to 6.5 (Summer) |
| share of the solo's notes | 28 to 51 % | 45 to 94 % | 82 % (Summer) to all |
| double tiles in a song | none | 3 to 32 | 8 to 60 |
| never nearer than / same finger again after | 0.38 / 0.5 s | 0.17 / 0.32 s | 0.085 / 0.24 s |
| most, over three seconds | 2.5 a second | 4.2 | 7.5 |
| lanes in one phrase | three | four | four |
| Perfect / Good, early or late, keyboard | 60 / 140 ms | 50 / 120 ms | 42 / 100 ms |
| the same on glass (times 1.3) | 78 / 182 ms | 65 / 156 ms | 55 / 130 ms |
| in sight before the line | 1.9 s | 1.6 s | 1.3 s |

**From notes to tiles** (`chart(song, level)`, the same every time). Notes have a weight (the song's mark, the beat, length, accent, first of a phrase). The dearest set that keeps the least distance is taken; long waits are filled; where it is still too dense the
cheapest go, evenly. In running sixteenths Hard so becomes three quick tiles and a breath, and rising broken chords with two struck chords at the top become rolls such as D-F-J and two double tiles on alternate keys (Moonlight). Struck chords come first for a double tile, plain accents only 1.2 s apart. What is left out the guitar plays by itself.
**Lanes** follow the tune: higher is farther right, a step to the neighbour, a leap farther; where the hand changes the string the fingers may start again, and every phrase starts afresh. The cheapest way through the whole song is searched, so that no finger comes again too soon, also not with one tile between.

## Wiring it up

    import * as core from './solo-core.js'; import { SONGS, song } from './solo-songs.js'; import { createBand } from './solo-band.js';

    { value: 'solo', core, countdown: false, linger: 1.2,                                  // the band's four sticks count, not 3-2-1
      options: () => ({ song: song(key), level, touch, delay: setting, own }),             // own: the last result's own, kept in memory
      input: () => ({ clock: band.now() }),                                                // the clock only. Presses do NOT go through here
      update() { ... }, draw({ phase }) { ... }, ... }                                      // see Start, pause, Continue
    { value: 'endless', core, countdown: false, options: () => ({ mode: 'endless', songs: SONGS.map((s) => song(s.key)) }), input: () => ({}) }

- **Presses** go to the rules in the key's own event, once: `band.heard(core.act(state, { t: 'down', lane, at: band.time(event.timeStamp) }))`, and `t: 'up'` for `keyup`. Never also in `input.events` (that is for bots and tests), or each press counts twice. `act()` returns its list, `take()` gives what the steps found; no line comes twice.
  A tile is given up `POST` (40 ms) after its time, so that a key pressed in time still counts when a busy page hears it late.
  `band.time(event.timeStamp)` is the song time that was heard when the key went down; `band.now()` in the handler is as good while the page is quick, but adds whatever the page was busy with.
  The frame leaves out the keyboard's own repeats already (`input.on('key')`); who listens elsewhere must do the same. In Endless the list says `{ t: 'play', note }`: `band.play(note)`.
- **Fingers**: `input.on('down')` and `'up'` (also when `cancelled`). A finger anywhere in the picture below the neck counts for the lane whose quarter of the width it is in: `lane = floor(4 x / width)`. Nobody has to aim. `at: band.time(pointer.at)`: the frame's pointer carries the time it went down, and then the time it was lifted. Pass `touch: true` when the last pointer or start press was a finger.
- **Start, pause, Continue.** The frame calls `update` before the rules and `draw` in every state, also in a pause. So:

      update() { const s = ctx.runner.state;                                             // phase running or done, before the rules read the clock
        if (ctx.phase === 'running' && s !== seen) { seen = s; band.start(); }                                                    // a new run is a new state
        else if (ctx.phase === 'running' && was === 'paused') { band.heard(core.act(s, { t: 'resume' })); band.start(s.from, { click: true }); }
        was = ctx.phase; band.heard(core.take(s)); }
      draw({ phase }) { if (phase === 'paused' && was === 'running') { core.act(ctx.runner.state, { t: 'pause' }); band.pause(); was = phase; } ... }

  The song goes back to the start of its bar, at most one bar; four sticks count; the guitar plays alone up to the place of the pause, keys there cost nothing, and nothing is judged twice. A pause in a long tile costs nothing.
  The frame's Continue honours `countdown: false` too. A clock more than a second ahead of a new start is taken for the last run's and not believed for a quarter of a second.
- **The bot** behind the start screen gives its presses without a clock, so the rules run by their own steps (the frame keeps it silent). For a film with sound use a function: `play.bot((state) => ({ ...bot(state), clock: band.now() }))` and `band.auto = true`.
- **Delay.** From the first eight clean hits the middle one is taken, less of it the more they scatter, at most 120 ms, and used from then on: nobody is told. Until it is known the time for Good is up to 120 ms wider, but never into the next tile of a lane. Give `result().own` to the next run as `own`, also when song or level changes, not into storage.
  The setting (`delay`, seconds, late is positive, up to 0.25 either way, `act(state, { t: 'delay', seconds })` in a pause) is for loudspeakers without a wire that are later than that. Say "Sound delay" and show ms.

**What the scene reads from `state`**: `score chain times crowd (null: no gauge) holding last { word, lane, off, at } level mode n fuse fuseOf delay.set done`; `drawn(state, band.now())` the tiles in sight (`lane twin y end state grade held holding note`; `y` 0 where they come in, 1 on the line; `state` 0 to come, 1 met, 2 missed, 3 half);
`progress(state)` 0 to 1 (Endless: how much of the fuse is gone); `verdict(result)` the end's word and one line; `strings`, `heldFret(state, k)` and `time` exactly as `guitar-strings.js` wants them; `current(state)` the note that sounds (`string fret bend vib also`).

**`state.events`** (numbered, each heard once by the frame): `perfect good half miss let held stray times drop low mend measured end`, Endless `note fifty end`. For `react`: hits make NO sound of the machine, the guitar is the sound. `times` may flash `x2`, `low` "Losing them", `fifty` the number. Do not use `hud.flash` for Perfect, Good and Miss: it speaks each one to a screen reader and hides the last; draw these words in the picture.

## What must be seen

1. **Four lanes and the line**, a letter on the line in each lane (D F J K; on a phone the lanes' fields instead). The key goes down in the picture with the finger, also without a tile.
2. **Tiles**: single; long with a tail as long as the note, its edge bending up as `note.bend` does and shaking with `note.vib`; double: one bar over two lanes, so that nobody takes it for two. A long tile fills while it is held.
3. **What became of it, not by colour alone**: met (it flares and is gone), missed (it goes on past the line, hollow, crossed out), half (one half hollow). Perfect, Good, Miss as words above the lane or in one fixed place near the line, at least 24 px, 0.4 s.
4. **The real neck** with the string and the fret that sound now: pressed, swinging, bent as in the free play, also for the notes that have no tile; the note after it fainter if there is room. This is what tells this game from any other with tiles.
5. **Points, chain and multiplier** (`128`, `x4`), song and level, progress along the song (its `sections` as marks), the crowd gauge with a word when low, not only a colour.
6. **At the end** the word of `verdict()`, its line, points, best. Offer Again, another song, and after Easy with 80 % or more Normal.

**Sizes.** The time in sight must become enough way, else tiles stick together. `drawn(state, now, look)` takes a shorter time in sight if a picture needs it (not under 1 s).

| | 1440 x 900 | 390 x 844 | 844 x 390 |
|---|---|---|---|
| lane, at least | 104 px | 90 px (a quarter of the width) | 72 px |
| way from coming in to the line, at least | 480 px | 380 px | 230 px |
| so pixels a second, Easy / Normal / Hard | 253 / 300 / 369 | 200 / 237 / 292 | 121 / 144 / 177 |
| nearest two tiles of one lane, Hard | 88 px | 70 px | 42 px |
| tile high, at most | 48 px | 44 px | 32 px |
| most tiles in sight, Easy / Normal / Hard | 5 / 9 / 12 | same | same |
| where a finger counts | - | the lower half, four quarters of the width, 120 px high at least under the line | the lower two thirds, four quarters of the width: two for each thumb |
| the neck | whole, above or behind the lanes | the played part, a strip of 150 px or more above them | the played part, above or behind |

Letters and words at least 15 px, those on the line 24. The line stands at least 90 px above the lower edge on a phone, so that a thumb does not cover it. Nothing important under the thumbs.

**Reduced motion**: the tiles run (they are the game), straight and evenly. No swaying, no shaking, no pulse of the picture with the beat, no camera moves; the word appears and goes without growing.
**Keyboard**: Start, Continue and Again are the frame's red button (Enter or Space), song and level are reached with Tab and the arrows as everywhere; P pauses, Escape leaves. While the game runs the arrows are lanes. The free play's keys (E A D G C, S and so on) must be off in this game.
**Screen reader**: say song and level at the start, `x2` and so on, the end. Not every hit.

## Sounds

The guitar is the sound of this game. The machine's own words (`ctx.audio.cue`) stay out of the music; nothing sounds for a hit but the note itself.

| what happens | what is heard, and who makes it |
|---|---|
| four strokes before the start and after a pause | sticks, the band (`song.click`); so `countdown: false` |
| Perfect, Good, Half | the note and what follows it: the band's guitar, its channel is open. Struck again if it was silent |
| Miss | what sounds is damped, a dull dead stroke, then silence of the solo: the band, on `miss` |
| the solo comes back by itself | nothing, the next note is there: the band, on `open` |
| a long tile let go | the note is damped, no dull stroke: the band, on `let` |
| a key without a tile | a short dull knock on the strings, quiet: the band, on `stray` |
| x2, x3, x4, chain gone, the crowd low | nothing of the machine's (a bell would clash with the key of the song); the band may play fuller at x4 if its author likes |
| the crowd leaves | the band breaks off within half a second, on `end`; then the frame's `end` |
| the end of the run | 0.9 s after the last note (`RING`), then the frame's `end` or `best` 1.3 s later; the band's last chord rings on under the result |
| Endless: a right key | the next note, `band.play(note)` |
| Endless: wrong key, too slow | one `miss` of the machine: no band plays there. `fifty`: `good` |

## The first ten seconds (Mountain King, Easy)

0 s Start. The lanes and the letters are there, at 0.25 s the first tile comes into sight, the sticks count four. 2.1 s it meets the line, the first note sounds. 4.8 s the sixth hit: x2. 5.9 s the eighth: the delay is known, nobody notices. By 10 s fifteen tiles have come.
The first hit is possible 2.0 to 2.9 s after Start in all five songs. Offer Mountain King and Easy ready chosen: one press on Start plays. After Continue it takes four sticks and at most one bar (1.4 to 2.7 s) until one plays again.

## Tried with simulated players

Forty runs each on every one of the five songs; the range is from the hardest to the easiest song. **These are assumptions about people, not measurements:** beginner 60 ms scatter, 45 ms late, 2.6 tiles a second in reach, one in twelve overlooked; casual 42 ms, 4.4; good 24 ms, 8.5; expert 14 ms, 12.

| | Easy: hits, points | Normal: hits, points, how far | Hard: hits, points, how far |
|---|---|---|---|
| beginner | 64 to 80 %, 14 to 24 %, always to the end | the crowd leaves after 14 to 36 s | after 6 to 19 s |
| casual | 93 to 94 %, 51 to 59 % | 85 to 90 %, 30 to 41 %, to the end | Mountain King and blues mostly to the end, the others 9 to 18 s |
| good | 98 to 99 %, 83 to 88 % | 98 %, 81 to 84 %, to the end | 96 to 98 %, 65 to 83 %, to the end |
| expert | 100 %, 95 to 98 % | 99 to 100 %, 94 to 98 % | 100 %, 95 to 97 % |

- **Mountain King on Easy**: a beginner hits 74 to 75 %, always finishes, and mostly reads "Good solo".
- **Hammering never pays**: twelve habits (all four keys 4, 8 and 14 times a second, rolling, holding all, all four or three or one exactly on time, any key ...) on every song and level: none is counted as played, none has 5 % of the points on a real song (9 % on the sparsest stand-in), none is praised, and none disturbs the delay for the next run.
- **The delay**: a casual player on Normal (Mountain King) who is 90 ms late hits 34 % without the correction and 90 % with it; at 120 ms 7 % and 90 %; at 160 ms 1 % and 88 %; at 200 ms the setting is needed (61 %). One who is not late at all loses at most a point.
- **Endless**: beginner about 53 notes in 30 s, casual 84, good 145, expert 240 in 42 s. All end.
- One step of the rules takes about 1 microsecond, making the tiles of a song 3 ms (node, this computer).

## For whoever joins it

- **The best score** is kept for each song and level: the mode says `record: ({ tune, level }) => ...` and the frame keeps one under that word.
- **Choosing** song and level: two rows of the frame's start screen (`setting` as a list), the songs with a `face` of their own (`solo-list.js`).
- **Endless** is in the rules and tested there, but not offered: the owner asked for songs. The setting for a sound delay is not offered either; the delay is measured from the first eight hits.
- On Hard a player who is more than about 100 ms late and has not been measured yet may lose the crowd before eight hits: the tiles of one lane are too near to tell late from early. An earlier run on Easy, or the setting, helps.

## The shape of a song (agreed with the music's author)

`{ key, name, lead, click, seconds, bars, sections, notes, ... }`, seconds from the first beat of bar 1. The rules read `notes[]: i at long string fret midi beat tile accent phrase how bend vib also strength`, all but the first four with a fallback; and `lead`, `seconds`, `bars`.
`tile` 1 carries the tune, 2 also stands between, 3 every note. `accent` or `also` (other strings struck with it) may become a double tile. `phrase` begins the lanes afresh. `string` 0 is the thick E.
To the band go `hit i late`, `miss i`, `let i`, `open`, `stray string fret`, `end`, and in Endless `play note`.

## The picture (29 December)

Our choices, to be changed at will.

- **One clock.** `band.now()` is what is heard now (the audio clock less the way to the loudspeaker the browser reports). The tiles are drawn for that moment, a press is judged by its event's time laid on the same clock, so neither a slow picture nor a busy page makes a press late.
- **The lanes** are dark glass over the light hall, white tiles with a red stroke, a double red with a bar between, a held note with a tail that bends and shakes with the note. Rails and line: white, warmer with the chain, gold at x4 (red rails looked like an alarm). Perfect: a burst, sparks, a ring on the fret; Good: less; Miss: the tile goes on, paling, and the lane stays dark. The word stands outside the lanes on a wide window and lying down (under the multiplier), at the neck's lower edge on a phone. Every tile of a phrase met: light runs up both rails and the hall answers.
- **The first instruction** stands under the fields ("Press the key as its note lands", on a phone "Tap the field ...") until two tiles are met, once a visit.
- **The guitar** is the published model on the same stage: beside the lanes on a wide window, the played part of the neck as a strip on a phone. The string swings, the fret lights, the hand's four frets move along the neck with the tune: `handsOf(notes)` finds the way through the song with the least going to and fro (11 to 45 moves in a minute), and the phone's strip goes with it. For less motion the whole neck is shown and stands.
- **The hall** is a soft picture of the arcade (27 KB); its lamps follow the beat, at most three pulses a second, stronger with the chain. Reduced motion: no pulse, no sparks, no camera, the tiles run.
- **Hands**: D F J K or the arrows (the number keys choose the sound, see guitar.md, "The pedals in the picture"); four quarters of the picture for thumbs, two fields on each side on a phone lying down; one mouse button on a tile for two keys presses both.
- **Loading**: `solo-play.js`, its rules, songs and band are fetched when Solo is chosen, or quietly once the start screen has stood 1.2 s (not where the visitor saves data). A song is worked out in slices of 12 ms. Start never waits: if the band is not ready, the lanes stand still until it is.

## Measured (29 December, this computer, headless Chrome, about ten other jobs running)

`solo-play-browser.cjs timing` presses 37 keys at known offsets round zero (0, 10, 30, 45, 50, 100, 120 ms early and late, and 170 ms, which is a miss) through the browser's own input with its time on it. All grades came out right each time.

| | off from the time intended, at most | the page heard a key late by, at most | the band's clock against the loudspeaker's |
|---|---|---|---|
| 60 pictures a second | 1.1 ms | 14 ms | -1.7 ms |
| 30 pictures a second | 2.4 ms | 15 ms | -1.1 ms |
| a page kept busy | 1.9 ms | 57 ms | -0.8 ms |

- **Pictures** in play: 1440 x 900 middle 6.9 ms, 95 of 100 within 7.4, 99 within 11 (this screen runs at 144 a second). 390 x 844 at two pixels with the processor four times slower: 7.0, 9.4 and 22 ms, the longest single gap 117. That slows the processor only, not the graphics card, so it says nothing about a phone's.
- **The solo beside its band**: every note goes to the sound's thread with its moment on the context's clock (`at`, guitar-dsp.js). Before, it counted from the arrival of its message, and once in some twenty stretches on a busy computer the whole solo stood three blocks (8 ms) behind the band; `guitar-voice.test.mjs` now lets the message come late on purpose.
- **Without sound** (`solo-play-browser.cjs silent`): the button only turns the level down, so the band's clock goes on. If the system stops the sound itself in the middle of a song (a call, a headset pulled out), the page's clock takes over from the same moment, and the band joins in again at the right place when it comes back.
- **Loading**: Solo adds 223 KB as the files are (55 KB gzip) after the start screen has stood for a moment, and 27 KB for the hall when it is chosen; the opening itself is 48 KB (Telecaster) and 41 KB (kit guitar) more than before the solo, almost all of it the pictures of the modes: see guitar.md. From the tile to the new start screen 160 ms, from Start to the first stick about 0.6 s, of which most is the sweep of the frame.
- **Coming and going** five times: the same geometries, textures, programs and elements each time; memory after collecting 15.5 to 16.8 MB, about 0.3 a round, as before.

## Not done, not known

No person has played it: no hand, no ear, no phone. The feel of the windows and of the crowd are guesses backed by simulated players only. A loudspeaker without a wire that does not report its delay is caught by the first eight hits up to 120 ms; beyond that a setting would be needed. `tools/studio-play-20270119/solo-lab.html` still runs rules, songs and band on a bare page.
