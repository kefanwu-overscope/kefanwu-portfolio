// The player in the film of Pool Sniper (pool-film.cjs): a rack of 9-Ball played with a real pointer. This file says at every picture where the hand is and whether it is
// down; pool-film.cjs sends exactly that to the browser as a mouse or a finger, and the play's own controls do the rest: a drag turns the launcher a little past, the dot is
// dragged on the ball's face, the needle of the power, the fine aim, a press on Shoot. A white arrow or disc shows the hand. The aim for the last correction is looked up just
// before it, by playing the shot out from the dials as they really stand (a person sees the same from the lines). Nothing in the simulation is changed; the computer's turn is its own.
import * as core from '/play/20270204/pool-core.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); }, near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Seed 20939, by the number of the shot: what is set and when (seconds after the launcher sets off to the ball); aim: about where the shot is, down: the ball it has to sink.
// turn: the drag on the table; tipAt, powerAt; fine: the wheel of the fine aim; shoot: the press.
export const RACK = Object.freeze({ seed: 20939, shots: Object.freeze({
  0: { shoot: 1.5 }, // the break, as it is laid out
  2: { down: 1, aim: -0.6321598393912128, tip: [0, -0.36], power: 0.66, over: 0.012, turn: [0.65, 1.35], tipAt: [1.55, 2.2], powerAt: [2.4, 2.75], fine: [2.95, 3.35], shoot: 3.6 }, // back spin
  3: { down: 2, next: true, aim: 2.7376, tip: [-0.44, 0], power: 0.72, over: -0.014, turn: [0.9, 1.5], tipAt: [1.7, 2.3], powerAt: [2.5, 2.8], fine: [3.0, 3.4], shoot: 3.6 }, // side
  4: { down: 9, tip: [0, 0], over: 0.014, turn: [0.45, 1.3], powerAt: [1.55, 1.9], fine: [2.1, 2.5], shoot: 2.75 }, // the last one
}) });
export const START = Object.freeze({ mode: 1.1, press: 2.35 }), END = 6.4; // s: the two presses on the start screen; how long the result stands

/* ---------- which aim sinks it ---------- */
// the shot played out by the game's own steps, from a copy of the state with the dials as given
function played(state, dial) { const s = structuredClone(state); let n = 0; while (s.phase !== 'next' && !s.over && n++ < 6000) core.step(s, { ...dial, shoot: true }); return s; }
const good = (s, down, me = 0) => !s.facts.scratch && !s.facts.slipped && s.facts.potted.includes(down) && (down === 9 ? s.over?.winner === me : !s.over && s.note?.good);
// the runs of neighbouring aims that sink it, the widest first: [from, to, the ends of the shots]
function runs(state, down, dial, aims) { const all = []; let run = null; for (const aim of aims) { const s = played(state, { ...dial, aim }); if (good(s, down)) { if (run) { run.to = aim; run.ends.push(s); } else all.push(run = { from: aim, to: aim, ends: [s] }); } else run = null; } return all.sort((x, y) => (y.to - y.from) - (x.to - x.from)); }
const span = (mid, wide, by) => Array.from({ length: 2 * Math.round(wide / by) + 1 }, (unused, i) => mid + (i - Math.round(wide / by)) * by);
// the last shot is looked for on the spot: every way of meeting the lowest ball, at three powers, that sinks the 9
export function finish(state, powers = [0.6, 0.74, 0.9]) {
  const c = state.balls[0], low = state.balls.filter((b) => b.id && b.mode < 5).sort((x, y) => x.id - y.id)[0], far = Math.hypot(low.x - c.x, low.y - c.y), mid = Math.atan2(low.y - c.y, low.x - c.x), half = Math.asin(Math.min(1, 0.0571 / far)); let best = null;
  for (const power of powers) { const [r] = runs(state, 9, { tip: [0, 0], power }, span(mid, half, 0.002)); if (r && (!best || r.to - r.from > best.wide)) best = { aim: near((r.from + r.to) / 2), power, wide: r.to - r.from }; } return best;
}
// the aim for the last correction: the middle of the widest run that sinks the ball; next: of all of them the one from which the last shot is easiest (also a hair beside it)
export function search(state, plan, dial) {
  if (!plan.next) { const [r] = runs(state, plan.down, dial, span(plan.aim, 0.02, 0.0004)); return r ? { aim: (r.from + r.to) / 2, wide: +(r.to - r.from).toFixed(4) } : null; }
  const aims = span(plan.aim, 0.012, 0.0005), after = aims.map((aim) => { const s = played(state, { ...dial, aim }); if (!good(s, plan.down)) return 0; let n = 0; while (s.phase !== 'aim' && !s.over && n++ < 4000) core.step(s, {}); return s.over || s.turn ? 0 : finish(s)?.wide || 0; });
  const least = after.map((v, i) => Math.min(v, 1.5 * (after[i - 1] ?? 0), 1.5 * (after[i + 1] ?? 0))), k = least.indexOf(Math.max(...least)); return least[k] > 0 ? { aim: aims[k], next: +after[k].toFixed(4) } : { aim: aims[after.indexOf(Math.max(...after))], next: Math.max(...after), unsure: true };
}

export function makeFilm(p, { phone = false } = {}) {
  const film = { time: 0, heard: [], roll: [], camera: [], events: [], shots: [], hand: { x: 0, y: 0, down: false } }, audio = p.context.audio, camera = p.context.stage.camera, born = new Map();
  const note = (cue) => (name, options = {}) => { film.heard.push([film.time, name, { delay: 0, ...options }]); return cue?.(name, options); }; audio.cue = note(audio.cue); audio.machine.cue = note(audio.machine.cue);

  /* ---------- the hand ---------- */
  const el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); Object.assign(el.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, pointerEvents: 'none', opacity: 0, transformOrigin: phone ? '50% 50%' : '0 0' });
  el.innerHTML = phone ? '<div style="width:46px;height:46px;margin:-23px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.5),rgba(255,255,255,.26) 62%,rgba(255,255,255,.1));box-shadow:0 0 0 1.5px rgba(255,255,255,.75),0 2px 10px rgba(0,0,0,.45)"></div>'
    : '<svg width="26" height="34" viewBox="0 0 26 34" style="display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M2 2v23.5l5.6-5.2 3.7 8.9 4.6-1.9-3.7-8.7 7.9-.4z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'; document.body.append(el);
  const middle = (selector) => { const r = document.querySelector(selector)?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; };
  // a place on the aiming line, `far` from the cue ball, for an aim
  const along = (aim, far) => { const c = p.state.balls[0], v = camera.position.clone().set(c.x + Math.cos(aim) * far, 0, -(c.y + Math.sin(aim) * far)).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
  const onCloth = ([x, y]) => { const c = p.state.balls[0], from = camera.position, v = from.clone().set(2 * x / innerWidth - 1, 1 - 2 * y / innerHeight, 0.5).unproject(camera).sub(from), k = -from.y / v.y, X = from.x + v.x * k - c.x, Y = -(from.z + v.z * k) - c.y; return [Math.atan2(Y, X), Math.hypot(X, Y)]; }; // the other way round: angle and distance of a place of the picture
  const grip = () => { const s = p.state, c = s.balls[0], v = core.sight(s), px = 2 * Math.hypot(camera.position.x - c.x, camera.position.y, camera.position.z + c.y) * Math.tan(camera.fov * Math.PI / 360) / innerHeight; return clamp(v.ball !== null ? Math.hypot(v.to[0] - c.x, v.to[1] - c.y) * 0.5 : 0.4, Math.max(0.12, 62 * px), Math.max(0.3, 150 * px)); };
  const HUD = '.pool-hud ', OPEN = phone ? [216, 36, 84 / 109] : [214, 34, 146 / 171]; // (where the ring of the power begins and ends, degrees, and how far out it runs: DIAL in pool-hud.js)
  const box = (selector) => document.querySelector(HUD + selector)?.getBoundingClientRect(), low = (selector) => { const r = box(selector); return r && [r.x + r.width / 2, r.y + r.height * 0.6]; };
  const onRing = (power) => { const r = box('.ring'); if (!r) return null; const a = (OPEN[0] - (OPEN[0] - OPEN[1]) * power) * Math.PI / 180, far = r.width / 2 * OPEN[2]; return [r.x + r.width / 2 + Math.cos(a) * far, r.y + r.height / 2 - Math.sin(a) * far]; };
  const onFace = (tip) => { const r = box('.face'); return r && [r.x + r.width * (1 + tip[0]) / 2, r.y + r.height * (1 - tip[1]) / 2]; }, onWheel = () => middle(`${HUD}.tape`);
  let at = null, from = null, seen = 0;
  // stops: [begin, end, the place of the hand at a time between them]; before the first and between them the hand travels, up
  function hand(stops, t) {
    let i = stops.findIndex((s) => t < s[1]); const last = i < 0, now = last ? stops.at(-1) : stops[i], before = last ? now : stops[i - 1], down = !last && t >= now[0], to = (last ? null : now[2](Math.max(t, now[0]))) || at || [innerWidth * 0.62, innerHeight * 0.62]; let want = 1;
    if (down) { at = to; from = null; } else if (!last) { const leave = before ? before[1] + 0.05 : now[0] - 0.6, arrive = now[0] - 0.05, u = ease((t - leave) / Math.max(0.1, arrive - leave)); from ||= at || [innerWidth * 0.62, innerHeight * 0.62]; at = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u]; if (phone) want = t > now[0] - 0.16 ? 1 : 0; else if (!before && t < now[0] - 0.6) want = 0; }
    if (last && t > now[1] + (phone ? 0.02 : 0.25)) want = 0; seen += clamp(want - seen, -1 / 60 / 0.14, 1 / 60 / 0.14); film.hand = { x: at[0], y: at[1], down };
    el.style.opacity = seen.toFixed(3); el.style.transform = `translate(${at[0].toFixed(2)}px, ${at[1].toFixed(2)}px) scale(${down ? (phone ? 0.86 : 0.92) : 1})`;
  }
  const away = () => { seen = Math.max(0, seen - 1 / 60 / 0.14); el.style.opacity = seen.toFixed(3); film.hand = { ...film.hand, down: false }; from = null; };

  /* ---------- the player ---------- */
  let shot = -1, begun = 0, stops = [];
  function plan(s) { // what the hand does in this shot: each place is worked out anew at every picture, for the camera and the dials move
    const one = { ...RACK.shots[s.shot] }, list = []; if (one.down === 9) { const t = structuredClone(s); let n = 0; while (t.phase !== 'aim' && n++ < 4000) core.step(t, {}); const last = finish(t); film.shots.push([s.shot, 'the last shot', last]); Object.assign(one, last ? { aim: last.aim, power: last.power } : { aim: s.aim, power: 0.7 }); }
    if (one.turn) { const [a, b] = one.turn; let first = null; list.push([a, b, (t) => { if (first === null || t <= a) { first = p.state.aim; return along(first, grip()); } const [angle, far] = onCloth(at); return along(angle + near(first + near(one.aim + one.over - first) * ease((t - a) / (b - a - 0.08)) - p.state.aim), far); }]); } // (from where the hand is, by as much as the launcher still has to turn)
    const slide = ([a, b], start, end, place) => list.push([a, b, (t) => { const u = ease((t - a - 0.04) / (b - a - 0.1)), v = start(); return place(v.map ? v.map((x, k) => x + (end[k] - x) * u) : v + (end - v) * u); }]);
    if (one.tipAt) slide(one.tipAt, () => [0, 0], one.tip, onFace);
    if (one.powerAt) { let was = null; slide(one.powerAt, () => (was ??= p.state.power), one.power, onRing); }
    if (one.fine) { const [a, b] = one.fine; let first = null, goal = null, x = 0; list.push([a, b, (t) => { const m = onWheel(); if (!m) return null; if (t <= a + 1e-6) return m;
      if (goal === null) { const now = p.state, dial = { tip: now.tip, power: now.power }, found = search(now, one, dial); goal = found ? found.aim : one.aim; first = now.aim; x = 0; film.shots.push([now.shot, { aim: +goal.toFixed(5), tip: now.tip.map((v) => +v.toFixed(3)), power: +now.power.toFixed(3), ...found, aim: +goal.toFixed(5) }]); }
      const want = first + near(goal - first) * ease((t - a) / (b - a - 0.06)), g = core.aimGain(p.state); x += near(p.state.aim - want) / g; return [m[0] + x, m[1]]; }]); }
    list.push([one.shoot - 0.12, one.shoot + 0.02, () => low('.shoot .go')]); return list;
  }

  /* ---------- one picture on ---------- */
  const style = () => { for (const a of document.getAnimations()) { if (!born.has(a)) { a.pause(); born.set(a, film.time - 1 / 60); } const t = (film.time - born.get(a)) * 1000, end = a.effect.getComputedTiming().endTime; if (t >= end) { born.delete(a); a.finish(); } else a.currentTime = t; } };
  let before = '';
  film.step = () => {
    p.step(1 / 60); film.time += 1 / 60; const s = p.state; let fast = 0;
    if (p.phase === 'start') hand([[START.mode - 0.08, START.mode + 0.06, () => low('[data-value="nine"]')], [START.press - 0.08, START.press + 0.06, () => low('.go[data-do="start"]')]], film.time);
    else if (p.phase === 'running' && s.turn === 0 && !s.over && RACK.shots[s.shot] && (s.phase === 'set' || s.phase === 'aim' || (shot === s.shot && s.time - begun < RACK.shots[s.shot].shoot + 0.5))) { if (shot !== s.shot) { shot = s.shot; begun = s.time; stops = plan(s); from = null; } hand(stops, s.time - begun); } else away();
    style();
    if (p.phase === 'running' && s.phase === 'roll') for (const b of s.balls) if (b.mode === 2 || b.mode === 3) fast += Math.hypot(b.vx, b.vy); film.roll.push(Math.min(5, fast));
    const now = `${p.phase} ${s.shot} ${s.phase} turn ${s.turn}`; if (now !== before) { before = now; film.events.push([+film.time.toFixed(2), now, s.balls.filter((b) => b.mode > 4).map((b) => b.id).join()]); }
    film.camera.push([...camera.position.toArray(), ...camera.quaternion.toArray()]); return { phase: p.phase, hand: film.hand };
  };
  return film;
}
