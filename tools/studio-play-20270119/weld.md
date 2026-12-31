# weld: TIG MASTER

Rules `play/20270203/weld-core.js`, places `weld-place.js`, scene `weld.js`, puddle and bead `weld-shade.js` and `weld-work.js`, torch and arc `weld-tools.js`, bench `weld-booth.js`, hands, list
and section cut `weld-controls.js`, sound `weld-sound.js`. Tests: `weld-core.test.mjs`, `weld-place.test.mjs`, `weld-browser.cjs` (real keys, mouse, three fingers), `weld-keys.mjs` (a player at a keyboard).

It is a game. The pieces are practice pieces of our own; no number is a setting, a size, a material or a result of the project.

## What it asks

Seven pieces, each with its thickness as on a drawing. One steady current is right for each, and **nothing says which**: the machine shows its amperes, the puddle shows the rest. Scraps of the same
thickness may be welded as long as one likes (N: a new scrap, Enter: the piece itself); the dial stays where it was left. The first piece has no rod: heat and speed first, then three things at once.
After the piece a shop's inspection: look, section cut, bend. It says what was found, never what to set.

| piece | thickness, mm | right current by the rules (near, middle, far end), A | 1 A for 0.001 in of the thinner one, A |
|---|---|---|---|
| Outside corner, no rod | 2 to 2 | 80, 83, 83 | 79 |
| Butt joint | 3 to 3 | 126, 131, 132 | 118 |
| Lap joint | 2 to 2 | 101, 103, 103 | 79 |
| Thick T-joint | 6 to 6 | 210, 230, 245 | 236 |
| Tube on plate | 2 to 4 | 120, 123, 122 | 79 |
| Thin on thick | 1.5 to 6 | 120, 121, 121 | 59 |
| Thin butt joint | 1 to 1 | 39, 42, 42 | 39 |

(At a practised pace; a plate that goes on behind the joint draws heat both ways, so the fillets want more.) One current held still from end to end passes on every piece; a third less or more never does.
Do not put this table, a band, a mark, a colour, a word or a sound of it into the game: `weld-browser.cjs silent` compares the dial letter by letter. (The second layer of the music used to open while the
puddle was right: a hint too. It follows the way along the piece now.)

## How the puddle tells it

| | puddle | bead |
|---|---|---|
| cold | small, slow to form, humped; the rod freezes to the steel | lumps, not run in |
| right | forms in about 2 s, about three times a thin sheet wide, wets both sides, a crisp bright rim | even ripples |
| hot | wide and long, forms at once, hangs through | wide and flat, broad heat colours |
| too fast | narrow, drawn out to a long tail | thin, undercut |
| too slow | wide and round | wide; sheet falls through |

Amperes make the size of the arc and of the puddle and the length of its tail; pace makes its slimness.

## Where it comes from

- **Rule of thumb** of 1 A for 0.001 in (about 40 A a mm), less than that in thicker steel, and a puddle of the wanted size within about 3 s: [Welding Tips and Tricks](https://weldmongerstore.com/blogs/weldingtipsandtricks/one-page-tig-plan-rules-of-thumb), [TIG calculator](https://mig-welding.co.uk/tig-calculator.htm). The rules reach 300 A.
- **What goes wrong from what** (fast: undercut, not fused; slow or too much current: burn-through; little current: not fused): [Welders Visual Inspection Handbook](https://hii.com/wp-content/uploads/2025/06/Welders_Visual_Inspection_Handbook-2013_WEB.pdf), [Miller, ten common TIG problems](https://millerwelds.com/resources/article-library/ten-common-tig-problems-a-visual-guide).
- **Current and speed shape the puddle**: [OSTI 392220](https://www.osti.gov/biblio/392220). That a puddle on thick steel is as long as its heat and not as its speed follows from Rosenthal's point source, T = Q / (2 pi k r) behind the arc; we worked that out, no source above says it.
- **Textbook, round figures for plain steel**: conductivity, heat held and of melting, melting range, loss to the air, the share of the arc's power that goes into the work.
- **Chosen for play**: bead widths and how far from them passes, how long metal stays wet, `TAIL`, the 72 mm seam, dabs, limits for holes, the score, the rest of the plate that keeps the current steady (`REST`). The heat colours leave out the purple of real steel: the arcade shows no violet.

## Hands

Keyboard: Left goes on, Right back, Up and Down across, W and S the current (a touch is 3 %), Space strikes and feeds. An arrow key pushes a hand that has weight (`KEYS`): held it gathers pace, let go it runs out in half a second,
so an even beat of presses is an even pace. Mouse: the torch goes with the hand's movement, wheel the current, click strikes and feeds. Glass: right thumb the torch, left thumb the rod, a fader.

## Players that are numbers

`player()` gets only `seen()`: the puddle's visible measures, 0.28 to 0.6 s late and with an error, and the thickness on the drawing; every piece begins at the same place of the dial (60 A). The test throws if it
looks at anything else, and it still passes when the dial's figures lie. Passed of 5: good 5 on every piece; middling 5, thin on thick 4; poor 4, 2, 1, 3, 0, 0, 1 in the list's order. With keys, 3 tries each: good and middling
nearly all, thin on thick about half. This says that the puddle holds enough to go by. It says nothing about how it feels.
