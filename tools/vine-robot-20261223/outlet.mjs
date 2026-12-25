// The round outlet, as the photographs show it (2026-12-24): the black tube runs back over the round collar and is held there by many
// close turns of clear line; a thin clear wrap shows, creased, at the band's foot on the white cone. There is no ring of another colour:
// the CAD's blue one may be a mark, and the owner says the outlet has none. Numbers in, meshes out; parts.mjs is the only reader.
// Millimetres from the collar's mouth along the collar's own axis, out of the robot; r from that axis. The collar stands level (the
// model's X), 1.6 degrees off the normal of the leaning plate it is on.
export const OUTLET_AXIS = Object.freeze([1, 0, 0]); // into the robot
export const OUTLET_MM = Object.freeze({
  mouth: Object.freeze([-1.2473306818008423, 0, 1.319929838180542]), // (source units) the coupler's mouth, on its axis
  collar: 52.5, // the coupler's outside radius (CAD)
  tube: 53.2, // the tube's over it: the trial log's round body, 105 mm across, and its own thickness on the collar
  sleeve: Object.freeze([-38.2, 1.2]), // how far back over the collar it goes, and where the piece that grows out takes over
  band: Object.freeze([-36.6, -0.9]), pitch: 1.62, line: 0.8, // the turns: about two dozen, as counted on a photograph; how far a turn stands off the tube
  foot: 3.8, // the clear wrap's creased edge below the last turn, just clear of the cone where it flares soonest
  tail: 34, hole: 16.4, // the film that runs back through the middle: how far in it is drawn, how wide it is there
});
// The published short tube stands inside the collar's bore, 44.9 mm in radius; on the photographs the tube goes over the collar and is as
// wide as the band. Every place it has, in every sample of its motion, moves out from the outlet's axis by this factor: no new motion file.
export const TUBE_WIDER = +(OUTLET_MM.tube / 44.9).toFixed(4);

const TAU = 2 * Math.PI, clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// A closed skin of revolution, more or less: `rows` go once round its section, each (angle) -> [x, r]; the last joins the first.
// Shaded smooth but for corners sharper than 40 degrees. mm: source units to one.
function skin(rows, columns, mm) {
  const X = OUTLET_AXIS.map((v) => -v), Y = [0, 1, 0], Z = cross(X, Y), R = rows.length, points = [];
  for (const row of rows) for (let k = 0; k < columns; k++) { const a = TAU * k / columns, [x, r] = row(a), y = r * Math.cos(a), z = r * Math.sin(a); points.push([0, 1, 2].map((c) => OUTLET_MM.mouth[c] + mm * (X[c] * x + Y[c] * y + Z[c] * z))); }
  const faces = [];
  for (let j = 0; j < R; j++) for (let k = 0; k < columns; k++) { const a = j * columns + k, b = j * columns + (k + 1) % columns, c = ((j + 1) % R) * columns + k, d = ((j + 1) % R) * columns + (k + 1) % columns; faces.push([a, b, d], [a, d, c]); }
  let volume = 0; for (const [a, b, c] of faces) volume += dot(points[a], cross(points[b], points[c]));
  if (volume < 0) for (const f of faces) f.reverse();
  const flat = faces.map(([a, b, c]) => cross(sub(points[b], points[a]), sub(points[c], points[a]))), unit = flat.map((n) => { const l = Math.hypot(...n) || 1; return n.map((v) => v / l); }), around = points.map(() => []);
  faces.forEach((f, i) => f.forEach((v) => around[v].push(i)));
  const position = [], normal = [], index = [], seen = new Map();
  faces.forEach((f, i) => { for (const v of f) {
    let n = [0, 0, 0]; for (const other of around[v]) if (dot(unit[i], unit[other]) > 0.766) n = n.map((w, c) => w + flat[other][c]);
    const l = Math.hypot(...n) || 1; n = n.map((w) => w / l); const key = `${v}|${n.map((w) => Math.round(w * 1e4)).join()}`;
    if (!seen.has(key)) { seen.set(key, position.length / 3); position.push(...points[v]); normal.push(...n); }
    index.push(seen.get(key));
  } });
  return { position, normal, index };
}

// The tube's end: over the collar as far as the piece that grows out of it, and the film that goes back through the middle, drawn
// together in soft folds and ending in the dark. Two skins, each with its own thickness.
export function tubeEnd(mm) {
  const { sleeve: [back, front], tube, tail, hole } = OUTLET_MM, thin = 0.35, over = (x) => (a) => [x, tube - 0.32 * smooth((x + 3) / 2.4) + 0.12 * Math.sin(5 * a + 1) * smooth((-20 - x) / 14)];
  const inside = (x) => (a) => { const [at, r] = over(x)(a); return [at, r - thin]; };
  const xs = [back, back + 0.6, -30, -20, -10, -4, -2, -0.8, 0.2, front], cuff = skin([...xs.map(over), ...[...xs].reverse().map(inside)], 120, mm);
  const fold = (x, off) => (a) => { const u = clamp01(-x / tail), gather = smooth(u / 0.7); return [x, off + hole * (1 - 0.72 * gather) * (1 + 0.2 * gather * Math.sin(9 * a + 1.4 * Math.sin(2 * a + 0.6)) + 0.07 * gather * Math.sin(17 * a + 2))]; };
  const back_ = Array.from({ length: 12 }, (unused, i) => 0.6 - (tail + 0.6) * i / 11), point = (x) => () => [x, 1e-3];
  return [cuff, skin([...back_.map((x) => fold(x, 0)), point(-tail - 0.4), point(-tail - 1), ...[...back_].reverse().map((x) => fold(x, thin))], 72, mm)];
}

// The band: one skin over the tube, a little uneven as wound line is, and below it the clear wrap's edge, creased, lying toward the cone.
// Its turns are drawn by the slot's finish (studio-finishes-20261223.js `wound`), finer than a mesh or a screen could carry them.
export function clearBand(mm) {
  const { band: [back, front], tube, line, foot } = OUTLET_MM, low = tube - 0.1, top = tube + line, columns = 180;
  const lay = (a) => 0.14 * Math.sin(3 * a + 0.4) + 0.1 * Math.sin(7 * a + 2.2), crease = (a) => 0.55 * Math.sin(13 * a + 1.1 * Math.sin(4 * a)) + 0.4 * Math.sin(29 * a + 2 * Math.sin(3 * a + 1)) + 0.3 * Math.sin(47 * a + 0.7);
  const outside = [[front, low + 0.3], [front - 0.5, top - 0.15], [front - 1.4, top]].map(([x, r]) => (a) => [x + 0.35 * lay(a), r]);
  for (const x of [-8, -14, -20, -26, -32, back + 1.2]) outside.push((a) => [x, top + lay(a) * 0.6]);
  outside.push((a) => [back + 0.3 * lay(a), top - 0.3]);
  for (const u of [0.12, 0.3, 0.5, 0.7, 0.88, 1]) outside.push((a) => { const c = crease(a) * smooth(u / 0.4); return [back - foot * u * (1 + 0.16 * Math.sin(5 * a + 1.7) + 0.08 * Math.sin(11 * a)), tube + 0.35 + 1.1 * u * u + 0.62 * c * u]; });
  const under = [1, 0.5, 0.12].map((u) => (a) => { const [x, r] = outside[outside.length - 1](a), c = crease(a) * smooth(u / 0.4); return [back + (x - back) * u, u === 1 ? r - 0.22 : tube + 0.1 + 1.1 * u * u + 0.62 * c * u]; });
  return skin([...outside, ...under, (a) => [back + 0.3 * lay(a), low], () => [-18, low], (a) => [front + 0.35 * lay(a), low]], columns, mm);
}
