// People made of numbers, for the clock of Beat the Cure. One hand for the rules alone (carbon-core.test.mjs) and for the real page (carbon-visitors.cjs), so that both say the same.
// Unlike the core's own bot, who knows at once what happens, a person here sees everything `late` seconds after it is so: the step that has ended, the empty brush, the wrinkle that is gone, the spot that stays gray.
//   person(core, manner)(state) returns { x, v, down, dip }: millimetres as the rules have them; dip: the hand is over the cup and holds it down.
//   pace     mm/s under the brush; moves (nothing in the hand) go 1.4 times as fast     late   s from seeing to doing
//   reads    s for the words of a step met for the first time, a third of it afterwards     aims   mm that it misses by, about one sigma
//   lane     mm from one stroke to the next     varies   how unlike two of its rounds are, share of the pace
// None of these is measured on people: they are the two hands the game is set for.
export const PEOPLE = Object.freeze({
  newcomer: Object.freeze({ pace: 700, late: 0.4, reads: 1.1, aims: 16, lane: 118, varies: 0.12, settles: 0.15 }),
  practised: Object.freeze({ pace: 1150, late: 0.22, reads: 0, aims: 9, lane: 112, varies: 0.05, settles: 0.06 }),
});
export function person(core, manner = {}) {
  const m = { ...PEOPLE.newcomer, ...manner }, { STEP, POT, CELLS, stepOf } = core; let me = null;
  const next = () => (me.rng = (me.rng * 16807) % 2147483647) / 2147483647, off = (size) => size * (next() + next() + next() - 1.5) * 1.15;
  const wide = (v) => { let most = 0; for (let j = -2; j <= 2; j++) most = Math.max(most, CELLS.edge[Math.max(5, Math.min(81, Math.floor((v + 60) / 12) + j))]); return most - 12; };
  const see = (s) => ({ at: s.at, kind: stepOf(s).kind, load: s.brush.load / s.brush.carries, sheet: s.sheet && { x: s.sheet.x, v: s.sheet.v, side: s.sheet.side, let: s.sheet.let }, folds: s.wrinkles.map((w) => ({ x: w.x, v: w.v, dx: w.dx, dv: w.dv, hollow: w.hollow })), on: s.bag.on });
  const wake = (s) => { me = { tick: s.tick, rng: ((s.seed * 7919 + 101) % 2147483646) + 1, x: POT.x, v: POT.v, seen: [], at: -1, wait: 0, todo: [], known: new Set(), swept: false, spot: null }; for (let i = 0; i < 5; i++) next(); me.pace = m.pace * (1 + off(m.varies)); };
  // to do: a place to go to, pressed or not; or a wait; or the cup until the brush looks full
  const go = (x, v, down, k = 1, aim = m.aims) => me.todo.push({ x: x + off(aim), v: v + off(aim), down, pace: me.pace * k }), hold = (seconds, down = false) => me.todo.push({ wait: seconds, down });
  function plan(s, now) {
    const { kind } = now;
    if (kind === 'resin' || kind === 'wet' || kind === 'patches') {
      if (!me.swept && kind !== 'patches') { me.swept = true; let side = me.x < 0 ? -1 : 1; for (let v = 900 - m.lane / 2; v > 40; v -= m.lane, side = -side) { if (v > 900 - m.lane) go(side * wide(v), v, false, 1.4); go(side * wide(v), v, true); go(-side * wide(v), v, true); } return; }
      if (!me.swept) { me.swept = true; for (const side of me.x < 0 ? [-1, 1] : [1, -1]) { go(side * 185, 215, false, 1.4); go(side * 15, 205, true); go(side * 185, 140, true); go(side * 15, 130, true); } return; }
      const dry = core.driest(s, { near: me }); if (!dry) { hold(0.1); return; } // the ring, or what is still gray: looked for, then brushed over and back
      hold(0.6 * m.late); const a = Math.atan2(dry.v - me.v, dry.x - me.x), c = 55 * Math.cos(a), d = 55 * Math.sin(a), far = Math.hypot(dry.x - me.x, dry.v - me.v) > 260; go(dry.x - c, dry.v - d, !far, far ? 1.4 : 1); go(dry.x + c, dry.v + d, true); if (dry.cells > 10) go(dry.x - c, dry.v - d, true); return;
    }
    if (kind === 'cloth' || kind === 'patch') { const p = now.sheet; if (!p || p.let) { hold(0.05); return; } const x = kind === 'cloth' ? 0 : p.side * 100 + p.x, v = kind === 'cloth' ? 640 : 172 + p.v; go(x, v, false, 1.4, 5); hold(0.05); hold(0.05, true); me.todo.push({ drag: p, pace: me.pace }); hold(m.settles, true); hold(m.late + 0.1); return; }
    if (kind === 'smooth') { const w = now.folds.reduce((a, b) => (!a || Math.hypot(b.x - me.x, b.v - me.v) < Math.hypot(a.x - me.x, a.v - me.v) ? b : a), null); if (!w) { hold(0.05); return; }
      go(w.x - 45 * w.dx, w.v - 45 * w.dv, false, 1.4); if (w.hollow) { go(w.x + 55 * w.dx, w.v, true, 0.8); go(w.x - 45 * w.dx, w.v, true, 0.8); go(w.x + 45 * w.dx, w.v, true, 0.8); } else go(w.x + Math.max(70, 225 - Math.abs(w.x)) * w.dx, w.v + Math.max(70, 225 - Math.abs(w.x)) * w.dv, true, 0.9); hold(m.late); return; }
    if (now.on) { hold(0.1); return; } go(0, 70, false, 1.4); hold(0.05); go(0, 900, true, 0.9); hold(0.1);
  }
  return (s) => {
    if (!me || s.tick < me.tick) wake(s); me.tick = s.tick; me.seen.push(see(s)); if (me.seen.length > m.late / STEP + 1) me.seen.shift(); const now = me.seen[0], out = () => ({ x: me.x, v: me.v, down: false, dip: false });
    if (now.at !== me.at) { me.at = now.at; me.todo = []; me.swept = false; me.dips = false; const read = m.reads * (me.known.has(now.kind) ? 0.33 : 1); me.known.add(now.kind); hold(read + 0.03); }
    const brushes = now.kind === 'resin' || now.kind === 'wet' || now.kind === 'patches';
    if (brushes && now.load < 0.05 && !me.dips && !me.todo[0]?.wait) { me.dips = true; me.kept = me.todo.filter((one) => !one.wait).slice(0); me.todo = [{ x: POT.x, v: POT.v, down: false, pace: 1.4 * me.pace }, { cup: true, long: 0 }]; }
    if (!me.todo.length) plan(s, now); const job = me.todo[0]; if (!job) return out();
    if (job.cup) { job.long += STEP; if (now.load > 0.93 || job.long > 1.5) { me.todo = me.kept || []; const to = me.todo[0]; if (to?.down) me.todo.unshift({ x: me.x + 0.75 * (to.x - me.x), v: me.v + 0.75 * (to.v - me.v), down: false, pace: 1.4 * me.pace }); me.dips = false; me.seen = me.seen.slice(-1); return out(); } return { x: me.x, v: me.v, down: false, dip: true }; }
    if (job.wait !== undefined) { job.wait -= STEP; if (job.wait <= 0) me.todo.shift(); return { ...out(), down: Boolean(job.down) }; }
    if (job.drag) { job.x = me.x - job.drag.x + off(m.aims); job.v = me.v - job.drag.v + off(m.aims); job.down = true; job.drag = null; }
    const dx = job.x - me.x, dv = job.v - me.v, far = Math.hypot(dx, dv), go_ = Math.min(far, job.pace * STEP * Math.min(1, 0.35 + far / 60)); if (far > 0) { me.x += (dx / far) * go_; me.v += (dv / far) * go_; } if (far - go_ < (job.down ? 12 : 8)) me.todo.shift(); return { x: me.x, v: me.v, down: job.down, dip: false };
  };
}
// One round by the rules alone: what it came to, and for how long the resin was seen tacky.
export function round(core, manner, { seed = 1, options = {} } = {}) {
  const s = core.create({ seed, options }), hand = person(core, manner); let tacky = null; for (let n = 0; n < 60 * 200 && !s.over; n++) { core.step(s, hand(s)); if (tacky === null && s.sticks) tacky = s.time; }
  return { ...core.result(s), steps: s.at, tacky: tacky === null ? 0 : s.time - tacky, ticks: s.tick };
}
