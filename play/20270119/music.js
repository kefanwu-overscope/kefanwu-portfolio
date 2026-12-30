// The music under a game: loops in layers that run in step on the audio clock, and an ending. Our own pieces, packed by tools/studio-play-20270119/music-pack.mjs.
// How a game names its music and steers it: README.md, "Music". Which game has which piece: MUSIC in names.js.
//
// A decoded minute of stereo takes 23 MB, so no layer is ever decoded whole: its MP3 file (a megabyte a minute, every frame of it stands for itself) is read in pieces of about eight
// seconds, one piece at a time, each laid on the clock to the sample and crossed with the next for ten milliseconds. A layer that is silent costs nothing but its file.
// (<audio loop> was tried: it loses 6 to 21 ms at every seam. README, "Music", has the numbers.)
export const PIECE = 8, SEAM = 0.01, AHEAD = 3, FRAME = 1152; // seconds: a piece, where two of them cross, how long before its end the next one is made ready; samples in a frame of the file
export const LEVEL = 0.36; // the whole of it under the game's sounds
const LEAD = 4, JOIN = 0.12, COUNT = { start: 0.55, attract: 0.55, countdown: 1, running: 1, paused: 0, done: 0.55 }; // frames read before a piece so that the decoder has settled; seconds until a layer that is called can sound; how loud in each state
const OPEN = 20000, SHUT = 460; // it goes dull as it goes silent in a pause: everything above this (Hz) is taken away
const DUCKS = new Set(['bell', 'go', 'good', 'miss', 'best', 'end']), KEPT = 'kw-arcade-music'; // the machine's words that make the music step back; localStorage: 'off', for all games
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mod = (x, n) => ((x % n) + n) % n;

/* ---------- the clock: whole samples of the device, no sound in here ---------- */
// list: what music-pack.mjs wrote. zero: the sample at which the loop begins (it may be begun anew)
export function createClock(list, rate) {
  const k = rate / list.rate, loop = Math.round(list.length * k), many = Math.max(1, Math.round(list.length / list.rate / PIECE)), step = list.length % 160 ? 1 : 160, first = Math.round(list.start * k), seam = Math.round(SEAM * rate);
  const edges = Array.from({ length: many + 1 }, (_, i) => (i === many ? loop : Math.round(Math.round(i * list.length / many / step) * step * k))), beats = Math.round(loop / rate * list.bpm / 60);
  const clock = {
    rate, loop, edges, beats, seam, first, zero: 0, begun: false, // (first: where the loop, or an ending, begins in its decoded file)
    place: (at) => mod(at - clock.zero, loop),
    // the first beat at or after a sample (each: 0.5 for half beats, `list.beats` for bars)
    next(at, each = 1) { const n = Math.round(beats / each), here = clock.place(at), i = Math.ceil(here * n / loop - 1e-9); return at - here + Math.round(i * loop / n); },
    // what has to sound from a sample on: until where, and where that lies in the loop
    piece(at) { const from = clock.place(at); let i = 0; while (edges[i + 1] <= from) i++; return { at, from, long: edges[i + 1] - from, index: i }; },
    // which frames of the file hold it (with the seam behind it), and where in the decoded frames it begins. (Frames from a multiple of five on: 0.12 s is a whole number of samples at every usual rate)
    frames({ from, long }, all) {
      const a = Math.max(0, Math.floor((Math.floor((list.start + from / k) / FRAME) - LEAD) / 5) * 5), b = Math.min(all, Math.ceil((list.start + (from + long + seam) / k) / FRAME) + 2);
      return { a, b, offset: first + from - Math.round(a * FRAME * k) };
    },
  };
  return clock;
}
// how loud one layer is wanted: 0 to 1
export function wanted(name, layer, { phase, heat, mood }) {
  const playing = phase === 'countdown' || phase === 'running' || phase === 'paused', { gain = 1 } = layer;
  if (layer.mood && (playing || !layer.start) && layer.mood !== mood) return 0;
  if (!playing) return !layer.heat && (name === 'base' || layer.start) ? gain : 0;
  if (!layer.heat) return gain; const [from, to] = layer.heat; return gain * Math.sin(clamp((heat - from) / ((to - from) || 1)) * Math.PI / 2);
}

export const savesData = () => !!(globalThis.navigator?.connection?.saveData || globalThis.matchMedia?.('(prefers-reduced-data: reduce)').matches);
const touched = () => globalThis.navigator?.userActivation?.hasBeenActive ?? true; // (a browser that does not know it lets no sound start before a touch either)
const keptOn = () => { try { return localStorage.getItem(KEPT) !== 'off'; } catch { return true; } };

/* ---------- the player ---------- */
// audio: audio.js. folder: where the files lie. The rest is for tests, but for two: ease, how fast a layer of the heat comes and goes (tau, seconds); clean, a new piece is
// silent until its first sample (without it a rounded clock may let that one through at full height, a small click: the hall has it, the games as soon as somebody has listened to them with it).
export function createMusic({ audio, folder = new URL('../../assets/play/20270127/loops/', import.meta.url), load = (url, options) => fetch(url, options), saves = savesData, may = touched, awake = () => audio.running, ahead = AHEAD, clockwork = true, ease = [0.25, 0.8], clean = false }) {
  let own = null, list = null, clock = null, context = null, nodes = null, on = keptOn(), closed = false, stopped = false, phase = '', heat = 0, mood = null, sounding = null, ending = null, timer = 0, reading = null, lost = false, waiting = false, live = 0, most = 0, line = Promise.resolve();
  const layers = new Map(), ends = new Map(), abort = new AbortController(), saving = saves();
  const now = () => Math.ceil(context.currentTime * clock.rate), heard = () => on && !stopped && !closed && phase !== '' && phase !== 'failed';
  const place = (file) => new URL(file, own.folder ? new URL(`../../assets/play/${own.folder}/`, import.meta.url) : folder); // (a set made later lies in a folder of its own, named in names.js)
  // from where it is now towards a value, softly; what was planned before is forgotten. (tau: after three of it 95 percent of the way)
  const go = (param, value, tau, at = 0) => { const t = context.currentTime; param.cancelScheduledValues(t); param.setTargetAtTime(value, Math.max(t, at), tau); };
  // one thing at a time, in the order asked for: a phone never decodes two pieces at once
  const inLine = (job) => (line = line.then(job, job));

  // the way to the ears: each layer -> level (the state of the game) -> tone (dull in a pause) -> duck (steps back for a word) -> gate (the switch) -> the frame's own way, before its limiter
  function wire() {
    if (nodes || !context) return; const gain = (value) => { const node = context.createGain(); node.gain.value = value; return node; };
    nodes = { level: gain(0), tone: context.createBiquadFilter(), duck: gain(1), gate: gain(LEVEL * (own?.level ?? 1)) }; nodes.tone.type = 'lowpass'; nodes.tone.Q.value = -3; nodes.tone.frequency.value = OPEN;
    nodes.level.connect(nodes.tone).connect(nodes.duck).connect(nodes.gate); audio.join(nodes.gate);
  }

  /* ---------- the files: the list, then one after the other, the first one played while it still comes ---------- */
  async function read(one) {
    const answer = await load(place(one.file), { signal: abort.signal }); if (!answer.ok) throw new Error(`${answer.status}`);
    const reader = answer.body?.getReader?.(); one.bytes = new Uint8Array(one.size); one.have = 0;
    const take = (part) => { if (one.have + part.length > one.size) throw new Error('longer than its list says'); one.bytes.set(part, one.have); one.have += part.length; };
    if (reader) for (;;) { const { done, value } = await reader.read(); if (done) break; if (closed) return; take(value); if (one === layers.values().next().value) pump(); } else take(new Uint8Array(await answer.arrayBuffer()));
    if (one.have !== one.size) throw new Error('cut off'); one.whole = true;
  }
  // (the mood that is wanted next comes first)
  const missing = () => [...layers.values(), ...ends.values()].filter((one) => !one.whole).sort((a, b) => (b.mood === mood && !!mood) - (a.mood === mood && !!mood))[0];
  async function fetchAll() {
    try {
      if (!list) {
        const answer = await load(place(`${own.set}.json`), { signal: abort.signal }); if (!answer.ok) throw new Error(`${answer.status}`); const got = await answer.json(); if (closed) return; list = got; clock = createClock(list, context.sampleRate);
        const entry = ([name, { bytes, ...one }]) => [name, { name, ...one, size: bytes, bytes: null, have: 0, whole: false, node: null, sources: new Set(), next: null, goal: 0, since: 0, busy: false, cut: false, dead: false, buffer: null }];
        const rank = (one) => (one.name === 'base' ? 0 : one.start ? 1 : one.heat ? 3 : 2); for (const [name, one] of Object.entries(list.layers).map(entry).sort((a, b) => rank(a[1]) - rank(b[1]))) layers.set(name, one); for (const [name, one] of Object.entries(list.endings || {}).map(entry)) ends.set(name, one);
      }
      for (let one = missing(); one && heard() && audio.on && !closed; one = missing()) { await read(one); pump(); }
    } catch { if (!closed) lost = true; } // (offline, or no such file: the game goes on without; asked for again at the next start)
  }

  /* ---------- pieces ---------- */
  const weigh = (buffer) => buffer.length * buffer.numberOfChannels * 4, hold = (buffer) => { live += weigh(buffer); most = Math.max(most, live); return buffer; }, drop = (buffer) => { live -= weigh(buffer); };
  const decode = async (one, a, b) => hold(await context.decodeAudioData(one.bytes.buffer.slice(a * one.frame, b * one.frame)));
  const fade = (gain, from, to, at, seconds) => { gain.setValueAtTime(from, at); gain.linearRampToValueAtTime(to, at + seconds); }, alive = (one) => { for (const item of one.sources) if (!item.gone) return true; return false; };
  // lets go of what sounds: softly, from a moment on (in seconds of the clock)
  function retire(one, at, seconds) {
    for (const item of [...one.sources]) { if (item.gone) continue; item.gone = true; const t = Math.max(at, context.currentTime), { gain } = item.gain; if (item.from >= t) { try { item.source.stop(); } catch {} item.end?.(); continue; } /* (it has not begun: it never will) */ const left = Math.min(seconds, item.until - t); if (left < SEAM) continue; /* (it is going already) */ if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t); else gain.cancelScheduledValues(t); gain.setTargetAtTime(0, t, left / 6); try { item.source.stop(t + left); } catch {} }
  }
  function sound(one, buffer, { at, offset, long, into }) {
    const { rate, seam } = clock, source = context.createBufferSource(), gain = clean ? new GainNode(context, { gain: 0 }) : context.createGain(), t = at / rate, item = { source, gain, from: t, until: long ? (at + long + seam) / rate : Infinity, gone: false, end() { if (!item.end) return; item.end = null; source.onended = null; source.disconnect(); gain.disconnect(); source.buffer = null; drop(buffer); one.sources.delete(item); } };
    source.buffer = buffer; source.connect(gain).connect(into); fade(gain.gain, 0, 1, t, SEAM); one.sources.add(item); source.onended = () => item.end?.();
    if (long) { fade(gain.gain, 1, 0, (at + long) / rate, SEAM); source.start(t, offset / rate, (long + seam) / rate); } else source.start(t, offset / rate); return item;
  }
  const needed = (one, t) => one.goal > 0 || (one.since > t && alive(one)); // (while it fades it still has to sound)
  // makes the next piece of a layer and lays it on the clock. False: its bytes are not here yet
  async function piece(one) {
    const start = one.next, turn = one.cut; if (start === null) return true; const part = clock.piece(start), { a, b, offset } = clock.frames(part, one.size / one.frame); if (b * one.frame > one.have) return false; // (it stays the next one: asked from now on instead, what still sounds would be laid over itself with every look, ever louder)
    let buffer; try { buffer = await decode(one, a, b); } catch { one.dead = true; return false; }
    // what has changed while it was decoded: somebody left, the loop was begun anew, or it took too long
    if (closed || one.next !== start || one.cut !== turn || !needed(one, now())) { drop(buffer); return !closed; }
    const late = Math.max(0, now() + Math.round(0.02 * clock.rate) - start), at = start + late, t = at / clock.rate; if (late >= part.long - clock.seam) { drop(buffer); one.next = null; return true; }
    if (!one.node) { one.node = context.createGain(); one.node.gain.value = 0; one.node.connect(nodes.level); }
    if (one.cut) { retire(one, t, 0.12); one.cut = false; } else if (!alive(one)) { const { gain } = one.node; gain.cancelScheduledValues(context.currentTime); gain.setValueAtTime(0, t); gain.setTargetAtTime(one.goal, t, one.tau); }
    sound(one, buffer, { at, offset: offset + late, long: part.long - late, into: one.node }); clock.begun = true; one.next = start + part.long; return true;
  }
  // Looks after everything four times a second: what has to be fetched, which piece comes next, what has fallen silent.
  function pump() {
    if (closed || !own || !phase) return; if (!heard() || !audio.on) { hushAll(); return; } if (!awake() || !may()) return;
    if (!context) { context = audio.context; if (!context) return; } wire(); if (!reading && !lost && (!list || missing())) reading = fetchAll().finally(() => { reading = null; }); if (!clock) return;
    settle(); const t = now(), near = Math.round(JOIN * clock.rate);
    for (const one of layers.values()) {
      if (one.dead || one.busy || !one.have) continue; if (!needed(one, t)) { if (alive(one)) retire(one, context.currentTime, 0.04); one.next = null; continue; }
      if (one.next === null || one.next < t) { one.next = Math.max(one.from, t + near); if (!clock.begun) clock.zero = one.next; }
      if (one.next - t > ahead * clock.rate) continue;
      one.busy = true; void inLine(() => piece(one)).then((well) => { one.busy = false; if (well && !closed) pump(); });
    }
  }
  function hushAll() { if (!context || !clock) return; for (const one of [...layers.values(), ...ends.values()]) { if (one.sources.size) retire(one, context.currentTime, 0.12); one.next = null; one.goal = one.since = 0; } ending = null; }
  // every layer as loud as the state, the heat and the mood ask for
  function settle() {
    if (!clock || !nodes) return; const inside = phase === 'countdown' || phase === 'running' || phase === 'paused', t = now(), { rate } = clock;
    // a mood begins on a beat, the old one goes a moment later; and not before the new one is here
    let turn = 0; if (mood !== sounding && inside) { const next = [...layers.values()].filter((one) => one.mood === mood); if (next.length && next.every((one) => one.whole || one.dead)) { turn = clock.next(t + Math.round(0.25 * rate)); sounding = mood; } }
    for (const one of layers.values()) {
      const goal = heard() ? wanted(one.name, one, { phase, heat, mood: sounding }) : 0; if (Math.abs(goal - one.goal) < 0.004 && !(goal === 0 && one.goal)) continue; const up = goal > one.goal;
      one.goal = goal; one.tau = one.mood && turn ? 0.35 : one.heat ? ease[up ? 0 : 1] : up ? 0.4 : 0.25; one.from = turn && one.mood === mood ? turn : 0; const at = turn && one.mood ? (one.mood === mood ? turn : turn + Math.round(0.3 * rate)) / rate : 0;
      if (one.node && alive(one)) go(one.node.gain, goal, one.tau, at); if (!goal) one.since = Math.max(t, at * rate) + Math.round(6 * one.tau * rate);
    }
  }

  /* ---------- the ending: decoded when the result is known, begun with the next half beat when it stands there ---------- */
  function prepare(won) {
    const one = ends.get(won ? 'won' : 'lost'); if (one?.busy) return one.busy; if (!one?.whole || one.buffer || one.dead || !heard() || !audio.on || !awake()) return null;
    return one.busy = inLine(async () => { try { const buffer = await decode(one, 0, one.size / one.frame); if (closed) drop(buffer); else one.buffer = buffer; } catch { one.dead = true; } one.busy = null; });
  }
  async function finish(won) {
    const one = ends.get(won ? 'won' : 'lost'), mine = ending = { one: null }; await prepare(won); if (ending !== mine || closed || phase !== 'done' || !one?.buffer || !heard() || !audio.on) return;
    const { rate } = clock, at = clock.next(now() + Math.round(0.08 * rate), 0.5), lead = Math.round((one.lead || 0) * rate / list.rate), back = clock.next(at + Math.round(one.length * rate / list.rate), list.beats), { gain } = nodes.level, { buffer } = one; one.buffer = null; mine.one = one;
    sound(one, buffer, { at: at - lead, offset: clock.first, long: 0, into: nodes.tone }); go(gain, 0, 0.1, at / rate); gain.setTargetAtTime(COUNT.done, back / rate, 0.5); // (the loops run on unheard, and come back at a bar)
  }
  function cutEnding() { if (ending?.one) retire(ending.one, context.currentTime, 0.3); ending = null; }

  const api = {
    // for a game (ctx.music). heat: 0 to 1, how much of the drive layer; mood: which of the moods; stop and play: none at all for a while (STRING THEORY); duck: step back for a moment
    heat(value) { value = clamp(+value || 0); if (Math.abs(value - heat) < 0.015 && value !== 0 && value !== 1) return; if (value === heat) return; heat = value; if (layers.size) pump(); },
    mood(name) { if (name === mood) return; mood = name; sounding ??= name; pump(); },
    stop(seconds = 0.5) { if (stopped) return; stopped = true; if (nodes) { go(nodes.level.gain, 0, seconds / 4); for (const one of layers.values()) { one.goal = one.since = 0; one.next = null; retire(one, context.currentTime, seconds); } cutEnding(); } },
    play() { if (!stopped) return; stopped = false; api.turn(phase || 'start'); },
    duck(depth = 0.6, hold = 0.14) { if (!nodes || closed) return; const t = context.currentTime, { gain } = nodes.duck; gain.cancelScheduledValues(t); gain.setTargetAtTime(depth, t, 0.012); gain.setTargetAtTime(1, t + hold, 0.16); },
    get on() { return on; },

    // the frame's. use: what names.js and the game say, { set, level, first, waits, words, folder }
    use(what) { if (own && what?.set !== own.set) return; own = what?.set && !saving ? what : null; if (!own) return; if (own.waits && !phase) stopped = true; if (own.first && !mood) mood = sounding = own.first; if (nodes) go(nodes.gate.gain, LEVEL * (own.level ?? 1), 0.2); }, get has() { return !!own; },
    turn(next) { // the state of the game
      const before = phase; phase = next === 'loading' || next === 'leaving' ? phase : next; if (closed || !own) return; if ((next === 'start' || next === 'countdown') && lost) lost = false; if (next !== 'done') cutEnding();
      if (nodes) { if (!(next === 'done' && before === 'done')) go(nodes.level.gain, heard() ? COUNT[next] ?? 0 : 0, next === 'paused' ? 0.1 : before === '' || next === 'start' ? 0.4 : 0.18); go(nodes.tone.frequency, next === 'paused' ? SHUT : OPEN, next === 'paused' ? 0.07 : 0.16); }
      else if (!waiting) { waiting = true; audio.ready(() => { if (closed) return; context = audio.context; wire(); go(nodes.level.gain, heard() ? COUNT[phase] ?? 0 : 0, 0.4); }); }
      pump(); if (clockwork && !timer) { const beat = () => { timer = closed ? 0 : setTimeout(beat, 250); pump(); }; timer = setTimeout(beat, 250); }
    },
    // a new go: the loop begins when the count is over (seconds from now), so GO falls on its first beat. Asked again at every lamp: a slow first picture makes the count late
    top(seconds) { if (!clock || !context || !own) return; const zero = Math.round((context.currentTime + seconds) * clock.rate); if (Math.abs(zero - clock.zero) < 0.02 * clock.rate) return; clock.zero = zero; clock.begun = true; for (const one of layers.values()) { one.cut = alive(one); one.next = null; } pump(); },
    prepare(won) { if (clock) void prepare(won); }, end(won) { if (clock && awake()) void finish(won); },
    cue(word) { if (DUCKS.has(word) || own?.words?.includes(word)) api.duck(); },
    set(value) { on = !!value; try { if (on) localStorage.removeItem(KEPT); else localStorage.setItem(KEPT, 'off'); } catch {} if (nodes) go(nodes.level.gain, heard() ? COUNT[phase] ?? 0 : 0, on ? 0.3 : 0.03); pump(); },
    leave() { if (nodes && !closed) go(nodes.level.gain, 0, 0.06); },
    dispose() { if (closed) return; closed = true; clearTimeout(timer); abort.abort(); if (context) for (const one of [...layers.values(), ...ends.values()]) { retire(one, context.currentTime, 0.05); if (one.buffer) drop(one.buffer); one.bytes = one.buffer = null; one.have = 0; setTimeout(() => { for (const item of [...one.sources]) item.end?.(); }, 75); } layers.clear(); ends.clear(); }, // (audio.js shuts the context 80 ms later)
    // for tests
    pump, idle: async () => { await reading; let seen; do { seen = line; await seen; await Promise.resolve(); } while (seen !== line); }, get clock() { return clock; }, get list() { return list; }, get nodes() { return nodes; },
    get memory() { return { live, most, files: [...layers.values(), ...ends.values()].reduce((sum, one) => sum + (one.bytes?.length || 0), 0) }; }, get state() { return { phase, heat, mood: sounding, stopped, lost, layers: Object.fromEntries([...layers].map(([name, one]) => [name, { goal: +one.goal.toFixed(3), pieces: one.sources.size, here: one.whole }])), ending: !!ending?.one }; },
  };
  return api;
}
