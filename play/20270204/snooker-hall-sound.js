// Pool Sniper, the snooker table: what one hears of the audience. Nothing here is recorded: every clap, cough and voice is worked out when the sound is switched on.
//   const hall = makeHallSounds(audio);                      once, with the play's own audio
//   hall.hush({ level: 1 })                                  the theatre itself: 1 between shots, 0.45 while the balls run (they hold their breath), 0 off
//   hall.hush({ level: 1, talk: 0.5 })                       and how much they still talk among themselves: 1 while the first frame is about to begin, a trace of it later, 0 when it counts
//   hall.cough(); hall.rustle();                             one person, far away. hall.update(dt, { quiet: true }) lets them come by themselves every ten to thirty seconds
//   hall.applause(0.3)                                       a pot 0.25 to 0.4, a good one 0.6, the frame 0.9 (seven seconds), the match 1; { delay }
//   hall.swell()                                             a break goes over fifty: a murmur that rises into applause
//   hall.groan(1)                                            a miss they did not expect; softer with less
// All of it is silent before the visitor's first click and when the sound is off. The picture does nothing with it: the audience is heard and sits still.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// a ringing filter: feed it one value, get one back
const ring = (rate, freq, width) => { const r = Math.exp(-Math.PI * width / rate), a = 2 * r * Math.cos(TAU * freq / rate), b = -r * r, g = (1 - r) * 1.4; let y1 = 0, y2 = 0; return (x) => { const y = x * g + a * y1 + b * y2; y2 = y1; y1 = y; return y; }; };
const even = (channels, peak) => { let top = 1e-6; for (const d of channels) for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i])); for (const d of channels) for (let i = 0; i < d.length; i++) d[i] *= peak / top; };

// Applause that can go round: so many people, each with hands of their own, a pace of their own and a seat of their own. Written over the end back to the start.
function claps(rate, seconds, people, seed) {
  const R = dice(seed), n = Math.round(rate * seconds), left = new Float32Array(n), right = new Float32Array(n);
  for (let p = 0; p < people; p++) {
    const far = 1 + 2.6 * R(), side = R(), pace = 0.21 + 0.13 * R(), tone = 860 + 1500 * R() * R() + 260 * R(), long = 0.0022 + 0.0032 * R(), beats = Math.max(1, Math.round(seconds / pace)), step = seconds / beats, from = R() * step;
    for (let k = 0; k < beats; k++) {
      const at = Math.round((from + (k + 0.16 * (R() - 0.5)) * step) * rate), loud = (0.7 + 0.5 * R()) / far, body = ring(rate, tone * (0.94 + 0.12 * R()), 520), slap = ring(rate, tone * 2.6, 1500), many = Math.round(rate * 0.021); let last = 0;
      for (let i = 0; i < many; i++) { const t = i / rate, x = (R() * 2 - 1) * Math.exp(-t / long) * Math.min(1, i / 5); let y = body(x) * 3.0 + slap(x) * 2.6 / far; last += (y - last) * (0.95 / Math.sqrt(0.6 + 0.4 * far)); y = last * loud; const j = ((at + i) % n + n) % n, late = (j + Math.round(rate * 0.0006 * (side * 2 - 1)) + n) % n; left[j] += y * (1 - 0.6 * side); right[late] += y * (0.4 + 0.6 * side); }
    }
  }
  even([left, right], 1); return [left, right];
}
// Many voices on one vowel: { from, to: what the pitch does; open: the vowel at the start and the end (0 as in "oo", 1 as in "ah"); rise, hold, fall: seconds }
function voices(rate, people, seed, { from, to, open, rise, hold, fall, late }) {
  const R = dice(seed), seconds = late + rise + hold + fall, n = Math.round(rate * seconds), left = new Float32Array(n), right = new Float32Array(n);
  for (let p = 0; p < people; p++) {
    const her = R() < 0.36, pitch = her ? 185 + 75 * R() : 92 + 58 * R(), size = her ? 1.15 : 1, start = Math.round(R() * late * rate), side = R(), loud = 0.5 + 0.5 * R(), breath = 0.10 + 0.25 * R(), hold_ = hold * (0.6 + 0.8 * R()), long = Math.round((rise + hold_ + fall) * rate), a = open[0] + 0.2 * (R() - 0.5), b = open[1] + 0.2 * (R() - 0.5), mid = (a + b) / 2;
    const one = ring(rate, (330 + 330 * mid) * size, 95), two = ring(rate, (700 + 480 * mid) * size, 120), three = ring(rate, 2450 * size, 260); let phase = R(), low = 0, wander = 0;
    for (let i = 0; i < long && start + i < n; i++) {
      const t = i / rate, u = t / (rise + hold_ + fall), shape = smooth(0, rise, t) * (1 - smooth(rise + hold_, rise + hold_ + fall, t)); wander += ((R() - 0.5) * 0.06 - wander) * 0.004; phase += pitch * (from + (to - from) * u + wander) / rate; phase -= Math.floor(phase);
      const puff = phase < 0.62 ? Math.sin(phase / 0.62 * Math.PI) ** 2 : 0; low += (puff - 0.31 + breath * (R() * 2 - 1) - low) * 0.55; const y = (one(low) * 1.0 + two(low) * 0.55 + three(low) * 0.12) * shape * loud; left[start + i] += y * (1 - 0.6 * side); right[start + i] += y * (0.4 + 0.6 * side);
    }
  }
  even([left, right], 1); return [left, right];
}
// People talking low, far off, each with a voice of their own and pauses between the words; no word can be made out. Written over the end back to the start.
function babble(rate, seconds, people, seed) {
  const R = dice(seed), n = Math.round(rate * seconds), left = new Float32Array(n), right = new Float32Array(n);
  for (let p = 0; p < people; p++) {
    const her = R() < 0.4, pitch = her ? 175 + 45 * R() : 95 + 40 * R(), side = R(), loud = 0.35 + 0.65 * R(), rest = Math.floor(R() * n); let at = 0, phase = 0, low = 0;
    while (at < n - rate * 0.3) {
      if (R() < 0.2) { at += Math.round(rate * (0.25 + 0.7 * R())); continue; }
      const long = Math.round(rate * (0.11 + 0.13 * R())), open = R(), tone = pitch * (0.9 + 0.25 * R()), fall = 0.8 + 0.3 * R(), one = ring(rate, 300 + 380 * open, 110), two = ring(rate, 850 + 900 * R(), 170);
      for (let i = 0; i < long && at + i < n; i++) { const u = i / long; phase += tone * (1 + (fall - 1) * u) / rate; phase -= Math.floor(phase); const puff = phase < 0.6 ? Math.sin(phase / 0.6 * Math.PI) ** 2 : 0; low += (puff - 0.3 + 0.12 * (R() * 2 - 1) - low) * 0.5; const y = (one(low) + 0.45 * two(low)) * Math.sin(Math.PI * u) * loud, j = (at + i + rest) % n; left[j] += y * (1 - 0.6 * side); right[j] += y * (0.4 + 0.6 * side); }
      at += Math.round(long * (0.92 + 0.3 * R()));
    }
  }
  even([left, right], 1); return [left, right];
}
// A cough: two or three pushes of air through a throat
function throat(rate, seed) {
  const R = dice(seed), pushes = [[0, 1], [0.27 + 0.05 * R(), 0.72], ...(R() < 0.5 ? [[0.56, 0.4]] : [])], n = Math.round(rate * 1.0), out = new Float32Array(n), base = 105 + 50 * R();
  for (const [at, loud] of pushes) { const a = ring(rate, 560 + 120 * R(), 210), b = ring(rate, 1250 + 250 * R(), 320), c = ring(rate, 2600, 600); let phase = 0; for (let i = 0; i < rate * 0.26; i++) { const t = i / rate, air = Math.exp(-t / 0.045) * Math.min(1, t / 0.003), voice = Math.exp(-t / 0.075) * smooth(0.012, 0.04, t); phase += base * (1.25 - t * 1.6) / rate; const x = (R() * 2 - 1) * air + 0.55 * (phase % 1 < 0.4 ? 1 : -0.6) * voice, j = Math.round(at * rate) + i; if (j < n) out[j] += (a(x) + b(x) * 0.8 + c(x) * 0.35) * loud; } }
  even([out], 1); return [out];
}
// Someone moves on the seat: cloth on cloth
function cloth(rate, seed) { const R = dice(seed), n = Math.round(rate * 0.9), out = new Float32Array(n), f = ring(rate, 1500, 1500), g = ring(rate, 420, 380); let push = 0, aim = 0; for (let i = 0; i < n; i++) { if (i % 640 === 0) aim = R() * R(); push += (aim - push) * 0.003; const u = i / n, x = (R() * 2 - 1) * push * Math.sin(Math.PI * u) ** 1.5; out[i] = f(x) + g(x) * 0.8; } even([out], 1); return [out]; }
// The room: air and three hundred people sitting still, with nothing in it that one could hear coming round
function air(rate, seconds, seed) {
  const made = [0, 1].map((side) => { const R = dice(seed + side * 7), n = Math.round(rate * seconds), over = Math.round(rate * 0.5), d = new Float32Array(n + over); let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; a += (w - a) * 0.010; b += (w - b) * 0.06; c += (w - c) * 0.35; const slow = 0.75 + 0.25 * Math.sin(TAU * 3 * i / n + side); d[i] = a * 4.2 + b * 0.7 * slow + (c - b) * 0.10; } const out = d.slice(0, n); for (let i = 0; i < over; i++) { const u = i / over; out[i] = d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u); } return out; });
  even(made, 1); return made;
}
// What the theatre does to all this: small, full of people and cloth, so it is short and dark
function theatre(rate) { const R = dice(5), n = Math.round(rate * 1.15); return [0, 1].map(() => { const d = new Float32Array(n); let low = 0; for (let i = 0; i < n; i++) { const t = i / rate; low += ((R() * 2 - 1) - low) * (0.62 * Math.exp(-t / 0.35) + 0.10); d[i] = low * Math.exp(-t / 0.135) * smooth(0.008, 0.03, t) * 0.9; } for (const [at, g] of [[0.013, 0.5], [0.021, -0.36], [0.034, 0.3], [0.047, -0.2]]) d[Math.round((at + 0.003 * R()) * rate)] += g; return d; }); }

const MAKE = { talk: (r) => babble(r, 5.3, 18, 57), few: (r) => claps(r, 3.1, 24, 41), many: (r) => claps(r, 4.3, 150, 77), oh: (r) => voices(r, 22, 9, { from: 1.06, to: 0.80, open: [0.75, 0.15], rise: 0.10, hold: 0.28, fall: 0.75, late: 0.24 }), ah: (r) => voices(r, 30, 23, { from: 0.94, to: 1.10, open: [0.25, 0.85], rise: 0.75, hold: 0.55, fall: 1.0, late: 0.45 }), cough1: (r) => throat(r, 3), cough2: (r) => throat(r, 12), cloth: (r) => cloth(r, 8), air: (r) => air(r, 6, 31) };
const RATE = { few: 32000, many: 32000, talk: 16000 }, OTHER = 22050; // (samples a second: no more than each needs)

export function makeHallSounds(audio, { later = globalThis.setTimeout } = {}) {
  const random = dice(1977); let wait = 9 + 8 * random(), level = 0;
  const hall = audio.voice((context, out) => {
    const ready = new Map(), get = (name) => { if (!ready.has(name)) { const rate = RATE[name] || OTHER, data = MAKE[name](rate), b = context.createBuffer(data.length, data[0].length, rate); data.forEach((d, i) => b.copyToChannel(d, i)); ready.set(name, b); } return ready.get(name); };
    const room = context.createConvolver(), echo = theatre(context.sampleRate), heard = context.createBuffer(2, echo[0].length, context.sampleRate); echo.forEach((d, i) => heard.copyToChannel(d, i)); room.normalize = true; room.buffer = heard; const wet = context.createGain(); wet.gain.value = 1.5; room.connect(wet).connect(out);
    // one sound: { gain, rate, delay, dull (Hz, how far away), dry and wet (how much straight, how much from the walls), loop }
    const play = (name, { gain = 1, rate = 1, delay = 0, dull = 9000, dry = 0.6, echo: walls = 0.6, loop = false, to = null } = {}) => {
      const source = context.createBufferSource(), volume = context.createGain(), far = context.createBiquadFilter(), straight = context.createGain(), round = context.createGain(); source.buffer = get(name); source.loop = loop; source.playbackRate.value = rate; volume.gain.value = gain; far.type = 'lowpass'; far.frequency.value = Math.min(dull, context.sampleRate * 0.45); far.Q.value = 0.4; straight.gain.value = dry; round.gain.value = walls;
      source.connect(far).connect(volume); volume.connect(straight).connect(to || out); if (!to) volume.connect(round).connect(room); source.start(context.currentTime + delay, loop ? random() * source.buffer.duration : 0); source.onended = () => { for (const node of [source, far, volume, straight, round]) node.disconnect(); }; return { source, volume };
    };
    let hush = null, talk = null; const quiet = context.createGain(), low = context.createGain(); quiet.gain.value = low.gain.value = 0; quiet.connect(out); low.connect(out);
    // the rest is worked out one after another in the background, so that nothing stands still when the sound is switched on
    if (later) { const names = Object.keys(MAKE); const next = () => { const name = names.shift(); if (!name || context.state === 'closed') return; get(name); later(next, 90); }; later(next, 400); }
    return {
      set({ level: to = 0, talk: words = 0 }) {
        if (!talk && words > 0) { talk = play('talk', { gain: 1, dull: 1250, dry: 0.35, echo: 0.8, loop: true, to: low }); } low.gain.setTargetAtTime(0.18 * words, context.currentTime, words > 0.5 ? 0.25 : 0.9);
        if (!hush && to > 0) { hush = context.createBufferSource(); hush.buffer = get('air'); hush.loop = true; hush.connect(quiet); hush.start(); } quiet.gain.setTargetAtTime(0.0105 * to, context.currentTime, 0.45); },
      play,
      claps(k, delay) { // some begin, the others follow, and it thins out at the end
        const long = 1.5 + 5.6 * k * k, now = context.currentTime + delay; for (const [name, gain, tail] of [['few', 0.17 + 0.10 * k, 1.1], ['many', 0.52 * smooth(0.12, 1, k), 0.7 + 1.1 * k]]) { if (gain < 0.004) continue; const s = play(name, { gain: 0, delay, dull: 5200 + 3800 * k, loop: true, dry: 0.55, echo: 0.8, rate: 0.97 + 0.06 * random() }), g = s.volume.gain; g.setValueAtTime(0, now); g.linearRampToValueAtTime(gain * 0.5, now + 0.22); g.linearRampToValueAtTime(gain, now + 0.35 + 0.5 * k); g.setValueAtTime(gain, now + long * 0.55); g.setTargetAtTime(0, now + long * 0.55, tail * 0.42); s.source.stop(now + long + tail * 2.2); }
      },
    };
  });
  const does = (what) => { if (!audio.on || !hall.made) return false; what(hall.made); return true; };
  const api = {
    hush({ level: to = 1, talk = 0 } = {}) { level = to; hall.set({ level: to, talk }); },
    cough() { return does((h) => h.play(random() < 0.5 ? 'cough1' : 'cough2', { gain: 0.075 + 0.05 * random(), rate: 0.86 + 0.3 * random(), dull: 1500 + 900 * random(), dry: 0.25, echo: 0.9 })); },
    rustle() { return does((h) => h.play('cloth', { gain: 0.03 + 0.02 * random(), rate: 0.85 + 0.35 * random(), dull: 2600, dry: 0.4, echo: 0.6 })); },
    applause(k = 0.3, { delay = 0.25 } = {}) { return does((h) => h.claps(clamp(k, 0.05, 1), delay)); },
    swell({ delay = 0.1 } = {}) { return does((h) => { h.play('ah', { gain: 0.17, delay, dull: 2600, dry: 0.4, echo: 0.8 }); h.claps(0.72, delay + 0.75); }); },
    groan(k = 1, { delay = 0.12 } = {}) { return does((h) => h.play('oh', { gain: 0.19 * clamp(k, 0.1, 1), rate: 0.97 + 0.06 * random(), delay, dull: 1500 + 900 * k, dry: 0.4, echo: 0.8 })); },
    update(dt, { quiet = false } = {}) { if (!quiet || level <= 0) return; wait -= dt; if (wait <= 0) { wait = 10 + 20 * random(); if (random() < 0.6) api.cough(); else api.rustle(); } },
  };
  return api;
}
