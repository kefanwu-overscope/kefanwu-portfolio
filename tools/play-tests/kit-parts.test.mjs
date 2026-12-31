// The pieces of the kit guitar: the written numbers against the published package, both benches, and every way in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readKit, apart } from '../studio-play-20270119/kit-pack.mjs';
import { carry } from '../studio-play-20270119/kit-clear.mjs';
import * as P from '../../play/20270203/kit-parts.js';
const { parts } = readKit(), near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} for ${b}`);
const reach = (names) => { const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; for (const name of names) for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], parts.get(name).low[k]); high[k] = Math.max(high[k], parts.get(name).high[k]); } return { low, high }; };

test('every visible part of the package belongs to exactly one piece, packet, lead or string', () => {
  const seen = new Map(), use = (name) => { assert.ok(parts.has(name), `no part ${name}`); seen.set(name, (seen.get(name) || 0) + 1); }; P.FIXED.forEach(use); P.IDS.forEach((id) => P.PIECES[id].nodes.forEach(use));
  for (const l of P.LETTERS) P.PACKETS[l].at.forEach((unused, k) => { use(P.nodeOf(l, k)); if (P.PACKETS[l].coil) use(P.PACKETS[l].coil + k); }); for (const id of P.LEAD_IDS) [...P.LEADS[id].nodes, ...P.LEADS[id].socket].forEach(use); for (let k = 1; k <= 6; k++) use(`string_${k}`);
  for (const part of parts.values()) assert.equal(seen.get(part.name) || 0, part.hidden ? 0 : 1, part.name); for (const l of P.LETTERS) for (const what of P.BAG.parts) assert.ok(parts.has(`bag${P.PACKETS[l].bag}_${what}`));
  const left = [...parts.values()].filter((p) => p.hidden && !/^bag/.test(p.name)); assert.deepEqual([...new Set(left.map((p) => p.group))].sort(), [...P.WORKSHOP].sort());
});
test('outlines, holes, plugs, posts and keys are where the package has them', () => {
  for (const id of P.IDS) { const { low, high } = reach(P.PIECES[id].nodes), box = P.PIECES[id].box; [low[0], low[1], high[0], high[1]].forEach((v, k) => near(box[k], v, 0.15, `${id} ${k}`)); near(P.PIECES[id].low, low[2], 0.1, `${id} low`); }
  for (const l of P.LETTERS) P.PACKETS[l].at.forEach(([x, y], k) => { const part = parts.get(P.nodeOf(l, k)); near(x, (part.low[0] + part.high[0]) / 2, 0.1, `${l}${k} x`); near(y, (part.low[1] + part.high[1]) / 2, 0.1, `${l}${k} y`); near(P.PACKETS[l].long, part.high[2] - part.low[2], 0.1, `${l}${k} long`); near(P.PACKETS[l].head, part.high[2], 0.1, `${l}${k} head`); });
  for (const id of P.LEAD_IDS) { const plug = parts.get(P.LEADS[id].nodes[2]), socket = parts.get(P.LEADS[id].socket[0]), [x, y, z] = P.LEADS[id].mouth; near(x + P.PUSH, plug.high[0], 0.1, `${id} nose`); near(y, (plug.low[1] + plug.high[1]) / 2, 0.1, `${id} y`); near(z, (plug.low[2] + plug.high[2]) / 2, 0.1, `${id} z`); assert.ok(socket.low[0] - plug.high[0] < 0.2, `${id} meets its socket`); near(P.PLUG, plug.high[0] - plug.low[0], 0.1, 'plug'); }
  assert.equal(parts.get('front_lead_hot').material, parts.get('rear_lead_hot').material); assert.notEqual(parts.get('jack_lead_hot').material, parts.get('rear_lead_hot').material); assert.equal(P.LEADS.front.colour, P.LEADS.rear.colour); assert.notEqual(P.LEADS.jack.colour, P.LEADS.rear.colour);
  const posts = apart(parts.get('posts')); assert.equal(posts.length, 12); P.POSTS.forEach(([x, y], k) => { near(x, posts[2 * k].middle[0], 0.1, `post ${k}`); near(y, posts[2 * k].middle[1], 0.1, `post ${k}`); });
  const keys = apart(parts.get('keys')); assert.equal(keys.length, 18); P.KEYS.forEach(([x, y], k) => { const own = keys.filter((one) => Math.abs(one.middle[0] - x) < 1); assert.equal(own.length, 3, `key ${k}`); near(y, Math.max(...own.map((one) => one.middle[1])), 0.4, `button ${k}`); });
  for (let k = 0; k < 6; k++) { const { low, high } = reach([`string_${k + 1}`]); assert.ok(P.SADDLE[k][1] > low[1] && P.SADDLE[k][1] < high[1] + 0.2, `string ${k + 1} over its saddle`); near(high[0] - 3.6, P.POSTS[k][0], 0.6, `string ${k + 1} ends at its post`); }
});
test('half a turn is a seat only for what looks the same after half a turn', () => {
  for (const id of P.IDS) { const [cx, cy] = P.middle(id), all = P.PIECES[id].nodes.flatMap((name) => { const p = parts.get(name).points, out = []; for (let i = 0; i < p.length; i += 3) out.push([p[i], p[i + 1], p[i + 2]]); return out; }), grid = new Map(); for (const v of all) { const key = v.map((x) => Math.round(x / 3)).join(); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(v); }
    let worst = 0; for (let i = 0; i < all.length; i += 7) { const v = [2 * cx - all[i][0], 2 * cy - all[i][1], all[i][2]], c = v.map((x) => Math.round(x / 3)); let least = 3; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) for (const w of grid.get([c[0] + a, c[1] + b, c[2] + d].join()) || []) least = Math.min(least, Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2])); worst = Math.max(worst, least); }
    assert.equal(P.PIECES[id].half, worst < 0.6, `${id}: ${worst.toFixed(2)} mm after half a turn`); }
});
test('nothing on either bench lies on something else, and all of it is in the picture', () => {
  for (const [layout, b] of Object.entries(P.BENCHES)) {
    const look = P.LOOKS[layout].bench.box, tall = layout === 'tall', all = [['guitar', [-33, -106, 213, 67]]], add = (name, at, [w, h]) => all.push([name, [at[0] - w / 2, at[1] - h / 2, at[0] + w / 2, at[1] + h / 2]]);
    const most = (ids, turns) => { const s = ids.flatMap((id) => turns.map((t) => P.sizeOf(id, t))); return [Math.max(...s.map((x) => x[0])), Math.max(...s.map((x) => x[1]))]; };
    add('guard', b.guard.at, P.sizeOf('guard')); add('neck', b.neck.at, P.sizeOf('neck')); b.small.forEach((at, i) => add(`small ${i}`, at, most(P.SMALL, [0, 1, 2, 3]))); b.long.forEach((at, i) => add(`long ${i}`, at, most(P.LONG, b.longTurns))); b.packets.forEach((at, i) => add(`packet ${i}`, at, tall ? [72.8, 54.8] : [54.8, 72.8])); add('coil', b.coil, [84, 84]); add('driver', b.driver, tall ? [22, 150] : [150, 22]);
    for (const [name, r] of all) assert.ok(r[0] >= look[0] && r[1] >= look[1] && r[2] <= look[2] && r[3] <= look[3], `${layout}: ${name} is outside`);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const [a, x] = all[i], [c, y] = all[j], gap = Math.max(Math.max(x[0], y[0]) - Math.min(x[2], y[2]), Math.max(x[1], y[1]) - Math.min(x[3], y[3])); assert.ok(gap >= 4, `${layout}: ${a} and ${c}, ${gap.toFixed(1)} mm`); }
    for (let seed = 1; seed < 60; seed++) { const d = P.deal(layout, seed); assert.equal(Object.keys(d.pieces).length, P.IDS.length); assert.equal(new Set(Object.values(d.packets).map(String)).size, 7); assert.deepEqual(P.deal(layout, seed), d); }
  }
});
test('every piece goes its way in without cutting anything, and never under the bench', () => {
  const lines = carry(2); assert.ok(lines.length > 35); for (const { who, cut, floor } of lines) { assert.deepEqual(cut, [], `${who} cuts`); assert.ok(floor > -0.05, `${who}: ${floor} mm`); }
});
