// The hand on the wheel, one for CONE RUSH (steering) and FULL THROTTLE (drive): what stands between an arrow key, a mouse, a thumb or a stick and the front wheels.
// Input is shaped here, and nothing else: no car is steered, braked or caught by it. A key knows only on and off, so it is given the way of a practised hand, at a pace that is always the same;
// what has a way of its own (mouse, thumb, stick) goes one to one. What the angles come from, how it is measured, and where the ideas were looked up: tools/studio-play-20270119/race-hand.md
// Rules only: no THREE, no DOM, no clock, no Math.random.
//
// What a hand asks for is told as a share of what the front tyres can give at this speed: 0 straight on, 1 the tightest corner they hold, plus to the right. Each game turns that into an angle of its wheels
// (drive-car.js, angleFor; steering-core.js, angleFor). So a press twice as long turns the car twice as much, at 40 km/h and at 110, and a held key ends where the tyres hold best and not at the end of the steering's way.
export const FEEL = Object.freeze({
  // out: s from straight on to all of it, a held key's pace; ease: s, how softly it arrives there, so that the car does not swing past; home: s from all of it to straight on, let go; over: the same with the other key;
  // most: how far a held key and a full deflection go; curve: how fine a mouse, a thumb or a stick is near its middle, 1: even
  soft: Object.freeze({ out: 0.26, ease: 0.17, home: 0.22, over: 0.14, most: 0.94, curve: 1.45 }),
  normal: Object.freeze({ out: 0.20, ease: 0.12, home: 0.17, over: 0.10, most: 1, curve: 1.20 }),
  quick: Object.freeze({ out: 0.15, ease: 0.08, home: 0.12, over: 0.075, most: 1, curve: 1.0 }),
});
export const FEELS = Object.freeze(Object.keys(FEEL));
export const feelOf = (name) => (typeof name === 'object' && name) || FEEL[name] || FEEL.normal;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// One step of a hand that has a key. ask: where it is, -1 to 1; key: the share of this step for which the key was down (-1 or 1 for all of it); late: that share is the step's end and not its beginning; heavy: how much more softly the hand arrives, for a car that swings more (1: as told above).
const rest = (now, feel, free) => (Math.abs(now) <= free / feel.home ? 0 : now - Math.sign(now) * free / feel.home);
export function keyed(ask, key, feel, dt, late = false, heavy = 1) {
  const share = Math.min(1, Math.abs(key) || 0), way = Math.sign(key || 0), free = (1 - share) * dt; if (free && late) ask = rest(ask, feel, free); let left = share * dt, now = ask * way;
  if (left && now < 0) { const need = -now * feel.over, used = Math.min(left, need); now += used / feel.over; left -= used; if (now > -1e-9) now = 0; }
  if (left) now += Math.sign(feel.most - now) * Math.min(1 / feel.out, Math.abs(feel.most - now) / (feel.ease * heavy)) * left;
  now = way ? now * way : ask; return free && !late ? rest(now, feel, free) : now;
}
// What a mouse, a thumb or a stick asks for: x, -1 to 1.
export const reached = (x, feel) => { x = clamp(+x || 0, -1, 1); return Math.sign(x) * Math.abs(x) ** feel.curve * feel.most; };
// The other way round, for a player who knows what he asks for.
export const reaching = (ask, feel) => Math.sign(ask) * Math.min(1, Math.abs(ask) / feel.most) ** (1 / feel.curve);

// How far a pointer goes from where it came down to all of it: a mouse as a share of the window's width, a finger in px. The zero is where it was pressed and follows it past the end, so the way back begins at once.
export const REACH = Object.freeze({ mouse: 0.13, touch: 58 });
// A drawn pad's own middle is its zero; but a thumb that comes down a little beside it means the middle. x: where it is now, down: where it came down, both -1 to 1.
export const landed = (x, down, near = 0.3) => (Math.abs(down) > near ? x : x > down ? (x - down) / (1 - down) : (x - down) / (1 + down));

// ---- how long a key was held ----
// The rules run in steps of 1/120 s and a picture is made of one, two or none of them; a press begins and ends anywhere between. This keeps every press at its true length: the share of each step for which
// the key was down. Of two keys held together the later one counts, so the hand may change over without a gap.
// input: ctx.input; ways: { code: -1 or 1 }. frame(now, seconds): once a picture, before its steps; now: ms, the clock of the keys' own times; seconds: how much time the rules are given for it.
export function createKeys(input, ways) {
  const held = [], off = []; let edges = [], before = null, owed = [], way = 0; const side = () => (held.length ? ways[held.at(-1)] : 0);
  const press = (code, at) => { if (!ways[code] || held.includes(code)) return; held.push(code); edges.push([at, side()]); }, lift = (code, at) => { const k = held.indexOf(code); if (k < 0) return; held.splice(k, 1); edges.push([at, side()]); };
  off.push(input.on('key', press), input.on('keyup', lift));
  return {
    frame(now, seconds) {
      for (const code in ways) if (input.axis([], [code]) === 1) press(code, 0); else lift(code, 0); // (a key that went down or up unheard, with the window away: as if at the beginning of this picture)
      const from = Math.min(now, before ?? now - seconds * 1000), scale = seconds / Math.max(1e-3, now - from); let at = from; before = now;
      for (const [when, to] of edges) { const t = clamp(when, at, now); if (t > at) owed.push([way, (t - at) * scale]); at = t; way = to; } edges = []; if (now > at) owed.push([way, (now - at) * scale]);
      let over = -seconds - 0.02; for (const one of owed) over += one[1]; while (over > 0 && owed.length) { const cut = Math.min(over, owed[0][1]); owed[0][1] -= cut; over -= cut; if (owed[0][1] <= 1e-9) owed.shift(); } // (time the rules never took: a hitch, a pause)
    },
    // for the next step of the rules: { key, late } as keyed() takes them
    take(step) {
      const late = !(owed[0]?.[0] ?? way); let left = step, sum = 0; while (left > 1e-9 && owed.length) { const cut = Math.min(left, owed[0][1]); sum += owed[0][0] * cut; owed[0][1] -= cut; left -= cut; if (owed[0][1] <= 1e-9) owed.shift(); }
      const share = clamp((sum + way * Math.max(0, left)) / step, -1, 1), whole = Math.round(share); return { key: Math.abs(share - whole) < 1e-6 ? whole : share, late };
    },
    get way() { return side(); }, forget() { edges = []; owed = []; before = null; way = side(); }, dispose() { for (const undo of off) undo(); },
  };
}
