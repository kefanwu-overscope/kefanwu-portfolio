// LAST CONE STANDING, the play: three robot matches, two against two. One plans thirty seconds, then drives for two minutes. This file ties the rules (ftc-core, ftc-field, ftc-minds) to the picture (ftc-robots,
// ftc-arena), the plan (ftc-plan), the hands and the sounds (ftc-sound). How it is meant: tools/studio-play-20270119/ftc.md.
import * as THREE from 'three';
import * as core from './ftc-core.js';
import { SOURCES } from './ftc-field.js';
import { loadHall } from './light-hall.js';
import { loadSurfaces } from './light-surface.js';
import { createShades } from './light-touch.js';
import { buildArena } from './ftc-arena.js';
import { buildRobots, loadRobot } from './ftc-robots.js';
import { CSS, buildPlan } from './ftc-plan.js';
import { makeSounds } from './ftc-sound.js';

const TILES = ['tile-0.3f34afb2b0801764', 'tile-1.cb157d8b0c304214', 'tile-2.8b88c54d129a531b'].map((name) => new URL(`../../assets/play/20270204/ftc/${name}.webp`, import.meta.url).href); // taken by tools/studio-play-20270119/ftc-tiles.cjs
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, PER = 5, SUN = [-2.6, 5.4, 2.9], OPEN = 17 * Math.PI / 180, DEAD = 0.2;
const ARROWS = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], down: ['ArrowDown', 'KeyS'], up: ['ArrowUp', 'KeyW'] }, UNIT = 2.1; // the hall stands round it as round a machine 1.9 m wide
const clock = (t) => `${Math.floor(Math.ceil(t) / 60)}:${String(Math.ceil(t) % 60).padStart(2, '0')}`, MATCH = ['Match 1', 'Match 2', 'Final'];

export async function create(ctx) {
  const { hud, stage, audio, renderer } = ctx, { scene, camera } = stage, own = (one) => ctx.own(one); hud.style(CSS); ctx.progress(0.1);
  const [parts, hall, [mat]] = await Promise.all([loadRobot(ctx).then((one) => { ctx.progress(0.5); return one; }), loadHall(ctx, 'line', { half: ctx.lowTier }), loadSurfaces(ctx, ['rubber-mat'], { half: true })]); ctx.progress(0.75);
  const place = { origin: [3.4, 16.35, 0.62], turn: -38, unit: UNIT }, mirror = hall.mirror({ turn: place.turn, much: 1.25, calm: 0.6, lamps: [{ at: [-1.6, 5, -2.2], size: [4.5, 1.4], light: 9 }, { at: [1.8, 5, 2.4], size: [4.5, 1.4], light: 9 }] });
  const light = stage.light({ environment: mirror, environmentIntensity: 0.62, key: 3.5, fill: 0, hemisphere: 0, from: SUN, radius: 2.3, shadowSize: ctx.lowTier ? 1024 : 2048 }); light.key.color.setRGB(1, 0.968, 0.92);
  const arena = buildArena({ own, renderer, mat, mirror, cone: parts.cone, lowTier: ctx.lowTier }), robots = buildRobots(parts, { own }), shades = createShades({ own, count: 5, order: 1 }), behind = hall.backdrop({ ...place, exposure: 1.06, blur: 1.1, light: 0.80, low: 0.25, last: true }), sounds = makeSounds(audio); scene.add(behind.mesh, arena.root, robots.root, shades.mesh);
  stage.centered = true;

  // ---- the plan ----
  const plan = buildPlan({ seed: 1 }), panel = hud.custom(plan.el, { slot: 'left', name: 'Plan' }); let going = false, trail = null; void panel;
  { const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 2 * 700), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('way', new THREE.BufferAttribute(new Float32Array(2 * 2 * 700), 2).setUsage(THREE.DynamicDrawUsage)); const list = []; for (let i = 0; i < 699; i++) list.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); g.setIndex(list);
    const m = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNow: { value: 0 } }, vertexShader: 'attribute vec2 way; varying vec2 vWay; void main() { vWay = way; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uNow; varying vec2 vWay; void main() { float dash = smoothstep(0.42, 0.5, abs(fract(vWay.x * 7.0) - 0.5) * 2.0), a = (1.0 - smoothstep(0.7, 1.0, abs(vWay.y))) * mix(0.85, 0.28, step(vWay.x, uNow)) * (0.35 + 0.65 * dash); gl_FragColor = vec4(1.0, 0.80, 0.22, a);\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n}' })); trail = new THREE.Mesh(g, m); trail.frustumCulled = false; trail.renderOrder = 2; trail.visible = false; scene.add(trail); }
  let laid = -1, longs = []; function lay() { // the way of the program, a dashed line on the floor
    if (laid === plan.moved) return; laid = plan.moved; const { path } = plan.tried, p = trail.geometry.attributes.position, w = trail.geometry.attributes.way; let long = 0, n = 0; longs = []; let last = path[0];
    path.forEach(([x, y], i) => { const d = Math.hypot(x - last[0], y - last[1]); long += d; longs.push(long); if (i && d < 0.004 && i < path.length - 1 || n >= 700) { return; } const dx = d > 1e-5 ? (x - last[0]) / d : 1, dy = d > 1e-5 ? (y - last[1]) / d : 0, h = 0.017; p.setXYZ(2 * n, x - dy * h, 0.006, -(y + dx * h)); p.setXYZ(2 * n + 1, x + dy * h, 0.006, -(y - dx * h)); w.setXY(2 * n, long, -1); w.setXY(2 * n + 1, long, 1); n++; last = [x, y]; });
    trail.geometry.setDrawRange(0, Math.max(0, 6 * (n - 1))); p.needsUpdate = w.needsUpdate = true;
  }

  // ---- hands: arrows or W A S D, Space; a mouse held on the field; a thumb pad and the large button; a gamepad ----
  const act = hud.button({ label: 'Take', name: 'act', slot: 'right', hold: true, main: true, silent: true, keys: ['Space'], hint: 'Space' }), go = hud.button({ label: 'Go', name: 'go', slot: 'right', main: true, keys: ['Enter'], hint: 'Enter', onPress() { going = true; } }), undo = hud.button({ label: 'Undo', name: 'undo', slot: 'right', second: true, keys: ['Backspace'], hint: 'Back', onPress() { plan.undo(); } });
  let thumb = null, lead = null, fast = false, tapped = 0, pad = null, before = [], latest = { x: 0, y: 0 }, planning = null, planState = null; const show = hud.parts.pad('Drive', { slot: 'left', onMove(x, y) { push(x === null || x === undefined ? null : [x, y]); } }); show(0.5, 0.5);
  function push(at) { thumb = at ? [2 * at[0] - 1, 2 * at[1] - 1] : null; show(at ? clamp(at[0], 0.1, 0.9) : 0.5, at ? clamp(at[1], 0.16, 0.84) : 0.5); }
  const beside = (p) => { const b = show.el.getBoundingClientRect(); return b.width > 0 && p.x > b.left - 50 && p.x < b.right + 14 && p.y > b.top - 34 ? b : null; }; let astray = null; // (a thumb that comes down a little beside the slanted pad drives too)
  hud.keys([[['←', '↑', '→', '↓'], 'Drive'], [['Space'], 'Take, lift, drop'], [['Q', 'E'], 'Turn']]);
  const ray = new THREE.Vector3(), floorAt = (p) => { ray.set(2 * p.x / ctx.width - 1, 1 - 2 * p.y / ctx.height, 0.5).unproject(camera).sub(camera.position); if (ray.y > -1e-3) return null; const t = -camera.position.y / ray.y; return { x: camera.position.x + ray.x * t, y: -(camera.position.z + ray.z * t) }; };
  ctx.input.on('key', (code) => { for (const [name, codes] of Object.entries(ARROWS)) if (codes.includes(code)) latest[name === 'left' || name === 'right' ? 'x' : 'y'] = name === 'left' || name === 'down' ? -1 : 1; if (planning && ctx.phase === 'running') { const way = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[Object.keys(ARROWS).find((k) => ARROWS[k].includes(code))]; if (way) plan.move(...way); else if (code === 'Space') tapPole(plan.chosen); else if (code === 'KeyP') plan.park(plan.corner || -1); } });
  const tapPole = (i) => { if (plan.pole(i)) audio.cue('ring', { gain: 0.8 }); };
  const poleAt = (p) => { let best = -1, least = 34 * 34; const v = new THREE.Vector3(); core.POLES.forEach((o, i) => { for (const h of [0, o.h * 0.5, o.h]) { v.set(o.x, h, -o.y).project(camera); const dx = (v.x + 1) / 2 * ctx.width - p.x, dy = (1 - v.y) / 2 * ctx.height - p.y, d = dx * dx + dy * dy; if (d < least) { least = d; best = i; } } }); return best; };
  ctx.input.on('tap', (p) => { if (ctx.phase !== 'running') return; if (planning) { const i = poleAt(p); if (i >= 0) { tapPole(i); return; } const at = floorAt(p); if (at && Math.abs(at.x) > 1.1 && Math.abs(at.x) < 2 && at.y < -1.1 && at.y > -2.1) plan.park(Math.sign(at.x)); } else if (p.seconds < 0.25 && (p.type === 'mouse' || !beside(p))) tapped = 0.09; });
  ctx.input.on('down', (p) => { if (ctx.phase !== 'running' || planning) return; if (p.type !== 'mouse' && beside(p)) astray = p; else lead ??= p; }); ctx.input.on('up', (p) => { if (p === lead) lead = null; if (p === astray) { astray = null; push(null); } });
  const axis = (less, more, k) => { const a = less.some((c) => ctx.input.down(c)), b = more.some((c) => ctx.input.down(c)); return a && b ? latest[k] : b - a; }, stick = (v) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));
  function poll() { pad = null; for (const one of navigator.getGamepads?.() || []) if (one?.connected && one.buttons.length > 7) { pad = one; break; } if (!pad) { before = []; return; } const hit = (k) => { const on = !!pad.buttons[k]?.pressed, was = before[k]; before[k] = on; return on && !was; }, start = hit(9), a = hit(0), b = hit(1), way = [[14, -1, 0], [15, 1, 0], [12, 0, 1], [13, 0, -1]].filter(([k]) => hit(k))[0]; if (ctx.phase === 'running') { if (planning) { if (start) going = true; if (a) tapPole(plan.chosen); if (b) plan.undo(); if (way) plan.move(way[1], way[2]); } else if (start) ctx.act.pause(); } else if (ctx.phase !== 'countdown' && (start || a)) ctx.phase === 'paused' ? ctx.act.resume() : ctx.act.start(); }
  function read(state) {
    if (state.phase === 'plan') return { program: plan.program, go: going }; if (state.phase === 'own') { if (act.held || pad?.buttons[0]?.pressed) fast = true; return { fast }; } let x = axis(ARROWS.left, ARROWS.right, 'x'), y = axis(ARROWS.down, ARROWS.up, 'y'), turn = ctx.input.axis(['KeyE'], ['KeyQ']), press = act.held || tapped > 0; if (astray) { if (ctx.input.pointers.has(astray.id)) { const b = show.el.getBoundingClientRect(); push([clamp((astray.x - b.left) / b.width), clamp((astray.y - b.top) / b.height)]); } else { astray = null; push(null); } }
    if (!x && !y && thumb) { const d = Math.hypot(...thumb); if (d > 0.22) { const s = Math.min(1, (d - 0.1) / 0.6) / d; x = thumb[0] * s; y = -thumb[1] * s; } }
    if (!x && !y && lead && ctx.input.pointers.has(lead.id) && lead.seconds > 0.12) { const at = floorAt(lead), r = state.robots[0]; if (at) { const dx = at.x - r.x, dy = at.y - r.y, d = Math.hypot(dx, dy); if (d > 0.07) { const s = Math.min(1, d / 0.35) / d; x = dx * s; y = dy * s; } } }
    if (pad) { const px = stick(pad.axes[0] || 0), py = stick(pad.axes[1] || 0); if (!x && !y) { x = px || (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0); y = -py || (pad.buttons[12]?.pressed ? 1 : 0) - (pad.buttons[13]?.pressed ? 1 : 0); } turn ||= -stick(pad.axes[2] || 0) || (pad.buttons[4]?.pressed ? 1 : 0) - (pad.buttons[5]?.pressed ? 1 : 0); press ||= !!pad.buttons[0]?.pressed || !!pad.buttons[7]?.pressed; }
    return { x, y, act: press, turn };
  }

  // ---- the camera: over the visitor's own wall, going along with the robot; for the plan from above; before the start low beside the robot ----
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3(); let cut = true, close = 0, show_ = 0, shake = 0, follow = [0, 0];
  function aim(state, dt, phase, r) {
    const f = hud.free(), W = ctx.width, H = ctx.height, tan = Math.tan(OPEN), wide = f.width / H * 2 * tan, tall = f.height / H * 2 * tan, ratio = wide / tall, upright = ratio < 1.1, inPlan = state.phase === 'plan' && (phase === 'running' || phase === 'paused');
    const k = 1 - Math.exp(-dt * 2.6), ahead = H > W ? 0.6 : 0; if (cut) follow = [r.x, r.y]; else { follow[0] += (r.x + ahead * (r.vx || 0) - follow[0]) * k; follow[1] += (r.y + ahead * (r.vy || 0) - follow[1]) * k; } // (upright one sees a part of the field: the picture runs ahead by what the camera lags; the robot of the plan has no speed)
    // `at` stands at the point (px, py) of the picture, seen from `yaw` and `pitch`, `D` away (the frame keeps the camera's own middle in the middle of the free part)
    const per = 2 * tan / H, midX = f.x + f.width / 2, midY = f.y + f.height / 2, from = (at, yaw, pitch, D, px = midX, py = midY) => { const p = pitch * Math.PI / 180, m = -(px - midX) * per * D, q = (py - midY) * per * D, c = Math.cos(p), n = Math.sin(p); wantLook.set(at[0] + Math.cos(yaw) * m - Math.sin(yaw) * n * q, at[1] + c * q, at[2] - Math.sin(yaw) * m - Math.cos(yaw) * n * q); wantEye.set(wantLook.x + Math.sin(yaw) * c * D, wantLook.y + n * D, wantLook.z + Math.cos(yaw) * c * D); };
    const short = !upright && H > 1.2 * W, top_ = f.y - 16, low_ = f.y + f.height + 22; // (held upright, and what is free is wider than high: a short phone, a tablet. Every pixel between the line above and the buttons counts)
    if (phase === 'start' || phase === 'loading') { const beside = W > 900 && W > H * 1.25, size = beside ? Math.min(H * 0.50, W * 0.34) : Math.min(f.height, f.width * 0.8); from([r.x + 0.02, 0.27, -r.y], 0.72, 17, 0.72 / (size * per), beside ? W * 0.795 : midX, beside ? H * 0.385 : midY); }
    else if (inPlan) { if (short) from([0, 0.05, 0.05], 0, 70, Math.max(3.55 / ((low_ - top_) * per), 3.9 / wide), midX, (top_ + low_) / 2); else if (upright) from([0, 0.1, 0.05], 0, 74, Math.max(3.9 / wide, 3.6 / tall)); else { const top = H * 0.07, low = H * (H < 500 ? 0.98 : 0.80); from([0, 0.05, 0.05], 0, 62, Math.max(3.42 / ((low - top) * per), 4.0 / wide), W * (H < 500 ? 0.585 : 0.5), (top + low) / 2); } }
    else if (upright || short) { const high = short ? (low_ - top_) * per : tall, D = Math.max(2.85 / wide, (short ? clamp((low_ - top_) / 115, 2.1, 2.9) : 2.75) / high), half = Math.max(0, 1.95 - wide * D / 2), deep = Math.max(0.1, 2.55 - high * D / 2 / Math.sin(58 * Math.PI / 180)); from([clamp(follow[0], -half, half), 0.16, clamp(-follow[1] - 0.12, -deep - 0.1, deep)], 0, 58, D, midX, short ? (top_ + low_) / 2 : midY); }
    else { // near and low while the robot works by itself, with the hall behind it; from the wall while one drives, nearer when a cone goes up
      const alone = ['ready', 'own'].includes(state.phase), near = ['raise', 'up', 'turn'].includes(state.robots[0].arm) ? 1 : 0; close += (near - close) * (cut ? 1 : 1 - Math.exp(-dt * 1.8)); show_ += ((alone ? 1 : 0) - show_) * (cut ? 1 : 1 - Math.exp(-dt * 1.5));
      const D = Math.min(Math.max(3.55 / wide, 2.46 / tall), 5.0) * (1 - 0.08 * close) * mix(1, 0.74, show_), half = Math.max(0.55, 2.0 - wide * D / 2), pan = clamp(follow[0] * 0.56, -half, half); from([pan, mix(0.14, 0.24, show_), clamp(-follow[1] * 0.56 - 0.02, -0.72, 0.72)], 0.09 * pan + show_ * (0.34 + 0.12 * Math.sin(state.time * 0.35)), mix(35, 16.5, show_), D); }
    const s = cut || ctx.reducedMotion && dt > 0 && phase !== 'running' ? 1 : 1 - Math.exp(-dt * (phase === 'running' ? 4.2 : 2.4)); eye.lerp(wantEye, s); look.lerp(wantLook, s); cut = false; shake *= Math.exp(-dt * 9); camera.fov = 2 * 17; camera.near = 0.08; camera.far = 60; camera.position.copy(eye); if (shake > 0.001 && !ctx.reducedMotion) { camera.position.x += Math.sin(ctx.time * 71) * 0.012 * shake; camera.position.y += Math.cos(ctx.time * 63) * 0.010 * shake; } camera.up.set(0, 1, 0); camera.lookAt(look); camera.updateProjectionMatrix(); light.follow(new THREE.Vector3(look.x * 0.3, 0, 0), 2.45);
  }

  // ---- words ----
  let level = 0, mine = 0, label = '', called = '', idle = null, lastPhase = '', speeds = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), standing = '';
  const word = (text) => { if (text !== label) { label = text; act.label(text); } }, seconds = (state) => (state.phase === 'ready' ? core.OWN : state.phase === 'switch' ? core.HAND : Math.max(0, state.left));
  const call = (text, big = 0.7) => { if (called !== text) { called = text; hud.parts.call(text, { big: true, seconds: big }); } };
  function screens(state, phase) {
    const inPlan = state.phase === 'plan' && phase === 'running'; if (inPlan !== planning) { planning = inPlan; plan.el.hidden = !inPlan; go.hide(!inPlan); undo.hide(!inPlan); show.el.hidden = inPlan; if (!inPlan) hud.parts.tags?.([]); }
    if (phase !== 'running') return; const s = state.phase, t = state.left, rest = s === 'plan' || s === 'ready' || s === 'own' && fast; if (s === 'own') word('Faster'); if (rest !== idle) { idle = rest; act.hide(rest); }
    if (s === 'ready') { const n = Math.ceil(t / 0.7); if (n > 0 && n < 4) { if (called !== String(n)) audio.cue('tick'); call(String(n)); } } else if (s === 'own' && lastPhase !== 'own') { audio.cue('go'); call('Auto', 1.0); } else if (s === 'switch' && lastPhase !== 'switch') { audio.cue('horn'); call('Ready', 1.5); } else if (s === 'hand' && lastPhase !== 'hand') { audio.cue('go'); call('Drive', 0.8); } lastPhase = s;
  }

  const game = {
    core, countdown: false, linger: 1.6, demo: { skill: 0.85 }, film: 1.06, options: (mode) => ({ level: Number(mode || 0) }),
    modes: MATCH.map((name, i) => ({ value: String(i), label: name, note: ['Easy rivals', 'Quick rivals', 'They want lines'][i], picture: TILES[i] })),
    mode(value) { level = Number(value || 0); },
    // after a match won the large button goes on to the next one, as the line above it says; to play the same one again is the small one
    screen(state) { const el = state === 'done' && hud.look?.el, yes = el && el.querySelector('.end .yes'), offer = el && el.querySelector('.end [data-do="offer"]'); if (yes && offer) { yes.className = 'up'; offer.className = 'yes heavy up'; yes.before(offer); hud.look.focus(); } },
    input: read,
    view(state) { return state.robots.flatMap((r) => [r.x, r.y, r.a, r.roll, r.slip]); },
    enter() { cut = true; }, resize() { cut = true; },
    again() { going = fast = false; mine = 0; tapped = 0; lead = astray = null; push(null); called = ''; lastPhase = ''; arena.clear(); laid = -1; plan.reset(); cut = ctx.phase === 'loading'; sounds.quiet(); },
    draw({ view: n, state, events, dt, time, phase }) {
      poll(); tapped = Math.max(0, tapped - dt); screens(state, phase); const before_ = phase === 'start' || phase === 'loading';
      const trying = state.phase === 'plan' && !before_, seen = trying ? plan.sim : state; if (trying) { plan.step(dt); if (planning) { plan.paint(); plan.stand(ctx.width, ctx.height, undo.el ?? plan.el.ownerDocument.querySelector('.play-hud .hands .right button')); } lay(); } trail.visible = trying; if (trying) trail.material.uniforms.uNow.value = longs[Math.min(longs.length - 1, Math.floor(plan.sim.time / plan.tried.each))] ?? 0;
      for (const one of [...events, ...(trying ? plan.sim.events : [])]) { arena.event(one); if (one.type === 'placed' && one.k === 0 && one.pole >= 0 && phase === 'running' && state.phase === 'hand') mine++; if (one.type === 'bump' && one.k === 0 && one.hard > 0.4) shake = Math.max(shake, one.hard); if (one.type === 'bump' && one.other === 0) shake = Math.max(shake, one.hard); }
      const drawn = state.robots.map((r, k) => { const from = trying && !k ? plan.sim.robots[0] : r, five = trying && !k ? [from.x, from.y, from.a, from.roll, from.slip] : n.slice(PER * k, PER * k + PER), v = speeds[k], ax = dt > 0 ? clamp((from.vx - v[0]) / Math.max(dt, 0.008), -7, 7) : 0, ay = dt > 0 ? clamp((from.vy - v[1]) / Math.max(dt, 0.008), -7, 7) : 0, e = 1 - Math.exp(-dt * 9); v[0] = from.vx; v[1] = from.vy; const c = Math.cos(from.a), q = Math.sin(from.a), high = 0.0045 * (1 + 1.6 * from.lift); v[2] += ((ax * c + ay * q) * high - v[2]) * e; v[3] += ((-ax * q + ay * c) * high - v[3]) * e;
        const one = robots.pose(k, from, five, [v[2], v[3]]); shades.set(k, { x: five[0] + 0.023 * Math.cos(five[2]), y: 0.0015, z: -(five[1] + 0.023 * Math.sin(five[2])), heading: five[2], wide: 0.42, deep: 0.38, soft: 0.075, dark: 0.55 }); return { cone: one.cone, holds: one.holds, white: from.cone?.white, side: from.side, x: five[0], y: five[1], a: five[2], out: from.out }; });
      const me = state.robots[0], hand = state.phase === 'hand' && (phase === 'running' || phase === 'attract' || phase === 'paused'); let target = null;
      if (hand) { const raised = ['raise', 'up', 'turn'].includes(me.arm), miss = me.cone && raised ? core.off(state, me) : 9; target = { pole: me.cone && me.arm !== 'bring' ? me.pole : me.cone ? me.pole : -1, good: miss < core.FIT.clean, near: miss < core.FIT.catch, source: !me.cone && me.source ? me.source : null, close: false, park: null, land: null };
        if (target.source) { target.close = me.arm === 'reach' || core.ready(me); } if (me.cone && raised) { const at = core.ringOf(me, core.wanted(me)); target.land = { x: at.x + at.vx * core.TIME.turn, y: at.y + at.vy * core.TIME.turn }; } if (state.left < 9 && !me.cone) target.park = { x: Math.sign(me.x || 1) * 1.55, y: -1.55 };
        word(me.arm === 'loaded' || me.arm === 'bring' ? 'Lift' : raised ? 'Drop' : 'Take'); }
      if (trying && planning) { target = { pole: plan.chosen, good: false, near: false }; tags(); } else if (phase === 'running') hints(state, me, hand ? target : null);
      arena.draw(seen, drawn, dt, time, target); if (phase === 'running') sounds.set(state); else if (standing !== phase) sounds.quiet(); standing = phase;
      if (ctx.photo) { stage.centered = false; camera.clearViewOffset?.(); ctx.photo(camera, state); camera.updateProjectionMatrix(); } else aim(state, dt, phase, trying ? { x: 0, y: 0 } : { x: n[0], y: n[1] });
    },
    display(state) {
      if (state.phase === 'plan') { const t = plan.tried; return { big: t.score, plate: ['Plan', `${Math.round(t.seconds)} of 30 s`], glass: 'Tap poles', label: `Your plan brings ${t.score} points in ${Math.round(t.seconds)} seconds` }; }
      const last = state.phase === 'hand' && state.left <= core.LAST, own_ = state.phase === 'own' || state.phase === 'ready'; return { big: state.scores[0], plate: [own_ ? 'Auto' : last ? 'Double' : MATCH[state.level], clock(seconds(state))], glass: ['Rivals', String(state.scores[1])], share: clamp(1 - state.left / (own_ ? core.OWN : core.HAND)), tell: undefined, label: `You ${state.scores[0]}, rivals ${state.scores[1]}, ${Math.ceil(state.left)} seconds` };
    },
    facts(state) { return state.phase === 'plan' ? [[String(plan.tried.placed), 'Cones planned'], [`${Math.round(plan.tried.seconds)} s`, 'Of 30 s']] : [[`${state.scores[0]}:${state.scores[1]}`, 'Points'], [`${state.held[0]}:${state.held[1]}`, 'Poles'], [String(state.lines[0].length), 'Lines']]; },
    music: { heat: (s) => (s.phase === 'plan' || s.phase === 'ready' ? 0 : s.phase === 'own' ? 0.25 : clamp(0.35 + 0.35 * (s.left <= core.LAST) + 0.3 * clamp(1 - Math.abs(s.scores[0] - s.scores[1]) / 60))) },
    react(one) {
      const mine = one.k === 0, us = one.side === 0;
      switch (one.type) {
        case 'take': return mine ? { sound: 'grip' } : null; case 'ready': return mine ? { sound: 'ring' } : null;
        case 'clack': return { sound: 'clack', gain: mine ? 1 : 0.35, rate: 0.9 + 0.12 * core.POLES[one.pole].size };
        case 'placed': return !mine ? null : { flash: one.white ? 'Locked' : one.points ? `+${one.points + core.POLE}` : 'Yours already', tone: 'good', seconds: 0.7 };
        case 'line': return us ? { sound: 'line', flash: one.many > 1 ? `${one.many} lines` : 'Line +10', tone: 'good', seconds: 1 } : { sound: 'lost', gain: 0.7, flash: 'Their line', tone: 'miss', seconds: 0.9 };
        case 'broken': return us ? { sound: 'lost', flash: 'Line broken', tone: 'miss', seconds: 0.9 } : null;
        case 'miss': return mine ? { sound: 'miss', flash: 'Missed', tone: 'miss' } : null; case 'knocked': return mine ? { sound: 'miss', flash: 'Knocked out', tone: 'miss' } : null;
        case 'floor': return { sound: 'floor', gain: 0.5 * one.hard }; case 'bump': return mine || one.other === 0 ? { sound: 'touch', gain: 0.25 + 0.6 * one.hard } : null;
        case 'far': return mine ? { flash: 'Closer', tone: 'miss', seconds: 0.5 } : null;
        case 'last': return { sound: 'horn', gain: 0.8, flash: 'Double points', tone: 'good', seconds: 1.6 }; case 'tick': return { sound: 'tick' }; case 'park': return mine ? { sound: 'good', flash: 'Parked +10', tone: 'good' } : null; case 'over': return { sound: 'horn' }; default: return null;
      }
    },
    outcome(result) {
      const { ok, score, them, poles, lines, theirs, placed } = result, more = ok && level < 2; return { head: ok ? 'Won' : score === them ? 'Even' : 'Lost', text: ok ? (level === 2 ? 'The last cone was yours.' : 'On to the next match.') : them - score < 25 ? 'That close.' : 'Break their lines first.',
        rows: [{ name: 'You', value: String(score), me: true }, { name: 'Rivals', value: String(them) }], facts: [[`${poles}:${theirs[0]}`, 'Poles'], [`${lines}:${theirs[1]}`, 'Lines'], [String(placed), 'Your cones']],
        ...(more ? { offer: { label: 'Next', run: () => { ctx.act.mode(String(level + 1)).then(() => ctx.act.start()); } } } : {}) };
    },
    leave() { sounds.quiet(); },
  };
  const v3 = new THREE.Vector3(); function tags() { const list = plan.poles.map((i, k) => { const p = core.POLES[i]; v3.set(p.x, p.h + 0.09, -p.y).project(camera); return { x: (v3.x + 1) / 2, y: (1 - v3.y) / 2, place: String(k + 1), color: '#e3201b', size: 0.8 }; }); hud.parts.tags?.(list); }
  // over the pole where the cone will go what it is worth; until the first two cones are placed also where the next cone waits
  function hints(state, me, target) { const list = [], tag = (x, h, y, place, color) => { v3.set(x, h, -y).project(camera); list.push({ x: (v3.x + 1) / 2, y: (1 - v3.y) / 2, place, color, size: 0.85 }); }; if (target && target.pole >= 0) { const p = core.POLES[target.pole], double = state.left <= core.LAST ? 2 : 1; tag(p.x, p.h + 0.10, p.y, `+${(p.points + (state.poles[target.pole].owner === 0 ? 0 : core.POLE)) * double}`, target.good ? '#1fae55' : '#e3201b'); } else if (target?.source && mine < 2) tag(target.source.x, 0.36, target.source.y, 'Cone', '#e3201b'); hud.parts.tags?.(list); }
  ctx.plan = plan; // for tests and films, as ctx.photo (camera, state) is: a camera of their own
  plan.el.hidden = true; go.hide(true); undo.hide(true); void planState; void SOURCES; void mix; return game;
}
