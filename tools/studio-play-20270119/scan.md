# POINT CLOUD NINE: rules, picture, choices

The play of the LiDAR scanner (key `scanner`). In `play/20270119/`: `scan-core.js` (rules), `scan-hall.js` and `scan-rig-file.js` (made by scripts), `scanner.js`
(scene, hands, deck), `scan-cloud.js` (hall and points), `scan-rig.js` (the scanner), `scan-sound.js`. Files: `assets/play/20270119/scanner/`. Here:
`scan-again.cjs` (the points anew, one command) with `scan-bake.py`, `scan_things.py` and `scan-pack.py`, `scan-rig.mjs`, `scan-film.cjs` with `scan-film-plan.cjs`, `scan-speed.cjs`. Tests: `tools/play-tests/scan-core.test.mjs`,
`scan-people.mjs`, `scan-browser.cjs`.

## The game

The arcade's lights go out. One sees only what the beam has touched: points that stay, coloured by distance. Nine things stand about in the dark. One is
asked for at a time, with its picture; scan for it, mark it.

- **Hold to scan.** The whole cloud is there from the start and unseen. The beam lays light on it, and a point shows as soon as enough light has met it. One easy
  sweep shows what stands there, half a second shows all of it. It stays.
- **A look round first.** While the hall goes dark a curtain of light passes once through it and leaves a ninth of the points: enough to guess where things stand.
- **One battery.** It is the clock: 50 s by itself, 21 s with the beam on all the time. A find charges it (22 % at first, 12 % at the end), a wrong mark costs 8 %.
- **Points stay.** All nine things are there from the start, so what was seen on the way is found at once when it is asked for. A find within six seconds
  of the one before raises the factor by one, up to five. That is the skill: scan where much is to be seen, and remember.
- **A find sends a ring of light through the hall**, wider in a chain: it shows what stands round it, sometimes the next thing.
- The first finds stand near and large, the last ones far off or high up. Until the first find the battery lasts twice as long, a ring round the place comes after half
  a second and a smaller one after five; later they come after five and nine seconds without a find. The ring stays until the thing is found, at the edge
  of the picture if the place lies outside it (it used to fade after four seconds while the rules still counted on it).
- The 8-ball uses two of its three places: at the third it stands half behind a sign and in so bright a light that it is white (`PLACES` in the rules; a new bake could mend it).
- Marking what has hardly been scanned costs nothing and finds nothing ("Scan it first"), so knowing the places by heart does not win.
- The aircraft that belongs to the arcade is there too. Marking it costs nothing: "That one lives here".
- The first round says what the hand has to do, when it has to do it: "Hold and sweep the ring", then "See the cone? Click it"; with the
  first later ring once "Look in the ring".
- All nine found, or the battery empty: the lights come on, from the scanner outwards, and the real hall appears exactly over the points. Either way the round counts
  (`finished` in the result), so a newcomer who found three of nine has a first score too.

## Hands

| | scan | mark |
|---|---|---|
| mouse | hold and move; the picture turns with the pointer | click |
| finger | hold or drag; the beam stands 62 px above the finger, at the edge the picture turns | tap the thing itself |
| keys | arrows or W A S D aim, Space | Enter |
| the buttons | hold Scan: the beam works where it was led last (a tap on the picture leads it) | Mark, at the same place |

## The interface

Version A of the arcade's interface (`interface.md`), layout `k-scan`: the Find card with the battery under it (`parts.want`), Scan (hold) and Mark, nine lamps with Found, the points in the corner. Beside
them on the glass plate stands what the next find would count ("×3 next"), and that plate empties while the chain can still be kept. What is the game's own in `scanner.js`:

- The nine pictures lie side by side in one file, and the card shows its part of it upright; the frame would lean it with the card.
- Card and figure let through what the beam finds behind them (`is-aside`).
- **The last flight is free of words** (`is-bare`): figure, card and buttons fade and are gone, only the way out and the sound stay, small.
- **The scanner on its stand** is before and after a game a thing to be looked at: it stands on the lower edge of what the interface leaves free, on a pole down to the hall's floor. While one plays it rides
  between the card and Mark, farther off and so smaller where the gap is narrow, and not at all where there is none (1024x768, 667x375). On an upright phone it looks out over the card. It sinks away when one aims there.
- **On a small upright phone the view looks further down** (as far as the lowest place needs), or what stands on the floor would lie under the card. The test asks this for every place at eleven sizes.

## The picture

- **The hall is one lit panorama with its distances**, seen from one eye point. While the hall is lit the camera stands exactly there, so picture and points lie exactly
  on each other. In the dark the eye moves up to 0.26 m with the hand, so that near stands before far; during the flight at the end it leaves that point altogether.
- **The light** is a map of a quarter of a degree a cell: what stays, and a glow that goes in a fifth of a second. The rules count the same light on each thing.
- **A point** is a direction and its turn. The turns follow a sequence of which every beginning is an even net, so a tenth of the light shows an even tenth of the cloud, without
  stripes or clumps.
- **How a place looks** is worked out once a round into a picture and then only read: hue by distance, brightness by how light the surface is and how the light meets it, a dark
  seam round everything that stands before something else and a light edge on it. The floor and the seams show fewer points. Without that a yellow cone on a yellow floor is a yellow spot.
- **A find** fills its outline with about 14,000 points in the thing's own colours.
- **The booth's light** (2026-12-29; `scanner.js` only, nothing of it reaches the cloud, the beam or the finale: checked value by value). Metal and enamel mirror the hall as it is seen from the booth (`scan-mirror.webp`, 23 KB, `light-hall.js`) with two long lamps of
  the booth's own; one lamp from above, little else, the shared film curve. The turntable is grey rubber with fine turned rings, and dark where the scanner's feet stand (`floorTouch`, worked out once from the scanner itself, turns with it); the green enamel is darker
  under the plate and keeps its colour (it was pale). In the dark the scanner throws no shadow, which nobody could see: 65,000 triangles less while one plays. Its finishes are the project page's and untouched.
- **The scanner** is the project page's model in a lighter copy (79,000 of 395,000 triangles; the copper foil nearly untouched, or its box shows through). It rides where one aims,
  and sinks out of the way when one aims at where it stands.
- **The end** with all nine: the last find's ring runs on through the whole hall, the view rises 5.6 m above the scanner (the ceiling is left out, or it would hide everything), sees
  the hall from above with the nine things in it, comes back while the points take on the hall's colours, and a front of light runs from the scanner to the far wall. 6.3 s.
  Behind each thing lies the shadow that a scan from one place really has. With an empty battery there is no flight: 2.7 s, for the next round is near.
- **While nobody plays** the picture looks up to 30 degrees to the right (32 upright, 20 on a square one; `REST`), past the wall of FULL THROTTLE into the hall, never so far that its edge shows, and on a wide start screen a little up, so that the title stands before the ceiling and not on the sign PROJECT ARCADE; the countdown turns it to the middle. With less motion it is a cut.
- Limits: 452,000 points (260,000 on a weak device; fewer on a small picture, 199,000 on a phone's), 120,000 more for the nine finds, each set one draw call.

## What is true and what is invented

The hall, its distances and the nine places are **calculated from the hall's own Blender model**. The project's scanner has never measured this hall, and it
was not built to; the screen claims nothing and shows no metres. The points are met from one eye point in the scanner's booth, about 0.6 m above and behind the
model, not from the model's lens. Light, reach, battery and speed are chosen for play and are no figures of the project. The nine things, larger than
life and standing about, are invented; the guitar, the brake disc and the aircraft are the projects' own models.
Colours by distance run red, yellow, green, cyan, blue (near to far). The project page's scan uses another scale that begins in purple; here purple is left out.

## Making the points again

When the hall changes, one command, from the root of this checkout (Blender 4.5; about seven minutes on a busy computer):

    node tools/studio-play-20270119/scan-again.cjs <hall.blend>

It opens the saved hall (and never saves it), takes the hall's own scanner booth and hanging aircraft out, sets the nine things at their places, renders the lit hall, its depth and the pieces, draws the nine cards,
packs everything and runs the rules' test. `<hall.blend> trial` renders only the three pictures with all nine things at their first, second and third place, in half a minute: look at those first, above all when machines have moved.
Then `git status`: the packer writes the files with their hash in the name, takes the old ones away and writes the list `play/20270119/scan-hall.js`, which the rules, the scene and the tests read. Commit all of it, and run `scan-browser.cjs`.

Environment: `BLENDER` and `PY` (python with numpy and Pillow) if they are not on the path, `RAW` for the raw folder, `HALL_SOURCE` for the hall's scripts (else the checkout `hall` beside this one), `HALL_ASSETS` for its asset blend.
The places are in `scan_things.py`; the eye keeps its place in the scanner's booth when the booth moves.
**Baked on 29 December 2026 from `hall-v8.blend`, sha256 `0a60490071aa...`, saved at 06:44** (by the times that is commit 62601b7d of branch play-hall; the scene itself is not in git). While it ran the scene was saved again (07:01, `5d88b66bf4cc...`, commit 6c12dbe1: the vine in
GROWTH SPURT's duct lies a little higher). That is not in the hall's picture yet; the nine cards, which show only the things, may already come from it. When the hall is final, run the command once more.
What is made: the lit hall from the eye (24 points a degree, webp), its depth (16 a degree, 12 bits on a logarithmic scale, predicted and gzipped), and for
each thing at each place a small piece of both. A round loads the hall, the depth and its nine pieces.

## Who it was tuned with

`node tools/play-tests/scan-people.mjs` (200 rounds each). They know a thing by how much of it shows, never by where it stands. Seconds count from the end of the countdown.

| player | wins | finds | points | seconds | first find after |
|---|---|---|---|---|---|
| newcomer | 17 % | 6 | 7,990 | 45 | 6.3 s |
| second round | 41 % | 8 | 17,810 | 41 | 5.3 s |
| practised | 56 % | 9 | 23,990 | 33 | 4.1 s |
| good | 82 % | 9 | 29,040 | 19 | 2.6 s |
| very good | 100 % | 9 | 34,130 | 14 | 2.2 s |
| does nothing | 0 % | 0 | 0 | 102 | never |
| scans one place | 0 % | 0 | 0 | 44 | never |
| marks one place, or everywhere | 0 % | 0 | 0 | 7 | never |
| by heart, in the dark | 0 % | 0 | 0 | 102 | never |

These are written players, not people; the rules' seconds and shares were set by them and by playing by hand. No visitor has played it yet.

## Speed and size

`node tools/studio-play-20270119/scan-speed.cjs`: three whole rounds and their ends, one computer (RTX 5080, 144 pictures a second), headless Chrome, 29 December 2026 with the new interface, **while other jobs ran on the computer**;
no telephone has been measured. ms between two pictures, `worst` of each round; `work` is what the page itself computes for one:

| | median | 95 % | 99 % | worst | work, median and 95 % |
|---|---|---|---|---|---|
| 1440x900, hunt | 6.9 | 7 to 7.1 | 7.3 to 7.4 | 14, 14, 14 | 1.3 and 1.9 to 2 |
| 1440x900, the end | 6.9 | 7 to 7.1 | 7.2 to 7.4 | 8, 8, 7 | 1.1 to 1.4 and 2.9 to 3.6 |
| 390x844 at 2x, processor four times slower, hunt | 7 | 13.9 | 14 to 20.8 | 76, 35, 63 | 5.4 to 5.8 and 9.1 to 9.5 |
| the same, the end | 7 | 13.9 | 20.8 | 21, 28, 21 | 3.9 to 5.2 and 13.7 to 15.5 |

On the slowed processor a round has up to two pauses of 60 to 80 ms, within the page's own work; where they come from is not proven. At full speed one pause of 63 ms stands in the page's own list and not in the frame's count; it is not explained.
The table is from before the second look. After it, the same computer under other work (processor 45 to 95 % busy): 1440x900 median 6.9, 95 % 7, worst 7.6 to 7.9 in the hunt and 13.8 in the end, own work 1.2 to 1.3 and 1.8 to 2.
Slow phone (390x844 at 2x, processor four times slower), the game before the second look (`2c11933a`) and after it in turns, six rounds each: own work median 5.7 to 7.4 before and 6.2 to 7.5 after, 95 % 9.5 to 15 and 9.8 to 15.1, pictures over 34 ms 3 to 40 and 7 to 41, worst 42 to 243 and 49 to 119.
No difference can be seen in that. It slows the processor only, with a strong graphics card behind it: what the larger points cost a phone's own graphics chip is not known.
Measure again on a quiet computer and on a real phone.

- In view: 48 to 52 draw calls, 171,000 triangles while the hall is lit (the scanner's 79,000 twice, for its shadow), 33 to 39 and 104,000 in the dark, and the points (492,000 with the finds, 251,000 on the phone's picture).
- Files of the game: 1.34 MB in all. 1.7 MB unpacked with everything the page fetches when the game opens (359 ms from this computer), 71 KB more for the first round.
- Opened and left four times: no geometry, texture or program stays behind; the heap grew from 30.5 to 31.3 MB (0.2 to 0.4 MB each time, as in HOLD THE LINE, so it is likely the frame's), not looked into.

## Checked sizes

`scan-browser.cjs [folder for pictures of what fails] [group]` opens start, countdown, the hunt, pause, the flight and both results at 1920x1080, 1440x900, 1280x720, 1180x820, 1024x768, 768x1024, 932x430, 844x390, 720x450, 667x375, 390x844,
360x640 and 320x568 and asks the frame's `layout()` in each. In the flight it asks that no word and no button is left but the way out and the sound (`layout()` says `only 0 words and 2 buttons show` there: that is the wish, not a fault). It plays by mouse, by the two buttons, by keyboard alone and by finger upright and on its side, turns a phone round in
a hunt, and checks that a first score says First score and never New best, that the next round begins without the last one's words, and that the first instruction comes after the count.

## Where it differs from the frame's advice

- The picture is dark while one plays, though the hall is bright and clear: the dark is the game, and the light at the end its reward. Start screen, countdown, end and result show the hall lit.
- Low and wide (a phone on its side) hand and pointer go through the card and the figure: things stand behind them.
- The camera turns with the hand in every setting; with less motion the eye stands still, there is no flight at the end, the view goes to the middle and back in one cut, and the scanner is in its place at once instead of rising or sinking.

## What a second look changed (29 December 2026)

Somebody who had not built it played it with the mouse, the keys and a finger, and then these were changed:

- After the free look the hall was a few faint dots. The look leaves 16 % of the points instead of 11 %, and places with little light draw their points larger and brighter (`few` in `scan-cloud.js`), up to half as large again, fading out as more light falls there: what was scanned stays the brightest.
- The ring stays, the battery lasts longer under the beam, the rings come sooner (see the rules above). The practised players win as often as before; the newcomer finds six instead of five.
- By real input, a script with a slow hand that sweeps the ring and marks what shows (one round each): mouse 9 of 9 in 37 s, finger at 390 x 844 9 of 9 in 48 s. That hand never mistakes one thing for another, so a person will find fewer. No visitor has played it.
- When one aims at the floor the scanner sinks a little further, or its two posts stood in the picture like splinters.
- At 16:9 half of the sign PROJECT ARCADE still looks out from behind the title of the start: the picture ends at 56 degrees and cannot turn further. A new bake with more to the right would end that.

## The films

`scan-film.cjs desk|phone <file> 60` plays a written round (`scan-film-plan.cjs`), steps the time by hand and draws every sixtieth of a second, so a film is smooth on any computer and says nothing about speed. Its sound is made from the
same cues by the frame's own synthesiser. `DRY=1` rehearses it in half a minute.
