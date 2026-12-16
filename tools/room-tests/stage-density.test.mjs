// sharp-20261214: the live detail stages that are not a model tour draw at the screen's density
// (project-stage-density-20261214.js, wired by project-case-3d.js), and the cover's sizes match the
// stage it is drawn on (case-study.js and the head preload of both detail pages). The Chrome side is
// tools/hero-tests/stage-density.test.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  stagePixelRatio, previousPixelRatio, lowMemoryDevice, createSlowFrameWatch,
  MEGAPIXEL_BUDGET, PHONE_CAP, LOW_MEMORY_CAP, SLOW_FRAME_MS, SLOW_FRAME_SAMPLES,
} from '../../project-stage-density-20261214.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
// The tour rule, read from its module (which imports three.js, so it is not imported here).
const renderSource = await read('project-model-tour-render-20261217.js');
const tourPixelRatio = Function(`${/export (function tourPixelRatio[\s\S]*?\r?\n\})\r?\n/.exec(renderSource)[1]}; return tourPixelRatio;`)();
const near = (a, b, tolerance = 1e-9, label = '') => assert(Math.abs(a - b) <= tolerance, `${label} ${a} vs ${b}`);

test('Phones draw at their density up to 2, DPR 1 desktops supersample 2x, all within about 6 MP', () => {
  // A 390 x 656 phone stage (the portrait story), DPR 3 and 2, tier low (coarse pointer).
  near(stagePixelRatio({ devicePixelRatio: 3, width: 390, height: 656, tier: 'low' }), PHONE_CAP);
  near(stagePixelRatio({ devicePixelRatio: 2, width: 390, height: 656, tier: 'low' }), 2);
  near(stagePixelRatio({ devicePixelRatio: 2.625, width: 412, height: 700, tier: 'low' }), 2);
  // 1425 x 745 desktop stage: DPR 1 → 2 (4.25 MP), DPR 2 → 2 (as before), DPR 3 → 2 (as before).
  near(stagePixelRatio({ devicePixelRatio: 1, width: 1425, height: 745, tier: 'high' }), 2);
  near(stagePixelRatio({ devicePixelRatio: 2, width: 1425, height: 745, tier: 'high' }), 2);
  near(stagePixelRatio({ devicePixelRatio: 3, width: 1425, height: 745, tier: 'high' }), 2);
  // DPR 1.25 laptop: 2.5 wanted, the budget holds a large stage under 6 MP.
  const r = stagePixelRatio({ devicePixelRatio: 1.25, width: 1900, height: 1000, tier: 'high' });
  near(r, Math.sqrt(MEGAPIXEL_BUDGET / (1900 * 1000)));
  assert(r * r * 1900 * 1000 <= MEGAPIXEL_BUDGET + 1);
  // Never below the inspector's old caps (a huge DPR 2 stage keeps 2 even over the budget).
  for (const tier of ['low', 'high']) for (const dpr of [0.75, 1, 1.25, 1.5, 2, 2.625, 3, 4]) for (const [w, h] of [[320, 400], [390, 656], [768, 900], [1425, 745], [2560, 1300], [3800, 2000]]) {
    const value = stagePixelRatio({ devicePixelRatio: dpr, width: w, height: h, tier });
    assert(value >= previousPixelRatio({ devicePixelRatio: dpr, tier }) - 1e-12, `${tier} ${dpr} ${w}x${h}`);
    assert(value <= Math.max(previousPixelRatio({ devicePixelRatio: dpr, tier }), 2 * Math.max(1, dpr)) + 1e-12);
    if (dpr >= 1.5) assert(value <= Math.max(PHONE_CAP, previousPixelRatio({ devicePixelRatio: dpr, tier })) + 1e-12, 'high-density screens are capped at 2');
    const budgetOk = value * value * w * h <= MEGAPIXEL_BUDGET + 1 || value === previousPixelRatio({ devicePixelRatio: dpr, tier });
    assert(budgetOk, `budget ${tier} ${dpr} ${w}x${h}`);
  }
});

test('A device reporting 2 GB or less caps at 1.5; one step down returns the old caps', () => {
  assert.equal(lowMemoryDevice({ deviceMemory: 2 }), true);
  assert.equal(lowMemoryDevice({ deviceMemory: 4 }), false);
  assert.equal(lowMemoryDevice({}), false, 'Safari and Firefox report nothing: no cap');
  near(stagePixelRatio({ devicePixelRatio: 3, width: 390, height: 656, tier: 'low' }, { lowMemory: true }), LOW_MEMORY_CAP);
  near(stagePixelRatio({ devicePixelRatio: 1, width: 1425, height: 745, tier: 'high' }, { lowMemory: true }), 1.5);
  near(stagePixelRatio({ devicePixelRatio: 3, width: 390, height: 656, tier: 'low' }, { slow: true }), 1.25);
  near(stagePixelRatio({ devicePixelRatio: 1, width: 1425, height: 745, tier: 'high' }, { slow: true }), 1);
  near(stagePixelRatio({ devicePixelRatio: 2, width: 1425, height: 745, tier: 'high' }, { slow: true }), 2);
});

test('The slow-frame watch trips once on a sustained median over 50 ms, never on a normal or briefly stalled stage', () => {
  assert.equal(SLOW_FRAME_MS, 50); assert.equal(SLOW_FRAME_SAMPLES, 30);
  const run = (delays) => {
    let clock = 0, trips = 0; const queue = [];
    const watch = createSlowFrameWatch({ onSlow: () => trips++, now: () => clock, requestFrame: (cb) => queue.push(cb) });
    for (const delay of delays) { watch.frame(); watch.frame(); /* the second is ignored while one waits */ clock += delay; queue.shift()?.(); }
    return { trips, watch };
  };
  assert.equal(run(Array(300).fill(16.7)).trips, 0, '60 Hz');
  assert.equal(run(Array(300).fill(33.3)).trips, 0, '30 Hz (low-power mode)');
  // Long tasks now and then (model decode, a layout): the median holds.
  assert.equal(run(Array.from({ length: 300 }, (_, i) => i % 3 === 0 ? 400 : 16.7)).trips, 0);
  assert.equal(run(Array.from({ length: 300 }, (_, i) => i < 10 ? 900 : 16.7)).trips, 0, 'a slow start (a third of the window)');
  assert.equal(run(Array(300).fill(5000)).trips, 0, 'a hidden tab (over 1 s) is not a sample');
  const slow = run(Array(29).fill(80));
  assert.equal(slow.trips, 0, 'fewer than 30 samples never trip');
  const tripped = run(Array(200).fill(80));
  assert.equal(tripped.trips, 1, 'trips once');
  assert.equal(tripped.watch.tripped, true);
  assert.equal(tripped.watch.stats().samples, 30, 'and stops sampling');
});

test('project-case-3d.js: tours keep tourPixelRatio, the framed studio view keeps the caps, every other stage uses stagePixelRatio', async () => {
  const controller = await read('project-case-3d.js');
  assert.match(controller, /^import \{ stagePixelRatio, lowMemoryDevice, createSlowFrameWatch \} from '\.\/project-stage-density-20261214\.js';$/m);
  assert.ok(controller.includes("const inStudioFrame = window.parent !== window && /[?&]studioFrame=1(?:&|$)/.test(window.location?.search || '');"));
  assert.match(controller, /const screenDensity = !tourMode && !inStudioFrame;/);
  assert.match(controller, /let pixelRatio = null;\r?\n      if \(tourMode\) \{/);
  assert.match(controller, /pixelRatio = tourPixelRatio;\r?\n      \}\r?\n      if \(screenDensity\) \{/);
  assert.match(controller, /pixelRatio = \(input\) => stagePixelRatio\(input, \{ lowMemory, slow: densitySlow \}\);/);
  assert.match(controller, /canvas\.dispatchEvent\(new CustomEvent\('studio-view-crop'\)\)/, 'a step down re-reads the resolution through the inspector\'s resize');
  assert.match(controller, /onFrame: \(\{ progress: applied \}\) => \{\r?\n          if \(current\(\)\) densityWatch\?\.frame\(\);/);
  // The tour rule is untouched and differs from the stage rule only on DPR 3 screens (3 vs 2).
  near(tourPixelRatio({ devicePixelRatio: 3, width: 390, height: 480 }), 3);
  near(stagePixelRatio({ devicePixelRatio: 3, width: 390, height: 480, tier: 'low' }), 2);
  // The inspector itself is unchanged (its default is the old caps; the offline render tools use it).
  const inspector = await read('studio-inspector.js');
  assert.match(inspector, /renderer\.setPixelRatio\(ratio > 0 \? ratio : Math\.min\(window\.devicePixelRatio \|\| 1, tier === 'low' \? 1\.25 : 2\)\);/);
  // One specifier for each changed module on both pages.
  for (const page of ['case-study.html', 'project-3d.html']) {
    const html = await read(page);
    assert.match(html, /<script defer fetchpriority="high" src="case-study\.js\?v=navigator-20261215"><\/script>/, page);
    assert.match(html, /<script type="module" src="project-case-3d\.js\?v=navigator-20261215"><\/script>/, page);
    assert.doesNotMatch(html, /project-stage-density/, `${page}: the module loads only through project-case-3d.js`);
  }
});
