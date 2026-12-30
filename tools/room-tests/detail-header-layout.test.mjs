// The project pages' header, tab icon and layout sheet (case-study.html, project-3d.html):
// - on wide windows the header is the homepage's: 72 px, 16 px name, 32 px square ink mark; it stands on this
//   page's own column (.wrap), so the mark is over the titles' left edge and Resume over the figures' right edge.
//   Phones keep one row, 60 px as on the homepage. Every offset that is a sum with the header's height follows it.
// - the page margins are the homepage's: 64 px, 36 px to 1100 px, 20 px on phones (guides-20261222; 56 and 22 px before).
// - one tab icon, drawn from that mark, on all five pages.
// - detail-layout-20261222.css is linked last and names nothing of a first screen or the scroll story
//   (what it matches in the rendered pages is checked in tools/hero-tests/detail-header-layout.test.cjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
const text = (file) => fs.readFileSync(new URL(file, root), 'utf8').replace(/\r\n/g, '\n');
const bytes = (file) => fs.readFileSync(new URL(file, root));
const css = text('case-study.css'), story = text('project-motion-story.css'), home = text('home-20261120.css'), tokens = text('site-tokens-20261120.css');
const one = (source, pattern) => { const found = [...source.matchAll(new RegExp(pattern, 'g'))]; assert.equal(found.length, 1, String(pattern)); return found[0][1]; };
const PHONE = css.slice(css.indexOf('@media (max-width: 700px) {'));
const HEADER = Number(one(css, /:root \{[^}]*--gutter: 64px;[^}]*--header-height: (\d+)px/));

test('The wide header takes the homepage\'s height, name and mark on this page\'s column; the phone keeps its one row', () => {
  assert.equal(HEADER, 72);
  assert.match(home, /\.site-header\.kw-rh:not\(\.is-scrolled\) \{\n  min-height: 72px;/, 'the homepage\'s own height');
  assert.match(css, /\.site-nav \{[^}]*min-height: calc\(var\(--header-height\) - 1px\); \}/, 'the row plus its 1px rule is the header');
  assert.match(css, /\.wordmark \{[^}]*gap: 12px; min-height: 44px; color: #111316; font: 600 16px\/20px "Inter"/);
  // The left and right edges are the page's own column: .wrap, with no rule that moves the row off it.
  assert.match(css, /\.wrap \{ width: calc\(100% - var\(--gutter\) \* 2\); max-width: 1440px; margin-inline: auto; \}/);
  for (const page of ['case-study.html', 'project-3d.html']) assert.match(text(page), /<nav class="site-nav wrap" /, page);
  for (const [rule] of css.matchAll(/[^{}]*\.site-nav \{[^}]*\}/g)) assert.doesNotMatch(rule, /(?:padding|margin)-inline|padding:|margin:|width:(?! 100%)/, rule);
  // The two buttons: the header's link type, square like the mark.
  assert.match(css, /@media \(min-width: 701px\) \{\n  \.nav-links \{[^}]*font: 500 15px\/20px[^}]*\}\n  \.nav-back, \.nav-studio \{ font-size: 14px; font-weight: 500; \}/);
  assert.doesNotMatch(css.match(/\n\.nav-back, \.nav-studio \{[^}]*\}/)[0], /radius/, 'square');
  assert.match(PHONE, /\.site-nav \{ gap: 12px; padding-block: 6px; \}/, 'the row\'s height stays the header\'s less its rule');
  assert.match(PHONE, /\.brand-name \{ display: none; \}/);
});

test('The page margins and the phone header are the homepage\'s', () => {
  const bar = String.raw`\.site-header\.kw-rh:not\(\.is-scrolled\) \{`;
  const wide = one(home, `${bar}\\n  min-height: 72px;[^}]*padding: 0 max\\((\\d+)px`), tablet = one(home, `${bar} padding-inline: (\\d+)px; \\}`);
  const phone = one(home, `${bar} min-height: 60px; padding: 0 (\\d+)px; \\}`);
  assert.deepEqual([wide, tablet, phone], ['64', '36', '20']);
  assert.ok(css.includes(`  --gutter: ${wide}px;`) && css.includes(`\n@media (max-width: 1100px) { :root { --gutter: ${tablet}px; } }\n`));
  assert.ok(PHONE.includes(`:root { --gutter: ${phone}px; --header-height: 60px; }`));
});

test('Every offset that contains the header\'s height follows it', () => {
  const CHAPTER_BAR = 51, GAP = 12;               // the bar's 49px links and two rules; the room above a heading
  const padding = Number(one(css, /html \{ scroll-behavior: smooth; scroll-padding-top: (\d+)px/));
  assert.equal(padding, HEADER + CHAPTER_BAR + GAP);
  assert.match(css, /\.chapter-nav \{ position: sticky; top: var\(--header-height\)/);
  assert.match(css, /\.case-loading \{[^}]*calc\(100vh - var\(--header-height\)\)/);
  assert.equal(Number(one(story, /\.case-motion-story \{ --story-top:(\d+)px;/)), HEADER, 'the story\'s default before its script measures the header');
  assert.equal(Number(one(story, /\.case-motion-story \{ --story-top[^}]*scroll-margin-top:calc\(var\(--story-top\) - (\d+)px\)/)), padding, '#motion lands with the stage under the header');
  // Phones: the same two sums with their own header, bar (no top rule on its 48px links) and room. #motion was 44px off there until guides-20261222.
  const phoneHeader = Number(one(PHONE, /--header-height: (\d+)px/)), phonePadding = Number(one(PHONE, /html \{ scroll-padding-top: (\d+)px/));
  assert.equal(phonePadding, phoneHeader + 49 + 10);
  const narrow = story.slice(story.indexOf('@media(max-width:700px)'));
  assert.equal(Number(one(narrow, /\.case-motion-story \{ scroll-margin-top:calc\(var\(--story-top\) - (\d+)px\)/)), phonePadding);
  assert.match(text('project-motion-story.js'), new RegExp(`getBoundingClientRect\\(\\)\\.height \\|\\| ${HEADER};`));
  // The story cover's sizes: the pin is the window less the header (470px at least), its figure 36 + 42px less, 3:2.
  const pin = Number(one(story, /\n\.case-motion-pin \{[^}]*min-height:(\d+)px/)), inset = 36 + 42;
  assert.match(story, /inset:36px 0 42px/);
  const sizes = `(max-aspect-ratio: 4/5) 150vw, (max-height: ${HEADER + pin}px) min(100vw, ${1.5 * (pin - inset)}px), min(100vw, calc(150vh - ${1.5 * (HEADER + inset)}px))`;
  for (const file of ['case-study.js', 'case-study.html', 'project-3d.html']) assert.equal(text(file).split(sizes).length - 1, 1, `${file}: ${sizes}`);
});

test('A tour\'s first screen keeps the place it had under a 77px header', () => {
  const rule = one(css, /@media \(min-width: 701px\) \{ (\.case-tour-first \{[^}]*\}) \}/);
  const [, height, pad] = /--header-height: (\d+)px; padding-top: (\d+)px;/.exec(rule);
  assert.equal(Number(height), 77); assert.equal(HEADER + Number(pad), 77);
});

test('All five pages carry the same tab icon, the hexagon with the K, and the same mark in their header', () => {
  const links = [
    ['icon', 'icon-kw-20261230.ico', 'sizes="16x16 32x32 48x48"'], ['icon', 'icon-kw-20261230.svg', 'type="image/svg+xml"'], ['apple-touch-icon', 'apple-touch-icon-20261230.png', ''],
  ];
  for (const page of ['index.html', '404.html', 'case-study.html', 'project-3d.html', 'experience.html']) {
    const html = text(page), prefix = page === '404.html' ? '/' : '';    // the 404 page is served at any depth
    const found = [...html.matchAll(/<link rel="((?:apple-touch-)?icon)" href="([^"]+)"([^>]*?) ?\/?>/g)].map(([, rel, href, rest]) => [rel, href, rest.trim()]);
    assert.deepEqual(found, links.map(([rel, href, rest]) => [rel, prefix + href, rest]), page);
  }
  const svg = text('icon-kw-20261230.svg');
  assert.match(svg, /viewBox="0 0 64 64"/); const shapes = (s) => [...s.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g)].map((m) => m.slice(1)), [[ink, hexagon], [paper, letter]] = shapes(svg); assert.deepEqual([ink, paper], ['#111316', '#fff']);
  assert.doesNotMatch(svg, /<text|font-|stroke=|rx=|<rect/, 'two outlines and no square: a tab icon cannot load the site\'s font');
  // In the header: the link's own colour, and the letter in the page's ground (Canvas: white, near-black in the studio's dark scheme, the reader's own ground in forced colours).
  for (const page of ['index.html', '404.html', 'case-study.html', 'project-3d.html']) {
    const html = text(page), marks = [...html.matchAll(/<svg class="brand-hex"[\s\S]*?<\/svg>/g)].map(([m]) => m); assert.equal(marks.length, 1, page); assert.doesNotMatch(html, /class="brand-mark"/, page);
    assert.deepEqual(shapes(marks[0]), [['currentColor', hexagon], ['Canvas', letter]], page); assert.match(marks[0], /width="28" height="32" viewBox="4 0 56 64" aria-hidden="true"/, page); assert.doesNotMatch(marks[0], /color-scheme:dark/, page);
  }
  // Project Arcade has no header: the same two outlines stand in its white loading picture.
  assert.deepEqual(shapes(/<div class="arcade-loader">[\s\S]*?<\/svg>/.exec(text('experience.html'))[0]), [['#0b1118', hexagon], ['#fff', letter]]);
  const ico = bytes('icon-kw-20261230.ico');
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)], [0, 1, 3]);
  const png = (data) => { assert.equal(data.toString('latin1', 1, 4), 'PNG'); return [data.readUInt32BE(16), data.readUInt32BE(20)]; };
  for (const [i, size] of [16, 32, 48].entries()) {
    const entry = 6 + i * 16;
    assert.equal(ico[entry], size); assert.deepEqual(png(ico.subarray(ico.readUInt32LE(entry + 12))), [size, size]);
  }
  assert.deepEqual(png(bytes('apple-touch-icon-20261230.png')), [180, 180]);
});

test('The layout sheet is linked last on both detail pages and stays below the model', () => {
  const file = 'detail-layout-20261222.css';
  for (const page of ['case-study.html', 'project-3d.html']) {
    const sheets = [...text(page).matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map((m) => m[1]);
    assert.equal(sheets.at(-1), file, page); assert.equal(sheets.filter((s) => s === file).length, 1);
  }
  const rules = text(file).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(rules, /\.case-hero|\.case-tour|\.tour-|\.case-motion|\.motion-|\.case-summary|\.hero-|\.site-(?:header|nav)|:root|--gutter/);
  assert.doesNotMatch(rules, /!important/);
  for (const [query] of rules.matchAll(/@media[^{]*/g)) assert.match(query, /^@media screen/, 'print keeps its own rules');
});
