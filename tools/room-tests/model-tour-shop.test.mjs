// The steering tour's three machining beats after the review (2026-12-22; tools/model-tour/README.md, "Tours v8"), in Node
// without a browser: each part handed to the next machine is the same picture on both sides of the cut; a turning tool leaves
// its cut straight out, never through the work; the words that leave a close view come back beside the finished part, and
// stay throughout on a phone; a spindle runs at one speed and stops; every kit part has a built part to fall back on.
import assert from 'node:assert/strict';
import test from 'node:test';
import { access, readFile, readdir } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, captionAt, captionWindows, channelAt, tourConflicts, cutsOf, cutTime } from '../../project-model-tour-20261221.js';
import { STEERING_TOUR, STEERING_RIG, MADE_PROCEDURAL, MADE_FRAMES, HAND_OVERS, SHAFT_TURN, CAGE_TURN, LATHE_SPINDLE, TOUR_STOCK } from '../../project-model-tour-steering-20261221.js';

const timeline = buildTimeline(STEERING_TOUR), beatOf = (id) => timeline.beats.find((beat) => beat.id === id), MM = 0.006125;
const beats = ['made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage'].map(beatOf);
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0), norm = (a) => a.map((v) => v / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const axes = ({ dir, up }) => { const z = norm(dir), y = norm(sub(up, z.map((v) => v * dot(up, z)))); return [cross(y, z), y, z]; };

test('The tour has no conflicting settings', () => assert.deepEqual(tourConflicts(timeline), []));

test('A finished part handed to the next machine is the same picture before and after the cut', () => {
  for (const { beat: id, from, to, place } of HAND_OVERS) {
    const beat = beatOf(id), before = axes(from), after = axes(to), path = beat.camera.path;
    // points all over the shaft, and off its axis
    const points = [0, 20, 65, 130].flatMap((s) => [0, 2, 4].map((a) => MADE_FRAMES.shaft.point(s, 11, a))), first = points[0];
    for (const point of points) {
      const was = sub(point, first), now = sub(place.point(point), place.point(first));
      for (let k = 0; k < 3; k++) assert(Math.abs(dot(was, before[k]) - dot(now, after[k])) < 1e-9, `${id}: a point moves in the picture`);
    }
    // the view the beat starts from there is the one the part was placed for, and both are held keys (a cut, no travel)
    const cut = path.find((key) => key.dir === to.dir);
    assert(cut?.stop, `${id}: the cut lands on its view`);
    const left = path[path.indexOf(cut) - 1];
    if (left) { assert.deepEqual(left.dir, from.dir); assert(left.stop && cut.t - left.t < 0.0011); }
    else { const last = timeline.beats[timeline.beats.indexOf(beat) - 1].camera.path.at(-1); assert.deepEqual([...last.dir], [...from.dir], `${id}: from the last beat's view`); assert.deepEqual([...last.up], [...from.up]); }
  }
});

// (guides-assembly-20261223: one workpiece in the picture. That the finished part is out of it before the stock is in, at every size, is counted in Chrome:
// tools/hero-tests/model-tour.test.cjs. Here: a finished part is only ever over the next machine or not drawn; it never comes back to the stock's own place while the stock is there.)
test('A finished part is not drawn beside the stock it is made from', () => {
  const [shaft, , cage] = beats, cuts = cutsOf(timeline), channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
  // drawn, by the beat's own clears (each of these is a cut or stands for the whole beat; a time inside a cut is drawn as after it)
  const drawn = (beat, name, at, u = cutTime(timeline, beat.start + at) - beat.start + 1e-6) => beat.clear.every((spec) => !((spec.parts ? spec.parts.includes(name) : !spec.except.includes(name)) && u >= spec.out[1] && !(spec.in && u >= spec.in[1])));
  const source = { position: MADE_FRAMES.shaft.point(65), quaternion: [0, 0, 0, 1] }, up = axes(HAND_OVERS[0].to)[1], place = (name, t) => {
    const channels = channelsAt(cutTime(timeline, t)), spec = STEERING_RIG.procedural.find((item) => item.name === name);
    return spec ? spec.place(channels, { channels, t, channelsAt }) : STEERING_RIG.transform({}, { channels, wheel: 0 }, { name, group: 'lower_shaft_and_yoke', ...source });
  };
  let over = 0;
  for (let k = 0; k < shaft.duration * 120; k++) {
    const u = k / 120; if (u < 1.001 || !drawn(shaft, 'mat_steel_part_11', u)) continue;
    const high = dot(sub(place('mat_steel_part_11', shaft.start + u).position, source.position), up) / MM; over += 1;
    assert(high > 450, `the finished shaft at ${u.toFixed(2)} s is ${high.toFixed(0)} mm over its bar`);
  }
  // (realism-20270118: slower, so that the machine is in before the shaft is out: tools/hero-tests/steering-opening-frame.test.cjs)
  assert(over > 70 && over < 90, `the finished shaft goes out over ${over} pictures`);
  assert(!drawn(shaft, 'mat_steel_part_11', 1.71) && !drawn(shaft, 'mat_steel_part_11', shaft.duration - 0.01), 'and stays out');
  // the finished cage: from the instant its turned self goes
  const comes = cage.clear.find((spec) => spec.parts?.includes('mat_steel_part_15')).in;
  for (let u = 0; u < cage.duration; u += 1 / 60) assert.equal(drawn(cage, 'mat_steel_part_15', u), u > comes[0] - 1e-6, `the finished cage at ${u.toFixed(2)} s`);
  const stock = (u) => place('made-cage-stock', cage.start + u)?.visible !== false; assert(stock(comes[0] - 0.01) && !stock(comes[1] + 0.001), 'the turned cage and the model\'s change places in one cut');
  assert(cuts.some(([a, b]) => Math.abs(a - cage.start - comes[0]) < 1e-9 && b - a < 0.0011), 'which is drawn as one');
  // the milled shaft over the cage's lathe, and no longer
  const mill = (u) => place('made-mill-body', cage.start + u); let gone = null;
  for (let k = 1; k < 120 && gone === null; k++) if (mill(k / 60)?.visible === false) gone = k / 60;
  assert(gone > 0.5 && gone < 0.7, `the milled shaft is gone at ${gone} s`);
  // (it only ever rises over the lathe, whose view goes down at the same time: it had dipped 40 mm first, and whipped up from there)
  const rise = axes(HAND_OVERS[1].to)[1]; let height = -Infinity;
  for (let k = 1; k < gone * 120 && mill(k / 120).visible !== false; k++) { const next = dot(mill(k / 120).position, rise) / MM; assert(next >= height - 1e-6, `the milled shaft goes down at ${(k / 120).toFixed(3)} s`); height = next; }
  for (let u = gone; u < cage.duration; u += 1 / 30) assert.equal(mill(u).visible, false, `and stays gone (${u.toFixed(2)} s)`);
});

test('A cut is drawn as a cut: no frame shows a camera or a part half way through one', () => {
  const cuts = cutsOf(timeline), own = cuts.filter(([t]) => beats.some((beat) => t >= beat.start - 1e-9 && t < beat.end));
  assert(own.length >= 8, 'the beats have cuts');
  const channels = (t) => STEERING_RIG.channels.map((name) => channelAt(timeline, t, name));
  for (const [t0, t1] of own) {
    // whenever a frame falls, what is drawn is the state after the cut, or the one before it
    for (const x of [0, 0.13, 0.5, 0.87, 0.999]) {
      const t = cutTime(timeline, t0 + x * (t1 - t0));
      assert.equal(t, t1); assert.deepEqual(channels(t), channels(t1));
    }
    assert.equal(cutTime(timeline, t0 - 1e-5), t0 - 1e-5); assert.equal(cutTime(timeline, t1), t1);
    for (const track of Object.values(timeline.cameraTracks)) for (let j = 1; j < track.keys.length; j++) assert(!(t1 > track.keys[j - 1].leave && t1 < track.keys[j].t && track.keys[j].t - track.keys[j - 1].leave < 0.002), 'the camera is on one side of it');
  }
  // the first instant of the cage's beat shows the milled shaft, where the mill's beat left it in the picture
  const c = Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, cutTime(timeline, beats[2].start), name)]));
  assert.equal(c.aside, 2); assert.equal(c.mill, 0);
  // and no other beat is held inside one
  for (const beat of timeline.beats) assert.equal(cutTime(timeline, beat.holdTime), beat.holdTime);
});

test('A turning tool leaves its cut straight out, and comes back along the bar only when it is clear of it', () => {
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
  const frames = [['made-lathe-shaft', 'made-lathe-tool', 'shaft', SHAFT_TURN, 'lathe', 'turnTop'], ['made-lathe-cage', 'made-cage-tool', 'cage', CAGE_TURN, 'cage', 'turnTop']];
  for (const [id, name, lathe, part, channel, tool] of frames) {
    const beat = beatOf(id), spec = MADE_PROCEDURAL.find((item) => item.name === name), frame = MADE_FRAMES[lathe];
    part.ops.forEach((op, k) => {
      if (op.kind !== 'od' || op.tool !== tool) return;
      const end = op.knots.reduce((best, knot) => (Math.abs(knot[0] - op.to) < Math.abs(best[0] - op.to) ? knot : best)), seen = [];
      for (let t = beat.start; t <= beat.end; t += 0.002) {
        const v = channelAt(timeline, t, channel), p = v - 1 - k;
        if (p < 0.8 || p >= 1) continue;
        const c = channelsAt(t), at = spec.place(c, { channels: c, t, channelsAt });
        if (!at || at.visible === false) continue;
        const off = sub(at.position, frame.point(0, 0, 0)).map((value) => value / MM), s = dot(off, frame.u), r = Math.sqrt(Math.max(0, dot(off, off) - s * s));
        seen.push([s, r]);
        assert(r >= end[1] - 0.01, `${id}, pass ${k + 1}: the corner is ${r.toFixed(2)} mm from the axis, inside the ${end[1]} mm it has cut to`);
        if (Math.abs(s - op.to) > 0.05) assert(r > part.R0 + 4, `${id}, pass ${k + 1}: it runs along the bar only ${(r - part.R0).toFixed(1)} mm clear of it`);
      }
      assert(seen.length > 10, `${id}, pass ${k + 1}: seen leaving`);
    });
  }
});

// (guides-polish-20261222: they crossed the picture in one to three frames, at 20 to 130 mm in a sixtieth of a second, and the cage's tool dropped 23 mm to
// the axis between its last two passes and jumped out again. The eye follows the part of the way that is in the picture: a desktop's shows 20 to 35 mm beyond
// the shaft's end while a tool changes; no stage up to 3440 px wide, nor a phone's, shows 100.)
test('Tools come and go where the eye can follow them, and never appear or vanish beside the work', () => {
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), STEP = 1 / 480, MOST = 22; // mm in 1/60 s
  const lathes = [['made-lathe-shaft', 'shaft', SHAFT_TURN, ['made-lathe-tool', 'made-lathe-centre', 'made-lathe-drill', 'made-lathe-drill-2'], [1.01, 12]],
    ['made-lathe-cage', 'cage', CAGE_TURN, ['made-cage-tool', 'made-cage-drill', 'made-cage-bar', 'made-cage-bar-2'], [0.01, 12.6]]];
  for (const [id, frameName, part, names, [from, to]] of lathes) for (const name of names) {
    const beat = beatOf(id), spec = MADE_PROCEDURAL.find((item) => item.name === name), frame = MADE_FRAMES[frameName]; let last = null, fastest = 0, seen = 0;
    for (let t = beat.start + from; t < beat.start + to; t += STEP) {
      const c = channelsAt(t), at = spec.place(c, { channels: c, t, channelsAt });
      let now = null;
      if (at && at.visible !== false) {
        const off = sub(at.position, frame.point(0, 0, 0)).map((value) => value / MM), s = dot(off, frame.u), r = Math.sqrt(Math.max(0, dot(off, off) - s * s));
        now = { near: s < part.s1 + 100 && r < part.R0 + 60, close: s < part.s1 + 35, position: at.position };
      }
      if (last && !now) assert(!last.near, `${name} vanishes beside the work at ${(t - beat.start).toFixed(3)} s`);
      if (now && !last && t > beat.start + from + STEP) assert(!now.near, `${name} appears beside the work at ${(t - beat.start).toFixed(3)} s`);
      if (now?.close && last?.close) { fastest = Math.max(fastest, Math.hypot(...sub(now.position, last.position)) / MM / STEP / 60); seen++; }
      last = now;
    }
    assert(seen > 100, `${name} is seen`);
    assert(fastest <= MOST, `${name}: ${fastest.toFixed(1)} mm in a sixtieth of a second beside the work`);
  }
  // the mill's, from the machine's standing still to their being up out of the picture; and the V-blocks as the table goes (28 mm in a sixtieth of a second before)
  const mill = beats[1];
  for (const [name, from, to] of [['made-mill-cutter', 2.7, 8.63], ['made-mill-drill', 8.65, 11.28], ['made-mill-vblock', 10.7, 11.5]]) {
    const spec = MADE_PROCEDURAL.find((item) => item.name === name); let last = null, fastest = 0;
    for (let t = mill.start + from; t < mill.start + to; t += STEP) {
      const c = channelsAt(t), at = spec.place(c, { channels: c, t, channelsAt });
      assert(at.visible, `${name} at ${(t - mill.start).toFixed(3)} s`);
      if (last) fastest = Math.max(fastest, Math.hypot(...sub(at.position, last)) / MM / STEP / 60);
      last = at.position;
    }
    assert(fastest <= (name === 'made-mill-vblock' ? 15 : 8), `${name}: ${fastest.toFixed(1)} mm in a sixtieth of a second`);
  }
  // and once up there the drill is gone for good: the view draws back to the whole shaft, whose picture on a tall phone (480x1040) reaches 102 mm over it as the drill
  // goes and 122 mm at the beat's end (it hung there again, and vanished in one frame at 11.9 s)
  const drill = MADE_PROCEDURAL.find((item) => item.name === 'made-mill-drill'), drillAt = (t) => { const c = channelsAt(mill.start + t); return drill.place(c, { channels: c, t: mill.start + t, channelsAt }); };
  const work = drillAt(10.4).position; let up = 0, gone = false;
  for (let t = 10.9; t < mill.duration - 0.005; t += STEP) {
    const at = drillAt(t);
    if (!at.visible) gone = true; else { assert(!gone, `the drill comes back at ${t.toFixed(3)} s`); up = Math.hypot(...sub(at.position, work)) / MM; }
  }
  assert(gone && up > 110, `the drill goes ${up.toFixed(0)} mm over the work`);
});

// (guides-polish-20261222: a torch's handle and the rod were cut off flat by the stage's end, just over a phone's caption)
test('The torch and its rod go into the white at the foot of the stage for as long as they are in the picture', () => {
  for (const [id, channel] of [['made-weld-inserts', 'weldTorch'], ['made-weld-mount', 'mountTorch']]) {
    const beat = beatOf(id), edges = (beat.overlays || []).filter((item) => item.kind === 'edge');
    assert.equal(edges.length, 1, id); assert(edges[0].foot === true && edges[0].top === false, `${id}: the stage's top stays as it is`);
    for (let t = beat.start; t < beat.end; t += 1 / 60) {
      const at = channelAt(timeline, t, channel);
      // (at 1.86 of its way the torch has left the last picture that has it, a 480x1040 phone's, at 8.0 s of the rack mount's beat; a desktop's at 7.92 s)
      if (at > 0.02 && at < 1.86) assert(t >= edges[0].draw[1] - 0.05 && t <= edges[0].out[0] + 0.03, `${id}: the torch is in the picture at ${(t - beat.start).toFixed(2)} s`);
    }
  }
});

// (steering-process-20261222: the words stand beside the work from the first cut to the finished part, in one piece; before them only the
// glimpse of the machine and the dive to the work. They stood with the whole machine and again with the finished part, none over the cuts.)
test('Words: the machining beats give theirs beside the work, in one piece, from the first cut to the finished part; a phone keeps them as long', () => {
  for (const beat of [beats[0], beats[1], beats[2]]) {
    const wide = captionWindows(beat), phone = captionWindows(beat, true);
    // (order-20270115: the cage's in two, one straight after the other: how it is turned, then its fits)
    const pieces = beat.id === 'made-lathe-cage' ? 2 : 1; assert.equal(wide.length, pieces); assert.equal(phone.length, pieces); if (pieces > 1) assert(wide[1][0] - wide[0][1] < 0.1);
    const a = wide[0][0], b = wide.at(-1)[1];
    assert(phone[0][0] <= a && phone.at(-1)[1] >= b - 0.06, `${beat.id}: a phone's words stand as long`);
    assert(a >= beat.start && a <= beat.start + 2.85 + 1e-6 && b >= beat.end - 0.12 && b <= beat.end, `${beat.id}: from the first cut to the end`);
    for (const [from, to] of wide) { const now = captionAt(timeline, (from + to) / 2); assert.equal(now.index, beat.index); assert.equal(now.parts[1].opacity, 1); }
  }
  // (the integration round) while they stand the view keeps to the region beside them; before them it has the whole stage, so no edge
  // is ever drawn down the picture: no pane, no clearing
  for (const beat of beats.slice(0, 3)) for (const key of beat.camera.path) {
    const up = captionWindows(beat).some(([a, b]) => beat.start + key.t > a + 0.05 && beat.start + key.t < b - 0.05);
    assert(!(up && key.full), `${beat.id}: the view at ${key.t} s stands beside its words`);
  }
});

// (steering-process-20261222: the shaft is turned end for end in the picture and the one chuck keeps its place, so its spindle turns the same
// way in both set-ups; before, the second was drawn mirrored and turned the other way)
test('Spindles: one speed while they cut, in both set-ups, and a stop that slows to it', () => {
  const speed = (name, beat, t) => (channelAt(timeline, beat.start + t + 0.01, name) - channelAt(timeline, beat.start + t - 0.01, name)) / 0.02;
  const shaft = [3.3, 3.6, 5.6, 7.1, 9.6, 10.4].map((t) => speed('latheTurns', beats[0], t)), cage = [0.5, 3, 6.6, 9.6, 11].map((t) => speed('cageTurns', beats[2], t));
  for (const list of [shaft, cage]) for (const value of list) assert(Math.abs(value - list[0]) < 1e-6, `${value} is ${list[0]}`);
  // it stands still while the view comes down to it, and runs before the tool reaches the bar
  for (const t of [1.1, 1.5, 2.8]) assert.equal(speed('latheTurns', beats[0], t), 0, `still at ${t}`);
  assert(channelAt(timeline, beats[0].start + 3.2, 'lathe') < 3.2, 'at speed before the first cut');
  // from there down to rest, never faster
  for (const [name, beat, a, b, way] of [['latheTurns', beats[0], 7.55, 7.8, 1], ['latheTurns', beats[0], 11.1, 11.35, 1], ['cageTurns', beats[2], 6.9, 7.25, 1], ['cageTurns', beats[2], 11.7, 12.02, 1]]) {
    let last = Infinity;
    for (let t = a + 0.02; t < b - 0.02; t += 0.02) { const now = way * speed(name, beat, t); assert(now < last && now > 0, `${name} slows`); last = now; }
    assert(last < 0.25 * way * speed(name, beat, a - 0.1), `${name} has all but stopped`);
  }
});

// (release round, 2026-12-22: at 2.4 to 3.1 turns a second the three dark jaws crossed the bright chuck face 7 to 9 times a second in the
// close views and strobed. More than three flashes a second over a large part of the view is a risk for photosensitive viewers. A jaw
// has steps: each pass is two or three changes from dark to bright, so 1.5 jaws a second is the most.)
test('The chuck as drawn never turns faster than its one slow speed, so its jaws do not strobe', async () => {
  assert(LATHE_SPINDLE.turnsPerSecond * LATHE_SPINDLE.jaws <= 1.5, `${LATHE_SPINDLE.turnsPerSecond * LATHE_SPINDLE.jaws} jaws a second`);
  const root = new URL('../../assets/studio-motion/', import.meta.url), catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
  const state = STEERING_RIG.prepare(JSON.parse(await readFile(new URL(catalog.projects.steering.manifest, root), 'utf8')));
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), step = 1 / 60;
  // the loaded chuck, and the plain ones that stand in for it
  const chucks = [STEERING_TOUR.assets.parts.find((item) => item.name === 'kit-chuck'), ...MADE_PROCEDURAL.filter((item) => /^made-(lathe|cage)-chuck/.test(item.name))];
  assert.equal(chucks.length, 5);
  for (const chuck of chucks) for (const beat of [beats[0], beats[2]]) {
    let last = null, seen = 0, fastest = 0;
    for (let t = beat.start + 0.002; t < beat.end; t += step) {
      const pose = STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(t), t, channelsAt });
      const at = chuck.name === 'kit-chuck' ? STEERING_RIG.transform(state, pose, { spec: chuck, name: chuck.name, group: chuck.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] }) : chuck.place(pose.channels, pose);
      // (the change of ends is a cut, made out of the picture)
      if (!at?.visible || cutsOf(timeline).some(([a, b]) => t - step < b && t > a)) { last = null; continue; }
      if (last) { const q = at.quaternion, turned = 2 * Math.acos(Math.min(1, Math.abs(q.reduce((sum, v, i) => sum + v * last[i], 0)))) / (2 * Math.PI) / step; fastest = Math.max(fastest, turned); seen++; }
      last = at.quaternion;
    }
    if (seen) assert(Math.abs(fastest - LATHE_SPINDLE.turnsPerSecond) < 0.01, `${chuck.name} in ${beat.id}: ${fastest.toFixed(3)} turns a second at most`);
  }
});

// (wow-20261222) The renderer puts a set's files on the stage all together or not at all (assets.sets); so the sets are the files each
// picture shows, and no picture shows files of two.
test('The sets of files that come on together are the files the pictures show', async () => {
  const { sets, files, parts } = STEERING_TOUR.assets, root = new URL('../../assets/studio-motion/', import.meta.url);
  assert.deepEqual(sets.flat().sort(), Object.keys(files).sort(), 'every file in one set');
  const catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8')), state = STEERING_RIG.prepare(JSON.parse(await readFile(new URL(catalog.projects.steering.manifest, root), 'utf8')));
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), used = new Map(sets.map((set) => [set, new Set()]));
  for (let t = 0; t < timeline.duration; t += 0.05) {
    const pose = STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(t), t, channelsAt });
    const shown = new Set(parts.filter((spec) => STEERING_RIG.transform(state, pose, { spec, name: spec.name, group: spec.group || spec.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] })?.visible).map((spec) => spec.file));
    if (!shown.size) continue;
    const set = sets.filter((item) => item.some((id) => shown.has(id))); assert.equal(set.length, 1, `one set at ${t.toFixed(2)} s: ${[...shown]}`);
    for (const id of shown) used.get(set[0]).add(id);
  }
  for (const [set, seen] of used) assert.deepEqual([...seen].sort(), [...set].sort());
});

// (steering-process-20261222) The work leads, and the machine introduces it: each machining beat opens on a look at its machine, whole and solid; as
// the view goes in to the work its castings go into the page's white, from their far ends, and are left out once nothing of them is to be seen;
// what holds the work and what cuts it stay, in their own colours.
test('Each machining beat looks at its machine first, then its castings go and the work, what holds it and what cuts it stay', async () => {
  const root = new URL('../../assets/studio-motion/', import.meta.url), catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
  const state = STEERING_RIG.prepare(JSON.parse(await readFile(new URL(catalog.projects.steering.manifest, root), 'utf8'))), { parts } = STEERING_TOUR.assets, mm = MADE_FRAMES.shaft.point(1).reduce((sum, v, i) => sum + (v - MADE_FRAMES.shaft.point(0)[i]) ** 2, 0) ** 0.5;
  const part = (spec) => ({ spec, name: spec.name, group: spec.group || spec.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] });
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
  const at = (item, t) => { const place = STEERING_RIG.transform(state, STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(t), t, channelsAt }), item); return place?.visible ? place : null; };
  const named = (...names) => names.map((name) => { const spec = parts.find((item) => item.name === name); assert(spec, name); return part(spec); });
  const lathe = named('kit-lathe-head', 'kit-lathe-bed', 'kit-lathe-saddle', 'kit-lathe-tail'), mill = named('kit-mill-table', 'kit-mill-head', 'kit-mill-column', 'kit-mill-knee', 'kit-mill-upper', 'kit-mill-ends');
  const gear = [named('kit-chuck', 'kit-lathe-tool', 'kit-lathe-centre'), named('kit-mill-vblock', 'kit-mill-vblock-2', 'kit-mill-cutter'), named('kit-chuck', 'kit-lathe-tool')];
  // [the castings, solid from and to at least, the last of them gone by, a time in the cut, the gear in it]
  for (const [k, [castings, from, to, gone, cut]] of [[lathe, 1.2, 2.4, 6.5, 5], [mill, 0.95, 1.75, 10.86, 4], [lathe, 0.3, 0.6, 2.6, 4.9]].entries()) {
    const beat = beats[k], solid = (place) => place && place.fade.presence === 1 && place.fade.near > 700 * mm; // (the headstock ends nearer than that: at rest no white shows on it)
    for (let t = from; t <= to; t += 0.05) for (const item of castings) assert(solid(at(item, beat.start + t)), `${beat.id}: ${item.name} stands solid at ${t.toFixed(2)} s`);
    // nothing of a casting is left when it stops being drawn, so nothing is seen to go (but for the mill's head, which goes up out of the picture with its cutter and gives way to the drill's)
    for (const item of castings.filter(({ name }) => name !== 'kit-mill-head')) {
      let last = null, lastAt = 0;
      for (let t = 0.02; t < beat.duration - 0.01; t += 0.01) { const place = at(item, beat.start + t); if (place) { last = place; lastAt = t; } }
      assert(lastAt <= gone || last.fade.presence === 0, `${beat.id}: ${item.name} is still there ${lastAt.toFixed(2)} s in`);
      assert(last.fade.presence < 0.02 || last.fade.far < 161 * mm, `${beat.id}: ${item.name} is white before it is left out`);
    }
    // the gear keeps its colour for the first 40 mm round its own place at least
    for (const item of gear[k]) { const place = at(item, beat.start + cut); assert(place, `${beat.id}: ${item.name} in the cut`); assert(place.fade.presence === 1 && place.fade.near >= 40 * mm, `${beat.id}: ${item.name} keeps its colour`); }
  }
  // each of these pictures fades out under the page's title; the cage's stock ends in the plain steel's look before the model's part takes its place
  for (const beat of beats) assert.equal(beat.overlays.filter((item) => item.kind === 'edge').length, 1, beat.id);
  const settled = (t) => TOUR_STOCK.settle({ cageSet: channelAt(timeline, beats[2].start + t, 'cageSet') });
  assert.equal(settled(9.8), 0); assert.equal(settled(12.7), 1);
});

test('Every kit part stands in for a part the tour builds itself, and its file is there', async () => {
  const built = new Set(MADE_PROCEDURAL.map((part) => part.name)), { base, files, parts } = STEERING_TOUR.assets;
  for (const file of Object.values(files)) await access(new URL(`../../${base.replace('./', '')}${file.file}`, import.meta.url));
  for (const part of parts) {
    assert(files[part.file], `${part.name}: in a file`);
    for (const name of [part.replaces || []].flat()) assert(built.has(name), `${part.name} stands in for ${name}`);
  }
});

// (the integration round) The renderer tells parts apart by a number of 8 bits: 253 of them, the model's own, the ones the tour
// builds and every mesh of every loaded file, all three kits at once (a page left open has them all).
test('Every kit loaded together fits the part slots; every file in their folders is loaded by something, 3.1 MB in all at most', async () => {
  const root = new URL('../../', import.meta.url), { base, files, parts } = STEERING_TOUR.assets, folder = new URL(base.replace('./', ''), root);
  const catalog = JSON.parse(await readFile(new URL('assets/studio-motion/index.json', root), 'utf8'));
  const manifest = JSON.parse(await readFile(new URL(`assets/studio-motion/${catalog.projects.steering.manifest}`, root), 'utf8'));
  const slots = new Map();
  for (const [id, { file }] of Object.entries(files)) {
    const raw = await readFile(new URL(file, folder)), glb = raw[0] === 0x1f ? gunzipSync(raw) : raw, json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
    const meshes = (index) => { const node = json.nodes[index]; return (node.mesh === undefined ? 0 : json.meshes[node.mesh].primitives.length) + (node.children || []).reduce((sum, child) => sum + meshes(child), 0); };
    for (const part of parts.filter((item) => item.file === id)) {
      const from = part.node ? [json.nodes.findIndex((node) => node.name === part.node)] : json.scenes[json.scene || 0].nodes;
      assert(from.every((index) => index >= 0), `${part.name}: ${file} has a node ${part.node}`);
      const count = from.reduce((sum, index) => sum + meshes(index), 0); assert(count > 0, `${part.name}: ${file} has a mesh for it`);
      slots.set(part.name, count);
    }
  }
  const built = STEERING_TOUR.rig.procedural.length, loaded = [...slots.values()].reduce((sum, count) => sum + count, 0), total = manifest.nodes.length + built + loaded;
  assert.equal(slots.size, parts.length);
  console.log(`# part slots: ${manifest.nodes.length} of the model + ${built} built + ${loaded} loaded = ${total} of 253`);
  assert(total <= 253, `${manifest.nodes.length} of the model, ${built} built, ${loaded} loaded: ${total} of 253`);
  // the files: each named by the tour or by a loaded module, and what a page takes of them (the phone's lathe stands in for the wide one's)
  // (steering-process-20261222: the close mill has a folder of its own, so files are told apart by where they are, not by name alone; the mill it replaces
  // stays published in the first folder and is loaded by nothing)
  const RETIRED = 'steering-machines-20261221/mill.glb.gz', light = 'lathe-light.glb.gz';
  const models = [...new Set([...Object.values(files).map(({ file }) => new URL(file, folder).href), new URL(light, folder).href, new URL(STEERING_TOUR.fine.url, root).href])];
  assert(!models.some((href) => href.endsWith(RETIRED)), 'the retired mill is asked for');
  const names = await readdir(folder), sources = await Promise.all(['project-model-tour-steering-20261221.js', 'project-model-tour-assets-20261221.js', 'project-model-tour-render-20261221.js', `${base.replace('./', '')}shop-materials.js`].map((name) => readFile(new URL(name, root), 'utf8')));
  assert(sources[0].includes(`'${light}'`), 'the phone\'s lathe is named');
  let sum = 0;
  for (const place of new Set(models.map((href) => new URL('./', href).href))) for (const name of await readdir(new URL(place))) {
    const here = new URL(name, place).href, bare = name.replace(/[.][a-z]+$/, '');
    if (here.endsWith(RETIRED)) continue;
    assert(name.endsWith('.glb.gz') ? models.includes(here) : sources.some((text) => text.includes(name) || text.includes("'" + bare + "'")), `${here.slice(root.href.length)}: nothing loads it`);
    sum += (await readFile(new URL(here))).length;
  }
  // (wow-20261222: the folder is served for good, so its finishes are the ones its files name, and no others)
  const finishes = new Set(), listed = [...sources[3].matchAll(/^  '(shop-[a-z-]+)':/gm)].map((row) => row[1]);
  for (const name of names.filter((item) => item.endsWith('.glb.gz'))) {
    const data = gunzipSync(await readFile(new URL(name, folder)));
    for (const material of JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12))).materials || []) if (material.name.startsWith('shop-')) finishes.add(material.name);
  }
  assert.deepEqual(listed.sort(), [...finishes].sort());
  const lathes = await Promise.all(['lathe.glb.gz', 'lathe-light.glb.gz'].map(async (name) => (await readFile(new URL(name, folder))).length));
  for (const other of lathes) assert(sum - other <= 3.2e6, // (steering-jig-20270115: 0.07 MB, the upper cage's welding jig; steering-mk7-20270110: was 3e6; the Mk.7 steering and its joint are 0.26 MB)
    `${sum - other} bytes`);
  console.log(`# the files a page takes: ${lathes.map((other) => sum - other).reverse().join(' bytes, on a phone ')}`);
});
