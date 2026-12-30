# Project Arcade: the look as a system

2026-12-28, branch play-look. The owner picked B, the arcade hall. This file says how to build it on the plays' frame
(`tools/studio-play-20270119/README.md` on branch play-joint). Everything in this folder is a mock-up: nothing here is loaded by the site.

## The idea

A real arcade machine, built by a mechanical engineer. Three parts everywhere: a lit **marquee** with the name, a **picture**, a
**control deck** with a dot-matrix display and real buttons. One rule carries the rest: **what is lit can be played or pressed.**

- Red is the one next thing to do. Never two red buttons on a screen.
- Amber is a lamp: the display, progress, a held button, the good range of a slider.
- Everything else is black sheet metal, aluminium and ivory card. No neon, no pixel lettering, no outlines that glow, no purple.
- The frame's rule "colour only for temperature" becomes: red, amber and the red of a mistake, as above; a temperature keeps its own scale.

## Files

| file | what |
|---|---|
| `arcade.css` | the variables and every part; class names are the frame's where it has them |
| `display.js` | the dot-matrix display on a canvas: `draw(canvas, { columns, rows, pitch, lines, bars, level })` |
| `strokes.js` | our own sign letters as SVG paths: `lettering(text, { pen: 23, gap: 36, space: 58 })`. No font file |
| `arcade.js` | the markup of every screen, and the parts as small functions |
| `look.html`, `look.js`, `mock.css` | puts one screen over one picture |
| `stand.html`, `stand.js`, `shoot-stand.cjs` | stand-in pictures (pool, weld, guitar) and the steering wheel, from the published models |
| `shoot.cjs`, `shoot-race.cjs`, `contrast.cjs` | the pictures and the checks |

The hall layer over any picture: `look.html?screen=hall&bg=<picture>&at=<places.json>`; `bg=none` for a transparent one, `sign=0` if the
hall has the big name itself. The json is a list of `{ key, box: [x0, y0, x1, y1], mark: [x, y], marquee: [x0, y0, x1, y1] }` in CSS pixels
(`mark`, where the name plate sits, and `marquee`, the machine's own blank lit panel, may be left out; the sign fills the panel if there is one).

## Variables (top of `arcade.css`)

| group | names |
|---|---|
| sign | `--arcade-acrylic #fff1d8`, `--arcade-acrylic-edge #f0d2a0`, `--arcade-sign #15120f` |
| lamps | `--arcade-lamp #ffb64d`, `--arcade-lamp-hot #ffe8be`, `--arcade-lamp-off #3a2d1c`, `--arcade-hit #ff4a2e` |
| metal | `--arcade-cabinet`, `--arcade-fold`, `--arcade-deck`, `--arcade-deck-low`, `--arcade-metal`, `-mid`, `-low`, and the ready gradients `--arcade-channel`, `--arcade-sheet` |
| red button | `--arcade-red #c02413`, `--arcade-red-lit #cb2d18`, `--arcade-red-low #74140a` |
| words | `--arcade-text #f6efe2`, `--arcade-quiet #cfc5b4` |
| measures | `--arcade-side 28px`, `--arcade-hood 164px`, `--arcade-foot 208px` (standing before the machine), `--arcade-foot-open 164px` (playing) |
| motion | `--arcade-press 70ms`, `--arcade-release 120ms`, `--arcade-warm 180ms`, `--arcade-cool 260ms` with their curves |

An upright phone sets the four measures again: side 14, hood 276, foot 286 (318 with two extra buttons), foot-open 268.
To take over the frame's own variables: `--play-ink: var(--arcade-text)`, `--play-muted: var(--arcade-quiet)`, `--play-side: var(--arcade-side)`.
Keep the frame's `env(safe-area-inset-*)`; the mock-ups have none.

## Type

| what | type | size, desktop / phone |
|---|---|---|
| marquee | own strokes, pen 23 % of the height | capital 60 / 39 px; small sign 25 / 18 px (14 with a Pause button beside it) |
| name plates in the hall | own strokes, pen 20 % | capital 13 / 11.5 px |
| red button | Inter 700 | 27 (big), 19 / 27, 20, 19 px |
| card | Inter 600 | 20 / 18 px, each sentence on its own line |
| buttons | Inter 600 | 17 / 16 to 17 px |
| labels, values | Inter 700 | 18 to 21 px |
| second lines, ends of a slider | Inter 500 | 16 to 17 px |
| key hints | Inter 600 | 15 px, inside the cap of a round button |
| display | Inter Tight 700 and 600, drawn into lamps | number 17.5 lamps high (70 / 52 px), small lines 8 lamps (32 / 24 px) |

Inter and Inter Tight are already served by the site (`/fonts.css`). Nothing is downloaded and no new font is needed.

## The parts, on the frame's calls

| part | class | from |
|---|---|---|
| Marquee | `.play-marquee`, `--small` while playing | `ctx.title(text)`, drawn with `lettering`; the h2 keeps the text for screen readers |
| Card | `.play-line` | the play's `line`; shown before, after and in a pause, not while playing |
| Metal button | `.play-button` (52 px, phone 48) | `button({ ... })`, Back, Open project, Sound |
| Red button | `.play-button--primary`, `--big` | `button({ primary: true })`; 116 px, big 164 (phone 104, 152) |
| Amber button | `.play-button--lamp`, `.is-held` | `button({ hold: true })` |
| Bat switch | `.play-switch`, `.play-switch__lever` | `switch`; the lever is decoration, both words are the radio buttons |
| Lever | `.play-slider`, `--vertical`, `.play-slider__band` | `slider`; **new:** `band: [a, b]` as on a gauge, drawn in amber beside the knob |
| Display | `.play-display` | replaces `readout`. **New:** `hud.display({ big, up, down })`, `hud.display({ word })` |
| Lamp row | `.play-lamps`, `.is-few` under 12 | **New:** `hud.lamps({ count, label })` with `set(lit)`, `hit(index)` |
| Steering wheel, cue ball, torch pad, chords | `.play-wheel`, `.play-tip`, `.play-pad`, `.play-chords` | `custom(element, { slot, name })` with a role and a label |
| Word over the picture | `.play-note` | `flash(text)`: red edge for a mistake, none for other words |
| Gauge | `.play-gauge` | `gauge`: a window, the good range as an amber rail under it, a temperature brings its colours in `--scale`; tried on the brake (`brake-desk.jpg`) |

Slots stay `left`, `center`, `right`. The display takes `left` on a computer, so a play has `center` and `right` for its controls; on a phone the
display goes under the sign and all three slots belong to the thumbs. Limits as in the README: four controls, 15 px, 48 px.

### What the frame has to change

The class names are the frame's, but the markup is not the same yet:

- The mock-ups hang the phone layout on a class `.phone` that `look.js` sets. In the frame these rules go into its media queries (640 px upright; then 359 px,
  low upright and lying phones, which are not drawn yet).
- `.play-hud` needs `data-state` (the table below) and `data-play` (the layouts of pool, weld, guitar and brake hang on it).
- Extra markup: `<span class="cap">` inside round buttons with the key hint in it; the lever between the two radio buttons of a switch, and a second line
  in each option; each sentence of the card in its own span; the card moves from the head into the deck; `.play-hood`, `.play-glass`, `.play-lamps`.
- `.play-wait` goes away: loading is shown by the display and the lamp row. `.play-card` goes away: a result and a failure use the standing machine.
- The `top` slot has no place in this look. The display takes over readouts, a gauge goes to `center`.
- Escape always leaves, as it does now. So a pause is P or the Pause button, and Continue is Enter.
- The drawn steering wheel turns 20 degrees at most to each side (desktop deck 164 px, phone 190 px); beyond that it would cover the lamp row. The car's own wheels show the
  real angle.
- Pool has no visible word yet for "drag on the table to aim": show it once as a word over the picture (`flash`).

## The display

112 x 28 round lamps, on every screen size; one lamp is 4 CSS px on a computer and 3 on a phone (472 x 136 and 362 x 100 with its frame). Words are
drawn small in Inter Tight on a hidden canvas and each lamp takes the average brightness of its patch, so curves stay curves. Unlit lamps
stay faintly visible. Two layouts are enough: a number with two short lines beside it, or one word. `layout()` measures the words first and
makes them smaller if they would touch: tried up to 128,450 beside 1 CONE, and up to 11 letters across.

- Redraw only when the text changes, the clock at most ten times a second. For the build, draw the unlit lamps once and stamp eight ready
  brightness steps from a small sheet instead of making a gradient for each lamp. Cost not measured yet.
- Keep the lines beside the number to about 6 signs, in capitals; what the shorthand means stands in the label.
- `role="img"` with a full sentence as label; not a live region. Results are spoken once with `say`.
- Scores are whole numbers with a comma. The display never shows an engineering value that the project did not measure.

## States

| state | marquee | picture | display | lamp row | red button | rest |
|---|---|---|---|---|---|---|
| loading | a third | two thirds darker | WARMING UP | share loaded | dark, off | Back, Open project |
| start | lit | the machine's scene, still | BEST 8,420 (first visit: PRESS START) | dark | Start | card, Back, Open project, Sound |
| idle (20 s untouched; our addition) | lit | the bot plays, marked "Autopilot driving" | PRESS START, every 4 s the best | follows the bot | Start, breathing 4 s | as start; any touch ends it |
| countdown | small, lit | full screen, still | GET READY | dark | none | three lamps 3, 2, 1, 700 ms each; controls already answer |
| playing | small, lit | full screen | score, time, count | progress; a mistake stays red | the play's own (Shoot, Strum) or none | Back, Open project, Pause, Sound |
| paused | a third | two thirds darker | PAUSED | as it was | Continue | Start over, Open project, Back |
| result | NEW BEST, or the play's name | last picture | score, UP BY 490 or BEST 8,420 | all lit, mistakes red | Play again | one short sentence, Open project, Back |

The frame has `idle, loading, running, done, leaving, failed`. Start, the idle show, countdown and paused are new; they can be parts of `loading` (ready) and
`running` (stopped clock) without touching the plays. `failed`: marquee dark, card with the frame's sentence, Open project and Back.
Free play (guitars) skips start, countdown, pause and result.

## Motion

- Lamps and marquees warm up in 180 ms and cool in 260 ms, like bulbs. Nothing flickers or blinks faster than once a second.
- Metal buttons travel 4 px, round caps 5 px: down 70 ms, back 120 ms. The press answers on pointer down, the action on release (held ones at once).
- Start: hood and deck part from the picture in 420 ms (hood up, deck down to its playing height), the small sign fades in. Result: the way back.
- A new best: the marquee goes dark 180 ms, comes back as NEW BEST, the number counts up in 600 ms, the lamps fill from the left in 900 ms.
- Reduced motion: no travel, no breathing, no counting; states change at once with a 120 ms fade.

## Sound words (with `ctx.audio`, all made in code, no files)

| word | when | how |
|---|---|---|
| thock | any button down; a softer one on release | 12 ms filtered noise, low knock near 180 Hz |
| clunk | a marquee lights, the bat switch flips | short relay click with a 90 Hz body |
| tick | the display counts, a lamp of the row lights | 4 ms noise, very quiet, at most 15 a second |
| bell | countdown 3, 2, 1 one each; go is a third higher | struck bell, 700 ms |
| three bells | new best | the same bell, 120 ms apart |
| dull knock | a mistake | low wooden thud, no buzzer |
| hum | in the hall only | mains-like, at the edge of hearing, off with Sound off |

## Checks made on the mock-ups

- No type under 15 px. All buttons at least 48 x 48 px; hall name plates are 28 to 32 px high with a target 18 to 20 px larger.
- Words and sign letters against the worst 2 % of the pixels behind them (`contrast.cjs`): at least 4.5 to 1 on all screens, except the two countdown lamps
  that are off (2 and 3.5 to 1), which carry nothing the lit one does not. Display: a lit stroke, gaps between the lamps included, is 5.8 to 1 against its glass.
- `shoot.cjs` reports nothing cut off, off the screen or covering another control at 1440 x 900 and 390 x 844.
- Not checked: a phone on its side (keep only the display, the small sign and the controls in the two corners, no deck), 320 px, tablets, 200 % zoom, forced colours, speed.
- The scores, times and percentages are examples.

## What it costs to build

- About 30 kB of CSS, 5 kB for the display, 4 kB for the letters, before compression. No fonts, no sound files.
- One picture: the steering wheel, transparent, 840 px (277 kB as png, convert to webp), or the live model.
- In the frame: `display`, `lamps`, a slider's `band`, start, the idle show, countdown and pause, and the marquee; the plays keep their calls.
- In the plays: which two short lines stand beside the score, what the lamp row counts, one sentence for the result.

## Taking the pictures again

`PLAYWRIGHT_MODULE` must be set; `<behind>` holds the pictures behind the look (a copy: `<work>/pictures/arcade-look/behind`, with `wheel.png`).

```
node shoot-race.cjs <git archive of play-racelook 8b3e3a5f> <behind> race-plan.json
node shoot-stand.cjs <worktree of play-joint> <behind> wheel pool guitar weld pool:phone guitar:phone weld:phone
node shoot.cjs <behind> <out> all both 2                              every screen; add  bg=none  for transparent ones
node contrast.cjs <behind> <python with PIL>
python sheet.py <out>
```
