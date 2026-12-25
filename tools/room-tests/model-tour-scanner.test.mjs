// The LiDAR scanner's model tour (project-model-tour-scanner-20261223.js) in Node, without a browser: its timeline and chapters, exact
// seeking, hand-overs without a jump, its words against the page's data, what it must not say, the machine inside its own travel, the
// switches pressed when it is home, the beam, every part back in its place, and the separate pieces' files. Its live calibration and live
// scan: model-tour-scanner-live.test.mjs.
// The Chrome side: tools/hero-tests/model-tour-scanner.test.cjs; clearances: tools/model-tour/scanner-tour/clearance.mjs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import test from 'node:test';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beatIndexAt, cameraAt, captionAt, channelAt, closedBodies, lightAt, lineWeight, overlayDraw, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import * as MODULE from '../../project-model-tour-scanner-20261223.js';
import { ASSETS, BOX, BUILT, FRAME, FRAME_DONE, LENS, OBJECT, RESTING, RIG, RING, SCREW_PARTS, WOUND, cardAt, objectAt, unitAt, unitOf } from '../../project-model-tour-scanner-rig-20261223.js';
import { HOME, LEVERS, TRAVEL, UNITS_PER_MM, cardPose, leverAngle, toModel } from '../../studio-scanner-motion-20261223.js';
import { at as bodyAt, bodies } from '../scanner-20261223/contact.mjs';
import { decode, readPackage } from '../steering-assembly-20261223/check.mjs';
import { at, channelsAt, pack, parts, rig, state, timeline } from '../model-tour/scanner-tour/stage.mjs';
import { CIRCUIT_PIECES, WIRES } from '../../project-model-tour-scanner-circuit-20261224.js';
import { PROPS } from '../model-tour/scanner-tour/kits.mjs';

const { TOUR } = MODULE;
const root = new URL('../../', import.meta.url), read = (name) => readFileSync(new URL(name, root), 'utf8');
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id);
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').replace(/['’]/g, '’').trim().replace(/[.]$/, '').toLowerCase();
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const round = (value) => JSON.parse(JSON.stringify(value, (key, v) => (typeof v === 'number' ? +v.toFixed(9) : v)));
const PIECES = ASSETS.parts.map(({ name }) => ({ name, group: name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] }));
const poseAt = (t) => rig.pose(state, { channels: channelsAt(t), t });
const placement = (t) => { const pose = poseAt(t); return [...parts.map(({ own }) => own), ...PIECES].map((part) => [part.name, rig.transform(state, pose, part)]); };
const snapshot = (t) => { const beat = timeline.beats[beatIndexAt(timeline, t)];
  return round({ camera: cameraAt(timeline, t), channels: channelsAt(t), placement: placement(t).map(([name, { position, quaternion, visible = true, opacity = 1 }]) => [name, position, quaternion, visible, opacity]), caption: captionAt(timeline, t), light: lightAt(timeline, t),
    overlays: beat.overlays.map((overlay) => overlayDraw(overlay, t, beat)) }); };

const DESIGN = ['result', 'goal', 'servo', 'drive', 'homing', 'circuit', 'calibration', 'raster', 'reconstruction'], FABRICATION = ['frame', 'tolerance', 'box', 'status'];

test('The engine lists the scanner\'s tour; two chapters, 120 seconds at most; every caption stands long enough for its words', () => {
  assert.equal(TOUR_MODULES.scanner, './project-model-tour-scanner-20261223.js');
  assert.equal(TOUR.key, 'scanner'); assert.equal(TOUR.sourceMotion, false);
  assert.deepEqual(timeline.beats.map(({ id }) => id), [...DESIGN, ...FABRICATION]);
  assert.deepEqual(timeline.chapters.map(({ label, count }) => [label, count]), [['Design', DESIGN.length], ['Fabrication', FABRICATION.length]]);
  assert(timeline.duration <= 120 + 1e-9, `${timeline.duration} s`);
  assert.equal(new Set(timeline.beats.map(({ eyebrow }) => eyebrow)).size, timeline.beats.length, 'each step has a name of its own in the timeline');
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption, longest = Math.max(...['line', 'phoneLine'].filter((key) => beat[key]).map((key) => words(beat.title.text) + words(beat[key].text)));
    assert(b - a >= Math.max(4.3, 0.18 * longest) - 1e-9, `${beat.id}: ${(b - a).toFixed(2)} s for ${longest} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its still picture shows the words whole`);
  }
  assert.deepEqual(tourConflicts(timeline), []);
});

test('The page registers the same tour: its id, steps, chapters and footprint, and the covers the model has at frame 0', () => {
  const renderer = read('case-study.js'), entry = Function(`return ${/scanner: (\{ id: .*\}),?\r?\n/.exec(renderer)[1]}`)();
  assert.equal(entry.id, TOUR.id); assert.equal(entry.steps, TOUR.beats.length); assert.deepEqual(entry.chapters, timeline.chapters.map(({ label, count }) => [label, count]));
  assert.deepEqual(entry.footprint, { ...TOUR.footprint }); assert.equal(`./project-model-tour-scanner-${entry.module}.js`, TOUR_MODULES.scanner);
  const covers = /TOUR_COVERS = \{[^}]*scanner: '([^']+)'/.exec(renderer)[1];
  for (const width of [480, 960, 1200, 1800]) assert(existsSync(new URL(`${covers}scanner-wide-${width}.webp`, root)), `cover ${width}`);
});

test('The last picture is the first one, to the bit; seeking is exact both ways', () => {
  const rest = at({ ...RESTING });
  for (const t of [0, timeline.duration]) {
    const now = snapshot(t), list = at(channelsAt(t));
    assert.deepEqual([now.camera.from, now.camera.to, now.camera.u || 0], [0, 0, 0]);
    assert.equal(now.caption.index, -1); assert(now.overlays.every((drawn) => drawn === 0));
    assert.equal(list.length, parts.length);
    list.forEach((body, k) => { assert.deepEqual([body.p, body.q], [rest[k].p, rest[k].q], body.name); assert.equal(body.position, rest[k].position, `${body.name}: the package's own points`); });
    for (const { name } of PIECES) assert.equal(placement(t).find(([part]) => part === name)[1].visible, false, name);
  }
  const times = Array.from({ length: 300 }, (unused, i) => i / 299 * timeline.duration), forward = times.map(snapshot);
  assert.deepEqual([...times].reverse().map(snapshot).reverse(), forward);
  // The points the rig writes itself (belt, sleeves, leads, single screws), too: the same bytes whatever was written before.
  const bent = (t) => at(channelsAt(t)).filter(({ wrote }) => wrote).map(({ name, position }) => [name, createHash('sha256').update(position).digest('hex')]);
  const some = [2.1, 13.4, 27, 36.6, 61, 79.2, 84.9, 95.1, 101], once = some.map(bent);
  assert(once.every((list) => list.length >= 1)); assert.deepEqual([...some].reverse().map(bent).reverse(), once);
});

test('With the tour\'s channels the machine moves as the package\'s own functions move it', () => {
  const list = bodies(pack), point = (b, v) => { const [x, y, z, w] = b.q, P = b.position, [a, c, d] = [P[3 * v], P[3 * v + 1], P[3 * v + 2]], u = 2 * (y * d - z * c), n = 2 * (z * a - x * d), t = 2 * (x * c - y * a); return [a + w * u + y * t - z * n + b.p[0], c + w * n + z * u - x * t + b.p[1], d + w * t + x * n - y * u + b.p[2]]; };
  for (const share of [0.21, 0.5]) {
    const own = { lift: 0, across: 0, tilt: 0, pan: 0, press: 0, ...cardPose(share) };
    for (const body of at({ ...RESTING, lift: own.lift, across: own.across })) {
      const other = bodyAt(list.find(({ name }) => name === body.name), own);
      for (let v = 0; v < body.position.length / 3; v += 29) { const a = point(body, v), b = point(other, v); assert(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.01 * UNITS_PER_MM, body.name); }
    }
  }
});

// How much of a part is there: the rig's own, times what its beat fades (`clear`: gone from the end of `out` to the start of `in`).
const CLEARS = timeline.beats.flatMap((beat) => (beat.clear || []).map(({ parts: list, out, in: back }) => ({ list: new Set(list), out: out && out.map((s) => s + beat.start), back: back && back.map((s) => s + beat.start), end: beat.end })));
const share = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const cleared = (name, t) => CLEARS.filter(({ list }) => list.has(name)).reduce((shown, { out, back, end }) => Math.min(shown, t >= end ? 1 : Math.max(out ? 1 - share(t, out) : 0, back ? share(t, back) : 0)), 1);

test('Nothing jumps: between two pictures no part moves or appears by a step', () => {
  // (once the scanner is away, and the ring stands alone beside its picture, the machine goes back to where the frame's beat begins)
  const step = 1 / 60, alone = [beatOf('reconstruction').start + 0.6, beatOf('frame').start + 0.02], moves = new Map();
  const picture = (t) => placement(t).map(([name, { position, visible = true, opacity = 1, fade }]) => ({ name, position, there: visible ? opacity * (fade?.presence ?? 1) * cleared(name, t) : 0 }));
  let before = picture(0);
  for (let t = step; t <= timeline.duration; t += step) {
    const now = picture(t);
    if (t < alone[0] || t > alone[1]) now.forEach(({ name, position, there }, i) => {
      const old = before[i];
      if (((CIRCUIT_PIECES.includes(name) || WIRES.includes(name)) && channelsAt(t).box > 6.2) || parts[i]?.group === 'box_shade' || name === 'sleeve_sensor') return; // (inside the closed, wrapped box; the cable is laid out of the box from nothing on)
      assert(Math.abs(there - old.there) < 0.3, `${name} goes from ${old.there.toFixed(2)} to ${there.toFixed(2)} at ${t.toFixed(3)}`);
      if (Math.min(there, old.there) < 0.02) return;
      const move = Math.hypot(...position.map((v, k) => v - old.position[k])) / UNITS_PER_MM;
      if (move > (moves.get(name) || 0)) moves.set(name, move);
      assert(move < (/^foil_.*_top$/.test(name) || beatIndexAt(timeline, t) === DESIGN.indexOf('circuit') ? 16 : 12), `${name} moves ${move.toFixed(1)} mm in 1/60 s at ${t.toFixed(3)}`);
    });
    before = now;
  }
  assert(moves.size > 100);
});

test('The machine goes pale and comes back in full colour over half a second or more, never in one picture', () => {
  let changes = 0;
  for (const { own: { name, group } } of parts) for (let t = 1 / 120; t < timeline.duration; t += 1 / 60) {
    const step = Math.abs(lineWeight(timeline, t, name, group) - lineWeight(timeline, t - 1 / 60, name, group));
    if (step) changes++;
    assert.ok(step <= 0.05, `${name} at ${t.toFixed(2)}: ${step}`);
  }
  assert.ok(changes > 1000, 'and it does go pale');
});

test('Every word on the stage is the page\'s own, from the field it names', () => {
  const strings = stageStrings(TOUR);
  assert(strings.length >= 24);
  for (const { beat, field: slot, text, source } of strings) {
    if (source === null) { assert(['Origin', '>10°'].includes(text) || beat === 'circuit' /* (names of its parts: words of the page, model-tour-scanner-circuit.test.mjs) */ || (beat === 'calibration' && slot === 'overlay:errors:tick' && /^\d+%?$/.test(text)), `${beat}/${slot}: "${text}" is one of the two marks or a number on the plot's axes`); continue; }
    const value = field(source);
    assert.equal(typeof value, 'string', `${beat}/${slot}: ${source}`);
    assert(fold(value).includes(fold(text)), `${beat}/${slot}: "${text}" is in ${source}`);
    assert.match(source, /^(caseStudyData|projectData|caseStudySupplements)\.scanner\./);
  }
  for (const beat of TOUR.beats) if (beat.evidence) assert.match(beat.evidence.source, /^caseStudyData\.scanner\.engineering\.checks\[\d\]\[3\]$/, `${beat.id}: its tag is the check row's own`);
});

test('It keeps silent about who did what, what is not measured and what does not fit', () => {
  const said = [...stageStrings(TOUR).map(({ text }) => text), ...TOUR.beats.map(({ eyebrow }) => eyebrow), ...TOUR.beats.flatMap(({ overlays = [] }) => overlays.map(({ say }) => say?.text || ''))].join(' | ');
  const mates = [...JSON.stringify([roots.caseStudyData.scanner.summary, roots.projectData.scanner.highlights, roots.projectData.scanner.details]).matchAll(/(?:with|teammate) ([A-Z][a-z]+ [A-Z][a-z]+)/g)].map((found) => found[1]);
  assert.deepEqual(mates, [], 'the page and the tour name no teammate');
  assert(!/microstep|\bI\b|\bmy\b|\bwe\b|laser|infrared|\d\s?mm (error|accuracy)/i.test(said));
  assert(!/print(ed)? by|cut by/i.test(said)); assert(!/[↗↖↘↙一-鿿]/.test(said));
});

test('The machine stays inside its own travel, and home is on both switches', () => {
  for (let t = 0; t <= timeline.duration; t += 0.02) {
    const { lift, across, press, pan, tilt } = channelsAt(t);
    // (while the frame is put together the gantry comes down from the lead screws' ends: over its travel, for as long as the top clamps are not there)
    const top = channelsAt(t).frame < FRAME.top_left.at[0] ? WOUND : TRAVEL.lift[1];
    assert(lift >= TRAVEL.lift[0] - 1e-9 && lift <= top + 1e-9 && across >= TRAVEL.across[0] - 1e-9 && across <= TRAVEL.across[1] + 1e-9, `travel at ${t.toFixed(2)}: ${lift}, ${across}`);
    if (lift < HOME.below) assert(across >= HOME.across - 1e-9, `low and too far left at ${t.toFixed(2)}`);
    assert(press >= 0 && press <= 1 && Math.abs(pan) <= 12 + 1e-9 && Math.abs(tilt) < 8);
  }
  for (const [id, seconds] of [['homing', 6.5], ['status', 5.0]]) {
    const c = channelsAt(beatOf(id).start + seconds);
    assert(Math.abs(c.lift - HOME.lift) < 1e-6 && Math.abs(c.across - HOME.across) < 1e-6, `${id}: home`);
    for (const name of Object.keys(LEVERS)) assert(leverAngle(name, c) < leverAngle(name, { lift: 0, across: 60 }) - 0.05, `${id}: the ${name} switch is pressed`);
  }
  // Y first, then X: the carriage does not start before the gantry is down.
  const start = beatOf('homing').start; let down = null, moved = null;
  for (let s = 0; s < 7.5; s += 0.01) { const c = channelsAt(start + s); if (down === null && c.lift <= HOME.lift + 1e-6) down = s; if (moved === null && c.across < channelsAt(start).across - 0.01) moved = s; }
  assert(down !== null && moved > down, `down at ${down}, across from ${moved}`);
});

test('Every screw of the frame comes with the part it goes through and is turned home when that part is there; the lead screws wind the gantry down', () => {
  const beat = beatOf('frame'), at0 = (clock) => channelsAt(beat.start + 0.3 + clock), D = 1 / 30;
  const own = new Map(parts.filter(({ name }) => SCREW_PARTS.includes(name)).map((part) => [part.name, closedBodies(part.position, part.index)])); // (which points are which screw, as the package lies)
  const middle = (body) => { const o = body.p; return own.get(body.name).map(({ vertices }) => [0, 1, 2].map((k) => vertices.reduce((sum, v) => sum + body.position[3 * v + k], 0) / vertices.length + o[k])); };
  const home = new Map(at({ ...RESTING }).map((body) => [body.name, body])), names = SCREW_PARTS.filter((name) => name !== 'back_fan_screws'), rest = new Map(names.map((name) => [name, middle(home.get(name))]));
  // (a screw whose part has not come is drawn to a point)
  const there = (body, k) => { const { vertices } = own.get(body.name)[k], xs = vertices.map((v) => body.position[3 * v]); return Math.max(...xs) - Math.min(...xs) > UNITS_PER_MM; };
  // how far each still is from its place when it is on the stage and stands still: its own way out of the hole, no more
  let looked = 0;
  for (let clock = 0; clock < FRAME_DONE; clock += D) {
    const now = new Map(at(at0(clock)).map((body) => [body.name, body])), next = new Map(at(at0(clock + 0.1)).map((body) => [body.name, body]));
    for (const name of names) if (now.has(name) && next.has(name)) { const a = middle(now.get(name)), b = middle(next.get(name)); a.forEach((p, k) => { if (!there(now.get(name), k)) return; const off = Math.hypot(...p.map((v, c) => v - rest.get(name)[k][c])) / UNITS_PER_MM, moves = Math.hypot(...p.map((v, c) => v - b[k][c])) / UNITS_PER_MM; if (moves < 0.01) { looked++; assert(off < 12.5, `${name}, screw ${k}, waits ${off.toFixed(1)} mm from its place at ${clock.toFixed(2)}`); } }); }
  }
  assert(looked > 1000);
  // the gantry: down on the ends of the lead screws first, then only as they turn
  const gantry = (clock) => unitAt('gantry', at0(clock)).offset[1]; assert.equal(gantry(FRAME.gantry.at[1]), 0);
  for (let clock = FRAME.gantry.at[0]; clock < FRAME.gantry.at[1]; clock += D) assert.equal(at0(clock).lift, WOUND); assert(at0(FRAME_DONE + 0.2).lift < 0);
});

test('A sheet of foil comes whole: while its top lap stands up, nothing of the lap is left lying in the air; folded, it is the package\'s own', () => {
  // (points above the box's edge and beyond the fold, machine axes, counted from the sheet's own place at that moment)
  const beyond = { foil_front: ([, y, z]) => y > 144.3 && z < 60, foil_left: ([x, y]) => y > 146.5 && x > 187, foil_right: ([x, y]) => y > 146.5 && x < 342 }, zero = toModel([0, 0, 0]);
  const turn = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
  for (const [unit, over] of Object.entries(beyond)) {
    const count = (channels) => { const [dx, dy, dz] = unitAt(unit, channels).offset; let found = 0;
      for (const { name, position, p, q } of at(channels)) if (name === unit || name.startsWith(`${unit}_`)) for (let v = 0; v < position.length; v += 3) {
        const [x, y, z] = turn(q, position.slice(v, v + 3)).map((value, k) => (value + p[k] - zero[k]) / UNITS_PER_MM);
        if (over([x - dx, z - dy, -y - dz])) found++;
      }
      return found; };
    assert.equal(count(channelsAt(beatOf('box').start + 0.9 + BOX[unit].at[1] - 0.1)), 0, unit); assert(count(RESTING) > 60, unit);
  }
});

test('The emergency stop goes down and the motors stand from then on', () => {
  const beat = beatOf('circuit'); let stopped = null;
  for (let s = 0; s < beat.duration; s += 0.01) if (stopped === null && channelsAt(beat.start + s).press >= 1) stopped = s;
  assert(stopped > 0); // (the motors on the plane, whose turns these are, stand once their coils are dead)
  const held = channelsAt(beat.start + stopped + 0.5);
  for (let s = stopped + 0.5; s < 14.7; s += 0.05) for (const name of ['lift', 'across', 'pan', 'tilt', 'turnX', 'turnY']) assert.equal(channelsAt(beat.start + s)[name], held[name], `${name} at ${s.toFixed(2)}`);
});

test('What is drawn over the model: the beam from the lens to what it meets, and only what comes and goes', () => {
  const at3 = (name, t) => rig.points[name](state, poseAt(t)), gap = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])) / UNITS_PER_MM;
  assert.deepEqual(tourConflicts(timeline), []);
  for (const { id, overlays } of timeline.beats) for (const overlay of overlays) { assert(['mark', 'errors', 'scan'].includes(overlay.kind), id); assert(overlay.kind === 'scan' ? (id === 'raster' ? overlay.draw && !overlay.out : id === 'reconstruction' && !overlay.draw && overlay.out) : overlay.draw && overlay.out, `${id}: everything drawn comes and goes (the scan's picture goes on from one beat into the next)`); }
  assert.deepEqual(timeline.beats.filter(({ overlays }) => overlays.length).map(({ id }) => id), ['goal', 'servo', 'homing', 'circuit', 'calibration', 'raster', 'reconstruction', 'tolerance']);
  // The beam meets the card; through a gap in the ring it goes on past it.
  const goal = beatOf('goal').start, servo = beatOf('servo').start;
  for (const [t, far, by] of [[goal + 3, 300, 3], [goal + 4.8, 374, 8], [goal + 6.2, 300, 3], [servo + 1.7, 296, 4], [servo + 6, 296, 4]]) assert(Math.abs(gap(at3('lens', t), at3('spot', t)) - far) < by, `at ${t.toFixed(2)}: ${gap(at3('lens', t), at3('spot', t)).toFixed(1)} mm, not ${far}`);
  // The head turned aside: by a little more than the ten degrees of the sentence, and back before the carriage moves.
  const way = (name, t) => { const v = at3(name, t).map((x, k) => x - at3('lens', t)[k]), l = Math.hypot(...v); return v.map((x) => x / l); }, apart = (t) => Math.acos(Math.min(1, way('spot', t).reduce((sum, x, k) => sum + x * way('straight', t)[k], 0))) * 180 / Math.PI;
  assert(apart(servo + 3) > 11 && apart(servo + 3) < 13); assert(apart(servo + 1.8) < 1e-4 && apart(servo + 4.7) < 1e-4 && apart(servo + 6) < 1e-4);
  assert(beatOf('servo').channels.across.filter(([t]) => t >= 1.4 && t <= 4.7).every(([, across]) => across === 60));
});

test('Every piece of the frame and of the box comes home and none is left out', () => {
  const units = new Set(parts.map(({ name, group }) => unitOf(name, group)));
  for (const unit of units) assert(FRAME[unit] || BOX[unit] || ['wires', 'cable'].includes(unit), unit);
  const whole = at({ ...RESTING }), built = at({ ...RESTING, frame: BUILT - 1e-9, box: BUILT - 1e-9 });
  // (the wires come last of all, when both clocks have run out)
  const all = whole.filter(({ group, name }) => unitOf(name, group) !== 'wires');
  assert.deepEqual(built.map(({ name }) => name), all.map(({ name }) => name)); built.forEach((body, k) => assert(body.p.every((v, c) => Math.abs(v - all[k].p[c]) < 1e-9), body.name));
  // Before the box is built there is none of it on the frame.
  assert(at({ ...RESTING, box: -1 }).every(({ group }) => !['box', 'box_back', 'foil_front', 'foil_left', 'foil_right', 'wires'].includes(group)));
});

test('The separate pieces are the files their names say, with a finish for each; the ring\'s outline is the piece\'s own', () => {
  for (const [name, { file }] of Object.entries(ASSETS.files)) {
    const bytes = readFileSync(new URL(ASSETS.base + file, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0, 16), file.split('.')[1], name); assert(bytes.length < 400000, name);
  }
  assert(read('vercel.json').includes('/assets/model-tour/scanner-20261223/'));
  const props = readPackage(PROPS);
  const face = props.manifest.nodes.filter((n) => n.group === 'ring' && /face|tape/.test(n.name)).map((n) => ({ p: decode(props, n.geometry.position), i: decode(props, n.geometry.index) }));
  const inside = (x, y) => face.some(({ p, i }) => { for (let t = 0; t < i.length; t += 3) { const P = [0, 1, 2].map((k) => [p[3 * i[t + k]] / UNITS_PER_MM, p[3 * i[t + k] + 1] / UNITS_PER_MM]), s = [0, 1, 2].map((k) => (P[(k + 1) % 3][0] - P[k][0]) * (y - P[k][1]) - (P[(k + 1) % 3][1] - P[k][1]) * (x - P[k][0])); if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) return true; } return false; });
  let same = 0, all = 0; for (let y = 49; y <= 171; y += 4) for (let x = -60; x <= 60; x += 4) { all++; same += inside(x, y) === cardAt(x, y); }
  assert(same / all > 0.94, `${same} of ${all}`);
  // The live scan's ring is that one on a longer stem: the same outline, so much higher, standing on the floor.
  for (let y = 49; y <= 171; y += 4) for (let x = -60; x <= 60; x += 4) if (Math.hypot(x, y - RING.middle) <= RING.radius && y > 60) assert.equal(objectAt(x, y + OBJECT.middle - RING.middle), cardAt(x, y));
  assert(Math.abs(OBJECT.middle - (RING.middle + OBJECT.stem - 9.6)) < 0.01);
});

test('The list of parts is the package\'s own', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('tools/model-tour/scanner-tour/parts.mjs', root)), '--check'], { stdio: 'pipe' });
});
