// STRETCH GOAL (project materialTest): the machine of the hall seen closer. Rules: stretch-core.js. The tester is the project's own model, 1.55 times its size
// as in the hall; crank, scale, clock and the points where things break belong to the arcade. Notes: tools/studio-play-20270119/stretch.md.
import * as core from './stretch-core.js';
import { buildMachine, STAND, SCALE } from './stretch-machine.js';
import { fabric, film, rod } from './stretch-samples.js';
import { makeLens } from './stretch-focus.js';
import { FILM } from './stretch-hall.js';
import { curveScreen } from './stretch-screen.js';
import { crankControl, CSS } from './stretch-crank.js';
import { makeSounds, voiceOf } from './stretch-sound.js';

const { clamp, mix, smooth, MATERIALS } = core, UNIT = 0.001 * SCALE, NOSE_DOWN = 354.965 + 2.965 + 105 - 737; // metres a millimetre of the tester; the crosshead's way at which the nose touches the rod
const TURN = 40 * Math.PI / 180, PARK = 300; // the bending kit stands turned towards the player; mm from the sample at which the carriage waits
const KIT = 'material-test-20270118/bending.b6fd1990d8fba06d.glb.gz', FINISH = { 'Turned steel': ['#b2b6b9', 0.27, 0.95], 'Ground tool steel': ['#97928e', 0.34, 0.92, 'x'], 'Ground support block': ['#9a948f', 0.40, 0.92, 'd'], 'Dark tool steel': ['#6e6762', 0.36, 0.78, 'y'], 'Blackened steel': ['#2c2e30', 0.40, 0.6], 'Hardened steel': ['#b4b8ba', 0.28, 0.95], 'Spring wire': ['#b5b8ba', 0.26, 0.95], 'Dark recess': ['#26282a', 0.6, 0.2] }; // colour, roughness, metal (the project page's, from the photograph of the kit), and which way it was ground
const SLOW = Object.freeze({ rate: 0.13, until: 0.62 }); // the break is told slower than it happens: at this rate for so many seconds, then it catches up (the scene only, the rules run on)

// Ground steel shows the lines of the stone, along the bar ('x'), up the blade ('y') or slantwise ('d'): hardly in its colour, mostly in how its light is drawn out. They come from one small picture of chance numbers, whose
// smaller copies are even: so they end by themselves before they are finer than the picture's points. (The kit's whole numbers are hundredths of a millimetre.)
function grinding(ctx) {
  const { THREE: T } = ctx, w = 32, h = 256, data = new Uint8Array(w * h); let n = 7; for (let i = 0; i < data.length; i++) { n = (n * 16807) % 2147483647; data[i] = n % 256; }
  const lines = ctx.own(new T.DataTexture(data, w, h, T.RedFormat)); lines.wrapS = lines.wrapT = T.RepeatWrapping; lines.magFilter = T.LinearFilter; lines.minFilter = T.LinearMipmapLinearFilter; lines.generateMipmaps = true; lines.anisotropy = 4; lines.needsUpdate = true;
  return (material, way) => {
    const along = { x: 'vec2(p.x * 0.04, (p.y + p.z) * 5.0)', y: 'vec2(p.y * 0.04, (p.x + p.z) * 4.0)', d: 'vec2((p.x + p.y) * 0.035, (p.x - p.y + p.z) * 5.0)', turned: 'vec2(atan(p.x, p.z) * 0.6, p.y * 5.0)' }[way], shade = { // dark in the joint in which a block stands on the bar; the bar darker towards the bench, and its upper edge a line of light
      x: ' * (mix(0.42, 1.12, smoothstep(0.0, 17.0, p.y)) + 1.1 * smoothstep(19.2, 19.5, p.y) * (1.0 - smoothstep(19.86, 19.95, p.y)))', y: '', turned: '', d: ' * mix(0.25, 1.0, smoothstep(0.0, 1.1, p.y - 20.1))' }[way];
    material.customProgramCacheKey = () => `stretch ground ${way}`; material.onBeforeCompile = (shader) => {
      shader.uniforms.uLines = { value: lines }; shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vGround;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGround = (position - 32768.0) * 0.01;');
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vGround; uniform sampler2D uLines;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>\n\tvec3 p = vGround; float line = texture2D(uLines, ${along} * vec2(${(1 / w).toFixed(6)}, ${(1 / h).toFixed(6)})).r - 0.5; diffuseColor.rgb *= (1.0 + 0.05 * line)${shade};`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp(roughnessFactor + 0.05 * line, 0.12, 1.0);')
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n\tradiance *= 1.7;'); // (dark ground steel needs more of the hall in it, else it looks like stained wood)
    };
  };
}

export async function create(ctx) {
  const { THREE: T, hud, input, stage, reducedMotion: calm } = ctx, { camera } = stage; camera.near = 0.08; camera.far = 40; hud.style(CSS); ctx.progress(0.1);
  const m = await buildMachine(ctx), { bench, rise, sets, crank, scale } = m;
  // ---- the bending kit and the samples ----
  const kit = await ctx.models.file(KIT), kitMaterials = new Map(), ground = grinding(ctx), fixture = kit.root.getObjectByName('fixture'), nose = kit.root.getObjectByName('nose'), low = new T.Group(), high = new T.Group(); ctx.progress(0.75);
  for (const [part, into] of [[fixture, low], [nose, high]]) { part.traverse((o) => { if (!o.isMesh) return; const f = FINISH[o.material.name] || ['#8b8f93', 0.4, 0.7], name = `${o.material.name}${part === nose ? ' above' : ''}`; if (!kitMaterials.has(name)) { const made = ctx.own(new T.MeshStandardMaterial({ color: f[0], roughness: f[1], metalness: f[2] })); if (f[3]) ground(made, part === nose && f[3] === 'x' ? 'turned' : f[3]); kitMaterials.set(name, made); } o.material = kitMaterials.get(name); }); into.add(part); part.position.set(0, 0, 0); }
  low.position.y = 300; high.position.y = 737 - 105; low.rotation.y = high.rotation.y = TURN; bench.add(low); rise.add(high);
  const samples = { fabric: fabric(ctx), film: film(ctx), rod: rod(ctx) }, held = new T.Group(); for (const one of Object.values(samples)) held.add(one.group); bench.add(held); bench.name = 'stretch-bench'; held.name = 'stretch-sample';
  // ---- the machine's screen: on an arm at the board, or on its own foot beside the sample ----
  const screen = curveScreen(ctx), stand = new T.Group(), dark = ctx.own(new T.MeshPhysicalMaterial({ color: 0x0d1016, roughness: 0.30, clearcoat: 0.5, clearcoatRoughness: 0.2 })), metal = ctx.own(new T.MeshStandardMaterial({ color: 0xa9aeb3, roughness: 0.3, metalness: 0.9 }));
  { const plate = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI); return s; };
    const shell = new T.Mesh(ctx.own(new T.ExtrudeGeometry(plate(1.55, 1.05, 0.035), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 8 })), dark), glass = new T.Mesh(ctx.own(new T.PlaneGeometry(1.5, 1)), ctx.own(new T.MeshBasicMaterial({ map: screen.map, toneMapped: false }))); shell.position.z = -0.063; glass.position.z = 0.0022; shell.castShadow = shell.receiveShadow = true; stand.name = 'stretch-screen'; stand.add(shell, glass); m.machine.add(stand); }
  const arm = new T.Mesh(ctx.own(new T.CylinderGeometry(0.0042, 0.0042, 1, 16)), dark); arm.castShadow = true; m.machine.add(arm);

  // ---- the lens: before the machine only the hall is soft (its picture is), close to the sample the tester's column and the board behind it are too ----
  const lens = makeLens(ctx); let softer = 0, bodySoft = false, fine = false; const behind = [...m.hall, ...m.body]; m.carriage.group.traverse((o) => { if (o.isMesh) m.small.push(o); }); for (const set of [low, high]) set.traverse((o) => { if (o.isMesh && (o.geometry.index?.count ?? 999) < 150) m.small.push(o); }); for (const one of m.small) one.castShadow = false;
  function focus(dt, cut) { // softer: 0 standing before the machine, 1 close to the sample
    softer = cut ? near : softer + (near - softer) * (1 - Math.exp(-dt / 0.30)); const swapAt = 0.35, over = softer > swapAt; for (const one of m.fine) one.visible = softer > 0.04; if (over !== bodySoft) { bodySoft = over; lens.set(behind, over); } if (softer > 0.9 !== fine) { fine = !fine; for (const one of m.small) one.castShadow = fine; for (const one of m.around) one.castShadow = !fine; }
    lens.focus = now.far; lens.base = 0; lens.far = 0.007 * smooth((softer - swapAt) / (1 - swapAt)); m.room.wide(1 - smooth(softer)); }

  // ---- the controls ----
  const live = () => ['countdown', 'running'].includes(ctx.phase), bank = hud.button({ label: 'Bank', slot: 'left', main: true, keys: ['Space'], hint: 'Space' }), wheel = crankControl({ input, live }); hud.custom(wheel.el, { slot: 'right', name: 'crank' }); ctx.own(wheel); const lamps = hud.lamps({ count: 5, label: 'Samples' }); hud.keys([[['\u2192'], 'Pull'], [['Space'], 'Bank']]);
  const voice = makeSounds(ctx.audio);

  // ---- the camera: one long shot ----
  // centre in the hall's metres, tall: metres of the machine over the free part of the picture, far: metres away, fx, fy: where in that part the centre stands
  const now = { x: 0, y: 1.5, z: 0, yaw: 20, pitch: 2, tall: 3, far: 5, over: 0, fx: 0.5, fy: 0.5, lamp: 1.6 }, goal = { ...now }, spot = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), way = new T.Vector3(), c = new T.Vector3(), full = { w: ctx.width, h: ctx.height }; let shown = 1, folds = false, hung = 0, free = null, near = 0, push = 0, jolt = 0, tense = 0, neckNow = 0;
  const at = (y) => STAND[1] + y * UNIT, area = () => (free = hud.free()), layout = () => hud.look?.layout || (full.w < 0.9 * full.h || full.w < 640 ? 'tall' : full.h < 500 ? 'low' : 'wide'), unit = () => (layout() === 'wide' ? parseFloat(hud.look?.el.style.getPropertyValue('--base')) || Math.min(full.w / 1440, full.h / 900) : 1);
  // the machine as one stands before it, the next sample waiting in the carriage at its side. At the end one looks up the scale to its lamp, as at a
  // strongman's bell, while the light climbs to the score
  function wide(end = false) {
    const r = area(), L = layout(); if (!end && stands(r, L)) return; if (L === 'tall') { // (a very short phone has no room for the whole machine at the end: then its sign and its lamp stand between the score and the list)
      const little = r.height < 130, high = end ? (little ? 1.75 : 4.1) : 3.5, room = end || !little ? r.height : 184; Object.assign(goal, { x: 0.04, y: end && little ? 2.95 : end ? 1.97 : 1.92, z: 0, yaw: -8, pitch: end ? -2 : 2, far: 7.4, tall: high * r.height / room, fx: 0.5, fy: end || !little ? 0.5 : 0.5 + 18 / r.height, over: 0, lamp: 1.9 }); return; }
    const slim = r.width / r.height < 1.15, tall = Math.max(slim ? 3.5 : 3.05, 2.1 * r.height / r.width) * (end ? slim ? 1.24 : 1.12 : 1);
    Object.assign(goal, { x: -0.02, y: (slim ? 1.86 : 1.82) + (end ? 0.22 : 0), z: 0, yaw: 16, pitch: end ? -3 : 2, far: 4.6, tall, fx: slim ? 0.5 : 0.42, fy: 0.5, over: 0, lamp: 1.9 });
  }
  // On the start screen the machine is as large as it can be without any of it behind the name, the button, the keys or the sentence. Its outline: the plinth, the board with the wheel before it, the sign, the scale of light, its lamp
  // [from x, to x, from y, to y, from z, to z] in metres; what stands on the screen is asked where it is (where it will be, while it still slides in).
  const OUTLINE = [[-0.97, 0.97, 0, 0.42, -0.62, 0.63], [-0.96, 0.95, 0.42, 2.66, -0.60, -0.20], [-0.80, 0.62, 0.42, 1.25, 0.10, 0.50], [-0.92, 0.44, 2.6, 3.48, -0.52, -0.38], [0.42, 0.90, 0.42, 3.74, -0.52, -0.22], [0.52, 0.80, 3.7, 3.92, -0.46, -0.20]], eye = new T.PerspectiveCamera(30, 1, 0.1, 50); let place = null, placed = '', asked = 0, size = 0;
  function outline(yaw, pitch, far, y) { ctx.place({ center: spot.set(0, y, 0), yaw, pitch, distance: far }, eye); const k = far * Math.tan(15 * Math.PI / 180); return OUTLINE.map(([x0, x1, y0, y1, z0, z1]) => { const u = [], v = []; for (let i = 0; i < 8; i++) { a.set(i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0).project(eye); u.push(a.x * k); v.push(-a.y * k); } return [Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v)]; }); }
  function standing() { // the rectangles of what is on the start screen
    const root = hud.look?.el, sheet = root?.querySelector('.start'); if (!sheet) return null; const going = root.getAnimations({ subtree: true }).filter((one) => one.playState !== 'finished' && one.effect.getComputedTiming().endTime !== Infinity), was = going.map((one) => one.currentTime); for (const one of going) one.currentTime = one.effect.getComputedTiming().endTime - 0.01;
    const list = [...root.querySelectorAll('.start .name span, .start .about, .start .keys, .start .begin, .start .begin .bars3, .start .own, .tools button')].map((e) => e.getBoundingClientRect()).filter((q) => q.width > 1 && q.height > 1).map((q) => [q.left, q.top, q.right, q.bottom]); going.forEach((one, k) => { one.currentTime = was[k]; }); return list.length ? list : null;
  }
  function stands(r, L) {
    if (asked-- <= 0 || size !== full.w * 1e4 + full.h) { asked = 30; size = full.w * 1e4 + full.h; const list = standing(), key = list && `${full.w}|${full.h}|${list.flat().map(Math.round)}`; if (key && key !== placed) { placed = key; place = stood(list, L); } } if (!place) return false; // (while one leaves there is no such screen any more: the machine stays where it is)
    Object.assign(goal, { x: 0, y: place.y, z: 0, yaw: place.yaw, pitch: place.pitch, far: place.far, tall: r.height / place.px, fx: (place.at[0] - r.x) / r.width, fy: (place.at[1] - r.y) / r.height, over: 0, lamp: 1.9 }); return true;
  }
  // Lying, the camera stands where the hall's picture was taken (1.05 m right of the machine, 4.4 m before it), so that the wall close at the right is not drawn out; the further left the machine is in the picture the further right
  // the camera would go, and through that wall: so it looks the less from the side
  function stood(list, L) { let yaw = L === 'tall' ? -8 : 13.4, made = stead(list, L, yaw); for (let i = 0; made && L !== 'tall' && i < 4; i++) { yaw = clamp(Math.asin(clamp((1.05 - (full.w / 2 - made.at[0]) / made.px) / made.far, -0.3, 0.3)) * 180 / Math.PI, 0, 13.4); made = stead(list, L, yaw) || made; } return made; }
  function stead(list, L, yaw) { // px: pixels a metre, at: where the middle of the machine stands
    const upright = L === 'tall', pitch = upright ? 2 : 0, far = upright ? 7.4 : 4.52, y = 1.95, shape = outline(yaw, pitch, far, y), gap = upright ? 8 : 0.012 * full.w, all = shape.reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]), edge = upright ? 10 : 0.014 * full.w, most = 0.9 * full.h / (all[3] - all[1]), N = 36;
    for (let px = most; px > most * 0.3; px *= 0.98) {
      const x0 = edge - all[0] * px, x1 = full.w - edge - all[2] * px, y0 = edge - all[1] * px, y1 = full.h - edge - all[3] * px; if (x1 < x0 || y1 < y0) continue; let best = null, least = Infinity;
      for (let i = 0; i <= N; i++) for (let k = 0; k <= N; k++) { const cx = x0 + (x1 - x0) * i / N, cy = y0 + (y1 - y0) * k / N; let room = Infinity; for (const [l, t, rr, b] of list) { for (const q of shape) { const dx = Math.max(l - (cx + q[2] * px), cx + q[0] * px - rr), dy = Math.max(t - (cy + q[3] * px), cy + q[1] * px - b), d = Math.max(dx, dy); if (d < room) room = d; } if (room < gap) break; } if (room < gap) continue; const cost = Math.abs(cx - (upright ? 0.55 : 0.6) * full.w) / full.w - 0.1 * Math.min(room, 2.5 * gap) / gap; if (cost < least) { least = cost; best = [cx, cy]; } }
      if (best) return { px, at: best, yaw, pitch, far, y };
    } return null;
  }
  // close to the sample, flat before it, both grips in the picture; then the picture goes with what can be seen: a film's neck once it shows, the threads
  // that have gone. The nearer it is to breaking, the nearer one looks
  function close(s, kind, travel = 0, change = 0) {
    const r = area(), L = layout(), wideOne = L === 'wide', least = wideOne ? 4.3 * unit() : L === 'tall' ? 3.75 : 3.1; let mm = wideOne ? 118 : L === 'tall' ? 92 : 86, y = 480 + Math.min(travel, 60) / 2, yaw = 101, pitch = 1.5, far = 0.45, fx = wideOne ? 0.44 : L === 'tall' ? 0.68 : 0.5;
    if (kind === 'rod') { mm = wideOne ? 116 : L === 'tall' ? 128 : 104; y = wideOne ? 378 : L === 'tall' ? 386 : 380; yaw = 76; pitch = 6; far = 0.62; if (wideOne) fx = 0.5; else if (L === 'tall') fx = 0.64; mm = Math.max(mm, r.height / (r.width / (wideOne ? 132 : 118))); }
    else {
      mm = Math.max(Math.min(mm, r.height / least), r.height / (r.width / (wideOne ? 126 : 92))); const p = s.sample; let seen = null;
      if (kind === 'film') { if (p.neck) seen = 430 + p.at * (100 + travel); } else { let n = 0, sum = 0; for (const one of p.threads) if (one.gone) { n++; sum += one.at; } if (n) seen = 430 + (100 + travel) * sum / n; }
      if (seen !== null) y = kind === 'film' ? seen : mix(y, seen, 0.75 * tense); mm *= mix(1, kind === 'film' ? 0.80 : 0.74, tense);
    }
    if (L === 'low') fx = (Math.max(332, 0.452 * full.w) - r.x) / r.width; // (between the plates at the left and the machine's screen at the right)
    const back = 1 + change; Object.assign(goal, { x: STAND[0], y: at(y), z: STAND[2], yaw, pitch, far: far * (1 + 0.6 * change), tall: mm * UNIT * back, fx, fy: 0.5, over: 0, lamp: 0.36 });
  }
  // where the machine's screen hangs in the picture while one plays, in pixels: beside the sample, on nothing of the interface
  let slim = 0; const hang = { x: 0, y: 0, w: 0 }; function hanging() {
    const r = free, L = layout(), u = unit(), left = r.x + r.width * goal.fx; if (L === 'wide') { hang.w = clamp(left - 1.12 * 41 * r.height / (118) - 74 * u, 210 * u, 396 * u); hang.x = 40 * u + hang.w / 2; hang.y = 520 * u; } else if (L === 'tall') { hang.w = clamp(0.45 * full.w, 150, 230); hang.w = mix(hang.w, Math.min(hang.w, 1.48 * (r.height - 34)), slim); hang.x = 12 + hang.w / 2; hang.y = Math.min(r.y + 44, r.y + r.height + 10 - 0.68 * hang.w) + hang.w / 3; } /* (under the words that flash: where there is little room it is smaller while it only draws its line, slim) */ else { hang.w = clamp(0.25 * full.w, 150, 216); hang.x = full.w - 14 - hang.w / 2; hang.y = 70 + hang.w / 3; }
    return hang; }
  const BOARD = { x: 0.20, y: 1.66, z: -0.30, size: 0.36, turn: 0.20 };
  function look(dt, cut = false) {
    const k = cut ? 1 : 1 - Math.exp(-dt / 0.32); // (between the two views the screen goes away in one place and comes back in the other: it never travels across the sample)
    if (folds) { shown = Math.max(0, shown - dt / 0.14); if (!shown || cut) { folds = false; hung = near; } } else shown = Math.min(1, shown + dt / 0.24); if (cut) shown = 1;
    const from = now.tall, closer = goal.tall < from; // (going nearer it is the picture that moves evenly, not the metres: the tester never leaves it on the way)
    for (const key of Object.keys(now)) now[key] = ['tall', 'far', 'lamp'].includes(key) ? now[key] * (goal[key] / now[key]) ** k : now[key] + (goal[key] - now[key]) * k; if (closer) for (const key of ['x', 'y', 'z']) now[key] = goal[key] + (now[key] - goal[key]) * now.tall / from;
    if (posed) Object.assign(now, posed);
    const r = free || area(), H = full.h, W = full.w, nearer = 1 / (1 + 0.30 * push), tall = now.tall * nearer, dy = jolt + push * goal.over, px = r.height / tall; camera.fov = clamp(2 * Math.atan(H / 2 / px / now.far) * 180 / Math.PI, 5, 100); camera.updateProjectionMatrix(); spot.set(now.x, now.y + dy, now.z);
    ctx.place({ center: spot, yaw: now.yaw, pitch: now.pitch, distance: now.far, shift: [(r.x + r.width * now.fx) / W * 2 - 1, 1 - (r.y + r.height * now.fy) / H * 2] }); m.lampAt(a.set(now.x, now.y, now.z), now.lamp); camera.updateMatrixWorld();
    const grow = Math.max(0.02, core.smooth(shown)); stand.visible = arm.visible = shown > 0.12;
    if (hung) { // square to the eye, a little nearer than the sample
      const { x, y, w } = hanging(), deep = now.far * (layout() === 'wide' ? 0.80 : 0.56); a.set(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(camera).sub(camera.position); camera.getWorldDirection(way); a.multiplyScalar(deep / a.dot(way)).add(camera.position); const size = w / 1.57 * 2 * Math.tan(camera.fov * Math.PI / 360) * deep / H;
      stand.position.copy(a); stand.quaternion.copy(camera.quaternion); stand.scale.setScalar(size * grow); a.addScaledVector(way, 0.05 * size + 0.010); if (layout() === 'wide') { b.set(a.x, at(228), a.z); a.y -= 0.40 * size * grow; } else b.copy(a).addScaledVector(c.set(layout() === 'tall' ? -1 : 1, 0, 0).applyQuaternion(camera.quaternion), 1.1 * size + 0.03); // (on its foot; on a phone on an arm from its own side, so that nothing stands before the sample)
     
    } else { stand.position.set(BOARD.x, BOARD.y, BOARD.z); stand.rotation.set(0, BOARD.turn, 0); stand.scale.setScalar(BOARD.size * grow); a.set(BOARD.x, BOARD.y, BOARD.z - 0.02); b.set(BOARD.x, BOARD.y, -0.545); }
    arm.position.copy(a).add(b).multiplyScalar(0.5); arm.scale.set(grow, Math.max(0.001, a.distanceTo(b)), grow); arm.quaternion.setFromUnitVectors(way.set(0, 1, 0), b.sub(a).normalize());
  }
  // how far the slim scale has to come out from the column to stand at this place in the picture: on a phone the sample would else push it off the edge
  function reachOf(x) { const [sx, sz] = m.thin.at, one = m.thin.shift, put = (more) => (a.set(sx, now.y, sz + more * UNIT).project(camera).x + 1) / 2 * full.w, p0 = put(0), per = (put(10) - p0) / 10; return Math.abs(per) < 0.02 ? one : clamp(one + (x - p0) / per, -10, 70); }
  // which heights of an upright scale at (x, z) are in the free part of the picture, in metres
  const seen = [0, 0]; function windowOf(x, z, low, high, head = 4, foot = 0) { const r = free, y0 = near ? now.y - 0.05 : 1, y1 = y0 + (near ? 0.1 : 1), ndc = (y) => a.set(x, y, z).project(camera).y, n0 = ndc(y0), per = (ndc(y1) - n0) / (y1 - y0), row = (v) => y0 + (1 - 2 * v / full.h - n0) / per; seen[0] = Math.max(low, row(r.y + r.height - foot)); seen[1] = Math.min(high, row(r.y + head)); if (seen[1] - seen[0] < (near ? 0.03 : 0.2)) { seen[0] = low; seen[1] = high; } return seen; }

  // ---- what the picture remembers ----
  let state = null, level = 0, warn = 0, alarmed = 0, cheer = 0, clicks = 0, wasPhase = '', cracks = [], idle = 0, nudge = 0, taught = false, able = false, tapped = false, urged = false, opened = 0, fresh = 9, gape = 0;
  function reset() { tense = level = warn = alarmed = cheer = push = jolt = opened = gape = neckNow = 0; fresh = 9; cracks = []; screen.mark(false); tapped = urged = false; nudge = 0; lamps.clear(); }
  const slow = (age) => (calm ? age : age < SLOW.until ? age * SLOW.rate : SLOW.until * SLOW.rate + (age - SLOW.until) * 1.4);
  const setOf = (tools, z, showing) => { for (const one of [sets.low, sets.high]) { one.visible = !tools && showing; one.position.z = z; } for (const one of [low, high]) { one.visible = tools && showing; one.position.z = z; } };

  function draw({ state: s, events, dt, time, phase }) {
    state = s; const m0 = MATERIALS[s.rounds[s.round]], standing = ['start', 'done', 'loading', 'leaving'].includes(phase), going = !standing;
    for (const e of events) {
      if (e.type === 'bank') { screen.mark(true, s); cheer = 1; } else if (e.type === 'round' || e.type === 'over') { if (e.type === 'round') { screen.mark(false); level = 0; fresh = 0; urged = false; } cracks = []; opened = 0; } else if (e.type === 'thread') jolt = calm ? 0 : 0.0007; else if (e.type === 'crack') { cracks.push({ age: 0 }); jolt = calm ? 0 : -0.0012; } else if (e.type === 'snap') { warn = e.banked ? 0 : 1; jolt = calm ? 0 : 0.004; if (!e.banked) lamps.hit(); }
    }
    if (s.tick === 0 && wasPhase !== phase) reset(); wasPhase = phase; fresh += dt;
    // the shape of this moment, the break told slowly
    const broken = s.sample.broken, telling = broken ? slow(broken.age) : 0, seen0 = broken ? { ...s, sample: { ...s.sample, broken: { ...broken, age: telling } } } : s, p = core.pose(seen0);
    opened = broken ? (calm ? 1 : Math.max(opened, clamp(0.42 + 0.58 * broken.age / 0.2))) : s.phase === 'tear' ? 0.42 * p.opening : 0; if (broken && !calm && opened < 1) p.gap = 0;
    if (broken && p.kind === 'rod') { const deeper = 1.6 * p.gap; p.fold = Math.atan(Math.tan(p.fold) + deeper / 36.685); p.lift -= deeper; }
    // the change: the carriage comes, takes out what is left, brings the next one, and goes. What moves is held by it
    const swap = s.phase === 'swap' ? clamp(s.since / core.SWAP) : 0, more = s.round + 1 < s.rounds.length, next = swap && p.next ? MATERIALS.find((one) => one.key === p.next).kind : m0.kind, inward = swap > 0.42, tools = m0.kind === 'rod' || next === 'rod', rodNow = m0.kind === 'rod' || (inward && next === 'rod');
    const gone = s.phase === 'broken' && more ? 1 - smooth((s.since - 0.64) / 0.34) : swap ? (inward ? 1 - smooth((swap - 0.44) / 0.46) : smooth(swap / 0.42)) : s.round > 0 && going ? smooth((fresh - 0.10) / 0.42) : 1, moving = swap ? PARK * gone : 0;
    const back = 1 - smooth((swap - 0.42) / 0.36), tension = p.travel * back; rise.position.y = m0.kind === 'rod' ? NOSE_DOWN + p.lift : swap && next === 'rod' ? mix(p.travel, NOSE_DOWN, 1 - back) : tension; setOf(rodNow, tools ? moving : 0, true);
    m.carriage.show({ off: PARK * gone, tools, lift: rise.position.y + (rodNow ? 98 : 0), lower: rodNow ? -48 : 0 }); { const want = swap ? (swap < 0.93 ? 1 : 0) : s.phase === 'broken' && more && s.since > 0.96 ? 1 : 0; gape += (want - gape) * (1 - Math.exp(-dt / 0.035)); m.open(tools ? 0 : gape); }
    // the sample: what is in the grips, going out or coming in; before the first round the second one waits in the carriage
    const showing = inward && p.next ? p.next : m0.key, kind = MATERIALS.find((one) => one.key === showing).kind, waits = s.round === 0 && s.tick === 0 && kind === 'fabric' && softer < 0.95 && phase !== 'done'; for (const [name, one] of Object.entries(samples)) one.group.visible = name === kind || (waits && name === 'film'); samples.film.group.position.z = waits ? PARK : 0; held.position.set(0, 0, moving); held.rotation.y = kind === 'rod' ? TURN : 0;
    const shake = calm ? 0 : 0.5 * p.shake * (broken ? 1 : clamp(s.crank.pace)); held.position.x += shake * 0.7 * Math.sin(time * 163); held.position.z += shake * Math.sin(time * 211);
    if (waits) { const one = freshOf(s, 'film'); samples.film.show(one, core.pose(one)); }
    if (inward && p.next) { const one = freshOf(s, p.next), q = core.pose(one); if (kind === 'rod') samples.rod.show(q); else samples[kind].show(one, q); }
    else if (kind === 'rod') { for (const one of cracks) one.age += dt * (broken && !calm ? 0.35 : 1); samples.rod.show(p, { cracks, still: calm }); } else samples[kind].show(seen0, p, { age: broken ? Math.max(1e-4, telling - (calm ? 0 : 0.2 * SLOW.rate)) : 0, opening: opened, still: calm, time, scale: free?.height > 240 ? 1 : 0 });
    // the crank: wheel in the picture and among the controls
    const turning = going ? s.crank.speed : 0; if (wheel.touched) tapped = true; nudge = Math.max(0, nudge - dt); if (phase === 'running') { const kept = s.results.filter((one) => !one.snapped && one.points).length; if (kept) taught = true; if (kept > 1) able = true; }
    if ((!taught || (!able && s.results.at(-1)?.snapped)) && !urged && phase === 'running' && s.phase === 'pull' && s.sample.pot >= 1 && level > 0.62) { urged = true; hud.flash('Bank it', { seconds: 1.6 }); }
    wheel.show(turning, dt, { asking: (!tapped || nudge > 0) && ['countdown', 'running'].includes(phase) && s.phase === 'ready', off: standing && phase !== 'start' }); crank.rotation.z = -wheel.angle;
    const click = Math.floor(s.crank.angle / (Math.PI / 6)); if (click !== clicks) { clicks = click; if (phase === 'running' && s.crank.speed > 0.05 && ['pull', 'tear', 'ready'].includes(s.phase)) ctx.audio.cue('ratchet', { gain: 0.55 + 0.25 * Math.min(1.6, s.crank.pace), rate: 1 + 0.12 * s.crank.pace }); }
    if (phase === 'running' && s.crank.speed > 0.05 && ['pull', 'tear'].includes(s.phase)) ctx.music.duck(0.6, 0.2); // (the music gives way while the crank pulls: one hears the sample strain)
    if (s.phase !== stageWas) { if (phase === 'running' && ['broken', 'swap'].includes(s.phase) && stageWas !== 'broken') ctx.music.duck(0, 0.6); /* (and at the snap there is none) */ stageWas = s.phase; if (s.phase === 'swap' && phase === 'running') ctx.audio.cue('drive'); }
    voice.set(voiceOf(s, phase === 'running', m0.kind === 'film'));
    // the camera
    const lean = phase === 'start' || phase === 'done' ? 0 : 1; if (lean !== near) { near = lean; folds = true; if (calm) push = 0; }
    { const wants = ['pull', 'tear', 'reveal', 'broken'].includes(s.phase) && !calm ? smooth((level - 0.5) / 0.4) : 0; tense += (wants - tense) * (1 - Math.exp(-dt / 0.35)); }
    if (near) { const other = swap > 0.40, travel = m0.kind === 'rod' || other ? 0 : p.travel * back; close(other ? freshOf(s, p.next || m0.key) : s, other ? next : m0.kind, travel, swap && !calm ? Math.sin(Math.PI * swap) * (next === 'rod' ? 0.75 : 0.22) : 0); } else wide(phase === 'done');
    const want = !calm && (s.phase === 'tear' || (broken && broken.age < 0.75)) ? (m0.kind === 'rod' ? 0.5 : 1) : 0; if (near && m0.kind !== 'rod' && !swap) goal.over = 0.8 * (at(430 + s.sample.at * p.length) - goal.y); /* (towards the place where it goes) */ push += (want - push) * (1 - Math.exp(-dt / (want ? 0.09 : 0.3))); jolt *= Math.exp(-dt / 0.07);
    { const words = standing || phase === 'countdown' || s.phase === 'ready' || inward ? 0 : 1; slim += (words - slim) * (1 - Math.exp(-dt / 0.12)); } const cutNow = calm && phase !== lastLook; look(dt, cutNow); focus(dt, cutNow); if (calm) lastLook = phase;
    if (going) lamps.set((s.round + (s.phase === 'swap' || s.done ? 1 : 0)) / s.rounds.length);
    // the scales of light with their lamp, and the curve
    const aim = swap ? 0 : standing ? (phase === 'start' ? 0.36 + 0.24 * Math.sin((idle += dt) * 1.1) : clamp(1 - Math.exp(-((s.score / 6000) ** 0.6)))) : s.phase === 'broken' ? level : core.strained(s); level += (aim - level) * (1 - Math.exp(-dt / (aim < level ? 0.25 : 0.08))); const red = going && !swap && ['pull', 'tear', 'reveal'].includes(s.phase) ? smooth((level - core.RED + 0.03) / 0.12) : 0; if (s.phase !== 'broken' || broken?.banked || standing) warn = 0; alarmed += ((warn ? 1 - 0.45 * core.smooth(broken.age / 1.1) : 0) - alarmed) * (1 - Math.exp(-dt / (warn ? 0.05 : 0.22))); const flicker = alarmed < 0.01 ? 0 : alarmed; // (one swell of red: nothing that flashes)
    cheer *= Math.exp(-dt / 0.5); const lit = clamp(level + (cheer > 0.1 && !calm ? 0.05 * Math.sin(cheer * 30) : 0));
    if (softer < 0.98) { const [from, to] = near ? [scale.low, scale.high] : windowOf(scale.x, scale.z, scale.low, scale.high); m.light(lit, from, to, flicker); }
    if (near) { const nearer = layout() === 'tall' ? reachOf(full.w - 17) : rodNow || layout() === 'wide' ? 0 : full.w < 760 ? 27 : 9; m.thin.shift = cutNow ? nearer : m.thin.shift + (nearer - m.thin.shift) * (1 - Math.exp(-dt / 0.15)); const [from, to] = windowOf(m.thin.at[0], m.thin.at[1], at(300), at(900), 30, 16); m.near(lit, (from - STAND[1]) / UNIT, (to - STAND[1]) / UNIT, flicker, softer); } else m.near(lit, 330, 640, 0, 0.3);
    m.dome.material.emissiveIntensity = 0.35 + 5 * Math.max(flicker, 0.5 * red); m.alarm.intensity = 2.2 * flicker * (1 - softer);
    screen.draw(s, { teach: !taught && s.round === 0 && !inward && phase !== 'attract', idle: phase === 'start' ? 0.5 - 0.5 * Math.cos(Math.min(Math.PI, (idle % 6) * 0.8)) : -1, warn: flicker > 0.5, next: inward ? p.next : null });
  }
  let posed = null; globalThis.__stretch = { pose: (place) => { posed = place || null; }, now: () => ({ ...now }), scene: () => ctx.stage.scene, camera, free: () => ({ ...hud.free() }), screen: () => { const xs = [], ys = []; for (const [x, y] of [[-0.775, -0.525], [0.775, -0.525], [0.775, 0.525], [-0.775, 0.525]]) { a.set(x, y, 0); stand.localToWorld(a).project(camera); xs.push((a.x + 1) / 2 * full.w); ys.push((1 - a.y) / 2 * full.h); } return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }; },
    strip: (y = 480) => { const x = [-12.6, 12.6].map((z) => { a.set(0, y, z); bench.localToWorld(a).project(camera); return (a.x + 1) / 2 * full.w; }); return Math.abs(x[1] - x[0]); } }; ctx.own({ dispose() { delete globalThis.__stretch; } }); // for the pictures and the checks
  let lastLook = '', stageWas = '', freshId = '', freshOne = null;
  // a sample as it lies there before anyone has pulled it
  function freshOf(s, key) { const id = `${s.seed}|${s.round}|${key}`; if (id !== freshId) { freshId = id; const index = MATERIALS.findIndex((one) => one.key === key); freshOne = core.create({ seed: s.seed, options: { rounds: [index] } }); } return freshOne; }

  // ---- words and sounds ----
  let steady = false; const isFilm = () => state && MATERIALS[state.rounds[state.round]].kind, react = {
    early: () => { nudge = 1.6; return { sound: 'clunk', gain: 0.5, flash: 'Pull first', seconds: 0.9 }; },
    hotter: ({ times }) => ({ sound: 'good', gain: 0.7, rate: [1, 1.12, 1.26, 1.4][Math.round(2 * times) - 3] || 1 }), // (its figure stands on the plate)
    steady: () => { if (steady) return null; steady = true; return { sound: 'good', gain: 0.45, flash: 'Steady hands', tone: 'good', seconds: 0.9 }; },
    neck: { sound: 'gulp' }, creak: ({ strength }) => ({ sound: { film: 'squeak', rod: 'knock' }[isFilm()] || 'strain', gain: 0.35 + 0.9 * strength, rate: 1 + 0.25 * strength }),
    thread: ({ count }) => ({ sound: 'thread', gain: 0.9, rate: 1 + 0.06 * count }), crack: ({ count }) => ({ sound: 'crack', gain: Math.min(1, 0.55 + 0.07 * count), rate: 1.1 - 0.05 * count }),
    gold: { sound: 'good', rate: 1.26, flash: 'Gold line', tone: 'good', seconds: 0.9 }, bell: 'bell', time: { sound: 'clunk', flash: 'Time', seconds: 0.7 }, tear: () => ({ sound: isFilm() === 'fabric' ? 'rip' : isFilm() === 'film' ? 'squeak' : 'crack' }),
    bank: ({ word, dare, points }) => ({ sound: dare > 1 ? 'good' : 'clunk', rate: dare > 1.5 ? 1.26 : 1, flash: dare > 1 ? `${word} x${dare}` : `+${points.toLocaleString('en-US')}`, tone: 'good', seconds: 0.9 }), double: { sound: 'best', flash: 'Doubled!', tone: 'good', seconds: 1.1 },
    snap: ({ banked, spare }) => ({ sound: isFilm() === 'film' ? 'whip' : 'snap', gain: banked ? 0.8 : 1, flash: banked ? `${Math.max(0.1, spare).toFixed(1)} s to spare` : 'Snapped', tone: banked ? 'good' : 'miss', seconds: 1.1, hit: !banked }),
    round: ({ material }) => { const one = MATERIALS.find((q) => q.key === material); hud.say(`${one.name}. ${one.hint}`); return 'clamp'; }, over: null,
  };

  await lens.warm(behind); ctx.progress(1);
  const count = (n) => Math.round(n).toLocaleString('en-US'), brief = (points) => (points < 10000 ? count(points) : `${Math.floor(points / 1000)}K`), nameOf = (key) => MATERIALS.find((one) => one.key === key).name;
  const music = { heat: (s) => (['pull', 'tear'].includes(s.phase) ? core.strained(s) : 0) }; // (climbs with the strain)
  return { core, react, music, film: FILM, linger: 0.7, demo: { skill: 0.8, words: 'Autopilot playing' },
    input: () => { const { grip, hold } = wheel.read(); return { grip, hold, bank: bank.hit() }; }, view: (s) => [s.crank.angle], angles: [0],
    render: () => lens.render(), enter() { wide(); look(0, true); focus(0, true); }, again() { reset(); steady = false; }, resize(w, h, { cut } = {}) { full.w = w; full.h = h; free = null; if (cut) { if (near && state) close(state, MATERIALS[state.rounds[state.round]].kind); else wide(ctx.phase === 'done'); look(0, true); } }, draw,
    // what is at stake stands large while one pulls, and what is safe beside it; between two samples it is the whole
    display: (s) => { const no = `${Math.min(s.rounds.length, s.round + (s.phase === 'swap' ? 2 : 1))}/${s.rounds.length}`, pulls = ['pull', 'tear'].includes(s.phase), left = Math.ceil(s.sample.clock), times = s.sample.times.toFixed(1);
      return pulls ? { big: Math.round(s.sample.pot), plate: ['Sample', no], glass: left <= core.BELL ? `Last ${left} s` : [`x${times}`, s.score && layout() !== 'tall' ? `Safe ${brief(s.score)}` : ''], label: `Sample ${no}: ${Math.round(s.sample.pot)} at stake, times ${times}, ${s.score} safe` } : { big: s.score, plate: ['Sample', no], glass: s.score ? 'Total' : '', label: `Sample ${no}. Total ${s.score}` }; },
    facts: (s) => [[`${s.results.filter((one) => one.points).length}/${s.rounds.length}`, 'Banked'], [`${s.results.filter((one) => one.snapped).length}`, 'Snapped'], [brief(s.score), 'Safe']],
    outcome: (end) => ({ text: core.words(end), rows: end.rounds.map((one) => ({ name: one.material === 'rod' ? 'Bamboo' : nameOf(one.material), value: one.snapped ? 'Snapped' : one.points ? `${one.dare > 1 && full.w >= (layout() === 'tall' ? 480 : 760) ? `${one.word}  ` : ''}+${count(one.points)}` : 'Not pulled', bad: one.snapped, me: !one.snapped && one.points > 0 && one.points === Math.max(...end.rounds.map((q) => q.points)) })) }) };
}
