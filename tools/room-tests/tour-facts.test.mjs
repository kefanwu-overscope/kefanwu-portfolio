// The three facts (My role / Result / Status) on a model-tour page (case-study.js TOUR_PROJECTS: every
// project with a tour, both detail pages): not in the tour's first screen but their own block right after
// the tour section, in larger type; the first-screen sizing gives their height to the stage and leaves any
// height the stage cannot take (past its cap) as space above them, so they start at the fold. Pages
// without a tour (and ?story=classic) keep the facts in their hero, as before. Source checks plus the
// sizing function run in a VM (the Chrome side is tools/hero-tests/tour-facts.test.cjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const source = fs.readFileSync(new URL('case-study.js', root), 'utf8');
const css = fs.readFileSync(new URL('project-model-tour-20261221.css', root), 'utf8');
const FACTS = '<dl class="case-summary" aria-label="Case study in 30 seconds">${summaryRows}</dl>';
const TOUR_FACTS = FACTS.replace('class="case-summary"', 'class="case-summary case-tour-facts"');
const slice = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a + 1); assert.ok(a >= 0 && b > a, `${from} .. ${to}`); return source.slice(a, b); };

test('A tour page renders the facts once, as their own block after the tour section, inside the tour layout', () => {
  const first = slice('  function tourFirstScreen()', '  // Sizes the tour');
  const hero = first.slice(first.indexOf('<section class="case-hero case-tour-hero"'), first.indexOf('<section class="case-tour"'));
  assert.ok(hero.length > 100);
  assert.ok(!hero.includes('case-summary'), 'no facts in the tour hero');
  assert.equal(first.split('case-summary').length - 1, 1, 'one facts list');
  const tourEnd = first.indexOf('<ol class="tour-beats"'), facts = first.indexOf(TOUR_FACTS), close = first.lastIndexOf('</div>`;');
  assert.ok(tourEnd > 0 && facts > tourEnd && first.indexOf('</section>', tourEnd) < facts && facts < close, 'after the tour section, before the first screen closes');
  // Every tour project gets it: the tour layout is chosen by tourKey (any TOUR_PROJECTS entry, not ?story=classic).
  assert.match(source, /const tourKey = has\(TOUR_PROJECTS, key\) && new URLSearchParams\(location\.search\)\.get\('story'\) !== 'classic' \? key : null;/);
  assert.match(source, /\$\{tourKey \? tourFirstScreen\(\) : `<section class="case-hero wrap"/);
});

test('Pages without a tour (and ?story=classic) keep the facts in their hero, unchanged', () => {
  const classic = slice('${tourKey ? tourFirstScreen() : `<section class="case-hero wrap"', '<section class="case-motion-story"');
  assert.ok(/ {6}<\/nav>\r?\n {6}<dl class="case-summary" aria-label="Case study in 30 seconds">/.test(classic) && /<\/dl>\r?\n {4}<\/section>\s*$/.test(classic), 'the hero ends with the facts, after its links, as before');
  assert.equal(classic.split(FACTS).length - 1, 1);
  assert.ok(!classic.includes('case-tour-facts'));
});

// The sizing function, run against a model of the first screen: the hero above the stage ends at `top`,
// the tour section is the stage plus its controls (`below`).
function layout({ width, height, top = 200, below = 44, stage = 400, words = null, solid = false, live = true }) {
  const fn = slice('  function layoutTour()', '  root.innerHTML');
  const vars = {}, stageStyle = {};
  const stageH = () => (vars['--tour-stage-h'] ? parseFloat(vars['--tour-stage-h']) : stage);
  const stageEl = { getBoundingClientRect: () => ({ left: 0, width, height: stageH(), top, bottom: top + stageH() }), style: { setProperty: (k, v) => { stageStyle[k] = v; } }, dataset: {} };
  const tourEl = { getBoundingClientRect: () => ({ top, bottom: top + stageH() + below }) };
  const caption = words && { getBoundingClientRect: () => ({ left: words[0], right: words[1], width: words[1] - words[0] }) };
  const first = { querySelector: (s) => (s === '.tour-stage' ? stageEl : s === '.case-tour' ? tourEl : s === '.tour-caption' ? caption : null), style: { setProperty: (k, v) => { vars[k] = v; } } };
  const events = [];
  const context = { root: { querySelector: (s) => (s === '.case-tour-first' ? first : null) }, innerWidth: width, innerHeight: height, window: { scrollY: 0, dispatchEvent: (e) => events.push(e.type) },
    CustomEvent: class { constructor(type) { this.type = type; } }, tourHomeFit: () => ({ s: 1, tx: 0, ty: 0 }), tourInfo: { solid }, tourLive: live, TOUR_FOOTPRINT: { x0: .3, x1: .7 }, console, Math };
  vm.createContext(context);
  vm.runInContext(`${fn}\nlayoutTour();`, context);
  return { stage: parseFloat(vars['--tour-stage-h']), space: parseFloat(vars['--tour-facts-space']), events, fit: stageEl.dataset.tourFit, cover: stageStyle['--tour-fit'] };
}

test('The stage takes the height the facts used to hold; the facts start at the fold', () => {
  // 1440x900: hero to 200 px, 44 px of controls, 14 px margin.
  const desk = layout({ width: 1440, height: 900 });
  assert.deepEqual([desk.stage, desk.space], [900 - 14 - 200 - 44, 14]);
  assert.deepEqual(desk.events, ['case-tour-layout']);
  // A phone (narrow): 10 px margin.
  const phone = layout({ width: 390, height: 844, top: 150, below: 152 });
  assert.deepEqual([phone.stage, phone.space], [844 - 10 - 150 - 152, 10]);
  // Past the cap (a 2560x1600 desktop, a 1024x1366 portrait tablet) the stage stops and the rest stays as space above the facts.
  const big = layout({ width: 2560, height: 1600 });
  assert.deepEqual([big.stage, big.space], [960, 1600 - (200 + 960 + 44)]);
  const tall = layout({ width: 1024, height: 1366, top: 160, below: 152 });
  assert.deepEqual([tall.stage, tall.space], [720, 1366 - (160 + 720 + 152)]);
  // Too short a screen: the stage keeps its floor and nothing is added (the first screen already overflows).
  const short = layout({ width: 320, height: 568, top: 150, below: 222 });
  assert.deepEqual([short.stage, short.space], [250, 0]);
  // The sizing no longer reads the facts.
  assert.ok(!slice('  function layoutTour()', '  root.innerHTML').includes('case-summary'));
});

// guides-20261222: at frame 0 the vine robot fills its footprint, and in a window nearly as high as wide it stood under the last step's words.
test('A model that fills its footprint goes right as far as the words need, cover and live model alike; no other window or tour changes', () => {
  // 960x1000: stage 960 by 742 px, so the model's 40% of the 3:2 cover is 384 px wide, 288 to 672.
  const at = (extra) => { const { fit, cover } = layout({ width: 960, height: 1000, ...extra }); assert.equal(cover, `translate(${fit.split(' ')[1]}px, 0px) scale(1)`, 'one framing for cover, drawing and model'); return Number(fit.split(' ')[1]); };
  assert.equal(at({ words: [36, 330], solid: true }), 50, '8 px past the words');
  assert.equal(at({ words: [36, 280], solid: true }), 0, 'words that end 8 px before the model move nothing');
  assert.equal(at({ words: [36, 330] }), 0, 'nor a tour whose model leaves its corners empty (steering)');
  assert.equal(at({ words: [0, 0], solid: true }), 0, 'nor words that are not shown');
  assert.equal(at({ words: [36, 330], solid: true, live: false }), 0, 'nor a page where no tour runs (no WebGL): its cover stays in the middle');
  assert.equal(at({ words: [0, 890], solid: true, width: 890 }), 0, 'nor words under the picture');
  assert.match(source, /vineRobot: \{[^\n]*solid: true \}/); assert.doesNotMatch(source, /steering: \{ id:[^\n]*solid/);
});

test('The facts block is set in larger type (desktop body 18-20 px, phones 17 px; labels as everywhere on the page), from its fold space', () => {
  const rule = (selector) => { const i = css.indexOf(`${selector} {`); assert.ok(i >= 0, selector); return css.slice(i, css.indexOf('}', i)); };
  const at = css.indexOf('@media (max-width: 899px), (max-aspect-ratio: 4/5) {');
  const desk = css.slice(0, at), narrow = css.slice(at, css.indexOf('\n}', at));
  const deskRule = (s) => { const i = desk.indexOf(`${s} {`); assert.ok(i >= 0, s); return desk.slice(i, desk.indexOf('}', i)); };
  const narrowRule = (s) => { const i = narrow.indexOf(`${s} {`); assert.ok(i >= 0, s); return narrow.slice(i, narrow.indexOf('}', i)); };
  assert.match(deskRule('.case-tour-first > .case-tour-facts'), /grid-row: 4;.*margin-top: var\(--tour-facts-space, 14px\)/);
  assert.match(deskRule('.case-tour-first > .case-tour-facts dd'), /font-size: clamp\(18px, 1\.35vw, 20px\)/);
  assert.match(narrowRule('.case-tour-first > .case-tour-facts dd'), /font-size: 17px/);
  for (const rules of [deskRule, narrowRule]) assert.doesNotMatch(rules('.case-tour-first > .case-tour-facts dt'), /font|color|letter-spacing/, 'the label takes the page\'s one label rule (13 and 12 px capitals until guides-20261222)');
  assert.match(narrowRule('.case-tour-first > .case-tour-facts > div'), /display: block/);
  assert.ok(!css.includes('.case-tour-hero .case-summary'), 'no rules left for facts inside the tour hero');
  assert.ok(rule('.case-tour-first').includes('--tour-stage-h: clamp(340px, calc(100svh - var(--header-height) - 280px), 960px)'));
});
