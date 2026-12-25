// The local patches of the carbon seat in its tour (2026-12-24): ten hand-cut pieces of leftover cloth over the bottom of the pan and the bend up into
// the back, one after every other main ply. What the owner said and what is schematic: tools/carbon-seat-20261223/README.md, "The local patches".
//
// Two places: opened (Patch 01 to 10 of the seat's package, each between its two plies: `openedAt`) and the layup (Laid patch 01 to 10 of the making's
// package, of which it shows one: `layupAt` and `patchPlace`, one clock for plies and patch together, `fitPatches` once and `writePatches` before each picture). Lengths in millimetres in the seat's axes, as in the rig; `out` is the way off the mould.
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
export const PATCH_SLOT = 'Carbon twill, one patch', LAID_SLOTS = ['Carbon twill, one wet layer', 'Carbon twill, the next wet layer']; // (the plies wear these two in turn)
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

// ---- the layup, one clock in seconds: a ply comes down and lies, the next one, a local patch, the ply over it, and so on to ply 20 (2026-12-25) ----
// One thing moves at a time, and each lies before the next sets out. A ply comes down dry, and once it lies the resin runs down it as in the step before. The first three plies and the one piece between two of them are told at a walk; the sixteen after
// them are the same movement again, shorter and lower each time, wet from the start (dry ones would flicker). One piece stands for the ten (opened, further up, all ten have their place).
export const LAID = Object.freeze([2]);                 // which pieces of the table the layup shows
const PLY = 0.95, REST = 0.1, LAY = 1.1, SOAKS = 0.45, FIRST = 0.5, LAST = 0.2, HIGH = 130, LOW = 34, TOP = 1120, FOOT = -160; // s, and mm over its place
const COMES = 0.1; // s: a ply is whole after that long (a see-through one looks like a stiff shell of glass)
const plan = (() => {
  let t = 0; const plies = [], patches = [];
  for (let order = 2; order <= 20; order++) {
    const told = order <= PATCHES[LAID.at(-1) - 1].after + 1, u = told ? 0 : (order - PATCHES[LAID.at(-1) - 1].after - 2) / (20 - PATCHES[LAID.at(-1) - 1].after - 2), fall = told ? PLY : mix(FIRST, LAST, soft(0, 1, Math.sqrt(u)));
    plies.push({ order, start: t, fall, wets: told ? t + fall : null, high: told ? HIGH : mix(90, LOW, Math.sqrt(u)) }); t += fall + (told ? SOAKS + REST : 0);
    const piece = LAID.find((k) => PATCHES[k - 1].after === order); if (!piece) continue;
    patches.push({ order: piece, start: t, lay: LAY, wets: t + LAY, wet: SOAKS, covered: t + LAY + SOAKS + REST + PLY }); t += LAY + SOAKS + REST;
  }
  return { patches, plies, end: t };
})();
export const LAYUP = Object.freeze({ end: plan.end, patches: plan.patches, plies: plan.plies, near: 95 });

// ---- laying a piece: straight down on to one edge, then over like a page ----
// Which edge comes down first (a way in the piece's own coordinates).
const WAYS = [[0, -1], [1, 0], [-1, 0], [0, -1], [0, 1], [1, 0], [0, -1], [-1, 0], [0, 1], [1, 0]];
const reach = PATCHES.map(({ outline }, k) => outline.map((p) => p[0] * WAYS[k][0] + p[1] * WAYS[k][1])).map((s) => [Math.min(...s), Math.max(...s)]);

// ---- everything at one moment of the layup's clock ----
// plies(order): { shown, up, landed }. patch: null or { order, away, lay, shown, soak: how far it has taken up resin }. under, settle: how many of the
// layup's pieces lie under the top ply, and how far the last of them shows.
export function layupAt(clock) {
  const t = Math.max(0, clock), plies = (order) => {
    if (order < 2) return { shown: 1, up: 0, landed: true };
    const { start, fall, high } = plan.plies[order - 2], u = clamp01((t - start) / fall + 1e-9);
    return { shown: u > 1e-6 ? soft(0, COMES / fall, u) : 0, up: high * (1 - u) ** 2 * (1 + 0.6 * u), landed: u >= 1 };
  };
  const k = clock > 0 ? plan.patches.findIndex(({ start, covered }) => t >= start && t < covered) : -1;
  // (the last two parts of a fall: the ply settles over the edges under it)
  const last = plan.patches.filter(({ covered }) => t >= covered - 0.1).length, settle = last ? soft(-0.1, 0.12, t - plan.patches[last - 1].covered) : 0;
  let patch = null;
  if (k >= 0) {
    const { order, start, lay, wets, wet } = plan.patches[k], u = clamp01((t - start) / lay), down = smooth(u / 0.62), over = smooth((u - 0.34) / 0.66), [least, most] = reach[order - 1];
    const at = mix(least + 12, most + 6, over), steep = 0.62 * (1 - smooth((u - 0.8) / 0.2));
    patch = { order, shown: soft(0, 0.2, u), away: LAYUP.near * (1 - down), lay: [...WAYS[order - 1], at, u < 1 ? steep : 0], soak: clamp01((t - wets) / wet) };
  }
  return { clock: t, plies, patch, under: last, settle };
}

// Where a laid patch is, for the rig: how far it stands off its place (mm; the node's own place is its ply's), straight out from the mould.
export function patchPlace({ order, away }) {
  const { out, after } = PATCHES[order - 1];
  return { offset: [0, Math.cos(20 * Math.PI / 180), -Math.sin(20 * Math.PI / 180)].map((v, i) => v * 0.25 * (after - 1) + out[i] * away) };
}

// How far down the seat the resin has come on the ply that came last in one of the two slots (mm along the weave), or null where all of it is wet.
export function frontAt(clock, slot) {
  const ply = plan.plies.findLast(({ order, start }) => (order - 1) % 2 === slot && clock > start);
  return ply?.wets == null || clock >= ply.wets + SOAKS ? null : mix(TOP, FOOT, soft(0, 1, (clock - ply.wets) / SOAKS));
}

// ---- what goes into the package's finishes ----
let relief = null;
// Once, as soon as the making's package has been read (its reader's last step).
export async function fitPatches(making) {
  const { installPatchFinish, reliefOf } = await import('./studio-finishes-carbon-patches-20261224.js');
  const slot = (name) => making.materials.find((material) => material.name === name);
  relief ||= reliefOf(LAID.map((order) => PATCHES[order - 1]));
  installPatchFinish(slot(PATCH_SLOT), { lay: true, under: true }); for (const name of LAID_SLOTS) installPatchFinish(slot(name), { under: true });
}
// Before a picture, with layupAt(clock).
export function writePatches(making, { clock, patch, under, settle }) {
  const one = making.controls(PATCH_SLOT), layers = LAID_SLOTS.map((name) => making.controls(name));
  if (!relief || !one?.lay || !layers.every((layer) => layer?.under)) return;
  const map = relief.at(under);
  layers.forEach((layer, k) => { const front = frontAt(clock, k); layer.under.map.value = map; layer.under.share.value = settle; layer.wet.value.set(0, -1, front === null ? 1e6 : -front, 7); });
  if (!patch) { one.lay.value.set(1, 0, 1e4, 0); return; }
  const { turn, middle, across, along } = PATCHES[patch.order - 1], a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [x, y] = patch.lay;
  one.lay.value.fromArray(patch.lay); one.layAlong.value.set(...across.map((v, i) => v * x + along[i] * y));
  // (what lies under this piece shows through it as well; it soaks from the wet ply under it, all over at once)
  one.under.map.value = map; one.under.share.value = 1; one.under.turn.value.set(c, s, ...middle); one.soak.value = soft(0, 1, patch.soak);
}
