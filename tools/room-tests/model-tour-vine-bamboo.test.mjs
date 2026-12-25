// The vine tour's bamboo body and heat sealer (seven-tours-20261223): plain numbers, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bodyFrame, FILM_LOOKS, CHAMBER, BAR, BAR_LAP, BAR_HALF, barDown, barSealed, underBar, chamberPress } from '../../project-model-tour-vine-bodies-20261223.js';
import { BAMBOO, BAMBOO_STAGES, BAMBOO_PRESSES, BAMBOO_LOOKS, bambooBody, bambooBodyParts, bambooStages, bambooPress, bambooSlab, bambooUnder } from '../../project-model-tour-vine-bamboo-20261223.js';
import { SEALER, FLOOR, OVER, heatSealerParts, sealerSolids, armAngle, armPoint, pressAt, SEALER_LOOK } from '../../project-model-tour-heat-sealer-20261223.js';
import { buildTimeline, channelAt } from '../../project-model-tour-20261221.js';
import { TOUR, VINE_RIG, MM, CHAMBER_WAY, BAMBOO_WAY, LAYOUT } from '../../project-model-tour-vineRobot-20261223.js';
import { BODIES } from '../../project-model-tour-vineRobot-20261221.js';

const body = bambooBody(), STEPS = Array.from({ length: 41 }, (unused, k) => k / 40);
const near = (a, b, tolerance, note) => assert.ok(Math.abs(a - b) <= tolerance, `${note}: ${a} is not ${b} (within ${tolerance})`);
const tubeAt = (p) => { const out = new Float32Array(body.vertices * 3), bead = new Float32Array(body.vertices * 4), cut = new Float32Array(body.vertices * 2); body.positions(p, out, bead, cut); return { out, bead, cut }; };
const stripsAt = (p) => { const out = new Float32Array(body.stripVertices * 3), bead = new Float32Array(body.stripVertices * 4), cut = new Float32Array(body.stripVertices * 2); body.stripPositions(p, out, bead, cut); return { out, bead, cut }; };
const { stripStations: STATIONS, stripColumns: ACROSS } = body, ONE = STATIONS * ACROSS;
// The lowest and highest place a set of triangles has over or under a point (x, z), or null.
function heights(points, index, x, z, from = 0, to = index.length) {
  let low = null, high = null;
  for (let i = from; i < to; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2], ax = points[a], bx = points[b], cx = points[c];
    if ((ax < x && bx < x && cx < x) || (ax > x && bx > x && cx > x)) continue;
    const az = points[a + 2], bz = points[b + 2], cz = points[c + 2]; if ((az < z && bz < z && cz < z) || (az > z && bz > z && cz > z)) continue;
    const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(D) < 1e-9) continue;
    const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const y = points[a + 1] + u * (points[b + 1] - points[a + 1]) + v * (points[c + 1] - points[a + 1]); if (low === null || y < low) low = y; if (high === null || y > high) high = y;
  }
  return low === null ? null : [low, high];
}

test('the shared cloth helpers this body draws with are there', () => {
  assert.equal(typeof bodyFrame, 'function');
  const { shader } = FILM_LOOKS.round({ radius: 1, film: 1, band: 0 });
  for (const name of ['filmHash', 'filmNoise', 'filmField', 'filmLine', 'filmSlope', 'filmStudio']) assert.match(shader.fragmentHead, new RegExp(`\\b${name}\\(`), `the bodies' module still has ${name}`);
  for (const name of ['uFilmSize', 'uFilmFinish', 'uFilmLight', 'uFilmSeam']) assert.ok(name in shader.uniforms && shader.fragmentHead.includes(name), name);
  for (const name of ['vFilm', 'vFilmCut']) { assert.ok(shader.vertexHead.includes(name) && shader.fragmentHead.includes(name), name); assert.ok(shader.vertex[0][1].includes(name), name); }
  // each look has its own key, so no program is taken for another's
  const keys = [BAMBOO_LOOKS.tube(body), BAMBOO_LOOKS.strip(body), BAMBOO_LOOKS.rod(), SEALER_LOOK].map((look) => look.shader.key).concat(Object.values(FILM_LOOKS).map((look) => look({ radius: 1, film: 1, band: 1, around: 1, length: 1, sealed: 1, wallShort: 0, section: { seamAt: 1, wall: 1 } }).shader.key));
  assert.equal(new Set(keys).size, keys.length);
  for (const look of [BAMBOO_LOOKS.tube(body), BAMBOO_LOOKS.strip(body)]) assert.ok(!look.shader.fragmentHead.includes('#define FILM_MARKS'), 'no paint marks on the bamboo body');
});

test('the rods, their spacing and the height are the published stick body\'s', () => {
  const { stick } = BODIES;
  assert.equal(BAMBOO.diameter, stick.rodDiameterMm); assert.equal(BAMBOO.spacing, stick.rodSpacingMm); assert.equal(BAMBOO.first, stick.rodFirstMm); assert.equal(BAMBOO.height, stick.heightMm);
  // (read off the photograph: a rod's ridge runs under the strip right to the edge of the face)
  const face = body.quarter - (body.under / (body.section(0, 200, 1)[1] / 1)) * 0; near(BAMBOO.rodLength, 185, 0, 'a rod runs to the edge of the filled face');
  let widest = 0; for (let u = 0; u <= body.quarter; u += 0.5) widest = Math.max(widest, body.section(u, body.rodX[8], 1)[0]); assert.ok(widest - BAMBOO.rodLength / 2 > 3 && widest - BAMBOO.rodLength / 2 < 9, `the filled face ends ${(widest - BAMBOO.rodLength / 2).toFixed(1)} mm past the rods`);
  assert.ok(BAMBOO.around <= stick.perimeterMm, 'no wider than the recorded limit');
  assert.equal(BAMBOO.rods, 22, 'the rods that can be counted on the photograph\'s front face');
  const sizes = [1, -1].flatMap((face) => Array.from({ length: body.rods }, (unused, k) => body.rodSize(k, face) * BAMBOO.diameter));
  assert.ok(Math.min(...sizes) >= 5.79 && Math.max(...sizes) <= 6.33, 'each rod within the recorded diameters');
  // filled: 82 mm over the rods of both faces
  const over = [0, 10, 21].map((k) => body.rod(k, 1, 1).y + 3 * body.rodSize(k, 1) - body.rod(k, -1, 1).y + 3 * body.rodSize(k, -1)); for (const v of over) near(v, 82, 0.4, 'height over the rods');
});

test('the film keeps its length round at every step', () => {
  for (const p of [0, 0.5, 0.82, 0.86, 0.9, 0.95, 1]) {
    const { out, bead } = tubeAt(p); let slackFrom = 0; while (bead[4 * slackFrom * body.columns] < body.rodX[body.rods - 1] + BAMBOO.diameter) slackFrom += 1; assert.ok(slackFrom >= body.tubeRings - 3);
    for (let j = 0; j < body.tubeRings; j += j >= slackFrom - 7 ? 1 : 7) { let round = 0; for (let i = 0; i < body.columns; i++) { const a = 3 * (j * body.columns + i), b = 3 * (j * body.columns + ((i + 1) % body.columns)); round += Math.hypot(out[a + 1] - out[b + 1], out[a + 2] - out[b + 2]); } assert.ok(round < 1.004 * BAMBOO.around && round > (j >= slackFrom ? 0.92 : p > 0.81 ? 0.98 : 0.996) * BAMBOO.around, `ring ${j} at ${p}: ${round.toFixed(1)}`); } // (filling, it keeps a millimetre back under the strips, out of sight; past the last rod the slack end is puckered, so its rings are shorter than its film, never longer)
  }
});

test('one number gives one surface, in any order, without jumps', () => {
  const order = STEPS.map((unused, k) => STEPS[(k * 17 + 5) % STEPS.length]), first = new Map(STEPS.map((p) => [p, [tubeAt(p), stripsAt(p)]]));
  for (const p of order) { const again = [tubeAt(p), stripsAt(p)]; again.forEach((set, n) => { for (const key of ['out', 'bead', 'cut']) assert.deepEqual(set[key], first.get(p)[n][key], `${key} at ${p}`); }); }
  for (const [p, sets] of first) for (const { out, bead, cut } of sets) for (const array of [out, bead, cut]) assert.ok(array.every(Number.isFinite), `finite at ${p}`);
  let before = null, most = [0, 0];
  for (let k = 0; k <= 540; k++) { // (two steps a frame at 30 frames a second over the beat's 9 s)
    const p = k / 540, now = [tubeAt(p).out, stripsAt(p).out];
    if (before) now.forEach((points, n) => { let far = 0; for (let i = 0; i < points.length; i += 3) far = Math.max(far, Math.hypot(points[i] - before[n][i], points[i + 1] - before[n][i + 1], points[i + 2] - before[n][i + 2])); most[n] = Math.max(most[n], far); });
    before = now;
  }
  assert.ok(most[0] < 4, `the tube moves at most ${most[0].toFixed(1)} mm a step`); assert.ok(most[1] < 14, `the strips at most ${most[1].toFixed(1)} mm`);
});

test('in order, on the front: the rods one after another from just above, the strips, then the four presses; on the back the rods and strips lie in place from the first, not yet sealed', () => {
  const order = ['rods', 'strips', ...BAMBOO_PRESSES, 'fill'], all = (v) => Object.fromEntries(order.map((name) => [name, v]));
  assert.deepEqual(bambooStages(0), all(0)); assert.deepEqual(bambooStages(1), all(1)); assert.deepEqual(BAMBOO_PRESSES, ['oneFar', 'oneNear', 'otherNear', 'otherFar']);
  const { rods } = BAMBOO_STAGES; for (let k = 1; k < order.length; k++) assert.ok(BAMBOO_STAGES[order[k - 1]][1] <= BAMBOO_STAGES[order[k]][0], `${order[k - 1]} before ${order[k]}`);
  let last = -1;
  for (let k = 0; k < body.rods; k++) {
    // (what lies on it is there from the first on the back; on the front each rod hangs over its own place, whole and level, and only comes down)
    const back = body.rod(k, -1, 0), start = body.rod(k, 1, 0), end = body.rod(k, 1, rods[1]); near(Math.abs(back.y) - 3 * back.size, body.halfAt(body.rodX[k], 0), 0.05, 'a back rod lies on the film');
    assert.ok(start.y - end.y > BAMBOO.hover[0] - 4 && start.y < BAMBOO.hover[1] - 20 && start.shown === 1, 'just above its place, under the strips'); near(start.x, end.x, 1e-9, 'over its own place'); near(start.z, end.z, 1e-9, 'and not from the side'); assert.ok(Math.abs(start.tilt) < 0.02, 'level');
    const lands = Array.from({ length: 401 }, (unused, i) => i / 400).find((p) => Math.abs(body.rod(k, 1, p).y - end.y) < 0.05);
    assert.ok(lands > last && lands <= rods[1] + 1e-9, `rod ${k} lands after the one before it (${lands})`); last = lands;
    for (const face of [1, -1]) { const rod = body.rod(k, face, 1); assert.equal(Math.sign(rod.y), face); near(Math.abs(rod.y) - 3 * rod.size, body.halfAt(body.rodX[k], 1), 1e-6, 'a rod lies on the film'); }
  }
  // (never more than a third of them in the air on their way at once)
  for (let p = 0; p <= rods[1]; p += 0.01) { let going = 0; for (let k = 0; k < body.rods; k++) { const y = body.rod(k, 1, p).y, a = body.rod(k, 1, 0).y, b = body.rod(k, 1, 1 / 3 + 0.05).y; if (y < a - 1 && y > b + 1) going += 1; } assert.ok(going <= 9, `${going} rods on their way at ${p.toFixed(2)}`); }
});

// The rule of this film (its judge's first fault): a seam may appear only where a bar has just pressed, and is there when it lifts.
test('no seam makes itself: half a long edge is sealed, on both faces at once, while the bar is held down on it, and the cloth between the rods goes down there and nowhere else', () => {
  const shown = body, ROWS = shown.stripStations, PART = ROWS * ACROSS, at = (p) => { const out = new Float32Array(shown.stripVertices * 3), cut = new Float32Array(shown.stripVertices * 2); shown.stripPositions(p, out, new Float32Array(shown.stripVertices * 4), cut); return { out, cut }; };
  const { along, across } = shown.stripPlaces, edge = across.findIndex((w) => w >= BAMBOO.seal), from = BAMBOO_STAGES.strips[0], to = BAMBOO_STAGES.otherFar[1], STEPS = 480, sideOf = (name) => (name.startsWith('one') ? 1 : -1), jaw = (name, s) => BAR_HALF + (name.endsWith('Near') ? s - shown.length / 2 : shown.length / 2 - s), pressed = new Set(); let last = at(from), seams = 0;
  shown.sides.forEach((unused, n) => { for (let j = 0; j < ROWS; j++) assert.equal(last.cut[2 * (n * PART + j * ACROSS) + 1], 0, 'nothing is sealed before the first press'); });
  for (let k = 1; k <= STEPS; k++) {
    const b = from + (to - from) * k / STEPS, now = at(b), press = bambooPress(b - (to - from) / STEPS / 2);
    shown.sides.forEach(([face, side], n) => { for (let j = 0; j < ROWS; j++) {
      const v = n * PART + j * ACROSS, was = last.cut[2 * v + 1], is = now.cut[2 * v + 1];
      if (is !== was) { seams += 1; assert.ok(press && is > was, `a seam with no press at ${b.toFixed(4)}`); pressed.add(press.name); assert.equal(barDown(press.clock), 1, 'the bar is held down'); assert.equal(side, sideOf(press.name), 'on the edge that is under the bar'); assert.ok(underBar(jaw(press.name, along[j])), `and on the half that is in the jaws (${along[j].toFixed(0)} mm, ${press.name})`); }
      // (its edges and the cloth between the rods alike: `face` tells the faces apart, both of which are under the one bar)
      if (b > BAMBOO_STAGES.strips[1] + 0.002) for (const i of [edge, 3, 8]) { const y = Math.abs(now.out[3 * (v + i) + 1] - last.out[3 * (v + i) + 1]); if (y > 0.02) assert.ok(press && barDown(press.clock) > 0 && press.clock < BAR.lift[0] && side === sideOf(press.name) && Math.abs(jaw(press.name, along[j])) < BAR.reach + 18.01, `face ${face}: cloth that goes down by itself at ${b.toFixed(4)}, ${along[j].toFixed(0)} mm along`); }
    } });
    last = now;
  }
  assert.ok(seams > 100); assert.deepEqual([...pressed], [...BAMBOO_PRESSES]);
  // (and at the end of the pressing every place of its edges has been under it)
  const { cut } = at(to);
  assert.ok(shown.length > 2 * BAR.reach + 100 && shown.length <= 4 * BAR.reach - 2 * BAR_LAP, 'longer than the bar, and no longer than two presses of it'); assert.equal(barSealed(1), 1); for (let v = 0; v < shown.stripVertices; v++) if (along[Math.floor((v % PART) / ACROSS)] <= shown.length) assert.ok(cut[2 * v + 1] > 0.99);
});

test('each strip lies over the ends of every rod, coated side down, and leaves the middle bare', () => {
  assert.equal(body.sides.length, 4, 'two strips a face');
  for (const p of [0.53, 0.79, 1]) {
    const { out } = stripsAt(p), index = body.stripIndex(1);
    body.sides.forEach(([face, side], n) => {
      let low = Infinity, high = 0, from = Infinity, to = -Infinity;
      for (let v = n * ONE; v < (n + 1) * ONE; v++) { const z = out[3 * v + 2] * side; low = Math.min(low, z); high = Math.max(high, z); from = Math.min(from, out[3 * v]); to = Math.max(to, out[3 * v]); }
      assert.ok(low > 58 && low < BAMBOO.rodLength / 2 - 12, `the strip begins ${low.toFixed(1)} mm out, well inside the rods' ends`); assert.ok(high > BAMBOO.rodLength / 2 + (p === 1 ? 5 : 20), 'and ends past them');
      assert.ok(from < body.rodX[0] - 5 && to > body.rodX[body.rods - 1] + 5, 'it runs past the first and the last rod');
      // its outside, the matte face, is the one turned away from the tube (round its edge too; the narrow border past the tube's edge lies flat)
      const part = index.length / 4; let away = 0, all = 0;
      for (let i = n * part; i < (n + 1) * part; i += 3) {
        const at = [index[i], index[i + 1], index[i + 2]]; if (at.some((v) => (v % ACROSS) > ACROSS - 3)) continue;
        const [a, b, c] = at.map((v) => [out[3 * v], out[3 * v + 1], out[3 * v + 2]]), e = b.map((v, m) => v - a[m]), f = c.map((v, m) => v - a[m]), normal = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], size = Math.hypot(...normal);
        const y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3 - side * 60 * Math.abs(p === 1 ? 1 : 0); all += size; if (normal[1] * (p === 1 ? y : face) + (p === 1 ? normal[2] * z : 0) > 0) away += size;
      }
      assert.ok(away > 0.985 * all, `front faces look away from the tube (${(away / all).toFixed(3)})`);
    });
  }
});

test('a strip never cuts through a rod, and is pressed down close beside it', () => {
  const index = body.stripIndex(1), part = index.length / 4, wide = part / (STATIONS - 1), along = body.stripPlaces.along;
  for (const p of [0.53, 0.6, 0.68, 0.75, 0.8, 0.84, 0.88, 0.93, 1]) {
    const { out } = stripsAt(p);
    body.sides.forEach(([face, side], n) => {
      for (const k of [0, 1, 6, 13, 21]) {
        const rod = body.rod(k, face, p), r = 3 * rod.size, j = along.findIndex((s) => s >= body.rodX[k] - 7), from = n * part + j * wide, to = Math.min((n + 1) * part, from + 14 * wide);
        for (const z of [63, 70, 78, 84, 89, 91.5, rod.z * side + BAMBOO.rodLength / 2 - 0.1]) for (let i = -4; i <= 4; i++) {
          const dx = (i / 4) * 0.97 * r, over = heights(out, index, rod.x + Math.tan(rod.tilt) * (side * z - rod.z) + dx, side * z, from, to); if (!over) continue;
          const film = face > 0 ? over[0] : -over[1], top = rod.y * face + Math.sqrt(r * r - dx * dx);
          assert.ok(film > top + 0.05, `rod ${k}, ${z.toFixed(1)} mm out, ${dx.toFixed(1)} mm off its middle at ${p}: ${(film - top).toFixed(2)} mm clear`);
        }
      }
    });
  }
  // between the rods it lies loose until its own half has been under the bar (the owner: the same machine presses it down there, half by half), and
  // from then on, as on the photographs, on the film half way between two rods, a rod's diameter below the ridges
  const gap = (p, k, side = 1) => { const { out } = stripsAt(p), s = body.rodX[k] + 12.5, z = 70, n = body.sides.findIndex(([f, w]) => f > 0 && w === side); return heights(out, index, s, side * z, n * part, (n + 1) * part)[1] - body.section(z, s, body.stages(p).fill)[1]; };
  const { strips: laidOn, oneFar, otherNear, oneNear, otherFar } = BAMBOO_STAGES, held = [[17, 1, oneFar], [4, 1, oneNear], [4, -1, otherNear], [17, -1, otherFar]];
  for (const [k, side, [from, to]] of held) { for (const p of [laidOn[1], from]) assert.ok(gap(p, k, side) > 1, `loose before its press: ${gap(p, k, side).toFixed(2)} at ${p}`); for (const p of [to, 0.8, 1]) near(gap(p, k, side), BAMBOO.cloth, 0.12, `flat cloth between narrow ridges at ${p}`); }
  // filled: past the rods' ends the strip runs nearly straight from one rod to the next, so its outline is a line and not a row of teeth
  const { out } = stripsAt(1), ACROSS_MM = body.stripPlaces.across;
  for (const [n, [, side]] of body.sides.entries()) for (const w of [2, 3, 4, 5, 6, 7, 8]) {
    const i = ACROSS_MM.indexOf(BAMBOO.rodLength / 2 + 1.6) + w - 2; let low = Infinity, high = -Infinity;
    along.forEach((s, j) => { if (s < body.rodX[2] || s > body.rodX[19]) return; const y = Math.abs(out[3 * (n * ONE + j * ACROSS + i) + 1]); low = Math.min(low, y); high = Math.max(high, y); });
    assert.ok(high - low < 2.6, `strip ${n}, ${ACROSS_MM[i].toFixed(0)} mm out: ${(high - low).toFixed(1)} mm between its ridges and its gaps`); assert.ok(side);
  }
});
test('each strip comes in from its own side, coated face to the tube, and never over the bare middle', () => {
  const index = body.stripIndex(1), part = index.length / 4;
  for (let p = 0.305; p <= 0.441; p += 0.008) {
    const { out } = stripsAt(p);
    body.sides.forEach(([face, side], n) => {
      let inside = Infinity, away = 0, all = 0; for (let v = n * ONE; v < (n + 1) * ONE; v++) inside = Math.min(inside, out[3 * v + 2] * side);
      assert.ok(inside > BAMBOO.inner - 4, `strip ${n} at ${p.toFixed(3)}: ${inside.toFixed(1)} mm from the middle`);
      for (let i = n * part; i < (n + 1) * part; i += 3) { const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map((v) => [out[3 * v], out[3 * v + 1], out[3 * v + 2]]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), size = Math.abs(ny); all += size; if (ny * face > 0) away += size; }
      assert.ok(away > 0.985 * all, `strip ${n} at ${p.toFixed(3)}: its matte face looks away from the tube (${(away / all).toFixed(3)})`);
    });
  }
});

test('filling, the tube never shows through the strips', () => {
  const index = body.stripIndex(1), part = index.length / 4, wide = part / (STATIONS - 1), film = body.index(1), row = body.columns * 6;
  for (const p of [0.82, 0.83, 0.84, 0.85, 0.87, 0.9, 1]) {
    const strips = stripsAt(p).out, tube = tubeAt(p).out;
    for (const s of [6, body.rodX[2] + 5, body.rodX[10] + 12.5, body.rodX[20] + 6, body.length - 8]) {
      const j = Math.max(0, body.stripPlaces.along.findIndex((v) => v >= s - 4)), k = Array.from({ length: body.tubeRings }, (unused, i) => i).find((i) => tube[3 * i * body.columns] >= s - 4) ?? 0;
      for (let z = 66; z < BAMBOO.around / 4 - 1; z += 1.5) {
        const over = heights(strips, index, s, z, j * wide, Math.min(part, (j + 7) * wide)), under = heights(tube, film, s, z, Math.max(0, k - 2) * row, Math.min(film.length, (k + 6) * row));
        if (over && under) assert.ok(over[1] > under[1], `${(under[1] - over[1]).toFixed(2)} mm through at ${s}, ${z}, progress ${p}`);
      }
    }
  }
});

test('the end is a short bit of slack film: no flange, no lip, and no line that would say how it was closed', () => {
  const { out } = tubeAt(1), rows = body.columns, half = rows / 2, quarterOf = rows / 4, last = body.rings - 1;
  let far = -Infinity; for (let i = 0; i < out.length; i += 3) far = Math.max(far, out[i]); assert.ok(far - body.length < 12 && far > body.length, `the end is blunt: ${(far - body.length).toFixed(1)} mm past the open film`);
  // front and back meet in the same points, half way, and share their normals there
  for (let m = 0; m < quarterOf; m++) { const a = 3 * (last * rows + m), b = 3 * (last * rows + half - m); for (let n = 0; n < 3; n++) near(out[a + n], out[b + n], 1e-3, `the closed end, column ${m}`); }
  const normal = Float32Array.from({ length: out.length }, (unused, i) => (i % 3 ? 0.2 : i % 2 ? 1 : 0.9)); body.joinNormals(normal);
  for (let m = 0; m < quarterOf; m++) { const a = 3 * (last * rows + m), b = 3 * (last * rows + half - m); for (let n = 0; n < 3; n++) assert.equal(normal[a + n], normal[b + n]); }
  // past the last rod no two places are alike: the edge wanders, and the faces lean in
  const edge = Array.from({ length: quarterOf - 6 }, (unused, m) => { let x = -Infinity; for (let j = body.tubeRings; j <= last; j++) x = Math.max(x, out[3 * (j * rows + m)]); return x; }); assert.ok(Math.max(...edge) - Math.min(...edge) > 1.5, 'its edge is not straight');
  assert.ok(Math.abs(out[3 * ((body.tubeRings + 3) * rows) + 1]) < 0.86 * body.under, 'it sags in');
  const flat = tubeAt(0.5).out; let most = 0; for (let i = 0; i < flat.length; i += 3) most = Math.max(most, flat[i]); near(most, body.length, 0.6, 'lying empty, it ends in a clean fold');
});

test('light enough for a phone', () => {
  assert.ok(body.vertices <= 17000, `${body.vertices} points in the tube`); assert.ok(body.stripVertices <= 21000, `${body.stripVertices} in the strips`);
  const { parts } = bambooBodyParts({ progress: () => 0 }); assert.equal(parts.length, 3); assert.equal(heatSealerParts().parts.length, 2);
  const solids = sealerSolids(); assert.ok(solids.base.position.length / 3 + solids.arm.position.length / 3 < 10000);
  // a pose that changes nothing is not worked out again: the tube while strips are laid, the strips while rods are
  const [tube, rods, strips] = bambooBodyParts({ progress: (pose) => pose }).parts, same = (part, a, b) => part.changed(a) === part.changed(b);
  assert.ok(same(tube, 0.35, 0.5) && same(rods, 0.35, 0.78) && same(strips, 0.05, 0.3) && !same(strips, 0.35, 0.4) && !same(strips, 0.46, 0.5) && !same(tube, 0.9, 0.95));
});

test('the parts go where the frame says, mirrored or not', () => {
  for (const z of [[0, 1, 0], [0, -1, 0]]) {
    const frame = bodyFrame({ origin: [1, 2, 3], x: [-1, 0, 0], y: [0, 0, 1], z, unit: 0.5 }), { parts: [tube, rods, strips] } = bambooBodyParts({ frame, progress: () => 1 });
    const own = tubeAt(1).out, out = new Float32Array(tube.vertices * 3), attributes = { tourBead: { array: new Float32Array(tube.vertices * 4) }, tourCut: { array: new Float32Array(tube.vertices * 2) } }; tube.positions(null, out, attributes);
    for (const v of [5, 900, 9000]) { near(out[3 * v], 1 - 0.5 * own[3 * v], 1e-3, 'x'); near(out[3 * v + 1], 2 + 0.5 * z[1] * own[3 * v + 2], 1e-3, 'z'); near(out[3 * v + 2], 3 + 0.5 * own[3 * v + 1], 1e-3, 'y'); }
    const volume = (index) => { let total = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map((v) => [out[3 * v] - 1, out[3 * v + 1] - 2, out[3 * v + 2] - 3]); total += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return total; };
    assert.ok(volume(tube.index()) > 0, 'its outside is its front');
    const matrices = new Float32Array(16 * 44), colours = new Float32Array(3 * 44); assert.equal(rods.instancesAt(null, matrices, colours), 44);
    for (let k = 0; k < 44; k++) { const m = matrices.slice(16 * k, 16 * k + 16), det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]); assert.ok(det > 0.85 && det < 1.15, 'a rod is never turned inside out'); }
    const strip = new Float32Array(strips.vertices * 3); strips.positions(null, strip, { tourBead: { array: new Float32Array(strips.vertices * 4) }, tourCut: { array: new Float32Array(strips.vertices * 2) } }); assert.ok(strip.every(Number.isFinite));
  }
  assert.equal(bambooBodyParts({ progress: () => 0 }).parts[1].instancesAt(null, new Float32Array(16 * 44), new Float32Array(3 * 44)), 44, 'all of them are there from the first, solid: the back\'s in place, the front\'s over their places');
});

// ---- the heat sealer ----
test('the sealer is solid, its jaw closes level on the work, and its arm clears its base all the way', () => {
  const solids = sealerSolids();
  for (const [name, { position: P, index: I }] of Object.entries(solids)) {
    let volume = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]]); volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; }
    assert.ok(volume > 5e5 && P.every(Number.isFinite), `${name}: ${volume}`);
  }
  assert.equal(armAngle(1), 0); near(armAngle(0), (SEALER.open * Math.PI) / 180, 1e-12, 'open');
  for (const x of [-200, 0, 200]) assert.deepEqual(armPoint([x, 0, 0], 1, 0.8).map((v) => +v.toFixed(9)), [x, 0.8, 0]);
  assert.equal(pressAt(0), 0); assert.equal(pressAt(0.5), 1); assert.equal(pressAt(1), 0);
  // the arm over the base: at every press its underside stays above what is under it (it closes on the work alone)
  const { base, arm } = solids;
  for (const press of [0, 0.5, 0.9, 1]) {
    const moved = new Float32Array(arm.position.length); for (let i = 0; i < moved.length; i += 3) moved.set(armPoint(arm.position.slice(i, i + 3), press, 0.7), i);
    for (let x = -236; x <= 250; x += 9) for (let z = -32; z <= 26; z += 4) { const under = heights(moved, arm.index, x, z), on = heights(base.position, base.index, x, z); if (under && on) assert.ok(under[0] > on[1] - 0.05, `arm ${under[0].toFixed(1)} over base ${on[1].toFixed(1)} at ${x}, ${z}, press ${press}`); }
  }
});

test('the arm\'s place turns it about its hinge, in a mirrored frame too', () => {
  const turn = ([x, y, z, w], [a, b, c]) => { const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]]; };
  for (const z of [[0, -1, 0], [0, 1, 0]]) {
    const kit = heatSealerParts({ gap: 1.2, frame: bodyFrame({ origin: [4, 5, 6], x: [1, 0, 0], y: [0, 0, 1], z, unit: 0.01 }) });
    for (const press of [0, 0.4, 1]) { const { position, quaternion } = kit.place(kit.names[1], press), p = [150, 20, 7], got = turn(quaternion, kit.point(p)).map((v, n) => v + position[n]); kit.point(armPoint(p, press, 1.2)).forEach((v, n) => near(got[n], v, 1e-9, `press ${press}`)); }
  }
});

// The two bodies on the sealer as the tour lays them, in the sealer's own frame (mm: along the jaws, up, out to the front).
const { base: BASE, arm: ARM } = sealerSolids(), timeline = buildTimeline(TOUR);
const workAt = (id, time, names, every = 3) => {
  const t = timeline.beats.find((beat) => beat.id === id).start + time, channels = Object.fromEntries(VINE_RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), points = [];
  for (const name of names) {
    const part = VINE_RIG.procedural.find((one) => one.name === name);
    if (part.instances) { const m = new Float32Array(16 * part.instances), count = part.instancesAt({ channels }, m, new Float32Array(3 * part.instances)); for (let k = 0; k < count; k++) for (const end of [-0.5, 0, 0.5]) for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) points.push([0, 1, 2].map((c) => MM * (BAMBOO.diameter * (m[16 * k + c] * a + m[16 * k + 4 + c] * b) + BAMBOO.rodLength * end * m[16 * k + 8 + c]) + m[16 * k + 12 + c])); continue; }
    const out = part.positions({ channels }, new Float32Array(3 * part.vertices), { tourBead: { array: new Float32Array(4 * part.vertices) }, tourCut: { array: new Float32Array(2 * part.vertices) } }); for (let v = 0; v < part.vertices; v += every) points.push([out[3 * v], out[3 * v + 1], out[3 * v + 2]]);
  }
  return { points: points.map(([x, y, z]) => [x / MM, (z - 1) / MM, -y / MM]), channels };
};
// How far the deepest point goes into the base and into the arm, and how low the work hangs (mm).
const depthOf = (points, press) => {
  const moved = new Float32Array(ARM.position.length); for (let i = 0; i < moved.length; i += 3) moved.set(armPoint(ARM.position.slice(i, i + 3), press, BAR.gap), i);
  let base = -Infinity, arm = -Infinity, low = Infinity, where = null;
  for (const [x, y, z] of points) {
    low = Math.min(low, y); if (Math.abs(x) > 300 || z < -70 || z > 70) continue;
    const on = heights(BASE.position, BASE.index, x, z), under = heights(moved, ARM.index, x, z);
    if (on && on[1] - y > base) { base = on[1] - y; where = [x, y, z]; } if (under && y - under[0] > arm) arm = y - under[0];
  }
  return { base, arm, low, where };
};
test('on the sealer the work lies over its edge and on the bench: its cloth goes into neither the base nor the arm, on its way there, pressed, and on its way off', () => {
  assert.ok(OVER.floor[1] < FLOOR + 1 && OVER.floor[1] > FLOOR - 4, 'the hanging end reaches the bench'); const presses = new Set();
  for (const [id, [from, to], names] of [['three-chamber', [3.55, 9.1], ['tour-chamber', 'tour-chamber-sheets']], ['bamboo', [3.6, 7.2], ['tour-bamboo', 'tour-bamboo-strips', 'tour-bamboo-rods']]]) for (let time = from; time <= to; time += 0.1) {
    const { points, channels } = workAt(id, time, names), press = id === 'bamboo' ? bambooPress(channels.bamboo) : chamberPress(channels.chamber), { base, arm, low, where } = depthOf(points, barDown(press?.clock ?? 0));
    if (press) presses.add(`${id} ${press.name}`);
    assert.ok(base < 0.35, `${id} ${time.toFixed(2)}: ${base.toFixed(2)} mm into the base at ${where?.map((v) => v.toFixed(0))}`); // (as it comes down the bar may meet a loose crease beside its edge for a frame or two; held down it is in nothing)
    assert.ok(arm < (press && barDown(press.clock) < 1 ? 1.2 : 0.35), `${id} ${time.toFixed(2)}: ${arm.toFixed(2)} mm into the arm`); assert.ok(low > FLOOR - 8, `${id} ${time.toFixed(2)}: ${low.toFixed(1)} mm, under the bench`);
  }
  assert.equal(presses.size, 5, 'all five presses were looked at');
});
// (and it is seen when it does: the same work 3 mm lower)
{ const { points } = workAt('three-chamber', 4.5, ['tour-chamber'], 1); test('  the check above sees 3 mm', () => { assert.ok(depthOf(points.map(([x, y, z]) => [x, y - 3, z]), 1).base > 2); assert.ok(depthOf(points.map(([x, y, z]) => [x, y + 3, z]), 1).arm > 2); }); }
// The rule again, on the bench as the tour lays it: whatever is sealed in a frame lies in that frame between the closed jaws.
test('in the tour a seam comes only between the closed jaws, along the wire, and the rest of a long body lies past the open end', () => {
  const inJaws = ([x, , z]) => Math.abs(x) <= BAR.reach + 3 && Math.abs(z) < 6.5;
  for (const [id, name, long] of [['three-chamber', 'tour-chamber', CHAMBER.length], ['bamboo', 'tour-bamboo-strips', body.length]]) {
    const beat = timeline.beats.find((one) => one.id === id), part = VINE_RIG.procedural.find((one) => one.name === name), step = 1 / 30; let last = null, seams = 0;
    const state = (time) => { const channels = Object.fromEntries(VINE_RIG.channels.map((key) => [key, channelAt(timeline, beat.start + time, key)])), cut = new Float32Array(2 * part.vertices), bead = new Float32Array(4 * part.vertices), out = part.positions({ channels }, new Float32Array(3 * part.vertices), { tourBead: { array: bead }, tourCut: { array: cut } }); return { channels, cut, bead, out }; };
    for (let time = 3.4; time < beat.end - beat.start; time += step) {
      const now = state(time), [key, places] = id === 'bamboo' ? ['bambooAt', Object.keys(BAMBOO_WAY)] : ['chamberAt', Object.keys(CHAMBER_WAY)];
      // (each kind of seam is shown once; the body's other line or edge is done while it is out of the picture: its first frame back is a new start)
      if (last && last.channels[key] <= places.indexOf('away') && now.channels[key] >= places.indexOf('back')) { last = now; continue; }
      const press = id === 'bamboo' ? bambooPress(now.channels.bamboo) : chamberPress(now.channels.chamber), at = (v) => [now.out[3 * v] / MM, (now.out[3 * v + 2] - 1) / MM, -now.out[3 * v + 1] / MM];
      if (last) for (let v = 0; v < part.vertices; v++) {
        if (now.cut[2 * v + 1] === last.cut[2 * v + 1]) continue;
        // (a ring of the loop, or a row of a strip, is marked as a whole: its own place under the bar is what is looked for)
        seams += 1; assert.ok(press && barDown(press.clock) === 1 && now.channels.sealer === 1, `${id} ${time.toFixed(2)}: a seam with the bar up`);
        // (across the closed end the loop carries one mark for both bands: there it is the band's own place along the body)
        const across = ['first', 'second'].indexOf(press.name); if (across >= 0 && Math.abs(now.bead[4 * v] - long + CHAMBER.seals[across]) > 3) continue;
        const columns = id === 'bamboo' ? ACROSS : CHAMBER.columns, row = Math.floor(v / columns) * columns; let seen = false; for (let i = 0; i < columns && !seen; i++) seen = inJaws(at(row + i)); assert.ok(seen, `${id} ${time.toFixed(2)}: a seam outside the jaws, ${now.bead[4 * v].toFixed(0)} mm along`);
      }
      // (held down on half of a line, the body goes on past the tool's open end, away from its hinge, and nothing of it is at the hinge)
      if (press && barDown(press.clock) === 1 && !['first', 'second'].includes(press.name)) { let from = Infinity, to = -Infinity; for (let v = 0; v < part.vertices; v++) { const [x] = at(v); from = Math.min(from, x); to = Math.max(to, x); } assert.ok(from > -BAR.reach && to > BAR.reach + 150 && to - from < long + 12, `${press.name}: from ${from.toFixed(0)} to ${to.toFixed(0)}`); }
      last = now;
    }
    assert.ok(seams > 500, id);
  }
});

// Cloth is moved, not thrown, and never jumps: how far its fastest point goes in a sixtieth of a second, and how much more or less than in the one before.
test('between its presses the work goes smoothly, and what is done out of sight is done out of the picture', () => {
  // (a very wide picture's edge is that much farther off, and what goes there in the same time crosses the same share of the picture in a frame)
  const wider = LAYOUT.VERY_WIDE && !LAYOUT.UPRIGHT ? 2300 / 1250 : 1;
  for (const [id, name, way, [from, to]] of [['three-chamber', 'tour-chamber', CHAMBER_WAY, [3, 10]], ['bamboo', 'tour-bamboo', BAMBOO_WAY, [3.3, 9]]]) {
    const beat = timeline.beats.find((one) => one.id === id), part = VINE_RIG.procedural.find((one) => one.name === name), key = id === 'bamboo' ? 'bambooAt' : 'chamberAt', places = Object.keys(way); let last = null, before = null, was = 0, switched = 0;
    for (let time = from; time < to; time += 1 / 60) {
      const channels = Object.fromEntries(VINE_RIG.channels.map((one) => [one, channelAt(timeline, beat.start + time, one)])), shown = VINE_RIG.transform(null, { channels }, { name }).visible;
      // (it goes off as one place and comes back as the next, both out of the picture)
      if (was <= places.indexOf('away') && channels[key] >= places.indexOf('back')) { switched += 1; last = null; before = null; }
      was = channels[key]; if (!shown) continue;
      const out = part.positions({ channels }, new Float32Array(3 * part.vertices), { tourBead: { array: new Float32Array(4 * part.vertices) }, tourCut: { array: new Float32Array(2 * part.vertices) } }); let step = 0, left = Infinity;
      for (let v = 0; v < 3 * part.vertices; v += 21) { left = Math.min(left, out[v] / MM); if (last) step = Math.max(step, Math.hypot(out[v] - last[v], out[v + 1] - last[v + 1], out[v + 2] - last[v + 2]) / MM); }
      if (last) { assert.ok(step < 75 * wider, `${id} ${time.toFixed(2)}: ${step.toFixed(0)} mm in a frame`); if (before !== null) assert.ok(Math.abs(step - before) < 16 * wider, `${id} ${time.toFixed(2)}: ${before.toFixed(0)} to ${step.toFixed(0)} mm in a frame`); before = step; }
      // (just before it goes and just after it comes back its nearest edge is well past the open end)
      if (channels[key] > places.indexOf('away') - 0.05 && channels[key] < places.indexOf('back') + 0.02) assert.ok(left > 800, `${id} ${time.toFixed(2)}: its edge at ${left.toFixed(0)}`);
      last = out;
    }
    assert.equal(switched, 1); assert.equal(places.indexOf('back'), places.indexOf('away') + 1);
  }
});

test('half on the tool and half on the bench, the bamboo body keeps its edges\' length, and every stiff rod stays straight under its strips', () => {
  for (const name of BAMBOO_PRESSES) {
    const slab = bambooSlab(bambooUnder(name, FLOOR), FLOOR, body.length);
    for (const w of [-128, 128]) { let long = 0, last = null; for (let s = 0; s <= body.length; s += 2) { const at = [...slab.at(s, w, 0)]; if (last) long += Math.hypot(...at.map((v, k) => v - last[k])); last = at; } near(long, body.length, 0.012 * body.length, `${name}: the edge at ${w}`); }
    for (let k = 0; k < body.rods; k++) for (const face of [1, -1]) {
      const rod = { ...body.rod(k, face, 0.6) }, { A, T, L, place } = slab.rod(rod, BAMBOO.rodLength / 2); near(A[0] * (T[1] * L[2] - T[2] * L[1]) - A[1] * (T[0] * L[2] - T[2] * L[0]) + A[2] * (T[0] * L[1] - T[1] * L[0]), 1, 1e-6, 'its axes');
      // (the strip clears it by half a millimetre; the cloth under a rod is nowhere as far as that from its straight line)
      for (let q = -1; q <= 1; q += 0.1) { const h = q * BAMBOO.rodLength / 2, at = [...slab.at(rod.x + Math.sin(rod.tilt) * h, rod.z + Math.cos(rod.tilt) * h, rod.y)]; near(at.reduce((sum, v, n) => sum + (v - place[n] - L[n] * h) * T[n], 0), 0, 0.45, `${name}, rod ${k}`); }
    }
  }
});

test('the bar is as wide as the bands it leaves, and comes down outside the rods\' ends', () => {
  const HALF = SEALER.element / 2, rodEnd = BAMBOO.rodLength / 2 + 0.8; assert.equal(BAMBOO.sealWide, SEALER.element);
  assert.ok(BAMBOO.seal - HALF > rodEnd + 5 && BAMBOO.seal + HALF < BAMBOO.around / 4 - 5, 'outside the rods\' ends and inside the tube\'s edge');
  assert.ok(2 * BAR.reach <= SEALER.jaw + 2 * SEALER.element, 'and what it reaches is as long as its jaw');
});

test('the modules are plain: no clock, no chance, no library, no name on the machine', () => {
  for (const file of ['project-model-tour-vine-bamboo-20261223.js', 'project-model-tour-heat-sealer-20261223.js']) {
    const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /Math\.random\(|Date\.now|new Date|performance\.now|from 'three'|import\(|fetch\(/, file); assert.match(source, /^[\x00-\x7f]*$/, `${file} is plain ASCII`);
  }
  const looks = [BAMBOO_LOOKS.tube(body), BAMBOO_LOOKS.strip(body), BAMBOO_LOOKS.rod(), SEALER_LOOK];
  for (const look of looks) assert.ok(!('emissive' in look) && !look.transparent && look.heat === undefined, 'nothing glows and nothing is see-through');
});

test('seeking during or after background preparation always gives a complete surface', () => {
  const make = () => bambooBodyParts({ progress: (pose) => pose, options: { rods: 9 } });
  const a = make(), b = make();
  const snapshot = (part, p) => {
    const n = part.vertices, bead = new Float32Array(n * 4), cut = new Float32Array(n * 2);
    const xyz = part.positions(p, new Float32Array(n * 3), { tourBead: { array: bead }, tourCut: { array: cut } });
    return { xyz, bead, cut };
  };
  assert.equal(a.prepareStep(1), false);
  for (const i of [0, 2]) assert.deepEqual(snapshot(a.parts[i], 0.5), snapshot(b.parts[i], 0.5));
  let steps = 0;
  while (!a.prepareStep(1)) assert.ok(++steps < 1000);
  assert.ok(steps > 1);
  for (const p of [1, 0.3, 1]) for (const i of [0, 2]) assert.deepEqual(snapshot(a.parts[i], p), snapshot(b.parts[i], p));
});
