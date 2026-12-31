# The music studio

Writes the background music of the games: a score as data goes in, two layers that run in step and two endings come out. Everything is our own: the notes, the instruments, the rooms.
No samples, no libraries, no downloads, no music service. Nobody who built this can hear: every judgement below is a measurement or a rule of the craft. The ear that counts is the owner's.

    . <env>                                  $N node, $PY python with numpy and PIL, FFMPEG, TMP (parts, strokes and masters are kept there)
    $N score.mjs drive [won]                 every note against its chord, without rendering
    $N render.mjs drive [--ship] [--stems]   renders, reports, and with --ship writes assets/play/20270127/music/drive-*.m4a and drive.json. First time 60 to 100 s, then about 45 s
    $PY pictures.py roll  $TMP/out/drive-notes.json roll.png        the score as a piano roll
    $PY pictures.py sound $TMP/out/drive-full.wav sound.png         spectrogram, and the long spectrum beside a line of -4.5 dB an octave
    PLAYWRIGHT_MODULE=... $N browser.cjs     the shipped files as Chrome decodes and loops them, at 48000 and 44100
    $N film.mjs [drive]      $N film.mjs --only                     the game's film with the music under it, by the player's own values; the pieces one after another, with both endings
    $PY second.py drive [what ...]           a second meter, written apart from the first: bands against the mean record, single strokes, stillness, repetition, masking, tuning, timing, small loudspeakers (after --stems)
    $N listen-line.mjs <key> <heat.json> <out.m4a>  a file to listen to, from the files the player gets: a round with the drive layer coming and going, both endings; and what the packing cost, by bands
    $N ../music-take.mjs drive               the player's own form (assets/play/20270127/loops, MP3 frames): from the same masters. Run it again after every render

| file | what |
|---|---|
| `dsp.mjs` | filters, a filter that moves (stable while it does), bending at 4 to 8 times the rate, reverbs (plate, room, bar, hall), echo, chorus, compressor, true-peak limiter, WAV |
| `measure.mjs` | loudness (BS.1770: integrated, range, short, momentary), true peak, thirds and tilt, correlation, mono of the low end, clicks, seam |
| `drums.mjs` | a rock kit, a machine kit, a kit for a bar; 8 strengths and several takes of each stroke. Cymbals: single partials below 3 kHz, noise in half octaves above, each band dying at its own pace |
| `live.mjs` | the second producer's players: a bass played with two fingers (`twoFingers`), a lead that sings (`singing`), a machine's bass that talks (`talk`), and drums in ten strengths and nine takes (`kickOak`, `snareOak`, `ghostOak`; `kickTight`, `snareTight`, `ghostTight`) |
| `desks.mjs` | strings, wood and reed for the pieces that answer to the hand: `plucked` (one or several, before a wooden box of some forty modes), `bowed` (every player his own error, vibrato and scratch; `>` goes on in the bow, `/` slides, `m` leaves the string), `reed`; drums `kickDry`, `tick`, `tock`, `frame`, `tek`, `thump`, `slats` |
| `weave.mjs` | one voice after another: the same line so many beats later, in another place, every tone fitted to the chord that sounds by then (the canon of HOLD THE LINE) |
| `listen.mjs` | a round to listen to without the game: the shipped files, the drive layer opened by the game's own rules and its simulated visitor, both endings; `--tell`: how often it opens for poor and good players |
| `strings.mjs` | electric guitars and the bass, out of the guitar's own string model (`play/20270204/guitar-dsp.js`; the bass an octave down), through our own amplifier and loudspeaker curves |
| `craft.mjs` | players for the quiet ones: `fingers` (a small steel-string guitar), `bottle` (a slide on a low string), `upright` (double bass), `bars` (wooden bars, `~` rolls), `reed`, `jug`, `bellows`, `bowls` (glass, struck or rubbed), `air`; strokes `boot`, `hands`, `triangle`, `knock`, `sweep` |
| `synth.mjs` | electric piano, organ, vibraphone, saws (pads, stabs, leads), plucks, glass, strings, sub, grinding bass |
| `kits.mjs`, `mix.mjs` | where each drum stands; strips, ducking under the kick, rooms, buses, master |
| `score.mjs` | how a score is written (its head explains the notation), and the check of a score by itself |
| `club.mjs` | a small band at night: upright bass, old piano, vibraphone bars, wire brushes; clarinet and muted trumpet too, made and measured but not used (below) |
| `scores/*.mjs` | the pieces |
| `rooms-a.mjs` | players and drums made for HOT LAP, STRAIGHT UP and KEEP YOUR COOL (a filtered sequence, a bell of wire, bowed strings, horns, ice, a low guitar; a brush, hides, a pipe), and `fresh`: drum rows that never play a bar twice |
| `round.mjs` | the files to listen to: one round out of the packed MP3s, the drive layer and the climates as the game's own rules and bot call them, then both endings |

## The three pieces

| | FULL THROTTLE `drive` | CONE RUSH `steering` | POOL SNIPER `pool` |
|---|---|---|---|
| what | driving rock, played guitars, E minor | electronic, broken beats, A minor | electric piano, round bass, soft drums, a mellow guitar, G major |
| tempo, bars, round | 160.0, 64, 96.00 s | 170.0, 64, 90.35 s | 92.4, 24, 62.32 s |
| form | riff 4, verse 8, chorus 8, calm 4, build 4, lift 12, half 8, duel 12, home 4 | intro 4, ride 8, turn 8, calm 8, build 4, lift 12, half 8, drop 8, out 4 | door 4, theme 8, bridge 8, turn 4 |
| the drive layer adds | two loud guitars, a lead that answers the tune, a second voice, strings, crashes, toms, ride | a bass that talks, a counter tune and its second voice, chords off the beat, strings, open hats, shaker, claps, congas | organ, second guitar, vibraphone, strings, snare, ride, congas |
| both layers: LUFS, range, true peak | -16.0, 5.7, -3.5 | -15.9, 8.2, -3.5 | -15.9, 6.1, -3.5 |
| tilt, dB an octave | -4.9 | -4.8 | -5.5 |
| correlation, at worst, sides under 120 Hz | 0.85, 0.73, -29 dB | 0.87, 0.62, -39 dB | 0.89, 0.79, -36 dB |
| base alone: LUFS, range | -19.0, 4.3 | -18.9, 6.4 | -18.9, 5.2 |
| seam before the codec (rounds apart) | -110 dB | -88 dB | -44 dB (the room's tail) |
| Chrome: true peak of the decoded sum | -3.4 | -2.6 | -2.8 |
| notes, against the chord, semitones between parts | 2713, 0, 5 | 2507, 0, 1 | 735, 0, 4 (all passing) |
| both layers, bytes | 2,425,428 | 2,283,151 | 1,594,324 |

For comparison the songs of FRET NOT (`solo-render.cjs`): -14.2 to -15.1 LUFS, range 3.0 to 7.6, true peak -2.5 to -3.3, tilt -4.5 to -5.4, correlation 0.92, and a hill of 6 to 9 dB between 800 and 3000 Hz.
What is left as it is: FULL THROTTLE has 5 dB (base alone 7) too little at 157 Hz against a straight line, between the bass and the guitars. POOL SNIPER falls more steeply than the line; a quiet band with an electric piano does.
The click meter finds 6 in CONE RUSH's base: all lie on strokes of the kick, it is the beater.

## Four quiet ones (assets/play/20270201/music)

| | TIG MASTER `weld` | POINT CLOUD NINE `scanner` | GROWTH SPURT `vineRobot` | STRING THEORY, building, `education` |
|---|---|---|---|---|
| name, key | Slow Puddle, A minor | First Return, C with F sharp | Tip First, G major | Some Assembly, C major |
| what | a steel bar on one low string, a double bass, a brush; then a trembling guitar, a slow kick, a low organ | single glass bowls over a low C that swells, breath; then rubbed glass, small bowls in eighths, a warm group. No drum | wooden bars in threes over twos, a jug; then a low reed that walks up, hands, a second pair of bars | a small steel-string guitar and a foot; then a second one far behind, a bass, a held reed |
| tempo, metre, bars, round | 80, 4, 28, 84.00 s | 72, 4, 24, 80.00 s | 96 (dotted), 6/8, 64, 80.00 s | 96, 3/4, 44, 82.50 s |
| form | call 8, lift 6, back 8, low 6 | dark 8, wide 8, home 8 | eight times 8: sprout, climb, turn, higher, air, again, corner, reach | first 8, second 8, window 8, third 8, fourth 8, away 4 |
| both layers: LUFS, range, true peak | -16.0, 5.1, -3.5 | -16.3, 2.7, -4.1 | -16.0, 3.0, -3.5 | -16.9, 4.5, -4.0 |
| base alone: LUFS, range | -19.0, 5.0 | -19.3, 3.5 | -19.0, 2.5 | -19.5, 4.9 |
| tilt, dB an octave | -5.7 | -8.6 (dark on purpose) | -6.3 | -6.7 |
| correlation, at worst | 0.84, 0.52 | 0.82, 0.52 | 0.87, 0.67 | 0.76, 0.30 |
| on a phone, both layers | -19.7 | -18.7 | -18.5 | -18.6 |
| the tune heard under all the rest (`mask`) | 96 % | 98 % | 99 % | 98 % |
| seam before the codec (rounds apart) | -70 dB | -59 dB (glass still ringing) | -149 dB | -150 dB |
| both layers, bytes (kbit/s a layer) | 1,699,680 (80) | 1,620,000 (80) | 1,620,000 (80) | 1,335,936 (64) |
| level in `names.js` | 0.8 | 0.8 | 0.8 | 0.6 |

- **The levels** (first 0.65, 0.6, 0.65, 0.6; the first three raised to 0.8 when all pieces were laid side by side: 2 to 3 dB below their neighbours one would have reached for the volume. With 0.8 every word still comes through at 97 % or more of 400 places, both layers open, and the sounds that run on (arc, patter, creak, fan, motor) stand 4 dB or more over it in one third of an octave for 96 to 100 % of the time; the figures here are for the first levels, take 1.8 to 2.5 dB off) come from the games' own sounds, worked out by Chrome without a loudspeaker and laid against both layers in thirds of an octave (the strongest thirds of each sound against what the music has there nine tenths of the time). Every word stands 9 dB or more over the music at its best third, most 13 to 30; only the puff of the robot has 5, and a plastic part lifted off the bench 2 over the waltz.
  The running sounds are nearer: the arc's hum +2 to +3 dB over both layers and its hiss above 4 kHz +1 to +4, but -4 to -8 between 1 and 2 kHz (without the drive layer 2 to 6 dB more); the beam's patter +4 to +10 from 800 to 2500 Hz; the creak of the skin +1 (794 Hz) and +5 (1587 Hz) with everything on and +12 without the drive layer, which is shut when the robot is stuck.
- TIG MASTER is in A minor, not in the E minor of the plan: the arc hums at 120 and 240 Hz, between B flat and B, and B would have stood against it in every second bar.
- **Repaired after the first measuring:** the slide and the bass had no bottom and stood still, the drums lay 7 to 12 dB too low (weld); the glass had nothing above 3 kHz, by its figures little more than sine tones: it has a finger's touch now, and its tails were cut off six seconds after the round, a click at 5.98 s of the loop: `rings` in the score says how long they may ring (scanner); the small drums lay 5 to 18 dB too low, the reed stood still, the shaker came 12 ms late, and the hands clapped one bar thirty times (vineRobot: 55 % of their bars are now note for note an earlier one, the other small drums 70 to 74 %; POOL SNIPER's 67 to 92 %); the steel strings had no top, held tones rubbed against the tune, the bass came 30 ms late (education).
- **Not a known tune?** The rows of steps of each tune were compared with 56 rows of widely known ones, written down from memory. Three heads were changed for it: the scanner's first four tones (steps and rhythm lay too near), the welder's first five, and the start of GROWTH SPURT. What is left: four equal steps in a row at most (six in GROWTH SPURT, a piece of a scale). Counting steps that differ by one semitone as equal, five to seven in a row are found in each tune, none at its beginning (the rhythm was compared for the two longest only, and is another one): seven in bars 47 and 48 of GROWTH SPURT, where a run falls down a D7 chord; six from bar 4 of Some Assembly, where only two steps are really the same. A list from memory is not every tune there is.
- **What a round of the game hears:** GO is always beat 0. A seam lasts 22 to 33 s, a scan 16 to 50 s, a way in and out 46 to 55 s (the written players), so most goes never reach the second half of a piece; the tunes stand at the beginning for that reason.
- 80 kbit/s a layer: decoded, base plus drive lie 21 to 25 dB under the music itself up to 1 kHz, 10 to 20 dB from 1 to 4 kHz, 4 to 10 dB from 4 to 9 kHz. Brushes and shakers lose most; 128 kbit/s would give 3 to 4 dB there and cost 60 % more.
- In the real player (Chrome, offline): the first beat lies at sample 0 of the go, the round closes without a step, the end begins, 14 to 15 MB decoded at most.

## The second look

`second.py` knows nothing of `measure.mjs`. FULL THROTTLE and CONE RUSH before it (40 and 44 bars) and now, both layers unless it says otherwise; "mean record" is the average spectrum of 12,345 recordings (Elowsson and Friberg, AES 142, 2017), 0 = its middle:

| | FULL THROTTLE before, now | CONE RUSH before, now |
|---|---|---|
| bars, seconds a round | 40, 60.0; 64, 96.0 | 44, 62.1; 64, 90.3 |
| sub, edge, air against the mean record, dB | +14.5 +7.0 +9.7; +10.2 +2.7 +3.3 | +18.1 +2.9 +8.0; +14.0 +1.8 +4.4 |
| snare: middle of its power; its share of all above 4 kHz | 3797 Hz, 58 %; 322 Hz, 40 % | 223 Hz, 48 %; 234 Hz, 41 % |
| kick: strengths; where it settles | 2, A1 -8 cents; 4, B1 +4 | 1, Ab1 -9 cents; 3, A1 -2 |
| under 150 Hz: kick over bass; bass alone under the kick, dB | 12.3, -12.7; 5.1, -5.1 | 6.4, -4.0; 5.7, -3.9 |
| bass: tones that repeat the one before; rhythms; bars that come again note for note | 71 %, 3, 38 %; 18 %, 15, 5 % | 70 %, 5, 49 %; 29 %, 20, 16 % |
| grinding bass (CONE RUSH): the same, and how far its colour moves in a long tone | - | 79 %, 3, 56 %, 1.6 dB; 4 %, 18, 14 %, 2.0 dB |
| lead: how far its colour moves in a long tone, stillest; rhythms | 0.96, 0.21 dB, 9; 1.39, 0.57 dB, 22 | 2.26, 1.77 dB; 2.44, 1.81 dB |
| bars that come again: kick, snare, hats | 74, 72, 80 %; 41, 43, 40 % | 73, 69, 77 %; 42, 40, 47 % |
| heard under the rest: hats | 26 %; 57 % | hats 33, shaker 16, clap 4 %; 60, 50, 39 % |
| percussion against the beat, ms | within 6; within 6 | shaker +22, clap +10; +0.5, +0.7 |
| lost in mono above 5 kHz | 0.6; 0.8 dB | 2.5; 1.1 dB |
| base on a telephone, LUFS | -21.4; -21.8 | -22.4; -21.5 (`hum`, the bass line again an octave up, 3 dB under the loudest there) |

What it still finds, plainly: the sub of CONE RUSH is a sine and stands still (0.23 dB in a long tone), so does the bass of FULL THROTTLE (0.26). One snare still makes 40 % of everything above 4 kHz. Toms and congas are nearly the same stroke each time (alike 0.84 to 0.98). Held strings repeat 69 % of their bars, the pulse 53 %, the arpeggio 47 %, the off-beat chords 78 % of their tones. Everything stands 10 to 14 dB over the mean record below 50 Hz, as music with such a kick does, and FULL THROTTLE 5 dB under the straight line at 157 Hz. The guitars, drums and rooms are models; no hand and no real room is in them.
Tunes were held against 56 known ones written down from memory (their steps, not the rhythm); the longest agreements left are six tones of a scale or a chord, and tones that merely repeat. That is not a search in a catalogue. The chords of the choruses (G D Em C; Am F C G) are common property and heard everywhere.

## HOT LAP, STRAIGHT UP and KEEP YOUR COOL

Set folder `assets/play/20270130/music`. Nobody has listened to these; every figure is measured on the renders.

| | HOT LAP `brakeSim` | STRAIGHT UP `javelin` | KEEP YOUR COOL `jacket`: desert, snow, volcano |
|---|---|---|---|
| what | electronic, straight and tight, B minor: a filtered sequence, a tune of struck wire, short chords | bowed strings in sixteenths, a horn, low drums, D major with G sharp | one five-tone tune in A in three modes: a dry low guitar with hands on hides; a bell of ice with drifting strings; short brass over a torn bass and low toms |
| tempo, bars, round | 128.0, 48, 90.00 s | 144.0, 52, 86.67 s | 100.0, 36, 86.40 s |
| form | launch 4, line 8, straight 8, apex 8, glide 4, dark 8, home 8 (the first 28 bars are one whole arc: a lap lasts about 52 s) | lift 4, climb 8, over 8, shaft 4, high 8, wide 8, again 8, near 4 (the first 32 bars, 53 s, are one whole arc) | out 8, down 8, on 8, turn 8, home 4; a call every four bars, because a climate lasts 7 to 13 s; every other one is a relative of the first (the four relatives were held against the known tunes too: a first try had six tones in a row as in two of them and was changed; now five, a piece of the five-tone scale) |
| the drive layer adds | a second sequence, chords off the beat, a glowing chord, a voice that answers the tune, a high call, brush, clap, open hats, shaker | a group of horns, the bass in eighths, high strings, snare, rolls, ride, cymbals | desert: struck chords, a reed, a drone, a drum kit; snow: low strings in eighths, a second bell, a middle voice, toms; volcano: brass chords in threes, a grinding line, a cry above, snare |
| both layers: LUFS, range, true peak | -15.9, 4.8, -3.5 | -15.9, 6.1, -3.5 | -16.0, 3.2, -3.5; -16.0, 3.0, -3.5; -16.0, 2.7, -3.5 |
| tilt, dB an octave; base alone | -5.6; -5.9 | -5.7; -6.2 | -5.3, -5.5, -6.1; -5.8, -5.3, -9.1 (the volcano's base has nothing above 3 kHz, as planned) |
| correlation, at worst, sides under 120 Hz | 0.91, 0.81, -32 dB | 0.90, 0.64, -34 dB | 0.95, 0.90, -37 dB; 0.86, 0.69, -38 dB; 0.89, 0.77, -31 dB (before the drives are laid together) |
| base alone: LUFS, range | -18.9, 4.0 | -18.9, 5.0 | -19.0, 3.4; -19.0, 3.2; -19.0, 2.8 |
| rounds apart before the codec | -65 dB | -79 dB | -142, -35 (the hall's tail), -88 dB |
| notes, against the chord, semitones between parts | 1767, 0, 8 (all the flat second over B, meant) | 1575, 0, 0 | 1124, 5 in passing, 0; 855, 0, 2; 1490, 11 (the flat second, meant), 18 (the same) |
| drum bars that come again note for note | kick, snare, rim, brush, clap, shaker 0, hats 1 of 47, open hats 17 of 21 | kick, toms, snare, brush, shaker 0, ride 1 of 24, crashes 6 of 12 | 0 but for the ride in the snow, 2 of 36 |
| the bass under the kick below 150 Hz; tune heard over the rest | kick 5.4 dB over; 97 % of its power | kick 9.1 dB over the bowed bass (the sub not counted); 97 % | kick 1 to 2 dB over; 94, 97, 94 % |
| kbit/s base, drive; bytes together | 80, 64; 1,637,712 | 80, 64; 1,578,096 | 40 mono under all, 64 for a climate, 48 mono for its drive; 1,660,296 sound at a time, 4,107,048 in all |

What gave way: 90 s in two layers at 128 kbit/s would be 2.9 MB, the plan allows about 1.6. So the length stayed and the rates went down. The coder's error in HOT LAP (signal over error at 500 Hz to 1 kHz, 4 to 8 kHz): 19, 4 dB for the base at 80 and 18, 3 dB for the drive at 64, against 22, 7 and 22, 8 dB at 128.
`take` in a score says what a layer may cost: `{ base: { kbps: 80 }, drive: { kbps: 64, mono: true } }`.

The three climates: `scores/jacket.mjs` holds the roots, the tune and the packing, `jacket-desert`, `-blizzard`, `-volcano` what stands above. Each is rendered as three nested masters (`root`, root and climate, everything), the files are their differences; the root layers of the three are the same to 0.003 of full scale, so one file serves all (`base`). Render all three before `music-take.mjs jacket`. While one climate goes over into another both sound for about half a second, and in 14 to 27 of the 36 bars a tone of one then lies a semitone beside a tone of the other (most of them the volcano's flat second); the roots and the tune's own tones agree always. The endings are the desert's.
Against the games' own sound (from their films; the music whole at -25 LUFS, level 1; HOT LAP's game at the -23.5 measured before, the other two taken as -24, which was wrong: measured from their films KEEP YOUR COOL plays at -14.9 LUFS and STRAIGHT UP at -18.6, so there the game covers more of the music than these figures say, and should come down): of the game's power between 160 and 5000 Hz 98 % stays heard in HOT LAP, 97 % in STRAIGHT UP, 96 to 97 % in KEEP YOUR COOL, and in no band under 92 %; of the music 93, 96 and 95 %. So `level` is 1 for the three. The words and signals, measured one by one later over 400 places with both layers open: each stands out at 97 % of them or more.

Memory at a change of climate was not measured with this set, neither on a phone nor on the desk.

## Three pieces that answer to the game

Set folder `assets/play/20270131/music`; the lines for the games are in `../README.md`, "Music". Figures of the masters; nobody has listened.

| | HOLD THE LINE | BEAT THE CURE | STRETCH GOAL |
| --- | --- | --- | --- |
| score | `lineFollower.mjs` | `carbonSeat.mjs` | `materialTest.mjs` |
| beats, bars, round | 125, 44, 84.48 s | 112.5, 40, 85.33 s | 90, 32, 85.33 s |
| key | G, the seventh flat | D dorian | B phrygian over one bass note; the last eight bars dorian |
| idea | four plucked voices, one line in canon a beat apart, from left to right: two in the base, two in the drive | a hand on the table knocks every beat and never does anything else; a tune hardens: long bows, separate bows, short strokes | a question of five tones that nobody answers; over it bows in octaves that climb without end, faster every two bars, the low ones fading in and the high ones out. Won: the question is answered and the line arrives |
| both layers / base, LUFS | -16.1 / -19.0 | -15.9 / -19.0 | -16.0 / -19.0 |
| range, true peak, correlation | 6.1, -3.5 dB, 0.85 | 5.4, -3.5 dB, 0.83 | 5.3, -3.5 dB, 0.84 |
| on a phone's loudspeaker (`small`) | -18.2 / -21.9 | -18.1 / -21.2 | -18.2 / -21.6 |
| against the mean record (`bands`), 60 Hz to 16 kHz | +3.7 to -5.0 dB | +5.0 to -2.3 dB | +3.0 to -1.6 dB |
| the same under 60 Hz | +7.8 | +4.0 | +8.6 (base alone +11.7: the bass stands on one low B) |
| the round closes at | -95 dB | -128 dB | -94 dB |
| base and drive, KB | 835 + 668 | 843 + 674 | 843 + 674 |

What was repaired after the first render of each: plucked and struck tones stood still (now every partial is two that beat against each other); a reed bass stood still (0.26 dB; its breath now moves it 0.84 dB); shaker, brush and slow bows were late by 14 to 50 ms (now under 12); base layers were dull above 4 kHz (a brush, brighter strings); the climb lay 8 dB too low; below 80 Hz there was too much in STRETCH GOAL.
The packed files keep 80 and 64 kbit/s, so that both stay near 1.5 MB. Laid together they lie 16 to 18 dB from the master: below 4 kHz the coder's error is 15 to 24 dB under the sound, above 8 kHz hardly 2 dB, and 12 to 16 kHz loses 6 to 14 dB. With 112 and 80 kbit/s (2.05 MB) that loss would be 2 to 3 dB. Played through `music.js` in Chrome (headless, 108 s each): beat 0, 40 s and the second round 0 samples from their places, the ending sounds.

## POOL SNIPER's jazz (`scores/jazz.mjs`), in place of the electric piano

On 29 December 2026 the owner asked for old jazz at the pool table, heard this piece (`jazz-pool-sniper.m4a`) and accepted it: repair real faults only, leave its character alone. The game takes the set `jazz` from `assets/play/20270128/music/`; `scores/pool.mjs` and the files `pool-*` stay as they are, but no game asks for them and they need not go online.
The tune is the chorus of a song of 1926, in the public domain in the United States: sources, dates and the countries that are not cleared in `JAZZ-RIGHTS.md`. Arrangement, solos, bass line, endings and every sound are ours.

| | |
|---|---|
| what | upright bass, brushes, piano, hollow guitar, vibraphone, C major; 118.03 a minute, 48 bars, 97.60 s |
| form | the tune in two 8, walking 8, stops 4, vibraphone 4, piano 7, break 1, the tune again with answers 8, home 8; endings of 5.4 and 5.0 s |
| the drive layer adds | rhythm guitar four to the bar, answers of the piano, ride cymbal, flicks of the brushes, crash, floor tom |
| both layers | -16.0 LUFS, range 4.9, true peak -3.5, tilt -5.3, correlation 0.90, sides under 120 Hz -38 dB. At worst 0.41 (base 0.33): only in the break, bar 32, where the brushes play alone at -35 dB; every other half second is above 0.6 (base: one at 0.60), and in mono no bar loses more than 0.5 dB |
| base alone | -18.9 LUFS, range 5.0, true peak -5.0, tilt -6.1 |
| seam before the codec (rounds apart) | base -43 dB, both -40 dB |
| notes, against the chord, semitones between parts | 1445, 0, 8 (chromatic tones of the printed tune over the bass or the rhythm guitar) |

- **Swing** (`eighths`, `breath`, `feel.late`; `jazzClock` in `score.mjs`): cymbal, bass and piano play the second eighth at two thirds of the beat, a little otherwise in every bar. The soloists come 22 to 28 ms late on the beat and meet the cymbal between the beats, so their own eighths are 1.55 to 1.6 to 1. The bass is plucked 7 ms early; its tone needs about 15 ms to stand, so it is heard 7 ms after the beat. Read back from the finished stems: brushes and bass 2.0 to 1, guitar 1.54, piano's solo 1.55, vibraphone 1.65.
- **Who may carry the tune** was measured on the same 16 bars: how far the colour moves within a tone, and how far two strokes of the same tone differ. Vibraphone 5.1 and 7.6 dB, hollow guitar 3.4 and 5.0, piano 3.2 and 2.9, clarinet 2.3 and 2.6, muted trumpet 1.2 and 0.7. The last two hardly move, which is what makes an artificial wind sound artificial: they stay out.
- **The room, the warmth, the age:** every part goes into the small `bar` room (`send`), which lies 11.7 dB under the dry band and rings 0.66 s. `tape` on the drums and on the master rounds what is loud: a tone at -9 dB gets its second and third harmonic at -43 and -39 dB. The piano is `old: 1` (the strings of a tone about 1.3 to 2.2 cents apart, no two keys alike), the guitar goes through an open cabinet cut at 5.2 kHz. No crackle, no hiss.
- **In the game:** `take.drive.heat` is [0.25, 0.95] instead of [0.05, 0.85], so that the rhythm guitar and the cymbal are hardly there on an ordinary shot (0 at the break, 0.22 after it) and come with a row: 0.62 after one ball, 0.90 after two, whole for the winning one. `level` is 0.75 (the electric piano had 0.8): brushes lie where the cushions sound, and with 0.8 the cushions stood 5 dB less above the music than before.
- **In the film of the game** (the player itself, worked out offline): the music lies 6.8 dB under the loudest twentieth of the game (the electric piano, the same way: 7.4). Between 1 and 8 kHz the balls stand 28 dB over it, the pockets 7, the cushions 6 (middle values; before 27, -1, 10). `film.mjs` and `browser.cjs` still know only the three older pieces.
- **`--ship` is for listening only** here: the `folder` of the score sends the .m4a to `20270128/listening`, away from the player's files, because every file of a set must stand in its list. The player's form: `$N ../music-take.mjs jazz --to=<here>/assets/play/20270128/music`.
- **Two faults repaired after he had accepted it** (every pitched instrument is the same to the last bit, and no third of an octave of the whole moves by more than 0.2 dB): (1) `takes: 37`: brushes and cymbal had 5 or 9 recordings of each strength, so that the same cymbal stroke came back 24 times in a round, the hi-hat 16 times; now at most 8 and 4. (2) The drive layer is written at 128 kbit/s like the others, not 96: the coder's error between 5 and 8 kHz, where cymbal and brushes lie, was 5 dB under the sound and is 7 now. 0.4 MB more, 3.2 MB in all.
- **What still sounds made, by the numbers** (left alone, because it belongs to what was accepted): the vibraphone stops at the end of a written note instead of ringing on; the strength of the tones in a solo has nothing to do with the shape of the line; the tempo is dead straight for all 48 bars and every hand errs for itself. Each has been tried and measured; the changes would be heard, so they need his word first.
- The range is at the lower edge of what rule 9 asks for; a small band that must stay under the balls has no quiet opening.

## What the files hold

- 48000 Hz, AAC-LC 96 kbit/s, from Windows' own coder (`aac_mf`): measured against ffmpeg's `aac` at the same size its error lies 10 to 14 dB lower up to 800 Hz, 7 dB at 1.6 kHz, 2 to 3 dB above. (It exists only on Windows. Elsewhere: `encode(..., { coder: 'aac' })`.)
- Beat 0 lies 20 ms into every file (`first`): a hand may be early. A layer holds a clean start, the round, and a few beats more. `loop.from` to `loop.to` is one whole round, away from the codec's edges. Start at 0, loop between the two.
- **The drive layer is a difference**: master of everything minus master of the base. Base plus drive is therefore exactly the finished mix, at any moment, and the drive layer alone is not meant to be heard. Both must start at the same sample.
- The drive layer may open at any bar. Opens over a quarter of a second to a beat, closes over two beats or more.
- `<key>-won`, `<key>-lost`: start on the next beat or half beat while the loops fall within a tenth of a second.
- `<key>.json`: beat, bars, sections with their seconds, loop, layers, endings, bytes, the rule in words. A player that can may jump at a bar line to `build` or `lift` when the last lap begins; the films do that at a cut of the picture.
- Decoded, a layer is about 25 MB. Do not hold more than one game's; the player in `play/20270204/music.js` reads in pieces instead and never holds a whole one.

## In the films

`film.mjs` does what the player does, value for value: beat 0 on GO, start screen at 0.55, the drive layer by the line that `../README.md`, "Music", proposes for each game, worked out from the game's own state (neither race carries that line yet), 0.25 s to open, 0.8 s to close, 4.4 dB back for a moment at the machine's words, the ending at the half beat after the result, the base again at a bar line, all of it at `LEVEL` x the game's `level`.
The two races were driven by the simulated visitors of their own tests, in private copies of the two games (play-real 332de891, play-cone 48ddce24, both with the accepted voice of the car, play-voice f9631790); each copy wrote down heat and words for every picture. Where the picture is cut and time jumps, the music stands where it would really be, to the nearest bar.
At the players' levels (1.2 and 0.8) the game lies 5.6 dB(A) (FULL THROTTLE) and 4.3 dB(A) (CONE RUSH) over the music while it runs; of the car's own sound between 160 and 5000 Hz 92 to 100 % stays heard, of every word 97 % or more (all of them measured; the nearest to the music are the split time at +4 dB, a rub at +7 and the gap closing at +8). So the levels stay. FULL THROTTLE lasts 3 to 4 minutes: there the round is heard two or three times. CONE RUSH lasts about 82 s, less than one round.
In the film of POOL SNIPER the older rule holds: the music 9 dB under the game's loudest twentieth.

## How to write the next ones

1. **Time and weight.** The player's MP3 takes 16 kB a second and layer: 96 s in two layers are 3.1 MB. A round longer than the game is long spares the visitor the repeat; where the game is short, 60 s do. `beat` is a whole number of samples, and the round a multiple of 160 samples (whole at 44100 too). `join` about 2.5 to 3.5 s: as long as the rooms ring.
2. **Key.** The frame's bells are G5, B5, D5, D6, G6: E minor, G, B minor, D, A minor, C and their relatives sit under them.
3. **Form first, then chords, then the tune.** A quiet opening of 4 bars, A, B, a break, a build, a lift; the last bar is a fill that leads home, because it sounds under 3-2-1. A tune of two or three small steps and one leap, said, answered, left alone for a while. Not one bar like the one eight bars ago in every part.
4. **Bass and kick speak together**, and the bass approaches the next root by step in the last half beat. Middle voices move by step: write chords as voicings (see `V`, `P` in the scores), not as names.
5. **Base:** must stand alone, with pulse, chords and the tune. **Drive:** everything that makes it big, and the tune again an octave or a colour higher. `trim` moves a base part when both sound.
6. **Leave room.** In the races the electric drive and its tyres own 300 to 1700 Hz: no lead held there over bars; kick and bass below 100 Hz and the hats above 2.5 kHz are free. The machine's words lie at 1 to 3 kHz: no part may sit there all the time; what does is cut by 2 to 3 dB.
7. **Check without sound:** `score.mjs` until nothing stands against its chord. Semitones between two parts for longer than 0.4 beat: change the voicing, not the tune (a seventh under a root, a ninth beside a third are the usual ones).
8. **Balance by `loud`** (LUFS of each part where it plays): kick -20 to -22, snare -22 to -24, bass -21 to -24, lead -21 to -23, chords -25 to -27, pads -27 to -30. `heard` in the report says how far a tune stands over all the rest between 500 and 4000 Hz: -4 to +3 dB is in the picture.
9. **Then the figures:** both layers -16 LUFS, base -19, range 5 to 9 (`rides`, dB for each section), tilt about -4.5, no third more than 5 dB off the line between 50 Hz and 10 kHz, correlation above 0.6, limiter under 1.5 dB. Then look at both pictures.
10. **Names.** No tune, riff, progression with its lead, or beat of a known piece, and nothing written "in the manner of" one. If a line comes too easily, change its rhythm and one of its leaps.

The next eight games and the hall, one paragraph each: `<work>/tmp/music/NEXT-TRACKS.md` (proposals, not decisions).
Bars of three or six: `bar: 3` in the score (4 without it); a drum row holds 4 steps for each beat or a divisor of that. `count: 2` where the player shall count two written beats as one (6/8 in eighths). `'C:2 G:1'` changes the chord within a bar. `folder: '20270201/music'`: where `music-take.mjs` puts the files. FULL THROTTLE, CONE RUSH and POOL SNIPER came out byte for byte as before.
