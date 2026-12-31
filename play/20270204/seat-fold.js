// HOT SEAT: how a sheet stands when some of its lines are bent, and what it meets in the press brake. Plain numbers (millimetres, radians); no picture, no clock.
//
// A part is a tree of flat panels. A bend unrolls about its own axis on the sheet's middle, whose length it does not change, exactly as in the published folding sheet (seat-sheet-20261224.js at the site's root; a test
// compares the two): so a fold is exact at any amount and in any order.
//   panels  { name: { ring: [[u, v], ...], holes: [[u, v, r], ...], windows: [ring, ...] } }     in the flat blank
//   bends   [{ name, of, at, along, on, long, far: [a, b], degrees, way, width }]                each after its parent; way: 1 closes toward the good face, -1 away from it
// In the brake: a runs along the line, s square to it, z up; the punch comes from above and the line's middle lies on the die at s 0, z 0. Both sides rise by half the angle.
export const BRAKE = Object.freeze({
  end: 18, //                                  the tools stop so far short of the line's two ends
  tip: 0.6, slope: 0.6, punch: 8, high: 205, // the punch: half as wide as this, and so high above the sheet up to the ram
  ram: 45, die: 14, deep: 110, bed: 45, //      half widths of ram, die and bed; the die's height. Ram and bed are longer than any part
});
const ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]], RAD = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const put = ([x, y, z, o], a, b, c) => [0, 1, 2].map((k) => o[k] + x[k] * a + y[k] * b + z[k] * c), turned = ([x, y, z], a, b, c) => [0, 1, 2].map((k) => x[k] * a + y[k] * b + z[k] * c);
export const rolled = (width, tilt) => (Math.abs(tilt) < 1e-7 ? [width, 0.5 * width * tilt] : [width * Math.sin(tilt) / tilt, width * (1 - Math.cos(tilt)) / tilt]);

// Every panel's place [ways of u, v and the good face, origin]; amounts: { bend: 0 flat ... 1 as drawn, below 0 bent the wrong way }.
export function places(part, amounts) {
  const chain = new Map([[part.base, ID]]);
  for (const bend of part.bends) {
    const from = chain.get(bend.of), along = turned(from, ...bend.along, 0), on = turned(from, ...bend.on, 0), up = from[2].map((v) => v * bend.way), tilt = (amounts[bend.name] || 0) * bend.degrees * RAD;
    const [far, high] = rolled(bend.width, tilt), c = Math.cos(tilt), n = Math.sin(tilt), start = put(from, ...bend.at, 0), on2 = on.map((v, k) => v * c + up[k] * n), up2 = up.map((v, k) => v * c - on[k] * n);
    const x = along.map((v, k) => v * bend.along[0] + on2[k] * bend.on[0]), y = along.map((v, k) => v * bend.along[1] + on2[k] * bend.on[1]), z = up2.map((v) => v * bend.way), flat = [bend.at[0] + bend.on[0] * bend.width, bend.at[1] + bend.on[1] * bend.width];
    chain.set(bend.name, [x, y, z, start.map((v, k) => v + on[k] * far + up[k] * high - x[k] * flat[0] - y[k] * flat[1])]);
  }
  return chain;
}
// The frame of a line in the brake, in the part's own space: its origin (the middle of the roll) and the ways a, s and z. face: 1 the good side is up, -1 it lies on the die.
export function seatOf(part, amounts, bend, face, chain = places(part, amounts)) {
  const from = chain.get(bend.of), tilt = Math.abs((amounts[bend.name] || 0) * bend.degrees * RAD) / 2, A = turned(from, ...bend.along, 0), O = turned(from, ...bend.on, 0), U = from[2].map((v) => v * face), [far, high] = rolled(bend.width / 2, tilt), c = Math.cos(tilt), n = Math.sin(tilt);
  const start = put(from, bend.at[0] + bend.along[0] * bend.long / 2, bend.at[1] + bend.along[1] * bend.long / 2, 0);
  return { a: A, s: O.map((v, k) => v * c + U[k] * n), z: U.map((v, k) => v * c - O[k] * n), o: start.map((v, k) => v + O[k] * far + U[k] * high) };
}

/* ---------- what a panel is, for asking whether it meets anything ---------- */
const inside = (ring, x, y) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) odd = !odd; } return odd; };
const KEEP = new WeakMap();
export function solid(part) { // points over each panel, its border in few straight pieces, and which bend stands before which
  if (KEEP.has(part)) return KEEP.get(part); const made = { points: new Map(), rings: new Map(), above: new Map() };
  for (const [name, { ring, windows = [] }] of Object.entries(part.panels)) {
    const list = [], us = ring.map((p) => p[0]), vs = ring.map((p) => p[1]), open = (u, v) => windows.some((w) => inside(w, u, v));
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); for (let k = 0; k < n; k++) list.push(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n); });
    for (let u = Math.min(...us) + 5; u < Math.max(...us); u += 11) for (let v = Math.min(...vs) + 5; v < Math.max(...vs); v += 11) if (inside(ring, u, v) && !open(u, v)) list.push(u, v);
    made.points.set(name, Float64Array.from(list));
    const few = []; for (const p of ring) if (!few.length || Math.hypot(p[0] - few.at(-1)[0], p[1] - few.at(-1)[1]) > 7) few.push(p); made.rings.set(name, few);
  }
  for (const bend of part.bends) made.above.set(bend.name, [bend.name, ...(made.above.get(bend.of) || [])]);
  KEEP.set(part, made); return made;
}

// What is met first while `bend` closes from amount `from` to `to` (1: as drawn), the lines in `done` standing as they are. null: nothing.
// { panel, what: 'punch' | 'ram' | 'die' | 'bed' | 'sheet', amount, other, at: [a, s, z] }
export function meets(part, done, bend, face, { from = 0, to = 1.08, steps = 14, tool = BRAKE } = {}) {
  const { points, rings, above } = solid(part), half = bend.long / 2, reach = half - Math.min(tool.end, bend.long * 0.12), moving = (name) => name === bend.name || above.get(name)?.includes(bend.name);
  const sign = face * bend.way;
  for (let k = 0; k <= steps; k++) {
    const amount = from + (to - from) * k / steps, amounts = { ...done, [bend.name]: amount * sign }, chain = places(part, amounts), seat = seatOf(part, amounts, bend, face, chain), here = new Map();
    for (const [name, [x, y, , o]] of chain) {
      const d = o.map((v, i) => v - seat.o[i]), row = [seat.a, seat.s, seat.z].map((w) => [dot(x, w), dot(y, w), dot(d, w)]), list = points.get(name); here.set(name, row);
      for (let i = 0; i < list.length; i += 2) {
        const u = list[i], v = list[i + 1], z = row[2][0] * u + row[2][1] * v + row[2][2]; if (z < 6 && z > -6) continue;
        const s = row[1][0] * u + row[1][1] * v + row[1][2], h = s < 0 ? -s : s; if (h > 60) continue; const a = row[0][0] * u + row[0][1] * v + row[0][2]; let what = null;
        if (z > 0) { if (z < tool.high) { if (a > -reach && a < reach && h < Math.min(tool.punch, tool.tip + tool.slope * z)) what = 'punch'; } else if (h < tool.ram) what = 'ram'; }
        else if (z > -tool.deep) { if (a > -reach && a < reach && h < tool.die) what = 'die'; } else if (h < tool.bed) what = 'bed';
        if (what) return { panel: name, what, amount, at: [a, s, z] };
      }
    }
    // sheet against sheet: a border of the one goes through the other. Only what stands on different sides of the line can come nearer.
    const names = [...chain.keys()], one = names.filter(moving), two = names.filter((n) => !moving(n) && n !== bend.of);
    for (const m of one) for (const n of two) { if (part.touch?.some(([p, q]) => (p === m && q === n) || (p === n && q === m))) continue; const hit = crosses(rings.get(m), here.get(m), rings.get(n), here.get(n)) || crosses(rings.get(n), here.get(n), rings.get(m), here.get(m)); if (hit) return { panel: n, other: m, what: 'sheet', amount, at: hit }; }
    if (one.length > 1) for (const m of one.slice(1)) { const hit = crosses(rings.get(m), here.get(m), rings.get(bend.of), here.get(bend.of)) || crosses(rings.get(bend.of), here.get(bend.of), rings.get(m), here.get(m)); if (hit) return { panel: m, other: bend.of, what: 'sheet', amount, at: hit }; }
  }
  return null;
}
// a straight piece of one border through the face of the other, clearly inside it
function crosses(ring, A, other, B) {
  const nx = B[1][0] * B[2][1] - B[2][0] * B[1][1], ny = B[2][0] * B[0][1] - B[0][0] * B[2][1], nz = B[0][0] * B[1][1] - B[1][0] * B[0][1], at = (p) => [0, 1, 2].map((k) => A[k][0] * p[0] + A[k][1] * p[1] + A[k][2]), off = (p) => (p[0] - B[0][2]) * nx + (p[1] - B[1][2]) * ny + (p[2] - B[2][2]) * nz;
  let q = at(ring.at(-1)), dq = off(q);
  for (const point of ring) {
    const p = at(point), dp = off(p);
    if ((dp > 1.5 && dq < -1.5) || (dp < -1.5 && dq > 1.5)) {
      const t = dq / (dq - dp), x = q.map((v, k) => v + (p[k] - v) * t), d = [x[0] - B[0][2], x[1] - B[1][2], x[2] - B[2][2]], u = d[0] * B[0][0] + d[1] * B[1][0] + d[2] * B[2][0], v = d[0] * B[0][1] + d[1] * B[1][1] + d[2] * B[2][1];
      if (inside(other, u, v) && [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([i, j]) => inside(other, u + i, v + j))) return x;
    }
    q = p; dq = dp;
  }
  return null;
}
