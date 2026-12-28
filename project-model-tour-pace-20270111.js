// A beat's own pace (reading-pace-20261227; the owner: the steering tour played slightly too fast to read its words). Pure data in, data out:
// a tour's data module passes its beats through paceBeats, and a beat that names no `pace` comes back as the very same object.
//   pace: 1.3                       every time of the beat, its length with them, times 1.3;
//   pace: [[0, 0], [2, 2.6], ...]   the beat's written times (left) and when they are played (right), straight between: one factor for each
//                                   stretch, so a picture that is there to be read can stand longer than the move that led to it.
// Only the times of keys and windows move; what eases between two keys still eases between them, so a change of factor is never a jerk.
// (What it knows is every time a beat of the steering tour has. A mark with other times of its own, a ghost's `at` or a scene's, is not one of them yet.)
// The rule the numbers come from: words are fully visible for at least 1 s + a third of a second a word (readingTime; model-tour-pace.test.mjs).
const round = (t) => Math.round(t * 1e6) / 1e6;
export function paceMap(pace) {
  if (typeof pace === 'number') return (t) => (t < 0 ? t : round(t * pace));
  if (pace.length < 2 || pace[0][0] !== 0 || pace[0][1] !== 0 || pace.some(([a, b], k) => k > 0 && !(a > pace[k - 1][0] && b > pace[k - 1][1]))) throw new Error('A beat\'s pace runs forward from [0, 0].');
  return (t) => {
    if (t < 0) return t; // (a window that ended before the beat did so whatever its pace)
    let k = 1; while (k < pace.length - 1 && t > pace[k][0]) k += 1;
    const [a0, b0] = pace[k - 1], [a1, b1] = pace[k];
    return round(b0 + (t - a0) * (b1 - b0) / (a1 - a0));
  };
}
// The beat as it is played. `paced` keeps the pace it was given, so that a check can name a moment by its written time: playedAt(beat, 3.9).
export const playedAt = (beat, t) => paceMap(beat.paced ?? 1)(t);
const TIMES = ['travel', 'caption', 'captionAgain', 'captionLast', 'phoneCaption', 'fade', 'returnHome'], WINDOWS = ['draw', 'out', 'in', 'sweep', 'stress'];
export function pacedBeat(beat) {
  if (beat.pace === undefined) return beat;
  const { pace, ...own } = beat, at = paceMap(pace), all = (list) => list && list.map(at), over = (spec, names) => Object.fromEntries(names.filter((name) => spec[name]).map((name) => [name, all(spec[name])]));
  const keys = (list) => list.map(([t, ...rest]) => [at(t), ...rest]), tracks = (set) => Object.fromEntries(Object.entries(set).map(([name, list]) => [name, keys(list)]));
  const windows = (spec) => (spec ? { ...spec, ...over(spec, WINDOWS), ...(spec.hold > 0 ? { hold: at(spec.hold) } : {}), ...(spec.kind === 'reading' ? Object.fromEntries(['values', 'notes'].filter((name) => spec[name]).map((name) => [name, keys(spec[name])])) : {}), ...(spec.items ? { items: spec.items.map((item) => ({ ...item, ...over(item, WINDOWS) })) } : {}) } : spec);
  const view = (spec) => ({ ...spec, ...(spec.at ? { at: all(spec.at) } : {}), ...(spec.phone ? { phone: view(spec.phone) } : {}) });
  const camera = view(beat.camera), { path, drift, before } = beat.camera;
  if (path) camera.path = path.map((key) => {
    if (key.follow) throw new Error(`Beat ${beat.id}: a camera key that follows has no pace yet.`);
    return { ...view(key), t: at(key.t), ...(key.hold ? { hold: round(at(key.t + key.hold) - at(key.t)) } : {}) };
  });
  if (drift) camera.drift = { ...drift, ...(drift.from != null ? { from: at(drift.from) } : {}), ...(drift.to != null ? { to: at(drift.to) } : {}) };
  if (before) camera.before = { ...view(before), swing: all(before.swing) };
  return { ...own, paced: pace, ...over(beat, TIMES), duration: at(beat.duration), hold: at(beat.hold), camera, ...(beat.leaderAt != null ? { leaderAt: at(beat.leaderAt) } : {}),
    ...(beat.pose ? { pose: keys(beat.pose) } : {}), ...['channels', 'light', 'explode'].reduce((set, name) => (beat[name] ? { ...set, [name]: tracks(beat[name]) } : set), {}),
    ...(beat.clear ? { clear: beat.clear.map(windows) } : {}), ...(beat.field ? { field: windows(beat.field) } : {}), ...(beat.screwField ? { screwField: windows(beat.screwField) } : {}),
    ...(beat.overlays ? { overlays: beat.overlays.map(windows) } : {}) };
}
export const paceBeats = (beats) => beats.map(pacedBeat);
// How long a beat's words need, and how long all of them stand at full strength (the engine's fade in, line after line, and fade out left out).
export const wordCount = (beat) => [beat.title, beat.line, beat.evidence].reduce((sum, item) => { const say = item?.text ?? item; return sum + (typeof say === 'string' ? say.trim().split(/\s+/).length : 0); }, 0);
export const readingTime = (beat) => 1 + wordCount(beat) / 3;
export const fullyShown = (beat, { fadeIn, fadeOut, stagger }) => beat.caption[1] - beat.caption[0] - fadeIn - (beat.evidence ? 2 : 1) * stagger - fadeOut;
