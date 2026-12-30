// POOL SNIPER, snooker: what one sees, hears and touches. Loaded by pool.js the first time this game is chosen; the rules are in snooker-core.js, the place in snooker-arena.js and its files,
// the score line in snooker-hud.js. It brings a table and a scene of its own and borrows the machine's launcher, camera, dials and sounds; open() and close() hand them over and back.
import * as THREE from 'three';
import * as core from './snooker-core.js';
import * as shape from './snooker-table-data.js';
import { inPlay, moving } from './pool-physics.js';
import { BUILD, makeSnookerTable } from './snooker-table.js';
import { LAMP, lit } from './snooker-light.js';
import { makeSnookerArena, VIEWS } from './snooker-arena.js';
import { makeSnookerBalls } from './snooker-balls.js';
import { makeHallSounds } from './snooker-hall-sound.js';
import { makeLines } from './pool-lines.js';
import { lensOf, makeStance, makeView, place, stand, turnOf } from './pool-view.js';
import { loadSheet, makeGame, tell } from './snooker-hud.js';

const { BALL, CUE, POCKETS, TABLE, TIMES } = core, R = BALL.radius, HX = TABLE.halfLength, HY = TABLE.halfWidth, RAD = Math.PI / 180, MOST = 22, FAR = 60;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
const around = (out) => Object.freeze([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => Object.freeze([x * (HX + out), y * (HY + out), 0.044]))), EDGE = around(0.13), INNER = around(0.03), BAULK = TABLE.baulk, D = TABLE.d;
const HALF = Array.from({ length: 25 }, (unused, i) => { const a = Math.PI / 2 + Math.PI * i / 24; return [BAULK + D * Math.cos(a), D * Math.sin(a)]; }), DLINE = [[BAULK, -D], ...HALF]; // the D: its straight side and the half circle

/* ---------- the other one's cue ---------- */
// It lies on its own over the cloth, nobody holds it: the point at the origin, the butt towards -x. A maple ferrule would be white: brass here, a chalked tip, an ash shaft, a dark butt spliced into it.
const LONG = 1.46, THIN = 0.0048, THICK = 0.0146;
function makeCue({ own, uniforms }) {
  const ring = 14, rows = [[0, 0.0032, [0.05, 0.13, 0.26]], [0.0015, 0.0045, [0.05, 0.13, 0.26]], [0.007, THIN, [0.05, 0.13, 0.26]], [0.007, THIN, [0.62, 0.42, 0.18]], [0.024, THIN + 0.0001, [0.62, 0.42, 0.18]], [0.024, THIN + 0.0001, [0.52, 0.34, 0.17]], [0.60, 0.0092, [0.50, 0.33, 0.165]], [1.02, 0.0121, [0.47, 0.30, 0.15]], [1.02, 0.0121, [0.020, 0.012, 0.009]], [LONG - 0.012, THICK, [0.016, 0.010, 0.008]], [LONG, THICK - 0.003, [0.010, 0.009, 0.009]], [LONG, 0, [0.010, 0.009, 0.009]]];
  const p = [], c = [], ix = []; rows.forEach(([x, r, tone], i) => { for (let k = 0; k <= ring; k++) { const a = k / ring * 2 * Math.PI; p.push(-x, r * Math.sin(a), r * Math.cos(a)); c.push(...tone); } if (i) for (let k = 0; k < ring; k++) { const q = (i - 1) * (ring + 1) + k; ix.push(q, q + 1, q + ring + 1, q + 1, q + ring + 2, q + ring + 1); } });
  const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, own(lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, envMapIntensity: 0.8 }), { radius: R, uniforms, coat: 0.7 }))); mesh.name = 'cue'; mesh.castShadow = true; mesh.receiveShadow = false; mesh.visible = false; mesh.frustumCulled = false; return mesh;
}
// how much its butt has to be raised (radians): over the rail behind it and the balls in its way
export function cueLean(x, y, angle, high, balls) {
  const c = Math.cos(angle), s = Math.sin(angle), out = (o, d, h) => (d > 1e-6 ? (o + h) / d : d < -1e-6 ? (o - h) / d : Infinity), rail = Math.min(out(x, c, HX), out(y, s, HY)); let most = 2.2 * RAD; // (never quite level: a hand's height at the butt)
  if (rail < LONG) most = Math.max(most, Math.atan2(BUILD.top + 0.012 - high, Math.max(0.02, rail)));
  for (const b of balls) { if (!b.id || !inPlay(b)) continue; const u = b.x - x, v = b.y - y, back = -(u * c + v * s), side = Math.abs(v * c - u * s); if (back > 0.02 && back < LONG && side < R + THICK) most = Math.max(most, Math.atan2(2 * R + 0.010 - high, Math.max(0.03, back - R * 0.6))); }
  return Math.min(most, 62 * RAD);
}

/* ---------- what a stroke would mean ---------- */
// Which great moment lies on this ball for the one who plays: 'black' (it alone decides), 'frame' (after it the other one can no longer catch up without fouls), 'century', or null.
export function momentOf(state, id = null) {
  if (state.over || state.free) return null; if (state.last) return 'black'; const { on, balls, turn, points } = state, number = Number.isFinite(on), v = on === 'red' ? 1 : number ? core.worth(on) : Number.isFinite(id) && core.isColour(id) ? core.worth(id) : 0; if (!v) return null;
  const rest = number ? core.left(state) : 8 * core.reds(balls) + 27, after = on === 'red' ? rest - 8 : number ? rest - v : rest, lead = points[turn] - points[1 - turn];
  if (state.break < 100 && state.break + v >= 100) return 'century'; return lead <= rest && lead + v > after ? 'frame' : null;
}
const SAYS = Object.freeze({ black: 'Black for the frame', frame: 'Frame ball', century: 'For the century' });

export async function makeSnooker({ ctx, launcher, sounds }) {
  const { hud, input, stage, audio, renderer } = ctx, { camera } = stage, { own } = ctx, skin = ctx.skin.parts, small = ctx.lowTier || Math.min(innerWidth, innerHeight) < 600;
  const scene = own(new THREE.Scene()); scene.name = 'theatre'; await loadSheet();
  const table = makeSnookerTable({ scene, renderer, own, shape, lowTier: ctx.lowTier, small }); ctx.progress(0.94);
  const arena = await makeSnookerArena({ scene, renderer, own, shape, table, lowTier: ctx.lowTier, small }); ctx.progress(0.97);
  const balls = makeSnookerBalls({ scene, own, uniforms: table.uniforms, shape, theatre: arena.picture, small }), lines = makeLines({ scene, own, css: (name, fallback) => fallback, on: { R, HX, HY, line: DLINE } }), cue = makeCue({ own, uniforms: table.uniforms }), view = makeView({ camera }), hall = makeHallSounds(audio); scene.add(cue);
  const signs = scene.getObjectByName('score displays'); skin.games.snooker ||= makeGame(skin.kit); skin.games.snooker.house = { scene, arena, hall, cue, launcher, lamp: table.lamp, view }; /* (for tests and films) */ for (const l of table.lights) l.shadow.autoUpdate = false;

  /* ---------- what the visitor has set ---------- */
  const dial = { aim: 0, tip: [0, 0], power: 0.45, place: null }; let shown = false, level = 'exhibition', state = null, shot = -1, foe = core.rival(), before = 0, mineNow = false, aiming = null, setting = null, pinch = null, zoom = 0, placing = false, asked = 0, wants = {}, named = null, skipping = false, cutting = false, deaf = 0, seek = null, time = 0;
  const human = () => !!state && !state.over && state.turn === 0, live = () => shown && human() && ctx.phase === 'running' && (state.phase === 'set' || state.phase === 'aim');
  const turn = (pixels) => { if (!live()) return; seek = null; dial.aim = near(dial.aim - pixels * core.aimGain(state)); named = null; skin.roll(pixels); };
  const swing = (to, dt) => { rolled += dt; turn(to * dt * (26 + 420 * ease((rolled - 0.35) / 1.4))); const fast = to * dt * 1.15 * ease((rolled - 0.9) / 2); if (fast && live()) { seek = null; dial.aim = near(dial.aim - fast); skin.roll(fast * 260); } }; // an arrow held: first as fine as the shot asks, after a second round the table (half a turn in five seconds)
  const goTo = (to) => { const by = near(to - dial.aim); named = null; if (ctx.reducedMotion) dial.aim = near(to); else seek = { from: dial.aim, by, t: 0, long: 0.3 + 0.3 * Math.abs(by) }; audio.cue('tick'); }, seeking = (dt) => { if (!seek) return; seek.t += dt; dial.aim = near(seek.from + seek.by * ease(seek.t / seek.long)); if (seek.t >= seek.long) seek = null; }; // (to a ball that was touched, and the room with it)
  const take = () => { handed = true; dial.aim = state.aim; dial.tip = state.tip.slice(); dial.power = state.power; dial.place = null; };
  const placed = () => { placing = false; const aim = core.towards(state); if (aim !== null) dial.aim = aim; frameUp({ speed: 4.2 }); };
  const skip = () => { if (ctx.phase === 'running' && state && !state.over && time >= deaf && (state.turn === 1 || core.slow(state))) skipping = state.turn === 1 ? 'visit' : 'shot'; }, shoot = () => { if (ctx.phase !== 'running' || !state || time < deaf) return; if (state.turn === 1 || core.slow(state)) { skip(); return; } if (placing && live()) { audio.cue('tick'); placed(); return; } if (live()) seeking(9); asked = 0.45; };
  const again = (back) => { if (live() && state.offer && (!back || state.offer.back)) { audio.cue('tick'); wants = back ? { back: true } : { again: true }; } }, call = (id) => { if (live() && state.ask) { named = id; asked = 0.45; } };
  const hands = { tip(tip) { if (live()) { dial.tip = tip; spun = true; } }, power(v) { if (live()) dial.power = v; }, turn, shoot, skip, again: () => again(false), back: () => again(true), name: call,
    concede() { if (!state || state.over || state.turn) return; wants = { concede: true }; ctx.act.resume(); }, more() { level = level === 'final' ? 'exhibition' : 'final'; ctx.act.start(); } };

  /* ---------- pointing at the table (as on the pool table: pool.js) ---------- */
  const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), high = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R), onTable = (pointer, plane = flat) => { const p = ctx.plane(pointer, plane); return p ? [p.x, -p.z] : null; };
  const cueAt = () => state.balls[0], mppAt = (x, y) => 2 * Math.hypot(camera.position.x - x, camera.position.y, camera.position.z + y) * Math.tan(camera.fov * RAD / 2) / ctx.height, flatAt = (x, y) => Math.min(2, Math.sqrt(Math.hypot(camera.position.x - x, camera.position.y, camera.position.z + y) / Math.max(0.05, camera.position.y)));
  const ballUnder = (pointer) => stance.under(pointer, state.balls.filter(inPlay));
  const hear = (name, run) => own({ dispose: input.on(name, (...one) => { if (shown && state) run(...one); }) });
  hear('down', (pointer) => {
    if (pinch) return; const held = [...input.pointers.values()]; if (held.length > 1) { pinch = { ids: held.slice(0, 2).map((p) => p.id), far: Math.hypot(held[0].x - held[1].x, held[0].y - held[1].y), zoom }; if (aiming) dial.aim = aiming.from; aiming = setting = null; return; }
    if (!live()) return; pointer.claim('play'); const b = ballUnder(pointer);
    if (state.inHand && (placing || b?.id === 0)) { const p = onTable(pointer, high), c = cueAt(); if (!p) return; setting = { id: pointer.id, off: b?.id === 0 ? [c.x - p[0], c.y - p[1]] : [0, 0] }; if (b?.id !== 0) dial.place = p; ctx.cursor('grabbing'); return; }
    seek = null; aiming = { id: pointer.id, from: dial.aim, x: pointer.x, ball: b?.id || 0, moved: false }; ctx.cursor('grabbing');
  });
  hear('move', (pointer) => {
    if (pinch) { const two = pinch.ids.map((id) => input.pointers.get(id)); if (two[0] && two[1]) zoom = clamp(pinch.zoom + Math.log(pinch.far / Math.max(20, Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y))) * 1.1, 0, 1); return; }
    if (setting?.id === pointer.id) { const p = onTable(pointer, high); if (p) dial.place = [p[0] + setting.off[0], p[1] + setting.off[1]]; return; }
    if (aiming?.id !== pointer.id || (!aiming.moved && pointer.travel < 5)) return; const dx = pointer.x - aiming.x; aiming.x = pointer.x; if (aiming.moved) dial.aim = near(dial.aim + stance.turn(pointer.y, dx, cueAt())); aiming.moved = true; named = null;
  });
  hear('up', (pointer) => {
    if (pinch?.ids.includes(pointer.id)) { pinch = null; return; } ctx.cursor(''); if (setting?.id === pointer.id) { setting = null; placed(); return; } if (aiming?.id !== pointer.id) return; const a = aiming; aiming = null;
    if (!a.moved && live()) { const b = a.ball && state.balls.find((x) => x.id === a.ball), c = cueAt(), at = b ? [b.x, b.y] : onTable(pointer); if (at && Math.hypot(at[0] - c.x, at[1] - c.y) > 0.06) goTo(Math.atan2(at[1] - c.y, at[0] - c.x)); }
  });
  hear('hover', (pointer) => { if (!live()) { ctx.cursor(''); return; } const b = ballUnder(pointer); ctx.cursor((b?.id === 0 && state.inHand) || placing || !b?.id ? 'grab' : 'pointer'); });
  hear('wheel', ({ notches }) => { zoom = clamp(zoom + notches * 0.16, 0, 1); });
  hear('key', (code) => { const n = /^(?:Digit|Numpad)([2-7])$/.exec(code); if (code === 'KeyV') zoom = zoom > 0.5 ? 0 : 1; else if (code === 'KeyB') again(false); else if (code === 'KeyR') again(true); else if (n) call(14 + +n[1]); });

  /* ---------- the camera ---------- */
  let watch = null, hold = null, framed = '', riding = false, turned = 0, handed = false, side = 1, walked = 0, ended = 0, lampOn = 1, gloss = 1, name = ''; const upright = () => ctx.width / ctx.height < 0.8;
  const free = () => { const r = ctx.skin.free(ctx.phase), x = Math.min(26, r.width * 0.05), y = Math.min(16, r.height * 0.05); return { x: r.x + x, y: r.y + y, width: r.width - 2 * x, height: r.height - 2 * y }; };
  const stance = makeStance({ ctx, view, launcher, frame: () => skin.frame(), on: { R, HX, HY } }), aimed = () => ({ x: cueAt().x, y: cueAt().y, aim: line.aim, angle: dial.aim, balls: state.balls }); // (while one aims: the same stance as on the pool table)
  const lens = (rect = free()) => ({ fov: lensOf(ctx.width, ctx.height), width: ctx.width, height: ctx.height, rect }), narrow = () => Math.min(ctx.width, ctx.height) < 520, facing = () => (view.now ? turnOf(view.now) : 0);
  const across = (now) => (upright() ? (Math.cos(now) >= 0 ? 0 : Math.PI) : (Math.sin(now) >= 0 ? Math.PI / 2 : -Math.PI / 2));
  function clear(one, count, r = free()) { // where a place that counts would lie under the score line, the picture begins below it
    const usual = stand(one, lens(r)), corner = skin.corner?.(); if (!corner || !count.some((p) => { const [x, y] = place(usual, p, ctx); return x < corner.right + 12 && y < corner.bottom + 12; })) return usual; const low = Math.max(r.y, corner.bottom + 14); return stand(one, lens({ ...r, y: low, height: r.y + r.height - low }));
  }
  const whole = (now, lean) => clear({ turn: across(now), lean, points: EDGE }, EDGE);
  const placeView = () => clear({ turn: 0, lean: (upright() ? 56 : 31) * RAD, points: EDGE }, EDGE); // the cue ball in hand: from the baulk end, the D in front
  // his turn: the whole table from the side one was on, a little down, and it hardly moves while he is at it
  const foeView = () => (upright() ? whole(side > 0 ? 0.1 : -0.1, 52 * RAD) : clear({ turn: side * (Math.PI / 2 - 0.14), lean: 31 * RAD, points: EDGE }, EDGE));
  function watchView(now, ways) { // the shot from higher up, from the side one already stands on
    const tall = upright(), to = tall ? Math.round(now / (Math.PI / 2)) * Math.PI / 2 : across(now), at = now + near(to - now) * (tall ? 0.5 : 0.35), lean = (tall ? 52 : 34) * RAD, all = clear({ turn: at, lean, points: INNER }, INNER); if (!tall) return all; const straight = clear({ turn: across(now), lean, points: INNER }, INNER), wide = straight[3] < all[3] - 0.08 ? straight : all; if (!ways?.length) return wide;
    const close = clear({ turn: at, lean, points: ways, least: 1.2 }, ways); return close[3] < wide[3] - 0.12 ? close : wide;
  }
  function finaleView({ pocket, way, drop }) { // the ball that ends the frame, from low over the cloth behind it (as in pool.js)
    const p = POCKETS[pocket], last = way.findLast(([t, x, y]) => Math.hypot(x - p.x, y - p.y) > 0.35) || way[0], to = Math.atan2(p.y - last[2], p.x - last[1]), tall = upright(), c = state.launcher, mine = state.turn === 0, C = Math.cos(c.angle), S = Math.sin(c.angle), by = [-Math.sin(to), Math.cos(to)], b = [p.x - 0.28 * Math.cos(to), p.y - 0.28 * Math.sin(to)];
    const points = [[b[0], b[1], 0.06], [b[0], b[1], 0], [p.x + 0.09 * p.ox, p.y + 0.09 * p.oy, 0.05], [p.x + 0.19 * by[0], p.y + 0.19 * by[1], 0], [p.x - 0.19 * by[0], p.y - 0.19 * by[1], 0]]; let best = null, least = Infinity;
    for (const lean of tall ? [22, 32, 46] : [15, 24, 40]) for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const at = to + off, one = stand({ turn: at, lean: lean * RAD, points, least: 0.6 }, lens()), far = Math.exp(one[3]), eye = [one[0] - Math.cos(at) * Math.cos(lean * RAD) * far, -one[2] - Math.sin(at) * Math.cos(lean * RAD) * far]; let wall = 0;
      if (mine && lean < 40) for (let i = 0; i <= 6; i++) for (let k = 0; k <= 4; k++) { const x = c.x - C * i * 0.085, y = c.y - S * i * 0.085, u = k / 4, d = Math.hypot(eye[0] + (p.x - eye[0]) * u - x, eye[1] + (p.y - eye[1]) * u - y); wall = Math.max(wall, 1 - d / (0.17 + 0.1 * (1 - u))); }
      const swing = Math.abs(near(at - facing())), cost = 0.55 * Math.abs(off) + 0.02 * (lean - 15) + 4 * Math.max(0, wall) + 0.35 * swing + 2 * Math.max(0, swing - 1.1 * Math.max(1.2, drop)); if (cost < least) { least = cost; best = one; }
    } return best;
  }
  const blackView = () => { const [x, y] = core.SPOTS[21]; return stand({ turn: 0.5, lean: (upright() ? 20 : 11) * RAD, points: [[x - 0.10, y - 0.13, 0], [x - 0.10, y + 0.13, 0], [x + 0.05, y - 0.16, 0.13], [x + 0.05, y + 0.16, 0.13]], least: 0.5 }, lens()); };
  const calmly = () => ctx.reducedMotion, startView = () => { const v = VIEWS.opening({ tall: upright(), t: calmly() ? 8 : walked }), r = free(); v[6] = 0; v[7] = 0; return moved(v, r); };
  // the start screen's words stand on the left (a computer) or above and below: the table comes up in what is left of the picture
  function moved(v) { const t = Math.tan(v[8] * RAD / 2), wide = t * ctx.width / ctx.height; if (upright()) v[7] = 0.06 * t; else v[6] = 0.20 * wide; return v; }
  const endView = () => { const v = VIEWS.between({ tall: upright(), t: calmly() ? 6 : 6 + 6 * Math.sin((time - ended) * 0.11) }); return moved(v); };
  function frameUp({ cut = false, speed = 4 } = {}) {
    if (!state || !shown) return; look(); const { phase } = ctx; let next, called = 'launcher'; if (phase === 'start') { next = startView(); called = 'opening'; cut = true; } else if (state.over && phase === 'done') { next = endView(); called = 'between'; } else if (hold) next = hold.view; else if (placing) next = placeView(); else if (watch) next = watch; else next = stance.at(aimed());
    riding = !state.over && phase !== 'start' && !hold && !placing && !watch; turned = line?.aim;
    if (called !== name) { name = called; arena.showing({ name }); } signs.visible = called === 'opening'; signs.children[1].scale.setScalar(upright() ? 1 : 1e-4); /* (the displays on the floor: only at the start; later the score line says it, and they would stand right behind it. On a computer one of them would stand behind the name) */ view.set(next, { cut: cut || calmly(), speed });
  }
  function arrive() { frameUp({ cut: true }); if (calmly() || !view.now || ctx.phase === 'start') return; const to = view.wanted, from = to.slice(); from[3] += Math.log(1 + 0.8 / Math.exp(to[3])); view.set(from, { cut: true }); view.set(to, { speed: 1.9 }); }
  // the lamp hangs 1.74 m over the cloth: wherever it would come between the camera and the table it goes out of the way, and in play its dark side is never seen (its light stays)
  function lampHides() {
    const e = camera.position; if (name === 'launcher' && (upright() || e.y > LAMP.y - 0.06)) return true; if (e.y < LAMP.y + 0.02) return false; if (Math.abs(e.x) < LAMP.a + 0.3 && Math.abs(e.z) < LAMP.b + 0.3) return true; const u = (e.y - LAMP.y - LAMP.deep) / e.y, w = (e.y - LAMP.y) / e.y;
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) for (const k of [u, w]) { const X = e.x + (x * HX - e.x) * k, Z = e.z + (z * HY - e.z) * k; if (k > 0 && Math.abs(X) < LAMP.a + 0.12 && Math.abs(Z) < LAMP.b + 0.12) return true; } return false;
  }

  /* ---------- the aiming line, and what lies on the ball it meets ---------- */
  let line = null, lineKey = '', moment = null;
  function look() {
    if (!['set', 'aim', 'pull', 'stroke'].includes(state.phase)) return; const c = cueAt(), key = `${state.shot}|${dial.aim.toFixed(6)}|${dial.tip.map((v) => v.toFixed(3))}|${dial.power.toFixed(3)}|${c.x.toFixed(5)}|${c.y.toFixed(5)}`; if (key === lineKey) return; lineKey = key; line = core.sight(state, { aim: dial.aim, tip: dial.tip, power: dial.power });
    moment = state.may.includes(line?.ball) || state.last ? momentOf(state, line?.ball) : null; // (by the ball alone, wherever it would run)
  }

  /* ---------- the house: a hush while one aims, more of it when much lies on the ball, then the applause ---------- */
  let hushed = -1, clapped = -9, stake = null, clean = true, easy = 0, fifty = false, frames = [0, 0], counted = null;
  const clap = (k, { delay = 0.25 } = {}) => { if ((ctx.phase !== 'running' && ctx.phase !== 'done') || (k < 0.5 && time - clapped < 2.5)) return; clapped = time; hall.applause(k, { delay }); }; // (heard, never seen: the audience sits still)
  const hush = (level, talk = 0) => { const as = level * 100 + talk; if (as !== hushed) { hushed = as; hall.hush({ level, talk }); } }; let begun = 0; // (begun: seconds since this frame began; they talk low until it settles)
  function easeOf() { let best = 0, off = 0.05; for (const c of shape.chances(state.balls, state.may)) { const d = Math.abs(near(c.aim - state.aim)); if (d < off && d < 3 * c.window) { off = d; best = c.window; } } return best; } // how wide the shot is that is being tried (radians), 0: it is no try at a pocket

  /* ---------- when something happens ---------- */
  const { hit, inPocket } = sounds.table({ camera, pockets: POCKETS, step: core.STEP }), ballOf = (now, id) => now.balls.find((b) => b.id === id); // (which take is heard, how loud, how bright and how many of a rattle: pool-sound.js)
  let lifted = 0, finale = null; const legal = (id) => (state.on === 'red' ? core.isRed(id) : state.named === id || state.on === id);
  function react(e) {
    const one = happens(e); return cutting && one ? { ...one, sound: undefined } : one;
  }
  function happens(e) { // (what was skipped is not heard)
    if (cutting && ['ball', 'cushion', 'strike', 'pot', 'down', 'break'].includes(e.type)) { if (e.type === 'break' && e.who === 1) his.made = e.total; return null; }
    if (e.type === 'ball') return e.speed < 0.04 ? null : hit('ball', e, e);
    if (e.type === 'cushion') return e.speed > 0.1 ? hit('cushion', e, ballOf(state, e.ball)) : null; if (e.type === 'strike') return { ...hit('tip', { ...e, speed: shape.speedOf(e.power) }, state.balls[0]), ...(e.slipped && state.turn === 0 && { flash: 'The tip slipped', tone: 'miss', seconds: 1.8 }) };
    if (finale && e.ball === finale.ball && (e.type === 'pot' || e.type === 'down')) return hit(e.type === 'pot' ? 'brush' : 'sunk', { at: e.at, speed: 1 }, POCKETS[e.pocket]); if (e.type === 'pot') return inPocket(state, e); if (e.type === 'release') { hud.flash(''); return null; }
    if (e.type === 'call') {
      if (e.code === 'foul' || e.code === 'miss') { if (e.who === 1) his.foul = e.points; } else if (e.code === 'again' || e.code === 'back') passed = state.turn === 0; if (e.code === 'foul' || e.code === 'miss') return { sound: 'miss', flash: e.text, tone: 'miss', seconds: 2.4 }; if (e.code === 'free') return { flash: state.turn === 0 ? 'Free ball: hit any' : 'Free ball', seconds: 2.2 }; if (e.code === 'century' || e.code === 'maximum') return { flash: e.text, tone: 'good', seconds: 3 };
      if (e.code === 'black') return { flash: 'Black again', seconds: 2.6 }; if (e.code === 'again') return { flash: state.turn === 0 ? 'You have to play again' : 'He plays again', seconds: 2.4 }; if (e.code === 'back') return { flash: e.text, seconds: 2.4 }; return null;
    }
    if (e.type === 'break') { if (e.who === 1) his.made = e.total; if (state.over) return null; /* (the result says it) */ if (stake === 'frame' && clean) return { flash: e.who === 0 ? 'Out of reach' : 'Frame ball in', tone: e.who === 0 ? 'good' : '', seconds: 2.6 }; return e.who === 0 ? { sound: 'good', rate: 1 + 0.05 * Math.min(8, e.pots), gain: 0.6 } : null; }
    if (e.type === 'turn' && e.turn === 1 && !e.keep) Object.assign(his, { made: 0, foul: 0, quick: false });
    if (e.type === 'turn' && e.turn === 0 && !e.free && !(state.last && e.hand)) { // (the black once more: that is what is said)
      const back = passed, was = { ...his }; passed = false; if (back) return null; /* (that he passed the shot back is what is said) */
      if (was.quick && !e.keep && (was.foul || was.made)) return { flash: was.foul ? `His foul: ${was.foul} to you` : `He made ${was.made}`, seconds: 2.2 }; // (his visit was skipped: what one has not seen)
      if (e.hand) return { flash: 'Place the cue ball', seconds: 1.6 }; if (!e.keep) return { flash: 'Your turn', seconds: 1.2 }; if (e.on !== 'red' && taught < 2) { taught++; return { flash: e.on === 'colour' ? 'Now any colour' : `Now the ${core.nameOf(e.on).toLowerCase()}`, seconds: 1.8 }; } }
    if (e.type === 'ask') return { flash: 'Which colour?', seconds: 1.6 }; return null;
  }
  let passed = false; const his = { made: 0, foul: 0, quick: false }; // his visit, for the words when it was skipped
  let told = 0, toldAt = -1, spun = false, taught = 0; const hint = () => { if (told > 1 || !live() || state.shot === toldAt || (state.inHand && state.shot)) return; toldAt = state.shot; if (state.breaking) return void hud.flash('Shoot to break off', { seconds: 2.4 }); /* (it stands ready: turning it first only spoils it) */ if (told++) { if (!spun) hud.flash('Move the dot for spin', { seconds: 2.8 }); } else hud.flash('Drag to aim', { seconds: 2.4 }); };

  /* ---------- once a frame ---------- */
  const beside = (b) => { if (!line) return true; const C = Math.cos(line.aim), S = Math.sin(line.aim), x = b.x - line.from[0], y = b.y - line.from[1], along = x * C + y * S; return along < -2.7 * R || Math.abs(x * S - y * C) > 2.7 * R || along > Math.hypot(line.to[0] - line.from[0], line.to[1] - line.from[1]) + 2.7 * R; }; // (nothing is drawn on the cloth round a ball the line comes to or passes close by)
  const bags = [[], [], [], [], [], []], fell = new Map(), laid = new Map(), pulses = []; let calm = 0, later = [], steps = -1, phaseWas = '', mouth = 0, feel = 0, out = 1, stood = '';
  function begin(next) { // a new shot is laid out: whoever's it is
    if (next !== state) { for (const b of bags) b.length = 0; fell.clear(); laid.clear(); hold = null; fifty = false; before = 0; ended = 0; begun = 0; }
    state = next; shot = state.shot; lineKey = ''; if (!next.over) finale = null; seek = null; asked = 0; named = null; wants = {}; if (state.turn === 0) skipping = false; take(); aiming = setting = null; placing = human() && state.inHand && !state.breaking; stake = null;
    if (state.turn === 1 && !state.over) { if (before !== 1) side = Math.sin(facing()) >= 0 ? 1 : -1; watch = foeView(); } else if (!state.over) watch = null; before = state.turn; look();
  }
  const viewOf = (now) => { const list = new Array(3 * MOST).fill(0), l = now.launcher; for (const b of now.balls) { list[3 * b.id] = b.x; list[3 * b.id + 1] = b.y; list[3 * b.id + 2] = b.z; } list.push(l.x, l.y, l.side, l.up, l.rack, l.cue, l.lift, l.clear, l.angle); return list; };
  // a red that is down drops into the bag and rolls out on the brass rails under the pocket, one behind the other; a colour is put back on its spot from above
  function drawBalls(now, k) {
    for (let id = 0; id < MOST; id++) {
      const b = now.balls.find((x) => x.id === id); if (!b || b.mode === 7) { balls.set(id, 0, 0, 0, null, false); fell.delete(id); for (const list of bags) { const i = list.indexOf(id); if (i >= 0) list.splice(i, 1); } continue; }
      if (b.mode === 6) {
        const p = POCKETS[b.pocket], list = bags[b.pocket]; if (!fell.has(id)) { fell.set(id, time); list.push(id); } const t = time - fell.get(id), n = list.indexOf(id), sx = p.kind === 'corner' ? -Math.sign(p.x) : 1, first = p.hole + 0.012, far = 0.40 - 0.034 - n * 2 * R * 1.005, s = clamp((far - first) / (0.40 - first), 0, 1), goal = [p.x + sx * far, Math.sign(p.y) * (HY + 0.116), -0.125 - 0.043 * s + 0.0208], u = ease(t / 0.15), v = ease((t - 0.15) / 0.55);
        const x = mix(mix(b.x, p.x, u), goal[0], v), y = mix(mix(b.y, p.y, u), goal[1], v), z = mix(mix(Math.max(b.z, -0.12), -0.13, u), goal[2], v); balls.set(id, x, y, z, b.q, (n < 6 && core.isRed(id)) || t < 0.5); continue;
      }
      if (fell.delete(id)) for (const list of bags) { const i = list.indexOf(id); if (i >= 0) list.splice(i, 1); } const since = laid.has(id) ? time - laid.get(id) : 9, up = since < 0.42 && !calmly() ? 0.16 * (1 - ease(since / 0.42)) : 0; balls.set(id, k[3 * id], k[3 * id + 1], k[3 * id + 2] + up, b.q);
    } balls.done();
  }
  const way = new THREE.Quaternion(), tilt = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3();
  function drawCue(now, k, b, dt) { // back and forth a few times, a short stop, the stroke, and away again; true: it moved
    const foeNow = now.turn === 1 && !now.over && !now.skip, at = now.phase, aims = at === 'aim' || (at === 'set' && now.clock > 0.3), wanted = foeNow && (aims || at === 'pull' || at === 'stroke' || (at === 'roll' && now.since < 0.75)) ? 0 : 1; out = calmly() ? wanted : clamp(out + clamp(wanted - out, -dt / 0.45, dt / 0.35), 0, 1); const seen = out < 0.995;
    if (cue.visible !== seen) { cue.visible = seen; if (!seen) return true; } if (!seen) return false;
    const full = 0.07 + 0.24 * now.power; let to; if (at === 'pull') to = -full * ease(launcher.pull(k[b + 4]) / Math.max(0.05, launcher.pull(core.RIG.rest + (core.RIG.full - core.RIG.rest) * now.power))); else if (at === 'stroke') { const u = clamp((now.clock - TIMES.lift) / TIMES.fly, 0, 1); to = -full * (1 - u * u); } else if (at === 'roll' || at === 'next') to = 0.05 + 0.16 * now.power; else { feel += dt; const u = (feel % 1.25) / 1.25; to = calmly() ? -0.03 : -0.018 - full * 0.42 * (0.5 - 0.5 * Math.cos(2 * Math.PI * u)); }
    mouth = at === 'stroke' ? to : mouth + (to - mouth) * (1 - Math.exp(-(at === 'roll' ? 26 : 12) * dt)); if (!foeNow && at !== 'roll') mouth = mix(mouth, -0.3, 1 - Math.exp(-5 * dt));
    const angle = k[b + 8], x = k[b], y = k[b + 1], sideways = k[b + 2], up = k[b + 3], back = Math.sqrt(Math.max(0, R * R - sideways ** 2 - up ** 2)), c = Math.cos(angle), s = Math.sin(angle), lean = cueLean(x, y, angle, R + up, now.balls), e = ease(out), far = back + 0.002 - mouth + 0.55 * e;
    way.setFromAxisAngle(UP, angle); tilt.setFromAxisAngle(ACROSS, -lean - 0.10 * e); cue.quaternion.copy(way).multiply(tilt); dir.set(-1, 0, 0).applyQuaternion(cue.quaternion); cue.position.set(x + s * sideways, R + up + 0.10 * e, -(y - c * sideways)).addScaledVector(dir, far); return true;
  }

  const cuts = (now) => !now.over && (skipping === 'visit' ? now.turn === 1 : now.phase === 'roll'); // what was asked to be skipped still goes on
  const setup = {
    core, sign: undefined, line: 'Red, colour, red, colour. Most points win.', record: 'Best break',
    setting: { name: 'length', label: 'Frame', options: [{ value: 'six', label: 'Six reds' }, { value: 'full', label: 'Fifteen reds' }], value: 'six' }, options: () => ({ mode: 'snooker', level }), linger: 1.9, runOn: true, countdown: false, demo: { skill: 0.95, words: 'Autopilot playing' }, view: viewOf, angles: [3 * MOST + 8], bot: undefined,
    input(now) {
      if (now.over) return {}; const other = foe(now); if (now.shot !== shot || now !== state) begin(now); if (skipping && cuts(now)) { cutting = true; if (now.turn === 1) his.quick = true; return { ...(now.turn === 1 && other), skip: true }; } if (now.turn === 1) return other;
      mineNow = true; const more = wants; wants = {}; if (placing) return { aim: dial.aim, tip: dial.tip, power: dial.power, place: dial.place, shoot: false, ...more }; const go = asked > 0; if (now.phase === 'aim' || now.phase === 'set') asked -= core.STEP; else asked = 0; return { aim: dial.aim, tip: dial.tip, power: dial.power, place: dial.place, shoot: go, ...(named !== null && { name: named }), ...more };
    },
    enter() { },
    again() { foe = core.rival(); shot = -1; zoom = 0; watch = hold = null; skipping = false; const next = ctx.runner?.state; if (next?.mode !== 'snooker') return; state = null; begin(next); placing = false; clean = true; jump = false; arrive(); },
    resize(w, h, { cut }) { if (watch && state) watch = state.turn === 1 && !state.over ? foeView() : watchView(facing(), later); frameUp({ cut, speed: 5 }); },
    update(dt) {
      if (!live()) return; seeking(dt); const axis = input.axis('ArrowLeft', 'ArrowRight'), far = input.axis('ArrowDown', 'ArrowUp');
      if (placing) { if (axis || far) { const c = cueAt(), k = 0.5 * dt, from = dial.place || [c.x, c.y]; dial.place = core.inD(from[0] + far * k, from[1] - axis * k); } return; } // (seen from the baulk end: up is up the table)
      if (axis) swing(axis, dt); else rolled = 0; if (far) dial.power = clamp(dial.power + far * dt / 1.8, 0, 1);
      const x = input.axis('KeyA', 'KeyD'), y = input.axis('KeyS', 'KeyW'); if (x || y) { const t = dial.tip, k = 0.65 * dt, n = [t[0] + x * k, t[1] + y * k], r = Math.hypot(...n), s = r > CUE.widest ? CUE.widest / r : 1; dial.tip = [n[0] * s, n[1] * s]; spun = true; }
    },
    draw({ view: k, state: now, events, dt, phase }) {
      if (!shown || now?.mode !== 'snooker') return; time += dt; if (phase === 'start') begun = 0; else if (phase === 'running') begun += dt; sounds.tick(); const driven = now.shot !== shot || now !== state; if (driven) begin(now); if (phase === 'start') walked += 1.6 * dt; if (hold && (hold.left -= dt) <= 0) { hold = null; frameUp({ speed: 2.6 }); }
      const mine = live(), b = 3 * MOST, still = phase === 'start', ready = now.phase === 'set' || now.phase === 'aim', foeNow = now.turn === 1 && !now.over;
      if (ready && !mineNow && phase !== 'paused' && (Math.abs(near(now.aim - dial.aim)) > 1e-6 || Math.abs(now.power - dial.power) > 1e-6 || now.tip[0] !== dial.tip[0] || now.tip[1] !== dial.tip[1]) && !(mine && ctx.runner.steps === steps)) take(); // the autopilot turns the dials
      if (ctx.runner.steps !== steps) { if (!mineNow && mine && !driven) placing = false; steps = ctx.runner.steps; mineNow = false; } if (!ready) placing = false; if (ready || now.phase === 'pull' || now.phase === 'stroke') look();
      skin.show(tell(now, { tip: ready ? dial.tip : now.tip, power: ready ? dial.power : now.power, aim: dial.aim, placing, live: mine, unclear: !(line?.ball && core.isColour(line.ball)), cover: ready && !placing && !foeNow ? line?.cover : null, skip: core.slow(now), note: now.touching !== null && mine ? 'The balls touch: play away' : SAYS[moment] || '' }));
      for (const e of events) {
        if (e.type === 'over') { ended = time; if (counted !== now) { counted = now; if (phase === 'running') frames[now.over.winner]++; } if (now.over.why === 'conceded') { watch = watchView(facing()); frameUp({ speed: 1.4 }); } clap(1, { delay: 0.35 }); }
        if (e.type === 'release') {
          stake = momentOf(now, now.named ?? line?.ball); easy = easeOf(); const far = [], box = [HX, -HX, HY, -HY], all = shape.playOut(now.balls, { aim: now.aim, tip: now.tip, power: now.power }, { slice: 1 / 15, watch: (list) => { for (const o of list) { if (o.id === 0) lost = o.mode > 4; if (moving(o) && o.mode < 5) { if (o.x < box[0]) { box[0] = o.x; far[0] = [o.x, o.y, 0.05]; } if (o.x > box[1]) { box[1] = o.x; far[1] = [o.x, o.y, 0.05]; } if (o.y < box[2]) { box[2] = o.y; far[2] = [o.x, o.y, 0.05]; } if (o.y > box[3]) { box[3] = o.y; far[3] = [o.x, o.y, 0.05]; } } } return false; } });
          clean = !lost && !!all; later = far.filter(Boolean); if (!foeNow) { calm = now.breaking ? 1.1 : narrow() ? 0.15 : 0.5; watch = null; } const end = cutting ? null : core.ahead(now); finale = end && { ...end, from: time, gone: end.drop < 1.35 }; // (gone: the camera is on its way there, or stays where it is because that ball falls at once)
        }
        if (e.type === 'strike' && !calmly()) pulses.push({ x: now.balls[0].x, y: now.balls[0].y, t: 0, long: 0.3, from: 0.6 * R, to: 2.2 * R, wide: 0.0035, c: lines.IVORY, a: 0.25 });
        if (e.type === 'pot') { const p = POCKETS[now.balls.find((o) => o.id === e.ball)?.pocket]; if (p) pulses.push({ x: p.x, y: p.y, t: 0, long: 0.55, from: p.hole, to: p.hole * 1.9, wide: 0.005, c: e.ball ? lines.AMBER : lines.RED, a: 0.8 }); if (e.ball && legal(e.ball) && clean && !cutting) { if (stake === 'century') clap(1, { delay: 0.3 }); else if (stake === 'frame') clap(0.8, { delay: 0.3 }); else if (stake !== 'black') clap(easy && easy < 0.011 ? 0.55 : 0.24); } }
        if (e.type === 'break') { if (e.total >= 50 && !fifty && !cutting && stake !== 'frame') { fifty = true; hall.swell(); } if (stake === 'frame') stake = null; }
        if (e.type === 'spot') laid.set(e.ball, time);
        if (e.type === 'turn') { fifty = e.keep && fifty; if (!e.keep && !now.over) { if (easy > 0.02 && lastTurn !== now.turn && !fouled && !cutting) hall.groan(0.55); } fouled = false; frameUp({ speed: placing ? 3.4 : 3 }); }
        if (e.type === 'call') { if (e.code === 'foul' || e.code === 'miss') { fouled = true; if (!cutting) hall.groan(0.35); } if (e.code === 'black' && !calmly() && phase === 'running') { hold = { view: blackView(), left: 2.6 }; frameUp({ speed: 2.2 }); } }
      }
      lastTurn = now.turn;
      const left = finale ? finale.from + finale.drop - time : Infinity, lead = narrow() ? 1.9 : 1.6; if (finale && !finale.gone && now.phase === 'roll' && left < lead) { finale.gone = true; calm = 0; watch = finaleView(finale); frameUp({ speed: 2.5 / clamp(left + 0.25, 1.1, 2) }); }
      if (calm > 0 && now.phase === 'roll' && !finale?.gone && left > lead + 1.1) { calm -= dt; if (calm <= 0) { watch = watchView(facing(), later); frameUp({ speed: narrow() ? 2.1 : 2.2 }); } }
      if (ready && phase === 'running' && now.clock > (told ? 2.2 : 0.5)) hint(); // (not over the word that says what is on)
      if (phase !== phaseWas) { jump = ['start', 'done', 'attract'].includes(phaseWas) && phase !== 'start' && phase !== 'done'; if (phase === 'done') { name = ''; frameUp({ speed: 1.1 }); } phaseWas = phase; } if (still) frameUp({ cut: true }); else if (phase === 'done' && !calmly()) view.set(endView(), { speed: 1.1 });
      if (!still && phase !== 'done' && ready && !hold && !aiming && !setting && !pinch) { const key = placing ? 'placing' : foeNow ? 'his' : `${now.shot}`; if (key !== framed || jump) { framed = key; if (jump && !foeNow) { jump = false; name = ''; arrive(); } else { frameUp({ speed: foeNow ? 2.3 : 3.6, cut: jump }); jump = false; } } }
      const down = !foeNow && !now.over && !placing && !hold && !still && (ready || now.phase === 'pull' || now.phase === 'stroke'); stance.rise(zoom, calmly() ? 9 : dt);
      if (riding && down && line) { if (handed && Math.abs(near(line.aim - turned)) > 0.12) frameUp({ speed: 3.6 }); else stance.follow(aimed(), calmly() ? 9 : dt); turned = line.aim; } handed = false; // (whoever turns the aim turns the room; when the autopilot lays another aim the camera walks there)
      if (cutting) { const on = skipping && cuts(now); if (on) skin.blink(true); else { cutting = skipping = false; deaf = time + 0.45; asked = 0; finale = null; skin.blink(false); frameUp({ cut: true }); } } // (dark while his visit is played out behind it; then everything lies as it came to rest)
      view.update(Math.min(dt, 0.05)); stance.glass(now.balls[0], down ? 1 : 0, dt, renderer);
      { const most = upright() && (still || phase === 'done') ? 0.3 : 1, goal = lampHides() ? 0 : most; lampOn = calmly() || !view.moved || still ? goal : lampOn + clamp(goal - lampOn, -dt / 0.25, dt / 0.5); table.showLamp(lampOn); /* (on an upright screen the name stands right before its panels: there they are dimmed) */ gloss += ((name === 'launcher' ? 0.42 : 1) - gloss) * (view.moved ? 1 - Math.exp(-3 * dt) : 1); table.uniforms.uPolish.value = mix(0.12, gloss, lampOn); } // (while one aims the rail shines less: the dials stand before it)

      if (finale && !foeNow && now.phase === 'roll' && now.since > 0.3 && left < lead + 0.5) lifted = Math.min(1, lifted + dt / 0.45); else if (now.phase !== 'roll' && now.phase !== 'over') lifted = 0; // (out of the camera's way before it goes to the last pocket)
      drawBalls(now, k); const away = foeNow ? 1 : placing ? 1 : Math.max(k[b + 7], ease(lifted)), motor = (now.phase === 'roll' || now.phase === 'over') && !foeNow && now.since > TIMES.wait && now.since < TIMES.ready, tapped = drawCue(now, k, b, dt);
      launcher.pose({ x: k[b], y: k[b + 1], side: k[b + 2], up: k[b + 3], rack: k[b + 4], cue: k[b + 5], lift: k[b + 6], clear: away, angle: riding && ready && !foeNow ? dial.aim : k[b + 8], running: motor }, now.balls, dt); const by = cue.visible ? out : away; for (const l of table.lights) { l.shadow.intensity = 1 - ease(by / 0.8); if (launcher.moved || tapped) l.shadow.needsUpdate = true; } launcher.shaded = table.lights[0].shadow.needsUpdate;
      let fast = 0; for (const o of now.balls) if (o.mode === 2 || o.mode === 3) fast += Math.hypot(o.vx, o.vy); sounds.roll.set({ speed: now.phase === 'roll' || now.phase === 'over' ? Math.min(5, fast) : 0 });
      hush(still || phase === 'paused' ? 0 : now.over ? 0.8 : ready || now.phase === 'pull' || now.phase === 'stroke' ? (mine && moment ? 0.3 : 1) : stake ? 0.2 : 0.45, still || phase !== 'running' || now.over || moment || stake ? 0 : now.phase === 'roll' ? 0 : begun < 8 ? 1 : 0.22); hall.update(dt, { quiet: ready && !moment && phase === 'running' });
      { const s = `${now.points}|${now.turn}|${now.break}|${frames}`; if (s !== stood) { stood = s; const no = frames[0] + frames[1] + (now.over ? 0 : 1); arena.score({ left: { name: 'You', points: now.points[0], frames: frames[0] }, right: { name: 'Opponent', points: now.points[1], frames: frames[1] }, frame: Math.max(1, no), at: now.over ? -1 : now.turn, best: now.break }); } }

      lines.begin(mppAt, flatAt); const c = now.balls[0]; if (still || phase === 'done') { lines.done(); return; }
      if (ready && now.inHand && !foeNow && (placing || setting)) lines.line(); if (ready && !foeNow && now.may.length <= 7 && !now.breaking && !placing) for (const id of now.may) { const o = now.balls.find((x) => x.id === id); if (o && inPlay(o) && beside(o)) lines.mark(o.x, o.y, now.may.length === 1 ? 1.25 : 0.75); }
      const show = foeNow || placing || hold ? 0 : ready ? ease(now.phase === 'set' ? (now.clock - 0.2) / 0.4 : 1) : now.phase === 'pull' || now.phase === 'stroke' ? 1 : 0; if (show > 0 && line) lines.aim(line, show);
      if (placing || (setting && now.inHand)) lines.grip(c.x, c.y, !!setting);
      for (let i = pulses.length - 1; i >= 0; i--) { const q = pulses[i]; q.t += dt; const u = q.t / q.long, e = 1 - (1 - u) ** 2; if (u >= 1) pulses.splice(i, 1); else lines.ring(q.x, q.y, q.from + (q.to - q.from) * e, q.wide * (1 - u) + 0.0008, q.c, q.a * (1 - u)); } lines.done();
    },
    render({ renderer: r }) { r.getDrawingBufferSize(size); arena.resize(size.x, size.y); arena.render({ renderer: r, scene, camera }); },
    display: (now) => ({ big: `${now.points[0]}:${now.points[1]}`, up: now.turn ? 'HIS TURN' : 'YOU', down: core.onWord(now.on).toUpperCase(), label: `You ${now.points[0]}, opponent ${now.points[1]}` }),
    react,
    outcome: (result) => ({ text: `${result.winner === 0 ? 'You win the frame' : 'Frame lost'}, ${result.points[0]} to ${result.points[1]}.`, word: result.winner === 0 ? 'YOU WIN' : 'FRAME LOST' }),
  };
  let rolled = 0, lost = false, jump = false, lastTurn = 0, fouled = false; const size = new THREE.Vector2();
  delete setup.bot; delete setup.sign; delete setup.record;

  return {
    mode: setup, hands, shoot, get shown() { return shown; }, scene, arena, table, hall, view, cue, momentOf, get level() { return level; },
    open() { shown = true; sounds.room('theatre'); walked = 0; name = ''; hushed = -1; camera.near = 0.04; camera.far = FAR; camera.updateProjectionMatrix(); launcher.on({ R, HX, HY, top: BUILD.top }, scene); launcher.shaded = true; for (const l of table.lights) l.shadow.needsUpdate = true; Object.assign(skin.hands, hands); state = null; },
    close() { hush(0); sounds.room('hall'); shown = false; state = null; level = 'exhibition'; frames = [0, 0]; stood = ''; aiming = setting = pinch = null; sounds.roll.set({ speed: 0 }); ctx.cursor(''); hud.flash(''); launcher.on(); },
    // its shapes, pictures and shaders go to the graphics card behind the dark
    async warm() { frameUp({ cut: true }); for (const one of [scene, arena.house, arena.folk]) { const was = renderer.toneMapping; renderer.toneMapping = THREE.ACESFilmicToneMapping; const made = renderer.compileAsync(one, camera); renderer.toneMapping = was; await made; } }, // (the pool table's film is still in the camera here: its shaders would be the wrong ones),
  };
}
