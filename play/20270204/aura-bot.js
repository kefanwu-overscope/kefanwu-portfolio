// HEAVY DUTY (aura): who drives when nobody does. bot(skill): the game's own player behind the start screen, with a wheel that can stand anywhere. person({ ... }): a player with a keyboard and a human's faults, for the tests and the films:
// keys are down or up, no press is shorter than 60 ms, what is seen is answered 0.22 s later, and every press is up to a tenth too long or too short.
import { GATES, LOADS_AT, gateAt, wayTo } from './aura-course.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

// what somebody who knows the works would like to do now: how much to turn (-1 to 1) and how fast to go
function wish(state, mind, { careful = 1, brave = 1, sees = 1 }) {
  const loaded = state.phase === 'haul' || state.phase === 'give' || state.phase === 'spill', goal = LOADS_AT(state.leg, loaded), key = `${goal}${loaded}`; if (!goal) return { turn: 0, pace: 0 };
  if (mind.key !== key || state.time - mind.at > 1.2 || state.time < mind.at) { mind.key = key; mind.at = state.time; mind.way = wayTo(goal, state.x, state.z, loaded); mind.k = 0; }
  const way = mind.way, pace = Math.hypot(state.vx, state.vz), load = state.carried, tips = load ? load.tips * 0.62 * careful : 6.4 * brave; let near = 1e9; for (let k = mind.k; k < Math.min(way.length, mind.k + 14); k++) { const d = Math.hypot(way[k][0] - state.x, way[k][1] - state.z); if (d < near) { near = d; mind.k = k; } }
  const left = Math.max(Math.hypot(way.at(-1)[0] - state.x, way.at(-1)[1] - state.z), (way.length - 1 - mind.k) * 0.5 - 0.5), far = clamp(0.8 + 0.36 * pace, 0.9, 3.4), to = way[Math.min(way.length - 1, mind.k + Math.round(far / 0.5))], dx = to[0] - state.x, dz = to[1] - state.z, l = Math.hypot(dx, dz) || 1, f = [Math.sin(state.h), Math.cos(state.h)], off = wrap(Math.atan2(dx, dz) - state.h);
  let most = load ? 7.2 * (1 - 0.115 * load.m) : 7.2; for (let k = mind.k + 2; k < Math.min(way.length - 3, mind.k + 26); k += 1) { const [a, b, c] = [way[k - 2], way[k], way[Math.min(way.length - 1, k + 3)]], bend = Math.abs(wrap(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]))) / 1.25, there = Math.sqrt(tips / Math.max(0.03, bend)), room = Math.max(0, (k - mind.k) * 0.5 - 0.6 - 0.25 * pace); most = Math.min(most, Math.sqrt(there * there + 2 * (load ? 1.5 : 3.2) * room)); }
  const stop = load ? Math.min(2.0, 0.55 * 9.6 / (1 + load.m), 0.5 * load.tips) : 3.4; most = Math.min(most, Math.sqrt(0.6 + 2 * stop * Math.max(0, left - 0.45)));
  const reach = load ? Math.max(...load.shape.map(([a, , r]) => a + r)) : 0.5; for (const g of GATES) { const d = (g.x - state.x), before = Math.abs(d) < 6 && Math.abs(state.z - g.z) < 3.2 && Math.sign(d) === Math.sign(f[0]) && way.slice(mind.k, mind.k + 14).some((p) => Math.sign(p[0] - g.x) === Math.sign(d)); if (before) { const now = gateAt(g, state.time + Math.abs(d) / Math.max(1.5, pace), state.doors); if (now.shut > 0.1) most = Math.min(most, Math.sqrt(Math.max(0, 2 * stop * (Math.abs(d) - 1.0 - reach)))); } }
  for (const t of state.trucks) { const rx = t.x - state.x, rz = t.z - state.z, u = rx * f[0] + rz * f[1], v = rx * f[1] - rz * f[0]; if (u > 0 && u < 1.5 + reach + 0.8 * pace && Math.abs(v) < 1.35 + (load ? 0.35 : 0)) { const away = Math.abs(wrap(t.h - state.h)); most = Math.min(most, away < 0.8 ? Math.max(1.2, t.v) : Math.sqrt(Math.max(0, 2 * stop * (u - 1.7 - reach)))); } }
  // the bend that leads there, as a share of what a held key gives at this pace
  const bend = 2 * Math.sin(clamp(off, -1.5, 1.5)) / l, held = Math.min(Math.tan(56 * Math.PI / 180) / 0.492, 6.4 / Math.max(0.09, pace * pace)); let turn = Math.abs(off) > 1.25 && pace < 1.6 ? -Math.sign(off) : clamp(-bend / held, -1, 1);
  // a load that leans is caught: under it, sideways and along
  let ease = false; if (load && sees) { const s = state.sway, soon = s.x + 0.24 * s.vx, calm = load.slides ? 0.30 : 0.62; if (Math.abs(soon) > calm) turn = clamp(turn - Math.sign(soon) * (Math.abs(soon) - calm) * 3.2 * sees, -1, 1); const along = s.z + 0.22 * s.vz; if (along > 0.62 && !load.slides) ease = true; if (along < -0.66) most = Math.min(most, pace); }
  // held fast: back a little, the other way round, as anybody would
  const held_ = !['take', 'give', 'spill'].includes(state.phase) && pace < 0.3 && most > 0.5; mind.held = held_ ? (mind.held || 0) + 1 : 0; if (mind.held > 80) { mind.back = state.time + (load && load.shape.length > 1 ? 1.1 : 0.75); mind.side = off > 0 ? 1 : -1; mind.held = 0; mind.key = ''; } if (state.time < (mind.back || 0) && state.time > (mind.back || 0) - 2) return { turn: mind.side * 0.8, pace: 0, back: true, off };
  return { turn, pace: most, spin: Math.abs(off) > 1.0 && pace < 1.5, ease, off };
}

export function bot(skill = 1) {
  const mind = { key: '', at: -9 }, s = clamp(skill, 0, 1), k = { careful: 0.74 + 0.26 * s, brave: 0.7 + 0.3 * s, sees: s }; let turn = 0;
  return (state) => { const w = wish(state, mind, k), pace = Math.hypot(state.vx, state.vz), over = pace - w.pace * (0.8 + 0.2 * s); turn += (w.turn + (1 - s) * 0.5 * Math.sin(state.time * 2.1 + state.seed) - turn) * 0.16; if (w.back) return { steer: w.turn, go: 0, stop: 1 }; if (w.spin) return { steer: turn, go: 0, stop: pace > 0.6 ? 1 : 0 }; return { steer: turn, go: over < -0.12 && !w.ease ? clamp(-over * 1.2, 0.25, 1) : 0, stop: over > 0.15 && !w.ease ? clamp(over * 1.1, 0, 1) : 0 }; };
}

// slow: s from the eye to the finger; hands: how far it is off in time; holds: 'go' never lets go of the arrow up, 'all' has every key down as soon as it wants to turn
export function person({ skill = 0.6, seed = 1, slow = 0.22 + 0.10 * (1 - skill), hold = '', off = 0.1 } = {}) {
  let r = (seed * 7919 + 13) >>> 0; const chance = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; }, mind = { key: '', at: -9 }, k = { careful: 0.70 + 0.08 * skill, brave: 0.62 + 0.30 * skill, sees: 0.25 + 0.75 * skill }, seen = [], late = Math.round(slow * 120);
  const key = () => ({ down: false, until: 0 }), keys = { left: key(), right: key(), go: key(), stop: key() }; let drift = 0, wander = 0;
  const set = (one, want, time, least = 0.06) => { if (one.down === want || time < one.until) return; one.down = want; one.until = time + Math.max(0.06, least * (1 + off * (2 * chance() - 1))); };
  return (state) => {
    if (Math.round(state.time * 120) % 24 === 0) wander = (1 - skill) * 0.62 * (2 * chance() - 1); drift += (wander - drift) * 0.02; const w = wish(state, mind, k); seen.push({ turn: w.turn + drift, over: Math.hypot(state.vx, state.vz) - w.pace, spin: w.spin, ease: w.ease, back: w.back }); if (seen.length < late) return { steer: 0, keys: true, go: hold ? 1 : 0, stop: 0 };
    const o = seen.shift(), t = state.time, ask = state.ask; // (one feels where one's own hand is at once; what the eye sees comes late)
    const need = o.turn - ask, wide = 0.16; set(keys.right, o.turn > 0.09 && need > -wide && (need > wide || ask < o.turn), t, 0.07); set(keys.left, o.turn < -0.09 && need < wide && (need < -wide || ask > o.turn), t, 0.07); if (keys.left.down && keys.right.down) (o.turn > 0 ? keys.left : keys.right).down = false;
    if (hold === 'go') { keys.go.down = !o.back; keys.stop.down = !!o.back; /* (only when it stands against something does this one let go) */ } else if (hold === 'all') { keys.go.down = !o.back; keys.stop.down = true; } else { set(keys.go, !o.back && !o.spin && !o.ease && (keys.go.down ? o.over < 0.15 : o.over < -0.35), t, 0.12); set(keys.stop, o.back || (o.spin && Math.hypot(state.vx, state.vz) > 0.7) || (!o.ease && (keys.stop.down ? o.over > 0.05 : o.over > 0.5)), t, 0.09); }
    return { steer: (keys.right.down ? 1 : 0) - (keys.left.down ? 1 : 0), keys: true, go: keys.go.down ? 1 : 0, stop: keys.stop.down ? 1 : 0 };
  };
}
