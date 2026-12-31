// The games of Project Arcade: their list, and the one door to them.
//
// This file loads with the room, so it imports nothing and stays small. Everything else (the frame that runs a play, its
// controls, its models, the play itself) is fetched when a visitor opens one. How to build a play, and what the room has
// to offer: tools/studio-play-20270119/README.md.
export const RELEASE = '20270204';

// key      also the file: <key>.js, <key>-core.js
// exhibit  the room's exhibit that opens it; prop: a thing in the room that is no exhibit
// title    the game's name; sign: the same in capitals, on the machine; line: what to do, at most 14 words. The only table of names: names.js, the walk and the hall read it
// project  the page behind "Open project" (a key of window.projectData)
// kind     where it starts: 'room' (the room's own scene and camera) or 'stage' (its own; the room rests)
// sound    'on' starts with sound unless the visitor has said otherwise; 'studio' follows the studio's own setting
// look     'race': the play brings its own interface; the frame then shows no sign, display, lamps or deck (README, "An interface of its own")
// approach how the camera walks up: yaw and pitch in degrees, fill the share of the free picture it takes
// games    where a machine has several: the words of each (label, sign, line), by its value; what is left out is the machine's own
// ready    true only when finished: the room offers those alone. (The bench opens any.)
export const PLAYS = Object.freeze([
  { key: 'steering', exhibit: 'steering', project: 'steering', kind: 'stage', ready: true, title: 'Cone Rush', sign: 'CONE RUSH', line: 'Autocross. You only steer. Free play: how far the wheel turns before the car.',
    games: { now: { label: 'About 1°', note: 'Free play now' }, mk7: { label: '5°', note: 'Free play on Mk.7' }, hand: { label: 'By hand', note: 'Feel the gap', sign: 'BY HAND', line: 'Turn the wheel. The rack follows late.' } } },
  { key: 'brakeSim', exhibit: 'brakeSim', project: 'brakeSim', kind: 'stage', title: 'Hot Lap', sign: 'HOT LAP', line: 'One lap. You only brake. Keep the disc warm, not too hot.', ready: true },
  { key: 'pool', exhibit: 'pool', project: 'pool', kind: 'stage', title: 'Pool Sniper', sign: 'POOL SNIPER', line: '8-Ball, 9-Ball or snooker.', ready: true },
  { key: 'seat', exhibit: 'seat', project: 'seat', kind: 'stage', title: 'Hot Seat', sign: 'HOT SEAT', line: 'Cut the sheet, then find the order that bends it.', ready: true },
  { key: 'weld', prop: 'weldingCart', project: 'steering', kind: 'stage', ready: true, title: 'TIG Master', sign: 'TIG MASTER', line: 'Read the puddle. Find the heat and the speed.' },
  { key: 'carbonSeat', exhibit: 'carbonSeat', project: 'carbonSeat', kind: 'stage', ready: true, title: 'Beat the Cure', sign: 'BEAT THE CURE', line: 'Lay the carbon before the resin sets.',
    games: { slow: { label: 'Slow resin' }, fast: { label: 'Fast resin', line: 'The same seat in about half the time.' } } },
  { key: 'telecaster', exhibit: 'telecaster', project: 'telecaster', kind: 'room', sound: 'on', title: 'Fret Not', sign: 'FRET NOT', line: 'Press any fret and hear it.', ready: true },
  { key: 'education', exhibit: 'education', project: 'education', kind: 'room', sound: 'on', title: 'String Theory', sign: 'STRING THEORY', line: 'Build the kit guitar, then play it.', ready: true },
  { key: 'scanner', exhibit: 'scanner', project: 'scanner', kind: 'stage', ready: true, title: 'Point Cloud Nine', sign: 'POINT CLOUD NINE', line: 'Hold to scan the dark hall. Mark the thing it asks for.' },
  { key: 'lineFollower', exhibit: 'lineFollower', project: 'lineFollower', kind: 'stage', title: 'Hold the Line', sign: 'HOLD THE LINE', line: 'A PID race. Slide down for speed. Up before the corners.', ready: true },
  { key: 'vineRobot', exhibit: 'vineRobot', project: 'vineRobot', kind: 'stage', title: 'Growth Spurt', sign: 'GROWTH SPURT', line: 'Hold to grow. Get in, grab it, get out.', ready: true },
  { key: 'materialTest', exhibit: 'materialTest', project: 'materialTest', kind: 'stage', title: 'Stretch Goal', sign: 'STRETCH GOAL', line: 'Pull. Bank it before it snaps.', ready: true },
  { key: 'ftc', exhibit: 'ftc', project: 'ftc', kind: 'stage', title: 'Last Cone Standing', sign: 'LAST CONE STANDING', line: 'A robot match. Plan 30 seconds, drive two minutes. Top cone owns the pole.', ready: true },
  { key: 'javelin', exhibit: 'javelin', project: 'javelin', kind: 'stage', title: 'Straight Up', sign: 'STRAIGHT UP', line: 'Take off, tip over, race. Stand up to brake.', look: 'race', ready: true },
  { key: 'aura', exhibit: 'aura', project: 'aura', kind: 'stage', title: 'Heavy Duty', sign: 'HEAVY DUTY', line: 'Six loads, one robot, one clock. When a load leans, steer under it.', ready: true },
  { key: 'jacket', exhibit: 'jacket', project: 'jacket', kind: 'stage', title: 'Keep Your Cool', sign: 'KEEP YOUR COOL', line: 'Ride far: cool before heat, warm before cold.', look: 'race', ready: true },
  { key: 'drive', prop: 'raceCar', project: 'steering', kind: 'stage', title: 'Full Throttle', sign: 'FULL THROTTLE', line: 'Three laps, five rivals.', look: 'race', ready: true },
].map((play) => Object.freeze({ sound: 'studio', approach: null, ready: false, ...play })));

export const readyPlays = (plays = PLAYS) => plays.filter((play) => play.ready);
export const findPlay = (key, plays = PLAYS) => plays.find((play) => play.key === key) || null;
export const playOfExhibit = (exhibit, plays = PLAYS) => plays.find((play) => play.exhibit === exhibit) || null;
export const playOfProp = (prop, plays = PLAYS) => plays.find((play) => play.prop === prop) || null;
// ?play=<key> in an address, or null
export const requestedPlay = (search, plays = PLAYS) => findPlay(new URLSearchParams(search).get('play'), plays)?.key || null;

const IDLE = Object.freeze({ key: null, phase: 'idle', view: null, state: null, result: null });

// The door. host: the room's side of the contract (README, "What the room gives"), or a function that makes it; it is not
// asked for before a play opens. gate.open(key) resolves true once the play runs, false if it was left or could not load.
export function createPlayGate(host, { plays = PLAYS, load = () => import('./frame.js') } = {}) {
  let frame = null, loading = null, opening = 0, tickets = 0, helper = null, coming = null;
  const given = () => (typeof host === 'function' ? (host = host()) : host);
  // Browsers let sound start only from the visitor's own click, so the sound is made here, before anything is awaited.
  function sound(play) {
    const { sound: room } = given(); if (!(room?.on() || (play.sound === 'on' && !room?.chosen?.()))) return null; // (who has said "muted" is not overruled by a game about sound)
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    try { const context = Context ? new Context({ latencyHint: 'interactive' }) : null; context?.resume?.().catch(() => {}); return context; } catch { return null; }
  }
  // ahead.js fetches a game's files before the game asks for them. A help only: without it a game opens as well, later.
  const ahead = () => (coming ||= import('./ahead.js').then((one) => (helper = one.createAhead({ host: given, frame: () => (loading ||= load()), idle: () => !frame || frame.phase === 'idle', plays })), () => (coming = null)));
  async function open(key, options = {}) {
    const play = findPlay(key, plays);
    if (!play || (frame?.phase && frame.phase !== 'idle' && frame.key === key) || (opening && !frame)) return false;
    const ticket = opening = ++tickets, context = options.sound === false ? null : sound(play), help = options.ahead !== false; if (help) void ahead().then((one) => { if (ticket === tickets) one?.open(key); });
    try {
      loading ||= load();
      const { createFrame } = await loading;
      frame ||= createFrame(given(), { plays });
    } catch (error) {
      // The frame itself did not arrive: there is nothing yet that could say so, so the room does (it opens the project's page).
      loading = null; context?.close?.().catch(() => {});
      console.warn('[play] could not be fetched', error);
      if (ticket === opening) { opening = 0; given().unavailable?.(play, error); }
      return false;
    }
    if (ticket !== opening) { context?.close?.().catch(() => {}); helper?.close(key); return false; }
    try { return await frame.open(play, { ...options, context, share: () => (help ? helper?.share(key) ?? null : null) }); } finally { helper?.close(key); }
  }
  return {
    plays, open,
    // Somebody turns to a machine (why: near, way, over, list) or away from it (null).
    aim(key, why) { if (key) void ahead().then((one) => one?.aim(key, why)); else helper?.aim(null); },
    // While one looks round the hall: what every game needs.
    async prepare() { void ahead(); try { (await (loading ||= load())).prepare?.(given()); } catch { loading = null; } },
    // Before the frame is there, close() takes the wish back: nothing opens when it arrives.
    close(options) { if (frame) return frame.close(options); opening = 0; return Promise.resolve(); },
    get waiting() { return !frame && opening > 0; },
    get fetched() { return !!frame; },
    get helper() { return helper; },
    get active() { return !!frame && frame.phase !== 'idle'; },
    // for window.__exp.play (README, "Test hooks")
    get hooks() { return frame ? frame.hooks : { ...IDLE, open, close: () => Promise.resolve() }; },
  };
}
