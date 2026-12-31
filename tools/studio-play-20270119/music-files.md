# The files of a game's music: what the player takes

For the one who writes the pieces. The player is `play/20270204/music.js`, the tool that packs is `music-pack.mjs`; how a game uses it: `README.md`, "Music".
Hand over WAV files; `node tools/studio-play-20270119/music-pack.mjs <folder>` makes the MP3 files and the list, and refuses what does not fit.
The pieces of `music/scores/` (rendered by `music/render.mjs`) are taken over with one word: `node tools/studio-play-20270119/music-take.mjs drive`, again after every change of a piece.
**Before the first release only:** the folder is under an immutable cache rule. Once it has been online, a changed piece goes into a new folder with a new date (`--to=`, the `folder` in `createMusic` of `music.js`, the rule in `vercel.json`).
The games load only `assets/play/20270127/loops/` and, for a set made later, the folder its line in `names.js` names (`folder: '20270128/music'`: POOL SNIPER's `jazz`, which took the place of `pool`); what `render.mjs --ship` writes into `music/` beside it (.m4a) is for listening and need not go online.

    <folder>/score.json   { "set": "drive", "bpm": 128, "beats": 4, "kbps": 128,
                            "layers":  { "base": {}, "beat": {}, "drive": { "heat": [0, 1] } },
                            "endings": { "won": {}, "lost": {} } }
    <folder>/base.wav  beat.wav  drive.wav  won.wav  lost.wav          48 kHz, 16 or 24 bit or float, one or two channels
    -> assets/play/20270127/loops/drive.json  drive-base.mp3  drive-beat.mp3 ...

`set` is the key of the game in `shell.js`: steering, brakeSim, drive, javelin, jacket, pool, weld, lineFollower, vineRobot, carbonSeat, scanner, materialTest (education for the building part of STRING THEORY).

**Layers.** They sound together and add up; none is a mix of the others.

| layer | sounds |
|---|---|
| `base` | from the start screen on (quiet there), always. It must stand alone |
| any other name without `heat` or `mood` (`beat`) | from 3-2-1 to the end of the game |
| with `"heat": [from, to]` (`drive`) | fades in while the game's heat (0 to 1) rises from `from` to `to`. Two of them, `[0, 0.6]` and `[0.5, 1]`, make two steps |
| with `"mood": "desert"` | only while the game is in that mood. Moods cross in about a second, in step. A mood may have several layers, each with `heat` too, and one marked `"start": true` sounds on the start screen |

**Loops.** Every layer of a game is exactly one loop long, to the sample, and all are the same. Cut it from the second round of the piece, so that what rings over the end is heard at the beginning. The player cuts no corner of its own:
it reads on past the end, so the seam is as good as the music's own. Best is a length that is a multiple of 160 samples (1/300 s): then it is whole at 44,100 too. 60 to 90 s; the length costs only bytes, not memory.
**GO falls on the first beat of the loop**: 3-2-1 lasts 2.1 s, and the player lays the loop so that its beginning meets GO. The last bar of the loop is therefore heard under the count: a good place for a fill. (A pause goes on where it was.)

**Endings.** `won` and `lost`, 2 to 6 s, dry start on the first beat. The loops fall away in a third of a second while it begins, at the next half beat. Afterwards the base comes back quietly at a bar line, so end on a chord it can follow. If the file begins a little before its first beat (a hand that is early), say how many samples: `"won": { "lead": 960 }` (at most 0.05 s).

**Level.** All layers together at full heat: about -16 LUFS, peaks at most -3 dB. Keep the levels between layers as they shall sound; the player turns the whole down by one fixed amount (README). No limiter that works on the sum: each layer is limited alone.
**Key.** The frame's bells are G5 (3, 2, 1), B5 (GO, best), D5 (the end), D6 and G6 (good): they sit well over E minor, G, B minor, D, A minor, C.
**Weight.** 128 kbit/s in stereo is 1 MB a minute. A layer that lives below 200 Hz can be one channel at 64 (`"drive": { "kbps": 64 }` with a mono WAV).
**Why MP3 without a reservoir.** Every frame can be decoded alone, by every browser's `decodeAudioData`. So a phone holds two pieces of 8 s of each layer that sounds, not the whole of all of them.
**Sets of 2027-01-31.** `lineFollower`, `carbonSeat`, `materialTest` lie in `assets/play/20270131/music` (`folder: '20270131/music'` in `names.js`), 80 kbit/s for the base and 64 for the drive layer.
