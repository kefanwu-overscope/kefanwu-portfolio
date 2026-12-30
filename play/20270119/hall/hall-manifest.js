// What the hall is made of: reads the manifest that the export writes (assets/play/20270122/hall/manifest.json), and decides without
// drawing anything what is fetched first, what stands there in full and what as a light copy. No THREE, no DOM: see hall-core.test.mjs.
// Axes: the layout's are x across, y into the hall, z up; three.js' point is (x, z, -y).

const bytesOf = (file) => file?.bytes || 0;
export const toThree = ([x, y, z = 0]) => [x, z, -y];

// phone: the files with half as many triangles, where the export has made them (phone.mjs).
export function readManifest(source, base = '', { phone = false } = {}) {
  if (source?.schema !== 'hall-1') throw new Error('Not a hall manifest');
  const at = (file) => (file ? base + file : null), entry = (file, bytes, more = {}) => (file ? { url: at(file), bytes: bytes || 0, ...more } : null), fit = (one) => (phone && one?.phone || one);
  const items = {};
  for (const [id, item] of Object.entries(source.items || {})) items[id] = { id, zone: item.zone, center: item.center, radius: item.radius || 1.5, stand: item.stand || null, front: item.front ?? null, models: item.models || [], near: item.near || 0, far: item.far || 0, sign: item.sign || null };
  const zones = (source.zones || []).map((zone) => {
    const { light } = zone, own = zone.items || [];
    for (const id of own) if (!items[id]) items[id] = { id, zone: zone.id, center: null, radius: 3, stand: null, front: null, models: [], near: 0, far: 0 };
    return {
      id: zone.id, box: zone.box || null, items: own, always: !!zone.always || ['room', 'sign', 'sign-phone'].includes(zone.id), behind: !!zone.behind, // nothing of it is seen from the door
      near: zone.shapes ? { shapes: zone.shapes, bytes: 0 } : entry(fit(zone.bare || zone).file, fit(zone.bare || zone).bytes),
      far: zone.farShapes ? { shapes: zone.farShapes, bytes: 0 } : entry(fit(zone.far?.bare || zone.far)?.file, fit(zone.far?.bare || zone.far)?.bytes),
      // the projects' models, each in a file of its own, so that the first picture fetches only those that are in it.
      // side `far`: the light copy; `near`: the model in the hall's own paints, it stands there with the zone in full.
      loose: (zone.loose || []).map((piece) => ({ item: piece.item, side: piece.side, behind: !!piece.behind, ...entry(fit(piece).file, fit(piece).bytes) })),
      light: light?.file || light?.vertexRange ? { url: at(light.file), small: at(light.small), gain: at(light.gain), bytes: bytesOf(light), smallBytes: light.smallBytes || 0, range: light.range ?? 8, curve: light.curve ?? 3, vertexRange: light.vertexRange ?? light.range ?? 8 } : null,
    };
  });
  const pictures = {};
  for (const [name, p] of Object.entries(source.pictures || {})) pictures[name] = { name, url: at(p.file), small: p.small ? at(p.small) : '', bytes: p.bytes || 0, power: p.power ?? 0, gamma: p.gamma ?? 1, sat: p.sat ?? 1, own: p.own ?? 0 };
  const { sheen = null } = source; // what the ceiling mirrors: small plans side by side, see sheen.py
  const touch = source.touch && Object.fromEntries(Object.entries(source.touch).map(([name, t]) => [name, { url: at(t.file), bytes: t.bytes }]));
  return { touch, sheen: sheen && { ...sheen, url: at(sheen.file), upright: at(sheen.upright) }, made: source.made || '', scene: source.scene || '', palette: (source.palette || []).map((row) => ({ ...row, cast: row.cast ?? (+/'cast', ([\d.]+)/.exec(row.name || '')?.[1] || 0) })), zones, items, pictures, probes: source.probes || [], standIn: !!source.standIn };
}

// ---- the hall as plain boxes, in the same form, until (or if ever) there is no export
const ROW = { floor: 0, wall: 1, ceiling: 2, dark: 3, white: 4, tube: 5 };
export function standInManifest(layout) {
  const { x: [x0, x1], y: [y0, y1], height } = layout.room, mid = [(x0 + x1) / 2, (y0 + y1) / 2], wide = x1 - x0, deep = y1 - y0;
  const box = (center, size, row, turn = 0) => ({ center: toThree(center), size: [size[0], size[2], size[1]], turn, row });
  const palette = [
    { name: 'floor', color: [0.10, 0.108, 0.13], rough: 0.13, coat: 0.4 }, { name: 'wall', color: [0.07, 0.077, 0.098], rough: 0.45, coat: 0.2 }, { name: 'ceiling', color: [0.028, 0.031, 0.044], rough: 0.6 },
    { name: 'dark', color: [0.035, 0.038, 0.046], rough: 0.4, coat: 0.4 }, { name: 'white', color: [0.80, 0.81, 0.83], rough: 0.16, coat: 0.8 }, { name: 'tube', kind: 'neon', color: [0, 0.52, 1], see: 1.7 },
  ].map((row) => ({ kind: 'paint', metal: 0, coat: 0, see: 0, ...row }));
  const paints = { game: [[0.76, 0.014, 0.004], [0, 0.40, 0.74], [1, 0.53, 0.002], [0.12, 0.60, 0.008], [0, 0.16, 0.72], [1, 0.13, 0.001]] };
  const zones = [
    { id: 'room', shapes: { 'room-floor:floor': [box([...mid, -0.05], [wide, deep, 0.1], ROW.floor)], 'room-walls:paint': [box([x0 - 0.05, mid[1], height / 2], [0.1, deep, height], ROW.wall), box([x1 + 0.05, mid[1], height / 2], [0.1, deep, height], ROW.wall), box([mid[0], y0 - 0.05, height / 2], [wide, 0.1, height], ROW.wall), box([mid[0], y1 + 0.05, height / 2], [wide, 0.1, height], ROW.wall)], 'room-ceiling:paint': [box([...mid, height + 0.05], [wide, deep, 0.1], ROW.ceiling)] } },
    { id: 'sign', shapes: { 'sign-wide:paint': [box(layout.sign.position, [layout.sign.size[0], 0.12, layout.sign.size[1]], ROW.dark), box([layout.sign.position[0], layout.sign.position[1], layout.sign.position[2] + layout.sign.size[1] / 2], [layout.sign.size[0], 0.04, 0.04], ROW.tube)] } },
  ], items = {};
  layout.items.forEach((item, i) => {
    const row = palette.length, [x, y] = item.box?.center || item.position, { width = 1.5, depth = 1, turn = 0 } = item.box || {}, h = item.height || 1.5;
    palette.push({ name: item.id, kind: 'paint', color: paints.game[i % 6], rough: 0.16, metal: 0, coat: 0.8, see: 0 });
    const shapes = [box([x, y, h * 0.2], [width, depth, h * 0.4], row, turn), box([x, y, h * 0.7], [width * 0.9, Math.min(depth, 0.5), h * 0.6], ROW.white, turn)];
    let zone = zones.find((z) => z.id === item.zone); if (!zone) zones.push(zone = { id: item.zone, box: layout.zones.find((z) => z.id === item.zone)?.box, items: [], shapes: {}, farShapes: {} });
    zone.items.push(item.id); zone.shapes[`${item.id}:paint`] = shapes; zone.farShapes[item.id] = shapes;
    items[item.id] = { zone: item.zone, center: toThree([x, y, h / 2]), radius: Math.hypot(width, depth, h) / 2, near: 24, far: 24, models: [] };
  });
  return { schema: 'hall-1', standIn: true, palette, zones, items, pictures: {} };
}

// ---- what comes when
const gap = (box, [x, , z]) => { const y = -z; return box ? Math.hypot(Math.max(box[0] - x, 0, x - box[2]), Math.max(box[1] - y, 0, y - box[3])) : 0; };
// Zones by nearness to where the visitor stands (three.js point); one that lies behind the back counts as 4 m farther.
export function zoneOrder(zones, position, forward = null) {
  const reach = (zone) => {
    if (zone.always || !zone.box) return -1; const d = gap(zone.box, position); if (!forward || d === 0) return d;
    const to = [(zone.box[0] + zone.box[2]) / 2 - position[0], -(zone.box[1] + zone.box[3]) / 2 - position[2]], length = Math.hypot(...to) || 1;
    return d + ((to[0] * forward[0] + to[1] * forward[2]) / length < 0 ? 4 : 0);
  };
  return zones.map((zone, i) => ({ zone, i, d: reach(zone) })).sort((a, b) => a.d - b.d || a.i - b.i).map(({ zone, d }) => ({ zone, distance: Math.max(d, 0) }));
}
// Which models the picture cannot do without: those in view, and of two forms of one only the better. `full`: the zone stands there in full.
export function piecesFor(zone, full, shown) {
  const own = new Set(full ? zone.loose.filter((piece) => piece.side === 'near').map((piece) => piece.item) : []);
  return zone.loose.filter(({ item, side }) => shown(item) && (side === 'near' ? full : !own.has(item)));
}
// Which zones stand there in full. `near` metres to come in, a good deal more to go out again, so nobody sees a change to and fro;
// a zone is never let go while any of it is in the picture (`seen`).
export function zonesInFull(order, { near, slack = 2.5, held = new Set(), seen = new Set() }) {
  const full = new Set();
  for (const { zone, distance } of order) if (zone.always || distance <= near || held.has(zone.id) && (distance <= near + slack || seen.has(zone.id))) full.add(zone.id);
  return full;
}

// The lamps that light an exhibit most, strongest first (rows of hall-lamps.js; center: three.js point).
export function lampsFor(rows, center, most = 4) {
  if (!center) return [];
  return rows.map(([x, y, z, u, v, w, size, watts, spread, ...color]) => {
    const to = [center[0] - x, center[1] - y, center[2] - z], d = Math.hypot(...to) || 1e-3, face = Math.max(0, (to[0] * u + to[1] * v + to[2] * w) / d);
    return { at: [x, y, z], to: [u, v, w], size, watts, spread, color, score: watts * face / (d * d * (1 - Math.cos(spread / 2))) };
  }).filter((lamp) => lamp.score > 0).sort((a, b) => b.score - a.score).slice(0, most);
}
// More than this device should draw (`guest` triangles, a model without a number counts as 150,000) or fetch (`load` bytes, a file used twice counts once)?
// Then its light copy stands there for good.
export function tooHeavy({ models }, { guest = Infinity, load = Infinity } = {}) {
  const files = new Map(models.map((model) => [model.src, model.bytes || 0]));
  return models.reduce((n, model) => n + (model.triangles ?? 150e3), 0) > guest || [...files.values()].reduce((n, bytes) => n + bytes, 0) > load;
}
// Is a project's own model (many drawings) worth it from here, or does its light copy do? `reach` metres from its place; what stands in a
// case with a closed back is not drawn for somebody behind it. `held`: it is shown now, so it stays a little longer.
export function guestShown(item, position, { reach, held = false }) {
  if (!item.center) return false; const [x, , z] = item.center, dx = position[0] - x, dz = position[2] - z; if (Math.hypot(dx, dz) - item.radius > reach + (held ? 0.8 : 0)) return false;
  if (item.front === null) return true; const turn = item.front * Math.PI / 180; return dx * Math.sin(turn) + dz * Math.cos(turn) > (held ? -0.6 : -0.3); // turn 0 looks to the door, which is +z here
}
