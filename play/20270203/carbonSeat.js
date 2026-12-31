// BEAT THE CURE: brush resin and lay carbon cloth over the seat's mold before the resin sets. The rules are in carbon-core.js; here is what one sees, hears and touches.
import * as core from './carbon-core.js';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { readBufferView } from '../../studio-motion-runtime.js?v=page-integrated-20260930';
import { LIES, makeSurface } from './carbon-surface.js';
import { clothMaterial, dressShell, EDGE, inside, makeBag, makeCloth, makeMold, makePatch, makeWork, ROLL } from './carbon-cloth.js';
import { LAMPS, LINE, LOOK, makeTable, TRAY, TURN } from './carbon-table.js';
import { loadHall } from './light-hall.js';
import { loadSurfaces } from './light-surface.js';
import { makeGuide } from './carbon-guide.js';
import { makeSounds } from './carbon-sound.js';
import { makeStrings } from './carbon-strings.js';

const { BRUSH_REACH, PATCH, POT, resinOf, SNAP, stepOf, toolOf } = core, RAD = Math.PI / 180, UNITS = 0.00460888917225829; // (the project package's units in a millimetre)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, u) => a + (b - a) * u, ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); }, near = (now, to, dt, time) => now + (to - now) * (1 - Math.exp(-dt / time));
const GONE = 0.85; // s after Go until the first instruction: until then Go stands in its place on a phone
const ASSET = new URL('../../assets/play/20270119/carbonSeat/', import.meta.url);
// The one word at the side: what to do now, four words at most. It stands until the hand has begun, and comes again when the hand is lost.
const NOW = Object.freeze({ resin: 'Brush the mold', cloth: 'Pull the cloth over', smooth: 'Smooth it outward', wet: 'Brush it dark', patch: 'Patch the hip', patches: 'Brush the patches', bag: 'Pull the bag over', dip: 'Dip the brush', ringed: 'Brush the ring', hollow: 'Rub it flat' });
const KEYED = Object.freeze({ resin: 'Arrow keys: brush', cloth: 'Hold Space and pull', patch: 'Hold Space and pull', dip: 'Hold D to dip' }); // what the same step is called for hands on the keys: nobody guesses that a piece is held with Space
const STATE = Object.freeze({ wet: 'Wet', tacky: 'Tacky', hard: 'Hard' }); // the resin, as the rules name it

// Two controls only: on an upright phone they are less high than the frame's, and the seat gets the room (names.js, clear).
const CSS = `.rh[data-game="carbonSeat"][data-layout="tall"] .race { --apron: 214px; } .rh[data-game="carbonSeat"][data-layout="tall"] .hands { height: 122px; }
.rh[data-game="carbonSeat"][data-layout="tall"].tight .race { --apron: 178px; } .rh[data-game="carbonSeat"][data-layout="tall"].tight .hands { height: 96px; }
.rh[data-game="carbonSeat"][data-layout="tall"].tight .tell { top: auto; bottom: 170px; height: 32px; font-size: 17px; }`; // (on the smallest phones the word stands under the work, on the front of the machine, and the seat begins right under the plates)

export async function create(ctx) {
  const { THREE, hud, input, stage, audio, renderer } = ctx, { scene, camera } = stage, own = ctx.own;
  camera.near = 0.05; camera.far = 40; hud.style(CSS); ctx.progress(0.08);

  /* ---------- the project's surface and mold ---------- */
  const about = await (await fetch(new URL('seat.json', ASSET), { signal: ctx.signal })).json(), raw = await fetchProjectBuffer(new URL(about.file, ASSET).href, { signal: ctx.signal }), read = (d) => readBufferView(raw, d);
  const pairs = (a) => Array.from({ length: a.length / 2 }, (unused, i) => [-a[2 * i], a[2 * i + 1]]), outline = pairs(read(about.outline)), surface = makeSurface({ ...about.net, u0: about.net.u0, v0: about.net.v0, net: read(about.net.points) }); ctx.progress(0.25);
  const seat = (() => { const o = surface.point([0, 0, 0]), [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((p) => surface.point(p).map((v, c) => v - o[c])); return new THREE.Matrix4().set(x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], 0, 0, 0, 1); })();
  const work = makeWork({ own, renderer }), [hall, [brushed]] = await Promise.all([loadHall(ctx, 'carbon', { half: true }), loadSurfaces(ctx, ['steel-brushed'])]), mirrored = hall.mirror({ turn: TURN, much: 0.8, calm: 0.8, soft: 0.038, lamps: LAMPS }); // (soft: the lamps lie on the wet cloth as light, not as white plates with corners)
  const light = stage.light({ environment: mirrored, environmentIntensity: 0.6, key: 1.25, fill: 0, hemisphere: 0.2, from: [-1.5, 3.1, 1.15], center: [LIES.x + 0.04, 0.05, 0], radius: 0.78 }); light.key.shadow.radius = 4; light.fill.visible = false;
  const table = await makeTable({ scene, own, renderer, work, surface, hall, brushed, lowTier: ctx.lowTier }); table.resin.envMap = mirrored; ctx.progress(0.45);
  const lying = new THREE.Vector3(1, 0, 0); // which way the brush points that lies across the cup
  const mold = makeMold({ data: { ...Object.fromEntries(['position', 'normal', 'uv', 'tone'].map((k) => [k, read(about.mold[k])])), index: read(about.mold.index) }, work, own, matrix: seat }); scene.add(mold);
  const bag = makeBag({ surface, own, work, tray: TRAY }), props = (x, z) => { const dx = x - table.pot.position.x, dz = z - table.pot.position.z, along = clamp(dx * lying.x + dz * lying.z, -0.085, 0.2); return Math.max(0.13 * (1 - ease((Math.hypot(dx - along * lying.x, dz - along * lying.z) - 0.066) / 0.11)), 0.02 * ease((Math.max(Math.abs(x) - 0.8, Math.abs(z) - 0.532)) / 0.016)); }, over = Object.assign((x, z) => Math.max(bag.over(x, z), props(x, z)), { props }), // (the cup, the brush across it and the white rim hold a cloth up too)
     cloths = [1, 2].map((n) => makeCloth({ surface, work, own, outline, layer: n === 1 ? 1 : 3, over })), stub = makeCloth({ surface, work, own, outline, layer: 1 }), patches = [-1, 1].map((side) => makePatch({ surface, work, own, side, layer: 2 })), arrows = makeGuide({ own, scene }), strings = makeStrings({ own, scene, uniforms: work.uniforms });
  for (const one of [...cloths, stub, ...patches, bag]) scene.add(one.mesh); ctx.progress(0.6);

  /* the finished part: the shell of the project page */
  const page = await ctx.models.detail('carbonSeat'), part = new THREE.Group(), shell = new THREE.Group(); part.name = 'the finished part'; part.add(shell); scene.add(part); part.visible = false; ctx.progress(0.9);
  for (const name of ['Shell, lower part', 'Shell, upper part']) { const one = page.node(name); if (one) { shell.add(one); one.visible = true; } }
  const coat = own(clothMaterial({ uniforms: { ...work.uniforms, uTack: { value: 0 }, uHard: { value: 0 } } }, { fringe: 5, line: false })), shine = coat.userData.lies; coat.userData.laid.value = 1; shell.traverse((o) => { if (o.isMesh) { dressShell(o, coat); o.castShadow = o.receiveShadow = true; } });
  shell.matrixAutoUpdate = false; shell.matrix.copy(seat).scale(new THREE.Vector3(1 / UNITS, 1 / UNITS, 1 / UNITS)); const heart = new THREE.Vector3(LIES.x, 0.03, LIES.z + 0.02); shell.matrix.premultiply(new THREE.Matrix4().makeTranslation(-heart.x, -heart.y, -heart.z));
  /* thin red rings on it, where cloth stayed dry or stands off */
  const RINGS = 8, ROUND = 44, faults = new THREE.Mesh(own(new THREE.BufferGeometry()), own(new THREE.MeshBasicMaterial({ color: 0xff3a24, toneMapped: false, side: THREE.DoubleSide }))), ringAt = new THREE.BufferAttribute(new Float32Array(3 * RINGS * 2 * (ROUND + 1)), 3); { const f = []; for (let n = 0; n < RINGS; n++) for (let i = 0; i < ROUND; i++) { const k = 2 * (n * (ROUND + 1) + i); f.push(k, k + 1, k + 3, k, k + 3, k + 2); } faults.geometry.setAttribute('position', ringAt); faults.geometry.setIndex(f); } faults.frustumCulled = false; faults.visible = false; faults.name = 'what went wrong'; part.add(faults);
  function markFaults(s) {
    const { GRID } = core, found = s.wrinkles.map((w) => ({ x: w.x, v: w.v, much: 1e3, r: 52 })), side = 6;
    for (let b = 0; b < GRID.rows; b += side) for (let a = 0; a < GRID.columns; a += side) { let n = 0, u = 0, v = 0; for (let j = b; j < b + side; j++) for (let i = a; i < a + side; i++) { const k = 4 * (j * GRID.columns + i); if (work.bytes[k + 3] === 255 && work.bytes[k + 1] < 0.8 * 255) { n++; u += GRID.x0 + (i + 0.5) * GRID.cell; v += GRID.v0 + (j + 0.5) * GRID.cell; } } if (n >= 8) found.push({ x: surface.seen(u / n, v / n), v: v / n, much: n, r: 46 }); }
    { const w = [0, 0, 0], n = [0, 1, 0]; for (const f of found) for (let k = 0; k < 14; k++) { surface.hand(f.x, f.v, w, n); if (n[1] > 0.72) break; f.x *= 0.94; } for (const f of found) f.v = clamp(f.v, 90, 830); } // (on a steep side the ring moves up to where one sees it round)
    const kept = []; for (const f of found.sort((p, q) => q.much - p.much)) if (kept.length < RINGS && !kept.some((k) => Math.hypot(k.x - f.x, k.v - f.v) < 95)) kept.push(f);
    const spot = [0, 0, 0]; kept.forEach((f, n) => { for (let i = 0; i <= ROUND; i++) { const a = (i / ROUND) * 2 * Math.PI; for (const [k, r] of [[0, f.r - 3.5], [1, f.r + 3.5]]) { const x = f.x + r * Math.cos(a), v = f.v + r * Math.sin(a); surface.spot(surface.unseen(x, v), v, 0.0075, spot); ringAt.setXYZ(2 * (n * (ROUND + 1) + i) + k, spot[0] - heart.x, spot[1] - heart.y, spot[2] - heart.z); } } }); ringAt.needsUpdate = true; faults.geometry.setDrawRange(0, 6 * ROUND * kept.length);
  }
  const sounds = makeSounds(audio);

  /* ---------- controls ---------- */
  const running = () => ctx.phase === 'running' || ctx.phase === 'countdown', live = () => running() && !ctx.runner.result;
  const next = hud.button({ label: 'Next', slot: 'right', second: true, keys: ['KeyN'], hint: 'N' }), dip = hud.button({ label: 'Dip', slot: 'right', main: true, hold: true, keys: ['KeyD'], hint: 'Hold D' }); hud.keys([[['Mouse', 'Arrows'], 'Brush'], [['Space'], 'Hold cloth'], [['D'], 'Dip'], [['N'], 'Next']]); let lamps = null; // (lamps: the line under the plates, there only when they are)
  const potAt = [0, 0, 0]; surface.hand(POT.x, POT.v, potAt); const potTop = new THREE.Vector3(table.pot.position.x, 0.07, table.pot.position.z), flat = new THREE.Vector3(), from = new THREE.Vector3(), way = new THREE.Vector3();
  let typing = false; // the last thing touched was the keyboard, also at the start screen: the words name its keys
  { const known = (e) => { if (e.type === 'keydown') typing = true; else if (e.type === 'pointerdown' || e.movementX || e.movementY) typing = false; }; for (const type of ['keydown', 'pointerdown', 'pointermove']) { addEventListener(type, known, true); own({ dispose: () => removeEventListener(type, known, true) }); } }
  let held = null, gone = null, byKeys = false, pressed = 0, pointed = null, bias = { x: 0, v: 0 }, kind = null, last = { x: 0, v: 200 };
  const onScreen = (p) => { flat.copy(p).project(camera); return [(flat.x * 0.5 + 0.5) * ctx.width, (0.5 - flat.y * 0.5) * ctx.height]; };
  const potIs = (p) => { const [x, y] = onScreen(potTop), s = p.type === 'touch' ? 46 : 40; return Math.hypot(p.x - x, p.y - y) < s; };
  // The place under a point of the picture: on the seat where the ray meets it, elsewhere on a level over the table. Where one ends and the other begins the hand goes on without a jump.
  function place(x, y, dt) {
    way.set((x / ctx.width) * 2 - 1, 1 - (y / ctx.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize(); from.copy(camera.position); const hit = surface.hit([from.x, from.y, from.z], [way.x, way.y, way.z]), raw = hit ? [surface.seen(hit[0], hit[1]), hit[1]] : surface.beside([from.x, from.y, from.z], [way.x, way.y, way.z]); if (!raw) return last;
    const now = hit ? 'on' : 'beside'; if (kind !== null && kind !== now) { bias.x = last.x - raw[0]; bias.v = last.v - raw[1]; } kind = now; const less = Math.exp(-dt / 0.09); bias.x *= less; bias.v *= less; return (last = { x: raw[0] + bias.x, v: raw[1] + bias.v });
  }
  const KEYS = Object.freeze({ from: 900, to: 1500, after: 0.12 }); // mm/s with the arrows, and s until they are at full pace. Chosen so that somebody who has only the keys gets as far as one with a mouse (carbon-visitors.cjs)
  const finger = (p) => (p.type === 'touch' ? 44 : 0); // px: the brush touches above the finger, where one sees it
  own({ dispose: input.on('down', (p) => { if (!running() || held) return; p.claim('play'); held = { id: p.id, pot: potIs(p) }; byKeys = false; kind = null; bias = { x: 0, v: 0 }; }) });
  own({ dispose: input.on('up', (p) => { if (held?.id === p.id) { gone = { x: p.x, y: p.y - (held.pot ? 0 : finger(p)), pot: held.pot, seen: false }; held = null; } }) });
  own({ dispose: input.on('hover', (p) => { if (!running()) return; byKeys = false; pointed = p; }) });
  // the system's own pointer: none where the brush or the spreader stands for it, also while one presses; a hand for the cloth, the patches and the bag
  const arrow = (tool, over) => ctx.cursor(!running() || over ? '' : tool === 'brush' && !held && pointed && potIs(pointed) ? 'pointer' : tool === 'brush' || tool === 'palm' ? 'none' : held ? 'grabbing' : 'grab');
  function hands(s) { // what the visitor does in this step of the rules
    const dt = core.STEP, tool = toolOf(s), ax = input.axis('ArrowLeft', 'ArrowRight'), av = input.axis('ArrowDown', 'ArrowUp'), space = input.down('Space'), out = { x: s.hand.x, v: s.hand.v, down: false, dip: dip.held, next: next.hit() }, p = held && input.pointers.get(held.id);
    // On a busy computer a hand may let go and press again between two pictures: the rules still see where it let go, and that it did (or a cloth waits forever for a hand that has been free).
    if (gone) { const was = gone; if (!was.pot && !was.seen) { was.seen = true; const at = place(was.x, was.y, dt); return { ...out, x: at.x, v: at.v, down: !dip.held }; } gone = null; kind = null; bias = { x: 0, v: 0 }; return was.pot ? out : { ...out, x: last.x, v: last.v }; }
    if (p) { byKeys = false; const at = place(p.x, p.y - (held.pot ? 0 : finger(p)), dt); if (tool === 'brush' && held.pot && potIs(p)) return { ...out, x: POT.x, v: POT.v, dip: true }; if (tool === 'brush') held.pot = false; return { ...out, x: at.x, v: at.v, down: !dip.held }; }
    if (ax || av || space) byKeys = true;
    if (byKeys) { // arrows move the hand, and brush or press as they go; a piece is held with Space
      const l = Math.hypot(ax, av) || 1, piece = tool === 'cloth' || tool === 'patch', pace = mix(KEYS.from, KEYS.to, ease((pressed = ax || av ? pressed + dt : 0) / KEYS.after)), far = piece || tool === 'bag' ? 1500 : 0; out.x = clamp(s.hand.x + (ax / l) * pace * dt, -340 - far, 340 + far); out.v = clamp(s.hand.v + (av / l) * pace * dt, -170 - far, 960 + far);
      out.down = (piece ? space : space || Boolean(ax || av)) && !dip.held && (s.hand.free || piece); return out;
    }
    const over = input.point; if (over.type === 'mouse' && over.over) { const at = place(over.x, over.y, dt); out.x = at.x; out.v = at.v; } return out;
  }

  /* ---------- the camera: always so that the work fills what no control covers ---------- */
  const right = new THREE.Vector3(), up = new THREE.Vector3(), toward = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), axes = (yaw, pitch) => { const c = Math.cos(pitch); toward.set(Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c); right.crossVectors(Y, toward).normalize(); up.crossVectors(toward, right); };
  const free = (pad = 0.03) => { const r = { ...hud.free() }, a = pad * Math.min(r.width, r.height); return { x: r.x + a, y: r.y + a, width: Math.max(80, r.width - 2 * a), height: Math.max(80, r.height - 2 * a) }; };
  const spoken = () => { const r = free(); if (low()) return ctx.width >= 800 ? { ...r, x: 250, width: ctx.width - 580 } : { ...r, y: r.y + 52, height: r.height - 52 }; const h = tall() && !tight() ? 46 : 0; return { ...r, y: r.y + h, height: Math.max(80, r.height - h) }; }; // (on a phone held upright the word that flashes lies over the picture's upper edge: the work begins below it; lying down it stands left of the row at the top, or, where that leaves too little, under it)
  function stand(points, yaw, pitch, fov, rect = free()) { // the nearest place from which all points lie inside the rectangle
    axes(yaw, pitch); const t = Math.tan((fov * RAD) / 2), a = (t * ctx.width) / ctx.height, l = ((rect.x / ctx.width) * 2 - 1) * a, r = (((rect.x + rect.width) / ctx.width) * 2 - 1) * a, b = (1 - ((rect.y + rect.height) / ctx.height) * 2) * t, e = (1 - (rect.y / ctx.height) * 2) * t; let A = -1e9, B = 1e9, C = -1e9, D = 1e9;
    for (const p of points) { const x = right.x * p[0] + right.y * p[1] + right.z * p[2], y = up.x * p[0] + up.y * p[1] + up.z * p[2], z = toward.x * p[0] + toward.y * p[1] + toward.z * p[2]; A = Math.max(A, x + r * z); B = Math.min(B, x + l * z); C = Math.max(C, y + e * z); D = Math.min(D, y + b * z); }
    const d = Math.max((A - B) / (r - l), (C - D) / (e - b)), cx = (A - r * d + B - l * d) / 2, cy = (C - e * d + D - b * d) / 2; return [right.x * cx + up.x * cy + toward.x * d, right.y * cx + up.y * cy + toward.y * d, right.z * cx + up.z * cy + toward.z * d, yaw, pitch, fov];
  }
  const roomy = (r, least, up = 0) => (r.height >= least ? r : { ...r, y: r.y - up, height: least }); // (on the smallest phones the frame's free part before and after the game is a narrow band; the title and the rows leave this much)
  const tight = () => tall() && (ctx.width < 376 || ctx.height < 600), tall = () => ctx.height > ctx.width, low = () => ctx.height < 480 && ctx.width > ctx.height;
  const rim = outline.filter((unused, i) => i % 6 === 0).map(([u, v]) => surface.look(u, v, [0, 0, 0])), crown = [0, 300, 600, 762, 900].map((v) => surface.look(0, v, [0, 0, 0])), bowl = [[potTop.x + 0.078, 0, potTop.z], [potTop.x + 0.078, 0.09, potTop.z]];
  const views = {
    play: () => stand([...rim, [LIES.x - 0.31, 0, -0.2], ...crown, ...bowl, [LIES.x, 0.012, LINE + 0.006]], 0, (low() ? 60 : 56) * RAD, 26, spoken()),
    start: () => (tall() ? stand([[-0.5, 0, 0.5], [0.36, 0, 0.5], [-0.5, 0.44, -0.53], [0.36, 0.44, -0.53]], 0.26, 33 * RAD, 32, roomy(free(), ctx.height < 600 ? 112 : 176, 26)) : stand([[-0.62, 0, 0.56], [0.42, 0, 0.56], [0.5, 0.9, -0.55], [-0.5, 0.9, -0.55]], 0.32, 22 * RAD, 34)),
    end: () => stand(risen, 0, 62 * RAD, 28, tall() ? roomy(free(0.05), ctx.height < 600 ? 104 : 146) : free(0.04)), // (on a phone held upright the display above covers a finger's breadth of what the frame calls free)
    stuck: () => stand([...rim, ...crown, [potTop.x + 0.08, 0.32, potTop.z], [potTop.x + 0.08, 0, potTop.z]], 0.3, 36 * RAD, 30, tall() ? roomy(free(0.09), ctx.height < 600 ? 104 : 146) : free(0.09)),
  };
  const UP = 0.36, HIGH = 0.62, NEAR = 0.26, SWING = 0.34, qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), qz = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), pose = (roll, swing, up, to) => to.copy(qx.setFromAxisAngle(X, UP * up)).multiply(qy.setFromAxisAngle(Y, swing)).multiply(qz.setFromAxisAngle(Z, roll));
  const risen = [0, Math.PI].flatMap((roll) => [-SWING, 0, SWING].flatMap((swing) => { const turnTo = pose(roll, swing, 1, new THREE.Quaternion()); return [...rim, ...crown].map((p) => { const v = new THREE.Vector3(p[0], p[1], p[2]).sub(heart).multiplyScalar(1.03).applyQuaternion(turnTo); return [heart.x + v.x, heart.y + HIGH + v.y, heart.z + NEAR + v.z]; }); })); // where the finished part hangs in the end, and how far it turns there
  let now = null, start = null, goal = null, spent = 1, long = 1, name = '';
  function look(which, { cut = false, seconds = 1.1 } = {}) { name = which; const to = views[which](); if (cut || ctx.reducedMotion || !now) { now = to; goal = start = null; put(); return; } start = now.slice(); goal = to; spent = 0; long = seconds; }
  function put() { axes(now[3], now[4]); camera.position.set(now[0], now[1], now[2]); table.press.visible = name !== 'play' || (goal !== null && spent < 0.6); upright(); camera.up.copy(up); flat.copy(camera.position).sub(toward); camera.lookAt(flat); if (Math.abs(camera.fov - now[5]) > 1e-3) { camera.fov = now[5]; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); }
  function travel(dt) { if (!goal) return; spent = Math.min(1, spent + dt / long); const u = ease(spent); now = goal.map((v, i) => mix(start[i], v, u)); if (spent === 1) goal = null; put(); }

  /* ---------- the picture ---------- */
  const shown = { step: -1, taken: 0, grip: 0, lies: [0, 0], raised: [0.004, 0.004], waits: [false, false], lift: 0.05, dipped: 0, load: 1, ended: 0, tick: -1, layers: 0, sway: 0, turn: 1.05, speed: 0, said: false, aside: 0, stuck: 0, share: 0, beat: 99, slow: 1, sunk: 0, idle: 0, best: 0, asks: false, wordFor: 0, ran: 0, folds: 1, way: 1, met: {}, marked: false, pulse: 0 };
  const at = [0, 0, 0], out = [0, 1, 0], n = new THREE.Vector3(0, 1, 0), wanted = new THREE.Vector3(), ax = new THREE.Vector3(), az = new THREE.Vector3(), basis = new THREE.Matrix4(), q = new THREE.Quaternion(), rest = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, spreads = { p: new THREE.Vector3(-0.62, 0.006, 0.24), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.5)) }, moved = new THREE.Vector2(), bend = new THREE.Vector2(); let before = null, handWas = null;
  rest.p.set(table.pot.position.x - 0.012, 0.0075, table.pot.position.z + 0.006);
  const stands = (h, x, to) => { h.normalize(); x.addScaledVector(h, -h.dot(x)).normalize(); basis.makeBasis(x, h, new THREE.Vector3().crossVectors(x, h)); to.setFromRotationMatrix(basis); };
  function restFor(upright) { stands(upright ? new THREE.Vector3(-0.1, 1, -0.42) : new THREE.Vector3(0.34, 1, -0.12), new THREE.Vector3(0.85, 0, upright ? 0.2 : 0.5), rest.q); const h = upright ? new THREE.Vector3(-0.16, 0.02, -0.98) : new THREE.Vector3(0.46, 0.02, -0.89); stands(h, upright ? new THREE.Vector3(0.98, 0, -0.16) : new THREE.Vector3(0.89, 0, 0.46), across.q); lying.copy(h).setY(0).normalize(); across.p.set(potX, 0.079 + 0.0125, table.pot.position.z).addScaledVector(h, -0.088); }
  const SEEN = 0.72; // how far a handle may turn toward the eye: the cosine of 44 degrees
  const DEEP = new THREE.Color(0.72, 0.67, 0.62), MILKY = new THREE.Color(0.46, 0.3, 0.11); // (in the cup it is deep, so darker than as a film; dull, it is cloudy)
  const across = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, potX = table.pot.position.x, ASIDE = 0.17, laid = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; // while the cloth, the spreader or the bag is in the hand the brush lies across the cup; for the bag both are put aside, m
  const upright = () => { table.hangs.visible = !tall() && !['end', 'stuck'].includes(name); }; restFor(tall()); upright(); // (on an upright phone the machine's own clock would stand cut behind the title and the figures: there it is away; and beside the result, where it would hang behind the score)
  function clean() { // everything back to the beginning
    Object.assign(shown, { step: -1, taken: 0, grip: 0, lies: [0, 0], raised: [0.004, 0.004], waits: [false, false], lift: 0.05, dipped: 1, load: 1, ended: 0, tick: -1, layers: 0, stuck: 0, share: 0, beat: 99, aside: 0, sunk: 0, idle: 0, best: 0, asks: false, wordFor: 0, ran: 0, met: {}, marked: false, pulse: 0 }); arrows.clear(); faults.visible = false; restFor(tall()); upright(); table.pot.position.x = potX; held = gone = null; strings.clear(); before = handWas = null; work.clear(); work.folds([]); part.visible = false; part.position.copy(heart); part.quaternion.identity(); mold.visible = true; mold.castShadow = true;
    for (const c of cloths) { c.mesh.visible = false; c.material.userData.lies.value = 0; c.material.userData.laid.value = 0; } for (const p of patches) { p.mesh.visible = false; p.mesh.material.userData.laid.value = 0; } stub.mesh.visible = false; bag.set(0, 0, 1); sounds.quiet(); table.missing(null); lamps?.remove(); lamps = null;
    table.brush.userData.way = table.spreader.userData.way = null; table.brush.position.copy(rest.p); table.brush.quaternion.copy(rest.q); table.spreader.position.copy(spreads.p); table.spreader.quaternion.copy(spreads.q); table.clock(core.RESINS[ctx.mode] ?? core.SETS_AT);
  }
  const clothsDown = (s) => s.layers.reduce((m, l) => m + (l.kind === 'cloth' ? 1 : 0), 0);

  function drawCloths(s, view, dt) {
    const down = clothsDown(s), flying = s.sheet?.kind === 'cloth', ended = s.over && s.why !== 'set';
    shown.sway += dt; if (flying) { shown.taken = near(shown.taken, s.sheet.held || s.sheet.let || shown.taken > 0.5 ? 1 : 0, dt, 0.1); shown.grip = near(shown.grip, s.sheet.held ? 1 : 0, dt, 0.12); shown.sunk = near(shown.sunk, shown.taken > 0.5 && !s.sheet.held && !s.sheet.let ? 1 : 0, dt, s.sheet.held ? 0.07 : 0.16); }
    cloths.forEach((c, i) => {
      const { lies, laid } = c.material.userData;
      if (i < down) { if (laid.value === 0) { c.lay(); laid.value = 1; lies.value = 0; shown.taken = shown.grip = 0; } lies.value = Math.min(1, lies.value + dt / 0.28); c.mesh.visible = !(i === 0 && down > 1) && !(ended && part.visible); if (ended) c.trim.value = -EDGE * ease((shown.ended - 0.3) / 0.45); }
      else if (i === down) { laid.value = 0; const p = flying ? s.sheet : null; c.hang(p ? { taken: ease(shown.taken), held: shown.grip, x: p.x, v: p.v, turn: p.turn, lowered: p.let ? Math.max(1e-4, view[5] || p.lowered) : 0, sunk: shown.sunk < 1e-3 ? 0 : shown.sunk, sway: ctx.reducedMotion ? 0 : shown.sway * 1.3 } : { taken: 0, held: 0, x: 0, v: 480, turn: 0, lowered: 0, sway: 0 }); }
      else c.mesh.visible = false;
    });
    if (down >= 2 && !stub.mesh.visible && !s.over) stub.hang({ taken: 0, held: 0, x: 0, v: 480, turn: 0, lowered: 0, sway: 0 }); if (down < 2) stub.mesh.visible = false; // (more cloth is always on the roll)
    const close = flying && s.sheet.held && Math.hypot(s.sheet.x, s.sheet.v) <= 0.8 * SNAP.cloth; table.strip.emissiveIntensity = near(table.strip.emissiveIntensity, flying && !s.sheet.let ? (close ? 3 : 0.9 + 0.5 * Math.sin(shown.sway * 5)) : 0, dt || 0.016, 0.06);
  }
  function drawPatches(s, view, dt) {
    const layer = s.layers.find((l) => l.kind === 'patches'), flying = s.sheet?.kind === 'patch' ? s.sheet : null, covered = clothsDown(s) > 1;
    patches.forEach((p, i) => {
      const side = i ? 1 : -1, piece = layer?.pieces.find((one) => one.side === side), laid = p.mesh.material.userData.laid; table.targets[i].visible = flying?.side === side && !flying.let;
      if (piece) { if (!laid.value) { p.lay(piece); laid.value = 1; } p.mesh.visible = !covered; return; }
      if (flying?.side !== side) { if (!shown.waits[i]) { shown.waits[i] = true; p.pose(s.offcuts[i], 0.005, 0, null); } p.mesh.visible = true; return; } // (until it is its turn it lies on the table)
      shown.raised[i] = near(shown.raised[i], flying.held ? 0.045 : 0.006, dt, 0.09); p.pose(flying, shown.raised[i], flying.let ? flying.lowered : 0, dt);
    });
  }
  function drawTools(s, view, dt) {
    const tool = toolOf(s), x = view[0], v = view[1]; arrow(tool, s.over); const down = s.hand.down && !s.over, dips = tool === 'brush' && !s.over && (s.brush.load > shown.load + 1e-6 || (held?.pot && input.pointers.get(held.id)) || (dip.held && !byKeys && ctx.phase === 'running' && !held)); shown.load = s.brush.load; shown.dipped = near(shown.dipped, dips ? 1 : 0, dt, dips ? 0.05 : 0.09);
    if (!handWas) handWas = [x, v]; const vx = dt > 0 ? (x - handWas[0]) / dt : 0, vv = dt > 0 ? (v - handWas[1]) / dt : 0; handWas = [x, v]; moved.set(near(moved.x, clamp(vx, -2500, 2500), dt, 0.05), near(moved.y, clamp(vv, -2500, 2500), dt, 0.05)); shown.speed = moved.length();
    const { brush, spreader } = table, uses = tool === 'brush' && !s.over && ctx.phase !== 'start', smooths = tool === 'palm' && !s.over;
    surface.hand(x, v, at, out); n.lerp(wanted.set(out[0], out[1] + 0.12, out[2]).normalize(), 1 - Math.exp(-dt / 0.06)).normalize(); shown.lift = near(shown.lift, down ? 0 : 0.028, dt, 0.045);
    const slope = Math.abs(moved.x) + Math.abs(moved.y) > 60 ? Math.atan2(moved.y, moved.x) : null; // the bristles' broad side goes across the stroke, as far as the wrist turns
    if (slope !== null) { const a = 2 * (slope - Math.PI / 2 - 1.05); shown.turn = near(shown.turn, 1.05 + clamp(Math.atan2(Math.sin(a), Math.cos(a)) / 2, -0.75, 0.6), dt, 0.09); }
    shown.aside = near(shown.aside, tool === 'bag' && ctx.phase !== 'start' ? 1 : 0, dt, 0.13); table.pot.position.x = potX + ASIDE * shown.aside; table.mirror.uCup.value.set(table.pot.position.x, table.pot.position.z, 0); { const k = shown.layers ? 0.035 : 0.2; table.mirror.uOver.value.setRGB(k, 0.96 * k, 0.9 * k); } laid.q.copy(across.q); laid.p.copy(across.p).x += ASIDE * shown.aside;
    { const { uBlade, uBladeUp } = table.mirror; flat.set(0, 0.039, 0).applyQuaternion(spreader.quaternion).add(spreader.position); from.set(1, 0, 0).applyQuaternion(spreader.quaternion); const l = Math.hypot(from.x, from.z) || 1; uBlade.value.set(flat.x, flat.z, from.x / l, from.z / l); uBladeUp.value = Math.max(0, spreader.position.y - spreads.p.y); } // (its dark edge on the steel)
    for (const [one, on, set, reach] of [[brush, uses, tool === 'brush' || ctx.phase === 'start' ? rest : laid, 0.008], [spreader, smooths, spreads, 0.0]]) {
      const is = one.userData; let far = 0, arc = 0; if (!is.way) { is.way = one.position.clone(); is.hop = 0; }
      if (on) {
        wanted.set((tall() ? 0.5 - 0.95 * ease((x - 150) / 150) : 0.5) + 0.00016 * moved.x + 0.2 * n.x, 0.86, -0.2 - 0.00016 * moved.y + 0.3 * n.z).normalize(); const lean = wanted.dot(n); if (lean < 0.62) wanted.addScaledVector(n, 0.62 - lean).normalize(); { from.copy(camera.position).sub(flat.set(at[0], at[1], at[2])).normalize(); const d = wanted.dot(from); if (d > SEEN) wanted.addScaledVector(from, -d).normalize().multiplyScalar(Math.sqrt(1 - SEEN * SEEN)).addScaledVector(from, SEEN); } // (nor does it ever point at the eye: seen from its end a brush is a red blob)
        // (on the sides and at the front edge the handle leans away from the seat, not through it)
        ax.set(Math.cos(shown.turn), 0, -Math.sin(shown.turn)); ax.addScaledVector(n, -0.9 * ax.dot(n)); ax.addScaledVector(wanted, -ax.dot(wanted)).normalize(); // (its broad side lies along the surface)
        az.crossVectors(ax, wanted); basis.makeBasis(ax, wanted, az); q.setFromRotationMatrix(basis);
        flat.set(at[0], at[1], at[2]).addScaledVector(n, shown.lift + 0.0045).addScaledVector(wanted, -reach * (1 - shown.lift / 0.028)); const k = one === brush ? shown.dipped : 0; if (k > 0.01) { arc = clamp(flat.distanceTo(rest.p) / 0.3, 0, 1) * 0.6 * k * (1 - k); flat.lerp(rest.p, k); q.slerp(rest.q, k); } const fast = is.on ? 1 : 1 - Math.exp(-dt / 0.07); is.way.lerp(flat, fast); one.quaternion.slerp(q, fast); if (is.way.distanceTo(flat) < 0.01) is.on = true; far = is.way.distanceTo(flat);
      } else { is.on = false; is.way.lerp(set.p, 1 - Math.exp(-dt / 0.12)); one.quaternion.slerp(set.q, 1 - Math.exp(-dt / 0.12)); far = is.way.distanceTo(set.p); }
      is.hop = near(is.hop, clamp(0.8 * far, 0, 0.18), dt, 0.035); one.position.copy(is.way); one.position.y += is.hop + arc; // (from place to place over the seat, not through it)
    }
    const push = down && uses ? clamp(shown.speed / 500, 0, 1) * 0.02 : 0, a = Math.atan2(moved.y, moved.x) - shown.turn; bend.set(-Math.cos(a) * push, Math.sin(a) * push); table.bend.uBend.value.lerp(bend, 1 - Math.exp(-dt / 0.05)); table.bend.uLoad.value = s.brush.load / Math.max(0.05, s.brush.carries);
    work.marks(uses && down && s.brush.wet ? { x, v } : null, dt, s.pot.thickness, BRUSH_REACH * 0.8);
    { const { uResin, uTack, uHard } = work.uniforms, cup = table.resin; cup.color.copy(uResin.value).multiply(DEEP).lerp(MILKY, 0.6 * uHard.value); cup.clearcoatRoughness = mix(mix(0.03, 0.22, uTack.value), 0.6, uHard.value); cup.clearcoat = mix(1, 0.4, uHard.value); cup.envMapIntensity = mix(0.5, 0.12, Math.max(0.6 * uTack.value, uHard.value)); }
    strings.move({ brush, cup: from.set(table.pot.position.x, 0.053, table.pot.position.z), touches: uses && down && shown.dipped < 0.05 && brush.userData.on && brush.userData.hop < 0.01, dips: uses && shown.dipped > 0.75, age: s.pot.age, tackyAt: core.TACKY_AT, dt, camera, pixel: 2 * Math.tan(camera.fov * RAD / 2) / ctx.height, quiet: s.over || (ctx.phase !== 'running' && ctx.phase !== 'attract') });
    const heard = ctx.phase === 'running' && !s.over; sounds.brush.set({ speed: heard && uses && down && shown.dipped < 0.4 ? shown.speed : 0, thick: work.uniforms.uThick.value, cloth: s.layers.length ? 1 : 0 }); const moves = down && (s.sheet?.held || smooths || (tool === 'bag' && !s.bag.on)); sounds.rub.set({ speed: heard && moves ? shown.speed : 0, kind: tool === 'bag' ? 2 : smooths ? 1 : 0 }); sounds.air.set({ on: s.bag.on && !s.over ? 1 : 0, drawn: s.bag.vacuum });
  }
  function drawBag(s, view) { const on = stepOf(s).kind === 'bag' && !(s.over && s.why === 'set'), gone = s.over ? ease(shown.ended / 0.5) : 0; bag.set(on ? Math.max(0.012, view[3]) : 0, view[4], gone); table.bar.visible = on && gone < 1; if (table.bar.visible) { const [z, y] = bag.rodAt(s.bag.on ? 1 : Math.max(0.012, view[3])); table.bar.position.z = z; table.bar.position.y = mix(y, 0.012, s.bag.on ? ease(view[4] * 3) : 0) + 0.25 * gone; } }
  function drawEnd(s, dt) {
    if (!s.over) return; if (!shown.ended) { look(s.why === 'set' ? 'stuck' : 'end', { seconds: s.why === 'set' ? 1.2 : 2 }); if (s.why !== 'set') audio.cue('lift', { delay: 0.75 }); } shown.ended += Math.max(dt, 1e-4); if (s.why === 'set') return;
    if (!shown.marked) { shown.marked = true; markFaults(s); }
    const still = ctx.reducedMotion, t = still ? 3 : shown.ended, u = ease((t - 0.8) / 1.4), round = t < 3.4 ? 0 : (t - 3.4) % 10.5, roll = Math.PI * (ease(round / 1.7) - ease((round - 6.2) / 1.7)), swing = still ? 0 : SWING * Math.sin(Math.max(0, t - 2.2) * 0.7) * ease((t - 2.2) / 1.5); part.visible = t > 0.75; mold.castShadow = !part.visible;
    shine.value = 0.6; part.position.set(heart.x, heart.y + HIGH * u, heart.z + NEAR * u * u); stub.mesh.visible = u < 0.4; pose(roll, swing, u, part.quaternion); faults.visible = u > 0.9 && roll < 1.35 && faults.geometry.drawRange.count > 0;
  }
  const P = (x, v, lift = 0.012) => { const w = [0, 0, 0], o = [0, 1, 0]; surface.hand(x, v, w, o); return new THREE.Vector3(w[0] + lift * o[0], w[1] + lift * o[1], w[2] + lift * o[2]); }, along = (n, one) => Array.from({ length: n + 1 }, (unused, i) => one(i / n)), overAt = (z, lift) => new THREE.Vector3(LIES.x, bag.over(LIES.x, z) + lift, z);
  const nearest = (s) => s.wrinkles.reduce((best, w) => (!best || Math.hypot(w.x - s.hand.x, w.v - s.hand.v) < Math.hypot(best.x - s.hand.x, best.v - s.hand.v) ? w : best), null);
  function wayOf(s, step, dips) { // the way the hand should go now, for the arrows
    if (dips) { const to = potTop.clone().setY(0.1); return { key: 'dip', wide: 0.05, live: true, points: () => { const a = P(clamp(s.hand.x, -200, 200), clamp(s.hand.v, 120, 820), 0.05), b = to; return along(16, (u) => new THREE.Vector3(mix(a.x, b.x, u), mix(a.y, b.y, u) + 0.12 * Math.sin(Math.PI * u), mix(a.z, b.z, u))); } }; }
    const idle = shown.idle, kind = step.kind;
    if (kind === 'resin' || kind === 'wet') return !shown.met[kind] || (idle > 3 && s.share < 0.6) ? { key: kind, wide: 0.06, points: () => SNAKE.map(([x, v]) => P(x, v)) } : null;
    if (kind === 'patches') return idle > 3 && s.share < 0.6 ? { key: kind, wide: 0.05, points: () => along(24, (u) => P(mix(-170, 170, u), PATCH.v)) } : null;
    if (kind === 'cloth' && s.sheet && !s.sheet.let) { const from = Math.min(LINE - 0.03, mix(ROLL.z + 0.19, 0.52 - s.sheet.v / 1000, ease(shown.taken))); return LINE - from > 0.1 ? { key: 'cloth', wide: 0.085, live: true, points: () => along(28, (u) => overAt(mix(from, LINE + 0.01, u), 0.035)) } : null; }
    if (kind === 'smooth') { const w = nearest(s); return w ? { key: `press ${Math.sign(w.dx)} ${Math.round(w.v / 60)}`, wide: 0.045, live: true, points: () => along(20, (u) => { const d = w.hollow ? mix(-95, 30, u) : mix(-62, Math.max(40, Math.min(120, 190 - Math.abs(w.x))), u); return P(w.x + w.dx * d, w.v + w.dv * d); }) } : null; }
    if (kind === 'patch' && s.sheet && !s.sheet.let && Math.hypot(s.sheet.x, s.sheet.v) > 60) { const p = s.sheet, x = p.side * PATCH.x; return { key: `patch ${p.side}`, wide: 0.05, live: true, points: () => { const a = P(x + p.x, PATCH.v + p.v, 0.03), b = P(x, PATCH.v, 0.02); return along(16, (u) => new THREE.Vector3(mix(a.x, b.x, u), mix(a.y, b.y, u) + 0.07 * Math.sin(Math.PI * u), mix(a.z, b.z, u))); } }; }
    if (kind === 'bag' && !s.bag.on) { const [z] = bag.rodAt(Math.max(0.012, s.bag.pull)); return z > -0.24 ? { key: 'bag', wide: 0.085, live: true, points: () => along(28, (u) => overAt(mix(z - 0.03, -0.33, u), 0.04)) } : null; } return null;
  }
  const SNAKE = (() => { const list = [], r = 72; [[-1, 178, 800], [1, 150, 656], [-1, 128, 512]].forEach(([from, wide, v], row, all) => { for (let k = 0; k <= 10; k++) list.push([from * wide * (1 - k / 5), v]); if (row < all.length - 1) for (let k = 1; k < 8; k++) { const a = (k / 8) * Math.PI; list.push([-from * (mix(wide, all[row + 1][1], k / 8) + 0.35 * r * Math.sin(a)), v - r + r * Math.cos(a)]); } }); return list; })(); // back and forth, from the shoulders down
  const FULL = { resin: core.DONE_MOLD, wet: core.DONE, patches: core.DONE };
  let word = '', taken = 0; // the instruction that stands, and how long an answer of the game (a wrinkle flat, resin tacky) has its place
  const now_ = (kind) => (typing && KEYED[kind]) || NOW[kind];
  function tell(text) { if (text === word) return; word = text; hud.flash(text, { kind: 'good', seconds: Infinity }); }
  function guide(s, dt) { // the word for what comes now stands until the hand has begun; arrows show the way; a ring marks where resin is missing
    const step = stepOf(s), kind = step.kind, ready = running() && !s.over, busy = ctx.phase === 'running' && !s.over, brushes = toolOf(s) === 'brush', dips = brushes && s.brush.load < 0.04 && !(held?.pot) && !dip.held;
    shown.ran = ctx.phase === 'running' ? shown.ran + dt : 0; taken = Math.max(0, taken - dt);
    if (busy && shown.step !== s.at) { Object.assign(shown, { step: s.at, stuck: 0, share: s.share, idle: 0, best: 0, folds: Math.max(0.1, s.wrinkles.reduce((sum, w) => sum + clamp(w.high, 0, 1), 0)), way: Math.max(1, Math.hypot(s.sheet?.x || 0, s.sheet?.v || 0)), asks: true, wordFor: 0, hunts: false, reached: s.share, crawls: 0, ringFor: 9 }); }
    const far = kind === 'cloth' || kind === 'patch' ? 1 - Math.hypot(s.sheet?.x || 0, s.sheet?.v || 0) / shown.way : kind === 'smooth' ? 1 - s.wrinkles.reduce((sum, w) => sum + clamp(w.high, 0, 1), 0) / shown.folds : kind === 'bag' ? s.bag.pull : s.share / (FULL[kind] || 1);
    if (busy) { shown.wordFor += dt; if (far > shown.best + 0.02) { shown.best = far; shown.idle = 0; if (brushes ? s.share > 0.09 : true) shown.met[kind] = true; } else shown.idle += dt; if (shown.asks && shown.met[kind] && shown.best > (brushes ? 0.1 : 0.15) && shown.wordFor > 1.1) shown.asks = false; if (!shown.asks && shown.idle > 4) { shown.asks = true; shown.wordFor = 0; } }
    if (s.share > shown.reached + 0.03) { shown.reached = s.share; shown.crawls = 0; } else if (busy) shown.crawls += dt; if (!busy || !brushes || s.share < 0.6) shown.hunts = false; else if (shown.crawls > 1.2) shown.hunts = true; // (few see the last dry spots by themselves: the ring goes round one after the other)
    if (!busy) { if (word) tell(''); } else if (!taken && shown.ran > GONE) { const hollow = kind === 'smooth' && nearest(s)?.hollow; tell(dips ? now_('dip') : shown.hunts ? NOW.ringed : hollow ? NOW.hollow : shown.asks ? now_(kind) : ''); }
    arrows.show(ready ? wayOf(s, step, dips) : null); if (ctx.phase !== 'paused') arrows.move(dt, camera, ctx.reducedMotion);
    next.disable(!(busy && (s.ready || kind === 'smooth'))); dip.disable(running() && (s.over || !brushes));
    if (!busy || !brushes) { table.missing(null); return; } if (s.share > shown.share + 0.006) { shown.share = s.share; shown.stuck = 0; } else shown.stuck += dt; const seeks = !dips && (shown.hunts || (shown.stuck > 0.9 && s.share > 0.5)); shown.ringFor += dt; if (seeks && (shown.ringFor > 0.45 || !shown.ring)) { shown.ringFor = 0; shown.ring = core.driest(s, { near: { x: s.hand.x, v: s.hand.v } }); } if (!seeks) shown.ring = null; table.missing(shown.ring ? shown.ring.x : null, shown.ring?.v);
  }

  const stepNo = (s) => Math.min(s.at + 1, s.plan.length);
  let phase = '', flats = 0;
  function react(e) { const r = answer(e); if (r?.flash) { word = ''; taken = r.seconds; } if (e.kind === 'next' || e.kind === 'sealed') shown.pulse = 1; return r; }
  function answer(e) {
    const s = ctx.runner.state;
    if (e.kind === 'next') { flats = 0; return s.at ? { sound: 'good', gain: 0.7, rate: 1 + 0.05 * Math.min(8, s.at) } : null; }
    if (e.kind === 'placed') return { sound: s.sheet?.kind === 'patch' ? 'dry' : 'snip', gain: 0.8 }; if (e.kind === 'laid') return { sound: 'land' };
    if (e.kind === 'missed') return { sound: 'miss', flash: s.sheet?.kind === 'patch' ? 'Closer to the hip' : Math.abs(s.sheet?.x) > Math.abs(s.sheet?.v) ? 'Keep it in the middle' : 'Pull it further', kind: 'miss', seconds: 1.5 };
    if (e.kind === 'flat') return { sound: 'flat', rate: 1 + 0.12 * Math.min(6, flats++) }; if (e.kind === 'dip') return { sound: 'dip' }; if (e.kind === 'empty') return { sound: 'dry' };
    if (e.kind === 'tacky') return { sound: 'warn', gain: 0.6, flash: 'Resin is tacky', kind: 'miss', seconds: 1.6 }; if (e.kind === 'setting') return { sound: 'warn', flash: 'Nearly hard', kind: 'miss', seconds: 1.6 };
    if (e.kind === 'sealed') return { sound: 'seal' }; if (e.kind === 'over') return s.why === 'sealed' ? { sound: 'good', flash: 'Sealed', kind: 'good', seconds: 1.4 } : { sound: 'miss', flash: s.why === 'set' ? 'Hard' : 'Dry spots left', kind: 'miss', seconds: 1.8 }; return null;
  }
  clean();
  return {
    music: { heat: (s) => (s.bag.on || s.over ? 0 : 0.12 + 0.5 * s.pot.age + 0.15 * (s.pot.age >= core.TACKY_AT) + 0.23 * (s.pot.age >= core.SETTING)) }, // (grows with the age of the resin; silent the moment the bag is on)
    core, film: LOOK, linger: 2.8, demo: { skill: 0.8, words: 'Autopilot playing' }, modes: Object.entries(core.RESINS).map(([value, setsAt]) => ({ value, ...ctx.play.games[value], note: `${setsAt} seconds`, picture: new URL(`resin-${value}.webp`, ASSET).href, options: { setsAt } })), input: hands, react,
    view: (s) => [s.hand.x, s.hand.v, s.left, s.bag.pull, s.bag.vacuum, s.sheet?.lowered || 0],
    enter() { look('start', { cut: true }); }, again() { clean(); }, resize(width, height, { cut }) { upright(); look(name || 'start', { cut, seconds: 0.5 }); },
    display: (s) => ({ big: Math.ceil(s.left), small: 'sec', under: 'left', plate: ['Step', `${stepNo(s)}/${s.plan.length}`], glass: [`Resin ${STATE[resinOf(s)].toLowerCase()}`, (tall() ? !tight() : ctx.width >= 1200 && !low()) ? `\u00b7 ${s.score.toLocaleString('en-US')} ${tall() ? 'pts' : 'points'}` : ''], label: `${Math.ceil(s.left)} seconds left. Step ${stepNo(s)} of ${s.plan.length}. The resin is ${resinOf(s)}. ${s.score} points` }),
    facts: (s) => [[`${stepNo(s)}/${s.plan.length}`, 'step'], [STATE[resinOf(s)], 'resin'], [Math.ceil(s.left), 'seconds left']],
    outcome(result) {
      const { dry, wrinkles, hollows } = result.faults, of = ctx.runner.state.plan.length;
      if (result.why === 'set') return { text: 'The resin got hard first.', rows: [{ name: 'Steps', value: `${stepNo(ctx.runner.state) - 1}/${of}`, me: true }, { name: 'Bag', value: 'Not on', bad: true }] };
      return { text: result.ok ? 'Laid before it set.' : 'Sealed, but too dry.', rows: [{ name: 'Wet through', value: `${100 - dry}%`, me: true, bad: !result.ok }, { name: 'Wrinkles', value: wrinkles, bad: wrinkles > 0 }, { name: 'Hollows', value: hollows, bad: hollows > 0 }, { name: 'Time left', value: `${Math.ceil(result.left)} s` }] };
    },
    draw({ view, state: s, dt, phase: is }) {
      if (is !== phase) { const was = phase; phase = is; if (is === 'start' || is === 'loading') look('start', { cut: was === 'done' }); else if ((is === 'countdown' || is === 'running' || is === 'attract') && !s.over && name !== 'play') look('play', { seconds: is === 'attract' ? 1.6 : 1.2 }); if (is === 'countdown' && was !== 'paused') shown.step = -1; }
      const d = Math.min(dt, 0.1); travel(d); table.mist.uMist.value = tall() ? 1 : near(table.mist.uMist.value, low() && name === 'play' ? 1 : 0, d, 0.04); if (s.tick !== shown.tick || is === 'start') { shown.tick = s.tick; core.fields(s, work.bytes); work.field.needsUpdate = true; work.folds(s.wrinkles); } work.age(s.pot.age, s.pot.thickness, resinOf(s)); if (s.layers.length !== shown.layers) { shown.layers = s.layers.length; if (shown.layers) work.clear(); }
      drawEnd(s, d); drawCloths(s, view, d); drawPatches(s, view, d); drawTools(s, view, d); drawBag(s, view); guide(s, d); table.clock(s.left); { const late = Math.min(13, 0.32 * s.setsAt), last = s.over ? 0 : ease((late - s.left) / 2), tick = s.over || is !== 'running' ? 0 : last * Math.exp(-4.5 * (Math.ceil(s.left) - s.left)); shown.pulse = Math.max(0, shown.pulse - 2.6 * d); table.burn(s.over && s.why === 'set' ? 0 : s.left / s.setsAt, s.left < late ? ease((late - s.left) / 2) : 0, ctx.reducedMotion ? 0.3 * last : Math.max(tick, shown.pulse ** 2)); } if (is !== 'start' && is !== 'loading' && is !== 'countdown') (lamps ||= hud.lamps({ label: 'Steps', count: s.plan.length })).set(s.over ? (s.why === 'set' ? s.at / s.plan.length : 1) : (s.at + (toolOf(s) === 'brush' ? s.share : 0)) / s.plan.length);
      const second = Math.ceil(s.left); if (is === 'running' && !s.over && second !== shown.beat) { if (second <= 10 && second > 0 && s.time > 1) audio.cue('beat', { rate: second <= 3 ? 1.33 : 1, gain: 0.8 }); shown.beat = second; }
    },
    leave() { sounds.quiet(); },
  };
}
