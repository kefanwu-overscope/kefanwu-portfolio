// The shared engine of the detail pages' self-running model tours (2026-12-05; the steering tour's
// 2026-12-03 engine and its 2026-12-04 v2, made data-driven).
//
// A tour tells a project in a few shots on its detail page's first screen, after the line-drawing
// arrival: each beat is a camera move, then a hold; the project's one real gesture (the steering
// wheel turning the column, a vine everting from its outlet) happens only while the camera stands
// still; captions land late in the move and leave before the next one. It ends exactly on frame 0
// (the cover pose), does not loop, and offers Replay. Everything on screen is a pure function of the
// tour time t, so a seek is exact and any order of seeks gives the same picture.
//
// Each project's tour is a data module (TOUR_MODULES: project-model-tour-<key>-20261221.js) holding
// its beats, cover footprint, pose channels and, where it has one, its rig, drafting geometry, FEA
// field or plot panels. A project has a tour only when it is listed there and in case-study.js
// (TOUR_PROJECTS); every other project keeps its pinned scroll story.
//
// This file has no three.js and no DOM work at import beyond mounting the tour sections it finds:
// the timeline is plain functions (tools/room-tests/model-tour.test.mjs runs them in Node). The
// renderer side (camera, pose, the context veil, projected overlays, plot panels) is
// project-model-tour-render-20261221.js, loaded by project-case-3d.js only when the live model runs.
// Without it (Save-Data, no WebGL 2, a low-memory device, a model that fails to load, or, for a tour
// posed by its source motion, a motion that does not load: MOTION_CAP) the section shows the cover and
// the same steps as a readable list.

export const TOUR_RELEASE = 'wow-20261221';
// A tour posed by the model's own source motion (its module's motion.required: vineRobot's growth)
// never starts without it. It waits for the motion while the model stands still at frame 0; if the
// motion fails to load, or has not arrived this long after the model is on screen (counted only while
// the page is visible), the section shows the cover and its steps as text instead, as without WebGL.
// 60 s is an 8.08 MB motion at about 1.1 Mbps.
export const MOTION_CAP = 60000;
// How long a picture may wait for something on its way before the loading note says so.
const STALL_NOTE_MS = 300;
// The projects with a tour, and their data modules (same directory; one module instance each).
export const TOUR_MODULES = Object.freeze({
  steering: './project-model-tour-steering-20261221.js',
  vineRobot: './project-model-tour-vineRobot-20261223.js',
  aura: './project-model-tour-aura-20261223.js',
  jacket: './project-model-tour-jacket-20270113.js',
  seat: './project-model-tour-seat-20261223.js',
  carbonSeat: './project-model-tour-carbonSeat-20261223.js',
  javelin: './project-model-tour-javelin-20261223.js',
  scanner: './project-model-tour-scanner-20261223.js',
  materialTest: './project-model-tour-materialTest-20261227.js',
  brakeSim: './project-model-tour-brakeSim-20261223.js',
  lineFollower: './project-model-tour-lineFollower-20261227.js',
  pool: './project-model-tour-pool-20261229.js',
  education: './project-model-tour-education-20270103.js',
  telecaster: './project-model-tour-telecaster-20270119.js',
  ftc: './project-model-tour-ftc-20270102.js',
});

export const clamp01 = (value) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
export const smoothstep = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
// process-20261222: the separate closed bodies a part's mesh is made of. Two triangles are of one body when they share an edge that no
// other triangle has (by the places of its ends: a corner drawn twice, for a hard edge, counts once); an edge where two bodies only touch
// has four and joins none. bodyOf gives the one whose box has its middle nearest `near`: which of the mesh's corners it has (`vertices`, in
// their order) and its triangles, numbered among those. Nothing is moved, so the body is the part's own surface.
export function closedBodies(position, index) {
  const faces = index.length / 3, parent = Uint32Array.from({ length: faces }, (unused, i) => i), at = new Map(), edges = new Map();
  const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const place = Uint32Array.from({ length: position.length / 3 }, (unused, i) => {
    const key = `${Math.round(position[3 * i] * 1e6)},${Math.round(position[3 * i + 1] * 1e6)},${Math.round(position[3 * i + 2] * 1e6)}`;
    if (!at.has(key)) at.set(key, i);
    return at.get(key);
  });
  for (let f = 0; f < faces; f++) for (let e = 0; e < 3; e++) {
    const a = place[index[3 * f + e]], b = place[index[3 * f + (e + 1) % 3]];
    if (a === b) continue;
    const key = a < b ? `${a},${b}` : `${b},${a}`, own = edges.get(key);
    if (own) own.push(f); else edges.set(key, [f]);
  }
  for (const own of edges.values()) if (own.length === 2) parent[root(own[1])] = root(own[0]);
  const bodies = new Map();
  for (let f = 0; f < faces; f++) {
    const key = root(f);
    if (!bodies.has(key)) bodies.set(key, { vertices: new Set(), faces: [], low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity] });
    const body = bodies.get(key);
    for (let e = 0; e < 3; e++) {
      const v = index[3 * f + e];
      body.faces.push(v); body.vertices.add(v);
      for (let c = 0; c < 3; c++) { body.low[c] = Math.min(body.low[c], position[3 * v + c]); body.high[c] = Math.max(body.high[c], position[3 * v + c]); }
    }
  }
  return [...bodies.values()].map((body) => ({ ...body, vertices: [...body.vertices].sort((a, b) => a - b) }));
}
export function bodyOf(position, index, near) {
  const away = (body) => Math.hypot(...near.map((v, c) => (body.low[c] + body.high[c]) / 2 - v));
  const body = closedBodies(position, index).reduce((best, each) => (best && away(best) <= away(each) ? best : each), null);
  const place = new Map(body.vertices.map((v, i) => [v, i]));
  return { vertices: body.vertices, index: body.faces.map((v) => place.get(v)) };
}
export const smootherstep = (u) => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
// Camera travel: an ease that starts and lands with no velocity and spends its middle
// at a confident pace (smootherstep).
export const travelEase = smootherstep;

// The plot's colour scale: SolidWorks' default rainbow, hue 240 (0) to 0 (maximum) at full saturation.
export function rainbow(u) {
  const h = 4 * (1 - clamp01(u)); // 0 red, 1 yellow, 2 green, 3 cyan, 4 blue
  const k = Math.floor(Math.min(3.999999, h)), f = h - k;
  return [[1, f, 0], [1 - f, 1, 0], [0, 1, f], [0, 1 - f, 1]][k];
}

// Caption motion (the reference's grammar): in over 420 ms with an 8 px rise, the
// eyebrow, title and line 70 ms apart; out over 220 ms. The leader draws from the caption
// once the camera has landed (200 ms) and retracts with the caption (120 ms).
export const CAPTION_IN = 0.42, CAPTION_OUT = 0.22, CAPTION_STAGGER = 0.07, CAPTION_RISE = 8;
export const LEADER_IN = 0.2, LEADER_OUT = 0.12;

// Absolute times for every beat, the camera segments and the pose keys. A beat's pose keys
// ([time, value]) drive the tour's primary channel (steering: the wheel, degrees); channels holds
// any other named channels (vineRobot: growth, the source motion's progress 0 to 1).
export function buildTimeline(tour) {
  let start = 0;
  const names = new Set();
  const beats = tour.beats.map((beat, index) => {
    const at = (value) => start + value;
    const travel = beat.travel ? beat.travel.map(at) : null;
    const caption = beat.caption.map(at);
    // (steering-wow-20261221, the fix round: a beat's words may come back over its end, captionAgain, and stand in a window of
    // their own on a narrow stage, phoneCaption, where they never share the stage with the picture)
    const again = beat.captionAgain?.map(at) || null, last = beat.captionLast?.map(at) || null, phoneCaption = beat.phoneCaption?.map(at) || null;
    const settled = travel ? travel[1] : caption[0];
    const fieldOf = (spec) => (spec ? { ...spec, sweep: spec.sweep?.map(at) || null, stress: spec.stress?.map(at) || null, out: spec.out?.map(at) || null } : null);
    const field = fieldOf(beat.field);
    // 2026-12-15 (steering's fatigue beat): a second field of its own (the cross screws' stress), timed the same way.
    const screwField = beat.screwField ? { screwField: fieldOf(beat.screwField) } : {};
    const channels = Object.fromEntries(Object.entries(beat.channels || {}).map(([name, keys]) => { names.add(name); return [name, keys.map(([time, value, ease]) => (ease ? [at(time), value, ease] : [at(time), value]))]; }));
    const result = { ...beat, index, start, end: start + beat.duration, travel, caption, ...(again ? { captionAgain: again } : {}), ...(last ? { captionLast: last } : {}), ...(phoneCaption ? { phoneCaption } : {}),
      fade: beat.fade ? beat.fade.map(at) : null, holdTime: at(beat.hold),
      // A beat whose part arrives late (vineRobot's swapped converter) may hold its leader until then (leaderAt).
      leaderIn: Math.max(settled, caption[0] + 0.12, beat.leaderAt != null ? at(beat.leaderAt) : -Infinity), leaderOut: caption[1] - LEADER_OUT,
      pose: (beat.pose || []).map(([time, deg]) => [at(time), deg]),
      channels,
      field,
      ...screwField,
      overlays: (beat.overlays || []).map((overlay) => ({ ...overlay, draw: overlay.draw && overlay.draw.map(at), out: overlay.out && overlay.out.map(at), ...(overlay.hold > 0 ? { hold: at(overlay.hold) } : {}) })) };
    start += beat.duration;
    return result;
  });
  const duration = start;
  // Camera keys: 0 is home (frame 0); beat i's key is i + 1; a beat that keeps the camera
  // reuses the previous key; the last beat returns to home.
  const keyOf = [];
  beats.forEach((beat, index) => { keyOf[index] = beat.camera.home ? 0 : beat.camera.same ? keyOf[index - 1] : index + 1; });
  const segments = [];
  // realism-20261217: a beat may first frame another view (camera.before, a key of its own after the beats' keys) and
  // swing from it to its own key (the one its caption, leader and hold use) over before.swing, seconds into the beat
  // (steering's rack-mount weld: each seam seen from its own side while it is welded). A tour without one builds
  // exactly the timeline it did.
  const extraKeys = [];
  let previous = 0;
  beats.forEach((beat, index) => {
    const key = keyOf[index], before = beat.camera.before;
    if (before && beat.travel && key === index + 1) {
      const first = beats.length + 1 + extraKeys.length;
      extraKeys.push({ key: first, beat: index, camera: before });
      segments.push({ from: previous, to: first, t0: beat.travel[0], t1: beat.travel[1], beat: index });
      segments.push({ from: first, to: key, t0: beat.start + before.swing[0], t1: beat.start + before.swing[1], beat: index });
      previous = key;
      return;
    }
    if (beat.travel && key !== previous) segments.push({ from: previous, to: key, t0: beat.travel[0], t1: beat.travel[1], beat: index });
    previous = key;
  });
  // A beat may end by taking the camera home (returnHome: [from, to], seconds into the beat): the tour's last
  // beat when it ends away from frame 0 (steering's Fabrication chapter). No beat of the 2026-12-05 tours does.
  beats.forEach((beat, index) => {
    if (!beat.returnHome) return;
    const [t0, t1] = beat.returnHome.map((value) => beat.start + value);
    // (realism-20261217: a return may pull back first, returnHomeWide: the view widens ahead of its turn and its move
    // across, so the assembly coming back is not swept past close up; renderer's cameraState)
    segments.push({ from: keyOf[index], to: 0, t0, t1, beat: index, ...(beat.returnHomeWide ? { wide: beat.returnHomeWide } : {}) });
  });
  segments.sort((a, b) => a.t0 - b.t0);
  const pose = beats.flatMap((beat) => beat.pose);
  const channels = Object.fromEntries([...names].map((name) => [name, beats.flatMap((beat) => beat.channels[name] || [])]));
  // wow-20261221: in-beat camera paths and drifts, the light track and the explode groups (each only where a tour uses
  // it, so a tour without them builds exactly the timeline it did).
  const cameraTracks = buildCameraTracks(beats, keyOf, extraKeys);
  const light = buildLight(beats), explode = buildExplode(tour, beats);
  const timeline = { tour, beats, duration, keyOf, segments, pose, channels, ...(extraKeys.length ? { extraKeys } : {}),
    ...(cameraTracks ? { cameraTracks } : {}), ...(light ? { light } : {}), ...(explode ? { explode } : {}) };
  // Chapters (2026-12-15, steering): runs of beats on the same stage, each with its own step row
  // ([{ id, label, from }], from = the chapter's first beat). One clock plays them in order; a tour without
  // chapters (vineRobot) builds exactly the 2026-12-05 timeline.
  if (tour.chapters?.length) {
    timeline.chapters = tour.chapters.map((chapter, k) => {
      const first = chapter.from, last = (tour.chapters[k + 1]?.from ?? beats.length) - 1;
      return { id: chapter.id, label: chapter.label, index: k, first, last, count: last - first + 1, start: beats[first].start, end: beats[last].end };
    });
    for (const chapter of timeline.chapters) for (let i = chapter.first; i <= chapter.last; i++) Object.assign(beats[i], { chapter: chapter.index, local: i - chapter.first });
  }
  if (tour.clock) timeline.clock = buildClock(beats, tour.clock);
  return timeline;
}
// ---- the clock (reading-pace-all-20261228) ----
// A tour may be played slower than it is written, so that its words can be read (tour.clock, project-model-tour-clock-20270112.js: for a
// beat, [[t, factor], ...], how many seconds a written second takes, straight between the keys and 1 at both ends). Only the clock knows: it
// runs that much slower there, and every key, chart, rig and seek keeps the written time t, so nothing can fall out of step and a tour
// without a clock is what it was. Played seconds are used for three things: the step of the clock, the lengths and fill of the
// timeline's segments, and the length the page states.
function buildClock(beats, spec) {
  const keys = [[0, 1, 0]]; // [written time, factor, played time]
  const add = (t, factor) => { const [t0, f0, p0] = keys.at(-1); keys.push([t, factor, p0 + (t - t0) * (f0 + factor) / 2]); };
  for (const beat of beats) {
    const own = spec[beat.id] || [];
    own.forEach(([t, factor], k) => {
      if (!(factor >= 1) || t < 0 || t > beat.duration || (k ? !(t > own[k - 1][0]) : factor !== 1) || (k === own.length - 1 && factor !== 1)) throw new Error(`Model tour: beat ${beat.id}: its clock runs forward, from 1 to 1, never faster than written.`);
      add(beat.start + t, factor);
    });
    add(beat.end, 1);
  }
  for (const id of Object.keys(spec)) if (!beats.some((beat) => beat.id === id)) throw new Error(`Model tour: the clock names a beat that is not there: ${id}.`);
  return { keys, duration: keys.at(-1)[2] };
}
export function playedTime(timeline, t) {
  if (!timeline.clock) return t;
  const { keys } = timeline.clock;
  let k = 1; while (k < keys.length - 1 && t > keys[k][0]) k += 1;
  const [t0, f0, p0] = keys[k - 1], [t1, f1] = keys[k], x = t - t0;
  return t1 > t0 ? p0 + x * f0 + x * x * (f1 - f0) / (t1 - t0) / 2 : p0 + x;
}
export function writtenTime(timeline, played) {
  if (!timeline.clock) return played;
  const { keys } = timeline.clock;
  let k = 1; while (k < keys.length - 1 && played > keys[k][2]) k += 1;
  const [t0, f0, p0] = keys[k - 1], [t1, f1] = keys[k], p = played - p0;
  return t1 > t0 ? t0 + 2 * p / (f0 + Math.sqrt(Math.max(0, f0 * f0 + 2 * p * (f1 - f0) / (t1 - t0)))) : t0 + p;
}
// The clock's step: dt seconds on from the written time t.
export const clockStep = (timeline, t, dt) => (timeline.clock ? writtenTime(timeline, playedTime(timeline, t) + dt) : t + dt);
export const playedLength = (timeline) => (timeline.clock ? timeline.clock.duration : timeline.duration);
// The chapter whose beats run at t (the last one past the end); null for a tour without chapters.
export function chapterAt(timeline, t) {
  if (!timeline.chapters) return null;
  return timeline.chapters[timeline.beats[beatIndexAt(timeline, t)].chapter];
}

// ---- in-beat camera (wow-20261221) ----
// A beat's camera may move while it holds, two ways, together or apart (tools/model-tour/README.md, "Camera paths"):
//   camera.path:  [{ t, ...view, hold, stop, follow }]  timed views (t in seconds into the beat; a view is the same spec
//                 as the camera's own, whose fields each key inherits, or `aim` a point and `span` a width round it);
//                 `phone`, in any view, changes some of its fields on a narrow stage: a key has its own or none;
//                 `full`, in any view, frames it in the whole stage: no words stand beside it then;
//   camera.drift: { push, arc, tilt, from, to }  a slow one-way move over the hold that arrives on the beat's own view.
// The path runs through its keys with a continuous velocity, stopping only at its ends and where a key says so. The
// travel into the beat lands on the path (moving if it already moves), and the travel out leaves from where it is then,
// so a hand-over never starts or stops a move. All of it is a function of the tour's time and of the fitted keys.
const FRAMING = ['fit', 'points', 'extra', 'at', 'aim', 'span'];
function buildCameraTracks(beats, keyOf, extraKeys) {
  const tracks = {};
  let any = false;
  beats.forEach((beat, index) => {
    const { path, drift } = beat.camera;
    if (!path && !drift) return;
    const fail = (message) => { throw new Error(`Model tour: beat ${beat.id}: ${message}`); };
    const key = keyOf[index];
    if (!key) fail('a camera path or drift needs a view of its own (this beat holds frame 0).');
    const track = tracks[key] || (tracks[key] = { beat: index, keys: [], drifts: [] });
    any = true;
    if (path) {
      if (beat.camera.before) fail('a camera path cannot be used with camera.before (put that view in the path).');
      if (beat.camera.same) fail('a camera path belongs to the beat that owns the view.');
      if (!path.length || path.some((item, i) => !Number.isFinite(item.t) || (i > 0 && item.t < path[i - 1].t + (path[i - 1].hold || 0)))) fail('camera.path needs keys in time order (t, seconds into the beat).');
      const { path: unusedPath, drift: unusedDrift, before: unusedBefore, phone: unusedPhone, ...own } = beat.camera;
      for (const item of path) {
        const { t, hold = 0, stop = false, follow = null, ...view } = item;
        const camera = { ...own, ...view }, reframed = ['aim', 'fit', 'points', 'extra'].some((name) => name in view);
        // A key that says what it frames frames only that, as posed at its own time.
        if (reframed) { for (const name of FRAMING) if (!(name in view)) delete camera[name]; camera.at = view.at || [t]; camera.fit = view.fit || []; }
        if (follow && !camera.aim) fail('a key that follows needs a point to aim at (aim).');
        const at = extraKeysNext(beats, extraKeys);
        extraKeys.push({ key: at, beat: index, camera });
        const entry = { key: at, t: beat.start + t, leave: beat.start + t + hold, stop: Boolean(stop || hold) };
        if (follow) {
          const span = Array.isArray(follow) ? { from: follow[0], to: follow[1] } : typeof follow === 'object' ? follow : {};
          entry.follow = { aim: camera.aim, beat: index, from: beat.start + (span.from ?? 0), to: Math.min(beat.end, beat.start + (span.to ?? beat.duration)), smooth: span.smooth ?? 0.5, along: span.along || null, amount: span.amount ?? 1 };
        }
        track.keys.push(entry);
      }
    }
    if (drift) {
      // By default from just before the travel lands (so the camera never stops first) to the words' end; it arrives on
      // the fitted view (settle 'end'), or, for a beat that keeps the last one's view, leaves it (settle 'start').
      const travel = beat.camera.same ? null : beat.travel;
      const t0 = drift.from != null ? beat.start + drift.from : travel ? travel[1] - 0.35 * (travel[1] - travel[0]) : beat.caption[0];
      const t1 = drift.to != null ? beat.start + drift.to : beat.caption[1];
      if (!(t1 > t0)) fail('camera.drift ends before it starts.');
      const settle = drift.settle || (beat.camera.same ? 'start' : 'end');
      track.drifts.push({ t0, t1, push: drift.push || 0, arc: drift.arc || 0, tilt: drift.tilt || 0, ramp: Math.min(0.5, Math.max(0.05, drift.ramp ?? 0.35)), base: settle === 'start' ? 0 : -1 });
    }
  });
  return any ? tracks : null;
}
const extraKeysNext = (beats, extraKeys) => beats.length + 1 + extraKeys.length;
// A slow move's place, 0 to 1: up to speed over `ramp` of its time, level, and down again to land (its speed and its
// change of speed are continuous).
export function holdEase(u, ramp = 0.35) {
  u = clamp01(u);
  const rise = (v) => { const s = v / ramp; return ramp * (s * s * s - s * s * s * s / 2); };
  const along = u < ramp ? rise(u) : u <= 1 - ramp ? ramp / 2 + (u - ramp) : 1 - ramp - rise(1 - u);
  return along / (1 - ramp);
}

// Quaternions as [x, y, z, w]; vectors as [x, y, z].
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const quatMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const quatUnit = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const quatTurn = (q, p) => { const t = cross3(q, p).map((v) => 2 * v), c = cross3(q, t); return [p[0] + q[3] * t[0] + c[0], p[1] + q[3] * t[1] + c[1], p[2] + q[3] * t[2] + c[2]]; };
const quatOfVector = (w) => { const a = Math.hypot(w[0], w[1], w[2]); if (a < 1e-12) return [w[0] / 2, w[1] / 2, w[2] / 2, 1]; const s = Math.sin(a / 2) / a; return [w[0] * s, w[1] * s, w[2] * s, Math.cos(a / 2)]; };
const vectorOfQuat = (q) => { const n = q[3] < 0 ? q.map((v) => -v) : q, s = Math.hypot(n[0], n[1], n[2]); if (s < 1e-12) return [0, 0, 0]; const a = 2 * Math.atan2(s, n[3]) / s; return [n[0] * a, n[1] * a, n[2] * a]; };
const between = (a, b) => vectorOfQuat(quatMul(b, [-a[0], -a[1], -a[2], a[3]])); // the turn (world axes) from a to b
function quatOfBasis(x, y, z) {
  const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], trace = m00 + m11 + m22;
  if (trace > 0) { const s = 0.5 / Math.sqrt(trace + 1); return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; }
  if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
}
// A view as the path blends it: which way it looks (q: the camera's right, up and toward-the-eye axes), the point it
// frames (a), where on the stage that point sits (s: right and up of the middle, in stage heights), how much of the
// world the stage's height shows (h, its logarithm) and its lens (the tangent of half its angle; 0: none, parallel).
export function viewState({ z, up, target, viewHeight, lens = 0 }, anchor) {
  const y0 = up.map((v, i) => v - z[i] * dot3(up, z)), l = Math.hypot(...y0) || 1, y = y0.map((v) => v / l), x = cross3(y, z);
  const d = anchor.map((v, i) => v - target[i]);
  return { q: quatUnit(quatOfBasis(x, y, z)), a: [...anchor], s: [dot3(d, x) / viewHeight, dot3(d, y) / viewHeight], h: Math.log(viewHeight), l: lens };
}
export function stateView({ q, a, s, h, l = 0 }) {
  const x = quatTurn(q, [1, 0, 0]), y = quatTurn(q, [0, 1, 0]), z = quatTurn(q, [0, 0, 1]), viewHeight = Math.exp(h);
  return { x, y, z, up: y, viewHeight, lens: l, target: a.map((v, i) => v - (s[0] * x[i] + s[1] * y[i]) * viewHeight) };
}
// Between two views: the shorter turn, the width by its logarithm, and the framed point moved so that a change of width
// is a zoom about one fixed place on the stage (a plain mix sends the subject off the stage half way into a close-up).
export function blendState(A, B, e) {
  if (e <= 0) return A;
  if (e >= 1) return B;
  const w = between(A.q, B.q), span = B.h - A.h, g = Math.abs(span) < 1e-5 ? e : Math.expm1(span * e) / Math.expm1(span);
  return { q: quatUnit(quatMul(quatOfVector(w.map((v) => v * e)), A.q)), a: A.a.map((v, i) => v + (B.a[i] - v) * g),
    s: A.s.map((v, i) => v + (B.s[i] - v) * e), h: A.h + span * e, l: A.l + (B.l - A.l) * e };
}
// The path's rate at each key (per second): zero at its ends and where it stops, else between its two neighbours'
// rates and never past either (Fritsch-Butland), so it does not overshoot a key.
function trackRates(keys, state) {
  const secants = [];
  for (let j = 0; j + 1 < keys.length; j++) {
    const T = Math.max(1e-6, keys[j + 1].t - keys[j].leave), at = (keys[j].leave + keys[j + 1].t) / 2, A = state(j, at), B = state(j + 1, at);
    secants.push({ T, r: [...between(A.q, B.q), ...A.a.map((v, i) => B.a[i] - v), B.s[0] - A.s[0], B.s[1] - A.s[1], B.h - A.h, B.l - A.l].map((v) => v / T) });
  }
  const none = new Array(10).fill(0);
  return keys.map((key, j) => {
    if (key.stop || j === 0 || j === keys.length - 1) return none;
    const { T: T0, r: r0 } = secants[j - 1], { T: T1, r: r1 } = secants[j], w0 = 2 * T1 + T0, w1 = T1 + 2 * T0;
    return r0.map((v, c) => (v * r1[c] <= 0 ? 0 : (w0 + w1) / (w0 / v + w1 / r1[c])));
  });
}
// The path at time t. state(j, t): key j's fitted view at t (it moves when the key follows a moving point).
export function trackAt(keys, t, state) {
  if (!keys.length) return null;
  if (t <= keys[0].leave) return state(0, t);
  const last = keys.length - 1;
  let j = 0;
  while (j < last && t > keys[j + 1].leave) j += 1;
  if (j === last) return state(last, t);
  if (t >= keys[j + 1].t) return state(j + 1, t);
  const rates = trackRates(keys, state), r0 = rates[j], r1 = rates[j + 1];
  const T = Math.max(1e-6, keys[j + 1].t - keys[j].leave), u = clamp01((t - keys[j].leave) / T);
  const still = r0.every((v) => v === 0) && r1.every((v) => v === 0);
  const S = blendState(state(j, t), state(j + 1, t), still ? smootherstep(u) : smoothstep(u));
  if (still) return S;
  const k0 = T * u * (1 - u) * (1 - u), k1 = -T * u * u * (1 - u), add = r0.map((v, c) => v * k0 + r1[c] * k1);
  return { q: quatUnit(quatMul(quatOfVector(add.slice(0, 3)), S.q)), a: S.a.map((v, i) => v + add[3 + i]), s: [S.s[0] + add[6], S.s[1] + add[7]], h: S.h + add[8], l: S.l + add[9] };
}
// The slow moves over a view at time t: each pushes in (push: the part grows by that fraction), goes round (arc:
// degrees, the eye toward the stage's right) and rises (tilt: degrees) about the framed point, which stays where it is.
export function driftState(S, drifts, t) {
  let { q, h } = S;
  for (const drift of drifts) {
    const k = drift.base + holdEase((t - drift.t0) / (drift.t1 - drift.t0), drift.ramp);
    if (!k) continue;
    h -= Math.log1p(drift.push) * k;
    const D = Math.PI / 180;
    if (drift.arc) q = quatMul(quatOfVector(quatTurn(q, [0, drift.arc * D * k, 0])), q);
    if (drift.tilt) q = quatMul(quatOfVector(quatTurn(q, [-drift.tilt * D * k, 0, 0])), q);
  }
  return { ...S, q: quatUnit(q), h };
}
// When a beat's own camera moves (not its travel): [from, to] in tour seconds, for the checks below.
export function cameraMoves(timeline) {
  const moves = [];
  for (const track of Object.values(timeline.cameraTracks || {})) {
    for (let j = 0; j + 1 < track.keys.length; j++) moves.push([track.keys[j].leave, track.keys[j + 1].t]);
    for (const { follow } of track.keys) if (follow) moves.push([follow.from, follow.to]);
    for (const drift of track.drifts) moves.push([drift.t0, drift.t1]);
  }
  return moves.sort((a, b) => a[0] - b[0]);
}
// A followed point's track: its samples every `step` seconds from t0, each averaged over `smooth` seconds twice (so a
// tool's sudden starts and stops reach the camera as soft ones), read back with a continuous rate.
export function smoothSamples(points, step, smooth) {
  const half = Math.max(0, Math.round(smooth / step / 4));
  let list = points;
  for (let pass = 0; half && pass < 2; pass++) list = list.map((unused, i) => {
    const sum = [0, 0, 0];
    for (let k = -half; k <= half; k++) { const p = list[Math.max(0, Math.min(list.length - 1, i + k))]; for (let c = 0; c < 3; c++) sum[c] += p[c]; }
    return sum.map((v) => v / (2 * half + 1));
  });
  return list;
}
export function sampleAt(points, step, t0, t) {
  const x = Math.max(0, Math.min(points.length - 1, (t - t0) / step)), i = Math.min(points.length - 2, Math.floor(x));
  if (points.length < 2) return points[0];
  const u = x - i, a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
  return b.map((v, k) => v + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + u * (3 * (v - c[k]) + d[k] - a[k]))));
}

// ---- the light track (wow-20261221) ----
// beat.light: { softbox, turn, tilt, roll, environment, key, fill, sky }, each [[seconds into the beat, value], ...] as
// a channel's keys (an ease between them; the last value holds into the next beats). softbox 0 to 1 is how far the
// tour's own softbox room (broad strips fixed to the camera; turn, tilt and roll move them, degrees) replaces the
// page's; room turns the page's own room about the vertical (degrees); the others scale the page's own lights. At their base (0, or 1) the light is exactly the page's.
// (sheen, 0 to 1: how far the softbox's strips are the tour's second set, tour.light.sheen, rather than its first.)
export const LIGHT_BASE = Object.freeze({ softbox: 0, sheen: 0, turn: 0, tilt: 0, roll: 0, room: 0, environment: 1, key: 1, fill: 1, sky: 1 });
function buildLight(beats) {
  const light = {};
  for (const beat of beats) for (const [name, keys] of Object.entries(beat.light || {})) {
    if (!(name in LIGHT_BASE)) throw new Error(`Model tour: beat ${beat.id}: no light called ${name}.`);
    (light[name] = light[name] || []).push(...keys.map(([time, value]) => [beat.start + time, value]));
  }
  return Object.keys(light).length ? light : null;
}
const eased = (keys, t, base) => {
  if (!keys?.length || t <= keys[0][0]) return keys?.length && t === keys[0][0] ? keys[0][1] : base;
  return keysAt(keys, t);
};
// Every light's value at t, or null while all are at their base (then nothing of the page's light is touched). A
// coloured field on the stage puts them back to their base, whatever the keys say.
export function lightAt(timeline, t) {
  if (!timeline.light || t <= 0 || t >= timeline.duration) return null;
  const value = {};
  const quiet = Math.max(...['field', 'screwField'].map((key) => { const f = fieldAt(timeline, t, { key }); return f.mix * smoothstep(f.sweep / 0.1); }));
  let any = false;
  for (const [name, base] of Object.entries(LIGHT_BASE)) {
    const at = eased(timeline.light[name], t, base);
    value[name] = quiet > 0 ? at + (base - at) * quiet : at;
    if (value[name] !== base) any = true;
  }
  // (the strips' turn alone lights nothing while there is no softbox)
  if (value.softbox === 0 && value.room === 0 && ['environment', 'key', 'fill', 'sky'].every((name) => value[name] === 1)) any = false;
  return any ? value : null;
}

// ---- explode and assemble (wow-20261221) ----
// tour.explode: { <group>: { stagger, members: [{ parts: [part or rig-group names], by: [x, y, z] } | { parts, axis, distance }] } }
// (source units). beat.explode: { <group>: [[seconds into the beat, 0 to 1], ...] }: 0 together, 1 apart. The members leave
// in their order, each `stagger` (0 to 1) of a move after the one before, with one ease each; back, the last first.
function buildExplode(tour, beats) {
  if (!tour.explode) return null;
  const groups = {}, tracks = {};
  for (const [name, spec] of Object.entries(tour.explode)) {
    groups[name] = { stagger: Math.max(0, Math.min(1, spec.stagger ?? 0.3)), members: spec.members.map(({ parts, by, axis, distance = 0 }) => {
      const l = axis ? Math.hypot(...axis) || 1 : 1;
      return { parts: [...parts], by: by ? [...by] : axis.map((v) => v / l * distance) };
    }) };
    tracks[name] = beats.flatMap((beat) => (beat.explode?.[name] || []).map(([time, value]) => [beat.start + time, value]));
  }
  for (const beat of beats) for (const name of Object.keys(beat.explode || {})) if (!groups[name]) throw new Error(`Model tour: beat ${beat.id}: no explode group called ${name}.`);
  return { groups, tracks };
}
function levelAt(keys, t) { // straight between keys (each member has its own ease)
  if (!keys.length || t < keys[0][0]) return 0;
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i];
    if (t < t1) return t1 <= t0 ? b : a + (b - a) * (t - t0) / (t1 - t0);
  }
  return keys[keys.length - 1][1];
}
// How far each member is out, 0 to 1, when its group is at `level`.
export function memberOut(level, index, count, stagger) {
  const span = 1 + stagger * (count - 1);
  return smootherstep(clamp01(level) * span - index * stagger);
}
// Every moved part's offset at t (part or rig-group name -> [x, y, z], source units), or null while all are together;
// `key` changes exactly when one moves.
export function explodeAt(timeline, t) {
  if (!timeline.explode) return null;
  const offsets = new Map();
  let key = '';
  for (const [name, { stagger, members }] of Object.entries(timeline.explode.groups)) {
    const level = levelAt(timeline.explode.tracks[name], t);
    if (!(level > 0)) continue;
    key += `${name}:${level};`;
    members.forEach(({ parts, by }, index) => {
      const out = memberOut(level, index, members.length, stagger);
      if (out > 0) for (const part of parts) { const sum = offsets.get(part) || [0, 0, 0]; offsets.set(part, sum.map((v, c) => v + by[c] * out)); }
    });
  }
  return offsets.size ? { offsets, key } : null;
}
// A part's offset: what moves its own name, plus what moves its rig group.
export function explodeOffset(exploded, name, group) {
  if (!exploded) return null;
  const own = name === undefined ? null : exploded.offsets.get(name), whole = group === undefined || group === name ? null : exploded.offsets.get(group);
  return own && whole ? own.map((v, c) => v + whole[c]) : own || whole || null;
}

// What a tour asks of these that the page must not show: the camera moving while a legend is read, light off its base
// over a coloured field, anything not back at rest when the tour ends. Empty for a sound tour (the room tests ask).
export function tourConflicts(timeline) {
  const found = [], { beats, duration } = timeline;
  const crosses = ([a, b], [c, d]) => Math.min(b, d) - Math.max(a, c) > 1e-6;
  for (const beat of beats) for (const overlay of beat.overlays) {
    if (overlay.kind !== 'legend') continue;
    const shown = [overlay.draw ? overlay.draw[0] : beat.start, overlay.out ? overlay.out[1] : beat.end];
    for (const move of cameraMoves(timeline)) if (crosses(move, shown)) found.push(`${beat.id}: the camera moves (${move.map((v) => (v - beat.start).toFixed(2)).join(' to ')} s) while its legend is read`);
  }
  const base = (t) => Object.entries(LIGHT_BASE).filter(([name, value]) => name !== 'turn' && name !== 'tilt' && name !== 'roll' && name !== 'sheen' && eased(timeline.light?.[name], t, value) !== value).map(([name]) => name);
  if (timeline.light) {
    for (const beat of beats) for (const key of ['field', 'screwField']) {
      const field = beat[key];
      if (!field) continue;
      const from = field.sweep ? field.sweep[0] : beat.start, to = field.out ? field.out[1] : beat.end;
      for (let t = from; t <= to; t += 1 / 30) { const off = base(t); if (off.length) { found.push(`${beat.id}: ${off.join(', ')} away from the page's light over a coloured field`); break; } }
    }
    if (base(0).length || base(duration - 1e-6).length) found.push('the light is not the page\'s own at the tour\'s start or end');
  }
  for (const [name, keys] of Object.entries(timeline.explode?.tracks || {})) if (levelAt(keys, 0) || levelAt(keys, duration)) found.push(`explode group ${name} is not together at the tour's start or end`);
  if (timeline.tour?.toolkit) found.push(...timeline.tour.toolkit.conflicts(timeline, { cameraMoves, lightOff: (from, to) => { if (timeline.light) for (let t = from; t <= to; t += 1 / 30) if (base(t).length) return true; return false; } }));
  return found;
}

// Which camera keys and how far between them (an eased fraction), at time t.
export function cameraAt(timeline, t) {
  let key = 0;
  for (const segment of timeline.segments) {
    if (t < segment.t0) return { from: key, to: key, u: 0 };
    if (t < segment.t1) {
      const f = (t - segment.t0) / (segment.t1 - segment.t0);
      // (realism-20261217: a pull-back return also gives the raw fraction; every other segment is as it was)
      // (wow-20261221: a beat with camera.glide also says so: its move keeps the closer view's subject on a straight line)
      return { from: segment.from, to: segment.to, u: travelEase(f), ...(segment.wide ? { f, wide: segment.wide } : {}), ...(timeline.beats[segment.beat]?.camera?.glide ? { glide: true } : {}) };
    }
    key = segment.to;
  }
  return { from: key, to: key, u: 0 };
}

// The primary channel (steering: the wheel angle in degrees) at t: piecewise smootherstep
// between keys, 0 before the first and the last key's value after it.
export function wheelAt(timeline, t) {
  return keysAt(timeline.pose, t);
}
// A named channel (vineRobot: growth) at t, by the same rule.
export function channelAt(timeline, t, name) {
  return keysAt(timeline.channels?.[name] || [], t);
}
function keysAt(keys, t) {
  if (!keys.length || t <= keys[0][0]) return keys.length && t === keys[0][0] ? keys[0][1] : 0;
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i];
    if (t < t1) {
      if (t1 <= t0) return b;
      // (steering-wow-20261221, the fix round: a channel's key may say how it is reached: 'steady' at one speed, 'start' from rest
      // and 'stop' to rest at the speed of the steady stretch beside it: a spindle)
      const ease = keys[i][2], x = (t - t0) / (t1 - t0);
      if (ease) return a + (b - a) * (ease === 'stop' ? x * (2 - x) : ease === 'start' ? x * x : x);
      // Keys of different beats are joined at rest.
      return a + (b - a) * smootherstep((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}

// (steering-wow-20261221, the fix round) The cuts. An instant change is written as two keys a thousandth of a second apart: two
// camera stops, a channel's step, a part's swap. A frame may fall between them (one play in seven, at 144 a second), and then
// the camera stood half way between two views and parts were half there, for that one frame. So the drawing is given a time
// outside every such pair (cutTime, in the renderer): from a cut's first key on, the cut is made.
const CUT = 0.0015;
export function cutsOf(timeline) {
  if (timeline.cuts) return timeline.cuts;
  const pairs = [], add = (t0, t1) => { if (t1 > t0 && t1 - t0 <= CUT) pairs.push([t0, t1]); };
  for (const keys of Object.values(timeline.channels || {})) for (let i = 1; i < keys.length; i++) if (keys[i][1] !== keys[i - 1][1]) add(keys[i - 1][0], keys[i][0]);
  for (const track of Object.values(timeline.cameraTracks || {})) for (let j = 1; j < track.keys.length; j++) add(track.keys[j - 1].leave, track.keys[j].t);
  for (const segment of timeline.segments || []) add(segment.t0, segment.t1);
  for (const beat of timeline.beats) for (const spec of beat.clear || []) for (const [a, b] of [spec.out, spec.in].filter(Boolean)) add(beat.start + a, beat.start + b);
  const cuts = [];
  for (const [t0, t1] of pairs.sort((a, b) => a[0] - b[0])) {
    const last = cuts.at(-1);
    if (last && t0 <= last[1]) last[1] = Math.max(last[1], t1); else cuts.push([t0, t1]);
  }
  Object.defineProperty(timeline, 'cuts', { value: cuts });
  return cuts;
}
export function cutTime(timeline, t) {
  for (const [t0, t1] of cutsOf(timeline)) if (t >= t0 && t < t1) return t1;
  return t;
}

// The beat whose span contains t (the last beat past the end).
export function beatIndexAt(timeline, t) {
  for (let i = timeline.beats.length - 1; i >= 0; i--) if (t >= timeline.beats[i].start) return i;
  return 0;
}

// A part's context weight (0 the subject, at full shade; 1 dimmed under the veil) for a beat's spec.
export function inLines(spec, name, group) {
  return (spec || []).some((entry) => {
    if (entry.except?.includes(name)) return false;
    if (entry.names) return entry.names.includes(name);
    return entry.group === 'all' || entry.group === group;
  });
}
export function lineWeight(timeline, t, name, group) {
  const index = beatIndexAt(timeline, t), beat = timeline.beats[index];
  const now = inLines(beat.lines, name, group) ? 1 : 0;
  const before = index > 0 && inLines(timeline.beats[index - 1].lines, name, group) ? 1 : 0;
  if (!beat.fade || now === before) return now;
  const u = smoothstep((t - beat.fade[0]) / (beat.fade[1] - beat.fade[0]));
  return before + (now - before) * u;
}

// When a beat's words stand: its caption's window; then captionAgain's, if it has one; on a narrow stage phoneCaption's instead.
export const captionWindows = (beat, narrow = false) => (narrow && beat.phoneCaption ? [beat.phoneCaption] : beat.captionAgain ? [beat.caption, beat.captionAgain, ...(beat.captionLast ? [beat.captionLast] : [])] : [beat.caption]);
// (jacket-20261224: the second window may hold words of its own, beat.again: { title, line, phoneTitle, phoneLine, evidence }; correction-20270116: and a third,
// captionLast, its own, beat.last: which is 1 for the second and 2 for the third)
export const wordsOf = (beat, which = 0) => { const own = Number(which) === 2 ? beat.last : which ? beat.again : null; return own ? { ...beat, evidence: null, phoneTitle: null, phoneLine: null, ...own } : beat; };
// The caption on stage at t: which beat, each line's opacity and rise, the leader's draw.
export function captionAt(timeline, t, { still = false, narrow = false } = {}) {
  for (const beat of timeline.beats) {
    const shown = captionWindows(beat, narrow).find(([from, to]) => t >= from && t <= to);
    if (!shown) continue;
    const [a, b] = shown;
    const parts = [0, 1, 2].map((k) => {
      if (still) return { opacity: 1, rise: 0 };
      const enter = smoothstep((t - a - k * CAPTION_STAGGER) / CAPTION_IN);
      const leave = 1 - smoothstep((t - (b - CAPTION_OUT)) / CAPTION_OUT);
      const opacity = Math.min(enter, leave);
      return { opacity, rise: (1 - enter) * CAPTION_RISE };
    });
    let leader = 0;
    if (!beat.leader) leader = 0;
    else if (still) leader = t >= beat.leaderIn ? 1 : 0;
    else if (t >= beat.leaderIn) leader = t < beat.leaderOut ? smoothstep((t - beat.leaderIn) / LEADER_IN) : 1 - smoothstep((t - beat.leaderOut) / LEADER_OUT);
    // (a beat may say something else in its second window: `then`, a line in place of its own, aura's chain that skipped and what was changed;
    // or `again`, words of its own, wordsOf)
    const again = shown === beat.captionAgain, last = Boolean(beat.last) && shown === beat.captionLast;
    return { index: beat.index, parts, leader, ...(beat.then && again ? { then: true } : {}), ...(beat.again && again ? { second: 1 } : last ? { second: 2 } : {}) };
  }
  return { index: -1, parts: [], leader: 0 };
}

// An overlay's drawn fraction (0 to 1). Overlays without a draw window carry over drawn
// from the previous beat (the bends' centre lines through the phasing beat, the FEA drafting
// through the stress beat).
export function overlayDraw(overlay, t, beat, { still = false } = {}) {
  if (t < beat.start || t > beat.end) return 0;
  let drawn = overlay.draw ? smoothstep((t - overlay.draw[0]) / (overlay.draw[1] - overlay.draw[0])) : 1;
  if (still && overlay.draw && t >= overlay.draw[0]) drawn = 1;
  if (overlay.out) drawn = Math.min(drawn, 1 - smoothstep((t - overlay.out[0]) / (overlay.out[1] - overlay.out[0])));
  return drawn;
}

// The FEA field on stage at t: how far the displacement has swept along the shaft from its fixed
// end (0 to 1), how far the stress has wiped over it (0 to 1), and how strongly the field shows (1
// while it holds, easing to 0 before the stress beat ends). The displacement beat's field carries
// into the stress beat whole. Outside those beats all are 0: the shaft is its plain self.
const NO_FIELD = Object.freeze({ index: -1, sweep: 0, stress: 0, mix: 0 });
// key 'screwField' (2026-12-15): the same for steering's fatigue beat's own field (the cross screws' stress).
export function fieldAt(timeline, t, { still = false, key = 'field' } = {}) {
  const beat = timeline.beats[beatIndexAt(timeline, t)];
  const field = beat?.[key];
  if (!field || t < beat.start || t > beat.end) return { ...NO_FIELD };
  let sweep = 1, stress = 0;
  if (field.sweep) {
    sweep = smoothstep((t - field.sweep[0]) / (field.sweep[1] - field.sweep[0]));
    if (still && t >= field.sweep[0]) sweep = 1;
  }
  if (field.stress) {
    stress = smoothstep((t - field.stress[0]) / (field.stress[1] - field.stress[0]));
    if (still && t >= field.stress[0]) stress = 1;
  }
  const mix = field.out ? 1 - smoothstep((t - field.out[0]) / (field.out[1] - field.out[0])) : 1;
  return sweep > 0 && mix > 0 ? { index: beat.index, sweep, stress, mix } : { ...NO_FIELD };
}


// Every string shown on stage, with its source field (the test checks them verbatim).
export function stageStrings(tour) {
  const list = [];
  for (const beat of tour.beats) {
    for (const name of ['title', 'phoneTitle', 'line', 'phoneLine', 'evidence']) if (beat[name]) list.push({ beat: beat.id, field: name, ...beat[name] });
    if (beat.then) for (const [name, field] of [['line', 'then'], ['phoneLine', 'thenPhone']]) if (beat.then[name]) list.push({ beat: beat.id, field, ...beat.then[name] });
    for (const [name, words] of Object.entries(beat.again || {})) if (words) list.push({ beat: beat.id, field: `again:${name}`, ...words });
    for (const [name, words] of Object.entries(beat.last || {})) if (words) list.push({ beat: beat.id, field: `last:${name}`, ...words });
    for (const overlay of beat.overlays || []) {
      if (overlay.label) list.push({ beat: beat.id, field: `overlay:${overlay.kind}`, ...overlay.label });
      for (const [k, [, value]] of (overlay.values || []).entries()) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:value${k}`, ...value });
      for (const tick of overlay.ticks || []) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:tick`, ...tick });
      for (const [name, label] of Object.entries(overlay.labels || {})) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:${name}`, ...label });
      // A figure panel's figures: each one's label (its caption on the page).
      for (const [k, figure] of (overlay.figures || []).entries()) if (figure.label) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:figure${k}`, ...figure.label });
      // A part-label overlay's labels (vineRobot's exploded view).
      for (const [k, item] of (overlay.items || []).entries()) if (item.label) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:item${k}`, ...item.label });
    }
    // (toolkit-20261223: and what the tour's further tools show or say, tour.toolkit: project-model-tour-toolkit-20261223.js)
    for (const entry of tour.toolkit?.strings(beat) || []) list.push({ beat: beat.id, ...entry });
  }
  return list;
}

// ---- Layout: the stage's home framing (frame 0) and its caption zone ----
// The cover and the arrival drawing are contained in the stage (3:2) and then scaled and
// moved so the model's footprint fills the stage calmly; the live camera reproduces the
// same transform at frame 0. Returns { s, tx, ty } for transform-origin 0 0.
export function homeFit(width, height, footprint, { fill = 0.86, maxScale = 1.6, aspect = 1.5 } = {}) {
  if (!(width > 0) || !(height > 0)) return { s: 1, tx: 0, ty: 0 };
  const frameHeight = Math.min(width / aspect, height), frameWidth = frameHeight * aspect;
  const left = (width - frameWidth) / 2, top = (height - frameHeight) / 2;
  const boxW = (footprint.x1 - footprint.x0) * frameWidth, boxH = (footprint.y1 - footprint.y0) * frameHeight;
  const s = Math.max(1, Math.min(maxScale, fill * height / boxH, 0.9 * width / boxW));
  const cx = left + (footprint.x0 + footprint.x1) / 2 * frameWidth, cy = top + (footprint.y0 + footprint.y1) / 2 * frameHeight;
  const round = (value) => Math.round(value * 100) / 100;
  return { s: Math.round(s * 1e4) / 1e4, tx: round(width / 2 - s * cx), ty: round(height / 2 - s * cy) };
}

// ---- The section controller: clock, controls, caption and the static list ----
const tours = new WeakMap();
const reducedQuery = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener() {} });
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const two = (value) => String(value).padStart(2, '0');
// A number keeps its unit, and a short parenthesis stays whole, when a caption wraps. On phones a pressure keeps its unit too (guides-20261222: their larger words wrap in more places).
export const keepTogether = (value, onPhone = false, whole = []) => whole.reduce((said, words) => said.replaceAll(words, words.replace(/-(?=\S)/g, '-\u2060')), String(value)).replace(onPhone ? /(\d) (in|kg|mm|N·m|MPa|psi)\b/g : /(\d) (in|kg|mm|N·m)\b/g, '$1 $2').replace(/(\d) × (?=\d)/g, '$1 × ').replace(/\(([^)]{1,16})\)/g, (match) => match.replace(/ /g, ' '))
  // (seven-tours-20261223: so do a range and a change from one number to another; and `whole`, the words of a tour's own (tour.whole) that do not part at their hyphen)
  .replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060').replace(/(\d) → (\d[\d.,]*)(?: (?=\S))?/g, (match) => match.replace(/ /g, '\u00a0'));
const ICONS = {
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9M11 3.5v9"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.2 12.3 8l-6.8 4.8z"/></svg>',
  replay: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.4 8a4.6 4.6 0 1 0 1.5-3.4"/><path d="M4.6 2.2v2.7h2.7"/></svg>',
  // The navigator's narrow-stage row (2026-12-15): previous, next, and the step list's opener.
  prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>',
  next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>',
  open: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5"/></svg>',
};

// The navigator's timeline (2026-12-15, navigator-20261215): one group per chapter (one for a tour without chapters),
// each beat a segment as long as its share of the group's time, and the group's sections (a run of beats with the
// same eyebrow shares one name), all as fractions of the group. Pure: the Node tests read it as the page does.
export function trackLayout(timeline) {
  const groups = timeline.chapters
    ? timeline.chapters.map((chapter) => ({ index: chapter.index, label: chapter.label, first: chapter.first, last: chapter.last, start: chapter.start, end: chapter.end }))
    : [{ index: 0, label: null, first: 0, last: timeline.beats.length - 1, start: 0, end: timeline.duration }];
  return groups.map((group) => {
    const played = (t) => playedTime(timeline, t), start = played(group.start), span = played(group.end) - start, beats = [], sections = [];
    for (let i = group.first; i <= group.last; i++) {
      const beat = timeline.beats[i], segment = { index: i, from: (played(beat.start) - start) / span, to: (played(beat.end) - start) / span };
      beats.push(segment);
      const last = sections[sections.length - 1];
      if (last && timeline.beats[last.last].eyebrow === beat.eyebrow) { last.last = i; last.to = segment.to; }
      else sections.push({ first: i, last: i, label: beat.eyebrow, from: segment.from, to: segment.to });
    }
    return { ...group, span, beats, sections, ...(timeline.clock ? { clocked: timeline } : {}) };
  });
}
// The time under a fraction of a group's timeline (0 its start, 1 its end), kept inside the group: its end belongs to
// its last beat, not to the next chapter's first.
export function trackTime(group, fraction) {
  if (group.clocked) return Math.min(group.end - 1e-6, writtenTime(group.clocked, playedTime(group.clocked, group.start) + clamp01(fraction) * group.span));
  return group.start + clamp01(fraction) * group.span - (fraction >= 1 ? 1e-6 : 0);
}
// The time under a point x of a group's timeline as it is drawn: edges[k] = [left, right] of the group's k-th segment
// (any unit, in order). Segments as long as their beats give trackTime(group, x / width); a section widened so its name
// fits (fitSections, below) keeps the map exact: the segment under x, and how far along it x is. The ends as trackTime.
export function trackTimeAt(timeline, group, edges, x) {
  if (!edges.length || !(x > edges[0][0])) return group.start;
  for (let k = 0; k < edges.length; k++) {
    const [left, right] = edges[k];
    if (x < right || k === edges.length - 1) {
      const beat = timeline.beats[group.first + k];
      const along = right > left ? clamp01((x - left) / (right - left)) : 0;
      if (timeline.clock) { const a = playedTime(timeline, beat.start), b = playedTime(timeline, beat.end); return Math.min(writtenTime(timeline, a + along * (b - a)), trackTime(group, 1)); }
      return Math.min(beat.start + along * beat.duration, trackTime(group, 1));
    }
  }
  return group.start;
}
// A section's name that does not fit its share of the timeline (with a 6 px gap after it) widens the section, to at most
// 1.4 times its share, so the name fits; the other segments give the room (fitSections).
export const LABEL_GAP = 6, LABEL_STRETCH = 1.75;

// A project's tour data, loaded once (its module registers nothing: the engine keeps the result).
const loaded = new Map();
const edges = new Map(); // (stage-20270118: tour id -> what puts its soft edges on the stage)
export function loadTour(key) {
  if (!Object.prototype.hasOwnProperty.call(TOUR_MODULES, key)) return Promise.reject(new Error(`No model tour for ${key}.`));
  if (!loaded.has(key)) {
    // (reading-pace-all-20261228: with its clock, where it has one; a table that does not load leaves the tour at the pace it is written in)
    // (stage-20270118: and its stage, where it has one: light, finishes, shade, soft edge; without its file the tour is drawn in the page's own light)
    const request = Promise.all([import(TOUR_MODULES[key]), import('./project-model-tour-clock-20270112.js').catch(() => null), import('./project-tour-stage-20270118.js').catch(() => null)]).then(([module, clocks, stages]) => {
      const tour = module.TOUR, clock = clocks?.CLOCKS[tour?.id];
      if (!tour || tour.key !== key) throw new Error(`The ${key} tour module is not a tour.`);
      const paced = clock ? Object.freeze({ ...tour, clock }) : tour;
      if (stages) edges.set(paced.id, stages.mountEdge);
      return stages ? stages.staged(paced) : paced;
    });
    loaded.set(key, request);
    request.catch(() => { if (loaded.get(key) === request) loaded.delete(key); });
  }
  return loaded.get(key);
}

// The section's controller once mounted (null before its tour's data has loaded).
export function tourFor(section) {
  return section ? tours.get(section) || null : null;
}
// The section's controller, mounting it once its project's tour data has loaded.
export function tourReady(section) {
  if (!section) return Promise.reject(new Error('Model tour: section unavailable.'));
  if (tours.has(section)) return Promise.resolve(tours.get(section));
  return loadTour(section.dataset.motionProject).then((tour) => mountTour(section, tour));
}

// Slip on a missed frame instead of jumping through the mechanism. Explicit
// seeks use their exact time. A paused or stalled clock has no last timestamp.
export function playbackStep(lastNow, now) {
  return lastNow ? Math.min(1 / 30, Math.max(0, (now - lastNow) / 1000)) : 0;
}

export function mountTour(section, tour) {
  if (!section || tours.has(section)) return tours.get(section) || null;
  if (!tour) return null;
  const timeline = buildTimeline(tour);
  const reduced = reducedQuery();
  const events = new AbortController();
  const listen = (node, type, fn, options = {}) => node.addEventListener(type, fn, { ...options, signal: events.signal });
  const stage = section.querySelector('.tour-stage');
  const media = section.querySelector('.card-media');
  const host = section.querySelector('.case-animation-host');
  const caption = section.querySelector('.tour-caption');
  const controls = section.querySelector('.tour-controls');
  const list = section.querySelector('.tour-beats');
  const live = host?.dataset.tourMode !== 'static';
  const edge = tour.stage?.edge ? edges.get(tour.id)?.(stage, tour.stage.edge, tour.beats) : null;
  // Wide stages carry the caption over their left side; narrow and portrait ones put it
  // under the stage (project-model-tour-20261221.css decides; this reads the result).
  let stacked = null;
  const phone = () => {
    if (stacked === null) stacked = !caption || typeof getComputedStyle !== 'function' || getComputedStyle(caption).position !== 'absolute';
    return stacked;
  };
  const onPhone = () => phone() && window.innerWidth <= 700; // (the stylesheet's phone width: Play stands in the row)

  // The beats as a list: the accessible text of the tour, and the whole story without it.
  // A tour in chapters numbers its steps within each chapter and names the chapter on each step.
  const chapters = timeline.chapters || null;
  const number = (beat) => two((chapters ? beat.local : beat.index) + 1);
  if (list) list.innerHTML = timeline.beats.map((beat) => `<li${chapters ? ` data-chapter="${beat.chapter}"` : ''}><p class="eyebrow">${chapters ? `${escapeHTML(chapters[beat.chapter].label)} · ` : ''}${number(beat)} <span aria-hidden="true">/</span> ${escapeHTML(beat.eyebrow)}</p>` +
    `<h3>${escapeHTML(beat.title.text)}</h3><p>${escapeHTML(beat.line.text)}${beat.then ? ` ${escapeHTML(beat.then.line.text)}` : ''}${beat.evidence ? ` <span class="tour-evidence">${escapeHTML(beat.evidence.text)}</span>` : ''}</p>` +
    // (jacket-20261224: and the words that follow them in the same step)
    `${beat.again ? `<h3>${escapeHTML(beat.again.title.text)}</h3><p>${escapeHTML(beat.again.line.text)}${beat.again.evidence ? ` <span class="tour-evidence">${escapeHTML(beat.again.evidence.text)}</span>` : ''}</p>` : ''}` +
    `${beat.last ? `<h3>${escapeHTML(beat.last.title.text)}</h3><p>${escapeHTML(beat.last.line.text)}${beat.last.evidence ? ` <span class="tour-evidence">${escapeHTML(beat.last.evidence.text)}</span>` : ''}</p>` : ''}` +
    // (toolkit-20261223: a figure or chart the step shows, in words)
    `${(tour.toolkit?.say(beat) || []).map((note) => `<p class="tour-step-note">${escapeHTML(note)}</p>`).join('')}</li>`).join('');
  if (caption) caption.innerHTML = '<p class="tour-eyebrow eyebrow"></p><p class="tour-title"></p><p class="tour-line"><span class="tour-line-text"></span><span class="tour-evidence"></span></p>';
  const captionParts = caption ? [caption.querySelector('.tour-eyebrow'), caption.querySelector('.tour-title'), caption.querySelector('.tour-line')] : [];
  // The navigator (2026-12-15, navigator-20261215; it replaces the numbered step marks): the shown chapter's timeline,
  // one segment button per beat (its full title its name; one tab stop, the arrow keys step), the sections' names
  // under the line. Narrow stages: the line over a row of previous, the current step's name (it opens the list of
  // every step) and next. The text step list (.tour-beats) stays.
  const groups = trackLayout(timeline);
  const stepLabel = (beat) => chapters
    ? `Step ${beat.local + 1} of ${chapters[beat.chapter].count} in ${chapters[beat.chapter].label}: ${beat.eyebrow}. ${beat.title.text}`
    : `Step ${beat.index + 1} of ${timeline.beats.length}: ${beat.eyebrow}. ${beat.title.text}`;
  const listId = `tour-steps-${String(tour.key || tour.id).replace(/[^\w-]/g, '')}`;
  if (controls) {
    const segmentsOf = (group) => `<ol class="tour-segments" data-chapter="${group.index}"${group.index ? ' hidden' : ''}>${group.beats.map((segment) =>
      `<li style="flex-grow: ${(segment.to - segment.from).toFixed(6)}"><button type="button" class="tour-segment" data-beat="${segment.index}" tabindex="-1" disabled aria-label="${escapeHTML(stepLabel(timeline.beats[segment.index]))}"><span class="tour-segment-bar"></span></button></li>`).join('')}</ol>`;
    const sectionsOf = (group) => `<div class="tour-sections" data-chapter="${group.index}" aria-hidden="true"${group.index ? ' hidden' : ''}>${group.sections.map((section) =>
      `<span class="tour-section" data-first="${section.first}" data-last="${section.last}" data-label="${escapeHTML(section.label)}" style="left: ${(100 * section.from).toFixed(4)}%; width: ${(100 * (section.to - section.from)).toFixed(4)}%"><span class="tour-section-text">${escapeHTML(section.label)}</span></span>`).join('')}</div>`;
    const listOf = (beats) => `${beats.map((beat) => `<li><button type="button" class="tour-list-item" data-beat="${beat.index}" disabled aria-label="${escapeHTML(stepLabel(beat))}">` +
      `<span class="tour-list-head"><span class="tour-list-number">${number(beat)}</span> ${escapeHTML(beat.eyebrow)}</span><span class="tour-list-title">${escapeHTML(beat.title.text)}</span></button></li>`).join('')}`;
    controls.innerHTML = `<button type="button" class="tour-toggle" aria-label="Pause the tour" disabled>${ICONS.pause}</button>` +
      // Chapters: one button each; the timeline shows the playing chapter's steps.
      (chapters ? `<div class="tour-chapters" role="group" aria-label="Chapters">${chapters.map((chapter) => `<button type="button" class="tour-chapter" data-chapter="${chapter.index}" aria-pressed="${chapter.index === 0}" disabled>${escapeHTML(chapter.label)}</button>`).join('')}</div>` : '') +
      '<div class="tour-nav">' +
        `<button type="button" class="tour-step tour-prev" aria-label="Previous step" disabled>${ICONS.prev}</button>` +
        `<div class="tour-track" role="group" aria-label="Timeline" data-disabled="">${groups.map(segmentsOf).join('')}${groups.map(sectionsOf).join('')}` +
          '<div class="tour-tip" aria-hidden="true" hidden><span class="tour-tip-head"></span><span class="tour-tip-title"></span></div></div>' +
        `<button type="button" class="tour-current" aria-expanded="false" aria-controls="${listId}" disabled><span class="tour-current-text"></span>${ICONS.open}</button>` +
        `<button type="button" class="tour-step tour-next" aria-label="Next step" disabled>${ICONS.next}</button>` +
        `<div class="tour-list" id="${listId}" hidden>${chapters
          ? chapters.map((chapter) => `<p class="tour-list-chapter" id="${listId}-${chapter.index}">${escapeHTML(chapter.label)}</p><ol aria-labelledby="${listId}-${chapter.index}">${listOf(timeline.beats.slice(chapter.first, chapter.last + 1))}</ol>`).join('')
          : `<ol aria-label="Steps">${listOf(timeline.beats)}</ol>`}</div>` +
      '</div>' +
      '<button type="button" class="tour-explore" aria-pressed="false" disabled>Explore freely</button>';
  }
  const toggle = controls?.querySelector('.tour-toggle');
  const nav = controls?.querySelector('.tour-nav') || null;
  const track = controls?.querySelector('.tour-track') || null;
  // The segment buttons, in beat order (their groups follow the chapters, in order).
  const segments = controls ? [...controls.querySelectorAll('.tour-segment')] : [];
  const segmentGroups = controls ? [...controls.querySelectorAll('.tour-segments')] : [];
  const sectionRows = controls ? [...controls.querySelectorAll('.tour-sections')] : [];
  const tip = controls?.querySelector('.tour-tip') || null;
  const prevButton = controls?.querySelector('.tour-prev') || null, nextButton = controls?.querySelector('.tour-next') || null;
  const currentButton = controls?.querySelector('.tour-current') || null;
  const listPanel = controls?.querySelector('.tour-list') || null;
  const listItems = controls ? [...controls.querySelectorAll('.tour-list-item')] : [];
  const chapterButtons = controls ? [...controls.querySelectorAll('.tour-chapter')] : [];
  const explore = controls?.querySelector('.tour-explore');
  const instructions = section.querySelector('#tour-instructions');
  // While a tour that needs its motion waits for it with the model on screen: a quiet status line on the
  // stage (English, 12 px, read out politely), so a slow link does not look like a stalled page.
  const frameNode = section.querySelector('.tour-frame');
  let waitNote = null;
  // (wow-20261222: and one whose picture waits for its loaded models, stall() below, once the wait is long enough to notice)
  if ((tour.motion?.required || tour.assets) && frameNode && typeof document === 'object' && document.createElement) {
    waitNote = document.createElement('p');
    waitNote.className = 'tour-wait';
    waitNote.setAttribute('role', 'status');
    waitNote.setAttribute('aria-live', 'polite');
    waitNote.hidden = true;
    frameNode.append(waitNote);
  }
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const steps = WORDS[timeline.beats.length] || String(timeline.beats.length);
  const seconds = Math.round(playedLength(timeline) / 5) * 5;
  // A tour in chapters: "two chapters, Design (twelve steps) and Fabrication (five steps)".
  const chapterWords = chapters ? `${WORDS[chapters.length] || chapters.length} chapters, ${chapters.map((chapter) => `${chapter.label} (${WORDS[chapter.count] || chapter.count} steps)`).join(' and ')}` : '';

  // ---- clock and state ----
  let t = 0, playing = false, ended = false, ready = false, free = false, disposed = false, failed = !live, lastNow = 0, stalled = false, stallTimer = 0, stallNoted = false;
  const holds = new Set(); // why the clock is stopped: user, offscreen, hidden, free, waiting, settle
  holds.add('waiting');
  if (reduced.matches) holds.add('user');
  // A tour whose pose is the model's own source motion (motion.required: vineRobot's growth) is not
  // ready, so its clock, Play and step marks wait, until the model is on screen and the motion is in
  // (MOTION_CAP above). Until then the visitor sees the still model at frame 0, the cover's pose, and
  // the controls disabled as before the model is shown. A motion that fails or misses the cap makes
  // the tour static for good (fail('motion')).
  const needsMotion = Boolean(tour.motion?.required);
  let shown = false, motionIn = !needsMotion, motionFailed = false, capLeft = MOTION_CAP, capTimer = 0, capFrom = 0;
  let director = null, startTimer = 0, visible = false, marked = -1, painted = { caption: -2, phone: null, then: false, second: 0 };
  section.dataset.tour = tour.id;
  section.dataset.tourState = failed ? 'static' : 'waiting';
  const subject = tour.subject;

  function setState() {
    const state = failed ? 'static' : !ready ? 'waiting' : free ? 'free' : ended ? 'ended' : playing ? 'playing' : 'paused';
    section.dataset.tourState = state;
    section.classList.toggle('is-free', free);
    section.classList.toggle('is-still', reduced.matches);
    if (toggle) {
      const icon = playing ? 'pause' : ended ? 'replay' : 'play';
      if (toggle.dataset.icon !== icon) { toggle.innerHTML = ICONS[icon]; toggle.dataset.icon = icon; }
      toggle.setAttribute('aria-label', playing ? 'Pause the tour' : ended ? 'Replay the tour' : 'Play the tour');
      toggle.disabled = !ready || free;
      toggle.hidden = reduced.matches;
    }
    segments.forEach((button) => { button.disabled = !ready; });
    listItems.forEach((button) => { button.disabled = !ready; });
    for (const button of [prevButton, nextButton, currentButton]) if (button) button.disabled = !ready;
    if (track) { if (ready) delete track.dataset.disabled; else track.dataset.disabled = ''; }
    if (!ready) openList(false);
    if (explore) {
      explore.disabled = !ready;
      explore.setAttribute('aria-pressed', String(free));
      explore.textContent = free ? 'Back to the tour' : 'Explore freely';
    }
    const waitingForMotion = needsMotion && shown && !motionIn && !failed;
    // Only a tour that needs its motion carries the attribute (steering's section stays as it was).
    if (needsMotion) section.dataset.tourWaiting = waitingForMotion ? 'motion' : '';
    if (waitNote) {
      waitNote.hidden = !(waitingForMotion || stallNoted);
      const note = waitNote.hidden ? '' : 'Loading the animation…';
      if (waitNote.textContent !== note) waitNote.textContent = note;
    }
    if (instructions) instructions.textContent = chapters
      ? (failed ? `The steps of the ${subject} model, in ${chapterWords}, are listed below.`
        : reduced.matches ? `A guided look at the ${subject} model in ${chapterWords}. Choose a chapter, then a step on the timeline to see each one.`
          : `A self-running tour of the ${subject} model in ${chapterWords}, about ${seconds} seconds. Pause, replay, choose a chapter, or step through the timeline; the steps are also listed as text.`)
      : failed
        ? `The ${steps} steps of the ${subject} model are listed below.`
        : waitingForMotion ? `The ${subject} model's animation is loading; its ${steps}-step tour starts when it has loaded. The steps are also listed as text.`
          : reduced.matches ? `A guided look at the ${subject} model in ${steps} steps. Choose a step on the timeline to see each one.`
            : `A self-running tour of the ${subject} model in ${steps} steps, about ${seconds} seconds. Pause, replay, or step through the timeline; the steps are also listed as text.`;
    chapterButtons.forEach((button) => { button.disabled = !ready; });
  }
  function current() { return ended ? -1 : beatIndexAt(timeline, t); }
  // The timeline's current step: pressed (aria-current) in the timeline and the list, its name on the narrow row,
  // the filled segments (played 1, the current one as far as it has run, the rest 0), the timeline's one tab stop.
  function markCurrent() {
    const index = ready ? current() : -1;
    if (index === marked) return;
    marked = index;
    segments.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
      if (i !== index) button.style.setProperty('--fill', index >= 0 && i < index ? '1' : '0');
    });
    listItems.forEach((button) => { if (Number(button.dataset.beat) === index) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current'); });
    sectionRows.forEach((row) => row.querySelectorAll('.tour-section').forEach((label) => {
      const on = index >= Number(label.dataset.first) && index <= Number(label.dataset.last);
      if (on) label.dataset.current = ''; else delete label.dataset.current;
    }));
    const shown = timeline.beats[index >= 0 ? index : 0];
    const name = currentButton?.querySelector('.tour-current-text');
    if (name && shown) {
      const count = chapters ? chapters[shown.chapter].count : timeline.beats.length;
      name.innerHTML = `<span class="tour-current-number">${number(shown)} / ${two(count)}</span> ${escapeHTML(shown.eyebrow)}`;
      currentButton.setAttribute('aria-label', `All steps. Now: ${stepLabel(shown)}`);
    }
    if (prevButton) prevButton.setAttribute('aria-disabled', String(index <= 0));
    if (nextButton) nextButton.setAttribute('aria-disabled', String(index >= timeline.beats.length - 1));
    showChapter();
    tabStops();
  }
  // One tab stop in the timeline: the current step's segment (the shown chapter's first at the end). A narrow stage
  // draws the line only (previous, next and the list carry the steps), so its segments take no focus.
  function tabStops() {
    const narrow = phone();
    if (track) { if (narrow) track.setAttribute('aria-hidden', 'true'); else track.removeAttribute('aria-hidden'); }
    const stop = marked >= 0 && timeline.beats[marked] && (!chapters || timeline.beats[marked].chapter === shownChapter) ? marked : groups[shownChapter]?.first ?? 0;
    segments.forEach((button, i) => { button.tabIndex = !narrow && i === stop ? 0 : -1; });
  }
  // The timeline shows the chapter that is playing (at the end, on frame 0, the first); its button is pressed.
  let shownChapter = 0;
  function showChapter() {
    if (!chapters) return;
    const next = ended ? 0 : chapterAt(timeline, t).index;
    if (next === shownChapter) return;
    // A step of the chapter leaving the timeline that has the focus hands it to the playing chapter's current step.
    const focused = typeof document === 'object' ? document.activeElement : null;
    const handOff = focused && segments.includes(focused) && timeline.beats[Number(focused.dataset.beat)]?.chapter !== next;
    shownChapter = next;
    segmentGroups.forEach((group) => { group.hidden = Number(group.dataset.chapter) !== next; });
    sectionRows.forEach((row) => { row.hidden = Number(row.dataset.chapter) !== next; });
    chapterButtons.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.chapter) === next)));
    fitSections();
    if (handOff) {
      tabStops();
      (segments.find((button) => button.tabIndex === 0) || chapterButtons[next])?.focus({ preventScroll: true });
    }
  }
  // The sections' names (verifier, navigator-20261215: it showed a number for a name that did not fit, as "03" among
  // the words at 1440 px). Every name is measured in full; a section whose share of the timeline is too short for its
  // name and a LABEL_GAP after it is widened to fit, to at most LABEL_STRETCH times its share, the other segments giving
  // the room (a min-width on its segments: the browser's flex layout shares the rest out by duration, and the pointer
  // map, timeAt, reads the segments as drawn). A name that still does not fit is left out (never a number, never an
  // ellipsis): the tip, the caption, the step buttons' names and the phone's list carry it. Each name stands under its
  // section's first segment as drawn. Narrow stages draw the line only: no widening there.
  function fitSections() {
    if (!track) return;
    segmentGroups.forEach((list) => { for (const item of list.children) if (item.style.minWidth) item.style.minWidth = ''; });
    const index = chapters ? shownChapter : 0, row = sectionRows[index], list = segmentGroups[index], group = groups[index];
    if (!row || !list || !group || phone()) return;
    const width = list.getBoundingClientRect().width;
    if (!(width > 0)) return;
    const labels = [...row.querySelectorAll('.tour-section')], items = [...list.children];
    const need = labels.map((label) => {
      const text = label.firstElementChild;
      if (text.textContent !== label.dataset.label) text.textContent = label.dataset.label;
      delete label.dataset.blank;
      return text.getBoundingClientRect().width + LABEL_GAP;
    });
    // The sections held at their names' widths, as the flex layout will draw them: one at a time, the first whose share,
    // scaled to the room the held ones leave, is too short for its name (and not more than LABEL_STRETCH too short).
    const share = group.sections.map((section) => (section.to - section.from) * width), held = new Set(), barred = new Set();
    for (;;) {
      const fixed = [...held].reduce((sum, k) => sum + need[k], 0), rest = share.reduce((sum, w, k) => held.has(k) ? sum : sum + w, 0);
      const scale = rest > 0 ? (width - fixed) / rest : 0;
      const next = share.findIndex((w, k) => !held.has(k) && !barred.has(k) && w * scale < need[k] && need[k] <= w * LABEL_STRETCH);
      if (next < 0) break;
      held.add(next);
      // (all the names together can be longer than the line: then the one stretched most goes without, and the line keeps its end)
      if ([...held].reduce((sum, k) => sum + need[k], 0) + 8 * (share.length - held.size) > width) {
        const most = [...held].reduce((a, b) => (need[b] / share[b] > need[a] / share[a] ? b : a));
        held.delete(most); barred.add(most);
      }
    }
    // (never more than a sixth of the timeline in all, so the other segments keep most of their length)
    if ([...held].reduce((sum, k) => sum + need[k] - share[k], 0) <= width / 6) {
      for (const k of held) {
        const section = group.sections[k];
        for (let i = section.first; i <= section.last; i++) {
          const segment = group.beats[i - group.first];
          items[i - group.first].style.minWidth = `${(need[k] * (segment.to - segment.from) / (section.to - section.from)).toFixed(2)}px`;
        }
      }
    }
    const box = list.getBoundingClientRect();
    labels.forEach((label, k) => {
      const section = group.sections[k], a = items[section.first - group.first].getBoundingClientRect(), b = items[section.last - group.first].getBoundingClientRect();
      label.style.left = `${(100 * (a.left - box.left) / box.width).toFixed(4)}%`;
      label.style.width = `${(100 * (b.right - a.left) / box.width).toFixed(4)}%`;
      if (need[k] > b.right - a.left + 0.1) { label.firstElementChild.textContent = ''; label.dataset.blank = ''; }
    });
  }
  // The narrow row's list of every step: it opens over the stage (no layout moves), the current step focused.
  function openList(open) {
    if (!listPanel || !currentButton) return;
    const was = !listPanel.hidden;
    if (open === was) return;
    listPanel.hidden = !open;
    currentButton.setAttribute('aria-expanded', String(open));
    if (open) {
      const item = listItems.find((button) => button.getAttribute('aria-current') === 'step') || listItems[0];
      if (item) { listPanel.scrollTop = Math.max(0, item.offsetTop - listPanel.clientHeight / 2 + item.offsetHeight / 2); item.focus({ preventScroll: true }); }
    }
  }
  function stepBy(delta) {
    if (!ready || failed) return;
    const index = (ended ? -1 : beatIndexAt(timeline, t)) + delta;
    if (index < 0 || index >= timeline.beats.length) return;
    seekBeat(index);
  }
  // A chapter's button: its first step, playing (still under reduced motion, as a step mark).
  function seekChapter(index) {
    const chapter = chapters?.[index];
    if (!chapter || !ready || failed) return;
    if (reduced.matches) { seekBeat(chapter.first); return; }
    if (free) setFree(false);
    ended = false;
    t = chapter.start;
    marked = -2; markCurrent();
    holds.delete('user');
    run(); invalidate();
  }
  function invalidate() { director?.invalidate(); }
  function run() {
    const can = ready && !failed && !holds.size && !ended;
    if (can && !playing) { playing = true; lastNow = 0; invalidate(); }
    else if (!can && playing) { playing = false; lastNow = 0; invalidate(); }
    setState();
  }
  function hold(reason) { holds.add(reason); run(); }
  function release(reason) { holds.delete(reason); run(); }
  // The motion's cap runs while the model is on screen, the motion is still out and the page is visible.
  function armCap() {
    if (!needsMotion || motionIn || motionFailed || disposed || failed || !shown || capTimer || (typeof document === 'object' && document.hidden)) return;
    capFrom = Date.now();
    capTimer = setTimeout(() => { capTimer = 0; controller.fail('motion'); }, Math.max(0, capLeft));
  }
  function pauseCap() {
    if (!capTimer) return;
    clearTimeout(capTimer); capTimer = 0;
    capLeft -= Date.now() - capFrom;
  }
  function play() {
    if (!ready || failed) return;
    if (ended) { ended = false; t = 0; marked = -1; }
    if (free) setFree(false);
    holds.delete('user');
    run(); invalidate();
  }
  function pause() { hold('user'); }
  function seekBeat(index) {
    const beat = timeline.beats[index];
    if (!beat || !ready) return;
    if (free) setFree(false);
    ended = false;
    t = beat.holdTime;
    holds.add('user');
    marked = -2; markCurrent();
    run(); invalidate();
  }
  function setFree(value) {
    if (!ready || failed || free === Boolean(value)) return;
    free = Boolean(value);
    if (free) holds.add('free'); else holds.delete('free');
    // Back from exploring, the tour waits where it was.
    if (!free) holds.add('user');
    director?.setFree(free);
    run(); invalidate();
  }

  // Advances the clock for a frame the renderer is about to draw. Returns the frame state.
  function frame(now) {
    // (merge round) the renderer has no picture for t yet (stall): the clock waits, the tour still playing
    if (playing && stalled) lastNow = 0;
    else if (playing) {
      const dt = playbackStep(lastNow, now);
      lastNow = now;
      t = Math.min(timeline.duration, clockStep(timeline, t, dt));
      if (t >= timeline.duration) { t = timeline.duration; ended = true; playing = false; lastNow = 0; setState(); }
    }
    markCurrent();
    // The current step's segment fills as its beat runs (the played ones are full): the timeline is the clock.
    if (marked >= 0) {
      const beat = timeline.beats[marked];
      segments[marked]?.style.setProperty('--fill', clamp01((playedTime(timeline, t) - playedTime(timeline, beat.start)) / (playedTime(timeline, beat.end) - playedTime(timeline, beat.start))).toFixed(4));
    }
    edge?.show(ended || free ? -1 : t);
    return { t, playing, ended, free, still: reduced.matches };
  }

  // The caption for t: text set once per beat, opacity and rise every frame.
  function paintCaption(state, anchor) {
    if (!caption) return null;
    const narrow = phone();
    const now = captionAt(timeline, state.ended ? -1 : state.t, { still: state.still, narrow });
    if (now.index !== painted.caption || narrow !== painted.phone || Boolean(now.then) !== painted.then || (now.second || 0) !== painted.second) {
      painted.caption = now.index; painted.phone = narrow; painted.then = Boolean(now.then); painted.second = now.second || 0;
      const beat = now.index < 0 ? null : wordsOf(timeline.beats[now.index], now.second), small = onPhone();
      captionParts[0].textContent = beat ? `${number(beat)} / ${beat.eyebrow}` : '';
      captionParts[1].textContent = beat ? keepTogether((narrow && beat.phoneTitle ? beat.phoneTitle : beat.title).text, small, timeline.tour?.whole) : '';
      caption.querySelector('.tour-line-text').textContent = beat ? keepTogether((now.then ? (narrow && beat.then.phoneLine) || beat.then.line : narrow && beat.phoneLine ? beat.phoneLine : beat.line).text, small, timeline.tour?.whole) : '';
      caption.querySelector('.tour-evidence').textContent = beat?.evidence ? beat.evidence.text : '';
      caption.dataset.beat = beat ? beat.id : '';
    }
    captionParts.forEach((node, k) => {
      const part = now.parts[k] || { opacity: 0, rise: 0 };
      node.style.opacity = part.opacity.toFixed(3);
      node.style.transform = part.rise ? `translateY(${part.rise.toFixed(2)}px)` : '';
    });
    caption.dataset.visible = String(now.index >= 0 && Math.max(...now.parts.map((part) => part.opacity)) > 0.01);
    return now;
  }

  // ---- inputs: any press or key on the stage pauses; scrolling never does ----
  if (stage) {
    let tap = null;
    listen(stage, 'pointerdown', (event) => {
      if (free) return;
      if (!event.pointerType || event.pointerType === 'mouse') { if (playing) pause(); return; }
      tap = event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp } : null;
    }, { passive: true });
    listen(stage, 'pointermove', (event) => { if (tap?.id === event.pointerId && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 10) tap = null; }, { passive: true });
    listen(stage, 'pointercancel', () => { tap = null; }, { passive: true });
    listen(stage, 'pointerup', (event) => {
      if (tap?.id !== event.pointerId) return;
      const moved = Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 10;
      tap = null;
      if (!moved && playing) pause();
    }, { passive: true });
  }
  listen(section, 'keydown', (event) => {
    if (event.key === 'Tab' || event.key === 'Shift' || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target?.closest?.('.tour-controls')) return;
    if (playing) pause();
  });
  toggle && listen(toggle, 'click', () => { if (playing) pause(); else play(); });
  // ---- the timeline ----
  // A segment's click from the keyboard (Enter, Space) or assistive technology: its step's still pose, paused (as the
  // step marks did). A press of the pointer on the timeline is handled by the pointer (below), so a click that
  // follows one is not a second seek.
  let pointerAt = -Infinity;
  segments.forEach((button) => listen(button, 'click', () => {
    if (performance.now() - pointerAt < 800) return;
    seekBeat(Number(button.dataset.beat));
  }));
  // The arrow keys step (focus follows, into the next chapter at a chapter's end); Home and End go to the shown
  // chapter's first and last steps.
  track && listen(track, 'keydown', (event) => {
    if (!event.target?.classList?.contains('tour-segment') || event.altKey || event.ctrlKey || event.metaKey) return;
    const group = groups[chapters ? shownChapter : 0];
    let to = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') to = (ended ? -1 : beatIndexAt(timeline, t)) + (event.key === 'ArrowRight' ? 1 : -1);
    else if (event.key === 'Home') to = group.first;
    else if (event.key === 'End') to = group.last;
    else return;
    event.preventDefault();
    if (!ready || failed || to < 0 || to >= timeline.beats.length) return;
    seekBeat(to);
    segments[to]?.focus({ preventScroll: true });
  });
  // The time under the pointer, in the shown chapter: the segment under it as drawn and how far along it (a section
  // widened for its name keeps the map exact; trackTimeAt).
  const shownGroup = () => groups[chapters ? shownChapter : 0];
  function timeAt(clientX) {
    const list = segmentGroups[chapters ? shownChapter : 0];
    const edges = list ? [...list.children].map((item) => { const r = item.getBoundingClientRect(); return [r.left, r.right]; }) : [];
    return trackTimeAt(timeline, shownGroup(), edges.length && edges.at(-1)[1] > edges[0][0] ? edges : [], clientX);
  }
  // A seek to a time: exact (the model follows the pointer), or the step's still pose under reduced motion.
  function seekAt(time) {
    if (!ready || failed) return;
    if (reduced.matches) { const index = beatIndexAt(timeline, time); if (ended || index !== beatIndexAt(timeline, t) || t !== timeline.beats[index].holdTime) seekBeat(index); return; }
    if (free) setFree(false);
    // (verifier: a seek from the end shows Play, not Replay, while the pointer is still down)
    if (ended) { ended = false; setState(); }
    t = Math.max(0, Math.min(timeline.duration - 1e-6, time));
    marked = -2; markCurrent();
    invalidate();
  }
  // The scrub: a mouse or pen press on the wide timeline seeks at once and drags; a touch (and any pointer on the
  // narrow row, whose buttons take taps) scrubs only once it has moved 8 px more across than up or down, so a
  // vertical swipe that starts on the timeline scrolls the page (touch-action: pan-y). While it scrubs the clock is
  // held; on release the tour plays on if it was playing when the press began, and otherwise stays paused there
  // (as a video's scrubber does).
  let scrub = null, scrubbed = { surface: null, at: 0 };
  function scrubStart(event) {
    scrub.active = true;
    holds.add('scrub'); run();
    try { scrub.surface.setPointerCapture(event.pointerId); } catch { /* the pointer may be gone */ }
    section.dataset.tourScrub = '';
  }
  function scrubEnd(cancelled) {
    if (!scrub) return;
    const { active, wasPlaying, surface } = scrub;
    scrub = null;
    hideTip();
    if (!active) return;
    delete section.dataset.tourScrub;
    scrubbed = { surface, at: performance.now() };
    holds.delete('scrub');
    if (wasPlaying && !cancelled && !ended) holds.delete('user'); else holds.add('user');
    run(); invalidate();
  }
  function scrubbable(surface, event) {
    if (!ready || failed || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return false;
    if (listPanel?.contains(event.target)) return false;
    // The narrow row scrubs anywhere on it, on a phone from Play at its left end too; the wide timeline only on the timeline itself.
    return surface === track ? !phone() : surface === toggle ? onPhone() : phone();
  }
  function scrubDown(surface, event) {
    // (verifier: a scrub whose release never came, ended as cancelled before a new press replaces it, so its hold on
    // the clock cannot outlive it; the same press bubbling from the timeline to the row is not a new one)
    if (scrub && scrub.down !== event && event.isPrimary) scrubEnd(true);
    if (!scrubbable(surface, event)) return;
    pointerAt = performance.now();
    scrub = { surface, down: event, id: event.pointerId, x: event.clientX, y: event.clientY, active: false, wasPlaying: playing, immediate: surface === track && event.pointerType !== 'touch' };
    if (scrub.immediate) { scrubStart(event); seekAt(timeAt(event.clientX)); showTip(event.clientX); }
  }
  function scrubMove(event) {
    if (!scrub || scrub.id !== event.pointerId) return;
    if (!scrub.active) {
      const dx = Math.abs(event.clientX - scrub.x), dy = Math.abs(event.clientY - scrub.y);
      if (dy > 8 && dy >= dx) { scrub = null; return; }
      if (dx <= 8 || dx <= dy) return;
      scrubStart(event);
    }
    seekAt(timeAt(event.clientX));
    if (!phone()) showTip(event.clientX);
  }
  function scrubUp(event) {
    if (!scrub || scrub.id !== event.pointerId) return;
    // A tap on the wide timeline (a touch that never moved): a seek there, as a click.
    if (!scrub.active && scrub.surface === track && !phone()) { scrubStart(event); seekAt(timeAt(scrub.x)); }
    pointerAt = performance.now();
    scrubEnd(false);
  }
  for (const surface of [track, nav, toggle]) {
    if (!surface) continue;
    listen(surface, 'pointerdown', (event) => scrubDown(surface, event));
    listen(surface, 'pointermove', scrubMove);
    listen(surface, 'pointerup', scrubUp);
    listen(surface, 'pointercancel', (event) => { if (scrub?.id === event.pointerId) scrubEnd(true); });
    // (only the capture the scrub set: a touch's implicit capture on the button under it is released, and that
    // release bubbles here, when the scrub takes the pointer)
    listen(surface, 'lostpointercapture', (event) => { if (event.target === surface && scrub?.id === event.pointerId && scrub.active) scrubEnd(false); });
    // A scrub ends without the click its release would make on a button (Play among them).
    listen(surface, 'click', (event) => { if (surface === scrubbed.surface && performance.now() - scrubbed.at < 400) { event.stopImmediatePropagation(); event.preventDefault(); } }, { capture: true });
  }
  // The tip (a mouse over the wide timeline, or a focused step): the step's number, section and full title.
  function showTip(clientX, index = beatIndexAt(timeline, timeAt(clientX))) {
    if (!tip || !track || phone()) return;
    const beat = timeline.beats[index];
    if (!beat) { hideTip(); return; }
    tip.querySelector('.tour-tip-head').textContent = `${number(beat)} / ${beat.eyebrow}`;
    tip.querySelector('.tour-tip-title').textContent = beat.title.text;
    tip.hidden = false;
    const box = track.getBoundingClientRect(), width = tip.offsetWidth;
    const x = Math.max(0, Math.min(box.width - width, clientX - box.left - width / 2));
    tip.style.left = `${x.toFixed(1)}px`;
    tip.dataset.beat = String(index);
  }
  function hideTip() { if (tip && !tip.hidden) tip.hidden = true; }
  if (track) {
    listen(track, 'pointermove', (event) => { if (!scrub?.active && event.pointerType === 'mouse' && !event.buttons) showTip(event.clientX); });
    listen(track, 'pointerleave', () => { if (!scrub?.active) hideTip(); });
    listen(track, 'focusin', (event) => {
      const button = event.target;
      if (!button?.classList?.contains('tour-segment') || !button.matches?.(':focus-visible')) return;
      const box = button.getBoundingClientRect();
      showTip(box.left + box.width / 2, Number(button.dataset.beat));
    });
    listen(track, 'focusout', () => { if (!scrub?.active) hideTip(); });
  }
  // The narrow row: previous and next step; the current step's name opens the list of every step.
  prevButton && listen(prevButton, 'click', () => stepBy(-1));
  nextButton && listen(nextButton, 'click', () => { if (ended) seekBeat(0); else stepBy(1); });
  currentButton && listen(currentButton, 'click', () => openList(listPanel?.hidden ?? false));
  listItems.forEach((button) => listen(button, 'click', () => {
    seekBeat(Number(button.dataset.beat));
    openList(false);
    currentButton?.focus({ preventScroll: true });
  }));
  if (listPanel) {
    listen(nav, 'keydown', (event) => {
      if (event.key !== 'Escape' || listPanel.hidden) return;
      event.preventDefault(); openList(false); currentButton?.focus({ preventScroll: true });
    });
    listen(listPanel, 'keydown', (event) => {
      const at = listItems.indexOf(event.target);
      let to = null;
      if (event.key === 'ArrowDown') to = Math.min(listItems.length - 1, at + 1);
      else if (event.key === 'ArrowUp') to = Math.max(0, at - 1);
      else if (event.key === 'Home') to = 0;
      else if (event.key === 'End') to = listItems.length - 1;
      else return;
      event.preventDefault();
      listItems[to]?.focus({ preventScroll: true });
    });
    // A press anywhere else, or the focus leaving the list and its button, closes it.
    listen(document, 'pointerdown', (event) => {
      if (listPanel.hidden || listPanel.contains(event.target) || currentButton?.contains(event.target)) return;
      openList(false);
    }, { capture: true });
    listen(nav, 'focusout', (event) => {
      const to = event.relatedTarget;
      if (listPanel.hidden || !to || listPanel.contains(to) || currentButton?.contains(to)) return;
      openList(false);
    });
  }
  // The sections' names refit and the tab stop moves when the timeline's width or layout changes. (verifier: the
  // layout is read afresh first; this observer runs before the stage's, below, so with the cached one a resize across
  // the narrow breakpoint fitted the names and set the tab stops for the layout it left)
  const relayout = () => { fitSections(); tabStops(); if (!phone()) openList(false); };
  if (track && typeof ResizeObserver === 'function') {
    const refit = new ResizeObserver(() => { stacked = null; relayout(); });
    refit.observe(track);
    events.signal.addEventListener('abort', () => refit.disconnect());
  }
  if (typeof document === 'object' && document.fonts?.ready) document.fonts.ready.then(() => { if (!disposed) fitSections(); });
  chapterButtons.forEach((button) => listen(button, 'click', () => seekChapter(Number(button.dataset.chapter))));
  explore && listen(explore, 'click', () => setFree(!free));

  // Less than half the stage on screen pauses; it resumes from the same time when it is
  // back (unless the visitor paused it). A hidden tab does the same.
  if (stage && typeof IntersectionObserver === 'function') {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5 - 1e-3;
      if (visible) release('offscreen'); else hold('offscreen');
    }, { threshold: [0, 0.5] });
    observer.observe(stage);
    events.signal.addEventListener('abort', () => observer.disconnect());
  } else visible = true;
  if (!visible) holds.add('offscreen');
  if (stage && typeof ResizeObserver === 'function') {
    // (verifier: a stage that changes layout while the timeline keeps its width refits the names and tab stops too)
    const resized = new ResizeObserver(() => { const was = stacked; stacked = null; painted.phone = null; if (was !== null && was !== phone()) relayout(); invalidate(); });
    resized.observe(stage);
    events.signal.addEventListener('abort', () => resized.disconnect());
  }
  listen(document, 'visibilitychange', () => { if (document.hidden) { hold('hidden'); pauseCap(); } else { release('hidden'); armCap(); } });
  listen(window, 'pagehide', () => { hold('hidden'); pauseCap(); });
  listen(window, 'pageshow', (event) => { if (event.persisted) { delete media?.dataset.tourPoster; release('hidden'); armCap(); } });
  listen(reduced, 'change', () => { if (reduced.matches) { holds.add('user'); if (playing) pause(); } setState(); invalidate(); });

  // Leaving for the homepage: the morph's snapshot of the stage must be the card's own frame
  // (page-transitions-20261027.js names the stage and fits the two snapshots on the plain 3:2
  // cover). Whatever the tour shows, the cover takes the stage unscaled for that snapshot.
  listen(window, 'pageswap', (event) => {
    let to = null;
    try { to = event.activation?.entry?.url ? new URL(event.activation.entry.url, location.href) : null; } catch { to = null; }
    if (!media || !to || to.origin !== location.origin || !/^\/(index\.html)?$/.test(to.pathname)) return;
    media.dataset.tourPoster = '';
  });
  // Arriving by that morph: the cover is its far end, unscaled (CSS, html[data-vt-morph=to-stage]).
  // Until the morph has finished and the cover has eased into the stage's framing (0.7 s), the
  // live canvas stays hidden and the clock waits, so the two framings are never on screen together.
  const root = typeof document === 'object' ? document.documentElement : null;
  if (media && root?.dataset?.vtMorph === 'to-stage' && typeof MutationObserver === 'function') {
    media.dataset.tourSettle = '';
    holds.add('settle');
    let timer = 0;
    const settle = () => { if (!holds.has('settle')) return; clearTimeout(timer); watch.disconnect(); delete media.dataset.tourSettle; release('settle'); };
    const watch = new MutationObserver(() => {
      if (root.dataset.vtMorph === 'to-stage') return;
      watch.disconnect();
      clearTimeout(timer); timer = setTimeout(settle, 8000);
      // The cover's ease is a CSS transition: wait for it to finish (its own clock), if it runs.
      requestAnimationFrame(() => {
        const cover = media.querySelector(':scope > img');
        const ease = cover?.getAnimations?.().find((animation) => animation.transitionProperty === 'transform');
        if (!ease) { settle(); return; }
        ease.finished.then(settle, settle);
      });
    });
    watch.observe(root, { attributes: true, attributeFilter: ['data-vt-morph'] });
    // Whatever happens to the transition, never longer than this (6 s, then 8 s once the morph is over; the ease itself is 0.7 s).
    timer = setTimeout(settle, 6000);
    events.signal.addEventListener('abort', () => { clearTimeout(timer); watch.disconnect(); });
  }
  listen(window, 'studio-project-dispose', () => dispose());
  if (host) listen(host, 'case-tour-fail', () => controller.fail('model'));

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearTimeout(startTimer);
    clearTimeout(capTimer); capTimer = 0; clearTimeout(stallTimer);
    events.abort();
    director = null;
    playing = false;
  }

  // ---- the renderer's side ----
  const controller = {
    timeline, tour, section, stage, media, host, caption, overlay: section.querySelector('.tour-overlay'),
    get t() { return t; }, get playing() { return playing; }, get ended() { return ended; }, get free() { return free; },
    get still() { return reduced.matches; }, get ready() { return ready; }, phone,
    frame, paintCaption,
    // (merge round, realism-20261217) the renderer cannot draw t yet (steering's second chapter, built after the first
    // frame, entered at once): the clock waits while it is so and the last picture stays; the controls are unchanged.
    // (wow-20261222: a wait of more than STALL_NOTE_MS shows the loading note)
    stall(on) {
      if (stalled === Boolean(on)) return;
      stalled = Boolean(on); clearTimeout(stallTimer);
      if (stalled && waitNote) stallTimer = setTimeout(() => { if (stalled && !disposed) { stallNoted = true; setState(); } }, STALL_NOTE_MS);
      else if (stallNoted) { stallNoted = false; setState(); }
    },
    connect(next) { director = next; invalidate(); },
    // The renderer goes with its model (a Retry after a model error, a Back/Forward return, the studio
    // closing): a tour that needs its motion waits again for the next model's motion and for it to be shown.
    disconnect(next) {
      if (director !== next) return;
      director = null;
      if (needsMotion && !motionFailed && (motionIn || shown)) {
        motionIn = false; ready = false; shown = false; delete section.dataset.tourReady;
        pauseCap(); capLeft = MOTION_CAP;
        run();
      }
    },
    // The model is on screen (the arrival has ended and the first pose is drawn).
    revealed() {
      // A tour that gave up for want of its motion stays static (a restored model shows it again).
      if (ready || disposed || motionFailed) return;
      shown = true;
      // Ready once its source motion is in, too (needsMotion).
      if (motionIn) ready = true;
      failed = false;
      delete section.dataset.tourFailure;
      if (ready) section.dataset.tourReady = 'true';
      // A short look at the whole object before the first move.
      clearTimeout(startTimer);
      startTimer = setTimeout(() => release('waiting'), 350);
      armCap();
      setState(); invalidate();
    },
    // The model's source motion has loaded, or failed to (error): only a tour that needs it listens.
    motionSettled({ error = false } = {}) {
      if (disposed || !needsMotion || motionIn || motionFailed) return;
      pauseCap();
      if (error) { controller.fail('motion'); return; }
      motionIn = true;
      if (!shown || failed) return;
      ready = true;
      section.dataset.tourReady = 'true';
      // The clock starts now if nothing else holds it (the first look at the model is long over, as a rule).
      run(); invalidate();
    },
    fail(reason) {
      if (disposed) return;
      failed = true; ready = false; playing = false;
      pauseCap();
      if (reason === 'motion' && !motionFailed) {
        // For good: the page drops the live model (project-case-3d.js) and the cover takes the stage. If the
        // cover has not decoded yet, the model stays on the stage until it has (never a blank stage).
        motionFailed = true;
        const cover = media?.querySelector(':scope > img');
        const giveWay = () => {
          if (disposed || section.dataset.tourFailure === 'motion') return;
          section.dataset.tourFailure = 'motion';
          host?.dispatchEvent(new CustomEvent('case-tour-static'));
        };
        if (cover && !cover.complete) {
          section.dataset.tourFailurePending = 'motion';
          const done = () => { delete section.dataset.tourFailurePending; giveWay(); };
          cover.addEventListener('load', done, { once: true });
          cover.addEventListener('error', done, { once: true });
        } else giveWay();
      } else if (reason !== 'motion') section.dataset.tourFailure = reason || 'unavailable';
      setState();
    },
    play, pause, seekBeat, setFree, dispose,
    getState: () => ({ t, duration: timeline.duration, playing, ended, ready, free, failed, still: reduced.matches, visible,
      chapter: chapters ? shownChapter : null, scrubbing: Boolean(scrub?.active), list: listPanel ? !listPanel.hidden : null,
      holds: [...holds], beat: ended ? -1 : beatIndexAt(timeline, t), caption: captionAt(timeline, ended ? -1 : t, { still: reduced.matches, narrow: phone() }).index,
      // A tour that needs its source motion: whether it is in ('in'), still out ('waiting') or gave up ('failed').
      ...(needsMotion ? { motion: motionIn ? 'in' : motionFailed ? 'failed' : 'waiting' } : {}) }),
  };
  tours.set(section, controller);
  setState();
  // From here on the cover eases into a new framing (the end of a card morph, a resize).
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(() => { section.dataset.tourEase = ''; }));
  // QA handle (Chrome tests and films).
  // QA only (films, Chrome tests): a paused frame at any tour time.
  function seekTime(value) {
    if (!ready || failed) return;
    if (free) setFree(false);
    ended = false; t = Math.max(0, Math.min(timeline.duration, Number(value) || 0));
    holds.add('user'); marked = -2; markCurrent();
    run(); invalidate();
  }
  if (typeof window === 'object') window.__caseTour = { getState: controller.getState, seekBeat, seekTime, play, pause, timeline, ...(chapters ? { seekChapter } : {}) };
  return controller;
}

function mountAll() {
  if (typeof document !== 'object' || !document.querySelectorAll) return;
  document.querySelectorAll('.case-tour[data-tour]').forEach((section) => {
    tourReady(section).catch((error) => console.warn('[case-tour] The tour data did not load; the cover stays.', error));
  });
}
if (typeof window === 'object' && typeof document === 'object') {
  window.addEventListener('project-previews-ready', mountAll);
  mountAll();
}
