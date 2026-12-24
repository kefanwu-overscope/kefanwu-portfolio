// guides-20261222, the rules behind three layouts (the Chrome half is tools/hero-tests/plot-figures.test.cjs, the list of
// chapters is in tools/readability-tests/verify.mjs):
// - a plot up to about 1.5 times as wide as high stands beside its text, from the width at which its small print shows;
// - the two brake plots slide sideways on upright phones, without taking the page's scrolling or pinch zoom, and at rest
//   the screen's edge always cuts something, so neither passes for the whole picture;
// - the resume reader's phone bar is two rows of a grid, so the zoom cannot fall out of it onto the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const text = (file) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = text('case-study.css'), script = text('case-study.js'), studio = text('experience.css');
const block = (source, start) => { const at = source.indexOf(start); assert(at >= 0 && source.indexOf(start, at + 1) < 0, start); return source.slice(at, source.indexOf('\n}', at)); };
const beside = block(css, '@media (min-width: 1280px) {'), slide = block(css, '@media screen and (max-width: 700px) and (orientation: portrait) {');

test('Plots stand beside their text only from 1280 px up, and only one block says so', () => {
  const columns = /grid-template-columns: var\(--columns\); gap: var\(--column-gap\);/;
  assert.match(css, new RegExp(`\\n\\.chapter \\{ --columns: [^;]+; --column-gap: [^;]+; display: grid; ${columns.source}`));
  assert.match(beside, new RegExp(`\\.chapter\\.chapter-beside \\{ ${columns.source} \\}`), 'the photo chapters\' own columns, not a copy');
  assert.equal(css.split('chapter-beside').length, beside.split('chapter-beside').length, 'nothing outside the block');
  assert.equal(css.split('chapter-slide').length, slide.split('chapter-slide').length);
  assert.match(script, /ratio <= 1\.5 \? ' chapter-beside' : ratio > 1\.9 \? ' chapter-slide' : ''/);
});

test('Beside its text and sliding, a plot carries its "+" and caption the same way, and there the "+" is the button', () => {
  const carried = (rules, name) => rules.split('\n').filter((line) => /--media-padding|figcaption|evidence-type|\.image-affordance/.test(line)).map((line) => line.replaceAll(name, 'X'));
  assert.equal(carried(beside, 'chapter-beside').length, 4);
  assert.deepEqual(carried(beside, 'chapter-beside'), carried(slide, 'chapter-slide'));
  assert.match(css, /\nbutton\.image-affordance::after \{ content: ""; position: absolute; inset: -12px; \}/, '20 px inside its border, 12 more all round');
  assert.match(script, /\(slides \|\| layout\.includes\('chapter-beside'\) \? plotFigure : imageButton\)/);
  assert.match(script, /: picture\(image\)\}\n\s*<button type="button" class="image-affordance" data-image=/, 'a button of its own, not a part drawn outside the picture\'s button, and clear of the part that slides');
});

test('A sliding plot leaves the page and the pinch alone, and the edge of a phone cuts it where its next part starts', () => {
  assert.match(slide, /\.plot-strip \{[^}]*overflow: auto hidden; overscroll-behavior-x: contain; \}/);
  assert.doesNotMatch(css, /\.plot-strip[^{]*\{[^}]*(touch-action|scroll-snap|scrollbar-width: none)/);
  assert.doesNotMatch(script, /\.plot-strip'\)[^;]*addEventListener\('(touch|pointer|wheel)/);
  assert.match(slide, /\.plot-strip img \{ width: calc\(\(100vw - var\(--gutter\)\) \/ var\(--cut\)\); max-width: 740px; \}/);
  assert.match(slide, /@media \(max-width: 368px\) \{ \.plot-strip-graphs img \{ width: 740px; \} \}/, 'or the edge cuts the first graph');
  assert.match(slide, /@media \(min-width: 561px\) \{ \.plot-strip-map img \{ width: 100%; \} \}/, 'or the whole map fits, with its scale');
  // Every plot that slides says where (which plots do is pinned in tools/readability-tests/verify.mjs).
  assert.deepEqual([...script.matchAll(/'(assets\/[^']+)': \{ kind: '(\w+)', cut: ([\d.]+) \}/g)].map((m) => m.slice(1)), [['assets/brake-dr-20261005/slide32-image3.png', 'graphs', '0.536'], ['assets/brake-figures-20261005/fatigue-damage.png', 'map', '0.8']]);
  assert.match(script, /setPanRegion\(target, target\.scrollWidth > target\.clientWidth \+ 1 &&/, 'a named region only while it slides');
});

test('The resume reader\'s bar on upright phones is as high as its two rows, and the page starts under it', () => {
  const bar = block(studio, '@media (max-width: 479px) {');
  const [, first, second] = /grid-template: (\d+)px (\d+)px \/ auto auto 1fr;/.exec(bar), [, height] = /height: (\d+)px; padding: 6px 10px 5px;/.exec(bar);
  const gap = Number(/\.exp-sheet__toolbar \{[^}]*gap: (\d+)px;/.exec(studio)[1]);
  assert.equal(Number(first) + Number(second) + gap + 6 + 5 + 1, Number(height), 'rows, gap, padding and the rule under the bar');
  assert.match(bar, new RegExp(`__viewport \\{ top: ${height}px; \\}`));
  for (const [part, area] of [['close', '1 / 3'], ['views', '2 / 1 / auto / span 2'], ['zoom', '2 / 3']]) assert(bar.includes(`.exp-sheet__${part} { grid-area: ${area};`), part);
  assert.doesNotMatch(studio, /__toolbar[^{]*\{[^}]*flex-wrap: wrap/);
});
