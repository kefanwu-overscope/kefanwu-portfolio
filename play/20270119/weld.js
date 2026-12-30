// TIG Master: the scene and the hands of the TIG weld. The rules are weld-core.js; what is invented and what is chosen: tools/studio-play-20270119/weld.md.
import * as core from './weld-core.js';
import { UNIT, OPEN, alongX, corner } from './weld-place.js';
import { CSS, createHands, beadOf } from './weld-controls.js';
import { createHeat } from './weld-shade.js';
import { createWork } from './weld-work.js';
import { loadSurfaces } from './light-surface.js';
import { createTools } from './weld-tools.js';
import { createBooth, TURN } from './weld-booth.js';
import { loadHall } from './light-hall.js';
import { floorTouch } from './light-touch.js';
import { createRing } from './weld-ring.js';
import { makeSounds } from './weld-sound.js';

const { SEAM, DESK, PHONE } = core, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (k) => k * k * (3 - 2 * k), share = (a, b, k) => a + (b - a) * k;
// What the picture says while something is wrong. The rules give the reason, these are its words (four at most).
// Three ways to play have three ways to say how: [mouse, keys, thumbs].
const SAY = Object.freeze({ wait: 'Let the ring fill', go: 'Move left', cold: ['Too cold: wheel up', 'Too cold: press W', 'Too cold: slide up'], hot: ['Too hot: wheel down', 'Too hot: press S', 'Too hot: slide down'], feed: ['Click: more rod', 'Space: more rod', 'Tap Rod'], heap: 'Less rod', side: 'Back to the joint', fast: 'Slower', slow: 'Move on', touch: 'Touched: less rod', hole: 'Move past the hole', end: 'Fill the end',
  strike: ['Click to start welding', 'Space starts the arc', 'Hold the torch'], tap: ['Click now', 'Press Space now', 'Tap Rod now'], next: ['Move left', 'Hold left arrow', 'Slide left'] }); // (the arrowheads on the plate show where to)
const GONE = 0.85; // s: until the frame's Go has left the middle of the picture; the first instruction comes after it
// The light. LIT: with the arc out, the lamps of the hall over a bright bench; DARK: what is left of each while the arc burns, which then is the light of the scene.
const LOOK = Object.freeze({ white: 1.0, contrast: 0.15, colour: 1.0, noViolet: true }), LIT = Object.freeze({ key: 2.3, sky: 0.7, room: 1.45, bead: 0.54 }), DARK = Object.freeze({ key: 0.50, sky: 0.46, room: 0.21, hall: 0.36, bead: 0.70 });
const LAMPS = [{ at: [-6, 9, -6], size: [12, 1.3], light: 11 }, { at: [5, 9, -11], size: [12, 1.1], light: 9 }]; // (two long lamps over the bench: brushed steel shows them as soft streaks)
const TEETH = 40, LESSON = 3; // the first coins are led by the hand: fill, tap, move on
const READ = 0.7, LATE = 15; // s: a word stands at least this long, or nobody can read it (what is urgent does not wait); the time stands beside the score only when it is nearly gone
const ROWS = Object.freeze({ 5: 'Five in a row', 10: 'Ten in a row', 15: 'Fifteen in a row', 20: 'Twenty in a row', 24: 'Perfect hands' }), CLIMB = Object.freeze([0, 2, 4, 7, 9]); // (the coins' sound climbs a scale of five notes)
// The mouse: the torch goes with the hand's movement and never with the pointer's place, so a still hand is a still torch. What is left of the seam is laid over the way that is left to the hand.
const MOUSE = Object.freeze({ edge: 0.05, spare: 1.4, slow: 0.12, quick: 0.45, across: 0.010 }), COLDEST = 0.05; // edge: share of the picture left free on the left; spare: some more than the seam, for what the rings hold back; slow, quick: mm/px at least and at most; across: mm/px; the slider's lowest: the arc still burns
const DROP = 0.55, TACKS = Object.freeze([[0.85, 2.4], [1.55, SEAM - 2.4]]); // the tab comes down and gets its two tacks while 3, 2, 1 runs: seconds, place

export async function create(ctx) {
  const { THREE, hud, input } = ctx, { scene, camera } = ctx.stage;
  const [file, hall, [brushed]] = await Promise.all([ctx.models.file('steering-machines-20261221/weld.glb.gz'), loadHall(ctx, 'weld', { half: true }), loadSurfaces(ctx, ['steel-brushed'])]); ctx.progress(0.7); camera.far = 900; camera.updateProjectionMatrix(); // (the hall stands 27 units a metre away)
  const light = ctx.stage.light({ radius: 11, center: [1, 0, 3], from: [-3.2, 7, 5.2], key: LIT.key, fill: 0, hemisphere: LIT.sky }), heat = createHeat(ctx.own), U = heat.uniforms;
  const ring = createRing({ own: ctx.own }), work = createWork({ own: ctx.own, uniforms: U }), booth = createBooth({ own: ctx.own, hall, film: LOOK }), touch = floorTouch({ renderer: ctx.renderer, own: ctx.own, box: [-15, -9, 15, 23], y: booth.top, reach: 5, things: [work.plate, work.tab, work.second, ...booth.blocks], size: ctx.lowTier ? 384 : 640, dark: 0.92 }), tools = createTools({ own: ctx.own, uniforms: U, file }), sounds = makeSounds(ctx.audio);
  for (const one of [work.bead, work.pool]) one.material.envMap = scene.environment; scene.environment = hall.mirror({ turn: TURN, calm: 0.7, lamps: LAMPS }); // (the bead keeps the project pages' light, in which it was made: its ripples need the edges of those lamps, and it stays the brightest metal; everything else mirrors the hall)
  // real brushed steel: grain and shine from a picture of brushed steel, on the colour the steel has (one look at it, not two: a brushed grain shows no repeat)
  const steel = { space: 'own', unit: 245.7, share: 0, keepRough: true, far: 1, once: true }; for (const [one, more] of [...[work.plate, work.tab, work.second].map((one) => [one, { size: ctx.lowTier ? 0.05 : 0.085, bump: 1.5 }]), [booth.bench, { size: 0.22, turn: 90, bump: 1.3 }]]) brushed.dress(one.material, { ...steel, ...more });
  light.fill.visible = false; touch.wear(booth.bench.material, { sun: 0.5 }); const turn = new THREE.Group(); turn.add(work.group); scene.add(turn, booth.group, tools.group, ring.group); ctx.progress(0.9);

  /* ---------- the hands ---------- */
  hud.style(CSS); hud.keys([[['Mouse', '\u2190'], 'Torch'], [['W', 'S'], 'Current'], [['Space'], 'Rod']]);
  // Current is the ring on a computer and a fader on a phone (names.js). Its own word is said here, never beside another one.
  const current = hud.slider({ label: 'Current', slot: 'left', vertical: true, min: 0, max: 1, step: 0.01, value: core.DEFAULT_CURRENT, band: [0.5, 0.7], good: '', hint: 'W S' });
  let grip = null; // a finger on the picture itself that carries the torch
  const hand = { x: core.RING_FROM, y: 0, arc: false, rod: new Set(), eat: new Set(), by: 0, gear: 0, at: null, tap: false, thumb: false, keys: false, current: core.DEFAULT_CURRENT, to: 0, rests: 0 }; // keys: the torch was last moved with an arrow key, so the help for keys is on (weld-core.js, byKeys); a nudge of the mouse takes it back until the next arrow; current, to, rests: that hand's own; thumb: the plate of the torch is held (a second finger that comes and goes on the picture does not take the arc away); by: 0 mouse, 1 keys (thumbs are known by their screen); tap: the rod was pressed since the rules last looked, however short; gear: mm a px; at: where the mouse was last
  hud.button({ label: 'Rod', slot: 'center', hold: true, main: true, hint: 'Space', silent: true, onPress: () => press(true, 'button'), onRelease: () => press(false, 'button') });
  const seam = hud.parts.bead(TEETH, 'The bead, from its end to its start'), pad = createHands({ hud, input, held: (on) => { hand.thumb = on; hand.arc = on || Boolean(grip); }, moved: (dx, dy) => carry(dx, dy) }); ctx.own(pad);
  scene.userData.hand = hand; // (a test and a film steer a real mouse by it)
  const coarse = matchMedia('(pointer: coarse)'), thumbs = () => coarse.matches;
  // Inside the ring the hand goes slower, so that the torch comes to rest there and does not slide through (chosen, for play).
  const STICKY = 0.5, STICKS = 1.1;
  function carry(dx, dy) { hand.keys = false; hand.to = 0; const s = ctx.runner?.state, slow = s?.torch.on && Math.abs(s.ring.x - hand.x) < STICKS ? STICKY : 1; hand.x = clamp(hand.x + dx * slow, 0, SEAM); hand.y = clamp(hand.y + dy, -core.REACH_Y, core.REACH_Y); }
  // With a mouse or keys the first press strikes the arc, and it stays; from then on the same press feeds the rod. On glass the torch's thumb holds the arc.
  function press(on, who) {
    if (!on) { hand.rod.delete(who); hand.eat.delete(who); return; }
    if (!hand.arc && !(who === 'button' && thumbs())) { hand.arc = true; hand.eat.add(who); return; }
    hand.rod.add(who); hand.tap = true;
  }
  // (heard at the window: a mouse that crosses a button on its way keeps the torch going)
  const slide = (event) => { if (event.pointerType === 'touch') return; const { clientX: x, clientY: y } = event, was = hand.at; hand.at = [x, y]; if (!was || !hand.arc || ctx.runner?.result || phaseNow !== 'running') return;
    if (event.buttons && event.target?.closest?.('[role="slider"]')) return; if (x !== was[0] || y !== was[1]) hand.by = 0;
    hand.gear = clamp(MOUSE.spare * (SEAM + 1 - hand.x) / Math.max(1, was[0] - MOUSE.edge * wideNow), MOUSE.slow, MOUSE.quick); carry((was[0] - x) * hand.gear, (was[1] - y) * MOUSE.across); };
  addEventListener('pointermove', slide, true); ctx.own({ dispose: () => removeEventListener('pointermove', slide, true) });
  const listen = () => {
    input.on('down', (p) => { if (p.type === 'touch') { if (!grip && p.claim('torch')) { grip = p; p.lastX = p.x; p.lastY = p.y; hand.arc = true; } return; } hand.by = 0; press(true, 'mouse'); });
    input.on('move', (p) => { if (p !== grip) return; carry((p.lastX - p.x) * PHONE.dragMm, (p.lastY - p.y) * PHONE.dragAcrossMm); p.lastX = p.x; p.lastY = p.y; });
    input.on('up', (p) => { if (p === grip) { grip = null; hand.arc = hand.thumb; } else press(false, 'mouse'); });
    input.on('key', (code) => { hand.by = 1; if (code === 'Space') press(true, 'key'); }); input.on('keyup', (code) => { if (code === 'Space') press(false, 'key'); });
    input.on('wheel', ({ notches }) => current.set(current.value - notches * DESK.wheel));
  };

  /* ---------- the camera ---------- */
  // Three views: the whole piece on its bench (stand), close to the pool (work), the finished bead (show). Each is fitted to the free part of the state it belongs to, when that state comes, and
  // not again in another: hud.free() is a different part before, during and after the game. What is already in the picture goes over softly, what is not yet is simply set.
  const views = {}, goal = {}, now = { work: 0, show: 0, eye: 4, away: 1, lift: 1 }, B = (x0, x1, y0, y1, z0, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)), C = new THREE.Vector3();
  let wide_ = true, wideNow = 1440, tall = 900, phaseNow = ''; // (asked for once a size: asking lays the page out anew)
  const fits = {
    stand: () => ctx.fit({ box: B(-4.6, 7.4, -1.6, 5.4, -1.2, 5), yaw: -24, pitch: 18, fill: 0.95 }),
    work: () => { const wide = ctx.height < 500 ? 44 : 20.6 + 28 * clamp(wideNow / ctx.height, 0.45, 1.6), high = ctx.height < 660 ? 0.8 : 1.1; return ctx.fit({ box: B(-wide * UNIT / 2, wide * UNIT / 2, -0.1, high, -0.1, high), yaw: wide_ ? 6 : -20, pitch: 34, fill: 0.98 }); }, // drawn mm of the seam in the free part: 33 on an upright phone (where it runs aslant, and so uses the height), 44 on one that lies, 66 on a screen
    show: () => ctx.fit({ box: B(-3.9, 3.9, -0.3, 1.5, -0.3, 1.5), yaw: 0, pitch: 40, fill: 0.92 }),
  };
  const seen = () => ({ stand: now.work < 1 && now.show < 1, work: now.work > 0 && now.show < 1, show: now.show > 0 });
  const frame = (cut) => {
    wideNow = ctx.width; wide_ = wideNow > ctx.height; tall = ctx.height * ctx.pixelRatio; const at = hud.state, there = seen();
    for (const name of Object.keys(fits)) if (!goal[name] || (at === 'done' ? name === 'show' : ['loading', 'start', 'attract'].includes(at) ? name !== 'show' : name === 'work')) { goal[name] = fits[name](); if (cut || !views[name] || !there[name]) views[name] = { ...goal[name] }; }
  };
  const settle = (dt) => { const k = 1 - Math.exp(-dt * 5); for (const [name, to] of Object.entries(goal)) { const v = views[name]; v.distance += (to.distance - v.distance) * k; v.shift = v.shift.map((one, i) => one + (to.shift[i] - one) * k); v.center = to.center; } };
  const look = () => {
    const w = soft(now.work), q = soft(now.show), one = (name) => share(share(views.stand[name], views.work[name], w), views.show[name], q), shift = [0, 1].map((i) => share(share(views.stand.shift[i], views.work.shift[i], w), views.show.shift[i], q));
    C.copy(views.work.center); C.x += alongX(now.eye); C.lerp(views.stand.center, 1 - w).lerp(views.show.center, q); ctx.place({ center: C.clone(), yaw: one('yaw'), pitch: one('pitch'), distance: one('distance'), shift });
  };

  /* ---------- what the picture tells ---------- */
  let wet = 0, lit = 0, flood = 0, dip = 0, warm = 0, since = 0, told = '', stood = 9, idle = 0, hold = 0, tacks = 0, spin = 0, best = 0.6, marked = 0.6, ting = 0, shake = 0, right = 0, ran = 0, cooled = 0, teeth = { list: new Array(TEETH).fill(0), share: 0 }; const V = [0, 0, 0], way = () => (thumbs() ? 2 : hand.by), word = (code) => { const w = SAY[code] || ''; return Array.isArray(w) ? w[way()] : w; };
  const tell = (text, kind = '', seconds = 1.4) => { hud.flash(text, { seconds, kind }); hold = seconds; told = '-'; stood = 9; };
  const over = (s) => s.phase === 'cool' || s.phase === 'done'; // the arc is out for good
  const advise = (s) => { // one short word while something is wrong, and none while all goes well
    if (hold > 0 || ran < GONE) return; const g = s.ring, lesson = g.coins < LESSON && ((s.cue === 'hot' && g.lit && s.pool.width < 5.7) || ['strike', 'wait', 'go', 'good', 'feed', 'slow'].includes(s.cue));
    // Too hot and too cold are answered by the current: once it stands in the green range the word is done, for the metal follows only slowly, and who went on until the word fell silent went too far.
    const slack = told.startsWith(word(s.cue) || '-') ? 0.08 : s.cue === 'hot' ? 0.1 : 0.13, done = (s.cue === 'hot' && s.torch.current <= best + slack) || (s.cue === 'cold' && s.torch.current >= best - slack), cue = !done ? s.cue : s.cue === 'hot' && s.pool.sag > 0.2 ? 'slow' : 'good';
    const text = over(s) ? '' : !s.torch.on && !(s.torch.out > 0) ? word('strike') : lesson ? word(g.lit ? 'tap' : g.x - s.torch.x > 1.2 ? 'next' : 'wait') : word(cue);
    const bad = Boolean(text) && (['touch', 'hole'].includes(s.cue) || s.pool.sag > 0.2), sign = text && `${text}${bad ? '!' : ''}`; if (sign === told || (stood < READ && !(bad && (!told.endsWith('!') || ['touch', 'hole'].includes(s.cue))) && !(done && !text))) return; // (a red word breaks in on any other, two red ones do not chase each other)
    told = sign; stood = 0; hud.flash(text, { seconds: text ? 90 : 0, kind: bad ? 'miss' : '' });
  };

  // While nothing is wrong and nothing else is said, the ring says so itself; never two words at once.
  const praise = (s, dt) => { right = s.pool.on && s.t > 2.5 && current.inside && !told ? right + dt : 0; current.word(right > 0.35 ? 'Good' : '', right > 0.35 ? 'good' : ''); };

  return {
    music: { heat: (s) => (s.good > 0 ? 0.3 + s.good / 8 : 0) }, // (as long as pool, crown and joint are right together)
    core, runOn: true, film: LOOK, linger: 0.5, demo: { skill: 0.95, words: 'Autopilot welding' },
    input: () => {
      const along = input.axis(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), across = input.axis(['ArrowDown'], ['ArrowUp']), up = input.axis('KeyS', 'KeyW'), s = ctx.runner.state; if (along || across) hand.keys = true;
      if (Math.abs(hand.current - current.value) > 0.006) hand.current = current.value; // (turned by the wheel, a drag or the start of a run)
      if (hand.keys) core.byKeys(hand, s, { along, across, turn: up, best }); else if (up) hand.current = clamp(hand.current + up * DESK.keyCurrent * core.STEP, 0, 1); if (hand.keys || up) current.set(hand.current);
      const rod = hand.rod.size > 0 || hand.tap; hand.tap = false; return { x: hand.x, y: hand.y, current: Math.max(COLDEST, current.value), arc: hand.arc, rod };
    },
    view: (s) => [s.torch.x, s.torch.y, s.pool.front, s.pool.back, s.pool.a, s.pool.b, s.torch.gap, s.torch.current, s.pool.depth],
    enter() { listen(); frame(true); look(); },
    again() {
      hand.by = input.by === 'keys' ? 1 : 0; // (who starts with Enter plays with keys: the first word names them, and not the mouse)
      hand.x = core.RING_FROM; hand.y = hand.gear = 0; hand.arc = hand.tap = hand.keys = false; hand.to = hand.rests = 0; ring.rest(); hand.rod.clear(); hand.eat.clear(); grip = null; current.set(core.DEFAULT_CURRENT, true); current.band([0.5, 0.7]); pad.rest(); ctx.cursor('crosshair');
      wet = lit = flood = dip = warm = since = hold = tacks = spin = ting = shake = right = 0; told = ''; current.word('', ''); current.advise(0); best = marked = 0.6; now.show = 0; now.lift = now.away = 1; turn.rotation.set(0, 0, 0);
    },
    resize(w, h, { cut = true } = {}) { frame(cut || ctx.reducedMotion); look(); },
    // Where the current is right at this moment, as a teacher's finger beside the slider.
    update(dt) {
      const s = ctx.runner.state; if (!s || !s.torch.on || !s.pool.on || s.t < 2.5) return;
      best = core.greenOf(best, s, dt, hand.keys); if (Math.abs(best - marked) > 0.012) { marked = best; current.band([best - 0.08, best + 0.08]); }
    },
    draw({ view: v, state, dt, time, phase }) {
      if (phase === 'running') { if (phaseNow !== phase) { ran = 0; told = ''; } ran += dt; } phaseNow = phase; // (also after a pause: what it said is said again)
      const standing = phase === 'start' || phase === 'loading', show = phase === 'done' && state.phase === 'done', still = ctx.reducedMotion, go = (key, to, seconds) => { const d = dt / seconds; now[key] = still ? to : now[key] < to ? Math.min(to, now[key] + d) : Math.max(to, now[key] - d); };
      if (phase !== 'paused') { hold = Math.max(0, hold - dt); stood += dt; }
      // the two pieces: apart at first, then one stands on the other and gets its two tacks
      if (standing) { since = 0; tacks = 0; } else since += dt; const quick = still || phase === 'attract';
      const down = quick ? (standing ? 0 : 1) : clamp(since / DROP, 0, 1); now.lift = standing && !still ? 1 : 1 - down * down * (3 - 2 * down); if (down >= 1 && tacks === 0) { tacks = 1; if (!quick) ctx.audio.cue('set'); }
      TACKS.forEach(([at, x], i) => { if (tacks === i + 1 && (quick || since > at)) { tacks = i + 2; if (!quick) { shake = 1; tools.spark(corner(x, 0, 3)); ctx.audio.cue('tack'); } } }); shake = Math.max(0, shake - dt * 5);
      work.tab.position.y = (OPEN + 13 * now.lift) * UNIT; work.tab.position.z = 0; U.uTacks.value.set(tacks > 1 ? 1 : 0, tacks > 2 ? 1 : 0);
      // the camera, the tools
      go('work', standing ? 0 : 1, 1.3); go('show', show ? 1 : 0, 1.9); cooled = over(state) ? cooled + dt : 0; go('away', standing ? 1 : show || cooled > 0.7 ? 1.35 : 0, 0.9); now.eye = wide_ ? 36 + (v[0] - 36) * 0.42 : v[0] + 5 - 13 * soft(clamp((v[0] - 3) / 24, 0, 1)); if (phase !== 'paused') settle(dt); look(); // (upright: first the way ahead is in the picture, then the bead that lies behind)
      teeth = beadOf(state, TEETH, teeth.list); seam(teeth.list);
      heat.load(state); wet = clamp(wet + (state.pool.on ? 1 : -1) * dt * 9, 0, 1); lit += ((state.torch.on ? 1 : 0) - lit) * (1 - Math.exp(-dt * 30)); if (lit < 0.002) lit = 0; const flick = still ? 1 : 1 - (0.05 + 0.25 * state.torch.jitter) * Math.abs(Math.sin(time * 71) * Math.sin(time * 43 + 1)), glow = Math.max(lit * flick, shake * 0.7);
      dip += ((state.rod.down || state.rod.feeding > 0 ? 1 : 0) - dip) * (1 - Math.exp(-dt * 26)); warm += (lit - warm) * (1 - Math.exp(-dt * (lit > warm ? 8 : 1.4)));
      const ax = shake > 0 && !lit ? TACKS[clamp(tacks - 2, 0, 1)][1] : v[0], a = soft(clamp(now.away, 0, 1)) * Math.max(1, now.away), tip = corner(v[0], v[1] * 0.85, 3.4 + v[6] * 1.25), foot = corner(v[0], v[1], 2.6), rodAt = corner(v[0] + 2.2 + 3.4 * (1 - dip), v[1] * 0.6, 3.2 + 3.2 * (1 - dip));
      tip[0] += 3.4 * a; tip[1] += 3.6 * a; tip[2] += 1.2 * a; rodAt[0] -= 3 * a; rodAt[1] += 1.4 * a; rodAt[2] += 3 * a;
      const g = state.ring, off = Math.abs(g.x - v[0]), ahead = g.x - v[0] > 1.0; idle = ahead ? idle + dt : 0; const pool = state.pool.on ? state.pool.width : 0;
      ring.show({ x: g.x, show: !standing && down >= 1 && !over(state) && !show, share: Math.min(clamp(pool / core.GOOD_WIDTH[0] - 0.02, 0, 1), clamp(1 - (off - 1.2) / 1.6, 0, 1)), ready: g.lit, over: state.torch.on && pool > 5.9, dt: phase === 'paused' ? 0 : dt, time, still, big: wide_ ? 1 : 0.8,
        way: phase === 'running' && state.torch.on && !over(state) && ahead && (g.coins < LESSON || idle > 1.2) });
      tools.show({ tip, foot, on: lit * flick, warm, rodAt, melt: lit * dip, dt: phase === 'paused' ? 0 : dt, scale: tall, far: show ? now.show : 0, bare: standing, still });
      U.uPool.value.set(v[2], v[3], v[4], v[5]); U.uPoolMore.value.set(state.pool.on ? wet : 0, 0.35 * lit, 0.25 + 0.75 * dip, time % 1000); U.uArc.value = glow; U.uArcX.value = ax; U.uClean.value = 1 - lit;
      flood += ((state.torch.on ? 1 : shake * 0.5) - flood) * (still && !dt ? 1 : 1 - Math.exp(-dt * (state.torch.on ? 14 : 7))); if (flood < 0.002) flood = 0; U.uFlood.value = flood; U.uRodAt.value.set(2.2 + 3.4 * (1 - dip), 0.8 + 1.8 * (1 - dip), 1 - dip);
      const less = (k) => 1 - (1 - k) * flood, rest = 1 - 0.30 * soft(clamp(now.show, 0, 1)); light.key.intensity = LIT.key * rest * less(DARK.key); light.hemisphere.intensity = LIT.sky * less(DARK.sky); scene.environmentIntensity = LIT.room * rest * less(DARK.room); /* (rest: the finished piece is turned to the lamps, and would stand there white) */ booth.dim(less(DARK.hall)); for (const one of [work.bead, work.pool]) one.material.envMapIntensity = LIT.bead * less(DARK.bead);
      if (show && !still) { spin += dt; turn.rotation.y = 0.30 * Math.sin(spin * 0.42) * soft(now.show); turn.rotation.x = 0.10 * Math.sin(spin * 0.27 + 0.4) * soft(now.show); } else if (!show) turn.rotation.set(0, 0, 0);
      camera.updateMatrixWorld(); U.uArcAt.value.fromArray(corner(ax, v[1], 4.4, V)).applyMatrix4(camera.matrixWorldInverse);
      sounds.arc.set({ on: phase === 'running' || phase === 'done' ? lit : 0, current: v[7], wet: clamp(state.pool.width / 6, 0, 1) });
      if (show && phase === 'done' && !still) { ting -= dt; if (ting < 0) { ting = 0.5 + 1.4 * Math.abs(Math.sin(spin * 7.3)); if (spin < 9) ctx.audio.cue('ting', { rate: 0.9 + 0.25 * Math.abs(Math.sin(spin * 3.1)) }); } }
      if (phase === 'attract') current.set(state.torch.current, true); if (show && told) { told = ''; hud.flash('', { seconds: 0 }); } if (phase === 'running') { advise(state); praise(state, dt); current.advise(told.startsWith(word('hot')) ? -1 : told.startsWith(word('cold')) ? 1 : 0); ctx.cursor(state.torch.on ? 'none' : 'crosshair'); } else ctx.cursor('default');
      hud.root.classList.toggle('is-welding', phase === 'running' && state.torch.on && hand.arc && hand.by === 0 && !thumbs());
    },
    display: (s) => ({ big: s.score, plate: ['Bead', `${Math.round(100 * teeth.share)}%`], glass: !over(s) && core.MAX_S - s.t <= LATE ? `${Math.max(0, Math.ceil(core.MAX_S - s.t))} sec left` : '' }),
    facts: (s) => [[s.score.toLocaleString('en-US'), 'Score'], [`${Math.round(100 * teeth.share)}%`, 'Bead'], [`${s.ring.best}`, 'Longest row']],
    react: {
      strike: 'strike', out: 'out', warn: 'warn',
      dab: ({ x, grade, row }) => { ring.coin({ x, grade, row }); if (ROWS[row]) tell(ROWS[row], 'good', 1.2); const n = Math.max(0, row - 1) % 15; return grade ? { sound: 'dab', rate: 2 ** ((CLIMB[n % 5] + 12 * Math.floor(n / 5) * 0.5) / 12), gain: grade === 2 ? 1 : 0.7, tone: ROWS[row] ? 'good' : undefined } : { sound: 'dab', rate: 0.62, gain: 0.7 }; },
      lump: () => { tell('Rod too early', 'miss'); return { sound: 'lump', tone: 'miss' }; },
      touch: ({ x }) => { tools.spark(corner(x, 0, 4)); tell('Touched: less rod', 'miss'); return { sound: 'touch', tone: 'miss', hit: true }; },
      hole: ({ x }) => { tools.spark(corner(x, 0, 2)); tell('Burned through', 'miss', 1.8); return { sound: 'hole', tone: 'miss', hit: true }; },
      first: () => { tell('They are joined', 'good'); return { sound: 'good', tone: 'good' }; },
    },
    outcome: (r) => { const part = (v) => `${Math.round(100 * v)}%`; return { text: `${r.word}.`, detail: r.tip, rows: [{ name: 'Joined', value: part(r.fused), me: true }, { name: 'Even bead', value: part(r.even) }, { name: 'Longest row', value: `${r.row}` }, r.faults.hole ? { name: 'Burned through', value: part(r.faults.hole), bad: true } : { name: 'Time', value: `${r.time.toFixed(1)} s` }] }; },
  };
}
