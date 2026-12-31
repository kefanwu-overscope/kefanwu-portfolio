# POOL SNIPER: its own interface (version B)

`play/20270204/pool-hud.js` and `pool-hud.css` draw everything that stands over the table: start, attract, play, pause, result, loading, failed; on a computer (`desk`), a phone upright (`tall`) and a phone on its side (`wide`). They are a **skin** of the frame: `names.js` names the file (`pool: { ..., skin: 'pool-hud.js' }`), `hud.js` calls `createSkin()`, `frame.js` tells it the state. No other game loads them. The game itself is `play/20270204/pool.js` (there is no `pool-play.js`; the plan used that name).

**Done** on branch `play-pool`, all ten steps (29 December): the game plays with it, the old deck's controls are gone, the browser test and the film's player use the new places. What changed on the way stands under each part.

## What the game tells, what it asks

`ctx.skin.parts`:

| | |
|---|---|
| `tell(state, now)` | the state of `pool-core.js` as plain data for the picture: who plays, what to hit, balls left, the result. `now`: `{ tip, power, aim, placing, live, fixed }`. The word beside the dial comes from the place of the dot alone (`spinOf`: "No spin", "Back spin", "Top, right"; red only "Too far out"); nothing on the screen says what a shot will do (the owner, 2026-12-29). Pure, no DOM. |
| `show(view)` | paints it; writes only what changed. Once a picture, before the camera asks for the free part. |
| `view` | the last one. `view.low`: which controls stand below: `'aim'`, `'place'`, `'watch'` (the computer's dials, nobody can move them), `'none'` (balls roll). |
| `roll(pixels)` | the fine-aim scale moves with a drag on the cloth. |
| `corner()` | how far the name and the balls reach from the upper left, pixels; null on an upright phone. The camera begins its picture below it where a ball, a pocket or a line that counts would lie under it (`clear()` in `pool.js`). |
| `sides()` | what is free between the fine aim and the Shoot button, pixels; the camera goes a little to the side so that the launcher stands there; where that is too narrow, it stands over the controls (`top`). |
| `hands` | the game puts its functions here: `tip([x, y])`, `power(0..1)`, `turn(pixels)`, `shoot()` (also Place). |

Words over the picture stay `flash` in the game's events. The free part of the picture stays `hud.free()`. Everything else (screens, keys of the screens, sound, best scores) goes between the frame and the skin; the game does nothing for it.

The rules (`pool-rules.js`) do not call pockets: the 8 may fall into any pocket. So there is no screen for choosing one.

## pool.js takes it over, step by step

1. **Out:** the import of `pool-controls.js` (then the file itself), `hud.style(CSS)`, `hud.root.dataset.play` (also in `dispose`), `tipFace`, `hud.slider`, `fineWheel`, `hud.button`, all of `light()` with `lamps` / `lampKind`, and the line of `face.show / fine.show / shoot.disable / shoot.label` at the end of `draw`. Two traps: `light();` hangs on a line of its own, `if (e.type === 'note' || ...) light();`: take the whole line out. And `take()` ends with `power.set(state.power, true)`: out too.
2. **In, at the same place:**
   ```js
   const skin = ctx.skin.parts;
   const shoot = () => { if (ctx.phase !== 'running') return; if (placing && live()) { audio.cue('tick'); placed(); return; } asked = 0.45; };
   Object.assign(skin.hands, { tip(tip) { if (live()) dial.tip = tip; }, power(v) { if (live()) dial.power = v; }, turn, shoot });
   own({ dispose: input.bind('Space', { down: shoot }) });
   ```
   In `turn(pixels)`: `skin.roll(pixels)` for `fine.roll(pixels)`.
3. **Power by the keys** (the slider did it), in `update(dt)`:
   ```js
   const more = input.axis('ArrowDown', 'ArrowUp'); if (more && !placing) dial.power = clamp(dial.power + more * dt / 1.8, 0, 1);
   ```
4. **The picture**, in `draw`, right after `if (!ready) placing = false; look();`:
   ```js
   skin.show(skin.tell(now, { tip: ready ? dial.tip : now.tip, power: ready ? dial.power : now.power, aim: dial.aim, placing, live: mine, fixed: fixed() }));
   ```
5. **Colours of the lines on the cloth:** `css()` reads `--arcade-*` from the old deck. `const css = (name, fallback) => fallback;` keeps them as they are.
6. **Free part:** `free()` no longer looks for `.play-modes`:
   ```js
   free = () => { const r = hud.free(), aim = ctx.phase === 'running' && skin.view?.low === 'aim', x = Math.min(26, r.width * 0.05), y = Math.min(16, r.height * 0.05), top = aim ? Math.min(66, r.height * (r.height > r.width * 0.7 ? 0.24 : 0.1)) : y; return { x: r.x + x, y: r.y + top, width: r.width - 2 * x, height: r.height - top - y }; };
   ```
7. **Words said twice:** the headline says whose turn it is. The event `turn` flashes only the warning and "Place the cue ball" / "Player 2: place ball"; "Your turn", "Computer plays" and "Player 2" go (keep `sound: 'lay'`).
8. **The sentence** of the start screen: `line: 'Aim, pick where the tip meets the ball, shoot.'` for 8-Ball and 9-Ball.
9. **Camera**, next part.
10. **Tests and films:** `tools/play-tests/pool-browser.cjs` and `WHERE` in `pool-film-player.js` look for the old deck. New places: `.pool-hud .ring` (power), `.face` (tip), `.wheel` (fine aim), `.go` (Shoot, Place, Start, Play again), `[data-do="pause"]`, `[data-value="nine"]`. While one aims `page.layout()` says three lines that are the drawing: the power ring lies round the ball and runs over the lower right edge (`TARGET OUTSIDE Power`, `Power lies under dot`, `Power | Where the tip meets`). Leave out `Power` there; `look/pool-interface-check.cjs` measures it properly.

If the skin's file does not come, the frame takes version A and `ctx.skin` is null; `create()` then throws and the frame shows its failed screen with Try again.

## Camera of version B

While one aims it is `aimView()` as it is: lens 44 degrees, lean 27 (upright phone 34) degrees. It stands lower and closer because the free part is larger: nothing covers the middle any more. `skin.free('running')`, in units (1 = a pixel of 1440 x 900, of 390 x 844, of 844 x 390):

| | left, top, right, bottom while aiming | balls roll | place the ball | the computer aims |
|---|---|---|---|---|
| desk | 0, 0, min(210, 0.15 W/u), 0 | 0, 110, 0, 10 | 0, 110, 0, 120 | 0, 110, min(300, 0.24 W/u), 60 |
| tall | 0, 176, 0, 276 | 0, 176, 0, 24 | 0, 176, 0, 130 | 0, 176, 0, 276 |
| wide | min(338, 0.4 W/u), 0, min(180, 0.22 W/u), 0 | 20, 64, 20, 10 | min(390, 0.46 W/u), 56, 20, 10 | 170, 104, 200, 0 |

The game asks `ctx.skin.free(ctx.phase)`, not `hud.free()`: the frame keeps that answer until the screen changes, and here the free part changes with every shot (until this was found, the aiming one was used for all four).

Before the break no row of balls is shown: all of them lie on the table. So nothing covers the rack on a phone on its side.

Before `sides()` moved the camera (so the numbers no longer fit exactly), 1440 x 900: seed 9, bot 0.9, 847 steps of 0.05 s: camera at (-0.485, 0.578, 0.356), quaternion (-0.202, -0.470, -0.111, 0.852). The trial gave (-0.486, 0.577, 0.355) and the same quaternion. Upright phone, 390 x 844: seed 4, 814 steps: (0.299, 0.973, -1.215); the trial gave (0.298, 0.970, -1.213).

Start and result are two fixed pictures instead of `heroView()` and `endView()` (metres, three's axes):

| | camera | looks at | lens |
|---|---|---|---|
| start | 0, 0.19, -0.54 | -0.72, 0.065, -0.375 | 29 |
| start, upright phone | 0, 0.19, -0.54 | -0.753, 0.095, -0.519 | 50 |
| result | 1.92, 0.36, 0.10 | 0.6, -0.07, 0.30 | 31 |
| result, upright phone | 2.05, 0.75, 0.10 | 0.3, -0.12, 0.05 | 44 |

The two for the upright phone are new (version B had no pictures of them); upright means width / height < 0.8. The lens travels with the view, so in `pool-view.js` a view has a ninth number:

- `FOV = 8`; `stand()` returns `..., u, v, fov`; `speed = new Float64Array(9)`; the spring's loop runs to 9;
- `put()` begins with `if (Math.abs(camera.fov - now[FOV]) > 1e-4) { camera.fov = now[FOV]; camera.updateProjectionMatrix(); }`;
- a view from a place:
  ```js
  export function pose({ from, to, fov }) { const dx = from[0] - to[0], dy = from[1] - to[1], dz = from[2] - to[2], far = Math.hypot(dx, dy, dz); return [...to, Math.log(far), Math.atan2(dz, -dx), Math.asin(dy / far), 0, 0, fov]; }
  ```
- in `pool.js`, `lens()` takes the constant 44, never `camera.fov` (that one is on its way now), and in `frameUp`: `if (ctx.phase === 'start') next = pose(...start); else if (state.over) next = pose(...result);`.

## The sight and Skip

Both belong to the machine, so all four games have them. **The sight** is a round picture on the middle line, over the table: the ball the line meets, in its own colour, and before it the cue ball's disc as it will stand at the touch, to scale; no figure, no word. It is 192 units wide on a desk, 120 upright, 104 wide (never under 96 pixels) and is gone when the line meets no ball. **Skip** comes lower right when balls still roll 2.5 s after the shot or the other one plays; it cuts to the end. Score, dials and words keep off the middle: what is said while one aims stands beside the sight, upright low over the launcher.

## Snooker in the same interface

`snooker-hud.js` and `snooker-hud.css` are fetched with the game and put into the same skin (`ctx.skin.parts.games.snooker`): dials, Shoot, corner buttons and flash words are version B's own, only what differs is new.

- **The score line**, upper left: You and the opponent, each over his points, a green bar under the one at the table, then "Hit" with the ball on, "Left" (points still on the table) and "Break" while one runs. The first name on a narrow desk or phone keeps its line, the fields go below it. It is our own drawing and copies no broadcaster's.
- One line under it says what matters now: "Frame ball", "For the century", "Black for the frame", or what the referee called.
- Asked for only when it is needed: which colour (a row of six, keys 2 to 7), after the other's foul "Let him play again" (B) and "Put the balls back" (R), "Concede" in the pause once more is needed than lies there.
- The opponent's name comes from `RIVAL_NAME` in `snooker-rules.js`; it stands on the score line and on the result, nowhere else.

## The page and the checks

The pictures behind come from `/plates/`, which only the check script serves; on any other server the page draws a plain cloth, and everything works the same.

`look/pool-interface.html` (served, not opened as a file) plays the real rules over a still picture; `?state=aim` and the list upper right show each of the 34 states; `&still=1 &bare=1 &safe=47,34,0,0`. `look/interface-pool.js` holds the states, also for the frame's bench (`interface.html?game=pool&state=...`).

```sh
PLATES=<work>/pictures/frame/pool-plates node tools/studio-play-20270119/look/pool-interface-check.cjs <folder for pictures, or -> plan | all | hands | aim:1440x900:1[:&font=24]
```

`plan`: every state at 1440x900, 390x844, 844x390. `all`: at eleven more sizes. `hands`: buttons, dials, keys, names, reduced motion, turning the phone, a round by the rules. Checked for each picture: letters not under 14 px (13 on phones), targets 48 px, nothing outside or over something else, contrast against the pixels really behind it. Needs `PLAYWRIGHT_MODULE`.

In the sheet every size is a multiple of `--u`, written out as `calc(12 * var(--u))`; `pool-hud.js` sets `--u` from the size of the picture and the reader's own type size.
