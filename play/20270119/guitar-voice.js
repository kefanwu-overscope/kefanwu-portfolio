// The guitar's sound in the browser: starts the audio thread with guitar-dsp.js, hands it what the rules say (guitar-core.js), and keeps out
// of the way otherwise. Nothing is made or fetched before unlock() is called. unlock() must be called from the visitor's own click, key or
// lifted finger: browsers keep sound shut before that. guard(element) does it on every such event until the sound runs.
//
//   const sound = guitarSound({ pickups: guitar.pickups, body: 'solid', audio: ctx.audio });   // in the plays' shared frame
//   sound.send(act(state, event)); ... sound.dispose();
// With `audio` (audio.js of the frame) the context, the Sound button, the pause on a hidden page and the end belong to the frame, and the
// guitar plays into audio.out. Without it (a bench, a test) guitarSound() makes and guards a context of its own.
// With `pedals` (a name to remember them under) the board of guitar-pedals.js stands behind the guitar and `sound.pedals` is its rack: choose, step, set.
import { createRack } from './guitar-pedals.js';

const FILE = new URL('./guitar-dsp.js', import.meta.url).href, BOARD = new URL('./guitar-pedals.js', import.meta.url).href;
const BEFORE_LIMITER = 0.6; // into the frame, whose limiter lifts everything by 3 dB and presses what is loud: at this level it lifts the guitar to about its own loudness and has next to nothing to press (measured, guitar.md)
const LATE = 0.35; // seconds: a pluck that waited longer than this for the sound to start is dropped, not played late (chosen)

// In the arcade the guitar stood 5 to 10 LU above the other games (-15 to -16 LUFS beside -21 to -26): it and the Solo go in this much lower. Who takes the voice apart from the frame (the Solo, before its overdrive) says `whole`.
export const AMONG = 0.63;
const among = ({ out, whole }) => { if (whole) return out; const node = out.context.createGain(); node.gain.value = AMONG; node.connect(out); return node; };
export function guitarSound({ pickups, body = 'solid', muted = false, context = null, audio = null, onstate = null, pedals = null, first = null } = {}) {
  const own = !context && !audio, loud = audio ? BEFORE_LIMITER : 1, live = own || Boolean(audio), settings = { pickup: 0, volume: 1, tone: 1 }, waiting = []; // (live: a loudspeaker's context, that can be shut)
  const rack = pedals ? createRack({ place: pedals, first, send: (list) => board?.(list) }) : null; let board = null; // (board: hands events to the pedals once they are there)
  let node = null, building = null, over = false, goal = null, quiet = muted, leave = [], beat = 0;
  const now = () => performance.now() / 1000, state = () => (over ? 'ended' : !context ? 'locked' : !node ? 'starting' : context.state === 'running' ? 'running' : 'locked'), tell = () => onstate?.(state());

  async function build() {
    const options = { pickups, body };
    try {
      if (!context.audioWorklet) throw new Error('no audio thread here');
      const [, behind] = await Promise.all([context.audioWorklet.addModule(FILE), rack ? context.audioWorklet.addModule(BOARD).then(() => true, () => false) : false]); if (over) return; // (without the pedals the guitar still plays)
      const made = new AudioWorkletNode(context, 'studio-guitar', { numberOfInputs: 0, numberOfOutputs: behind ? 2 : 1, outputChannelCount: behind ? [2, 1] : [2], processorOptions: options }); let last = made;
      if (behind) { last = new AudioWorkletNode(context, 'studio-pedals', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { level: loud } }); made.connect(last, 0, 0); made.connect(last, 1, 1); board = (list) => last.port.postMessage(list); }
      node = { post: (list) => made.port.postMessage(list), end: () => { for (const one of new Set([made, last])) { one.port.postMessage('end'); one.disconnect(); } }, kind: 'worklet' }; last.connect(goal);
    } catch { // an old browser, or a page not served over https: the same code on the page's own thread, with more delay
      const [{ GuitarVoice }, { Board }] = await Promise.all([import('./guitar-dsp.js'), import('./guitar-pedals.js')]); if (over) return;
      const voice = new GuitarVoice(context.sampleRate, options), after = rack ? new Board(context.sampleRate, { level: loud }) : null, [l, r, lead] = [0, 1, 2].map(() => new Float32Array(1024)), made = context.createScriptProcessor(1024, 0, 2), timed = (e) => (e.at === undefined ? e : { ...e, d: Math.max(0, e.at - context.currentTime) });
      made.onaudioprocess = ({ outputBuffer: b }) => { if (!after) return voice.process(b.getChannelData(0), b.getChannelData(1)); voice.process(l, r, 1024, lead); after.process(l, r, lead, b.getChannelData(0), b.getChannelData(1)); };
      if (after) board = (list) => list.forEach((e) => after.handle(timed(e)));
      node = { post: (list) => list.forEach((e) => voice.handle(timed(e))), end: () => { made.onaudioprocess = null; made.disconnect(); }, kind: 'page' }; made.connect(goal);
    }
    node.post([{ t: 'control', ...settings, level: quiet ? 0 : loud }]); board?.([{ t: 'level', v: quiet ? 0 : loud }, { t: 'beat', v: beat }, { t: 'pedals', set: rack.all() }]); flush(); tell();
  }
  function flush() {
    if (!node || (live && context.state !== 'running')) return;
    const t = now(), list = waiting.splice(0).filter((w) => w.e.t !== 'pluck' || t - w.t < LATE).map((w) => w.e); if (list.length) node.post(list);
  }
  const woke = () => { if (!over) { flush(); tell(); } };
  const hidden = () => { if (!own || !context || over) return; if (document.hidden) { node?.post([{ t: 'stop' }]); setTimeout(() => { if (document.hidden && !over) context.suspend().catch(() => {}); }, 60); } else context.resume().catch(() => {}); };
  const api = {
    unlock() { // returns a promise that is settled once the sound can be heard, or not yet
      if (over || (audio && !context)) return Promise.resolve(false); // (the frame has no context yet: ready() below comes back)
      if (!context) { const Context = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Context) return Promise.resolve(false); context = new Context({ latencyHint: 'interactive' }); document.addEventListener('visibilitychange', hidden); }
      if (!building) { goal = audio ? among(audio) : context.destination; building = build(); context.addEventListener?.('statechange', woke); }
      const awake = own && context.state !== 'running' ? context.resume().catch(() => {}) : null; // (asked for inside the visitor's own event)
      return Promise.all([building, awake]).then(() => { flush(); return state() === 'running'; });
    },
    guard(element) { // opens the sound at the first click, key or lifted finger on the element (a finger only laid down does not count for browsers)
      const names = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'], go = () => { if (state() !== 'running') api.unlock(); };
      names.forEach((n) => element.addEventListener(n, go, { capture: true, passive: true })); leave.push(() => names.forEach((n) => element.removeEventListener(n, go, { capture: true })));
    },
    send(events) {
      if (over || !events?.length) return;
      if (events.some((e) => e.t === 'stop')) board?.([{ t: 'stop' }]); // (its echo and its room, too)
      for (const e of events) if (e.t === 'control') for (const k of Object.keys(settings)) if (Number.isFinite(e[k])) settings[k] = e[k];
      if (node && (!live || context.state === 'running') && !waiting.length) node.post(events); else { const t = now(); for (const e of events) waiting.push({ t, e }); if (waiting.length > 200) waiting.splice(0, waiting.length - 200); flush(); }
    },
    get muted() { return quiet; },
    set muted(on) { quiet = Boolean(on); node?.post([{ t: 'control', level: quiet ? 0 : loud }]); board?.([{ t: 'level', v: quiet ? 0 : loud }]); },
    pedals: rack,
    gate(to, at) { board?.([{ t: 'gate', to, at }]); }, // 1 or 0 at a moment of the context's clock: the guitar before the echo and the room, which ring on
    beat(seconds) { beat = seconds; board?.([{ t: 'beat', v: beat }]); }, // (a song's beat: the echo's repeats fall on it)
    get state() { return state(); },
    get way() { return node?.kind || null; },
    get delay() { return context && node ? (context.baseLatency || 0) + (context.outputLatency || 0) : null; }, // seconds from here to the loudspeaker, as far as the browser says
    dispose() {
      if (over) return; over = true; leave.forEach((f) => f()); leave = []; if (own) document.removeEventListener?.('visibilitychange', hidden); waiting.length = 0;
      node?.post([{ t: 'stop' }]); board?.([{ t: 'stop' }]); rack?.dispose(); const last = node, c = context; node = null; board = null;
      setTimeout(() => { last?.end(); c?.removeEventListener?.('statechange', woke); if (own && c) c.close?.().catch(() => {}); }, 60); // (let the strings fall silent first: no click)
    },
  };
  if (audio) audio.ready((given) => { if (!over) { context = given.context; api.unlock(); } });
  return api;
}
