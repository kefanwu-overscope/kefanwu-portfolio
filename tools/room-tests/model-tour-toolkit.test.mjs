// The further tools a guided tour may use (project-model-tour-toolkit-20261223.js; the manual: tools/model-tour/TOOLKIT-20261223.md),
// in numbers: their rules, the room they take, what they add to a tour's words and checks, and that no tour on the site has them
// unless its own module asks. The tours checked here are the manual's own small one and those the site has (the AURA module's, the cooling module's and the Mk.7 seat's: marks). A figure's,
// a chart's, a tint's and a copy's rules in a tour are for the first tour that shows one; in Chrome: tools/hero-tests/model-tour-aura.test.cjs and model-tour-jacket.test.cjs.
//   node --test tools/room-tests/model-tour-toolkit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as kit from '../../project-model-tour-toolkit-20261223.js';
import { buildTimeline, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';

const read = (name) => fs.readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
// The manual's starting tour, as it is printed there.
const MANUAL = read('tools/model-tour/TOOLKIT-20261223.md').replace(/\r\n/g, '\n').match(/```js\n(\/\/ project-model-tour-[\s\S]*?)```/)[1];
const { TOUR: START } = await import(`data:text/javascript,${encodeURIComponent(MANUAL.replace("'./project-model-tour-toolkit-20261223.js'", `'${new URL('../../project-model-tour-toolkit-20261223.js', import.meta.url)}'`))}`);
// Every tour on the site with tools.
const TOURS = {};
for (const [key, file] of Object.entries(TOUR_MODULES)) { const { TOUR } = await import(`../../${file.replace('./', '')}`); if (TOUR.toolkit) TOURS[key] = TOUR; }
const near = (a, b, by = 1e-6) => [a].flat().forEach((v, i) => assert(Math.abs(v - [b].flat()[i]) < by, `${a} is not ${b}`));
const WIDE = { caption: 330, captionX: 64, gap: 50, gutter: 56, y: 24, height: 592 };

test('the tools are opt-in: only a tour that asks for them loads them', () => {
  assert.deepEqual(Object.keys(TOURS), ['steering', 'aura', 'jacket', 'seat', 'carbonSeat', 'javelin', 'scanner', 'materialTest', 'brakeSim', 'lineFollower', 'pool', 'education', 'telecaster', 'ftc']);
  for (const file of Object.values(TOUR_MODULES)) if (/project-model-tour-toolkit/.test(read(file))) assert(/\btoolkit\b/.test(read(file)));
  for (const name of ['case-study.js', 'project-case-3d.js', 'case-study.html', 'project-3d.html', 'project-model-tour-20261221.js', 'project-model-tour-render-20261221.js']) {
    assert(!/(?:import|from|src=)[^;\n]*project-model-tour-toolkit/.test(read(name).replace(/<script type="importmap">.*?<\/script>/s, '')), `${name} loads the toolkit itself`);
  }
  assert(!/^\s*import /m.test(read('project-model-tour-toolkit-20261223.js')), 'the toolkit imports nothing');
  assert.deepEqual(Object.keys(kit.toolkit).sort(), ['conflicts', 'director', 'say', 'strings']);
});

test('a tour without tools keeps its words, its checks and its step list to the letter', async () => {
  for (const key of ['steering', 'vineRobot']) {
    const { TOUR } = await import(`../../project-model-tour-${key}-20261221.js`);
    if (TOUR.toolkit) continue;
    assert.deepEqual(stageStrings({ ...TOUR, toolkit: { strings: () => [], conflicts: () => [], say: () => [] } }), stageStrings(TOUR));
    assert.deepEqual(tourConflicts(buildTimeline(TOUR)), []);
  }
});

test('windows and values: a function of time alone, at rest at every key', () => {
  near(kit.drawnAt([1, 2], 0.5), 0); near(kit.drawnAt([1, 2], 1.5), 0.5); near(kit.drawnAt([1, 2], 3), 1); near(kit.drawnAt(undefined, 0), 1);
  near(kit.drawnAt([1, 2], 1.01, true), 1); near(kit.drawnAt([1, 2], 0.99, true), 0); // (reduced motion: whole or not there)
  near(kit.leftAt([1, 2], 1.5), 0.5); near(kit.leftAt(undefined, 9), 1);
  const keys = [[1, 0], [2, 10], [3, 10], [4, 4]];
  near([0, 1, 1.5, 2, 2.5, 3.5, 9].map((t) => kit.valueAt(keys, t)), [0, 0, 5, 10, 10, 7, 4]);
  for (const t of [1, 2, 4]) near((kit.valueAt(keys, t + 1e-4) - kit.valueAt(keys, t - 1e-4)) / 2e-4, 0, 1e-3);
});

test('an even colour: the ramp\'s own colours at its values, one colour at a time', () => {
  const ramp = ['#000000', '#ff0000', '#ffffff'];
  near(kit.rampColour(ramp, [0, 100], 50), [1, 0, 0]); near(kit.rampColour(ramp, [0, 100], 25), [0.5, 0, 0]); near(kit.rampColour(ramp, [0, 100], 400), [1, 1, 1]); near(kit.rampColour(['#336699'], [0, 1], 0.3), [0.2, 0.4, 0.6]);
  const tint = { ramp, range: [0, 10], value: [[1, 0], [2, 5]], cover: 0.8, draw: [1, 1.5], out: [4, 5] };
  near(kit.tintAt(tint, 3).colour, [1, 0, 0]); near(kit.tintAt(tint, 3).cover, 0.8); near(kit.tintAt(tint, 0.9).cover, 0); near(kit.tintAt(tint, 5).cover, 0);
});

test('lines and arcs', () => {
  near(kit.turned([1, 0, 0], [0, 0, 1], 90), [0, 1, 0]);
  const arc = kit.arcPoints([0, 0, 1], [2, 0, 1], [0, 0, 5], 90);
  near(arc.at(-1), [0, 2, 1]); for (const [x, y] of arc) near(Math.hypot(x, y), 2);
  const line = [[0, 0], [3, 0], [3, 1]];
  near(kit.firstPart(line, 0.5).at(-1), [2, 0]); assert.equal(kit.firstPart(line, 0.9).length, 3); assert.equal(kit.firstPart(line, 1), line); assert.deepEqual(kit.firstPart(line, 0), []);
});

test('the engine\'s own panels are its own', () => {
  assert.equal(kit.panelRoom({ camera: { panel: 'figures' }, overlays: [] }, { zone: WIDE, width: 1440, height: 640 }), null);
});

test('a closer look begins and ends with the whole figure', () => {
  const look = [[5, [0, 0.5], 2], [8.4, [0.5, 1], 2]];
  for (const t of [0, 3.9, 11.6, 20]) near(kit.lookAt(look, t), [0, 1]);
  near(kit.lookAt(look, 6), [0, 0.5]); near(kit.lookAt(look, 9), [0.5, 1]); near(kit.lookAt(undefined, 3), [0, 1]);
  for (let t = 0; t < 14; t += 0.05) { const [a, b] = kit.lookAt(look, t); assert(a >= 0 && b <= 1 && b - a >= 0.5 - 1e-9); }
});

test('a panel that takes the whole stage: white first, then the panel; the panel first, then the white', () => {
  const item = { draw: [1, 2], out: [5, 6] };
  for (let t = 0; t < 7; t += 0.01) { const { white, item: own } = kit.wholeAt(item, t), f = kit.drawnAt(own.draw, t) * kit.leftAt(own.out, t); if (f > 0.05) assert(white > 0.95, `at ${t}`); if (t < 1 || t > 6) assert.equal(white, 0); }
});

test('a still has the white and the panel on it from the same moment', () => {
  const item = { draw: [1, 2], out: [5, 6] };
  for (const t of [0.5, 0.99, 1, 1.2, 1.35, 3]) { const { white, item: own } = kit.wholeAt(item, t, true); assert.equal(white, kit.drawnAt(own.draw, t, true), `at ${t}`); assert.equal(white, t >= 1 ? 1 : 0, `at ${t}`); }
});

// (the tours of 2026-12-24 draw their charts and paste no picture; one that does is checked here)
test('each file a figure names is there, in the size it gives', () => {
  const size = (bytes) => { // (WebP, PNG and JPEG headers)
    if (bytes.toString('latin1', 1, 4) === 'PNG') return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    if (bytes.readUInt16BE(0) === 0xffd8) { let k = 2; while (!(bytes[k + 1] >= 0xc0 && bytes[k + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(bytes[k + 1]))) k += 2 + bytes.readUInt16BE(k + 2); return [bytes.readUInt16BE(k + 7), bytes.readUInt16BE(k + 5)]; }
    const kind = bytes.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
    if (kind === 'VP8L') { const b = bytes.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; }
    return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  };
  for (const [key, TOUR] of Object.entries(TOURS)) for (const beat of TOUR.beats) for (const item of beat.overlays || []) if (item.kind === 'figure') for (const own of [item, ...(item.phone?.src ? [{ ...item, ...item.phone }] : [])]) { assert.deepEqual(size(fs.readFileSync(new URL(`../../${own.src}`, import.meta.url))), [own.width, own.height], `${key}: ${own.src}`); }
});

test('a mark is drawn as the steering tour draws the same thing', () => {
  const css = read('project-model-tour-20261221.css'), render = read('project-model-tour-render-20261221.js'), of = (rule) => css.match(new RegExp(`\\${rule} \\{([^}]*)\\}`))[1];
  const weight = (rule) => Number(of(rule).match(/stroke-width: ([\d.]+)/)[1]), ink = '#111316', head = (at) => at.map(Number);
  assert.match(of('.tour-dimension'), new RegExp(`stroke: ${ink}`)); assert.match(of('.tour-wedge'), /stroke: none/);
  const [l, w] = head(render.match(/function arrowhead\(tip, from, length = ([\d.]+), width = ([\d.]+)\)/).slice(1)), load = head(render.match(/arrowhead\(end, start, ([\d.]+), ([\d.]+)\)/).slice(1)), torque = head(render.match(/arrowhead\(points\[last\], points\[last - 3\], ([\d.]+), ([\d.]+)\)/).slice(1));
  for (const type of ['height', 'length', 'wedge']) assert.deepEqual(kit.styleOf({ type }), { heads: 'both', tone: 'ink', weight: weight('.tour-dimension'), head: [l, w], casing: 0 });
  assert.deepEqual([kit.styleOf({ type: 'arrow' }).tone, kit.styleOf({ type: 'arrow' }).weight, ...kit.styleOf({ type: 'arrow' }).head], ['ink', 1.4, ...load]);
  const turn = kit.styleOf({ type: 'path', heads: 'end' }); assert.deepEqual([turn.tone, turn.weight, ...turn.head], ['ink', weight('.tour-torque'), ...torque]);
  assert.deepEqual([kit.styleOf({ type: 'path' }).tone, kit.styleOf({ type: 'path' }).casing, kit.styleOf({ type: 'path', hide: true }).casing, kit.styleOf({ type: 'arrow', hide: true, casing: 1 }).casing], ['leader', 2, 0, 1]);
  near(kit.styleOf({ type: 'arrow', head: 12 }).head, [12, 4.5]);
});

test('what the tools show is in the tour\'s words', () => {
  assert(stageStrings(START).some(({ text }) => text === 'Height'));
  // (a phone's own name for one of several, and an axis's own words)
  const beat = { overlays: [{ kind: 'mark', items: [{ label: { text: 'One' }, phone: { label: { text: '1' } } }] }, { kind: 'chart', x: { label: { text: 'x' }, names: { 0: { text: 'none' } } }, y: { label: { text: 'y' } } }] };
  assert.deepEqual(kit.toolkit.strings(beat).map(({ text }) => text), ['1', 'x', 'none', 'y']);
  for (const TOUR of [START, ...Object.values(TOURS)]) for (const beat of TOUR.beats) assert.equal(kit.toolkit.say(beat).length, (beat.overlays || []).filter((o) => ['figure', 'chart'].includes(o.kind)).length);
});

test('a tour\'s own checks catch what a mark must not do, and what would be silently missing on the page', () => {
  for (const [key, TOUR] of Object.entries({ START, ...TOURS })) assert.deepEqual(tourConflicts(buildTimeline(TOUR)), [], key);
  const list = (TOUR) => tourConflicts(buildTimeline(TOUR)).join('\n');
  const spoil = (change) => list({ ...START, beats: START.beats.map((beat) => (beat.id === 'size' ? { ...beat, overlays: [{ ...beat.overlays[0], ...change }] } : beat)) });
  assert.equal(spoil({}), '');
  assert.match(list({ ...START, rig: undefined }), /no rig/);
  assert.match(spoil({ out: undefined }), /no out/);
  assert.match(spoil({ draw: undefined }), /no draw/);
  assert.match(spoil({ type: 'arow' }), /no mark of type arow/);
  assert.match(spoil({ by: { channel: 'lift', from: 0, to: 1 } }), /channel lift, which no beat moves/);
  assert.match(spoil({ from: 'tip' }), /rig point tip/);
  assert.match(spoil({ type: 'arrow', to: undefined }), /does not say to/);
  assert.match(spoil({ type: 'wedge', at: [0, 0, 0], from: [1, 0, 0], to: undefined }), /to \(or axis and degrees\)/);
  assert.match(spoil({ items: [{ type: 'point', at: [0, 0, 0] }, { type: 'dot', at: [0, 0, 0] }] }), /no mark of type dot/);
});

test('the manual\'s starting tour is a whole one', () => {
  assert(START.rig && START.toolkit && START.beats.at(-1).camera.home);
  for (const { text } of stageStrings(START)) assert(text);
});
