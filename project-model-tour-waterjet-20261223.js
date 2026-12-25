// The model tour's sheet-cutting kit (seven-tours-20261223): a sheet cut along any 2D outline by an abrasive waterjet, or
// by a bright line with no machine at all. Plain arrays and strings, no three.js: a tour's rig takes its parts
// (tour.rig.procedural), its places (rig.transform) and, if it wants the machine, its files and parts (tour.assets).
// How to use it: tools/model-tour/README.md, "The sheet-cutting kit".
//
// Everything is a function of one number, the cut's clock (seconds; give it a linear channel): no state is kept, so a
// seek lands on the same picture from either side.
//
// The sheet is millimetres: x and y in its plane, z up out of its top face (z 0), which is `thickness` thick below it.
// A `frame` puts that into the model's source units. The kerf is taken from the scrap, so the piece is its finished size.
//
// The kerf is real geometry. The sheet is made already apart (the skeleton round the piece, the piece, a slug per
// opening), and the metal still in the kerf is a flush strip of the same surface between the same points, which the
// shader takes away up to the distance cut. Before the jet has been there the sheet is one unbroken face.

const TAU = 2 * Math.PI;
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const smoother = (u) => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const mix = (a, b, u) => a + (b - a) * u;
const span = (value, from, to) => (to > from ? clamp((value - from) / (to - from)) : value >= to ? 1 : 0);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// The same number for the same key, 0 to 1 (nothing here is drawn from a running generator).
export const chance = (n, k = 0) => { const v = Math.sin(n * 127.1 + k * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };

// ---- outlines ----
// Rings are lists of [x, y] without the first point again at the end; either way round is taken.
export function circleRing([x, y], r, steps = 32) {
  return Array.from({ length: steps }, (unused, k) => [x + r * Math.cos(TAU * k / steps), y + r * Math.sin(TAU * k / steps)]);
}
export function roundedRect(x0, y0, x1, y1, r, steps = 10) {
  const ring = [], q = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
  for (const [cx, cy, a] of [[x1 - q, y1 - q, 0], [x0 + q, y1 - q, 1], [x0 + q, y0 + q, 2], [x1 - q, y0 + q, 3]]) {
    for (let k = 0; k <= steps; k++) { const t = (a + k / steps) * Math.PI / 2; ring.push([cx + q * Math.cos(t), cy + q * Math.sin(t)]); }
  }
  return ring;
}
export function ringArea(ring) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return area / 2;
}
export function ringLength(ring) {
  let length = 0;
  for (let i = 0; i < ring.length; i++) length += dist(ring[i], ring[(i + 1) % ring.length]);
  return length;
}
export function insideRing(ring, [x, y]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}
// Anticlockwise, without points on top of each other.
export function cleanRing(ring, near = 1e-3) {
  if (!Array.isArray(ring)) throw new Error('Sheet cut: an outline is a list of [x, y] points.');
  let out = ring.filter((p, i) => dist(p, ring[(i + 1) % ring.length]) > near).map(([x, y]) => [Number(x), Number(y)]);
  if (out.length < 3 || out.some((p) => !p.every(Number.isFinite))) throw new Error('Sheet cut: an outline needs three points of finite numbers.');
  if (ringArea(out) < 0) out = out.reverse();
  return out;
}
// The outward direction at each point of an anticlockwise ring, long enough that moving along it by d moves each side by d.
export function ringNormals(ring) {
  return ring.map((p, i) => {
    const a = ring[(i - 1 + ring.length) % ring.length], b = ring[(i + 1) % ring.length], la = dist(a, p), lb = dist(p, b);
    const n0 = [(p[1] - a[1]) / la, -(p[0] - a[0]) / la], n1 = [(b[1] - p[1]) / lb, -(b[0] - p[0]) / lb];
    const m = [n0[0] + n1[0], n0[1] + n1[1]], k = Math.max(0.5, m[0] * m[0] + m[1] * m[1]);
    return [2 * m[0] / k, 2 * m[1] / k];
  });
}
export const offsetRing = (ring, d, normals = ringNormals(ring)) => ring.map(([x, y], i) => [x + normals[i][0] * d, y + normals[i][1] * d]);
// How far it is from a place on a ring, square to the side it is on, to the next side in that direction.
function clearFrom(ring, [x, y], [nx, ny]) {
  let near = Infinity;
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length], ex = bx - ax, ey = by - ay, k = nx * ey - ny * ex;
    if (Math.abs(k) < 1e-12) return;
    const t = ((ax - x) * ey - (ay - y) * ex) / k, u = ((ax - x) * ny - (ay - y) * nx) / k;
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) near = Math.min(near, t);
  });
  return near;
}
// How far a ring can be moved that way, up to `d`, before one of its sides turns round (a hole no wider than the jet, a
// corner rounder than it can follow): the whole of `d`, or a little less than that.
function roomFor(ring, d, normals) {
  const fits = (k) => { const out = offsetRing(ring, k, normals); return ring.every((p, i) => { const j = (i + 1) % ring.length; return (out[j][0] - out[i][0]) * (ring[j][0] - p[0]) + (out[j][1] - out[i][1]) * (ring[j][1] - p[1]) > 0; }); };
  if (fits(d)) return d;
  let low = 0, high = d;
  for (let k = 0; k < 24; k++) { const m = (low + high) / 2; if (fits(m)) low = m; else high = m; }
  return low * 0.96;
}

// A flat shape with holes as triangles, over its own points and no others (so that shapes that share an edge share its
// points): the holes joined to the outside by a bridge each, then ears cut off. rings: [outside, ...holes] of any winding;
// the numbers run through all of them in order. Triangles are anticlockwise.
export function triangulate(rings) {
  const points = rings.flat(), node = [], start = [];
  let at = 0;
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const link = (ring, wanted) => {
    const ids = ring.map((unused, k) => at + k), first = node.length;
    if ((ringArea(ring) > 0) !== wanted) ids.reverse();
    ids.forEach((id, k) => node.push({ id, p: points[id], next: first + (k + 1) % ids.length, prev: first + (k - 1 + ids.length) % ids.length }));
    at += ring.length;
    return first;
  };
  rings.forEach((ring, k) => start.push(link(ring, k === 0)));
  const outer = start[0];
  const rightmost = (first) => { let best = first, i = first; do { if (node[i].p[0] > node[best].p[0]) best = i; i = node[i].next; } while (i !== first); return best; };
  const holes = start.slice(1).map(rightmost).sort((a, b) => node[b].p[0] - node[a].p[0]);
  for (const h of holes) {
    const [hx, hy] = node[h].p;
    // The nearest side to the right of the hole's rightmost point, and of its ends' neighbours the one seen from there.
    let best = -1, bx = Infinity, i = outer;
    do {
      const a = node[i].p, b = node[node[i].next].p;
      if (a[1] <= hy && b[1] >= hy && a[1] !== b[1]) {
        const x = a[0] + (hy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
        if (x >= hx - 1e-12 && x < bx) { bx = x; best = a[0] > b[0] ? i : node[i].next; if (x === hx) break; }
      }
      i = node[i].next;
    } while (i !== outer);
    if (best < 0) throw new Error('Sheet cut: an opening lies outside its outline.');
    const m = node[best].p, corner = [bx, hy];
    let tan = Infinity, pick = best;
    i = outer;
    do {
      const p = node[i].p;
      if (p[0] > hx && p[0] <= m[0] + 1e-12) { // (the side's own end too: where bridges meet it stands there more than once)
        const a = [hx, hy], up = hy < m[1], s = up ? [a, corner, m] : [a, m, corner];
        if (cross(s[0], s[1], p) >= 0 && cross(s[1], s[2], p) >= 0 && cross(s[2], s[0], p) >= 0) {
          const t = Math.abs(hy - p[1]) / Math.max(1e-12, p[0] - hx);
          const open = cross(node[node[i].prev].p, p, node[node[i].next].p) >= 0
            ? cross(p, [hx, hy], node[node[i].prev].p) >= 0 && cross(p, node[node[i].next].p, [hx, hy]) >= 0
            : !(cross(p, [hx, hy], node[node[i].next].p) > 0 && cross(p, node[node[i].prev].p, [hx, hy]) > 0);
          if (open && (t < tan || (t === tan && p[0] > node[pick].p[0]))) { tan = t; pick = i; }
        }
      }
      i = node[i].next;
    } while (i !== outer);
    // The bridge, there and back.
    const a2 = node.length, b2 = a2 + 1, an = node[pick].next, bp = node[h].prev;
    node.push({ id: node[pick].id, p: node[pick].p, next: an, prev: b2 }, { id: node[h].id, p: node[h].p, next: a2, prev: bp });
    node[pick].next = h; node[h].prev = pick; node[an].prev = a2; node[bp].next = b2;
  }
  const triangles = [];
  let left = 0, i = outer;
  do { left++; i = node[i].next; } while (i !== outer);
  const turns = (k) => cross(node[node[k].prev].p, node[k].p, node[node[k].next].p);
  const ear = (k, near) => {
    const a = node[node[k].prev].p, b = node[k].p, c = node[node[k].next].p;
    if (cross(a, b, c) <= near) return false;
    const x0 = Math.min(a[0], b[0], c[0]), x1 = Math.max(a[0], b[0], c[0]), y0 = Math.min(a[1], b[1], c[1]), y1 = Math.max(a[1], b[1], c[1]);
    for (let j = node[node[k].next].next; j !== node[k].prev; j = node[j].next) {
      const p = node[j].p;
      if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1 || p === a || p === b || p === c) continue;
      if (cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0 && turns(j) <= 0) return false;
    }
    return true;
  };
  let waited = 0, near = 1e-9;
  while (left > 2) {
    const { prev, next } = node[i];
    if (ear(i, near)) {
      triangles.push(node[prev].id, node[i].id, node[next].id);
      node[prev].next = next; node[next].prev = prev; left--; waited = 0; i = node[next].next;
      continue;
    }
    i = next;
    if (++waited > left) {
      // Nothing left but points on one line (a bridge's two sides): taken off without a triangle.
      if (near < 0) { const { prev: p, next: n } = node[i]; node[p].next = n; node[n].prev = p; left--; i = n; }
      near = -1e-12; waited = 0;
    }
  }
  return triangles;
}

// ---- the cut ----
// spec: { outline, openings: [ring | { ring, kind: 'hole' | 'window' }], sheet: { x: [from, to], y: [from, to] } | { margin },
//   thickness, kerf, rim (how wide the strip along an edge is that the metal's shader breaks or bares, 0.4), lead (how far from the edge the jet starts, in the scrap), holeUnder (an opening no wider is a hole),
//   order: (loops, start) => loops | undefined (holes, then windows, each the nearest next; then the outline),
//   from: [x, y] (where the head is at first), clock: { from, to } (seconds: the first loop's start, the outline's end),
//   done: how many loops are already cut when the clock starts, or 'holes',
//   stages: [{ loops: [index in cutting order…] | 'holes' | 'windows' | 'outline', from, to, together }] in place of `clock`,
//   rapid (the head's speed between loops, times its cutting speed; a stage may have its own), pierce (seconds), drop: { after, time, depth, tilt },
//   lift: { from, to, clear, at: [x, y, z], turn: [x, y, z, w] } }.
// Or several pieces nested in one sheet: `pieces: [{ outline, openings, lift }]` in place of `outline`, `openings` and `lift`. They
// are one cut on one distance (all their holes, then their windows, then their outlines in the order given; `done` counts through all of
// them, so a piece can be cut already), each with its own way out.
export function createSheetCut(spec) {
  const thickness = spec.thickness ?? 6.35, kerf = spec.kerf ?? 1.1, lead = spec.lead ?? 5, holeUnder = spec.holeUnder ?? 14;
  const rapid = spec.rapid ?? 3.2, pierce = spec.pierce ?? 0.05, radius = kerf / 2;
  const nest = spec.pieces || [spec];
  if (!nest.length) throw new Error('Sheet cut: `pieces` is empty.');
  const outlines = nest.map((piece) => cleanRing(piece.outline));
  const bounds = (ring) => ({ x: [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0]))], y: [Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))] });
  const boxes = outlines.map(bounds), box = { x: [Math.min(...boxes.map((b) => b.x[0])), Math.max(...boxes.map((b) => b.x[1]))], y: [Math.min(...boxes.map((b) => b.y[0])), Math.max(...boxes.map((b) => b.y[1]))] }, margin = spec.sheet?.margin ?? 26;
  const sheet = { x: spec.sheet?.x || [box.x[0] - margin, box.x[1] + margin], y: spec.sheet?.y || [box.y[0] - margin, box.y[1] + margin] };
  if (sheet.x[0] > box.x[0] - 2 * kerf || sheet.x[1] < box.x[1] + 2 * kerf || sheet.y[0] > box.y[0] - 2 * kerf || sheet.y[1] < box.y[1] + 2 * kerf) throw new Error('Sheet cut: the sheet is smaller than the piece.');

  // A loop: its finished edge (`ring`, the piece's), the scrap's edge a kerf away (`far`), and the middle the jet runs along.
  // The jet starts in the scrap, `lead` from the edge, where there is room: a slot into the scrap, at the middle of the
  // ring's longest straight. Small holes and rounds are started on their own line.
  function loopOf(ring, kind, index, piece) {
    const out = kind === 'outline' ? 1 : -1, wide = bounds(ring);
    let long = 0;
    ring.forEach((p, i) => { if (dist(p, ring[(i + 1) % ring.length]) > dist(ring[long], ring[(long + 1) % ring.length]) + 1e-6) long = i; });
    const wanted = nest[piece].startAt || spec.startAt;
    if (wanted && kind === 'outline') { // (the side nearest a wanted start)
      let best = Infinity;
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (dist(p, q) < 6 * kerf) return; const d = dist([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], wanted); if (d < best) { best = d; long = i; } });
    }
    const p = ring[long], q = ring[(long + 1) % ring.length], length = dist(p, q);
    // (`size`: how wide the opening is where the jet would come in)
    const clear = clearFrom(ring, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [out * (q[1] - p[1]) / length, -out * (q[0] - p[0]) / length]), size = Math.min(wide.x[1] - wide.x[0], wide.y[1] - wide.y[0], kind === 'outline' ? Infinity : clear);
    const reach = kind === 'outline' ? Math.min(lead, margin * 0.6, clear / 2 - kerf) : Math.min(lead, size / 2 - 2.5 * kerf), slot = length > 4 * kerf && reach > 1.5 * kerf ? reach : 0;
    let near, open = 0;
    if (slot) {
      const u = [(q[0] - p[0]) / length, (q[1] - p[1]) / length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], along = (d) => [m[0] + u[0] * d, m[1] + u[1] * d];
      // (from the start all the way round and back to it: [start, the slot's far corner, ..., its near corner])
      near = [m, along(radius), ...ring.slice(long + 1), ...ring.slice(0, long + 1), along(-radius)]; open = 1;
    } else near = [...ring.slice(long), ...ring.slice(0, long)];
    const normals = open ? (() => { const plain = near.filter((unused, i) => i > 0), n = ringNormals(plain); return [n[0], ...n]; })() : ringNormals(near);
    const plain = open ? near.slice(1) : near, wideAs = roomFor(plain, out * kerf, open ? normals.slice(1) : normals); // (its kerf: narrower only where the ring leaves no room)
    const far = offsetRing(near, wideAs, normals), middle = offsetRing(near, wideAs / 2, normals);
    const run = [0];
    for (let i = 0; i < near.length; i++) run.push(run[i] + dist(middle[i], middle[(i + 1) % near.length]));
    const start = slot ? [middle[0][0] + normals[0][0] * out * slot, middle[0][1] + normals[0][1] * out * slot] : middle[0];
    return { index, kind, ring: near, far, middle, normals, out, slot, start, run, around: run[near.length], length: run[near.length] + slot,
      centre: [(wide.x[0] + wide.x[1]) / 2, (wide.y[0] + wide.y[1]) / 2], size, piece, slug: kind === 'outline' ? false : size > 2 * kerf + 0.6 };
  }
  const given = nest.flatMap((piece, k) => (piece.openings || []).map((item) => [item, k])).map(([item, k], index) => {
    const ring = cleanRing(Array.isArray(item) ? item : item.ring), wide = bounds(ring), size = Math.max(wide.x[1] - wide.x[0], wide.y[1] - wide.y[0]);
    if (!ring.every((p) => insideRing(outlines[k], p))) throw new Error(`Sheet cut: opening ${index} is not inside the outline.`);
    return loopOf(ring, item.kind || (size <= holeUnder ? 'hole' : 'window'), index, k);
  });
  const from = spec.from || [sheet.x[1], sheet.y[0]];
  const nearest = (loops, at) => {
    const left = [...loops], sorted = [];
    while (left.length) { left.sort((a, b) => dist(at, a.start) - dist(at, b.start) || a.index - b.index); const next = left.shift(); sorted.push(next); at = next.start; }
    return sorted;
  };
  const inOrder = () => {
    const holes = nearest(given.filter((loop) => loop.kind === 'hole'), from), windows = nearest(given.filter((loop) => loop.kind !== 'hole'), holes.at(-1)?.start || from);
    return [...holes, ...windows];
  };
  const openings = spec.order ? spec.order([...given], from).map((loop) => (typeof loop === 'number' ? given[loop] : loop)) : inOrder();
  if (openings.length !== given.length || new Set(openings).size !== given.length || openings.some((loop) => !given.includes(loop))) throw new Error('Sheet cut: `order` must give every opening once.');
  const around = outlines.map((outline, k) => loopOf(outline, 'outline', given.length + k, k)), loops = [...openings, ...around];
  // (nested pieces: no cut, and no slot a jet comes in by, may run into another piece or its cut)
  const awayFrom = (p, ring) => ring.reduce((least, a, i) => { const b = ring[(i + 1) % ring.length], l = Math.max(1e-12, dist(a, b) ** 2), u = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l); return Math.min(least, dist(p, [mix(a[0], b[0], u), mix(a[1], b[1], u)])); }, Infinity);
  around.forEach((loop, k) => around.forEach((other, j) => { if (j !== k && [...loop.far, loop.start].some((p) => insideRing(other.far, p) || awayFrom(p, other.far) < 2 * kerf)) throw new Error(`Sheet cut: pieces ${k} and ${j} are too close to each other.`); }));
  const last = loops.at(-1), done = spec.done === 'holes' ? openings.filter((loop, i) => loop.kind === 'hole' && openings.slice(0, i).every((o) => o.kind === 'hole')).length : spec.done || 0;

  // ---- the clock ----
  // `distance` is the kerf's own length so far, millimetres (what the shader compares each point's own with). A stage's loops
  // are cut one after the other in its time, at one speed between ramps, the head going from each to the next `rapid` times
  // as fast; or `together`, all at once (rows of holes with no head to follow), each at its own share of the stage.
  const pick = (which) => (Array.isArray(which) ? which.map((i) => loops[i]) : which === 'holes' ? loops.filter((l) => l.kind === 'hole') : which === 'windows' ? loops.filter((l) => l.kind === 'window') : which === 'outline' ? around : loops.slice(done));
  const clock = spec.clock || { from: 0, to: 5 };
  const stages = (spec.stages || [{ loops: null, from: clock.from, to: clock.to }]).map((stage) => ({ ...stage, loops: pick(stage.loops) }));
  const staged = stages.flatMap((stage) => stage.loops);
  if (staged.length !== loops.length - done || staged.some((loop, k) => loop !== loops[done + k])) throw new Error('Sheet cut: the stages must cut every loop once, in the cutting order.');
  // (a pierce is a kerf's width of `distance`, so that nothing of a loop's first bite is gone before its jet is on)
  const bite = 1.05 * kerf;
  let distance = 0;
  for (const loop of loops.slice(0, done)) { loop.from = distance + bite; loop.scale = 1; loop.to = distance = loop.from + loop.length; loop.opens = loop.closes = -Infinity; }
  const already = distance, moves = [];
  const home = done && !spec.from ? loops[done - 1].middle[0] : from;
  let at = home;
  for (const stage of stages) {
    if (!(stage.to > stage.from)) throw new Error('Sheet cut: a stage must end after it starts.');
    if (moves.length && stage.from < moves.at(-1).to - 1e-9) throw new Error('Sheet cut: the stages overlap.');
    if (stage.together) {
      const length = Math.max(...stage.loops.map((loop) => loop.length));
      for (const loop of stage.loops) { loop.from = distance + bite; loop.scale = length / loop.length; loop.to = loop.from + length; loop.opens = stage.from; loop.closes = stage.to; }
      moves.push({ from: stage.from, to: stage.to, together: true, loops: stage.loops, distance, length: length + bite, ramp: 0.12 });
      distance += length + bite; at = stage.loops.at(-1).middle[0];
      continue;
    }
    // (the ramps: the start and the end of each move, a share of it; a move's time is its length at speed, stretched by them)
    const hops = stage.loops.map((loop, k) => dist(k ? stage.loops[k - 1].middle[0] : at, loop.start));
    const stretch = (ramp) => 1 / (1 - ramp), cutRamp = 0.07, hopRamp = 0.4, quick = stage.rapid ?? rapid;
    const way = stage.loops.reduce((sum, loop, k) => sum + loop.length * stretch(cutRamp) + hops[k] * stretch(hopRamp) / quick, 0);
    const rest = pierce * stage.loops.length, speed = way / (stage.to - stage.from - rest);
    if (!(speed > 0)) throw new Error('Sheet cut: a stage is too short for its pierces.');
    let time = stage.from;
    stage.loops.forEach((loop, k) => {
      const start = k ? stage.loops[k - 1].middle[0] : at;
      if (hops[k] > 1e-6) { const to = time + hops[k] * stretch(hopRamp) / quick / speed; moves.push({ from: time, to, hop: [start, loop.start], distance, ramp: hopRamp }); time = to; }
      loop.opens = time;
      moves.push({ from: time, to: time + pierce, pierce: loop, distance, length: bite }); time += pierce; distance += bite;
      const to = k === stage.loops.length - 1 ? stage.to : time + loop.length * stretch(cutRamp) / speed;
      loop.from = distance; loop.scale = 1; loop.to = distance + loop.length; loop.closes = to;
      moves.push({ from: time, to, cut: loop, distance, length: loop.length, ramp: cutRamp }); time = to; distance += loop.length;
    });
    stage.speed = speed; at = stage.loops.at(-1).middle[0];
  }
  const total = distance;
  // Constant speed with both ends eased (the share `a` of the time each): 0 to 1.
  const ramped = (u, a) => { u = clamp(u); const v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2); };
  const moveAt = (time) => { let low = 0, high = moves.length - 1; while (low < high) { const m = (low + high + 1) >> 1; if (moves[m].from <= time) low = m; else high = m - 1; } return moves[low]; };
  // The jet's place in the sheet when the loop is cut `d` of its own millimetres.
  function along(loop, d) {
    d = clamp(d, 0, loop.length);
    if (d < loop.slot) { const u = d / loop.slot, [x, y] = loop.middle[0]; return [mix(loop.start[0], x, u), mix(loop.start[1], y, u)]; }
    d -= loop.slot;
    let low = 0, high = loop.middle.length - 1;
    while (low < high) { const m = (low + high + 1) >> 1; if (loop.run[m] <= d) low = m; else high = m - 1; }
    const a = loop.middle[low], b = loop.middle[(low + 1) % loop.middle.length], u = clamp((d - loop.run[low]) / Math.max(1e-9, loop.run[low + 1] - loop.run[low]));
    return [mix(a[0], b[0], u), mix(a[1], b[1], u)];
  }
  // The cut at a time: { distance, nozzle: [x, y], jet: 0 to 1, loop, moving }.
  function at_(time) {
    const first = moves[0], end = moves.at(-1);
    if (!first || time <= first.from) return { distance: already, nozzle: [...home], jet: 0, loop: null };
    if (time >= end.to) return { distance: total, nozzle: along(last, last.length), jet: 1 - smooth((time - end.to) / 0.08), loop: null };
    const move = moveAt(time), u = (time - move.from) / (move.to - move.from);
    if (u >= 1) return { distance: move.distance + (move.length || 0), nozzle: along(move.cut || move.pierce || move.loops?.at(-1) || last, Infinity), jet: 0, loop: null };
    if (move.hop) { const [a, b] = move.hop, e = ramped(u, move.ramp); return { distance: move.distance, nozzle: [mix(a[0], b[0], e), mix(a[1], b[1], e)], jet: 0, loop: null, hop: true }; }
    if (move.pierce) return { distance: move.distance + bite * u, nozzle: [...move.pierce.start], jet: smooth(u), loop: move.pierce };
    const e = ramped(u, move.ramp), d = move.distance + move.length * e;
    if (move.together) return { distance: d, nozzle: along(move.loops[0], (e * move.length - bite) / move.loops[0].scale), jet: 1, loop: move.loops[0], together: move.loops };
    return { distance: d, nozzle: along(move.cut, e * move.length), jet: 1, loop: move.cut };
  }

  // ---- what falls, and what is lifted out ----
  const drop = { after: 0.03, time: 0.42, depth: 120, tilt: 15, ...spec.drop };
  // A slug's place: { fall (mm down), tilt (radians), axis: [x, y] }; it stays put until its loop is closed.
  function slugAt(loop, time) {
    const u = clamp((time - loop.closes - drop.after) / drop.time), turn = chance(loop.index, 1) * TAU;
    return { fall: drop.depth * u * u, tilt: drop.tilt * Math.PI / 180 * u * smooth(u * 3) * (0.55 + 0.45 * chance(loop.index, 2)), axis: [Math.cos(turn), Math.sin(turn)], gone: u >= 1 };
  }
  // The piece's place: straight up until it is clear of the sheet, then to where the tour shows it. `at` is where its own
  // middle goes, `turn` its turn there (about that middle), in the sheet's axes.
  const pieces = nest.map((piece, k) => {
    const own = boxes[k], outline = around[k], closes = Math.max(moves[0]?.from ?? 0, outline.closes), middle = [(own.x[0] + own.x[1]) / 2, (own.y[0] + own.y[1]) / 2, -thickness / 2];
    const lift = { from: closes + 0.12, to: closes + 2, clear: 5 * thickness, at: null, turn: [0, 0, 0, 1], ...piece.lift };
    if (lift.from < outline.closes) throw new Error('Sheet cut: the piece cannot be lifted before its outline is cut.');
    if (lift.clear < 1.2 * thickness) throw new Error('Sheet cut: the piece must rise clear of the sheet before it turns.');
    return { box: own, middle, lift, outline, loops: [outline, ...openings.filter((loop) => loop.piece === k)] };
  });
  const { middle, lift } = pieces[0];
  function pieceAt(time, k = 0) {
    const { middle, lift } = pieces[k];
    const u = span(time, lift.from, lift.to), up = smoother(u / 0.5), away = smoother((u - 0.36) / 0.64), to = lift.at || [middle[0], middle[1], middle[2] + lift.clear];
    // (clear of the sheet before anything but up: at u 0.36 it has risen `up`(0.72) of the way)
    const rise = middle[2] + lift.clear * up, place = [mix(middle[0], to[0], away), mix(middle[1], to[1], away), mix(rise, to[2], away)];
    return { middle: place, turn: slerp([0, 0, 0, 1], lift.turn, away), up: u };
  }

  const cut = { thickness, kerf, radius, rim: spec.rim ?? RIM, sheet, box, middle, loops, done, already, total, moves, stages, drop, lift, pieces, at: at_, along, slugAt, pieceAt,
    closes: last.closes, opens: moves[0]?.from ?? 0, from: home };
  return cut;
}

// ---- turns (x, y, z, w) ----
export function slerp(a, b, u) {
  let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = dot < 0 ? -1 : 1; dot = Math.min(1, Math.abs(dot));
  const angle = Math.acos(dot), k = Math.sin(angle), p = k < 1e-6 ? 1 - u : Math.sin((1 - u) * angle) / k, q = s * (k < 1e-6 ? u : Math.sin(u * angle) / k);
  const out = a.map((v, i) => v * p + b[i] * q), l = Math.hypot(...out);
  return out.map((v) => v / l);
}
export const turnOf = ([x, y, z], degrees) => { const l = Math.hypot(x, y, z), a = degrees * Math.PI / 360, s = Math.sin(a) / l; return [x * s, y * s, z * s, Math.cos(a)]; };
export const timesTurn = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
export const turned = ([x, y, z, w], [a, b, c]) => {
  const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
  return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
};

// ---- the sheet, the piece and what falls, as surfaces ----
// Every point carries what the shader needs (wjA: [the cut's distance there, across the kerf -1 to 1, what it is, how far
// along its edge]; wjB: [outward x, outward y, 1 at an edge and 0 a rim's width in from it,
// when the kerf's other side goes, or a slug's turning axis]; a slug's
// also wjC: [its middle x, y, when it is let go, its tilt]).
export const FACE = 0, BRIDGE = 1, WALL = 2, UNDER = 3;
const RIM = 0.4;
function meshOf(slugs) {
  const position = [], a = [], b = [], c = [], index = [];
  return {
    slug: null, free: 0, count: () => position.length / 3,
    point(x, y, z, d, across, kind, run, ox = 0, oy = 0, edge = 0) {
      position.push(x, y, z); a.push(d, across, kind, run); b.push(ox, oy, edge, this.slug ? this.slug[4] : this.free);
      if (slugs) c.push(...this.slug.slice(0, 4));
      return position.length / 3 - 1;
    },
    face(...ids) { index.push(...ids); },
    done() {
      const attributes = { wjA: { array: Float32Array.from(a), size: 4 }, wjB: { array: Float32Array.from(b), size: 4 } };
      if (slugs) attributes.wjC = { array: Float32Array.from(c), size: 4 };
      return { position: Float32Array.from(position), index: Uint32Array.from(index), attributes };
    },
  };
}
// The scrap's side of a loop: its edge a kerf from the piece's, and the slot the jet came in by.
function scrapRing(cut, loop) {
  const { far, normals, out, slot, start } = loop, at = (i) => loop.from + (loop.slot + loop.run[i]) * loop.scale;
  if (!slot) return { ring: far, d: far.map((unused, i) => at(i)), end: loop.to };
  const n = [normals[0][0] * out, normals[0][1] * out], deep = slot - cut.radius, u = [-n[1], n[0]], steps = 8;
  const ring = far.slice(1), d = ring.map((unused, i) => at(i + 1)), low = loop.from;
  // From the near corner in along the slot, round the end the jet pierced, and back out to the far corner.
  const a = far.at(-1), b = far[1], side = (a[0] - start[0]) * u[0] + (a[1] - start[1]) * u[1] > 0 ? 1 : -1;
  ring.push([a[0] + n[0] * deep, a[1] + n[1] * deep]); d.push(low);
  for (let k = 1; k < steps; k++) {
    const t = Math.PI * k / steps, across = side * cut.radius * Math.cos(t), up = cut.radius * Math.sin(t);
    ring.push([start[0] + u[0] * across + n[0] * up, start[1] + u[1] * across + n[1] * up]); d.push(low);
  }
  ring.push([b[0] + n[0] * deep, b[1] + n[1] * deep]); d.push(low);
  return { ring, d, end: at(1) };
}
// The piece's side of a loop. (free: when the other side of its kerf goes, and light comes in)
const pieceRing = (cut, loop) => ({ free: loop.kind === 'outline' ? cut.pieces[loop.piece].lift.from : loop.closes + cut.drop.after, ring: loop.ring, d: loop.ring.map((unused, i) => loop.from + (loop.slot + loop.run[i]) * loop.scale), end: loop.to });
// One solid of the sheet: its faces, a rim along each edge (which only shows once the cut has made it one) and its walls.
// edges: [outside, ...holes], each { ring, d, end } (always: an edge that was there from the start).
function solid(mesh, cut, edges) {
  const t = cut.thickness, faces = [], under = [], point = [];
  let base = 0;
  edges.forEach(({ ring, d, end, always, free = -1e6 }, k) => {
    mesh.free = Math.max(-1e6, free);
    // (outward from the metal: from an anticlockwise ring outside, into it where the ring is a hole)
    const anticlockwise = ringArea(ring) > 0, normals = ringNormals(anticlockwise ? ring : [...ring].reverse());
    if (!anticlockwise) normals.reverse();
    const s = k ? -1 : 1, n = ring.length, run = [0], of = (i) => (always ? -1e9 : i < n ? d[i] : end);
    for (let i = 0; i < n; i++) run.push(run[i] + dist(ring[i], ring[(i + 1) % n]));
    const inner = offsetRing(ring, roomFor(ring, -s * cut.rim, normals), normals);
    faces.push(inner); under.push(ring);
    ring.forEach((unused, i) => point.push({ at: inner[i], d: of(i) }));
    const flip = (k === 0) === anticlockwise, quad = (p, q, r, w) => (flip ? mesh.face(p, q, r, p, r, w) : mesh.face(p, r, q, p, w, r));
    const rows = [];
    for (let i = 0; i <= n; i++) {
      const j = i % n, [x, y] = ring[j], [ix, iy] = inner[j], ox = s * normals[j][0], oy = s * normals[j][1], l = Math.hypot(ox, oy);
      rows.push([mesh.point(ix, iy, 0, of(i), 0, FACE, 0, ox / l, oy / l, 0), mesh.point(x, y, 0, of(i), 0, FACE, 0, ox / l, oy / l, 1),
        mesh.point(x, y, 0, of(i), 0, WALL, run[i], ox / l, oy / l, 0), mesh.point(x, y, -t, of(i), 0, WALL, run[i], ox / l, oy / l, 0)]);
    }
    for (let i = 0; i < n; i++) { const p = rows[i], q = rows[i + 1]; quad(p[1], q[1], q[0], p[0]); quad(p[3], q[3], q[2], p[2]); }
    base += n;
  });
  const top = triangulate(faces), low = triangulate(under), first = mesh.count();
  for (const { at, d } of point) mesh.point(at[0], at[1], 0, d, 0, FACE, 0);
  const second = mesh.count();
  for (const [x, y] of under.flat()) mesh.point(x, y, -t, 0, 0, UNDER, 0);
  for (let i = 0; i < top.length; i += 3) mesh.face(first + top[i], first + top[i + 1], first + top[i + 2]);
  for (let i = 0; i < low.length; i += 3) mesh.face(second + low[i], second + low[i + 2], second + low[i + 1]);
}
// The metal still in the kerf: a strip round each loop and one down its slot, level with the sheet and on its points.
function bridges(mesh, cut) {
  for (const loop of cut.loops) {
    const n = loop.ring.length, at = (i) => loop.from + (loop.slot + loop.run[i]) * loop.scale, up = loop.out > 0;
    let last = null;
    for (let i = 0; i <= n; i++) {
      const j = i % n, p = loop.ring[j], q = loop.far[j], row = [mesh.point(p[0], p[1], 0, at(i), -1, BRIDGE, 0), mesh.point(q[0], q[1], 0, at(i), 1, BRIDGE, 0)];
      if (last) up ? mesh.face(last[0], last[1], row[1], last[0], row[1], row[0]) : mesh.face(last[0], row[1], last[1], last[0], row[0], row[1]);
      last = row;
    }
    if (!loop.slot) continue;
    const { ring } = scrapRing(cut, loop), end = ring.slice(n - 1), a = loop.far.at(-1), b = loop.far[1], o = loop.far[0], nrm = loop.normals[0].map((v) => v * loop.out);
    const depth = ([x, y]) => (loop.start[0] - x) * nrm[0] + (loop.start[1] - y) * nrm[1], across = ([x, y]) => ((x - loop.start[0]) * -nrm[1] + (y - loop.start[1]) * nrm[0]) / cut.radius;
    const put = (p) => mesh.point(p[0], p[1], 0, loop.from + depth(p) * loop.scale, across(p), BRIDGE, 0);
    // (a fan about the slot's mouth: [its near corner, the end's points, its far corner])
    const rim = [a, ...end, b].map(put), centre = put(o), left = ringArea([o, a, end[0]]) > 0;
    for (let i = 0; i + 1 < rim.length; i++) left ? mesh.face(centre, rim[i], rim[i + 1]) : mesh.face(centre, rim[i + 1], rim[i]);
  }
}
export function sheetGeometry(cut) {
  const mesh = meshOf(false), { x: [x0, x1], y: [y0, y1] } = cut.sheet;
  solid(mesh, cut, [{ ring: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], always: true }, ...cut.pieces.map(({ outline, lift }) => ({ ...scrapRing(cut, outline), free: lift.from }))]);
  bridges(mesh, cut);
  return mesh.done();
}
export function pieceGeometry(cut, k = 0) {
  const mesh = meshOf(false);
  solid(mesh, cut, cut.pieces[k].loops.map((loop) => pieceRing(cut, loop)));
  return mesh.done();
}
// Every slug in one mesh, let go by the shader (slugAt, in GLSL): any number of them is one part.
export function slugGeometry(cut) {
  const mesh = meshOf(true);
  for (const loop of cut.loops) {
    if (!loop.slug || loop.closes === -Infinity) continue; // (what was cut before the scene began is gone)
    const { axis } = cut.slugAt(loop, Infinity);
    mesh.slug = [...loop.centre, Math.max(-1e6, loop.closes + cut.drop.after), cut.drop.tilt * Math.PI / 180 * (0.55 + 0.45 * chance(loop.index, 2)), Math.atan2(axis[1], axis[0])];
    solid(mesh, cut, [scrapRing(cut, loop)]);
  }
  return mesh.count() ? mesh.done() : null;
}
// A ribbon beside the kerf on both of its sides, `wide` mm each (wjA: distance, across -1 to 1 from the piece's side; the
// kerf itself is left out): the film of water the jet leaves, or the bright line of a cut with no machine.
export function ribbonGeometry(cut, wide = 4, lift = 0.03) {
  const mesh = meshOf(false);
  for (const loop of cut.loops) {
    const n = loop.ring.length, at = (i) => loop.from + (loop.slot + loop.run[i]) * loop.scale, room = loop.kind === 'outline' ? wide : Math.min(wide, loop.size / 2 - cut.kerf - 0.2);
    for (const [edge, side, reach] of [[loop.ring, -1, wide], [loop.far, 1, Math.max(0.1, room)]]) {
      let last = null;
      for (let i = 0; i <= n; i++) {
        const j = i % n, p = edge[j], m = loop.normals[j], k = loop.out * side * reach;
        const row = [mesh.point(p[0], p[1], lift, at(i), 0, FACE, loop.closes === -Infinity ? -1e6 : loop.closes), mesh.point(p[0] + m[0] * k, p[1] + m[1] * k, lift, at(i), side, FACE, loop.closes === -Infinity ? -1e6 : loop.closes)];
        if (last) loop.out * side > 0 ? mesh.face(last[0], last[1], row[1], last[0], row[1], row[0]) : mesh.face(last[0], row[1], last[1], last[0], row[0], row[1]);
        last = row;
      }
    }
  }
  return mesh.done();
}

// Bar clamps, as hang on the front of a shop's tank: a jaw with a dark pad on the sheet's margin, a flat steel bar down past the sheet's
// edge, and at its foot the other jaw, over the slat that runs under it. clamps: [{ at: [x, y] (the middle of its pad), out: [x, y]
// (the way off the sheet, 1 long) }]; put each where its foot, CLAMP.foot beyond the sheet's edge, stands on a slat. They stay on what
// is left of the sheet: a piece is lifted out of it. (How the sheets were held is not recorded: schematic.)
export const CLAMP = Object.freeze({ pad: 10, wide: 20, high: 36, bar: [6.5, 2.2], foot: 9.5, under: -34 });
export function clampSolids(cut, { at, out }) {
  const [x, y] = at, [ox, oy] = out, { pad, wide, high, bar, foot, under } = CLAMP, sheet = cut.sheet;
  const edge = Math.min(ox > 0 ? (sheet.x[1] - x) / ox : ox < 0 ? (sheet.x[0] - x) / ox : Infinity, oy > 0 ? (sheet.y[1] - y) / oy : oy < 0 ? (sheet.y[0] - y) / oy : Infinity), b = edge + foot;
  if (!(edge >= pad - 1e-6)) throw new Error('Sheet cut: a clamp needs its whole pad on the sheet.');
  const place = ([o, z], s) => [x + ox * o - oy * s, y + oy * o + ox * s, z];
  // (each a prism: its side in [out, z], its half width across)
  return [
    { kind: 1, side: [[-pad, 0], [pad, 0], [pad, 4], [-pad, 4]], half: 11 },
    { kind: 0, side: [[-pad - 1, 4], [b + 10, 4], [b + 10, high - 4], [b + 7, high], [b - 6, high], [-pad + 1, 14], [-pad - 1, 12]], half: wide / 2 },
    { kind: 2, side: [[b - bar[0], under - 12], [b + bar[0], under - 12], [b + bar[0], high + 5], [b - bar[0], high + 5]], half: bar[1] },
    { kind: 0, side: [[b - 9, under], [b + 11, under], [b + 11, -1], [b + 9, 1], [b - 7.5, 1], [b - 9, -1]], half: 13 },
  ].map(({ kind, side, half }) => ({ kind, side, half, place }));
}
// Every clamp of a sheet in one mesh (wjK: 0 its coat, 1 the pad, 2 the bar), its long edges taken off.
export function clampGeometry(cut, clamps) {
  const position = [], kinds = [], index = [], tri = (a, b, c, kind) => { const n = position.length / 3; position.push(...a, ...b, ...c); kinds.push(kind, kind, kind); index.push(n, n + 1, n + 2); };
  for (const clamp of clamps) for (const { kind, side, half, place } of clampSolids(cut, clamp)) {
    // (each side is convex, its o, z anticlockwise seen from -s: `out`, across and up are a right-handed frame, so its faces look outward as wound here)
    const c = Math.min(1.6, half * 0.35), middle = [0, 1].map((k) => side.reduce((sum, p) => sum + p[k], 0) / side.length), n = side.length;
    const inner = side.map(([o, z]) => { const l = Math.hypot(o - middle[0], z - middle[1]); return [o - (o - middle[0]) / l * c, z - (z - middle[1]) / l * c]; });
    const loops = [inner.map((p) => place(p, -half)), side.map((p) => place(p, -half + c)), side.map((p) => place(p, half - c)), inner.map((p) => place(p, half))];
    for (let k = 1; k + 1 < n; k++) { tri(loops[0][0], loops[0][k], loops[0][k + 1], kind); tri(loops[3][0], loops[3][k + 1], loops[3][k], kind); }
    for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b] = [loops[row], loops[row + 1]]; tri(a[i], b[i], b[j], kind); tri(a[i], b[j], a[j], kind); }
  }
  return { position: Float32Array.from(position), index: Uint32Array.from(index), attributes: { wjK: { array: Float32Array.from(kinds), size: 1 } } };
}

// ---- how they are drawn ----
// The engine hands a part's shader three things a pose (rig.transform's `fade`): a point, two lengths and its presence.
// The kit's parts read the lengths as the distance cut and the clock (in hundredths of a millimetre-second, so one float
// holds it), and the presence as the engine means it: 1 shown, 0 white.
const CLOCK = 100;
const HEAD = `uniform vec3 uTourFocus; uniform vec2 uTourRange; uniform float uTourPresence;`;
const NOISE = `
float wjHash( vec2 p ) { p = fract( p * vec2( 0.1031, 0.11369 ) ); p += dot( p, p.yx + 19.19 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float wjNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( wjHash( i ), wjHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( wjHash( i + vec2( 0.0, 1.0 ) ), wjHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ) - 0.5; }`;
// Bare metal sheet as it comes from the mill. grain: [length, width] of its rolling marks, millimetres, how strong they are
// in the surface and in its polish; cloud: how much lighter and darker it is in soft patches a hand wide; rim: how bright the jet leaves
// the last of its face along a cut (its scale is gone there).
export const SHEETS = Object.freeze({
  aluminium: Object.freeze({ color: '#a0a4a8', roughness: 0.38, metalness: 1, grain: [70, 0.4, 0.045, 0.12], cloud: 0.2, knee: 0.6, edge: '#a3a6a9' }),
  // (hot-rolled plate still in its mill scale: dark, dull and blue-grey, in patches; bright only where it is cut)
  // (`toward`: the side its bared edges catch the light from, so that a cut is a dark slot with one bright edge)
  scale: Object.freeze({ color: '#2b2e33', roughness: 0.62, metalness: 0.45, grain: [90, 1.6, 0.03, 0.16], cloud: 0.5, knee: 0.12, edge: '#96989b', rim: 0.9, toward: Object.freeze([-0.6, 0.8]) }),
  steel: Object.freeze({ color: '#7d8186', roughness: 0.46, metalness: 0.95, grain: [70, 0.7, 0.05, 0.10], cloud: 0.26, knee: 0.4, edge: '#8b8d90' }),
});
function metalShader(cut, look, { slugs = false, white = null } = {}) {
  const [length, width, relief, polish] = look.grain;
  return { key: `wj-metal-${slugs ? 'slugs' : 'sheet'}-${white ? 'far' : 'near'}${look.rim ? `-rim${look.toward ? `-${look.toward}` : ''}` : ''}`, fade: true,
    uniforms: { uWjR: cut.radius, uWjThick: cut.thickness, uWjGrain: [1 / length, 1 / width, relief, polish], uWjTone: [look.cloud, look.knee], uWjEdge: srgb(look.edge),
      ...(slugs ? { uWjDrop: [cut.drop.time, cut.drop.depth] } : {}), ...(white ? { uWjFar: white } : {}) },
    vertexHead: `attribute vec4 wjA; attribute vec4 wjB;${slugs ? ' attribute vec4 wjC; uniform vec2 uWjDrop; mat3 wjTurn; vec3 wjFall;' : ''} uniform vec2 uTourRange;
varying vec4 vWjA; varying vec3 vWjB; varying float vWjFree; varying vec3 vWjP; varying vec3 vWjX; varying vec3 vWjY; varying vec2 vWjNow;`,
    vertex: [
      ...(slugs ? [['#include <beginnormal_vertex>', `#include <beginnormal_vertex>
	{
		float wjT = uTourRange.y / length( modelMatrix[ 0 ].xyz ) / ${CLOCK.toFixed(1)}, wjU = clamp( ( wjT - wjC.z ) / uWjDrop.x, 0.0, 1.0 ), wjS = clamp( wjU * 3.0, 0.0, 1.0 );
		float wjTilt = wjC.w * wjU * wjS * wjS * ( 3.0 - 2.0 * wjS ), c = cos( wjTilt ), s = sin( wjTilt ), x = cos( wjB.w ), y = sin( wjB.w ), k = 1.0 - c;
		wjTurn = mat3( c + x * x * k, x * y * k, - y * s, x * y * k, c + y * y * k, x * s, y * s, - x * s, c );
		wjFall = vec3( 0.0, 0.0, wjU >= 1.0 ? - 1e5 : - uWjDrop.y * wjU * wjU );
		objectNormal = wjTurn * objectNormal;
	}`], ['#include <begin_vertex>', `#include <begin_vertex>
	transformed = wjTurn * ( transformed - vec3( wjC.xy, - 0.5 * ${cut.thickness.toFixed(3)} ) ) + vec3( wjC.xy, - 0.5 * ${cut.thickness.toFixed(3)} ) + wjFall;`]] : []),
      ['#include <project_vertex>', `#include <project_vertex>
	vWjA = wjA; vWjB = wjB.xyz; vWjFree = ${slugs ? 'wjC.z' : 'wjB.w'}; vWjP = position; vWjNow = uTourRange / length( modelMatrix[ 0 ].xyz ) * vec2( 1.0, ${(1 / CLOCK).toFixed(4)} );
	vWjX = normalize( normalMatrix * ${slugs ? 'wjTurn[ 0 ]' : 'vec3( 1.0, 0.0, 0.0 )'} ); vWjY = normalize( normalMatrix * ${slugs ? 'wjTurn[ 1 ]' : 'vec3( 0.0, 1.0, 0.0 )'} );`]],
    fragmentHead: `${HEAD}
uniform float uWjR; uniform float uWjThick; uniform vec4 uWjGrain; uniform vec2 uWjTone; uniform vec3 uWjEdge;${slugs ? ' uniform vec2 uWjDrop;' : ''}${white ? ' uniform vec4 uWjFar;' : ''}
varying vec4 vWjA; varying vec3 vWjB; varying float vWjFree; varying vec3 vWjP; varying vec3 vWjX; varying vec3 vWjY; varying vec2 vWjNow;${NOISE}`,
    fragmentStart: `
	bool wjWall = vWjA.z > 1.5 && vWjA.z < 2.5;
	if ( vWjA.z > 0.5 && vWjA.z < 1.5 && vWjA.x < vWjNow.x + uWjR * sqrt( max( 0.0, 1.0 - vWjA.y * vWjA.y ) ) ) discard;
	float wjOpen = step( vWjA.x, vWjNow.x );`,
    fragment: [
      ['#include <color_fragment>', `#include <color_fragment>
	float wjFine = 1.0 - smoothstep( 0.35, 1.1, fwidth( vWjP.y ) * uWjGrain.y );
	vec2 wjSlant = vec2( 0.91 * vWjP.x + 0.41 * vWjP.y, 0.91 * vWjP.y - 0.41 * vWjP.x ), wjCross = vec2( 0.64 * vWjP.x - 0.77 * vWjP.y, 0.64 * vWjP.y + 0.77 * vWjP.x );
	float wjScore = ( smoothstep( 0.40, 0.47, wjNoise( wjSlant * vec2( 0.024, 1.1 ) ) ) - smoothstep( 0.41, 0.47, wjNoise( wjCross * vec2( 0.033, 1.3 ) + 40.0 ) ) ) * ( 1.0 - smoothstep( 0.3, 0.9, fwidth( vWjP.y ) * 1.2 ) );
	float wjLay = wjNoise( vWjP.xy * uWjGrain.xy ), wjLay2 = wjNoise( vWjP.xy * uWjGrain.xy * vec2( 0.45, 0.31 ) + 17.0 );
	float wjSoft = wjNoise( vWjP.xy * vec2( 0.011, 0.023 ) + 5.0 ) + 0.5 * wjNoise( vWjP.xy * vec2( 0.031, 0.05 ) + 31.0 );
	float wjDeep = clamp( - vWjP.z / uWjThick, 0.0, 1.0 );
	float wjFrost = wjWall ? wjNoise( vec2( vWjA.w * 2.6, vWjP.z * 2.6 ) ) * ( 1.0 - smoothstep( 0.5, 1.6, fwidth( vWjA.w ) * 2.6 ) ) : 0.0;
	float wjDrag = wjWall ? wjNoise( vec2( ( vWjA.w + 1.9 * wjDeep * wjDeep ) * 0.85, 3.0 ) ) * smoothstep( 0.25, 1.0, wjDeep ) : 0.0;
	if ( wjWall ) diffuseColor.rgb = uWjEdge * ( 0.92 + 0.10 * wjFrost + 0.16 * wjDrag );
	else diffuseColor.rgb *= 1.0 + uWjTone.x * wjSoft + 0.5 * uWjTone.x * wjLay * wjFine;${look.rim ? `
	float wjBare = wjWall ? 0.0 : ${look.rim.toFixed(2)} * wjOpen * smoothstep( 0.05, 0.6, vWjB.z )${look.toward ? ` * smoothstep( - 0.3, 0.5, dot( vWjB.xy, vec2( ${look.toward.map((v) => v.toFixed(3)).join(', ')} ) ) )` : ''}; diffuseColor.rgb = mix( diffuseColor.rgb, uWjEdge, wjBare );` : ''}`],
      ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = wjWall ? 0.62 : clamp( roughnessFactor + uWjGrain.w * ( 0.55 * wjLay * wjFine + 0.6 * wjLay2 + 0.35 * wjSoft ), 0.2, 0.9 );`],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	if ( wjWall ) normal = normalize( normal + ( vWjX * - vWjB.y + vWjY * vWjB.x ) * ( 0.30 * wjFrost + 0.42 * wjDrag ) );
	else {
		normal = normalize( normal + vWjY * uWjGrain.z * ( wjLay * wjFine + 0.6 * wjLay2 ) + vWjX * uWjGrain.z * 0.15 * wjLay2 );
		normal = normalize( normal + ( vWjX * vWjB.x + vWjY * vWjB.y ) * 0.85 * vWjB.z * vWjB.z * wjOpen );
	}`],
      ['#include <aomap_fragment>', `#include <aomap_fragment>
	{
		vec3 wjShine = reflectedLight.indirectSpecular + reflectedLight.directSpecular;
		float wjLit = max( wjShine.r, max( wjShine.g, wjShine.b ) );
		// (the page's strips are several times white: what is held back is held to the metal's own clouds, lay and scratches, so a
		// flat that faces a strip is still a surface and not one grey)
		float wjKnee = ${look.rim ? 'mix( uWjTone.y, 0.5, wjBare )' : 'uWjTone.y'} * ( wjWall ? 1.0 : 1.0 + 1.1 * uWjTone.x * wjSoft + 0.9 * uWjTone.x * ( 0.6 * wjLay * wjFine + wjLay2 ) + 0.5 * uWjTone.x * wjScore );
		if ( wjLit > wjKnee ) { float wjHold = wjKnee * ( 1.0 + 0.35 * ( 1.0 - exp( 1.0 - wjLit / wjKnee ) ) ) / wjLit; reflectedLight.indirectSpecular *= wjHold; reflectedLight.directSpecular *= wjHold; }
		if ( wjWall ) { // (little light gets down a kerf while its other side is there)
			float wjShut = 1.0 - smoothstep( 0.0, 0.2, vWjNow.y - vWjFree ), wjDim = mix( 1.0 - 0.3 * wjDeep, 0.16 + 0.6 * exp( vWjP.z / 0.5 ), wjShut );
			reflectedLight.indirectSpecular *= wjDim; reflectedLight.directSpecular *= wjDim; reflectedLight.indirectDiffuse *= wjDim; reflectedLight.directDiffuse *= wjDim;
		}${slugs ? `
		{ // (and under the sheet it is dark)
			float wjU = clamp( ( vWjNow.y - vWjFree ) / uWjDrop.x, 0.0, 1.0 ), wjUnder = mix( 1.0, 0.32, smoothstep( 0.0, 0.3, wjU * wjU ) );
			reflectedLight.indirectSpecular *= wjUnder; reflectedLight.directSpecular *= wjUnder; reflectedLight.indirectDiffuse *= wjUnder; reflectedLight.directDiffuse *= wjUnder;
		}` : ''}
	}`],
      [/\}\s*$/, `	gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0 ), max( 1.0 - uTourPresence, ${white ? 'smoothstep( uWjFar.z, uWjFar.w, length( vWjP.xy - uWjFar.xy ) )' : '0.0'} ) );\n}\n`],
    ] };
}
// A CSS hex colour as the shader's own (linear) numbers.
function srgb(hex) { return [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); }

// The film of water beside the kerf: a darker, glossy line that starts at the jet and dries behind it.
function filmShader(cut, { tail = 150 } = {}) {
  return { key: 'wj-film', fade: true, uniforms: { uWjTail: [tail, 0.7] },
    vertexHead: `attribute vec4 wjA; uniform vec2 uTourRange; varying vec4 vWjA; varying vec3 vWjP; varying vec2 vWjNow; varying vec3 vWjX; varying vec3 vWjY;`,
    vertex: [['#include <project_vertex>', `#include <project_vertex>
	vWjA = wjA; vWjP = position; vWjNow = uTourRange / length( modelMatrix[ 0 ].xyz ) * vec2( 1.0, ${(1 / CLOCK).toFixed(4)} ); vWjX = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) ); vWjY = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );`]],
    fragmentHead: `${HEAD}\nuniform vec2 uWjTail; varying vec4 vWjA; varying vec3 vWjP; varying vec2 vWjNow; varying vec3 vWjX; varying vec3 vWjY;${NOISE}`,
    fragmentStart: `
	float wjBack = vWjNow.x - vWjA.x;
	if ( wjBack < - 2.0 || wjBack > uWjTail.x ) discard;`,
    fragment: [['#include <color_fragment>', `#include <color_fragment>
	float wjAge = clamp( wjBack / uWjTail.x, 0.0, 1.0 ), wjEdgeAt = mix( 0.42, 0.95, smoothstep( - 2.0, 10.0, wjBack ) ) * ( 1.0 - 0.6 * wjAge );
	float wjShore = abs( vWjA.y ) + 0.5 * wjNoise( vWjP.xy * 0.13 ) + 0.22 * wjNoise( vWjP.xy * 0.31 );
	float wjFilm = ( 1.0 - smoothstep( wjEdgeAt - 0.45, wjEdgeAt, wjShore ) ) * ( 1.0 - wjAge * wjAge ) * ( 1.0 - smoothstep( 0.05, uWjTail.y, vWjNow.y - vWjA.w ) );
	diffuseColor.a *= 0.5 * wjFilm;`],
    ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	normal = normalize( normal + 0.12 * ( vWjX * wjNoise( vWjP.xy * 0.25 ) + vWjY * wjNoise( vWjP.xy * 0.25 + 9.0 ) ) );`],
    [/\}\s*$/, '\tgl_FragColor.a *= uTourPresence;\n}\n']] };
}
// The bright line of a cut with no machine: a point of light at the cut with a short tail either side of the kerf.
function lineShader({ tail = 60 } = {}) {
  return { key: 'wj-line', fade: true, uniforms: { uWjTail: tail },
    vertexHead: `attribute vec4 wjA; uniform vec2 uTourRange; varying vec4 vWjA; varying vec2 vWjNow;`,
    vertex: [['#include <project_vertex>', `#include <project_vertex>
	vWjA = wjA; vWjNow = uTourRange / length( modelMatrix[ 0 ].xyz ) * vec2( 1.0, ${(1 / CLOCK).toFixed(4)} );`]],
    fragmentHead: `${HEAD}\nuniform float uWjTail; varying vec4 vWjA; varying vec2 vWjNow;`,
    fragmentStart: `
	float wjBack = vWjNow.x - vWjA.x;
	if ( wjBack < 0.0 || wjBack > uWjTail ) discard;`,
    fragment: [['#include <color_fragment>', `#include <color_fragment>
	float wjGlow = 1.0 - wjBack / uWjTail, wjSide = 1.0 - abs( vWjA.y );
	diffuseColor.a *= wjGlow * wjGlow * wjSide * wjSide * ( 1.0 - smoothstep( 0.05, 0.35, vWjNow.y - vWjA.w ) ) * uTourPresence;`]] };
}
// Dark water under the slats: its own slow swell, rings running out from where the jet goes in, and white past `far`.
// (it has no use for the distance cut: its first length holds the two radii between which it goes white and how hard the jet
// comes through, a * 1000 + b + 0.15 + 0.7 * jet)
// (`basin`: the two radii are in steps of 4 mm, and the place it goes white about can move with the view: from `middle`
// along the direction `basin`, so far as the pose's point stands under the water)
function waterShader(middle, basin = null) {
  return { key: basin ? 'wj-basin' : 'wj-water', fade: true, uniforms: { uWjMiddle: middle, ...(basin ? { uWjToward: basin } : {}) },
    vertexHead: `uniform vec2 uTourRange; varying vec3 vWjP; varying vec2 vWjNow; varying vec3 vWjX; varying vec3 vWjY; varying float vWjUnit; varying vec3 vWjW; varying vec3 vWjE; varying vec3 vWjN;`,
    vertex: [['#include <project_vertex>', `#include <project_vertex>
	vWjP = position; vWjUnit = length( modelMatrix[ 0 ].xyz ); vWjNow = uTourRange / vWjUnit * vec2( 1.0, ${(1 / CLOCK).toFixed(4)} ); vWjW = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vWjE = normalize( modelMatrix[ 0 ].xyz ); vWjN = normalize( modelMatrix[ 1 ].xyz );
	vWjX = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) ); vWjY = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );`]],
    fragmentHead: `${HEAD}\nuniform vec2 uWjMiddle;${basin ? ' uniform vec2 uWjToward;' : ''} varying vec3 vWjP; varying vec2 vWjNow; varying vec3 vWjX; varying vec3 vWjY; varying float vWjUnit; varying vec3 vWjW; varying vec3 vWjE; varying vec3 vWjN;${NOISE}
vec2 wjSwell( vec2 p, float t ) { // (the slopes of a few long low waves, each its own way)
  vec2 s = vec2( 0.0 );
  s += vec2( 0.92, 0.39 ) * cos( dot( p, vec2( 0.92, 0.39 ) ) * 0.113 + t * 2.1 );
  s += vec2( - 0.34, 0.94 ) * cos( dot( p, vec2( - 0.34, 0.94 ) ) * 0.149 + t * 2.6 + 1.7 );
  s += 0.7 * vec2( 0.62, - 0.78 ) * cos( dot( p, vec2( 0.62, - 0.78 ) ) * 0.251 + t * 3.3 + 0.6 );
  s += 0.5 * vec2( - 0.88, - 0.47 ) * cos( dot( p, vec2( - 0.88, - 0.47 ) ) * 0.386 + t * 4.1 + 2.9 );
  return s; }`,
    fragment: [
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	vec2 wjLean = wjSwell( vWjP.xy + 14.0 * vec2( wjNoise( vWjP.xy * 0.02 ), wjNoise( vWjP.xy * 0.02 + 7.0 ) ), vWjNow.y ) * 0.022;
	vec3 wjFrom = ( vWjW - uTourFocus ) / vWjUnit;${basin ? ' wjFrom -= cross( vWjE, vWjN ) * dot( wjFrom, cross( vWjE, vWjN ) );' : ''} float wjR = length( wjFrom );
	vec2 wjOut = vec2( dot( wjFrom, vWjE.xyz ), dot( wjFrom, vWjN.xyz ) ) / max( wjR, 1.0 );
	float wjJet = clamp( ( fract( vWjNow.x ) - 0.15 ) / 0.7, 0.0, 1.0 );
	wjLean += wjJet * wjOut * 0.13 * cos( wjR * 0.42 - vWjNow.y * 21.0 ) * exp( - wjR / 40.0 ) * smoothstep( 2.0, 12.0, wjR );
	normal = normalize( normal + vWjX * wjLean.x + vWjY * wjLean.y );`],
      ['#include <color_fragment>', `#include <color_fragment>
	${basin ? 'vec3 wjUp = cross( vWjE, vWjN ), wjTo = ( vWjW - uTourFocus ) / vWjUnit; float wjMoved = dot( wjTo, wjUp ), wjIn = length( wjTo - wjUp * wjMoved )' : 'float wjIn = length( ( vWjW - uTourFocus ) / vWjUnit )'}, wjBoil = clamp( ( fract( vWjNow.x ) - 0.15 ) / 0.7, 0.0, 1.0 ) * smoothstep( 0.0, 1.5, 1.15 - wjIn / 13.0 + 0.8 * wjNoise( vWjP.xy * 0.2 + vWjNow.y * vec2( 6.0, - 5.0 ) ) + 0.5 * wjNoise( vWjP.xy * 0.47 - vWjNow.y * 8.0 ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.27, 0.33, 0.32 ), 0.8 * wjBoil );`],
      [/\}\s*$/, '\tfloat wjNear = floor( vWjNow.x / 1000.0 + 0.0001 ), wjGone = smoothstep( wjNear, floor( vWjNow.x - 1000.0 * wjNear ), length( vec3( vWjP.xy - uWjMiddle' + (basin ? ' - wjMoved * uWjToward' : '') + ', vWjP.z ) )' + (basin ? ' * 0.25' : '') + ' );\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0 ), max( 1.0 - uTourPresence, wjGone ) );\n}\n'],
    ] };
}

// ---- the kit's parts for a tour ----
// options: { name (what its parts' names start with), clock(pose) -> seconds, frame: { origin, x, y, z, unit } (source
//   units), metal: a SHEETS entry or your own, white: [x, y, from, to] (a large sheet goes white between these distances),
//   water: false | { z, tone, roughness, half: [x, y] about the sheet's middle, or basin: { x: [from, to], y: [from, to] } in the sheet's axes, and
//   then toward: [x, y], the direction (1 long) its white can move in with `shown.middle` } (mm), film: false | { wide, tail }, line: false | { color, wide, tail },
//   jet: false | { standoff, wide (how thick it is drawn, 1 as it is) }, spray: false | true | { size (how large its drops are drawn, 1 as
//   they are), splash (the water thrown up round the jet's foot, the same; none without it) },
//   clamps: [{ at: [x, y], out: [x, y] }] (bar clamps on the sheet's margin, clampSolids) }.
// `machine: false` is the cut alone: the sheet, a bright line and no jet, film, spray or water.
export function createCutParts(cut, options = {}) {
  const { name = 'cut', clock = (pose) => pose.channels.cut, metal = SHEETS.aluminium, white = null, machine = true } = options;
  const frame = options.frame || { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: 1 }, unit = frame.unit;
  const film = options.film ?? (machine ? {} : false), line = options.line ?? (machine ? false : {}), jet = options.jet ?? (machine ? {} : false), spray = options.spray ?? machine, water = options.water ?? (machine ? {} : false);
  const quaternion = turnOfAxes(frame.x, frame.y, frame.z), scale = [unit, unit, unit];
  const point = ([x, y, z]) => [0, 1, 2].map((k) => frame.origin[k] + unit * (frame.x[k] * x + frame.y[k] * y + frame.z[k] * z));
  const thick = (jet && jet.wide) ?? 1, standoff = (jet && jet.standoff) ?? 2.5, toward = (water && water.toward) || [1, 0], centre = [(cut.sheet.x[0] + cut.sheet.x[1]) / 2, (cut.sheet.y[0] + cut.sheet.y[1]) / 2], depth = (water && water.z) ?? -72, id = (part) => `${name}-${part}`;
  const plate = (slugs) => ({ color: metal.color, roughness: metal.roughness, metalness: metal.metalness, shader: metalShader(cut, metal, { slugs, white: slugs ? null : white }) });
  const parts = [
    { name: id('sheet'), material: plate(false), build: () => sheetGeometry(cut) },
    ...cut.pieces.map((unused, k) => ({ name: id(pieceName(cut, k)), material: { ...plate(false), shader: metalShader(cut, metal) }, build: () => pieceGeometry(cut, k) })),
  ];
  if (cut.loops.some((loop) => loop.slug && loop.closes !== -Infinity)) parts.push({ name: id('slugs'), cast: false, material: plate(true), build: () => slugGeometry(cut) });
  if (film) parts.push({ name: id('film'), cast: false, renderOrder: 1, material: { color: '#6f777b', roughness: 0.12, metalness: 0.9, transparent: true, offset: 2, shader: filmShader(cut, film) }, build: () => ribbonGeometry(cut, film.wide ?? 5) });
  if (line) parts.push({ name: id('line'), shadow: false, renderOrder: 2, material: { color: line.color || '#ffffff', basic: true, toneMapped: false, transparent: true, offset: 3, shader: lineShader(line) }, build: () => ribbonGeometry(cut, line.wide ?? 2.2, 0.05) });
  if (water) parts.push({ name: id('water'), cast: false, material: { color: water.tone || '#27302e', roughness: water.roughness ?? 0.26, metalness: 0, shader: waterShader([(cut.sheet.x[0] + cut.sheet.x[1]) / 2, (cut.sheet.y[0] + cut.sheet.y[1]) / 2], water.basin ? toward : null) }, build: () => {
    if (water.basin) { const { x: [x0, x1], y: [y0, y1] } = water.basin; return { position: Float32Array.from([x0, y0, depth, x1, y0, depth, x1, y1, depth, x0, y1, depth]), index: Uint32Array.from([0, 1, 2, 0, 2, 3]) }; }
    const h = water.half || [cut.sheet.x[1] - cut.sheet.x[0], cut.sheet.y[1] - cut.sheet.y[0]], [cx, cy] = [(cut.sheet.x[0] + cut.sheet.x[1]) / 2, (cut.sheet.y[0] + cut.sheet.y[1]) / 2];
    return { position: Float32Array.from([cx - h[0], cy - h[1], depth, cx + h[0], cy - h[1], depth, cx + h[0], cy + h[1], depth, cx - h[0], cy + h[1], depth]), index: Uint32Array.from([0, 1, 2, 0, 2, 3]) };
  } });
  // The jet: a thread of water from the nozzle to the metal, and what comes out below it, opening as it falls.
  if (jet) {
    parts.push({ name: id('jet'), shadow: false, renderOrder: 2, material: { color: '#eef4f6', roughness: 0.2, metalness: 0, transparent: true }, build: () => tube([[0.42 * thick, standoff + 1.5], [0.42 * thick, 0.4], [0.55 * thick, -0.5]], 12) });
    parts.push({ name: id('under'), shadow: false, renderOrder: 2, material: { color: '#dfe7e8', roughness: 0.6, metalness: 0, transparent: true, shader: THREAD }, build: () => tube([[0.5, -cut.thickness], [0.9, -cut.thickness - 10], [1.8, -cut.thickness - 28], [3.6, depth]], 20) });
  }
  if (spray) parts.push({ name: id('spray'), shadow: false, renderOrder: 3, instances: DROPS, material: { color: '#f4f8fa', roughness: 0.15, metalness: 0, transparent: true }, build: () => drop(),
    changed: (pose) => clock(pose).toFixed(5), instancesAt: (pose, matrices) => dropsAt(cut, clock(pose), matrices, spray.size ?? 1) });
  if (spray && spray.splash) parts.push({ name: id('splash'), shadow: false, renderOrder: 3, material: { color: '#f2f7f9', roughness: 0.5, metalness: 0, transparent: true, side: 'double', shader: SPLASH }, build: () => tube([[0.5, 0.05], [2, 0.5], [3.6, 1.5], [4.8, 3.2]].map((row) => row.map((v) => v * spray.splash)), 28) });
  const clamps = options.clamps || [];
  if (clamps.length) parts.push({ name: id('clamps'), material: { color: '#2c3142', roughness: 0.6, metalness: 0, shader: CLAMPS }, build: () => clampGeometry(cut, clamps) });

  const names = new Set(parts.map((part) => part.name)), pieces = cut.pieces.map((unused, k) => pieceName(cut, k));
  // Where a part is at a time. shown: { sheet, piece, water, all: 0 (white, then hidden) to 1, fade: [near, far] mm from the
  // sheet's middle, where the water goes white (as the machine's cabinet does), machine: false while the machine is not to be
  // had (its file late or lost): then no water and no jet out of nothing, the kerf alone; under: { nozzle, jet }, whose jet stirs a basin's
  // water when it is another cut's under the same head (the machine's jetAt); middle: [x, y], where a basin's water goes white about }.
  function place(part, time, shown = {}) {
    if (!names.has(part)) return null;
    const what = part.slice(name.length + 1), now = cut.at(time), show = (key) => shown[key] ?? shown.all ?? 1, which = pieces.indexOf(what), white_ = which >= 0 ? show('piece') : what === 'water' ? show('water') : show('sheet'), reach = shown.fade || [430, 700];
    const step = water.basin ? 4 : 1, wet = what === 'water' && water.basin ? { ...now, ...shown.under } : now, moved = what === 'water' && water.basin && shown.middle ? (shown.middle[0] - centre[0]) * toward[0] + (shown.middle[1] - centre[1]) * toward[1] : 0;
    const fade = { focus: point([wet.nozzle[0], wet.nozzle[1], depth - moved]), near: (what === 'water' ? 1000 * Math.round(reach[0] / step) + Math.min(999, Math.round(reach[1] / step)) + 0.15 + 0.7 * wet.jet : now.distance) * unit, far: time * CLOCK * unit, presence: white_ };
    if (which >= 0) {
      const { middle: to, turn } = cut.pieceAt(time, which), back = turned(turn, cut.pieces[which].middle), at = [to[0] - back[0], to[1] - back[1], to[2] - back[2]];
      return { position: point(at), quaternion: timesTurn(quaternion, turn), scale, visible: white_ > 0, fade };
    }
    if (shown.machine === false && !LAND.has(what)) return { position: frame.origin, quaternion, scale, visible: false };
    if (what === 'jet' || what === 'under' || what === 'splash') { const on = now.jet * white_; return { position: point([now.nozzle[0], now.nozzle[1], 0]), quaternion, scale: [unit * Math.max(0.05, on), unit * Math.max(0.05, on), unit], visible: on > 0.01, opacity: { jet: 0.85, under: 0.8, splash: 0.7 }[what] * on, fade }; }
    const running = time > cut.opens && time < cut.closes + 0.8;
    return { position: frame.origin, quaternion, scale, visible: white_ > 0 && (what === 'film' || what === 'line' || what === 'spray' ? running : true), fade };
  }
  return { name, cut, frame, parts, place, point, quaternion, has: (part) => names.has(part) };
}
const LAND = new Set(['sheet', 'slugs', 'line']); // what is there with no machine, and the pieces (clamps stand on its slats)
// A piece's part: `piece`, or of several `piece-1`, `piece-2` and so on.
const pieceName = (cut, k) => (cut.pieces.length > 1 ? `piece-${k + 1}` : 'piece');
export function turnOfAxes(x, y, z) {
  const t = x[0] + y[1] + z[2];
  let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  const l = Math.hypot(...q);
  return q.map((v) => v / l);
}
function tube(rows, sides) {
  const position = [], index = [];
  for (const [r, z] of rows) for (let k = 0; k <= sides; k++) position.push(r * Math.cos(TAU * k / sides), r * Math.sin(TAU * k / sides), z);
  const w = sides + 1;
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < sides; k++) { const a = i * w + k, b = a + 1, c = a + w, d = c + 1; index.push(a, c, b, b, c, d); }
  return { position: Float32Array.from(position), index: Uint32Array.from(index) };
}
// (the jet below the sheet: a soft-edged thread, broken into streaks that run down it)
const THREAD = Object.freeze({ key: 'wj-thread', fade: true, uniforms: {},
  vertexHead: 'uniform vec2 uTourRange; varying vec3 vWjP; varying float vWjTime; varying vec3 vWjOut; varying vec3 vWjEye;',
  vertex: [['#include <project_vertex>', `#include <project_vertex>
	vWjP = position; vWjTime = uTourRange.y / length( modelMatrix[ 2 ].xyz ) * ${(1 / CLOCK).toFixed(4)}; vWjOut = normalize( normalMatrix * vec3( normalize( position.xy ), 0.0 ) ); vWjEye = normalize( - mvPosition.xyz );`]],
  fragmentHead: `uniform float uTourPresence; varying vec3 vWjP; varying float vWjTime; varying vec3 vWjOut; varying vec3 vWjEye;${NOISE}`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	float wjSide = abs( dot( normalize( vWjOut ), normalize( vWjEye ) ) ), wjTurn = atan( vWjP.y, vWjP.x );
	float wjBreak = wjNoise( vec2( wjTurn * 2.2, vWjP.z * 0.11 + vWjTime * 38.0 ) ) + 0.6 * wjNoise( vec2( wjTurn * 5.0 + 3.0, vWjP.z * 0.3 + vWjTime * 61.0 ) );
	diffuseColor.a *= smoothstep( 0.15, 0.75, wjSide ) * clamp( 0.72 + 0.9 * wjBreak, 0.12, 1.0 );`]] });
// (the water thrown up round the jet's foot: a ragged skirt that stirs)
const SPLASH = Object.freeze({ key: 'wj-splash', fade: true, uniforms: {},
  vertexHead: 'uniform vec2 uTourRange; varying vec3 vWjP; varying float vWjTime;',
  vertex: [['#include <project_vertex>', `#include <project_vertex>
	vWjP = position; vWjTime = uTourRange.y / length( modelMatrix[ 2 ].xyz ) * ${(1 / CLOCK).toFixed(4)};`]],
  fragmentHead: `uniform float uTourPresence; varying vec3 vWjP; varying float vWjTime;${NOISE}`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	float wjFar = length( vWjP.xy ) / 4.8, wjRound = atan( vWjP.y, vWjP.x );
	float wjTorn = wjNoise( vec2( wjRound * 2.6 + 20.0, wjFar * 2.2 - vWjTime * 17.0 ) ) + 0.6 * wjNoise( vec2( wjRound * 6.0 + 50.0, wjFar * 5.0 - vWjTime * 29.0 ) );
	diffuseColor.a *= clamp( 0.95 - 0.75 * wjFar + 1.4 * wjTorn, 0.0, 1.0 ) * ( 1.0 - smoothstep( 0.6, 1.0, wjFar ) );`]] });
// (a clamp's coat, its pad and its bar)
const CLAMPS = Object.freeze({ key: 'wj-clamps', fade: true, uniforms: {}, vertexHead: 'attribute float wjK; varying float vWjK;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvWjK = wjK;']],
  fragmentHead: 'uniform float uTourPresence; varying float vWjK;',
  fragment: [['#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb = vWjK > 1.5 ? vec3( 0.42, 0.42, 0.41 ) : vWjK > 0.5 ? vec3( 0.012 ) : diffuseColor.rgb;'],
    ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\tif ( vWjK > 1.5 ) roughnessFactor = 0.36; else if ( vWjK > 0.5 ) roughnessFactor = 0.75;'],
    ['#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tif ( vWjK > 1.5 ) metalnessFactor = 1.0;'],
    [/\}\s*$/, '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0 ), 1.0 - uTourPresence );\n}\n']] });
const DROPS = 40, DROP_RATE = 130;
function drop() { // a small twenty-sided bead of water, 1 mm across before its own size
  const g = (1 + Math.sqrt(5)) / 2, l = 2 * Math.hypot(1, g), v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((p) => p.map((c) => c / l));
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  return { position: Float32Array.from(v.flat()), index: Uint32Array.from(f.flat()) };
}
// The drops thrown up round the jet: drop n leaves at n / rate seconds if the jet was cutting then, from where it was then.
export function dropsAt(cut, time, matrices, size = 1) {
  let count = 0;
  for (let n = Math.floor(time * DROP_RATE); n > (time - 0.3) * DROP_RATE && count < DROPS; n--) {
    const born = n / DROP_RATE, age = time - born, life = 0.14 + 0.13 * chance(n, 3);
    if (age > life || born < cut.opens || born > cut.closes) continue;
    const then = cut.at(born);
    if (!then.loop || then.together) continue;
    const way = chance(n, 1) * TAU, out = 25 + 85 * chance(n, 2), up = 150 + 260 * chance(n, 4), z = up * age - 0.5 * 3200 * age * age;
    if (z < 0) continue;
    const s = size * (0.45 + 0.75 * chance(n, 5) ** 2) * smooth((life - age) / 0.05), o = 16 * count++;
    matrices.fill(0, o, o + 16);
    matrices[o] = matrices[o + 5] = matrices[o + 10] = s; matrices[o + 15] = 1;
    matrices[o + 12] = then.nozzle[0] + Math.cos(way) * (0.8 + out * age); matrices[o + 13] = then.nozzle[1] + Math.sin(way) * (0.8 + out * age); matrices[o + 14] = z + 0.3;
  }
  return count;
}
