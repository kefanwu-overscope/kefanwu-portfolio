// The scene of KEEP YOUR COOL (jacket) without a browser: its files and their weight, what one hears, what hands ask for, the land under the wheels, its words.
// node --test tools/play-tests/jacket-scene.test.mjs      (in Chrome: jacket-browser.cjs; the rules: ride-core.test.mjs; the rider: ride-rider.test.mjs)
import '../studio-play-20270119/three-in-node.mjs';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), PLAY = join(ROOT, 'play', '20270119'), files = readdirSync(PLAY).filter((f) => /^jacket.*\.(js|css)$/.test(f)), read = (f) => readFileSync(join(PLAY, f), 'utf8');
globalThis.innerWidth ??= 1440; globalThis.innerHeight ??= 900; const heard = {}; globalThis.addEventListener ??= (n, f) => { heard[n] = f; }; globalThis.removeEventListener ??= (n) => { delete heard[n]; };
const { airs, gearAt, levels, wordFor, WORDS, HEARD } = await import('../../play/20270119/jacket-sound.js'), { createHands, SWEEP } = await import('../../play/20270119/jacket-hands.js'), { CLIMATE, NAMES, BURST_COLOR } = await import('../../play/20270119/jacket-shade.js'), core = await import('../../play/20270119/ride-core.js'), { road, climateAt } = await import('../../play/20270119/ride-course.js');

test('every file and picture the scene asks for is there, and together they are light', () => {
  let sum = 0; for (const f of files) { sum += statSync(join(PLAY, f)).size; for (const [, name] of read(f).matchAll(/from '\.\/([\w-]+\.js)'/g)) assert.ok(existsSync(join(PLAY, name)), `${f} -> ${name}`); }
  const pictures = join(ROOT, 'assets', 'play', '20270123', 'jacket'), back = join(ROOT, 'assets', 'play', '20270124', 'jacket'), later = join(ROOT, 'assets', 'play', '20270129', 'jacket'), all = [pictures, back, later].flatMap((folder) => readdirSync(folder).map((f) => [folder, f])); assert.equal(new Set(all.map(([, f]) => f)).size, all.length, 'no picture twice'); for (const [folder, f] of all) { sum += statSync(join(folder, f)).size; assert.ok(files.some((one) => read(one).includes(f.replace(/\.webp$/, ''))) || files.some((one) => read(one).includes('${')), f); }
  for (const f of ['far.glb.gz', 'middle.glb.gz', 'near.glb.gz', 'folds.webp']) sum += statSync(join(ROOT, 'assets', 'play', '20270119', 'ride', f)).size;
  assert.ok(sum < 3e6, `${sum} bytes`); assert.ok(existsSync(join(later, 'start.webp')) && existsSync(join(later, 'start-tall.webp')));
});
test('what is said is English and short, with no figure of the project', () => {
  for (const f of files) assert.ok(!/[\u3400-\u9fff]/.test(read(f)), f);
  const said = [...read('jacket-screens.js').matchAll(/say\((?:[^,']*?)'([^']+)'/g)].map((m) => m[1]); assert.ok(said.length > 7); for (const one of said) assert.ok(one.split(' ').length <= 4, one);
  const shown = read('jacket-screens.js'); assert.ok(!/°|\bdegrees\b|\bwatts?\b|Peltier/i.test(shown.replace(/\/\/.*$/gm, '')), 'gauges, not measurements');
});
test('each climate has its own light, sky, burst and air', () => { assert.deepEqual(NAMES, ['desert', 'blizzard', 'volcano']); const seen = new Set(); for (const n of NAMES) { seen.add(JSON.stringify([CLIMATE[n].light, CLIMATE[n].sky, CLIMATE[n].wind])); assert.equal(BURST_COLOR[n].length, 3); } assert.equal(seen.size, 3); });
test('gears: the revs climb and fall back, never twice for one speed', () => {
  let gear = 0, changes = 0, last = 0; for (let v = 0; v <= 46; v += 0.05) { const g = gearAt(v, gear); if (g.gear !== gear) { assert.equal(g.gear, gear + 1); assert.ok(g.revs < last, 'the revs fall at a change'); changes++; gear = g.gear; } last = g.revs; assert.ok(g.revs >= 0.15 && g.revs <= 1); } assert.equal(changes, 5);
  for (let v = 30, was = gearAt(30, 0).gear; v < 31; v += 0.01) { const g = gearAt(v + 0.4 * Math.sin(v * 900), was); assert.ok(Math.abs(g.gear - was) <= 0, 'no hunting'); was = g.gear; }
});
test('the next climate is heard before one is in it, and grows', () => {
  const at = (far) => airs({ from: 'desert', to: 'desert', change: 1, next: 'blizzard', far }); assert.equal(at(HEARD + 1).blizzard, 0); let was = 0; for (let far = HEARD - 1; far > 0; far -= 5) { const v = at(far).blizzard; assert.ok(v > was); was = v; } assert.ok(was > 0.4 && was < 0.6);
  const inside = airs({ from: 'desert', to: 'blizzard', change: 1, next: 'volcano', far: 400 }); assert.ok(inside.blizzard > 0.9 && inside.desert < 0.01 && inside.volcano === 0);
});
test('levels follow the state: fans by the lever, a howl on a hot side, silence when paused', () => {
  const run = core.create({ seed: 4 }); for (let i = 0; i < 120 * 6; i++) core.step(run, { lever: -1 }); const way = road(4), c = climateAt(way, run.s), leg = way.legs[c.index], where = { c, leg, was: leg.name, next: way.legs[c.index + 1], far: way.legs[c.index + 1].from - run.s }, on = levels({ state: run, where, phase: 'running', speed: run.speed }), off = levels({ state: run, where, phase: 'paused', speed: run.speed });
  assert.equal(on.level, 1); assert.equal(off.level, 0); assert.ok(on.fans > 0.95 && on.cold > 0 && on.warm === 0); assert.equal(on.howl, run.overheated ? 1 : 0); for (const v of Object.values(on)) if (typeof v === 'number') assert.ok(Number.isFinite(v));
});
test('every event that asks for a word gets one the sound knows', () => {
  const names = new Set(), run = core.create({ seed: 4, options: { best: 300 } }), bot = core.bot(0.35, {}); for (let i = 0; i < 120 * 90 && !run.done; i++) { core.step(run, i % 2400 > 1500 ? { steer: Math.sin(i / 60), lever: -1 } : bot(run)); for (const e of run.events) { names.add(e.type); const w = wordFor(e); if (w) assert.ok(WORDS[w[0]], w[0]); } }
  assert.ok(names.size >= 14, [...names].join(' ')); for (const type of ['ahead', 'front', 'battery', 'fall', 'hot', 'cold', 'overheat']) assert.ok(names.has(type) && wordFor({ type, climate: 'volcano' }), type);
});
test('hands: a mouse button held on the road steers, and so does a thumb on the left; one on the right half pushes the lever, wherever it lies', () => {
  const on = {}, pointers = new Map(), input = { axis: () => 0, on: (n, f) => { on[n] = f; return () => {}; }, pointers }, hands = createHands({ input }); globalThis.innerWidth = 1440; hands.live(true);
  const put = (id, type, x, y) => { const p = { id, type, x, y, claim() {} }; pointers.set(id, p); on.down(p); return p; }, lift = (p) => { pointers.delete(p.id); on.up(p); };
  assert.equal(hands.read().steer, undefined, 'hands off'); const mouse = put(1, 'mouse', 900, 500); assert.equal(hands.read().steer, 0); mouse.x = 960; const some = hands.read().steer; assert.ok(some > 0.3 && some < 0.7, `${some}`); mouse.x = 1300; assert.equal(hands.read().steer, 1); mouse.x = 1300 - 260; assert.equal(hands.read().steer, -1, 'and at once the other way'); assert.equal(hands.lever(), 0, 'the lever is not touched'); lift(mouse); assert.equal(hands.read().steer, undefined);
  const left = put(2, 'touch', 200, 600), right = put(3, 'touch', 1100, 300); left.x = 258; right.y = 300 + 75; const both = hands.read(); assert.equal(both.steer, 1); assert.ok(Math.abs(both.lever + 1) < 1e-9, `${both.lever}`); right.y = 300; assert.ok(Math.abs(hands.read().lever) < 1e-9); lift(right); lift(left); assert.equal(hands.read().steer, undefined); hands.dispose();
});
test('hands: the lever travels while a key is held and stays where it is left; keys steer at once', () => {
  let axis = { side: 0, up: 0 }; const input = { axis: (a) => (a.includes('ArrowLeft') ? axis.side : axis.up), on: () => () => {}, pointers: new Map() }, hands = createHands({ input }); hands.live(true);
  axis.up = 1; let n = 0; while (hands.read().lever < 1 && n < 999) n++; assert.ok(Math.abs(n / 120 - SWEEP / 2) < 0.03, `${n} steps from the middle to the end`); axis.up = 0; assert.equal(hands.read().lever, 1); axis.up = -1; for (let i = 0; i < 48; i++) hands.read(); axis.up = 0; const kept = hands.read().lever; assert.ok(Math.abs(kept) < 0.05); assert.equal(hands.read().lever, kept); axis.side = -1; assert.equal(hands.read().key, -1); hands.forget(); assert.equal(hands.lever(), 0); hands.dispose();
});
