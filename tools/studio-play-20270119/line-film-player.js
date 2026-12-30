// The player in the films of HOLD THE LINE (line-film.cjs): a hand that sees no more than a visitor does, the marked windows on the faders. A quarter of a second after a window
// has moved away from its fader it goes there: on a computer it holds the fader's key until the window is green, on a phone a thumb slides the fader into it. It only says what
// it wants to do; line-film.cjs does it with the browser's own keys and fingers. Two things at once at most. The race itself is the rules' own.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { const t = clamp(u); return t * t * (3 - 2 * t); }, noise = (seed, n) => { const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
const KEYS = ['p', 'i', 'd'], LESS = ['KeyA', 'KeyS', 'KeyD'], MORE = ['KeyQ', 'KeyW', 'KeyE'];
export function makeHand({ phone = false, seed = 1, late = 0.25 } = {}) {
  const jobs = [null, null, null], since = [null, null, null]; let count = 0;
  const read = (el) => { const n = (k) => Number(el.style.getPropertyValue(k)), r = el.getBoundingClientRect(), way = r.height - (parseFloat(getComputedStyle(el).paddingBottom) || 0); return { value: n('--v'), to: (n('--a') + n('--b')) / 2, shown: !el.querySelector('.mark').hidden, inside: el.classList.contains('is-inside'), y: (v) => r.y + way * (1 - v), x: (v) => r.x + r.width / 2 + (r.height / 2 - way * (1 - v)) * 0.176 }; }; // (x: on the slant the fader stands in)
  // now: the film's time. Returns the keys that are down and the thumbs that touch: { keys: [code], touches: [{ id, x, y }] }
  return (now, live) => {
    const all = [...document.querySelectorAll('.fader')].map(read), keys = [], touches = []; if (!live || all.length < 3) { jobs.fill(null); since.fill(null); return { keys, touches }; }
    all.forEach((f, i) => { const job = jobs[i]; if (job) { if (phone ? now > job.until + 0.05 : (f.inside ? (job.green ??= now) : null) && now - job.green > 0.11 || (f.value - job.to) * job.way > 0.06 || now - job.from > 1) { jobs[i] = null; since[i] = null; } } since[i] = f.shown && !f.inside ? since[i] ?? now : null; });
    for (const i of [0, 1, 2].filter((k) => !jobs[k] && since[k] !== null && now - since[k] > late + 0.1 * (noise(seed, count) - 0.5)).sort((a, b) => Math.abs(all[b].to - all[b].value) - Math.abs(all[a].to - all[a].value))) if (jobs.filter(Boolean).length < 2) { const f = all[i]; jobs[i] = { way: Math.sign(f.to - f.value), to: f.to, start: f.value, from: now, until: now + 0.12 + 0.12 * Math.abs(f.to - f.value) }; count += 1; }
    jobs.forEach((job, i) => { if (!job) return; if (!phone) keys.push(job.way > 0 ? MORE[i] : LESS[i]); else { const v = job.start + (job.to - job.start) * ease((now - job.from) / (job.until - job.from)); touches.push({ id: i, x: all[i].x(v), y: all[i].y(v) }); } });
    return { keys, touches };
  };
}

/* ---------- the film: one sixtieth of a second at a time ---------- */
export const PRESS = 2.6, END = 3.4, FIRST = 12.4, LAST = 29; // s: when Start is pressed; how long the result stands; how much of the race's beginning is shown; m before the end from where it is shown again
export function makeFilm(p, { phone = false, seed = 1, late } = {}) {
  const film = { time: 0, heard: [], voices: [], events: [], camera: [], first: false, last: false }, audio = p.context.audio, camera = p.context.stage.camera, born = new WeakMap(), mind = makeHand({ phone, seed, late }); let wants = { keys: [], touches: [] };
  const note = (cue) => (name, options = {}) => { const { gain = 1, rate = 1, delay = 0 } = options; film.heard.push([film.time, name, { gain, rate, delay }]); return cue?.(name, options); }; audio.cue = note(audio.cue); audio.machine.cue = note(audio.machine.cue);
  // a pointer, or two thumbs
  const make = (thumb) => { const el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); Object.assign(el.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, pointerEvents: 'none', opacity: 0, transformOrigin: thumb ? '50% 50%' : '0 0' });
    el.innerHTML = thumb ? '<div style="width:46px;height:46px;margin:-23px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.5),rgba(255,255,255,.26) 62%,rgba(255,255,255,.1));box-shadow:0 0 0 1.5px rgba(255,255,255,.75),0 2px 10px rgba(0,0,0,.45)"></div>' : '<svg width="26" height="34" viewBox="0 0 26 34" style="display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M2 2v23.5l5.6-5.2 3.7 8.9 4.6-1.9-3.7-8.7 7.9-.4z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'; document.body.append(el); return { el, seen: 0, at: null }; };
  const hands = phone ? [make(true), make(true), make(true)] : [make(false)], red = () => { const r = document.querySelector('.begin')?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height * 0.6] : null; };
  const show = (h, to, want, down) => { if (to) h.at = to; h.seen += clamp(want - h.seen, -1 / 60 / 0.14, 1 / 60 / 0.14); h.el.style.opacity = h.seen.toFixed(3); if (h.at) h.el.style.transform = `translate(${h.at[0].toFixed(2)}px, ${h.at[1].toFixed(2)}px) scale(${down ? 0.88 : 1})`; };
  // what the hand does next, and the picture of it: the way to Start, then the race
  function draw(state) {
    const start = p.phase === 'start' && red(), live = p.phase === 'running' && state.cars[0].finish === null; wants = mind(film.time, live); wants.pointer = null;
    if (start) { const u = ease((film.time - (PRESS - 1)) / 0.8), from = [innerWidth * 0.64, innerHeight * 0.55], at = phone ? start : [from[0] + (start[0] - from[0]) * u, from[1] + (start[1] - from[1]) * u], down = film.time > PRESS - 0.1; show(hands[0], at, film.time > PRESS - (phone ? 0.16 : 1.5) ? 1 : 0, down); wants.pointer = { at, down, press: film.time >= PRESS }; return; }
    if (phone) hands.forEach((h, i) => { const t = wants.touches.find((one) => one.id === i); show(h, t ? [t.x, t.y] : null, t ? 1 : 0, Boolean(t)); }); else show(hands[0], null, 0);
  }
  const style = () => { for (const a of document.getAnimations()) { if (!born.has(a)) { a.pause(); born.set(a, film.time - 1 / 60); } const t = (film.time - born.get(a)) * 1000, end = a.effect.getComputedTiming().endTime; if (t >= end) a.finish(); else a.currentTime = t; } }; // (one that has ended and keeps its last picture is still in the list: it must not begin again)
  let phase = '';
  film.step = () => {
    p.step(1 / 60); film.time += 1 / 60; const s = p.state; draw(s); style(); if (p.phase !== phase) { phase = p.phase; film.events.push(`${film.time.toFixed(2)} ${phase}`); }
    film.voices.push(p.phase === 'running' ? s.cars.map(({ left, right, cutLeft, cutRight, wall, speed, slide, wound, gap }) => ({ left, right, cutLeft, cutRight, wall, speed, slide, wound, gap })) : null); film.camera.push([...camera.position.toArray(), ...camera.quaternion.toArray()]);
    if (p.phase === 'running') { const me = s.cars[0], now = [me.knocks, me.place, me.times.length].join(), was = film.was || '0,1,0'; if (now !== was) film.events.push(`${film.time.toFixed(2)} (${s.time.toFixed(2)}) knocks ${me.knocks} place ${me.place} laps ${me.times.length}`); film.was = now; film.first = s.time > FIRST; film.last = s.laps * s.length - me.s < LAST; } return { phase: p.phase, first: film.first, last: film.last, wants };
  };
  return film;
}
