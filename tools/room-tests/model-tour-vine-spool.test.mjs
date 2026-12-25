// The vine robot's strip, spool and three bodies (project-model-tour-vine-spool-20261223.js) and the two sample beats that show them
// (project-model-tour-vineRobot-spool-20261223.js): the lengths add up on the vertices that are drawn, what the spool takes in the tip gives,
// every state is the same whichever way it is come to, and the bodies change places one at a time. In Node, without a browser. The clearance gate
// is tools/model-tour/vine-spool/clearance.cjs; the pictures are tools/model-tour/vine-spool/shoot.cjs; the notes tools/model-tour/VINE-SPOOL-20261223.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile, readdir } from 'node:fs/promises';
import { buildTimeline, cameraAt, channelAt, captionAt, beatIndexAt, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { CLEAR_WALL, REEL, STRIP, VINES, ROUND_VINE, vineSpoolKit, windings } from '../../project-model-tour-vine-spool-20261223.js';
import { TOUR, RIG, KIT, PARTS, MM } from '../../project-model-tour-vineRobot-spool-20261223.js';
import { decode, readPackage } from '../steering-assembly-20261223/check.mjs';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8'), TAU = Math.PI * 2;
const fresh = () => vineSpoolKit({ MM, nodes: { spool: PARTS.spool, round: PARTS.converter, stub: PARTS.stub, screws: PARTS.screws }, state: (pose) => pose });
const kit = fresh(), partOf = (from, name) => from.parts.find((part) => part.name === `tour-reel-${name}`);
// A part's vertices in the robot's own millimetres, as the renderer gets them (placed as well, but none of these moves as a whole).
const drawn = (from, name, pose) => { const part = partOf(from, name), out = part.positions(pose, new Float32Array(part.vertices * 3), null); return Float64Array.from(out, (value) => value / MM); };
const along = (points) => { let sum = 0; for (let k = 3; k < points.length; k += 3) sum += Math.hypot(points[k] - points[k - 3], points[k + 1] - points[k - 2], points[k + 2] - points[k - 1]); return sum; };
const PAID = [0, 0.08, 0.21, 0.37, 0.5, 0.63, 0.82, 0.93, 1];

test('Every body has its strip, and strip and film together are always as long as they are: measured on the vertices drawn', () => {
  assert.deepEqual(VINES, ['round', 'chamber', 'bamboo']);
  kit.vines.forEach((v, vine) => {
    assert(v.strip > 600 && v.strip < 1300, `${v.key}: strip ${v.strip.toFixed(0)} mm`);
    for (const paid of PAID) for (const off of paid === 0 ? [0, 0.3, 1] : [0]) {
      const now = kit.stateOf({ vine, paid, off }), { way } = now, points = drawn(kit, `strip-${v.key}`, { vine, paid, off }), N = v.tape.columns, middle = [];
      // (the strip's middle, from its end on the spool to where it is sewn on; it hangs a little, so it is a hair longer than its way in plan)
      v.tape.place.forEach((s, j) => { if (s <= v.strip) middle.push(...points.subarray(3 * (j * N + 3), 3 * (j * N + 3) + 3)); });
      assert(Math.abs(along(middle) / v.strip - 1) < 0.006, `${v.key} ${paid}/${off}: the strip is ${along(middle).toFixed(1)} mm, not ${v.strip.toFixed(1)}`);
      // The way itself, from the mouth to the end on the spool (round it the pack leans a little): total less what is out.
      const way_ = [], spot = []; for (let q = 0; q <= v.reel.total - way.paid; q += 0.5) { v.reel.at(way, q, spot); way_.push(spot[0], spot[1], REEL.askew * Math.sin(v.reel.wound.at(Math.max(0, Math.min(way.wound, way.wound - (q - way.wayIn))), spot.slice(0, 2))[0])); }
      assert(Math.abs(along(way_) - (v.reel.total - way.paid)) < 1.2, `${v.key} ${paid}/${off}: the way in is ${along(way_).toFixed(2)} mm for ${(v.reel.total - way.paid).toFixed(2)}`);
      if (off < 1) assert(Math.abs(way.on + way.wayIn + way.paid - v.reel.total) < 1e-6, 'on the spool, on the way, let out: nothing else');
    }
  });
});

test('One rate: what the spool gives, the tip gains, half of it as length and half as the way back through the body; the spool turns by just as much', () => {
  // (a filled body's tip: how far its film reaches, taken in the middle over the way round, as gathered cloth is not even)
  const reach = (name, N) => (pose) => { const p = drawn(kit, name, pose), far = new Float64Array(N).fill(Infinity); for (let v = 0; v < p.length / 3; v++) far[v % N] = Math.min(far[v % N], p[3 * v]); return far.reduce((sum, value) => sum + value) / N; };
  const tipOf = { round: reach('round', kit.round.columns), chamber: reach('chamber', kit.mounted.columns), bamboo: (pose) => -kit.growth.tipAt(kit.growth.wallAt(kit.stateOf(pose).mm)) };
  kit.vines.forEach((v, vine) => {
    // (between its first bit of wall and the opening of its closed end)
    for (const [from, to] of [[0.15, 0.4], [0.3, 0.7], [0.5, 0.85]]) {
      const a = kit.stateOf({ vine, paid: from }), b = kit.stateOf({ vine, paid: to }), let_ = b.way.paid - a.way.paid, tip = tipOf[v.key]({ vine, paid: from }) - tipOf[v.key]({ vine, paid: to });
      assert(Math.abs(tip - let_ / 2) < (v.key === 'chamber' ? 4.5 : 1), // (its gathered tip breathes a little as it goes)
        `${v.key}: ${let_.toFixed(1)} mm of tape moved the tip ${tip.toFixed(1)} mm`);
      const wayChange = b.way.wayIn - a.way.wayIn; assert(Math.abs(a.way.wound - b.way.wound - let_ - wayChange) < 1e-6 && Math.abs(wayChange) < 6, `${v.key}: off the spool what is let out, but for the way to a thinner pack (${wayChange.toFixed(2)} mm)`);
    }
    // The spool's turn, summed in small steps at the radius the tape leaves it at and with the slope it lies there.
    let turned = 0; const steps = 4000, at = (k) => kit.vines[vine].reel.solve(v.table.from + (v.table.to - v.table.from) * k / steps); let last = at(0); const first = last, side = v.reel.side;
    for (let k = 1; k <= steps; k++) { const next = at(k); turned -= side * (last.wound - next.wound) / Math.hypot((last.radius + next.radius) / 2, REEL.askew * Math.cos((last.phi + next.phi) / 2)); last = next; }
    const angle = (last.angle - last.contact) - (first.angle - first.contact);
    assert(Math.abs(angle - turned) < Math.abs(turned) * 0.004 + 0.02, `${v.key}: the spool turns ${(angle / TAU).toFixed(3)} times for ${(turned / TAU).toFixed(3)}`);
  });
});

test('First only the strip winds, then the flat body on top of it; the pack stays inside the flanges and the tape off the shaft', () => {
  kit.vines.forEach((v, vine) => {
    const out = kit.stateOf({ vine, paid: 1 }).way, inside = kit.stateOf({ vine, paid: 0 }).way;
    assert(out.wound < v.strip && out.turns > 1, `${v.key}: all out, only the strip is still on the core, ${out.turns.toFixed(2)} turns of it`);
    assert(inside.wound > v.strip, `${v.key}: all in, the body lies on the spool over its strip`);
    let last = Infinity; for (let k = 0; k <= 200; k++) { const { way } = kit.stateOf({ vine, paid: k / 200 }); assert(way.wound < last, `${v.key}: more out is always less on`); last = way.wound; assert(way.radius < REEL.spool.flanges[0] - 4 && way.rho > REEL.shaft.radius + 0.5, `${v.key} at ${k / 200}`); }
  });
  // (layer on layer: each lies on what is under it)
  const pack = windings({ core: 14, half: () => 0.5, length: 900 }), a = [0, 0], b = [0, 0]; pack.at(400, a); for (let s = 400; s < 900; s += 0.5) { pack.at(s, b); if (b[0] - a[0] >= TAU) break; } assert(Math.abs(b[1] - a[1] - 1) < 0.03, `one turn further out by one thickness (${(b[1] - a[1]).toFixed(3)} mm)`);
});

test('Winding in is letting out backwards: a state is the same from either side, after any other, and for a kit that never drew anything else', () => {
  const states = []; for (const vine of [0, 1, 2]) for (const [paid, off] of [[0, 0], [0, 0.45], [0, 1], [0.31, 0], [0.77, 0], [1, 0]]) states.push({ vine, paid, off });
  const names = kit.parts.filter((part) => part.positions).map((part) => part.name.replace('tour-reel-', ''));
  const sum = (from, pose) => names.filter((name) => kit.place(`tour-reel-${name}`, pose).visible).map((name) => { const p = drawn(from, name, pose); let hash = 0; for (const value of p) hash = (hash * 31 + Math.round(value * 4096)) | 0; return `${name}:${hash}`; }).join();
  const forward = states.map((pose) => sum(kit, pose)), backward = [...states].reverse().map((pose) => sum(kit, pose)).reverse();
  assert.deepEqual(backward, forward);
  assert.deepEqual([4, 8, 16].map((k) => sum(fresh(), states[k])), [4, 8, 16].map((k) => forward[k]));
  for (const pose of states) for (const name of names) for (const value of drawn(kit, name, pose)) if (!Number.isFinite(value)) assert.fail(`${name} at ${JSON.stringify(pose)}`);
});

test('A body comes off with its converter, all of its strip with it, clear of the robot; the spool stands where the next one finds it', () => {
  const angles = kit.vines.map((v, vine) => {
    const pose = { vine, paid: 0, off: 1 }, { way } = kit.stateOf(pose); assert.equal(way.wound, 0);
    for (const name of [`strip-${v.key}`, ...(vine < 2 ? [`flat-${v.key}`] : ['bamboo-tape'])]) { const p = drawn(kit, name, pose); for (let k = 0; k < p.length; k += 3) if (p[k] > ROUND_VINE.mouth - 300) assert.fail(`${name}: ${p[k].toFixed(0)} mm is still by the robot`); }
    return kit.angleOf(pose);
  });
  for (const angle of angles) assert(Math.abs(Math.atan2(Math.sin(angle - angles[0]), Math.cos(angle - angles[0]))) < 0.12, `${angles.map((value) => value.toFixed(3))}`);
});

test('The bamboo goes through tip and outlet whole: stiff rods, the cloth never thinner than they are where it is seen, and nothing wider than the mouth', () => {
  const { growth } = kit, v = kit.vines[2], one = {}, W = growth.stripColumns, J = growth.stripStations;
  for (let step = 0; step <= 24; step++) {
    const paid = step / 24, { way } = kit.stateOf({ vine: 2, paid }), w = growth.wallAt(way.paid), cloth = drawn(kit, 'bamboo-cloth', { vine: 2, paid });
    for (let k = 0; k < growth.body.rods; k++) for (const face of [1, -1]) {
      const rod = growth.rod(k, face, way, v.reel, one), [x, y, z] = rod.at, lean = Math.sin(rod.tilt), radius = growth.body.diameter / 2 * rod.size;
      // (behind the mouth it is in the tape, between the two layers of film)
      if (x > v.mouth + 5 && x < v.mouth + v.reel.inlet) assert(Math.abs(y) + radius < 7.9, `rod ${k}: ${(Math.abs(y) + radius).toFixed(2)} mm off the tape's middle`);
      if (rod.x > w + Math.PI * growth.lip + 12) continue;
      growth.body.sides.forEach(([front], n) => {
        if (front !== face) return;
        for (let v_ = n * J * W; v_ < (n + 1) * J * W; v_++) {
          const dx = cloth[3 * v_] - x, dy = cloth[3 * v_ + 1] - y, dz = cloth[3 * v_ + 2] - z; if (Math.abs(dz) > growth.body.rodLength / 2 || Math.hypot(dx, dy) > 9) continue;
          const gap = Math.hypot(dx - lean * dz * rod.along[0], dy - lean * dz * rod.along[1]) - radius;
          assert(gap > -0.05, `paid ${paid.toFixed(2)}, rod ${k}: the cloth is ${(-gap).toFixed(2)} mm inside it`);
        }
      });
    }
  }
});

// ---------------------------------------------------------------- the two sample beats
const folder = 'assets/studio-motion/vine-robot-20261223/', manifestName = (await readdir(new URL(`../../${folder}`, import.meta.url))).find((name) => name.startsWith('manifest.')), manifest = JSON.parse(await read(folder + manifestName));
const timeline = buildTimeline(TOUR), rig = RIG.prepare(manifest), channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
const parts = [...manifest.nodes.map((node) => ({ name: node.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] })), ...RIG.procedural];
const placed = (t) => { const pose = RIG.pose(rig, { channels: channelsAt(t), t }); return new Map(parts.map((part) => [part.name, RIG.transform(rig, pose, part)])); };
const shown = (at) => at && at.visible !== false && !(at.opacity <= 0);

test('The site loads the whole tour, never this sample of it; the module touches no other module of the vine', async () => {
  assert.equal(TOUR_MODULES.vineRobot, './project-model-tour-vineRobot-20261223.js');
  for (const name of ['index.html', 'case-study.html', 'project-3d.html', 'case-study.js', 'project-case-3d.js', 'project-model-tour-20261221.js']) assert(!(await read(name)).includes('vine-spool') && !(await read(name)).includes('vineRobot-spool'), name);
});

test('Its captions are the page\'s own words from the fields they name, long enough to read', async () => {
  const data = vm.createContext({ window: {} }); for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(await read(name), data, { filename: name });
  const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key) => value?.[key], data.window), fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase(), words = (value) => value.split(/\s+/).length;
  for (const item of stageStrings(TOUR)) { assert(fold(field(item.source)).includes(fold(item.text)), `${item.beat}/${item.field}: "${item.text}" is in ${item.source}`); assert.doesNotMatch(item.text, /[^\u0000-\u024f\u2000-\u206f\u00d7]/); }
  assert.deepEqual(tourConflicts(timeline), []);
  for (const beat of timeline.beats.filter(({ id }) => id !== 'end')) assert(beat.caption[1] - beat.caption[0] >= Math.max(4.3, 0.18 * (words(beat.title.text) + words(beat.line.text))), beat.id);
});

test('One body at a time; it goes in before the screws come out, and the screws are in before the next one comes out', () => {
  const beat = timeline.beats.find(({ id }) => id === 'three-bodies'), seen = [];
  for (let t = beat.start + 0.0005; t < beat.end; t += 1 / 60) {
    const c = channelsAt(t), now = placed(t), on = VINES.filter((key) => [...now].some(([name, at]) => name.startsWith('tour-reel-') && name.includes(key) && shown(at)));
    assert.equal(on.length, 1, `${(t - beat.start).toFixed(2)}: ${on}`); if (seen.at(-1) !== on[0]) { if (seen.length) assert(c.off > 0.97, 'changed only out of the picture'); seen.push(on[0]); }
    assert.equal(shown(now.get('mat_printed_part_30')), on[0] === 'round', 'the white converter is the round body\'s');
    if (c.off > 0.0005) assert(c.paid === 0 && c.screws === 1, `${(t - beat.start).toFixed(2)}: off ${c.off.toFixed(3)} with paid ${c.paid} and screws ${c.screws}`);
    if (c.paid > 0.0005) assert(c.screws === 0, `${(t - beat.start).toFixed(2)}: a body comes out of a converter that is screwed on`);
  }
  assert.deepEqual(seen, [...VINES]);
});

test('The spool can be seen to turn: its flange has a flat, and goes round with the tape in front of a clear wall, for each of the three bodies', () => {
  // The flat is the CAD's own (the package's mesh): one side of the lower flange's rim is cut straight.
  const pack = readPackage(`vine-robot-20261223/${manifestName}`), at = decode(pack, pack.manifest.nodes.find(({ name }) => name === PARTS.spool[0]).geometry.position), rim = [];
  for (let k = 0; k < at.length; k += 3) { const x = at[k] / MM - REEL.spool.x, y = at[k + 1] / MM - REEL.spool.y, z = at[k + 2] / MM; if (z > 54 && z < 58 && Math.hypot(x, y) > 70) rim.push(Math.atan2(y, x) / TAU * 360); }
  rim.sort((a, b) => a - b); const gaps = rim.map((turn, k) => (k ? turn - rim[k - 1] : turn - rim.at(-1) + 360)).sort((a, b) => b - a);
  assert(gaps[0] > 45 && gaps[0] < 65 && gaps[1] < 12, `the rim is round but for one flat, ${gaps[0].toFixed(0)} degrees of it`);
  // Seen: the pail's wall clear, nothing in front of it, and turns in both directions.
  const turns = VINES.map(() => [0, 0]); let last = null;
  for (let t = 0; t < timeline.beats.at(-1).start; t += 1 / 60) {
    const c = channelsAt(t), vine = Math.round(c.vine), angle = KIT.angleOf({ channels: c }), now = placed(t), { opacity } = now.get(PARTS.wall[0]);
    if (last && last.vine === vine) {
      const by = (angle - last.angle) / TAU; assert(Math.abs(by) < 0.2, `${t.toFixed(2)}: ${by.toFixed(2)} of a turn from one picture to the next`);
      if (opacity < CLEAR_WALL + 0.001 && !shown(now.get('mat_aero_part_3')) && c.off === 0) turns[vine][by < 0 ? 0 : 1] += Math.abs(by);
    }
    last = { vine, angle };
  }
  turns.forEach(([one, other], vine) => assert(one > 4 && (vine === 2 || other > 4), `${VINES[vine]}: ${one.toFixed(1)} turns one way, ${other.toFixed(1)} the other`)); // (the last body stays out)
  // While a converter is drawn off, the spool is drawn slower than the strip runs off it, but the same way and to the same place.
  kit.vines.forEach((v, vine) => { const from = kit.stateOf({ vine, paid: 0 }).way.angle, to = kit.stateOf({ vine, paid: 0, off: 1 }).way.angle, drawn_ = kit.angleOf({ vine, paid: 0, off: 1 }) - kit.angleOf({ vine, paid: 0 }), rest = (to - from - drawn_) / TAU; assert(Math.abs(rest - Math.round(rest)) < 1e-6 && Math.sign(drawn_) === Math.sign(to - from) && Math.abs(drawn_) < 2 * TAU, `${v.key}: ${(drawn_ / TAU).toFixed(2)} turns for ${((to - from) / TAU).toFixed(2)}`); });
});

test('It ends as it began: the robot as it stands on the cover, none of these parts there; seeks are exact both ways', () => {
  for (const [name, at] of placed(timeline.duration)) assert.equal(!!shown(at), !name.startsWith('tour-reel-'), name);
  const spool = manifest.nodes.find(({ name }) => name === PARTS.spool[0]); assert(spool, 'the spool is a part of the package');
  const at = (t) => ({ channels: channelsAt(t), camera: cameraAt(timeline, t), caption: captionAt(timeline, t), beat: beatIndexAt(timeline, t) }), times = Array.from({ length: 300 }, (unused, i) => (i / 299) * timeline.duration), forward = times.map(at);
  assert.deepEqual([...times].reverse().map(at).reverse(), forward);
  assert.equal(KIT.names.size, RIG.procedural.length); assert(STRIP.wide < REEL.spool.to - REEL.spool.from);
});
