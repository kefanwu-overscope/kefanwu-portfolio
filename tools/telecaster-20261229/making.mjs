// What the tour alone shows of the making: the seventeen strips with their layout, glue, clamps, the router and what it leaves, the template and
// its laser, hand tools, masks, the spray can. The tools are plain shapes after the photographs' tools, with no maker's name; README.md says what is schematic.
import * as F from '../../telecaster-frame-20261229.js';
import { asPublished, area, block, circle, cylinder, extrude, join, lathe, map, move, panScrew, place, ring, triangulate, tube } from '../scanner-20261223/mesh.mjs';
import { Skin, meets } from './body.mjs';
const { TOP, BACK } = F, ALONG_Y = [[1, 0, 0], [0, 0, -1], [0, 1, 0]];
const meshOf = (skin) => ({ position: skin.position, normal: skin.normal, uv: skin.uv, index: skin.index }), bare = ({ position, normal, index }) => ({ position, normal, index });
const wound = (loop, sense) => (Math.sign(area(loop)) === sense ? loop : loop.slice().reverse());
const two = (n) => String(n).padStart(2, '0');

export function making(put) {
  // A strip with the wires' ways through it: a closed skin, each way's mouth an ellipse in both faces. On every mouth lies a cap, the wood that is still
  // there before the drill comes (a part of its own, one for each way and strip).
  const boredStrip = (n, lo, hi) => {
    const skin = new Skin(), caps = [], [x0, x1] = F.BLANK, own = F.PREDRILLED.filter(([, strips]) => strips.includes(n)).map(([key]) => {
      const bore = F.BORES[key], l = Math.hypot(bore.to[0] - bore.from[0], bore.to[1] - bore.from[1]), u = [(bore.to[0] - bore.from[0]) / l, (bore.to[1] - bore.from[1]) / l], back = { ...bore, from: [bore.from[0] - 200 * u[0], bore.from[1] - 200 * u[1]] };
      return { key, ends: [lo, hi].map((y) => meets([[x0, y], [x1, y]], back, false)) };
    });
    for (const [k, y, N] of [[0, lo, [0, -1, 0]], [1, hi, [0, 1, 0]]]) { const { points, triangles } = triangulate([[x0, BACK], [x1, BACK], [x1, TOP], [x0, TOP]], own.map(({ ends }) => ends[k].points.map(([x, , z]) => [x, z]))), base = points.map(([x, z]) => skin.point([x, y, z], N, 0)); for (let i = 0; i < triangles.length; i += 3) skin.face(triangles.slice(i, i + 3).map((v) => base[v])); }
    for (const [z, up] of [[TOP, 1], [BACK, -1]]) skin.flat([[x0, lo], [x1, lo], [x1, hi], [x0, hi]], [], z, up);
    for (const [x, s] of [[x0, -1], [x1, 1]]) { const id = [[lo, BACK], [hi, BACK], [hi, TOP], [lo, TOP]].map(([y, z]) => skin.point([x, y, z], [s, 0, 0], 0)); skin.face([id[0], id[1], id[2]]); skin.face([id[0], id[2], id[3]]); }
    for (const { key, ends } of own) {
      skin.grid(ends.map((end) => [...end.points.map((p, i) => [p, end.inward[i], 0]), [end.points[0], end.inward[0], 0]]));
      const cap = new Skin(); ends.forEach((end, k) => { const s = k ? 1 : -1, id = end.points.map(([x, y, z]) => cap.point([x, y + 0.04 * s, z], [0, s, 0], 0)), c = end.points.reduce((t, p) => t.map((v, i) => v + p[i] / end.points.length), [0, 0, 0]), mid = cap.point([c[0], c[1] + 0.04 * s, c[2]], [0, s, 0], 0); id.forEach((a, i) => cap.face([mid, a, id[(i + 1) % id.length]])); }); caps.push([key, cap]);
    }
    return { skin, caps };
  };
  // the strips, each in its own place in the board, and on each its share of the marker's layout (the outline, the pockets, the middle)
  const lines = [[...F.ABOUT, F.ABOUT[0]], ...Object.values(F.POCKETS).map((p) => [...p.loop, p.loop[0]]), [[F.POCKET_END, 28], [F.POCKET_END, -28]], [[F.BLANK[0] + 6, 0], [F.BLANK[1] - 6, 0]]];
  for (let n = 0; n < F.STRIPS; n++) {
    const hi = F.STRIP_FROM - F.STRIP * n, lo = hi - F.STRIP, skin = new Skin(), w = 0.75;
    if (F.PREDRILLED.some(([, strips]) => strips.includes(n + 1))) { const { skin: own, caps } = boredStrip(n + 1, lo, hi); put(`strip_${two(n + 1)}`, `strip_${n + 1}`, 'walnut', bare(own), { done: true }); for (const [key, cap] of caps) put(`whole_${key}_${n + 1}`, `strip_${n + 1}`, 'walnut', bare(cap), { done: true }); }
    else put(`strip_${two(n + 1)}`, `strip_${n + 1}`, 'walnut', block([F.BLANK[0], lo, BACK], [F.BLANK[1], hi, TOP]));
    for (const line of lines) for (let i = 1; i < line.length; i++) {
      let [a, b] = [line[i - 1], line[i]]; if ((a[1] <= lo && b[1] <= lo) || (a[1] >= hi && b[1] >= hi)) { if (!(a[1] === b[1] && a[1] > lo && a[1] < hi)) continue; }
      const cut = (p, q) => { if (p[1] >= lo && p[1] <= hi) return p; const y = p[1] < lo ? lo : hi, t = (y - p[1]) / (q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t, y]; }; [a, b] = [cut(a, b), cut(b, a)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 0.02) continue; const nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w, clampY = (y) => Math.min(hi, Math.max(lo, y)), id = [[a, 1], [a, -1], [b, 1], [b, -1]].map(([p, s]) => skin.point([p[0] + nx * s, clampY(p[1] + ny * s), TOP + 0.09], [0, 0, 1], 0)); skin.face([id[0], id[1], id[2]]); skin.face([id[2], id[1], id[3]]);
    }
    if (skin.index.length) put(`layout_${two(n + 1)}`, `strip_${n + 1}`, 'marker', bare(skin), { done: true });
  }
  // glue: a bead on each strip's face (its points are laid by the tour), and the thin line that comes out of each joint
  const bead = (x0, x1, y, z, r) => tube(Array.from({ length: F.GLUE_RINGS }, (unused, i) => [x0 + (x1 - x0) * i / (F.GLUE_RINGS - 1), y, z]), r, F.GLUE_SIDES, { caps: false });
  put('glue_beads', 'glue', 'glue', join(F.SEAMS.map((y) => bead(F.BLANK[0] + 8, F.BLANK[1] - 8, y, 6, 2.1))), { angle: 80, raw: true });
  put('glue_seams', 'glue', 'glue', join(F.SEAMS.map((y) => bead(F.BLANK[0] + 2, F.BLANK[1] - 2, y, TOP, 1.5))), { angle: 80, raw: true });
  // four pipe clamps, two under and two over: the fixed head with its screw at the low string's side, the jaw that slides at the other
  F.CLAMPS.forEach(([x, side], k) => {
    const z = side * (TOP + F.PIPE), [lo, hi] = F.BLANK_Y, cast = k % 2 ? 'orange' : 'redCast', tall = side > 0 ? [-TOP - 2, z + 16] : [z - 16, TOP + 2];
    put(`clamp_pipe_${k + 1}`, `clamp_${k + 1}`, 'pipe', place(cylinder(10.7, lo - 120, hi + 95, 22, 1), [x, 0, z], ALONG_Y));
    put(`clamp_head_${k + 1}`, `clamp_${k + 1}`, cast, join(block([x - 15, hi + 26, tall[0] + 6], [x + 15, hi + 44, tall[1]], 3, 2), block([x - 17, hi + 26, z - 16], [x + 17, hi + 70, z + 16], 4, 2)));
    put(`clamp_screw_${k + 1}`, `clamp_${k + 1}`, 'steel', join(place(cylinder(6, hi + 5, hi + 92, 16), [x, 0, 0], ALONG_Y), place(cylinder(3.2, -42, 42, 12, 1), [x, hi + 88, 0]), place(cylinder(17, hi, hi + 6, 26, 1), [x, 0, 0], ALONG_Y)));
    put(`clamp_jaw_${k + 1}`, `jaw_${k + 1}`, cast, join(block([x - 15, lo - 12, tall[0]], [x + 15, lo, tall[1]], 3, 2), block([x - 17, lo - 46, z - 17], [x + 17, lo, z + 17], 4, 2)));
  });
  put('scraper_blade', 'scraper', 'steel', block([-28, -0.7, 0], [28, 0.7, 62]));
  put('scraper_handle', 'scraper', 'orange', join(block([-24, -5, 58], [24, 5, 76], 3, 2), move(cylinder(11, 72, 160, 24, 5), [0, 0, 0])));

  // ---- the router: its table, a yellow beam, the spindle with its round brush, the cutter ----
  put('bed', 'bed', 'spoil', block([-200, -194, BACK - 19], [296, 194, BACK - 0.05], 0, 0.6));
  put('hold_screws', 'hold', 'steel', join(F.HOLD_SCREWS.map(([x, y]) => move(panScrew({ head: 9, high: 3, shank: 4.6, long: 46, segments: 18 }), [x, y, TOP]))));
  put('gantry', 'gantry', 'yellow', place(cylinder(34, -330, 330, 40, 3), [76, 0, 178], ALONG_Y));
  put('gantry_rail', 'gantry', 'alloy', join(block([40, -330, 196], [50, 330, 206]), block([40, -330, 150], [50, 330, 160])));
  put('carriage', 'router', 'alloy', block([28, -48, 104], [44, 48, 236], 3, 1.5));
  put('spindle', 'router', 'drillGrey', cylinder(36, 92, 248, 40, 4));
  put('collet', 'router', 'steel', join(cylinder(16, 74, 93, 6), cylinder(10, 62, 75, 24, 1)));
  const flutes = (r, long, straight, turn, n, steps, taper = 0) => { const out = []; for (let s = 0; s <= steps; s++) { const z = long * s / steps, a = z / turn * Math.PI * 2, k = taper ? Math.min(1, 0.02 + z / taper) : 1; out.push(Array.from({ length: n }, (unused, i) => { const t = 2 * Math.PI * i / n, lobe = z > straight ? 1 : 0.64 + 0.36 * Math.abs(Math.cos(t)) ** 0.7; return [r * k * lobe * Math.cos(t + a), r * k * lobe * Math.sin(t + a), z]; })); }
    const mesh = { position: out.flat(2), index: [] }; for (let s = 0; s < steps; s++) for (let i = 0; i < n; i++) { const a = s * n + i, b = s * n + (i + 1) % n; mesh.index.push(a, b, b + n, a, b + n, a + n); } for (let i = 1; i < n - 1; i++) mesh.index.push(0, i + 1, i); return mesh; };
  put('cutter', 'router', 'carbide', join(flutes(F.CUTTER, 58, 52, 400, 24, 24), cylinder(F.CUTTER, 58, 66, 24)), { angle: 40 });
  put('brush', 'brush', 'bristle', ring(43, 47, 0, 34, 48));
  put('brush_ring', 'brush', 'alloy', ring(39, 50, 34, 40, 48, 1));
  // what the pockets and the way round still hold: skins whose points the tour moves with the cutter (rig: uncut)
  const strip = (n) => { const index = []; for (let i = 0; i + 1 < n; i++) index.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2); return index; };
  const flat = (lists) => { const position = [], normal = [], index = []; let base = 0; for (const n of lists) { for (let i = 0; i < 2 * n; i++) { position.push(i & 1, i / 2, TOP); normal.push(0, 0, 1); } index.push(...strip(n).map((v) => v + base)); base += 2 * n; } return { position, normal, index }; };
  for (const name of ['neck', ...Object.keys(F.POCKETS)]) put(`uncut_${name}`, 'uncut', 'uncut', flat(F.UNCUT.pocket), { done: true });
  put('uncut_way', 'uncut', 'uncut', flat(F.UNCUT.way), { done: true });
  // the offcuts: the board less the body and the cutter's way (it runs off the board at both sides, so there are two)
  { const [lo, hi] = F.BLANK_Y, loop = F.outside(2 * F.CUTTER), n = loop.length, at = (i) => loop[(i + n) % n], inside = (i) => at(i)[1] > lo && at(i)[1] < hi, cross = (p, q) => { const y = q[1] >= hi ? hi : lo, t = (y - p[1]) / (q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t, y]; };
    for (let s = 0; s < n; s++) {
      if (!inside(s) || inside(s - 1)) continue;
      const run = []; for (let i = s; inside(i); i++) run.push(at(i));
      const from = cross(run[0], at(s - 1)), to = cross(run.at(-1), at(s + run.length)), x = run.reduce((t, p) => t + p[0], 0) / run.length > 0 ? F.BLANK[1] : F.BLANK[0], name = x > 0 ? 'head' : 'tail', outline = wound([from, ...run, to, [x, to[1]], [x, from[1]]], 1), holes = F.HOLD_SCREWS.filter((p) => (p[0] > 0) === (x > 0)).map(([a, b]) => circle(a, b, 2.4, 16)), skin = new Skin();
      // (in the corner beside the neck's low side the cutter's way folds over itself, four points long, and the faces close over it: 104 mm2 too much. Left as published: without them light shows through the pocket's corner)
      asPublished('fold beside the neck', () => { skin.flat(outline, holes, TOP, 1); skin.flat(outline, holes, BACK, -1); });
      outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > 1e-6) { const N = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d, 0]; skin.wall([a, b], BACK, TOP, { normals: [N, N] }); } });
      put(`offcut_${name}`, `offcut_${name}`, 'walnut', bare(skin), { done: true });
    } }
  // plugs: the wood the hand drill takes, in the body's own grain: the strings' and the bridge's holes, the jack's from the edge into the cavity
  { const skin = new Skin(); for (const [x, y, r] of [...F.STRING_HOLES.map((p) => [...p, 1.75]), ...F.BRIDGE_SCREWS.map((p) => [...p, 1.35])]) skin.flat(circle(x, y, r, 14), [], TOP + 0.02, 1); put('plug_strings', 'plugs', 'walnut', bare(skin), { done: true }); }
  const cap = (skin, line, bore, N, lift) => { const rings = [bore.r + 0.05, bore.r * 0.66, bore.r * 0.33, 0.01].map((r) => meets(line, { ...bore, r }, false).points.map(([x, y, z]) => [x + N[0] * lift, y + N[1] * lift, z])); skin.grid(rings.map((row) => [...row, row[0]].map((p) => [p, N, 0]))); };
  { const skin = new Skin(); cap(skin, F.EDGE, F.BORES.jack, [0.02, -1, 0], 0.03); put('plug_jack', 'plug_jack', 'walnut', bare(skin), { done: true }); }
  { const skin = new Skin(), closed = (l) => [...wound(l, 1), wound(l, 1)[0]];
    { const start = { ...F.BORES.jack, from: [-55, -150] }; cap(skin, closed(F.POCKETS.controls.loop), start, [0, 1, 0], 0.04); }
    put('plug_ways', 'plug_ways', 'walnut', bare(skin), { done: true }); }
  // the template: fibreboard with the pockets cut out, its edges browned by the laser; the sheet it comes from; the laser's nozzle
  { const T = 6.2, holes = [...Object.values(F.POCKETS).map((p) => p.loop), ...[...F.STRING_HOLES, ...F.BRIDGE_SCREWS].map(([x, y]) => circle(x, y, 1.9, 12))], panel = (outline, cuts, name, group) => { const faces = new Skin(), edges = new Skin();
      faces.flat(outline, cuts, T, 1); faces.flat(outline, cuts, 0, -1);
      for (const loop of [wound(outline, 1), ...cuts.map((h) => wound(h, -1))]) { const m = loop.length; edges.grid([0, T].map((z) => Array.from({ length: m + 1 }, (unused, i) => { const p = loop[i % m], a = loop[(i + m - 1) % m], b = loop[(i + 1) % m], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [[p[0], p[1], z], [(b[1] - a[1]) / d, -(b[0] - a[0]) / d, 0], 0]; }))); }
      put(name, group, 'mdf', bare(faces), { done: true }); put(`${name}_edge`, group, 'burnt', bare(edges), { done: true }); };
    panel(F.ABOUT, holes, 'template', 'template'); const [x0, y0, x1, y1] = F.SHEET; panel([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [F.outside(0.35)], 'sheet', 'sheet');
    put('laser_head', 'laser', 'alloy', join(lathe([[0, 9], [1.6, 9], [9, 30], [13, 34], [13, 74], [0, 74]], 30), block([-24, -18, 74], [24, 18, 112], 4, 2))); }
  // a hand drill's front end (its tip at z = 0, pointing down), with a thin twist bit or a wide one
  put('bit_small', 'bit_small', 'carbide', flutes(1.7, 72, 50, 15, 12, 40, 1.6), { angle: 45 });
  put('bit_large', 'bit_large', 'carbide', lathe([[0, 0], [2, 3], [2, 4], [10.8, 5], [11, 6], [11, 13], [4, 16], [4, 72], [0, 72]], 32), { angle: 30 });
  put('bit_way', 'bit_way', 'carbide', flutes(4.6, 128, 100, 34, 18, 64, 5), { angle: 45 }); // (long enough for three strips at a slant)
  put('drill_chuck', 'drill', 'drillGrey', lathe([[0, 60], [6, 60], [14, 74], [20, 78], [20, 100], [18, 102], [0, 102]], 36));
  put('drill_body', 'drill', 'drillBody', join(lathe([[0, 102], [17, 102], [24, 110], [30, 128], [31, 205], [27, 214], [0, 216]], 36), place(block([-15, -19, 0], [15, 19, 118], 8, 3), [0, -20, 174], [[1, 0, 0], [0, 0, 1], [0, -1, 0]])));
  // the sanding block, its paper round the foot
  put('sand_block', 'sand', 'foam', block([-46, -28, 2], [46, 28, 30], 9, 4)); put('sand_paper', 'sand', 'grit', block([-46.6, -28.6, 0], [46.6, 28.6, 7], 9, 1));
  // masks in the pockets, the handle in the neck pocket that carries the body through its coats, the spray can (no label)
  { const rough = (x, y) => 0.9 * Math.sin(x * 0.31 + y * 0.17) * Math.cos(y * 0.27 - x * 0.11), sheet = (loop) => map(extrude(loop, [], TOP - 5, TOP - 2.4), ([x, y, z]) => [x, y, z > TOP - 4 ? z + rough(x, y) : z]);
    put('masks', 'masks', 'tape', join(Object.values(F.POCKETS).map((p) => sheet(p.loop)), extrude([[F.POCKET_END + 0.6, -27.2], [241.5, -26.4], [241.5, 26.4], [F.POCKET_END + 0.6, 27.2]], [], F.POCKET_FLOOR + 0.05, F.POCKET_FLOOR + 1.1)), { angle: 50 });
    put('handle', 'handle', 'handle', block([184, -11, F.POCKET_FLOOR + 1.1], [452, 11, F.POCKET_FLOOR + 14], 0, 1.4)); put('handle_screws', 'handle', 'steel', join([192, 214, 234].map((x) => move(panScrew({ head: 7, high: 2, shank: 3.4, long: 12, segments: 16 }), [x, 0, F.POCKET_FLOOR + 14]))));
    put('can', 'can', 'can', lathe([[0, -190], [31, -190], [32.5, -187], [32.5, -30], [31, -27], [24, -14], [16, -9], [0, -9]], 44)); for (const [name, slot] of [['can_cap_sealer', 'capBrown'], ['can_cap_primer', 'capGrey'], ['can_cap', 'capWhite']]) put(name, 'can', slot, join(cylinder(8.5, -10, 4, 24, 1.4), place(cylinder(1.6, 0, 9.6, 12), [0, 0, -2], [[0, 1, 0], [0, 0, 1], [1, 0, 0]]))); }
}
