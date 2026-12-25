// The local patches of the carbon seat in its tour (2026-12-24): ten hand-cut pieces of leftover cloth over the bottom of the pan and the bend up into
// the back, one after every other main ply. What the owner said and what is schematic: tools/carbon-seat-20261223/README.md, "The local patches".
//
// Two places: opened (Patch 01 to 10 of the seat's package, each between its two plies: `openedAt`) and the layup (Laid patch 01 to 10 of the making's
// package: `layupAt` and `patchPlace`, one clock for plies and patches together, `fitPatches` once and `writePatches` before each picture). Lengths in millimetres in the seat's axes, as in the rig; `out` is the way off the mould.
// (its finish file is fetched by `fitPatches`, so that this one can be read without a browser)

// Numbers printed from the generator (patches.py): the ply each follows, its middle in the weave, how far it is turned, where its middle is, the ways out
// of the cloth, across it and along it there, and its outline about its middle before the turn.
export const PATCHES = Object.freeze([
  { after: 1, middle: [0, 172], turn: 4, place: [0.0, -130.3, 12.4], out: [-0.001, 0.198, -0.98], across: [0.998, 0.066, 0.013], along: [-0.073, 0.979, 0.19], outline: [[-108.0, -72.0], [104.0, -78.0], [92.0, 74.0], [-98.0, 70.0]] },
  { after: 3, middle: [-22, 168], turn: -11, place: [-22.7, -134.3, 11.7], out: [-0.008, 0.177, -0.984], across: [0.985, -0.173, -0.027], along: [0.185, 0.971, 0.153], outline: [[-96.0, -60.0], [92.0, -66.0], [97.0, 34.0], [60.0, 66.0], [-90.0, 58.0]] },
  { after: 5, middle: [6, 196], turn: 7, place: [6.2, -107.5, 19.3], out: [0.007, 0.339, -0.941], across: [0.993, 0.106, 0.045], along: [-0.127, 0.919, 0.373], outline: [[-118.0, -42.0], [112.0, -50.0], [96.0, 46.0], [-110.0, 40.0]] },
  { after: 7, middle: [30, 162], turn: 16, place: [30.8, -140.4, 10.9], out: [0.006, 0.162, -0.987], across: [0.967, 0.254, 0.027], along: [-0.265, 0.959, 0.1], outline: [[-84.0, -70.0], [70.0, -76.0], [94.0, 60.0], [-72.0, 74.0]] },
  { after: 9, middle: [-32, 176], turn: -6, place: [-33.1, -126.6, 13.2], out: [-0.012, 0.242, -0.97], across: [0.996, -0.087, -0.02], along: [0.095, 0.97, 0.223], outline: [[-82.0, -68.0], [58.0, -70.0], [84.0, -44.0], [80.0, 66.0], [-86.0, 70.0]] },
  { after: 11, middle: [6, 152], turn: 10, place: [6.1, -150.1, 10.3], out: [0.002, 0.06, -0.998], across: [0.986, 0.167, 0.006], along: [-0.173, 0.985, 0.029], outline: [[-100.0, -34.0], [-74.7, -49.2], [-49.5, -60.0], [-24.3, -66.2], [0.7, -68.0], [25.7, -65.2], [50.5, -58.0], [75.3, -46.2], [100.0, -30.0], [94.0, 42.0], [-92.0, 46.0]] },
  { after: 13, middle: [38, 178], turn: -14, place: [39.3, -124.8, 13.6], out: [0.005, 0.239, -0.971], across: [0.969, -0.24, -0.061], along: [0.263, 0.936, 0.233], outline: [[-80.0, -78.0], [76.0, -70.0], [52.0, 80.0], [-64.0, 74.0]] },
  { after: 15, middle: [-8, 160], turn: 3, place: [-8.2, -142.1, 10.7], out: [-0.004, 0.148, -0.989], across: [0.999, 0.054, 0.004], along: [-0.06, 0.994, 0.09], outline: [[-114.0, -54.0], [108.0, -62.0], [84.0, 60.0], [-92.0, 64.0]] },
  { after: 17, middle: [-30, 184], turn: 22, place: [-31.1, -118.9, 15.2], out: [-0.01, 0.272, -0.962], across: [0.928, 0.356, 0.108], along: [-0.395, 0.879, 0.268], outline: [[-78.0, -70.0], [82.0, -62.0], [74.0, 70.0], [-84.0, 62.0]] },
  { after: 19, middle: [8, 170], turn: -3, place: [8.2, -132.3, 12.0], out: [0.004, 0.208, -0.978], across: [0.999, -0.053, -0.009], along: [0.059, 0.983, 0.173], outline: [[-104.0, -72.0], [94.0, -70.0], [106.0, 68.0], [-100.0, 74.0]] },
]);
export const PATCH_SLOT = 'Carbon twill, one patch', LAID_SLOT = 'Carbon twill, one wet layer';
export const isPatch = (group) => group === 'patches' || group === 'laid patches';
export const patchNames = (laid) => PATCHES.map((unused, k) => `${laid ? 'Laid patch' : 'Patch'} ${String(k + 1).padStart(2, '0')} of ${PATCHES.length}`);

const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (v) => { const u = clamp01(v); return u * u * u * (u * (6 * u - 15) + 10); };
const soft = (a, b, v) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };

// ---- opened: which place in the row of layers a patch has (layers stand at 0 to 19) ----
export const openedAt = (order) => PATCHES[order - 1].after - 0.5;

// ---- opened wide: the first ply, two plies and the other seventeen, far enough apart that the two pieces between them are seen whole ----
// (Evenly opened, the plies stand a few millimetres apart over the pan and hide every piece.) A ply leaves along the release direction, clear of its neighbour's sides, and
// comes round over it: straight up from 200 mm on, where nothing meets. In mm, seat axes, at a share u of the way.
export const wideWay = (u) => { const s = clamp01(u), r = 1 - s, a = 3 * r * r * s, b = 3 * r * s * s, c = s * s * s; return [0, -(a * 165 + b * 150), a * 60 + b * 110 + c * 235]; };
const LEVEL = (order) => (order === 1 ? 2 : order <= PATCHES[1].after ? 1 : 0), OVER = 0.17; // (a piece stays near the ply it lies on)
// The offset from its own place of a layer (1 to 20) or of a piece (`patch`: true), null for a piece that is not shown.
export function wideAt(order, u, patch = false, by = wideWay) {
  if (patch && order > 2) return null;
  const way = by(u), many = patch ? 2 - order + OVER : LEVEL(order);
  return way.map((v) => v * many);
}

// ---- the layup, one clock in seconds: patch 1, plies 2 and 3, patch 2, plies 4 and 5, ... patch 10, ply 20 ----
// How long each patch takes to be laid and to be wetted, then how long after its ply the next one comes, and how long a ply falls. The first is told slowly, by the brush, once;
// after that every round is quicker than the one before.
const ROUNDS = [[0.95, 1.3, 0.42, 0.75], [0.6, 0.34, 0.26, 0.54], [0.48, 0.26, 0.2, 0.44], [0.4, 0.2, 0.16, 0.37], [0.34, 0.17, 0.14, 0.33], [0.32, 0.16, 0.13, 0.31], [0.31, 0.155, 0.125, 0.3], [0.3, 0.15, 0.12, 0.29], [0.29, 0.15, 0.12, 0.28], [0.29, 0.15, 0.12, 0.36]];
const COMES = 0.06, LEAVES = 0.4; // s: a ply is whole after that long (a see-through one looks like a stiff shell of glass); the brush is off to the side after that long
export const BRUSHED = 1;                               // so many patches are wetted by the brush, row by row
const plan = (() => {
  let t = 0; const plies = [], patches = ROUNDS.map(([lay, wet, gap, fall], j) => {
    const start = t, brushed = j < BRUSHED, wets = start + lay * (brushed ? 1 : 0.7), dry = wets + wet, first = dry + (brushed ? LEAVES : 0); // (the brush has to be out of the ply's way)
    plies.push({ order: 2 * j + 2, start: first, fall }); if (j < ROUNDS.length - 1) plies.push({ order: 2 * j + 3, start: first + gap, fall });
    // (the next patch sets out while the ply it goes on to is coming to rest: it stays outside it)
    t = first + gap + fall - (brushed ? 0 : 0.12 * lay);
    return { order: j + 1, start, lay, wets, wet, brushed, covered: first + fall };
  });
  return { patches, plies, end: plies.at(-1).start + plies.at(-1).fall };
})();
export const LAYUP = Object.freeze({ end: plan.end, patches: plan.patches, plies: plan.plies, height: 190, near: 95 });

// ---- laying a piece: from beside, turned a little, down on to one edge, then over like a page ----
// Which edge comes down first (a way in the piece's own coordinates), and where it comes from (mm across and along, and degrees).
const WAYS = [[0, -1], [1, 0], [-1, 0], [0, -1], [0, 1], [1, 0], [0, -1], [-1, 0], [0, 1], [1, 0]], FROM = [[26, 34, -9], [-44, 12, 8], [40, 18, -7], [-18, 30, 6], [22, -26, -6], [-30, -10, 5], [12, 28, -5], [26, 8, 5], [-12, -24, -4], [-20, 14, 4]];
const reach = PATCHES.map(({ outline }, k) => outline.map((p) => p[0] * WAYS[k][0] + p[1] * WAYS[k][1])).map((s) => [Math.min(...s), Math.max(...s)]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---- the brush on the pan: the way of the rows across, one brush wide each ----
// Points of the cloth (mm) at 150, 100, 50 and 0 across, and the way out of it there, at places along the weave (from the generator).
const PAN = [
  [250, [[150.9, -70.5, 60.4], [102.7, -62.5, 48.9], [51.5, -61.4, 47.2], [0, -60.8, 46.2]], [[0.569, 0.511, -0.644], [0.086, 0.632, -0.77], [0.03, 0.607, -0.794], [0, 0.585, -0.811]]],
  [220, [[151.3, -95, 43.3], [103.2, -87.6, 30.8], [51.8, -86.3, 30.1], [0, -86, 29.8]], [[0.603, 0.432, -0.671], [0.077, 0.528, -0.846], [0.009, 0.512, -0.859], [0, 0.495, -0.869]]],
  [190, [[152.6, -122, 29.9], [103.2, -115.2, 17], [51.8, -113.5, 17.1], [0, -113.1, 17.1]], [[0.581, 0.309, -0.753], [0.063, 0.343, -0.937], [0, 0.339, -0.941], [0, 0.336, -0.942]]],
  [160, [[152.8, -151.3, 22.2], [102.1, -144.8, 10.5], [51.2, -142.7, 10.6], [0, -142.1, 10.7]], [[0.518, 0.121, -0.847], [0.037, 0.082, -0.996], [-0.003, 0.085, -0.996], [0, 0.09, -0.996]]],
  [130, [[150.3, -181.2, 19.1], [100.1, -174.8, 10.6], [50, -172.6, 11], [0, -172.1, 10.9]], [[0.405, -0.002, -0.914], [0.019, -0.067, -0.998], [-0.005, -0.079, -0.997], [0, -0.076, -0.997]]],
  [100, [[145.7, -210.5, 17.9], [97.8, -204.3, 12.7], [48.8, -202.5, 13.5], [0, -202.1, 13.4]], [[0.29, -0.009, -0.957], [0.002, -0.055, -0.998], [0, -0.064, -0.998], [0, -0.063, -0.998]]],
  [70, [[139.2, -239.3, 16], [95.3, -233.6, 13.2], [47.9, -232.4, 14.3], [0, -232.5, 14.2]], [[0.216, 0.024, -0.976], [-0.013, 0.021, -1], [-0.001, 0.008, -1], [0, 0.005, -1]]],
];
export function onPan(x, v) {
  const r = Math.min(PAN.length - 1.001, Math.max(0, (250 - v) / 30)), i = Math.floor(r), s = Math.min(2.999, Math.max(0, 3 - Math.abs(x) / 50)), k = Math.floor(s), side = x < 0 ? -1 : 1;
  const at = (which) => [0, 1, 2].map((c) => mix(mix(PAN[i][which][k][c], PAN[i][which][k + 1][c], s - k), mix(PAN[i + 1][which][k][c], PAN[i + 1][which][k + 1][c], s - k), r - i) * (c === 0 ? side : 1));
  const out = at(2), l = Math.hypot(...out);
  return { point: at(1), out: out.map((c) => c / l) };
}
const ROW = 54, ALONG = 0.74; // mm, a brush's width; the share of a row before it turns into the next
const panRows = PATCHES.map(({ middle, turn, outline }) => {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), p = outline.map(([x, y]) => [c * x - s * y + middle[0], s * x + c * y + middle[1]]), low = Math.min(...p.map((q) => q[1])), high = Math.max(...p.map((q) => q[1])), n = Math.ceil((high - low - 6) / ROW);
  return { low, high, n, deep: (high - low) / n, left: Math.min(...p.map((q) => q[0])), right: Math.max(...p.map((q) => q[0])) };
});
// The brush on patch j (from 0) at a share u of its wetting: rows from the top one down, there and back; `front` and `row` are what is wet already.
function brushOn(j, u, from) {
  const { low, high, n, deep, left, right } = panRows[j], working = clamp01(u) * n, r = Math.min(n - 1, Math.floor(working)), along = u >= 1 ? 1 : working - r, way = (r + from) % 2 ? -1 : 1;
  const go = 0.5 - 0.5 * Math.cos(Math.PI * clamp01(along / ALONG)), over = r < n - 1 ? smooth((along - ALONG) / (1 - ALONG)) : 0, middle = 0.5 * (left + right), half = 0.5 * (right - left) - 8, x = middle + way * half * (2 * go - 1), v = high - deep * (r + 0.5 + over);
  // (`side`: how far the handle leans back over its way; from one row to the next it passes through upright)
  const side = way * smooth(Math.min(1, r > 0 ? along / 0.26 : 1, r < n - 1 ? (1 - along) / 0.26 : 1));
  return { ...onPan(x, v), x, way, side, lean: 0.5 + 0.14 * Math.cos(Math.PI * clamp01(along / ALONG)), front: high - deep * r + 5, row: [x + way * 7, way, deep + (r < n - 1 ? 0 : 20)] }; // (the last row goes past the piece's edge)
}

// ---- everything at one moment of the layup's clock ----
// plies(order): { shown, up, landed }. patch: null or { order, away, lay, turn, slide, shown, wet: what the slot's finish takes }. under, settle: how many patches lie under the top
// ply, and how far the last of them shows. brush: null or what the rig's own brush takes (point, out, way, side, lean, shown, wet).
export function layupAt(clock) {
  const t = Math.max(0, clock), plies = (order) => {
    if (order < 2) return { shown: 1, up: 0, landed: true };
    const { start, fall } = plan.plies[order - 2], u = clamp01((t - start) / fall + 1e-9), height = mix(LAYUP.height, 130, clamp01((order - 2) / 12));
    return { shown: u > 1e-6 ? soft(0, COMES / fall, u) : 0, up: height * (1 - u) ** 2 * (1 + 0.6 * u), landed: u >= 1 };
  };
  const k = clock > 0 ? plan.patches.findIndex(({ start, covered }) => t >= start && t < covered) : -1;
  // (the last two parts of a fall: the ply settles over the edges under it)
  const last = plan.patches.filter(({ covered }) => t >= covered - 0.1).length, settle = last ? soft(-0.1, 0.12, t - plan.patches[last - 1].covered) : 0;
  let patch = null, brush = null;
  if (k >= 0) {
    const { order, start, lay, wets, wet, brushed } = plan.patches[k], u = clamp01((t - start) / lay), w = (t - wets) / wet, down = smooth(u / 0.62), over = smooth((u - 0.34) / 0.66), [least, most] = reach[k], rows = panRows[k];
    const at = mix(least + 12, most + 6, over), steep = 0.62 * (1 - smooth((u - 0.8) / 0.2)), drying = brushed ? brushOn(k, w, k) : null;
    const front = brushed ? (w <= 0 ? rows.high + 60 : w >= 1 ? -1e3 : drying.front) : mix(rows.high + 25, rows.low - 25, clamp01(w));
    // (the cloth that fell on to the mould lies up to a millimetre off the first laid layer's place: the first patch stays that much higher until the next ply is on it)
    const above = order === 1 ? 1.5 * clamp01(plies(2).shown ? plies(2).up / 14 : 1) : 0;
    patch = { order, shown: soft(0, 0.3, u), away: LAYUP.near * (1 - down) + above, slide: 1 - down, lay: [...WAYS[k], at, u < 1 ? steep : 0], front, stroke: brushed && w > 0 && w < 1 ? drying.row : null, soak: brushed ? null : clamp01(w) };
    if (brushed) {
      // (it comes in while the last of the piece goes down, and leaves as the next ply sets out)
      const come = (t - (wets - 0.34)) / 0.34, go = (t - (wets + wet)) / LEAVES, on = brushOn(k, clamp01(w), k), lift = come < 1 ? 120 * (1 - smooth(come)) : go > 0 ? 120 * smooth(1.3 * go) : 0;
      // (off to the side its handle points to: over the white beside the work before it fades)
      const aside = go > 0 ? -on.side * 330 * smooth(go) : 0, shown = Math.min(soft(0, 0.6, come), 1 - soft(0.62, 1, go));
      if (shown > 0) brush = { shown, point: on.point.map((c, i) => c + on.out[i] * lift + (i ? 0 : aside)), out: on.out, way: on.way, side: on.side, lean: on.lean, wet: 0.8 };
    }
  }
  return { clock: t, plies, patch, brush, under: last, settle };
}

// Where a laid patch is, for the rig: how far it stands off its place (mm), and its turn about its own middle.
export function patchPlace({ order, away, slide }) {
  const { place, out, across, along, after } = PATCHES[order - 1], [x, y, turn] = FROM[order - 1], a = turn * slide * Math.PI / 180, turned = [out[0] * Math.sin(a / 2), out[1] * Math.sin(a / 2), out[2] * Math.sin(a / 2), Math.cos(a / 2)];
  // (the node's own place is its ply's; the turn goes about the piece's middle, so the origin moves with it)
  const rest = [0, Math.cos(20 * Math.PI / 180), -Math.sin(20 * Math.PI / 180)].map((v) => v * 0.25 * (after - 1)), middle = place.map((v, i) => v + rest[i]), by = middle.map((v, i) => out[i] * away + across[i] * x * slide + along[i] * y * slide);
  const [qx, qy, qz, qw] = turned, p = place, u = 2 * (qy * p[2] - qz * p[1]), v = 2 * (qz * p[0] - qx * p[2]), w = 2 * (qx * p[1] - qy * p[0]), round = [p[0] + qw * u + qy * w - qz * v, p[1] + qw * v + qz * u - qx * w, p[2] + qw * w + qx * v - qy * u];
  return { offset: middle.map((c, i) => c + by[i] - round[i]), quaternion: turned };
}

// ---- what goes into the package's finishes ----
let relief = null;
// Once, as soon as the making's package has been read (its reader's last step).
export async function fitPatches(making) {
  const { installPatchFinish, reliefOf } = await import('./studio-finishes-carbon-patches-20261224.js');
  const slot = (name) => making.materials.find((material) => material.name === name);
  relief ||= reliefOf(PATCHES);
  installPatchFinish(slot(PATCH_SLOT), { lay: true, under: true }); installPatchFinish(slot(LAID_SLOT), { under: true });
}
// Before a picture, with layupAt(clock).
export function writePatches(making, { patch, under, settle }) {
  const one = making.controls(PATCH_SLOT), layer = making.controls(LAID_SLOT);
  if (!relief || !one?.lay || !layer?.under) return;
  const map = relief.at(under);
  layer.under.map.value = map; layer.under.share.value = settle;
  if (!patch) { one.lay.value.set(1, 0, 1e4, 0); return; }
  const { turn, middle, across, along } = PATCHES[patch.order - 1], a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [x, y] = patch.lay;
  one.lay.value.fromArray(patch.lay); one.layAlong.value.set(...across.map((v, i) => v * x + along[i] * y));
  // (what lies under this piece shows through it as well; the front runs down the seat, whatever way the piece lies; a piece without the brush soaks from the wet
  // ply under it, all over at once)
  one.under.map.value = map; one.under.share.value = 1; one.under.turn.value.set(c, s, ...middle);
  one.wet.value.set(-s, -c, -(patch.front - middle[1]), 7); one.soak.value = patch.soak === null ? -1 : soft(0, 1, patch.soak);
  if (patch.stroke) { const [at, way, deep] = patch.stroke; one.stroke.value.set((at - middle[0]), way, deep, 0); } else one.stroke.value.set(0, 1, 0, 0);
}
