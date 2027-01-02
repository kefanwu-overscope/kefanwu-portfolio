# Homepage presentation

## 2027-01-02: ray-traced pictures on five more cards

The owner: the other cards get this kind of rendering too ("其他也做这种渲染"). Every specific below is an agent decision the owner can change.

- **What changed.** The jA/Cket, LineFollower, Pool Sniper, guitar education kit and FTC cards: cover and hover animation are path traced from the same models, like the steering,
  brake and scanner cards below. Pose, outline, crop, movement (150 frames at 60), `sizes`, alt text and line drawing are as before. Only on the homepage: the project pages keep their covers and live models.
- **Files.** Covers `assets/editorial/home-traced-20270207/`, frames and chunks `assets/exploded/home-traced-20270207/`, manifest `assets/exploded/manifest-white-20270207.json`,
  which holds all entries; brake and scanner stay on `home-traced-20270206`.
  Bytes of a played card, before and now: jacket 1,948,502 and 2,004,030, LineFollower 4,404,218 and 4,042,248, Pool Sniper 2,516,050 and 2,345,566, education kit 1,606,082 and 1,578,262,
  FTC 2,171,010 and 2,083,774. Every cover is 0.64 to 0.97 times the old one.
- **Seven cards keep their pictures.** Tried without a visible gain at the size of a card: Mk.7 seat, material testing, and earlier Telecaster. Not tried: vine robot, Javelin, AURA, carbon seat.
- **Loading** against `ae6a617b` (one computer, 3 cold loads each, middle value). Desktop 25 Mbit/s: hero starts at 327 and 333 ms, largest paint 360 and 364 ms. Phone 8 Mbit/s, processor 4 times slower:
  963 and 957, 980 and 988 ms. Bytes before the first scroll 1.39 MB each.
- **How they are made,** what is set by eye and what is an aid: `tools/ray-traced-20270207/README.md`. Test: `tools/room-tests/home-traced.test.mjs`.

## 2027-01-02: the steering's lower bearing cage, black and printed

The owner: the lower bearing cage is black, printed in PPA-CF ("下轴承座就是黑色的，用ppa-cf打印的"). Every specific below is an agent decision the owner can change.

- **The steering card.** Cover `assets/editorial/home-traced-20270207/`, frames `assets/exploded/home-traced-20270207/`, manifest
  `assets/exploded/manifest-white-20270207.json`; the brake and the scanner stay on `home-traced-20270206`. Only the cage, its square tube and its two
  screws differ; every other pixel was the published one before encoding. Same poses, pace and loading. Its stage cover is in `home-models-20270207`, its line drawing in `lines-20270207`.
- **"Own the whole loop."** `whole-loop-20270207.js` and `assets/whole-loop-20270207/`, same length and loading. The cage is not in the drawing and not there
  with the stress; it comes in with the steel, slides down the shaft, and lies on the black holder of the photograph. About 3.17 MB on a desktop, 1.15 MB on a
  phone (3.02 and 1.10 before). Sentences below that name `whole-loop-20270206` or its sizes are of the film before this one.
- **How it was made, and what is drawn from a photograph.** `tools/steering-cage-20270207/README.md`, `tools/whole-loop-20270207/README.md`.

## 2027-01-02: ray-traced pictures on three cards

The owner asked for models and renderings that look more real, and left the choice to us ("可以的交给你了，确保加载顺利就行"; `releases/wow-20270101/FINISH.md`).
Every specific below is an agent decision the owner can change.

- **What changed.** The steering, FSAE brake and LiDAR scanner cards: their cover and their hover animation are path traced from the same models.
  Shadows between parts, reflections, rounded edges, clear acrylic. Pose, outline, crop, movement, pace, alt text and line drawing are as before;
  the other twelve cards too. No generated pictures, nothing retouched.
- **Only on the homepage.** The project pages open with the cover they had, because it is the first picture of their live model. So these projects have
  two covers: `assets/editorial/home-traced-20270206/` for the card, `TOUR_COVERS` in `case-study.js` for the stage (and the head preload of both project pages).
  The flight between card and page cross-fades one into the other while the object moves. The outlines coincide; only the scanner's clear sheets bend the light
  differently in the two. If the stage's cover comes late, the card's picture lands first, stays until that cover is there and fades into it in 0.4 s (after 1.5 s of waiting, or when the visitor scrolls meanwhile, it changes without the fade). Link previews and the arcade keep theirs.
- **Files.** Frames and chunks `assets/exploded/home-traced-20270206/`, manifest `assets/exploded/manifest-white-20270206.json`: steering 121 frames at 40 a second,
  brake and scanner 150 at 60, 640 x 427, as before. Frames load only when a card is played.
  Bytes of a played card, before and now: steering 695,298 and 717,726, brake 2,808,564 and 2,616,784, scanner 3,803,016 and 3,399,418; each cover is 0.85 to 1.03 times the old one.
- **Loading, with the Approach section, against the live site** (one computer, 7 cold loads each, middle value). Desktop 25 Mbit/s: hero starts at 328 and 328 ms, largest
  paint 360 and 360 ms, load event 372 and 371 ms. Phone 8 Mbit/s, processor 4 times slower: 944 and 945, 964 and 964, 1183 and 1193 ms. Requests up to the load event are
  the same (23 and 20), bytes 8 KB and 2 KB less.
- **How they are made.** `tools/ray-traced-20270206/README.md`, with what is an aid to the eye (the scanner's power supply and plywood) and what is not sure.
  Test: `tools/room-tests/home-traced.test.mjs`.

## 2027-01-02: one steering system in "Own the whole loop."

Item 3 of the owner's approved list ("可以做1，3", then "可以的交给你了，确保加载顺利就行"; `releases/wow-20270101/FINISH.md`).
Every specific below is an agent decision the owner can change.

- **What it shows.** One steering system instead of three unrelated pictures: a line drawing, the stress in its lower shaft,
  steel, the parts closing up, and the photograph of the finished system in the chassis. 8.6 seconds, once. Then only the
  photograph is left. The camera does not move and the background stays white.
- **Layout.** From 1001 px the title and the three steps stand on the left and the picture on the right, up to 72 px type.
  From 721 to 1000 px: title, picture, three steps side by side. Phones: title, picture, the steps one under the other.
  Every sentence, tools line and link is as before; no step needs a tap. The whole rack is visible in every window.
- **Headings.** The first is black with the drawing and the stress, the second with the steel and the closing, all three with
  the photograph. While the section is out of sight or the film is not running, all three are black.
- **Without the film.** The photograph is what the section is: without JavaScript, with reduced motion, data saver, a 2g or 3g
  line, and when the film cannot be loaded within 8 seconds of being looked at (scrolling away starts the 8 seconds anew): then the
  first drawing fades out as the photograph comes up, and no film starts any more. Those with a slow line, data saver or reduced
  motion never ask for the film.
- **Loading.** Nothing of the section is asked for at the top of the page. The script (`#kw-loop` in `index.html` asks for
  `whole-loop-20270206.js`) comes 1.5 screens before the picture, or when a link to the section is clicked. The photograph is
  loaded first, then the film in one file; it starts when all of it is there, until then the light first drawing stands there.
  About 3.0 MB on a desktop, 1.1 MB on a phone. Only about 15 frames are kept decoded, and none once the section is three
  screens away.
- **Plays once.** Seen in this tab, the section rests on the photograph, also after coming back from a project page. A reload
  plays it again. Scrolling away in the middle pauses it.
- **From model to photograph.** The photograph comes up evenly under the model, and the model goes within 0.15 seconds.
- **For screen readers** the photograph has one description; the film is decoration.
- **Labels.** `home-20261120.css` at `?v=loop-20270206`. How the pictures were made: `tools/whole-loop-20270206/README.md`.
- **Gone from the page** (still published): the three pictures of `assets/editorial/home-20261222/` and `home-20270107/` in this section.
- **Not tested.** A real phone, Safari, Firefox. The film has no pause button.

## 2027-01-01: a card's picture flies into its project page in laptop windows

Item 1 of the owner's approved list ("可以做1，3", `releases/wow-20270101/PROPOSALS.md`). Every specific below is an agent
decision the owner can change.

- **When.** A click or Enter on a card moves its picture into the project page's stage in any landscape window of at least
  601 x 480 px. The limit was 1040 px of height, so most laptop windows only cross-faded; it dated from 2026-11-04, when
  the stage opened below the text. All 15 projects now open with the stage on the first screen. At 480 px at least two
  thirds of it is on screen, from 600 px all of it. Phones (on their side too), portrait windows, reduced motion, slow
  connections and `?vt=off` behave as before.
- **One movement.** The picture lands in the framing the live model starts from. Before, it landed smaller and then grew
  4 to 43 %, in one frame when the tour's files came late.
- **The title.** The project page's words fade in at 200-360 ms of the 400 ms flight, when the object is clear of their place.
- **Smooth.** The model is built after the landing (`project-case-3d.js`), not during the flight.
- **Never an empty stage after the landing.** The stage's cover is loaded before the model's files. Until it is there the card's
  picture stands in, also when the visitor scrolls. Before 2027-01-02 the stand-in ended after 0.6 s, and on lines of 5 to
  8 Mbit/s the object could vanish for up to 0.25 s.
- **Under the header.** A card whose object is partly under the menu only cross-fades, there and back; otherwise the hidden
  part would jump in front of the menu. The white above the object (6.5 % of the picture's height) may be under it.
- **Forward.** The browser's Forward to a project whose tour is already on screen only cross-fades.
- **Slower lines.** The project page's first frame waits for its stage to be built, half a second at most (then the page opens
  as it does without a flight). So that the wait is short, the project page's style sheets and classic scripts (about 165 KB,
  the same for every project) are fetched at the lowest priority when the pointer or the focus first reaches the cards. Nothing
  is fetched before that, in phone or portrait windows, with data saver or on a slow connection.
- **No line drawing** on a page entered by a flight, as before; a link opened directly still draws.
- **Limit.** If the mouse is still moving when the new page is not painted yet (from about 30 ms after the click), Chrome
  drops the transition and the page opens with a cut and its line drawing. That was so before, in tall windows.
- **Labels.** `page-transitions-20261027.js`, `project-case-3d.js` and `project-model-tour-20261221.css` at
  `?v=flight-20270205`. Test: `tools/hero-tests/card-flight.test.cjs`.
- **Not tested.** Real laptops other than one Windows machine, Safari, Firefox.

## 2026-12-31: seventeen games in the arcade

HEAVY DUTY (AURA), HOT SEAT (Mk.7 seat) and LAST CONE STANDING (FTC robot) are open, so the text of the arcade's section says "Play seventeen games built from these projects." The picture in the tile after project 15 and in that section is taken again from the same place at the door, because HOT SEAT stands at its right edge now: `assets/play/20270204/home/` (1600 and 800 wide, 1200x630 for link previews, and the arcade's own loading picture). Nothing else on the page changed.

## 2026-12-31: the arcade's picture without two stands

Smelly and Agent-based CFD left the arcade, so the picture in the tile after project 15 and in the section below the projects is taken again from the same place at the door: `assets/play/20270203/home/` (1600 and 800 wide, 1200x630 for link previews, and the arcade's own loading picture). Words, sizes, cards and layout are unchanged. The old addresses of the two projects lead to `index.html#work`.

## 2026-12-29: Project Arcade in place of the 3D Studio

The navigation, the second button of the first screen, the tile after project 15 and the section below the projects say "Project Arcade" and lead to `experience.html`, whose address stays. Heading: "Step inside my arcade." Text: "Walk the hall. Play fourteen games built from these projects. Every machine leads to the engineering behind it." The picture is the hall from its door (`assets/play/20270202/home/`: 1600 and 800 wide, and 1200x630 for link previews), taken from the running page with `tools/studio-play-20270119/hall/web/hall-shoot.cjs`.

## The Telecaster card's pickguard follows the waist · 2026-12-29

Label `guard-20270120`, parent `3d68f8b5`. Cover, card frames and line drawing are drawn again (`home-models-20270120`, manifest `assets/exploded/manifest-white-20270120.json`) from the model whose red pickguard is hollow where the body is. View, movement, crops, alt text and the other fourteen cards are unchanged.

## Phones: one card a project, on white · 2026-12-28

Label `real-20270118`, parent `9cafc3b1`. The owner saw two drafts and answered: "用白底的b，继续" (draft B, on a white ground). Draft A, the grey tile and the `?cards=` switch are gone. The sizes, the 480 px limit, the hairline and the hidden dot are agent decisions.

- **Up to 480 px.** Number, name and year on one line (up to 370 px the year stands a line lower, beside the team), the team and role under them, then the picture across the whole window (1.8:1), then the result at 17 px. Space and one hairline part two cards; the first has none above it. The list is about 6,500 px long at 390 px; the rows were 2,900.
- **481 to 600 px** keeps the compact rows, wider windows their columns.
- **Crops** come from every frame of each card's pass: `python tools/phone-cards-20270118/crops.py --write` measures them again and writes both the rule and the first step of each cover's `sizes`. Run it after a project's card frames change.
- **Movement** is as before (hold the picture; it never takes the scroll). At rest the slider's dot is hidden, because no line stands under it here; it comes with the preview or the keyboard focus, and takes no touch before that, so a tap on the picture's foot opens the project. The preview frames are 640 px wide, so on a phone with a 3x screen the moving picture is softer than the cover.
- **New models** on ten cards (steering, brake, jA/Cket, material testing, Mk.7 seat, LineFollower, Pool Sniper, Telecaster, education kit, FTC): covers, frames and line drawings of `home-models-20270118`, manifest `assets/exploded/manifest-white-20270118.json`.

## The steering card's result is the free play · 2026-12-27

Parent `dfb26c72`. The result line reads "Steering free play cut from 5° to about 1°.", as on the detail page (it was the reach and the 0.9 kg taken off the bearing cages). The owner approved the change; the wording is ours. The two angles are inked. Title, year, meta, cover and movement are unchanged.

## The jA/Cket card shows the whole product · 2026-12-27

Label `jacket-card-20270115`, parent `0ed3198b`. The owner asked for the jacket on the homepage cover; every specific is an agent decision, and the owner has not yet seen it.

- **Cover.** The detail page's own files, `assets/editorial/home-models-20270113/jacket-wide-{480,960,1200,1800}.webp`: the translucent white jacket under the black pack, a hose at its side. The brake page's next-project picture is the same cover.
- **Movement.** 150 frames at 60 a second, camera held, frame 0 the cover: both hoses come off and fade; the pack opens like a door on its far side; battery, heating module and cooling module come out and stand beside the jacket, turned to show their fronts. It ends there, at rest.
- **Crop.** 1.06 times the window from 601 px up; on phones `--zoom: 1.50`, centred at (.495, .495). No pose is cut.
- **Line drawing** `assets/editorial/lines-20270115/`; manifest `assets/exploded/manifest-white-20270115.json`. Title, year, meta and result are unchanged. This supersedes "Its card" in the jA/Cket entry further down.

## The brake card has the V3 rotor · 2026-12-27

Cover, card frames, line drawing and studio exhibit show V3 (label `rotor-v3-20270107`); view, movement and timing are as before. The card's result reads "Against Mk.7: 22% less rotor mass, 21% less inertia."

## The FTC card at the robot's true size · 2026-12-25

Card 15 has a new cover, 150 frames, line drawing, arrival layers and studio exhibit, made from the robot rebuilt to its measured size. The card shows the claw close, turn over, come back and open. Its picture is 1.33 times the window on wide screens and 1.83 times on phones. The homepage reads `assets/exploded/manifest-white-20270103.json`. This supersedes the FTC settings below; the order, the years and the other fourteen cards are unchanged.

## Guitar education kit and FTC robot · 2026-12-26

Cards 14 and 15 are the guitar education kit and the FTC robot. Each has its own tour model, white cover, 150 frames, matching line drawing, registered arrival layers and a lightweight exhibit in the studio. The timeline starts at the cover pose. The kit keeps its dark blue printed body and clear pickguard. The robot has silver channels, red panels and yellow rollers. Its clip belongs inside the case study only.

Keep the fifteen-card order and years. The joint card manifest is assets/exploded/manifest-white-20270102.json. The education files keep the 20270103 path and FTC uses 20270102. Their mobile picture crops are 1.19 and 1.97 respectively. Each card links directly to its case study, with the 3D page using the same tour. These notes supersede older card counts and zoom settings.

## Project grid without filters or search · 2026-12-25

`design-20261231`, parent `27a223c2`. “Built to work.” leads straight to all 15 projects, with no category tabs, search, count, URL state or filter animation. The order, years, drawings, previews and frame-zero covers stay. The studio tile fills the spare cell only at 601–1000 px; otherwise the studio has its own section. No result is line-clamped. This supersedes earlier directory descriptions. The six revised card lines highlight the vine trials, scanner calibration, Javelin review, seat service history, Telecaster build and FTC alliance score. The education kit lists its target price.

## The contact line asks for a full-time position · 2026-12-25

Commit: this entry's own commit, parent 58c8eb79. The one line under "What's next starts here." is the owner's own sentence of 2026-12-25: "Seeking a full-time position in mechanical engineering, vehicle systems, robotics, or manufacturing, starting Summer 2028." It replaces the Summer 2027 internship; no other place on the homepage names a date of availability. A no-break space keeps "Summer 2028" on one line.

- **Mark and icon.** The header's "KW" square is now the owner's chosen hexagon with a K, 28 by 32 px, inline (`.brand-hex`), and the tab icon is the same drawing (`icon-kw-20261230.*`). This replaces "Mark and icon" further down.

## Pool Sniper's and the Telecaster's cards with their tours' models · 2026-12-25

Commit: this entry's own commit, parent 114daa28. Order, numbers and years are as in the entry below. Both cards keep the camera held, play 150 frames at 60 a second and have frame 0 as their cover.

- **Pool Sniper:** the launcher from the team's CAD, its drive, rack and cue seen through the clear side (`tools/home-models-20261224/projects/pool/card.mjs`).
- **Telecaster:** the finished guitar lies still; neck, pickguard, pickups, bridge and controls lift off in turn, show the routed body, and go back (`tools/home-models-20261224/projects/telecaster/card.mjs`). It was a turntable of a downloaded guitar.
- **Files.** `*/home-models-20261229/`, `assets/editorial/lines-20261229/`, `manifest-white-20261229.json`; `home-20261120.css` (phone crops 1.12 for both) and `card-drawing-20261027.js` at `?v=tours-20261229`.

## Fifteen projects, each with its year; Smelly's card is gone · 2026-12-25

Commit: this entry's own commit, parent e9c25e3b. The owner, 2026-12-25: "主页去掉smelly" (take Smelly off the homepage) and "主页项目要标年份" (the homepage's projects need their year), with a year for each. The rest is agent decisions they can change. Where an older section says otherwise, this one holds.

- **Order.** steering, vineRobot, brakeSim, jacket, scanner, javelin, materialTest, aura, carbonSeat, seat, lineFollower, pool (12), telecaster (13), education (14), ftc (15). "See the 15 projects".
- **Years.** 2026, 2026, 2026–2027, 2026, 2025, 2026–2027, 2026, 2025, 2025, 2024, 2025, 2025, 2023, 2025 in that order, and FTC 2022–2023 (its season; not in the owner's list). Kept in `index.html` only, read after the title and before the meta.
- **Their place.** From 1181 px: the meta's own type, at the right end of its first line. The title's line has no room for a year at 1024 or 1100 px (it would run into three titles), and stands louder; below 1181 px the meta's line has none either beside "Pioneer Robotics FTC 12589", so there the year stands in the picture's empty top right corner, 13px, and on phones (to 600 px) on the number's line over the picture's right edge. One place for all cards at each width, tabular figures, no title or meta breaks for it. No pose of a card's pass reaches it from 601 px up, nor on phones at the row heights they have.
- **Smelly** has no card or phone crop. Its page and studio exhibit stay without a number; an old `#project-formlabs` link opens the homepage at the top.
- **Last row.** 15 cards leave no free cell in three columns, one in two: the studio tile is one cell wide from 601 to 1000 px, and `#studio` shows as its own section at every other width.
- **Education's meta** reads "Team project / Kit design & fabrication".
- **Label.** `home-20261120.css` and `script.js` at `?v=years-20261228`; manifest unchanged, `manifest-white-20261227.json`.

## Two cards with their tours' models: LineFollower and material property testing · 2026-12-25

Commit: this entry's own commit, parent fbc8bf4c. The owner's standing wish of 2026-12-24: "首页的模型也替换成你新建的" (replace the homepage's models with the ones you made too). The movements are agent decisions they can change. Each is 150 frames at 60 a second with the camera held; frame 0 is the cover (`tools/home-models-20261224/projects/<key>/card.mjs`). Order and counts are as below.

- **LineFollower.** The finished second car. Its ballast wing lifts off and the rear wheels race; it comes back down and they roll to rest (how much they slipped was never measured). The result line reads "33.6% lighter before the tail ballast; 18 s lap against an under-15 s target."
- **Material property testing.** The whole single-column machine with a clear film in its grips. The crosshead rises 200 mm, the film stretches to three times its length and necks, and the stress-strain curve measured on it is drawn beside the machine. The old card showed a fabric that tore; none of the 22 did.
- **Files.** Covers `assets/editorial/home-models-20261227/`, frames `assets/exploded/home-models-20261227/`, line drawings `assets/editorial/lines-20261227/`; manifest `manifest-white-20261227.json`. `home-20261120.css` and `card-drawing-20261027.js` at `?v=tours-20261227`; `script.js` stays at `?v=notes-20261225`.

## Sixteen projects: the CFD card is gone, LineFollower stands before Pool Sniper, the brake's caliper is black · 2026-12-24

Commit: this entry's own commit, parent b9538b97. The owner, 2026-12-24: "主页把agent-based cfd撤下，把Linefolloer放到pool sniper之前" (take the agent-based CFD off the homepage, put LineFollower before Pool Sniper) and "wilwood gp200卡钳是黑色的" (the GP200 caliper is black). The rest is agent decisions they can change. Where an older section says otherwise, this one holds.

- **Order.** steering, vineRobot, brakeSim, jacket, scanner, javelin, materialTest, aura, carbonSeat, seat, lineFollower (11), pool (12), formlabs, telecaster, education, ftc (16). The first screen's button reads "See the 16 projects".
- **The CFD project** has no card, phone crop or .zip link here. Its page stays at both addresses without a number, its studio exhibit stays last in the studio's list; an old `#project-ansysCfd` link opens the homepage at the top.
- **Last row.** 16 cards leave two free cells in three columns: from 1001 px up the studio tile is two cells wide, its title and button on one line under the picture. In two columns (601 to 1000 px) nothing is free, so `#studio` shows as its own section; also on a phone.
- **The brake's card.** Same view and movement, new cover `assets/editorial/home-models-20261226/` and 150 frames `assets/exploded/home-models-20261226/` with the black caliper.
- **Label.** `home-20261120.css` and `script.js` at `?v=notes-20261225`; manifest `manifest-white-20261226.json`.

## Five cards with their tours' models: vine robot, brake, LiDAR scanner, Javelin, carbon seat · 2026-12-24

Commit: this entry's own commit. The owner, 2026-12-24: "首页的模型也替换成你新建的" (replace the homepage's models with the ones you made too). The movements are agent decisions. Each is 150 frames at 60 a second with the camera held; frame 0 is the cover (`tools/home-models-20261224/projects/<key>/card.mjs`).

- **Vine robot**: the cloth body turns itself out of the round outlet while the spool in the pail lets it out. The card keeps its published size.
- **Brake**: the whole front brake, not the bare disc. The disc turns, the pads close, it warms in colour and cools.
- **LiDAR scanner**: the head crosses, rises and comes home; clear side plates, red stop cap, copper-wrapped box.
- **Javelin**: the propellers turn and stop, six screws come out, the cover lifts and the front battery pack rises. The aircraft stands still.
- **Carbon seat**: the shell opens to its outermost ply and is built up again, ply by ply with the patches between.
- New crops in `home-20261120.css`: Javelin and carbon seat (wide and phone), brake (phone). Manifest `manifest-white-20261225.json`.

## Seventeen projects: a new card at place 04, the studio tile one cell wide, AURA's and the seat's cards with their new models · 2026-12-24

Commit: this entry's own commit, parent e9f07ada. The owner asked for the project, and on 2026-12-24 for new models on the homepage ("首页的模型也替换成你新建的"); every
specific below is an agent decision the owner can change, and the owner has not yet seen these three cards. Where an older section says otherwise, this one holds.

- **Order.** 04 is the jA/Cket cooling module (`#project-jacket`). The later cards moved up one, to 17. The first screen's button reads "See the 17 projects".
- **Its card.** Cover `assets/editorial/jacket-20261223/jacket-wide-{480,960,1200,1800}.webp`, 150 frames at 60 a second with the camera held, line drawing
  `assets/editorial/lines-20261224/`. From 601 px up it is drawn 1.2x inside its window (the sixth enlarged card). The phone row's crop is `--zoom: 1.80`, centred at (.500, .455): no pose is cut. Its result reads "17°C drop at the cold heatsink …": always the heatsink, never the air.
- **AURA's card.** The tour's model: cover `assets/editorial/aura-20261223/`, 150 frames at 60 a second with the camera held (`assets/exploded/home-models-20261224/`),
  line drawing `assets/editorial/lines-20261224/aura*.webp`, phone crop `--zoom: 1.34`, centred at (.517, .500). The next-project picture on materialTest's page is the same cover. The studio's exhibit has the
  same model. Cards are made with `tools/home-models-20261224/`.
- **The Mk.7 seat's card.** The tour's model: cover `assets/editorial/seat-mk7-20261224/`, 150 frames at 60 a second with the camera held (the seat opens into its flat sheet),
  line drawing `assets/editorial/lines-20261224/seat*.webp`; the wide and phone crops are unchanged. The next-project picture on carbonSeat's page is the same cover, and the studio's exhibit has the same model.
- **Last row.** 17 cards leave one free cell in three columns and in two. The studio tile fills it from 601 px up: a picture of the cards' size (640:427),
  the title on the titles' line, the button below it. On a phone, the tile is hidden and `#studio` shows, as before.
- **Label.** `home-20261120.css`, `script.js` and `card-drawing-20261027.js` at `?v=tours-20261224`; manifest `manifest-white-20261224.json`.

## The steering card with its bearing and cross screws; section openings, Approach in three units, larger card text and models, one page margin · 2026-12-23

Commit: this entry's own commit, parent d6e58247. The owner has not seen either part. Every specific below is an agent decision
the owner can change; the owner's words are in AGENT_HANDOFF.md (2026-12-23, parts A and C). Where an older section says otherwise,
this one holds.

### The steering card

The owner asked for the two screws missing from the lower steering shaft and the bearings missing from the bearing cages. The
screws and nuts are schematic.

- **Cover:** `assets/editorial/steering-assembly-20261223/steering-wide-{480,960,1200,1800}.webp`. Same view, same frame 0.
  It shows one of the three bearings, at the upper cage's joint end, and both screws at the pinion.
- **Moving frames:** `assets/exploded/steering-assembly-20261223/`, 121 poses as before, read through
  `assets/exploded/manifest-white-20261223.json`. The other fifteen cards' entries are unchanged.
- **Line drawing:** `assets/editorial/lines-20261223/`, traced again over the new cover, so that the ink still gives way to the
  same picture. The other drawn cards keep `assets/editorial/lines-20261027/`.
- **Label:** `card-drawing-20261027.js?v=assembly-20261223`.
- Where an older section names steering's 20261216 cover, frames or manifest, these hold. The studio's exhibit has the
  parts too; the studio preview picture on the homepage is an earlier one and was not made again.

### Sections, cards and margins

The owner answered "全部都做" to twelve numbered suggestions (AGENT_HANDOFF.md has all twelve). What was approved is the items
themselves.

- **Section openings.** Projects, Leadership, 3D Studio, Approach and Contact open the same way: a label at 15/20 px
  over the title, both at the left. The labels are the menu's words: "02 Leadership", "03 Approach", "04 Contact". Only
  two keep a note at the right: the project count and "The interactive portfolio". "30 engineers. One race car." is gone.
- **Leadership.** Title, then photo and text. From 1280 px both end on one line; below that the photo stands above the
  text (2:1 on tablets). The caption and the team link are one line under the photo. The photo has 800 and 1200 px steps
  (`assets/home-20261222/`) beside the published 1467 px file; no larger copy.
- **Approach.** Three units of picture (4:3), title, sentence, tools and one link, lined up through subgrid. A picture
  and its link open the same project: the brake rotor render, the steering hardware, the bending test. No capital
  labels, no second rule, no 01 to 03.
- **Cards.** From 1101 px up the result is 18/26 px and the details 15/22 px; smaller widths keep their sizes. "In
  progress" is sentence case in the text face and shares its sentence's row. From 601 px up five models are drawn
  larger inside their windows: steering 1.21x, Javelin 1.35x, FTC 1.36x, Mk.7 seat 1.18x, carbon fiber seat 1.16x.
  `--zoom`, `--cx`, `--cy` and `--tall` in `home-20261120.css` place one plate that holds the cover, the line drawing
  and the frames, so frame 0 is still the cover.
- **Slider.** It lies on the 1 px rule under the picture at every width. Its target is 45 px high and ends 10 px below
  the rule; the space just above a title belongs to the title's link. Keyboard focus rings the dot.
- **Letter spacing.** Section titles, contact and 404 titles at -.02em. The contact title takes two lines. The name on
  the first screen is untouched, and so are the hero's inline block and the pen drawing.
- **Margins.** 64 px, 36 px up to 1100 px wide and 20 px on phones, now also on the 404 page's header and on the
  project pages.
- **Labels.** `home-20261120.css`, `site-tokens-20261120.css` and `page-transitions-20261027.js` at `?v=guides-20261222`.
- **Not tested.** Real phones, Safari, Firefox, screen readers, slow networks. Known limits are in the handoff entry.

## Hero fade, compact phone rows, the studio beside project 16, smaller phone headings, one mark and icon · 2026-12-22

The owner answered "做2到10" (do 2 to 10) to ten numbered suggestions. Commit: this entry's own commit, parent
1228ed4a; the same commit changes the detail pages (AGENT_HANDOFF.md, 2026-12-22). What was approved is the items
themselves; every specific below is an agent decision the owner can change; the owner has not seen the result.

- **Hero.** The photo fades into the page through one slanted, eased sweep in its own mask, level under the header and
  at the foot. There is no white plate behind the copy, no outline on the letters and no oval or car-shaped mask any
  more; nothing is painted over the photo. Upright tablets (721-1100 px) bring the sky in on a second slant beside the
  name; the smallest phones (up to 370 px) end the car's mask at the hoop's top. The car, the name, the copy and the pen drawing are where they were. Rules:
  "hero fade (start)" to "(end)" in `home-20261120.css`; `tools/hero-tests/hero-halo-20261024.cjs` measures it.
- **Last row.** From 1001 px wide, the studio picture, heading and
  button fill the two cells beside project 16 (`.studio-tile`) and `#studio` is hidden. Narrower windows always show the section. The tile is not a card and is not counted.
- **Phone list, 600 px and narrower.** One row a project: square picture left, words right, about four a screen at
  390x844. Cover, line drawing and frames share one enlarged plate and crop per project, so frame 0 is still the cover.
  The row's 1 px rule is the slider's track (44 px target). 601-720 px keeps two columns. A press-and-hold on the picture still
  plays the model, and a swipe still scrolls the page.
- **Headings.** "Built to work." and "Own the whole loop." are 72 px from 1001 px wide, then 64, 56, 44 and 40 px.
- **Mark and icon.** The square KW mark is also the detail pages' mark (there on the page's own column) and the tab icon (`icon-kw-20261222.*`,
  `apple-touch-icon-20261222.png`), linked on every page.
- **Labels.** `home-20261120.css`, `script.js` and `page-transitions-20261027.js` at `?v=polish-20261222`.
- **Not tested.** Real phones, Safari, Firefox, screen readers, slow networks. Known limits are in the handoff entry.

## Steering card: matte steel · 2026-12-16

The owner asked (2026-12-16, translated from Chinese) for the covers, the homepage animation and the 3D studio to
become matte steel like the machined steering parts. Commit: this entry's own commit, parent 24e2dd9a; the same
commit shortens the steering tour and details its machining and welding (AGENT_HANDOFF.md, 2026-12-16). Everything
below other than the request itself is an agent decision the owner can change; the owner has not seen the result.

- Only the steering card changed. Its cover is `assets/editorial/steering-steel-20261216/steering-wide-{480,960,1200,1800}.webp`
  (same camera, background and silhouette as the published cover; the machined and welded parts a matte grey) and its
  animation is a new 121-frame set, `assets/exploded/steering-steel-20261216/sd/steering/`, at the same 40 fps and
  motion as before, frame 0 the new cover. `index.html` reads the new manifest `assets/exploded/manifest-white-20261216.json`,
  in which the other 15 cards' entries are the same as in `manifest-white-20261203.json`.
- The camera does not move: the new frames' silhouettes match the published frames of the same index (offline check,
  intersection over union at least 0.99 on every frame), and the card still plays on a mouse rest or a long press.
- The homepage studio teaser and the og image are not re-rendered; they show the steering exhibit small and still
  satin.

## Skills strip removed · 2026-12-04

The owner asked (2026-12-04, translated from Chinese) to remove the scroll bar on the homepage and,
asked which one, named the skills marquee above the name. Commit: this entry's own commit, parent
b01d83d8; the same commit moves the model tours onto a shared engine, adds the vine robot tour,
cleans the steering tour's FEA steps and sets My role / Result / Status after the tour on tour
pages (AGENT_HANDOFF.md, 2026-12-04). Everything below other than the removal itself is an agent
decision the owner can change; the owner has not seen the result.

- The two-track strip of 14 skills (`.hero-skill-strip`) and its hover card are gone from
  `index.html`; `skills-card-20261012.js` is no longer requested (it stays in the repository,
  unreferenced). The dead `.hero-skill-*` and `.skill-glass-card` rules stay in the shared CSS. The
  inline hero-pen block is byte-identical.
- The freed space closes up. On phones (720 px and narrower) and tall tablets (721-1100 px wide,
  900 px or taller), where the copy sits top-aligned over the photo, the photo, its shade and the
  pen drawing move up with the text by the strip's box (73 px; 66 px at 370 px and narrower; 58 px
  on tall tablets), so the text-to-photo relation is unchanged and the hero is that much shorter.
  On laptops and desktops (and short tablets) the copy is centred: the text sits 29 px higher and
  the photo does not move. Rules: the dated block at the end of `home-20261120.css`
  (`?v=tour4-20261206`).
- Keyboard order from the top is now skip link, running head, then the hero buttons (the strip's
  first skill used to take a Tab stop).

## Card animations at 60 frames a second, camera locked · 2026-12-04

The owner asked on 2026-12-03: "开始优化所有的主页动画，要求更流畅，你可以自由发挥运动方式，但是不要移动镜头" (make all
the homepage animations smoother; move things however you like, but do not move the camera), and later
"详情页不用锁定镜头，只是首页锁定" (the detail pages need no locked camera, only the homepage). Commit: this
entry's own commit, parent 39fae861 (released together with the steering model tour v2, which does not
change the homepage). The owner has been sent two pilot films (AURA, Javelin) and has
not answered; every rule and number below is an agent decision they can change (details:
`AGENT_HANDOFF.md`, 2026-12-04, part 2; `tools/card-motion-20261203/README.md`). The play
triggers in the two sections below (mouse rest, touch hold, keyboard focus) stand; this replaces
their 40-frames-a-second pass for 14 cards.

- 14 cards (aura, javelin, education, carbonSeat, brakeSim, pool, lineFollower, vineRobot, scanner,
  materialTest, seat, formlabs, ftc, ansysCfd) play new card-only frame sets from
  `assets/exploded/manifest-white-20261203.json`: 150 frames each, made for 60 frames a second
  (2.48 s on a 60 Hz display). A pass shows one pose per display frame: each pose stays up 1 vsync
  at 60 and 75 Hz and 2 at 120 and 144 Hz (measured: 2.06 s at 144 Hz, 1.97 s at 75 Hz); at 30 Hz each vsync
  advances 2 poses; at 90 Hz poses follow time, unevenly, as the 40 fps passes do (`exploded.js`,
  `evenSteps`).
- The camera is the cover's for the whole pass, and the largest part stays still: javelin's
  airframe no longer banks or bobs (only the four rotors turn, 3 turns, rest to rest);
  lineFollower's chassis no longer sways (only the wheels turn); education's body no longer lifts
  with the kit. Every move eases in and out (minimum-jerk). carbonSeat keeps its ten illustrative
  cloth placements, one at a time, but each fades in and out over 6 frames instead of popping;
  pool's retract-hold-release ends without its 0.58 s of still frames; the brake glow no longer
  peaks on the last frame; AURA's motors leave together and its bearing stack rises as one cascade.
- Steering and telecaster keep their published 40 fps sets (steering's detail pages carry
  their own model tour, rebuilt in this release; telecaster's 360-degree turntable reads as a camera orbit and is an owner question).
- Detail pages, the live 3D model and the Studio room are unchanged: a card and its detail page
  share the cover pose but not the timing, and for javelin, lineFollower and education not what
  moves either.
- Card labels: javelin "Propeller rotation" (was "Javelin flight"), lineFollower "Wheel drive" (was
  "Wheel drive & steering").
- Cache label `?v=motion-20261203` on `exploded.js` (`index.html`, `case-study.html`); the frames are
  in the new immutable folder `assets/exploded/card-motion-20261203/`.
- Not verified on real 60, 120 or 144 Hz displays, phones, Safari or Firefox (headless Chrome with
  a virtual 60 Hz display clocked by this machine's 143 Hz rAF, one Windows machine).

## A playing hold survives a drifting finger · 2026-12-03 (second entry of the day)

The owner reported on 2026-12-03, from a real phone: "有个问题，在手机端手指轻微移动动画就会中断" (on a
phone, a slight finger movement interrupts the animation). Commit: this entry's own commit, parent
c500e6c7. Every rule and number here is an agent decision they can change (diagnosis and
measurements: `AGENT_HANDOFF.md`, 2026-12-03, second entry). This replaces the touch rule in the
section below; the rest of that section stands.

- Touch: a press held 400 ms within 10 px on a card's picture plays it (frames requested from
  200 ms). Before it plays, moving 10 px, a second finger or the browser taking the touch for a
  scroll cancels it, so a swipe that starts on a card still scrolls the page and plays nothing.
- Once it plays, finger movement no longer ends it and the page does not scroll under the finger
  (the card cancels that touch's moves while its hold plays). It runs until the finger lifts, a
  second finger lands or the browser really cancels the touch; releasing returns to the cover and
  opens nothing; a tap still opens the project.
- So the one scroll a card ever holds is a touch whose hold is already playing; a finger that
  rests 400 ms and then drags slowly is a hold, not a scroll. The wheel, a swipe and the keyboard
  always scroll the page.
- Cache label `?v=hold-20261203` on `exploded.js` (`index.html`, `case-study.html`);
  `home-20261120.css` keeps `?v=hover-20261203`. No CSS change.
- Not verified with real fingers, on Safari (iOS) or Firefox (headless Chrome phone emulation
  with CDP touch on one Windows machine).

## Cards play on a mouse rest or a press-and-hold · 2026-12-03

The owner asked on 2026-12-03 for the homepage animation to play on a mouse rest or a finger
long-press, so that scrolling down feels better. Commit: this entry's own commit, parent
1b377129. That sentence is the owner's whole input; every rule and number here is an agent
decision they can change (details, measurements and the open questions: `AGENT_HANDOFF.md`,
2026-12-03). These rules supersede every description of hover frame-scrubbing and wheel
scrubbing in the sections below (the 2026-11-09 "hover frame-scrubbing" line, the 2026-10-26
damped-spring line, and the 2026-10-22 rules on arming, 380 px of wheel per scrub and the
"Scroll to ..." hint).

- No card takes the wheel. The wheel and a vertical swipe always scroll the page, also over a
  card that is playing; nothing listens to the wheel in `exploded.js`.
- Mouse or pen: a rest of 200 ms within 24 px anywhere on a card plays it. A scroll restarts a
  pending rest, and no rest completes until the page has had 600 ms with no scroll event (a small
  move between wheel notches does not start a card). A still cursor that a scroll has brought onto
  a card plays it after 600 ms with no scroll event. Leaving the card, or the page scrolling it out
  from under the cursor, cuts straight to the frame-0 cover. The cursor's position is forgotten
  when the page is left or hidden, so after Back a keyboard scroll plays nothing until the mouse
  moves.
- Touch: a press held 400 ms within 10 px on a card's picture plays it (frames requested from
  200 ms). Moving first, a second finger or a scroll cancels it; releasing returns to the cover and
  does not open the project; a tap still opens it. The title, meta text and slider band keep
  their native behaviour. While a finger is down on the picture the card is
  `is-explode-pressing`: no link callout, selection, drag or tap highlight.
- Keyboard: visible focus on a card's title link plays it after 200 ms; Enter opens it. The slider
  keeps its arrow keys and never autoplays. A Tab that scrolls the page keeps the play with the
  focused card, not the card that lands under a parked mouse.
- A pass is 40 frames a second for every project (121 frames in about 3.0 s, 145 in about 3.6 s)
  and holds on the last pose; it starts once 40 frames ahead have decoded and never shows an
  undecoded pose, so motion can start later than the trigger. The cover stays until a pose other
  than frame 0 has decoded.
- A card's line drawing finishes first; the model plays after it. A real mouse move still rushes
  the drawing; a still cursor and a touch hold let it ink in full.
- Frames load only on a rest, a hold, keyboard focus on a card's slider or link, or slider use;
  never on pointer enter, and not while the page keeps scrolling under a still cursor (a 600 ms
  pause counts as a rest).
- The slider stays: 2 px track, 8 px dot, 44 px hit area, always visible on touch; its dot follows
  a pass. Using it is manual control: no rest plays that card until the pointer has left.
- Reduced motion and Save-Data never autoplay and a rest or hold loads nothing: a rest only shows
  the slider, which seeks and loads on use, and a touch hold is left to the browser.
- The "Scroll to ..." hints and the "Loading preview" line are gone from the cards (no new
  affordance text; the label and slider are the only cue on phones).
- On `pageswap` every homepage card goes back to its cover, so the card-to-stage morph starts from
  the cover, never from a pose.
- Cache labels `?v=hover-20261203` on `exploded.js` (`index.html`, `case-study.html`) and
  `home-20261120.css`. The hero block is byte-identical to 1b377129. Detail pages are unchanged.
  Known stale comments left in place: `exploded.css:41-42` and `white-home-20261011.css:238-244`
  (both still mention the wheel).
- Not verified on real phones (headless CDP touch has no long-press, so the callout and context
  menu suppression is unproven), Windows touch screens, Safari, Firefox, real wheels with smooth
  scrolling, trackpads or screen readers (headless Chrome on one Windows machine).

## No diagonal arrow marks · 2026-11-25

The owner sent a picture of a small diagonal north-east arrow icon on 2026-11-25 and asked for
that kind of arrow mark to be removed from the site; they do not much like it. Commit: this
entry's own commit (1b377129), parent f7822731. The scope and every choice here are agent decisions they
can change (details: `AGENT_HANDOFF.md`, 2026-11-25). These rules supersede every "↗" in the
sections below.

- No link or button carries a diagonal arrow (`svg.kw-arrow` or "↗"): running head, hero
  actions, leadership link, studio teaser, method captions and links, contact rows, and the 404
  page's nav and Resume exit (the same on the detail pages and in the studio). Screen-reader
  "(opens in a new tab)" hints, `target` and `rel` are unchanged.
- Kept: "See the 16 projects ↓", "Back to top ↑", other down, up, left and right arrows, the hero
  drawing's arrowheads, leaders and control icons.
- The hero pen block is byte-identical and the hero text has not moved (0 px at six widths). The
  studio button is 24-32 px narrower; on phones 327-386 px wide the Resume link now shares the
  studio button's row (as from 390 px), so the actions are 56 px shorter and everything below sits
  56 px higher. 320 and 390+ are unchanged.
- No CSS change: the unused `.kw-arrow` rules in `site-tokens-20261120.css` and
  `home-20261120.css` stay, so no cache label changes on the homepage.
- Not verified on real phones, Safari, Firefox or screen readers (headless Chrome on one Windows
  machine).

## Drafting hero: the car drafted while the photo emerges · 2026-11-22

The owner said on 2026-11-20 (voice) that the one-pen hero drawing (0e561624) is too long and
too simple, that about 2.5 s is good, and that it should feel like someone hand-drafting an
engineering drawing with the photo slowly emerging behind it; on 2026-11-21, to use the denser
set with every line on a real edge of the photo, and then "still denser" (from mechanical detail
and from body decals and marks); on 2026-11-22, that the denser motion at three sizes is fine;
and, after whole-page films at 1440, 768 and 390 px, that the new hero can go live. Commit: this
entry's own commit (f7822731) (parent 5b20926f). These rules supersede the drawing described in the
2026-11-10 "Hero pen" section below (one pen, 87 / 44 / 36 strokes, GUIDE / SHADE / INK, its
order and timing with last ink about 4.2 / 3.0 / 2.9 s, the develop after the last ink, the
165-175 ms settle figures measured on that engine, the settled-hero comparison with 85467bca) and
the words "the hero pen (2026-11-10, unchanged)" in the 2026-11-21 section. The rest of that
section still holds: the card gate (`HERO_CEIL` 7.5 s, `HERO_FINAL` 12.5 s), the 12 s CSS
backstops, the late-engine rule, `?v=pen-20261110` on `white-home-20261011.css`, the
`.gitattributes` `-text` rule and the `out/build/` ignore. The 2026-11-21 monograph rules, the R1
refresh rules and the 2026-11-09 card rules stay. The owner approved
publishing the hero as the films showed it; every individual choice here is an agent decision
they can change (details and the list of decisions: `AGENT_HANDOFF.md`, 2026-11-22). Films:
`../releases/hero-drafting-20261120/prod/integrate2/owner/`.

- `index.html` changes only inside its inline hero-pen block (the data block and the minified
  engine); the rest of the page, the photo, masks, feather, halo and hero text are as at
  5b20926f (hero text 0 px from 5b20926f at six widths). No `?v=` change, no new asset.
- Classes by page width: D >= 1280 px, T 768-1279, P < 768. Strokes D 195 (145 car, 54 of them
  detail; 50 drafting conventions), T 125 (83, 36; 42), P 116 (79, 35; 37).
- Three pens and three detail lanes on one clock: pen A inks the car, pen B lays out and
  dimensions it (pencil construction, wheel squares and compasses, chain centre lines, datum,
  dimension and extension lines with arrowheads, ground ticks) and inks the wheels it laid in
  (rims, tread edges, ribs), pen C letters (the pencil lettering at D, the "219"s) and draws the
  cockpit and lamp block; lanes X, Y and Z draw mechanical detail and decals and marks. One stroke at a time per lane, so up to 6 at once (at most 3 on pens A-C).
  Canvases PENCIL / DRAFT / INK, bottom to top.
- Every car line lies on a real edge of the published hero photo (tyres traced, rims fitted),
  with these recorded exceptions: the drafting marks are conventions in provenance (construction
  lines, wheel compass arcs and squares, ground ticks, datum, dimensions, arrowheads, chain
  lines); the rear tyre's top follows a tread-against-asphalt texture boundary with no luminance
  edge (a main-loop ruling); the side "219" follows the printed numerals' centrelines; a straight
  line may bridge up to about 10 src px of dark gap that shows no edge. The photo's pixels are
  never changed. Not drawn: tyre lettering, shading hatches on the car (the ground line carries
  short drafting ticks), the people's names on the body.
- Timing (pen ms from the first stroke): car complete D 1263 (pens A-C 1208), T 1416, P 1486;
  last ink D 1518, T 1611, P 1655. The photo develops from 300 ms (once decoded) to 2500 ms;
  each canvas leaves on its own window of the develop; at 2517 ms the canvases, veil and data
  block are removed and `<html>` is class `js`. Photo density at the last ink about 0.16 / 0.31 /
  0.34 (D / T / P).
- Lettering "Olin College of Engineering" in pencil only at D; T and P letter nothing. Every class
  draws the side "219"; only D draws the nose-top "219". The fit rule dropped 10 detail lines at T and 19 at P
  from each class's own set; their nose top keeps one logo (the SAE mark).
- Start: the first frame after first contentful paint and load + 140 ms (unchanged). Under half
  the car on screen at that moment: 300 ms quick reveal, no lines.
- Ends early in 160 ms, with no more ink: pointer down, touch, wheel, key (at any point, also after
  the last ink), a class change on resize or rotation, a lost canvas context; in 300 ms when the
  ink canvas is scrolled under half on screen while ink is still to come. A wall limit (last ink +
  1 s) and the 11 s ceiling end a stalled run. Scroll by itself does not end it. Measured 169-181 ms
  from the input to done (headless Chrome, one Windows machine).
- Does not play: Back/Forward and bfcache restores, `#` link arrivals other than `#top` (a reload
  drops the fragment and plays), reduced motion, forced colors, `?draw=off`, `?hero=photo`. A
  hidden or prerendered tab draws when first shown. A late engine (past 2.4 s on the veil's
  failsafe clock) leaves the reveal to the CSS failsafe (2.8-3.3 s) and draws nothing.
- Photo slow or failing: the develop waits for the decode (a late decode develops over max(900,
  2200 - lateness) ms; a failed request counts as decoded). `DECODE_CAP` 4500 ms: still not
  decoded, it develops anyway and hands the reveal back to the CSS (measured done about 5.4 s after
  t0). A photo that never decodes also means no window `load`, so the card drawings never start
  (as before).
- The settled hero equals 5b20926f's within 2 colour levels (0 pixels over 2 levels at 1440, 768
  and 390).
- Cards: unchanged; their gate opens at the last ink (now about 1.5-1.7 s after t0) or when the
  hero photo box is under half on screen.
- Known, kept: at T and P the last dimension lines, arrows and ground ticks draw onto an already
  readable photo for about the last 0.2 s; several pens visibly work at once at D; a few marks
  appear alone early (wheel-centre squares, the datum's start, the SAE logo on the bare nose top at
  T and P).
- Rebuild: `node tools/hero-pen/engine/build.cjs --page <dir> --base <a committed index.html>`;
  `--check index.html` exits 0 when the block is a fresh build. The old one-pen build needs `--r3`
  and can no longer reproduce 0e561624's page byte for byte (it inlines the drafting engine).
- Not verified on real phones, tablets or touch screens, Safari, Firefox, screen readers, slow or
  throttled networks, CPU throttling, real-time window drags, rotation or devicePixelRatio changes
  while drawing (headless Chrome on one Windows machine, device emulation).

## Site refresh batch 1: the homepage as a monograph · 2026-11-21

The owner asked on 2026-11-20: "继续优化我的网站，你可以大改美工，项目的描述可以适当加入细节，你可以到我的google drive找到大多数项目文件"
(keep improving the site; the visual design may change a lot; project descriptions may gain
detail from his Google Drive). Commit 5b20926f. These rules supersede, in the sections below:
the hero bottom row (`.hero-baseline` with the role line, "FROM THE WORKSHOP TO THE TRACK." and
the "Explore the work" cue), the CTA order (studio button filled, projects as a 14px text link),
the filled studio button in the nav, the mono uppercase kickers ("01 / SELECTED WORK"), the
section and cover notes, the separate "Showing n of 16" line, the card meta line above the
title, the circled CFD download icon, the leadership track photo, the studio "EXPLORE IN 3D"
chip, `data-reveal` on leadership, method and contact, `PENCIL` 0.3 (2026-11-09) and the
`?v=pen-20261110` / `?v=dtb-20261027` labels on `card-drawing-20261027.js` / `script.js`. The
photo, masks, feather, the hero pen (2026-11-10, unchanged), the wordmark, the skills strip box,
the card media boxes and every card drawing rule other than `PENCIL` stay. The owner has not
seen this; every choice is an agent decision he can change (details and the list of decisions:
`AGENT_HANDOFF.md`, 2026-11-21). The agent-written plan (B1 acceptance 2) asked for an owner
look at the halo stills before the push; the main loop pushed under the owner's standing push
authorization after the design verifier judged the end state by the owner's stated criteria (soft
natural gradient, no erased or masked look, car and driver clear, some real track kept, suspension
not cropped). He has not seen the stills yet; this is an agent decision he can change. Stills:
`../releases/site-refresh-20261120/impl/r2/verify-design-r1/halo/`.

- Sheets: `site-tokens-20261120.css` (colour and type tokens; Inter text, Inter Tight 600
  display, IBM Plex Mono only for case and section numbers and evidence tags) and
  `home-20261120.css`, after `white-home-20261011.css`; both `?v=refresh-20261120`.
- Running head: opaque white, 1px #d9dde1 hairline, 72px (60px at 720 and below), no blur.
  "KW" plus "Kefan Wu"; Projects, Approach, Contact, Resume, then "3D Studio" as a text link
  after a hairline divider. The current section has a 1px ink underline; no link is current
  over the hero, Leadership or the studio teaser.
- First screen: eyebrow "Mechanical engineering / Olin ’28" (Inter 500 15px); the name; directly
  under it "Leading 30 mechanical engineers" (600 24/32) and "Mechanical Lead · Olin Electric
  Motorsports" (500 16/24); then the tagline (19/28). Actions: "See the 16 projects ↓" filled,
  "Enter the 3D Studio" 48px outline, "Resume (PDF)" text link (its own row from 721px; on
  the buttons' row on tall tablets). No bottom row and no second scroll cue.
- Everything after the name sits in `.hero-lede`, whose height per layout band equals
  0e561624's tagline and CTA rows, so the name does not move. The imprint takes four lines at
  721-1100px, at 1101-1279px of 4:3 or taller and at aspect 27/20 or less from 1280px; tall tablets end the first screen 60px
  under the CTAs. The white halo now spans imprint and tagline and keeps off the car's nose
  (`hero-halo-20261024.cjs` passes 496/496 sizes); in forced colours from 721px the copy paints
  above the name with no halo.
- Skills strip: same box and motion; Inter 500 14px, sentence case.
- Openers: "01 Projects", "02 Leadership" (aside
  "30 engineers. One race car."), unnumbered "3D Studio" (aside "The interactive portfolio"),
  "03 How I work", "04 Let’s build something". Titles at 72/72 (44/44 on phones). No note between
  a heading and its content.
- Cards: 3 / 2 / 1 columns, media boxes unchanged. Hairline, hanging case number 01-16, title
  (Inter Tight 600 24/32), two-line meta (context, role), result; rows aligned by subgrid. Only
  real results are inked: 5° to about 1°, 23%, 19%, 2,206-point, about 400 lb, 33.6%. Javelin has an
  "In progress" tag; ansysCfd's download is the text link "Workflow (.zip)" in its meta.
  LineFollower is "Olin PIE · Two-person team". Nothing beside a title.
- Card waiting state: `PENCIL` 0.45 (was 0.3). Everything else from 2026-11-09 stays.
- Leadership: `assets/fsae-mk7-shop.webp` (Mk.7 in the paddock, native size) beside
  "Engineer the system. Enable the team.", the paragraph, the figures 30 and 4 ("Mechanical
  engineers", "Subteams"), the role path 2024 Engineer, 2025 Cockpit Lead, 2026 Mechanical Lead,
  and the Olin Electric Motorsports link.
- Studio teaser: the image and one outline "Enter the 3D Studio".
- How I work: the three photos over the three method columns (4:3), captions 15px with mono
  evidence tags; "Own the whole loop." at 72/72.
- Contact: "What’s next starts here.", the existing Summer 2027 sentence, then hairline rows for
  Email, Resume (filled button), LinkedIn and 3D Studio. Footer: one row, "© 2026 Kefan Wu ·
  Olin College of Engineering · Needham, MA" and "Back to top ↑".
- 404: the same running head, "404 · Page not found", "This page took a wrong turn.", and three
  numbered exits (Projects, Resume (PDF), Contact); status 404.
- Known, kept: in ordinary laptop windows such as 1366x657 and 1536x695 the Resume (PDF) link is
  below the fold, and at about 1366x625 both hero buttons are cut by the fold (0e561624 showed all
  three actions there); on phones the photo sits between the name and the imprint (160-187px apart). (The link arrows
  that wrapped alone onto their own line were removed on 2026-11-25.)
- Agent decisions to note: the CTA swap (projects button filled, studio outline) goes against the
  plan's default for owner question 1. The leadership photo `assets/fsae-mk7-shop.webp` is one
  354,772 B file with no srcset, up to about 290 KB more than 0e561624 on phones (lazy-loaded);
  to be fixed in the next batch.
- Not verified on real phones, Safari, Firefox, screen readers or throttled networks (headless
  Chrome on one Windows machine).

## Hero pen: the car drawn by one hand · 2026-11-10

The drawing described here (one pen, its strokes, order, timing and develop) was superseded on
2026-11-22 by the drafting hero (the section at the top). Its card gate, CSS backstops, late-engine
rule, cache label and git rules still hold.

The owner asked on 2026-11-06: "保留，确保每次刷新网站线稿动画也能加载，线稿要有出现的顺序，要像是有人画出来的一样，
封面在车的线稿可以更细节" (lines should appear in an order, as if a person draws them, and the
hero car's line drawing can be more detailed). Commit 0e561624. These rules supersede the hero
drawing items in the 2026-11-06 section below (the inline SVG, ink by 1.2 s, the develop at
1.05-2.05 s, the per-line retire, about 2.2 s in all, the 9.5 s CSS backstops) and the cards'
`HERO_CEIL` 3200 / `HERO_FINAL` 10000. The R1 refresh rules and the 2026-11-09 card rules stay.
The owner has not seen this; every choice here (duration, order, what is drawn, lettering only
at 1280 px and up, the kept defaults, the polish, the card gate, the fix-r2 rhythm and phone
rear tyre) is an agent decision he can change. Details: `AGENT_HANDOFF.md`, 2026-11-10. Films for review:
`../releases/hero-pen-20261110/films/` (before and after, 1440 and 390; the after films show
the final tree).

- One pen draws the car in `index.html` (inline data block plus inline engine, three canvases
  GUIDE / SHADE / INK in `.hero-draw-lines`; `hero-drawing-20261027.js` is no longer loaded).
  Every stroke starts after the previous one ends; same strokes and timing on every load.
- Every line lies on a real edge of the hero photo (`tools/hero-pen/out/strokes.json`, with
  provenance): traced, or recorded as a fit (the rims) or a convention (the three faint lay-in
  marks). The photo's pixels are never changed. Not drawn: hoop stalk, sponsor marks,
  Hoosier lettering, people's names, hatching, nose shadow, ground shadow under the nose,
  wheel crosshairs.
- Classes by page width: D >= 1280 px (87 strokes), T 768-1279 (44), P < 768 (36). Lettering
  "Olin College of Engineering" only at D. The rear-bay tubes are drawn at D and T; P draws
  only `rear-tube-level`, which ties the phone's rear tyre to a real frame tube.
- Order, from the first ink: 3 faint construction marks (0-316 ms; the long hop from the rear
  rim to the nose lifts 86 ms); 9 silhouette strokes at hand speed (346-1585 ms: nose, nose
  underside, rail, hoop arch, hoop column, brace, rear tyre, front tyre, helmet); form and detail
  (stripes, plates, rims, hoop structure, driver); then the side "219", and at D the lettering
  word by word and the nose-top "219" last. Pauses between these phases: 30, 78 and 50 ms.
- Timing: last ink / photo starts developing / photo in, ms from the first ink: D 4197 / 4297 /
  5297, T 2978 / 3078 / 4078, P 2919 / 3019 / 4019. The develop runs 1000 ms (the old develop
  model); the lines leave by layer. Then all drawing nodes go and `<html>` is class `js`. A
  window resize keeps the lines' fading opacity, and a device-pixel-ratio change lays the
  canvases out again at the new resolution.
- The pen starts on the first frame after first contentful paint and load + 140 ms, at most
  FCP + 300 ms. Under half the car on screen at that moment: quick photo reveal, no lines.
- Settles in about 165-175 ms (measured 163.9-174.5 ms) with no more ink: pointer down, touch,
  wheel, key (including a scrollbar press and scrolling keys), a class change on resize or
  rotation, the drawing under 50 % on screen, a lost canvas context. Scroll by itself does not settle it. A wall limit
  (last ink + 1 s) and an 11 s ceiling end a stalled run.
- Does not play: Back/Forward and bfcache restores, `#` link arrivals other than `#top`
  (a reload drops the fragment and plays), reduced motion, forced colors, `?draw=off`,
  `?hero=photo`. A hidden or prerendered tab draws when first shown. If the engine starts more
  than 2.4 s into the veil's failsafe clock (a slow load, for example Slow 3G), the CSS failsafe
  reveals the photo at 2.8-3.3 s and nothing is drawn. CSS backstops: veil and lines hidden at
  12 s if the engine dies mid-run (the veil's 12 s from its first style, the lines' 12 s from
  when they are shown; the engine's own 11 s ceiling starts at `begin()`).
- The settled hero equals 85467bca's within 2 colour levels (0 at 1440 and 1280; 1 level on
  5 device px at 768; 2 levels on 7 device px at 390).
- Cards wait for the hero until the earliest of: the last ink (`html.hero-draw-inked`), the hero
  ending, the hero photo box less than half on screen, or 12.5 s (`HERO_FINAL`). A card on
  screen may therefore draw while the photo develops. From 7.5 s (`HERO_CEIL`) a waiting card
  on screen shows its cover until the gate opens.
- Cache label `?v=pen-20261110` on `white-home-20261011.css` and `card-drawing-20261027.js`.
- `.gitattributes` keeps `tools/hero-pen/**` byte for byte (`-text`), because provenance records
  the files' exact bytes; `.gitignore` ignores `/tools/hero-pen/out/build/`.
- Not verified on real phones, Safari, Firefox, real slow networks, screen readers or a real
  move between monitors with different scaling (headless Chrome on one Windows machine, CDP
  throttling and emulation).

## Card drawings survive a fast scroll · 2026-11-09

The owner wrote on 2026-11-09: "现在还有一个问题就是，呃，如果我在手机或者电脑上下滑的太快，我的项目的线稿就不会显示出来，请修复一下。"
(scrolling down too fast on a phone or computer loses the project line drawings). These rules
supersede the card items in the 2026-11-06 and 2026-11-07 sections below (fast scroll settles a
card, loading only within about one screen, a card seen or near before decoding keeps its cover,
any press or key settles every card). The pencil state, the calm rule, the rewind and every
number here are agent decisions (main loop design, implementer and fixer), not the owner's; the
owner can change them. Details: `AGENT_HANDOFF.md`, 2026-11-09.

- A card that has not drawn yet waits in pencil: page-white paper over its cover with its own
  line drawing at 30 %. A waiting card is never a blank white box and never its cover.
- A waiting card draws (the same ink, develop and retire sequence, about 1.15 s) once at least
  25 % of it is on screen and the scroll is calm: no scroll event for 150 ms, or slower than one
  window height per second, clamped to 700-1000 px/s. Readable cards draw in grid order, 70 ms
  apart. Reading pace (measured at or below about 580 px/s) draws as before.
- Scroll speed never settles a card. A card that leaves the screen mid-draw goes back to pencil
  and draws again from the start when it is next readable and calm. A finished card stays
  finished for the page view. This holds for wheel, trackpad, keys, scrollbar drag, the `#work`
  smooth scroll and phone flings.
- What settles a card to its cover (about 160 ms): a mouse or pen press on that card, a real
  pointer move over it (hover), focus or a key inside it, a touch on its control that ends as a
  tap or a sideways slider drag (a touch the browser turns into a scroll does not count), a
  cover that fails to load, or a 6 s failsafe for a readable card that
  never gets a calm moment. Reduced motion, forced colors, data saver and a `back_forward` load
  show no drawing at all, and a line image that fails to load keeps that card's cover. A press
  or key elsewhere on the page does not.
- A card under 25 % on screen at rest stays in faint pencil. Cards on screen when the script
  starts keep their covers, and a card whose loaded cover was already seen keeps it until it has
  been off screen.
- All 15 line drawings load on every visit, nearest first, at most 4 at once, after the hero
  photos and the near covers. ansysCfd still has no drawing.
- Detail pages follow the same rule: the arrival waits in pencil until the stage is at least
  15 % on screen and the scroll is calm, rewinds to pencil if it leaves mid-draw, and is still
  rushed (about 200 ms) when the pinned story needs the stage.
- Unchanged from R1: every load and refresh plays, Back/Forward does not, the cards wait for
  the hero, no layout shift (CLS 0), text and cover elements untouched, hover frame-scrubbing
  after a card settles or draws.
- Not verified on real phones, real trackpads or mouse wheels, Safari, Firefox or real slow
  networks (headless Chrome on one Windows machine, CDP-synthesized input and throttling).
- A final independent review and regression sweep on the final tree passed
  (`../releases/cards-fast-scroll-20261109/verify-final-review/`, `verify-final-sweep/`): no
  correctness defect in the diff against 9af034df; hero-tests 33/33 and room-tests 243/243 with
  0 skipped; 60 loads with 0 errors, 0 failed requests and 0 overflow; homepage 15/15 cards drawn
  at all 6 widths with 0 blank frames; detail arrivals 48/48 settled.

## Every refresh plays · 2026-11-07

The owner asked on 2026-11-06: "我指的是每次刷新网站线稿动画都能重新加载" (every refresh must
replay the line drawing). These rules supersede the "once per tab session" and "repeat
visits in the tab" items in the 2026-11-06 section below; the drawings' look and timing are
unchanged. The scroll and Back/Forward rules, the saveData-only card gate and the reload
handling of `#` links are agent decisions (spec `../releases/hand-drawn-20261106/design/PEN_SPEC.md`
and the R1 fixers), not the owner's; the owner can change them. Details: `AGENT_HANDOFF.md`,
2026-11-07.

- Every load and every refresh plays the hero drawing and the card drawings. No
  sessionStorage key gates them any more (`kw-hero-drawn` and `kw-cards-drawn` are gone).
- A refresh lands at the top (`script#kw-scroll` sets `history.scrollRestoration='manual'`).
  A refresh of a `#` URL other than `#top` drops the fragment from the address bar
  (`replaceState`, query and history state kept) and lands at the top with the hero.
- Back/Forward does not replay: no hero and no card drawing on a `back_forward` load, and
  a bfcache restore keeps the settled hero and drawn cards, though cards not yet reached still
  draw once when first scrolled into view (as at HEAD 27af3682).
  Back restores the place the visitor left,
  including same-page Back/Forward after a `#` link click. Without the Navigation API (older
  Safari and Firefox) the page does this with URL keys, `click` and `popstate`; the manual mode
  stays, so a refresh still lands at the top (fix-r3, an agent decision).
- Arriving by a link on `/#contact`, `/#work` or `/#project-<key>` still lands on the target
  with no hero. An arrival held by a view transition (`__vtBoot.hold`: the wordmark or a home
  link from a detail page) lands at the top and plays the hero (fix-r3, an agent decision).
- A hidden or prerendered tab keeps the photo and starts the drawing on its first visible
  moment (`data-hero-pen=wait`, then `late`); the 4 s timer and CSS failsafes count from there.
- Scroll no longer ends the hero. Pointer, touch, wheel or key still settle it in about 160 ms.
- Cards: data saver is the only network gate (no `effectiveType` 3g test). Reduced motion and
  forced colors keep the covers. While the hero waits for a visible tab, the cards wait too.
- Not verified on real phones, Safari, Firefox or real slow networks (headless Chrome 156 on
  one Windows machine, emulated networks).

## Drawn, then built · 2026-11-06

Built under the owner's 2026-10-27 approval of the design ("I trust ur design, improve
both the main website and 3d website"); these rules supersede the matching items below.
The 50% morph threshold and the slow-connection line below are the release agent's
judgement under that approval; the owner has not reviewed them and can change them.

- Hero opening (`hero-drawing-20261027.js`, inline guard and SVG in `index.html`,
  rules in `white-home-20261011.css`): on the first visit per tab session the car
  is drawn by 1.2 s (28 traced strokes plus 2 wheel-centre marks, registered to the
  photo's live object-fit and object-position; the TSAL lamp outline only from
  768px). The photo develops through a page-white veil over 1.05–2.05 s. By about
  2.2 s every added node and class is gone, so the settled hero is the 10-26 hero.
  The clock starts just after first contentful paint is reported (held at most
  1.5 s). Trace only edges really visible in the photo; do not add hardware.
- Hero exits: pointer, wheel, scroll or key settles it in about 160 ms. No drawing
  under reduced motion, forced colors, a hidden tab, a `#` deep link, repeat visits
  in the tab or no CSS masks. Under 50% of the car on screen (phone landscape) the
  photo gets a 300ms reveal with no lines. CSS failsafes: veil gone by 3.3 s if the
  script never starts; lines and veil hidden at 9.5 s if it dies mid-sequence.
- Hero photo: its pixels, opacity, filter and fetch priority never change, and it
  stays the LCP. The drawing's veil is a separate element above it. The slow-load
  veil below stays off while the drawing owns the reveal (`html.hero-draw-own`) and
  takes the reveal back only if the photo has not decoded by the end of the decode
  hold or by a settle. Visits without the drawing use it as before.
- Project cards (`card-drawing-20261027.js`, loaded after window load): the first
  time a card arrives, its cover is a registered line drawing from
  `assets/editorial/lines-20261027/`. Lines wipe in over 0–600ms, the cover develops
  through white over 450–1050ms, lines retire over 600–1150ms, and all overlays are
  then removed. Once per card per tab session; cards entering together start 70ms
  apart. ansysCfd has no drawing and keeps its cover.
- Cards are never blanked for choreography: a card already on screen when the script
  starts keeps its cover, and so does a card that comes close before its drawing has
  decoded. Line images load only after both hero photo layers and every cover within
  about one screen (1000px at most) have finished. Data saver and connections reporting
  3g or slower keep today's cards, as do reduced motion and forced colors. No card draws
  alongside a slow hero. Hover, focus, click, key or a fast scroll settles a card in
  about 160ms; reading-pace scrolling does not.
- Leaving through a card: the page crossfades (old out 0–160ms, new in 80–240ms). The
  cover morphs into the detail stage (400ms) only when at least 50% of the stage lands
  on screen in a landscape window, so at common desktop sizes the forward path is a
  crossfade (no longer: since 2027-01-01 it plays there too, see the top of this file). Back restores the scroll position and morphs the stage into its card.
  Hard cut on a connection reporting 3g or slower, or a downlink under .7 Mbps.
- Per-URL QA switches, for viewing one page without the motion: `?draw=off`,
  `?hero=photo`, `?cards=static`, `?vt=off`, `?prefetch=off`.
  `?hero=draw` and `?cards=draw` replay, for review. They apply only to the URL that
  carries them: no link on the page keeps them, and a visitor without them gets the full
  release. They are not a rollback; the live-site rollback is in `AGENT_HANDOFF.md`,
  2026-11-06. `?draw=off` does not mark the hero as drawn, so going from such a URL to
  plain `index.html` plays the full drawing; that is expected.
- End state: homepage vs HEAD e42a05b4 differs by at most 2 levels at 8 sizes, the same
  ceiling as HEAD vs HEAD (single machine, headless Chrome, DPR 1). Real phones, Safari
  and Firefox are not verified. Details and limits: `AGENT_HANDOFF.md`, 2026-11-06.

## Aesthetic batch 1 · 2026-10-26

Owner-approved; these rules supersede the matching items below.

- Hero copy: `.hero-copy` is `width: fit-content` (max 38ch; 24ch at
  721–1279px; 22ch at 721–767px; 16px type at 721–739px). Optional line turns:
  `.hero-copy-turn` after "Race-car systems." (shown at 721–1279px) and
  `.hero-copy-split` after "Designed, built," (shown at 721–819px), so the
  longest line stays clear of the car's nose.
- Hero halo: `.hero-copy::before` is a white backdrop shaped by gradient masks
  with an exact reach on each side (`--halo-*` variables), plus an elliptical
  layer that rounds off the right side. It has no blur, so no straight edge or
  corner shows. The right fade is short (30px) beside the nose at 721–900px and
  on near-square windows. Opacity is .88 on phones and .72 from 721px. The h1
  paints above it. `tools/hero-tests/hero-halo-20261024.cjs` checks that no
  dark car pixel is lifted and that glyph contrast holds.
- `.hero-content` has `animation: none`; the name paints where it settles.
  The slow-load veil is unchanged. Short windows at 721–1279px (≤880px tall)
  tighten the hero rhythm.
- Hero actions: at ≤499px the studio button spans the column and the two text
  links share the row under it. From 500px the single row is kept.
- Card motion: leaving a playing card cuts straight to the frame-0 cover (no
  cross-fade ghost). Wheel scrubbing follows with a critically damped spring
  (omega 15, speed cap 1/0.6s): about 0.45s to settle after a flick, about 0.8s
  for a full sweep, and undecoded frames are never skipped. Range and detail
  seeks stay exact.
- Skill card: it first appears at its chip with a 160ms fade and 4px rise.
  Text and image swap together after the image decodes. The 14 images preload
  on the first fine-pointer entry or keyboard focus. An open card still follows
  to the next chip over 500ms.
- Scanner card: cover `assets/editorial/scanner-color-20261024/`; homepage
  frames come from `assets/exploded/manifest-white-20261024.json` and case
  pages from `manifest-detail-white-20261024.json`.

## Design-audit fixes · 2026-10-22

Owner-approved audit changes; these rules supersede older entries below.

- Hero: four new dated masks in `assets/hero-fsae-context-20261022/`, all
  continuous regions with no per-part outline: `context-mask.svg` above 1140px
  wide (σL60/σB50); `context-mask-band.png`, a hull-shaped halo, at 721–1140px
  (background layer .9, no filter); `context-mask-soft.svg` for tall tablets
  (721–1100px wide, ≥900px tall; σL100/σB90); `context-mask-compact.svg` at
  ≤720px (σL100/σB30). Both protected regions keep alpha 255 and photo pixels
  are unchanged. Elsewhere the background layer is .82 opacity / .97
  saturation. A page-white veil over `.hero-media` lifts over 450ms on slow
  first loads only (skipped for cached loads and reduced motion, 4s failsafe);
  the photo element itself is never hidden (first visits also have the
  drawing's veil, see 2026-11-06).
- Hero actions gain "Resume (PDF) ↗". From 721px up the two text links sit on
  a second row under the button; on near-square windows (≥1101px, aspect
  ≤5/4) the résumé link takes a third row, so every link stays on the white
  side of the fade. Short windows (≤760px tall, or ≥1101px and ≤880px tall)
  tighten the hero rhythm. The hero-role strong line is 18px (16px on phones,
  14px at ≤370px); phone hero padding-top is 76px. No availability line in the
  hero (owner, 2026-10-22); the #contact line stays.
- Cards: meta is "Context · Role" in 12px (11px at 1280–1439px and ≤370px),
  one line at ≥1280px and stacked below. javelin, brakeSim, carbonSeat,
  ansysCfd, lineFollower and education read "Individual project"; AURA reads
  "Mechanical Engineer". Titles are weight 600. Subtitles state only verified
  results (brakeSim "Design review: 23% less rotor mass, 19% less inertia.";
  seat "Designed and fabricated the Mk.7 driver seat."). Every card has
  `id="project-<key>"` with scroll-margin-top 104px (88px at ≤720px) so case
  pages can return to it; `#project-directory` uses the same offset. Covers
  gain a 1200w step (`assets/editorial/white-20261022/`). The download icon
  has a 44px hit box.
- AURA's cover and animation frames are reframed:
  `assets/editorial/aura-reframe-20261022/` (cover srcset and the case-page
  cover catalog) and `assets/exploded/aura-reframe-20261022/` (SD/HD frames,
  anchors). The homepage loads `assets/exploded/manifest-white-20261022.json`
  and case pages `manifest-detail-white-20261022.json`.
- A card scrubs on wheel only after the pointer has really moved onto it (or
  rested on it 350ms when the browser reports no movement); a card scrolling
  under a still cursor never holds the page, and at either end the rest of the
  gesture goes back to the page. Wheel travel is 380px per full scrub. Card
  label/hint are 11px; the slider focus ring is 2px #245cab.
- The grid section note names the real control: "Hover over a project and
  scroll to see it move." on fine pointers, "Drag a project’s slider to see it
  move." on touch (same `(hover: none), (pointer: coarse)` query as
  exploded.css); both read two lines. Section heads share one layout (title
  left, note right; stacked at ≤1100px); display heads track at -.035em, the
  contact head at -.01em so no glyph pairs touch.
- The leadership block moved from How I work to right after the project grid.
  Page order: Work → Leadership → Studio → How I work → Contact.
- Nav CTA reads "Enter the 3D Studio ↗" in Inter 13px; on tablets and coarse
  pointers it and the nav links are 44px tall. On wide screens the header
  aligns with the 1440px content edges. The skill card is square with no shadow
  or blur; the skill strip is one tab stop with arrow keys.
- No text in white-home CSS is below 11px; muted grey is #60666d. At ≤370px,
  mono labels keep 11px and trim letter-spacing instead; labels that still
  cannot fit break only at a "·" separator (nowrap phrase groups, `&nbsp;·`).
  Card subtitles keep number-unit pairs together ("300&nbsp;km/h").
- How I work: each column pins its link to the bottom so the three share a
  baseline. Footer links are 44px tall.
- Studio teaser: `assets/studio-teaser-20261022/studio-{800,1600}.webp`, a night
  capture from the live renderer (HUD hidden). The old `assets/studio-teaser.webp`
  stays published but unused by the homepage.
- How I work photos and the Mk.7 photo gain 800w/1200w variants in
  `assets/method-20261022/`. The U-joint photo is only 800w and is unchanged.
- Social preview: `assets/og/home-20261022.jpg` (1200×630 crop of the published
  hero photo, no retouching). 404.html is rebuilt in the white theme (headline
  Inter Tight 600, -0.03em).

## Preserve fine hardware from the original photo · 2026-10-13

The user's rear-suspension feedback supersedes the per-component silhouette
mask. That earlier SVG approximated narrow links, allowing real pixels outside
the traced shapes to fall into the faded background. Overall framing checks
did not catch this pixel-level detail loss.

The active foreground now reveals two overlapping continuous original-photo
zones covering the complete car and driver/cage context. It does not trace
parts or cut holes between them. The protected source regions stay fully opaque;
all original links, hardware, gaps and contact shadows there retain the original
photograph. Soft transitions occur outside these broad regions. No sharpening,
generated parts or raster photo edits are used. Source/crop/scale and the current
racetrack background settings remain unchanged.

The new immutable directory is `assets/hero-fsae-context-20261013/`; source hashes
and method are in provenance.json. The old immutable SVG remains stored but is
not used by the homepage. Never restore its per-part tracing or edit either
published mask in place. Pixel checks,3× detail comparison, layouts and exact
release/restore records: `../.codex/hero-detail-preservation-20261013/`.

## Clearer track / gentler white transition · 2026-10-13

The latest request makes track context stronger while keeping the whole real
car/person. Background opacity .78 and saturation .94 retain more natural
road/grass color. A broad seven-stop fade keeps the scene clear near the car
and eases into white across a longer distance. No subject crop, scale, camera
position, mask path or source pixels change. Complete subject bounds were checked
at320/430/768/1024/1280/1920px. Evidence/release/restore:
`../.codex/hero-track-natural-20261013/`.

## Retained racetrack context · 2026-10-13

Latest user feedback keeps more of the real track. Background opacity is now
.52 with saturation .78 and a broader soft radial reveal, retaining readable
asphalt texture and a little grass around the car. It still fades into white
near the name/page edges. Subject colors, source photograph, immutable mask,
responsive placement and all interactions are unchanged. Exact verification
and restoration evidence: `../.codex/hero-track-context-20261013/`.

## Real race-car hero composition · 2026-10-13

The user clarified the abrupt cover means the homepage race-car photo and
approved preserving the clear subject while fading background context. The
hero now layers two copies of the same existing responsive photograph. An
alpha-only SVG reveals the real car/driver with its original color and contrast;
the background alone receives a gentle radial fade and reduced saturation.
The subject keeps the helmet, roll hoop, suspension gaps, tires and original
contact shadow. No image-generation or invented vehicle geometry is used.

Both images share absolute sizing, source/srcset/sizes and object-position.
The SVG mask uses the same cover scale and position through one responsive
CSS variable. The foreground is decorative/aria-hidden; the original image
supplies alt text and high-priority loading. Equal URLs share browser caching.
Mask support enables the new composition; unsupported browsers retain a
single-photo fallback. The scene has no runtime JS or new animation loop.

Phone composition preserves the full vehicle and driver in a shallow transparent
field, positioned close to the name. Its background fades to white without
a photographic band. Tablet framing keeps the car clear of the text/buttons.
The original16-project gallery, fine range controls,14 skills, case data and
3D return stay unchanged.

Source hashes/method: `assets/hero-fsae-20261013/provenance.json`. The three
original hero WebPs are byte-identical to47757cec. Only the small vector mask
is a new visual asset; its dated directory receives immutable caching. Use a
fresh version path for future mask edits after publication. Audit screenshots,
responsive measurements, exact deployment and restoration chain:
`../.codex/hero-fusion-20261013/`.

## Current presentation: original16-project gallery

The user's later feedback supersedes the featured-three presentation below.
The homepage again opens directly into the original16-project grid with its
original metadata/summary sizes. No extra featured section or featured script
is loaded. The original Vine framing is restored. Title-side decorative arrows
are removed; full-card links and downloads remain usable.
Gallery range controls retain native keyboard/scroll/touch semantics with a
2px neutral track,8px thumb and44px transparent input target. Focus is visible
inside the media boundary. Cover pixels, model poses, scientific figures and
case data are unchanged. Hero refinements, top skills and real process photos
from the previous update remain. Verification/release/backup evidence is in
`../.codex/gallery-refinement-20261012/`.

## Previous featured presentation (superseded)

The user approved all three recommendations from the October 12 aesthetic
review, including publication. This continues the white portfolio at6d7bd303.

- Hero auxiliary text uses a clearer, consistent scale and spacing. The real
  race-car photograph, white fade, large name and top skills cards are retained.
- Steering, Vine Robot and LiDAR Scanner receive a larger featured presentation
  before the complete16-project directory. `featured-work-20261012.js` reads
  existing directory media/body nodes; it has no second content catalog. Keep
  it before `exploded.js` so it clones only original covers and content.
- The Approach section adds three photographs from the existing project galleries.
  The images keep their full aspect ratios, original pixels and colors.

## Sources of the newly displayed material

| Existing asset | Existing source | New caption |
| --- | --- | --- |
| `assets/linkedin-u-joint.webp` | `project-data.js`: steering.gallery[0]; case-study-data.js: fabricated hardware | Machined steering hardware |
| `assets/vine-body-3partition.webp` | `project-data.js`: vineRobot.gallery[0] | Vine robot on the test bench |
| `assets/material-bending-fixture.webp` | `project-data.js`: materialTest.gallery[6] | Bamboo bending test |

The first photo shows finished hardware installed in the chassis, not machining
in progress. The Vine caption identifies the physical prototype without
assigning it a pressure value or reinforcement revision. The bending photo
shows a physical test without adding a numerical result. These are existing
public photos, not newly published private documents. No project outcomes,
roles, scientific figures or engineering records have been rewritten.

## Motion and maintenance

Featured hosts used `.featured-project.case-animation-host`. The existing offline preview loader
now registers by host element so two presentations of one project have their
own controls. It retains one manifest, original asset URLs, interaction-only
loading, three concurrent requests and the160MiB decoded-memory limit.

Every model field uses the complete640:427 source aspect ratio with `contain`.
Vine uses the same1.12 scale and5.2% horizontal shift on poster and frames.
Conservative projected part masks from every animation pose leave its transformed
geometry inside x23.7–76.2% and y12.7–87.3%. Those source masks are at
`assets/exploded/white-20261011/anchors.json`; preserve the full motion envelope
when changing scale. Do not apply an independent cover zoom. Current models,
materials, cover/start poses, immutable frames and live detail motion are unchanged.

Main and3D details continue to use the same case-study data and renderer. The
complete engineering archive and retained-room return are preserved. Regression
tests: `node --test tools/readability-tests/featured-hosts.test.mjs` and
`node tools/readability-tests/verify.mjs`. Browser and exact release/online/backup
evidence is recorded outside the public repository in `../.codex/aesthetic-20261012/`.
