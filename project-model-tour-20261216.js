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
// Each project's tour is a data module (TOUR_MODULES: project-model-tour-<key>-20261216.js) holding
// its beats, cover footprint, pose channels and, where it has one, its rig, drafting geometry, FEA
// field or plot panels. A project has a tour only when it is listed there and in case-study.js
// (TOUR_PROJECTS); every other project keeps its pinned scroll story.
//
// This file has no three.js and no DOM work at import beyond mounting the tour sections it finds:
// the timeline is plain functions (tools/room-tests/model-tour.test.mjs runs them in Node). The
// renderer side (camera, pose, the context veil, projected overlays, plot panels) is
// project-model-tour-render-20261216.js, loaded by project-case-3d.js only when the live model runs.
// Without it (Save-Data, no WebGL 2, a low-memory device, a model that fails to load, or, for a tour
// posed by its source motion, a motion that does not load: MOTION_CAP) the section shows the cover and
// the same steps as a readable list.

export const TOUR_RELEASE = 'tour6-20261216';
// A tour posed by the model's own source motion (its module's motion.required: vineRobot's growth)
// never starts without it. It waits for the motion while the model stands still at frame 0; if the
// motion fails to load, or has not arrived this long after the model is on screen (counted only while
// the page is visible), the section shows the cover and its steps as text instead, as without WebGL.
// 60 s is an 8.08 MB motion at about 1.1 Mbps.
export const MOTION_CAP = 60000;
// The projects with a tour, and their data modules (same directory; one module instance each).
export const TOUR_MODULES = Object.freeze({
  steering: './project-model-tour-steering-20261216.js',
  vineRobot: './project-model-tour-vineRobot-20261216.js',
});

export const clamp01 = (value) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
export const smoothstep = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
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
    const settled = travel ? travel[1] : caption[0];
    const fieldOf = (spec) => (spec ? { ...spec, sweep: spec.sweep?.map(at) || null, stress: spec.stress?.map(at) || null, out: spec.out?.map(at) || null } : null);
    const field = fieldOf(beat.field);
    // 2026-12-15 (steering's fatigue beat): a second field of its own (the cross screws' stress), timed the same way.
    const screwField = beat.screwField ? { screwField: fieldOf(beat.screwField) } : {};
    const channels = Object.fromEntries(Object.entries(beat.channels || {}).map(([name, keys]) => { names.add(name); return [name, keys.map(([time, value]) => [at(time), value])]; }));
    const result = { ...beat, index, start, end: start + beat.duration, travel, caption,
      fade: beat.fade ? beat.fade.map(at) : null, holdTime: at(beat.hold),
      // A beat whose part arrives late (vineRobot's swapped converter) may hold its leader until then (leaderAt).
      leaderIn: Math.max(settled, caption[0] + 0.12, beat.leaderAt != null ? at(beat.leaderAt) : -Infinity), leaderOut: caption[1] - LEADER_OUT,
      pose: (beat.pose || []).map(([time, deg]) => [at(time), deg]),
      channels,
      field,
      ...screwField,
      overlays: (beat.overlays || []).map((overlay) => ({ ...overlay, draw: overlay.draw && overlay.draw.map(at), out: overlay.out && overlay.out.map(at) })) };
    start += beat.duration;
    return result;
  });
  const duration = start;
  // Camera keys: 0 is home (frame 0); beat i's key is i + 1; a beat that keeps the camera
  // reuses the previous key; the last beat returns to home.
  const keyOf = [];
  beats.forEach((beat, index) => { keyOf[index] = beat.camera.home ? 0 : beat.camera.same ? keyOf[index - 1] : index + 1; });
  const segments = [];
  let previous = 0;
  beats.forEach((beat, index) => {
    const key = keyOf[index];
    if (beat.travel && key !== previous) segments.push({ from: previous, to: key, t0: beat.travel[0], t1: beat.travel[1], beat: index });
    previous = key;
  });
  // A beat may end by taking the camera home (returnHome: [from, to], seconds into the beat): the tour's last
  // beat when it ends away from frame 0 (steering's "How it was made" chapter). No beat of the 2026-12-05 tours does.
  beats.forEach((beat, index) => {
    if (!beat.returnHome) return;
    const [t0, t1] = beat.returnHome.map((value) => beat.start + value);
    segments.push({ from: keyOf[index], to: 0, t0, t1, beat: index });
  });
  segments.sort((a, b) => a.t0 - b.t0);
  const pose = beats.flatMap((beat) => beat.pose);
  const channels = Object.fromEntries([...names].map((name) => [name, beats.flatMap((beat) => beat.channels[name] || [])]));
  const timeline = { tour, beats, duration, keyOf, segments, pose, channels };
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
  return timeline;
}
// The chapter whose beats run at t (the last one past the end); null for a tour without chapters.
export function chapterAt(timeline, t) {
  if (!timeline.chapters) return null;
  return timeline.chapters[timeline.beats[beatIndexAt(timeline, t)].chapter];
}

// Which camera keys and how far between them (an eased fraction), at time t.
export function cameraAt(timeline, t) {
  let key = 0;
  for (const segment of timeline.segments) {
    if (t < segment.t0) return { from: key, to: key, u: 0 };
    if (t < segment.t1) return { from: segment.from, to: segment.to, u: travelEase((t - segment.t0) / (segment.t1 - segment.t0)) };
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
      // Keys of different beats are joined at rest.
      return a + (b - a) * smootherstep((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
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

// The caption on stage at t: which beat, each line's opacity and rise, the leader's draw.
export function captionAt(timeline, t, { still = false } = {}) {
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption;
    if (t < a || t > b) continue;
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
    return { index: beat.index, parts, leader };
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
    for (const overlay of beat.overlays || []) {
      if (overlay.label) list.push({ beat: beat.id, field: `overlay:${overlay.kind}`, ...overlay.label });
      for (const tick of overlay.ticks || []) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:tick`, ...tick });
      for (const [name, label] of Object.entries(overlay.labels || {})) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:${name}`, ...label });
      // A figure panel's figures: each one's label (its caption on the page).
      for (const [k, figure] of (overlay.figures || []).entries()) if (figure.label) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:figure${k}`, ...figure.label });
      // A part-label overlay's labels (vineRobot's exploded view).
      for (const [k, item] of (overlay.items || []).entries()) if (item.label) list.push({ beat: beat.id, field: `overlay:${overlay.kind}:item${k}`, ...item.label });
    }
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
// A number keeps its unit, and a short parenthesis stays whole, when a caption wraps.
export const keepTogether = (value) => String(value).replace(/(\d) (in|kg|mm|N·m)\b/g, '$1 $2').replace(/\(([^)]{1,16})\)/g, (match) => match.replace(/ /g, ' '));
const ICONS = {
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9M11 3.5v9"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.2 12.3 8l-6.8 4.8z"/></svg>',
  replay: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.4 8a4.6 4.6 0 1 0 1.5-3.4"/><path d="M4.6 2.2v2.7h2.7"/></svg>',
};

// A project's tour data, loaded once (its module registers nothing: the engine keeps the result).
const loaded = new Map();
export function loadTour(key) {
  if (!Object.prototype.hasOwnProperty.call(TOUR_MODULES, key)) return Promise.reject(new Error(`No model tour for ${key}.`));
  if (!loaded.has(key)) {
    const request = import(TOUR_MODULES[key]).then((module) => {
      const tour = module.TOUR;
      if (!tour || tour.key !== key) throw new Error(`The ${key} tour module is not a tour.`);
      return tour;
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
  // Wide stages carry the caption over their left side; narrow and portrait ones put it
  // under the stage (project-model-tour-20261216.css decides; this reads the result).
  let stacked = null;
  const phone = () => {
    if (stacked === null) stacked = !caption || typeof getComputedStyle !== 'function' || getComputedStyle(caption).position !== 'absolute';
    return stacked;
  };

  // The beats as a list: the accessible text of the tour, and the whole story without it.
  // A tour in chapters numbers its steps within each chapter and names the chapter on each step.
  const chapters = timeline.chapters || null;
  const number = (beat) => two((chapters ? beat.local : beat.index) + 1);
  if (list) list.innerHTML = timeline.beats.map((beat) => `<li${chapters ? ` data-chapter="${beat.chapter}"` : ''}><p class="eyebrow">${chapters ? `${escapeHTML(chapters[beat.chapter].label)} · ` : ''}${number(beat)} <span aria-hidden="true">/</span> ${escapeHTML(beat.eyebrow)}</p>` +
    `<h3>${escapeHTML(beat.title.text)}</h3><p>${escapeHTML(beat.line.text)}${beat.evidence ? ` <span class="tour-evidence">${escapeHTML(beat.evidence.text)}</span>` : ''}</p></li>`).join('');
  if (caption) caption.innerHTML = '<p class="tour-eyebrow eyebrow"></p><p class="tour-title"></p><p class="tour-line"><span class="tour-line-text"></span><span class="tour-evidence"></span></p>';
  const captionParts = caption ? [caption.querySelector('.tour-eyebrow'), caption.querySelector('.tour-title'), caption.querySelector('.tour-line')] : [];
  if (controls) {
    const markerLabel = (beat) => chapters
      ? `Step ${beat.local + 1} of ${chapters[beat.chapter].count} in ${escapeHTML(chapters[beat.chapter].label)}: ${escapeHTML(beat.eyebrow)}. ${escapeHTML(beat.title.text)}`
      : `Step ${beat.index + 1} of ${timeline.beats.length}: ${escapeHTML(beat.eyebrow)}. ${escapeHTML(beat.title.text)}`;
    controls.innerHTML = `<button type="button" class="tour-toggle" aria-label="Pause the tour" disabled>${ICONS.pause}</button>` +
      // Chapters: one button each; only the current chapter's steps are in the step row.
      (chapters ? `<div class="tour-chapters" role="group" aria-label="Chapters">${chapters.map((chapter) => `<button type="button" class="tour-chapter" data-chapter="${chapter.index}" aria-pressed="${chapter.index === 0}" disabled>${escapeHTML(chapter.label)}</button>`).join('')}</div>` : '') +
      `<ol class="tour-markers">${timeline.beats.map((beat) => `<li${chapters ? ` data-chapter="${beat.chapter}"${beat.chapter ? ' hidden' : ''}` : ''}><button type="button" class="tour-marker" data-beat="${beat.index}" disabled ` +
        `aria-label="${markerLabel(beat)}">${number(beat)}</button></li>`).join('')}</ol>` +
      '<button type="button" class="tour-explore" aria-pressed="false" disabled>Explore freely</button>';
  }
  const toggle = controls?.querySelector('.tour-toggle');
  const markers = controls ? [...controls.querySelectorAll('.tour-marker')] : [];
  const chapterButtons = controls ? [...controls.querySelectorAll('.tour-chapter')] : [];
  const explore = controls?.querySelector('.tour-explore');
  const instructions = section.querySelector('#tour-instructions');
  // While a tour that needs its motion waits for it with the model on screen: a quiet status line on the
  // stage (English, 12 px, read out politely), so a slow link does not look like a stalled page.
  const frameNode = section.querySelector('.tour-frame');
  let waitNote = null;
  if (tour.motion?.required && frameNode && typeof document === 'object' && document.createElement) {
    waitNote = document.createElement('p');
    waitNote.className = 'tour-wait';
    waitNote.setAttribute('role', 'status');
    waitNote.setAttribute('aria-live', 'polite');
    waitNote.hidden = true;
    frameNode.append(waitNote);
  }
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const steps = WORDS[timeline.beats.length] || String(timeline.beats.length);
  const seconds = Math.round(timeline.duration / 5) * 5;
  // A tour in chapters: "two chapters, Design (eleven steps) and How it was made (five steps)".
  const chapterWords = chapters ? `${WORDS[chapters.length] || chapters.length} chapters, ${chapters.map((chapter) => `${chapter.label} (${WORDS[chapter.count] || chapter.count} steps)`).join(' and ')}` : '';

  // ---- clock and state ----
  let t = 0, playing = false, ended = false, ready = false, free = false, disposed = false, failed = !live, lastNow = 0;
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
  let director = null, startTimer = 0, visible = false, marked = -1, painted = { caption: -2, phone: null };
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
    markers.forEach((button) => { button.disabled = !ready; });
    if (explore) {
      explore.disabled = !ready;
      explore.setAttribute('aria-pressed', String(free));
      explore.textContent = free ? 'Back to the tour' : 'Explore freely';
    }
    const waitingForMotion = needsMotion && shown && !motionIn && !failed;
    // Only a tour that needs its motion carries the attribute (steering's section stays as it was).
    if (needsMotion) section.dataset.tourWaiting = waitingForMotion ? 'motion' : '';
    if (waitNote) {
      waitNote.hidden = !waitingForMotion;
      const note = waitingForMotion ? 'Loading the animation…' : '';
      if (waitNote.textContent !== note) waitNote.textContent = note;
    }
    if (instructions) instructions.textContent = chapters
      ? (failed ? `The steps of the ${subject} model, in ${chapterWords}, are listed below.`
        : reduced.matches ? `A guided look at the ${subject} model in ${chapterWords}. Choose a chapter, then a numbered step to see each one.`
          : `A self-running tour of the ${subject} model in ${chapterWords}, about ${seconds} seconds. Pause, replay, or choose a chapter or a numbered step; the steps are also listed as text.`)
      : failed
        ? `The ${steps} steps of the ${subject} model are listed below.`
        : waitingForMotion ? `The ${subject} model's animation is loading; its ${steps}-step tour starts when it has loaded. The steps are also listed as text.`
          : reduced.matches ? `A guided look at the ${subject} model in ${steps} steps. Choose a numbered step to see each one.`
            : `A self-running tour of the ${subject} model in ${steps} steps, about ${seconds} seconds. Pause, replay, or choose a numbered step; the steps are also listed as text.`;
    chapterButtons.forEach((button) => { button.disabled = !ready; });
  }
  function current() { return ended ? -1 : beatIndexAt(timeline, t); }
  function markCurrent() {
    const index = ready ? current() : -1;
    if (index === marked) return;
    marked = index;
    markers.forEach((button, i) => { if (i === index) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current'); });
    showChapter();
  }
  // The step row shows the chapter that is playing (at the end, on frame 0, the first); its button is pressed.
  let shownChapter = 0;
  function showChapter() {
    if (!chapters) return;
    const next = ended ? 0 : chapterAt(timeline, t).index;
    if (next === shownChapter) return;
    // A step of the chapter leaving the row that has the focus hands it to the playing chapter's button.
    const focused = typeof document === 'object' ? document.activeElement : null;
    const handOff = focused && markers.includes(focused) && Number(focused.closest('li')?.dataset.chapter) !== next;
    shownChapter = next;
    markers.forEach((button) => { const item = button.closest?.('li'); if (item) item.hidden = Number(item.dataset.chapter) !== next; });
    chapterButtons.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.chapter) === next)));
    if (handOff) chapterButtons[next]?.focus({ preventScroll: true });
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
    if (playing) {
      const dt = lastNow ? Math.min(0.1, Math.max(0, (now - lastNow) / 1000)) : 0;
      lastNow = now;
      t = Math.min(timeline.duration, t + dt);
      if (t >= timeline.duration) { t = timeline.duration; ended = true; playing = false; lastNow = 0; setState(); }
    }
    markCurrent();
    // The current step's mark draws out as its beat runs: a quiet clock.
    if (marked >= 0) {
      const beat = timeline.beats[marked];
      markers[marked]?.style.setProperty('--beat', clamp01((t - beat.start) / beat.duration).toFixed(3));
    }
    return { t, playing, ended, free, still: reduced.matches };
  }

  // The caption for t: text set once per beat, opacity and rise every frame.
  function paintCaption(state, anchor) {
    if (!caption) return null;
    const now = captionAt(timeline, state.ended ? -1 : state.t, { still: state.still });
    const narrow = phone();
    if (now.index !== painted.caption || narrow !== painted.phone) {
      painted.caption = now.index; painted.phone = narrow;
      const beat = timeline.beats[now.index];
      captionParts[0].textContent = beat ? `${number(beat)} / ${beat.eyebrow}` : '';
      captionParts[1].textContent = beat ? keepTogether((narrow && beat.phoneTitle ? beat.phoneTitle : beat.title).text) : '';
      caption.querySelector('.tour-line-text').textContent = beat ? keepTogether((narrow && beat.phoneLine ? beat.phoneLine : beat.line).text) : '';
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
  markers.forEach((button) => listen(button, 'click', () => seekBeat(Number(button.dataset.beat))));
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
    const resized = new ResizeObserver(() => { stacked = null; painted.phone = null; invalidate(); });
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
    clearTimeout(capTimer); capTimer = 0;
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
      holds: [...holds], beat: ended ? -1 : beatIndexAt(timeline, t), caption: captionAt(timeline, ended ? -1 : t, { still: reduced.matches }).index,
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
