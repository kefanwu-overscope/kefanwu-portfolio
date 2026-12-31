# The page of Project Arcade

`experience.html` with `arcade-20270122.js` and `.css` since 2026-12-29. It puts together the hall (`play/20270203/hall/`, [hall/web/README.md](hall/web/README.md)),
the walking (`walk/`, [walk.md](walk.md)), the games (`shell.js`, `frame.js`, [README.md](README.md)), the project pages (`studio-navigation.js`), the résumé
(`arcade-resume-20270122.js`, which uses `experience-resume.js`) and the sound switch. The old room and its `experience.js` are gone.

## In which order things come

1. The page itself: white, "Project Arcade", a way back to the portfolio; behind it, soft and pale, a picture of the view one is about to get (`assets/play/20270203/home/door-wide.webp`, `assets/play/20270122/door-upright-2.webp`, 13 and 10 KB: take new ones when the view from the door changes). The bar moves from the first second, by CSS until the script counts the files. Its `modulepreload` lines are exactly what the script imports at once: `node tools/play-tests/arcade-page.test.mjs --list` prints them, the test holds them.
2. three.js, the hall's first picture, the walking. `hall.first` resolves, the white picture gives way, one stands at the door (`cameras.wide` or `cameras.phone` of the layout).
3. `rest()`: the project pages and their data, the door to the games, and, when the browser is idle, `frame.js` and `ahead.js` ([load.md](load.md): a game's files come when somebody stands at its machine, walks there, points at it or goes down the list). A game asked for by the address does not wait for the project pages. The hall fetches its other parts as one comes near.

Weights, zipped as the site's host sends them (`room-browser.cjs` measures them on every run): first picture 2.75 MB on a computer (limit 3.0), 1.55 MB on an upright phone and 1.97 MB on a sideways one (limit 2.0: **little room there**; whatever is added to the start has to wait for `rest()`).

## Who asks for sound

The entrance, once: "Enter with sound" or "Enter muted" on the loading picture (`state` is `entrance` while the hall stands and waits for it). What follows from it, and the hall's music: [hall-music.md](hall-music.md), "In the hall". A test or film opened with `bench().open` comes in muted (`enter: 'on'`, or `null` to stand before the two buttons).

## Who has the frames

One animation loop, in the script. `owner` is `room` (the hall is drawn, `walk.update`, `hall.frame`), `play` (a game on its own stage; the hall sleeps) or `none`. A game takes and gives it with `host.loop` ([README.md](README.md), "What the room gives"). `covered` stops it while a project page lies over the hall, `lost` while the graphics card has dropped the picture. `walk.hold(why)` and `walk.free(why)` stop the walking for: `loading`, `play`, `project`, `resume`, `map`.

From hall to game and back there is no dark and no white: `host.still(paint)` gives the frame a copy of the picture that stands, the frame lays it over the change and lifts it off in a third of a second.

## The address

| Address | What it does |
| --- | --- |
| `experience.html` | the hall, at the door |
| `?play=<game>` (`&mode=`, `&seed=`) | the game, its machine behind it; Back stands at the machine. A game that is not ready: the hall, at its machine |
| `?project=<key>` | that project's page over the hall; Back stands at its machine |
| `?return=project` | the way back from a project's own page (`project-3d.html`): where one stood, kept in `sessionStorage` for one return |
| `#<key>` | an old shared link: goes on to the project's own page |

The hall is always its own entry in the browser's history, without any of these words; a game, a project page or the résumé is one entry above it, so the browser's Back closes it. A project page that is reloaded becomes a page of its own; `studio-project-bridge.js` then leads Back, and its link to the hall, to where one stood. A reload inside a game opens the game again.

## When something fails

- No WebGL, no script, or the hall does not come: `data-state="failed"`, and the page shows `.arcade-plain`, the list of all projects with their games and links that stands in the HTML. The titles in the hall are read from the same list; `arcade-page.test.mjs` holds it to `project-data.js` and `PLAYS`.
- The frame of the games cannot be fetched: one line says so, one walks on. A game that breaks: the frame's own screen (Out of order).
- The graphics card drops the picture: the page starts again where one stood; twice within a minute: the list.
- A device that draws in software, or slower than 80 ms a frame for 3 s: one line offers the portfolio, once.

## For tests and films: `window.__exp`

`state` (`loading entrance hall game project resume failed`), `rested`, `walk` ([walk.md](walk.md)), `play` (the frame's hooks), `hall`, `renderer`, `camera`, `scene`, `pages`, `reader`, `sound`, `ground` (hall-sound.js, or null), `owner`, `plays()`, `counts()` (textures, buffers, programs, nodes), `open(id, what)`, `lose()`.

Film of a walk through all of it, page and all, stepped picture by picture: `node arcade-film.cjs desk|phone <out.mp4>`.

`node tools/play-tests/room-browser.cjs [folder] [group]`: everything above in Chrome at 1440x900, 1024x768, 390x844 and 844x390 (about four minutes; groups: `first`, `play`, `all games` (each opened, started, paused and left, 1440x900 and 390x844), `address`, `ten visits`, `hint race`, `sound`, `slow line`, `no line`, `context`, `still`, `no WebGL`, `gone`).

## A new game

`ready: true` in its line of `PLAYS` is all: the machine's plate then says Play, `?play=` opens it, the bench tests it (`all games`). Until then the plate says "Not open yet: this game is still being built." and offers the project.

## What stays of the old room, and why

| Stays | Who needs it |
| --- | --- |
| `experience-exhibits.js` | the hall's published models and the games (`hall-models.js`, `models.js`, `race-insets.js`): the table of exhibits and their materials |
| `experience-quality.js` | `frame.js`: the steps of a game's sharpness |
| `experience-resume.js`, `-assets.js`, `-content.js` | the résumé reader |
| `studio-navigation.js`, `.css`, `studio-project-bridge.js` | the project pages over the hall |
| `studio-catalog.js`, `studio-inspector-*.js`, `studio-finish*.js`, `studio-motion-runtime.js` and their like | `project-3d.html` and the games |
| `models/room-current/` | the hall and the games |
| `models/baked/`, `lod/`, `optimized/`, the office chair, the two helmets and the tyre (142 MB) | nobody in the site any more. Published for good at fixed addresses, so they stay |
| `models/real/` | `case-study-media.js` and the records of the project pages |
| `vendor/three/0.185.0/examples/jsm/` (postprocessing, HDR, area lights) | no page any more; the library's copy at its version, two of its files are used by tools |
| `tools/bake`, `lod`, `room-exhibits`, `photo-fidelity` | how those published files were made |

## Ours to choose

The words, the plates' places, hint and note, what the plain list says; what the hall sounds like (`hall-sound.js`): the music's distances, times and level, the hum (`HUM` in `audio.js`), one's own steps, now and then a machine near by; what moves in it: a band of light over the screens, one after the other, for 12 s after the last movement (`hall.enliven`; none with reduced motion, and then the hall is not drawn any more), 80 ms, 350 ms until "Opening", one third of a second from hall to game.
