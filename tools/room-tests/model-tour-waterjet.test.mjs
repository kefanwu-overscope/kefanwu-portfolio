// The sheet-cutting kit (project-model-tour-waterjet-20261223.js), its machine and its sample beat: any outline, exact and
// reversible in time, nothing loose before it is cut, nothing in the head's way. tools/model-tour/README.md, "The sheet-cutting kit".
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { createSheetCut, createCutParts, circleRing, roundedRect, ringArea, ringLength, insideRing, offsetRing, cleanRing, triangulate, sheetGeometry, pieceGeometry, slugGeometry, ribbonGeometry,
  chance, turnOf, turned, dropsAt, clampSolids, CLAMP, SHEETS, FACE, BRIDGE, WALL, UNDER } from '../../project-model-tour-waterjet-20261223.js';
import { readBufferView } from '../../studio-motion-runtime.js';
import { waterjetMachine, basinAt, WATERJET_ROOM } from '../../project-model-tour-waterjet-machine-20261223.js';
import { PLATE_OUTLINE, PLATE_WINDOWS, PLATE_HOLES, PLATE_THICKNESS, PLATE_IN_MODEL } from '../../project-model-tour-vine-plate-20261223.js';
import { CUT as THREE_PLATES } from '../../project-model-tour-aura-sheet-20261223.js';
import { BRACKETS, BRACKET_THICKNESS, BRACKET_UNIT } from '../../project-model-tour-vine-brackets-20261223.js';
import { CUT as SHEET, STEEL, CLAMPS, STEEL_CLAMPS, KIT, STEEL_KIT, MACHINE, SHEET_FRAME, SHEET_BEAT, SHEET_LONG, placeSheetPart } from '../../project-model-tour-vine-sheets-20261223.js';

const root = new URL('../../', import.meta.url), text = (path) => readFile(new URL(path, root), 'utf8');
const plate = (more = {}) => createSheetCut({ outline: PLATE_OUTLINE, openings: [...PLATE_HOLES, ...PLATE_WINDOWS], thickness: PLATE_THICKNESS, clock: { from: 0.3, to: 6 }, ...more });
const ray = (r, n, wave = () => 0) => Array.from({ length: n }, (unused, i) => { const a = 2 * Math.PI * i / n; return [(r + wave(a)) * Math.cos(a), (r + wave(a)) * Math.sin(a)]; });
const rows = [68, 76, 84].flatMap((r, k) => Array.from({ length: 24 }, (unused, i) => { const a = 2 * Math.PI * (i + k / 3) / 24; return circleRing([r * Math.cos(a), r * Math.sin(a)], 4); }));
const L = [[0, 0], [120, 0], [120, 30], [45, 30], [45, 90], [0, 90]]; // (an open notch)
const CUTS = {
  plate: plate(),
  'plate, holes already cut': plate({ done: 'holes' }),
  'clockwise input': createSheetCut({ outline: [...PLATE_OUTLINE].reverse(), openings: PLATE_WINDOWS.map((ring) => [...ring].reverse()) }),
  'open notch': createSheetCut({ outline: L, openings: [circleRing([20, 70], 3)] }),
  'wavy disc of 72 holes': createSheetCut({ outline: ray(94, 480, (a) => 1.5 * Math.cos(12 * a)), openings: [...rows, circleRing([0, 0], 34)], order: (loops) => loops, thickness: 5.08,
    stages: [{ loops: [0], from: 0, to: 1 }, { loops: rows.map((unused, i) => i).slice(1), from: 1, to: 2.5, together: true }, { loops: [72], from: 2.6, to: 3.4 }, { loops: 'outline', from: 3.5, to: 5 }] }),
  'a hole smaller than the lead-in': createSheetCut({ outline: roundedRect(0, 0, 80, 50, 6), openings: [circleRing([20, 25], 2), circleRing([60, 25], 0.7)] }),
  // (an inside corner rounder than the jet can follow, and a slot hardly wider than the jet, askew)
  'tight places': createSheetCut({ outline: [[0, 0], [120, 0], [120, 30], ...Array.from({ length: 7 }, (unused, k) => [45.5 - 0.5 * Math.sin(k * Math.PI / 12), 30.5 - 0.5 * Math.cos(k * Math.PI / 12)]), [45, 90], [0, 90]],
    openings: [roundedRect(-12, -0.75, 12, 0.75, 0.7).map(([x, y]) => [25 + 0.8 * x - 0.6 * y, 50 + 0.6 * x + 0.8 * y])] }),
  'no openings': createSheetCut({ outline: roundedRect(0, 0, 80, 50, 6) }),
  // (several pieces in one sheet: two notches hooked into each other, all of it cut here; and the tour's three brackets, their holes cut already)
  'two nested': createSheetCut({ pieces: [{ outline: L, openings: [circleRing([20, 70], 3), roundedRect(10, 8, 30, 22, 3)] }, { outline: L.map(([x, y]) => [180 - x, 135 - y]), openings: [circleRing([160, 65], 3)], lift: { clear: 60 } }] }),
  'three brackets': STEEL,
  "AURA's three plates": THREE_PLATES,
};
const times = (cut, n = 240) => Array.from({ length: n + 1 }, (unused, k) => cut.opens - 0.3 + (cut.lift.to + 0.6 - cut.opens) * k / n);
const shuffled = (list) => list.map((v, k) => [chance(k, 9), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

test('Triangles: any flat shape with openings is covered once, over its own points and no others', () => {
  const near = (rings, name) => {
    const triangles = triangulate(rings), points = rings.flat();
    let area = 0;
    for (let i = 0; i < triangles.length; i += 3) {
      const one = ringArea([points[triangles[i]], points[triangles[i + 1]], points[triangles[i + 2]]]);
      assert.ok(one >= -1e-9, `${name}: a triangle is turned over`); area += one;
    }
    const wanted = Math.abs(ringArea(rings[0])) - rings.slice(1).reduce((sum, ring) => sum + Math.abs(ringArea(ring)), 0);
    assert.ok(Math.abs(area - wanted) < 1e-6 * Math.abs(wanted), `${name}: ${area} for ${wanted}`);
  };
  near([PLATE_OUTLINE, ...PLATE_WINDOWS, ...PLATE_HOLES], 'plate');
  near([ray(94, 480, (a) => 1.5 * Math.cos(12 * a)), ...rows, circleRing([0, 0], 34)], 'disc');
  near([L], 'notch');
  near([roundedRect(-90, -90, 90, 90, 0.001), ...Array.from({ length: 64 }, (unused, k) => circleRing([-70 + 20 * (k % 8), -70 + 20 * Math.floor(k / 8)], 4, 12))], 'grid of holes on one line');
  for (let k = 0; k < 60; k++) near([ray(50, 40 + k, (a) => 18 * (chance(Math.round(a * 1e4), k) - 0.5)), circleRing([4 * chance(k, 1), 4 * chance(k, 2)], 12 + 10 * chance(k, 3), 9 + (k % 20))], `star ${k}`);
});

test('The sheet, the piece and what falls fit together: one unbroken face before the cut, the finished size after it', () => {
  for (const [name, cut] of Object.entries(CUTS)) {
    const top = (mesh, kinds) => {
      let area = 0;
      const { position: p, index, attributes: { wjA: { array: a } } } = mesh;
      for (let i = 0; i < index.length; i += 3) {
        const t = [index[i], index[i + 1], index[i + 2]];
        if (!t.every((v) => kinds.includes(a[4 * v + 2]) && p[3 * v + 2] === 0)) continue;
        const one = ringArea(t.map((v) => [p[3 * v], p[3 * v + 1]])); assert.ok(one > -1e-4, `${name}: a top face looks down`); area += one;
      }
      return area;
    };
    const sheet = sheetGeometry(cut), pieces = cut.pieces.map((unused, k) => pieceGeometry(cut, k)), slugs = slugGeometry(cut), rect = (cut.sheet.x[1] - cut.sheet.x[0]) * (cut.sheet.y[1] - cut.sheet.y[0]);
    // (gone from the start: what was cut before the scene, and the crumbs of holes too small to leave a slug)
    const gone = cut.loops.reduce((sum, loop) => sum + (loop.kind !== 'outline' && (loop.closes === -Infinity || !loop.slug) ? Math.abs(ringArea(loop.closes === -Infinity ? loop.ring : loop.far)) : 0), 0);
    const before = cut.loops.filter((loop) => loop.closes === -Infinity && loop.kind !== 'outline').reduce((sum, loop) => sum + Math.abs(ringArea(loop.ring)) - Math.abs(ringArea(loop.far)), 0);
    const all = top(sheet, [FACE, BRIDGE]) + pieces.reduce((sum, piece) => sum + top(piece, [FACE]), 0) + (slugs ? top(slugs, [FACE]) : 0);
    assert.ok(Math.abs(all - (rect - gone + before)) < 2e-3 * rect, `${name}: the faces cover ${all.toFixed(1)} of ${(rect - gone).toFixed(1)}`);
    pieces.forEach((piece, k) => {
      const [outline, ...openings] = cut.pieces[k].loops, wanted = Math.abs(ringArea(outline.ring)) - openings.reduce((sum, loop) => sum + Math.abs(ringArea(loop.ring)), 0);
      assert.ok(Math.abs(top(piece, [FACE]) - wanted) < 1e-3 * wanted, `${name}: piece ${k} is not its finished size`);
    });
    for (const mesh of [sheet, ...pieces, slugs, ribbonGeometry(cut)].filter(Boolean)) {
      assert.ok(mesh.position.every(Number.isFinite) && Object.values(mesh.attributes).every(({ array }) => array.every(Number.isFinite)), `${name}: a number is missing`);
      assert.ok(mesh.index.every((v) => v < mesh.position.length / 3));
    }
  }
  // The finished edge is the outline that was given: the kerf comes out of the scrap.
  const { x, y } = CUTS.plate.box;
  assert.ok(Math.abs(x[1] - x[0] - 292.1) < 0.05 && Math.abs(y[1] - y[0] - 177.8) < 0.05);
  for (const loop of CUTS.plate.loops) for (const p of loop.far) assert.equal(insideRing(cleanRing(loop.kind === 'outline' ? PLATE_OUTLINE : loop.ring), p), loop.kind !== 'outline');
});

test('Closed bodies: every edge of a solid is shared by two faces, once each way', () => {
  for (const [name, cut] of Object.entries(CUTS)) for (const mesh of [...cut.pieces.map((unused, k) => pieceGeometry(cut, k)), slugGeometry(cut)].filter(Boolean)) {
    const edges = new Map(), { position: p, index } = mesh, at = (v) => `${p[3 * v].toFixed(3)},${p[3 * v + 1].toFixed(3)},${p[3 * v + 2].toFixed(3)}`;
    for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
      const a = at(index[i + k]), b = at(index[i + (k + 1) % 3]);
      if (a !== b) { edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) || 0) + 1); }
    }
    let loose = 0;
    for (const [edge, n] of edges) { const [a, b] = edge.split('|'); if (edges.get(`${b}|${a}`) !== n) loose++; }
    assert.equal(loose, 0, `${name}: ${loose} open edges`);
  }
});

test('A seek is exact and reversible: the same time is the same picture, whatever came before it', () => {
  for (const [name, cut] of Object.entries(CUTS)) {
    const kit = createCutParts(cut, { clock: (t) => t }), matrices = () => new Float32Array(16 * 40);
    const all = (t) => { const drops = matrices(), n = dropsAt(cut, t, drops); return JSON.stringify([cut.at(t).distance, cut.at(t).nozzle, cut.at(t).jet, cut.pieces.map((unused, k) => cut.pieceAt(t, k)), cut.loops.map((loop) => cut.slugAt(loop, t)), kit.parts.map((part) => kit.place(part.name, t)), n, [...drops.subarray(0, 16 * n)]]); };
    const order = times(cut, 120), first = new Map(order.map((t) => [t, all(t)]));
    for (const t of [...order].reverse()) assert.equal(all(t), first.get(t), `${name}: backwards at ${t}`);
    for (const t of shuffled(order)) assert.equal(all(t), first.get(t), `${name}: out of order at ${t}`);
  }
});

test('The jet follows the cut without a jump, in order: holes, windows, then the outline', () => {
  for (const [name, cut] of Object.entries(CUTS)) {
    const last = cut.loops.at(-1);
    assert.equal(last.kind, 'outline'); assert.deepEqual(cut.loops.filter((loop) => loop.kind === 'outline').map((loop) => loop.piece), cut.pieces.map((unused, k) => k));
    if (name === 'plate') assert.deepEqual(cut.loops.map((loop) => loop.kind), [...Array(13).fill('hole'), ...Array(6).fill('window'), 'outline']);
    const fast = Math.max(...cut.stages.map((stage) => stage.speed || 0)) * 3.2 * 2;
    let was = cut.at(cut.opens - 0.1);
    for (let t = cut.opens - 0.1; t <= cut.closes + 0.2; t += 0.001) {
      const now = cut.at(t);
      assert.ok(now.distance >= was.distance - 1e-9, `${name}: the kerf closes at ${t}`);
      if (!now.together && !was.together) assert.ok(Math.hypot(now.nozzle[0] - was.nozzle[0], now.nozzle[1] - was.nozzle[1]) <= fast * 0.001 + 1e-6, `${name}: the head jumps at ${t.toFixed(3)}`);
      if (now.hop) assert.equal(now.jet, 0, `${name}: the jet runs between two cuts`);
      if (now.loop && !now.together) { // (the jet is where the kerf ends: open behind it, metal in front)
        const at = now.loop.from + Math.max(0, now.distance - now.loop.from), p = cut.along(now.loop, (at - now.loop.from) / now.loop.scale);
        assert.ok(Math.hypot(p[0] - now.nozzle[0], p[1] - now.nozzle[1]) < 1e-6, `${name}: the kerf is not at the jet at ${t.toFixed(3)}`);
      }
      was = now;
    }
    assert.equal(cut.at(cut.closes).distance, cut.total); assert.equal(cut.at(cut.closes + 1).jet, 0); assert.equal(cut.at(cut.opens - 1).distance, cut.already);
  }
});

test('Nothing is loose before it is cut: a slug falls after its loop closes, the piece rises straight until it is clear', () => {
  for (const [name, cut] of Object.entries(CUTS)) {
    for (const t of times(cut, 600)) {
      for (const loop of cut.loops) { const { fall, tilt } = cut.slugAt(loop, t); if (t <= loop.closes) assert.ok(fall === 0 && tilt === 0, `${name}: a slug moves at ${t}`); else assert.ok(cut.at(t).distance >= loop.to - 1e-6, `${name}: loop ${loop.index} closed too early`); }
      cut.pieces.forEach(({ middle, outline }, k) => {
        const { middle: at, turn } = cut.pieceAt(t, k);
        if (t <= outline.closes) assert.deepEqual(at, middle, `${name}: piece ${k} moves before its outline is cut`);
        const clear = at[2] - middle[2] > cut.thickness * 1.02, moved = Math.hypot(at[0] - middle[0], at[1] - middle[1]) > 1e-9 || turn[3] < 1 - 1e-12;
        if (moved) assert.ok(clear, `${name}: piece ${k} turns inside the sheet at ${t.toFixed(3)}`);
      });
    }
  }
  assert.throws(() => plate({ lift: { from: 5 } }), /before its outline is cut/);
  assert.throws(() => plate({ sheet: { x: [-100, 100], y: [-100, 100] } }), /smaller than the piece/);
  assert.throws(() => createSheetCut({ outline: L, openings: [circleRing([100, 60], 5)] }), /not inside the outline/);
  assert.throws(() => createSheetCut({ pieces: [{ outline: L }, { outline: L.map(([x, y]) => [122 - x, 121.5 - y]) }] }), /pieces 0 and 1 are too close/);
  assert.throws(() => plate({ stages: [{ loops: 'windows', from: 0, to: 1 }, { loops: 'outline', from: 1, to: 2 }] }), /every loop once/);
});

test('The drops leave from the jet while it cuts, a small number of small ones, and none fall through the sheet', () => {
  const cut = CUTS.plate, matrices = new Float32Array(16 * 40);
  let most = 0;
  for (const t of times(cut, 900)) {
    const n = dropsAt(cut, t, matrices); most = Math.max(most, n);
    if (t < cut.opens || t > cut.closes + 0.3) assert.equal(n, 0);
    for (let i = 0; i < n; i++) assert.ok(matrices[16 * i + 14] > 0 && matrices[16 * i + 14] < 40 && matrices[16 * i] < 1.5);
  }
  assert.ok(most > 8 && most <= 40);
});

test('With no machine: the sheet, the piece, what falls and a bright line; no water, jet or spray', () => {
  const bare = createCutParts(CUTS.plate, { machine: false, name: 'cloth' }), whole = createCutParts(CUTS.plate, {});
  assert.deepEqual(bare.parts.map((part) => part.name), ['cloth-sheet', 'cloth-piece', 'cloth-slugs', 'cloth-line']);
  assert.deepEqual(whole.parts.map((part) => part.name), ['cut-sheet', 'cut-piece', 'cut-slugs', 'cut-film', 'cut-water', 'cut-jet', 'cut-under', 'cut-spray']);
  assert.deepEqual(createCutParts(STEEL, { name: 'steel', water: false }).parts.map((part) => part.name), ['steel-sheet', 'steel-piece-1', 'steel-piece-2', 'steel-piece-3', 'steel-film', 'steel-jet', 'steel-under', 'steel-spray']);
  assert.equal(bare.place('cut-sheet', 1), null); assert.equal(whole.has('cut-machine-tank'), false);
  for (const part of [...bare.parts, ...whole.parts]) { const mesh = part.build(); assert.ok(mesh.position.length && mesh.index.length, part.name); }
  assert.notEqual(SHEETS.aluminium.color, SHEETS.steel.color);
});

test('The head stands over its cut, comes down before the first pierce, and is out of the way of the piece that is lifted', () => {
  const FRAME = { origin: [1, 2, 3], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: 0.00661 };
  const cut = plate({ done: 'holes', lift: { from: 6.12, to: 8.2, clear: 46, at: [0, 6, 96], turn: turnOf([1, 0, 0], 14) }, startAt: [70, 90] });
  const kit = createCutParts(cut, { frame: FRAME }), machine = waterjetMachine(kit, { shown: () => ({ bed: 1, bridge: 1, head: 1 }) });
  const { x, y } = cut.box, corners = [[x[0], y[0]], [x[1], y[0]], [x[0], y[1]], [x[1], y[1]]];
  for (const t of times(cut, 900)) {
    const tip = machine.tipAt(t), now = cut.at(t);
    if (now.jet > 0.05 && t < cut.closes) { assert.ok(Math.abs(tip[2] - 2.5) < 0.5, `the head cuts from ${tip[2].toFixed(2)} mm at ${t.toFixed(2)}`); assert.deepEqual(tip.slice(0, 2), now.nozzle); }
    assert.ok(tip[2] >= 2.5 - 1e-9);
    const { middle: at, turn } = cut.pieceAt(t), high = Math.max(...corners.map(([a, b]) => at[2] + turned(turn, [a - cut.middle[0], b - cut.middle[1], cut.thickness / 2])[2]));
    // (the head hangs over the piece or beside it: either way its nozzle is above the highest point of the piece)
    if (at[2] > cut.middle[2] + 1e-6) assert.ok(tip[2] > high + 4, `the piece (${high.toFixed(1)}) meets the head (${tip[2].toFixed(1)}) at ${t.toFixed(2)}`);
    // The head and the bridge stay on their rails.
    assert.ok(tip[0] - machineMiddle(cut)[0] >= WATERJET_ROOM.x[0] && tip[0] - machineMiddle(cut)[0] <= WATERJET_ROOM.x[1] && tip[1] - machineMiddle(cut)[1] >= WATERJET_ROOM.y[0] && tip[1] - machineMiddle(cut)[1] <= WATERJET_ROOM.y[1], 'the head leaves its rails');
    const pose = { channels: { cut: t } }, head = machine.place('cut-machine-head', pose), wanted = kit.point(tip);
    head.position.forEach((v, k) => assert.ok(Math.abs(v - wanted[k]) < 1e-9));
    // The covers reach from the box to the two ends, and the folds from the box to the head, whatever the head does.
    const long = (node, axis) => machine.place(`cut-machine-${node}`, pose).scale[axis], l = long('cover-l', 0), r = long('cover-r', 0);
    assert.ok(Math.abs((l + r) * 900 - 1700) < 1e-6 && l > 0.1 && r > 0.1); assert.ok(long('fold-u', 2) > 0.05 && long('fold-d', 2) > 0.05, `a fold is shut at ${t.toFixed(2)}`);
    // The folding arms stay whole: each second link starts where the first one ends, and both ends are on their joints.
    for (const [arm, first] of [['a', 930], ['b', 701]]) {
      const one = machine.place(`cut-machine-link-${arm}1`, pose), two = machine.place(`cut-machine-link-${arm}2`, pose), end = turned(one.quaternion, [first * FRAME.unit, 0, 0]);
      end.forEach((v, k) => assert.ok(Math.abs(one.position[k] + v - two.position[k]) < 1e-9, `arm ${arm} is broken at ${t.toFixed(2)}`));
    }
  }
  // What falls goes between the slats.
  for (const loop of cut.loops.filter((one) => one.kind === 'window')) for (const slat of WATERJET_ROOM.slats) {
    const [low, high] = [Math.min(...loop.far.map((p) => p[0])), Math.max(...loop.far.map((p) => p[0]))].map((v) => v - machineMiddle(cut)[0]);
    assert.ok(high < slat - 1.3 || low > slat + 1.3, 'a window falls on a slat');
  }
  assert.throws(() => waterjetMachine(createCutParts(plate({ sheet: { margin: 400 } }), {})), /larger than the basin/);
  assert.throws(() => waterjetMachine(kit, { middle: [520, 0] }), /larger than the basin|cannot reach/);
  assert.throws(() => waterjetMachine([kit, createCutParts(plate({ clock: { from: 6.1, to: 9 } }), { name: 'next' })]), /one sheet after the other/);
});

test('One head for two sheets: over each cut at its height, up between them, never through a sheet or what is lifted off it, and off the picture before the brackets come up', () => {
  const point = (at) => at.map((v, k) => (v - SHEET_FRAME.origin[k]) / SHEET_FRAME.unit), seen = (name, t) => MACHINE.place(name, { channels: { cut: t, bed: 1, bridge: 1, head: 1, near: 1 } });
  let was = null;
  for (let t = 0; t <= SHEET_LONG; t += 0.005) {
    const tip = MACHINE.tipAt(t), head = point(seen('cut-machine-head', t).position), jet = MACHINE.jetAt(t);
    head.forEach((v, k) => assert.ok(Math.abs(v - tip[k]) < 1e-6));
    assert.ok(tip[2] >= 4 - 1e-9, `the nozzle is in the sheet at ${t.toFixed(3)}`);
    for (const cut of [SHEET, STEEL]) if (cut.at(t).jet > 0.05 && t >= cut.opens && t < cut.closes) { assert.ok(tip[2] < 4.5, `it cuts from ${tip[2].toFixed(2)} mm at ${t.toFixed(3)}`); assert.deepEqual(tip.slice(0, 2), cut.at(t).nozzle); assert.deepEqual(jet.nozzle, cut.at(t).nozzle); }
    if (was) assert.ok(Math.hypot(...tip.map((v, k) => v - was[k])) < 0.005 * 3600, `the head jumps at ${t.toFixed(3)}`);
    was = tip;
    // (a lifted piece, if the nozzle is anywhere over it: under its end. The rest of the head: clearance-motion.cjs --vine)
    for (const cut of [SHEET, STEEL]) cut.pieces.forEach(({ middle, box }, k) => {
      const { middle: at, turn } = cut.pieceAt(t, k), high = Math.max(...[0, 1].flatMap((i) => [0, 1].map((j) => at[2] + turned(turn, [box.x[i] - middle[0], box.y[j] - middle[1], cut.thickness / 2])[2])));
      const over = tip[0] > at[0] + box.x[0] - middle[0] && tip[0] < at[0] + box.x[1] - middle[0] && tip[1] > at[1] + box.y[0] - middle[1] && tip[1] < at[1] + box.y[1] - middle[1];
      if (over && at[2] > middle[2] + 1e-6) assert.ok(tip[2] > high + 2, `piece ${k} meets the nozzle at ${t.toFixed(3)}`);
    });
  }
  // The brackets, hooked together, part one over the other: wherever two of them lie over each other, there is more than a sheet between.
  for (let t = STEEL.closes; t <= SHEET_LONG; t += 0.01) for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    const [a, b] = [i, j].map((k) => { const { middle: [x, y, z] } = STEEL.pieceAt(t, k), own = STEEL.pieces[k]; return { z, ring: own.outline.ring.map((p) => [p[0] + x - own.middle[0], p[1] + y - own.middle[1]]) }; });
    if (Math.abs(a.z - b.z) < STEEL.thickness + 1) assert.ok(!a.ring.some((p) => insideRing(b.ring, p)) && !b.ring.some((p) => insideRing(a.ring, p)), `brackets ${i} and ${j} meet at ${t.toFixed(2)}`);
  }
  // Its caption leaves while the picture still moves; the clock runs with the beat.
  assert.equal(SHEET_BEAT.duration, SHEET_LONG); assert.deepEqual(SHEET_BEAT.channels.cut, [[0, 0], [SHEET_LONG, SHEET_LONG, 'steady']]);
  // The windows' slugs fall between two slats, with the machine where this scene has it.
  for (const loop of SHEET.loops.filter((one) => one.kind === 'window')) for (const slat of WATERJET_ROOM.slats) assert.ok(Math.max(...loop.far.map((p) => p[0])) < slat + MACHINE.middle[0] - 1.3 || Math.min(...loop.far.map((p) => p[0])) > slat + MACHINE.middle[0] + 1.3);
  const { basin, tone } = basinAt(MACHINE.middle); assert.equal(tone, '#3a3d3e', 'the tank holds the same dark grey water for every tour'); assert.ok(basin.x[0] < STEEL.sheet.x[0] && basin.x[1] > STEEL.sheet.x[1] && basin.y[0] < STEEL.sheet.y[0] && basin.y[1] > SHEET.sheet.y[1]);
});

// How far out the head reaches from the jet's line, by the height over the nozzle's end (the generator's own numbers, rounded up): its dark
// plate, 139 mm up, is over every clamp while it cuts.
const headOut = (h) => (h < 0 ? 0 : h < 30 ? 4.6 : h < 60 ? 10.5 : h < 92 ? 18 : h < 118 ? 19 : 140);
// The nearest a clamp's boxes come to the head at a time, less what the head takes there: below 0 they meet.
const clampRoom = (cut, clamps, tip) => Math.min(...clamps.flatMap((clamp) => clampSolids(cut, clamp).map(({ side, half, place }) => {
  const corners = [Math.min(...side.map((p) => p[0])), Math.max(...side.map((p) => p[0]))].flatMap((o) => [-half, half].map((s) => place([o, 0], s))), high = Math.max(...side.map((p) => p[1])), h = high - tip[2];
  if (h < 0) return Infinity;
  const gap = [0, 1].map((k) => { const all = corners.map((p) => p[k]); return Math.max(Math.min(...all) - tip[k], 0, tip[k] - Math.max(...all)); });
  return Math.hypot(...gap) - headOut(h);
})));

test('Both sheets are held before the jet touches them: clamps on two opposite sides, each on the sheet\'s own margin and on a slat, and the head never meets one', () => {
  for (const [name, cut, clamps, kit] of [['cut', SHEET, CLAMPS, KIT], ['steel', STEEL, STEEL_CLAMPS, STEEL_KIT]]) {
    assert.equal(clamps.length, 4); for (const [k, side] of [0, 1].flatMap((axis) => [-1, 1].map((sign) => [axis, sign]))) assert.ok([0, 2].includes(clamps.filter(({ out }) => Math.sign(out[k]) === side).length), `${name}: two on each of two opposite sides`);
    for (const clamp of clamps) {
      const [pad, , bar, foot] = clampSolids(cut, clamp), print = ({ side, half, place }, grow = 0) => [[Math.min(...side.map((p) => p[0])) - grow, -half - grow], [Math.max(...side.map((p) => p[0])) + grow, -half - grow], [Math.max(...side.map((p) => p[0])) + grow, half + grow], [Math.min(...side.map((p) => p[0])) - grow, half + grow]].map(([o, s]) => place([o, 0], s).slice(0, 2));
      for (const [x, y] of print(pad)) assert.ok(x >= cut.sheet.x[0] - 1e-6 && x <= cut.sheet.x[1] + 1e-6 && y >= cut.sheet.y[0] - 1e-6 && y <= cut.sheet.y[1] + 1e-6, `${name}: a pad hangs over the edge`);
      assert.equal(Math.min(...pad.side.map((p) => p[1])), 0, 'the pad lies on the sheet');
      for (const { outline } of cut.pieces) { const near = print(pad, 3); assert.ok(!near.some((p) => insideRing(outline.far, p)) && !outline.far.some((p) => insideRing(near, p)), `${name}: a pad is on a piece or on the cut round it`); }
      // (the bar goes down past the edge, off the sheet, and the foot is over a slat of the tank)
      for (const [x, y] of print(bar)) assert.ok(x < cut.sheet.x[0] || x > cut.sheet.x[1] || y < cut.sheet.y[0] || y > cut.sheet.y[1], `${name}: a bar goes through the sheet`);
      const xs = print(foot).map((p) => p[0] - MACHINE.middle[0]), middle = (Math.min(...xs) + Math.max(...xs)) / 2;
      assert.ok(WATERJET_ROOM.slats.some((slat) => Math.abs(slat - middle) < 4), `${name}: a foot at ${middle.toFixed(1)} stands on nothing`);
    }
    // They are there whole, and still, from the scene's first moment (the steel's from when it is back in view) to the end of its cut.
    const seen = (t) => placeSheetPart(`${name}-clamps`, { channels: Object.fromEntries(Object.entries(SHEET_BEAT.channels).map(([key, keys]) => { let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++; const [a, v] = keys[i], [b, w] = keys[i + 1] || [a + 1, v]; return [key, v + (w - v) * Math.min(1, (t - a) / (b - a))]; })) });
    const at = seen(cut.opens - 0.04).position;
    for (let t = cut.opens - 0.04; t < cut.closes + 0.05; t += 0.02) { const now = seen(t); assert.ok(now.visible && (now.opacity ?? 1) > 0.99, `${name}: the clamps are not there at ${t.toFixed(2)}`); assert.deepEqual(now.position, at); }
    assert.ok(kit.parts.some((part) => part.name === `${name}-clamps`));
  }
  let least = Infinity;
  for (let t = 0; t <= SHEET_LONG; t += 0.001) for (const [cut, clamps] of [[SHEET, CLAMPS], [STEEL, STEEL_CLAMPS]]) least = Math.min(least, clampRoom(cut, clamps, MACHINE.tipAt(t)));
  assert.ok(least > 2, `the head comes within ${least.toFixed(1)} mm of a clamp`);
  // (the measure does find a clamp that is in the way: one moved in on to the plate's own edge, and one the head would cross low)
  const [x, y] = SHEET.at((SHEET.opens + SHEET.closes) / 2).nozzle; assert.ok(clampRoom(SHEET, [{ at: [x, y], out: [0, -1] }], [x, y, 4]) < 0);
  assert.throws(() => clampSolids(SHEET, { at: [0, SHEET.sheet.y[1] - CLAMP.pad + 1], out: [0, 1] }), /whole pad on the sheet/);
});

test('The three brackets are cut round in the picture, one after another, from a sheet with only their holes in it', () => {
  const rings = STEEL.loops.filter((loop) => loop.kind === 'outline'); assert.equal(rings.length, 3);
  let was = STEEL.opens - 1e-9; for (const loop of rings) { assert.ok(loop.closes > was + 0.8, `a bracket is cut in ${(loop.closes - was).toFixed(2)} s`); was = loop.closes; }
  assert.ok(STEEL.loops.filter((loop) => loop.kind !== 'outline').every((loop) => loop.closes === -Infinity)); assert.ok(SHEET_BEAT.channels.steel.some(([t, v]) => v === 1 && t > 1 && t <= STEEL.opens));
});
const machineMiddle = (cut) => [(cut.sheet.x[0] + cut.sheet.x[1]) / 2, (cut.sheet.y[0] + cut.sheet.y[1]) / 2];

test('With the machine\'s file late or lost, nothing is left that only it could make: no water, no jet, the cut alone', () => {
  const kit = createCutParts(CUTS.plate, {}), machine = waterjetMachine(kit), middle = CUTS.plate.moves.find((move) => move.cut), t = (middle.from + middle.to) / 2;
  assert.equal(machine.live({ assets: new Set() }), false); assert.equal(machine.live({ assets: new Set(['waterjet']) }), true);
  const seen = (shown) => kit.parts.filter((part) => kit.place(part.name, t, shown).visible).map((part) => part.name);
  assert.deepEqual(seen({ machine: false }), ['cut-sheet', 'cut-piece', 'cut-slugs']);
  assert.deepEqual(seen({}), kit.parts.map((part) => part.name));
});

test('The machine: its nodes are in the file, plain, of several materials, and carry no name or picture', async () => {
  const kit = createCutParts(CUTS.plate, {}), machine = waterjetMachine(kit), file = gunzipSync(await readFile(new URL('assets/model-tour/waterjet-20261223/waterjet.glb.gz', root)));
  assert.equal(file.toString('latin1', 0, 4), 'glTF');
  const model = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))), names = model.nodes.map((node) => node.name);
  for (const part of machine.parts) { assert.ok(names.includes(part.node), part.node); assert.ok(machine.has(part.name) && !kit.has(part.name)); assert.ok(part.place({}, { channels: { cut: 1 } }).visible); }
  // (its finishes are in its points: a colour each, and with it how rough and how much a metal)
  const finishes = new Set(), bin = 28 + file.readUInt32LE(12);
  for (const { primitives } of model.meshes) for (const { attributes } of primitives) if (attributes.COLOR_0 !== undefined) {
    const { bufferView, byteOffset = 0, count, componentType } = model.accessors[attributes.COLOR_0], view = model.bufferViews[bufferView], bytes = componentType === 5121 ? 1 : 2, from = bin + (view.byteOffset || 0) + byteOffset;
    for (let i = 0; i < count; i++) { const at = from + i * (view.byteStride || 4 * bytes); finishes.add([0, 1, 2].map((c) => (bytes === 1 ? file[at + c] : file.readUInt16LE(at + 2 * c) >> 8)).join()); }
  }
  assert.ok(finishes.size >= 10, `the machine is of ${finishes.size} finishes`);
  assert.ok((model.images || []).length <= 1, 'a picture other than the occlusion map');
  assert.ok((await readFile(new URL('assets/model-tour/waterjet-20261223/waterjet.glb.gz', root))).length < 260e3, 'the machine is too heavy for a phone');
  assert.equal(machine.assets.files.waterjet.scale, kit.frame.unit);
});

test('The plate that is cut is the model\'s own part, in its own place', async () => {
  const folder = new URL('assets/studio-motion/vineRobot/', root), manifest = JSON.parse(await readFile(new URL('manifest.b9a288a0d3a38c69.json', folder), 'utf8'));
  const zipped = gunzipSync(await readFile(new URL(manifest.buffers.geometry.url, folder))), buffer = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength);
  const points = readBufferView(buffer, manifest.nodes.find((node) => node.name === PLATE_IN_MODEL.part).geometry.position), { origin, unit, x, y, z } = PLATE_IN_MODEL;
  const rings = [PLATE_OUTLINE, ...PLATE_WINDOWS, ...PLATE_HOLES], used = new Set();
  const off = (ring, [a, b]) => Math.min(...ring.map((p, i) => { const q = ring[(i + 1) % ring.length], d = [q[0] - p[0], q[1] - p[1]], u = Math.max(0, Math.min(1, ((a - p[0]) * d[0] + (b - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(a - p[0] - u * d[0], b - p[1] - u * d[1]); }));
  let high = -Infinity, low = Infinity, on = 0;
  for (let i = 0; i < points.length; i += 3) {
    const d = [0, 1, 2].map((k) => (points[i + k] - origin[k]) / unit), at = [x, y, z].map((axis) => axis.reduce((sum, v, k) => sum + v * d[k], 0));
    high = Math.max(high, at[2]); low = Math.min(low, at[2]);
    const near = rings.map((ring) => off(ring, at)), least = Math.min(...near);
    assert.ok(insideRing(offsetRing(PLATE_OUTLINE, 0.1), at), `a point of the part lies ${near[0].toFixed(2)} mm outside the plate`);
    if (least < 0.1) { on++; used.add(near.indexOf(least)); }
  }
  assert.ok(Math.abs(high) < 0.05 && Math.abs(low + PLATE_THICKNESS) < 0.05, `its faces are at ${high.toFixed(3)} and ${low.toFixed(3)}`);
  assert.equal(used.size, rings.length, 'an opening is not where the part has one'); assert.ok(on > 0.5 * points.length / 3);
});

test('The three brackets that are cut are the model\'s own parts: their outlines, their nine holes and their heights', async () => {
  const folder = new URL('assets/studio-motion/vineRobot/', root), manifest = JSON.parse(await readFile(new URL('manifest.b9a288a0d3a38c69.json', folder), 'utf8'));
  const zipped = gunzipSync(await readFile(new URL(manifest.buffers.geometry.url, folder))), buffer = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength);
  const off = (ring, [a, b]) => Math.min(...ring.map((p, i) => { const q = ring[(i + 1) % ring.length], d = [q[0] - p[0], q[1] - p[1]], u = Math.max(0, Math.min(1, ((a - p[0]) * d[0] + (b - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(a - p[0] - u * d[0], b - p[1] - u * d[1]); }));
  assert.deepEqual(BRACKETS.map(({ part }) => part), ['mat_printed_part_18', 'mat_printed_part_19', 'mat_printed_part_20']);
  for (const { part, top, outline, holes } of BRACKETS) {
    const points = readBufferView(buffer, manifest.nodes.find((node) => node.name === part).geometry.position), rings = [outline, ...holes], used = new Set();
    let high = -Infinity, low = Infinity, on = 0;
    for (let i = 0; i < points.length; i += 3) {
      const at = [0, 1, 2].map((k) => points[i + k] / BRACKET_UNIT); high = Math.max(high, at[2]); low = Math.min(low, at[2]);
      const near = rings.map((ring) => off(ring, at)), least = Math.min(...near); used.add(near.indexOf(least));
      if (least < 0.1) on += 1; else assert.ok(insideRing(outline, at) && !holes.some((ring) => insideRing(ring, at)) && [top, top - BRACKET_THICKNESS].some((z) => Math.abs(at[2] - z) < 0.05), `${part}: a point of it lies ${least.toFixed(2)} mm from every edge`);
    }
    // (flat, with straight walls: its points are on its outline or on the edge of a hole, but for a few that divide its two faces)
    assert.ok(on > 0.95 * points.length / 3, part); assert.equal(used.size, 10, part); assert.equal(holes.length, 9);
    assert.ok(Math.abs(high - top) < 0.05 && Math.abs(high - low - BRACKET_THICKNESS) < 0.05, `${part}: ${low.toFixed(2)} to ${high.toFixed(2)}`);
  }
});

test('The kit is its own: no three.js, no clock, no chance but its own, and the sample is not part of the site', async () => {
  for (const file of ['project-model-tour-waterjet-20261223.js', 'project-model-tour-waterjet-machine-20261223.js', 'project-model-tour-vine-plate-20261223.js', 'project-model-tour-vine-brackets-20261223.js', 'project-model-tour-vine-sheets-20261223.js']) {
    const source = await text(file);
    assert.doesNotMatch(source, /Math\.random|Date\.now|performance\.now|from 'three'/, file);
    assert.doesNotMatch(source, /[\u2197\u4e00-\u9fff]/, file);
    assert.doesNotMatch(source, /[^\S\r\n]+\r?$/m, file);
  }
  for (const page of ['case-study.html', 'project-3d.html', 'index.html']) assert.doesNotMatch(await text(page), /sample-tour|waterjet-20261223/);
  assert.equal(PLATE_IN_MODEL.part, 'mat_aero_part_6');
});
