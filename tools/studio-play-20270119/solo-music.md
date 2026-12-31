# The twelve solos and their band

`play/20270204/solo-songs.js` (four songs, the reader, the band's patterns) and `solo-pieces.js` (the other eight, in the same language) hold the music as data, `play/20270204/solo-band.js` plays it. The rules of the game are in `solo-core.js` (another author, `solo.md`).
Nothing here was taken from a recording, a cover, a tab, a MIDI file or a sample. All twelve are real pieces first published before 1931, so free in the USA, and only the composition was used. On 30 December 2026 the owner asked for more music and none of our own: Late Shift Shuffle, our blues, went, eight pieces came. Composer, year and score of each: `guitar.md`, "The songs of the Solo".

The eight new ones stand once more in `tools/play-tests/solo-scores.mjs`, bar by bar in the score's own order, and the tests compare every beginning, length and pitch. "Compared" below, for the four older ones, means: the notes were checked bar by bar against the work as printed. For Moonlight, Summer and the Caprice that was the public-domain score as typeset by the Mutopia project, read on its page, decoded a second time by a small program of our own and laid beside our data; for the Mountain King the theme as printed on Wikipedia. Nothing of it was saved or copied into this folder. The tests hold the printed notes by name and fail if ours drift.

| n | key | name | bars | speed | length | solo notes | tiles a second, Easy / Normal / Hard |
|---|---|---|---|---|---|---|---|
| 1 | `stlouis` | St. Louis Blues, W. C. Handy | 52 of 2/4 | 56 to 84 | 78.5 s | 158 | 0.9 / 1.2 / 2.0 |
| 2 | `elise` | Für Elise, Ludwig van Beethoven | 60 of 3/8, written 3/4 | 90 to 126 | 89.9 s | 290 | 1.5 / 2.8 / 3.1 |
| 3 | `entertainer` | The Entertainer, Scott Joplin | 52 of 2/4 | 60 to 76 | 85.4 s | 271 | 1.5 / 2.9 / 3.2 |
| 4 | `mountain` | In the Hall of the Mountain King, Edvard Grieg | 38 of 4/4 | 112 to 226 | 61.2 s | 224 | 1.8 / 3.0 / 3.6 |
| 5 | `fifth` | Symphony No. 5, first movement, Ludwig van Beethoven | 138 of 2/4 | 84 to 192 | 95.4 s | 353 | 1.3 / 2.1 / 3.2 |
| 6 | `csardas` | Csárdás, Vittorio Monti | 65 of 2/4 | 54 to 142 | 75.1 s | 312 | 1.7 / 2.2 / 3.5 |
| 7 | `toccata` | Toccata in D minor, Johann Sebastian Bach | 23 of 4/4 | 27 to 92 | 78.7 s | 360 | 1.2 / 2.2 / 4.1 |
| 8 | `march` | Turkish March, Wolfgang Amadeus Mozart | 81 of 2/4 | 100 to 126 | 80.0 s | 416 | 2.0 / 3.1 / 4.8 |
| 9 | `moonlight` | Moonlight Sonata, third movement, Ludwig van Beethoven | 34 of 4/4 | 96 to 136 | 65.1 s | 381 | 1.7 / 2.8 / 5.0 |
| 10 | `asturias` | Asturias, Isaac Albéniz | 55 of 3/4 | 70 to 126 | 83.1 s | 649 | 2.0 / 3.3 / 6.6 |
| 11 | `summer` | Summer, the storm, Antonio Vivaldi | 50 of 3/4 | 90 to 140 | 67.8 s | 514 | 2.1 / 3.5 / 6.2 |
| 12 | `caprice` | Caprice No. 24, Niccolò Paganini | 60 of 2/4 | 80 to 126 | 65.2 s | 348 | 1.7 / 2.4 / 4.6 |

The order is ours, by notes a second and the hand's work. The first of them, St. Louis Blues, is the one chosen when the page opens.

The bands, their drums, basses and chord strokes are ours in every song. The harmony is the works'; where a work has no accompaniment of its own at a place (Toccata, Asturias, the solo violin of Csárdás) it is the one its notes spell.

## What comes from the work, and what is ours

**Moonlight Sonata, third movement** (C sharp minor, as written). Compared, all of it. Our bars and the movement's: 1 to 10 = 1 to 10; 11, 12 = 13, 14 (the stop on G sharp); 13 to 18 = 15 to 20; 19 to 22 = 21 to 24, the second theme in G sharp minor; 23 to 26 = 25 to 28, an octave lower and in octaves; 27 = 29; 28, 29 = 1, 2 again; 30 to 34 = 196 to 200, the end.
- What we changed so that one guitar can play it: the two struck chords whose top is E6 (movement bars 16 and 18) stand one chord tone lower, on C sharp 6; the first note of bar 198 is G sharp 5 instead of E6; the grace notes of bar 22 are left out; the left hand is the bass guitar's.
- What we left out: everything between bar 29 and bar 196. Beethoven's movement lasts about seven minutes; this is its beginning, its song and its end.
- It is slower than it is usually marked (quarter = 160): 136, so that a hand can take it on one guitar and four keys.

**In the Hall of the Mountain King** (B minor, as written). Compared: the theme and its answer, all eight bars. The three appearances, each an octave higher, and the speeding up are the work's idea; the exact tempo line, the exchange of low and high groups (bars 25 to 32), the runs between the struck chords and the end are ours.

**The eight pieces of 30 December.** Graces are left out nearly everywhere (the sign that opens the Toccata's three calls is written out, a g a), repeats are taken once. Where a note differs from the print, the list shows both (`printed>played`), always the same note an octave or two away or fewer notes of a chord.
- **St. Louis Blues** (G, as printed): the voice's line only: verse, the bridge in G minor, the chorus once. Straight eighths as printed. The printed grace A sharp to B is a bend up to the B. The last chord is filled up.
- **Für Elise** (A minor): printed bars 0 to 59, right hand, second endings. Notated here at double length, 3/8 as 3/4. The E's of bar 13 beyond the neck stand an octave lower, one chord is its top note.
- **The Entertainer** (C): printed bars 1 to 19, 21 to 36, 38 to 54, right hand, all an octave lower than printed; chords in sixteenths are their top note.
- **Symphony No. 5** (C minor): printed bars 1 to 70, 83 to 122 and 475 to 502. The tune is taken through the orchestra: violins, viola, horns, clarinet. Notes above D6 an octave lower, fast chords their top note. Two held C's near the end are half a beat shorter, for the entry over them.
- **Csárdás** (D minor): the violin's slow tune once, the fast part 22 to 37 twice, 38 to 53. The band is ours, not Monti's piano.
- **Toccata in D minor** (the page says Toccata, for the fugue is not played): printed bars 1 to 22; the lower voice's repeated A in bars 12 to 15 is left out; one last D minor chord is ours, the work goes on there into the fugue. The fastest notes are slowed to under ten a second.
- **Turkish March** (A minor): both first strains, the march in octaves twice, the sixteenths, the march again. Of printed thirds the upper note; the turn that ends the trill is left out.
- **Asturias** (E minor, a minor third lower than Albéniz wrote it for the piano, as guitarists have it): bars 1 to 52, then the work's two last bars and chord. Where the pedal note is doubled in octaves, the upper one; the struck chords an octave lower and thinner.
- **Flight of the Bumblebee is not among them:** no score of it whose notes could be checked was found openly. The Entertainer took its place.

**Summer, the storm** (G minor, 3/4, the third movement of "Summer"). Compared, all of it: every bar is one of Vivaldi's, from the first violin or the solo violin. Our bars and the movement's: 1 to 4 = 1 to 4; 5 to 16 = 6 to 17; 17, 18 = 29, 30; 19 to 22 = 32 to 35; 23 to 26 = 37 to 40; 27 to 36 = 55 to 64; 37 to 44 = 93 to 100; 45 = 121, an octave higher; 46 = 123; 47 to 50 = 127 to 130. Ours: which bars follow each other, the band, and a full chord for the last note.

**Caprice No. 24** (A minor, 2/4). Compared: the theme with its repeat and variations 1, 2 and 3 whole, and the finale. Changed: bars 1 to 3 and 5 to 8 of variation 1 stand an octave lower, variation 2 is without its grace notes, some notes of the finale above D6 are turned down an octave, its double stops in one bar are single notes, the trill is short. Variations 4 to 11 are left out. Two notes of variation 3 (the first, C, and the second bar's G sharp) follow the same variation's third bar, because the typeset page seemed to have slips there.

**Which modern versions there are.** Many of these works have been played by rock guitarists, with drums under them. None of those versions was looked at or listened to for this. The notes are the works' own, the choice of bars is ours; the drums and the palm-muted guitar are the common means of the style (eighths on the bass note, a hit on the works' own accents). That an electric guitar with drums plays Beethoven is shared with others. No figure, fill, key change or ending was taken from them knowingly; nobody has laid our accompaniment beside theirs to see whether something happens to be alike.

**Still open:** nobody has listened to the eight new ones. St. Louis Blues, Csárdás and Asturias were read once by eye from scanned prints; a slip of the eye there would be in the list and in the song alike, and no test would see it. A musician should listen once, best with the printed notes of Caprice, variation 3, beside him. Names on the page say what the piece is, not that it is complete.

## How it lies on the guitar

`finger()` chooses string and fret for every note by the least effort of the hand: standard tuning, 22 frets, four fingers over five frets, a hand that may move one fret freely and 40 more a second on a position change, no string with two notes at once, slurs on one string, bends only on the upper four strings from fret 5. Up to 9.9 notes a second (Toccata 9.9, Csárdás 9.5, Caprice 9.4, Summer 9.3, Moonlight 9.1). Hammered and pulled notes, slides, 1 and 2 semitone bends, shakes and held notes are written where a hand would use them.

## The song data

`SONGS` (list for a menu: `key, name, composer, words, level, bpm, seconds`), `KEYS`, `song(key)` (worked out once and kept). A song: `lead` (seconds before beat 0, at least 2), `click` (stick times), `bars` (start of each, and the end), `sections` (`name, at, bar, bars`), `beatsInBar`, `tempo`, `notes`, `band`.

A note: `i`, `at` and `long` in seconds, `beat` and `beats`, `string` 0 to 5 (0 the low E), `fret`, `midi`, `strength` 0 to 1, `tile` 1 to 3 (from which difficulty on it is a tile), `accent`, `phrase` (a new breath begins), `how` (`pick`, `hammer`, `pull`, `slide`), `also` (other strings struck with it, `[[string, fret], ...]` or null), `hand` (fret under the first finger), `glide`, `bend` (`[[seconds, semitones], ...]`), `vib`.

## The band's interface

```js
const band = createBand({ audio: ctx.audio, pickups: guitar.pickups });
await band.load(song('moonlight'));   // 0.25 to 0.4 s of work in slices of 12 ms; the last two songs are kept
band.start();                         // from -lead, with the sticks
```

- `load(song, tell)` works out the sounds; `tell(share)` 0 to 1 for a bar. `ready` is true when the song is there and the guitar's sound runs (or there is no sound at all: Sound off, no gesture yet). Wait for it before `start()`, at most about half a second.
- `start(at, { click })` from any song time; with `click: true` the sticks count first, as many as at the song's start (four, six in 3/4), at half speed where the song runs faster than 166. The whole solo goes to the guitar here, once; that may hold the page for up to 25 ms. Never call it during play. If the sound was opened only a moment ago the song waits up to a second at its start until the audio clock moves.
- `pause()` is silent at once and `now()` stands; go on with `start(bar, { click: true })`. `stop()` ends. `dispose()` when the scene goes.
- `now()` is the song time that is being **heard** (the output's delay is taken off), never runs back, and works without sound from the page's clock. `time(ms)` turns an event's `timeStamp` into song time.
- `heard(list)` takes the rules' events: `miss` shuts the solo with a dull stroke while the band goes on, `hit` opens it (late: what runs now is struck, the hit note or, if that was a short one, the one after it; early: from its own time on), `open` opens it for the next note, `let` damps a held note, `stray` a dull stroke, `end` lets everything fall off in half a second, `play` = `play(note)`.
- `play(note)` one note now, with its bend and shake (endless mode).
- `auto = true` plays the solo whatever is heard. `open`, `playing`, `delay`, `zero`, `nodes` are for reading.

The solo is `guitar-voice.js` as it is. Behind it: a gate, a mild overdrive, one echo, a small room, only in this mode. Since the pedals (`guitar.md`) this is one board of seven, named Song and first chosen: `band.pedals` is the rack, and any other board goes past this drive, echo and room, brought to the same loudness (`LEAD.*.past`), with its echo on the song's beat. `BOARD=rock node solo-render.cjs <folder> stlouis` renders a song with another board. The drums are worked out from sines and noise; the bass and the rhythm guitar are the same string model, struck and kept as short sounds; the held chords are oscillators.

## Measured (Chrome on the desktop PC, 48 kHz; no phone was measured, nobody has listened yet)

**The twelve, 30 December 2026** (already with the 4 dB less told below): loudness of the whole song behind the limiter -23.1 LUFS (Für Elise), -21.2 (St. Louis Blues), -20.4 (The Entertainer), all others -18.1 to -19.7; highest peak 0.55. Solo over band, middle bar: 5 to 11 dB (Für Elise least); bars in which the solo rests or only holds a note are lower, as they should be. Dry, the meter hears all single notes right but five of 3,986. Für Elise on another board (Rock): -22.2. The voice `clean` (middle pickup, little drive) is new, for Für Elise, The Entertainer and Asturias. Songs 1 to 12, the first 25 seconds each, were left for the owner as sound files outside the repository.

The five songs of then, whole songs through an offline audio context with the real modules and the frame's limiter:

| song | peak before / after the limiter | solo over band, 400 to 4000 Hz: middle bar / weakest bar | loudness (LUFS) of solo / band / all, limited | pitches right, solo dry | through everything |
|---|---|---|---|---|---|
| mountain | 0.58 / 0.74 | 9.0 / 4.6 dB | -19.4 / -24.8 / -15.1 | 216 of 216 | 216 of 216 |
| blues | 0.53 / 0.71 | 7.4 / 2.2 dB | -18.7 / -24.2 / -14.8 | 153 of 154 | 153 of 154 |
| moonlight | 0.55 / 0.72 | 9.3 / 3.9 dB | -18.4 / -24.4 / -14.2 | 336 of 336 | 334 of 336 |
| summer | 0.54 / 0.71 | 9.0 / 2.6 dB | -18.5 / -24.5 / -14.2 | 513 of 513 | 510 of 513 |
| caprice | 0.50 / 0.68 | 8.3 / 3.0 dB | -18.9 / -24.6 / -14.5 | 313 of 314 | 302 of 314 |

- **The table was measured before the whole went 4 dB lower** (29 December, `AMONG` in `guitar-voice.js`, so that the Solo stands beside the other games): solo and band by the same amount, so the balance and the pitches stay, the loudness and the peaks are lower. A whole Mountain King in the page: -15.2 LUFS before, -19.4 after.
- **The mix.** At first the solo stood 8 to 9 LU above the band; that is a soloist with a radio in the next room, and in a miss nearly everything was gone. The band is now 2.5 dB louder and the solo 0.8 dB softer: 5 to 6 LU. Every single note was measured against the band under it (400 to 4000 Hz, its first quarter second): none is below the band; the weakest is 0.3 dB above (a pulled note in Caprice, bar 35). The theme of the Mountain King, the blues' first bars and the Caprice's slurs and trill were played stronger for it.
- Nothing clips. The limiter's 3.3 dB of lift falls to 2.2 dB at the loudest moments and never drops by more than 1.1 dB within 20 ms, so it does not pump. The highest peak is 0.74 (Mountain King); its rounding begins at 0.7, so the hardest drum strokes are rounded by a few hundredths. The dull stroke of a miss and a note struck again are not in these renders.
- Endings: the last chord falls without a step from its stroke, is damped at the song's end and is under -80 dB before the file ends. No click after the last note.
- "Right" is within 35 cents, by a meter that does not know which note to expect. Notes under 55 ms and struck chords are left out. The misses are of two kinds. In seventeen the meter took a multiple of the period (an octave, a twelfth or two octaves too low): dry the same notes are right, except one in the blues. The other is in the trill of Caprice bar 59, where the meter's window holds two notes.
- Live, the first 7 seconds of each song (29 December, all five, the computer under load from other work): every picked note, 40 in Moonlight and Summer, 38 in the Caprice, 23 in Mountain King, 13 in the blues, stands on the drums' clock to the sample, the sticks within 2 samples. `now()` never ran back, uneven by about 0.5 ms between two looks, within 6 ms of the sound's own clock. Switched on in the middle of a song, the solo's first note comes within 0.3 ms of its place. When the whole computer stands still for a moment (seen several times under load, up to 0.8 s), the song's clock goes with the sound, not with the page.
- Key, judgement and sound, by `solo-lab-browser.cjs` on the bare page: the first 11 seconds of every song on Hard with keys on time, 30 and 45 ms early and late, then pause, Continue and 4 seconds more, then 14 seconds on Easy with key events from outside the page. Judgement within 7 ms of the key, by a fit of the two clocks that the game does not know of; every note known again in the recording stands within 0.1 ms of its place; a key that was meant to be on time is within 7 ms of its sound. After a miss the solo is silent; a late key sounds within 6 ms, an early one lets the note begin at its own time. In the pause the song time stands and nothing sounds; Continue goes back to the start of the bar, nothing is judged twice. In Endless the first note sounds 0 to 6 ms after its key. All of this is on the sound's own clock: to the ear it is another 56 ms here, which `delay` knows.
- **Found by it and mended:** a key that came late on a short note was answered only by the next note but one, up to 107 ms later, if it fell within a thousandth of a second before the next note; and a late key on a note that was already over waited for the next one. Now what runs is struck at once (forty-four late keys, a quarter of a millisecond apart round the seam: 2 to 8 ms).
- Pictures on this bare page: one in a hundred over 7.2 ms (a screen of 144 a second), the longest 14 to 35 ms in undisturbed runs. While other programs took the whole processor the page stood still now and then for 0.1 to 1.4 s, each time at another place; an empty page in a Chrome of its own, run beside it for three whole songs, stood still at the same moments, so it was the computer. Keys that fall into such a stand are judged late, as in any game, and the live check then reports faults: run it again. In the last run all five songs passed on Hard, after Continue and on Easy; Mountain King, Moonlight and the Caprice were also played to their end by keys without a fault, each in a run of its own (the last run had a stand of 1.2 s in that part).

## Commands

`PLAYWRIGHT_MODULE` must be set, TMP and TEMP on a drive with room.

- `node --test tools/play-tests/solo-songs.test.mjs` music theory, hand, endings, band, pitches (no browser)
- `node tools/play-tests/solo-browser.cjs [song]` the band live in Chrome, about 25 s
- `node tools/play-tests/solo-lab-browser.cjs [song ...]` the bare test page `solo-lab.html` played with keys in Chrome: key, judgement and sound on one clock, pause and Continue, misses, stutter, a whole song, Endless; about 45 s a song
- `node tools/studio-play-20270119/solo-render.cjs <folder> [song ...]` whole songs as WAV; `RAW=1` without the frame's limiter, `STEMS=1` also solo and band alone, `STEMS=each` every part of the band alone
- `node tools/studio-play-20270119/solo-measure.mjs <folder> <folder rendered with RAW=1 STEMS=1> [song ...]` the figures above
