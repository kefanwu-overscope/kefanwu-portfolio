// The brake tour's two beats about heat (project-model-tour-brake-heat-20261223.js) in Node, without a browser: the thinned run against the
// page's own numbers, the disc's colour from its temperature and no other part's, the disc's pace from the speed, the pads closed while the car brakes, the
// arrows only when they are true, the curve's room, and that every picture is a function of the time alone. The Chrome side:
// tools/hero-tests/model-tour-brake-heat.test.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildTimeline, channelAt, overlayDraw, tourConflicts } from '../../project-model-tour-20261221.js';
import { TOUR, TURN, PARTS } from '../../project-model-tour-brakeSim-20261223.js';
import { LINE, SEGMENTS } from '../../assets/model-tour/brake-track-20261227/track.js';
import { alongLine, LONG, placeAt, segmentAt, SIZE, TRACK_LAP } from '../../project-model-tour-brake-track-20261227.js';
import { doingAt, metresAt, ZONES } from '../../project-model-tour-brake-heat-20261223.js';
import { AMBIENT, BRAKED, clock, END, FLAT, HEAT, LAP, LAPS, liveRoom, PACE, RUN, shownLaps, speedAt, withHeat, worn } from '../../project-model-tour-brake-heat-20261223.js';
import { rampColour, tintAt, toolkit } from '../../project-model-tour-toolkit-20261223.js';

const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8'), folder = 'assets/model-tour/brake-heat-20270107/';
const timeline = buildTimeline(TOUR), beatOf = (id) => timeline.beats.find((beat) => beat.id === id), own = (id) => TOUR.beats.find((beat) => beat.id === id);
const HEATIN = own('thermal-model'), LIVE = own('thermal-result'), curve = LIVE.overlays.find(({ kind }) => kind === 'live');
const clampAt = (beat, t) => channelAt(timeline, beatOf(beat.id).start + t, 'clamp'), spinAt = (beat, t) => channelAt(timeline, beatOf(beat.id).start + t, 'spin');

test('The thinned run gives the page\'s own numbers: 94.2 % of the time in the band after three laps, 340 to 458 °C in the last lap (V3)', () => {
  const { x, y, at } = RUN.rotor; let inside = 0, all = 0;
  assert.equal(LAPS, 22); assert(Math.abs(x.at(-1) - END) < 0.01); assert.equal(at(0), 23);
  for (let s = 3 * LAP; s < END; s += 0.01) { all += 1; if (at(s) >= 350 && at(s) <= 450) inside += 1; }
  assert(Math.abs(100 * inside / all - 94.2) < 0.08, `${100 * inside / all}`);
  const last = [...y].filter((unused, i) => x[i] >= 21 * LAP - 0.01); assert(Math.abs(Math.min(...last) - 340.4) < 0.11 && Math.abs(Math.max(...last) - 457.8) < 0.06);
  assert.match(LIVE.line.text, /^94\.2% of time at 350–450°C after three warm-up laps/); assert.equal(LIVE.evidence.text, 'Simulated');
  // Every lap is driven alike; the disc warms only while the car brakes, and cools in between.
  assert.equal(BRAKED.length, 11); assert(Math.abs(speedAt(5) - speedAt(5 + 7 * LAP)) < 1e-9); assert(speedAt(15.7) > 24.5 && speedAt(47.8) < 13.6);
  for (const [a, b, kJ] of BRAKED) if (kJ > 15) assert(at(20 * LAP + b) > at(20 * LAP + a) + 10); else if (!kJ) assert(at(20 * LAP + b) <= at(20 * LAP + a));
  // the file is the one its own provenance describes, small, and names no place on a disk
  const file = readFileSync(new URL(`../../${folder}trace.js`, import.meta.url)), told = JSON.parse(read(`${folder}provenance.json`));
  assert.equal(told.asset.sha256, createHash('sha256').update(file).digest('hex')); assert.equal(told.asset.bytes, file.length); assert(file.length < 32000);
  assert(told.thinning.furthestFromTheRun.rotor_C <= 1); assert(!/\b(PADS|HUB|CALIPER)\b/.test(file.toString('utf8')), 'only what is drawn is published');
  assert(!/[A-Z]:[\\/]|Users|\.m\b|@/.test(file.toString('utf8') + JSON.stringify(told)));
  assert(read('vercel.json').includes(`"/${folder}:path*"`));
});

test('Only the disc wears a colour, one even one from its own temperature, on one scale in both beats', () => {
  for (const beat of [HEATIN, LIVE]) {
    assert.equal(beat.tints.length, 1); assert.deepEqual(beat.tints[0].parts, PARTS.rotor);
    for (const tint of beat.tints) { assert.equal(tint.ramp, HEAT.ramp); assert.equal(tint.range, HEAT.range); }
    assert.equal(beat.overlays.filter(({ kind }) => kind === 'heat').length, 1);
  }
  // The scale starts where the run does, at the model's ambient temperature, not at 0 (the owner, 2026-12-24); nothing in the run is colder.
  assert.equal(AMBIENT, 23); assert.deepEqual(HEAT.range, [AMBIENT, 800]); assert.equal(RUN.rotor.at(0), AMBIENT); assert(RUN.rotor.y.every((value) => value >= AMBIENT));
  // Where the run goes slowly by, the disc's colour is its temperature at that very moment.
  for (const t of [3.4, 3.8, 4.2, 5.4, 7.3, 9.0, 14.5, 16.6]) assert(Math.abs(LIVE.tints[0].value(t) - RUN.rotor.at(curve.time.at(t))) < 1e-9, `at ${t}`);
  // A cool, a working and a hot disc differ clearly, and so do two temperatures a braking apart (CIE76 on the page's colours).
  const lab = (value) => { const [r, g, b] = rampColour(HEAT.ramp, HEAT.range, value).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116), X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const apart = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
  assert(apart(23, 400) > 45 && apart(23, 453) > 50); assert(apart(333, 387) > 14 && apart(347, 421) > 18, `${apart(333, 387)} ${apart(347, 421)}`);
  // not the colours of glowing iron or rust: never more yellow than red
  for (let v = AMBIENT; v <= 800; v += 10) { const [, a, b] = lab(v); assert(b < 17 || b < a * 0.9, `${v}: ${a.toFixed(0)}, ${b.toFixed(0)}`); }
});

test('Heat in, heat out: the pads close, the disc warms and its arrows stand only while they press; the losses show only when they let go', () => {
  const rubs = HEATIN.overlays.filter(({ label }) => label?.text === 'Braking heat'), out = HEATIN.overlays.filter(({ label }) => /^(Convection|Radiation|Conduction)$/.test(label?.text || '')), rotor = HEATIN.tints[0].value;
  assert.equal(rubs.length, 2); assert.equal(out.length, 6);
  for (const { draw, out: [gone] } of rubs) for (let t = draw[0]; t <= gone; t += 0.02) assert(clampAt(HEATIN, t) > 0.999, `pressed at ${t.toFixed(2)}`);
  for (const { draw, out: [, gone] } of out) for (let t = draw[0]; t <= gone; t += 0.02) assert(clampAt(HEATIN, t) < 0.001, `let go at ${t.toFixed(2)}`);
  // it warms under the arrows and cools between them, the second braking the harder one
  const [first, second] = rubs.map(({ draw, out: [gone] }) => rotor(gone) - rotor(draw[0])); assert(first > 45 && second > 1.25 * first, `${first} ${second}`);
  for (const { draw, out: [gone] } of out) assert(rotor(gone) < rotor(draw[0]) - 4);
  const lengths = rubs.map(({ items: [{ from, to }] }) => Math.hypot(...to.map((v, k) => v - from[k]))); assert(lengths[1] > 1.3 * lengths[0], 'a longer arrow for more heat');
  // on the rubbing face itself, from first to last: just off the disc's face, in the ring the lining sweeps, from a lining's end (it reaches 18.6 mm to
  // either side of 7.3 mm under the axle's height) away from the pads; so on no pin, no hub and no caliper
  for (const { items } of rubs) for (const { from, to } of items) {
    const [a, b] = [from, to].map((p) => [p[0], p[1], p[2] - 1.425].map((v) => v / 0.0146981627)); for (const [x, y, z] of [a, b]) assert(x > 2.375 && x < 3.25 && Math.hypot(y, z) > 62.5 && Math.hypot(y, z) < 92, `${[x, y, z]}`);
    const [start, end] = [a[2] + 7.33, b[2] + 7.33]; assert(Math.abs(start) > 18.6 && Math.abs(start) < 24 && Math.sign(end) === Math.sign(start) && Math.abs(end) > Math.abs(start) + 10);
  }
});

test('Braking, live: speed falls, the pads are on the disc, the temperature steps up and the colour with it; then 22 laps, to the end', () => {
  const { time } = curve, slow = [[15.793, 16.158], [25.008, 25.538], [39.945, 40.386], [47.069, 47.839]];
  // The clock runs forwards only, from the first metre to the last.
  let before = -1; for (let t = 0; t <= LIVE.duration; t += 0.01) { const s = time.at(t); assert(s >= before - 1e-9, `${t}`); before = s; }
  assert.equal(time.at(0), 0); assert.equal(time.at(16), END); assert(Math.abs(LIVE.tints[0].value(16) - 457.8) < 0.06);
  const when = (s) => { let a = 0, b = 16; for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (time.at(m) < s) a = m; else b = m; } return b; };
  for (const [a, b] of slow) {
    const [from, to] = [a, b].map(when); assert(to - from >= 0.75, `a braking of ${(to - from).toFixed(2)} s`);
    for (let t = from; t <= to; t += 0.02) assert(clampAt(LIVE, t) > 0.999);
    assert(speedAt(b) < 0.75 * speedAt(a)); assert(LIVE.tints[0].value(to) > LIVE.tints[0].value(from) + 45);
    const pace = (t) => (spinAt(LIVE, t + 0.1) - spinAt(LIVE, t - 0.1)) / 0.2; assert(pace(to) < 0.8 * pace(from), 'and the disc turns slower');
  }
  // It is never heated while it stands: it turns through every braking the pads are seen in, the last one included, and stands only with the pads off.
  for (let t = 3; t < 17.4; t += 0.02) if (clampAt(LIVE, t) > 0.001) assert(spinAt(LIVE, t + 0.05) - spinAt(LIVE, t - 0.05) > 1, `turning at ${t.toFixed(2)}`);
  assert(LIVE.tints[0].value(17.4) - LIVE.tints[0].value(15.75) < 0.1 && clampAt(LIVE, 15.5) > 0.999); assert(Math.abs(spinAt(LIVE, 17.5) - spinAt(LIVE, 17.9)) < 1e-6);
  // While the laps race by the pads rest and nothing flickers: the disc's colour goes up once, and turns no more than twice in any second.
  for (let t = 10; t < 13.9; t += 0.02) assert(clampAt(LIVE, t) < 0.001 && clampAt(LIVE, t) >= 0, `${t}`);
  const value = LIVE.tints[0].value, turns = []; let way = 1, best = value(9.6); // (a turn: more than 8 °C back from the last top or foot)
  for (let t = 9.6; t < 14.2; t += 1 / 60) { const now = value(t); if ((now - best) * way > 0) best = now; else if (Math.abs(now - best) > 8) { way = -way; best = now; turns.push(t); } }
  for (const t of turns) assert(turns.filter((other) => other >= t && other < t + 1).length <= 3, turns.map((v) => v.toFixed(2)).join());
  assert(value(12.3) > 370 && value(12.3) < 400, 'the mean of a lap');
  // The picture opens from half a lap to all of them, and only opens; now stays inside.
  let wide = 0; for (let s = 0; s <= END; s += 0.5) { const laps = shownLaps(s); assert(laps >= wide - 1e-9 && laps + 1e-9 >= s / LAP); wide = laps; } assert(Math.abs(shownLaps(0) - 0.5) < 1e-6); assert.equal(shownLaps(END), LAPS);
});

test('The disc turns with the car: its pace is the speed\'s, never faster than the tour allows, and it stands where the next beat has it', () => {
  assert(PACE * 25.02 <= TURN, `${PACE * 25.02}`);
  for (let t = 2.7; t < 10; t += 0.05) { const near = [-0.1, -0.05, 0, 0.05, 0.1].map((by) => PACE * speedAt(curve.time.at(t + by))), pace = (spinAt(LIVE, t + 0.05) - spinAt(LIVE, t - 0.05)) / 0.1; assert(pace > Math.min(...near) - 0.4 && pace < Math.max(...near) + 0.4, `${t.toFixed(2)}: ${pace}`); }
  for (const beat of [HEATIN, LIVE]) { let before = null; for (let t = 0; t < beat.duration - 0.01; t += 1 / 30) { const now = spinAt(beat, t); if (before !== null) assert(now - before >= -1e-9 && now - before <= TURN / 30 + 1e-6, `${beat.id} ${t}`); before = now; } assert.equal(before % 60, 0, 'a sixth of a turn'); }
});

test('The curve has its room at every width, beside the words or under the disc; nothing of it is ever drawn in another beat', () => {
  assert.deepEqual(tourConflicts(timeline), []);
  for (const [width, height, caption] of [[1486, 640, 300], [1024, 640, 280]]) { const zone = { x: 64, y: 26, width: width - 128, height: height - 52, caption, gap: 56, gutter: 64, captionX: 64 }, { w, panel } = liveRoom(zone, width, height); assert(panel.x >= 64 + caption + 56 - 1 && w === panel.w && panel.x + panel.w < width - 64 - 0.4 * (width - 184 - caption) && panel.y >= 0 && panel.y + panel.h <= height && panel.w >= 260, JSON.stringify(panel)); }
  for (const [width, height, left] of [[390, 480, 20], [320, 250, 20], [768, 640, 36]]) { const { w, panel, rest } = liveRoom({ x: 14, y: 14, width: width - 28, height: height - 28, caption: 0, left }, width, height); assert.equal(w, 0); assert(panel.x === left && panel.x + panel.w === width - left && panel.y + panel.h <= height && rest.y + rest.height <= panel.y, JSON.stringify({ panel, rest })); if (height < 330) assert(panel.scale && panel.scale.x > rest.x + rest.width && panel.scale.x + 156 <= width); }
  const windows = timeline.beats.flatMap((beat) => beat.overlays.filter(({ kind }) => kind === 'heat' || kind === 'live').map((overlay) => [beat, overlay])); assert.equal(windows.length, 3);
  for (const [beat, overlay] of windows) { assert.equal(overlayDraw(overlay, beat.start, beat), 0); assert(beat.holdTime > overlay.draw[1] && beat.holdTime < overlay.out[0], 'whole in the still picture'); }
  // the review's figure has left the tour; it stays in the page's gallery
  assert(!read('project-model-tour-brakeSim-20261223.js').includes('slide32') && read('project-data.js').includes('assets/brake-dr-20261005/slide32-image3.png'));
});

test('It stands on the toolkit without changing it: the even colour is found where the toolkit lays it, and every other tool is the toolkit\'s own', () => {
  assert.match(read('project-model-tour-toolkit-20261223.js'), new RegExp(FLAT.source), 'the line that is replaced is there');
  const plain = own('mass'), both = withHeat(toolkit);
  assert.deepEqual(both.strings(plain), toolkit.strings(plain)); assert.deepEqual(both.say(plain), toolkit.say(plain)); assert.equal(both.say(LIVE).length, 1);
  const wrong = buildTimeline({ ...TOUR, beats: TOUR.beats.map((beat) => (beat === LIVE ? { ...beat, overlays: beat.overlays.map((one) => (one.kind === 'live' ? { ...one, out: null } : one)) } : beat)) });
  assert(tourConflicts(wrong).some((message) => /its live has no draw and out/.test(message)));
});

test('Seeking is exact both ways: the run, its clock, the colours and the disc\'s pace are functions of the time alone', () => {
  const at = (t) => [HEATIN, LIVE].map((beat) => [...beat.tints.map((tint) => tintAt(tint, t)), clampAt(beat, t), spinAt(beat, t)]).concat([[curve.time.at(t), shownLaps(curve.time.at(t))]]);
  const times = Array.from({ length: 200 }, (unused, k) => k / 199 * 14.3 + (k % 3) * 2.6), forward = times.map(at); assert.deepEqual([...times].reverse().map(at).reverse(), forward);
  const steady = clock([[0, 0, 1], [2, 2, 1]]); assert(Math.abs(steady.at(0.7) - 0.7) < 1e-12 && Math.abs(steady.rate(1.3) - 1) < 1e-12);
  assert.equal(worn(steady, 'rotor')(1), RUN.rotor.at(1));
});

test('The course: a closed line, the 26 segments of the simulated lap on it in their order, and the car where the run has it', () => {
  assert.equal(LINE.length % 2, 0); const [x, y] = [0, 1].map((k) => LINE.reduce((sum, v, i) => sum + (i % 2 === k && i > 1 ? v : 0), 0)); assert(Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9, 'closed');
  assert.equal(SEGMENTS.length, 26); assert.equal(SEGMENTS.filter(([corner]) => corner).length, 16); assert.equal(TRACK_LAP, 1260); assert(Math.abs(LONG / TRACK_LAP - 1) < 0.04); assert(SIZE[0] > 540 && SIZE[0] < 555);
  assert(Math.abs(SEGMENTS.reduce((sum, one) => sum + one[2], 0) - LONG) < 0.2); assert(Math.abs(metresAt(LAP - 1e-6) - TRACK_LAP) < 1, 'the run drives the segments\' own lap');
  // every braking of the model stands at the edge of one of its segments
  assert.equal(ZONES.length, 10); let ends = 0; const edges = SEGMENTS.map(([, m]) => (ends += m)); for (const [a, b] of ZONES) assert(b > a && edges.some((edge) => Math.abs(edge - b) < 3.1 || Math.abs(edge - a) < 3.1), `${a} to ${b}`);
  let far = -1; for (let m = 0; m <= TRACK_LAP; m += 0.5) { const now = alongLine(m); assert(now > far && now - far < 1.7); far = now; } assert(Math.abs(far - LONG) < 1e-6); assert.deepEqual(placeAt(0).map(Math.round), placeAt(LONG).map(Math.round));
});

test('The word: what the model does at that moment, long enough to read, and "Braking" with the pads', () => {
  const told = curve.words, wordAt = (t) => told.find((one) => t < one.to).word;
  for (const { from, to } of told) assert(to - from >= 0.15 || to > 15.7, `${from} to ${to}`);
  let same = 0, all = 0; for (let t = 2; t < 15.7; t += 0.01) if (curve.told(t) > 0.5) { all += 1; same += wordAt(t) === doingAt(curve.time.at(t)); } assert(all > 900 && same / all > 0.95, `${same} of ${all}`);
  for (const [a, b] of [[3.4, 4.2], [5.0, 5.8], [6.9, 7.7], [8.5, 9.4], [14.2, 14.8], [15.3, 15.7]]) for (const t of [a + 0.03, (a + b) / 2, b - 0.03]) assert.equal(wordAt(t), 'braking', `${t}`);
  assert.equal(segmentAt(230).corner, true); assert.equal(LIVE.duration, 19.6);
  // it rests while the laps run by, coming and going gently, and is there through every braking that is shown
  for (const [t, there] of [[2, 1], [9.6, 1], [10.1, 0], [13.75, 0], [14.15, 1], [15.75, 1], [16.2, 0]]) assert.equal(curve.told(t), there, `${t}`); for (let t = 0; t < 19.6; t += 1 / 30) assert(Math.abs(curve.told(t + 1 / 30) - curve.told(t)) < 0.2, `${t}`);
});

test('The point on the course drives on through the whole film: at the run\'s own place in laps 1 and 22, at one calm pace between, no jump, no step back, no stop', () => {
  const { car } = curve, own = (t) => alongLine(metresAt(curve.time.at(t))), apart = (a, b) => { const d = Math.abs(a - b) % LONG; return Math.min(d, LONG - d); };
  for (let t = 0; t < 19.6; t += 0.01) if (t <= car.from || t >= car.to) assert(apart(car.at(t), own(t)) < 1e-6, `at the run's place at ${t.toFixed(2)}`);
  const pace = (t) => (car.at(t + 1e-3) - car.at(t - 1e-3)) / 2e-3; assert(LONG / car.pace > 1.2 && LONG / car.pace < 2, `${(LONG / car.pace).toFixed(2)} s a lap`);
  for (const t of [car.from, car.from + 0.8, car.to - 1.4, car.to]) assert(Math.abs(pace(t + 0.004) - pace(t - 0.004)) < 0.04 * LONG, `its pace is even at ${t}`);
  let most = 0; for (let k = 0; k < 588; k++) { const step = car.at((k + 1) / 30) - car.at(k / 30); assert(step >= 0, `never back, ${k}`); if (k / 30 > 2.05 && k / 30 < 15.7) assert(step > 0.05, `never still, ${k}: ${step}`); most = Math.max(most, step); }
  assert(most < car.pace / 30 + 1e-6, `${most.toFixed(1)} m a picture`); for (let t = 9.9; t < 13; t += 0.05) assert(pace(t) > 0.35 * LONG);
});
