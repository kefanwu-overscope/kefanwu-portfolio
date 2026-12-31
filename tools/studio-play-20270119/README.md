# Project Arcade: the shared frame of the plays

Eleven machines to play with in the studio run in one frame. This page is its whole interface. A play uses only what is
written here; if something is missing, it is added here for everyone, not worked around in one play.

    play/20270204/shell.js     the list of plays and the door to them (loads with the room, imports nothing)
    play/20270204/frame.js     fetches a play, walks the camera, leads it from start to result, takes it away again
                  runner.js    fixed-step rules, interpolated drawing, events     input.js    fingers, mouse, wheel, keys
                  hud.js .css  one call for each state, the words spoken, what is out of reach     audio.js   sound made on the spot, the sound words
                  music.js     the music under a game: loops in layers on the audio clock (files: music-files.md)
                  names.js     how each game's name is set, its one colour, what its interface loads (name and sentence: shell.js)
                  look-a.js .css  hud-controls.js  look-a-play.js .css  look-a-map.js  race-hud.js .css    the interface, version A: interface.md
                  race-hand.js  the hand on the wheel of CONE RUSH and FULL THROTTLE: race-hand.md
                  pool-hud.js .css  POOL SNIPER's own, version B: pool-interface.md               signs.js   the letters of the cabinets
                  models.js    the site's published models in their finishes      stage.js    light, framing, looking round
    play/20270204/<key>.js     one play: export async function create(ctx)
    play/20270204/<key>-core.js  its rules: no THREE, DOM, clock or Math.random
    assets/play/20270119/<key>/  its own files, if any
    tools/play-tests/          node tests; browser.cjs is the shared headless bench; labels.mjs keeps the ?v labels
    tools/studio-play-20270119/  this page, lab.html (the bench), example/ (not shipped), look/ (the look and its mock-up), <key>.md

The bench: serve the checkout and open `tools/studio-play-20270119/lab.html`. `?play=<key>` opens a play at once. Also `&mode=<value>`,
`&go=1` past the start screen at once, `&seed=7` the same start each time, `&room=0` without a stand-in room, `&reduced=1`, `&low=1`,
`&project=none` keeps Open project on the page. The stand-in room has the real sizes, places and light directions, on plain surfaces.
`example/example.js` (a stage, two games) and `example/room-example.js` (the room, no core) use nearly every part between them.

## In one minute: what the frame does for you

You bring rules, a picture and controls. The frame brings the whole interface (`interface.md`): the start screen with the bot
playing behind it, the figure that counts, the controls, 3-2-1, pause, the result with Play again / Open project / Back, the best score, the sounds, all screen sizes, keys, focus
and what a screen reader hears. Do not build any of that yourself, and do not ask `localStorage` for anything.

1. The core keeps `state.score` (whole points, more is better) and puts what happens into `state.events`; `result(state)` returns `{ ok, score, ... }`.
2. The play returns `display(state)` (the figure that counts, a word and its figure on the plate under it), `react` (event type to sound and word), `outcome(result)` (one sentence).
3. Controls stand in `left`, `center`, `right`. Progress goes to `hud.lamps()`, the thin line under the figure.

## The smallest complete play

`play/20270204/tap-core.js`

    export const STEP = 1 / 120; //                      seconds
    export const create = ({ seed = 1, options = {} } = {}) => ({ x: 0, speed: 0, time: 0, score: 0, events: [] });
    export function step(state, input) {
      state.events.length = 0; const before = state.x; state.time += STEP;
      if (input.push) state.speed += 3 * STEP; state.speed -= state.speed * STEP; state.x += state.speed * STEP;
      if (before < 1 && state.x >= 1) state.events.push({ type: 'half' }); state.score = Math.round(50 * state.x);
    }
    export const result = (state) => (state.x >= 2 ? { ok: true, seconds: state.time, score: Math.round(100 + 10 * (20 - state.time)) } : state.time > 20 ? { ok: false, score: state.score } : null);
    export const bot = (skill = 1) => (state) => ({ push: state.time % 1 < 0.2 + 0.8 * skill });

`play/20270204/tap.js`

    import * as core from './tap-core.js';
    export async function create(ctx) {
      const { THREE, hud, stage } = ctx;
      stage.light({ radius: 2 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x9a9da1 }));
      box.castShadow = true; stage.scene.add(box);
      const push = hud.button({ label: 'Push', slot: 'right', hold: true, keys: ['Space'], hint: 'Space' }), lamps = hud.lamps();
      const area = new THREE.Box3(new THREE.Vector3(-0.3, -0.3, -0.3), new THREE.Vector3(2.3, 0.3, 0.3));
      const look = () => ctx.place(ctx.fit({ box: area, yaw: 10, pitch: 15 }));
      return {
        core,
        input: () => ({ push: push.held }),
        view: (state) => [state.x],
        enter: look, resize: look,
        draw({ view }) { box.position.x = view[0]; lamps.set(view[0] / 2); },
        display: (state) => ({ big: state.score, up: 'TIME', down: Math.floor(state.time) }),
        react: { half: { sound: 'good', flash: 'Half way' } },
        outcome: (result) => (result.ok ? `There in ${result.seconds.toFixed(1)} s.` : 'Too slow. Hold it longer.'),
      };
    }

Its line in `PLAYS` (shell.js): `{ key: 'tap', exhibit: 'pool', project: 'pool', kind: 'stage', title: 'Push it', sign: 'PUSH', line: 'Hold Push until the box is there.' }`.
The eleven lines are there already; a play may improve its own title, sign and line (at most 14 words) and set `approach`.

## Loading

What a game fetches before its first picture stands in a made list, and is asked for at once and before the press: [load.md](load.md). **After any change to a game's imports or files run
`node tools/studio-play-20270119/load-lists.mjs <key>`**; `load.test.mjs` fails until then. A game with long work before its first picture (a landscape, a shader the driver needs two seconds for)
may export `early({ renderer, lowTier, width, height, signal, hurry })` beside `create`: the frame calls it when somebody stands at the machine, and `create` finds what it gave as `ctx.early` (or null, and
then calls `early(ctx)` itself). It returns `{ ..., dispose() }` and works in pieces of a few milliseconds until `hurry()` is true.

## What a play returns

`create(ctx)` may await models. Every part is optional.

| part | when |
| --- | --- |
| `core` | the module with STEP, create, step, result, bot. The frame then makes `ctx.runner` |
| `options` | object or function (mode): what `core.create({ seed, options })` gets, asked again at every start |
| `modes` | the games of this machine, see below |
| `setting` | `{ name, label, options: [{ value, label }], value, face }`, or several of them in an array: rows of things to choose on the start screen, for how a game is played (against the computer or two players; the song and the level). The chosen value goes into the core's options under `name`; another one begins the game anew; `ctx.setting` reads it (with an array: `{ name: value }`). Kept until the play is left. The two versions of the interface draw a row as short words side by side; a row that needs more brings its own `face`: `{ html(row, radio), paint(screen, row), clear }` (example: `solo-list.js`) |
| `record(values)` | of a mode: the word under which its best score is kept, from the values of its rows, so that each song and level has a best of its own (`telecaster/solo/mountain-easy`). Without it a mode has one best. A row with a `face` then gets the best of each option (`option.best`) |
| `music` | `{ heat(state), mood(state), won(result) }`: what the music under the game follows, see `ctx.music` |
| `free` | true: no score, no 3-2-1, no result. Alone (no `modes`) it has no start screen and no pause either: it runs from the first moment |
| `view(state)` | flat list of the numbers that are drawn; `draw` gets them interpolated between two steps |
| `angles` | places in that list that are angles in radians (they turn the short way) |
| `runOn` | true: keep stepping after the result (a car that rolls out) |
| `input(state)` | once for each step: what the visitor does now. `button.hit()` is true in one step only |
| `enter()` | the camera is there, once: set the view, start listening |
| `again()` | everything back to the beginning, before every go (the first too), after the bot has shown the game, after another game was chosen. The rules are reset already. Must be harmless when called twice |
| `update(dt)` | once a frame before the rules, while it runs (visitor or bot) and while the result shows. Not at the start screen, not in a pause |
| `draw({ view, state, events, dt, time, phase })` | once a frame in every state: move the objects. `dt` is 0 in a pause; `phase` as below |
| `render({ renderer, scene, camera, dt })` | a stage only: draw it yourself (a second view, a pass of your own) |
| `resize(width, height, { cut })` | the window changed (`cut: true`: be there at once), or the free part of the picture did, because the game begins or its result stands there (`cut: false`: go there softly). Fit the view again; `ctx.orbit` and `ctx.fit` do the rest |
| `display(state)` | what stands large in the corner while it runs, see below. Without it: `state.score`, or nothing |
| `facts(state)` | up to three `[value, word]` for the pause: `[['7/18', 'Gates']]`. Without it: score, way, best |
| `react` | what an event does, see below |
| `figure(score, difference, share)` | a play whose score is not shown as a whole number (a time): the words for it, for example `figure(score) => '37.18'`. The score itself stays a whole number, higher is better |
| `outcome(result, { score, best, fresh })` | the words of the result: `'one sentence'` or `{ text, detail, head, rows, facts, word, offer }`. `head` stands large in place of the score (`'2nd'`, `'16/16'`), `rows` is a table, `facts` are figures beside it (`interface.md`, part 3), `word` stands there for a play without a score. `offer: { label, set, run }` is one more button: `set` are other values for the rows of the start screen (the next song), `run` changes something, then the run starts again |
| `linger` | seconds from the last step to the result, so that one sees what ended it (0.6), or `(state, result) => seconds` when that depends on how it ended |
| `film` | the arcade's own film curve instead of the project pages': `{ white, warm, contrast, colour }` or an exposure (`light.md`). Without it the picture is as it always was: ACES, exposure 1.05. A mode may have its own |
| `shadows` | `'always'`: the lamp's shadow picture is drawn for every frame, as it used to be. Without it only when something that throws a shadow, or the lamp, has moved; `ctx.stage.shadows.moved()` asks for one more |
| `compile` | false: the frame does not build the shaders of `ctx.stage.scene` (also not when that scene has no children). For a game that draws other scenes in `render` and builds those itself: `compileUntil(renderer, ctx.signal, scene, camera, target)` from `stage.js` stops asking when the game is left `compile()`: a list of `[scene, camera, target]` that the first picture is made of (STRING THEORY's bench is a scene of its own; `target`: a picture drawn into a render target, as a screen or a mirror in the scene, needs shaders of its own); the frame builds those first and the stage's own scene while the start screen stands |
| `countdown` | false: no 3-2-1 (a shot at pool needs none). Where the count stands: `COUNT` in `names.js`, or `count` in the game's row; look at it in every size, 320 x 568 and 768 x 1024 too |
| `demo` | `{ skill: 0.85, words: 'Autopilot playing' }`: how well the bot plays behind the start screen, and what the picture says then |
| `attract` | false: the bot never shows the game |
| `mode(value, before)` | another game was chosen (and once before the first): show and hide what belongs to it. May be async |
| `state`, `bot(skill)` | only without a core: what tests, the display and the score read; `bot` returns `(dt) => {}` that works the controls |
| `leave()`, `dispose()` | put back what you changed in the room; stop what the frame cannot know of |

One frame runs in this order: walk of the camera, slider keys, bot, `update`, rules (0 to n steps), result, orbits, `react`, `display`, `draw`,
picture, HUD. Never write to the DOM in `draw` except through the HUD (it writes once a frame, and only what changed).

### Several games in one machine: `modes`

    modes: [
      { value: 'autocross', ...games.autocross, core, view, react },
      { value: 'hand', ...games.hand, free: true, place: 'room' },
    ]

The words of each game (`label`, `sign`, `line`) stand in the play's line in shell.js too, under `games`; the play reads them there: `ctx.play.games`.

`value` stands in the address (`?play=steering&mode=hand`; the first one is left out) and in the name of its best score, so it never changes
again. `label` is on its tile: one or two words, two or three games; `note` (a few words) and `picture` (an address) stand on it too. Every part of the table above, and `sign` and `line`, may
stand in a mode; it then takes the place of the play's own (`core`, `options`, `input`, `view`, `react`, `display`, `outcome`, `bot`, `demo`, ...).
What all games share stays outside. `place: 'room' | 'stage'` changes between the two; without it a mode stands where the play's `kind` says.
The visitor chooses at the start screen, in a pause and at the result; every game has its own start screen and its own best score. A free game
among others also has a start screen (the large button starts it at once) and a pause. `ctx.mode` is the value that is on.
Controls that only one game needs: make them all in `create`, and `control.hide(true)` in `mode(value)`.

### Score and events: what a core gives

    state.score    whole points (a fraction is rounded where it shows). More is always better: turn a time into points. Never call it measured.
    state.events   a list, in one of two ways:
                   emptied at the start of every step and filled in it:   [{ type: 'pot', ball: 3 }]
                   or the last few kept, each with n counting up from 1:  [{ n: 41, kind: 'placed' }, { n: 42, kind: 'missed' }]
    result(state)  null, or once it is over { ok, score, ... }. ok: false is a loss, not an error. Without result.score the frame takes state.score.
                   finished: whether the run was carried through. Only such a run can be a best; without the word, ok decides. A run that
                   reached its end but missed its goal, and shall still count, says { ok: false, finished: true }.

The frame listens after every step, so nothing is lost when several fall into one frame. `type` (or `kind`) is one word; everything else in an
event is yours. `react` is a table from that word to what happens, or a function `(event) => ...` for all:

    react: { pot: 'good', scratch: { sound: 'miss', flash: 'Scratch', hit: true }, cushion: ({ speed }) => ({ sound: 'knock', gain: speed }) }

A string is a sound word. An object: `sound gain rate delay` (a word of the machine or one of your own), `flash` (a word at the side of the picture, at most
four words), `tone: 'good' | 'miss'` its colour, `seconds`, and `hit: true` leaves the place one has reached red on the line. While the bot shows the game
nothing of this is heard or seen. The same events come to `draw({ events })` for sparks and marks. Without a core: `ctx.event({ type })`.

### The figure that counts

`display(state)` returns `{ big, plate: [word, figure], glass }`: the score or a short word, large; a word and its figure on the plate in the game's colour (`['Lap', '2/3']`);
a few words on the dark plate beside it. More of it (a place, chips, tags): `interface.md`, part 3. `{ big, up, down }` of the older games means the same. Or `{ word: 'Time up' }`; or null for none.
Numbers get their thousands comma. It is asked ten times a second and written only when something changed. `label` is the sentence for a screen reader.
It shows points, time, laps, a count. A physical value may stand there only if the project published it.

## The states

| `phase` | what one sees |
| --- | --- |
| `idle` | no play is open |
| `loading` | the start screen already, its large button fills (`ctx.progress(share)`) |
| `start` | the name in two lines, the sentence, the games as tiles with their best, the keys, Start. The scene stands still behind it |
| `attract` | after six seconds untouched the bot plays there. A touch, a key or a click ends it. Not under reduced motion, not if there is no bot |
| `countdown` | 3, 2, 1, 0.7 s each. The controls answer already, a press counts from the start on |
| `running` | the game |
| `paused` | P, the pause button, or the page was hidden. The rules stand still. Continue counts down again |
| `done` | the score (or the place, the time) large, New best / First score / the best, rows, the sentence, Play again / Open project / Back |
| `failed` | Out of order, with Try again, Open project, Back |
| `leaving` | on the way back to the room |

Between the last step and `done` lies `linger`; the phase is `running` then and `play.result` is there already. Keys: Enter (or Space) presses the large
button in every standing state, P pauses and goes on, Escape pauses a running game and leaves from everywhere else, arrows and Tab as everywhere. In the standing states the play
gets no key, finger or wheel. A free play alone goes from `loading` to `running`, and P is its own.

The best score is kept for each game in this browser (`localStorage`, one entry, `kw-arcade-best`), never sent anywhere, and works without storage for
as long as the page is open. A run by a bot (tests, films) is shown like any other but not kept: a film or a test that needs a best before the run says `play.best(value)`. `ctx.best.get()` reads it.
A result with neither `ok: true` nor `finished: true` is nobody's best: a run that ends by the rules (time up, a snapped sample, a lost frame) says `finished: true`. The result screen has
"Change mode" upper left when there are several games.

### An interface of its own: `look: 'race'`

A play whose line in `shell.js` says `look: 'race'` (it stands there, not in what `create` returns, so that the frame's never shows while it loads) draws its own interface over the whole picture. The frame then shows
none of its own: no figure, count or buttons. What stays is the course (start, attract, countdown, running, paused, done), the keys (Enter and Space in a standing screen, P, Escape), focus, the
spoken words, sound, best scores, Back and Open project. Only when something could not be loaded does the frame's come back, with Try again. (A game that wants the frame's screens in another look brings a skin: `interface.md`, part 7.)

- Put the interface into `ctx.hud.root` (what is outside it is out of reach while a play is open) and let fingers through where it has no button. Give the focus to your main button when a screen stands up.
- `screen(state, what)`, a function the play returns (or one of its `modes`), is called the moment a state begins: `'start'` `{ best, focus, mode }`, `'attract'` `{ words }`, `'countdown'` `{ lamp: 3 | 2 | 1 }` (0.7 s each), `'running'`,
  `'paused'`, `'done'` `{ result, words, score, before, fresh }` (`words`: what `outcome` returned; `before`: the best until now or null; `fresh`: a new best).
- `press(state)`, if the play returns it, gets Enter and Space on a standing screen first; true: it took them.
- `ctx.act` does what the frame's buttons do: `start()` (also again), `resume()`, `pause()`, `menu()` (from a pause or the result to the start screen), `mode(value)`, `setting(value, name)`, `sound(on)`, `music(on)`, `project()`, `back()`, `retry()`.
- `draw` is called in every state and gets `real`, the frame's seconds also in a pause (`dt` is 0 there): run what moves in the interface by it.
- `press(state)`, another function the play may return: Enter or Space in a standing screen. True means the play has taken it (it moves first, then calls `ctx.act.start()`); else the frame starts or resumes at once.
- While it loads there is only the dark curtain (`hud.curtain(on, seconds)`): show a loading picture of your own first thing in `create`.

## ctx

| name | |
| --- | --- |
| `THREE`, `renderer` | the site's three.js 0.185.0; the one renderer. Do not change its settings on a room play |
| `width`, `height`, `pixelRatio`, `lowTier`, `reducedMotion` | live values. Reduced motion: camera cuts, no shake, the play still runs |
| `key`, `play`, `mode`, `phase`, `view`, `camera`, `time`, `seed`, `signal` | its registry line, the game that is on, the state, 'room' or 'stage', the camera in use, seconds since it was entered (not in a pause), the seed, an AbortSignal for your own fetches |
| `runner` | `state result steps seconds seed view`, `cut()` after a jump (nothing is drawn between old and new place), `reset({ seed, options })` |
| `own(thing)` | anything with `dispose()`, or an object: taken away on leaving. What stands in the stage's scene or came from `ctx.models` or `room.add` is owned already |
| `fit({ box, yaw, pitch, fill, camera })` | the view that shows a Box3 as large as fits in the free picture. yaw 0, pitch 0 looks level from +z; degrees |
| `place(view, camera)` | puts a camera there at once. A view is `{ center, yaw, pitch, distance, shift }` or `{ position, target }` |
| `orbit({ view, yaw: [a, b], pitch: [a, b], zoom: [0.6, 1.6], speed, wheel, keys, camera })` | drag to look round, wheel or two fingers to come nearer. `.set(view, { cut })`, `.enabled`, `.wanted`. Leaves claimed pointers alone; `zoom` is in shares of the view's distance |
| `pick(pointer, objects)`, `plane(pointer, plane)`, `ray(pointer)` | hits under a pointer, nearest first; where it meets a THREE.Plane, or null; the raycaster |
| `cursor(name)` | the mouse cursor over the picture ('grab', 'crosshair', 'none') |
| `progress(share)` | loading, 0 to 1, on the start button |
| `finish(result)`, `again()`, `event(one)`, `back()`, `openProject()` | for a play without a core, or one that ends by itself |
| `best.get(mode)` | the best score of this game, or of another mode; null if there is none |
| `show('stage' or 'room')` | changes between the two behind a short dark cut; await it. (With `modes`, `place` does it) |

### ctx.stage (its own scene; the room rests)

`scene`, `camera` (perspective, fov 42, near 0.05, far 200: change what you like), and
`light({ environment, environmentIntensity, key, fill, hemisphere, from, center, radius, shadows, shadowSize })`: the light the project
pages show the models in, so finishes look as published. `radius` is what the shadow covers. It returns `{ key, fill, hemisphere,
follow(point, radius) }`; a play that travels calls `follow` each frame. Exposure 1.05, ACES, or the film a play asks for; soft shadows, drawn when something moved (`light.md`: all the shared means for light, surfaces and the hall behind). The scene
and camera are lent: three.js keeps a picture for each scene it ever drew clear materials in, so every play uses the same two. The picture's
pixel ratio goes down by itself if a frame takes longer than its share of 1/60 s.

`stage.centered = true`: the camera's own middle stays on the middle of the free picture, softly, whatever the interface covers. For a camera that follows
something (behind a car). A still or orbiting camera is better framed with `ctx.fit`; never use both.

### ctx.room (null on a bench without a room)

`scene`, `camera`, `floorY`, `lights`, `view` (where the walk up to the exhibit ended), and the calls below. The room's own OrbitControls are
not handed out: they are off while a play runs, because the frame owns the camera. Look round with `ctx.orbit({ view: ctx.room.view, ... })`.
A room play without `resize()` and without an orbit is framed by the frame whenever the free picture changes.

- `exhibit`: `{ root, model, box, center, size }` of the exhibit it was opened from; `find(name)` for another.
- `add(object)`: into the room until the play is left. `keep(object)`: it stays until the page is reloaded (what the visitor made).
- `hide(object)`: hidden until the play is left.
- `changed({ shadows, geometry })`: call after moving something that casts a shadow; the room draws shadows only then.
- `moving(objects)`: what moves now, so the room does not keep an old picture of it. `moving([])` when it stops.
- `walk(view, { cut })`: walks the camera; resolves true when there, false if another walk took over.

Exhibits in the room are merged into one mesh for each material, so their parts do not move. A play that moves parts hides the exhibit and
adds `await ctx.models.detail(key)` at its place. Change nothing on a room material: it is worn by the room.
Lines, tuning and results of a room play stay with the room: the camera goes back to where the visitor stood.

### ctx.models

All return `{ root, bounds, node(name), names(), material(name) }`, y up, finishes as the site has them, freed on leaving.

- `room(key)`: what stands in the room (light, merged).
- `detail(key, { motion, from })`: the project page's model, every part a mesh with its name. `from`: the address of a play's own lighter copy (steering-rig-pack.mjs). `nodes`, `materials`, `manifest`; with
  `motion: true` also `seek(0 to 1)` and `duration` of the page's animation. Parts lie in the package's own axes (z up) inside `root`.
  Units are the package's own (about 2.8 to the longest side). The table `PACKAGES` in models.js lists the newest one of each project.
- `file(path, { shop, zUp, unit })`: a tour's file, from `assets/model-tour/`. `shop: true` for the shop machines' finishes.
- `texture(path, { color, repeat })`: `color: true` for colour, false for roughness or normals.
- `stand(model, metres)`: scales it to that longest side and stands it on y = 0.

### ctx.hud

Buttons, faders, rings, chords, the map, the line of how far, words at the side, and which part of the picture stays free: **`interface.md`**, parts 4 to 6. In short:
`button`, `switch`, `slider`, `gauge`, `lamps`, `custom` stand in `left`, `center` or `right`; `parts` has everything that is not a control; `free()` is the part nothing covers;
`flash(text)` one word at the side, spoken too (the first one may come with the count: where 3-2-1 would lie on it, it waits, and its time with it); `say(text)` spoken only. A press, a flipped switch and a place reached on the line are heard without your doing.
Rules: four controls at most (one that only one mode needs is hidden in the other, as in the example); one sentence of at most 14 words; no letters under 14 px, 13 on a phone;
a target at least 48 px; one accent colour for each game (`names.js`); no numbers the project never measured; English.

### ctx.input

`pointers` (a Map of those held down), `point` (where the mouse is, also when not pressed: `x y nx ny over down type`),
`by` (`'touch'`, `'mouse'` or `'keys'`: what is in use now, known from the start screen on, with a guess for a phone before anything is touched; the interface carries it as `data-by`, and names no key to a finger),
`on('down' | 'move' | 'up' | 'tap' | 'hover', pointer => {})`, `on('wheel', ({ notches }) => {})`, `on('key' | 'keyup', (code, at) => {})` (`at`: when it happened, `event.timeStamp`, on the clock of `performance.now()`; a pointer has the same as `pointer.at`, at its press and at its end; each returns
a function that takes it off), `down(code)`, `axis(less, more)`, `hit(code)`, `takeWheel()`, `drag(element, { down, move, up })`.
A pointer: `id type button x y nx ny startX startY dx dy travel seconds path owner claim(who) tap cancelled`. `dx dy path` are since the last
frame. A play that drags a thing calls `pointer.claim('play')` in `down`, and the camera leaves that finger alone. Codes are
`KeyboardEvent.code`. Escape, P, Tab and browser shortcuts are not the play's (P is, in a free play alone). Do not add listeners to `window`.

### ctx.audio

`cue(word, { gain, rate, delay })` plays a word of the machine:

| word | is | who says it |
| --- | --- | --- |
| `press`, `release` | a button goes down, comes back | the frame, for every button |
| `clunk` | a relay, a switch that flips | the frame |
| `tick` | the display counts, a lamp lights (at most 15 a second) | the frame; you for small counts |
| `bell`, `go` | 3, 2, 1; go is a third higher | the frame |
| `good` | two small bells: something went right. `rate` 1.12, 1.26 for a series that climbs | you (`react`) |
| `miss` | dull wood: something went wrong | you (`react`) |
| `best`, `end` | three bells; the end of a run | the frame |

`cues({ crunch(sound, { gain, rate, delay }) { sound.noise({ ... }); } })` adds words of your own, or puts others in place of these. A word gets everything `cue` (or `react`) is given, so also a `speed` or a `pan` of your own;
the same word sounds again after 0.02 s at the earliest, or after its own `gap` (seconds; `crunch.gap = 0`: every one is heard, and the word itself sees to it that there are not too many). The parts to build them:
`tone({ freq, to, seconds, gain, type, attack, delay })`, `noise({ seconds, gain, filter, freq, q, attack, delay })`,
`buffer(name, seconds, (data, rate) => {})` (worked out once), `play(buffer, { gain, rate, delay, loop })`.
`voice((context, out) => { ...; return { set(values) {} }; })` is a sound that runs on (a motor, an arc): built once there is a context; its `set()` may be called every
frame from the start and remembers the last values while there is no sound. `ready(audio => {})` is the same without the memory.
Also `on`, `running`, `now`, `out`, `context`. Everything of yours goes to `out`; it is shut in a pause, at the start screen and while the bot
shows the game, so a motor needs no care for that. While sound is off all of these return null or false; never ask for it with a pop-up. No
sound files (the music is the one exception, below). Keep a voice below a peak of 0.35 and a knock below 0.5: the machine's words lie at 0.2 to 0.8, and what comes together is rounded off below 0.92
(`tools/play-tests/sound-browser.cjs` measures them).

### ctx.music, and the music under a game

Every game except the two guitars gets a piece of its own under it (all twelve are there; STRING THEORY has one only while the guitar is built): loops in layers that run in step, and an ending. A game writes one line in `names.js` and, if the music shall follow the game, one line in what
`create` returns. The player (`music.js`) does the rest. How the pieces are made and packed: `music-files.md`.

    // names.js
    export const MUSIC = {
      drive: 'drive',                                                      // the name of the set in assets/play/20270127/loops
      jacket: { set: 'jacket', first: 'desert' },                          // moods: the one it begins in
      education: { set: 'education', waits: true },                        // silent until the game says ctx.music.play()
    };
    // <key>.js, in what create returns
    music: { heat: (state) => state.cars[0].speed / core.TOP }             // 0 to 1: how much of the drive layer. Asked once a picture; smoothed here
    music: { heat: ..., mood: (state) => state.place, won: (result) => result.place <= 3 }     // mood: a name from the list; won: which ending (without it: result.ok !== false)

| | |
| --- | --- |
| in `names.js` | the name of the set, or `{ set, level, first, waits, words, folder }`. `folder`: another one than `20270127/loops` in `assets/play` (a set made later). `level`: louder or softer than the others (1). `words`: sound words of your own for which the music steps back, `['pot']`; the frame's bells, `good`, `miss`, `best`, `end` and every flash do it already |
| `ctx.music.heat(x)`, `.mood(name)` | the same as the two functions above, from anywhere. A mood changes on a beat, the old one goes 0.3 s later, and never before the new one is loaded |
| `.stop(seconds)`, `.play()` | no music at all for a while, and again. STRING THEORY: `play()` when its building part begins, `stop()` when tuning and playing begin |
| `.duck(depth, hold)` | step back for a moment: to 0.6 within 0.05 s, for 0.14 s, back after another half second |

What it does by itself:

- **Start screen:** only the base layer, quiet (0.55). **3-2-1:** everything that belongs to the game; GO falls on the first beat of the loop (measured: within one picture, checked again at every lamp). **Pause:** silence within a fifth of a second (it goes dull as it goes), and on in step.
  **Result:** `won` or `lost` with the next half beat, then the base again at a bar. **Hidden page:** the audio clock stands still. **Leaving:** it fades with the picture, and every byte is given back. Nothing it does clicks (tried with a low tone).
- **Requests:** none before the visitor has touched something, none while Sound or Music is off, none when the browser asks to save data (then the pause list has no Music row either). Then the list, and one file after the other, the base first: it sounds
  while it still comes. A file that does not come leaves the game silent and complete; it is asked for again at the next start.
- **Switches:** Sound silences everything, as before. It follows the studio's setting, and that is off until somebody turns it on (at the hall's entrance, or by a Sound button): a visitor who never touched Sound hears no music and loads none. **Music** is a line of the pause list (On / Off), kept for all games in this browser (`localStorage`, `kw-arcade-music`: `off`). With `look: 'race'` or a pause list of your own: a button that calls
  `ctx.act.music(!ctx.music.on)`, shown only when `ctx.music.has`. A skin gets `music()`: true, false, or null for none.
- **Loudness:** the way of the music goes past `ctx.audio.out` into the common one, before the limiter, at `LEVEL` 0.36: a piece at -16 LUFS arrives at -25, its peaks at -12 dB. Beside it, 15 s by the bot: CONE RUSH -26 LUFS, HOT LAP -23.5, FULL THROTTLE -23,
  POOL SNIPER -28 (its music -30). Hence the levels in `names.js`: 1.2 under the loud FULL THROTTLE, 0.8 under the two quieter games (reckoned from these figures and from the films' balance in `music/README.md`; an ear may move them).
  At the ear, both layers, reckoned from the decoded files: FULL THROTTLE -23.7 LUFS, HOT LAP and STRAIGHT UP -25.3, KEEP YOUR COOL -25.5, STRETCH GOAL -26.2, HOLD THE LINE -26.3, POOL SNIPER -27.1, CONE RUSH -27.2, BEAT THE CURE, TIG MASTER and GROWTH SPURT -27.3, POINT CLOUD NINE -27.6, STRING THEORY -30.7 (quiet on purpose). Without FULL THROTTLE's higher level and the bench that is 2.3 dB from the loudest to the quietest.
  The games themselves lie further apart, in their films without music: KEEP YOUR COOL -14.9 LUFS, FULL THROTTLE -17.0, STRING THEORY -17.5, STRAIGHT UP -18.6, the others -20 to -24. KEEP YOUR COOL and STRAIGHT UP were too loud, not their music too quiet: their running sound has come down since (`v.level * 0.2` in `jacket-sound.js`, 0.72 in `jet-voice.js`; words and signals stay).
  From the films of the games with their own sound: HOLD THE LINE -24 LUFS, BEAT THE CURE -24, STRETCH GOAL -21; their music at 0.9, 0.8 and 0.9 arrives at -26 to -27 when both layers sound. BEAT THE CURE counts its last ten seconds at 660 Hz: with both layers open the signal lies more than 4 dB under the music's own share of its band in 9 % of all places (15 % at a level of 0.9). If it is missed in play: `words: ['beat']` lets the music step back for it.

**The line of each game** (all are in the games; tried there with their bots: `music-games.cjs`). A name that is gone from a state gives no error, only a base layer that stays alone:

| game | `names.js` | in the game |
| --- | --- | --- |
| FULL THROTTLE (`drive.js`, play-real), in `shared` | is there | `music: { heat: (s) => Math.min(1, Math.max(0, 1.5 * s.cars[0].speed / TOP - 0.35) + (beside(s) ? 0.2 : 0) + (s.runs[0].lap >= s.laps ? 0.25 : 0)) }` (`beside`: a rival who still races within 8 m along the road. Which ending: `result.ok`, the first three places) |
| CONE RUSH (`steering.js`, play-cone), in `race` | is there | `music: { heat: (s) => Math.min(1, 0.25 + 0.06 * s.streak + (s.lap >= core.LAPS ? 0.2 : 0)) }` (a clean row of twelve gates opens it whole, a cone shuts it; with 0.12 a good driver had it whole after a tenth of the run) |
| POOL SNIPER (`pool.js`) | is there | is there: more with every ball of a row (tried together with play-pool) |
| HOT LAP (`brakeSim.js`, play-fast), into what `create` returns | is there | `music: { heat: (s) => Math.min(1, 0.05 + (s.where === 'band' ? 0.8 : 0.35) * Math.min(1, Math.max(0, (s.car.speed / core.TOP - 0.62) / 0.3)) + 0.6 * s.hot) }` (opens on the fast straights and most of all when somebody brakes in the band from speed, closes in the slow corners, stays open over a disc that gets too hot. Tried on the rules of 37a1f472 with the bot at three skills: open, that is the layer more than six tenths up, 51 to 60 % of a lap, 3 to 6 turns, 11 s at the longest; quite shut about a third of the time. The line before, 0.25 + 0.35 in the band, was open 65 to 84 % and turned once) |
| STRAIGHT UP (`javelin.js`, play-jet), into what `create` returns | is there | `music: { heat: (s) => 0.15 + 0.7 * Math.min(1, Math.max(0, (s.flyers[0].v - 8) / 30)) }` (tried on the rules of 411857b6 with the bot at three skills: 0.15 hovering and at the gates that turn, 0.53 to 0.74 in the fast parts; `flyers[0]` is the visitor, `v` metres a second in the game; the won ending comes with `result.ok`, first or second place) |
| KEEP YOUR COOL (`jacket.js`, play-ride), into what `create` returns | is there | `music: { mood: (s) => road(s.seed).legs[s.leg].name, heat: (s) => Math.min(1, 0.1 + 1.6 * Math.abs(s.jacket.body) + 0.25 * s.last) }` (`road` is imported there already. Tried on the rules of 99f0f474 with the bot at three skills: 9 to 11 climates in 80 s, heat 0.1 to 1, middle 0.29 to 0.43. `core.haze` and `core.frost` alone would leave the drive shut nine tenths of the ride) |
| HOLD THE LINE (`line-stage.js`), into what it returns | is there | `music: { heat: (s) => Math.min(1, s.cars[0].quiet / 1.5) * (0.6 * Math.max(0, 1 - Math.min(...s.cars.slice(1).map((c) => Math.abs(c.gap))) / 1.4) + 0.4 * (s.cars[0].lap >= s.laps - 1)) }` (the next car within 1.4 m opens it, the last lap keeps it half open, a knock shuts it and it takes 1.5 s to come back. The bots of the rules, eight races of 48 to 51 s: open 49 to 71 % of the time, shut 7 to 39 %, 5 to 13 turns; the better the driver, the longer the quiet stretch alone in front. "One car within a metre" as a switch was true 29 to 95 % of the time and left weak drivers with everything on all the way) |
| BEAT THE CURE (`carbonSeat.js`), into what it returns | is there | `music: { heat: (s) => (s.bag.on ? 0 : s.over ? 0 : 0.12 + 0.5 * s.pot.age + 0.15 * (s.pot.age >= core.TACKY_AT) + 0.23 * (s.pot.age >= core.SETTING)) }` (creeps up with the age of the resin, one step when it turns tacky, one when it is nearly hard, and shut the moment the bag is on: that silence is the reward. By its nature it only rises: 1 or 2 turns a game. Bots: open 30 to 56 % of the time, shut 26 to 39 %; with `age` alone nothing was heard of the layer in the first twelve seconds) |
| STRETCH GOAL (`materialTest.js`), into what it returns | is there | `music: { heat: (s) => (['pull', 'tear'].includes(s.phase) ? core.strained(s) : 0) }` and, in `draw`, in place of `stageWas = s.phase;`: `if (phase === 'running' && ['broken', 'swap'].includes(s.phase) && stageWas !== 'broken') ctx.music.duck(0, 0.6); stageWas = s.phase;` (five swells a game, one for each sample: the climb is heard as long as somebody pulls, at six tenths while the crank turns, `ctx.music.duck(0.6, 0.2)`, so that the sample's own creaks come through more often; at the snap nothing at all for 0.6 s, then the base alone. `draw` runs after `react`, so the silence wins over the step back of the flash; a sound word within the 0.6 s ends it early. Bots: open 29 to 50 % of the time, shut 41 to 53 %, 10 turns) |
| TIG MASTER (`weld.js`) | is there | `music: { heat: (s) => (s.good > 0 ? 0.3 + s.good / 8 : 0) }` (`good`: seconds the pool, the crown and the joint have been right together; tried with the written players: a good seam has the layer on for 37 to 61 % of its 27 s, a slip takes it away within two seconds) |
| POINT CLOUD NINE (`scanner.js`) | is there | `music: { heat: (s) => 0.15 + 0.85 * s.found / s.things.length }` (the room fills as the picture does; tried with the written players: over a half after 5 to 23 s. The low battery keeps the game's own `beat`, the music has none) |
| GROWTH SPURT (`vineRobot.js`) | is there | `music: { heat: (s) => (s.phase === 'in' ? 0.05 + 0.95 * Math.min(1, Math.max(0, s.speed) / 1.8) : 0) }` (holding the button fills the music, letting go or being stuck leaves the base alone. On the way out only the base: there the game has a beat of its own, 2.55 to 2.0 s, and its `tock` is a word the music steps back for) |
| STRING THEORY (`education.js`), only while it is built | is there; silent until the game calls it | in what `create` returns: `music: { heat: (s) => stepsDone(s) / STEPS.length }` (from `kit-core.js`; a number while the bench is open, 0 without one). in the drawing of Build `ctx.music.play()` as long as a new guitar is being built, in every other state and mode `ctx.music.stop(1.2)`: none on the start screen, from `'tune'` on and while a kept guitar is tuned again (`s.mend`): a string first sounds when it is plucked there (read in `kit-core.js` 5ef06325; putting the strings on makes no tone). After `stop` no ending sounds by itself, and none should: the finished guitar plays its own chord. The two endings are there only because every set has them; they close on C |
| FRET NOT (`telecaster.js`) | none | nothing: it is the music |

A game that draws its own pause (FULL THROTTLE, STRAIGHT UP, KEEP YOUR COOL) shows the row itself: `hud.music(ctx.music.has ? ctx.music.on : null)` before `hud.pause(...)`, and `case 'music': act.music(!ctx.music.on); hud.music(ctx.music.on);` where it says `case 'sound'`. `music-browser.cjs switch` looks for the row in all thirteen.

**How it works, and what was measured** (Chrome 159 on the desk, `music-browser.cjs`; every game with its piece, played through by its bot: `music-games.cjs`; nobody here can hear, so all of it is figures):

- A decoded minute of stereo takes 23 MB. Two layers of 60 s whole: 47 MB, and 70 to 80 ms to decode each. So no layer is decoded whole: the file is an MP3 whose frames stand for themselves (no reservoir, which costs 0.3 to 0.6 dB of accuracy at 128 kbit/s), and pieces
  of about 8 s are decoded one at a time, 3 s ahead: two layers take 11.9 MB at most and 6 MB most of the time, 13.6 MB with an ending in hand; five layers in three moods took 20.2 MB at the moment one mood goes over into another (KEEP YOUR COOL: count on that on a phone). 9 ms a piece. A silent layer costs only its file (1 MB a minute).
- Pieces are laid on the audio clock to the sample and crossed for 10 ms. Five rounds of noise, compared with the file: no sample further off than 0.0001, at 48,000 and 44,100. At the end of the loop as close to the original as everywhere else.
- Layers called late, moods, switches, a pause: 0 samples apart after five rounds.
- `<audio loop>` (streaming) was tried and is out: two of them start together, but every seam loses time: MP3 10.7 ms, AAC 8 to 21, Opus 6.5 to 10.7, WAV 8 to 10.7. A layer that joins later would have to find its place by `currentTime`.
- **Not tried, for want of the machines:** a real phone, Safari, Firefox. What to look at there: whether `decodeAudioData` takes a row of bare MP3 frames (every browser plays MP3, but only Chrome was asked); if a decoder puts more or less silence before the sound, all pieces
  move alike: seams and step stay, only GO comes up to 24 ms off the beat. Memory of a real phone was reckoned, not read.

## Course and rules

- Leaving (Back, Escape, the browser's Back): sound off, listeners off, room put back, everything owned freed. `play.memory` then
  has `renderer.info` before and after. Measured with the examples: the first stage play of a page leaves at most 2 textures and 1 program,
  no geometry; opened and left again, nothing more. So compare a second visit with the first: `memory.same` (nothing grew) says something
  only from the second visit on, and what a play leaves with `room.keep` counts as growth.
- A play is loaded by the frame's dynamic import only. Import `three`, `./<own files>` and addons that the vendor folder has. The site's
  own modules only with exactly the `?v` label the site uses, better through `ctx.models`. When the site's labels move,
  `node tools/play-tests/labels.mjs --write` brings the plays after them (without `--write` it only says what is old).
- Rules that two plays share go into a `*-core.js` that the others import (`race-core.js`): it keeps the same rules (no THREE, no page, no clock)
  but needs no create, step, result or bot.
- Hidden page: a game pauses, a free play stands still, sound stops. A frame longer than 0.1 s counts as 0.1 s.
- Address: opening adds `?play=<key>` with an entry in the history; Back takes it off. Another game changes `&mode=` in the same entry.

## The electric drive

`race-motor.js` is the sound of the car in CONE RUSH, HOT LAP and FULL THROTTLE: one voice for the visitor's car with everything one hears from its seat (drive, road, tyres, wind, brakes, kerb),
up to two cars beside it, and six words. The car is electric: a motor, one fixed reduction and nothing to choose between, so the pitch belongs to the road speed and climbs from standstill to the end in
one line. No recording, no sample, no library: everything is worked out by the browser. Nobody who made it could hear it; it was judged by measurement and by the rules of the craft. **The owner heard it on 29 December 2026 (film `electric-car-sound.mp4`, commit 06cb5f0d) and accepted it: repair real faults only, leave its character alone.**

    import { motor, CUES, hearRivals } from './race-motor.js';
    ctx.audio.cues(CUES);                                             // contactor, cone, stone, knock, scrape, pass
    const drive = ctx.audio.voice(motor({ top: TOP, rivals: 2 }));    // TOP: the game's own speed, m/s, at which its dial shows 110 km/h (30.56 at true size, 45.83 on a course drawn 1.5 times)
    drive.set({ speed, push, brake, slip });                          // once a picture; { rest: true } when it has nothing to say

| `set()` | is | left out |
| --- | --- | --- |
| `speed`, `wheel` | m/s of the game; `wheel`: the tread of the driven wheels, where the game knows it (one hears them spin or stand) | 0; as `speed`, with a little slip of its own |
| `push`, `brake` | the pedals, 0 to 1 | 0 |
| `slip` | how far the tyres slide, 0 to 1, or `{ front, rear }`: from 0.3 on they begin to sing, the rear ones lower | 0 |
| `turn` | -1 to 1, how hard it corners: the second set of teeth falls further behind the first | 0 |
| `surface`, `kerb`, `air`, `tow` | `'tarmac'`, `'concrete'`, `'grass'`, `'gravel'` or `{ grass: 0.5 }`; 0 to 1; true or false; 0 to 1 (less wind) | tarmac, 0, false, 0 |
| `ready` | 0 to 1: the hum rises as the drive is switched on. In the count: `cue('contactor')`, then 0 to 1 in 1.5 s | 1 |
| `level`, `rest` | how loud in all; silent, and after 0.7 s not worked out any more | 1, false |
| `rivals` | `hearRivals(cars, ear, right, moving)`: the nearest two with distance, side and the pitch that falls as they pass | none |

Wind, road and tyres are in it, so a game adds none of its own and no limiter either. A hidden page, a pause or a play that forgot `stop()`: the voice falls silent by itself 0.7 s after the last `set()`, on the audio
clock, so it needs no timer that a hidden page would hold back. `{ hold: true }` turns that off for tests.

**The drive, chosen.** Typical of small electric single-seaters, picked for the sound. None of it is a figure of the project.

| chosen | value | at 110 km/h |
| --- | --- | --- |
| driven wheel over the tread | 0.41 m | 23.7 turns a second (1,420 a minute) |
| teeth, motor and axle | 15 and 52, 3.47 to 1, a chain of 60 links | 82.3 turns a second (4,940 a minute) |
| order 5: the frame under the motor | 5 in a turn | 411 Hz |
| order 10: the pairs of poles | 10 | 823 Hz |
| order 15: the teeth that meet | 15 | 1,234 Hz |
| order 20: the pull of the poles | 20 | 1,645 Hz |
| order 30: teeth and poles again | 30 | 2,468 Hz |
| the inverter | 8,200 Hz, it does not move | silent; heard under push below 65 km/h |
| openings of the brake disc | 24 in a turn of the wheel | 569 Hz, falling with the car |

10, 15, 20 and 30 are 2 : 3 : 4 : 6, so the ear hears one strong note and not four. All of them hang on one shaft and cannot drift apart.

**What makes it a car and not a tone.** Three colours, crossed over by the pedals: pushed (all orders, rough), lifted (thin and hollow: order 10 alone in front, 7 dB softer), braked (the teeth lean on their other side: order 5 and 15, closed, and the disc's note sinks
with the car, fluttering once a turn of the wheel). A second set of teeth 0.3 % slower beats against the first. The frame answers through 28 fixed places between 150 and 2,600 Hz, other ones for each ear: a note that climbs through them
is never level. At a held speed the two sets still beat, now faster, now slower, and level and note lean a little to and fro. When the foot
changes its mind the teeth change sides with a soft touch and no more: a clear knock there would sound like a car of another kind. Under full push a rumble of the frame, no note. Below it all road, tread and the joints of the
tarmac (front wheels, then the rear), wind with the square of the speed.

Two rules came out of the measuring. **No row of low notes** (orders 1, 2, 3, 4 of the shaft): together they beat once a turn, up to 36 %, and that is what a piston machine does; now it is 6 % at most while the car is pushed, lifted or braked, and 10 % where road noise makes it uncertain. **The range from 2.5 to 5 kHz**, which the ear bears worst, is held down by 13 dB in the whine:
2.7 % of the power at full push, the loudest note is 1,240 Hz.

**One fault was repaired after that:** at a standstill the hum rose from 118 to 131 Hz and by 9 dB with every tap of the pedal, which is what an idling machine does. Now it stays at 118 Hz and grows by less than 4 dB. On the lap and in the race he heard, no third of an octave moves by more than 0.4 dB.

**Measured** (`motor-render.cjs` plays runs of the games' own cores through `audio.js` offline, `motor-look.py` measures and draws them): a lap of HOT LAP -23 LUFS, a minute of FULL THROTTLE -24; steady at 110 km/h -20, lifted -26.5,
standing -38 (a hum). Highest peak of the voice alone 0.30, on gravel 0.37, with a car right beside 0.40 (so these two pass the 0.35 a voice should keep to); of the words 0.18 to 0.48 (cone and knock 0.57 where there is only one channel). Everything at once (full push, brakes, slide, kerb, gravel, two cars) 0.7. At a steady 110 km/h the level still moves by 1 dB and the colour by 15 %. The
note is 45 ms behind the speed. Cost: 3.9 % of one core of a desktop computer, 1.4 times FULL THROTTLE's own sound before it (2.8 %); nothing at rest, 0.02 to 0.06 ms for one `set()`; not measured on a phone.

**The music.** The car needs 300 to 1,700 Hz: the whine from 40 km/h on, the squeal at 650 to 1,000, the tread. Music has the ground below 100 Hz (kick and bass) and everything above 2.5 kHz (hats, cymbals, the edge of a lead) to itself; between 300 and 1,700 Hz it should
have no lead held over bars and lie about 3 dB lower (a wide dip around 700 Hz). With the pieces as they are now and their levels in `names.js` (1.2 and 0.8), the strongest of the orders 10, 15 and 20 stands at least 4 dB (FULL THROTTLE) and 8 dB (CONE RUSH) above the music in its own third of an octave at every speed from 24 km/h on, so nothing has to change for the drive to be heard.

**Tests.** `node --test tools/play-tests/race-motor.test.mjs` (numbers, rivals, nothing left running, no word of another kind of car) and `node tools/play-tests/motor-browser.cjs` (31 measurements in Chrome: level, brightness, no step in the pitch, three colours for three pedals, no hum that rises with a tap, no beat of the shaft, silence at rest and when nobody calls, a car that goes by, each word).
To look at a change: `node motor-runs.mjs runs`, `node motor-render.cjs out runs/*.json`, `python motor-look.py out/moments.wav moments.png runs/moments.json`.

**Compared with what is known.** Written accounts of electric single-seaters agree on this: the whine comes mostly from straight-cut teeth and is what one hears first, it rises with the speed without a pause, tyres and wind come out because nothing covers them, and one account gives about 80 dB. (Jalopnik 2017 on Formula E's noises, Sports Video Group 2016 and Goodwood on its sound on television, the abstracts of SAE 2015-01-2367 and 2019-01-1492 on tones in electric cars. Read, nothing taken over.) None of the
sources gives a pitch in Hz or a spectrogram, so the pitch here is reckoned from the table above and not copied.

## The look

Version A of the owner's choice: `interface.md`. The grey hall and its cabinets have their own (`look/SYSTEM.md`, look B "arcade"; `signs.js`). Three layouts: a computer, an upright phone or
tablet, a low wide window (a phone on its side, or 200 % on a laptop). Never place anything of your own over the picture in the DOM, except through `ctx.hud`.

## If you began on an older frame

- A play opens at `start`, not at `running`: in a check go on with `page.playing()`. Only a free play with one game runs at once.
- A page that was hidden comes back `paused`, and waits for its visitor. P belongs to the frame, and so do Enter and Space on the start screen, in the
  pause and at the result; while the game runs Space is yours.
- The start screen and 3-2-1 (2.1 s) come before the first move, and count toward the ten seconds of a first success.
- The machine with its sign, display and deck is gone, and with it every `.play-...` class but `.play-hud`, `.play-surface`, `.play-curtain`, `.play-live`, `.play-control`: `interface.md`, part 1.
  In a test ask for the buttons by `AT` (`browser.cjs`): it finds them in version A, in a race's own face and in a skin.
- `state.score` (a whole number at the end), `state.events` and `result().score` feed the figure, the sounds and the best. A core without them
  still runs, silently and without a best.
- Your voices go through the frame's limiter, and above 0.7 through a soft bend: keep a loud voice (a guitar, a motor) under that.
- A play in the list has a `sign`, at most 18 characters (LAST CONE STANDING; the others 16); `names.js` has it in two lines (tested: the same words).

## Tests

`node --test tools/play-tests/shell.test.mjs`. It also checks every `*-core.js` in the folder for the contract. Your own:
`tools/play-tests/<key>.test.mjs` on the core: solved by `bot(1)`, not by doing nothing, same seed same run, no NaN, the score a whole number at the
end, a better bot scores more.

A phone on its side has less than its 390 or 375 pixels: Safari's bars leave some 340 or 325. `low-browser.cjs` looks at start, play, pause and result of thirteen games there (844x340, 812x325, 667x325, 568x320).

In the browser, one headless Chrome at a time (`browser.cjs`, used by `shell-browser.cjs`, and by `models-browser.cjs`, which loads and draws
every package). `layout()` checks the interface only: whether the model stands clear of it, look at the picture. Sizes to look at: 1440x900,
1280x720, 768x1024, 390x844, 360x640, 844x390, 320x568, and 200 % (`{ width: 720, height: 450, scale: 2 }` and `{ font: 32 }`).

    const lab = await bench(), page = await lab.open('play=pool&seed=7', { width: 390, height: 844, touch: true, scale: 2 });
    await page.phase('start'); await page.settled(); await page.layout() // [] or what is outside, covered, too small, cut off by its own box
    await page.playing(); // past the start screen; playing(false) with the lamps
    await page.hooks((play) => { play.manual(true); play.bot(1); play.step(5); return play.result; }); page.errors // []

`window.__exp.play` (the hooks for tests and films; most exist once the frame has been loaded by a first open):

- to read: `key phase view state result error seed context memory`, `playing` (the mode), `modes()`, `display` (what it shows), `spaces`, `controls()`, `control(name)`,
  `frames()` (gaps and work in ms: p50 p95 p99 max, over20, over34), `resetFrames()`
- to lead it: `open(key, { seed, mode, sound, walk })`, `close()`, `start({ countdown })`, `again()` (the same), `pause()`, `resume({ countdown })`, `attract()`, `mode(value)`,
  `setting(value)` (reads; with a value sets), `best(value)` (reads; with a value sets it for this visit, null for none), `bot(skill | fn | null)`, `prepare({ seed, skill })` for the next open.
  `start()` and `resume()` skip 3-2-1 unless `{ countdown: true }`.
- time by hand: `manual(true)`, then `step(seconds, { rate, draw })`. Everything the frame does (3-2-1, the wait before the bot, the score that counts up, every move of the interface) runs on this
  time, so a film shows it: `manual(true)`, then `step(1 / 60)` and a picture, over and over.

## Switching a play on

The hall offers only plays that say `ready: true` in their line of `PLAYS`. Until then the machine says that the game is still being built and offers its
project, and `?play=<key>` stands one at the machine. The bench opens every play, ready or not. When `<key>.js` and its core are finished and tested, add
`ready: true` to that one line; `shell.test.mjs` fails if the file is missing. Nothing else has to be changed in the room.

shell.js is asked for with a label (`?v=play-20270204`): once it is live, a change of the list needs a new label in the page's script, in its
modulepreload line and in names.js. The other files of this folder have no label and are cached for good: a change after the release goes into a new
dated folder.

## What the room gives (the host)

`createPlayGate(host, { plays })` in the page's script (arcade-20270122.js; [arcade.md](arcade.md)); lab.js has the smallest working one.

    host = { renderer, canvas, root, lowTier, pixelRatio(w, h), reducedMotion(),
      sound: { on(), set(v) },                    the studio's own setting
                                                  (and, if the page asks at its entrance, chosen(): somebody has chosen; muted then means muted in the games about sound too, whose Sound button says "Unmute")
      openProject(projectKey), unavailable(play, error), enter(play), leave(play),
      loop(owner, frame),                         'room': the room's loop runs at full rate and calls frame(now) before it draws; frame null: as usual
                                                  'play': the room does not draw; frame(now) is the animation loop      'none': nothing runs
      draw(now),                                  the room draws once (films)
      still(paint),                               optional: paint() and a copy of the picture on a canvas; hall and stage then pass into each other
      room: null | { scene, camera, controls, floorY, lights, exhibit(name) => { root, model, box } | null, changed(what), moving(objects) } }

How the hall does it, as far as a play can notice:

- Every game now runs on a stage of its own, the hall sleeps meanwhile and has given back the pictures its floor mirrors into. On the way back it is drawn once behind the
  copy of the last picture. The visitor then stands in front of the machine, the mouse free.
- `room` is there for a play that would still want to stand in the room: `scene`, `camera`, `floorY` and `changed()`; it gives no lights, no exhibit and no
  controls.
- If the frame cannot be fetched, the hall says so and one walks on. While it is on its way a line says Opening after a third of a second; Escape or Back On leaving the whole display fades with the picture (0.24 s, hud.css); what a play took into the display itself must not take away while it has `[data-leaving]`: the frame removes it with the rest.
  takes it back.

The page keeps its plain viewport (no `viewport-fit=cover`): a phone keeps the hall and the plays off its notch by itself, and the `env()` insets are 0.

`node tools/play-tests/room-browser.cjs <pictures> [group]` runs all of this in the page itself (about four minutes).

## Ours to choose (the owner may want to change)

The names, signs and lines of the plays; two guitars start with sound, the others follow the studio's setting; the brake band is 350 to 450 degrees C;
"free play" means the whole travel between the two engaged sides; walks of about a second; the example's numbers;
the small gamepad as the mark of an exhibit with a play, 1.7 times the plain mark, and beside a tall exhibit instead of above it; the words
"Click to play: ..." and "Click to open the project" in the label; the welding cart's name.

Of the frame: 3-2-1 at 0.7 s each and again after a pause; six seconds until the bot plays, silently; the pause when the page is hidden; one score for each
game, more is better, kept in this browser only; "First score" for the first one, "New best" only for one that beats another; the words Out of order, "Autopilot
playing"; the sentences of the start screens and the accent colour of each game (`names.js`); every sound.
