# The hall's music: the arcade's own theme

2026-12-29. Key `hall`. Score, instruments and tools: `music/hall/`. Files: `assets/play/20270129/hall-music/`. Nobody who made it can hear: everything below is measured, not judged by ear.

## Whose it is

Our own composition and our own sounds, from the first note to the last. The score is `music/hall/score.mjs`, written for this hall. Every sound is worked out by programs of this repository (`music/hall/voices.mjs`, `music/synth.mjs`, `music/strings.mjs`, `music/live.mjs`, `music/drums.mjs`). No sample, no recording, no sound library, no generated audio, no MIDI file, no tab.

How the tune was checked (2026-12-29):

- Against every other piece in this repository (`music/hall/known.mjs`; the three games' pieces, the jazz of branch play-jazz, the five works of FRET NOT: 39 lines, 6,678 tones), by the steps between the tones in any key and by the rhythm at any speed. The tune shares at most 5 steps in a row with any of them, and at most 4 in the same rhythm.
- Against a public catalogue of melody openings (RISM Online, mostly written and printed music before 1900, searched by steps in any key; only the letters of the notes were sent). The first draft's opening, F# E B A F# E C#, was found inside one printed children's song, in another rhythm. It was rewritten: the tune now goes F# E B A, E F# C#. That row is in 2 entries, a handwritten study and an inner voice of a church motet in long notes, both in another rhythm; neither is a tune people know, so it stayed. The third phrase (F# E C# B A F# A B), the join of the second and third (E D B A G F# E F# E C#), the opening as it comes back (F# E B A E F# E F# C#) and the piano's answer (A B D E F# A B A) are in no entry. The end of the last tune (F# E B A E F# D) is in 8, the strings' line (B D C# A B G A F#) in 3, all in other rhythms. The close (C# D B A F# D E) is in 43 and the falling row E D B A G F# E in 2,109: common figures that belong to nobody. (The catalogue does not look at octaves, so it finds more than it should.)
- Not checked: recorded popular music. Two public tune search engines refused or did not answer. No program and no person has compared the tune with it by ear. One listen by somebody who knows a lot of music is still worth having.

The harmony (major ninths, a borrowed chord on the lowered seventh) and the beat are common means of the style.

## The piece

D major, 105.03 beats a minute (a beat is 27,420 samples of 48000), 4/4, sixteenths with a light swing (0.19). 68 bars, 155.38 s, then from the beginning. The parts of the form are of different lengths, so there is no four or eight to count along.

| from | part | bars | what happens |
|---|---|---|---|
| 0:00 | door | 4 | long chords, bass, a few strokes |
| 0:09 | tune | 8 | the tune, by a voice of breath between flute and horn; a clean guitar an octave below |
| 0:27 | walk | 6 | bass and drums alone; the bass says the tune's gesture |
| 0:41 | reply | 8 | the electric piano answers with the gesture turned over |
| 0:59 | back | 8 | the tune again, its ends changed, the piano speaks into its rests |
| 1:18 | bridge | 10 | half as fast: strings, broken chords, shaker, hand drums |
| 1:41 | rest | 4 | bass and drums alone |
| 1:50 | climb | 6 | the piano climbs, the strings behind it |
| 2:03 | lift | 10 | the tune in full, with a second voice |
| 2:26 | turn | 4 | the piano remembers, the way back to the door |

The gesture is a falling step and then a leap up (F# E B). It comes three times in the tune, each time over another chord.

Two layers, each a true sound of its own; they are simply added:

- `base`: bass, soft drums, plucked chords. Near a machine.
- `open`: the tune, its answers, strings. When one walks freely. Silent in `walk`, almost silent in `rest`.

## Files and how to play them

| set | layers | bytes with both | coded |
|---|---|---|---|
| `hall` (computer) | `base` 56 kbit/s, `open` 40 kbit/s, stereo | 1,876,896 | MP3 of 24000 samples a second |
| `hall-small` (phone) | `base` 32 kbit/s, `open` 24 kbit/s, mono | 1,094,856 | the same |

`play/20270204/music.js` plays them as it is: a frame of this kind lasts 24 ms and has kbit/s times 3 bytes, just as those of the games. Only the start lies elsewhere, and `hall.json` says where.

    const music = createMusic({ audio, folder: new URL('../../assets/play/20270129/hall-music/', import.meta.url) });
    music.use({ set: phone ? 'hall-small' : 'hall' }); music.turn('start');      // base alone, at 0.55
    music.turn('running'); music.heat(1);                                       // walking freely: both
    music.heat(0);                                                              // near a machine: base alone (0.8 s to go, 0.25 s to come)
    music.stop(0.8); ... music.play();                                          // a game begins; afterwards

**A fault of the player, not of these files** (the hall runs with the repair, `clean`; the games not yet): where it joins two of its eight-second pieces it can let one single sample through at double height, a small click (measured here: 3 or 4 joins in 349 s, up to 0.24 of full scale before the player's own level of 0.36). `sound()` makes a gain that stands at 1 until its first event, and rounding can let the piece begin one sample before that. One line repairs it, for all games: `gain = new GainNode(context, { gain: 0 })` in place of `gain = context.createGain()`. With it the check finds none (`QUIET_START=1 node music/hall/browser.cjs`). Measured with the hall's files only; the games use the same line.

Built into the page since: the next part. Tried in Chrome only; files of 24000 samples a second are new to this player.

## In the hall

`play/20270204/hall/hall-sound.js` has everything one hears in the hall: the music, the hum, one's steps, the machines' calls. `arcade-20270122.js` fetches it after the first picture, only when the visitor wants sound, and says `enter()` and `leave(why)`; `tune()` there decides from what is on the screen, so it may be called as often as one likes.

- **The entrance.** Who has not chosen yet finds two buttons on the loading picture, "Enter with sound" and "Enter muted". They stand in `experience.html`; the small script in its head shows them (`data-enter`), keeps a press that comes before the hall stands, and makes the sound's clock within that press (Safari wants that). The choice is `kw_snd` (`on`, `off`), one for the hall and all games. The next visit asks nothing; with `on` it sounds from the first press, as browsers demand. A game, a project or a way back by its address asks nothing and is muted until somebody chooses; the two guitar games keep their own rule until then.
- **Muted means muted**, in FRET NOT and STRING THEORY too: `host.sound.chosen()` tells `shell.js` that somebody has chosen. Their Sound button then says "Unmute", in the game's colour.
- **What is fetched:** nothing while the sound is off (not even the script). Else, after the mark `arcade-ready`: the script, `hall.json` (a phone: `hall-small.json`), `base`, `open`. Saving data: no music, only steps and hum. No file: the same, and it is asked for again after the next game. A line that is too slow or stops: a silence, then on from there in time.
- **Near a machine** (a game's middle within 2.5 m, or one sits in it; away again from 3 m; 0.3 s and 0.8 s before it is believed): `open` goes (tau 0.45: 4 percent are left after 1.5 s), the rest goes 6 dB back in 1.2 s. Forty percent of the free floor is within 2.5 m of a machine's middle; measured to a machine's edge it would be 78 and the tune would hardly ever play.
- **A game, a project page, the résumé:** from the press on Play it goes in 0.4 s, already on the last steps to the seat (who turns away there hears it again), then the clock of the sound stands still. Back: a breath of 0.6 s, then 2 s up, from where it was. Another tab, the Sound button: 0.12 s. The list and the map change nothing. The Music line of a game's pause list (`kw-arcade-music`) holds here too.
- **Level:** `LEVEL` 0.49 under the player's 0.36, about -33 LUFS at the ear with both layers: 6 dB under the music of CONE RUSH and POOL SNIPER with all its layers, 9 to 10 under FULL THROTTLE's (reckoned from the files' loudness and `names.js`). Steps, 2.9 a second when one walks and 2.6 when one runs (who runs takes longer ones; it was five a second): a row of them lies 8 dB under the piece, one step in its best band (mostly 100 to 200 Hz) 23 dB over it, 16 at its loudest tenth; the machines' calls 23 to 31 dB in theirs, 11 less from 5 m away (`second.py`; steps and calls recorded in the page). The counter's bells sound on five tones of D major. The hum of the lamps (100, 200, 301 Hz, a third of a semitone beside the piece's G and D, and louder than what is left of it beside a machine) is heard only when there is no music.
- **Two options of the player** (`music.js`) are used by the hall alone: `ease`, how fast `open` comes and goes, and `clean`, a new piece silent until its first sample. Without `clean` a joint of two pieces can let one sample through at full height (a small click, 3 or 4 in 349 s). The games still run without it.

Tests: `tools/play-tests/hall-sound.test.mjs` (the rules), `hall-sound-browser.cjs [group]` (the page: `entrance`, `muted`, `address`, `near and far`, `games`, `pages`, `no file`, `no module`, `phone`, `still`; about a minute and a half). A film with the page's own sound: `node arcade-film.cjs sound <out.mp4>`, then `music/hall/film.py`. The page makes all of it: its AudioContexts are replaced by ones that are worked out, a sixtieth of a second for every picture, with the page's own gains, places and moments; `film.py` lays each clock's sound at the pictures during which it ran, brings the whole to -18 LUFS with one factor, and a limiter catches the game's first knocks.

## Measured

| | both layers | `base` alone |
|---|---|---|
| loudness (master) | -17.6 LUFS | -19.9 LUFS |
| loudness range (wanted: 4 to 8) | 6.5 LU | 3.7 LU, a little under |
| true peak, decoded in Chrome at 48000 and 44100 | -3.2 dB (phone -3.6) | -5.3 dB (phone -5.7) |
| after coding | -18.0 LUFS (phone -18.3) | -20.3 LUFS (phone -20.4) |

- Quietest and loudest part of the form: walk -20.6 and door -22.2, lift -14.6 LUFS.
- Seam: before coding, the second round is the first one to -149 dB (the round is folded into a circle before the rooms and the master). Decoded in Chrome through the player, two and a quarter rounds: the first beat lies on the sample the list says (0 off, at three places, both layers); the difference from the original in the 5 ms round the seam is -47.9 dB, over the whole round -38.6; the sharpest corner there is a fifteenth of the sharpest within two seconds.
- `open` sent away at 200 s and called again at 230 s: on the same sample as before.
- Repetition (`repeat.py`): 68 bars, 68 different ones. No two bars of the sum, and none of `base`, are nearer than 4.6 dB (under 3 dB one takes them for the same). In the sum the bar four before is no more alike than the bar two or six before. In `base` alone there is a trace of four bars (likeness of its course 0.51 at four bars, 0.47 at three and 0.46 at five; at two bars 0.53). `open` alone has 11 pairs under 3 dB: the tune coming back, and two bars where it is silent. The bass and the cymbal never play a bar twice.
- Room (`room.py`), 2 to 5 kHz in windows of 50 ms, against the piece's own loudness: middle -23.0 dB, loudest twentieth from -14.2. The three games' pieces: middle -11.4 to -17.7, loudest -6.3 to -10.3. Against the hall's steps and machines: "In the hall", above.
- One loudspeaker: under 200 Hz nothing is lost over the whole (0.00 dB; the worst single window of 50 ms loses 2.3), 500 Hz to 5 kHz 0.6 dB. On a phone's loudspeaker the piece loses 2.5 dB and the tune leads; the bass is heard by its overtones, 12 dB under the tune.
- The coder's error lies under the music by 23 dB below 200 Hz, 14 dB from 0.8 to 2 kHz and 8 dB from 2 to 5 kHz (`base`); 20, 19 and 15 dB (`open`). Nothing above 11 kHz is left. That is coarser than the games' files, and is the price of the size.

## Make it again

    export HALL_TMP=<a folder of your own>          (about 1.5 GB)
    node music/hall/read.mjs end                    the score against its chords, no sound
    node music/hall/make.mjs --stems                the two layers and every part, 2.5 minutes
    node music/hall/make.mjs --once                 the sample: once through, with a written end that is no part of the loop
    node music/hall/pack.mjs                        the four files and two lists
    node music/hall/browser.cjs                     through the player, in Chrome (PLAYWRIGHT_MODULE)
    python music/hall/second.py [recordings of the page]   loudness, seam, clashes, tuning, bands once more, by programs that share nothing with the others
    python music/hall/repeat.py ; python music/hall/room.py ; node music/hall/known.mjs [more scores]
    node --test tools/play-tests/hall-music.test.mjs
