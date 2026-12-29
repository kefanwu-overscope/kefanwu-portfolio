// The FSAE brake rotor cut out of its plate on the waterjet (seven-tours-20261223): its outline as numbers, the cut and the machine from
// the sheet-cutting kit (tools/model-tour/README.md, "The sheet-cutting kit"), and where they stand in the brake's model.
// The outline is V3's (project-model-tour-brake-outline-20270107.js), from which the model is made too. The words beside this picture speak of
// the method, not of one disc. Schematic: the plate's size, its clamps, the order of the cuts and their speed.
import { createSheetCut, createCutParts, slugGeometry, timesTurn, turned } from './project-model-tour-waterjet-20261223.js';
import { waterjetMachine, basinAt } from './project-model-tour-waterjet-machine-20261223.js';
import { ROTOR, rotorRings } from './project-model-tour-brake-outline-20270107.js';
export { ROTOR, rotorRings };

const DEG = Math.PI / 180, TAU = 2 * Math.PI;

// ---- The cut ----
// The plate comes in whole. The first three holes, in front, are cut one by one as the jet goes round them; the other fifty-seven are a time
// lapse: the head goes round the three rows once each, at one speed, and every hole opens as it passes (`lapse`); then the inside with its
// seats, and the rim. (`rapid`: unhurried between two cuts: at a cutter's own pace the head jumps.)
const RINGS = rotorRings(), BORE = RINGS.openings.length,
  row = (first, from, count = 24) => Array.from({ length: count }, (unused, k) => first + (from + k) % 24), OUTER = 36, MIDDLE_ROW = 12, INNER = [5, 0, 1, 2, 3, 4].flatMap((k) => [6 + k, k]); // (the rows as ROTOR.rows has them; the inner one's two halves by their angle)
const FIRST = row(OUTER, 19, 3), ORDER = [...FIRST, ...row(OUTER, 22, 21), ...row(MIDDLE_ROW, 18), ...INNER];
export const CUTTING = Object.freeze({ first: [3.2, 4.7], rest: [4.75, 7.55], inside: [7.6, 9.2], rim: [9.25, 11.3] });
const at = ([from, to], rapid, loops) => ({ loops, from, to, rapid }), some = (from, count) => Array.from({ length: count }, (unused, k) => from + k);
export const SHEET = Object.freeze({ x: Object.freeze([-150, 142]), y: Object.freeze([-126, 126]) });
// (the inside is begun on its right, in front, on the way from the last hole to where the rim begins)
const inside = (() => { const { inner } = RINGS, from = inner.findIndex(([x, y]) => Math.abs(Math.atan2(y, x) / DEG + 48) < 2); return [...inner.slice(from), ...inner.slice(0, from)]; })();
const PLAN = createSheetCut({
  outline: RINGS.outer, openings: [...RINGS.openings.map((ring) => ({ ring, kind: 'hole' })), { ring: inside, kind: 'window' }], thickness: ROTOR.thickness, sheet: SHEET, pierce: 0.02, from: [36, -96],
  order: () => [...ORDER, BORE],
  stages: [at(CUTTING.first, 1.7, some(0, FIRST.length)), at(CUTTING.rest, 2, some(FIRST.length, BORE - FIRST.length)), at(CUTTING.inside, 1.15, [BORE]), at(CUTTING.rim, 0.85, 'outline')],
});
// The time lapse. The kit would send the head round each small hole, two pictures a hole: it would only shake. Here it goes along the rows, from the
// last hole cut by itself to where the inside begins, at one speed between a slow start and a slow end, over hole k's middle when that is half cut. What is
// cut is still one number that only grows, so a seek lands on the same picture from either side.
function lapse(plan, [from, to], first, count) {
  const loops = plan.loops.slice(first, first + count), before = plan.loops[first - 1], ends = [before.to, ...loops.map(({ to: end }) => end)], polarOf = ([x, y]) => [Math.hypot(x, y), Math.atan2(y, x)];
  // stations: [the holes passed (k at hole k's middle), radius, angle], and points along the way between them with their distance
  const stations = [[-0.5, ...polarOf(before.middle[0])], ...loops.map((loop, k) => [k, ...polarOf(loop.centre)]), [count - 0.5, ...polarOf(loops.at(-1).middle[0])]], way = [];
  for (const [k, [passed, r, a]] of stations.entries()) {
    if (k) { const [p0, r0, a0] = way.at(-1).station; let by = a - a0; by -= TAU * Math.round(by / TAU); const end = a0 + by;
      for (let i = 1; i <= 8; i++) { const u = i / 8, e = u * u * (3 - 2 * u), radius = r0 + (r - r0) * e, angle = a0 + by * u, place = [radius * Math.cos(angle), radius * Math.sin(angle)], last = way.at(-1); way.push({ passed: p0 + (passed - p0) * u, place, run: last.run + Math.hypot(place[0] - last.place[0], place[1] - last.place[1]), station: i === 8 ? [passed, r, end] : null }); } } else way.push({ passed, place: [r * Math.cos(a), r * Math.sin(a)], run: 0, station: [passed, r, a] });
  }
  const long = way.at(-1).run, RAMP = 0.08, share = (u) => { const v = 1 / (1 - RAMP); return u < RAMP ? v * u * u / (2 * RAMP) : u > 1 - RAMP ? 1 - v * (1 - u) * (1 - u) / (2 * RAMP) : v * (u - RAMP / 2); };
  const find = (key, value) => { let low = 0, high = way.length - 2; while (low < high) { const m = (low + high + 1) >> 1; if (way[m][key] <= value) low = m; else high = m - 1; } const a = way[low], b = way[low + 1], u = Math.min(1, Math.max(0, (value - a[key]) / Math.max(1e-9, b[key] - a[key]))); return { u, a, b, of: (name) => a[name] + (b[name] - a[name]) * u }; };
  const timeOf = (passed) => { const run = find('passed', passed).of('run') / long; let low = 0, high = 1; for (let i = 0; i < 40; i++) { const m = (low + high) / 2; if (share(m) < run) low = m; else high = m; } return from + (to - from) * high; };
  // (each hole's own share of the cut while the head passes it: the rows' holes are of three sizes)
  const cut = (passed) => { const at = Math.min(count, Math.max(0, passed + 0.5)), k = Math.min(count - 1, Math.floor(at)); return ends[k] + (ends[k + 1] - ends[k]) * (at - k); };
  loops.forEach((loop, k) => { loop.opens = timeOf(k - 0.5); loop.closes = timeOf(k + 0.5); });
  return { ...plan, at(time) {
    if (!(time > from && time < to)) return plan.at(time);
    const here = find('run', long * share((time - from) / (to - from))), passed = here.of('passed'), { a, b, u } = here;
    return { distance: cut(passed), nozzle: a.place.map((v, k) => v + (b.place[k] - v) * u), jet: Math.min(1, (time - from) / 0.05, (to - time) / 0.05), loop: loops[Math.min(count - 1, Math.max(0, Math.round(passed)))] };
  } };
}
export const CUT = lapse(PLAN, CUTTING.rest, FIRST.length, BORE - FIRST.length);
// The machine stands so that what is cut out of the first holes falls between two slats, as most of the others do; nine lie over a slat
// (OVER) and stay on it, and what is cut out of the middle lies on two of them: these stay where they are when the disc is lifted out.
export const MIDDLE = Object.freeze([-6.1, -40]), SLATS = Object.freeze([-120.4, -44.2, 32, 108.2]);
const HALF_SLAT = 1.6, radiusOf = (loop) => Math.hypot(RINGS.openings[loop.index][0][0] - loop.centre[0], RINGS.openings[loop.index][0][1] - loop.centre[1]), over = (loop) => loop.kind === 'hole' && SLATS.some((slat) => Math.abs(slat - loop.centre[0]) < radiusOf(loop) + HALF_SLAT);
export const OVER = Object.freeze(CUT.loops.filter(over).map(({ index }) => index));
export const CLAMPED = Object.freeze([-1, 1].flatMap((side) => [SLATS[0], SLATS[3]].map((x) => Object.freeze({ at: Object.freeze([x, side * 116]), out: Object.freeze([0, side]) }))));
// Iron plate as it comes: the grinder's own tone for a face not yet ground (project-model-tour-brake-rotor-20261223.js, dullFace), so that nothing
// changes when the one disc takes the other's place; its cut edge lighter and matte.
export const PLATE_IRON = Object.freeze({ color: '#5e5f60', roughness: 0.72, metalness: 0.45, grain: Object.freeze([26, 9, 0.02, 0.1]), cloud: 0.22, knee: 0.3, edge: '#a5a5a4' });

const PLAIN_SHADE = Object.freeze({ key: 'brake-cut-shade', fade: true, uniforms: {}, vertexHead: '', vertex: [], fragmentHead: 'uniform float uTourPresence;', fragment: [['#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.a *= uTourPresence;']] });
// options: { mm (source units a millimetre), middle (the disc's middle in the model), upright (a narrow stage), shown(channels) => { bed, bridge, head, near } }
export function rotorCut({ mm, middle, upright = false, shown }) {
  // The tank's own axes: turned by a sixth of a turn, so that its front meets the way the disc looks when it stands alone. The disc has six
  // seats: what is lifted out is the model's own disc in the model's own place.
  const c = Math.cos(60 * DEG), s = Math.sin(60 * DEG), frame = { origin: [middle[0], middle[1], middle[2] + ROTOR.thickness / 2 * mm], x: [c, s, 0], y: [-s, c, 0], z: [0, 0, 1], unit: mm };
  const jet = { standoff: 4, wide: 1.5 }, spray = { size: 1.9, splash: 1.4 }, stays = CUT.loops.filter((loop) => loop.index === BORE || OVER.includes(loop.index));
  for (const loop of stays) loop.slug = false;
  // (its water is pale, not basinAt's dark grey, which going white round the plate looked like a ring of smoke)
  const kit = createCutParts(CUT, { name: 'cut', frame, metal: PLATE_IRON, clock: (pose) => pose.channels.cut, water: { ...basinAt(MIDDLE), tone: '#8b9694', toward: [0, -1] }, jet, spray, clamps: CLAMPED });
  const rooms = upright ? [150, 250] : [170, 300], room = (near) => [2400 + (rooms[0] - 2400) * near ** 0.5, 3600 + (rooms[1] - 3600) * near ** 0.5];
  const machine = waterjetMachine(kit, { middle: MIDDLE, standoff: jet.standoff, file: '../waterjet-20261223/waterjet.glb.gz', head: { start: 100, down: 0.8, away: 180, up: 0.7, park: upright ? [560, 120] : [420, 200], leave: 0.9 },
    shown: ({ channels }) => { const now = shown(channels); return { bed: now.bed, bridge: now.bridge, head: now.head, fade: room(now.near) }; } });
  // What is cut out of the middle and what lies on a slat: the kit's own slugs, let go never.
  const { lift } = CUT.pieces[0];
  // (they stay, so the gap round each stays dark until the disc is lifted from it: for the kit a loop's gap opens to the light when its middle drops)
  // (the bar clamps in a neutral dark grey: the kit's own coat is a violet slate, which other tours still wear)
  const parts = kit.parts.map((part) => (part.name === 'cut-clamps' ? { ...part, material: { ...part.material, color: '#38393a' } } : part.name !== 'cut-piece' ? part : { ...part, build: () => { const closes = stays.map((loop) => loop.closes); for (const loop of stays) loop.closes = lift.from - CUT.drop.after; try { return part.build(); } finally { stays.forEach((loop, k) => { loop.closes = closes[k]; }); } } }));
  const slugs = kit.parts.find((part) => part.name === 'cut-slugs'), CORE = { ...slugs, name: 'cut-core', cast: true, build: () => slugGeometry({ ...CUT, loops: stays.map((loop) => ({ ...loop, slug: true })), drop: { ...CUT.drop, after: 1e5 } }) };
  // The shade in the plate's opening while the disc rises out of it: without it the opening's edge under the disc reads as the disc's own thickness.
  // A flat dark plane as wide as the disc, just over the slats; the middle and the cut-outs that stay lie on top of it.
  const SHADE = Object.freeze({ name: 'cut-shade', shadow: false, renderOrder: 2, material: Object.freeze({ color: '#14181b', basic: true, toneMapped: false, transparent: true, shader: PLAIN_SHADE }),
    build: () => { const ring = RINGS.outer, z = 0.15 - ROTOR.thickness; return { position: Float32Array.from([[0, 0], ...ring].flatMap(([x, y]) => kit.point([x, y, z]))), index: Uint32Array.from(ring.flatMap((unused, k) => [0, k + 1, (k + 1) % ring.length + 1])) }; } });
  const shadeOf = (rise) => 0.72 * Math.min(1, Math.max(0, rise) / 4) * (1 - 0.72 * Math.min(1, Math.max(0, rise) / 26)); // (mm; once there is room to see in, the slats and the water below show)
  // The piece as the model's disc: from the sheet's axes about the disc's middle to the disc's own (axle x, the seat at the top z).
  const lie = [0, Math.SQRT1_2, 0, Math.SQRT1_2]; // (the disc's outboard face up to the disc upright, its outboard face to +x)
  return {
    kit, machine, frame, own: Object.freeze([...parts, SHADE, CORE]), files: machine.file, finish: machine.assets.finish,
    has: (name) => name === 'cut-core' || name === 'cut-shade' || kit.has(name) || machine.has(name), point: kit.point,
    // pose.channels.cut is the clock; `disc`: { quaternion, to } where the model's disc would be, for the piece once it is loose.
    place(name, pose, disc = null) {
      const now = shown(pose.channels), { bed, near, piece } = now;
      if (machine.has(name)) return machine.place(name, pose);
      if (name === 'cut-shade') { const dark = disc ? bed * shadeOf((disc.to[2] - middle[2]) / mm) : 0; return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1], visible: dark > 0.002, opacity: 1, fade: { focus: frame.origin, near: 1e4, far: 2e4, presence: dark } }; }
      const time = pose.channels.cut, stand = kit.place(name === 'cut-core' ? 'cut-slugs' : name, time, { all: bed, piece, fade: room(near), under: machine.jetAt(time), machine: machine.live(pose) });
      if (name !== 'cut-piece' || !disc) return stand;
      const turn = timesTurn(disc.quaternion, lie), q = timesTurn(turn, kit.quaternion), off = turned(q, CUT.middle.map((v) => v * mm));
      return { ...stand, position: disc.to.map((v, k) => v - off[k]), quaternion: q, visible: piece > 0.002 };
    },
  };
}
