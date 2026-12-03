// hover-20261203: the homepage cards' model animations play on a mouse rest or a finger press-and-hold
// (exploded.js), and no card ever takes the wheel or a touch scroll, except a touch whose hold is already
// playing (hold-20261203). Source-level pins; the behaviour itself is exercised in Chrome by
// tools/hero-tests/card-preview.test.cjs. (Line ends: the regexes accept LF or CRLF, so a CRLF checkout passes.)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const source = read('exploded.js');
const constant = (name) => {
  const m = source.match(new RegExp(`const ${name} = ([0-9.]+(?: \\* [0-9.]+)*);`));
  assert.ok(m, name);
  return m[1].split(' * ').reduce((a, b) => a * Number(b), 1);
};

test('No card takes the wheel; the only non-passive listener is the touchmove a playing hold cancels', () => {
  assert.doesNotMatch(source, /addEventListener\(\s*["']wheel["']/, 'no wheel listener anywhere');
  assert.doesNotMatch(source, /onWheel|WHEEL_DISTANCE|wheelStream|deltaY/, 'the wheel scrubbing is gone');
  assert.doesNotMatch(source, /addEventListener\(\s*["']touchstart["']/, 'no touchstart listener');
  // hold-20261203: one touchmove listener per homepage card, non-passive, cancelling only a playing hold's single-finger move.
  assert.equal([...source.matchAll(/addEventListener\(\s*["']touchmove["']/g)].length, 1, 'one touchmove listener');
  assert.equal([...source.matchAll(/passive:\s*false/g)].length, 1, 'one non-passive listener');
  assert.match(source, /card\.addEventListener\("touchmove", \(event\) => \{\r?\n\s+if \(press && press\.fired && press\.state === state && event\.cancelable && event\.touches\.length === 1\) event\.preventDefault\(\);\r?\n\s+\}, \{ passive: false \}\);/);
  // The only preventDefault calls: the context menu, drag and selection during a press, the click a released hold
  // makes, and a playing hold's touchmove.
  const prevented = [...source.matchAll(/preventDefault\(\)/g)].length;
  assert.equal(prevented, 3, `three preventDefault sites (found ${prevented})`);
  assert.match(source, /for \(const type of \["contextmenu", "dragstart", "selectstart"\]\)/);
  // Before the hold plays, a move past PRESS_SLOP still ends the press (a swipe scrolls).
  assert.match(source, /if \(press && event\.pointerId === press\.id && !press\.fired\r?\n\s+&& Math\.hypot\(event\.clientX - press\.x, event\.clientY - press\.y\) > PRESS_SLOP\) endPress\(event, "move"\);/);
});

test('Rest and press timings stay in their chosen ranges', () => {
  const dwell = constant('DWELL_MS'), press = constant('PRESS_MS'), slop = constant('PRESS_SLOP');
  assert.ok(dwell >= 150 && dwell <= 250, `DWELL_MS ${dwell}`);
  assert.ok(press >= 350 && press <= 450, `PRESS_MS ${press}`);
  assert.ok(slop > 0 && slop <= 12, `PRESS_SLOP ${slop}`);
  assert.ok(constant('PRESS_WARM_MS') < press);
  assert.ok(constant('SCROLL_REST_MS') >= 2 * dwell, 'a still cursor waits longer than a moved one');
  assert.ok(constant('REST_RADIUS') > 0);
  assert.equal(constant('PLAY_FPS'), 40);
  // The loader's limits are untouched.
  assert.equal(constant('LOAD_CONCURRENCY'), 3);
  assert.equal(constant('DECODED_MEMORY_LIMIT'), 160 * 1024 * 1024);
});

test('A mouse rest waits out the scroll rest; keyboard focus keeps the play; the cursor is forgotten on pagehide and hidden', () => {
  const dwell = source.slice(source.indexOf('  function startDwell('), source.indexOf('  function cancelDwell('));
  assert.match(dwell, /const quiet = performance\.now\(\) - lastScrollTime;\r?\n\s+if \(quiet < SCROLL_REST_MS\) \{ state\.dwellTimer = setTimeout\(fire, SCROLL_REST_MS - quiet\); return; \}/);
  const rest = source.slice(source.indexOf('  function restAfterScroll('), source.indexOf('  // ---- touch press-and-hold'));
  assert.match(rest, /active\.owner === "focus"/);
  assert.match(rest, /other\.dwellHow === "focus"/);
  assert.match(source, /const forgetPointer = \(\) => \{\r?\n\s+pointerClient = null;\r?\n\s+if \(restTimer\) clearTimeout\(restTimer\);\r?\n\s+restTimer = 0;/);
  assert.match(source, /addEventListener\("pagehide", \(\) => \{\r?\n\s+endPress\(null, "pagehide"\);\r?\n\s+forgetPointer\(\);/);
  assert.match(source, /if \(document\.hidden\) \{ endPress\(null, "hidden"\); forgetPointer\(\);/);
});

test('No "Scroll to" wording is left for the cards; the hint slot is hidden on the homepage', () => {
  assert.doesNotMatch(source, /Scroll to|Scroll forward|Scroll through/);
  assert.doesNotMatch(source, /dataset\.hint/);
  const home = read('home-20261120.css');
  assert.match(home, /\.white-home \.card-explode-controls::before \{ display: none; \}/);
});

test('A press on a card picture suppresses the callout, selection and drag only while it is down', () => {
  const home = read('home-20261120.css');
  const rule = home.match(/\.white-home \.project-card\.is-explode-pressing,\s*\.white-home \.project-card\.is-explode-pressing \* \{([^}]*)\}/);
  assert.ok(rule, 'the is-explode-pressing rule');
  // (Without the transparent tap highlight Chrome's phone emulation flashed a light-blue box over the card when a hold was released.)
  for (const decl of ['-webkit-touch-callout: none', '-webkit-user-select: none', 'user-select: none', '-webkit-user-drag: none',
    '-webkit-tap-highlight-color: transparent']) assert.ok(rule[1].includes(decl), decl);
  assert.match(source, /classList\.add\("is-explode-pressing"\)/);
  assert.match(source, /classList\.remove\("is-explode-pressing"\)/);
  // No other stylesheet suppresses them on the cards for good.
  for (const f of ['exploded.css', 'white-home-20261011.css', 'styles.css', 'editorial.css']) assert.doesNotMatch(read(f), /touch-callout/, f);
});

test('Detail pages keep their scroll-driven seek: the external branch returns before any homepage listener', () => {
  const setup = source.slice(source.indexOf('  function setupCard(card, config)'), source.indexOf('  // A touch on a card\'s picture'));
  const external = setup.indexOf('if (state.external) {');
  const ret = setup.indexOf('return;', external);
  assert.ok(external > 0 && ret > external);
  for (const homepageOnly of ['"pointerenter"', '"pointerleave"', '"touchmove"', 'startDwell', 'state.link?.addEventListener']) {
    assert.ok(setup.indexOf(homepageOnly) > ret, `${homepageOnly} comes after the external return`);
  }
  assert.match(setup, /activate\(state, 'scroll'\);\r?\n\s+if \(active === state\) setProgress\(state, value\);/);
  // Leaving the homepage puts its cards (never a detail host) back on the cover before the view-transition snapshot.
  assert.match(source, /addEventListener\("pageswap", \(\) => \{\r?\n\s+endPress\(null, "pageswap"\);\r?\n\s+states\.forEach\(\(state\) => \{ if \(!state\.external\) resetState\(state, true\); \}\);/);
});
