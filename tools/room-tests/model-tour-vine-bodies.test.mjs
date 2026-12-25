// The vine robot's soft bodies (project-model-tour-vine-bodies-20261223.js): how film can and cannot move.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ROUND, CHAMBER, bodyFrame, roundBody, rollOutline, chamberBody, chamberSection, chamberStages, CHAMBER_STAGES, CHAMBER_PRESSES, chamberPress, chamberUnder, BAR, BAR_LAP, BAR_HALF, barDown, barOver, barSqueeze, barSealed, underBar, besideBar, drapeCurve, reachOver, roundBodyParts, chamberBodyParts, FILM_LOOKS } from '../../project-model-tour-vine-bodies-20261223.js';
import { OVER } from '../../project-model-tour-heat-sealer-20261223.js';

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b} within ${by}`);
const round = roundBody(), N = round.columns;
const surface = (body, p) => { const out = new Float32Array(body.vertices * 3), bead = new Float32Array(body.vertices * 4), cut = new Float32Array(body.vertices * 2); body.positions(p, out, bead, cut); return { out, bead, cut }; };
const ringOf = ({ out, bead }, j, columns) => { let x = 0, r = 0; for (let i = 0; i < columns; i++) { const k = 3 * (j * columns + i); x += out[k] / columns; r += Math.hypot(out[k + 1], out[k + 2]) / columns; } return { x, r, s: bead[4 * j * columns] }; };
// Where the piece of film cut at `s` is now (mean of its ring): along the body, and how far out.
const pieceAt = (state, s, from = 0) => { for (let j = from + 1; j < round.rings; j++) { const a = ringOf(state, j - 1, N), b = ringOf(state, j, N); if (a.s <= s && b.s >= s && b.s > a.s) { const t = (s - a.s) / (b.s - a.s); return { x: a.x + (b.x - a.x) * t, r: a.r + (b.r - a.r) * t }; } } return null; };
const tipOf = (g) => round.shapeOf(g).w;

test('the round body is the recorded 105 mm, and its film goes round the coupler it hangs on', () => {
  assert.equal(2 * ROUND.radius, 105);
  const { out } = surface(round, 0.5); let top = 0;
  for (let j = 3; j < 10; j++) for (let i = 0; i < N; i++) top = Math.max(top, Math.abs(out[3 * (j * N + i) + 1]));
  near(2 * top, 105, 0.2, 'height of the grown wall');
  for (let i = 0; i < N; i++) assert.ok(Math.hypot(out[3 * i + 1], out[3 * i + 2]) > ROUND.radius + 0.4, 'the sleeve lies outside the collar');
});

test('the body grows by turning inside out: the grown wall stands still, the tail comes twice as fast as the tip', () => {
  const steps = [0.3, 0.32, 0.34, 0.36, 0.5];
  const states = steps.map((g) => surface(round, g));
  // (film already out does not move: every wall ring behind the tip is at the same place in every state)
  const behind = Math.floor(tipOf(steps[0]) / round.wallStep) + 2;
  for (const state of states.slice(1)) for (let v = 0; v < behind * N * 3; v++) assert.equal(state.out[v], states[0].out[v]);
  // (film in the tail, before and after the tip has moved on)
  const s = tipOf(steps[0]) + round.rolled + 50, a = pieceAt(states[0], s), b = pieceAt(states[1], s), forward = tipOf(steps[1]) - tipOf(steps[0]);
  assert.ok(forward > 5); assert.ok(a.r < 0.35 * ROUND.radius, 'the tail is gathered small');
  near((b.x - a.x) / forward, 2, 0.05, 'the tail\'s pace over the tip\'s');
  // (one piece of film: in through the middle, out over the lip, then on the wall)
  const mark = tipOf(0.34) + 0.35 * round.rolled, path = [0.3, 0.34, 0.38, 0.5].map((g) => pieceAt(surface(round, g), mark));
  assert.ok(path[0].r < path[1].r && path[1].r < path[2].r + 0.5, 'it only ever moves outward');
  near(path[3].r, ROUND.radius, 0.2, 'it ends on the wall'); near(path[3].x, mark, 0.01, 'where it was cut');
  assert.ok(path[1].x > path[0].x, 'it comes forward first');
});

test('film neither stretches along the body nor turns round it', () => {
  for (const g of [0, 0.2, 0.6, ROUND.grown]) {
    const state = surface(round, g), w = tipOf(g);
    let along = 0; const from = round.wallRings, to = from + round.rollRings;
    for (let j = from + 1; j <= to; j++) { const a = ringOf(state, j - 1, N), b = ringOf(state, j, N); along += Math.hypot(b.x - a.x, b.r - a.r); }
    near(along, Math.min(round.rolled, round.film - w), 0.035 * round.rolled, `length of the roll at ${g}`);
    for (let j = 0; j < round.rings; j++) for (let i = 0; i < N; i += 23) { const k = j * N + i, angle = Math.atan2(state.out[3 * k + 2], state.out[3 * k + 1]); near(Math.cos(angle - Math.atan2(state.bead[4 * k + 2], state.bead[4 * k + 1])), 1, 1e-6, 'the same line along the body'); }
  }
  const out = { x: [], r: [], sin: [], cos: [] }, total = rollOutline(50, 36, 10, 3, [0, 20, 1e6], out);
  near(out.r[0], 50, 1e-6, 'the roll starts on the wall'); near(out.r[2], 10, 0.2, 'and ends on the tail'); assert.ok(total > 50 && total < 120);
});

test('the round body ends in a soft, uneven taper to a blunt nose: no thin lip, no flange, no slit, no two sides alike', () => {
  const { out, cut } = surface(round, 1); let tip = -Infinity; for (let v = 0; v < out.length; v += 3) tip = Math.max(tip, out[v]);
  // (how high and how wide the body is in the last few millimetres, and in slices behind them)
  const slice = (from, to) => { let y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let v = 0; v < out.length; v += 3) if (out[v] > tip - to && out[v] <= tip - from) { y0 = Math.min(y0, out[v + 1]); y1 = Math.max(y1, out[v + 1]); z0 = Math.min(z0, out[v + 2]); z1 = Math.max(z1, out[v + 2]); } return { high: y1 - y0, y0, y1, z0, z1 }; };
  assert.ok(slice(0, 6).high > 30, `the end is a ${slice(0, 6).high.toFixed(1)} mm thin lip`); assert.ok(slice(0, 6).high < 0.65 * 2 * ROUND.radius, 'and it is smaller than the body');
  // (nothing along the end is wider than the body, so no flange; and it narrows all the way to the nose)
  for (let from = 0; from < 100; from += 10) assert.ok(Math.max(slice(from, from + 10).z1, -slice(from, from + 10).z0) <= ROUND.radius + 4, `a flange ${from} mm behind the tip`);
  assert.ok(slice(0, 6).high < slice(20, 26).high - 10 && slice(20, 26).high < slice(60, 66).high - 5, 'it tapers');
  // (uneven: half way along the taper, top and bottom and the two sides are not one another's mirror pictures)
  const out_ = (j, i) => Math.hypot(out[3 * (j * N + i) + 1], out[3 * (j * N + i) + 2]), row = round.wallRings + 22; let sides = 0, faces = 0;
  for (let i = 1; i < N / 2; i++) { sides = Math.max(sides, Math.abs(out_(row, i) - out_(row, N - i))); faces = Math.max(faces, Math.abs(out_(row, i) - out_(row, (N + N / 2 - i) % N))); } assert.ok(sides > 3 && faces > 3, `too even: ${sides.toFixed(1)}, ${faces.toFixed(1)} mm`);
  // (the film comes together in one place: no line across the nose that would say how it was closed)
  const last = round.rings - 1; for (let i = 0; i < N; i++) { const a = 3 * (last * N + i); assert.ok(Math.hypot(out[a + 1], out[a + 2]) < 0.5, 'the columns meet'); near(out[a], out[3 * last * N], 0.5, 'in one place'); }
  assert.ok(cut[2 * (round.rings - 2) * N + 1] > 1.99);
  // (the paint marks fade out only where the film is drawn together at the nose; on the wall and the taper they are whole)
  const [, , top] = FILM_LOOKS.round(round).shader.fragment.find(([at]) => at.includes('color'))[1].match(/smoothstep\(([\d.]+), ([\d.]+), vFilm\.w\)/), { bead } = surface(round, 1);
  for (let j = 0; j < round.wallRings + 24; j++) for (let i = 0; i < N; i += 7) assert.ok(bead[4 * (j * N + i) + 3] > Number(top), `faded marks on ring ${j}`); assert.ok(bead[4 * last * N + 3] < 0.1);
});

test('the end follows the wall out through the middle of the tip: what is out stays, the rest is still inside, and the tip never stops', () => {
  const done = surface(round, 1).out, steps = Array.from({ length: 23 }, (unused, k) => ROUND.grown + (1 - ROUND.grown) * k / 22); let before = 0;
  for (const g of steps) {
    const { out } = surface(round, g); let tip = -Infinity; for (let v = 0; v < out.length; v += 3) tip = Math.max(tip, out[v]);
    assert.ok(g < 0.93 ? tip > before : tip > before - 0.01, `the tip goes on at ${g.toFixed(3)}`); before = tip; // (at the last the nose is out and only its middle still fills)
    // (once the last pleats have rolled out: every point well behind the tip that is already out is where it ends)
    if (g < ROUND.grown + 0.45 * (1 - ROUND.grown)) continue;
    for (let v = 0; v < out.length; v += 3) if (done[v] < tip - 8) for (let d = 0; d < 3; d++) near(out[v + d], done[v + d], 0.02, `film that is out, at ${g.toFixed(3)}`); else if (done[v] > tip + 12) assert.ok(out[v] < tip && Math.hypot(out[v + 1], out[v + 2]) < Math.hypot(done[v + 1], done[v + 2]) + 0.01, 'the rest is still behind the tip, inside');
  }
});

const chamber = chamberBody(), C = chamber.columns, A = chamber.across.length, R = chamber.sheetRings.length;
const sheets = (p) => { const out = new Float32Array(chamber.sheetVertices * 3); chamber.sheetPositions(p, out); return out; };
const loopRing = (x) => { const { bead } = surface(chamber, 0); let best = 0; for (let j = 0; j < chamber.rings; j++) if (Math.abs(bead[4 * j * C] - x) < Math.abs(bead[4 * best * C] - x)) best = j; return best; };
// Each point's front: the side its triangles face.
const fronts = (out, index) => { const n = new Float64Array(out.length); for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => 3 * index[t + k]), u = [0, 1, 2].map((d) => out[b + d] - out[a + d]), w = [0, 1, 2].map((d) => out[c + d] - out[a + d]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of [a, b, c]) for (let d = 0; d < 3; d++) n[v + d] += m[d]; } return n; };

test('the three-chamber section: 80 mm high, three lobes, walls as high as the seams stand apart, one length of film round', () => {
  const s = chamberSection();
  assert.equal(CHAMBER.height, 80); near(2 * s.middle, 80, 1e-9, 'the middle chamber');
  near(s.outer * Math.cos(s.gamma), s.wall / 2, 1e-6, 'the outer chamber meets the same seam');
  near(4 * (s.middle * s.beta + s.outer * (Math.PI / 2 + s.gamma)), CHAMBER.around, 1e-6, 'the film round it');
  // (its puckers are folds in it, so the length round it is taken on the body without them)
  const even = chamberBody({ puckers: false });
  for (const p of [0, 0.1, 0.23, 0.3, 0.42, 0.5, 0.62, 0.75, 1]) {
    const { out } = surface(even, p);
    for (const x of [0, 60, 188, 330]) { const j = loopRing(x); let length = 0; for (let i = 0; i < C; i++) { const a = 3 * (j * C + i), b = 3 * (j * C + (i + 1) % C); length += Math.hypot(out[a + 1] - out[b + 1], out[a + 2] - out[b + 2]); } near(length, CHAMBER.around, 0.015 * CHAMBER.around, `film round it at ${x} mm, progress ${p}`); }
  }
  const full = surface(even, 1).out, j = loopRing(60); let high = 0; for (let i = 0; i < C; i++) high = Math.max(high, full[3 * (j * C + i) + 1]);
  near(2 * high, 80, 0.6, 'filled height'); assert.ok(full[3 * (j * C + chamber.columnSeam) + 1] < 23, 'a valley at the seam');
});

test('only coated face meets coated face: the round body has it outside, the loop inside, the sheets toward the outer chambers', () => {
  assert.equal(round.coated, 'front'); assert.equal(chamber.coated, 'back');
  // (the look gives the gloss to the same side: 1 the front, -1 the back)
  assert.equal(FILM_LOOKS.round(round).shader.uniforms.uFilmFace[3], 1); assert.equal(FILM_LOOKS.chamber(chamber).shader.uniforms.uFilmFace[3], -1); assert.equal(FILM_LOOKS.sheet(chamber).shader.uniforms.uFilmFace[3], 1);
  const seat = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], line = chamber.across.indexOf(CHAMBER.fold);
  for (const p of [0.5, 0.75, 1]) {
    const loop = surface(chamber, p).out, loopFront = fronts(loop, chamber.index()), sheet = sheets(p), sheetFront = fronts(sheet, chamber.sheetIndex());
    for (let h = 0; h < 2; h++) for (let r = 2; r < R - 2; r += 5) {
      const row = h * (R + 2) * A + r * A, j = chamber.sheetRings[r], sz = h ? -1 : 1;
      // (the four seams: both folded edges of both sheets)
      for (const i of [1, 2, A - 2, A - 3]) {
        const v = 3 * (row + i), at = [sheet[v], sheet[v + 1], sheet[v + 2]]; let best = -1, far = Infinity;
        for (let k = 0; k < C; k++) { const c = 3 * (j * C + k), d = Math.hypot(loop[c + 1] - at[1], loop[c + 2] - at[2]); if (d < far) { far = d; best = c; } }
        const across = [0, 1, 2].map((d) => loopFront[best + d]), l = Math.hypot(...across), toLoop = seat([loop[best] - at[0], loop[best + 1] - at[1], loop[best + 2] - at[2]], across.map((c) => c / l));
        assert.ok(toLoop > 0.2 && toLoop < 1.6, `the edge lies under the loop's wall at ${p}: ${toLoop.toFixed(2)} mm`);
        // (the sheet's coated face, its front, looks at the loop; the loop's coated face, its back, looks at the sheet)
        const s = [0, 1, 2].map((d) => sheetFront[v + d]); assert.ok(seat(s, across) > 0.8 * Math.hypot(...s) * l, `a seam of the wrong faces at ${p}`);
        // (the edge points to the middle chamber)
        assert.ok(Math.abs(at[2]) < Math.abs(sheet[3 * (row + line) + 2]), 'folded away from its coated face');
      }
      if (p === 1) { const v = 3 * (row + (A - 1) / 2); assert.ok(sheetFront[v + 2] * sz > 0, 'between the seams its coated face looks at the outer chamber'); }
    }
  }
});

test('the loop stands open clear of its sheets, lies down, and is pressed along one line half by half and then the other; what is pressed stays', () => {
  const upper = chamber.across.indexOf(CHAMBER.fold), clear = (p, h, x) => { const r = chamber.sheetRings.findIndex((j) => j >= loopRing(x)), j = chamber.sheetRings[r], w = sheets(p), o = surface(chamber, p).out, a = 3 * (h * (R + 2) * A + r * A + upper), k = 3 * (j * C + (h ? C - chamber.columnSeam : chamber.columnSeam)); return { up: o[k + 1] - w[a + 1], side: Math.abs(Math.abs(o[k + 2]) - Math.abs(w[a + 2])) }; };
  for (const h of [0, 1]) for (const x of [30, 180, 330]) near(clear(0, h, x).up, CHAMBER.gap + 1.4, 2.5, 'clear of the sheets at first'); // (a loose sheet's fold is round, so it ends a little lower than its cut height)
  // (how thick it lies on a line: loose until its own press, and then two layers and no more, whatever is pressed after)
  const thick = (p, h, x) => { const { out } = surface(chamber, p), j = loopRing(x); let best = 0; for (let k = 0; k < C / 4; k++) if (Math.abs(Math.abs(out[3 * (j * C + k) + 2]) - chamber.section.barAt) < Math.abs(Math.abs(out[3 * (j * C + best) + 2]) - chamber.section.barAt)) best = k; const top = h ? (C - best) % C : best, low = h ? C / 2 + best : C / 2 - best; return out[3 * (j * C + top) + 1] - out[3 * (j * C + low) + 1]; };
  const { settle, oneFar, oneNear, otherNear, otherFar, first, second, fill } = CHAMBER_STAGES, FAR = [340, 480], NEAR = [30, 180];
  for (const x of [...NEAR, ...FAR]) {
    for (const h of [0, 1]) assert.ok(thick(settle[1], h, x) > 2 * CHAMBER.pressed + 0.4, `loose before any press: ${thick(settle[1], h, x).toFixed(2)} mm`);
    const flat = (p, h) => thick(p, h, x) < 2 * CHAMBER.pressed + 0.12, loose = (p, h) => thick(p, h, x) > 2 * CHAMBER.pressed + 0.4, far = FAR.includes(x);
    assert.ok(far ? flat(oneFar[1], 1) : loose(oneFar[1], 1), `the far half of the one line first, and only that half (${x})`); assert.ok(flat(oneNear[1], 1) && loose(oneNear[1], 0), `then its other half, and not the other line (${x})`);
    assert.ok(far ? loose(otherNear[1], 0) : flat(otherNear[1], 0), `the other line from its near half (${x})`);
    for (const p of [otherFar[1], first[1], second[1]]) for (const h of [0, 1]) assert.ok(thick(p, h, x) < 2 * CHAMBER.pressed + 0.12, `pressed, and it stays: ${thick(p, h, x).toFixed(2)} mm at ${p}, ${x}`);
    // (a sheet's upper edge lies over its lower one, both between the loop's walls: they do not pass through each other)
    for (const h of [0, 1]) { const w = sheets(second[1]), r = chamber.sheetRings.findIndex((j) => j >= loopRing(x)), row = h * (R + 2) * A + r * A; for (const i of [0, 1, 2, 3]) assert.ok(w[3 * (row + i) + 1] > w[3 * (row + A - 1 - i) + 1], 'the upper edge over the lower'); }
  }
  const order = ['settle', ...CHAMBER_PRESSES, 'fill'], all = (v) => Object.fromEntries(order.map((name) => [name, v]));
  assert.deepEqual(chamberStages(0), all(0)); assert.deepEqual(chamberStages(1), all(1)); assert.deepEqual(Object.keys(CHAMBER_STAGES), order);
  for (const [a, b] of [[settle, oneFar], [oneFar, oneNear], [oneNear, otherNear], [otherNear, otherFar], [otherFar, first], [first, second], [second, fill]]) assert.ok(a[1] <= b[0], 'one after the other');
  // (each band across the end is one bar wide, inside the flat part, and the two do not run into one another)
  const [near_, far_] = CHAMBER.seals; assert.ok(near_ - CHAMBER.sealWide / 2 > CHAMBER.tip + 1 && far_ + CHAMBER.sealWide / 2 < CHAMBER.sealed && far_ - near_ > CHAMBER.sealWide + 2);
});

// The rule of this film (its judge's first fault): a seam may appear only where a bar has just pressed, and is there when it lifts.
test('no seam makes itself: a seam comes only while the bar is held down on that very place, and nothing of the body moves for a press but what lies under it', () => {
  const S = chamber.section, held = (cut, j, i) => cut[2 * (j * C + i) + 1], STEPS = 960, from = CHAMBER_STAGES.settle[1], to = CHAMBER_STAGES.second[1];
  let last = surface(chamber, from), seams = 0, pressed = new Set();
  assert.ok(last.cut.every((v, i) => i % 2 === 0 || v === 0), 'no seam before the first press');
  for (let k = 1; k <= STEPS; k++) {
    const a = from + (to - from) * (k - 1) / STEPS, b = from + (to - from) * k / STEPS, now = surface(chamber, b), press = chamberPress((a + b) / 2), clock = press.clock, line = press.name.startsWith('one') ? 1 : press.name.startsWith('other') ? 0 : -1, half = line < 0 ? 0 : press.name.endsWith('Far') ? 1 : -1;
    for (let j = 0; j < chamber.rings; j += 3) for (let i = 0; i < C; i += 5) {
      const v = j * C + i, was = held(last.cut, j, i), is = held(now.cut, j, i), h = last.bead[4 * v + 2] >= 0 ? 0 : 1, x = last.bead[4 * v];
      if (is !== was) { seams += 1; pressed.add(press.name); assert.ok(is > was, 'a seam does not come undone'); assert.equal(barDown(clock), 1, `the bar is down on it at ${b.toFixed(4)}`); if (line >= 0) { assert.equal(h, line, 'on the line that is under the bar'); assert.ok(half * (x - CHAMBER.length / 2) >= -BAR_LAP - 1e-6, `and on the half of it that is in the jaws: ${x.toFixed(0)} mm, ${press.name}`); } }
      // (its two walls come together under the bar only; the rest of the body lies as it lay, but for a little that the cloth passes on)
      const dy = Math.abs(now.out[3 * v + 1] - last.out[3 * v + 1]), w = Math.abs(last.out[3 * v + 2]);
      if (dy > 0.02) { assert.ok(barDown(clock) > 0 && clock < BAR.lift[0], `it moves only while the bar comes down (${b.toFixed(4)}, ${press.name})`); if (line >= 0) assert.ok(h === line && Math.abs(w - S.barAt) < 46 && half * (x - CHAMBER.length / 2) > -BAR_LAP - 22, `${w.toFixed(0)} mm from the middle moves for the line at ${S.barAt.toFixed(0)}`); else assert.ok(CHAMBER.length - x < 66, `${(CHAMBER.length - x).toFixed(0)} mm from the end moves for a press across it`); }
    }
    last = now;
  }
  assert.ok(seams > 100); assert.deepEqual([...pressed], [...CHAMBER_PRESSES], 'six presses, each with its own seam');
  // (every ring of both lines has been under the bar, and in the middle, where the two halves of a line meet, both presses reach over)
  const done = surface(chamber, to); for (let j = 0; j < chamber.rings; j++) for (const i of [chamber.columnSeam, C - chamber.columnSeam]) assert.ok(held(done.cut, j, i) > 0.99, `a gap in a seam ${done.bead[4 * j * C].toFixed(0)} mm along`);
  const reaches = (name, x) => underBar(BAR_HALF + (name.endsWith('Near') ? x - CHAMBER.length / 2 : CHAMBER.length / 2 - x)); for (const [a, b] of [['oneFar', 'oneNear'], ['otherNear', 'otherFar']]) for (const x of [CHAMBER.length / 2 - BAR_LAP, CHAMBER.length / 2, CHAMBER.length / 2 + BAR_LAP]) assert.ok(reaches(a, x) && reaches(b, x), 'the two prints meet'); assert.ok(!reaches('oneFar', CHAMBER.length / 2 - BAR_LAP - 1) && !reaches('oneNear', CHAMBER.length / 2 + BAR_LAP + 1), 'and do not run on');
  assert.ok(besideBar(BAR.reach) === 1 && besideBar(BAR.reach + 18) === 0);
  // (the bar's own clock: up, down, held, up; the seam's window lies inside the time it is held; the bar is shorter than a line, and twice its length is enough)
  assert.equal(barDown(0), 0); assert.equal(barDown(1), 0); for (const u of [BAR.down[1], 0.5, BAR.lift[0]]) assert.equal(barDown(u), 1);
  assert.ok(BAR.seals[0] >= BAR.down[1] && BAR.seals[1] <= BAR.lift[0]); assert.equal(barSealed(BAR.seals[0]), 0); assert.equal(barSealed(BAR.seals[1]), 1);
  assert.ok(CHAMBER.length > 2 * BAR.reach + 100 && CHAMBER.length <= 4 * BAR.reach - 2 * BAR_LAP, 'a line is longer than the bar, and no longer than two of its presses'); near(barOver(100, 0.5), BAR.gap, 1e-9, 'level on the work');
  assert.ok(barOver(-150, 0.1) < barOver(150, 0.1), 'the hinge\'s end is nearer all the way'); assert.equal(barSqueeze(0, 0, 3, 0.8), 0); assert.equal(barSqueeze(0, 1, 3, 0.8), 1, 'pressed stays pressed');
});

test('laid over an edge the cloth bends and is not stretched', () => {
  const over = drapeCurve([[-60, 0], [-20, 0], [0, -70], [40, -70], [70, 0], [120, 0]]); let long = 0, last = null;
  for (let far = -60; far <= 120; far += 0.5) { const at = [...over.at(far, 0)]; if (last) long += Math.hypot(at[0] - last[0], at[1] - last[1]); last = at; }
  near(long, 180, 0.4, 'its length'); const [a, b] = [[...over.at(20, 0)], [...over.at(20, 3)]]; near(Math.hypot(a[0] - b[0], a[1] - b[1]), 3, 0.02, 'and its thickness'); assert.ok(over.floor[1] < over.floor[0], 'down on the far side');
});

test('over the tool the lying cloth hangs down to the bench at its front and past its open end alike, and is hardly stretched; on the bench alone it lies straight', () => {
  const over = OVER, L = CHAMBER.length, W = CHAMBER.around / 2;
  const place = (x, z) => { const out = [0, 0, 0]; over.place(x, z, 0, out); return out; };
  // (inside the jaws nothing changes: the tool's own curve; past its end the cloth is on the bench)
  for (const x of [-150, 0, 190]) for (const z of [0, 30, 120]) { const at = place(x, z), own = [...over.at(z, 0)]; near(at[0], x, 0.5, 'along'); near(at[1], own[1], 0.5, 'height'); }
  near(place(440, 0)[1], over.floor[1], 1.5, 'on the bench past the end'); near(place(440, 120)[1], over.floor[1], 1.5, 'and in front of it');
  let most = 0; for (let x = -190; x < 460; x += 10) for (let z = -60; z < 200; z += 10) for (const [a, b] of [[10, 0], [0, 10]]) { const p = place(x, z), q = place(x + a, z + b); most = Math.max(most, Math.abs(Math.hypot(...q.map((v, k) => v - p[k])) / 10 - 1)); }
  assert.ok(most < 0.07, `stretched by ${(100 * most).toFixed(1)} %`);
  // (how far a lying body is on the tool at all: wholly under the bar, not at all a hand's breadth in front of it)
  const half = [L / 2, W / 2]; for (const name of CHAMBER_PRESSES) near(reachOver(chamberUnder(name), half, over), 1, 1e-6, name); assert.equal(reachOver({ to: [100, 420], turn: 180 }, half, over), 0);
});

test('the filled body is puckered where the round chambers have more cloth than their lines, in no regular row, and its lines stay in place', () => {
  const plain = surface(chamberBody({ puckers: false }), 1).out, full = surface(chamber, 1).out, S = chamber.section; let deep = 0, hills = 0, count = 0, touched = 0;
  const off = (j, i) => { const v = 3 * (j * C + i), l = Math.hypot(plain[v + 1], plain[v + 2]) || 1; return ((full[v + 1] - plain[v + 1]) * plain[v + 1] + (full[v + 2] - plain[v + 2]) * plain[v + 2]) / l; };
  for (let j = 0; j < chamber.rings; j++) for (let i = 0; i < C; i++) { const d = off(j, i); deep = Math.min(deep, d); hills = Math.max(hills, d); count += 1; if (d < -2.5) touched += 1; }
  assert.ok(deep < -7 && deep > -16, `the deepest pucker is ${(-deep).toFixed(1)} mm`); assert.ok(hills < 6, `${hills.toFixed(1)} mm of ridge`); assert.ok(touched / count > 0.02 && touched / count < 0.2, `most of a chamber is smooth: ${(100 * touched / count).toFixed(1)} % is in a pucker`);
  for (let j = 0; j < chamber.rings; j++) for (const i of [chamber.columnSeam, C - chamber.columnSeam, C / 2 - chamber.columnSeam, C / 2 + chamber.columnSeam]) assert.ok(Math.abs(off(j, i)) < 0.4, 'the lines are held by the inner sheets'); assert.ok(S.seamAt > 0);
  // (its two sides are not one another's mirror pictures, and neither are its upper and its lower face)
  let sides = 0, faces = 0; for (let j = 6; j < chamber.rings - 20; j++) for (let i = 2; i < C / 4 - 2; i++) { sides = Math.max(sides, Math.abs(off(j, i) - off(j, C - i))); faces = Math.max(faces, Math.abs(off(j, i) - off(j, C / 2 - i))); } assert.ok(sides > 4 && faces > 4);
});

test('the inner sheets stay inside the loop, keep the height they were cut to, and stop before the pressed end', () => {
  const tall = chamber.across[A - 1] - 2 * CHAMBER.fold;
  for (const p of [0, 0.08, 0.16, 0.24, 0.32, 0.48, 0.64, 0.8, 0.9, 1]) {
    const o = surface(chamber, p).out, w = sheets(p);
    for (let h = 0; h < 2; h++) for (let r = 0; r < R; r++) {
      const j = chamber.sheetRings[r], row = h * (R + 2) * A + r * A; let top = -Infinity, low = Infinity; for (let k = 0; k < C; k++) { top = Math.max(top, o[3 * (j * C + k) + 1]); low = Math.min(low, o[3 * (j * C + k) + 1]); }
      let length = 0; for (let i = 0; i < A; i++) { const v = 3 * (row + i); assert.ok(w[v + 1] < top + 0.1 && w[v + 1] > low - 0.1, `outside the loop at ${p}`); if (i && chamber.across[i] > CHAMBER.fold && chamber.across[i] <= CHAMBER.fold + tall) length += Math.hypot(w[v + 1] - w[v - 2], w[v + 2] - w[v - 1]); }
      assert.ok(length < 1.06 * tall && length > 0.8 * tall, `the sheet is ${length.toFixed(1)} mm high of ${tall.toFixed(1)} at ${p}`);
    }
  }
  const { bead } = surface(chamber, 1), lastPlace = bead[4 * chamber.sheetRings[R - 1] * C]; assert.ok(lastPlace <= CHAMBER.length - CHAMBER.sealed - 5 && lastPlace > CHAMBER.length - CHAMBER.sealed - 40);
  // (filled, they stand straight between the chambers, a third of the way in from either side)
  const w = sheets(1), v = 3 * (4 * A + (A - 1) / 2); near(w[v + 1], 0, 1e-3, 'level'); near(Math.abs(w[v + 2]), Math.abs(surface(chamber, 1).out[3 * (chamber.sheetRings[4] * C + chamber.columnSeam) + 2]), 1.5, 'under the line');
});

test('lying on the bench, creased as it is, nothing of the inner sheets comes through the wall over them', () => {
  const lying = chamberBody({ lying: true }), out = new Float32Array(lying.vertices * 3), w = new Float32Array(lying.sheetVertices * 3); let most = -Infinity;
  for (const p of [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.32, 0.4, 0.48, 0.52, 0.56, 0.6, 0.64, 0.7, 0.8]) {
    lying.positions(p, out); lying.sheetPositions(p, w);
    for (let h = 0; h < 2; h++) for (let r = 0; r < R; r++) for (let i = 0; i < A; i++) {
      const v = 3 * (h * (R + 2) * A + r * A + i), j = lying.sheetRings[r], z = w[v + 2]; let roof = null, floor = null;
      for (let k = 0; k < C; k++) { const a = 3 * (j * C + k), b = 3 * (j * C + (k + 1) % C), za = out[a + 2], zb = out[b + 2]; if ((za - z) * (zb - z) > 0 || za === zb) continue; const y = out[a + 1] + (out[b + 1] - out[a + 1]) * (z - za) / (zb - za); roof = roof === null ? y : Math.max(roof, y); floor = floor === null ? y : Math.min(floor, y); }
      // (while it still comes down its underside, which nobody sees, may be half a millimetre behind)
      if (roof !== null) most = Math.max(most, w[v + 1] - roof, floor - w[v + 1] - (p < 0.12 ? 0.8 : 0));
    }
  }
  assert.ok(most < -0.2, `${most.toFixed(2)} mm through`);
});

test('the three-chamber body\'s end closes flat, wall to wall, and stays flat while it fills', () => {
  for (const p of [CHAMBER_STAGES.second[1], 0.9, 1]) { const { out } = surface(chamber, p); let high = 0, wide = 0; for (let i = 0; i < C; i++) { const k = 3 * ((chamber.rings - 1) * C + i); high = Math.max(high, Math.abs(out[k + 1])); wide = Math.max(wide, Math.abs(out[k + 2])); } assert.ok(high < (p < 1 ? 1.6 : 1), `the cut edge stands ${high.toFixed(2)} mm open at ${p}`); near(2 * wide, CHAMBER.around / 2, 2.5, 'half the film wide'); } // (its sides, lying, are not cut with a ruler)
});

test('the same progress is the same surface in any order of seeks, with no jump between neighbours', () => {
  for (const make of [roundBody, chamberBody]) {
    const a = make(), b = make(), order = [0.9, 0.1, 1, 0, 0.55, 0.3];
    const first = order.map((p) => surface(a, p)), again = [...order].reverse().map((p) => surface(b, p)).reverse();
    order.forEach((p, i) => { assert.deepEqual(first[i].out, again[i].out); assert.deepEqual(first[i].bead, again[i].bead); assert.deepEqual(first[i].cut, again[i].cut); if (a.sheetPositions) { const x = new Float32Array(a.sheetVertices * 3), y = new Float32Array(a.sheetVertices * 3); a.sheetPositions(p, x); b.sheetPositions(p, y); assert.deepEqual(x, y); } for (const v of first[i].out) assert.ok(Number.isFinite(v)); });
    // (a step of a thousandth: the tip itself goes 0.5 mm in it)
    let last = surface(a, 0).out, most = 0; for (let k = 1; k <= 1000; k++) { const next = surface(a, k / 1000).out; for (let v = 0; v < next.length; v += 3) most = Math.max(most, Math.hypot(next[v] - last[v], next[v + 1] - last[v + 1], next[v + 2] - last[v + 2])); last = next; }
    assert.ok(most < 2.5, `${make.name}: a point jumps ${most.toFixed(2)} mm in a thousandth`);
    if (!a.sheetPositions) continue;
    const at = (p) => { const out = new Float32Array(a.sheetVertices * 3); a.sheetPositions(p, out); return out; };
    last = at(0); most = 0; for (let k = 1; k <= 1000; k++) { const next = at(k / 1000); for (let v = 0; v < next.length; v += 3) most = Math.max(most, Math.hypot(next[v] - last[v], next[v + 1] - last[v + 1], next[v + 2] - last[v + 2])); last = next; }
    assert.ok(most < 2.5, `an inner sheet jumps ${most.toFixed(2)} mm in a thousandth`);
  }
});

test('the parts are what the renderer\'s procedural list takes, light enough for a phone, and face outward in any frame', () => {
  const pose = { a: 1, b: 1 };
  for (const frame of [bodyFrame(), bodyFrame({ origin: [1, 2, 3], x: [-1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: 0.00661 })]) {
    const { parts } = roundBodyParts({ frame, progress: (p) => p.a }), more = chamberBodyParts({ frame, progress: (p) => p.b }).parts;
    for (const part of [...parts, ...more]) {
      assert.ok(part.name.startsWith('tour-') && part.vertices < 18000 && part.beadCoords === 4 && part.cutMarks === true && part.material.shader && part.material.color);
      const out = new Float32Array(part.vertices * 3), attributes = { tourBead: { array: new Float32Array(part.vertices * 4) }, tourCut: { array: new Float32Array(part.vertices * 2) } };
      part.positions(pose, out, attributes); const index = part.index(); let top = 0; for (const v of index) top = Math.max(top, v); assert.ok(top < part.vertices);
      assert.notEqual(part.changed({ a: 0.2, b: 0.2 }), part.changed({ a: 0.3, b: 0.3 }));
      if (part.name.endsWith('sheets')) continue;
      // (the volume its triangles enclose, about the body's middle, is positive)
      let volume = 0; const c = [0, 1, 2].map((k) => { let sum = 0; for (let v = 0; v < part.vertices; v++) sum += out[3 * v + k]; return sum / part.vertices; });
      for (let t = 0; t < index.length; t += 3) { const [p, q, r] = [0, 1, 2].map((k) => [0, 1, 2].map((d) => out[3 * index[t + k] + d] - c[d])); volume += p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
      assert.ok(volume > 0, `${part.name} is inside out`);
    }
  }
});

test('the module is its own: no three.js, no clock, no chance, and nothing on screen from it is text', async () => {
  const source = await readFile(new URL('../../project-model-tour-vine-bodies-20261223.js', import.meta.url), 'utf8');
  assert.ok(!/^\s*import\s/m.test(source)); assert.ok(!/Math\.random\(|Date\.|performance\.|uTime/.test(source)); assert.ok(!/[^\x00-\x7F]/.test(source));
  for (const look of [FILM_LOOKS.round(round), FILM_LOOKS.chamber(chamberBody()), FILM_LOOKS.sheet(chamberBody())]) for (const values of Object.values(look.shader.uniforms)) assert.ok(values.length === 4 && values.every(Number.isFinite));
});
