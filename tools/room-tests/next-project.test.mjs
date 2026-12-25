// polish-20261222: the last block of every project page shows the next project's existing cover beside its name.
// The whole block is one link; the page's contact links sit below a rule, outside it. The Chrome half is
// tools/hero-tests/next-project.test.cjs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const site = new URL('../../', import.meta.url);
const text = (path) => readFileSync(new URL(path, site), 'utf8');
const renderer = text('case-study.js'), css = text('case-study.css');
const context = vm.createContext({ window: {} });
vm.runInContext(text('case-study-data.js'), context);
const cases = context.window.caseStudyData, keys = Object.keys(cases);
// (a project whose tour has a cover of its own, TOUR_COVERS, shows it here from the day its homepage card does, NEW_CARDS)
assert.match(renderer, /const tourCover = \(name\) => \(name === key \? Boolean\(tourKey\) : NEW_CARDS\.includes\(name\)\) && has\(TOUR_COVERS, name\);/);
const files = vm.runInNewContext(`${renderer.match(/const (?:TOUR_COVERS|NEW_CARDS) = .*?;/g).join(' ')} const tourCover = (name) => NEW_CARDS.includes(name) && name in TOUR_COVERS; (${/const coverFiles = (\(key\) => \{[\s\S]*?\n  \});/.exec(renderer)[1]})`);
const block = /<section class="next-section"[\s\S]*?<\/section>/.exec(renderer)[0];

test('The fifteen next links make one loop, the two pages outside the list lead into it, and every next cover is on disk at all four widths', () => {
  const seen = [];
  for (let key = keys[0]; !seen.includes(key); key = cases[key].next) seen.push(key);
  assert.equal(seen.length, 15);
  assert.deepEqual(seen.map((key) => cases[key].number), seen.map((_, i) => String(i + 1).padStart(2, '0')), 'The loop runs in case order');
  // Off the homepage since 2026-12-24 and 2026-12-25 (owner): no number, no page leads to them, and their own link starts the loop.
  assert.deepEqual(keys.filter((key) => !seen.includes(key)).sort(), ['ansysCfd', 'formlabs']);
  for (const key of ['ansysCfd', 'formlabs']) { assert.equal(cases[key].number, undefined); assert.equal(cases[key].next, seen[0]); }
  assert.equal(cases[seen.at(-1)].next, seen[0], 'The last project leads back to the first');
  for (const key of keys) {
    const { src, srcset } = files(key);
    const candidates = srcset.split(', ').map((entry) => entry.split(' '));
    assert.deepEqual(candidates.map(([, width]) => width), ['480w', '960w', '1200w', '1800w']);
    for (const [url, width] of candidates) { assert(url.endsWith(`/${key}-wide-${parseInt(width, 10)}.webp`)); assert(existsSync(new URL(url, site)), url); }
    assert.equal(src, candidates.at(-1)[0]);
  }
  assert.match(renderer, /const cover = \{ \.\.\.editorial\.cover, \.\.\.coverFiles\(key\) \};\s*const nextCover = coverFiles\(nextKey\);/, 'The page and its last block read the same cover files');
});

test('The block is one link around the name and the cover; contact links and the studio stay outside, with no arrow', () => {
  const link = /<a class="next-link"[\s\S]*?<\/a>/.exec(block)[0];
  assert.equal((link.match(/<a /g) || []).length, 1);
  for (const part of ['class="next-name"', 'class="next-cover"', 'Next case / ']) assert(link.includes(part), part);
  assert.doesNotMatch(link, /[→↗➔]|next-arrow|kw-arrow/);
  assert(block.indexOf('class="case-contact"') > block.indexOf(link) + link.length);
  assert.match(css, /\.case-contact \{[^}]*border-top: 1px solid var\(--line\)/, 'A rule above the contact links');
  assert.doesNotMatch(css, /next-arrow/);
  // The page transition pairs a homepage card with a project stage: neither name belongs to this picture.
  assert.doesNotMatch(link, /case-animation-host|card-media|data-project|view-transition/);
});

test('Two covers with a small, low model are drawn larger and centred, and the file asked for follows the zoom', () => {
  const frames = vm.runInNewContext(`(${/const nextFrame = (\{[^;]*\})\[nextKey\];/.exec(renderer)[1]})`);
  assert.deepEqual(Object.keys(frames), ['education']);
  for (const [zoom, x, y] of Object.values(frames)) assert(zoom > 1 && zoom < 2 && Math.abs(x - .5) < .05 && y > .55 && y < .75);
  assert.match(block, /sizes="\(max-width: 700px\) calc\(\$\{nextZoom\} \* \(100vw - 40px\)\), calc\(\$\{nextZoom\} \* min\(44vw, 620px\)\)"/);
  assert.match(css, /\.next-cover img \{[^}]*transform: scale\(var\(--next-zoom, 1\)\) translate\(var\(--next-x, 0%\), var\(--next-y, 0%\)\); \}/);
  assert.match(css, /\.next-cover \{[^}]*overflow: hidden; \}/, 'only the box shows');
});

test('The cover loads late, holds its place, and leaves without a broken-picture message', () => {
  const image = /<img [^>]*>/.exec(block)[0];
  assert.match(image, /loading="lazy"/); assert.match(image, /decoding="async"/); assert.match(image, /alt=""/);
  assert.match(image, /width="1800" height="1200"/); assert.match(css, /\.next-cover \{[^}]*aspect-ratio: 3 \/ 2/);
  const handler = /root\.addEventListener\('error', [\s\S]*?\}, true\);/.exec(renderer)[0];
  assert(handler.indexOf("closest('.next-cover').remove()") < handler.indexOf('Open original.') && handler.includes("closest('.next-cover').remove()"));
});
