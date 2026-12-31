# Loading

How a game comes from the press on Play to its start screen, what it waits for, and how to measure it.

## What was slow (measured on the live site, 2026-12-30)

1. **A row of requests.** A game's module names more modules, those the pictures, a list the model: five to ten ways to the server and back, one after another.
2. **Shaders built twice.** While a game was made the renderer still stood as the hall had left it, without shadows. Every shader was built for that, then once more in the first picture, and the page stood
   still for it: 2 s in CONE RUSH. STRING THEORY's frame built the shaders of the guitar one plays later, not of the bench one sees.
3. **Work that waited for pictures it does not need.** The races laid out their land after the last picture had come. KEEP YOUR COOL's road has a shader the driver needs 2 to 3 s for, begun last of all.

## What happens now

| when | what | where |
| --- | --- | --- |
| the hall stands, the browser is idle | `frame.js`, `ahead.js`, `load-list.js`; the shaders that soften a picture of the surroundings, for its two usual sizes (256; 512 for the guitars on a computer) | `gate.prepare()` |
| somebody stands at a machine (0.45 s), walks there, points at it (0.18 s) or is at its row in the list (0.26 s) | that game's modules, then its files | `walk.js` `onAim`, `gate.aim(key, why)`, `ahead.js` |
| the same, standing or walking there, code is here | the game's own `early()`: the races' land, the road's shader | `frame.js` `early` |
| the press on Play | everything that is not here yet, at once, in three rows: what the start screen stands with, the rest of the code and the letters, the files | `ahead.open(key)` |
| the start screen stands | music, other modes, what is far | the games |

- Not before the press with "save data" or on a 2G line. One machine at a time: on a phone always, on a computer the last one may stay. Who walks away stops what was still under way, and what `early()` had made is let go.
- What has come is handed to the game's own `fetch()` (ahead.js puts itself in front of it, for these addresses only), so nothing is fetched twice, also where a browser would not share a request that
  is still running. A file that fails goes the plain way, and the game says so as before. When the game stands, all of it is let go.
- The line on the start screen: half is the bytes that have come, half the making of the game (`ctx.progress(share)`, or the steps of the frame). It never goes back. FULL THROTTLE, STRAIGHT UP and KEEP YOUR COOL have loading pictures and counts of their own.
- `compileUntil()` (stage.js) builds shaders for a stage with shadows, whatever state the renderer is in. A game that builds shaders by itself must do so with its own film set, or three.js builds them again.

## The made list

`play/20270204/load-list.js` is written by `node tools/studio-play-20270119/load-lists.mjs [games]`: it opens each game in headless Chrome as a computer and as a phone and writes down what is asked for
before the start screen, together with every module the game imports. Run it after any change to a game's imports or files. (`--order` writes it anew without a browser: `face`, the modules that go first, comes from names.js.) `node tools/studio-play-20270119/load-lists.mjs --check` and
`node --test tools/play-tests/load.test.mjs` say without a browser which games are stale: an import that is not in the list, a file that is gone or has another size, other file names in the code.

## At the join

Other groups change CONE RUSH, FULL THROTTLE, TIG MASTER, POINT CLOUD NINE and the hall. After their work is merged: `node tools/studio-play-20270119/load-lists.mjs` (all games, about four minutes), then
`node --test tools/play-tests/load.test.mjs`, then `load-measure.cjs <folder> 25` for the games that changed. A rebuilt game that lost its `early()` or builds its land after its pictures again shows there as slow.

## Measuring

    node tools/play-tests/load-measure.cjs <live | folder of a checkout> <25 | 10 | phone | off> [games | hall | all] [out.json] [--stood 5] [--best 2]

A browser of its own for every game, nothing kept from before; the line is a small proxy that lets so many bits through and holds them for the way (25 Mbit/s 40 ms, 10 Mbit/s 60 ms, phone: 1.6 Mbit/s
150 ms, processor four times slower). It prints the time to the start screen, to the frame's own face, the last byte, bytes and requests, the longest row of requests, what the page stood still for.
`--stood 5`: somebody walked up and stood there for five seconds. A computer busy with other things only ever makes it slower. At the end it names what is over the limits and ends with 1.
(Not the browser's own limit, `Network.emulateNetworkConditions`: with sixty requests at once it now and then lets none of them go on, on any site.)

## Numbers (2026-12-31, one computer, best of one; ms from the press to a start screen that answers)

| game | 25 Mbit/s before | after | stood there | 10 Mbit/s before | after | phone line before | after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| steering | 5918 | 2397 | 1467 | 7451 | 3780 | 16900 | 12527 |
| jacket | 4467 | 2701 | 1122 | 5383 | 3012 | 12368 | 9490 |
| drive | 4140 | 1930 | 1021 | 5186 | 3236 | 14347 | 11324 |
| brakeSim | 4116 | 2185 | 1341 | 5460 | 3313 | 13682 | 10737 |
| javelin | 3613 | 2236 | 1434 | 4646 | 3397 | 9584 | 7969 |
| education | 3012 | 942 | 1014 | 3507 | 1890 | 8853 | 6281 |
| vineRobot | 2209 | 984 | 704 | 2519 | 1430 | 6644 | 5212 |
| carbonSeat | 2095 | 1527 | 1160 | 2627 | 2081 | 8393 | 6713 |
| pool | 1697 | 1128 | 641 | 2119 | 1741 | 8058 | 7179 |
| telecaster | 1584 | 868 | 572 | 1797 | 1478 | 4977 | 4841 |
| weld | 1432 | 1225 | 905 | 1719 | 1655 | 4856 | 4599 |
| materialTest | 1352 | 916 | 671 | 1599 | 1264 | 4622 | 3715 |
| lineFollower | 1275 | 1055 | 674 | 1695 | 1659 | 6377 | 6473 |
| scanner | 1192 | 1150 | 592 | 1832 | 1814 | 7746 | 7955 |
| aura | | 1556 | 959 | | 2500 | | 6985 |
| seat | | 882 | 510 | | 1382 | | 5108 |
| ftc | | 892 | 542 | | 1317 | | 4606 |
| the hall | 1994 | 1988 | | 3349 | 3260 | 9060 | 8678 |

`aura`, `seat` and `ftc` came on 2026-12-31. All seventeen again that day at 25 Mbit/s: 0.8 to 2.7 s, the hall 2.0 s.

(The last change, softening shaders for 512 too, came after the other columns of telecaster and education: about 0.3 s less there. Stood there, best of three: steering 1422, javelin 1392, brakeSim 1303.)

Asked for by its address (`?play=`), 25 Mbit/s: CONE RUSH 8.8 to 4.9 s, FRET NOT 4.0 to 3.2 s. On the phone line the bytes are what is left: 1.9 MB of CONE RUSH need ten seconds there.
The pictures of eight games, start screen and seven seconds into the game, with one seed and time by hand: the same before and after, point for point (KEEP YOUR COOL: 0.003 % of the points differ, in the dust). The four with an `early()` also after somebody had stood at the machine for five seconds, on a computer and at phone size: the same.

What it costs: with the processor four times slower the hall stands still once for about 0.3 s while a race's land is begun (FULL THROTTLE, HOT LAP; without it 0.09 s at most). On a computer 0.07 s.
