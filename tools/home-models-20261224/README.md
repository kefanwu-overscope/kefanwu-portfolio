# The homepage's models, made in one go

One command per project makes everything the site shows of a model outside its guided tour, all from the same model package:

| step | what comes out | where |
| --- | --- | --- |
| `cover` | the colour cover, 480, 960, 1200 and 1800 px wide | `assets/editorial/home-models-<day>/<key>-wide-<width>.webp` |
| `frames` | the card's movement: 150 pictures of 640 x 427 at 60 a second, in chunks, with their provenance | `assets/exploded/home-models-<day>/sd/` |
| `lines` | the card's line sheet, and its row for `card-drawing-20261027.js` | `assets/editorial/lines-<day>/<key>.webp`, `<key>-600.webp` |
| `arrival` | the detail page's drawing-in, one layer for each step | `assets/detail-drawing-home-<day>/<key>.<tag>/` |
| `exhibit` | the studio room's light copy | `models/room-current/<key>.<hash>.glb.gz` |

Where the project's tour already has a cover or a drawing (`published` in its settings), the step draws it again, compares it, and points to the tour's
own files. The homepage and the project's page then show one and the same address, and nothing is stored twice.

## Several people at once

- A person works on one project: `projects/<key>/project.json`, `projects/<key>/card.mjs`, and what the command writes, `sets/<key>.json` and the files
  above. Every one of those paths has the key in it. Nothing else in the repository is written.
- Everything else in this folder is shared. A change there is made once, for everybody, and the proof below is run again.
- The pages (the last block of the page before it included, which shows this project as the next one), the manifest, `vercel.json`, the room's lists and the tests are changed by one person at the end, with `join.cjs`, on the branch that has the project's tour
  in it. One project can be joined while the others are half made: what is not named, or not whole, is left as it is on the pages, and the test only holds pages
  and files together for the projects the pages show.

## Use

```
export HOME_MODELS_WORK=<a folder outside the repository>          # renders; a few hundred MB a project
export HOME_MODELS_PYTHON=<a Python with numpy, scipy and Pillow>
export PLAYWRIGHT_MODULE=<playwright>                              # and Chrome with a real graphics card
node tools/home-models-20261224/make.cjs <key> --from <clone>      # all five steps; or name some: cover frames lines arrival exhibit
node tools/home-models-20261224/make.cjs <key> frames --only 0,50,100,149 --from <clone>    # only to look at
node tools/home-models-20261224/make.cjs <key> frames --card other --from <clone>           # another movement, projects/<key>/other.mjs, to compare
node tools/home-models-20261224/make.cjs <key> see --from <clone>  # the exhibit made last, beside the model
node tools/home-models-20261224/join.cjs <key> ...                 # the list of places for these projects; --apply writes them
                                                                   # --label <name>: the cache label the tour's own release uses, when both go out together
```

`--from` is the clone that holds the commit named in `project.json` (none named, as for `pool` and `telecaster`: its HEAD). It is read through git at that commit, never from its folder: unfinished work
in it cannot get into a picture, and its branch is neither merged nor fetched. The pictures are drawn by that commit's own `studio-inspector.js` and
finishes; `sets/<key>.json` lists every file that took part, by its git name.

Pictures to look at are in `<work>/<key>/`: `look-frames.png` (twelve frames), `look-card.webp` (the movement), `look-windows.png` (the card as it is cut
out on a wide window and on a phone, beside the published one), `look-lines.png`, `look-arrival.png`, `look-exhibit.png` (after `see`).

A model that changes once more: put the new commit and manifest into `project.json` and run the command again. This round's own earlier files of that project
are replaced; a published file is never written again. `join.cjs` refuses a project whose steps come from different packages. After it has been applied it can be run
again, for the same project made once more or for another one.

After a release, before the next project is made: set `PUBLISHED` in `lib/paths.cjs` to the released commit and `DAY` to a new day. Both are for everybody, one change. The
released projects' records keep their old addresses and stay valid; `join.cjs` starts from the manifest the homepage names by then and writes a new one.

### project.json

```
package     { branch, commit, manifest, storedMotion: false }       storedMotion: false when the package's stored movement is not to be used
published   { cover: "<folder>/<key>-wide-", arrival: "<folder>/<key>.<tag>/" }     what the tour already has, in that commit
cover       { derivativeFrames: true }                              only where the tour's own cover was made with framed=1 (the scanner; AURA's old package)
arrival     { why, steps: [[selectors], ...], plain: [selectors] }  the story's order; parts no step names come last
lines       { quiet, plain, hide, glass, alpha_levels, ... }        tools/card-lines/lines.py, DEFAULTS; patterns on part names
bodies      [[selectors], ...]                                      parts that are one body and only kept apart so that they can part: no line where they meet
exhibit     { keep: "why" }                                          the studio stays as it is: no exhibit step, and join.cjs and the test do not ask for one
exhibit     { ratio, parts: [[[selectors], ratio], ...], together: [[[selectors], ratio, error, "reshade" or "rod"?], ...], leaveOut, oneFinish: [[[selectors], "<material>"], ...], maxError,
              materials: { "<name>": {...} }, budget: { bytes, triangles } }     exhibit.cjs says what each does
windows     { wide: { zoom, cy }, phone: { zoom, cx, cy } }         the card's crop in home-20261120.css, where it has to change
alt         the cover's alt text on the homepage, where the old one no longer fits
proof       true: the project is only drawn again and compared; nothing of it goes into the repository (steering)
```

Selectors (`page/select.mjs`): `group:hub`, `name:hub_body`, `name^:brake_pin_`, `material^:Dark`, `group:frame & !name^:tube`, `*`.

### card.mjs

```js
import { during, inTurn, degrees } from '../../page/motion.mjs';
export default {
  frames: 150, fps: 60,
  mode: 'assembly',                                  // one of exploded.js's movements; it brings the card's small caption
  what: 'One sentence: what moves, and why.',
  progress: (t) => .5 * during(t, 0, 1),             // a place in the package's stored movement (0 to 1), or, or as well:
  pose(t, { pick }) {                                // a movement of the card's own, always from the package's own pose
    pick('group:caliper').move([.8 * during(t, .05, .6), 0, 0]);
    pick('group:pins').turn([1, 0, 0], degrees(90) * during(t, .6, 1), [0, 0, 0]).show(true).fade(1);
  },
};
```

A part can also wear a colour (`tint('#rrggbb', 0 to 1, light)`, the brake's disc as it warms): laid on its finish, light and shade stay; at 0 it is the finish itself. Not together with a fade.

Lengths and axes are the package's own (z up). `t` runs from 0 to 1 over the pass; nothing may move at 0, because frame 0 is the cover. The camera belongs to
the package and cannot be moved from here. Parts given to `pose` are drawn one by one, so a part keeps its finish, also while it fades.

`cut: [{ parts, normal, at, name }]` makes two parts of one mesh along a plane (package axes): what lies beyond `normal . p = at` is `<part>: <name>`, with the
same finish (jA/Cket's pack, which opens like a door).

## What the command refuses

- a missing file, any error in the browser, or a Chrome without a graphics card;
- a cover that is not the tour's, or a page behind it that is not white;
- frames where frame 0 is not the cover, where the model touches the plate's edge or is cut off (or nearly) in the card's wide or phone window, where one frame changes
  far more than its neighbours (a flash or a jump), that end while still moving, or that show the model smaller in its card than the published one;
- lines or an arrival that were not drawn over that cover;
- an exhibit over the published one's bytes or triangles, unless `exhibit.budget` says otherwise. The room's total is what `join.cjs` prints: it has to stay within the
  published total;
- a finish the room cannot draw stays out of the exhibit: its colour, metalness and roughness remain, a see-through `film` becomes a plain thin sheet of its tint, and
  `exhibit.materials` overrules either.

It cannot see whether parts go through each other, whether something is named or invented, or whether the movement is good. Look at `look-card.webp`, and use the project's
own clearance tool.

## What the new packages bring

- Finishes files: loaded by the package's own commit, as on its page. `fade` carries a finish over to the copy it draws.
- Parts that share one mesh: the packages do not have them (only a tour's own renderer uses `InstancedMesh`), and the stage stops if one appears.
- See-through parts: covers and frames draw them as the page does. In the line sheet `glass` puts them on a layer of their own; without it they are drawn as solid.
- Parts hidden at rest stay out of every step until `show(true)`.
- No usable stored movement: `storedMotion: false` and a `pose`.

## Proof

2026-12-24, one Windows machine, Chrome 159 headless, an NVIDIA GeForce RTX 5080, Pillow 12.3.0 with libwebp 1.6.0. Run again after any change to the shared files:
`make.cjs steering cover lines arrival exhibit`, `make.cjs steering frames --only 0,60`. Published files are only compared, never written.

| what was made again | against | result |
| --- | --- | --- |
| steering: cover in four widths; card frames 0 and 60; line sheet in two sizes; arrival, 12 files; room exhibit | the live site, `e9f07ada` | every file byte for byte |
| the same steering package drawn by the tours' newer inspectors (`--at`): cover and frames by the seat's, lines and arrival by the brake's | the live site | every file byte for byte |
| brakeSim: cover in four widths; arrival, 8 files | its tour, `44a4df99` | every file byte for byte; frame 0 of its card is the cover, byte for byte |
| seat: cover in four widths; arrival, 2 files | its tour, `6e31ee14` | every file byte for byte |
| aura: cover in four widths, four times; arrival, 10 files | its tour, `8489243f` | 15 of 16 covers byte for byte, the other at most 2 of 255 levels off (0.00001 on average); arrival byte for byte |
| scanner, look only, see-through parts: cover in four widths, with `cover.derivativeFrames`; card frame 0 | its tour, `8d324d72` | not the same bytes: a few edge pixels up to 20 levels off as drawn, no block of 16 x 16 pixels by more than 1.8 |

2026-12-29, the same machine: the Telecaster of `3d68f8b5` (cover, card frames 0 and 60, line sheet, arrival, exhibit) came out byte for byte as published, before its new pickguard was drawn.

So an opaque model comes out the same byte for byte, a see-through one nearly. `make.cjs` compares blocks of 16 x 16 pixels, lets 2.5 levels pass and says so (a spot of 12 pixels
painted over is 3.4); where frame 0 differs from the cover by that noise only, the cover's own file is taken as frame 0. Anything more stops it.

The whole path was run in throwaway clones, with stand-in movements that were never shown:

| what | result |
| --- | --- |
| brakeSim on its tour, `join.cjs --apply`; then a second round, a day later, on top of the first as if that were released | all room tests but the one `join.cjs` lists by hand; the content check; no released file changed or removed |
| aura on its release tree, `join.cjs aura --apply --label aura-20261224`; run a second time it changes nothing | the same, and the browser tests `card-preview` and `next-project` 34 of 34; the card played at 1440 and stood still at 390 without an error |
| vineRobot, javelin, carbonSeat, scanner: cover, lines, arrival, exhibit, look only | drawn without an error; covers of the last three as their tours have them (vineRobot's has none to compare) |

## Files

`make.cjs` the command; `join.cjs` the places; `lib/` reading a commit, serving it, Chrome; `page/` what runs in the browser: `stage.js` opens the model as
`tools/white-studio/export.js` does, `parts.js` moves its parts, `depth.js` and `arrival.js` are the passes of `tools/card-lines/render.js` and of the arrival's line pass
of 2026-10-27; `images.py` everything after the browser; `exhibit.cjs` prepares a package for `tools/room-exhibits/export.mjs`. `tools/room-tests/home-models.test.mjs` checks the
files against the records and, after the join, the pages against the files.
