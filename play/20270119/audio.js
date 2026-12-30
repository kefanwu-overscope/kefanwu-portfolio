// Sound inside a play: made here, never downloaded. Off is silent, on starts from the visitor's own click.
//
// Two ways lead to the ears. audio.out is the play's own: it goes quiet while the play is paused and while the bot shows the game. The machine's
// buttons, bells and results (audio.machine) have a way of their own, so a button still sounds in a pause. The music (music.js) has a third one: audio.join.
// tone, noise and buffer cover most needs; cue('good') plays one of the machine's words or one a play adds; voice() is a sound that runs on.
const RATES = { tick: 1 / 15, press: 0.03, release: 0.03, miss: 0.12, good: 0.06 }; // seconds between two of the same at least

// A struck bell: the partials of a small brass bell, the high ones gone first.
function bell(sound, freq, { gain = 1, delay = 0, seconds = 0.7 } = {}) {
  for (const [ratio, level, share] of [[0.5, 0.1, 1], [1, 0.2, 0.9], [1.19, 0.08, 0.7], [1.5, 0.05, 0.6], [2, 0.11, 0.5], [2.66, 0.05, 0.3], [3.76, 0.03, 0.16]]) sound.tone({ freq: freq * ratio, seconds: seconds * share, gain: level * gain, attack: 0.002, delay });
  sound.noise({ seconds: 0.012, gain: 0.05 * gain, filter: 'highpass', freq: 5200, attack: 0.001, delay });
}
// The machine's words (look B, tools/studio-play-20270119/look/SYSTEM.md, "Sound words"). Each gets the sounds and { gain, rate, delay }.
export const CUES = {
  // a button goes down, and comes back softer
  press(s, { gain, delay }) { s.noise({ seconds: 0.016, gain: 0.5 * gain, freq: 1500, q: 0.7, attack: 0.001, delay }); s.tone({ freq: 200, to: 130, seconds: 0.07, gain: 0.34 * gain, attack: 0.002, delay }); },
  release(s, { gain, delay }) { s.noise({ seconds: 0.012, gain: 0.26 * gain, freq: 2300, q: 0.7, attack: 0.001, delay }); s.tone({ freq: 260, to: 190, seconds: 0.045, gain: 0.13 * gain, attack: 0.002, delay }); },
  // a relay: a sign lights, a switch flips
  clunk(s, { gain, delay }) { s.noise({ seconds: 0.01, gain: 0.34 * gain, freq: 3200, q: 0.9, attack: 0.0008, delay }); s.tone({ freq: 110, to: 82, seconds: 0.11, gain: 0.36 * gain, attack: 0.002, delay }); s.noise({ seconds: 0.012, gain: 0.2 * gain, freq: 1900, q: 0.9, attack: 0.0008, delay: delay + 0.021 }); },
  // the display counts, a lamp of the row lights
  tick(s, { gain, delay }) { s.noise({ seconds: 0.009, gain: 0.36 * gain, freq: 3800, q: 1.2, attack: 0.0006, delay }); },
  // 3, 2, 1; go is a third higher
  bell(s, { gain, delay }) { bell(s, 784, { gain, delay }); },
  go(s, { gain, delay }) { bell(s, 988, { gain: 1.1 * gain, delay }); },
  good(s, { gain, rate, delay }) { bell(s, 1175 * rate, { gain: 0.62 * gain, delay, seconds: 0.3 }); bell(s, 1568 * rate, { gain: 0.62 * gain, delay: delay + 0.075, seconds: 0.36 }); },
  // wood, no buzzer
  miss(s, { gain, delay }) { s.tone({ freq: 168, to: 74, seconds: 0.2, gain: 0.5 * gain, attack: 0.002, delay }); s.tone({ freq: 318, to: 210, seconds: 0.06, gain: 0.2 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.05, gain: 0.5 * gain, filter: 'lowpass', freq: 700, attack: 0.001, delay }); },
  best(s, { gain, delay }) { for (const i of [0, 1, 2]) bell(s, 988, { gain: 0.95 * gain, delay: delay + 0.12 * i, seconds: i === 2 ? 1.1 : 0.6 }); },
  end(s, { gain, delay }) { s.cue('clunk', { gain: 0.7 * gain, delay }); bell(s, 587, { gain: 0.95 * gain, delay: delay + 0.05, seconds: 0.8 }); },
};
// The hall at the edge of hearing (for the room, not for a play): lamps and transformers.   audio.voice(HUM)
export const HUM = (context, out) => { const all = context.createGain(); all.gain.value = 0.02; all.connect(out); for (const [freq, level] of [[100, 0.6], [200, 0.3], [301, 0.1]]) { const one = context.createOscillator(), gain = context.createGain(); one.frequency.value = freq; gain.gain.value = level; one.connect(gain).connect(all); one.start(); } return { set({ level = 1 }) { all.gain.setTargetAtTime(0.02 * level, context.currentTime, 0.4); } }; };

export function createAudio({ context = null, on = false, onChange = () => {} } = {}) {
  let master = null, mine = null, wanted = on, closed = false, muffled = false, hushed = false, own = {}, tell = null;
  const buffers = new Map(), waiting = [], last = {};
  function wire() {
    if (master || !context) return;
    master = context.createGain(); master.gain.value = 0;
    mine = context.createGain(); mine.gain.value = hushed ? 0 : 1; mine.connect(master);
    // (many strings at once stay below full scale)
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 12; limit.attack.value = 0.002; limit.release.value = 0.16;
    // and what the limiter is too slow for (the first two milliseconds of a knock) is rounded off, not cut: linear to 0.7, never over 0.92
    const round = context.createWaveShaper(), curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, over = Math.abs(x) - 0.7; curve[i] = over > 0 ? Math.sign(x) * (0.7 + 0.28 * Math.tanh(over / 0.28)) : x; } round.curve = curve;
    master.connect(limit).connect(round).connect(context.destination);
    for (const build of waiting.splice(0)) build(api);
  }
  const ramp = (node, to, seconds) => { const at = context.currentTime; node.gain.cancelScheduledValues(at); node.gain.setValueAtTime(node.gain.value, at); node.gain.linearRampToValueAtTime(to, at + seconds); };
  function level() { if (master) ramp(master, wanted && !muffled ? 1 : 0, 0.04); }
  // Safe to call on every press: the browser starts the sound only then.
  function wake() {
    if (closed || !wanted || (master && context.state === 'running' && master.gain.value > 0.99)) return;
    if (!context) { const Context = globalThis.AudioContext || globalThis.webkitAudioContext; try { context = Context ? new Context({ latencyHint: 'interactive' }) : null; } catch { context = null; } }
    wire();
    if (context && context.state !== 'running' && context.state !== 'closed') context.resume().catch(() => {});
    level();
  }
  const live = () => !!master && wanted && !closed;
  // The same tools twice: for the play (through `mine`) and for the machine's words (straight to the master).
  const tools = (way) => {
    // gain, up to a level and away again: a node to play through
    function shape({ gain = 0.2, attack = 0.004, seconds = 0.2, at }) {
      const node = context.createGain();
      node.gain.setValueAtTime(0.0001, at); node.gain.linearRampToValueAtTime(gain, at + attack);
      node.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(attack + 0.01, seconds));
      node.connect(way());
      return node;
    }
    const kit = {
      // one note: { freq, to (glides there), seconds, gain, type, attack, delay }
      tone({ freq = 440, to = 0, seconds = 0.2, gain = 0.12, type = 'sine', attack, delay = 0 } = {}) {
        if (!live()) return null;
        const at = context.currentTime + delay, source = context.createOscillator();
        source.type = type; source.frequency.setValueAtTime(freq, at);
        if (to) source.frequency.exponentialRampToValueAtTime(to, at + seconds);
        source.connect(shape({ gain, attack, seconds, at })); source.start(at); source.stop(at + seconds + 0.05);
        return source;
      },
      // a burst of noise through a filter: { seconds, gain, filter: 'bandpass' | 'lowpass' | 'highpass', freq, q, attack, delay }
      noise({ seconds = 0.2, gain = 0.12, filter = 'bandpass', freq = 1200, q = 0.8, attack, delay = 0 } = {}) {
        if (!live()) return null;
        const at = context.currentTime + delay, source = context.createBufferSource(), shaped = context.createBiquadFilter();
        source.buffer = api.buffer('noise', 1, (data) => { let seed = 1; for (let i = 0; i < data.length; i++) { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x297a2d39 | 0; data[i] = (seed >>> 0) / 2147483648 - 1; } });
        source.loop = true; shaped.type = filter; shaped.frequency.value = freq; shaped.Q.value = q;
        source.connect(shaped).connect(shape({ gain, attack, seconds, at })); source.start(at, (at * 7.13) % 0.9); source.stop(at + seconds + 0.05);
        return source;
      },
      // play a buffer: { gain, rate, delay, loop }. Returns { source, gain } for a sound that is steered while it sounds.
      play(made, { gain = 0.5, rate = 1, delay = 0, loop = false } = {}) {
        if (!live() || !made) return null;
        const source = context.createBufferSource(), node = context.createGain();
        source.buffer = made; source.loop = loop; source.playbackRate.value = rate; node.gain.value = gain;
        source.connect(node).connect(way()); source.start(context.currentTime + delay);
        source.onended = () => { source.disconnect(); node.disconnect(); };
        return { source, gain: node };
      },
      buffer: (...given) => api.buffer(...given), cue: (name, options) => say(kit, name, options),
    };
    return kit;
  };
  // cue('good', { gain, rate, delay }): one of the machine's words, or one of the play's own (cues), which gets whatever else it is given too. False if it did not sound.
  function say(kit, name, { gain = 1, rate = 1, delay = 0, ...more } = {}) {
    if (!live()) return false;
    const word = own[name] || CUES[name]; if (!word) throw new Error(`No sound '${name}'.`);
    const at = context.currentTime + delay; if (last[name] !== undefined && at - last[name] < (word.gap ?? RATES[name] ?? 0.02) && at >= last[name]) return false;
    last[name] = at; word(kit, { ...more, gain, rate, delay }); tell?.(name); return true;
  }
  const api = {
    get on() { return wanted; }, get context() { return context; }, get out() { return mine; }, get now() { return context?.currentTime || 0; },
    get running() { return live() && context.state === 'running'; },
    set(value) { wanted = !!value; if (wanted) wake(); else level(); onChange(wanted); },
    wake, ...tools(() => mine), machine: tools(() => master),
    // the music's: its way into the common one, before the limiter; and told(word) for every word that sounds, so that it can step back
    join(node) { node.connect(master); }, listen(told) { tell = told; },
    // your own words, or others in place of the machine's: cues({ crunch(sound, { gain, rate, delay }) { sound.noise({ ... }); } })
    cues(more) { own = { ...own, ...more }; },
    // build(audio) once, as soon as there is a context
    ready(build) { if (master) build(api); else waiting.push(build); },
    // A sound that runs on (a motor, an arc). build(context, out) makes it once there is a context and returns { set(values) }; the voice's own set()
    // may be called from the first frame on: while there is no sound it only remembers the last values.
    voice(build) { let made = null, values = null; api.ready(() => { made = build(context, mine); if (values) made.set?.(values); }); return { set(next) { values = next; made?.set?.(next); }, get made() { return made; } }; },
    // a sound worked out once: fill(data, rate) writes one channel
    buffer(name, seconds, fill) {
      if (!context) return null;
      if (!buffers.has(name)) { const made = context.createBuffer(1, Math.max(1, Math.round(seconds * context.sampleRate)), context.sampleRate); fill(made.getChannelData(0), context.sampleRate); buffers.set(name, made); }
      return buffers.get(name);
    },
    // (the frame's: the play's own way is shut in a pause and while the bot plays)
    hush(value) { value = !!value; if (value === hushed) return; hushed = value; if (mine) ramp(mine, hushed ? 0 : 1, 0.12); },
    pause(value) { muffled = value; level(); if (!context || context.state === 'closed') return; if (value) context.suspend?.().catch(() => {}); else if (wanted) context.resume?.().catch(() => {}); },
    dispose() {
      if (closed) return; closed = true; wanted = false; level(); buffers.clear();
      // (let the last note fall before the door shuts)
      const ending = context; if (ending && ending.state !== 'closed') setTimeout(() => ending.close?.().catch(() => {}), 80);
    },
  };
  if (wanted) wake();
  return api;
}
