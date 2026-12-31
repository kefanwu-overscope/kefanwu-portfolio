# Walking through the hall

First-person walking for Project Arcade, built and tested by itself. The page that uses it: [arcade.md](arcade.md).
Try it: `tools/studio-play-20270119/walk-lab.html` (the layout's hall in grey boxes, a card where a play would open).

## What there is

| File (`play/20270204/walk/`) | Does |
| --- | --- |
| `walk-hall.js` | The only reader of the layout file. `readHall(layout, { names })` gives outline, walls, solids, places, start. A machine with a seat before its screen is two solids for a click (`parts`: the screen at its full height, the seat 1.2 m), so the seat of one machine does not take the click on the sign of the next; for the plate it stays one. The file changed its form: change this one. |
| `walk-core.js` | Rules without drawing: movement, collision, view, the way to a machine, what is in reach, what a ray meets. Fixed steps of 1/120 s. |
| `walk-input.js` | Keys, mouse, two thumbs, gamepad; gives one wish a frame. All feel numbers are in `FEEL`. |
| `walk-map.js` | Small map, and the large one with the list "Go to". |
| `walk.js` | Puts these together: `createWalk({ hall, camera, surface, root, reduced, offers, onOpen, at, hints })`. The page needs only this and `readHall`. |
| `walk-places.js` | The names and lines of the machines from `PLAYS` and the projects, and what each offers: Play, Open project, Read. A game's machine is found by its game (`placeOfGame`), an exhibit by its project. |
| `walk.css` | All colours in one block at the top (`--walk-*`), taken from the frame's `--arcade-*` where those are set. |

Plan axes: metres, x across, y into the hall, z up; three.js is (x, z, -y). A yaw of 0 looks into the hall, plus is to the left. `core.toThree(pose)` does this in one place.

There is one layout file, the hall's own: `tools/studio-play-20270119/hall/layout.json` (version 6). The page, the lab and the tests all read it; `WALK_LAYOUT=<file>` runs the tests on any other, `walk-lab.html?layout=<path>` shows it. A place with a `board` (a seat, or the step of the guitar machines) is part of its machine: one gets in and out by the board.

### What it does

- Computer: W A S D or arrows, Shift is faster. Drag to look; a click on nothing catches the mouse; the page then says so, a ring stands in the middle and beside it the name of the machine it aims at. Over a machine the free mouse turns into a hand. Left and right arrows turn, and step sideways only with the mouse caught, so arrows alone are enough. E, Enter, or a click on a machine plays. M opens the list. Escape is never used here: with the mouse caught it is the browser's.
- Phone: the left thumb puts a stick where it lands (lower left), pushed past its rim it runs; the right thumb looks; a tap goes to a machine. All at once.
- A click, a tap, the map, the list and `?play=` all call the same `visit(place)`: go there round everything in the way, at most 3.5 s, 5 m/s and 120 degrees a second. A way that would need more (from the door to the back of the hall; before, up to 10 m/s and 160 degrees a second, which made one feel sick) is `hurried`: a fifth of a second of it is seen, then the picture closes and opens at the machine. A second click on the machine, or E on the way, is there at once (`jump`). A game ends at the play spot, then `onOpen(place)`. An exhibit without a game is only visited; its page opens with the button "Open project" or a second click.
- One looks at an exhibit, and at a machine whose game one has just left, from where all of it with its sign is in the picture (`showOf`: straight before it if there is room, else from the side), not with the nose at the glass. The plate comes from 1.8 m and stays until one walks off.
- A screen that stands apart (FULL THROTTLE's) carries `of` in the layout: a click on it means the machine. Any walking key or stick takes over at once, a look after about 3 degrees. Reduced motion: a cut.
- The racers' spots lie inside the machine. The last part of the way is then getting in, eye at 1.14 m, and `back()` gets out again to the free floor beside it.
- Before a game opens the mouse is free (`await input.release()`).
- Leaving a play: `walk.back()`. The visitor stands at that machine, also when they had tapped it from the far end of the hall.

### What stands over the picture

In look A: dark plates (`--walk-plate`), slanted, white words, one accent. In front of a machine a plate with its name, a line and its buttons; the first button is E's, and the letter stands on it only where there are keys. Under the name stands the project it belongs to. The hint at the start speaks of keys and mouse, of the keys alone after Tab, or of two thumbs, by what the hands do, and goes after 0.8 m walked. A frame round the picture shows only for a visitor who came to it with Tab. The large map lists everything under "Go to".

### For tests: `window.__exp.walk = walk.hooks`

`pose()`, `state`, `go(id, { cut })`, `visit(id)`, `back()`, `put({ x, y, yaw, pitch })`, `places()`, `pick(x, y)`, `path(id)`, `hall`, `room()`; `manual(true)` stops time, then `input({ forward, side, fast, turn, up })` and `step(seconds)` move it by hand. `go` and `visit` return a promise: true there, false if somebody took over (with `manual(true)` it only ends when stepped).

Tests: `node --test tools/play-tests/walk-core.test.mjs tools/play-tests/walk-hands.test.mjs`; numbers: `node tools/studio-play-20270119/walk-measure.mjs`; Chrome: `node tools/play-tests/walk-browser.cjs [folder]`.
