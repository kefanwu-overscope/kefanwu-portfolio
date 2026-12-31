# The two guitars: where the strings are, how they sound, what fingers do (2026-12-28)

The owner asked: press whichever fret and hear that note, just like the real thing. Everything else here is our own choice and can be changed.

| file | what |
|---|---|
| `play/20270203/guitar-map.js` | strings, frets, pickups, switch and knobs of both guitars in the model's own coordinates; point on the neck to string and fret; the drawn shape of a string; how much neck fits a screen |
| `play/20270203/guitar-dsp.js` | the sound, sample by sample. One file without imports (`guitar-pedals.js` takes three small functions from it): it is the audio thread's worklet, the fallback's code and what the tests run |
| `play/20270203/guitar-pedals.js` | eight effect pedals and six boards behind the voice, and the rack the page talks to: see "The pedals" |
| `play/20270203/pedal-board.js` | the pedals before the player: the row of ready sounds, the open pedalboard, the number keys: see "The pedals in the picture" |
| `play/20270203/pedal-boxes.js` | the eight pedals as objects: steel, knobs, foot switch, lamp, leads |
| `play/20270203/guitar-voice.js` | starts and stops the sound in the browser, passes events on |
| `play/20270203/guitar-core.js` | the rules: fingers, keys, chords, strum, bend, the exercise. Also the bot |
| `play/20270203/telecaster.js`, `education.js` | the two plays: three lines each, which guitar and which body |
| `play/20270203/solo-*.js` | the third game of FRET NOT, Solo: see `solo.md` and `solo-music.md` |
| `play/20270203/guitar-play.js` | the play itself: camera, fingers, knobs, keys, strip, row of notes, what the display says |
| `play/20270203/guitar-view.js` | where the camera stands. Numbers only, tested |
| `play/20270203/guitar-stage.js` | lamps, the wall behind the guitar, the published model made ready, knobs and lever that turn, the marks of light |
| `play/20270203/guitar-strings.js` | six strings drawn anew: pressed, bent, swinging |
| `tools/studio-play-20270119/guitar-measure.mjs` | measures the published models (found through `models/room-current/index.json`) |
| `tools/studio-play-20270119/guitar-analyse.mjs` | measures the sound; `--wav <folder>` writes listening files |
| `tools/studio-play-20270119/pedals-measure.mjs`, `pedals-pictures.cjs`, `pedals-film.cjs` | measure the pedals, draw what was measured, make the listening film |
| `tools/studio-play-20270119/guitar-browser.cjs` | one short headless Chrome: worklet, fallback, first click |
| `tools/studio-play-20270119/guitar-frame.cjs` | another: inside the plays' shared frame, sound through its limiter and the strings, frets and lever of `ctx.models.detail()` against the map |
| `tools/studio-play-20270119/guitar-live.cjs` | plays by mouse in Chrome, writes down what goes to the loudspeaker and compares it with the same events on paper |
| `tools/studio-play-20270119/guitar-speed.cjs` | frame times, loading, memory. Only on a quiet computer |
| `tools/studio-play-20270119/guitar-film.cjs` | films with sound of both guitars and of the Solo: the page's clock moved by hand, real mouse, key and finger input |
| `tools/studio-play-20270119/film-sync.py` | reads from a finished Solo film how far its sound lies from its picture |
| `tools/play-tests/guitar-browser.cjs` | the check in Chrome: all 138 places by touch, picture and sound agree, both games, keys alone, a visitor (FRET NOT; `kit-guitar.cjs` runs the same on STRING THEORY's guitar once it is built) |
| `tools/play-tests/guitar-{map,voice,core,view}.test.mjs` | `node --test tools/play-tests/guitar-*.test.mjs` (the pedals: `guitar-pedals.test.mjs`, in Chrome `pedals-browser.cjs`) |
| `tools/play-tests/pedal-board-browser.cjs` | the pedals in the picture, in Chrome: every state at six sizes, mouse, keys and thumb, notes and points unchanged, cost, leaving |

On the wire about 23 KB (gzip) for all four runtime files, loaded with the play.

## The models

- Both have 6 strings and 22 frets, a nut, two pickups (the bridge pickup at a slant), a three-way switch, a volume and a tone knob. The strings and frets of the two are the same; the models differ in where they lie.
- The frets of the published models stand on 2^(-n/12) of the string: the worst of the 22 is 0.12 cent off in the room's file (its points are rounded), none in the named package.
- Frame: x from the bridge to the nut, y out of the front, the thick string at the smallest z, as in the glTF scene of the room's model. The room scales and turns the exhibits, so take a world point through `worldToLocal` of that scene first. `toPackage()` leads to the package's frame (`assets/studio-motion`, z up).
- The switch lever and the knobs: the knob nearer the switch is volume, the other tone (known from the package's part names). As drawn, the lever leans 20 degrees toward the bridge. On a real guitar of this kind that is the bridge pickup, so `LEVER` gives the three turns: as drawn for the bridge, upright for both, the same lean the other way for the neck. **The published telecaster tour has it the other way round**: its lever stands as drawn while the words say neck pickup, and turns toward the neck for the bridge pickup. Which is right for the owner's own guitar is a question for the owner; nothing was changed there.

## The scene

A play on the stage of the frame (not in the room): the guitar hangs before a light wall with a few soft stripes of the arcade's colours, blue behind the white Telecaster, nearly white behind the navy kit guitar, its shadow on it.

- **The model** is the published package (`ctx.models.detail(key)`), its own finishes. What does not move is joined, one mesh for each finish; the parts of the tour that belong to its making are left out. Volume and tone knob and the lever turn about their own axes. The Telecaster's knobs have no mark in the model, so a set screw was added: without it nobody sees them turn.
- **The strings** are ours (the published ones cannot be pressed), along `stringShape()`: down to the board behind the fret, aside with a bend. The thick three have their winding, drawn only where its rings are wider than a pixel. The published ends behind the saddles and on the tuners stay.
- **The swing.** A string that sounds swings some hundred times a second; a picture shows a band with two brighter edges. That band is drawn: at each place the share of the time the string covers it, so it is wide and pale after a hard pluck and closes to a line as the note dies. At first it has the corner of the pluck, later an even arch. It is still beyond the finger. Its width follows the rules' `ring`, which follows the sound's dying times. The width itself is a little more than real (`WIDE`, about a third of the way to the next string; `CLOSER` 1.35 times that in the close views).
- **Marks of light** lie on the wood: a soft patch under a finger, one under the pointer where the next note would be, rings and patches of a chord, the lit note and the one after it, a red patch with a cross where it was wrong.
- **Shadows** use a filter of our own (nine weighted looks): three.js's five scattered ones looked like woven cloth on the pale wood. The lamp grows weaker away from the middle of the neck.

**The light** (29 December 2026; `guitar-light.js` holds what both guitar games share)
- One stage lamp from the upper left, barely warm (a warmer one turns white lacquer cream), little fill. One film for every mode (`FILM`): three.js builds each material once for a film.
- What lacquer, chrome and strings mirror is a room of plain boxes (`mirrorOf`): dim neutral walls, a dark band all round, two dark fields and thin bright tubes. One pair of tubes is overhead, where the front shows it on the start screen; one is high on the left wall, where it shows from over the neck. The places come from the reflected rays, not from taste: move the camera and they have to be worked out again.
- Metal takes that room by a strength of its own (`shine`), because `environmentIntensity` alone would light wood and paint with it. The maple shows its grain, and a quarter of its yellow is held back, because the lamp would bring it out too strongly. The shapes of the models are untouched.
- The wall (`guitar-ground.js`) is a picture painted once for each window size: blue plaster with clear glass tubes, the light they throw, and a darker edge. The guitar's shadow lies on it as a plane of the world, with the lamp's sharp and wide shadow, a contact shadow straight behind, and the grain of the plaster. No shadow and no grain lie on a tube: the wall picture's alpha says where a tube is.
- The plaster's grain is an AI generated picture (Nano Banana 3 through Higgsfield, December 2026), the small copy on every device (66 KB). It lies there at half its depth (`GRAIN.deep`): any deeper the wall looks like leather. There is no amplifier in the game.
- Contrast before and after, same boxes of the same picture (1440x900): chord word on the wall 4.8 to 6.9, chord label on the board 11.7 to 13.9, strings on the board 10.4 to 11.6, lit note on its fret 11.6 to 13.7, Solo's tiles on their lanes 16.2 both. Only the pedals' dark print on the white box is lower: 15.4 to 14.2.

**The camera** (`guitar-view.js`)
- Start and result: near the body, the neck leaving the picture (`COVER` and `cover()`, one place for each guitar, window shape and moment); Solo's start screen keeps the whole guitar beside its list of songs. After Start it goes to the neck by itself, 1.25 s; a touch on the way plays already, wherever the string is at that moment.
- A wide screen (from 21 px between strings at the nut for a mouse): one view with the whole neck, the strings over the body, knobs and switch. 1440x900: 25 px between strings at the nut.
- Phone, tablet: close to the neck, nut at the top. A strip with the whole neck and the body below moves along it (drag, tap, arrow keys, Page Up and Down, wheel, or drag beside the neck). At its end are the switch and the knobs. 390x844: 29 px between strings at the nut and more toward the body, frets 0 to 4 at first. The narrowest: 26.6 px at 360x640.

- A pause or a result takes away part of the picture. The view of the neck stays the one that was played in, and whatever does change goes over in 0.6 s. (Until 28 December 20:10 it was worked out anew and the picture jumped by up to 1,044 px at a pause; `guitar-browser.cjs motion` watches it.)

**On screen**
- Free play opens first, sound on, no score. The display names the note (D3, FRET 5) or the chord and its notes. A light that wanders over a few places invites until the first touch.
- Chord keys E A D G C Em Am, Open, and the red Strum button. Pressing the same chord again strums again.
- Upright phones: the plates beside the note's name (fret or notes, pickup) end before Strum, for the longest name too ("G#5, fret 16"; the big word is 56 px there, "Open" 38 px, Strum 108 px wide). `guitar-browser.cjs plates` watches it; `page.layout()` does not see it.
- Short upright phones (under 780 px high): the guitar of the start screen is smaller and stands higher to the right (`SHORT` in guitar-view.js), so that the sentence under it is not on the white body.
- Beside Start stand the keys of the chosen mode (E A D G C and SPACE; arrows and ENTER; D F J K). The note's name stays after the finger has gone. Who has turned neither the lever nor a knob after 7 s sees a ring run over them, three times at most.
- "Follow the lights": the row of 16 notes, the lit place with the note's letter (long enough for "F#"; on the pale head an ink mark), a score, a lamp for each note, and a sentence on what costs points. A press beside the lit place is answered with rings round it. The result says right notes, most in a row, wrong notes, time. It waits for each note. A wrong one costs 10 points, gives a dull knock and a red light, and the right place blinks once. After the last note the row's own chord sounds once and the result comes.
- Knobs: drag to any side, or the wheel; the lever: click or drag.

## From a finger to the sound

A pointer event is placed on the neck by calculation (`sight`, `locate`), given to `act()` and its sounds go to the audio thread at once, not with the next picture; the browser's coalesced points are used, so a quick strum meets every string. `take(state)` once a frame brings what is due by time. The frame owns the context, the Sound button and the pause on a hidden page.

- **Press** a place on the neck: that string is plucked at that fret. On the nut or a little beyond it: the open string. A touch on a wire, or up to 14 % of the space past it, still means that wire.
- **Hold and slide** along the string: the note goes with the finger, fret by fret. **Push aside**: bends up, one semitone at 0.9 of the gap between strings. Farther than 1.25 gaps the string slips out from under the finger. **Across the strings quickly** (more than 4 gaps a second): a strum on the neck, each string at the fret below the finger.
- **Second finger** higher on a ringing, held string: hammer-on. Lift it: pull-off to the finger below. This takes two fingers on a touch screen; the mouse and the keyboard have one finger, which slides instead.
- **Lift**: the string is stopped, as on a real guitar, but never sooner than 0.45 s after the pluck, so that a quick tap is heard as a note. Open strings ring on.
- **Pluck and strum**: over the body, a touch plucks the string there with whatever the other hand holds (near the bridge it sounds thin and bright), a drag strums each string as it is crossed; speed is strength. On a phone the body is at the end of the strip; the Strum button and a quick finger across the neck do the same.
- **Chords** E A D G C Em Am: a button puts the fingers down and strums once. Seven buttons are more than the frame's four controls: a row of their own (`hud.custom`), because pressing the same chord again must strum again. A drag then plays the chord; strings that do not belong to it stay silent. A finger can add a note over it.
- **Keys**: `key(event.key, { shift, up, repeat })` returns the input or null; `KEYS` lists them in words. Arrow Left goes toward the body because the head is on the right when the guitar faces the visitor; swap the two if the view is turned. Escape and Tab are not touched. Here also: S the switch, minus and equals the volume, comma and full stop the tone, square brackets along the neck. A button with the focus keeps Enter and Space for itself. The number keys choose the sound (below) and no longer pluck the open strings; those are reached by the arrow keys.
- **Exercise**: `{ t: 'exercise', mode }`, 16 notes of a pentatonic scale up and down in the first position, our own row, no song. `lights(state)` gives the note to light and the next one, fainter. `guided` waits for each note; `timed` starts its beat with the first right note, 0.62 s a note, and succeeds with 12 of 16 within 0.2 s. (Only `guided` is offered on the screen; `timed` is ready and tested.) The same pitch elsewhere on the neck counts. `result()` is null in free play.
- **Points** of the exercise: up to 100 a note, 1600 in all, a whole number `score` in `result()` and, while it runs, in `state.exercise.score`. Timed: how near each note is to its beat. Guided: how soon the next note comes. A wrong note takes 10. `moments(state)` hands over, once a frame, what is worth a reaction: `right` (with `how`: close, good, late; `points`, `streak`), `wrong`, `missed`, `end`. The numbers are ours. Free playing, which is what was asked for, has no score; the row is the game beside it.

## The sound

Described at the top of `guitar-dsp.js`. In short: two travelling-wave loops per string (up and down, sideways) with a loss filter worked out from the dying times wanted, stiffness by allpasses, a six point Lagrange read; the pluck is the wave of a string let go at a point; each pickup hears the difference between the wave and its reflection; coil, tone capacitor, both pots and cable as one circuit; a gently bent amplifier, a cabinet curve, four echoes, a limiter.

**Measured** (`guitar-analyse.mjs`, the same code as in the browser):
- All 138 notes, telecaster at 48000 and education at 44100: at most 0.3 cent off equal temperament (A = 440); the lowest and the highest also at 16000, 22050, 96000 and 192000. The meter itself is right within 0.02 cent on made-up tones.
- In the shared frame the guitar goes in at 0.6 (and since 29 December at 0.63 of that, see "Beside the other games"): its limiter then changes nothing but the level, 1.1 dB under the listening files from a single note to the hardest strum. At full level it would press every strum.
- Beside the other games (whole rounds in the page, computer, ebur128): the Solo stood at -15.2 LUFS and free play at -16.0, the other games between -21 and -26. `AMONG` (0.63) puts the voice and the Solo's band 4 dB lower, before the limiter: the same strums went from -12.6 to -16.6, a whole Solo to -19.4. Tone and balance are untouched.
- Partials at the pickup against sin(n pi p) sin(n pi d) / n (with the pick's rounding, the pickup's width and the dying): the strong ones among the first twelve within 2.6 dB, most within 1.
- Lowest partial's dying time: open strings within an eighth of what is set (13 s for the low E to 7 s for the high E); at high frets on the thin strings up to a third shorter over the first second (string 4, fret 19: 1.9 against 2.6). That is the sideways swing beating against it: with the swing taken out of the sound all agree within 0.02 s.
- Ten hard strums on the neck pickup: peak 0.73 of full scale; the limiter cannot pass 0.8. Nothing below hearing worth a word: over any second of those strums the mean is under 0.0003, and 5 and 15 Hz are under 0.0001. Two minutes of random hands: finite, peak 0.74, no string that grows.
- Changes on a ringing string (hammer, pull, slide, bend, damp, switch, knobs, mute): bursts above 9 kHz at least 8 dB under a pluck's own attack, or under -85 dBFS.
- Through a real pointer's ray, with the model turned and scaled in a three.js world: a finger at each of the 138 places finds its own string and fret, on both guitars.
- Worklet and page fallback in Chrome: the same samples as the class run directly, difference 0. The fallback adds 2048 samples (43 ms). From the lifted finger to a running sound 62 ms the first time.
- After the last note everything is set to exact zeros. No slowdown in a 50 s tail.
- Processor: about 8 ms for one second of six strings, 1 ms for each string (**provisional**: node, a busy computer; no phone measured).

**Chosen, not measured**: every dying time, stiffness (textbook formula for a common light set; the allpasses match it at the lowest partial and at 2500 Hz, in between the thick strings' partials lie up to some tens of cents beside it), pickup width, the wiring's values, amplifier, cabinet, room, the printed body sounding a little more. The only things taken from the models are the pickups' places. Nothing here claims to be how these two guitars sound, and no text on the screen may say so.

**Left out**: strings that make other strings ring, the wood taking energy at some notes (dead spots), the pitch rising a little under a hard pluck, fret buzz.

## The pedals

The owner asked that the player can choose effects: overdrive, distortion and several more sounds. `play/20270203/guitar-pedals.js` (one file, about 15 KB on the wire) holds eight pedals and six boards, for both guitars and all their modes. This is the sound and the calls; the pedals to see and to step on belong to the scene.

**Where they stand.** The voice has a second way out, the lead: what leaves the pickups and knobs, before amplifier, loudspeaker and room. Auto-wah, fuzz, overdrive and distortion take the lead and go through their own copy of the amplifier and the small room, as on a real board. Chorus, tremolo, echo and reverb work on the finished sound. With everything off the board copies its input: the same samples as without it.

| pedal | knobs (0 to 1; what a label shows) | what it is |
|---|---|---|
| Auto-wah `wah` | touch, range (0 to 10) | a filter the pluck opens and that closes as the note dies |
| Fuzz `fuzz` | drive, tone (0 to 10) | nearly square; what is too weak does not get through, and that limit follows the note, so it sputters as it dies |
| Overdrive `overdrive` | drive, tone (0 to 10) | v / sqrt(1 + v^2), set off its middle; the lows go round the curve, the highs are cut after it |
| Distortion `distortion` | drive, tone (0 to 10) | a soft stage into a hard one, 28 to 72 dB of gain; tight below, scooped at 520 Hz |
| Chorus `chorus` | rate 0.15 to 3.0 Hz, depth 0 to 100% | two moving delays, a quarter of a turn apart left and right |
| Tremolo `tremolo` | rate 2.0 to 9.0 Hz, depth 0 to 100% | loudness in waves |
| Echo `echo` | time 80 to 700 ms, mix 0 to 100% | from side to side, each repeat softer and darker; in a song it takes the nearest of 1/2, 3/4, 1 and 1 1/2 beats |
| Reverb `reverb` | time 0.6 to 5.0 s, mix 0 to 100% | eight delays fed into each other, made here, no recording |

Tremolo and not phaser: next to the chorus a phaser is a second slow whirl that few visitors would tell apart. Waves of loudness are heard at once, and Surf needs them.

Boards: `clean`, `blues` (overdrive, a little reverb), `rock` (distortion, a short echo), `metal` (overdrive as a push in front of a full distortion), `surf` (tremolo, reverb), `dream` (chorus, echo, long reverb). In the Solo one more stands in front of them and is the first choice: `song`, named Song, the drive, echo and room that `solo-band.js` makes for each song. A player who picks another board gets that one instead, past the song's own chain; the band, the timing and the judging do not change.

**Against false tones** the gain pedals work at four times the rate and take the mean of their curve between two samples. **After** them come an expander (nothing hisses between notes) and a guitar loudspeaker's curve. A measured table over both knobs keeps every setting as loud as the clean guitar, and the board gives back part of how hard one struck, so that a chord stays bigger than a note.

### Calls for the scene

`guitarSound({ ..., pedals: 'telecaster' })` has a rack, and so has the band:

    sound.pedals, band.pedals          the rack (null if the sound was opened without `pedals`)
    rack.pedals                        [{ key, name, line, knobs: [{ key, name, rest, say(v) }, ...] }], in the order of the board
    rack.boards                        [{ key, name, line, on }]; six, in the Solo seven with 'song' first
    rack.choose('rock')                a board: its pedals on, the others off
    rack.step('fuzz')                  the other way; rack.step('fuzz', true) on
    rack.set('fuzz', 'drive', 0.7)     one knob, 0 to 1; may be turned while the pedal is off
    rack.is('fuzz'), rack.value('fuzz', 'drive'), rack.say('echo', 'time')      true, 0.7, '420 ms'
    rack.board, rack.name              'rock', 'Rock'; after any change null, 'My board'; set back to a board's values it is that board again
    const off = rack.listen(fn)        fn(rack) after every change
    PEDALS, BOARDS, SONG_BOARD         the lists without a sound, from guitar-pedals.js

Remembered in this browser only, `localStorage['kw-arcade-pedals']`: `{ telecaster: { board: 'rock' }, education: { board: null, on: { fuzz: { drive: 0.6, tone: 0.4 } } }, solo: { board: 'song' } }`. Each guitar and the Solo keep their own. Written a quarter of a second after the last change and on leaving; without storage everything works and nothing is kept. The rack can be used before the sound is allowed to start: what is chosen is there with the first note.

### Measured

`node tools/studio-play-20270119/pedals-measure.mjs`, the tests `tools/play-tests/guitar-pedals.test.mjs` (23) and `tools/play-tests/pedals-browser.cjs`, on this computer while about a dozen other jobs ran. Pictures: `<work>/pictures/pedals/`; film: `<work>/pictures/films/pedals-demo.mp4`. **Nobody has listened yet**: everything said about the sound here is a measurement.

- **Nothing on**: the samples of today, both guitars, 44.1 and 48 kHz, any block length, also after pedals were on. In Chrome every board plays the same samples as node, difference 0; so does the fallback, 2048 samples late as before.
- **Loudness** (K weighted) against Clean, single notes and chords, all three pickups, both guitars: within 1.5 dB for every board, the largest -1.4 (Metal, kit guitar, neck pickup, notes). Every pedal within 2 dB wherever its knobs stand.
- **Textbook**: a sine of 110 Hz through the three curves has its partials 1 to 15 within 0.01 dB of the Fourier integral (soft, gain 4; hard, gain 10; square, 4 / (pi n)). A plucked E chord through the same curves lies within 0.04 dB of the curve worked out on 16 times as many samples, in every 24th of an octave down to -60 dB. This compares the bare curves; the pedals add their filters.
- **False tones** at full drive, 165, 659 and 1175 Hz, 44.1 and 48 kHz: under -60 dB for each gain pedal and for Metal; all three gain pedals at once on ten: under -56. The strongest at 48 kHz: distortion -73 dB at 659 Hz (12th fret of the thin string), -70 at 1175. The same hard curve sample by sample: -32.
- **Stepping** on or off, turning a knob from 1 to 9 and going from any board to any other while a chord rings: no burst above 9 kHz beyond that of the sound before or after (or a third of a pluck's own), no step between samples beyond 1.35 times theirs, no thump below 40 Hz.
- **Delay**: the filters add 4 to 5 samples (0.1 ms). No pedal moves a note's beginning by 1 ms.
- **Held note** (A3): 2.5 s after the pluck Clean has fallen by 36 dB, overdrive 30, distortion 8, fuzz 12; at about 3.6 s the fuzz drops into silence. Metal falls by less than 8 dB in 3 s.
- **Silence**: noise at -80 dB on the strings leaves less than -72 dB with everything at ten; a stopped note is under -80 dB after 0.7 s without echo or reverb; then exact zeros. A sound that dies away does not cost more: without the added 1e-15 (`FAINT`) the fuzz took twenty times as long from the tenth second on, because the numbers became too small for the processor.
- **The frame's limiter** changes its gain by at most 0.6 dB over a hard chord and a note, no more than for Clean; no sample passes 0.8 before it.
- **Processor**, for one second of sound: in node, after the first seconds, overdrive 4, distortion 6, fuzz 5, auto-wah 3, reverb 2, chorus, echo and tremolo 1 or less, all eight at once 11 to 13 ms, nothing on 0.1. In Chrome over 15 s of sound, its start included: Clean 1.3, Dream 7.6, Metal 12, all eight 18.6 ms on top of the voice's 8.7. The limit set, 6% of a core four times slower, is 15 ms: every board is under it in both, all eight pedals at once only in node. No phone was measured.
- **Solo**: the song board is the band's own sound as before: two renders of the same song differ in the last bit here and there (Chrome's own nodes), old against new by no more than that, in all five songs of then. Whole songs on Rock, Metal and Dream peak at 0.83 at most behind the frame's limiter. The first 40 strokes stand on their sample, on every board, with the band running live (`BOARD=rock node tools/play-tests/solo-browser.cjs`). After a miss the guitar is gone at once and the board's echo and room ring on 9 dB softer. The solo is within 1.2 dB of it with Clean, Rock, Metal and Dream (mountain, blues, summer).

**The film**: 14 times 4.3 s, one phrase of our own (a riff, an E minor chord, a note bent up a whole tone and held). Its parts lie between -17.9 (Fuzz) and -16.3 LUFS (Surf), Clean at -16.8. `pedals-film.cjs <out.mp4>`, `pedals-pictures.cjs <folder>`.

**Chosen, not measured**: every curve, corner frequency, gain, time and mix, and the boards' settings. They come from the textbook shapes and the readings above, not from any pedal that can be bought, and no text on the screen may name one.

## The pedals in the picture

The owner: the player chooses the effects. `pedal-board.js` and `pedal-boxes.js` put the rack of "The pedals" above into both guitars and all their modes. The sound itself is untouched: `guitar-pedals.js` has not changed.

**One press, one sound.** A row of six ready sounds, on the start screen and while one plays: Clean, Blues, Rock, Metal, Surf, Dream. The one that sounds is white. **One more press**, `Pedals`, opens the eight pedals: step on one and its lamp lights, drag a knob (up or right is more, a wheel works too) and hear it at once. A board of one's own is called My board (Mine where it is narrow).

| | |
|---|---|
| number keys | 1 to 6 the sounds (Solo 1 to 7, 1 = the song's own), 0 opens and closes the pedals |
| mouse, thumb | press a sound, `Pedals`, a foot switch; drag a knob, 150 px from end to end |
| keyboard alone | Tab to the row, arrows along it; in the open board Tab from knob to switch, arrows, Page Up and Down, Home and End turn |

**What is where.** `kind` says it:

| kind | when | what one sees |
|---|---|---|
| `floor` | a window that shows the whole neck (1440x900) | the pedals on the wall under the neck, true size (50 x 90 x 30 mm), leads from the guitar and out of the picture, seen by the scene's own camera, in its light, with its shadow |
| `air` | other wide windows (1280x720, 1024x768), and beside the neck in Solo | the same objects through a second camera, in the free part over the neck |
| `sheet` | every start screen, and phones | the same objects on a dark board over the lower part of the picture; on an upright phone two rows of four. The guitar goes on sounding, the upper part of the neck can still be played |
| `none` | Clean, or a phone with the board closed | no pedals. A phone has one button with the sound's name: in the strip's row (free play), under the tools and right of the neck (lights), beside the tools (lying down) |

Closed, only the pedals of the chosen sound stand there. That was one of two arrangements (`pictures/pedals/arrangement-a-*.png` and `arrangement-b-*.png`): A had all eight there always, on a phone a permanent row over the neck. B was taken: with Clean the screen is the one it was, a chosen sound adds what it consists of, and a phone loses no fret.

- **Heard without looking for it**: on the start screen of free play and of the lights a press on a sound plays one E chord through it (`heardAt` in guitar-play.js); so does a step on a pedal or a turned knob. In free play the same happens when all strings lie still; if something rings, it goes on with the new sound. Never in a game that is running: there a stroke counts.
- **Solo**: chosen before the start, song's own first; the number keys change it during the song and cost no note. While it runs only a plate names the sound (on an upright phone under the score), with its pedals beside the neck where they fit at full reading size; the board opens on the start screen.
- **In a short wide window** (under 745 px) the neck stands up to 27 px lower while all eight are there. Nothing else in the view of the neck changes.
- **The big word** of free play is 154 units high instead of 186 while the row stands beside it: "G#3" and a score of four digits have to fit before it. It is smaller where less room is left (`--word-room`, measured by `pedal-board.js`): muted, the row of buttons is longer by "Unmute", and "Open" stood on "Clean" at 1280, 1440 and 1600 wide.
- **The print** on a pedal is about 14 px high at its smallest ("Range", at 1024x768 and on a 360 px phone, 1.55 px for a millimetre); on the ground at 1440x900 about 19 px, seen narrower the further left a pedal stands. A long word is printed narrower, down to 0.82, rather than smaller. While a knob is turned its name and value stand over it, 16 px.
- **The boxes**: folded steel with rounded edges, painted, rubber-black knobs with a white line, a chrome foot switch with its nut, a red lamp, a printed plate with the plain word in the interface's letters, plugs and leads. Colours from the arcade's palette, one each: green, light blue, red, white, yellow, deep blue, black, orange. Their size, shape, layout and colours are ours; no maker's pedal was a model for them. What a knob's label says is the word of the rack.

### Putting the pedals into another scene

**A scene that uses `playGuitar()`** (STRING THEORY with its bench, branch play-kit) has them already, nothing to call. The pedals belong to the modes `free`, `lights` and `solo`; in any other (`build`) neither row nor keys are there. The bench's own two buttons (`.kit-own`) step aside while all eight pedals are over the neck or a sheet is open, and on phones they stand where no string is pressed (upright: a short column right of the neck; lying down: under the big word): the rules are at the end of the `CSS` in pedal-board.js. Tried with both branches joined (without a conflict in git), five sizes: `page.layout()` empty in every state.

**A scene of its own** needs a rack and five calls:

    import { createPedalboard } from './pedal-board.js';
    const board = createPedalboard(ctx, {
      rack: sound.pedals,                   // guitarSound({ ..., pedals: 'education' }).pedals
      scene, unit,                          // the THREE scene; how long a millimetre is in it (g.span / 648 for the guitars)
      modes: ['free'],                      // the play's modes in which they are at hand
      floor: () => ({ at: [x, y, z],        // left edge of the first pedal, the ground, the middle of its length; x to the right, y out of the ground, z down the picture
                      look: camera, settled: true, lead: [[x, y, z], ...] }),   // lead, in mm from the first pedal: where the guitar's lead comes from. null: `air` instead
      heard: (what) => { ... },             // 'board' | 'step' | 'knob' was chosen: play something if all is silent
      shadow: (group) => { ... },           // the group on the ground has moved: draw the shadow again; null: it is gone
      click: (on) => { ... },               // the foot switch
      deep: 0.5 });                         // how dark the light between the boxes gets
    board.show(true); board.mode('free');   // at the start and when the mode changes; show(false) puts it away
    board.draw(dt, ctx.phase);              // once a picture, before drawing
    renderer.render(scene, camera); board.render(renderer);       // the second look comes after the scene's
    board.dispose();                        // on leaving, before the sound's

- Without `floor` the pedals stand over the picture's upper part (`air`, from 84 px down, right of 432 units), with it on the ground. `clear: () => (y) => x` gives the place beside a neck, as the Solo has it.
- `board.pick('rock')`, `step('fuzz')`, `turn('fuzz', 'drive', 0.7)`, `toggle(true)`, `open`, `long` (open, or more than four stand there), `kind`, `rect`, `standing`.
- Two boards in one play (free play and Solo): give the second the first one's objects, `boxes: board.boxes`.
- **Only the objects**, for a bench or a shelf: `createBoxes({ THREE, pedals: PEDALS, unit })` from pedal-boxes.js; its first lines show how. `boxes.place({ fuzz: [0, 0] })`, `set(key, { on, knobs, down })`, `update(dt)`, `dispose()`.
- The scene's lights must be there before `createPedalboard` is called (it opens layer 3 to them); a lamp added later needs `lamp.layers.enable(3)`.

### Checked

`node tools/play-tests/pedal-board-browser.cjs [chord | hands | thumb | notes | solo | places | keep | leave | cost]`; `PICTURES=<folder>` keeps every state, `ONLY=lights,390x844` goes through a part. 29 December 2026, while about a dozen other jobs ran on this computer. **Nobody has listened**: what is said about sound is measured.

| part | result |
|---|---|
| places | both guitars, all modes, six sizes, 264 states: `page.layout()` empty, no pedal over a fret, a word or a key |
| chord | the first press on the page: Clean 5 % of the power above 2 kHz, Rock 18 %, the same loudness (rms 0.064 and 0.066); silence afterwards; also by key 3 and by a thumb |
| notes | a bot plays the same run without and with a change of sound every few pictures (71 to 665 changes): the lights 1,585 points both times, Solo 40,248 and 79,620 both times |
| solo | real keys, a number key before every one of 20 notes: 20 Perfect with and without, no stray key |
| hands, thumb | each input alone: a sound, a foot switch, a knob, chord, strum and neck meanwhile; the word on the chosen button stays readable with the mouse resting on it |
| leave | four visits: nothing left behind, 0 geometries, the same 16 listeners |
| cost | one picture 2.8 ms without pedals, 2.4 with three, 3.1 with all at 1440x900; 2.2, 3.2, 3.1 at 390x844 with two pixels a point; from run to run the same view differs by about as much. All eight with their leads are 12 meshes and 42,200 triangles |

On the wire the two files are 18 KB (gzip). Film: `guitar-film.cjs pedals <desk|phone> <out.mp4>`.

## Measured (28 December 2026, this computer, RTX 5080, headless Chrome, no other work running that we had started)

- **Press to sound**: 19 presses each. From the browser's event to the play 0.3 to 0.4 ms; from there to the first sample 6.1 ms in the middle, 16.8 at most. After that comes what the browser says it needs to the loudspeaker: 10 ms, and 40 ms as `outputLatency`. So the play itself takes about 7 ms and the whole way is about 50 ms by the browser's own word. No loudspeaker and no phone was measured.
- **Live sound against the offline render of the same events**: 19 notes each, pitch 1 cent apart at most, level 0.7 dB at most round a constant 3.3 dB (the frame's limiter), strong partials 2.6 dB at most. One note, the slide, is left out of the comparison.
- **Frames**: 1440x900 strums and slides, 95 of 100 gaps 6.2 ms or less (this screen runs at 165 a second), work 1.4 ms or less; one gap of 30 ms in 653. 390x844 at two pixels with the processor four times slower: 6.2 ms, moving along the neck 12.2 ms; work 8.3 ms or less; the longest single gap 36 ms. This slows the processor only: the graphics card is still this one, so it says nothing about a phone's.
- **Opening**: 0.3 s from this computer. 1,083 KB (Telecaster) and 1,158 KB (kit guitar) as the test server sends them, unpacked, without the picture library, which the site has loaded by then (1,042 and 1,126 KB before the pictures of the modes and the solo came in); the frame and its fonts are about 370 KB of it; the guitar's shape is 305 and 396 KB.
- **Leaving and coming back** four times: geometries, textures and programs the same from the second time on; memory 13.1, 13.5, 13.9, 14.1 MB (kit guitar 14.3 to 15.3): it grows by less each time, but it does grow.

The commands: `guitar-live.cjs <key>` with `LATENCY=1`, `guitar-speed.cjs`, `guitar-film.cjs <telecaster|education|solo> <desk|phone> <out.mp4>` (`DRY=1` rehearses), `../play-tests/guitar-browser.cjs all`.

## The songs of the Solo: composer, year, score

The compositions only, all published before 1931. Scores were read, nothing of them was saved here. What was cut or changed: `solo-music.md`.

| song | composer | published | the score the notes come from |
|---|---|---|---|
| St. Louis Blues | W. C. Handy | 1914 | first edition, Memphis 1914, scan at archive.org, item `b10377633`; by eye |
| Für Elise, WoO 59 | Ludwig van Beethoven | 1867 (written 1810) | Breitkopf & Härtel 1888, typeset by Mutopia (`BeethovenLv/WoO59`); by program |
| The Entertainer | Scott Joplin | 1902 | original edition 1902, typeset by Mutopia (`JoplinS/entertainer`); by program |
| In the Hall of the Mountain King, op. 46 no. 4 | Edvard Grieg | 1888 | theme as printed on Wikipedia |
| Symphony No. 5, op. 67, first movement | Ludwig van Beethoven | 1809 | Breitkopf & Härtel 1862, typeset by Mutopia (`BeethovenLv/O67/Symphony5_1`); by program, last 28 bars by hand against it |
| Csárdás | Vittorio Monti | 1904 | violin part, a newer typeset of the public-domain work, at archive.org, item `imslp-monti-vittorio`, partly beside an accordion print; by eye |
| Toccata and Fugue, BWV 565 | Johann Sebastian Bach | 1833 | Bach-Gesellschaft 1867, typeset by Mutopia (`BachJS/BWV565`); by program |
| Rondo alla turca, KV 331 | Wolfgang Amadeus Mozart | 1784 | typeset by Mutopia (`MozartWA/KV331`); by program |
| Moonlight Sonata, op. 27 no. 2, third movement | Ludwig van Beethoven | 1802 | typeset by Mutopia |
| Asturias (Prélude, Chants d'Espagne, op. 232 no. 1) | Isaac Albéniz | 1892 | scan at archive.org, item `imslp-de-espaa-op232-albniz-isaac`; by eye |
| Summer, op. 8 no. 2, third movement | Antonio Vivaldi | 1725 | typeset by Mutopia |
| Caprice No. 24, op. 1 | Niccolò Paganini | 1820 | typeset by Mutopia |

`curl -s <a .ly file of the Mutopia project> | node solo-score.mjs "<text before the voice>" ...` prints a voice bar by bar; its head tells how.

## Open

- **The frame's start screen** needs 1,184 px: a window or a lying tablet between 896 and 1,184 px wide (1024x768) cuts it off on the right, for every play (its own example too). A row of sixteen lamps (`.is-few`, 46 px apart) needs 910 px; the guitars set their own distance. At 568x320, the smallest phone lying down, the start screen's parts still touch.
- **Sizes checked** in five states (start, playing, pause, the lights' start and play): 1440x900, 1425x900, 1424x800, 1280x720, 1190x800, 768x1024, 390x844, 360x640, 320x568, 844x390, 667x375.
- **The room, not the guitars** (found by opening them from `experience.html`): a play opened by its address while the room's startup drawing still develops leaves the room as a line drawing for good after Back. It happens with an empty play too. Cause: `developTime()` in `experience-loader-drawing.js`: a press after the drawing should have ended starts its last 220 ms with `developRush.t` beyond `end`, and the time runs backwards. `if (!developRush || developRush.t >= end) return now - developAt;` ends it (tried in the test browser only, the file is unchanged).
- On a phone neither guitar can be turned into view in the present room, and the list of exhibits opens the project page. There the plays open by address only, until the hall is there.
- Nobody has listened yet. The files in `<work>/pictures/guitar/` are for that.
- iPhones silence web sound when the ring switch is off. We leave that as the visitor set it.
- The published tour of the Telecaster turns the lever the other way round (see above). We play it as on a real guitar of this kind.
- On a page opened by `?play=telecaster` the first touch cannot sound before the finger is lifted (browsers' rule); a pluck that waited longer than 0.35 s is dropped rather than played late.
- The frame's limiter adds 6 ms of delay. `outputLatency` in headless Chrome read 40 ms now, 50 to 74 ms earlier the same day; a real loudspeaker was not measured. `sound.delay` gives it at run time.
