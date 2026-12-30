// What one hears in the hall: its music, its hum, one's own steps, and now and then a machine near by. Fetched after the first picture, and only when the visitor wants sound.
// The page (arcade-20270122.js) says when one is in the hall: enter(), leave(why). Everything else is decided here. Notes: tools/studio-play-20270119/hall-music.md
import { createAudio, HUM } from '../audio.js';
import { createMusic } from '../music.js';

export const NEAR = 2.5, FAR = 3; // metres to a machine's middle: nearer, one is with it; farther than FAR one has left it (nothing changes in between)
export const LEVEL = 0.49, BACK = 0.5; // the piece under LEVEL of music.js: 6 dB below the music of the quieter games; what is left of the rest of it beside a machine (6 dB less)
const COME = 0.3, GO = 0.8, STEP_BACK = 1.2, FOLDER = new URL('../../../assets/play/20270129/hall-music/', import.meta.url), KEPT = 'kw-arcade-music'; // seconds with a machine, or away from it, before the music believes it; how long it takes to step back and forward
export const RETURN = { game: [0.6, 2], hidden: [0, 0.3], off: [0, 0.5], first: [0, 0.6] }, LEAVE = { game: 0.4, hidden: 0.12, off: 0.12 }; // [a breath, then so long to rise], and how long it takes to go, by what one was away for (game: also a project page and the résumé)

// Is one with a machine? seat: one sits in it, whatever the metres say. A passer-by who touches the border does not make the music go up and down.
export function createSense(places) {
  let near = false, since = 0;
  return { get near() { return near; }, update(seconds, { x, y, seat = null }) {
    const now = !!seat || places.some(({ middle }) => Math.hypot(middle.x - x, middle.y - y) < (near ? FAR : NEAR)); since = now === near ? 0 : since + seconds;
    if (since > 0 && (seat || since >= (near ? GO : COME))) { near = now; since = 0; } return near;
  } };
}
// A gain that goes from where it is to somewhere else in a straight line. (It works out by itself where it is: not every browser says so while it moves.)
export function createGlide(context, value) {
  const node = new GainNode(context, { gain: value }); let from = value, to = value, start = 0, long = 0;
  const at = (t) => (t <= start ? from : t >= start + long ? to : from + (to - from) * (t - start) / long);
  return { node, get value() { return at(context.currentTime); }, get goal() { return to; }, get ends() { return start + long; }, go(goal, seconds, wait = 0) {
    const t = context.currentTime, here = at(t), { gain } = node; gain.cancelScheduledValues(t); gain.setValueAtTime(here, t); from = here; to = goal; start = t + wait; long = seconds; if (wait) gain.setValueAtTime(here, start); gain.linearRampToValueAtTime(goal, start + seconds);
  } };
}

// context: made in the visitor's own click, if there was one. places: the machines one can play at. after: 'game' if one comes from there. The rest is for tests.
export function createHallSound({ context = null, places, phone = false, after = 'first', folder = FOLDER, ...given }) {
  const audio = createAudio({ context, on: true }), sense = createSense(places); let door = null, step = null, open = false, why = after, timer = 0, beat = 0, paced = 0, foot = false, quiet = 2, bound = false; // (bound: one has pressed Play and is on the last steps to the seat)
  // the hum of the lamps lies between the tones of the piece (100, 200, 301 Hz: 35 to 42 cents over G and D) and is as loud as what is left of it beside a machine: only where there is no music
  const hum = audio.voice(HUM), tend = () => { music.pump(); hum.set({ level: music.has && music.on && !music.state.lost ? 0 : 1 }); };
  // the music's way: how near a machine is (step), whether one is in the hall at all (door), then the common way
  const way = Object.create(audio, { join: { value(node) { step = createGlide(audio.context, sense.near ? BACK : 1); node.connect(step.node); step.node.connect(door.node); audio.join(door.node); } } });
  audio.ready(() => { door = createGlide(audio.context, 0); });
  const music = createMusic({ audio: way, folder, clockwork: false, ease: [0.6, 0.45], clean: true, ...given }); music.use({ set: phone ? 'hall-small' : 'hall', level: LEVEL }); music.heat(1);
  const rise = () => { if (door && !bound && door.goal !== 1) door.go(1, RETURN[why][1], RETURN[why][0]); };

  const api = {
    audio, music, sense, get open() { return open; }, get door() { return door?.value ?? 0; }, get still() { return door?.ends ?? 0; }, get step() { return step?.value ?? 1; }, tap(node) { door.node.connect(node); }, // (still: when the door is where it goes, by the sound's clock; tap: for tests)
    // One is in the hall and wants to hear it. May be called with every press: a browser lets sound begin only then.
    enter() {
      if (open) { audio.wake(); rise(); return; } open = true; clearTimeout(timer); audio.pause(false); audio.wake(); audio.hush(false); rise();
      let on = true; try { on = localStorage.getItem(KEPT) !== 'off'; } catch {} if (on !== music.on) music.set(on); // (the Music line of a game's pause list holds here too)
      if (music.state.lost) music.turn('start'); music.turn('running'); tend(); beat = setInterval(tend, 250); // (a file that did not come is asked for again)
    },
    // Into a game or a page ('game'), to another tab ('hidden'), or the switch ('off'): it goes softly, then the clock of the sound stands still. So it costs nothing, and goes on where it was.
    leave(reason) { bound = false; if (!open) { if (reason === 'game' && why !== 'first') why = 'game'; return; } open = false; why = reason; clearInterval(beat); audio.hush(true); const seconds = LEAVE[reason] * Math.max(0.2, door?.value ?? 0); door?.go(0, seconds); timer = setTimeout(() => audio.pause(true), seconds * 1000 + 60); }, // (what had only begun to come back is gone sooner)
    // the page goes away (it may come back from the browser's memory): no time for anything soft
    cut() { api.leave('hidden'); clearTimeout(timer); audio.pause(true); },
    // once a picture: where one stands (the walk's state)
    update(seconds, state) {
      if (!open || !audio.running) return; const before = sense.near, near = sense.update(seconds, state); if (near !== before) { music.heat(near ? 0 : 1); step?.go(near ? BACK : 1, STEP_BACK); }
      const sits = near && !!state.trip?.play; if (sits !== bound) { bound = sits; door?.go(sits ? 0 : 1, sits ? LEAVE.game : 0.6); } // (Play is pressed: the music goes at once, not when one sits; who turns away hears it again)
      const pace = Math.floor(state.walked / 0.76); if (pace !== paced) { paced = pace; if (Math.hypot(state.vx, state.vy) < 3 || pace % 2) footfall(foot = !foot); } // (who runs takes longer steps, not twice as many. Steps of a trip by itself are not heard: it glides)
      if ((quiet -= seconds) > 0) return; quiet = 1.4 + 3.4 * Math.random(); const one = places[Math.floor(Math.random() * places.length)], away = Math.hypot(one.middle.x - state.x, one.middle.y - state.y), [word, gain] = CALLS[Math.floor(Math.random() * CALLS.length)];
      audio.cue(word, { gain: gain * Math.min(1, 1.6 / (0.8 + away)), rate: PITCHES[Math.floor(Math.random() * PITCHES.length)] });
    },
  };
  // a rubber sole on a hard floor: the knock, the heel, a little of the sole. Heard at every moment of the piece, and yet a row of them stays 8 dB under it (it was 3: a knock three times a second over the tune)
  function footfall(left) { audio.noise({ seconds: 0.07, gain: 0.135, filter: 'lowpass', freq: left ? 760 : 640, attack: 0.002 }); audio.tone({ freq: left ? 150 : 136, to: 78, seconds: 0.08, gain: 0.076, attack: 0.002 }); audio.noise({ seconds: 0.09, gain: 0.0225, freq: left ? 2300 : 2000, q: 0.7, attack: 0.012, delay: 0.015 }); }
  return api;
}
const CALLS = [['tick', 0.5], ['bell', 0.16], ['good', 0.15], ['clunk', 0.35], ['tick', 0.4]]; // a machine near by: its bell, its counter, softer from farther away
export const PITCHES = [-5, -3, 0, 2, 4].map((n) => 2 ** (n / 12)); // the counter's two bells (D and G as they are) on tones of D major, the piece's key: at any other height they would be out of tune with it
