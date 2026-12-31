// Carries every piece of the kit guitar along its way in (kit-parts.js) through what already stands there, triangle against triangle, with the published
// package's own shapes. In the order of the published instructions. `node kit-clear.mjs` prints one line for each piece and ends with 1 if anything is cut.
// Two parts that already touch in the published, finished model (a screw in its thread, a plug in its socket) are named, not counted: that contact is the model's.
import { pathToFileURL } from 'node:url';
import { readKit } from './kit-pack.mjs';
import { BENCH, FIXED, LEADS, PACKETS, PIECES, PUSH, restLift, nodeOf } from '../../play/20270204/kit-parts.js';

// ---- a tree of boxes over the triangles of a part ----
export function tree(part) {
  const p = part.points, f = part.faces, n = f.length / 3, box = new Float64Array(6 * n), ids = Array.from({ length: n }, (unused, i) => i);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = [p[3 * f[3 * i] + k], p[3 * f[3 * i + 1] + k], p[3 * f[3 * i + 2] + k]]; box[6 * i + k] = Math.min(...v); box[6 * i + 3 + k] = Math.max(...v); }
  const build = (list) => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const i of list) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], box[6 * i + k]); b[k + 3] = Math.max(b[k + 3], box[6 * i + 3 + k]); }
    if (list.length <= 6) return { b, list }; const w = [0, 1, 2].map((k) => b[k + 3] - b[k]), k = w.indexOf(Math.max(...w)); list.sort((x, y) => box[6 * x + k] + box[6 * x + 3 + k] - box[6 * y + k] - box[6 * y + 3 + k]); const m = list.length >> 1;
    return { b, one: build(list.slice(0, m)), two: build(list.slice(m)) };
  };
  return { part, root: build(ids) };
}
const corner = (part, i, j, o) => { const v = 3 * part.faces[3 * i + j]; return [part.points[v] + o[0], part.points[v + 1] + o[1], part.points[v + 2] + o[2]]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function pierces(p, q, a, b, c) { // does the edge p q go through the triangle a b c
  const u = sub(b, a), v = sub(c, a), n = cross(u, v), d = sub(q, p), den = dot(n, d); if (Math.abs(den) < 1e-9) return false; const t = dot(n, sub(a, p)) / den; if (t < 1e-6 || t > 1 - 1e-6) return false;
  const w = sub([p[0] + t * d[0], p[1] + t * d[1], p[2] + t * d[2]], a), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), wu = dot(w, u), wv = dot(w, v), D = uv * uv - uu * vv, s = (uv * wv - vv * wu) / D, r = (uv * wu - uu * wv) / D; return s > 1e-6 && r > 1e-6 && s + r < 1 - 1e-6;
}
const cuts = (A, i, oa, B, j) => { const a = [0, 1, 2].map((k) => corner(A, i, k, oa)), b = [0, 1, 2].map((k) => corner(B, j, k, [0, 0, 0])); for (let k = 0; k < 3; k++) if (pierces(a[k], a[(k + 1) % 3], ...b) || pierces(b[k], b[(k + 1) % 3], ...a)) return true; return false; };
export function meets(one, two, o) { // do two parts cut each other, the first moved by o
  const stack = [[one.root, two.root]]; while (stack.length) { const [x, y] = stack.pop(); let apart = false; for (let k = 0; k < 3; k++) if (x.b[k] + o[k] > y.b[k + 3] || x.b[k + 3] + o[k] < y.b[k]) { apart = true; break; } if (apart) continue;
    if (x.list && y.list) { for (const i of x.list) for (const j of y.list) if (cuts(one.part, i, o, two.part, j)) return true; } else if (x.list || (!y.list && y.b[3] - y.b[0] + y.b[4] - y.b[1] > x.b[3] - x.b[0] + x.b[4] - x.b[1])) stack.push([x, y.one], [x, y.two]); else stack.push([x.one, y], [x.two, y]); }
  return false;
}
const block = (name, [x0, y0, x1, y1], z0, z1) => { const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; return { name, points: Float64Array.from(c.flat()), faces: Uint32Array.from([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]), low: c[0], high: c[6] }; };

export function carry(step = 1.5) { // [{ who, against: [...], seat: [...], floor }]
  const { parts } = readKit(), trees = new Map(), sockets = Object.values(LEADS).flatMap((one) => one.socket), of = (name) => { if (!trees.has(name)) trees.set(name, tree(parts.get(name))); return trees.get(name); }, lines = [], stands = new Set(FIXED);
  const run = (who, moving, way, still, bench = BENCH, hold = []) => {
    const seat = new Set(), cut = new Set(), fixed = [...still].map(of).concat(hold.map(tree)), mine = moving.map(of); let floor = Infinity, points = 0;
    for (const m of mine) for (const s of fixed) if (meets(m, s, [0, 0, 0])) seat.add(`${m.part.name}/${s.part.name}`);
    for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], d = Math.hypot(...a.map((v, k) => b[k] - v)), n = Math.max(1, Math.ceil(d / step));
      for (let j = i === 1 ? 0 : 1; j <= n; j++) { const o = a.map((v, k) => v + (b[k] - v) * j / n); points++; for (const m of mine) { floor = Math.min(floor, m.part.low[2] + o[2] - bench); for (const s of fixed) { const pair = `${m.part.name}/${s.part.name}`; if (!seat.has(pair) && !cut.has(pair) && meets(m, s, o)) cut.add(pair); } } } }
    lines.push({ who, cut: [...cut], seat: [...seat], floor, points });
  };
  const screws = (letter, still, extra = []) => PACKETS[letter].at.forEach((unused, k) => { const node = nodeOf(letter, k); if (PACKETS[letter].coil) run(`spring ${letter}.${k + 1}`, [PACKETS[letter].coil + k], [[letter === '1' ? 30 : 0, letter === '1' ? 0 : 60, 0], [0, 0, 0]], [...still, ...extra]); run(`${PACKETS[letter].kind} ${letter}.${k + 1}`, [node], [[0, 0, 40], [0, 0, 0]], [...still, ...extra]); });
  // on the two bars, each with its plate (the bench is as far below the seat's height as the plate lies high)
  for (const [id, host] of [['front', 'guard'], ['rear', 'bridge']]) {
    const up = restLift(host), under = PIECES[host].bars.map((b, i) => block(`bar ${i + 1}`, b, BENCH - up, PIECES[host].low - 0.05)); run(PIECES[id].name, PIECES[id].nodes, PIECES[id].way, PIECES[host].nodes, BENCH - up, under); screws(PIECES[id].fix, PIECES[host].nodes);
  }
  const add = (names) => names.forEach((name) => stands.add(name)), springs = (letter) => PACKETS[letter].at.flatMap((unused, k) => [nodeOf(letter, k), PACKETS[letter].coil + k]);
  run('Pickguard with its pickup', [...PIECES.guard.nodes, ...PIECES.front.nodes, ...springs('1')], PIECES.guard.way, stands); add([...PIECES.guard.nodes, ...PIECES.front.nodes, ...springs('1')]); screws('A', stands); add(PACKETS.A.nodes);
  run('Bridge with its pickup', [...PIECES.bridge.nodes, ...PIECES.rear.nodes, ...springs('2')], PIECES.bridge.way, stands); add([...PIECES.bridge.nodes, ...PIECES.rear.nodes, ...springs('2')]); screws('B', stands); add([0, 1, 2, 3].map((k) => nodeOf('B', k)));
  run('Control panel', PIECES.controls.nodes, PIECES.controls.way, stands); // (its sockets come down with it, held in; they let go under the pickguard)
  for (const [id, one] of Object.entries(LEADS)) run(`Socket ${id}, held in`, [one.socket[0]], [[...one.tuck, 60], [...one.tuck, 0], [0, 0, 0]], stands); add(PIECES.controls.nodes); for (const one of Object.values(LEADS)) add(one.socket); screws('C', stands); add(['bolt_C_0', 'bolt_C_1']);
  run('Output jack', PIECES.jack.nodes, PIECES.jack.way, stands); add(PIECES.jack.nodes); screws('D', stands); add(['jack_nut']);
  for (const [id, one] of Object.entries(LEADS)) { run(`Plug ${id}`, [one.nodes[2]], [[-PUSH - 4, 0, 0], [0, 0, 0]], stands); } for (const one of Object.values(LEADS)) add(one.nodes);
  run('Cover, the guitar lifted', PIECES.shield.nodes, PIECES.shield.way, stands, BENCH - PIECES.shield.raise); add(PIECES.shield.nodes); screws('E', stands); add(['bolt_E_0', 'bolt_E_1']);
  run('Neck', PIECES.neck.nodes, PIECES.neck.way, stands);
  // The rules let a visitor do some things in another order (kit-core.js, NEEDS): each big piece once more, with all that may stand there before it.
  const neck = PIECES.neck.nodes, guard = [...PIECES.guard.nodes, ...PIECES.front.nodes, ...springs('1'), ...PACKETS.A.nodes], bridge = [...PIECES.bridge.nodes, ...PIECES.rear.nodes, ...springs('2'), ...[0, 1, 2, 3].map((k) => nodeOf('B', k))], controls = [...PIECES.controls.nodes, ...sockets, 'bolt_C_0', 'bolt_C_1'], jack = [...PIECES.jack.nodes, 'jack_nut'], plugs = Object.values(LEADS).map((one) => one.nodes[2]);
  run('Pickguard after neck and bridge', guard.filter((name) => !/^bolt_A/.test(name)), PIECES.guard.way, [...FIXED, ...neck, ...bridge]); run('Bridge after all but the cover', bridge.filter((name) => !/^bolt_B/.test(name)), PIECES.bridge.way, [...FIXED, ...neck, ...guard, ...controls, ...jack, ...plugs]);
  run('Control panel after the jack', PIECES.controls.nodes, PIECES.controls.way, [...FIXED, ...neck, ...guard, ...bridge, ...jack]);
  return lines;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lines = carry(); for (const { who, cut, seat, floor, points } of lines) console.log(`${cut.length ? 'CUTS ' : 'clear'} ${who.padEnd(30)} ${String(points).padStart(4)} places, ${floor.toFixed(1).padStart(6)} mm over the bench${cut.length ? `  ${cut.join(', ')}` : ''}${seat.length ? `  (in the model already: ${seat.length} ${seat.slice(0, 4).join(', ')})` : ''}`);
  process.exitCode = lines.some((one) => one.cut.length || one.floor < -0.05) ? 1 : 0;
}
