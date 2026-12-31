// The two guitars to play: what telecaster.js and education.js share. The rules are guitar-core.js, the sound guitar-voice.js, the neck guitar-map.js,
// the picture guitar-stage.js, guitar-strings.js and guitar-view.js. This file joins them: fingers, keys and buttons in, sound and light out.
//
// A touch goes the shortest way: pointer event, place on the neck, rules, message to the audio thread, all inside the event. The picture follows
// with the next frame.
import * as core from './guitar-core.js';
import { STRINGS, FRETS, NAMES, REST, PICK_END, share, gapAt, guitar, locate, sight, stringPoint, fingerPoint, fretX } from './guitar-map.js';
import { guitarSound } from './guitar-voice.js';
import { buildStage, createMarks, DISC, RING, CELL, CROSS, WAVE } from './guitar-stage.js';
import { createStrings } from './guitar-strings.js';
import { FILM } from './guitar-light.js';
import { createPedalboard } from './pedal-board.js';
import { toWorld, fromWorld, pixel, whole, cover, home, travel, roomy, upright } from './guitar-view.js';

const GLIDE = 1.25; // seconds from the whole guitar to the neck
const TURN = 150; // pixels of drag from one end of a knob to the other
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
const INVITE = [[2, 2], [4, 3], [1, 3], [3, 2]]; // where the light goes that asks for a first touch
const FLOOR = { telecaster: [0.656, -0.074, 0.215], education: [0.566, -0.064, 0.205] }, LEAD = { education: [[-150, 2.2, -46], [-86, 2.2, -14], [-38, 2.2, -10]] }; // where the first pedal lies under the neck (its left edge, the wall, the middle of its length), and how the lead comes from behind the smaller body
const PICKUPS = ['Bridge', 'Both', 'Neck'], CHORD_KEYS = [...Object.keys(core.CHORDS), 'Open'];

export async function playGuitar(ctx, { key, body }) {
  const { THREE, hud, stage, input } = ctx, g = guitar(key), { camera } = stage;
  const set = await buildStage(ctx, g); ctx.progress?.(0.8);
  const strings = createStrings(ctx, g, set.tubes), marks = createMarks(ctx, g), sound = guitarSound({ pickups: g.pickups, body, audio: ctx.audio, pedals: key });
  stage.centered = true;
  let solo = null; const inSolo = () => ctx.mode === 'solo';
  const state = () => ctx.runner?.state, guided = () => ctx.mode === 'lights';
  const heard = []; let logging = false; // (what was sent to the sound, with its time: for films, see `hooks`)
  const send = (list) => { if (!list?.length) return; if (logging) heard.push(...list.map((e) => ({ at: clock.drawn, real: performance.now(), ...e }))); sound.send(list); };
  const act = (event) => { const s = state(); if (!s || !playing()) return []; const out = core.act(s, event); send(out); return out; };
  const playing = () => ctx.phase === 'running' || ctx.phase === 'countdown';

  // A clock that also runs between two pictures (several fingers' events fall into one frame), and at the pace of the frames when a test or a film steps them by hand.
  const clock = { drawn: 0, real: performance.now(), pace: 1, last: 0, tick(dt) { const now = performance.now(), gone = (now - clock.real) / 1000; clock.real = now; if (dt > 0 && gone > 0) clock.pace = clamp(dt / gone, 0, 1); clock.drawn += dt; }, now() { return (clock.last = Math.max(clock.last, clock.drawn + Math.min(0.1, (performance.now() - clock.real) / 1000 * clock.pace))); } };

  // ---- the camera: before the whole guitar, then at the neck ----
  let atHand = { open: false }, soloBoard = null; // the pedals of the game one is in: the solo has its own sounds and its own memory of them, the boxes are the same
  let screen = null, path = null, roomyNow = true, look = 0, wish = 0, near = 0, goal = 0, whole0 = null, neck0 = null, shift = null;
  function measure() {
    const rect = hud.free(), now = { width: ctx.width, height: ctx.height, rect: { width: rect.width, height: rect.height }, touch: touched() }; whole0 = inSolo() && ctx.phase !== 'done' ? whole(g, now) : cover(g, now, ctx.phase === 'done');
    // the view of the neck belongs to the picture one plays in: a pause or a result, which take away more of it, leave the view as it is
    if (!screen || playing() || ctx.phase === 'attract' || now.width !== screen.width || now.height !== screen.height) { screen = now; roomyNow = roomy(g, screen); neck0 = roomyNow ? home(g, screen) : null; path = roomyNow ? null : travel(g, screen); if (roomyNow) look = wish = 0; }
    strip?.show(!roomyNow && !guided() && !inSolo());
  }
  let finger = matchMedia('(pointer: coarse)').matches; const touched = () => finger;
  const neck = () => rig.view || neck0 || path.at(look), rig = { g, set, strings, marks, body, view: null }; // (view: the solo's own place for the neck)
  const V = () => new THREE.Vector3();
  function between(a, b, t) { // from one view to another: the target glides, the way and the distance turn evenly
    if (t <= 0) return a; if (t >= 1) return b; const ta = V().fromArray(a.target), tb = V().fromArray(b.target), wa = V().fromArray(a.position).sub(ta), wb = V().fromArray(b.position).sub(tb), da = wa.length(), db = wb.length();
    const fa = da * Math.tan(a.fov * Math.PI / 360), fb = db * Math.tan(b.fov * Math.PI / 360), fov = lerp(a.fov, b.fov, t), way = wa.divideScalar(da).lerp(wb.divideScalar(db), t).normalize(), target = ta.lerp(tb, t), distance = Math.exp(lerp(Math.log(fa), Math.log(fb), t)) / Math.tan(fov * Math.PI / 360);
    return { target: target.toArray(), position: target.clone().addScaledVector(way, distance).toArray(), up: V().fromArray(a.up).lerp(V().fromArray(b.up), t).normalize().toArray(), fov };
  }
  let shown = null, lower = 0; // (lower: in a short window the open pedals need a little of the neck's place, so the neck stands that many pixels lower while they are open, or while more than four stand there)
  function place(step = 0) { // (another free part of the picture: from the old view softly into the new one)
    const need = atHand.long && atHand.kind === 'air' ? clamp((745 - ctx.height) * 0.3, 0, 27) : 0; lower = ctx.reducedMotion ? need : lower + clamp(need - lower, -step * 90, step * 90); let v = between(whole0, neck(), ease(near)); if (shift) { shift.t += step / 0.6; if (shift.t < 1) v = between(shift.from, v, ease(shift.t)); else shift = null; } shown = v; camera.up.fromArray(v.up); camera.position.fromArray(v.position); camera.lookAt(...v.target); if (lower) camera.position.addScaledVector(V().setFromMatrixColumn(camera.matrix.compose(camera.position, camera.quaternion, camera.scale), 1), lower * 2 * Math.tan(v.fov * Math.PI / 360) * V().fromArray(v.position).distanceTo(V().fromArray(v.target)) / ctx.height); if (Math.abs(camera.fov - v.fov) > 1e-4) { camera.fov = v.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  }
  function lookAt(next, { cut = false } = {}) { if (roomyNow) return; wish = clamp(next, 0, 2); if (cut || ctx.reducedMotion) look = wish; strip?.set(wish); }
  // brings a fret into the picture (the keys' finger, the next light)
  function reveal(fret, string = 2) { if (roomyNow || !path) return; const p = toWorld(g, fingerPoint(g, string, fret)), tall = upright(screen), seen = (at) => { const q = pixel(path.at(at), screen.height, p); return tall ? -q[1] / (screen.rect.height / 2) : q[0] / (screen.rect.width / 2); }; const now = seen(wish); if (Math.abs(now) < 0.86) return; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (seen(mid) < (now < 0 ? -0.3 : 0.3)) lo = mid; else hi = mid; } lookAt((lo + hi) / 2); }

  // ---- where a pointer is ----
  const onNeck = (x, y) => { const { ray } = ctx.ray({ nx: x / ctx.width * 2 - 1, ny: 1 - y / ctx.height * 2 }), hit = sight(g, fromWorld(g, ray.origin.toArray()), ray.direction.toArray()); return hit && locate(g, hit); };
  // on an upright phone the neck runs on behind the dark panel (30 px of slant, look-a.css) and the row of notes: nobody presses a fret one cannot see
  const covered = (x, y) => [hud.look?.el.querySelector('.apron'), row.el].some((el) => { if (!el?.offsetHeight) return false; const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y <= r.bottom && y >= r.top + (el === row.el ? 0 : 30 * (1 - (x - r.left) / r.width)); });
  const onScreen = (point) => { const p = V().fromArray(point).project(camera); return [(p.x + 1) / 2 * ctx.width, (1 - p.y) / 2 * ctx.height]; };
  function control(x, y, type) { // a knob or the switch under a pointer: its round top, and never less than a fingertip
    let best = null, least = Infinity; for (const name of ['lever', 'volume', 'tone']) { if (V().fromArray(set.spot(name)).applyMatrix4(camera.matrixWorldInverse).z > -0.05) continue; const [px, py] = onScreen(set.spot(name)), edge = onScreen(set.spot(name).map((v, i) => v + (i === 0 ? g.controls.knobRadius : 0))), reach = Math.max(type === 'touch' ? 24 : 13, Math.hypot(edge[0] - px, edge[1] - py) * (name === 'lever' ? 0.8 : 1.15)), d = Math.hypot(px - x, py - y) / reach; if (d < 1 && d < least) { best = name; least = d; } } return best;
  }

  // ---- fingers ----
  const hands = new Map(); let turned = false, unturned = 0, showing = null, over = null, onKeys = false, lastOver = '';
  function turnTo(name, value) { turned = true; act({ t: 'control', [name]: value }); showing = { name, until: clock.drawn + 1.6 }; }
  function flick(name = 'next') { const s = state(); if (!s) return; turnTo('pickup', name === 'next' ? (s.controls.pickup + 1) % 3 : name); ctx.audio.cue?.('clunk', { gain: 0.45, rate: 1.5 }); }
  input.on('down', (pointer) => {
    if (inSolo()) { pointer.claim('play'); solo?.input.down(pointer); return; } if (!state() || !playing()) return; pointer.claim('play'); onKeys = false; if (pointer.type === 'touch' !== finger && pointer.type !== 'mouse') { finger = pointer.type === 'touch'; }
    const part = near > 0.9 ? control(pointer.x, pointer.y, pointer.type) : null; if (part) { hands.set(pointer.id, { part, x: pointer.x, y: pointer.y, from: part === 'lever' ? 0 : state().controls[part], moved: false }); over = null; ctx.cursor('grabbing'); return; }
    const at = covered(pointer.x, pointer.y) ? null : onNeck(pointer.x, pointer.y), aside = state().exercise?.ended < 0 && (!at || at.zone === 'off') ? core.lights(state())[0] : null; if (aside) bursts.push({ kind: 'ping', string: aside.string, fret: aside.fret, age: 0, lasts: 0.95 }); if (!at) return; // (a press beside the strings, say on the letter above them or on the row of notes, is answered: rings close in on the light)
    if (at.zone === 'off' && path && (at.u >= PICK_END || Math.abs(at.across - 2.5) > 4)) { hands.set(pointer.id, { pan: true, x: pointer.x, y: pointer.y, from: wish }); return; }
    hands.set(pointer.id, { neck: true, seen: pointer.path, n: pointer.path.length, t: clock.now(), at }); over = null; act({ t: 'down', id: pointer.id, at, now: clock.now() });
  });
  input.on('move', (pointer) => {
    const hand = hands.get(pointer.id); if (!hand) return;
    if (hand.part) {
      const dx = pointer.x - hand.x, dy = pointer.y - hand.y; if (Math.hypot(dx, dy) > 4) hand.moved = true; if (!hand.moved) return;
      if (hand.part === 'lever') { const [a] = onScreen(set.spot('lever')); void a; const along = upright(screen) && path ? -dy : dx, steps = Math.round(along / 34); if (steps !== hand.steps) { const next = clamp((hand.start ??= state().controls.pickup) + steps, 0, 2); hand.steps = steps; if (next !== state().controls.pickup) flick(next); } } else turnTo(hand.part, clamp(hand.from + (dx - dy) / TURN, 0, 1));
      return;
    }
    if (hand.pan) { const d = upright(screen) ? pointer.y - hand.y : -(pointer.x - hand.x), way = path.first - path.last; lookAt(hand.from - d / path.perUnit / Math.max(0.2, way) * (upright(screen) ? 1.5 : 1)); return; }
    // every place the finger has been since the last event, each with its time: a quick strum crosses three strings between two of them
    const fresh = hand.seen === pointer.path ? pointer.path.slice(hand.n) : pointer.path.slice(1), now = clock.now(), from = hand.t, n = fresh.length || 1; hand.seen = pointer.path; hand.n = pointer.path.length; hand.t = now;
    (fresh.length ? fresh : [pointer]).forEach((p, i) => { const at = onNeck(p.x, p.y); if (at) { hand.at = at; act({ t: 'move', id: pointer.id, at, now: lerp(from, now, (i + 1) / n) }); } });
  });
  input.on('up', (pointer) => {
    if (inSolo()) { solo?.input.up(pointer); return; }
    const hand = hands.get(pointer.id); hands.delete(pointer.id); if (!hand) return; if (hand.neck) act({ t: 'up', id: pointer.id }); if (hand.part) { ctx.cursor('default'); if (!hand.moved && !pointer.cancelled) { if (hand.part === 'lever') flick(); else showing = { name: hand.part, until: clock.drawn + 1.6 }; } }
  });
  input.on('hover', (point) => { if (inSolo()) { if (lastOver !== 'pointer') ctx.cursor(lastOver = 'pointer'); return; } if (!playing() || near < 0.9) { over = null; return; } finger = false; onKeys = false; const part = control(point.x, point.y, 'mouse'), at = part ? null : onNeck(point.x, point.y); over = part ? { part } : at && at.zone !== 'off' ? at : null; const name = part ? 'grab' : over ? 'pointer' : 'default'; if (name !== lastOver) { lastOver = name; ctx.cursor(name); } });
  input.on('wheel', ({ notches }) => { if (inSolo()) return; if (over?.part && over.part !== 'lever') { const s = state(); if (s) turnTo(over.part, clamp(s.controls[over.part] - 0.08 * notches, 0, 1)); } else lookAt(wish + 0.12 * notches); });

  // ---- keys: the rules' own (guitar-core.js), and those of the instrument ----
  const nudge = (name, by) => { const s = state(); if (s) turnTo(name, clamp(Math.round((s.controls[name] + by) * 10) / 10, 0, 1)); }, repeat = { code: null, wait: 0 };
  function pressed(code) {
    if (code === 'KeyS') flick(); else if (code === 'Minus') nudge('volume', -0.1); else if (code === 'Equal') nudge('volume', 0.1); else if (code === 'Comma') nudge('tone', -0.1); else if (code === 'Period') nudge('tone', 0.1);
    else if (code === 'BracketLeft' || code === 'PageUp') lookAt(wish - 0.25); else if (code === 'BracketRight' || code === 'PageDown') lookAt(wish + 0.25);
    else {
      const event = core.key(code, { shift: input.down('ShiftLeft') || input.down('ShiftRight') }); if (!event || (event.t === 'strum' && !strum.off)) return; // (Space belongs to the Strum button while there is one)
      if (event.t === 'chord') { chord(event.name || 'Open'); return; }
      act(event); if (/cursor|press|lift|bend/.test(event.t)) { onKeys = true; over = null; const c = state()?.cursor; if (c) { reveal(c.fret, c.string); if (event.t === 'cursor') hud.say(`${core.noteName(c.string, c.fret)}, ${c.fret ? `fret ${c.fret}` : 'open'}, string ${NAMES[c.string]}`); } }
    }
  }
  input.on('key', (code, when) => { if (inSolo()) { solo?.input.key(code, when); return; } if (!playing()) return; pressed(code); if (/^Arrow/.test(code)) { repeat.code = code; repeat.wait = 0.32; } });
  input.on('keyup', (code, when) => { if (inSolo()) { solo?.input.keyup(code, when); return; } if (repeat.code === code) repeat.code = null; const event = core.key(code, { up: true }); if (event) act(event); });

  // ---- the deck: chords, Strum, and on a small screen the strip along the neck ----
  function chord(name) { act({ t: 'chord', name: name === 'Open' ? null : name }); if (name === 'Open') act({ t: 'strum' }); showing = null; }
  const chords = hud.parts.chords(CHORD_KEYS, { onPick: chord }), paintChords = chords;
  const strum = hud.button({ label: 'Strum', slot: 'right', main: true, keys: ['Space'], hint: 'Space', silent: true, onPress: () => { const v = core.TAP + 0.1; act({ t: 'strum', v, up: input.down('ShiftLeft') || input.down('ShiftRight') }); showing = null; } }); strum.off = false;
  const long = 1 - 2 ** (-FRETS / 12), fretAt = (x) => clamp(-12 * Math.log2(clamp(x / g.span, 0.2, 1)), 0, FRETS), shareAt = (v) => (1 - path.at(v).target[0] / g.span) / long; // (a place along the neck: metres from the bridge, frets, share of the strip)
  const along = hud.parts.neck({ frets: FRETS, onMove(x) { const last = shareAt(1); if (x >= last) { lookAt(1 + (x - last) / Math.max(0.01, 1 - last)); return; } let a = 0, b = 1; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (shareAt(m) < x) a = m; else b = m; } lookAt(a); } });
  const strip = { show(on) { along.el.hidden = !on; }, set(v) { if (!path) return; const mid = path.at(Math.min(1, v)).target[0], half = screen.rect.height / 2 / path.perUnit; along(fretAt(mid + half), v > 1 ? FRETS : fretAt(mid - half)); } };
  const row = hud.parts.notes(core.ROW.map(([k, f]) => core.noteName(k, f).replace(/\d/, '')), { label: 'The sixteen notes of the row' });

  // ---- light ----
  // where a finger is, what comes next, and a wrong note (ink with a white cross, for one of the two guitars is red itself)
  const colors = Object.fromEntries(Object.entries({ lamp: key === 'telecaster' ? '#e2200f' : '#ffc51f', hot: '#ffffff', hit: '#0b1118' }).map(([name, color]) => [name, new THREE.Color(color).getRGB({}, THREE.SRGBColorSpace)]));
  const head = key === 'telecaster' ? colors.lamp : colors.hit; // (the head is pale wood: white and yellow are not seen on it)
  const glow = new Map(), bursts = []; let hoverLight = 0, hoverAt = null, waited = 0, idle = -0.6;
  const boardY = g.boardTop + g.toPackage.y + 0.0006, spot = (string, fret) => { const p = toWorld(g, fingerPoint(g, string, fret)); return [p[0], boardY, p[2]]; }, sizeAt = (fret) => gapAt(g, share(fret)) * 0.52;
  function light(s, dt) {
    marks.begin(); const at = (kind, string, fret, color, bright, { size = 1, part = 1, solid = 0, named = false } = {}) => { const p = spot(string, fret), r = sizeAt(fret) * size, long = !named || !roomyNow || !fret ? 1 : letter(string, fret).length > 1 ? 1.7 : 1.28; marks.add(kind, p[0], p[1], p[2], r * long, r, color, bright, part, solid); };
    // under a mouse: the place it would press, very quietly; with the keys: the place of the finger
    const cell = onKeys ? { string: s.cursor.string, fret: s.cursor.fret, zone: s.cursor.fret ? 'neck' : 'open' } : over && !over.part ? over : null; if (cell) hoverAt = cell; hoverLight += ((cell ? 1 : 0) - hoverLight) * (1 - Math.exp(-dt / 0.05));
    if (hoverAt && hoverLight > 0.01) { const { string, fret, zone } = hoverAt, strong = onKeys ? 0.62 : 0.3; if (zone === 'neck') { const a = fretX(g, fret), b = fretX(g, fret - 1), u = (share(fret) + share(fret - 1)) / 2, p = toWorld(g, stringPoint(g, string, u)); marks.add(CELL, (a + b) / 2 + g.toPackage.x, boardY, p[2], (b - a) / 2 - 0.0028, gapAt(g, u) / 2 - 0.0008, colors.hot, strong * hoverLight); } else { const u = zone === 'open' ? 1.022 : hoverAt.u, p = toWorld(g, stringPoint(g, string, u)); marks.add(DISC, p[0], p[1] - 0.004, p[2], 0.011, 0.011, colors.hot, 0.34 * hoverLight); } }
    // the shape of a chord: a dot for each finger, a ring for an open string, a cross for one that is not played
    if (s.chord) core.CHORDS[s.chord].forEach((fret, k) => { if (holding(s, k)) return; const loud = clamp(s.strings[k].ring, 0, 1); if (fret > 0) at(DISC, k, fret, colors.lamp, 0.62 + 0.38 * loud, { solid: 0.8, named: true }); else if (fret === 0) at(RING, k, 0, head, 0.6 + 0.4 * loud, { size: 0.8 }); else at(CROSS, k, 0, colors.hot, 0.8, { size: 0.7 }); });
    // nobody has touched it yet: a light goes from place to place and shows where a finger could go
    if (!s.touched && !s.exercise && near > 0.95 && !cell) { idle += dt; const beat = Math.max(0, idle) / 2.2, [string, fret] = INVITE[Math.floor(beat) % INVITE.length], t = beat % 1, up = Math.sin(Math.PI * t) ** 0.7; if (idle > 0) { at(RING, string, fret, colors.hot, 0.9 * up, { size: 1.05 + 0.5 * t, solid: 1 }); at(DISC, string, fret, colors.lamp, 0.55 * up, { size: 0.6, solid: 0.5 }); } } else idle = -0.6;
    // somebody plays, but has not found the lever and the knobs: a ring runs over them, three times and no more
    if (s.touched && !s.exercise && !turned && near > 0.95) { unturned += dt; const t = unturned - 7, turn = Math.floor(t / 9), beat = (t % 9) / 0.55, k = Math.floor(beat), u = beat % 1; if (t > 0 && turn < 3 && k < 3) { const p = set.spot(['lever', 'volume', 'tone'][k]), r = g.controls.knobRadius * (1.25 + 1.1 * u); marks.add(WAVE, p[0], p[1] + 0.002, p[2], r, r, colors.hot, (1 - u) ** 0.8, 1, 0.9 * (1 - u)); } }
    // fingers
    const now = new Set(); for (const f of Object.values(s.fingers)) if (f.kind === 'fret') { const id = `${f.string}|${f.fret}`; now.add(id); if (!glow.has(id)) glow.set(id, { string: f.string, fret: f.fret, on: 0.4 }); }
    for (const [id, one] of glow) { one.on += ((now.has(id) ? 1 : 0) - one.on) * (1 - Math.exp(-dt / (now.has(id) ? 0.02 : 0.14))); if (one.on < 0.01 && !now.has(id)) { glow.delete(id); continue; } at(DISC, one.string, one.fret, colors.lamp, one.on, { solid: 0.92, size: one.fret ? 1.12 : 0.9, named: !finger }); } // (seen from the side a disc is narrow: with a letter in it, it is drawn longer)
    // the row: a ring round the note to play, closing as its points run away, and faintly the one after it
    const x = s.exercise; if (x && x.ended < 0) { waited += dt; const list = core.lights(s), beat = 0.5 + 0.5 * Math.cos(2 * Math.PI * waited * 1.1); list.forEach((one, i) => { const took = x.begun < 0 ? 0 : s.time - x.last, left = i ? 1 : clamp(1 - (took - core.QUICK) / (core.SLOW - core.QUICK), 0, 1), next = i > 0; if (next && list[0].string === one.string && list[0].fret === one.fret) return; at(RING, one.string, one.fret, next ? (one.fret ? colors.lamp : head) : one.fret ? colors.hot : colors.hit, next ? (one.fret ? 0.3 : 0.45) : 0.86 + 0.14 * beat, { size: next ? 0.85 : 1.35 + 0.1 * beat, part: next ? 1 : Math.max(0.06, left), solid: next ? 0 : 1 }); if (!next) at(DISC, one.string, one.fret, colors.lamp, 0.5 + 0.2 * beat, { size: 0.62, solid: 0.4 }); }); }
    for (const b of [...bursts]) { b.age += dt; const t = b.age / b.lasts; if (t >= 1) { bursts.splice(bursts.indexOf(b), 1); continue; } if (t < 0) continue; if (b.kind === 'right') { at(WAVE, b.string, b.fret, colors.hot, (1 - t) ** 1.3, { size: 1.3 + 2.4 * (1 - (1 - t) ** 2.4), solid: 1 - t }); at(DISC, b.string, b.fret, colors.hot, (1 - t) ** 2, { size: 1.3, solid: 0.6 }); }
      else if (b.kind === 'ping') { for (const lag of [0, 0.42]) { const u = (t - lag) / 0.58; if (u > 0 && u < 1) at(WAVE, b.string, b.fret, colors.hot, 0.9 * (1 - u), { size: 3.4 - 2.1 * u, solid: 0.6 }); } } else { at(DISC, b.string, b.fret, colors.hit, (1 - t * t), { size: 1.25, solid: 0.9 }); at(CROSS, b.string, b.fret, colors.hot, 1 - t * t, { size: 0.8 }); } }
    marks.end();
  }
  const holding = (s, string) => Object.values(s.fingers).some((f) => f.kind === 'fret' && f.string === string);
  // a short tap lets the note ring on a moment after the finger is gone: the string stays down as long
  const held = (s) => (k) => { const own = s.strings[k]; return own.hush >= 0 && own.ring > 0.02 ? own.fret : core.heldFret(s, k); };

  // ---- letters in the lights: the note's name where a finger goes. `letters` writes to the page only what has changed ----
  hud.style('.ph .dots b.two { font-size: 14px; letter-spacing: -.06em; } .k-guitar.tall .start .about { right: auto; width: fit-content; background: linear-gradient(var(--glass-deep), var(--glass-deep)) no-repeat; margin: -9px 0 0 -10px; padding: 9px 14px 9px 10px; }'); // (a sharp has to stand inside its light too)
  const letter = (string, fret) => core.noteName(string, fret).replace(/\d/, ''), soft = (text, fret) => `${key === 'telecaster' && fret ? '' : 'dark'}${text.length > 1 ? ' two' : ''}`; let written = '', tagged = '';
  function letters(s, shows) {
    const list = [], tags = []; if (shows) {
      const put = (string, fret, on = 1) => { const [x, y] = onScreen(fret ? spot(string, fret) : toWorld(g, fingerPoint(g, string, 0))); if (on > 0.5 && x > 8 && x < ctx.width - 8 && y > 8 && !list.some((one) => one.id === `${string}|${fret}`)) list.push({ id: `${string}|${fret}`, x: Math.round(x), y: Math.round(y), text: letter(string, fret), kind: soft(letter(string, fret), fret) }); };
      if (s.chord) core.CHORDS[s.chord].forEach((fret, k) => { if (fret > 0 && !holding(s, k)) put(k, fret); });
      if (!finger) for (const one of glow.values()) if (one.fret) put(one.string, one.fret, one.on);
      const x = s.exercise; if (x && x.ended < 0) core.lights(s).forEach((one, i) => { // now in the game's colour, next in white: over the neck where there is room, else in the light itself
        if (!roomyNow) { if (!i) put(one.string, one.fret); return; } const [px] = onScreen(toWorld(g, fingerPoint(g, 0, one.fret))), [, top] = onScreen(toWorld(g, stringPoint(g, 0, one.fret ? share(one.fret) : 1.03))); if (i && tags[0] && Math.abs(tags[0].x * ctx.width - px) < 60) return;
        tags.push({ x: px / ctx.width, y: (top - (one.fret ? 26 : 34)) / ctx.height, place: letter(one.string, one.fret), color: i ? '#ffffff' : 'var(--accent)', size: i ? 0.8 : 1.15 }); });
    }
    const now = JSON.stringify(list); if (now !== written) { written = now; hud.parts.letters(list); } const above = JSON.stringify(tags); if (above !== tagged) { tagged = above; hud.parts.tags(tags); }
  }

  // ---- the display: the note or the chord large, its notes and the pickup below ----
  const NOTES = Object.fromEntries(Object.entries(core.CHORDS).map(([name, shape]) => [name, shape.map((f, k) => (f < 0 ? null : letter(k, f))).filter(Boolean).join(' ')]));
  let told = null; function last(s) { let best = null; s.strings.forEach((one, k) => { if (one.since >= 0 && (!best || one.since > best.since)) best = { ...one, string: k }; }); return (told = best && told?.since === best.since && told.string === best.string && !holding(s, best.string) ? told : best); } // (the note that was played keeps its name when the finger is gone)
  function show(s) {
    const x = s.exercise; if (x) { const n = Math.min(x.next + (x.ended < 0 ? 1 : 0), core.ROW.length); return { big: x.score, plate: ['Note', `${n}/${core.ROW.length}`], share: x.next / core.ROW.length, label: `${x.score} points, note ${n} of ${core.ROW.length}` }; }
    const pickup = PICKUPS[s.controls.pickup], glass = [pickup, s.controls.pickup === 1 ? 'pickups' : 'pickup'];
    if (showing && clock.drawn < showing.until) { if (showing.name === 'pickup') return { big: pickup, plate: glass[1], label: `Pickup: ${pickup}` }; const v = Math.round(10 * s.controls[showing.name]); return { big: `${v}`, plate: showing.name, glass: 'of 10', label: `${showing.name} ${v} of 10` }; }
    const one = last(s); if (!one) return { big: 'Play', plate: innerWidth < 350 ? undefined : 'Press a fret', glass, label: 'Press a fret' }; // (a short word: the sounds stand beside it)
    // strings struck together, by a key, the button or a hand drawn across: the chord they make, or that they are all open
    const together = s.strings.filter((t) => t.since >= 0 && one.since - t.since < 0.25), shape = s.chord ? core.CHORDS[s.chord] : null; if (together.length > 3 && !shape && together.every((t) => t.fret === 0)) return { big: 'Open', plate: 'E A D G B E', glass, label: 'Open strings: E A D G B E' };
    if (shape && together.length > 2 && s.strings.every((t, k) => !together.includes(t) || t.fret === shape[k])) return { big: s.chord, plate: NOTES[s.chord], glass, label: `${s.chord}: ${NOTES[s.chord]}` };
    const name = core.noteName(one.string, one.fret); return { big: name, plate: one.fret ? ['Fret', `${one.fret}`] : 'Open string', glass, label: `${name}, ${one.fret ? `fret ${one.fret}` : 'open string'}` };
  }

  // ---- the pedals (pedal-board.js): a sound is chosen by a press or a number key, and heard at once ----
  // Free play: strings that lie still are struck, so that a choice is never silent. The two games: never, for there a stroke counts.
  const quiet = () => { const s = state(); return !!s && s.strings.every((one) => one.ring < 0.12); }; let trial = 0, tried = -1e4;
  function heardAt(what) {
    if (ctx.phase === 'running' && ctx.mode === 'free' && quiet()) { const s = state(); if (what === 'knob' && clock.drawn - struck < 1.1) return; struck = clock.drawn; if (s.chord || Object.keys(s.fingers).length) act({ t: 'strum', v: 0.62 }); else act({ t: 'chord', name: 'E', v: 0.62 }); return; }
    if (ctx.phase !== 'start' || inSolo()) return; // before the start: one chord, sent past the rules, which begin with the game
    if (what === 'knob' && performance.now() - tried < 1100) return; tried = performance.now(); // (a knob being turned: the chord that rings goes on)
    const mine = ++trial, own = core.create({ options: { guitar: key } }), list = core.act(own, { t: 'chord', name: 'E', v: 0.62 }); ctx.audio.wake(); ctx.audio.hush(false); sound.send([{ t: 'damp', s: -1, q: 0.02 }, { t: 'control', pickup: 0, volume: 1, tone: 1 }, ...list]);
    setTimeout(() => { if (mine === trial && ctx.phase === 'start') ctx.audio.hush(true); }, 3600);
  }
  let struck = -9;
  const things = [set.guitar, ...Object.values(set.parts).map((p) => p.group)], board = createPedalboard(ctx, { rack: sound.pedals, scene: stage.scene, unit: g.span / 648, heard: heardAt,
    floor: () => (roomyNow && screen ? { at: FLOOR[key], lead: LEAD[key], look: camera, settled: near >= 1 && !shift } : null), shadow: (group) => set.ground.cast(group ? [...things, group] : things), click: () => { if (ctx.phase === 'running' && ctx.mode === 'free') ctx.audio.cue?.('clunk', { gain: 0.3, rate: 1.9 }); } });

  board.show(true); atHand = board;
  // the edge of the neck on the player's side, as the solo sees it: how far the free part of the picture reaches at a height
  const besideNeck = (y) => Math.min(...[0, 5].map((string) => { const [a, b] = [0, 0.62].map((u) => onScreen(toWorld(g, stringPoint(g, string, u)))); return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); })) - 12;
  const AHEAD = 1.2; let lamps = null, closing = 0, stood = 0;
  // towards the neck (1) or back before the whole guitar (0), a step on
  function glide(step, to) { goal = to; near = ctx.reducedMotion ? goal : clamp(near + Math.sign(goal - near) * step / GLIDE, Math.min(near, goal), Math.max(near, goal)); place(step); }
  Object.assign(rig, { clock, colors, glide, measure: () => { const before = shown; measure(); shift = before && !ctx.reducedMotion ? { from: before, t: 0 } : null; } });
  // The solo is fetched when it is wanted, or while nobody waits: its rules, songs and band are no part of the opening.
  let fetching = null; const fetchSolo = () => (fetching ||= import('./solo-play.js').then(({ createSolo }) => { solo = createSolo(ctx, rig); play.hooks.solo = solo; soloBoard = createPedalboard(ctx, { rack: solo.pedals, scene: stage.scene, unit: g.span / 648, boxes: board.boxes, clear: () => (near >= 1 ? besideNeck : null) }); soloBoard.mode('solo'); Object.assign(play.modes.find((one) => one.value === 'solo'), solo.mode, { draw(now) { solo.mode.draw(now); soloBoard.draw(now.real || now.dt, now.phase); } }); return solo; }, (error) => { fetching = null; throw error; }));
  const tile = (name) => new URL(`../../assets/play/20270126/guitar/${key}-${name}.webp`, import.meta.url).href;
  const play = {
    core, runOn: true, countdown: false, film: FILM,
    demo: { skill: 0.92 },
    modes: [
      { value: 'free', label: 'Free play', note: 'Notes and chords', picture: tile('free'), place: 'stage', free: true, options: { guitar: key } },
      { value: 'lights', label: 'Follow the lights', note: `${core.ROW.length} notes`, picture: tile('lights'), place: 'stage', line: 'Press each light. The ring shows the points left.', options: { guitar: key, exercise: 'guided' }, facts: ({ exercise: x }) => [[x.score.toLocaleString('en-US'), 'Points'], [`${x.next}/${core.ROW.length}`, 'Notes'], [`${x.wrong}`, 'Wrong']],
        outcome: (r) => ({ head: `${r.right ?? r.of}/${r.of}`, text: r.wrong ? `${r.wrong} wrong. Find the ring first, then press.` : r.score < 1500 ? 'Not one wrong. Quicker presses are worth more.' : 'Quick and clean.', rows: [['Right notes', `${r.right ?? r.of}`, true], ['In a row', `${r.streak}`], ['Wrong notes', `${r.wrong}`], ['Time', `${Math.floor(r.seconds / 60)}:${(r.seconds % 60).toFixed(1).padStart(4, '0')}`]].map(([name, value, me]) => ({ name, value, me: !!me })) }) },
      ...(key === 'telecaster' ? [{ value: 'solo', label: 'Solo', note: 'Twelve songs', picture: tile('solo'), place: 'stage', line: finger ? 'Tap each field as its note lands on it.' : 'Press each key as its note lands on it.', record: ({ tune = 'mountain', level = 'easy' }) => `${tune}-${level}` }] : []),
    ],
    // (no words over the picture: on a phone they would cover the very place that is lit)
    react: { wrong: { sound: 'miss', gain: 0.55, hit: true } }, linger: 1.9,
    async mode(value) { if (value === 'solo') await fetchSolo(); solo?.show(value === 'solo'); const lights = value !== 'free'; hud.keys(value === 'solo' ? [[['D', 'F', 'J', 'K'], 'Notes']] : value === 'lights' ? [[['←', '→', '↑', '↓'], 'Fret'], [['Enter'], 'Press']] : [[['E', 'A', 'D', 'G', 'C'], 'Chord'], [['Space'], 'Strum']]); chords.el.hidden = lights; strum.hide(lights); row.el.hidden = value !== 'lights'; strum.off = lights; if (value === 'solo') board.show(false); else { soloBoard?.show(false); board.mode(value); } const next = value === 'solo' ? soloBoard : board; next.show(true); atHand = next; if (value === 'lights') lamps ||= hud.lamps({ label: 'Notes played', count: core.ROW.length }); else { lamps?.remove(); lamps = null; } measure(); },
    display: show,
    enter() { set.ground.resize(ctx.width, ctx.height); measure(); near = goal = 0; place(); },
    again() { closing = 0; glow.clear(); bursts.length = 0; hands.clear(); showing = null; over = null; onKeys = false; waited = 0; wish = 0; if (ctx.reducedMotion) look = 0; strip.set(0); const s = state(); send([{ t: 'damp', s: -1, q: 0.05 }, { t: 'control', ...(s?.controls || { pickup: 0, volume: 1, tone: 1 }) }]); },
    resize(width, height, { cut } = {}) { set.ground.resize(width, height); const before = shown && !cut ? shown : null; measure(); shift = before && !ctx.reducedMotion ? { from: before, t: 0 } : null; if (cut) look = wish; },
    draw({ dt, phase, real = dt }) {
      if (phase === 'start' && stood < AHEAD && (stood += real) >= AHEAD && key === 'telecaster' && !navigator.connection?.saveData) import('./solo-play.js').catch(() => {}); // (the solo comes in while the start screen stands: choosing it waits for nothing)
      const s = state(); clock.tick(dt); if (!s || !screen) return;
      const to = phase === 'running' || phase === 'countdown' || phase === 'attract' || phase === 'paused' ? 1 : 0; const step = Math.max(dt, phase === 'running' ? 0 : 1 / 120);
      if (roomyNow === false && Math.abs(wish - look) > 1e-5) look += (wish - look) * (1 - Math.exp(-dt / 0.09));
      glide(step, to); atHand.draw(real || dt, phase); if (repeat.code && dt) { repeat.wait -= dt; if (repeat.wait <= 0) { repeat.wait = 0.085; if (playing()) pressed(repeat.code); } }
      const out = core.take(s); if (phase !== 'attract' && phase !== 'start') send(out);
      for (const m of core.moments(s)) { if (m.t === 'right' || m.t === 'wrong') { bursts.push({ kind: m.t, string: m.string, fret: m.fret, age: 0, lasts: m.t === 'right' ? 0.45 : 0.8 }); if (m.t === 'right') waited = 0; else { const [next] = core.lights(s); if (next) bursts.push({ kind: 'ping', string: next.string, fret: next.fret, age: -0.12, lasts: 0.95 }); } }
        if (m.t === 'end') closing = 0.42; if (phase === 'running' && m.t !== 'end') ctx.event({ ...m, type: m.t }); }
      if (closing > 0 && (closing -= dt) <= 0) { const out = [...core.act(s, { t: 'chord', name: 'G', v: 0.62 })]; if (phase === 'running') send(out); } // the row's own key, once through, to end with
      if (s.exercise) row(s.exercise.next, s.exercise.begun < 0 ? 1 : clamp(1 - (s.time - s.exercise.last - core.QUICK) / (core.SLOW - core.QUICK), 0, 1)); if (lamps && s.exercise) lamps.set(s.exercise.next / core.ROW.length); paintChords(s.chord || 'Open');
      strings.update(s, held(s), dt, { quiet: ctx.reducedMotion, near: !roomyNow }); set.controls(s.controls, dt || 1); light(s, dt); letters(s, phase === 'running' || phase === 'countdown');
    },
    render({ renderer, scene }) { renderer.render(scene, camera); atHand.render(renderer); },
    leave() { soloBoard?.dispose(); board.dispose(); sound.dispose(); solo?.dispose(); },
    dispose() { soloBoard?.dispose(); board.dispose(); sound.dispose(); solo?.dispose(); },
  };
  // for tests and films only
  play.hooks = { g, strings, set, marks, onScreen, place: (string, fret) => onScreen(toWorld(g, fingerPoint(g, string, fret))), spot: (name) => onScreen(set.spot(name)), point: (string, u) => onScreen(toWorld(g, stringPoint(g, string, u))), locate: onNeck, get look() { return look; }, lookAt, reveal, get near() { return near; }, get screen() { return { ...screen, roomy: roomyNow }; }, sound, get board() { return atHand; }, log(on) { logging = on; if (on) heard.length = 0; return heard; }, get heard() { return heard; }, clock };
  globalThis.__guitar = play.hooks;
  void REST; void STRINGS;
  return play;
}

