// TIG Master: the scene and the hands of the TIG weld. The rules are weld-core.js; what is invented and what is chosen: tools/studio-play-20270119/weld.md.
// Nothing here says what current or what speed is right: the machine shows its amperes, the picture shows the puddle, and words tell only what has happened.
import * as core from './weld-core.js';
import { UNIT, SCALE } from './weld-place.js';
import { CSS, createHands, createBar, pieceList, drawCut, cutAt } from './weld-controls.js';
import { createHeat } from './weld-shade.js';
import { createWork } from './weld-work.js';
import { loadSurfaces } from './light-surface.js';
import { createTools, HOLD } from './weld-tools.js';
import { createBooth, TURN } from './weld-booth.js';
import { loadHall } from './light-hall.js';
import { makeSounds } from './weld-sound.js';

const { SEAM, PHONE, PIECES } = core, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (k) => k * k * (3 - 2 * k), share = (a, b, k) => a + (b - a) * k;
// How one begins, for [mouse, keys, thumbs]: the only words that ask for something. All others say what has happened.
const SAY = Object.freeze({ strike: ['Click to strike the arc', 'Space strikes the arc', 'Hold the torch'], again: ['Click for a new scrap', 'Space: a new scrap', 'Hold the torch again'] });
const GONE = 0.85; // s: until the frame's Go has left the middle of the picture; the first word comes after it
// The light. LIT: with the arc out, the lamps of the hall over a bright bench; DARK: what is left of each while the arc burns, which then is the light of the scene.
const LOOK = Object.freeze({ white: 1.0, contrast: 0.15, colour: 1.0, noViolet: true }), LIT = Object.freeze({ key: 2.3, sky: 0.7, room: 1.45, bead: 0.54 }), DARK = Object.freeze({ key: 0.55, sky: 0.50, room: 0.30, hall: 0.40, bead: 0.85 });
const LAMPS = [{ at: [-6, 9, -6], size: [12, 1.3], light: 11 }, { at: [5, 9, -11], size: [12, 1.1], light: 9 }]; // (two long lamps over the bench: brushed steel shows them as soft streaks)
// The mouse: the torch goes with the hand's movement and never with the pointer's place, so a still hand is a still torch. What is left of the seam is laid over the way that is left to the hand.
const MOUSE = Object.freeze({ edge: 0.05, spare: 1.3, slow: 0.06, quick: 0.16, across: 0.010 }); // edge: share of the picture left free on the left; spare: some more than the seam; slow, quick: mm/px at least and at most; across: mm/px
// How the eye looks at each joint: from the right a little, so that the pool lies free before the cup; steeper on what lies flat.
const VIEW = Object.freeze({ butt: { yaw: -6, pitch: 47 }, corner: { yaw: -6, pitch: 44 }, lap: { yaw: -6, pitch: 36 }, tee: { yaw: -6, pitch: 36 }, tube: { yaw: -4, pitch: 34 } }), ALONG = 0.8; // ALONG: share of the tube's turn the eye goes with
const BENT = Object.freeze({ from: 1.5, over: 2.6 }); // s: the inspection looks first, then bends

export async function create(ctx) {
  const { THREE, hud, input } = ctx, { scene, camera } = ctx.stage;
  const [file, hall, [brushed]] = await Promise.all([ctx.models.file('steering-machines-20261221/weld.glb.gz'), loadHall(ctx, 'weld', { half: true }), loadSurfaces(ctx, ['steel-brushed'])]); ctx.progress(0.7); camera.far = 900; camera.updateProjectionMatrix(); // (the hall stands 27 units a metre away)
  const light = ctx.stage.light({ radius: 11, center: [0, 0, 0], from: [-3.2, 7, 5.2], key: LIT.key, fill: 0, hemisphere: LIT.sky }), heat = createHeat(ctx.own), U = heat.uniforms;
  const work = createWork({ own: ctx.own, uniforms: U }), booth = createBooth({ own: ctx.own, hall, film: LOOK, renderer: ctx.renderer, low: ctx.lowTier }), tools = createTools({ own: ctx.own, uniforms: U, file }), sounds = makeSounds(ctx.audio); ctx.own(work);
  for (const one of [work.bead, work.pool]) one.material.envMap = scene.environment; scene.environment = hall.mirror({ turn: TURN, calm: 0.7, lamps: LAMPS }); // (the bead keeps the project pages' light, in which it was made: its ripples need the edges of those lamps, and it stays the brightest metal; everything else mirrors the hall)
  // real brushed steel: grain and shine from a picture of brushed steel, on the colour the steel has (one look at it, not two: a brushed grain shows no repeat)
  const steel = { space: 'own', unit: 245.7, share: 0, keepRough: true, far: 1, once: true }; for (const [one, more] of [...[work.plate, work.tab].map((one) => [one, { size: ctx.lowTier ? 0.05 : 0.085, bump: 1.5 }]), [booth.bench, { size: 0.22, turn: 90, bump: 1.3 }]]) brushed.dress(one.material, { ...steel, ...more });
  light.fill.visible = false; const turn = new THREE.Group(); turn.add(work.group); scene.add(turn, booth.group, tools.group);
  // the cut through the weld, a disc that stands beside the finished piece
  const paper = document.createElement('canvas'); paper.width = paper.height = 640; const print = ctx.own(new THREE.CanvasTexture(paper)); print.colorSpace = THREE.SRGBColorSpace; const cut = new THREE.Mesh(ctx.own(new THREE.CircleGeometry(1, 64)), ctx.own(new THREE.MeshBasicMaterial({ map: print, transparent: true, depthTest: false, toneMapped: false }))); cut.renderOrder = 9; cut.visible = false; scene.add(cut); ctx.progress(0.9);

  /* ---------- the hands ---------- */
  hud.style(CSS); hud.keys([[['Mouse', '\u2190'], 'Torch'], [['W', 'S'], 'Current'], [['Space'], 'Arc, rod']]);
  // Current is the ring on a computer and a fader on a phone (names.js): the figure on the machine, and nothing beside it.
  const start = core.placeOf(core.OPENING), current = hud.slider({ label: 'Current', slot: 'left', vertical: true, min: 0, max: 1, step: 0.0001, value: start, format: (v) => `${Math.round(core.ampsOf(v))} A`, good: '', hint: 'W S' });
  let grip = null; // a finger on the picture itself that carries the torch
  const hand = { x: 2, y: 0, arc: false, rod: new Set(), eat: new Set(), by: 0, gear: 0, at: null, tap: false, thumb: false, next: false, fresh: false, current: start, k: core.keyHand(), run: '' }; // thumb: the plate of the torch is held (a second finger that comes and goes on the picture does not take the arc away); by: 0 mouse, 1 keys (thumbs are known by their screen); tap: the rod was pressed since the rules last looked, however short; gear: mm a px; at: where the mouse was last; run: which scrap or piece the hand is over
  let mine = start; // the machine stays as its owner left it, from one piece to the next
  const rod = hud.button({ label: 'Rod', slot: 'center', hold: true, main: true, hint: 'Space', silent: true, onPress: () => press(true, 'button'), onRelease: () => press(false, 'button') });
  const does = (what) => { if (!ctx.runner?.state?.scrap || phaseNow !== 'running') return; if (what === 'scrap') hand.fresh = true; else hand.next = true; ctx.audio.machine?.cue('press'); }, bar = createBar(hud, does);
  const pad = createHands({ hud, input, held: (on) => { hand.thumb = on; hand.arc = on || Boolean(grip); }, moved: (dx, dy) => carry(dx, dy) }); ctx.own(pad);
  scene.userData.hand = hand; // (a test and a film steer a real mouse by it)
  const coarse = matchMedia('(pointer: coarse)'), thumbs = () => coarse.matches, way = () => (thumbs() ? 2 : hand.by);
  function carry(dx, dy) { hand.x = clamp(hand.x + dx, 0, SEAM); hand.y = clamp(hand.y + dy, -core.REACH_Y, core.REACH_Y); }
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
    input.on('key', (code) => { hand.by = 1; if (code === 'Space') press(true, 'key'); else if (code === 'KeyN') does('scrap'); else if (code === 'Enter') does('piece'); }); input.on('keyup', (code) => { if (code === 'Space') press(false, 'key'); });
    input.on('wheel', ({ notches }) => current.set(current.value - notches * core.WHEEL));
  };
  const rest = () => { hand.x = 2; hand.y = hand.gear = 0; hand.k = core.keyHand(); hand.arc = thumbs() && (hand.thumb || Boolean(grip)); };

  /* ---------- the piece ---------- */
  let laid = '', piece = PIECES[0], P = null; const V = [0, 0, 0], out = new THREE.Vector3();
  function lay(key) {
    laid = key; piece = core.pieceOf(key); const flat = ['butt', 'corner'].includes(piece.joint), way = flat ? HOLD.flat : HOLD.corner; work.lay(piece, way); P = work.place; tools.hold(way); work.group.updateMatrixWorld(true);
    const box = work.plate.geometry.boundingBox.clone().union(work.tab.geometry.boundingBox); booth.lay(key, [work.plate, work.tab], { foot: box.min.y, z: (box.min.z + box.max.z) / 2, deep: (box.max.z - box.min.z) * 0.9 }); for (const name of Object.keys(goal)) delete goal[name]; frame(true);
  }
  // a place beside the joint: x along it, y across it (the rules' mm), then drawn mm to the right, up and toward the visitor, all of it turned with the tube
  const near = (x, y, off, dx = 0, dy = 0, dz = 0) => { const p = P.corner(x, y, off), t = P.turnAt(x), c = Math.cos(t), s = Math.sin(t); return [p[0] + (dx * c + dz * s) * UNIT, p[1] + dy * UNIT, p[2] + (dz * c - dx * s) * UNIT]; };

  /* ---------- the camera ---------- */
  // Three views: the whole piece on its bench (stand), close to the pool (work), the finished bead (show). Each is fitted to the free part of the state it belongs to, when that state comes, and
  // not again in another: hud.free() is a different part before, during and after the game. What is already in the picture goes over softly, what is not yet is simply set.
  const views = {}, goal = {}, now = { work: 0, show: 0, eye: 4, away: 1 }, B = (x0, x1, y0, y1, z0, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)), C = new THREE.Vector3();
  let wide_ = true, wideNow = 1440, tall = 900, phaseNow = ''; // (asked for once a size: asking lays the page out anew)
  const fits = {
    stand: () => { const z = -P.R; return ctx.fit({ box: P.R ? B(-6.4, 6.4, -1.2, 5.4, z - 6, 2) : B(-6.2, 6.2, -1.6, 2.6, -1.8, 2.2), yaw: -24, pitch: 24, fill: 0.95 }); },
    work: () => { const wide = ctx.height < 500 ? 34 : wide_ ? 40 : 27; return ctx.fit({ box: B(-wide * UNIT / 2, wide * UNIT / 2, -0.4, 0.9, -0.4, 0.5), yaw: VIEW[piece.joint].yaw, pitch: VIEW[piece.joint].pitch, fill: 0.98 }); }, // drawn mm of the seam in the free part: the pool is a fifth to a quarter of it
    show: () => ctx.fit({ box: P.R ? B(-6.4, 6.4, -0.6, 5.2, -3, 0.6) : B(-6.6, 6.6, -1.2, 4.4, -1, 1.2), yaw: 0, pitch: 34, fill: 0.96 }),
  };
  const seenViews = () => ({ stand: now.work < 1 && now.show < 1, work: now.work > 0 && now.show < 1, show: now.show > 0 });
  const frame = (cutTo) => {
    if (!P) return; wideNow = ctx.width; wide_ = wideNow > ctx.height; tall = ctx.height * ctx.pixelRatio; const at = hud.state, there = seenViews();
    for (const name of Object.keys(fits)) if (!goal[name] || (at === 'done' ? name === 'show' : ['loading', 'start', 'attract'].includes(at) ? name !== 'show' : name === 'work')) { goal[name] = fits[name](); if (cutTo || !views[name] || !there[name]) views[name] = { ...goal[name] }; }
  };
  const settle = (dt) => { const k = 1 - Math.exp(-dt * 5); for (const [name, to] of Object.entries(goal)) { const v = views[name]; v.distance += (to.distance - v.distance) * k; v.shift = v.shift.map((one, i) => one + (to.shift[i] - one) * k); v.center = to.center; } };
  const look = () => {
    if (!P || !views.work) return; const w = soft(now.work), q = soft(now.show), one = (name, more = 0) => share(share(views.stand[name], views.work[name] + more, w), views.show[name], q), shift = [0, 1].map((i) => share(share(views.stand.shift[i], views.work.shift[i], w), views.show.shift[i], q)), t = P.turnAt(now.eye);
    C.copy(views.work.center); const p = P.put(now.eye, C.z, C.y); C.fromArray(p).lerp(views.stand.center, 1 - w).lerp(views.show.center, q); ctx.place({ center: C.clone(), yaw: one('yaw', t * 180 / Math.PI * ALONG), pitch: one('pitch'), distance: one('distance'), shift });
  };

  /* ---------- what the picture tells ---------- */
  let wet = 0, lit = 0, flood = 0, dip = 0, warm = 0, ran = 0, cooled = 0, hold = 0, told = '', spin = 0, ting = 0, bent = -1, drawn = null, struck = false, froze = 0;
  const tell = (text, kind = '', seconds = 1.6) => { hud.flash(text, { seconds, kind }); hold = seconds; told = '-'; };
  const over = (s) => s.phase === 'cool' || s.phase === 'done'; // the arc is out for good
  const hint = (s) => { if (hold > 0 || ran < GONE) return; const text = s.scrap && s.phase === 'done' ? SAY.again[way()] : !struck && !s.torch.on && s.phase === 'ready' ? SAY.strike[way()] : ''; if (text === told) return; told = text; hud.flash(text, { seconds: text ? 90 : 0 }); };
  const named = (p) => core.written(p);

  return {
    core, runOn: true, film: LOOK, linger: 0.8, demo: { skill: 1, words: 'Autopilot welding' },
    setting: { name: 'piece', label: 'Piece', value: PIECES[0].key, face: pieceList(hud), options: PIECES.map((p) => ({ value: p.key, label: p.name, note: named(p) })) }, record: ({ piece: key }) => key,
    options: () => ({ current: mine }),
    music: { heat: (s) => (s.scrap || s.phase === 'ready' ? 0 : clamp(0.35 + 0.8 * s.torch.x / SEAM, 0, 1)) }, // (how far along the piece itself: it must not tell how good the puddle is)
    input: () => {
      const s = ctx.runner.state, run = `${s.piece}${s.scrap}${s.scraps}`; if (run !== hand.run) { hand.run = run; rest(); struck ||= s.scraps > 0; }
      if (over(s) && !thumbs()) hand.arc = false; if (s.phase === 'done' && s.scrap && !hand.arc) hand.x = 2;
      hand.current = current.value; const turned = hand.current; core.byKeys(hand, hand.k, { along: input.axis(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), across: input.axis(['ArrowDown'], ['ArrowUp']), turn: input.axis('KeyS', 'KeyW') }); if (hand.current !== turned) current.set(hand.current); mine = current.value;
      const down = hand.rod.size > 0 || hand.tap, { next, fresh: again } = hand; hand.tap = hand.next = hand.fresh = false; return { x: hand.x, y: hand.y, current: current.value, arc: hand.arc, rod: down, next, fresh: again };
    },
    view: (s) => [s.torch.x, s.torch.y, s.pool.front, s.pool.back, s.pool.a, s.pool.b, s.torch.gap],
    enter() { lay(PIECES[0].key); listen(); frame(true); look(); },
    again() {
      hand.by = input.by === 'keys' ? 1 : 0; // (who starts with Enter plays with keys: the first word names them, and not the mouse)
      hand.run = ''; rest(); hand.arc = hand.tap = hand.next = hand.fresh = false; hand.rod.clear(); hand.eat.clear(); grip = null; current.set(mine, true); pad.rest(); ctx.cursor('crosshair');
      wet = lit = flood = dip = warm = hold = spin = ting = 0; told = ''; bent = -1; drawn = null; cut.visible = false; now.show = 0; now.away = 1; turn.rotation.set(0, 0, 0); const s = ctx.runner?.state; if (s && laid) { if (s.piece !== laid) lay(s.piece); work.bend(0); }
    },
    resize(w, h, { cut: cutTo = true } = {}) { frame(cutTo || ctx.reducedMotion); look(); },
    draw({ view: v, state, dt, time, phase }) {
      if (state.piece !== laid) lay(state.piece);
      if (phase === 'running') { if (phaseNow !== phase) { ran = 0; told = ''; } ran += dt; } phaseNow = phase; // (also after a pause: what it said is said again)
      const standing = phase === 'start' || phase === 'loading', show = state.phase === 'done' && (phase === 'done' || state.scrap), still = ctx.reducedMotion, go = (key, to, seconds) => { const d = dt / seconds; now[key] = still ? to : now[key] < to ? Math.min(to, now[key] + d) : Math.max(to, now[key] - d); };
      if (phase !== 'paused') { hold = Math.max(0, hold - dt); froze -= dt; }
      const play = phase === 'running' || phase === 'countdown' || phase === 'paused'; rod.hide(!piece.rod); bar.show(play && state.scrap);
      // the camera, the tools
      go('work', standing ? 0 : 1, 1.3); go('show', show ? 1 : 0, show ? 1.9 : 0.7); cooled = over(state) ? cooled + dt : 0; go('away', standing || (!state.torch.on && !struck && state.phase === 'ready' && phase !== 'running') ? 1 : show || cooled > 0.7 ? 1.35 : 0, 0.9); { const to = clamp(v[0] + (wide_ ? -0.5 : -1), 4, SEAM - 4); now.eye = still || !dt ? to : now.eye + (to - now.eye) * (1 - Math.exp(-dt * 6)); } if (phase !== 'paused') settle(dt); look();
      heat.load(state); wet = clamp(wet + (state.pool.on ? 1 : -1) * dt * 9, 0, 1); lit += ((state.torch.on ? 1 : 0) - lit) * (1 - Math.exp(-dt * 30)); if (lit < 0.002) lit = 0; const flick = still ? 1 : 1 - (0.05 + 0.25 * Math.abs(state.torch.jitter)) * Math.abs(Math.sin(time * 71) * Math.sin(time * 43 + 1)), glow = lit * flick;
      dip += ((state.rod.down || state.rod.feeding > 0 ? 1 : 0) - dip) * (1 - Math.exp(-dt * 26)); warm += (lit - warm) * (1 - Math.exp(-dt * (lit > warm ? 8 : 1.4)));
      const ax = v[0], a = soft(clamp(now.away, 0, 1)) * Math.max(1, now.away), pool = state.pool, high = Math.max(0, pool.height) * SCALE * 0.6, tip = near(ax, v[1] * 0.85, 2.6 + v[6] * 1.0 + high, 5 * a, 6 * a, 2 * a), foot = near(ax, v[1], 0.9 + high), front = pool.on ? Math.max(1.6, (pool.front - ax) * SCALE * 0.75) : 2.2, rodAt = near(ax, v[1] * 0.6, 1.9 + 3.0 * (1 - dip) + high, -front - 5.5 * (1 - dip) - 3 * a, 1.4 * a, 3 * a);
      const strong = (state.torch.amps / 100) ** 0.45; tools.show({ tip, foot, strong, on: lit * flick, warm, turn: P.turnAt(ax), noRod: !piece.rod, rodAt, melt: lit * dip, dt: phase === 'paused' ? 0 : dt, scale: tall, far: show ? now.show : 0, bare: standing, still });
      U.uPool.value.set(v[2], v[3], v[4], v[5]); U.uPoolMore.value.set(state.pool.on ? wet : 0, 0.35 * lit, 0.25 + 0.75 * dip, time % 1000); U.uArc.value = glow; U.uArcX.value = ax; U.uTheta.value = P.turnAt(ax); U.uClean.value = 1 - lit;
      flood += ((state.torch.on ? 1 : 0) - flood) * (still && !dt ? 1 : 1 - Math.exp(-dt * (state.torch.on ? 14 : 7))); if (flood < 0.002) flood = 0; U.uFlood.value = flood * strong ** 0.7; U.uRodAt.value.set(piece.rod ? front + 5.5 * (1 - dip) : 2, 0.8 + 1.8 * (1 - dip), piece.rod ? 1 - dip : 9);
      const less = (k) => 1 - (1 - k) * flood, calm = 1 - 0.30 * soft(clamp(now.show, 0, 1)); light.key.intensity = LIT.key * calm * less(DARK.key); light.hemisphere.intensity = LIT.sky * less(DARK.sky); scene.environmentIntensity = LIT.room * calm * less(DARK.room); /* (calm: the finished piece is turned to the lamps, and would stand there white) */ booth.dim(less(DARK.hall)); for (const one of [work.bead, work.pool]) one.material.envMapIntensity = LIT.bead * less(DARK.bead);
      // the inspection: look at it all round, look at the cut, bend it
      const r = phase === 'done' && !state.scrap ? state.end : null; if (r) { if (drawn !== r) { drawn = r; drawCut(paper, state, cutAt(state, r)); print.needsUpdate = true; } spin += dt; const k = still ? 1 : soft(clamp((spin - BENT.from) / BENT.over, 0, 1)), most = P.joint.bend[1], to = r.passes.bend ? most : Math.max(6, most * r.angle / core.BEND); if (Math.abs(k - bent) > 1e-4) { bent = k; work.bend(to * k, r.passes.bend ? 0 : 4 * soft(clamp(k * 1.6 - 0.5, 0, 1))); } turn.rotation.y = still ? 0 : 0.16 * Math.sin(spin * 0.42) * soft(now.show); } else turn.rotation.set(0, 0, 0);
      cut.visible = Boolean(r) && now.show > 0.4; if (cut.visible) place3(v);
      camera.updateMatrixWorld(); U.uArcAt.value.fromArray(near(ax, v[1], 4.4)).applyMatrix4(camera.matrixWorldInverse);
      sounds.arc.set({ on: phase === 'running' || phase === 'done' ? lit : 0, current: state.torch.current });
      if (phase === 'done' && !still) { ting -= dt; if (ting < 0) { ting = 0.5 + 1.4 * Math.abs(Math.sin(spin * 7.3)); if (spin < 9) ctx.audio.cue('ting', { rate: 0.9 + 0.25 * Math.abs(Math.sin(spin * 3.1)) }); } }
      if (phase === 'attract') current.set(state.torch.current, true); if (phase === 'done' && told) { told = ''; hud.flash('', { seconds: 0 }); } if (phase === 'running') { hint(state); ctx.cursor(state.torch.on ? 'none' : 'crosshair'); } else ctx.cursor('default');
      hud.root.classList.toggle('is-welding', phase === 'running' && state.torch.on && hand.arc && hand.by === 0 && !thumbs());
    },
    display: (s) => ({ big: s.scrap ? `Scrap ${s.scraps + 1}` : 'Piece', plate: ['Steel', named(core.pieceOf(s))], glass: s.t > core.MAX_S - 15 && !over(s) ? `${Math.max(0, Math.ceil(core.MAX_S - s.t))} sec left` : wide_ ? core.pieceOf(s).name : '' }),
    facts: (s) => (ctx.height < 340 || (ctx.height < 600 && !wide_) ? [] : [[core.pieceOf(s).name, 'Piece'], [named(core.pieceOf(s)), 'Steel']]), // (a very short phone has no room for them under the buttons)
    react: {
      strike: () => { struck = true; return 'strike'; }, out: 'out', dab: 'dab', scrap: 'set', piece: () => { tell('The piece itself', '', 1.2); return 'set'; },
      lump: () => { tell('The rod froze'); froze = 1; return { sound: 'lump' }; },
      touch: ({ x }) => { tools.spark(near(x, 0, 2)); if (!(froze > 0)) tell('The tungsten touched'); /* (a frozen lump that the tungsten runs into at once: the first word stays) */ return { sound: 'touch', hit: true }; },
      hole: ({ x }) => { tools.spark(near(x, 0, 1)); tell('Burned through'); return { sound: 'hole', hit: true }; },
    },
    outcome: (r) => { const at = PIECES.findIndex((p) => p.key === r.piece), next = PIECES[(at + 1) % PIECES.length], found = r.worst.slice(0, 2).map((k) => core.FOUND[k]); return { head: r.ok ? 'Pass' : 'Fail', word: r.ok ? 'Pass' : 'Fail', text: found.length ? `${found.join('. ')}.` : 'A sound weld.', rows: [{ name: 'Look', value: `${Math.round(100 * r.look)}%`, bad: !r.passes.look }, { name: 'Section', value: `${Math.round(100 * r.section)}% fused`, bad: !r.passes.section }, { name: 'Bend', value: r.passes.bend ? `${r.angle}\u00b0` : `Broke at ${r.angle}\u00b0`, bad: !r.passes.bend }], offer: { label: r.ok ? 'Next piece' : 'Another piece', set: { piece: next.key } } }; },
  };
  // the disc with the cut stands in the free part, over the piece on an upright screen and at its right on a wide one
  function place3() { const v = views.show, d = v.distance * 0.7, h = Math.tan(camera.fov * Math.PI / 360) * d, free = hud.free(), low = ctx.height < 500, size = Math.min(free.width * (wide_ ? 0.42 : 0.46), free.height * (low ? 0.6 : wide_ ? 0.60 : 0.52)) / 2, px = free.x + free.width - size - 14, py = free.y + size + 12; out.set((px / ctx.width * 2 - 1) * h * camera.aspect, (1 - py / ctx.height * 2) * h, -d).applyMatrix4(camera.matrixWorld); cut.position.copy(out); cut.quaternion.copy(camera.quaternion); cut.scale.setScalar(size / ctx.height * 2 * h); cut.material.opacity = soft(clamp((now.show - 0.4) / 0.5, 0, 1)); }
}
