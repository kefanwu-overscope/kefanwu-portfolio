// The sheet-cutting kit (project-model-tour-waterjet-20261223.js) and its machine: any outline, exact and reversible in time, nothing
// loose before it is cut, nothing in the head's way. The real outlines are the AURA module's three plates (their scene, its clamps and the
// head over it: model-tour-aura.test.mjs). tools/model-tour/README.md, "The sheet-cutting kit".
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { createSheetCut, createCutParts, circleRing, roundedRect, ringArea, ringLength, insideRing, cleanRing, triangulate, sheetGeometry, pieceGeometry, slugGeometry, ribbonGeometry,
  chance, turnOf, turned, dropsAt, SHEETS, FACE, BRIDGE, WALL, UNDER } from '../../project-model-tour-waterjet-20261223.js';
import { waterjetMachine, WATERJET_ROOM } from '../../project-model-tour-waterjet-machine-20261223.js';
import { HOUSING_PLATES, PLATE_THICKNESS } from '../../project-model-tour-aura-plates-20261223.js';
import { CUT as THREE_PLATES } from '../../project-model-tour-aura-sheet-20261223.js';

// The plate with the most in it: the housing's motor side, one window, the bearing's large hole and six small ones.
const [{ outline: PLATE_OUTLINE, openings: [WINDOW, ...PLATE_HOLES] }] = HOUSING_PLATES, PLATE_WINDOWS = [WINDOW];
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
  // (several pieces in one sheet: two notches hooked into each other, all of it cut here; and the tour's three plates, their holes cut already)
  'two nested': createSheetCut({ pieces: [{ outline: L, openings: [circleRing([20, 70], 3), roundedRect(10, 8, 30, 22, 3)] }, { outline: L.map(([x, y]) => [180 - x, 135 - y]), openings: [circleRing([160, 65], 3)], lift: { clear: 60 } }] }),
  'three plates': THREE_PLATES,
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
  assert.ok([x, y].every((side, k) => Math.abs(side[1] - side[0] - (Math.max(...PLATE_OUTLINE.map((p) => p[k])) - Math.min(...PLATE_OUTLINE.map((p) => p[k])))) < 0.05));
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
    if (name === 'plate') assert.deepEqual(cut.loops.map((loop) => loop.kind), [...Array(6).fill('hole'), 'window', 'window', 'outline'], 'the two that leave a piece to fall come after the small ones');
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
  assert.deepEqual(createCutParts(THREE_PLATES, { name: 'steel', water: false }).parts.map((part) => part.name), ['steel-sheet', 'steel-piece-1', 'steel-piece-2', 'steel-piece-3', 'steel-film', 'steel-jet', 'steel-under', 'steel-spray']);
  assert.equal(bare.place('cut-sheet', 1), null); assert.equal(whole.has('cut-machine-tank'), false);
  for (const part of [...bare.parts, ...whole.parts]) { const mesh = part.build(); assert.ok(mesh.position.length && mesh.index.length, part.name); }
  assert.notEqual(SHEETS.aluminium.color, SHEETS.steel.color);
});

test('The head stands over its cut, comes down before the first pierce, and is out of the way of the piece that is lifted', () => {
  const FRAME = { origin: [1, 2, 3], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: 0.00661 };
  const cut = plate({ done: 'holes', lift: { from: 6.12, to: 8.2, clear: 46, at: [0, 6, 96], turn: turnOf([1, 0, 0], 14) }, startAt: [70, 90], sheet: { x: [-122, 126], y: [-8, 246] } }); // (laid so that its window is over the gap between two slats)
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

test('The kit is its own: no three.js, no clock, no chance but its own', async () => {
  for (const file of ['project-model-tour-waterjet-20261223.js', 'project-model-tour-waterjet-machine-20261223.js', 'project-model-tour-aura-plates-20261223.js', 'project-model-tour-aura-sheet-20261223.js']) {
    const source = await text(file);
    assert.doesNotMatch(source, /Math\.random|Date\.now|performance\.now|from 'three'/, file);
    assert.doesNotMatch(source, /[\u2197\u4e00-\u9fff]/, file);
    assert.doesNotMatch(source, /[^\S\r\n]+\r?$/m, file);
  }
  for (const page of ['case-study.html', 'project-3d.html', 'index.html']) assert.doesNotMatch(await text(page), /waterjet-20261223/);
});
