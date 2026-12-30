# The hall of Project Arcade: sources

**`layout.json` here is the layout that counts** (version 6). A copy may lie in `<work>/tmp/hall/`; if the two differ, this one is right. Do not edit it by hand: change `hall_layout.py` and write it again. What the hall is, how to build it for the web, cameras and colours: `halls.md`.

Nothing in this folder ships. Pictures and .blend files are not in git.

| step | file | does |
|---|---|---|
| 1 | `hall_layout.py <layout.json> <plan.png>` | places, sizes, standing points, cameras; checks widths and walks |
| 2 | `assets.py`, `jacket_asset.py`, `car_asset.py`, `bike_asset.py` | the site's models, jA/Cket, the race car, our motorbike as Blender objects `ex_*` |
| 3 | `worlds.py`, then `art2.py <art> hud` | the five bright racing screens |
| 4 | `art2.py <art> <keys>` | prints on the machines |
| 5 | `screens_gc.py`, `scan_gc.py` | the screens of HOLD THE LINE, GROWTH SPURT, POINT CLOUD NINE |
| 6 | `render_gc.py -- <views> <prefix> [height] [samples] [CPU or GPU] [keys or -] [save.blend]` | pictures; saves the scene, sorted into zones |
| 7 | `finish_gc.py <png folder> <jpg folder>` | the JPEGs and the plan with its names |
| checks | `sight.py`, `hues.py`, `lightmap.py` | reach and sight; violet; a trial of baked light |

The hall itself: `kit.py` (parts, materials, letters), `hall_v2.py` and `hall_gc.py` (room and machines), `hall_six.py` (what is new in version 6: cockpits, FULL THROTTLE, KEEP YOUR COOL, STRAIGHT UP). `hall_b.py` gives some machines their bodies. `layout.py`, `layout2.py`, `plan.py`, `render.py`, `render2.py`, `finish.py`, `scan.py` and `sheet.py` belong to the dropped first halls.

Names changed on 2026-12-28: STACK OF DIMES is TIG MASTER (`id` now `tig-master`), FULL SEND is FULL THROTTLE (`id` now `full-throttle`; its picture keeps the name `v2-B-send.jpg`).

Schematic, and said only here and in `halls.md`: all machines, the cockpit frame, the motorbike, tracks, rivals, times and speeds on the screens.
