// The brake play's road: what is drawn, what stands beside it and what the rules call the road are one and the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../../play/20270204/brake-core.js';
import { CAR_SIZE, CONE_FOOT, CONE_OUT, HALF, KERB, RUNOFF, line, roomBeside } from '../../play/20270204/brake-course.js';
import { LARGER, ROAD, placeOn, roadAt } from '../../play/20270204/race-course.js';

const road = line(), field = B.field(), turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const around = (s) => { const L = B.road().length; return ((s % L) + L) % L; };

test('one width: the painted edges are where the rules end the road, five and a half to six metres apart at true size', () => { assert.equal(HALF, ROAD / 2); assert.equal(HALF, B.OUT); assert.ok(ROAD / LARGER > 5.5 && ROAD / LARGER < 6, `${ROAD}`); });
test('one line: the drawn middle and both edges lie on the rules\' road to a hand\'s width, all the way round', () => {
  let middle = 0, edge = 0, turn = 0, along = 0; const p = {};
  for (let s = 0; s < road.length; s += 1.7) {
    for (const side of [0, HALF, -HALF]) { road.sample(s, side, p); const at = placeOn(p.x, -p.z, s); const miss = Math.abs(at.across - side); if (side) edge = Math.max(edge, miss); else middle = Math.max(middle, miss); if (!side) { let d = Math.abs(at.s - s); d = Math.min(d, B.road().length - d); along = Math.max(along, d); } }
    road.sample(s, 0, p); turn = Math.max(turn, Math.abs(turned(p.heading - roadAt(s).heading - Math.PI / 2)));
  }
  assert.ok(middle < 0.08, `middle ${middle}`); assert.ok(edge < 0.08, `edge ${edge}`); assert.ok(along < 0.6, `along ${along}`); assert.ok(turn < 0.18, `heading ${turn}`); assert.ok(Math.abs(road.length - B.road().length) < 1.5, `${road.length}`);
});
test('the painted driving line is the one the car is steered on', () => { let most = 0; for (let k = 0; k < road.points.length; k += 3) { const s = k * road.step, at = roadAt(s), x = at.lineX - at.x, y = at.lineY - at.y, off = -x * Math.sin(at.heading) + y * Math.cos(at.heading); most = Math.max(most, Math.abs(off - road.drive[k])); } assert.ok(most < 0.12, `${most}`); });
test('cones stand only outside the bends one brakes for, beside the paint, never on the road or on a kerb', () => {
  const bends = B.road().corners.filter((c) => c.pedal); assert.ok(field.cones.length > 30 && field.cones.length < 110, `${field.cones.length}`);
  for (const cone of field.cones) {
    const at = placeOn(cone.x, -cone.z, around(cone.s)); assert.ok(Math.abs(at.across) >= HALF + CONE_FOOT - 0.06 && Math.abs(at.across) < HALF + CONE_OUT + 0.12, `cone at ${cone.s}: ${at.across}`);
    assert.ok(bends.some((c) => { let d = cone.s - c.tip; if (d < -road.length / 2) d += road.length; if (d > road.length / 2) d -= road.length; return (c.hand === 'left' ? -1 : 1) === cone.side && d < 12 && d > c.s - c.tip - 12; }), `cone at ${cone.s} is outside no bend`);
    assert.ok(!field.kerbs.some((k) => k.side === cone.side && cone.s > k.from && cone.s < k.to), `cone at ${cone.s} is on a kerb`);
  }
});
test('the barrier: behind the kerb everywhere, further off outside the bends one brakes for, smooth, and never across another piece of the road', () => {
  const L = road.length, p = {}, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length; for (const side of [1, -1]) { let last = null; for (let s = 0; s < L; s += 1.5) { const room = roomBeside(s, side); assert.ok(room >= HALF + KERB + 1.2 && room <= RUNOFF + 0.01, `${s} ${room}`); if (last !== null) assert.ok(Math.abs(room - last) < 1.1, `a step at ${s}`); last = room; road.sample(s, side * room, p); for (let o = 0; o < L; o += 3) { const away = Math.min(Math.abs(o - s), L - Math.abs(o - s)); if (away < 16) continue; const q = road.sample(o, 0, {}); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > HALF + 0.9, `the barrier at ${s} stands on the road at ${o}`); } } }
  const outside = field.walls.map((w) => roomBeside((w.from + w.to) / 2, w.side)), all = Array.from({ length: 200 }, (_, k) => roomBeside(k / 200 * L, 1)); assert.ok(mean(outside) > mean(all) + 0.8, `${mean(outside)} ${mean(all)}`); assert.equal(field.walls.length, field.zones.length); assert.ok(field.gravel.length <= 6 && field.gravel.every((g) => g.inner > HALF + KERB));
});
test('a car that leaves the road stops beside it, on the side where it left, and in front of the barrier, wherever that happens', () => {
  const good = B.bot(1); let least = Infinity, runs = 0; for (let t = 0; t < 55; t += 1.05) for (const half of [0, 0.35]) {
    const s = B.create({ seed: 3 }); while (!s.done && s.tick < 20000) B.step(s, s.time < t ? good(s) : { hold: half > 0 && (s.tick % 100) < half * 100 }); if (s.ended !== 'off') continue; runs++; for (let k = 0; k < 400; k++) B.step(s, { hold: false }); assert.ok(s.car.speed < 0.6, `still ${s.car.speed}`); assert.ok(s.out * s.across > HALF + 0.3, `left at ${s.distance}, rests ${s.across} m from the middle`);
    const at = placeOn(s.car.x, s.car.y, around(s.s)), turn = Math.abs(turned(s.car.heading - roadAt(around(at.s)).heading)), wide = CAR_SIZE.half * Math.cos(turn) + 1.9 * Math.abs(Math.sin(turn)); least = Math.min(least, roomBeside(at.s, Math.sign(at.across) || 1) - Math.abs(at.across) - wide);
  } assert.ok(runs > 40, `${runs}`); assert.ok(least > 0.1, `${least} m left`);
});
test('before every bend that needs the pedal: three, two, one stripes, then the bars; chevrons on the outside of it', () => {
  const bends = B.road().corners.filter((c) => c.pedal); assert.equal(field.zones.length, bends.length);
  field.zones.forEach((zone, index) => {
    const own = field.boards.filter((b) => b.zone === index); const before = field.zones[index - 1]; if (before && zone.from - before.bend < 12) return assert.equal(own.length, 0, 'no room for a board between two bends of a row'); assert.ok(own.length >= 2); const ahead = own.map((b) => ({ stripes: b.stripes, before: around(zone.from - b.s + 1) - 1 })); for (const a of ahead) for (const b of ahead) if (a.stripes > b.stripes) assert.ok(a.before > b.before, JSON.stringify(ahead));
    assert.ok(ahead.some((b) => b.stripes === 1 && b.before < 6)); const len = around(zone.to - zone.from); assert.ok(len > 3 && len < 60, `zone ${len}`); assert.ok(around(zone.bend - zone.from) < 90);
  });
  for (const c of field.chevrons) { const at = placeOn(c.x, -c.z, around(c.s)); assert.ok(Math.sign(at.across) === (c.hand === 'left' ? -1 : 1), 'a left bend has them on its right'); assert.ok(Math.abs(at.across) > HALF + 0.6); }
});
test('nothing that stands there is in the way of a car on the road: no board or chevron within reach of its wheels', () => { for (const b of [...field.boards, ...field.chevrons]) { const at = placeOn(b.x, -b.z, around(b.s)); assert.ok(Math.abs(at.across) > HALF + CAR_SIZE.half * 0.5, `${b.s} ${at.across}`); } });
test('what is heard: tarmac on a clean lap, the kerb under the outer wheels, grass or gravel beside it; the drive\'s highest note belongs to the end of the dial', async () => {
  const { TOP, ground } = await import('../../play/20270204/brake-sound.js'); assert.ok(Math.abs(B.dial(TOP) - B.DIAL_MOST) < 1e-9); assert.ok(TOP >= B.TOP, 'the car never drives past it');
  const bot = B.bot(1), s = B.create({ seed: 2 }); let loose = 0, kerbs = 0; while (!s.done && s.tick < 20000) { B.step(s, bot(s)); const { kerb, surface } = ground(field, s.s, s.across); loose = Math.max(loose, surface.grass, surface.gravel); if (kerb > 0) kerbs++; } assert.equal(s.ended, 'finished'); assert.equal(loose, 0);
  const one = field.kerbs[3], at = (one.from + one.to) / 2, on = ground(field, at, one.side * (HALF + 0.1)); assert.ok(on.kerb === 1 && on.surface.grass === 0, JSON.stringify(on)); assert.equal(ground(field, at, one.side * (HALF + 5)).kerb, 0);
  const bed = field.gravel[0], out = ground(field, (bed.from + bed.to) / 2, bed.side * (bed.inner + 1)); assert.ok(out.surface.gravel === 1 && out.surface.grass === 0); assert.ok(ground(field, 150, HALF + 4).surface.grass === 1 || ground(field, 150, -HALF - 4).surface.grass === 1);
});
test('the car is electric: no word of an engine, of gears or of its revolutions in this play', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), here = new URL('../../play/20270204/', import.meta.url), files = readdirSync(here).filter((f) => /^(brake|race-(core|course|camera|world|rush|ground|scenery))/.test(f) && f.endsWith('.js')).map((f) => new URL(f, here)); files.push(...['brakeSim', 'race', 'race-rush'].map((f) => new URL(`../studio-play-20270119/${f}.md`, import.meta.url)));
  assert.ok(files.length > 12); for (const f of files) { const found = /\b(engines?|gears?|gearbox|revs|rpm|exhaust|upshift|downshift)\b/i.exec(readFileSync(f, 'utf8')); assert.equal(found?.[0], undefined, `${f.pathname.split('/').at(-1)}: ${found?.[0]}`); }
});
