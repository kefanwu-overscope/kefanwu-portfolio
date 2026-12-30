// Pool Sniper: a rack of 8-Ball or 9-Ball, or six set shots, played with the project's own launcher on a real table. The rules are in pool-core.js; here is what one sees, hears and touches.
import * as core from './pool-core.js';
import { inPlay, moving, playOut, speedOf } from './pool-physics.js';
import { BUILD, makeTable, MOST } from './pool-table.js';
import { loadHall } from './pool-hall.js';
import { makeBalls } from './pool-balls.js';
import { makeLauncher } from './pool-launcher.js';
import { makeLines } from './pool-lines.js';
import { lensOf, makeStance, makeView, place, stand, turnOf, pose } from './pool-view.js';
import { makeSounds } from './pool-sound.js';

const { BALL, CUE, LESSONS, POCKETS, TABLE, TIMES } = core, R = BALL.radius, HX = TABLE.halfLength, HY = TABLE.halfWidth, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
const GOALS = Object.freeze({ first: 'Shoot it in', stop: 'Stop in the ring', follow: 'Roll on into the ring', draw: 'Draw back into the ring', side: 'Off the cushion, hit the ball', both: 'Pot both balls' });
const OUTSIDE = Object.freeze([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => Object.freeze([x * (HX + 0.135), y * (HY + 0.135), 0.04])));
const CORNERS = Object.freeze([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => Object.freeze([x * (HX + 0.09), y * (HY + 0.09), 0.04])));

// from: where the camera stands, to: what is in the middle of the picture (metres, three's axes), fov: how wide
const LENS = 44, COVERS = Object.freeze({ start: { wide: { from: [0, 0.19, -0.54], to: [-0.72, 0.065, -0.375], fov: 29 }, tall: { from: [0.0, 0.19, -0.54], to: [-0.753, 0.095, -0.519], fov: 50 } }, end: { wide: { from: [1.92, 0.36, 0.10], to: [0.6, -0.07, 0.30], fov: 31 }, tall: { from: [2.05, 0.75, 0.10], to: [0.3, -0.12, 0.05], fov: 44 } } });

// The film its light falls on (light-film.js); its white fits the launcher's metal, whose finish holds its own light within bounds. Snooker keeps the curve its theatre was made on, and with it its brightness.
export const FILM = Object.freeze({ white: 1.12, contrast: 0.05 });

export async function create(ctx) {
  const { THREE, hud, input, stage, audio } = ctx, { scene, camera } = stage, own = ctx.own;
  const skin = ctx.skin.parts, css = (name, fallback) => fallback; // (the lines on the cloth keep their colours)
  camera.fov = LENS; camera.near = 0.04; camera.far = 30; camera.updateProjectionMatrix();
  ctx.progress(0.1); const small = ctx.lowTier || Math.min(innerWidth, innerHeight) < 600, pictures = await loadHall({ own, small });
  ctx.progress(0.3); const table = makeTable({ scene, renderer: ctx.renderer, own, lowTier: ctx.lowTier, small, pictures, sign: ctx.play.sign, games: ['8-Ball', '9-Ball'] }), balls = makeBalls({ scene, own, uniforms: table.uniforms, picture: table.picture, light: table.lights[0].intensity }), lines = makeLines({ scene, own, css }), view = makeView({ camera }), sounds = makeSounds(audio);
  ctx.progress(0.5); const launcher = await makeLauncher({ ctx, scene, own }); ctx.progress(0.9);

  /* ---------- what the visitor has set ---------- */
  const dial = { aim: 0, tip: [0, 0], power: 0.45, place: null, shoot: false }; let time = 0, seek = null, skipping = false, deaf = 0, state = null, mineNow = false, shot = -1, foe = core.rival(), aiming = null, setting = null, pinch = null, zoom = 0, placing = false, asked = 0, later = [], played = null, finale = null; const pulses = [];
  let snooker = null; const away = () => !!snooker?.shown; // (snooker, once it was chosen: snooker-game.js; while it is played nothing here listens or draws)
  const practice = () => state?.mode === 'practice', human = () => !!state && !state.over && (practice() || state.rival === 'two' || state.turn === 0), live = () => !away() && human() && ctx.phase === 'running' && (state.phase === 'set' || state.phase === 'aim');
  const fixed = () => practice() && LESSONS[state.lesson].fixed, gain = () => (state ? core.aimGain(state) : 0.001);
  const turn = (pixels) => { if (!live() || fixed()) return; seek = null; const g = gain(); dial.aim = near(dial.aim - pixels * g); skin.roll(pixels); };
  // the aim goes over to a ball that was touched, and the room with it; Shoot does not wait for that
  const goTo = (to) => { const by = near(to - dial.aim); if (ctx.reducedMotion) dial.aim = near(to); else seek = { from: dial.aim, by, t: 0, long: 0.3 + 0.3 * Math.abs(by) }; audio.cue('tick'); }, seeking = (dt) => { if (!seek) return; seek.t += dt; dial.aim = near(seek.from + seek.by * ease(seek.t / seek.long)); if (seek.t >= seek.long) seek = null; };
  const take = () => { handed = true; dial.aim = state.aim; dial.tip = state.tip.slice(); dial.power = state.power; dial.place = null; };

  const shoot = () => { if (away()) { snooker.shoot(); return; } if (ctx.phase !== 'running') return; if (state && core.slow(state)) { skipping = true; return; } if (time < deaf) return; if (placing && live()) { audio.cue('tick'); placed(); return; } if (live()) seeking(9); asked = 0.45; }; // (a quick tap counts, also one made just before the launcher is there)
  const HANDS = { tip(tip) { if (live()) { dial.tip = tip; spun = true; } }, power(v) { if (live()) dial.power = v; }, turn, shoot }; Object.assign(skin.hands, HANDS); own({ dispose: input.bind('Space', { down: shoot }) });
  const placed = () => { placing = false; const aim = core.towards(state); if (aim !== null) dial.aim = aim; frameUp({ speed: 4.2 }); }; // the ball lies: the launcher turns to a ball that may be hit

  /* ---------- pointing at the table ---------- */
  const hear = (name, run) => input.on(name, (...one) => { if (!away()) run(...one); });
  const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), high = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R), onTable = (pointer, plane = flat) => { const p = ctx.plane(pointer, plane); return p ? [p.x, -p.z] : null; };
  const cueAt = () => state.balls[0], mppAt = (x, y) => 2 * Math.hypot(camera.position.x - x, camera.position.y, camera.position.z + y) * Math.tan(camera.fov * RAD / 2) / ctx.height, flatAt = (x, y) => Math.min(2, Math.sqrt(Math.hypot(camera.position.x - x, camera.position.y, camera.position.z + y) / Math.max(0.05, camera.position.y)));
  const ballUnder = (pointer) => stance.under(pointer, state.balls.filter(inPlay));
  own({ dispose: hear('down', (pointer) => {
    if (pinch || !state) return; const held = [...input.pointers.values()]; if (held.length > 1) { pinch = { ids: held.slice(0, 2).map((p) => p.id), far: Math.hypot(held[0].x - held[1].x, held[0].y - held[1].y), zoom }; if (aiming) dial.aim = aiming.from; aiming = setting = null; return; }
    if (!live()) return; pointer.claim('play'); const b = ballUnder(pointer);
    if (state.inHand && (placing || b?.id === 0)) { const p = onTable(pointer, high), c = cueAt(); if (!p) return; setting = { id: pointer.id, off: b?.id === 0 ? [c.x - p[0], c.y - p[1]] : [0, 0] }; if (b?.id !== 0) dial.place = p; ctx.cursor('grabbing'); return; }
    if (fixed()) return; seek = null; aiming = { id: pointer.id, from: dial.aim, x: pointer.x, ball: b?.id || 0, moved: false }; ctx.cursor('grabbing');
  }) });
  own({ dispose: hear('move', (pointer) => {
    if (pinch) { const two = pinch.ids.map((id) => input.pointers.get(id)); if (two[0] && two[1]) zoom = clamp(pinch.zoom + Math.log(pinch.far / Math.max(20, Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y))) * 1.1, 0, 1); return; }
    if (setting?.id === pointer.id) { const p = onTable(pointer, high); if (p) { dial.place = [p[0] + setting.off[0], p[1] + setting.off[1]]; } return; }
    if (aiming?.id !== pointer.id) return; if (!aiming.moved && pointer.travel < 5) return; const dx = pointer.x - aiming.x; aiming.x = pointer.x; if (aiming.moved) dial.aim = near(dial.aim + stance.turn(pointer.y, dx, cueAt())); aiming.moved = true; // (the line goes with the hand; it stays in the middle of the picture, the room turns)
  }) });
  own({ dispose: hear('up', (pointer) => {
    if (pinch?.ids.includes(pointer.id)) { pinch = null; return; } ctx.cursor('');
    if (setting?.id === pointer.id) { setting = null; placed(); return; }
    if (aiming?.id !== pointer.id) return; const a = aiming; aiming = null;
    if (!a.moved && live()) { const b = a.ball && state.balls.find((x) => x.id === a.ball), c = cueAt(), at = b ? [b.x, b.y] : onTable(pointer); if (at && Math.hypot(at[0] - c.x, at[1] - c.y) > 0.06) goTo(Math.atan2(at[1] - c.y, at[0] - c.x)); }
  }) });
  own({ dispose: hear('hover', (pointer) => { if (!live()) { ctx.cursor(''); return; } const b = ballUnder(pointer); ctx.cursor(b?.id === 0 && state.inHand || placing ? 'grab' : b?.id ? 'pointer' : fixed() ? '' : 'grab'); }) });
  own({ dispose: hear('wheel', ({ notches }) => { zoom = clamp(zoom + notches * 0.16, 0, 1); }) });
  own({ dispose: hear('key', (code) => { if (code === 'KeyV') zoom = zoom > 0.5 ? 0 : 1; }) }); // (stands up, and down on the shot again)

  /* ---------- the camera ---------- */
  // (the skin itself is asked, not hud.free(): that one keeps its answer until the screen changes, and here the free part changes with every shot)
  let endAt = 0, ended = 0, watch = null, framed = '', stood = [-1, 0], riding = false, turned = 0, handed = false; const upright = () => ctx.width / ctx.height < 0.8, open = () => ctx.skin.free(ctx.phase), free = () => { const r = open(), x = Math.min(26, r.width * 0.05), y = Math.min(16, r.height * 0.05); return { x: r.x + x, y: r.y + y, width: r.width - 2 * x, height: r.height - 2 * y }; };
  // down on the shot, and up from it: pool-view.js; launcher, cue ball and line are the middle line of the picture
  const stance = makeStance({ ctx, view, launcher, frame: () => skin.frame(), on: { R, HX, HY } }), aimed = () => ({ x: cueAt().x, y: cueAt().y, aim: line.aim, angle: dial.aim, balls: state.balls });
  // the way over the table that shows it best on this screen, the one nearest to how one looks now
  const across = (now) => (upright() ? (Math.cos(now) >= 0 ? 0 : Math.PI) : (Math.sin(now) >= 0 ? Math.PI / 2 : -Math.PI / 2));
  const lens = (rect = free()) => ({ fov: lensOf(ctx.width, ctx.height), width: ctx.width, height: ctx.height, rect }); // (one lens for all of the play)
  const narrow = () => Math.min(ctx.width, ctx.height) < 520;
  // a view in which none of the places that count lies under the names and the balls upper left: where one would, the picture begins below them
  function clear(one, count, r = free()) { const view = stand(one, lens(r)), corner = skin.corner?.(); if (!corner || !count.some((p) => { const [x, y] = place(view, p, ctx); return x < corner.right + 12 && y < corner.bottom + 12; })) return view; const low = Math.max(r.y, corner.bottom + 14); return stand(one, lens({ ...r, y: low, height: r.y + r.height - low })); }
  const whole = (now, lean) => clear({ turn: across(now), lean, points: OUTSIDE }, OUTSIDE);
  const facing = () => (view.now ? turnOf(view.now) : 0);
  // The pocket that lies best behind a ball as seen from the cue ball. It goes by where the balls lie and not by the aim: the picture must not give away where a ball would run.
  const goalOf = (b) => { if (state.breaking) return null; const c = cueAt(), u = b.x - c.x, v = b.y - c.y, l = Math.hypot(u, v) || 1; let best = null, least = 1.1; for (const k of POCKETS) { const x = k.x - b.x, y = k.y - b.y, off = Math.acos(clamp((x * u + y * v) / (l * Math.hypot(x, y)), -1, 1)); if (off < least) { least = off; best = k; } } return best; };
  // the ball one is after: the one the line meets if it may be hit, else the nearest one by the aim that may be hit. So the picture stays as it is while the line passes beside a ball.
  function subject() { const met = line?.ball ? state.balls.find((b) => b.id === line.ball) : null; if (practice() || state.breaking || (met && state.may.includes(met.id))) return met; const c = cueAt(); let best = null, least = 0.62; for (const b of state.balls) if (inPlay(b) && state.may.includes(b.id)) { const off = Math.abs(near(Math.atan2(b.y - c.y, b.x - c.x) - dial.aim)); if (off < least) { least = off; best = b; } } return best; }
  function shotPoints() { // for whoever watches the computer: the cue ball and what is behind it, the ball it is aimed at and the pocket behind that
    const c = cueAt(), a = dial.aim, C = Math.cos(a), S = Math.sin(a), points = [[c.x - C * 0.45, c.y - S * 0.45, 0.1], [c.x, c.y, 0.06]], met = line?.ball ? state.balls.find((b) => b.id === line.ball) : null, on = subject(); for (const s of [-1, 1]) points.push([c.x - S * 0.13 * s + C * 0.1, c.y + C * 0.13 * s + S * 0.1, 0]);
    for (const b of new Set([met, on])) if (b) { points.push([b.x, b.y, 0.06]); const best = goalOf(b); if (best) points.push([best.x, best.y, 0.05]); } if (!met && !on && line) points.push([...line.to, 0.03]); if (state.breaking) for (const b of state.balls) points.push([b.x, b.y, 0.06]); return points;
  }
  // the break, from the side: the launcher that has just fired and catches its cue again, and all of the table's far half, where the balls fly apart
  function breakView() {
    const c = cueAt(), a = state.launcher.angle, tall = upright(), C = Math.cos(a), S = Math.sin(a), back = launcher.size.long + R, points = [[c.x - C * back, c.y - S * back, 0.14], [c.x - C * back + S * 0.12, c.y - S * back - C * 0.12, 0], [c.x, c.y, 0.06], [HX * 0.97, HY * 0.96, 0.04], [HX * 0.97, -HY * 0.96, 0.04], [HX * 0.2, HY * 0.96, 0.04], [HX * 0.2, -HY * 0.96, 0.04]];
    return stand({ turn: tall ? across(a) : a + 0.6, lean: (tall ? 54 : 27) * RAD, points, least: 0.8 }, lens()); // (upright: the table's long side stands upright, as in the view after it)
  }
  // the lit sign comes back when all of it is in the open part of the picture, not as a box cut off by the upper edge; or, on a screen too small for that, when the camera has arrived
  const spot = new THREE.Vector3(), signFits = () => {
    if (ctx.phase === 'done' && view.wanted.every((v, i) => Math.abs(near(v - view.now[i])) < 0.02)) return true;
    const { half, deep, low, high } = BUILD.sign, r = open(); for (let i = 0; i < 8; i++) { spot.set(i & 1 ? half : -half, i & 2 ? high : low, i & 4 ? deep : -deep).project(camera); const x = (spot.x + 1) / 2 * ctx.width, y = (1 - spot.y) / 2 * ctx.height; if (spot.z > 1 || x < r.x || x > r.x + r.width || y < r.y || y > r.y + r.height) return false; } return true;
  };
  // the two pictures of version B: a place, what it looks at, how wide (degrees); a phone sees the same from further away, with what counts in the free band
  // (the result is seen from the end of the table that is nearer to where the camera is: the same picture from there)
  function coverView(which) { const c = COVERS[which][ctx.width / ctx.height < 0.8 ? 'tall' : 'wide'], one = pose(c); if (which !== 'end') return one; const turned = ([x, y, z]) => [-x, y, -z], two = pose({ ...c, from: turned(c.from), to: turned(c.to) }); if (!endAt) endAt = Math.abs(near(turnOf(one) - facing())) <= Math.abs(near(turnOf(two) - facing())) ? 1 : 2; return endAt === 1 ? one : two; }
  // Start, and Play again: the camera is behind the launcher at once and goes the last half metre straight ahead (the picture comes up out of the dark meanwhile: pool-hud.js)
  function arrive() { frameUp({ cut: true }); if (ctx.reducedMotion || !view.now) return; const to = view.wanted, from = to.slice(); from[3] += Math.log(1 + 0.55 / Math.exp(to[3])); view.set(from, { cut: true }); view.set(to, { speed: 1.9 }); }
  // The ball that ends the rack, seen from low over the cloth behind it, on its way into the pocket. Looked at from the side it runs from, or as near to that as the launcher and the time left for the way there allow.
  function finaleView({ pocket, way, drop }) {
    const p = POCKETS[pocket], last = way.findLast(([t, x, y]) => Math.hypot(x - p.x, y - p.y) > 0.3) || way[0], to = Math.atan2(p.y - last[2], p.x - last[1]), tall = upright(), c = state.launcher, C = Math.cos(c.angle), S = Math.sin(c.angle), side = [-Math.sin(to), Math.cos(to)], b = [p.x - 0.26 * Math.cos(to), p.y - 0.26 * Math.sin(to)];
    const points = [[b[0], b[1], 0.06], [b[0], b[1], 0], [p.x + 0.09 * p.ox, p.y + 0.09 * p.oy, 0.05], [p.x + 0.17 * side[0], p.y + 0.17 * side[1], 0], [p.x - 0.17 * side[0], p.y - 0.17 * side[1], 0]]; let best = null, least = Infinity;
    for (const lean of tall ? [24, 34, 46] : [17, 26, 40]) for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const turn = to + off, one = stand({ turn, lean: lean * RAD, points, least: 0.55 }, lens()), far = Math.exp(one[3]), at = [one[0] - Math.cos(turn) * Math.cos(lean * RAD) * far, -one[2] - Math.sin(turn) * Math.cos(lean * RAD) * far]; let wall = 0; // (the launcher lies from the cue's front end half a metre back)
      if (lean < 40) for (let i = 0; i <= 6; i++) for (let k = 0; k <= 4; k++) { const x = c.x - C * i * 0.085, y = c.y - S * i * 0.085, u = k / 4, d = Math.hypot(at[0] + (p.x - at[0]) * u - x, at[1] + (p.y - at[1]) * u - y); wall = Math.max(wall, 1 - d / (0.17 + 0.1 * (1 - u))); }
      const swing = Math.abs(near(turn - facing())), cost = 0.55 * Math.abs(off) + 0.02 * (lean - 17) + 4 * Math.max(0, wall) + 0.35 * swing + 2 * Math.max(0, swing - 1.1 * Math.max(1.2, drop)); if (cost < least) { least = cost; best = one; }
    } return best;
  }
  function frameUp({ cut = false, speed = 4 } = {}) {
    if (!state || away()) return; let next; look();
    if (ctx.phase === 'start') next = coverView('start'); else if (state.over) next = coverView('end'); else if (placing) next = whole(facing(), 66 * RAD); else if (watch) next = watch; else next = stance.at(aimed());
    riding = !state.over && ctx.phase !== 'start' && !placing && !watch; turned = line?.aim; view.set(next, { cut: cut || ctx.reducedMotion, speed });
  }
  // The shot from higher up, from the side the visitor already stands on: all that will move, and the whole table where the screen has room for it. ways: where the balls go.
  // On an upright screen the table is turned until its long side stands upright, wherever that shows it clearly larger.
  function watchView(now, ways) {
    const tall = free().height > free().width * 0.7, to = tall ? Math.round(now / (Math.PI / 2)) * Math.PI / 2 : across(now), half = lookOn(now + near(to - now) * (tall ? 0.5 : 0.35), ways, tall); if (!tall) return half; const full = lookOn(across(now), ways, tall); return full[3] < half[3] - 0.08 ? full : half;
  }
  function lookOn(turned, ways, tall) {
    const lean = (tall ? 54 : 41) * RAD, table = CORNERS.map(([x, y]) => [x * 0.97, y * 0.96, 0.03]);
    for (const b of state.balls) if (inPlay(b)) table.push([b.x, b.y, 0.05]); if (practice() && LESSONS[state.lesson].ring) { const r = LESSONS[state.lesson].ring; ways = ways && [...ways, [r.x + r.r, r.y, 0], [r.x - r.r, r.y, 0]]; } const all = clear({ turn: turned, lean, points: table }, table); if (!ways?.length || !(tall || practice())) return all;
    const close = clear({ turn: turned, lean, points: ways, least: 1.15 }, ways); return close[3] < all[3] - 0.12 ? close : all;
  }

  /* ---------- the aiming line ---------- */
  let line = null, lineKey = '';
  function look() { if (state.phase === 'roll' || state.phase === 'next' || state.phase === 'over') return; const c = cueAt(), key = `${state.shot}|${dial.aim.toFixed(6)}|${dial.tip.map((v) => v.toFixed(3))}|${dial.power.toFixed(3)}|${c.x.toFixed(5)}|${c.y.toFixed(5)}`; if (key === lineKey) return; lineKey = key; line = core.sight(state, { aim: dial.aim, tip: dial.tip, power: dial.power }); }

  const tryOf = (now) => clamp(now.phase === 'next' || now.over ? now.tries : now.tries + 1, 1, 3);
  const who = (turn, short = false) => (state.rival === 'two' ? (short ? `P${turn + 1}` : `Player ${turn + 1}`) : turn === 0 ? (short ? 'YOU' : 'You') : short ? 'CPU' : 'Computer');
  
  /* ---------- when something happens ---------- */
  const { hit, inPocket } = sounds.table({ camera, pockets: POCKETS, step: core.STEP }), ballOf = (now, id) => now.balls.find((b) => b.id === id); // (which take is heard, how loud, how bright and how many of a rattle: pool-sound.js)
  let grouped = -1; const mine = () => state.rival === 'two' || state.turn === 0;
  function react(e) {
    if (e.type === 'ball') return e.speed < 0.04 ? null : hit('ball', e, e);
    if (e.type === 'cushion') return e.speed > 0.1 ? hit('cushion', e, ballOf(state, e.ball)) : null;
    if (e.type === 'strike') return { ...hit('tip', { ...e, speed: speedOf(e.power) }, state.balls[0]), ...(e.slipped && !practice() && { flash: 'The tip slipped', tone: 'miss', seconds: 1.8 }) };
    if (finale && e.ball === finale.ball && (e.type === 'pot' || e.type === 'down')) return hit(e.type === 'pot' ? 'brush' : 'sunk', { at: e.at, speed: 1 }, POCKETS[e.pocket]); if (e.type === 'pot') return inPocket(state, e); if (e.type === 'release') { hud.flash(''); return null; } // (what was said before the shot is over; the launcher itself is not heard, neither here nor while it loads)
    if (e.type === 'groups') { grouped = state.shot; return { flash: `${who(state.turn)}: ${e.own}`, seconds: 1.8 }; }
    if (e.type === 'note') { if (practice()) return e.good ? { sound: 'good', flash: state.note.text, tone: 'good' } : { sound: 'miss', flash: state.note.text, tone: 'miss', seconds: 2.6 }; return core.WORDS[e.code] ? { sound: 'miss', flash: core.WORDS[e.code], tone: 'miss', seconds: 1.9 } : e.good && mine() ? { sound: 'good', rate: 1 + 0.12 * Math.min(4, state.run), ...(grouped !== state.shot && { flash: state.run && state.note.text === 'In' ? `${state.run + 1} in a row` : state.note.text, tone: 'good', seconds: 1.4 }) } : e.code === 'spotted' ? { flash: state.note.text } : null; }
    if (e.type === 'turn') { const mine = state.rival === 'two' || e.turn === 0; if (e.keep) return null; const warn = state.mode === 'nine' && e.fouls === 2 ? 'Two fouls. Third loses' : ''; const flash = warn || (e.hand && mine ? (state.rival === 'two' ? `${who(e.turn)}: place ball` : 'Place the cue ball') : ''); return flash ? { flash, seconds: 1.5 } : null; }
    if (e.type === 'over' && !practice()) { const good = state.rival === 'two' || e.winner === 0; return { sound: good ? 'good' : 'miss', flash: state.rival === 'two' ? `${who(e.winner)} wins` : good ? 'You win' : 'Computer wins', tone: good ? 'good' : 'miss' }; }
    if (e.type === 'lay') return { flash: GOALS[LESSONS[e.lesson].key], seconds: 3 };
    return null;
  }

  // two short instructions, each once: how to aim, and with the next shot what the dot on the cue ball's face is for
  let told = 0, toldAt = -1, spun = false; const hint = () => { if (told > 1 || !live() || fixed() || state.shot === toldAt || state.inHand && state.shot) return; toldAt = state.shot; if (told++) { if (!spun) hud.flash('Move the dot for spin', { seconds: 2.8 }); } else hud.flash('Drag to aim', { seconds: 2.4 }); };

  /* ---------- once a frame ---------- */
  const shown = new Map(); let rolled = 0, calm = 0, steps = -1, lampOn = 1, phaseWas = '';
  const beside = (b) => { if (!line) return true; const C = Math.cos(line.aim), S = Math.sin(line.aim), x = b.x - line.from[0], y = b.y - line.from[1], along = x * C + y * S; return along < -2.7 * R || Math.abs(x * S - y * C) > 2.7 * R || along > Math.hypot(line.to[0] - line.from[0], line.to[1] - line.from[1]) + 2.7 * R; }; // (nothing is drawn on the cloth round a ball the line comes to or passes close by)
  const cover = core.create({ seed: 1, options: { mode: 'eight' } }); let jump = false; // the picture on the start screen is that of the break, also when the practice is chosen (its first shot lies elsewhere on the table)
  function begin(next) { // a new shot is laid out: whoever's it is
    state = next; shot = state.shot; lineKey = ''; if (!next.over) { finale = null; endAt = 0; } seek = null; skipping = false; asked = 0; take(); aiming = setting = null; placing = human() && state.inHand && !state.breaking; watch = human() ? null : watchView(view.now ? facing() : state.aim); look();
  }
  function viewOf(now) { const out = new Array(3 * MOST).fill(0), l = now.launcher; for (const b of now.balls) { out[3 * b.id] = b.x; out[3 * b.id + 1] = b.y; out[3 * b.id + 2] = b.z; } out.push(l.x, l.y, l.side, l.up, l.rack, l.cue, l.lift, l.clear, l.angle); return out; }
  let coverAt = null;
  // where the balls that are down lie in their bag: the first at the bottom, the next against it
  const NEST = [[0.018, 0, -0.118], [-0.024, 0.02, -0.104], [-0.002, -0.026, -0.072]];
  // Behind the result the table lives on: what still rolls comes to rest, the balls are taken up, a new rack is laid down and the launcher plays it by itself, softly and for no points. Where it would have to stand close to the camera the next rack is laid.
  let encore = null; const LIFT = 0.42, LAID = 2;
  function playOn(now, dt, phase) {
    if (phase !== 'done' || ctx.reducedMotion) { encore = null; return null; } const next = (seed, old) => ({ state: core.create({ seed, options: { mode: 'nine', rival: 'two' } }), hands: [core.bot(0.97), core.bot(0.9)], seed, old, t: 0, left: 0 });
    if (!encore) { if (time - ended > 3.4 && !now.balls.some(moving)) encore = next((now.seed * 31 + 11) >>> 0, now); return null; }
    const one = encore, s = one.state; one.t += dt; if (one.t < LAID) return one; one.left = Math.min(0.1, one.left + dt); const cue = (one) => audio.cue(one.sound, { ...one, gain: 0.3 });
    while (one.left >= core.STEP) { one.left -= core.STEP; core.step(s, one.hands[s.turn](s)); for (const e of s.events) if (e.type === 'ball') { if (e.speed > 0.1) cue(hit('ball', e, e)); } else if (e.type === 'cushion') { if (e.speed > 0.2) cue(hit('cushion', e, ballOf(s, e.ball))); } else if (e.type === 'pot') cue(inPocket(s, e)); else if (e.type === 'strike') cue(hit('tip', { ...e, speed: speedOf(e.power) }, s.balls[0]));
      if (s.over ? !s.balls.some(moving) : s.phase === 'set' && !s.breaking && s.balls[0].x * (endAt === 2 ? -1 : 1) > 0.2) { encore = next((one.seed * 31 + 11) >>> 0, s); return one; } } return one;
  }
  const inAir = (one) => (one.t < LIFT ? () => 0.6 * ease(one.t / LIFT / 2) * 2 : (i) => { const u = (one.t - LIFT - 0.055 * i) / 0.4; return u <= 0 ? null : 0.32 * (1 - ease(u)); }); // how high over its place a ball is while the racks change; null: not there yet
  function drawBalls(state, k, air = null) {
    const bags = [0, 0, 0, 0, 0, 0]; for (let id = 0; id < MOST; id++) { const b = state.balls.find((x) => x.id === id); if (!b || b.mode === 7) { balls.set(id, 0, 0, 0, null, false); shown.delete(id); continue; }
      const up = air ? air(id) : 0; if (up === null || (up && b.mode > 4)) { balls.set(id, 0, 0, 0, null, false); shown.delete(id); continue; } if (b.mode === 6 || b.mode === 5) { const n = bags[b.pocket]++, p = POCKETS[b.pocket], s = NEST[Math.min(n, 2)], fall = b.mode === 5 ? 0 : (shown.get(id) ?? (shown.set(id, time), time)), u = b.mode === 5 ? 0 : ease((time - fall) / 0.16); const x = mix(b.x, p.x + s[0], u), y = mix(b.y, p.y + s[1], u), z = b.mode === 5 ? Math.max(b.z, s[2]) : mix(Math.max(b.z, s[2]), s[2], u); balls.set(id, x, y, z, b.q, n < 3 && !(id === 0 && b.mode === 6 && time - fall > 0.7)); continue; }
      shown.delete(id); balls.set(id, k[3 * id], k[3 * id + 1], k[3 * id + 2] + up, b.q); }
    balls.done();
  }

  const LINE = 'Aim, pick where the tip meets the ball, shoot.', game = (value, label, line = LINE) => ({ value, label, sign: undefined, line });
  return {
    core, get film() { return snooker?.shown ? null : FILM; }, // (goes with the table that is seen, not with the mode that was chosen: the change happens in the dark)
    music: { heat: (now) => (now.mode === 'practice' ? 0.4 : now.breaking ? 0.2 : Math.min(1, 0.35 + 0.2 * (now.run ?? now.pots ?? 0))) }, // (the break quietly, then more with every ball of a row, or of a break in snooker: the same band plays in all four games)
    modes: [game('eight', '8-Ball'), game('nine', '9-Ball'), { value: 'snooker', label: 'Snooker', line: 'Red, colour, red, colour. Most points win.' }, { value: 'practice', label: 'Practice', line: 'Six set shots: stop it, roll it on, draw it back.', setting: null }].map((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))),
    setting: { name: 'rival', label: 'Opponent', options: [{ value: 'computer', label: 'Against the computer' }, { value: 'two', label: 'Two players' }], value: 'computer' },
    options: (mode) => ({ mode }),
    // Snooker has a table, a place and rules of its own: the picture goes dark, they are loaded (once, and only for whoever chooses it), and it opens in the theatre. What it brings stands in its mode and wins over what is here.
    async mode(value, before) {
      const here = this.modes.find((one) => one.value === value), from = this.modes.find((one) => one.value === before);
      if (value === 'snooker') {
        const [make] = await Promise.all([snooker || import('./snooker-game.js'), skin.turning(value)]); snooker ||= await make.makeSnooker({ ctx, launcher, sounds }); hud.flash(''); sounds.roll.set({ speed: 0 });
        snooker.open(); Object.assign(here, snooker.mode); if (ctx.view === 'stage') await snooker.warm();
      } else if (away()) {
        const { draw, render } = from; Object.assign(here, { draw, render }); await skin.turning(value, 320); delete here.draw; delete here.render; delete from.draw; delete from.render; // (until it is dark one still sees the theatre, and at the next visit the pool table)
        snooker.close(); Object.assign(skin.hands, HANDS); camera.fov = LENS; camera.near = 0.04; camera.far = 30; camera.updateProjectionMatrix(); state = null; view.set(coverView('start'), { cut: true });
      }
    },
    countdown: false, linger: 1.7, runOn: true, // (the balls that still roll come to rest behind the result)
    demo: { skill: 0.93, words: 'Autopilot playing' },
    input(now) {
      if (now.over) return {}; if (now.shot !== shot || now !== state) begin(now);
      if (skipping) return { skip: true }; if (!human()) { const ask = foe(now); return { ...ask, shoot: ask?.shoot && now.phase === 'aim' && now.clock > 0.75 }; }
      if (placing) mineNow = true; if (placing) return { aim: dial.aim, tip: dial.tip, power: dial.power, place: dial.place, shoot: false };
      mineNow = true; dial.shoot = asked > 0; if (now.phase === 'aim' || now.phase === 'set') asked -= core.STEP; else asked = 0; return dial;
    },
    // the interpolated numbers: the balls' places, then the launcher
    view: viewOf,
    angles: [3 * MOST + 8],
    enter() { },
    again() { foe = core.rival(); shot = -1; zoom = 0; watch = null; state = ctx.runner.state; begin(state); placing = false; arrive(); },
    resize(w, h, { cut }) { if (watch) watch = watchView(facing(), played); frameUp({ cut, speed: 5 }); },
    update(dt) {
      if (!state || !live()) return; seeking(dt); const axis = input.axis('ArrowLeft', 'ArrowRight');
      if (axis && !placing) { rolled += dt; turn(axis * dt * (26 + 420 * ease((rolled - 0.35) / 1.4))); const fast = axis * dt * 1.15 * ease((rolled - 0.9) / 2); if (fast && live() && !fixed()) { seek = null; dial.aim = near(dial.aim - fast); skin.roll(fast * 260); } } else rolled = 0; // (first as fine as the shot asks, after a second round the table: half a turn in five seconds)
      const more = input.axis('ArrowDown', 'ArrowUp'); if (more && !placing) dial.power = clamp(dial.power + more * dt / 1.8, 0, 1);
      const x = input.axis('KeyA', 'KeyD'), y = input.axis('KeyS', 'KeyW'); if ((x || y) && !placing) { const t = dial.tip, k = 0.65 * dt, n = [t[0] + x * k, t[1] + y * k], r = Math.hypot(...n), s = r > CUE.widest ? CUE.widest / r : 1; dial.tip = [n[0] * s, n[1] * s]; spun = true; }
      if (placing) { const p = input.axis('ArrowLeft', 'ArrowRight'), q = input.axis('ArrowDown', 'ArrowUp'); if (p || q) { const c = cueAt(), a = facing(), k = 0.55 * dt, from = dial.place || [c.x, c.y]; dial.place = [clamp(from[0] + (q * Math.cos(a) + p * Math.sin(a)) * k, -HX, HX), clamp(from[1] + (q * Math.sin(a) - p * Math.cos(a)) * k, -HY, HY)]; } }
    },
    draw({ view: k, state: now, events, dt, phase }) {
      if (!now || now.mode === 'snooker') return; time += dt; sounds.tick(); const driven = now.shot !== shot || now !== state; if (driven) begin(now);
      const mine = live(), b = 3 * MOST, still = phase === 'start', front = still && practice(); if (front) k = coverAt ||= viewOf(cover); const ready = now.phase === 'set' || now.phase === 'aim';
      if (ready && !mineNow && phase !== 'paused' && (Math.abs(near(now.aim - dial.aim)) > 1e-6 || Math.abs(now.power - dial.power) > 1e-6 || now.tip[0] !== dial.tip[0] || now.tip[1] !== dial.tip[1]) && !(live() && ctx.runner.steps === steps)) take(); // the autopilot or the computer turns the dials
      if (ctx.runner.steps !== steps) { if (!mineNow && live() && !driven) placing = false; steps = ctx.runner.steps; mineNow = false; } if (!ready) placing = false; look();
      skin.show(skin.tell(now, { tip: ready ? dial.tip : now.tip, power: ready ? dial.power : now.power, aim: dial.aim, placing, live: mine, fixed: fixed(), cover: ready && !placing && human() ? line?.cover : null, skip: phase === 'running' && core.slow(now) }));
      if (skipping && now.phase !== 'roll') { skipping = false; deaf = time + 0.45; asked = 0; skin.blink(); view.set(view.wanted, { cut: true }); } // (what still rolled lies at rest: a short dark, and one sees it so)
      for (const e of events) {
        if (e.type === 'over') { ended = time; frameUp({ speed: 1.15 }); }
        if (e.type === 'release') { const far = [], box = [HX, -HX, HY, -HY]; playOut(now.balls, { aim: now.aim, tip: now.tip, power: now.power }, { slice: 1 / 15, watch: (all) => { for (const o of all) if (moving(o) && o.mode < 5) { if (o.x < box[0]) { box[0] = o.x; far[0] = [o.x, o.y, 0.05]; } if (o.x > box[1]) { box[1] = o.x; far[1] = [o.x, o.y, 0.05]; } if (o.y < box[2]) { box[2] = o.y; far[2] = [o.x, o.y, 0.05]; } if (o.y > box[3]) { box[3] = o.y; far[3] = [o.x, o.y, 0.05]; } } return false; } }); calm = now.breaking ? 1.62 : narrow() ? 0.12 : 0.42; watch = null; later = far.filter(Boolean); const end = core.ahead(now); finale = end && { ...end, from: time, gone: end.drop < 1.35 }; } // (gone: the camera is on its way there, or stays behind the launcher because that ball falls at once)
        if (e.type === 'strike' && now.breaking) { watch = breakView(); frameUp({ speed: narrow() ? 2.2 : 3.4 }); } // (now, not at the release: the dials are gone and the picture is all of the table's)
        if (e.type === 'strike' && !ctx.reducedMotion) pulses.push({ x: now.balls[0].x, y: now.balls[0].y, t: 0, long: 0.3, from: 0.6 * R, to: 2.2 * R, wide: 0.004, c: lines.IVORY, a: 0.3 });
        if (e.type === 'pot') { const p = POCKETS[now.balls.find((o) => o.id === e.ball).pocket]; if (p) pulses.push({ x: p.x, y: p.y, t: 0, long: 0.55, from: p.hole, to: p.hole * 2.3, wide: 0.006, c: e.ball ? lines.AMBER : lines.RED, a: 0.95 }); }
        if (e.type === 'turn' || e.type === 'lay') frameUp({ speed: placing ? 3.4 : 3 });
      }
      // The shot that ends the rack: in good time the camera is on its way down to the pocket, in one long move, there when the ball is; nothing else moves it until the result is in.
      const left = finale ? finale.from + finale.drop - time : Infinity, lead = narrow() ? 1.9 : 1.6; if (finale && !finale.gone && now.phase === 'roll' && left < lead) { finale.gone = true; calm = 0; watch = finaleView(finale); frameUp({ speed: 2.5 / clamp(left + 0.25, 1.1, 2) }); }
      if (calm > 0 && now.phase === 'roll' && !finale?.gone && left > lead + 1.1) { calm -= dt; if (calm <= 0) { played = later; watch = watchView(facing(), later); frameUp({ speed: narrow() ? 2.1 : 2.3 }); } } // (a small picture shows less round the launcher: the camera goes up sooner. When the last ball falls soon the camera waits behind the launcher for that)
      if (ready && phase === 'running' && now.clock > 0.5) hint();
      if (phase !== phaseWas) { jump = ['start', 'done', 'attract'].includes(phaseWas) && phase !== 'start' && phase !== 'done'; phaseWas = phase; if (phase === 'start') frameUp({ cut: true }); }
      if (state.over && phase !== 'start' && !ctx.reducedMotion && time - ended > 1.2) { const to = coverView('end'), t = time - ended - 1.2, by = ease(t / 6); to[4] += 0.085 * by * Math.sin(t * 0.21); to[5] += 0.02 * by * Math.sin(t * 0.13); view.set(to, { speed: 1.15 }); } // (the result: the camera never quite stands still)
      if (ready && !aiming && !setting && !pinch) { const key = placing ? 'placing' : `${now.shot}|${phase === 'start' ? 0 : 1}|${human() ? '' : `${dial.aim.toFixed(3)}|${line?.ball}`}`; if (key !== framed) { framed = key; if (jump && phase !== 'start' && human()) { jump = false; arrive(); } else { if (!human() && phase === 'running') { if (stood[0] !== now.shot) stood = [now.shot, facing()]; watch = watchView(stood[1], shotPoints()); } frameUp({ speed: 3.6, cut: phase === 'start' || jump }); jump = false; } } }
      const down = human() && !placing && phase !== 'start' && (ready || now.phase === 'pull' || now.phase === 'stroke'); stance.rise(zoom, ctx.reducedMotion ? 9 : dt);
      if (riding && down && line) { if (handed && Math.abs(near(line.aim - turned)) > 0.12) frameUp({ speed: 3.6 }); else stance.follow(aimed(), ctx.reducedMotion ? 9 : dt); turned = line.aim; } handed = false; // (whoever turns the aim turns the room; when the autopilot lays another aim the camera walks there)
      view.update(Math.min(dt, 0.05)); stance.glass(now.balls[0], down ? 1 : 0, dt, ctx.renderer);
      { const p = camera.position, over = p.y - 1.02, far = Math.hypot(p.x, p.z), hides = p.y > 0.85 && !((state.over || phase === 'start') && (over <= 0 || far * 1.02 / over > 1.75 + far * 0.1) && signFits()); lampOn = ctx.reducedMotion || !view.moved ? (hides ? 0 : 1) : clamp(lampOn + (hides ? -dt / 0.25 : dt / 0.5), 0, 1); table.showLamp(lampOn); }

      const on = playOn(now, dt, phase); let table2 = front ? cover : now, air = null, away = placing ? 1 : k[b + 7]; if (on) { table2 = on.t < LIFT ? on.old : on.state; k = viewOf(table2); if (on.t < LAID) air = inAir(on); away = on.t < LAID ? 1 - ease((on.t - LAID + 0.6) / 0.55) : k[b + 7]; if (on.t < LIFT) away = 1; }
      drawBalls(table2, k, air); const motorOn = ['roll', 'over'].includes(table2.phase) && table2.since > TIMES.wait && table2.since < TIMES.ready;
      launcher.pose({ x: k[b], y: k[b + 1], side: k[b + 2], up: k[b + 3], rack: k[b + 4], cue: k[b + 5], lift: k[b + 6], clear: away, angle: riding && ready && human() && !on ? dial.aim : k[b + 8], running: motorOn }, table2.balls, dt); for (const s of table.lights) { s.shadow.autoUpdate = false; s.shadow.intensity = 1 - ease(away / 0.8); if (launcher.moved) s.shadow.needsUpdate = true; } launcher.shaded = table.lights[0].shadow.needsUpdate;
      let fast = 0; for (const o of table2.balls) if (o.mode === 2 || o.mode === 3) fast += Math.hypot(o.vx, o.vy); sounds.roll.set({ speed: ['roll', 'over'].includes(table2.phase) ? Math.min(5, fast) * (on ? 0.4 : 1) : 0 });

      lines.begin(mppAt, flatAt); const c = now.balls[0];
      if (still || on) { lines.done(); return; }
      if (practice() && LESSONS[now.lesson].ring && now.phase !== 'over') { const r = LESSONS[now.lesson].ring; lines.target(r.x, r.y, r.r, now.note?.good); }
      if (ready && now.kitchen && (placing || setting)) lines.line(); // (how far the cue ball may go)
      if (ready && !practice() && now.may.length <= 7 && !now.breaking) for (const id of now.may) { const o = now.balls.find((x) => x.id === id); if (o && inPlay(o) && (placing || beside(o))) lines.mark(o.x, o.y, now.may.length === 1 ? 1.25 : 0.75); }
      const show = ready && !placing ? ease(now.phase === 'set' ? (now.clock - 0.2) / 0.4 : 1) : now.phase === 'pull' || now.phase === 'stroke' ? 1 : 0; if (show > 0 && line && human()) { /* (the computer keeps its aim to itself) */ lines.aim(line, show); }
      if (placing || (setting && now.inHand)) lines.grip(c.x, c.y, !!setting);
      for (let i = pulses.length - 1; i >= 0; i--) { const q = pulses[i]; q.t += dt; const u = q.t / q.long, e = 1 - (1 - u) ** 2; if (u >= 1) pulses.splice(i, 1); else lines.ring(q.x, q.y, q.from + (q.to - q.from) * e, q.wide * (1 - u) + 0.0008, q.c, q.a * (1 - u)); } lines.done();

    },
    display(now) {
      if (now.mode === 'practice') return { big: now.score, up: `SHOT ${now.lesson + 1}`, down: `TRY ${tryOf(now)}`, label: `Shot ${now.lesson + 1} of 6, try ${tryOf(now)}, ${now.score} points` };
      const name = who(now.turn, true); if (now.mode === 'nine') { const n = now.may[0] ?? 9; return { big: name, up: 'HIT', down: `THE ${n}`, label: `${who(now.turn)}: hit the ${n} first` }; }
      const own = now.groups[now.turn], left = own ? core.left(now.balls, own) : 0; return own ? { big: name, up: left ? own.toUpperCase() : 'THE 8', down: left ? `${left} LEFT` : 'IS LEFT', label: `${who(now.turn)}: ${own}, ${left} left` } : { big: name, up: now.breaking ? 'BREAK' : 'ANY', down: now.breaking ? '' : 'BALL', label: `${who(now.turn)}: ${now.breaking ? 'break' : 'the table is open'}` };
    },
    react,
    outcome(result) { if (result.mode === 'practice') return { text: result.line }; const name = result.winner === 0 ? (state.rival === 'two' ? 'Player 1 wins.' : 'You win.') : state.rival === 'two' ? 'Player 2 wins.' : 'The computer wins.'; return { text: `${name} ${result.line}`, word: state.rival === 'two' ? `PLAYER ${result.winner + 1}` : 'CPU WINS' }; },
    dispose() { },
  };
}
